import { describe, it, expect, vi, afterEach } from 'vitest';
import { mimeFromExtension, matchesMagic, validateImageUpload, MAX_FILE_SIZE } from '../lib/image-validation';
import { CaptionSchema, ChannelSchema } from '../lib/schemas';
import * as auth from '../lib/auth';
const { verifySession, AUDIENCE } = auth;

describe('Image Validation & Schemas', () => {
  it('identifies mime from extension', () => {
    expect(mimeFromExtension('test.jpg')).toBe('image/jpeg');
    expect(mimeFromExtension('test.png')).toBe('image/png');
    expect(mimeFromExtension('test.webp')).toBe('image/webp');
    expect(mimeFromExtension('test.gif')).toBe('image/gif');
    expect(mimeFromExtension('test.txt')).toBeNull();
    expect(mimeFromExtension('test.constructor')).toBeNull();
  });

  it('validates magic bytes for JPEG', () => {
    const jpegBytes = new Uint8Array([0xff, 0xd8, 0xff, 0xe0]);
    expect(matchesMagic(jpegBytes, 'image/jpeg')).toBe(true);
    expect(matchesMagic(jpegBytes, 'image/png')).toBe(false);
  });

  it('accepts WebP and GIF headers and rejects mismatched image uploads', async () => {
    const png = new Uint8Array([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]);
    await expect(validateImageUpload(new File([png], 'a.png'))).resolves.toMatchObject({ mime: 'image/png' });
    const webp = (header: string) => new File([header], 'sample.webp', { type: 'image/webp' });
    await expect(validateImageUpload(webp('RIFF....WEBP'))).resolves.toMatchObject({ mime: 'image/webp' });
    await expect(validateImageUpload(webp('RIFF....WAVE'))).rejects.toThrow('File content');
    await expect(validateImageUpload(new File(['GIF89a'], 'a.gif'))).resolves.toMatchObject({ mime: 'image/gif' });
    await expect(validateImageUpload(new File(['GIF87a'], 'a.gif'))).resolves.toMatchObject({ mime: 'image/gif' });
    await expect(validateImageUpload(new File(['GIF89a'], 'a.gif', { type: 'image/png' }))).rejects.toThrow();
  });

  it('rejects oversized images before reading the file into memory', async () => {
    const file = new File([new Uint8Array(MAX_FILE_SIZE + 1)], 'large.png');
    const read = vi.spyOn(file, 'arrayBuffer');
    await expect(validateImageUpload(file)).rejects.toThrow('Image too large');
    expect(read).not.toHaveBeenCalled();
  });

  it('validates CaptionSchema correctness', () => {
    const validData = {
      altText: 'Orange sunset behind a rocky ridge.',
      tags: ['ridge', 'sunset'],
      verify: ['Confirm whether the image shows a product.'],
      title: 'A Mountain Sunset',
      caption: 'Golden sunset over rugged mountain peaks.',
      categories: ['nature', 'sunset'],
      objects: ['mountain', 'sun'],
      colors: ['orange', 'yellow'],
      mood: 'Serene and peaceful',
    };
    const parsed = CaptionSchema.safeParse(validData);
    expect(parsed.success).toBe(true);
    expect(CaptionSchema.safeParse({ ...validData, verify: [] }).success).toBe(false);
    expect(CaptionSchema.safeParse({ ...validData, tags: Array(10).fill('tag') }).success).toBe(false);
    expect(CaptionSchema.safeParse({ ...validData, altText: ' ' }).success).toBe(false);
    expect(CaptionSchema.safeParse({ ...validData, price: 1 }).success).toBe(false);
    expect(ChannelSchema.safeParse('marketplace').success).toBe(true);
    expect(ChannelSchema.safeParse('unknown').success).toBe(false);
  });

  it('rejects invalid CaptionSchema', () => {
    const invalidData = {
      title: '',
      caption: 'Too short',
    };
    const parsed = CaptionSchema.safeParse(invalidData);
    expect(parsed.success).toBe(false);
  });
});

describe('Session verification', () => {
  afterEach(() => {
    vi.unstubAllGlobals();
    delete process.env.MVP_APP_SECRET;
    delete process.env.LARAVEL_API_URL;
  });

  it('fails closed when server config is missing', async () => {
    expect(await verifySession('a'.repeat(64))).toBeNull();
  });

  it('only trusts a Laravel-verified session and sends its audience', async () => {
    process.env.LARAVEL_API_URL = 'https://laravel.test';
    process.env.MVP_APP_SECRET = 's'.repeat(40);
    const token = 'a'.repeat(64);
    let sent: Record<string, unknown> = {};

    const fetchMock = vi.fn(async (_url: string, init?: RequestInit) => {
      sent = JSON.parse(String(init?.body));
      return Response.json({ valid: true, audience: AUDIENCE, expires_at: Math.floor(Date.now() / 1000) + 600 });
    });
    vi.stubGlobal('fetch', fetchMock);

    const session = await verifySession(token);
    expect(typeof session?.expiresAt).toBe('number');
    expect(session?.templateType).toBe('editorial');
    expect(sent).toMatchObject({ token, audience: AUDIENCE });

    fetchMock.mockResolvedValueOnce(new Response(JSON.stringify({ valid: false }), { status: 200 }));
    expect(await verifySession(token)).toBeNull();

    fetchMock.mockRejectedValueOnce(new Error('laravel down'));
    expect(await verifySession(token)).toBeNull();
  });

  it('accepts only live handoffs and sessions issued for this app', async () => {
    process.env.LARAVEL_API_URL = 'https://laravel.test';
    process.env.MVP_APP_SECRET = 's'.repeat(40);
    const code = 'c'.repeat(48);
    const token = 'a'.repeat(64);
    const issued = { token, valid: true, audience: AUDIENCE, expires_at: Math.floor(Date.now() / 1000) + 600 };
    vi.stubGlobal('fetch', async () => Response.json(issued));
    expect(await auth.exchangeCode(code)).toEqual({ token, expiresAt: issued.expires_at });
    for (const response of [{ ...issued, expires_at: 1 }, { ...issued, audience: 'hr-screening' }]) {
      vi.stubGlobal('fetch', async () => Response.json(response));
      expect(await auth.exchangeCode(code)).toBeNull();
      expect(await verifySession(token)).toBeNull();
    }
  });

  it('rejects malformed tokens without calling Laravel', async () => {
    process.env.LARAVEL_API_URL = 'https://laravel.test';
    process.env.MVP_APP_SECRET = 's'.repeat(40);
    const fetchMock = vi.fn();
    vi.stubGlobal('fetch', fetchMock);

    expect(await verifySession('forged')).toBeNull();
    expect(await verifySession(undefined)).toBeNull();
    expect(fetchMock).not.toHaveBeenCalled();
  });
});
