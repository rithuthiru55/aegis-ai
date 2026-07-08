-- =====================================================================
-- AEGIS AI — DATABASE SCHEMA
-- Run this in the Supabase SQL Editor (or via `supabase db push`)
-- =====================================================================

create extension if not exists vector;
create extension if not exists pgcrypto;

-- =====================================================================
-- ORGANIZATIONS (multi-tenant root)
-- =====================================================================
create table if not exists organizations (
  id uuid primary key default gen_random_uuid(),
  name text not null,
  slug text unique not null,
  plan text not null default 'free' check (plan in ('free', 'pro', 'enterprise')),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

-- =====================================================================
-- PROFILES (extends auth.users, one row per user)
-- =====================================================================
create table if not exists profiles (
  id uuid primary key references auth.users(id) on delete cascade,
  organization_id uuid references organizations(id) on delete cascade,
  full_name text,
  avatar_url text,
  role text not null default 'owner' check (role in ('owner', 'admin', 'agent')),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

-- =====================================================================
-- KNOWLEDGE BASE: documents + chunks (RAG)
-- =====================================================================
create table if not exists kb_documents (
  id uuid primary key default gen_random_uuid(),
  organization_id uuid not null references organizations(id) on delete cascade,
  uploaded_by uuid references profiles(id) on delete set null,
  file_name text not null,
  file_type text not null check (file_type in ('pdf', 'docx', 'txt')),
  file_size_bytes bigint not null default 0,
  storage_path text,
  status text not null default 'processing' check (status in ('processing', 'ready', 'failed')),
  chunk_count int not null default 0,
  error_message text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table if not exists kb_chunks (
  id uuid primary key default gen_random_uuid(),
  document_id uuid not null references kb_documents(id) on delete cascade,
  organization_id uuid not null references organizations(id) on delete cascade,
  content text not null,
  chunk_index int not null,
  token_count int not null default 0,
  embedding vector(1536),
  created_at timestamptz not null default now()
);

create index if not exists kb_chunks_embedding_idx
  on kb_chunks using ivfflat (embedding vector_cosine_ops) with (lists = 100);

create index if not exists kb_chunks_org_idx on kb_chunks (organization_id);
create index if not exists kb_documents_org_idx on kb_documents (organization_id);

-- =====================================================================
-- CONVERSATIONS + MESSAGES (AI chat)
-- =====================================================================
create table if not exists conversations (
  id uuid primary key default gen_random_uuid(),
  organization_id uuid not null references organizations(id) on delete cascade,
  user_id uuid references profiles(id) on delete set null,
  title text not null default 'New conversation',
  channel text not null default 'dashboard' check (channel in ('dashboard', 'widget', 'email')),
  status text not null default 'open' check (status in ('open', 'resolved', 'escalated')),
  customer_name text,
  customer_email text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table if not exists messages (
  id uuid primary key default gen_random_uuid(),
  conversation_id uuid not null references conversations(id) on delete cascade,
  organization_id uuid not null references organizations(id) on delete cascade,
  role text not null check (role in ('user', 'assistant', 'system')),
  content text not null,
  sources jsonb default '[]'::jsonb,
  tokens_used int default 0,
  created_at timestamptz not null default now()
);

create index if not exists messages_conversation_idx on messages (conversation_id, created_at);
create index if not exists conversations_org_idx on conversations (organization_id, updated_at desc);

-- =====================================================================
-- LEADS
-- =====================================================================
create table if not exists leads (
  id uuid primary key default gen_random_uuid(),
  organization_id uuid not null references organizations(id) on delete cascade,
  conversation_id uuid references conversations(id) on delete set null,
  name text not null,
  email text,
  phone text,
  company text,
  status text not null default 'new' check (status in ('new', 'contacted', 'qualified', 'won', 'lost')),
  source text not null default 'ai_chat' check (source in ('ai_chat', 'contact_form', 'manual', 'import')),
  value_estimate numeric(12,2),
  notes text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index if not exists leads_org_idx on leads (organization_id, created_at desc);

-- =====================================================================
-- TICKETS
-- =====================================================================
create table if not exists tickets (
  id uuid primary key default gen_random_uuid(),
  organization_id uuid not null references organizations(id) on delete cascade,
  conversation_id uuid references conversations(id) on delete set null,
  assigned_to uuid references profiles(id) on delete set null,
  subject text not null,
  description text,
  status text not null default 'open' check (status in ('open', 'in_progress', 'waiting', 'resolved', 'closed')),
  priority text not null default 'medium' check (priority in ('low', 'medium', 'high', 'urgent')),
  customer_name text,
  customer_email text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index if not exists tickets_org_idx on tickets (organization_id, created_at desc);

create table if not exists ticket_comments (
  id uuid primary key default gen_random_uuid(),
  ticket_id uuid not null references tickets(id) on delete cascade,
  organization_id uuid not null references organizations(id) on delete cascade,
  author_id uuid references profiles(id) on delete set null,
  body text not null,
  created_at timestamptz not null default now()
);

-- =====================================================================
-- CONTACT FORM SUBMISSIONS (public landing page)
-- =====================================================================
create table if not exists contact_submissions (
  id uuid primary key default gen_random_uuid(),
  name text not null,
  email text not null,
  company text,
  message text not null,
  created_at timestamptz not null default now()
);

-- =====================================================================
-- FUNCTIONS
-- =====================================================================

-- Vector similarity search over an organization's knowledge base
create or replace function match_kb_chunks(
  query_embedding vector(1536),
  match_org_id uuid,
  match_count int default 5,
  match_threshold float default 0.75
)
returns table (
  id uuid,
  document_id uuid,
  content text,
  similarity float,
  file_name text
)
language sql stable
as $$
  select
    kb_chunks.id,
    kb_chunks.document_id,
    kb_chunks.content,
    1 - (kb_chunks.embedding <=> query_embedding) as similarity,
    kb_documents.file_name
  from kb_chunks
  join kb_documents on kb_documents.id = kb_chunks.document_id
  where kb_chunks.organization_id = match_org_id
    and 1 - (kb_chunks.embedding <=> query_embedding) > match_threshold
  order by kb_chunks.embedding <=> query_embedding
  limit match_count;
$$;

-- Auto-provision an organization + profile whenever a new user signs up
create or replace function handle_new_user()
returns trigger
language plpgsql
security definer set search_path = public
as $$
declare
  new_org_id uuid;
  org_name text;
  org_slug text;
begin
  org_name := coalesce(new.raw_user_meta_data->>'company_name', split_part(new.email, '@', 1) || '''s workspace');
  org_slug := lower(regexp_replace(org_name, '[^a-zA-Z0-9]+', '-', 'g')) || '-' || substr(new.id::text, 1, 6);

  insert into organizations (name, slug) values (org_name, org_slug) returning id into new_org_id;

  insert into profiles (id, organization_id, full_name, role)
  values (new.id, new_org_id, coalesce(new.raw_user_meta_data->>'full_name', new.email), 'owner');

  return new;
end;
$$;

drop trigger if exists on_auth_user_created on auth.users;
create trigger on_auth_user_created
  after insert on auth.users
  for each row execute procedure handle_new_user();

-- updated_at helper
create or replace function set_updated_at()
returns trigger language plpgsql as $$
begin
  new.updated_at = now();
  return new;
end;
$$;

do $$
declare
  t text;
begin
  foreach t in array array['organizations','profiles','kb_documents','conversations','leads','tickets']
  loop
    execute format('drop trigger if exists set_updated_at on %I;', t);
    execute format('create trigger set_updated_at before update on %I for each row execute procedure set_updated_at();', t);
  end loop;
end $$;

-- =====================================================================
-- ROW LEVEL SECURITY
-- =====================================================================
alter table organizations enable row level security;
alter table profiles enable row level security;
alter table kb_documents enable row level security;
alter table kb_chunks enable row level security;
alter table conversations enable row level security;
alter table messages enable row level security;
alter table leads enable row level security;
alter table tickets enable row level security;
alter table ticket_comments enable row level security;
alter table contact_submissions enable row level security;

-- Helper: current user's organization
create or replace function current_org_id()
returns uuid language sql stable as $$
  select organization_id from profiles where id = auth.uid();
$$;

create policy "org members can view their organization"
  on organizations for select using (id = current_org_id());

create policy "users can view profiles in their org"
  on profiles for select using (organization_id = current_org_id());
create policy "users can update their own profile"
  on profiles for update using (id = auth.uid());

create policy "org members manage kb documents" on kb_documents
  for all using (organization_id = current_org_id()) with check (organization_id = current_org_id());
create policy "org members manage kb chunks" on kb_chunks
  for all using (organization_id = current_org_id()) with check (organization_id = current_org_id());

create policy "org members manage conversations" on conversations
  for all using (organization_id = current_org_id()) with check (organization_id = current_org_id());
create policy "org members manage messages" on messages
  for all using (organization_id = current_org_id()) with check (organization_id = current_org_id());

create policy "org members manage leads" on leads
  for all using (organization_id = current_org_id()) with check (organization_id = current_org_id());

create policy "org members manage tickets" on tickets
  for all using (organization_id = current_org_id()) with check (organization_id = current_org_id());
create policy "org members manage ticket comments" on ticket_comments
  for all using (organization_id = current_org_id()) with check (organization_id = current_org_id());

create policy "anyone can submit contact form" on contact_submissions
  for insert with check (true);
create policy "org members can read contact submissions" on contact_submissions
  for select using (auth.role() = 'authenticated');

-- =====================================================================
-- STORAGE BUCKET for knowledge base source files
-- =====================================================================
insert into storage.buckets (id, name, public)
values ('kb-documents', 'kb-documents', false)
on conflict (id) do nothing;

create policy "authenticated users can upload kb files"
  on storage.objects for insert
  with check (bucket_id = 'kb-documents' and auth.role() = 'authenticated');

create policy "authenticated users can read their kb files"
  on storage.objects for select
  using (bucket_id = 'kb-documents' and auth.role() = 'authenticated');

create policy "authenticated users can delete their kb files"
  on storage.objects for delete
  using (bucket_id = 'kb-documents' and auth.role() = 'authenticated');
