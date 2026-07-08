# Upgrade notes

A pass over the codebase to fix real bugs, make auth resilient, and align the
landing page with the latest UI design.

## Bugs fixed

1. **Login / signup / forgot-password / reset-password crashed the whole page.**
   Each form called `createClient()` (Supabase) directly inside `handleSubmit`
   with no `try/catch`. Since `createClient()` throws synchronously when
   Supabase env vars are missing or still placeholders, clicking "Sign in" or
   "Create account" without a configured backend triggered an *unhandled
   client-side exception* — a blank white screen, not a helpful message.
   Fixed by wrapping every auth call in `try/catch` and surfacing errors as a
   toast instead. Added `isSupabaseConfigured()` (`src/lib/env.ts`) and a
   `<ConfigWarning />` banner so the auth pages now tell you *before* you
   submit that the backend isn't wired up yet, instead of failing silently.

2. **Logout button (dashboard topbar) had the same unguarded-throw bug.**
   Wrapped in `try/catch` with a toast on failure.

3. **`next build` failed unconditionally without a real `OPENAI_API_KEY`.**
   `src/lib/openai.ts` instantiated the OpenAI client at *module load time*
   (`export const openai = new OpenAI({ apiKey: requireEnv(...) })`). Any
   route that imports this file — even `/api/analytics`, which only uses it
   indirectly — crashed during Next's "Collecting page data" build step. This
   meant the project could never be deployed without production secrets
   present at build time. Fixed with a lazy `getOpenAI()` singleton that only
   validates the key on first real use, so the build always succeeds and a
   missing key surfaces as a normal, catchable runtime error on the specific
   request that needed it.

4. **Password-reset emails could point at the wrong domain.**
   `emailRedirectTo` / `redirectTo` used `process.env.NEXT_PUBLIC_APP_URL`,
   which silently breaks if that var doesn't match the actual deployment URL
   (e.g. a Vercel preview). Switched to `window.location.origin`, which is
   always correct.

5. Minor: signup/reset-password now validate the 8-character minimum
   client-side before hitting the network, instead of relying solely on the
   HTML `minLength` attribute (which some browsers/autofill flows bypass).

## UI updates (landing page)

Rebuilt to match the new design direction:
- **Hero**: replaced the abstract "shield scan" animation with a live chat
  mockup showing a real grounded answer + cited sources, plus stat pills,
  dual CTAs, and a trust-logo row.
- **Features**: condensed to a 5-item single-row grid (AI Copilot, Knowledge
  Base, Ticketing, Leads & CRM, Analytics) with icon badges.
- **FAQ**: accordion now uses a plus/minus toggle (was a rotating chevron),
  each item has `aria-controls`/`role="region"` wired up correctly, and it's
  paired with a RAG explainer side panel.
- **Contact**: added a three-item trust row (response time, trial terms,
  security) and more defensive error handling that reads the API's actual
  JSON error message instead of a generic string.
- **Footer**: added the product tagline and social links.
- Added `src/app/error.tsx`, a themed error boundary, as a safety net for
  any error that still slips through elsewhere in the app.

## Verified

- `npx tsc --noEmit` — clean
- `npx eslint src` — clean
- `npx vitest run` — 22/22 tests passing
- `npx next build` — succeeds (previously failed without live OpenAI creds)

---

## Follow-up pass — login/signup polish + Groq support

### 1. Login / signup: validation + success feedback
- Added `src/lib/validation.ts` — shared email/password checks used by both
  forms (`isValidEmail`, `checkPasswordStrength`, `validateLoginForm`,
  `validateSignupForm`). Runs *before* the network call, so bad input (blank
  fields, malformed email, weak password) gets an instant, specific toast
  instead of a vague Supabase error or nothing at all.
- Password rule for signup: 8+ characters **and** at least one letter and one
  number (was just "8 characters").
- **Login**: on success you now get a `"Login successful"` toast, then a
  short 600ms pause before redirecting to `/dashboard` (previously it
  redirected instantly, so any confirmation would have been invisible — the
  page was unmounted before you could see it).
- **Signup**: on success you now get a `"Signup successful"` toast *in
  addition to* the existing "check your inbox" screen.
- Inputs are `.trim()`-ed before being sent to Supabase (stray whitespace in
  email/name fields was previously sent as-is).

### 2. AI Assist not responding (Groq key)
Root cause: `src/lib/openai.ts` was hard-wired to OpenAI's endpoint and a
GPT model name. Dropping a **Groq** key into `OPENAI_API_KEY` failed two ways:
1. The request still went to `api.openai.com`, so a Groq key was rejected as
   unauthorized.
2. Even pointed at the right host, `gpt-4o-mini` doesn't exist on Groq.
3. Knowledge-base embeddings would also fail — **Groq has no embeddings
   endpoint at all**, so RAG search would break even if chat worked.

Fixed by:
- Added `getAIProvider()` in `src/lib/env.ts` — reads `AI_PROVIDER`
  (`"openai"` or `"groq"`), or auto-detects Groq when `GROQ_API_KEY` is set
  and `OPENAI_API_KEY` isn't.
- `src/lib/openai.ts` now builds the chat client with the right `baseURL`
  and default model per provider (`https://api.groq.com/openai/v1` +
  `llama-3.3-70b-versatile` for Groq).
- Embeddings always use OpenAI specifically (Groq can't do them). If no
  OpenAI key is configured, `createEmbedding(s)` now return `null` instead of
  throwing, and `src/lib/rag.ts` transparently falls back to a keyword
  (`ILIKE`) search over `kb_chunks` so the knowledge base still returns
  answers — just without semantic ranking — on a Groq-only setup.
- **To use Groq**: set `GROQ_API_KEY` (see `.env.example`). Chat will work
  immediately. If you also want proper semantic KB search, additionally set
  `OPENAI_API_KEY` (used only for embeddings in that case).

### Verified again
- `npx tsc --noEmit` — clean
- `npx vitest run` — 22/22 passing
- `npx next build` — compiles (the only failure seen in the sandbox was
  Google Fonts being unreachable from the build container — a sandbox
  network restriction, not a code issue; it will build fine with normal
  internet access).

