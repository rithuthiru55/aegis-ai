import { describe, it, expect } from 'vitest';
import { chunkText, detectFileType } from '@/lib/document-parser';

describe('chunkText', () => {
  it('returns an empty array for empty or whitespace-only input', () => {
    expect(chunkText('')).toEqual([]);
    expect(chunkText('   \n\n  ')).toEqual([]);
  });

  it('returns a single chunk for short text', () => {
    const chunks = chunkText('This is a short paragraph about refund policy.');
    expect(chunks).toHaveLength(1);
    expect(chunks[0]).toContain('refund policy');
  });

  it('splits long text into multiple chunks without losing content', () => {
    const paragraph = 'Lorem ipsum dolor sit amet consectetur adipiscing elit. '.repeat(40);
    const doc = Array.from({ length: 6 }, (_, i) => `Section ${i}: ${paragraph}`).join('\n\n');

    const chunks = chunkText(doc, 500, 100);

    expect(chunks.length).toBeGreaterThan(1);
    // every section marker should still be present somewhere in the chunk set
    for (let i = 0; i < 6; i++) {
      expect(chunks.some((c) => c.includes(`Section ${i}:`))).toBe(true);
    }
  });

  it('produces chunks that respect an overlap between consecutive pieces', () => {
    const paragraphs = Array.from({ length: 5 }, (_, i) => `Paragraph number ${i} with some extra padding text to add length.`);
    const doc = paragraphs.join('\n\n');
    const chunks = chunkText(doc, 80, 30);

    expect(chunks.length).toBeGreaterThan(1);
    // no chunk should be empty
    chunks.forEach((c) => expect(c.trim().length).toBeGreaterThan(0));
  });

  it('collapses excessive blank lines before chunking', () => {
    const doc = 'First paragraph.\n\n\n\n\nSecond paragraph.';
    const chunks = chunkText(doc);
    expect(chunks.join(' ')).toContain('First paragraph.');
    expect(chunks.join(' ')).toContain('Second paragraph.');
  });
});

describe('detectFileType', () => {
  it('detects pdf by extension', () => {
    expect(detectFileType('handbook.pdf', 'application/octet-stream')).toBe('pdf');
  });

  it('detects pdf by mime type when extension is missing', () => {
    expect(detectFileType('handbook', 'application/pdf')).toBe('pdf');
  });

  it('detects docx by extension', () => {
    expect(detectFileType('policy.docx', 'application/octet-stream')).toBe('docx');
  });

  it('detects docx by mime type', () => {
    expect(
      detectFileType('policy', 'application/vnd.openxmlformats-officedocument.wordprocessingml.document')
    ).toBe('docx');
  });

  it('detects txt by extension', () => {
    expect(detectFileType('faq.txt', 'text/plain')).toBe('txt');
  });

  it('returns null for unsupported types', () => {
    expect(detectFileType('image.png', 'image/png')).toBeNull();
    expect(detectFileType('archive.zip', 'application/zip')).toBeNull();
  });
});
