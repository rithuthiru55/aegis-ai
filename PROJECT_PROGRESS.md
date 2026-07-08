# Aegis AI — Project Progress (v2)

## Build status

✅ **Passing**, verified in this environment:

```
npx tsc --noEmit     → 0 errors
npx eslint src        → 0 errors, 0 warnings
npx vitest run        → 22/22 tests passing
npm run build         → 25 routes compiled (added /api/tickets/[id]/comments)
npm run start + curl  → auth guards, rate limits, and error handling all verified live
```

The only sandbox-specific hiccup (not a code defect) is `next/font/google` needing outbound access to `fonts.googleapis.com`, which this sandbox blocks — Vercel's build environment has no such restriction.

## What changed in this pass (v2 enhancements)

| Area | Change |
|---|---|
| **AI Chat** | Rewrote `/api/chat` to stream tokens via a `ReadableStream` (newline-delimited JSON events); `ChatWindow` now renders the reply incrementally with a blinking cursor instead of waiting for the full completion |
| **Tickets** | Added `/api/tickets/[id]/comments` (GET/POST) and a `TicketDetailSheet` UI — clicking a ticket now opens a side panel with full details and an internal note thread |
| **Reliability** | New `src/lib/env.ts` (`requireEnv`/`optionalEnv`) replaces bare `process.env.X!` across every Supabase/OpenAI entry point. Missing or still-placeholder variables now fail with a specific, actionable message instead of a generic SDK error. Middleware also catches this and returns a readable message instead of crashing |
| **Cost/abuse protection** | Added `src/lib/rate-limit.ts` (in-memory sliding window) and applied it to the public contact form (5 requests / 10 min per IP) and the AI chat endpoint (20 messages / min per user) |
| **Testing** | Added Vitest with 22 unit tests covering the RAG chunking algorithm, shared formatting utilities, and the rate limiter |
| **CI** | Added `.github/workflows/ci.yml` — lint, typecheck, test, and build run automatically on every push/PR to `main` |
| **Dependency hygiene** | Removed unused packages (`uuid`, `react-hook-form`, `@hookform/resolvers`, `date-fns`) that had no imports anywhere in the codebase; bumped Next.js to `15.5.20` to close a known CVE in `15.0.3` |

## Completed features

All MVP features from the original scope remain complete: landing page, auth, multi-tenant schema + RLS, dashboard, AI chat (now streaming), conversation history, knowledge base + RAG, leads, tickets (now with comment threads), analytics, and the full shared UI component set.

## Remaining features (still explicitly out of scope)

- Embeddable customer-facing chat widget (`channel: 'widget'` already modeled in the schema)
- Background job queue for large-document ingestion (still synchronous, capped by `maxDuration`)
- Stripe billing / plan enforcement (`organizations.plan` field exists but nothing reads it yet)
- Role-based permission enforcement in the UI (`profiles.role` column exists; all org members currently have equal dashboard access)
- End-to-end tests (Playwright) exercising the full signup → upload → chat flow against a real Supabase project

## Known issues / caveats

1. **Rate limiter is in-memory, per-instance** — sufficient for a single-instance deployment or a portfolio demo; documented in code comments as needing a shared store (Upstash Redis, Vercel KV) for real multi-instance production traffic.
2. **Middleware Edge Runtime warning** — still present (harmless, well-known characteristic of `@supabase/ssr`), unchanged from v1.
3. **Synchronous document ingestion** — unchanged from v1; still the top scaling item on the roadmap.
4. **Streaming chat has no reconnection/resume logic** — if the network drops mid-stream, the partial response is lost client-side (though whatever was already generated is still saved server-side once the stream completes normally).

## Deployment checklist

- [ ] Create a Supabase project and run `supabase/schema.sql` in the SQL editor
- [ ] Confirm the `vector` extension enabled successfully
- [ ] Add your production URL to Supabase → Authentication → URL Configuration
- [ ] Generate an OpenAI API key with access to `gpt-4o-mini` and `text-embedding-3-small`
- [ ] Push the repo to GitHub — the CI workflow will run automatically
- [ ] Import the repo into Vercel and add every variable from `.env.example`
- [ ] Set `NEXT_PUBLIC_APP_URL` to the real deployed URL
- [ ] Sign up, upload a test document, ask a question, submit the contact form — confirm each works end-to-end
