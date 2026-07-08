import OpenAI from 'openai';
import { requireEnv, optionalEnv, getAIProvider } from '@/lib/env';

/**
 * Aegis talks to an OpenAI-*compatible* chat completions API. That includes
 * OpenAI itself, but also providers like Groq that implement the same
 * `/chat/completions` shape at a different base URL. Which one is used is
 * decided by `getAIProvider()` (see lib/env.ts).
 *
 * IMPORTANT — Groq does not offer an embeddings endpoint. Embeddings (used
 * for knowledge-base semantic search) always go through OpenAI. If you're
 * running on a Groq-only key, set OPENAI_API_KEY too (even a low-cost/free
 * OpenAI key) to keep the knowledge base working, or leave it unset and the
 * app will fall back to plain keyword search automatically — see lib/rag.ts.
 */

let cachedChatClient: OpenAI | null = null;
let cachedEmbeddingClient: OpenAI | null = null;

const GROQ_BASE_URL = 'https://api.groq.com/openai/v1';
const OPENAI_BASE_URL = 'https://api.openai.com/v1';

const DEFAULT_CHAT_MODEL: Record<'openai' | 'groq', string> = {
  openai: 'gpt-4o-mini',
  groq: 'llama-3.3-70b-versatile',
};

/**
 * Lazily create the chat-completions client on first use instead of at
 * module load. Instantiating eagerly throws the moment this file is
 * imported, which crashes `next build`'s "collect page data" step and any
 * route that merely imports this module. Deferring the check to first use
 * means the build always succeeds, and a missing/placeholder key only
 * surfaces as a normal, catchable error on the request that actually needs it.
 */
export function getChatClient(): OpenAI {
  if (cachedChatClient) return cachedChatClient;

  const provider = getAIProvider();

  if (provider === 'groq') {
    const apiKey = requireEnv(process.env.GROQ_API_KEY, 'GROQ_API_KEY');
    cachedChatClient = new OpenAI({
      apiKey,
      baseURL: optionalEnv(process.env.GROQ_BASE_URL, GROQ_BASE_URL),
    });
    return cachedChatClient;
  }

  const apiKey = requireEnv(process.env.OPENAI_API_KEY, 'OPENAI_API_KEY');
  cachedChatClient = new OpenAI({
    apiKey,
    baseURL: optionalEnv(process.env.OPENAI_BASE_URL, OPENAI_BASE_URL),
  });
  return cachedChatClient;
}

/** @deprecated use getChatClient() — kept so any older imports still compile. */
export const getOpenAI = getChatClient;

export const CHAT_MODEL = (() => {
  const provider = getAIProvider();
  const envModel = provider === 'groq' ? process.env.GROQ_CHAT_MODEL : process.env.OPENAI_CHAT_MODEL;
  return optionalEnv(envModel, DEFAULT_CHAT_MODEL[provider]);
})();

export const EMBEDDING_MODEL = optionalEnv(process.env.OPENAI_EMBEDDING_MODEL, 'text-embedding-3-small');

/**
 * Embeddings ALWAYS go through OpenAI, regardless of which provider is
 * serving chat completions — Groq has no embeddings endpoint. Returns null
 * (rather than throwing) when no usable OpenAI key is configured, so callers
 * can fall back to keyword search instead of crashing the whole chat request.
 */
function getEmbeddingClientOrNull(): OpenAI | null {
  if (cachedEmbeddingClient) return cachedEmbeddingClient;

  const apiKey = process.env.OPENAI_API_KEY;
  if (!apiKey || apiKey.trim().length === 0) return null;

  try {
    // Reuses requireEnv purely for its placeholder-detection; a throw here
    // just means "not configured", which we treat as null.
    requireEnv(apiKey, 'OPENAI_API_KEY');
  } catch {
    return null;
  }

  cachedEmbeddingClient = new OpenAI({
    apiKey,
    baseURL: optionalEnv(process.env.OPENAI_BASE_URL, OPENAI_BASE_URL),
  });
  return cachedEmbeddingClient;
}

export function embeddingsAvailable(): boolean {
  return getEmbeddingClientOrNull() !== null;
}

/** Returns null instead of throwing when embeddings aren't configured (e.g. Groq-only setups). */
export async function createEmbedding(input: string): Promise<number[] | null> {
  const client = getEmbeddingClientOrNull();
  if (!client) return null;

  const response = await client.embeddings.create({
    model: EMBEDDING_MODEL,
    input: input.replace(/\n/g, ' ').trim(),
  });
  return response.data[0].embedding;
}

/** Returns null instead of throwing when embeddings aren't configured (e.g. Groq-only setups). */
export async function createEmbeddings(inputs: string[]): Promise<number[][] | null> {
  if (inputs.length === 0) return [];
  const client = getEmbeddingClientOrNull();
  if (!client) return null;

  const response = await client.embeddings.create({
    model: EMBEDDING_MODEL,
    input: inputs.map((i) => i.replace(/\n/g, ' ').trim()),
  });
  return response.data.map((d) => d.embedding);
}

export const SYSTEM_PROMPT = `You are Aegis, an AI customer support agent embedded in a company's help desk.

Rules:
- Answer using ONLY the "Knowledge base context" provided below when it is relevant to the question.
- If the context does not contain the answer, say so honestly and offer to create a support ticket instead of guessing.
- Be concise, warm, and professional. Use plain language, not corporate jargon.
- Never invent policies, prices, or facts that are not in the provided context.
- If the customer expresses frustration or asks for a human, acknowledge it and suggest escalating to a ticket.
- Format answers with short paragraphs or bullet points when listing steps.`;

export function buildContextBlock(chunks: { content: string; file_name: string; similarity: number }[]) {
  if (chunks.length === 0) {
    return 'No relevant knowledge base articles were found for this question.';
  }
  return chunks
    .map(
      (c, i) =>
        `[Source ${i + 1} — ${c.file_name} (relevance ${(c.similarity * 100).toFixed(0)}%)]\n${c.content}`
    )
    .join('\n\n---\n\n');
}
