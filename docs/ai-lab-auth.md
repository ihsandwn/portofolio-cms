# AI Lab handoff and session authentication

Laravel is the only authentication authority. The four Next apps no longer trust query tokens, cookie shape, or an in-app verify endpoint.

## Flow

1. `AiLab\Show::requestAccess()` creates a 64-char alphanumeric grant, stores only `hash('sha256', $token)` on the access request, and exposes the raw grant to the Livewire view for one POST handoff.
2. Browser POSTs `token` to named route `ai-lab.auth` (`POST /ai-lab/auth`, web middleware, CSRF protected). Legacy `GET /ai-lab/auth/{token}` only redirects to `ai-lab.index`; it never authenticates.
3. `AiLabAuthController::handoff()` resolves the target app for an approved, unexpired grant. Laravel caches a 48-character code for 60 seconds before consuming the grant atomically. Only the winning request redirects to the callback. A failed cache write returns 503 and leaves the grant available for retry.
4. The app exchanges the code through `POST /api/mvp/auth/exchange`. Laravel claims each code once using atomic cache `add`. Both exchange and verification must return the expected audience and a future integer `expires_at` in Unix seconds. The app stores the session token in an HttpOnly SameSite=Lax cookie.
5. Every API route calls `verifySession(cookie)` → `POST /api/mvp/auth/verify` (`token`, `audience`, Bearer secret). Laravel checks audience, expiry, cache state and that the originating access request is still approved and unexpired. Missing config, failed request, wrong answer, or malformed token fail closed. Handoff is throttled 20/min, API exchange/verify 60/min.
6. Middleware caches a successful verification for at most 15 seconds, capped at session expiry. It replaces the incoming `x-lab-template` request header with the verified design. The server renders the matching page and favicon. Each protected API request still verifies the session independently.

The callback URL contains only a 60-second single-use code, never a session token or grant. If POST body transport is mandatory end-to-end, the handoff form can instead submit directly to the app callback; current browser redirect semantics require GET.

## Required Laravel environment

No secret values are stored in this document. Set real values in the deployment environment only.

| Variable | Purpose |
| --- | --- |
| `TEMPLATE_TYPE` | Optional. `interactive` selects the dark workspace. `editorial` and all other values select the warm portfolio. Set only in Laravel. |
| `AI_LAB_CACHE_STORE` | Laravel cache store shared by web/API processes. Must support atomic `add`/`forget`; `array` is test-only. |
| `AI_LAB_SENTIMENT_URL`, `AI_LAB_SENTIMENT_SECRET` | Audience `sentiment-analyzer`; secret >= 32 chars. |
| `AI_LAB_HR_URL`, `AI_LAB_HR_SECRET` | Audience `hr-screening`; secret >= 32 chars. |
| `AI_LAB_IMAGE_URL`, `AI_LAB_IMAGE_SECRET` | Audience `image-caption`; secret >= 32 chars. |
| `AI_LAB_PDF_URL`, `AI_LAB_PDF_SECRET` | Audience `pdf-rag-chatbot`; secret >= 32 chars. |

Config keys: `services.ai_lab.cache_store`, `services.ai_lab.apps.<audience>.url|secret`. Missing app config, short secret, missing URL or missing cache store returns 503 from exchange/verify.

## Required Next environment (per app)

| Variable | Purpose |
| --- | --- |
| `LARAVEL_API_URL` (server-only) | Base URL of this Laravel app. Falls back to `NEXT_PUBLIC_LARAVEL_API_URL`. |
| `MVP_APP_SECRET` (server-only) | Must equal the matching `AI_LAB_*_SECRET`. Missing or <32 chars ⇒ no auth possible. |
| `NEXT_PUBLIC_LARAVEL_API_URL` | Used by middleware to redirect unauthenticated page visits to `/ai-lab`. |

Cookie names: `mvp-access-sentiment`, `mvp-access-hr-screening`, `mvp-access-image-caption`, `mvp-access-pdf-rag-chatbot`. HttpOnly, SameSite=Lax, Secure in production, Max-Age clamped to session expiry.

## Portfolio integration

Public samples run entirely in the browser. They need no live grant. Live access requires a portfolio URL, a configured audience, a shared cache store and a matching app secret. The form is hidden if configuration is incomplete.

The portfolio slug normally matches its audience. An older slug can resolve through a unique matching app URL. Legacy links share the tool’s allowance. Laravel normalizes email case and limits each tool to two 10-minute grants per address in a calendar month. The clock starts at grant creation. The browser receives the locale and a display-only expiry time after the code exchange. Laravel remains authoritative for expiry.

A successful server-side exchange increments the daily live-start total. Grant requests and verification calls do not increment that counter. See [data handling](../ai-mvps/DATABASE_INTEGRATION.md).

## Endpoints

- `POST /ai-lab/auth` — web, CSRF, body `token` (64 alnum). 302 to audience callback with 60s `code` (48 alnum); 401 on invalid/replayed grant; 503 on missing config.
- `POST /api/mvp/auth/exchange` — Bearer app secret, JSON `{audience, code}` (48 alnum) or `{audience, token}` (64 alnum). Returns `{token, audience, expires_at}`.
- `POST /api/mvp/auth/verify` — Bearer app secret, JSON `{audience, token}`. Returns `{valid, audience, expires_at, template_type}` with `Cache-Control: no-store`.

## Verification

Run `php artisan test --filter="AiLab|RetailLab"` from the Laravel root. Run `npm test`, `npm run typecheck`, `npm run lint` and `npm run build` from each Next app.
