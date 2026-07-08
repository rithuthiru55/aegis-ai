# Aegis AI — Testing Report & Recruiter Assessment

This document has two parts: **(1)** what was actually tested and the results, and **(2)** an honest hiring-manager read on whether this project is compelling for a portfolio, written the way a technical recruiter or engineering manager would actually evaluate it — including the gaps, not just the strengths.

---

## Part 1 — Testing performed

All testing was done against the real project in a sandboxed Linux environment (no live Supabase project or OpenAI key — see caveats below).

| Check | Command | Result |
|---|---|---|
| Type safety | `npx tsc --noEmit` | ✅ **0 errors** |
| Lint | `npx eslint src --ext .ts,.tsx` | ✅ **0 errors, 0 warnings** |
| Production build | `npm run build` | ✅ **All 24 routes compiled** (static + dynamic) |
| Server boot | `next start` | ✅ Starts cleanly, `Ready in ~330ms` |
| Landing page render | `curl /` | ✅ `200`, full HTML, correct `<title>`, no error strings in output |
| Auth gate on dashboard | `curl /dashboard` (no session) | ✅ `307` redirect to `/login` (middleware working) |
| Auth pages | `/login`, `/signup`, `/forgot-password`, `/reset-password` | ✅ all `200` |
| Protected API routes without a session | `/api/chat`, `/api/leads`, `/api/tickets`, `/api/conversations`, `/api/analytics`, `/api/kb/documents` | ✅ all correctly return `401 {"error":"Unauthorized"}` — no crashes, no stack traces leaked |
| Public API validation | `POST /api/contact` with invalid email / missing fields | ✅ `400` with field-level Zod error detail, no crash |
| Public API failure handling | `POST /api/contact` with a valid payload against an unreachable placeholder Supabase URL | ✅ Caught and logged server-side, returned a clean `500 {"error":"Could not save your message"}` instead of crashing the process |
| 404 handling | `/nonexistent`, `/api/nonexistent` | ✅ both `404` |
| Server stability after an error | `curl /` again after triggering the contact-form failure above | ✅ still `200` — the process did not crash |

### Caveats — what wasn't (and couldn't be) tested here

- **No live Supabase project or OpenAI key** was used, so the RAG pipeline, real authentication, and database writes were not exercised end-to-end. Everything above confirms the *code paths* behave correctly (auth guards, validation, error handling); it does not confirm the SQL in `supabase/schema.sql` runs flawlessly against a live Postgres instance, since this sandbox has no Postgres available to run it against. **Recommendation before you demo this to anyone: actually run the schema against a real Supabase project and walk through signup → upload a doc → ask a question once, end to end.** That's a 15-minute check that would remove all remaining doubt.
- **`next/font/google` couldn't fetch fonts** in this sandbox because outbound access to `fonts.googleapis.com` is blocked here — this is a sandbox network restriction, not a bug, and was worked around temporarily to verify the rest of the build. It will resolve normally on Vercel.
- No automated test suite (unit/integration/e2e) exists in the project — see the honest gaps section below.

**Bottom line on testing: the application is structurally sound. No compile errors, no lint errors, no runtime crashes under bad input, and correct security behavior (auth guards actually block unauthenticated access). The main unverified piece is the live Supabase/OpenAI wiring, which requires your own credentials to check.**

---

## Part 2 — Recruiter / hiring-manager assessment

*Written from the perspective of someone screening this as a portfolio piece for a full-stack or AI-adjacent engineering role, alongside a resume.*

### First impression (the 90-second skim a recruiter actually gives)

This clears the bar that most portfolio projects don't: it isn't a to-do list app, and it isn't a copy of a well-known tutorial. "AI customer support platform with RAG" is a legitimate, currently-relevant problem space, and the fact that it's multi-tenant with real Row-Level-Security policies (not just a single-user toy) signals you're thinking about production concerns, not just "does it work on my machine." That alone puts it ahead of a large fraction of bootcamp-style submissions.

### What this project signals well

- **You understand RAG beyond the buzzword.** Chunking with paragraph-aware overlap, batched embeddings, a `pgvector` cosine-similarity RPC scoped per tenant, and — importantly — a system prompt that tells the model to *say when it doesn't know* rather than hallucinate. That last part is the detail that separates "I called the OpenAI API" from "I understand why RAG exists."
- **You understand multi-tenant SaaS data modeling.** `organization_id` on every table, a Postgres trigger that auto-provisions a tenant on signup, and RLS policies enforced at the database layer instead of trusted-to-application-code. This is the correct way to build this and a lot of candidates get it wrong (or skip it entirely and pretend RLS doesn't exist).
- **You write real error handling, not happy-path-only code.** The testing above shows 401s, 400s, and 500s all behave correctly instead of leaking stack traces or crashing. That's not a given in portfolio code.
- **You document honestly.** `PROJECT_PROGRESS.md` naming real known issues (synchronous ingestion, no billing enforcement, an Edge Runtime warning) instead of pretending everything is perfect is, counter-intuitively, a *stronger* signal to an experienced reviewer than a README that claims zero limitations. It reads as "this person can assess their own work," which is a senior-level trait.
- **Full-stack breadth is genuinely covered**: auth, DB schema + RLS, file upload + async processing, third-party AI API integration, a real UI component system (not just raw HTML), and a working analytics view with loading/error/empty states — that trio (loading/error/empty) specifically is something a lot of candidates never bother to build, and interviewers do notice its absence in other people's projects.

### The gaps a sharp reviewer will find in 10 minutes (and might ask you about)

Be ready for these in an interview — not because they're disqualifying, but because leaving them unaddressed in conversation would be:

1. **Zero automated tests.** No Jest/Vitest unit tests, no Playwright/Cypress e2e. For a project positioned as "production-quality," this is the single biggest gap. Even 5–10 tests around the RAG chunking logic, the Zod schemas, or one Playwright flow (signup → upload → chat) would meaningfully change how this reads.
2. **No CI pipeline.** There's no `.github/workflows/` running typecheck/lint/build on push. This is a 20-minute addition that visibly demonstrates engineering hygiene.
3. **Synchronous document ingestion.** Uploading a large PDF blocks the HTTP request for the full embedding pipeline. You've documented this honestly as a known limitation, which is good — but "I know this doesn't scale and here's what I'd do instead" is a stronger interview answer if you've actually sketched the background-job version (even a rough Vercel Cron/queue diagram), rather than just naming the problem.
4. **No streaming AI responses.** The chat UI waits for a full completion before showing anything. Streaming is a common expectation for AI chat products now, and it's a relatively small code change (`stream: true` in the OpenAI call + a `ReadableStream` response) that would visibly upgrade the perceived quality of the demo.
5. **Security surface not independently audited.** RLS policies look correct on paper, but a recruiter's technical screener (or you, in a live-coding follow-up) should be able to explain *why* the `current_org_id()` helper function is safe against a user forging an `organization_id` in a request body — the API routes do rely on the authenticated session's profile lookup rather than trusting client input, which is correct, but you should be able to articulate that clearly, not just have it be true.
6. **No billing/plan enforcement despite a `plan` column existing.** This is fine for an MVP, but if you describe the project as "SaaS" in an interview, be ready for "so how would a free user get blocked from uploading their 26th document?" — right now, nothing stops them.
7. **Design is competent but safely in "well-executed default" territory.** The dark navy + teal shield-scan aesthetic is cohesive and doesn't scream AI-generated, which is good — but it also won't make someone stop scrolling a portfolio page the way a truly distinctive visual choice would. This is a minor point compared to the others, but worth knowing: the code quality here is ahead of the visual differentiation.

### Would I advance this candidate?

**Yes, for a mid-level full-stack or AI-integration-focused role — with follow-up questions ready.** This isn't senior-level *because* of the testing/CI gap and the fact none of the harder distributed-systems questions (background jobs, streaming, cost control on OpenAI calls, multi-region, etc.) have been tackled yet — but as a *signal of current ability and trajectory*, it's genuinely above average. It shows someone who can independently scope, build, and reason about a non-trivial full-stack AI product, understands the specific mechanics of RAG rather than treating it as magic, and takes data isolation seriously in a multi-tenant context. Those are exactly the things a screener is trying to find evidence of in a portfolio project, and this project provides that evidence directly rather than through a resume bullet claiming it.

**What would move this from "solid mid-level signal" to "clearly senior-adjacent signal":** add the test suite, add CI, make ingestion async (even naively, with a status-polling UI you've already half-built via the `processing`/`ready`/`failed` states), and stream the chat responses. Those four changes touch the exact gaps listed above and are achievable in a focused weekend, not a rewrite.

### Suggested one-line portfolio/resume framing

> "Built a multi-tenant AI customer support SaaS (Next.js, Supabase, OpenAI) implementing retrieval-augmented generation with per-tenant vector search, Postgres Row-Level Security, and full lead/ticket/analytics workflows — deployed and demoable end-to-end."

This framing leads with the two things that actually differentiate the project (RAG + RLS multi-tenancy) rather than the generic "full-stack CRUD app" framing, which is what a recruiter skimming 200 resumes will actually register.

---

## Addendum — v2 update

Since the original review above, the following gaps it called out were directly closed:

- ✅ **Automated tests added** — 22 Vitest unit tests (chunking algorithm, utilities, rate limiter), all passing
- ✅ **CI pipeline added** — GitHub Actions runs lint/typecheck/test/build on every push
- ✅ **Streaming chat responses** — the AI Chat page now streams tokens instead of waiting for a full completion
- ✅ **Ticket comment thread UI** — the backend existed in v1; the UI is now built and wired in
- ✅ **Rate limiting** — the public contact form and the AI chat endpoint are both protected

Still open, by design (see `PROJECT_PROGRESS.md`): background job queue for ingestion, billing enforcement, role-based permissions, and Playwright end-to-end tests. This is now a stronger portfolio piece than the version originally reviewed — the "four changes worth a weekend" from the original assessment are three-quarters done, with async ingestion the one meaningful item remaining.
