# Phase 1 — Scaffold(骨架)、Data Layer(資料層) 與 Offline Bundler(離線打包工具)

## 目標
建立核心資料層（`src/data.js`）、HTML 骨架（`src/template.html`）、基礎 Design Tokens(設計權杖) 與版面 CSS（`src/styles.css`）、零依賴 Bundler(打包工具)（`scripts/build.mjs`），以及初始 Schema(資料結構) 測試套件（`tests/run-tests.mjs`），最後產出初始版 `index.html`。

## 前置條件
- `PROGRESS.md` 中 Phase 0 狀態為 `DONE`。
- 閱讀 `AGENT.md` 與 `DESIGN.md` 第 3、4、7 節。

## 允許建立／編輯的檔案
- `src/data.js`（建立）
- `src/template.html`（建立）
- `src/styles.css`（建立）
- `scripts/build.mjs`（建立）
- `tests/run-tests.mjs`（建立）
- `index.html`（透過 `node scripts/build.mjs` 產生）
- `PROGRESS.md`（於本階段結束時更新）

**禁止：** 嚴禁觸碰 `docs/`、`AGENT.md`、`DESIGN.md`、`scripts/safety-check.mjs` 或專案根目錄外的任何檔案。

---

## 精確實作規格

### 1. `src/data.js`
以清晰的橫幅註解包覆教師可編輯資料：
```js
/* === TEACHER EDITABLE SECTION START: FACTORS, CAUSAL_RULES, MISSIONS === */
```
匯出（於瀏覽器掛載至 `window.ClimateData`，於 Node 環境匯出模組）：
- `CATEGORY_META`：顏色（`energy`: `#2563EB`、`carbon`: `#059669`、`forest`: `#166534`、`consequence`: `#EA580C`、`intervention`: `#7C3AED`）+ 淺底色與邊框色。
- `FACTORS`：符合 `DESIGN.md` 第 3 節的確切 17 個因素物件（`id`、`name: { en, zh }`、`unit: { en, zh }`、`category`、`baseline: 50`、`scope: 'core'|'sandbox'`、`icon`）。
- `FACTOR_ICONS`：全部 17 個圖示鍵（`plug`、`solar`、`barrel`、`trees`、`cow`、`co2`、`molecule`、`greenhouse`、`thermometer`、`storm`、`glacier`、`flood`、`axe`、`sapling`、`bulb`、`turbine`、`leaf_plate`）+ `polar_bear` 吉祥物的內聯 SVG(可縮放向量圖形) 字串對照表。零外部 `<img>` 或 URL。
- `CAUSAL_RULES`：符合 `DESIGN.md` 第 4 節的確切 17 條規則物件（`r01` 至 `r17`）。**務必雙重核對每條規則的 `from`、`to`、`sign`、`weight`（`0.3–0.6`）與 `scope`。**
- `MISSIONS`：符合 `DESIGN.md` 第 7 節的 3 個任務定義：
  - `m1`：`fossil_fuel`、`co2`、`ghg`、`global_temp`（3 條必備連結，4 個虛線插槽座標）。
  - `m2`：`fossil_fuel`、`forest_area`、`cattle_population`、`co2`、`methane`、`ghg`（5 條必備連結，1 題 MCQ(單選題)）。
  - `m3`：`global_temp`、`glacier_area`、`extreme_weather`、`flood_frequency`（3 條必備連結，Predict-then-Simulate(先預測、後模擬) 挑戰）。
- `SANDBOX_PRESETS`：3 個預設情境（`complete`、`low_emission`、`high_emission`），含節點座標與初始滑桿值。
- `I18N`：頁首、按鈕、因素庫、模擬控制與回饋標籤的 `{ en: { ... }, zh: { ... } }` 字典。
`/* === TEACHER EDITABLE SECTION END === */`

**模組雙重相容規則：** 因為 `scripts/build.mjs` 會將 `src/*.js` 打包為 `index.html` 內的內聯 `<script>`（使 `index.html` 在 `file://` 下運作而無 ES Module CORS(跨來源資源共享) 問題），`src/*.js` 應使用 IIFE(立即呼叫函式運算式) 或全域命名空間 `window.ClimateSim`，並在底部加上選擇性 CommonJS/Node 匯出：
```js
if (typeof module !== 'undefined' && module.exports) {
  module.exports = { CATEGORY_META, FACTORS, FACTOR_ICONS, CAUSAL_RULES, MISSIONS, SANDBOX_PRESETS, I18N };
}
```

### 2. `src/template.html`
- 合法的 HTML5 `<html lang="en">`，含 `<meta charset="UTF-8">` 與 `<meta name="viewport" content="width=device-width, initial-scale=1.0">`。
- 供 `scripts/build.mjs` 取代的佔位符：`<!-- {{STYLE_INJECT}} -->` 與 `<!-- {{SCRIPT_INJECT}} -->`。
- 具備固定 ID 的語意化版面容器：
  - `#intro-screen`（首頁視圖）
  - `#app-shell`（主工作區，進入任務／沙盒前預設隱藏）：
    - `header#top-bar`（`#mission-title`、`#progress-wrap`、`#btn-hint`、`#btn-check`、`#btn-reset`、`#btn-lang`、`#btn-home`）
    - `aside#palette-panel`（`#palette-list`）
    - `main#canvas-stage`（`#canvas-grid`、`svg#arrow-layer`、`#node-layer`、`#ghost-layer`、`#arrow-popover`）
    - `aside#sim-panel`（`#sim-controls`、`#sim-bars`、`svg#trend-chart`、`#coach-box`、`#mission-extra`）
  - `#modal-overlay`（測驗、科學小知識、儲存／載入、預測彈窗）
- 零外部 `<script>` 或 `<link>` URL。

### 3. `src/styles.css`
- 最小基礎字體 `html, body { font-size: 16px; }`；使用系統無襯線字型堆疊（`-apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, sans-serif`）。
- 所有互動按鈕／控制項：`min-height: 44px; min-width: 44px;`。
- Responsive Grid(響應式網格)：桌面／平板橫向 3 欄（`250px | 1fr | 320px`），直向平板（`<= 1024px`）自動垂直堆疊。
- 點狀畫布網格背景（`radial-gradient(#cbd5e1 1.25px, transparent 1.25px)`，間距 `20px 20px`，底色 `#f8fafc`）。

### 4. `scripts/build.mjs`
- 讀取 `src/template.html`、`src/styles.css` 與依序排列的 JS 模組（`data.js`、`engine.js`、`canvas.js`、`charts.js`、`intro.js`、`coach.js`、`missions.js`、`sandbox.js`、`app.js` — 在 Phase 1–7 期間優雅略過尚未建立的模組）。
- 將 `<style>...</style>` 與 `<script>...</script>` 注入並輸出 `index.html`。
- 印出打包後的位元組大小與包含的模組清單。

### 5. `tests/run-tests.mjs`
- 使用 `node:assert/strict` 的零依賴 Node 測試腳本。
- Phase 1 斷言項目：
  - `FACTORS.length === 17`（12 core + 5 sandbox）。
  - `CAUSAL_RULES.length === 17`（12 core + 5 sandbox）。
  - 每條規則的 `from` 與 `to` 皆存在於 `FACTORS`，`sign` 為 `1` 或 `-1`，`weight` 介於 `[0.3, 0.6]`。
  - 每個因素皆有 `name.en`、`name.zh`，且 `icon` 存在於 `FACTOR_ICONS`。
  - `MISSIONS.length === 3` 且 `SANDBOX_PRESETS.length === 3`。

---

## 驗證指令
```powershell
node scripts/build.mjs
node tests/run-tests.mjs
node scripts/safety-check.mjs
```
三項指令皆必須以 exit code `0` 結束。

## 完成定義
- `index.html` 乾淨建置，於瀏覽器開啟無 Console(主控台) 錯誤。
- 所有 Phase 1 測試與 `safety-check.mjs` 通過。
- 更新 `PROGRESS.md`（標記 Phase 1 `DONE`、勾選驗收框、附加交接紀錄）並停止。
