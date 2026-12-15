import { describe, expect, it } from 'vitest';
import { calculateDeadline, chunkPages, citedExcerpts, cosineSimilarity, retrieveChunks } from './rag';
import { hasPdfMagicBytes } from './pdf-processor';
import { RateLimiter } from './rate-limit';

describe('RAG utilities', () => {
  it('chunks pages with stable page and chunk citations', () => {
    const chunks = chunkPages([{ page: 2, text: 'one two three four five six' }], 18, 4);
    expect(chunks.length).toBeGreaterThan(1);
    expect(chunks[0]).toMatchObject({ page: 2, index: 1 });
    expect(chunks[1].text).toContain('four');
  });

  it('computes cosine similarity and retrieves highest score', () => {
    expect(cosineSimilarity([1, 0], [1, 0])).toBe(1);
    const result = retrieveChunks([
      { index: 1, page: 1, text: 'wrong', embedding: [0, 1] },
      { index: 2, page: 2, text: 'right', embedding: [1, 0] },
    ], [1, 0], 1);
    expect(result[0].text).toBe('right');
  });
});

describe('input and resource controls', () => {
  it('requires PDF magic bytes', () => {
    expect(hasPdfMagicBytes(Buffer.from('%PDF-1.7'))).toBe(true);
    expect(hasPdfMagicBytes(Buffer.from('not pdf'))).toBe(false);
  });

  it('verifies rate limiter bounds', () => {
    const limiter = new RateLimiter(2, 1_000);
    expect(limiter.check('ip', 0).allowed).toBe(true);
    expect(limiter.check('ip', 1).allowed).toBe(true);
    expect(limiter.check('ip', 2).allowed).toBe(false);
    expect(limiter.check('ip', 1_001).allowed).toBe(true);
  });

  it('stores state across the same key in one window', () => {
    const limiter = new RateLimiter(3, 5_000, () => 500);
    expect(limiter.check('user-a').allowed).toBe(true);
    expect(limiter.check('user-a').allowed).toBe(true);
    expect(limiter.check('user-a').allowed).toBe(true);
    expect(limiter.check('user-a').allowed).toBe(false);
  });
});

describe('supplier worksheet', () => {
  it('uses only retrieved pages, never exposes vectors or accepts ungrounded page references', () => {
    const matches = [
      { page: 2, index: 7, score: 0.8, text: 'Pay in 14 days.', embedding: [1] },
      { page: 4, index: 8, score: 0.6, text: 'Send photos.' },
    ];
    expect(citedExcerpts('Payment [p. 2] [p.2]', matches)).toEqual([{ page: 2, index: 7, text: 'Pay in 14 days.' }]);
    expect(citedExcerpts('Claims [p. 3] and [p. 2]', matches)).toEqual([]);
    expect(citedExcerpts('NO_EVIDENCE', matches)).toEqual([]);
  });

  it('adds whole hours and days, including leap days, rejecting incomplete input', () => {
    expect(calculateDeadline('2028-02-28T09:30', '1', 'days')).toBe('2028-02-29 09:30');
    expect(calculateDeadline('2026-12-31T23:00', '3', 'hours')).toBe('2027-01-01 02:00');
    expect(calculateDeadline('2026-02-30T09:30', '4', 'days')).toBe('');
    expect(calculateDeadline('2026-02-28T09:30', '-4', 'hours')).toBe('');
  });
});
