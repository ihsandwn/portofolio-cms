# Product listing

Use a public product photo. Select **Storefront**, **Social post** or **Marketplace**. Each channel keeps a separate editable draft for the selected photo. Edit the title, copy, alt text and search tags before copying or downloading the text. Review suggested checks with the supplier. Choosing a new photo clears all drafts.

See [AI Lab setup](../README.md) for port 3002, the Laravel session exchange and test commands.

## API

`POST /api/caption` accepts multipart fields `file`, `language` (`en` or `id`) and `channel` (`storefront`, `social` or `marketplace`). The server verifies the Laravel session before processing uploads.

JPEG, PNG, WebP and GIF are supported up to 10 MB. The file extension, optional MIME type and signature must agree. Gemini processes the image. The app does not retain an image history.

The validated response includes `title`, `caption`, `altText`, `tags`, `verify`, `categories`, `objects`, `colors`, `mood`, `channel`, `filename`, `captionedAt` and `success`.
