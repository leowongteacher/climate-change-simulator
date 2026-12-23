# Phase 7 — Sandbox Mode(沙盒模式)、Presets(預設情境)、儲存／載入與 PNG 匯出

## 目標
建立 `src/sandbox.js` 以驅動完整沙盒探索模式：全部 12 項核心 + 5 項干擾因素、3 個一鍵情境預設、`localStorage` 儲存／載入、純離線 SVG-to-Canvas PNG 匯出，以及嚴格的 `CAUSAL_RULES` 驗證。

## 前置條件
- `PROGRESS.md` 中 Phase 6 狀態為 `DONE`。
- 閱讀 `AGENT.md` 與 `DESIGN.md` 第 3、4、7 節。

## 允許建立／編輯的檔案
- `src/sandbox.js`（建立）
- `src/styles.css`（更新）
- `src/template.html`（必要時更新沙盒工具列／彈窗容器）
- `index.html`（透過 `node scripts/build.mjs` 重建）
- `PROGRESS.md`（於本階段結束時更新）

**禁止：** 嚴禁編輯 `src/data.js`、`src/engine.js`、`docs/`、`AGENT.md`、`DESIGN.md` 或 `scripts/safety-check.mjs`。

---

## 精確實作規格（`src/sandbox.js`）

1. **沙盒工作區模式（`enterSandbox()`）**
   - 在左側因素庫解鎖全部 17 項因素（`12 項核心` + `5 項干擾因素`）。
   - 於 `#mission-extra` 顯示沙盒工具列（按鈕皆 `>= 44px`）：
     - 預設 1：`Load Complete Example`（`complete`）— 載入符合 `docs/map.png` 的 12 個核心節點與 12 條有效邊。
     - 預設 2：`Low-Emission Scenario`（`low_emission`）— 核心 + 植樹、太陽能／風能、節能、減牛情境。
     - 預設 3：`High-Emission Scenario`（`high_emission`）— 核心 + 砍伐森林、高能源需求、高牛隻數量、低再生能源情境。
   - 仍嚴格對每條學生繪製的箭頭執行 `Engine.validateLink(...)`。

2. **`localStorage` 儲存與載入（`climateSim_sandbox_v1`）**
   - `Save Model`：將 `{ nodes, edges, savedAt }` 序列化存入 `localStorage`，並由 Pip 顯示確認訊息。
   - `Load Model`：還原已儲存的節點、初始滑桿值與經重新驗證的邊至畫布；若尚無存檔則友善提示。

3. **純離線 PNG 匯出（`exportCanvasPNG()`）**
   - 零外部函式庫（嚴禁使用 `html2canvas`）。
   - 直接繪製於離屏（Offscreen）HTML5 `<canvas>`（點狀背景、標題列、紅實線 `+` / 藍虛線 `−` 箭頭與圓形徽章、含類別色彩標題與量條的因素卡片）。
   - 使用 `canvas.toDataURL('image/png')` 轉換並觸發 `<a download="climate-change-model.png">` 下載。

---

## 驗證指令
```powershell
node scripts/build.mjs
node tests/run-tests.mjs
node scripts/safety-check.mjs
```

## 完成定義
- 3 個沙盒預設情境皆可乾淨載入並依預期氣候方向單調模擬。
- 透過 `localStorage` 可跨重新整理儲存／載入。
- 匯出 PNG 在離線無錯誤下可下載清晰的圖表。
- `tests/run-tests.mjs` 與 `scripts/safety-check.mjs` 以 exit code `0` 結束。
- 更新 `PROGRESS.md` 並停止。
