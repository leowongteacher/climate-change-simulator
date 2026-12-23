# Self-Hosted Fonts (`./fonts/`)

All fonts are bundled locally in `.woff2` format (no external CDN required; ~341 KB total):

| File | Font Family | Weights | Notes |
| :--- | :--- | :--- | :--- |
| `fredoka.woff2` | `Fredoka` | `400–700` (variable) | English headings, logo wordmark, buttons, pills (~29 KB) |
| `nunito-sans.woff2` | `Nunito Sans` | `400–700` (variable) | English body copy & factor cards (~31 KB) |
| `chiron-goround-tc-500.woff2` | `Chiron GoRound TC` | `500` | Traditional Chinese subset (553 chars used in `src/`, ~140 KB) |
| `chiron-goround-tc-700.woff2` | `Chiron GoRound TC` | `700` | Traditional Chinese subset (553 chars used in `src/`, ~141 KB) |

> **Note:** If you add new Traditional Chinese copy containing characters not previously used in `src/`, any missing glyph will cleanly fall back to the system rounded font stack (`"Hiragino Maru Gothic ProN", "Microsoft JhengHei UI"`), or you can regenerate the subset `.woff2` files.
