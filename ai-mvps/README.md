# AI Lab

Try four tasks for Lagoon, a fictional retailer launching a mug collection. On Laravel's `/ai-lab`, the public samples use local fixtures. They require no email, model call, upload or Next.js server.

## Live tools

| App | Local port | One-session output |
| --- | --- | --- |
| [Product listing](image-caption/README.md) | 3002 | Editable channel drafts, tags, alt text and facts to check |
| [Supplier terms](pdf-rag-chatbot/README.md) | 3000 | Page excerpts, deadline calculator and supplier checklist |
| [Customer feedback](sentiment-analyzer/README.md) | 3001 | Topic and sentiment filters, actions and reply drafts in CSV |
| [Interview prep](hr-screening/README.md) | 3003 | Job criteria, résumé evidence, gaps and selected questions for human review |

Each app imports controls, English and Indonesian labels, styles and fonts from [shared](shared). Copy or download your output before leaving. Keep confidential and personally identifying material out of the demo. See [storage and retention](DATABASE_INTEGRATION.md).

Set [`TEMPLATE_TYPE`](../README.md#choose-a-design) only in Laravel's root `.env`. Each tool receives the selected design during session verification and renders the matching layout and favicon on the server. The middleware caches verified responses for at most 15 seconds. Reload open tabs to see changes.

## Local setup

1. Configure the Laravel app and run its migrations. On a fresh database, seed the portfolio. On existing installations, keep CMS content and check the four project URLs. Use one distinct origin per tool.
2. Configure Laravel's `AI_LAB_CACHE_STORE` and the four URL and secret pairs in [the handoff guide](../docs/ai-lab-auth.md). Each Next app needs its own gitignored `.env.local`. Set `LARAVEL_API_URL` and `NEXT_PUBLIC_LARAVEL_API_URL` to the Laravel origin without `/api`. Set `MVP_APP_SECRET` to the matching server-only secret and `GEMINI_API_KEY` to a valid key. `GEMINI_MODEL` selects the model.
3. For supplier terms, configure `DATABASE_URL`, apply [db/schema.sql](pdf-rag-chatbot/db/schema.sql) and use a 3072-dimensional embedding model. See [Neon setup](pdf-rag-chatbot/VERCEL-NEON-SETUP.md).
4. Run `npm ci` and `npm run dev` inside each app directory. Keep the sibling `shared/` directory available during builds, including on Vercel. See [deployment settings](../docs/DEPLOYMENT-PRODUCTION.md).
5. Open Laravel's `/ai-lab`, select a sample and choose **Try with your data**. Each grant lasts 10 minutes. Two grants are available per email and tool per calendar month. Legacy links to the same tool share that limit. An unconfigured tool still offers its public sample.

## Checks

Run `npm test`, `npm run lint`, `npm run typecheck` and `npm run build` in each app. All four expose `GET /api/health`. The PDF health check also needs the database. The process-local request limits supplement Laravel's grant allowance and reset on restart.
