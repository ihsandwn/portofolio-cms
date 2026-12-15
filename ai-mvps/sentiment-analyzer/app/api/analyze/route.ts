import { NextRequest, NextResponse } from 'next/server';
import { analyzeSentiment } from '@/lib/gemini';
import { accessTokenSchema, getClientIp, verifySession } from '@/lib/auth';
import { analyzeRateLimiter } from '@/lib/rate-limit';
import { isAllowedOrigin } from '@/lib/origin';
import { analyzeRequestSchema, matchesInput, sentimentResultSchema, splitReviews } from '@/lib/schemas';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

function errorResponse(error: string, status: number) {
    return NextResponse.json({ error }, { status });
}

export async function POST(request: NextRequest) {
    if (!isAllowedOrigin(request.headers.get('origin'), request.nextUrl.origin, request.headers.get('host'))) {
        return errorResponse('Forbidden', 403);
    }

    const token = request.cookies.get('mvp-access-sentiment')?.value;
    if (!token || !accessTokenSchema.safeParse(token).success || !(await verifySession(token))) {
        return errorResponse('Unauthorized', 401);
    }

    const rateLimit = analyzeRateLimiter.consume(`${getClientIp(request.headers)}:${token}`);
    if (!rateLimit.allowed) {
        return NextResponse.json(
            { error: 'Too many requests. Please try again later.' },
            { status: 429, headers: { 'Retry-After': String(rateLimit.retryAfterSeconds) } }
        );
    }

    try {
        const body = await request.json();
        const fields = analyzeRequestSchema.safeParse(body);

        if (!fields.success) {
            return errorResponse('Invalid request.', 400);
        }

        const sentiment = sentimentResultSchema.safeParse(
            await analyzeSentiment(fields.data.text, fields.data.language)
        );

        if (!sentiment.success || !matchesInput(sentiment.data, splitReviews(fields.data.text))) {
            console.error('[ANALYZE] Invalid AI response');
            return errorResponse('Analysis could not be completed.', 502);
        }

        return NextResponse.json({
            success: true,
            ...sentiment.data,
            analyzedAt: new Date().toISOString(),
        }, { headers: { 'Cache-Control': 'no-store' } });
    } catch {
        console.error('[ANALYZE] Request failed');
        return errorResponse('Analysis could not be completed.', 500);
    }
}
