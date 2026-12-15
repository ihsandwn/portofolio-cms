# Interview prep

Use a fictional or anonymized résumé and a job description. Gemini proposes up to eight job-related criteria with résumé excerpts, points to clarify and open-ended questions. An interviewer checks the sources, chooses questions and makes all hiring decisions. There is no score, ranking or hiring recommendation.

## Workflow

1. Follow [AI Lab setup](../README.md) and open the live tool on port 3003 through Laravel.
2. Paste duties or select **Use Lagoon role**. Choose one text PDF up to 10 MB with 50–50,000 extracted characters. The job description can contain up to 20,000 characters.
3. Check each quote against the original. Missing evidence means the interviewer should ask for an example.
4. Select the questions to include. Copy the worksheet or download it as text before leaving the page.

## API

`POST /api/screen` accepts multipart fields `file`, `jobDescription` and `language` (`en` or `id`). The server verifies the Laravel session, checks the file and parses its text. It discards criteria absent from the original job description and suppresses unverifiable résumé quotes. Matching tolerates differences in whitespace.

```json
{
  "success": true,
  "filename": "example.pdf",
  "criteria": [
    {
      "criterion": "Resolve damaged orders and returns.",
      "evidence": "Handled exchanges and returns by email.",
      "gap": "How were damaged items documented?",
      "question": "How would you handle a damaged order from first report to replacement?"
    }
  ],
  "screenedAt": "2026-12-14T09:00:00.000Z"
}
```

Both `evidence` and `gap` can be null. The app keeps the worksheet in the current tab. The server sends extracted text to Gemini. The process-local limit is 10 requests per IP and session in 10 minutes.
