# Phase 4 — 即時模擬數值條、純 SVG(可縮放向量圖形) 折線圖與速度控制

## 目標
建立 `src/charts.js` 以驅動即時模擬迴圈（`▶ Run / Pause`、`Step`、`Reset`、`0.5x / 1x / 2x` 速度）、更新畫布卡片與 `#sim-bars` 的即時數值條，並渲染純 SVG 多序列時間趨勢折線圖（`svg#trend-chart`）。

## 前置條件
- `PROGRESS.md` 中 Phase 3 狀態為 `DONE`。
- 閱讀 `AGENT.md` 與 `DESIGN.md` 第 6、7 節。

## 允許建立／編輯的檔案
- `src/charts.js`（建立）
- `src/styles.css`（更新）
- `src/template.html`（必要時更新 `#sim-controls`、`#sim-bars`、`svg#trend-chart` 標記）
- `src/canvas.js`（僅新增更新 `.node-live-bar` 的掛鉤）
- `index.html`（透過 `node scripts/build.mjs` 重建）
- `PROGRESS.md`（於本階段結束時更新）

**禁止：** 嚴禁編輯 `src/data.js`、`src/engine.js`、`docs/`、`AGENT.md`、`DESIGN.md` 或 `scripts/safety-check.mjs`。

---

## 精確實作規格（`src/charts.js`）

1. **模擬狀態與迴圈控制器**
   - 維護狀態：`isRunning`、`speed`（`0.5x` = `600ms`、`1x` = `300ms`、`2x` = `150ms`）、`tickCount`、`history`（最多保留最近 40 筆紀錄）。
   - `#sim-controls` 中的控制按鈕（高度皆 `>= 44px`）：
     - `▶ Run` / `⏸ Pause` 切換按鈕（`#btn-sim-toggle`）
     - `⏭ Step` 單步按鈕（`#btn-sim-step`）
     - `↺ Reset Sim` 重設模擬按鈕（`#btn-sim-reset`）
     - 速度膠囊按鈕：`0.5x`、`1x`、`2x`（`aria-pressed`）
   - 每一 Tick(模擬步) 呼叫 `Engine.stepSimulation(nodesMap, activeEdges, 50, 0.25)`，平滑更新節點即時數值、附加至 `history`，並重新渲染數值條與 SVG 折線圖。

2. **即時數值條（`renderSimBars(nodesMap, lang)`）**
   - 於 `#sim-bars` 內為畫布上每個因素渲染一列：圖示 + 簡短標籤 + 數值／定性程度 + 變化方向指示。
   - 同步更新 `#node-layer` 上各卡片的 `.node-live-bar` 寬度與狀態標籤。

3. **純 SVG 時間序列折線圖（`renderTrendChart(history, nodesMap, lang)`）**
   - 渲染於 `svg#trend-chart`（`viewBox="0 0 320 200"`）：
     - Y 軸參考線（低／正常虛線基準線／高）與 X 軸時間標籤。
     - 圖表下方提供互動式圖例膠囊（`#trend-legend`），讓學生點擊開關個別因素序列。
     - 當 `history.length < 2` 時顯示友善空狀態提示訊息。

---

## 驗證指令
```powershell
node scripts/build.mjs
node tests/run-tests.mjs
node scripts/safety-check.mjs
```

## 完成定義
- 執行模擬時能平滑更新卡片條、`#sim-bars` 與 `svg#trend-chart`。
- 速度控制（`0.5x`、`1x`、`2x`）、暫停、單步與重設皆無閃爍或錯誤。
- `tests/run-tests.mjs` 與 `scripts/safety-check.mjs` 以 exit code `0` 結束。
- 更新 `PROGRESS.md` 並停止。
