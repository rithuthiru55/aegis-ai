import mammoth from 'mammoth';

/**
 * Extracts raw text from an uploaded file buffer based on its type.
 */
export async function extractText(buffer: Buffer, fileType: 'pdf' | 'docx' | 'txt'): Promise<string> {
  if (fileType === 'txt') {
    return buffer.toString('utf-8');
  }

  if (fileType === 'docx') {
    const result = await mammoth.extractRawText({ buffer });
    return result.value;
  }

  if (fileType === 'pdf') {
    // Lazy import avoids pdf-parse's debug entrypoint running at module load time.
    const pdfParse = (await import('pdf-parse')).default;
    const result = await pdfParse(buffer);
    return result.text;
  }

  throw new Error(`Unsupported file type: ${fileType}`);
}

/**
 * Splits text into overlapping chunks suitable for embedding.
 * Uses a sliding window over paragraphs so sentences are rarely cut mid-thought.
 */
export function chunkText(text: string, maxChars = 1200, overlapChars = 200): string[] {
  const cleaned = text.replace(/\r\n/g, '\n').replace(/\n{3,}/g, '\n\n').trim();
  if (cleaned.length === 0) return [];

  const paragraphs = cleaned.split(/\n\n+/).filter((p) => p.trim().length > 0);
  const chunks: string[] = [];
  let current = '';

  for (const paragraph of paragraphs) {
    if ((current + '\n\n' + paragraph).length > maxChars && current.length > 0) {
      chunks.push(current.trim());
      // start new chunk with overlap from the tail of the previous one
      const overlap = current.slice(Math.max(0, current.length - overlapChars));
      current = overlap + '\n\n' + paragraph;
    } else {
      current = current ? current + '\n\n' + paragraph : paragraph;
    }

    // Hard-split any single paragraph that's longer than maxChars on its own.
    while (current.length > maxChars * 1.5) {
      chunks.push(current.slice(0, maxChars).trim());
      current = current.slice(maxChars - overlapChars);
    }
  }

  if (current.trim().length > 0) chunks.push(current.trim());
  return chunks;
}

export function detectFileType(fileName: string, mimeType: string): 'pdf' | 'docx' | 'txt' | null {
  const ext = fileName.split('.').pop()?.toLowerCase();
  if (ext === 'pdf' || mimeType === 'application/pdf') return 'pdf';
  if (ext === 'docx' || mimeType.includes('wordprocessingml')) return 'docx';
  if (ext === 'txt' || mimeType === 'text/plain') return 'txt';
  return null;
}
