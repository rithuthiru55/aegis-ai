/**
 * Fail fast with a human-readable message instead of the cryptic errors
 * Supabase/OpenAI SDKs throw when a variable is missing, blank, or still
 * set to the placeholder value from .env.example.
 */
const PLACEHOLDER_MARKERS = ['your-', 'placeholder', 'sk-your', 'sb_publishable_your', 'sb_secret_your'];

function looksLikePlaceholder(value: string) {
  const lower = value.toLowerCase();
  return PLACEHOLDER_MARKERS.some((marker) => lower.includes(marker));
}

export function requireEnv(value: string | undefined, name: string): string {
  if (!value || value.trim().length === 0) {
    throw new Error(
      `[Aegis AI] Missing environment variable "${name}".\n` +
        `Copy .env.example to .env.local, fill in your real ${name} value, and restart the dev server (Ctrl+C, then "npm run dev").`
    );
  }

  if (looksLikePlaceholder(value)) {
    throw new Error(
      `[Aegis AI] Environment variable "${name}" is still set to a placeholder value ("${value}").\n` +
        `Open .env.local and replace it with your real ${name}, then restart the dev server.`
    );
  }

  return value;
}

export function optionalEnv(value: string | undefined, fallback: string): string {
  if (!value || value.trim().length === 0 || looksLikePlaceholder(value)) return fallback;
  return value;
}

/**
 * Client-safe, non-throwing check for whether Supabase has been configured
 * with real credentials. NEXT_PUBLIC_* vars are inlined at build time, so
 * this is safe to call from client components. Use this to show a helpful
 * inline message *before* a user submits a form, instead of letting
 * requireEnv() throw mid-submit and crash the page.
 */
export function isSupabaseConfigured(): boolean {
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const key = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;
  if (!url || !key || url.trim().length === 0 || key.trim().length === 0) return false;
  if (looksLikePlaceholder(url) || looksLikePlaceholder(key)) return false;
  return true;
}

export type AIProvider = 'openai' | 'groq';

/**
 * Which LLM provider to use for chat completions.
 *
 * Resolution order:
 *  1. Explicit `AI_PROVIDER` env var ("openai" | "groq").
 *  2. Auto-detect: if a real (non-placeholder) `GROQ_API_KEY` is present and no
 *     real `OPENAI_API_KEY` is set, assume Groq. Otherwise default to OpenAI.
 *
 * This lets a Groq key "just work" by only setting GROQ_API_KEY, without
 * requiring the person to also know to flip a provider switch.
 */
export function getAIProvider(): AIProvider {
  const explicit = process.env.AI_PROVIDER?.trim().toLowerCase();
  if (explicit === 'groq' || explicit === 'openai') return explicit;

  const hasGroqKey = !!process.env.GROQ_API_KEY && !looksLikePlaceholder(process.env.GROQ_API_KEY);
  const hasOpenAIKey = !!process.env.OPENAI_API_KEY && !looksLikePlaceholder(process.env.OPENAI_API_KEY);

  if (hasGroqKey && !hasOpenAIKey) return 'groq';
  return 'openai';
}

/** Turn any thrown value (Error, string, etc.) into a readable message for a toast. */
export function toErrorMessage(err: unknown, fallback = 'Something went wrong. Please try again.'): string {
  if (err instanceof Error) return err.message;
  if (typeof err === 'string') return err;
  return fallback;
}
