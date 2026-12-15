# Dependency and application security review

**14 December 2026 · Local verification · Base revision `1b6c3a9`**

All six lockfiles passed production dependency checks after compatible updates. **Three development-only npm groups remain in Image Caption.** The deployed releases and hosting configuration were outside this local review.

## Results

| Target | Before | After | High or critical before | Verified after changes |
| --- | ---: | ---: | ---: | --- |
| Laravel Composer lock | 55 | 0 | 4 | 85 tests, 357 assertions |
| Laravel frontend | 14 | 0 | 11 | Vite production build |
| HR Screening | 14 | 0 | 12 | 8 tests, lint, types, build |
| Image Caption | 18 | 3 | 15 | 13 tests, lint, types, build |
| PDF RAG Chatbot | 20 | 0 | 11 | 21 tests, lint, types, build |
| Sentiment Analyzer | 14 | 0 | 12 | 11 tests, lint, types, build |

Composer counts advisory records. npm counts affected package groups, including parents of affected dependencies. The same advisory can appear in multiple apps. Package matches alone do not establish exploitability. This review used published advisories, local control checks and synthetic fixtures, without active penetration testing.

### What changed since the November report

- The 21 November snapshot in Git at `1b6c3a9` recorded nine Composer advisories. The refreshed feed matched 55 across 12 locked packages, including 29 for Laravel itself. Nineteen Laravel records carried a CVE. [Laravel 12.77.0](https://github.com/laravel/framework/releases/tag/v12.77.0) covers the latest matched [9 December advisory](https://github.com/laravel/framework/security/advisories/GHSA-4829-mfp9-g3rr). Version 12.71.0 from the earlier report would leave newer findings open.
- Local `vendor/` started at Laravel 12.46.0 and Livewire 4.0.0-beta.6 with 107 advisory matches. The committed lock already had Laravel 12.70.1 and Livewire 4.4.8. The local-only critical [CVE-2026-114509](https://github.com/laravel/framework/security/advisories/GHSA-f9x3-7vq9-cph6) was fixed in 12.68.0. The app uses web sessions and Sanctum. The version mismatch does not demonstrate exposure on the host.
- Both the Composer lock and the installed PHP tree now report zero advisories. All five local npm installations match their lockfiles for installed versions and required packages. PHP 8.3.36, Composer 2.8.10, Node 24.22.1, npm 11.11.0 and React 18.3.1 were used. No direct dependency crossed a major version.
- Each Next.js app uses 15.5.29 with a scoped override for its pinned PostCSS 8.4.31. PostCSS 8.5.26 passed each build, including checks for generated Tailwind CSS. Remove the override once a compatible Next.js release includes a patched PostCSS and passes the same checks. Sharp 0.35.6 fits the updated Next.js range. Root Axios ships in the browser bundle despite its development dependency label.

## Outstanding actions

1. **Rotate any administrator password still using the former seed default.** New seeds generate a random password. Verify the seed mailbox and mail delivery before first use, then request a reset through `/forgot-password`. Existing accounts and databases were untouched. Do not rerun the seeder to rotate a password.
2. **Schedule a separate Image Caption test-runner upgrade.** The current Vitest 3 range leaves two critical groups and one moderate group. npm suggests 5.1.2, a major upgrade. Test the migration independently and repeat the full audit, image tests and production build. Keep test services private and run only trusted test code.
3. [Laravel 12 security coverage](https://github.com/laravel/docs/blob/12.x/releases.md#support-policy) ends 24 February 2027. Plan a separate framework upgrade before then. Check the [Next.js support policy](https://nextjs.org/support-policy) before the next deployment.

| Remaining package | Version | npm group severity | Published records |
| --- | --- | --- | --- |
| `tinypool` | 1.1.1 | Critical | [CVE-2026-104848](https://github.com/advisories/GHSA-5gmw-xhrv-c9v3), [CVE-2026-104849](https://github.com/advisories/GHSA-85c8-ppgw-ccpr) |
| `@vitest/mocker` | 3.2.7 | Moderate | [CVE-2026-84373](https://github.com/advisories/GHSA-82fw-gwwq-j7x9), [CVE-2026-112949](https://github.com/advisories/GHSA-qxg6-89mg-rqv8) |
| `vitest` | 3.2.7 | Critical | Parent of both packages, also covered by CVE-2026-84373 |

## Application checks

- **Access and privacy.** Verified login, password reset, signed email expiry and guest, user and super-admin access. Restored Sanctum support on the user model. Token revocation now uses the owner's MVP ability instead of a device-name match. Token and handoff responses disable caching.
- **CMS uploads.** Restored existing blog block controls and checked super-admin access on save. Validate new gallery images and PDFs before public storage, with a 12 MiB limit per file. Preserve only previously saved paths on edits. The shared-hosting file route verifies the resolved public directory boundary. Existing SVG and localized rendering tests pass.
- **AI Lab.** Verified once-only code claims, retry after a failed code-cache write, expiry, revocation, app identity and all four handoffs. A local PHP/Node bridge exercised each app's actual exchange and verification functions with Laravel's HTTP kernel using temporary data. No live HTTP, Gemini, Neon or production data was used for those requests.
- **AI inputs.** Exercised image signatures, upload size checks, the caption request window, PDF owner isolation, expiry and cleanup. HR, sentiment and PDF logs omit raw provider or validation errors. Rate limits held in process memory remain instance-local.
- **Production defaults.** A synthetic HTTPS login request using production mode returned 200 with debug disabled. The session cookie was Secure, HttpOnly and SameSite=Lax. Frame and MIME response headers passed. These settings were supplied to an isolated process. Actual hosting values remain unknown.
- **Regression baseline.** Clean installs reproduced six errors, five failures and two skips in 79 Laravel tests. Dependency updates alone reproduced the same test names. Updated stale dashboard expectations and isolated seed fixtures, restored block creation and added targeted checks. Image Caption started with two stale rate-limit expectations. Tests now verify the returned success response and rolling limit. No final test failures or skips.

## Verification and release

Checks used disposable SQLite memory databases, fake file storage and notifications, and PGlite with pgvector. Run tests only with isolated testing settings and no cached production config. Use clean installs before builds.

```sh
# Laravel root
composer validate --no-check-publish
composer check-platform-reqs --lock
composer audit --locked
composer audit
npm audit --package-lock-only --ignore-scripts
npm run build
php vendor/bin/phpunit --do-not-cache-result

# In each ai-mvps app
npm audit --package-lock-only --ignore-scripts
npm audit --package-lock-only --ignore-scripts --omit=dev
npm run lint
npm run typecheck
npm test
npm run build
```

Before release, confirm the Hostinger PHP version satisfies `~8.3.36`, HTTPS, secure HttpOnly cookies, debug disabled, explicit trusted proxies, shared atomic cache and synchronized clocks. Check CSP and HSTS at the hosting boundary. Verify login, a CMS upload, one handoff per app, MySQL and Neon connections in staging. Monitor application errors, handoff failures and upload failures without logging private inputs. Local checks cannot verify these hosted settings or browser behavior.

Deploy the Laravel code, Composer lock and built frontend together, followed by the four independently built apps. Preserve the existing `APP_KEY`. No database migration is required. If a regression appears, restore that app's previous known-good release and matching lockfile and assets, then verify the failed flow again. Track advisories reintroduced by rollback. No deployment was performed.

## Evidence

| Priority record | Applicability and regression check |
| --- | --- |
| [CVE-2026-142610](https://github.com/laravel/framework/security/advisories/GHSA-c25c-x5r7-2v5m) and [CVE-2026-142612](https://github.com/laravel/framework/security/advisories/GHSA-8h64-cpq2-9h2g) | High severity in Laravel input handling. Both fixed on 12.74.0. Login, Livewire validation and JSON session requests passed on 12.77.0. |
| [CVE-2026-142641](https://github.com/laravel/framework/security/advisories/GHSA-hxc4-wvjf-r59p) | Laravel changed file validation in 12.73.0. Gallery and PDF uploads passed with valid files, rejected invalid types and preserved saved paths. |
| [CVE-2026-133743](https://symfony.com/cve-2026-133743) | High severity in Symfony HTTP Kernel. The component is present. Specific fragment rendering exposure is unconfirmed. Updated to 7.4.26 and exercised generated links. |
| [CVE-2026-123792](https://github.com/symfony/symfony/security/advisories/GHSA-hwfg-qwvh-2wfx) | High severity in Symfony YAML, installed through Sail for development. Updated to 7.4.26. |
| [CVE-2026-75604](https://github.com/advisories/GHSA-p293-qw3h-jr36) | Windows-hosted Next.js servers are affected. Development used Windows. Production targets Vercel. All four apps built on 15.5.29, which also covers the critical image advisories in the npm table. |

The [Laravel advisory feed](https://github.com/laravel/framework/security/advisories), [Symfony security notices](https://symfony.com/blog/category/security-advisories), [Packagist](https://packagist.org/security-advisories/) and [GitHub Advisory Database](https://github.com/advisories) supplied version and identifier evidence. [Upload compatibility reports](https://github.com/laravel/framework/issues/62555), [Composer range corrections](https://github.com/laravel/framework/issues/62881) and [a validation discussion](https://stackoverflow.com/questions/79944573/laravel-strict-type-validation-on-query-parameters) informed regression checks. Forum posts were not treated as CVE assignments.

### Composer changes

| Package | Before | After | Dependency | Matches cleared |
| --- | --- | --- | --- | ---: |
| `guzzlehttp/guzzle` | 7.16.0 | 7.17.4 | Laravel | 5 |
| `guzzlehttp/promises` | 2.6.0 | 2.6.2 | Guzzle | 0 |
| `guzzlehttp/psr7` | 2.13.2 | 2.13.7 | Guzzle | 1 |
| `laravel/framework` | 12.70.1 | 12.77.0 | Direct | 29 |
| `league/commonmark` | 2.10.4 | 2.10.12 | Laravel | 3 |
| `nesbot/carbon` | 3.15.0 | 3.15.2 | Laravel | 2 |
| `symfony/http-foundation` | 7.4.21 | 7.4.26 | Laravel | 5 |
| `symfony/http-kernel` | 7.4.21 | 7.4.26 | Laravel | 2 |
| `symfony/mailer` | 7.4.19 | 7.4.26 | Laravel | 2 |
| `symfony/mime` | 7.4.19 | 7.4.26 | Laravel | 1 |
| `symfony/routing` | 7.4.21 | 7.4.26 | Laravel | 3 |
| `laravel/pint` | 1.32.1 | 1.32.3 | Direct, dev | 1 |
| `symfony/yaml` | 7.4.21 | 7.4.26 | Sail, dev | 1 |

Updating Guzzle Promises allowed Guzzle 7.17.4 to resolve. The initial simulation kept Guzzle at 7.16.3, below the required patch.

<details>
<summary>All 55 locked Composer advisories by affected release line</summary>

Ranges below show only the release line in use. Links include other branches. When no CVE was supplied, the GHSA is the identifier.

| Package | Affected range | Severity | Advisory | Reported |
| --- | --- | --- | --- | --- |
| guzzlehttp/guzzle | `<7.17.4` | low | [GHSA-q8xj-qg45-4pvq](https://github.com/guzzle/guzzle/security/advisories/GHSA-q8xj-qg45-4pvq) | 2026-12-07 |
| guzzlehttp/guzzle | `>=7.3.0,<7.17.1` | low | [GHSA-fhrc-5gm6-wm85](https://github.com/guzzle/guzzle/security/advisories/GHSA-fhrc-5gm6-wm85) | 2026-12-01 |
| guzzlehttp/guzzle | `<7.16.5` | medium | [GHSA-q8h8-pjjq-cq2h](https://github.com/guzzle/guzzle/security/advisories/GHSA-q8h8-pjjq-cq2h) | 2026-11-20 |
| guzzlehttp/guzzle | `<7.16.3` | medium | [GHSA-hpvq-6rrx-pc47](https://github.com/guzzle/guzzle/security/advisories/GHSA-hpvq-6rrx-pc47) | 2026-11-17 |
| guzzlehttp/guzzle | `<7.16.3` | low | [GHSA-gqx6-m769-3x35](https://github.com/guzzle/guzzle/security/advisories/GHSA-gqx6-m769-3x35) | 2026-11-17 |
| guzzlehttp/psr7 | `<2.13.4` | medium | [GHSA-jwvc-hj95-82hh](https://github.com/guzzle/psr7/security/advisories/GHSA-jwvc-hj95-82hh) | 2026-11-17 |
| laravel/framework | `<12.77.0` | medium | [GHSA-4829-mfp9-g3rr](https://github.com/laravel/framework/security/advisories/GHSA-4829-mfp9-g3rr) | 2026-12-09 |
| laravel/framework | `<12.76.0` | medium | [GHSA-mgcq-m6gm-6rf9](https://github.com/laravel/framework/security/advisories/GHSA-mgcq-m6gm-6rf9) | 2026-12-09 |
| laravel/framework | `<12.76.0` | medium | [GHSA-95r9-r7qm-3h5q](https://github.com/laravel/framework/security/advisories/GHSA-95r9-r7qm-3h5q) | 2026-12-09 |
| laravel/framework | `<12.76.0` | medium | [GHSA-584h-q53v-xhgf](https://github.com/laravel/framework/security/advisories/GHSA-584h-q53v-xhgf) | 2026-12-09 |
| laravel/framework | `<12.76.0` | medium | [GHSA-ghf7-h74p-xxrm](https://github.com/laravel/framework/security/advisories/GHSA-ghf7-h74p-xxrm) | 2026-12-09 |
| laravel/framework | `<12.76.0` | medium | [GHSA-fm9p-5jp3-v552](https://github.com/laravel/framework/security/advisories/GHSA-fm9p-5jp3-v552) | 2026-12-09 |
| laravel/framework | `>=12.14.1,<12.74.0` | low | [GHSA-58jq-583v-r2jw](https://github.com/laravel/framework/security/advisories/GHSA-58jq-583v-r2jw) | 2026-12-02 |
| laravel/framework | `<12.75.0` | medium | [GHSA-c7rh-m4h3-jw44](https://github.com/laravel/framework/security/advisories/GHSA-c7rh-m4h3-jw44) | 2026-12-02 |
| laravel/framework | `<12.75.0` | medium | [GHSA-jrc9-gpx2-4p3r](https://github.com/laravel/framework/security/advisories/GHSA-jrc9-gpx2-4p3r) | 2026-12-02 |
| laravel/framework | `<12.75.0` | medium | [GHSA-w89r-9vfr-qfrm](https://github.com/laravel/framework/security/advisories/GHSA-w89r-9vfr-qfrm) | 2026-12-02 |
| laravel/framework | `<12.74.0` | high | [CVE-2026-142610](https://github.com/laravel/framework/security/advisories/GHSA-c25c-x5r7-2v5m) | 2026-11-24 |
| laravel/framework | `<12.73.0` | medium | [CVE-2026-142636](https://github.com/laravel/framework/security/advisories/GHSA-vfxr-r8f8-gfmp) | 2026-11-18 |
| laravel/framework | `<12.73.0` | medium | [CVE-2026-142637](https://github.com/laravel/framework/security/advisories/GHSA-ch34-gjmh-c4hp) | 2026-11-17 |
| laravel/framework | `<12.73.0` | medium | [CVE-2026-142644](https://github.com/laravel/framework/security/advisories/GHSA-h84h-g58v-xg2h) | 2026-11-17 |
| laravel/framework | `<12.73.0` | medium | [CVE-2026-142641](https://github.com/laravel/framework/security/advisories/GHSA-hxc4-wvjf-r59p) | 2026-11-17 |
| laravel/framework | `<12.73.0` | medium | [CVE-2026-142642](https://github.com/laravel/framework/security/advisories/GHSA-hv67-wfqj-w9xv) | 2026-11-17 |
| laravel/framework | `<12.73.0` | medium | [CVE-2026-142623](https://github.com/laravel/framework/security/advisories/GHSA-cgwv-q695-mj8g) | 2026-11-17 |
| laravel/framework | `<12.73.0` | medium | [CVE-2026-142643](https://github.com/laravel/framework/security/advisories/GHSA-wwq3-m3j5-wv66) | 2026-11-17 |
| laravel/framework | `<12.73.0` | medium | [CVE-2026-142638](https://github.com/laravel/framework/security/advisories/GHSA-9966-43cq-4mpr) | 2026-11-17 |
| laravel/framework | `<12.73.0` | low | [CVE-2026-142626](https://github.com/laravel/framework/security/advisories/GHSA-5xc4-gpwg-p8wq) | 2026-11-17 |
| laravel/framework | `<12.73.0` | medium | [CVE-2026-142635](https://github.com/laravel/framework/security/advisories/GHSA-559m-v249-7qw2) | 2026-11-17 |
| laravel/framework | `<12.73.0` | medium | [CVE-2026-142634](https://github.com/laravel/framework/security/advisories/GHSA-6pxv-c29g-cc5h) | 2026-11-17 |
| laravel/framework | `<12.73.0` | medium | [CVE-2026-142611](https://github.com/laravel/framework/security/advisories/GHSA-cq3g-fj94-c8p3) | 2026-11-17 |
| laravel/framework | `<12.72.0` | medium | [CVE-2026-142645](https://github.com/laravel/framework/security/advisories/GHSA-v5ch-g375-82r6) | 2026-11-11 |
| laravel/framework | `<12.72.0` | medium | [CVE-2026-142647](https://github.com/laravel/framework/security/advisories/GHSA-6rv8-qj5v-p8ch) | 2026-11-11 |
| laravel/framework | `<12.72.0` | medium | [CVE-2026-142624](https://github.com/laravel/framework/security/advisories/GHSA-f3ph-5p6j-34xr) | 2026-11-10 |
| laravel/framework | `<12.72.0` | medium | [CVE-2026-142625](https://github.com/laravel/framework/security/advisories/GHSA-cvfq-f547-rv2g) | 2026-11-10 |
| laravel/framework | `<12.71.0` | low | [CVE-2026-128083](https://github.com/laravel/framework/security/advisories/GHSA-63hm-g96r-2m2q) | 2026-11-03 |
| laravel/framework | `<12.74.0` | high | [CVE-2026-142612](https://github.com/laravel/framework/security/advisories/GHSA-8h64-cpq2-9h2g) | 2026-10-20 |
| laravel/pint | `<1.32.2` | medium | [GHSA-x3fj-vxgr-g763](https://github.com/laravel/pint/security/advisories/GHSA-x3fj-vxgr-g763) | 2026-11-18 |
| league/commonmark | `<=2.10.8` | medium | [GHSA-jj45-w5cj-2hc8](https://github.com/thephpleague/commonmark/security/advisories/GHSA-jj45-w5cj-2hc8) | 2026-11-25 |
| league/commonmark | `>=2.6.0,<2.10.8` | low | [GHSA-h4px-59g8-q37c](https://github.com/thephpleague/commonmark/security/advisories/GHSA-h4px-59g8-q37c) | 2026-11-24 |
| league/commonmark | `>=2.0.0,<2.10.8` | medium | [GHSA-8q9g-2c37-97xp](https://github.com/thephpleague/commonmark/security/advisories/GHSA-8q9g-2c37-97xp) | 2026-11-24 |
| nesbot/carbon | `>=2.0.0,<=3.15.1` | medium | [CVE-2026-141398](https://github.com/CarbonPHP/carbon/security/advisories/GHSA-2v85-79j8-g549) | 2026-12-02 |
| nesbot/carbon | `>=1.25.0,<=3.15.1` | medium | [CVE-2026-140253](https://github.com/CarbonPHP/carbon/security/advisories/GHSA-5m4p-gmwq-gpww) | 2026-12-02 |
| symfony/http-foundation | `>=7.4.0,<7.4.23` | medium | [CVE-2026-121619](https://github.com/symfony/symfony/security/advisories/GHSA-xg2q-4rrq-657q) | 2026-11-04 |
| symfony/http-foundation | `>=7.4.0,<7.4.23` | medium | [CVE-2026-133748](https://symfony.com/cve-2026-133748) | 2026-11-04 |
| symfony/http-foundation | `>=7.4.0,<7.4.23` | medium | [CVE-2026-135802](https://symfony.com/cve-2026-135802) | 2026-11-04 |
| symfony/http-foundation | `>=7.4.0,<7.4.23` | low | [CVE-2026-135801](https://symfony.com/cve-2026-135801) | 2026-11-04 |
| symfony/http-foundation | `>=7.4.0,<7.4.23` | medium | [CVE-2026-118514](https://symfony.com/cve-2026-118514) | 2026-11-04 |
| symfony/http-kernel | `>=7.4.0,<7.4.24` | high | [CVE-2026-133743](https://symfony.com/cve-2026-133743) | 2026-11-25 |
| symfony/http-kernel | `>=7.4.0,<7.4.23` | low | [CVE-2026-123339](https://github.com/symfony/symfony/security/advisories/GHSA-wg5q-m2ww-f3c9) | 2026-11-04 |
| symfony/mailer | `>=7.4.0,<7.4.24` | medium | [CVE-2026-133751](https://symfony.com/cve-2026-133751) | 2026-11-25 |
| symfony/mailer | `>=7.4.0,<7.4.24` | medium | [CVE-2026-133755](https://symfony.com/cve-2026-133755) | 2026-11-25 |
| symfony/mime | `>=7.4.0,<7.4.22` | medium | [CVE-2026-45070](https://symfony.com/cve-2026-45070) | 2026-10-28 |
| symfony/routing | `>=7.4.0,<7.4.24` | medium | [CVE-2026-133746](https://symfony.com/cve-2026-133746) | 2026-11-25 |
| symfony/routing | `>=7.4.0,<7.4.24` | medium | [CVE-2026-133754](https://symfony.com/cve-2026-133754) | 2026-11-25 |
| symfony/routing | `>=7.4.0,<7.4.23` | medium | [CVE-2026-118516](https://symfony.com/cve-2026-118516) | 2026-11-04 |
| symfony/yaml | `>=7.4.0,<7.4.23` | high | [CVE-2026-123792](https://github.com/symfony/symfony/security/advisories/GHSA-hwfg-qwvh-2wfx) | 2026-11-04 |

</details>

<details>
<summary>52 additional advisory records from the old local PHP installation</summary>

All cleared when installing the tested lock. The old local versions were not the release baseline.

| Package | Synchronized version | Previously matched records |
| --- | --- | --- |
| guzzlehttp/guzzle | 7.17.4 | [CVE-2026-69245](https://github.com/guzzle/guzzle/security/advisories/GHSA-f7vp-7xgx-4w4r), [CVE-2026-69246](https://github.com/guzzle/guzzle/security/advisories/GHSA-v5mv-p594-2x33), [CVE-2026-67355](https://github.com/guzzle/guzzle/security/advisories/GHSA-wm3w-8rrp-j577), [CVE-2026-67354](https://github.com/guzzle/guzzle/security/advisories/GHSA-h95v-h523-3mw8), [CVE-2026-67353](https://github.com/guzzle/guzzle/security/advisories/GHSA-f283-ghqc-fg79), [CVE-2026-67339](https://github.com/guzzle/guzzle/security/advisories/GHSA-94pj-82f3-465w), [CVE-2026-59883](https://github.com/guzzle/guzzle/security/advisories/GHSA-g446-98w2-8p5w), [CVE-2026-55767](https://github.com/guzzle/guzzle/security/advisories/GHSA-cwxw-98qj-8qjx), [CVE-2026-55568](https://github.com/guzzle/guzzle/security/advisories/GHSA-wpwq-4j6v-78m3) |
| guzzlehttp/psr7 | 2.13.7 | [CVE-2026-59882](https://github.com/guzzle/psr7/security/advisories/GHSA-c2w2-prh8-qm98), [CVE-2026-55766](https://github.com/guzzle/psr7/security/advisories/GHSA-vm85-hxw5-5432), [CVE-2026-49214](https://github.com/guzzle/psr7/security/advisories/GHSA-hq7v-mx3g-29hw), [CVE-2026-48998](https://github.com/guzzle/psr7/security/advisories/GHSA-34xg-wgjx-8xph) |
| laravel/framework | 12.77.0 | [CVE-2026-142622](https://github.com/laravel/framework/security/advisories/GHSA-ww2c-pqp9-rvrq), [CVE-2026-102279](https://github.com/laravel/framework/security/advisories/GHSA-jh5r-qr3c-85q8), [CVE-2026-114509](https://github.com/laravel/framework/security/advisories/GHSA-f9x3-7vq9-cph6), [CVE-2026-114508](https://github.com/laravel/framework/security/advisories/GHSA-5wcm-3v2w-8362), [CVE-2026-142649](https://github.com/laravel/framework/security/advisories/GHSA-h2hg-mfj4-rg7q), [CVE-2026-142648](https://github.com/laravel/framework/security/advisories/GHSA-gvpq-g4gw-8p4x), [CVE-2026-142650](https://github.com/laravel/framework/security/advisories/GHSA-hmj2-jgmw-v4m4), [CVE-2026-48041](https://github.com/laravel/framework/security/advisories/GHSA-crmm-hgp2-wgrp), [CVE-2026-48019](https://github.com/laravel/framework/security/advisories/GHSA-5vg9-5847-vvmq) |
| league/commonmark | 2.10.12 | [GHSA-97jj-33gv-5xf9](https://github.com/thephpleague/commonmark/security/advisories/GHSA-97jj-33gv-5xf9), [GHSA-3q6v-r5mr-hxv8](https://github.com/thephpleague/commonmark/security/advisories/GHSA-3q6v-r5mr-hxv8), [CVE-2026-86428](https://github.com/thephpleague/commonmark/security/advisories/GHSA-8rr7-cvq3-gmfh), [GHSA-jjv6-8j6v-6j52](https://github.com/thephpleague/commonmark/security/advisories/GHSA-jjv6-8j6v-6j52), [GHSA-f8fg-pg57-v4j8](https://github.com/thephpleague/commonmark/security/advisories/GHSA-f8fg-pg57-v4j8), [GHSA-j8pm-gj4c-rq4x](https://github.com/thephpleague/commonmark/security/advisories/GHSA-j8pm-gj4c-rq4x), [CVE-2026-71478](https://github.com/thephpleague/commonmark/security/advisories/GHSA-29pj-957v-52mc), [GHSA-mj63-m3rc-8ppr](https://github.com/thephpleague/commonmark/security/advisories/GHSA-mj63-m3rc-8ppr), [GHSA-g2gp-3wwq-f4ph](https://github.com/thephpleague/commonmark/security/advisories/GHSA-g2gp-3wwq-f4ph), [GHSA-mh25-x5hq-wrqp](https://github.com/thephpleague/commonmark/security/advisories/GHSA-mh25-x5hq-wrqp), [GHSA-jfm3-95jq-q3rf](https://github.com/thephpleague/commonmark/security/advisories/GHSA-jfm3-95jq-q3rf), [CVE-2026-71488](https://github.com/thephpleague/commonmark/security/advisories/GHSA-2q4p-g7hv-5rgv), [CVE-2026-33347](https://github.com/thephpleague/commonmark/security/advisories/GHSA-hh8v-hgvp-g3f5), [CVE-2026-30838](https://github.com/thephpleague/commonmark/security/advisories/GHSA-4v6x-c7xx-hw9f) |
| league/flysystem | 3.36.0 | [CVE-2026-102601](https://github.com/advisories/GHSA-cxf4-7mrp-vvpr) |
| livewire/livewire | 4.4.8 | [CVE-2026-81887](https://github.com/advisories/GHSA-g3hc-697w-wm82) |
| psy/psysh | 0.12.24 | [CVE-2026-25129](https://github.com/bobthecow/psysh/security/advisories/GHSA-4486-gxhx-5mg7) |
| symfony/http-foundation | 7.4.26 | [CVE-2026-108082](https://symfony.com/cve-2026-108082), [CVE-2026-48736](https://symfony.com/cve-2026-48736) |
| symfony/http-kernel | 7.4.26 | [CVE-2026-45075](https://symfony.com/cve-2026-45075) |
| symfony/mailer | 7.4.26 | [CVE-2026-45068](https://symfony.com/cve-2026-45068) |
| symfony/mime | 7.4.26 | [CVE-2026-45067](https://symfony.com/cve-2026-45067) |
| symfony/polyfill-intl-idn | 1.43.0 | [CVE-2026-46644](https://symfony.com/cve-2026-46644) |
| symfony/process | 7.4.21 | [CVE-2026-24739](https://github.com/symfony/symfony/security/advisories/GHSA-r39x-jcww-82v6) |
| symfony/routing | 7.4.26 | [CVE-2026-48784](https://symfony.com/cve-2026-48784), [CVE-2026-45065](https://symfony.com/cve-2026-45065) |
| symfony/yaml | 7.4.26 | [CVE-2026-109413](https://symfony.com/cve-2026-109413), [CVE-2026-45304](https://symfony.com/cve-2026-45304), [CVE-2026-45305](https://symfony.com/cve-2026-45305), [CVE-2026-45133](https://symfony.com/cve-2026-45133) |

</details>

### npm changes

Package versions below include nested copies. The root frontend and each app have independent lockfiles. Versions listed together can belong to different parent packages.

| App | Package | Before | After | Use | Prior severity | Result |
| --- | --- | --- | --- | --- | --- | --- |
| Root | axios | 1.13.5 | 1.22.0 | Browser, direct | high | Cleared |
| Root | baseline-browser-mapping | 2.9.14 | 2.11.44 | Dev, indirect | moderate | Cleared |
| Root | browserslist | 4.28.1 | 4.29.6 | Dev, indirect | high | Cleared |
| Root | concurrently | 9.2.1 | 9.2.5 | Dev, direct | critical | Cleared |
| Root | follow-redirects | 1.15.11 | 1.16.3 | Dev, indirect | moderate | Cleared |
| Root | form-data | 4.0.5 | 4.0.7 | Dev, indirect | high | Cleared |
| Root | nanoid | 3.3.11 | 3.3.20 | Dev, indirect | high | Cleared |
| Root, HR, Sentiment | picomatch | 2.3.1, 4.0.3 | 2.3.2, 4.0.7 | Dev, indirect | high | Cleared |
| Root | postcss | 8.5.6 | 8.5.35 | Dev, direct | high | Cleared |
| Root | postcss-selector-parser | 6.1.2 | 6.1.6 | Dev, indirect | moderate | Cleared |
| Root | rollup | 4.55.1 | 4.71.0 | Dev, indirect | high | Cleared |
| Root | shell-quote | 1.8.3 | 1.12.0 | Dev, indirect | critical | Cleared |
| Root | source-map-js | 1.2.1 | 1.3.0 | Dev, indirect | high | Cleared |
| Root | vite | 7.3.1 | 7.3.8 | Dev, direct | high | Cleared |
| HR, Image, PDF, Sentiment | @humanfs/node | 0.16.7 | 0.16.8 | Dev, indirect | moderate | Cleared |
| HR, Image, PDF, Sentiment | ajv | 6.12.6 | 6.15.0 | Dev, indirect | moderate | Cleared |
| HR, Image, Sentiment | brace-expansion | 1.1.12, 2.0.2 | 1.1.22, 5.1.4 | Dev, indirect | high | Cleared |
| HR, Image, PDF, Sentiment | cross-spawn | 7.0.6 | 7.1.2 | Dev, indirect | critical | Cleared |
| HR, Image, PDF, Sentiment | flatted | 3.3.3 | 3.6.1 | Dev, indirect | high | Cleared |
| HR, Image, PDF, Sentiment | js-yaml | 4.1.1 | 4.3.3 | Dev, indirect | high | Cleared |
| HR, Image, Sentiment | minimatch | 3.1.2, 9.0.5 | 11.0.13, 3.1.5 | Dev, indirect | high | Cleared |
| HR, Image, Sentiment | nanoid | 3.3.11 | 3.3.20 | Runtime, indirect | high | Cleared |
| HR, Image, PDF, Sentiment | next | 15.5.11 | 15.5.29 | Runtime, direct | critical | Cleared |
| HR, Image, Sentiment | postcss | 8.4.31, 8.5.6 | 8.5.26 | Runtime, indirect | high | Cleared |
| HR, Image, PDF, Sentiment | sharp | 0.34.5 | 0.35.6 | Runtime, indirect | high | Cleared |
| HR, Image, PDF, Sentiment | source-map-js | 1.2.1 | 1.3.0 | Runtime, indirect | high | Cleared |
| HR, Image, PDF, Sentiment | zod | 4.3.6 | 4.6.7 | Runtime, direct | high | Cleared |
| Image | @vitest/mocker | 3.2.7 | 3.2.7 | Dev, indirect | moderate | Open |
| Image | picomatch | 2.3.1, 4.0.3, 4.0.7 | 2.3.2, 4.0.7 | Dev, indirect | high | Cleared |
| Image | tinypool | 1.1.1 | 1.1.1 | Dev, indirect | critical | Open |
| Image | vite | 7.3.6 | 7.3.8 | Dev, indirect | high | Cleared |
| Image | vitest | 3.2.7 | 3.2.7 | Dev, direct | critical | Open |
| PDF | @typescript-eslint/eslint-plugin | 8.68.0 | 8.75.0 | Dev, indirect | moderate | Cleared |
| PDF | @typescript-eslint/parser | 8.68.0 | 8.75.0 | Dev, indirect | moderate | Cleared |
| PDF | @typescript-eslint/type-utils | 8.68.0 | 8.75.0 | Dev, indirect | moderate | Cleared |
| PDF | @typescript-eslint/typescript-estree | 8.68.0 | 8.75.0 | Dev, indirect | moderate | Cleared |
| PDF | @typescript-eslint/utils | 8.68.0 | 8.75.0 | Dev, indirect | moderate | Cleared |
| PDF | @vitest/mocker | 4.1.11 | 4.1.12 | Dev, indirect | moderate | Cleared |
| PDF | brace-expansion | 1.1.12, 5.0.9 | 1.1.22, 5.1.4 | Dev, indirect | high | Cleared |
| PDF | minimatch | 10.2.6, 3.1.2 | 11.0.13, 3.1.5 | Dev, indirect | high | Cleared |
| PDF | postcss | 8.4.31, 8.5.26 | 8.5.26, 8.5.35 | Runtime, indirect | high | Cleared |
| PDF | vite | 8.2.2 | 8.4.3 | Dev, indirect | high | Cleared |
| PDF | vitest | 4.1.11 | 4.1.12 | Dev, direct | moderate | Cleared |

<details>
<summary>130 distinct npm advisories across the five lockfiles</summary>

Severity below belongs to the individual advisory. Parent groups can inherit higher severity. Repeated records share one link. Four records remain in the Image Caption development tree.

| Package | Affected versions | Severity | Advisory | Status |
| --- | --- | --- | --- | --- |
| axios | `>=1.0.0 <1.15.0` | moderate | [CVE-2025-62718](https://github.com/advisories/GHSA-3p68-rc4w-qgx5) | Cleared |
| axios | `>=1.0.0 <1.15.1` | moderate | [CVE-2026-42041](https://github.com/advisories/GHSA-w9j2-pvgh-6h63) | Cleared |
| axios | `>=1.0.0 <1.15.1` | high | [CVE-2026-42043](https://github.com/advisories/GHSA-pmwg-cvhr-8vh7) | Cleared |
| axios | `>=1.0.0 <1.15.2` | moderate | [CVE-2026-42044](https://github.com/advisories/GHSA-3w6x-2g7m-8v23) | Cleared |
| axios | `>=1.0.0 <1.15.1` | low | [CVE-2026-42040](https://github.com/advisories/GHSA-xhjh-pmcv-23jw) | Cleared |
| axios | `>=1.0.0 <1.15.1` | moderate | [CVE-2026-42037](https://github.com/advisories/GHSA-445q-vr5w-6q77) | Cleared |
| axios | `>=1.0.0 <1.15.1` | moderate | [CVE-2026-42038](https://github.com/advisories/GHSA-m7pr-hjqh-92cm) | Cleared |
| axios | `>=1.0.0 <1.15.1` | moderate | [CVE-2026-42034](https://github.com/advisories/GHSA-5c9x-8gcm-mpgx) | Cleared |
| axios | `>=1.0.0 <1.15.1` | moderate | [CVE-2026-42036](https://github.com/advisories/GHSA-vf2m-468p-8v99) | Cleared |
| axios | `>=1.0.0 <1.15.1` | high | [CVE-2026-42033](https://github.com/advisories/GHSA-pf86-5x62-jrwf) | Cleared |
| axios | `>=1.0.0 <1.15.1` | high | [CVE-2026-42035](https://github.com/advisories/GHSA-6chq-wfr3-2hj9) | Cleared |
| axios | `>=1.0.0 <1.15.1` | moderate | [CVE-2026-42042](https://github.com/advisories/GHSA-xx6v-rp6x-q39c) | Cleared |
| axios | `>=1.0.0 <1.15.2` | high | [CVE-2026-42264](https://github.com/advisories/GHSA-q8qp-cvcw-x6jj) | Cleared |
| axios | `>=1.0.0 <1.15.0` | moderate | [CVE-2026-40175](https://github.com/advisories/GHSA-fvcv-3m26-pcqx) | Cleared |
| axios | `>=1.0.0 <1.15.1` | moderate | [CVE-2026-42039](https://github.com/advisories/GHSA-62hf-57xw-28j9) | Cleared |
| axios | `>=1.0.0 <1.16.0` | high | [CVE-2026-44496](https://github.com/advisories/GHSA-hfxv-24rg-xrqf) | Cleared |
| axios | `>=1.7.0 <1.16.0` | high | [CVE-2026-44488](https://github.com/advisories/GHSA-777c-7fjr-54vf) | Cleared |
| axios | `>=1.0.0 <1.16.0` | high | [CVE-2026-44487](https://github.com/advisories/GHSA-p92q-9vqr-4j8v) | Cleared |
| axios | `>=1.0.0 <1.16.0` | high | [CVE-2026-44486](https://github.com/advisories/GHSA-j5f8-grm9-p9fc) | Cleared |
| axios | `>=1.0.0 <1.15.2` | high | [CVE-2026-44495](https://github.com/advisories/GHSA-3g43-6gmg-66jw) | Cleared |
| axios | `>=1.0.0 <1.16.0` | high | [CVE-2026-44494](https://github.com/advisories/GHSA-35jp-ww65-95wh) | Cleared |
| axios | `>=1.0.0 <1.16.0` | moderate | [CVE-2026-44490](https://github.com/advisories/GHSA-898c-q2cr-xwhg) | Cleared |
| axios | `>=1.0.0 <1.18.0` | moderate | [CVE-2026-67316](https://github.com/advisories/GHSA-mmx7-hfxf-jppx) | Cleared |
| axios | `>=1.0.0 <1.18.0` | moderate | [CVE-2026-67312](https://github.com/advisories/GHSA-pmv8-rq9r-6j72) | Cleared |
| axios | `>=1.13.0 <1.18.0` | moderate | [CVE-2026-67318](https://github.com/advisories/GHSA-mwf2-3pr3-8698) | Cleared |
| axios | `>=1.0.0 <1.18.0` | moderate | [CVE-2026-67319](https://github.com/advisories/GHSA-7q8q-rj6j-mhjq) | Cleared |
| axios | `>=1.7.0 <1.18.0` | moderate | [CVE-2026-67317](https://github.com/advisories/GHSA-jqh4-m9w3-8hp9) | Cleared |
| axios | `>=1.0.0 <1.18.0` | moderate | [CVE-2026-67313](https://github.com/advisories/GHSA-42h9-826w-cgv3) | Cleared |
| axios | `>=1.7.0 <1.20.0` | moderate | [CVE-2026-101908](https://github.com/advisories/GHSA-vh66-26gq-q6x8) | Cleared |
| axios | `>=1.0.0 <1.20.0` | moderate | [CVE-2026-101902](https://github.com/advisories/GHSA-9fr6-4gfg-395g) | Cleared |
| axios | `>=1.13.0 <1.20.0` | high | [CVE-2026-101898](https://github.com/advisories/GHSA-3pq3-5fj3-cg6v) | Cleared |
| axios | `>=1.13.0 <1.20.0` | high | [CVE-2026-101901](https://github.com/advisories/GHSA-542g-h47m-68v8) | Cleared |
| axios | `>=1.0.0 <1.20.0` | moderate | [CVE-2026-101904](https://github.com/advisories/GHSA-j8rh-479h-cp32) | Cleared |
| axios | `>=1.12.0 <1.20.0` | moderate | [CVE-2026-101900](https://github.com/advisories/GHSA-4hqw-qxg8-jxx2) | Cleared |
| baseline-browser-mapping | `>=2.0.0 <2.11.0` | moderate | [CVE-2026-45819](https://github.com/advisories/GHSA-w5vr-8v7q-w6rv) | Cleared |
| browserslist | `<=4.28.6` | high | [CVE-2026-73089](https://github.com/advisories/GHSA-c83g-rgw3-j3cx) | Cleared |
| browserslist | `<=4.28.6` | high | [CVE-2026-73088](https://github.com/advisories/GHSA-73wf-gq98-2v4g) | Cleared |
| follow-redirects | `<=1.15.11` | moderate | [CVE-2026-40895](https://github.com/advisories/GHSA-r4q5-vmmm-2653) | Cleared |
| form-data | `>=4.0.0 <4.0.6` | high | [CVE-2026-12143](https://github.com/advisories/GHSA-hmw2-7cc7-3qxx) | Cleared |
| nanoid | `<3.3.16` | high | [CVE-2026-67214](https://github.com/advisories/GHSA-28wg-ghj8-5hjv) | Cleared |
| nanoid | `<3.3.18` | high | [CVE-2026-67213](https://github.com/advisories/GHSA-2v37-7h3g-55p8) | Cleared |
| nanoid | `<3.3.12` | high | [CVE-2026-73086](https://github.com/advisories/GHSA-xwg4-73v4-xw9w) | Cleared |
| picomatch | `<2.3.2 or >=4.0.0 <4.0.4` | moderate | [CVE-2026-33672](https://github.com/advisories/GHSA-3v7f-55p6-f55p) | Cleared |
| picomatch | `<2.3.2 or >=4.0.0 <4.0.4` | high | [CVE-2026-33671](https://github.com/advisories/GHSA-c2c7-rcm5-vvqj) | Cleared |
| postcss | `<8.5.10` | moderate | [CVE-2026-41305](https://github.com/advisories/GHSA-qx2v-qp2m-jg93) | Cleared |
| postcss | `<=8.5.11` | high | [CVE-2026-45623](https://github.com/advisories/GHSA-6g55-p6wh-862q) | Cleared |
| postcss | `<=8.5.22` | moderate | [CVE-2026-69153](https://github.com/advisories/GHSA-fxqj-rqcc-2cmp) | Cleared |
| postcss | `<=8.5.17` | high | [CVE-2026-73646](https://github.com/advisories/GHSA-r28c-9q8g-f849) | Cleared |
| postcss-selector-parser | `>=6.1.0 <6.1.3` | low | [CVE-2026-9358](https://github.com/advisories/GHSA-w9m9-85wc-3x92) | Cleared |
| postcss-selector-parser | `<6.1.5` | moderate | [CVE-2026-104844](https://github.com/advisories/GHSA-rj75-hqrm-r3gf) | Cleared |
| rollup | `>=4.0.0 <4.59.0` | high | [CVE-2026-27606](https://github.com/advisories/GHSA-mw96-cpmx-2vgc) | Cleared |
| shell-quote | `>=1.1.0 <=1.8.3` | critical | [CVE-2026-9277](https://github.com/advisories/GHSA-w7jw-789q-3m8p) | Cleared |
| shell-quote | `<=1.8.4` | high | [CVE-2026-13311](https://github.com/advisories/GHSA-395f-4hp3-45gv) | Cleared |
| source-map-js | `>=1.0.0 <1.2.2` | high | [CVE-2026-93749](https://github.com/advisories/GHSA-68fv-2mgg-jv7q) | Cleared |
| vite | `>=7.0.0 <=7.3.1` | moderate | [CVE-2026-39365](https://github.com/advisories/GHSA-4w7w-66w2-5vf9) | Cleared |
| vite | `>=7.1.0 <=7.3.1` | high | [CVE-2026-39364](https://github.com/advisories/GHSA-v2wj-q39q-566r) | Cleared |
| vite | `>=7.0.0 <=7.3.1` | high | [CVE-2026-39363](https://github.com/advisories/GHSA-p9ff-h696-f583) | Cleared |
| vite | `>=7.0.0 <=7.3.4` | moderate | [CVE-2026-53632](https://github.com/advisories/GHSA-v6wh-96g9-6wx3) | Cleared |
| vite | `>=7.0.0 <=7.3.6 or >=8.2.0 <=8.2.3` | moderate | [CVE-2026-112943](https://github.com/advisories/GHSA-698v-4r3x-3vcv) | Cleared |
| vite | `>=7.0.0 <=7.3.6 or >=8.2.0 <=8.2.3` | moderate | [CVE-2026-112944](https://github.com/advisories/GHSA-r825-w8mm-5pxw) | Cleared |
| vite | `>=7.0.0 <=7.3.6 or >=8.2.0 <=8.2.3` | high | [CVE-2026-112942](https://github.com/advisories/GHSA-587h-7wmj-h5pm) | Cleared |
| vite | `>=7.0.0 <=7.3.6 or >=8.2.0 <=8.2.3` | low | [CVE-2026-112945](https://github.com/advisories/GHSA-9jrq-w75r-8gcw) | Cleared |
| vite | `>=7.0.0 <=7.3.6 or >=8.2.0 <=8.2.3` | moderate | [CVE-2026-112946](https://github.com/advisories/GHSA-rq7h-c2jc-7f22) | Cleared |
| vite | `>=7.0.0 <=7.3.4` | moderate | [CVE-2026-53571](https://github.com/advisories/GHSA-fx2h-pf6j-xcff) | Cleared |
| @humanfs/node | `<0.16.8` | moderate | [GHSA-p498-v437-472g](https://github.com/advisories/GHSA-p498-v437-472g) | Cleared |
| ajv | `<6.14.0` | moderate | [CVE-2025-69873](https://github.com/advisories/GHSA-2g4f-4pwh-qvx6) | Cleared |
| brace-expansion | `<1.1.13 or >=2.0.0 <2.0.3` | moderate | [CVE-2026-33750](https://github.com/advisories/GHSA-f886-m6hf-6m8v) | Cleared |
| brace-expansion | `>=2.0.0 <2.1.2 or <1.1.16` | high | [CVE-2026-13149](https://github.com/advisories/GHSA-3jxr-9vmj-r5cp) | Cleared |
| brace-expansion | `<1.1.17 or >=2.0.0 <2.1.3` | high | [CVE-2026-14257](https://github.com/advisories/GHSA-mh99-v99m-4gvg) | Cleared |
| brace-expansion | `>=2.0.0 <2.1.4 or <1.1.18` | high | [CVE-2026-69152](https://github.com/advisories/GHSA-rgw5-rvv9-x895) | Cleared |
| brace-expansion | `<1.1.21 or >=2.0.0 <2.1.7 or >=4.0.0 <5.0.12` | moderate | [CVE-2026-102277](https://github.com/advisories/GHSA-q2hr-2g5m-vwhr) | Cleared |
| brace-expansion | `<1.1.20 or >=2.0.0 <2.1.6 or >=4.0.0 <5.0.11` | high | [CVE-2026-102278](https://github.com/advisories/GHSA-qhr7-859c-m2p7) | Cleared |
| brace-expansion | `<1.1.19 or >=2.0.0 <2.1.5 or >=4.0.0 <5.0.10` | high | [CVE-2026-102276](https://github.com/advisories/GHSA-6j4f-fj2g-mc7p) | Cleared |
| cross-spawn | `>=7.0.0 <7.1.0` | critical | [CVE-2026-137199](https://github.com/advisories/GHSA-ghv9-86vm-4v8m) | Cleared |
| cross-spawn | `>=7.0.4 <7.1.0` | high | [CVE-2026-137198](https://github.com/advisories/GHSA-m6qr-m48x-3xhh) | Cleared |
| cross-spawn | `>=7.0.0 <7.1.1` | high | [CVE-2026-137197](https://github.com/advisories/GHSA-w3gc-668g-rf8f) | Cleared |
| flatted | `<3.4.0` | high | [CVE-2026-32141](https://github.com/advisories/GHSA-25h7-pfq9-p65f) | Cleared |
| flatted | `<=3.4.1` | high | [CVE-2026-33228](https://github.com/advisories/GHSA-rf6f-7fwh-wjgh) | Cleared |
| js-yaml | `>=4.0.0 <=4.1.1` | moderate | [CVE-2026-53550](https://github.com/advisories/GHSA-h67p-54hq-rp68) | Cleared |
| js-yaml | `>=4.0.0 <4.3.0` | high | [CVE-2026-59869](https://github.com/advisories/GHSA-52cp-r559-cp3m) | Cleared |
| js-yaml | `>=4.0.0 <4.3.1` | high | [GHSA-5p4m-2wfm-xmqj](https://github.com/advisories/GHSA-5p4m-2wfm-xmqj) | Cleared |
| js-yaml | `>=4.0.0 <4.3.2` | high | [CVE-2026-84375](https://github.com/advisories/GHSA-2883-xcg3-v3hh) | Cleared |
| minimatch | `<3.1.3 or >=9.0.0 <9.0.6` | high | [CVE-2026-26996](https://github.com/advisories/GHSA-3ppc-4f35-3m26) | Cleared |
| minimatch | `<3.1.3 or >=9.0.0 <9.0.7` | high | [CVE-2026-27903](https://github.com/advisories/GHSA-7r86-cg39-jmmj) | Cleared |
| minimatch | `<3.1.4 or >=9.0.0 <9.0.7` | high | [CVE-2026-27904](https://github.com/advisories/GHSA-23c5-xmqv-rm74) | Cleared |
| minimatch | `>=7.0.0 <11.0.1` | moderate | [CVE-2026-118764](https://github.com/advisories/GHSA-g3hv-75wg-m249) | Cleared |
| minimatch | `>=7.4.0 <=11.0.7` | moderate | [CVE-2026-140006](https://github.com/advisories/GHSA-c859-jr93-m5j4) | Cleared |
| next | `>=9.5.0 <15.5.13` | moderate | [CVE-2026-29057](https://github.com/advisories/GHSA-ggv3-7p47-pfv8) | Cleared |
| next | `>=10.0.0 <15.5.14` | moderate | [CVE-2026-27980](https://github.com/advisories/GHSA-3x4c-7xq6-9pq8) | Cleared |
| next | `>=13.0.0 <15.5.15` | high | [GHSA-q4gf-8mx6-v5v3](https://github.com/advisories/GHSA-q4gf-8mx6-v5v3) | Cleared |
| next | `>=13.0.0 <15.5.16` | high | [GHSA-8h8q-6873-q5fj](https://github.com/advisories/GHSA-8h8q-6873-q5fj) | Cleared |
| next | `>=12.2.0 <15.5.16` | low | [CVE-2026-44572](https://github.com/advisories/GHSA-3g8h-86w9-wvmq) | Cleared |
| next | `>=13.4.0 <15.5.16` | moderate | [CVE-2026-44581](https://github.com/advisories/GHSA-ffhc-5mcf-pf4q) | Cleared |
| next | `>=13.4.6 <15.5.16` | low | [CVE-2026-44582](https://github.com/advisories/GHSA-vfv6-92ff-j949) | Cleared |
| next | `>=13.0.0 <15.5.16` | moderate | [CVE-2026-44580](https://github.com/advisories/GHSA-gx5p-jg67-6x7h) | Cleared |
| next | `>=15.0.0 <15.5.16` | high | [CVE-2026-44579](https://github.com/advisories/GHSA-mg66-mrh9-m8jx) | Cleared |
| next | `>=10.0.0 <15.5.16` | moderate | [CVE-2026-44577](https://github.com/advisories/GHSA-h64f-5h5j-jqjh) | Cleared |
| next | `>=13.4.13 <15.5.16` | high | [CVE-2026-44578](https://github.com/advisories/GHSA-c4j6-fc7j-m34r) | Cleared |
| next | `>=15.4.0 <15.5.16` | high | [CVE-2026-44574](https://github.com/advisories/GHSA-492v-c6pp-mqqv) | Cleared |
| next | `>=14.2.0 <15.5.16` | moderate | [CVE-2026-44576](https://github.com/advisories/GHSA-wfc6-r584-vfw7) | Cleared |
| next | `>=15.2.0 <15.5.16` | high | [CVE-2026-44575](https://github.com/advisories/GHSA-267c-6grr-h53f) | Cleared |
| next | `>=12.2.0 <15.5.16` | high | [CVE-2026-44573](https://github.com/advisories/GHSA-36qx-fr4f-26g5) | Cleared |
| next | `>=13.0.0 <15.5.21` | high | [CVE-2026-64641](https://github.com/advisories/GHSA-m99w-x7hq-7vfj) | Cleared |
| next | `>=14.1.1 <15.5.21` | high | [CVE-2026-64649](https://github.com/advisories/GHSA-89xv-2m56-2m9x) | Cleared |
| next | `>=13.0.0 <15.5.21` | moderate | [CVE-2026-64648](https://github.com/advisories/GHSA-68g3-v927-f742) | Cleared |
| next | `>=13.0.0 <15.5.21` | moderate | [CVE-2026-64647](https://github.com/advisories/GHSA-4633-3j49-mh5q) | Cleared |
| next | `>=13.0.0 <15.5.21` | moderate | [CVE-2026-64646](https://github.com/advisories/GHSA-4c39-4ccg-62r3) | Cleared |
| next | `>=12.0.0 <15.5.21` | high | [CVE-2026-64645](https://github.com/advisories/GHSA-p9j2-gv94-2wf4) | Cleared |
| next | `>=15.5.0 <15.5.21` | moderate | [CVE-2026-64644](https://github.com/advisories/GHSA-q8wf-6r8g-63ch) | Cleared |
| next | `>=13.0.0 <15.5.21` | moderate | [CVE-2026-64643](https://github.com/advisories/GHSA-955p-x3mx-jcvp) | Cleared |
| next | `>=13.4.0 <15.5.24` | critical | [CVE-2026-75604](https://github.com/advisories/GHSA-p293-qw3h-jr36) | Cleared |
| next | `>=10.0.0 <15.5.24` | critical | [GHSA-2xp9-vwfh-vxw4](https://github.com/advisories/GHSA-2xp9-vwfh-vxw4) | Cleared |
| next | `>=15.0.0 <15.5.27` | moderate | [CVE-2026-94543](https://github.com/advisories/GHSA-4jqv-mc3x-m676) | Cleared |
| next | `>=15.0.0 <15.5.27` | moderate | [CVE-2026-94484](https://github.com/advisories/GHSA-mcj8-r9mp-w47p) | Cleared |
| next | `>=10.0.0 <=15.5.27` | critical | [GHSA-2464-fhr4-w9xw](https://github.com/advisories/GHSA-2464-fhr4-w9xw) | Cleared |
| next | `>=13.0.0 <=15.5.27` | high | [CVE-2026-94482](https://github.com/advisories/GHSA-p3m5-59mp-jv5r) | Cleared |
| next | `>=15.2.0 <15.5.18` | high | [CVE-2026-45109](https://github.com/advisories/GHSA-26hh-7cqf-hhc6) | Cleared |
| next | `>=15.0.0 <=15.5.28` | moderate | [CVE-2026-119347](https://github.com/advisories/GHSA-7qx7-33qx-rqx2) | Cleared |
| next | `>=15.0.0 <=15.5.28` | moderate | [CVE-2026-119346](https://github.com/advisories/GHSA-f3mh-rxg3-f5g2) | Cleared |
| next | `<=15.5.28` | moderate | [CVE-2026-119348](https://github.com/advisories/GHSA-pc58-hwjq-p385) | Cleared |
| sharp | `<0.35.0` | high | [GHSA-f88m-g3jw-g9cj](https://github.com/advisories/GHSA-f88m-g3jw-g9cj) | Cleared |
| sharp | `<0.35.4` | high | [GHSA-rgj7-g3m4-5g8c](https://github.com/advisories/GHSA-rgj7-g3m4-5g8c) | Cleared |
| sharp | `<0.35.5` | high | [GHSA-wq5f-xc86-pv6w](https://github.com/advisories/GHSA-wq5f-xc86-pv6w) | Cleared |
| zod | `<4.6.6` | high | [CVE-2023-54404](https://github.com/advisories/GHSA-mrhx-c7xc-m3w5) | Cleared |
| @vitest/mocker, vitest | `>=2.1.0 <4.1.11` | moderate | [CVE-2026-84373](https://github.com/advisories/GHSA-82fw-gwwq-j7x9) | Image dev only |
| @vitest/mocker | `>=2.1.0-beta.7 <4.1.12` | moderate | [CVE-2026-112949](https://github.com/advisories/GHSA-qxg6-89mg-rqv8) | Image dev only |
| tinypool | `<=2.1.0` | critical | [CVE-2026-104848](https://github.com/advisories/GHSA-5gmw-xhrv-c9v3) | Image dev only |
| tinypool | `<2.1.2` | critical | [CVE-2026-104849](https://github.com/advisories/GHSA-85c8-ppgw-ccpr) | Image dev only |
| @vitest/mocker | `>=4.1.11 <4.1.12` | moderate | [CVE-2026-112950](https://github.com/advisories/GHSA-xp26-3454-mjgp) | Cleared |
| vite | `>=8.2.0 <=8.2.3` | moderate | [CVE-2026-112947](https://github.com/advisories/GHSA-vfpm-58rq-9qcg) | Cleared |

</details>
