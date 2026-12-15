# Customer feedback

Paste one review per line or use Lagoon's sample batch. Remove names and order numbers. Check recurring complaints, filter by topic and sentiment, and edit draft replies. Copy or export only visible rows as CSV. Review all responses before sending.

See [AI Lab setup](../README.md) for port 3001, environment variables, Laravel sessions and checks.

## API

`POST /api/analyze` requires a Laravel-verified session and a same-origin request. Submit JSON with `text` (up to 5,000 characters and 12 nonempty lines) and optional `language` (`en` or `id`).

```json
{
  "text": "The mug arrived chipped.\nLove the green finish.",
  "language": "en"
}
```

Each entry in `reviews` contains the one-based input `id`, `topic`, `sentiment`, `action` and `reply`. The server requires one result per review, including repeated reviews. Summary fields include `sentiment`, `confidence`, `emotions`, `explanation` and `analyzedAt`. Confidence and emotions are model estimates.

The app escapes formula-like cells in CSV files. The process-local limit is 10 requests per IP and session in 10 minutes.
