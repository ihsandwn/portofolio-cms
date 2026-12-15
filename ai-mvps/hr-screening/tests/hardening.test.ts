import assert from 'node:assert/strict';
import test from 'node:test';
import { requestFieldsSchema, screeningResultSchema, verifyQuotes } from '../lib/schemas.ts';
import { hasPdfMagicBytes } from '../lib/resume-parser.ts';
import { createRateLimiter } from '../lib/rate-limit.ts';
import { AUDIENCE, exchangeCode, verifySession } from '../lib/auth.ts';
import { verifiedHeaders } from '../../shared/session.ts';
import { readFileSync } from 'node:fs';

const readUi = (path: string) => readFileSync(new URL(path, import.meta.url), 'utf8');

test('shared middleware uses only the verified template, refreshing within 15s and at expiry', async t => {
    const request = new Request('https://lab.test', { headers: { 'x-lab-template': 'interactive' } });
    let now = 100_000;
    t.mock.method(Date, 'now', () => now);
    let templateType = 'editorial';
    const verify = async () => now < 120_000 ? { expiresAt: 120, templateType } : null;
    const read = async () => (await verifiedHeaders(request, 'session', verify))?.get('x-lab-template');
    assert.equal(await verifiedHeaders(request, undefined, verify), null);
    assert.equal(await read(), 'editorial');
    templateType = 'interactive';
    now += 14_999;
    assert.equal(await read(), 'editorial');
    now += 1;
    assert.equal(await read(), 'interactive');
    now = 120_000;
    assert.equal(await read(), undefined);
});

test('public UI keeps Indonesian results and data handling guidance visible', () => {
    const page = readUi('../app/page.tsx');
    const results = readUi('../components/ScreeningResults.tsx');

    assert.match(page, /Isi resume dan deskripsi pekerjaan dikirim/);
    assert.match(results, /Bukti di CV/);
    assert.match(results, /Pertanyaan wawancara/);
    assert.doesNotMatch(page + results, /overallScore|recommendation|Skor keseluruhan/);
});

test('request schema enforces language and text limits', () => {
    assert.equal(requestFieldsSchema.safeParse({ jobDescription: 'x', language: 'fr' }).success, false);
    assert.equal(requestFieldsSchema.safeParse({ jobDescription: 'x'.repeat(20_001), language: 'en' }).success, false);
    assert.equal(requestFieldsSchema.safeParse({ jobDescription: 'Valid role', language: 'id' }).success, true);
});

test('strict worksheet excludes ratings and decisions, even if embedded in criteria', () => {
    const row = { criterion: 'Handle returns', evidence: null, gap: null, question: 'How would you handle a return?' };
    const data = { criteria: [row] };
    assert.equal(screeningResultSchema.safeParse(data).success, true);
    for (const extra of [{ overallScore: 80 }, { recommendation: 'Recommended' }, { injected: true }]) {
        assert.equal(screeningResultSchema.safeParse({ ...data, ...extra }).success, false);
        assert.equal(screeningResultSchema.safeParse({ criteria: [{ ...row, ...extra }] }).success, false);
    }
    assert.equal(screeningResultSchema.safeParse({ criteria: Array(9).fill(row) }).success, false);
});

test('only quotes present in their respective sources survive, without duplicated criteria', () => {
    const row = { criterion: 'Handle returns', evidence: 'Processed returns', gap: null, question: 'Describe one example?' };
    const result = verifyQuotes({ criteria: [row, row,
        { ...row, criterion: 'Restock', evidence: 'Invented quotation', gap: 'Speculation' },
        { ...row, criterion: 'Unlisted duty' },
    ] }, 'Handle returns and Restock', 'Processed\n returns daily.');
    assert.deepEqual(result.criteria, [row, { ...row, criterion: 'Restock', evidence: null }]);
    assert.throws(() => verifyQuotes({ criteria: [row] }, 'Unrelated duties', 'Processed returns'));
});

test('PDF validation checks file signature', () => {
    assert.equal(hasPdfMagicBytes(Buffer.from('%PDF-1.7')), true);
    assert.equal(hasPdfMagicBytes(Buffer.from('not a pdf')), false);
});

test('rate limiter isolates IP and token combination', () => {
    let now = 1_000;
    const limiter = createRateLimiter({ limit: 2, windowMs: 60_000, now: () => now });

    assert.equal(limiter.consume('1.2.3.4:token-a').allowed, true);
    assert.equal(limiter.consume('1.2.3.4:token-a').allowed, true);
    assert.equal(limiter.consume('1.2.3.4:token-a').allowed, false);
    assert.equal(limiter.consume('1.2.3.4:token-b').allowed, true);
    now += 60_001;
    assert.equal(limiter.consume('1.2.3.4:token-a').allowed, true);
});

test('session verification fails closed without server config', async () => {
    const url = process.env.LARAVEL_API_URL;
    const publicUrl = process.env.NEXT_PUBLIC_LARAVEL_API_URL;
    const secret = process.env.MVP_APP_SECRET;
    delete process.env.LARAVEL_API_URL;
    delete process.env.NEXT_PUBLIC_LARAVEL_API_URL;
    delete process.env.MVP_APP_SECRET;
    try {
        assert.equal(await verifySession('a'.repeat(64)), null);
    } finally {
        if (url) process.env.LARAVEL_API_URL = url;
        if (publicUrl) process.env.NEXT_PUBLIC_LARAVEL_API_URL = publicUrl;
        if (secret) process.env.MVP_APP_SECRET = secret;
    }
});

test('Laravel is the authority: rejected, unreachable and malformed answers deny access', async () => {
    const original = globalThis.fetch;
    const env = process.env;
    process.env = { ...env, LARAVEL_API_URL: 'https://laravel.test', MVP_APP_SECRET: 's'.repeat(40) };
    const token = 'a'.repeat(64);
    try {
        globalThis.fetch = async () => Response.json({ valid: false, audience: AUDIENCE, expires_at: Math.floor(Date.now() / 1000) + 600 });
        assert.equal(await verifySession(token), null);

        globalThis.fetch = async () => { throw new Error('down'); };
        assert.equal(await verifySession(token), null);

        globalThis.fetch = async () => new Response('not json');
        assert.equal(await verifySession(token), null);
    } finally {
        process.env = env;
        globalThis.fetch = original;
    }
});

test('handoff and verification require a live session for this app and never cache credentials', async () => {
    const env = process.env;
    const original = globalThis.fetch;
    process.env = { ...env, LARAVEL_API_URL: 'https://laravel.test', MVP_APP_SECRET: 's'.repeat(40) };
    const code = 'c'.repeat(48);
    const token = 't'.repeat(64);
    const expiresAt = Math.floor(Date.now() / 1000) + 600;
    try {
        for (const invalid of [
            { audience: 'other-app', expires_at: expiresAt },
            { audience: AUDIENCE, expires_at: Math.floor(Date.now() / 1000) },
            { audience: AUDIENCE, expires_at: expiresAt + 0.5 },
        ]) {
            globalThis.fetch = async () => Response.json({ ...invalid, token, valid: true });
            assert.equal(await exchangeCode(code), null);
            assert.equal(await verifySession(token), null);
        }

        const calls: unknown[] = [];
        globalThis.fetch = async (url, init) => {
            calls.push([String(url), init?.method, init?.cache, JSON.parse(String(init?.body))]);
            const session = { audience: AUDIENCE, expires_at: expiresAt, template_type: 'interactive' };
            return Response.json(calls.length === 1 ? { ...session, token } : { ...session, valid: true });
        };
        assert.deepEqual(await exchangeCode(code), { token, expiresAt });
        assert.deepEqual(await verifySession(token), { expiresAt, templateType: 'interactive' });
        assert.deepEqual(calls, [
            ['https://laravel.test/api/mvp/auth/exchange', 'POST', 'no-store', { audience: AUDIENCE, code }],
            ['https://laravel.test/api/mvp/auth/verify', 'POST', 'no-store', { audience: AUDIENCE, token }],
        ]);
    } finally {
        process.env = env;
        globalThis.fetch = original;
    }
});
