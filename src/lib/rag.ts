import { createServiceClient } from '@/lib/supabase/server';
import { createEmbedding, createEmbeddings } from '@/lib/openai';
import { chunkText, extractText } from '@/lib/document-parser';

type RetrievedChunk = {
  id: string;
  document_id: string;
  content: string;
  similarity: number;
  file_name: string;
};

const STOPWORDS = new Set([
  'the', 'a', 'an', 'is', 'are', 'was', 'were', 'be', 'been', 'to', 'of', 'in', 'on', 'for',
  'and', 'or', 'do', 'does', 'did', 'how', 'what', 'why', 'when', 'where', 'can', 'i', 'my',
  'me', 'you', 'your', 'it', 'that', 'this', 'with', 'about', 'we', 'our',
]);

/**
 * Naive keyword-based fallback used when semantic search isn't available
 * (no OpenAI embedding key configured — e.g. Groq-only setups, since Groq
 * has no embeddings endpoint). Scores chunks by how many distinct query
 * keywords they contain, which is far cruder than vector similarity but
 * keeps the knowledge base usable instead of returning nothing.
 */
async function keywordSearchChunks(
  query: string,
  organizationId: string,
  matchCount: number
): Promise<RetrievedChunk[]> {
  const supabase = createServiceClient();

  const keywords = Array.from(
    new Set(
      query
        .toLowerCase()
        .replace(/[^a-z0-9\s]/g, ' ')
        .split(/\s+/)
        .filter((w) => w.length > 2 && !STOPWORDS.has(w))
    )
  ).slice(0, 8);

  if (keywords.length === 0) return [];

  const orFilter = keywords.map((k) => `content.ilike.%${k}%`).join(',');

  const { data, error } = await supabase
    .from('kb_chunks')
    .select('id, document_id, content, kb_documents(file_name)')
    .eq('organization_id', organizationId)
    .or(orFilter)
    .limit(50);

  if (error) {
    console.error('keyword fallback search failed', error);
    return [];
  }

  const scored: RetrievedChunk[] = (data ?? []).map((row: any) => {
    const lowerContent = String(row.content).toLowerCase();
    const hits = keywords.filter((k) => lowerContent.includes(k)).length;
    return {
      id: row.id,
      document_id: row.document_id,
      content: row.content,
      file_name: row.kb_documents?.file_name ?? 'Unknown source',
      similarity: hits / keywords.length,
    };
  });

  return scored
    .filter((r: RetrievedChunk) => r.similarity > 0)
    .sort((a: RetrievedChunk, b: RetrievedChunk) => b.similarity - a.similarity)
    .slice(0, matchCount);
}

/**
 * Retrieves the most relevant knowledge-base chunks for a query, scoped to one organization.
 * Uses vector similarity search when an embedding provider is configured, and
 * automatically falls back to keyword search otherwise (e.g. Groq-only setups).
 */
export async function retrieveRelevantChunks(
  query: string,
  organizationId: string,
  matchCount = 5
): Promise<RetrievedChunk[]> {
  const supabase = createServiceClient();
  const queryEmbedding = await createEmbedding(query);

  if (!queryEmbedding) {
    return keywordSearchChunks(query, organizationId, matchCount);
  }

  const { data, error } = await supabase.rpc('match_kb_chunks', {
    query_embedding: queryEmbedding,
    match_org_id: organizationId,
    match_count: matchCount,
    match_threshold: 0.5,
  });

  if (error) {
    console.error('match_kb_chunks failed', error);
    return keywordSearchChunks(query, organizationId, matchCount);
  }

  return data ?? [];
}

/**
 * Full ingestion pipeline: extract text -> chunk -> embed -> persist.
 * Runs after a file has been uploaded to Supabase Storage.
 */
export async function processDocument(params: {
  documentId: string;
  organizationId: string;
  buffer: Buffer;
  fileType: 'pdf' | 'docx' | 'txt';
}) {
  const supabase = createServiceClient();
  const { documentId, organizationId, buffer, fileType } = params;

  try {
    const text = await extractText(buffer, fileType);
    const chunks = chunkText(text);

    if (chunks.length === 0) {
      await supabase
        .from('kb_documents')
        .update({ status: 'failed', error_message: 'No extractable text was found in this file.' })
        .eq('id', documentId);
      return;
    }

    // Embed in batches to stay within API request limits.
    const BATCH_SIZE = 50;
    let processed = 0;

    for (let i = 0; i < chunks.length; i += BATCH_SIZE) {
      const batch = chunks.slice(i, i + BATCH_SIZE);
      // null when no OpenAI embedding key is configured (e.g. Groq-only
      // setups) — chunks are still stored so keyword fallback search works.
      const embeddings = await createEmbeddings(batch);

      const rows = batch.map((content, idx) => ({
        document_id: documentId,
        organization_id: organizationId,
        content,
        chunk_index: i + idx,
        token_count: Math.ceil(content.length / 4),
        embedding: embeddings ? embeddings[idx] : null,
      }));

      const { error: insertError } = await supabase.from('kb_chunks').insert(rows);
      if (insertError) throw insertError;
      processed += batch.length;
    }

    await supabase
      .from('kb_documents')
      .update({ status: 'ready', chunk_count: processed })
      .eq('id', documentId);
  } catch (err) {
    console.error('processDocument failed', err);
    await supabase
      .from('kb_documents')
      .update({
        status: 'failed',
        error_message: err instanceof Error ? err.message : 'Unknown processing error',
      })
      .eq('id', documentId);
  }
}
