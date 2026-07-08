export type Profile = {
  id: string;
  organization_id: string;
  full_name: string | null;
  avatar_url: string | null;
  role: 'owner' | 'admin' | 'agent';
  created_at: string;
};

export type Organization = {
  id: string;
  name: string;
  slug: string;
  plan: 'free' | 'pro' | 'enterprise';
};

export type KbDocument = {
  id: string;
  organization_id: string;
  file_name: string;
  file_type: 'pdf' | 'docx' | 'txt';
  file_size_bytes: number;
  status: 'processing' | 'ready' | 'failed';
  chunk_count: number;
  error_message: string | null;
  created_at: string;
};

export type Conversation = {
  id: string;
  organization_id: string;
  user_id: string | null;
  title: string;
  channel: 'dashboard' | 'widget' | 'email';
  status: 'open' | 'resolved' | 'escalated';
  customer_name: string | null;
  customer_email: string | null;
  created_at: string;
  updated_at: string;
};

export type MessageSource = { file_name: string; similarity: number };

export type Message = {
  id: string;
  conversation_id: string;
  role: 'user' | 'assistant' | 'system';
  content: string;
  sources: MessageSource[];
  created_at: string;
};

export type Lead = {
  id: string;
  organization_id: string;
  conversation_id: string | null;
  name: string;
  email: string | null;
  phone: string | null;
  company: string | null;
  status: 'new' | 'contacted' | 'qualified' | 'won' | 'lost';
  source: 'ai_chat' | 'contact_form' | 'manual' | 'import';
  value_estimate: number | null;
  notes: string | null;
  created_at: string;
};

export type Ticket = {
  id: string;
  organization_id: string;
  conversation_id: string | null;
  assigned_to: string | null;
  subject: string;
  description: string | null;
  status: 'open' | 'in_progress' | 'waiting' | 'resolved' | 'closed';
  priority: 'low' | 'medium' | 'high' | 'urgent';
  customer_name: string | null;
  customer_email: string | null;
  created_at: string;
  updated_at: string;
};
