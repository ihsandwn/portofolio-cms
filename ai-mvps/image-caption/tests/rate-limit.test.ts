import { describe, expect, it, vi } from 'vitest';
import { NextRequest, NextResponse } from 'next/server';
import { withRateLimit } from '../lib/rate-limit';

const ok = () => NextResponse.json({ ok: true });

function captionRequest(ip?: string) {
  return new NextRequest('http://localhost/api/caption', {
    method: 'POST',
    headers: ip ? { 'x-forwarded-for': ip } : {},
  });
}

describe('withRateLimit for /api/caption', () => {
  it('allows requests within budget and answers 429 past 30 req/min', async () => {
    const ip = '192.0.2.1';
    for (let i = 0; i < 30; i += 1) {
      const result = await withRateLimit(captionRequest(ip), ok);
      expect(result?.status).toBe(200);
    }
    const limited = await withRateLimit(captionRequest(ip), ok);
    expect(limited?.status).toBe(429);
  });

  it('only releases the requests that have aged out of the sliding window', async () => {
    const request = captionRequest('192.0.2.2');
    const clock = vi.spyOn(Date, 'now');
    try {
      clock.mockReturnValue(0);
      await withRateLimit(request, ok);
      clock.mockReturnValue(30_000);
      for (let i = 0; i < 29; i++) await withRateLimit(request, ok);
      clock.mockReturnValue(60_001);
      expect((await withRateLimit(request, ok))?.status).toBe(200);
      expect((await withRateLimit(request, ok))?.status).toBe(429);
    } finally {
      clock.mockRestore();
    }
  });

  it('passes through paths without a configured handler', async () => {
    const request = new NextRequest('http://localhost/', { method: 'GET' });
    const result = await withRateLimit(request, ok);
    expect(result?.status).toBe(200);
  });
});
