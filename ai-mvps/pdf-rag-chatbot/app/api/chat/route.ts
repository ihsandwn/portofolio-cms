import { NextRequest, NextResponse } from 'next/server';
import { z } from 'zod';
import { embedText, streamGroundedAnswer } from '@/lib/gemini';
import { citedExcerpts, formatCitations, truncateToWords } from '@/lib/rag';
import { RateLimiter } from '@/lib/rate-limit';
import { documentExists, ownerKeyFrom, retrieveDocumentChunks } from '@/lib/storage';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';
const schema = z.object({ documentId: z.string().uuid(), question: z.string().trim().min(1).max(2_000), language: z.enum(['en', 'id']).default('en'), includeSources: z.boolean().default(false) });
const limiter = new RateLimiter(Number(process.env.CHAT_RATE_LIMIT ?? 60), 60_000);

function clientKey(request: NextRequest): string {
  const forwarded = request.headers.get('x-forwarded-for');
  if (forwarded) return forwarded.split(',')[0].trim();
  return request.headers.get('x-real-ip') ?? 'unknown';
}

export async function POST(request: NextRequest) {
  const ownerKey = await ownerKeyFrom(request);
  if (!ownerKey) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
  if (!limiter.check(clientKey(request)).allowed) {
    return NextResponse.json({ error: 'Rate limit exceeded' }, { status: 429 });
  }
  try {
    const input = schema.parse(await request.json());
    if (!await documentExists(input.documentId, ownerKey)) return NextResponse.json({ error: 'Document unavailable' }, { status: 404 });
    const matches = await retrieveDocumentChunks(input.documentId, ownerKey, await embedText(input.question));
    const missing = input.language === 'id' ? 'Bukti terkait tidak ditemukan dalam dokumen.' : 'I cannot find that in the document.';
    const headers = {
      'Content-Type': (input.includeSources ? 'application/x-ndjson' : 'text/plain') + '; charset=utf-8',
      'Cache-Control': 'no-store, no-transform',
    };
    const finish = (answer: string) => {
      const sources = citedExcerpts(answer, matches);
      const text = sources.length ? answer : missing;
      return input.includeSources
        ? JSON.stringify({ answer: text, sources }) + '\n'
        : text + (sources.length ? '\n\nSources: ' + formatCitations(matches.filter(m => sources.some(s => s.index === m.index))) : '');
    };
    if (!matches.length) return new NextResponse(finish(''), { headers });
    const context = matches.map(chunk => `[p. ${chunk.page}, chunk ${chunk.index}] ${truncateToWords(chunk.text, 300)}`).join('\n\n');
    const stream = await streamGroundedAnswer(context, input.question, input.language);
    const encoder = new TextEncoder();
    const body = new ReadableStream({
      async start(controller) {
        try {
          let answer = '';
          for await (const chunk of stream) {
            const delta = chunk.text();
            answer += delta;
            if (input.includeSources) controller.enqueue(encoder.encode(JSON.stringify({ delta }) + '\n'));
          }
          controller.enqueue(encoder.encode(finish(answer.trim())));
          controller.close();
        } catch {
          controller.error(new Error('Generation failed'));
        }
      },
    });
    return new NextResponse(body, { headers });
  } catch (error) {
    if (error instanceof z.ZodError) return NextResponse.json({ error: 'Invalid request' }, { status: 400 });
    return NextResponse.json({ error: 'Unable to answer request' }, { status: 500 });
  }
}
