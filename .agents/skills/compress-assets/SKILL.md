---
name: compress-assets
description: >-
  Safely back up original images to assets_backup/ and batch-compress active
  PNG/JPEG assets with Pillow for fast classroom iPad and GitHub Pages loading
  while preserving RGBA transparency.
---

# Compress Assets

Use this skill when adding or replacing large images (> 500 KB) inside `assets/`.

## Target Sizes

| Asset Group | Max Size | Format & Quality |
| :--- | :--- | :--- |
| `assets/factors/*.png` | `320×320` | RGBA PNG, `optimize=True, compress_level=9` |
| `assets/ui/logo-icon.png` | `384px` wide | RGBA PNG (preserve transparency) |
| `assets/ui/pip-mascot.png` | `512×512` | RGBA PNG (preserve transparency) |
| `assets/ui/earth_*.png` | `256×256` | RGBA PNG |
| `assets/mission-*.jpeg` | `960px` wide | Progressive RGB JPEG, `quality=84` |
| `assets/backgrounds/zone_bg_*.jpeg` | `768px` wide | Progressive RGB JPEG, `quality=82` |

## Steps

1. Confirm `assets_backup/` is listed in `.gitignore` and back up originals **without overwriting** an existing backup.
2. Verify Pillow is installed (`python -c "from PIL import Image; print('OK')"`).
3. Resize using `Image.Resampling.LANCZOS`, keeping `RGBA` mode on all PNGs.
4. Print before/after file sizes and total savings.
5. Run the `verify-and-deliver` skill to confirm offline paths and tests pass.
6. Reminder: never use `mix-blend-mode: multiply` on `pip-mascot.png` or `logo-icon.png`.
