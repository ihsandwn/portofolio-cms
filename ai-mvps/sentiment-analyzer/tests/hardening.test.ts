import assert from 'node:assert/strict';
import test from 'node:test';
import { analyzeRequestSchema, sentimentResultSchema, languageSchema, csvCell, matchesInput, splitReviews } from '../lib/schemas.ts';
import { createRateLimiter } from '../lib/rate-limit.ts';
import { isAllowedOrigin } from '../lib/origin.ts';
import { accessTokenSchema, AUDIENCE, exchangeCode, verifySession } from '../lib/auth.ts';
import { readFileSync } from 'node:fs';

const readUi = (path: string) => readFileSync(new URL(path, import.meta.url), 'utf8');

test('public UI keeps Indonesian data handling and recovery guidance visible', () => {
    const page = readUi('../app/page.tsx');
    const input = readUi('../components/TextInput.tsx');

    assert.match(page, /Teks dikirim untuk diproses AI/);
    assert.match(input, /Coba contoh/);
    assert.match(readUi('../../shared/Lab.tsx'), /Silakan coba lagi/);
});

test('request schema enforces language and text limits', () => {
    assert.equal(analyzeRequestSchema.safeParse({ text: 'x', language: 'fr' }).success, false);
    assert.equal(analyzeRequestSchema.safeParse({ text: 'x'.repeat(5001), language: 'en' }).success, false);
    assert.equal(analyzeRequestSchema.safeParse({ text: 'Valid text', language: 'id' }).success, true);
});

test('AI response schema rejects out-of-range and extra data', () => {
    const result = {
        sentiment: 'Positive',
        reviews: [{ id: 1, topic: 'Service', sentiment: 'Positive', action: 'Thank them', reply: 'Thank you.' }],
        confidence: 101,
        emotions: { joy: 70, sadness: 10, anger: 5, fear: 5, surprise: 10 },
        explanation: 'Good',
        injected: true,
    };

    assert.equal(sentimentResultSchema.safeParse(result).success, false);
    assert.equal(sentimentResultSchema.safeParse({ ...result, confidence: 95 }).success, false);
});

test('preserve duplicate reviews, bound input and reject missing or duplicated evidence IDs', () => {
    const lines = splitReviews(' Slow \r\n\nSlow ');
    assert.deepEqual(lines, ['Slow', 'Slow']);
    assert.equal(analyzeRequestSchema.safeParse({ text: 'review\n'.repeat(13) }).success, false);
    const row = { id: 1, topic: 'Delivery', sentiment: 'Negative', action: 'Check route', reply: 'Sorry for the delay.' };
    const result = sentimentResultSchema.parse({
        reviews: [row, { ...row, id: 2 }], sentiment: 'Negative', confidence: 78,
        emotions: { joy: 0, sadness: 10, anger: 80, fear: 0, surprise: 10 }, explanation: 'Late delivery',
    });
    assert.ok(matchesInput(result, lines));
    assert.equal(matchesInput(result, ['one']), false);
    result.reviews[1].id = 1;
    assert.equal(matchesInput(result, lines), false);
    result.reviews[1].id = 3;
    assert.equal(matchesInput(result, lines), false);
});

test('CSV field quoting and formula escaping handle pasted customer text', () => {
    assert.equal(csvCell('He said "order, please"'), '"He said ""order, please"""');
    for (const value of ['=1+1', '\t@SUM(1)', '  -4', '+4', '＝FORMULA()']) {
        assert.ok(csvCell(value).startsWith("\"'"));
    }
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

test('language schema only accepts en or id', () => {
    assert.equal(languageSchema.safeParse('en').success, true);
    assert.equal(languageSchema.safeParse('id').success, true);
    assert.equal(languageSchema.safeParse('fr').success, false);
});

test('origin validation requires exact request origin', () => {
    assert.equal(isAllowedOrigin('https://example.com', 'https://example.com'), true);
    assert.equal(isAllowedOrigin('https://evil.example', 'https://example.com'), false);
    assert.equal(isAllowedOrigin(null, 'https://example.com'), false);
    const local = 'http://localhost:8181';
    const host = '127.0.0.1:8181';
    assert.equal(isAllowedOrigin('http://' + host, local, host), true);
    assert.equal(isAllowedOrigin(local, local, host), false);
    assert.equal(isAllowedOrigin('https://' + host, local, host), false);
    assert.equal(isAllowedOrigin('http://127.0.0.1:3001', local, host), false);
    assert.equal(isAllowedOrigin('http://other.example:8181', local, 'other.example:8181'), false);
});

test('access token requires 64 alphanumeric characters', () => {
    assert.equal(accessTokenSchema.safeParse('a'.repeat(64)).success, true);
    assert.equal(accessTokenSchema.safeParse('short').success, false);
    assert.equal(accessTokenSchema.safeParse(`${'a'.repeat(63)}-`).success, false);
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

test('handoff exchange rejects wrong-shaped codes before calling Laravel', async () => {
    const original = globalThis.fetch;
    let called = false;
    globalThis.fetch = (async () => { called = true; return new Response('{}', { status: 200 }); }) as unknown as typeof fetch;
    try {
        assert.equal(await exchangeCode('short'), null);
        assert.equal(await exchangeCode('a'.repeat(64)), null);
        assert.equal(called, false);
    } finally {
        globalThis.fetch = original;
    }
});
