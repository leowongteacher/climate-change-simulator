# Phase 3 — 互動式畫布、拖曳與 SVG(可縮放向量圖形) 因果箭頭

## 目標
建置 `src/canvas.js`（以及 `src/styles.css` 中對應樣式），實作仿 SageModeler 的左側因素庫、點狀互動畫布、Pointer Events(指標事件) 拖曳（加上 Tap-to-Place(點選放置) 備援）、卡片內建 `0–100` 滑桿、SVG(可縮放向量圖形) 曲線 `+`/`−` 箭頭、箭頭點擊彈窗（翻轉符號／刪除）以及即時 `CAUSAL_RULES` 驗證與紅色錯誤閃爍。

## 前置條件
- `PROGRESS.md` 中 Phase 2 狀態為 `DONE`。
- 閱讀 `AGENT.md` 與 `DESIGN.md` 第 5、7 節。

## 允許建立／編輯的檔案
- `src/canvas.js`（建立）
- `src/styles.css`（更新）
- `src/template.html`（必要時調整畫布／彈窗標記）
- `index.html`（透過 `node scripts/build.mjs` 重建）
- `PROGRESS.md`（於本階段結束時更新）

**禁止：** 嚴禁編輯 `src/data.js`、`src/engine.js`、`docs/`、`AGENT.md`、`DESIGN.md` 或 `scripts/safety-check.mjs`。

---

## 精確實作規格（`src/canvas.js`）

1. **左側因素庫渲染（`renderPalette(allowedFactorIds)`）**
   - 依類別（`energy`、`carbon`、`forest`、`consequence`、`intervention`）分組，顯示類別色彩邊框／徽章。
   - 每個項目顯示：內聯 SVG 圖示 + 本地化因素名稱 + `+ Add` 按鈕（`>= 44px`）。
   - 同時支援從因素庫 **Pointer 拖曳** 至 `#canvas-stage`，以及**單次點擊／觸控**自動放置於下一個空位（提升平板無障礙性）。
   - 已放置於畫布上的因素標記為 `.is-placed`（停用或顯示已加入狀態）以防重複節點。

2. **畫布節點卡片（`renderNodes()`）**
   - 定位於 `#node-layer` 內，座標 `(x, y)` 限制於畫布邊界內。
   - 卡片結構（`min-width: 175px`，標題列設定 `touch-action: none`）：
     - 依類別（`CATEGORY_META`）著色的標題列，含因素名稱與 `×` 移除按鈕（`44×44` 觸控區）。
     - `0–100` `<input type="range" min="0" max="100">` 滑桿與顯示值。
     - `.node-live-bar` 即時進度條佔位（於 Phase 4 驅動動畫）。
     - 輸出連接埠 `.port-out`（`44×44` 觸控目標），標示 `Connect →`。
   - 拖曳標題列時使用 `setPointerCapture` 平滑移動卡片，並即時更新相連的 SVG 箭頭。

3. **繪製箭頭（Pointer 拖曳 + 點選連接備援）**
   - 從 `.port-out` 拖曳至目標卡片時，於 `svg#arrow-layer` 繪製即時預覽線；放開於目標卡片時開啟 2 按鈕選擇彈窗（`+ Same Direction` / `− Opposite Direction`），並立刻呼叫 `Engine.validateLink(from, to, sign, activeEdges, lang)`。
   - **Tap-to-Connect(點選連接) 備援（平板與鍵盤）**：點擊卡片 A 的 `.port-out` 標記為待連線來源（`aria-pressed="true"` + 高光外框），再點擊卡片 B 開啟相同的 `+` / `−` 關係選擇器。

4. **SVG 箭頭與色盲友善編碼**
   - 在 `svg#arrow-layer` 渲染平滑的三次 Bézier Curve(貝茲曲線) `<path>`，搭配 `<defs>` 箭頭 `<marker>`（`#arrowhead-pos` 紅 `#DC2626`、`#arrowhead-neg` 藍 `#2563EB`）。
   - `+` 連結：紅色實線 `#DC2626`、`stroke-width="3.5"`、中點圓形紅色 `(+)` 徽章。
   - `−` 連結：藍色虛線 `#2563EB`、`stroke-dasharray="8 5"`、`stroke-width="3.5"`、中點圓形藍色 `(−)` 徽章。
   - 點擊箭頭或中點徽章開啟 `#arrow-popover`：`Flip +/−`（透過 `Engine.validateLink` 重新驗證）、`Delete Link`、`Close`。

5. **驗證回饋與錯誤閃爍**
   - 當 `Engine.validateLink(...)` 回傳 `ok: false` 時，短暫顯示紅色閃爍臨時線（`.edge-error-flash`，約 700ms）並呼叫 `onValidationFeedback(...)` 回呼顯示蘇格拉底式提示訊息。

---

## 驗證指令
```powershell
node scripts/build.mjs
node tests/run-tests.mjs
node scripts/safety-check.mjs
```

## 完成定義
- `index.html` 乾淨建置；因素庫拖曳／點選、卡片拖曳、滑桿更新、埠對埠畫箭頭、`+`/`−` 選擇、翻轉／刪除箭頭與無效連線紅閃皆運作流暢。
- `tests/run-tests.mjs` 與 `scripts/safety-check.mjs` 以 exit code `0` 結束。
- 更新 `PROGRESS.md` 並停止。
