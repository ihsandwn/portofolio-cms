// Per-app middleware cache. API handlers always re-check access with Laravel.
type Session = { expiresAt: number; templateType: string };
const cache = new Map<string, { until: number; templateType: string }>();

export async function verifiedHeaders(
    request: Request, token: string | undefined, verify: (token: string) => Promise<Session | null>,
) {
    if (!token) return null;
    let entry = cache.get(token);
    if (!entry || entry.until <= Date.now()) {
        const session = await verify(token);
        if (!session) {
            cache.delete(token);
            return null;
        }
        if (cache.size >= 500) cache.clear();
        entry = {
            until: Math.min(session.expiresAt * 1000, Date.now() + 15_000),
            templateType: session.templateType,
        };
        cache.set(token, entry);
    }
    const headers = new Headers(request.headers);
    headers.set('x-lab-template', entry.templateType);
    return headers;
}
