# Aegis AI

**AI Customer Operations Platform** — an AI support agent that answers from your own knowledge base (RAG), captures leads, escalates to tickets when it doesn't know the answer, and gives you the analytics to prove it's working.

Built as a full-stack portfolio project: Next.js 15 (App Router) + TypeScript + Tailwind + shadcn/ui on the front end, Supabase (Postgres + pgvector + Auth + Storage) on the back end, and the OpenAI API for chat completions and embeddings.

> **Portfolio note:** this is a complete, deployable MVP with no placeholder logic — every route, page, and database function described below actually works end to end once you connect your own Supabase and OpenAI keys.

---

## Table of contents

- [Overview](#overview)
- [Features](#features)
- [Screenshots](#screenshots)
- [Tech stack](#tech-stack)
- [Folder structure](#folder-structure)
- [Getting started](#getting-started)
- [Environment variables](#environment-variables)
- [Supabase setup](#supabase-setup)
- [OpenAI setup](#openai-setup)
- [Local development](#local-development)
- [Deployment on Vercel](#deployment-on-vercel)
- [Architecture notes](#architecture-notes)
- [Future roadmap](#future-roadmap)
- [License](#license)

---

## Overview

Aegis AI is a multi-tenant customer support platform. Each signup automatically provisions an **organization**, and every table (conversations, leads, tickets, knowledge base) is scoped to that organization with Postgres Row Level Security — so the same codebase works whether you're running it for one company or many.

The core loop:

1. Upload your help docs (PDF / DOCX / TXT) to the **Knowledge Base**.
2. Aegis chunks, embeds, and stores them in Postgres using `pgvector`.
3. A customer (or you, testing in **AI Chat**) asks a question.
4. Aegis retrieves the most relevant chunks, feeds them to OpenAI as grounding context, and answers **with cited sources**.
5. If nothing relevant is found, Aegis says so instead of guessing — and the conversation can be turned into a **lead** or a **ticket**.
6. **Analytics** shows conversation volume, resolution rate, ticket status, and lead pipeline value.

## Features

- **Landing page** — hero, features, pricing, FAQ, and a working contact form (persists to Postgres, rate-limited against spam)
- **Authentication** — email/password signup & login, forgot/reset password, session-aware middleware (Supabase Auth)
- **Dashboard** — live stats pulled directly from the database
- **AI Chat** — RAG-grounded conversational agent, **streaming token-by-token responses**, with inline source citations
- **Conversation history** — every exchange saved and browsable, with per-message sources
- **Knowledge Base** — drag-and-drop upload for PDF / DOCX / TXT, async processing status, chunk counts
- **Retrieval-Augmented Generation** — OpenAI embeddings + `pgvector` cosine similarity search scoped per organization
- **Lead management** — capture, filter, and move leads through a pipeline (new → contacted → qualified → won/lost)
- **Ticket management** — priority levels, status workflow, escalation from conversations, and a **per-ticket internal comment thread**
- **Analytics dashboard** — 30-day trend chart, ticket/lead breakdowns, resolution rate, pipeline value — with loading, error, and empty states
- **Rate limiting** — public contact form and the AI chat endpoint are both protected against abuse and runaway OpenAI spend
- **Clear configuration errors** — missing or still-placeholder environment variables fail with a specific, actionable message instead of a generic SDK error
- **Automated tests + CI** — Vitest unit tests for the RAG chunking logic, shared utilities, and rate limiter, run automatically on every push via GitHub Actions

## Screenshots

> Add screenshots or a short screen recording here once you've deployed your own instance. Suggested shots:

- `docs/screenshots/landing-hero.png` — landing page hero
- `docs/screenshots/dashboard-overview.png` — dashboard overview
- `docs/screenshots/ai-chat.png` — AI chat with cited sources
- `docs/screenshots/knowledge-base.png` — document upload & processing states
- `docs/screenshots/analytics.png` — analytics charts

## Tech stack

| Layer          | Choice                                                    |
| -------------- | ---------------------------------------------------------- |
| Framework      | Next.js 15 (App Router, Server Components, Route Handlers) |
| Language       | TypeScript                                                  |
| Styling        | Tailwind CSS + shadcn/ui (Radix primitives) + Framer Motion |
| Charts         | Recharts                                                    |
| Database       | Supabase Postgres + `pgvector`                              |
| Auth           | Supabase Auth (`@supabase/ssr`)                             |
| File storage   | Supabase Storage                                            |
| AI             | OpenAI (`gpt-4o-mini` chat + `text-embedding-3-small`)      |
| Validation     | Zod                                                         |
| Deployment     | Vercel                                                      |

## Folder structure

```
aegis-ai/
├── src/
│   ├── app/
│   │   ├── page.tsx                    # Landing page
│   │   ├── layout.tsx                  # Root layout (fonts, toast provider)
│   │   ├── globals.css                 # Design tokens + Tailwind layers
│   │   ├── login/ signup/              # Auth pages
│   │   ├── forgot-password/ reset-password/
│   │   ├── auth/callback/route.ts      # OAuth/email confirmation callback
│   │   ├── dashboard/
│   │   │   ├── layout.tsx              # Auth-gated shell (sidebar + topbar)
│   │   │   ├── page.tsx                # Overview
│   │   │   ├── chat/                   # AI Chat
│   │   │   ├── conversations/          # Conversation history
│   │   │   ├── knowledge-base/         # Document upload & management
│   │   │   ├── leads/                  # Lead pipeline
│   │   │   ├── tickets/                # Ticket queue
│   │   │   └── analytics/              # Charts & KPIs
│   │   └── api/
│   │       ├── chat/route.ts           # RAG chat endpoint
│   │       ├── contact/route.ts        # Public contact form
│   │       ├── conversations/          # List + detail + status update
│   │       ├── kb/upload/ kb/documents/
│   │       ├── leads/
│   │       ├── tickets/
│   │       └── analytics/
│   ├── components/
│   │   ├── ui/                         # shadcn/ui primitives
│   │   ├── landing/                    # Navbar, Hero, Features, Pricing, FAQ, Contact, Footer
│   │   ├── dashboard/                  # Sidebar, Topbar, ChatWindow, KbUploader, StatCard, charts
│   │   └── auth/                       # Shared auth page shell
│   ├── lib/
│   │   ├── supabase/                   # Browser / server / middleware clients
│   │   ├── openai.ts                   # OpenAI client, prompts, context builder
│   │   ├── rag.ts                      # Retrieval + document ingestion pipeline
│   │   ├── document-parser.ts          # PDF/DOCX/TXT extraction + chunking
│   │   ├── types.ts                    # Shared TypeScript types
│   │   └── utils.ts
│   ├── hooks/use-toast.tsx             # Toast notification system
│   └── middleware.ts                   # Route protection
├── supabase/schema.sql                 # Full DB schema, RLS, triggers, RPC
├── .env.example
├── package.json
└── README.md
```

## Getting started

### Prerequisites

- Node.js 18.18+ (Node 20 LTS recommended)
- A [Supabase](https://supabase.com) project (free tier is enough to start)
- An [OpenAI](https://platform.openai.com) API key with access to `gpt-4o-mini` and `text-embedding-3-small`

### Installation

```bash
git clone <your-repo-url> aegis-ai
cd aegis-ai
npm install
cp .env.example .env.local
# then fill in .env.local — see "Environment variables" below
```

## Environment variables

Copy `.env.example` to `.env.local` and fill in real values:

| Variable                        | Where to find it                                              |
| -------------------------------- | -------------------------------------------------------------- |
| `NEXT_PUBLIC_SUPABASE_URL`       | Supabase → Project Settings → API → Project URL               |
| `NEXT_PUBLIC_SUPABASE_ANON_KEY`  | Supabase → Project Settings → API → `anon` `public` key        |
| `SUPABASE_SERVICE_ROLE_KEY`      | Supabase → Project Settings → API → `service_role` key (**server-only, never expose to the client**) |
| `OPENAI_API_KEY`                 | platform.openai.com → API keys                                 |
| `OPENAI_CHAT_MODEL`              | Defaults to `gpt-4o-mini`                                       |
| `OPENAI_EMBEDDING_MODEL`         | Defaults to `text-embedding-3-small` (must stay 1536-dim to match the schema) |
| `NEXT_PUBLIC_APP_URL`            | `http://localhost:3000` locally, your Vercel URL in production |

## Supabase setup

1. Create a new project at [supabase.com](https://supabase.com).
2. Open the **SQL Editor** and run the entire contents of `supabase/schema.sql`. This will:
   - Enable the `vector` and `pgcrypto` extensions
   - Create every table (`organizations`, `profiles`, `kb_documents`, `kb_chunks`, `conversations`, `messages`, `leads`, `tickets`, `ticket_comments`, `contact_submissions`)
   - Create the `match_kb_chunks` RPC used for vector similarity search
   - Create a trigger that auto-provisions an `organization` + `profile` the moment a user signs up
   - Enable Row Level Security and add policies so users only ever see their own organization's data
   - Create a private `kb-documents` storage bucket with upload/read/delete policies
3. Under **Authentication → URL Configuration**, set your Site URL (e.g. `http://localhost:3000` for local dev, your Vercel domain for production) and add it to the redirect allow-list, since the app uses `emailRedirectTo` for signup confirmation and `redirectTo` for password resets.
4. Under **Authentication → Providers**, email/password is enabled by default — no extra configuration needed for the MVP.
5. Copy your Project URL, anon key, and service role key into `.env.local`.

> **Why a service-role client?** Document ingestion (`src/lib/rag.ts`) and file uploads run with `createServiceClient()` because they need to write embeddings and storage objects on behalf of the user without being blocked by RLS during background processing. It is never imported into any client component.

## OpenAI setup

1. Create an API key at [platform.openai.com/api-keys](https://platform.openai.com/api-keys).
2. Make sure the key has access to `gpt-4o-mini` (chat) and `text-embedding-3-small` (embeddings) — these are the defaults and the cheapest models capable of running the full RAG pipeline well.
3. Add the key to `OPENAI_API_KEY` in `.env.local`.
4. If you swap to a different embedding model, update the `vector(1536)` dimension in `supabase/schema.sql` to match that model's output size before running the schema.

## Local development

```bash
npm run dev
```

Visit `http://localhost:3000`. Sign up for an account (this auto-creates your organization), then:

1. Go to **Dashboard → Knowledge Base** and upload a PDF, DOCX, or TXT file.
2. Wait for its status to flip to **Ready** (processing happens synchronously on upload for the MVP).
3. Go to **Dashboard → AI Chat** and ask a question covered in that document — the answer will cite it.
4. Check **Conversations**, **Leads**, **Tickets**, and **Analytics** to see the rest of the platform.

Other useful scripts:

```bash
npm run build       # production build
npm run start        # run the production build locally
npm run lint          # ESLint
npm run typecheck   # TypeScript, no emit
npm run test           # Vitest unit tests
```

### Running the test suite

```bash
npm run test
```

This runs unit tests for the RAG chunking algorithm (`src/lib/document-parser.ts`), shared formatting utilities, and the rate limiter — no live Supabase or OpenAI connection required, since these tests exercise pure functions in isolation. A GitHub Actions workflow (`.github/workflows/ci.yml`) runs lint, typecheck, tests, and a full build on every push and pull request against `main`.

## Deployment on Vercel

1. Push this repository to GitHub (or GitLab/Bitbucket).
2. In [Vercel](https://vercel.com), click **Add New → Project** and import the repo.
3. Framework preset: **Next.js** (auto-detected).
4. Add all variables from `.env.example` under **Project Settings → Environment Variables** (use your real Supabase and OpenAI values — never commit `.env.local`).
5. Set `NEXT_PUBLIC_APP_URL` to your production Vercel URL (e.g. `https://aegis-ai.vercel.app`).
6. Deploy. On the first deploy, revisit Supabase → Authentication → URL Configuration and add your production URL to the allowed redirect list, since `emailRedirectTo` and `resetPasswordForEmail` both depend on it.
7. Knowledge base uploads run inside a single request (`maxDuration = 60` on the upload route); if you plan to index very large documents, move `processDocument()` in `src/lib/rag.ts` into a background job (Vercel Cron, Supabase Edge Function, or a queue) instead of running it inline.

## Architecture notes

- **Multi-tenancy**: every table has an `organization_id`, and a Postgres trigger (`handle_new_user`) creates a new organization the instant someone signs up. Row Level Security policies (via a `current_org_id()` helper function) guarantee users can only read or write their own organization's rows — this is enforced at the database layer, not just in application code.
- **RAG pipeline**: `src/lib/document-parser.ts` extracts raw text (via `pdf-parse` / `mammoth`), then `chunkText()` splits it into overlapping ~1200-character chunks along paragraph boundaries. `src/lib/rag.ts` embeds each chunk in batches and stores them with `pgvector`. At query time, `match_kb_chunks` runs a cosine-similarity search scoped to the asking organization, and only chunks above a similarity threshold are passed to the model — reducing hallucination and clearly signalling to the model when nothing relevant was found.
- **Source attribution**: every assistant message stores the `file_name` and similarity score of each chunk it used in a `sources` JSONB column, which the UI renders as inline citation pills.
- **Middleware-based auth**: `src/middleware.ts` + `src/lib/supabase/middleware.ts` refresh the Supabase session on every request and redirect unauthenticated users away from `/dashboard/*`, and authenticated users away from the auth pages.

## Future roadmap

- Embeddable chat widget (`<script>` snippet) for customer-facing sites, using the existing `channel: 'widget'` conversation field
- Background job queue for knowledge base ingestion instead of synchronous processing
- Team members & role-based permissions (the `profiles.role` column already supports `owner` / `admin` / `agent`)
- Stripe billing to enforce the Free / Pro / Enterprise plans defined on `organizations.plan`
- Slack / email notifications when a new ticket or lead is created
- Per-document re-indexing and versioning
- Streaming AI responses (currently a single completion call; swapping to `stream: true` is a small change in `src/app/api/chat/route.ts`)

## License

This project was built as a personal portfolio demonstration. Feel free to fork it and adapt it for your own learning or portfolio use.
