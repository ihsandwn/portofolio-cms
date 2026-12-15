import { afterAll, afterEach, beforeAll, describe, expect, it, vi } from 'vitest';

const { embedText, streamGroundedAnswer } = vi.hoisted(() => ({
  embedText: vi.fn(),
  streamGroundedAnswer: vi.fn(),
}));

vi.mock('@/lib/gemini', () => ({ embedText, streamGroundedAnswer }));
vi.mock('@/lib/db', () => ({ query: (sql: string, values?: unknown[]) => db.query(sql, values) }));

import { PGlite } from '@electric-sql/pglite';
import { vector } from '@electric-sql/pglite-pgvector';
import { readFileSync } from 'node:fs';
import { NextRequest } from 'next/server';
import { POST as chat } from '../chat/route';
const db = new PGlite({ extensions: { vector } });
const embedding = [1, ...Array(3071).fill(0)];
const TOKEN_A = 'a'.repeat(64);
const TOKEN_B = 'b'.repeat(64);

// Laravel is the only authority for sessions: every verify call is answered by this stub.
const laravelStub = () => vi.fn(async (_url: string, init?: RequestInit) => {
  const body = JSON.parse(String(init?.body ?? '{}'));
  const valid = /^[A-Za-z0-9]{64}$/.test(String(body.token ?? ''));
  return new Response(JSON.stringify(valid
    ? { valid: true, audience: AUDIENCE, expires_at: Math.floor(Date.now() / 1000) + 600 }
    : { valid: false }), { status: 200 });
});

beforeAll(async () => {
  process.env.LARAVEL_API_URL = 'https://laravel.test';
  process.env.MVP_APP_SECRET = 's'.repeat(40);
  vi.stubGlobal('fetch', laravelStub());
  await db.exec(readFileSync('db/schema.sql', 'utf8'));
}, 30_000);
afterAll(() => { db.close(); vi.unstubAllGlobals(); });

import { POST } from './route';
import { documentCount } from '@/lib/storage';
import { AUDIENCE, COOKIE_NAME, exchangeCode, verifySession } from '@/lib/laravel-auth';

function pdf(text: string): Buffer {
  const stream = `BT /F1 18 Tf 72 720 Td (${text}) Tj ET`;
  const objects = [
    '<</Type/Catalog/Pages 2 0 R>>',
    '<</Type/Pages/Kids[3 0 R]/Count 1>>',
    '<</Type/Page/Parent 2 0 R/MediaBox[0 0 612 792]/Contents 4 0 R/Resources<</Font<</F1 5 0 R>>>>>>',
    `<</Length ${stream.length}>>\nstream\n${stream}\nendstream`,
    '<</Type/Font/Subtype/Type1/BaseFont/Helvetica>>',
  ];
  let out = '%PDF-1.4\n';
  const offsets = objects.map((body, i) => {
    const offset = out.length;
    out += `${i + 1} 0 obj\n${body}\nendobj\n`;
    return offset;
  });
  const xref = out.length;
  out += `xref\n0 ${objects.length + 1}\n0000000000 65535 f \n`;
  out += offsets.map((o) => `${String(o).padStart(10, '0')} 00000 n \n`).join('');
  out += `trailer<</Size ${objects.length + 1}/Root 1 0 R>>\nstartxref\n${xref}\n%%EOF`;
  return Buffer.from(out, 'latin1');
}

function upload(name = 'guide.pdf', token: string | null = TOKEN_A) {
  const form = new FormData();
  form.append('file', new File([new Uint8Array(pdf('Llamas live in the Andes'))], name, { type: 'application/pdf' }));
  return POST(new NextRequest('http://localhost/api/upload', {
    method: 'POST',
    body: form,
    headers: token ? { cookie: `${COOKIE_NAME}=${token}` } : {},
  }));
}

afterEach(() => { vi.restoreAllMocks(); embedText.mockReset(); streamGroundedAnswer.mockReset(); vi.stubGlobal('fetch', laravelStub()); });

it('accepts only live Laravel sessions for this app on exchange and verification', async () => {
  const code = 'c'.repeat(48);
  const now = Math.floor(Date.now() / 1000);
  const session = { token: TOKEN_A, valid: true, audience: AUDIENCE, expires_at: now + 600 };
  vi.stubGlobal('fetch', async () => Response.json(session));
  expect(await exchangeCode(code)).toEqual({ token: TOKEN_A, expiresAt: session.expires_at });
  expect(await verifySession(TOKEN_A)).toEqual({ expiresAt: session.expires_at, templateType: 'editorial' });

  for (const invalid of [{ audience: 'hr-screening' }, { expires_at: now - 1 }, { expires_at: now + 600.5 }]) {
    vi.stubGlobal('fetch', async () => Response.json({ ...session, ...invalid }));
    expect(await exchangeCode(code)).toBeNull();
    expect(await verifySession(TOKEN_A)).toBeNull();
  }
});

describe('POST /api/upload', () => {
  it('parses a real PDF, embeds its text and stores the document', async () => {
    embedText.mockResolvedValue(embedding);
    const before = await documentCount();

    const response = await upload('my guide.pdf');

    expect(response.status).toBe(200);
    await expect(response.json()).resolves.toMatchObject({
      success: true,
      document: { filename: 'my_guide.pdf', chunkCount: 1 },
    });
    expect(embedText).toHaveBeenCalledWith(expect.stringContaining('Llamas live in the Andes'));
    expect(await documentCount()).toBe(before + 1);
  });

  it('chats using persisted upload, blocks another owner and missing auth', async () => {
    embedText.mockResolvedValue(embedding);
    streamGroundedAnswer.mockResolvedValue((async function* () { yield { text: () => 'Llamas live in the Andes [p. 1].' }; })());
    const uploaded = await (await upload()).json();
    const request = (token?: string) => new NextRequest('http://localhost/api/chat', {
      method: 'POST', body: JSON.stringify({ documentId: uploaded.document.id, question: 'Where do llamas live?' }),
      headers: token ? { cookie: `${COOKIE_NAME}=${token}` } : {},
    });
    const response = await chat(request(TOKEN_A));
    expect(response.status).toBe(200);
    expect(await response.text()).toContain('Sources: p.1');
    expect((await chat(request(TOKEN_B))).status).toBe(404);
    expect((await chat(request())).status).toBe(401);
  });

  it('streams safe excerpts from the uploaded PDF and handles missing evidence', async () => {
    embedText.mockResolvedValue(embedding);
    const uploaded = await (await upload()).json();
    const ask = async (answer: string) => {
      streamGroundedAnswer.mockResolvedValue((async function* () { yield { text: () => answer }; })());
      const response = await chat(new NextRequest('http://localhost/api/chat', {
        method: 'POST', headers: { cookie: `${COOKIE_NAME}=${TOKEN_A}` },
        body: JSON.stringify({ documentId: uploaded.document.id, question: 'Where?', language: 'id', includeSources: true }),
      }));
      expect(response.headers.get('content-type')).toContain('application/x-ndjson');
      return (await response.text()).trim().split('\n').map(line => JSON.parse(line));
    };
    const events = await ask('Di Andes [p. 1].');
    expect(events).toEqual([
      { delta: 'Di Andes [p. 1].' },
      { answer: 'Di Andes [p. 1].', sources: [{ page: 1, index: 1, text: 'Llamas live in the Andes' }] },
    ]);
    expect((await ask('Unsupported [p. 92]')).at(-1)).toEqual({ answer: 'Bukti terkait tidak ditemukan dalam dokumen.', sources: [] });
  });

  it('rejects a forged token that Laravel does not recognise', async () => {
    const forged = 'z'.repeat(64);
    vi.stubGlobal('fetch', vi.fn(async () => new Response(JSON.stringify({ valid: false }), { status: 200 })));

    const response = await upload('forged.pdf', forged);

    expect(response.status).toBe(401);
    expect(embedText).not.toHaveBeenCalled();
  });

  it('returns generic 500 and stores nothing when the embedding provider fails', async () => {
    embedText.mockRejectedValue(new Error('Provider rejected private document text'));
    const before = await documentCount();
    const errors = vi.spyOn(console, 'error').mockImplementation(() => {});

    const response = await upload();

    expect(response.status).toBe(500);
    await expect(response.json()).resolves.toEqual({ error: 'Unable to process upload' });
    expect(JSON.stringify(errors.mock.calls)).not.toContain('private document text');
    expect(await documentCount()).toBe(before);
  });

  it('rejects a non-PDF payload with 400 before calling the provider', async () => {
    vi.spyOn(console, 'error').mockImplementation(() => {});
    const form = new FormData();
    form.append('file', new File(['hello'], 'fake.pdf', { type: 'application/pdf' }));

    const response = await POST(new NextRequest('http://localhost/api/upload', {
      method: 'POST', body: form, headers: { cookie: `${COOKIE_NAME}=${TOKEN_A}` },
    }));

    expect(response.status).toBe(400);
    expect(embedText).not.toHaveBeenCalled();
  });
});
