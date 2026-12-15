import { NextResponse } from 'next/server';
import type { NextRequest } from 'next/server';
import { verifiedHeaders } from '../shared/session';
import { COOKIE_NAME, verifySession } from './lib/laravel-auth';

export async function middleware(request: NextRequest) {
    const { pathname } = request.nextUrl;

    if (pathname.startsWith('/auth/callback') || pathname === '/api/health') return NextResponse.next();

    const token = request.cookies.get(COOKIE_NAME)?.value;
    const headers = await verifiedHeaders(request, token, verifySession);
    if (headers) return NextResponse.next({ request: { headers } });

    if (pathname.startsWith('/api')) {
        return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    const laravelUrl = process.env.NEXT_PUBLIC_LARAVEL_API_URL;
    if (!laravelUrl) {
        return NextResponse.json({ error: 'Authentication service unavailable' }, { status: 503 });
    }

    return NextResponse.redirect(new URL('/ai-lab', laravelUrl));
}

export const config = {
    matcher: ['/((?!_next/static|_next/image|favicon.ico|.*\\.(?:svg|png|jpg|jpeg|gif|webp|ico|css|js|map)$).*)'],
};