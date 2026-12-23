# AGENT.md — AI 操作規則與交付合約

> 專案專屬架構、命名慣例與 17 條科學規則契約已抽離至 [`PROJECT_SPEC.md`](./PROJECT_SPEC.md)；UI 與教學規格見 [`DESIGN.md`](./DESIGN.md)；進度與交接見 [`PROGRESS.md`](./PROGRESS.md)。

## 1. 安全與範圍（必須 / 禁止）
- **必須**僅在專案根目錄（`c:\Projects\climate-change-simulator`）內讀寫與執行。
- **禁止**建立或跟隨指向專案根目錄以外的 Symlinks／Junctions。
- **禁止**修改、搬移或刪除 `docs/` 內任何唯讀參考檔案。
- **禁止**執行遞迴強制刪除指令（`rm -rf`、`Remove-Item -Recurse -Force`、`del /s /q`）。
- **禁止**未經使用者明確要求執行 `git push`、`git remote add/set-url` 或 `gh` 指令。
- **禁止**搜尋或讀取 `.env`、SSH 金鑰、API tokens 或瀏覽器憑證。
- **禁止**在 `src/`、`index.html`、`fonts/` 中引入任何外部 HTTP/HTTPS CDN、字型、圖片或追蹤碼。
- **必須**在同一項驗證連續失敗兩次、缺少相依檔或需求矛盾時立即停止，記錄於 `PROGRESS.md` 並如實回報。

## 2. 編碼與防踩坑規則（必須 / 禁止）
- **必須**維持 `src/data.js` 內 17 條 `CAUSAL_RULES` 與規範短 ID（`fossil_fuel`、`co2`、`cattle_population`、`global_temp` 等）不變。
- **必須**在所有本機圖檔、字體與音效使用相對路徑（**禁止**開頭 `/`）。
- **禁止**在 `SOUND_ASSETS` 引用磁碟上不存在的 `.mp3` 檔案。
- **禁止**對 `pip-mascot.png`、`logo-icon.png` 使用 `mix-blend-mode: multiply`。
- **禁止**在元件 CSS 硬編碼舊字體名稱，**必須**使用 `var(--font-display)` 或 `var(--font-body)`。
- **必須**在 Canvas PNG 匯出前等待 `document.fonts.ready`（附逾時保護）。
- **必須**對學生輸入的中文姓名採用統一系統繁中字型堆疊（避免 553 字子集缺字或高低不一）。
- **必須**維持預設語言為 English (`en`)，且切換鍵固定標示 **`EN / 中文`**（**禁止**改回 `EN / TC` 或 `EN / 繁中`）。
- **必須**統一使用單一星星制（`/12 ★`），**禁止**在學生介面重新引入 `Score /100` 或 `/400`。
- **禁止**在純靜態網頁中提供暗示「可遠端控制全班 iPad」的開關或文案。
- **必須**成對實作「儲存＋載入／匯入」功能 UI，且載入時保留使用者自訂座標。
- **必須**在 `edit_file` 使用具唯一性的前後文 `Target`，**禁止**使用短通用行匹配。
- **必須**在 `README.md` 與專案文件使用相對路徑連結（**禁止** `file:///c:/...`）。

## 3. 每次交付前強制規則
- **必須**在修改任何 `src/` 檔案後執行 `node scripts/build.mjs` 重新打包 `index.html`。
- **必須**在交付前依序執行：
  1. `node scripts/build.mjs`
  2. `node tests/run-tests.mjs`
  3. `node scripts/safety-check.mjs`
- **禁止**在任一測試失敗時直接交付給使用者；必須先修正。
- **必須**在交付回覆附上精簡的測試結果摘要（打包大小、`run-tests.mjs` 通過數、`safety-check.mjs` 狀態）。
- **必須**在完成實作後於 `PROGRESS.md` 底部附加簡潔的 Handoff Log。

## 4. 按需載入的工作流程（Skills）
- `.agents/skills/verify-and-deliver/SKILL.md` — 打包、全套測試、`PROGRESS.md` 與交付摘要流程。
- `.agents/skills/deploy-gh-pages/SKILL.md` — GitHub Pages 上線核對（大小寫敏感、相對路徑、`.nojekyll`、容量檢查）。
- `.agents/skills/compress-assets/SKILL.md` — 備份原圖至 `assets_backup/` 並以 Pillow 壓縮圖檔。
- `.agents/skills/bilingual-font-sync/SKILL.md` — 繁中字元子集檢查、字體堆疊與 Canvas PNG 中文輸出驗證。
