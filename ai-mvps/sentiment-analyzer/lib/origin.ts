export function isAllowedOrigin(origin: string | null, requestOrigin: string, host?: string | null): boolean {
    if (!origin) return false;

    try {
        const expected = new URL(requestOrigin);
        const actual = new URL(origin);
        // NextURL rewrites loopback addresses to localhost. Restore only the actual HTTP Host.
        if (expected.hostname === 'localhost' && host) {
            if (host !== actual.host || !['localhost', '127.0.0.1', '[::1]'].includes(actual.hostname)) return false;
            expected.hostname = actual.hostname;
        }
        return actual.origin === expected.origin;
    } catch {
        return false;
    }
}
