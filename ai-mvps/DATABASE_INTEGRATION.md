# AI Lab storage and retention

| Data | Where it goes | Lifetime |
| --- | --- | --- |
| Public sample edits | Browser memory | Current page |
| Interactive template completion marks | A per-tool flag in browser session storage, with no inputs or identifiers | Current browser tab |
| Live image, review or résumé input | Next.js and Gemini | No application history. Provider terms apply. |
| Live supplier PDF | Text, embeddings and filename in PostgreSQL. Text and questions go to Gemini. | Access requires the original live session. Rows expire after `DOCUMENT_TTL_MS` (30 minutes by default). A later successful upload triggers cleanup. |
| Drafts and worksheets | Browser memory, plus any user-selected clipboard or download destination | Current page for browser state. Exported files remain with the user. |
| Access grants | Laravel `access_requests`, including email and IP for access control | Access expires after 10 minutes. Records remain for quota enforcement. |
| Engagement | Laravel `engagement_counts` | Daily aggregate by event and tool. No visitor ID, email, IP, input or response column. |

The CMS reports totals for 7 or 30 calendar days including today. A sample counts once per page after its first result. A live start counts after a successful server-side session exchange. Contact actions include contact links, email actions and LinkedIn clicks. Repeated actions can count. These numbers measure activity, not unique visitors or completed inquiries.

The PDF app uses [PostgreSQL with pgvector](pdf-rag-chatbot/db/schema.sql). Keep database URLs, model keys and session secrets in server-only environment variables. Never place credentials in `NEXT_PUBLIC_*` variables.
