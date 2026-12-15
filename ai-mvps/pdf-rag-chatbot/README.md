# Supplier terms

Use a searchable, non-confidential PDF. Select a question about damage claims, delivery, payment or warranty, or ask your own question. Check the retrieved excerpts in the original document before acting. The calculator adds whole calendar days or hours in local wall time. Check time zones, daylight saving changes, business days and exceptions separately. Copy or download the session brief with sources and checklist.

Follow [AI Lab setup](../README.md) for access on port 3000 and [Neon setup](VERCEL-NEON-SETUP.md) for PostgreSQL. The app uses `DATABASE_URL` and [db/schema.sql](db/schema.sql). `EMBEDDING_MODEL` defaults to `gemini-embedding-001` with 3072 dimensions.

## API

- `POST /api/upload` accepts one multipart `file`. PDF limits default to 10 MB (`MAX_FILE_SIZE` in bytes), 1,000 pages and 500,000 extracted characters. Returns `document` with `id`, `filename`, `chunkCount` and `uploadedAt`.
- `POST /api/chat` accepts JSON with `documentId`, `question` (up to 2,000 characters), optional `language` (`en` or `id`) and optional `includeSources`. The default response is plain text. With sources enabled, newline-delimited JSON carries draft `delta` objects and one final `{answer, sources}` record. Each source has `page`, `index` and `text`. The app omits unsupported page references and reports missing evidence.
- `GET /api/health` reports database availability.

Each document belongs to its uploading session. Text and vectors expire after `DOCUMENT_TTL_MS` (default 30 minutes). Expired rows are purged on subsequent uploads. The server retrieves up to five relevant chunks per question. Page numbers are checked against retrieved pages. A citation alone cannot establish that the answer is correct.

Run `npm test` to exercise the upload and chat routes with a local PostgreSQL test database, vector extension, synthetic PDFs and stubbed model replies.
