# PROJECT_SPEC.md — 本專案架構、命名慣例與科學契約

> 本檔案承接自原本 122 行 `AGENT.md` 中專屬於 **Climate Detective Adventure** 的架構與科學契約，讓 `AGENT.md` 維持精簡（~50 行）。通用安全與交付規則請見 [`AGENT.md`](./AGENT.md)。

---

## 1. 儲存庫結構與擁有權對照表

| 路徑 | 角色 | 可變性 |
| :--- | :--- | :--- |
| `AGENT.md` / `AGENTS.md` | 精簡核心規則／Antigravity 自動載入指標 | 僅於使用者確認規則修訂時更新 |
| `PROJECT_SPEC.md` | 本專案專屬結構、命名與科學契約（本檔案） | 隨架構／契約變更同步更新 |
| `DESIGN.md` | 教學、數學模型、UI 色彩／字體／版面與無障礙規格 | 隨產品／視覺規格確認後更新 |
| `FACTOR_NAMES.md` | 17 項因素三層中英文名稱對照表（`name` / `shortName` / `deckLabel`） | 修改因素名稱時同步更新 |
| `PROGRESS.md` | Phase 0–8 狀態表與 Session Handoff Log | 每次迭代結束時附加紀錄 |
| `README.md` | 雙語專案說明＋GitHub Pages 線上連結（須用相對路徑） | 隨主要功能／部署方式更新 |
| `docs/` | HK EDB 參考 PDF 與概念圖 | **永遠嚴格唯讀** |
| `assets/` | 壓縮後執行期圖檔與音效（`ui/`、`factors/`、`backgrounds/`、`sounds/`、`mission-1..4-*.jpeg`） | 新增／替換大圖前先備份並壓縮 |
| `assets_backup/` | 原始未壓縮圖檔備份（已列入 `.gitignore`） | 禁止刪除或推送至 GitHub |
| `fonts/` | 自架離線 `.woff2` 字體（`fredoka`、`nunito-sans`、`chiron-goround-tc-500/700`） | 增減中文字元子集時更新 `fonts/README.md` |
| `src/` | 9 個有序 IIFE 原始碼模組＋`template.html`＋`styles.css` | 主要編輯區 |
| `src/config/assetsConfig.js` | 與 `src/data.js` 同步的資產與規則參照註冊表 | 資產／規則變更時同步更新 |
| `scripts/build.mjs` | 零依賴打包器 → 輸出單檔 `index.html` | 僅於建置流程調整時修改 |
| `scripts/safety-check.mjs` | 工作區邊界、`docs/` 完整性、離線與 `CAUSAL_RULES` 守護腳本 | 僅隨已確認之契約更新 |
| `tests/run-tests.mjs` | 19 項單元＋QA 回歸測試（含 72 項 `runSelfTest()`） | 隨功能與回歸問題擴充 |
| `index.html` | 最終單檔離線交付物（含 `TEACHER EDITABLE SECTION`） | **透過 `node scripts/build.mjs` 自動產生** |

---

## 2. `src/` 模組打包順序（`scripts/build.mjs`）

1. `src/data.js` — 單一事實來源：`TEACHER_PIN`、`SOUND_ASSETS`、`CATEGORY_META`、`UI_ASSETS`、`DECK_TABS`、`ZONES`、`ARROW_STYLES`、`FACTOR_ASSET_META`、`FACTORS`（17）、`CAUSAL_RULES`（17）、`MISSIONS`（4）、`SANDBOX_PRESETS`（3）、`I18N`。
2. `src/engine.js` — `validateLink`、`getProgressiveHint`、`topologicalSort`、`stepSimulation`、`runSelfTest()`（72 checks）。
3. `src/canvas.js` — 4 區滿版畫布、橫向扁卡 `176×58px`、雙側磁吸連接點（`18px` 可見＋`44×44px` `::before` 觸控區）、白外框卡通曲線箭頭、縮放與右下角 `Auto-Arrange`、底部木質凹槽手牌。
4. `src/charts.js` — 模擬迴圈、`propagateLive()` 即時聯動、智慧避卡可縮放 `#trend-drawer`（`Focus / All`）。
5. `src/intro.js` — 首頁 Quest Map（4 欄 `16:10` 單頁平板零捲動）與 `Detective Field Guide` 彈窗。
6. `src/coach.js` — 左下角 Pip 破框金邊圓章（`84px`）、預設收合 `TIPS ▾` 對話氣泡與答對／答錯動畫。
7. `src/missions.js` — Stage 1–4 任務流程、鼓勵式 3 星評分（`/12 ★`）、Stage 4 三步驟探究彈窗、`localStorage` 存檔。
8. `src/sandbox.js` — 沙盒模式（解鎖全部 17 項因素）、3 個 Presets、自由試錯 `Check ✓`、`.json` 儲存／載入／匯入（保留自訂座標）。
9. `src/app.js` — 主控串接、`CS.Sound`（Web Audio 卡通合成＋本機 MP3 覆蓋）、獨立全頁 Report Card（保留 Top Bar、`1200×760` PNG 匯出）、Teacher Console（PIN 預設 `Blmcsswcw`）。

---

## 3. 命名慣例與儲存鍵

- **全域命名空間**：`window.ClimateSim`（模組內簡稱 `CS`），所有模組採 IIFE 格式相容離線 `file://` 與 GitHub Pages。
- **CSS 前綴**：
  - `.qm-*`：首頁 Quest Map
  - `.fg-*`：Detective Field Guide 彈窗
  - `.eco-*`：Stage 1–4 與 Sandbox 工作區
  - `.rc-*`：Report Card 成績表頁面
  - `.tc-*`：Teacher Console 教師控制台
- **DOM ID 前綴**：`btn-*`、`hud-*`、`trend-*`、`rc-*`、`tc-*`。
- **儲存鍵（`localStorage`）**：
  - `climateSim_progress_v1` — 4 關星等、解鎖狀態、提示／錯誤紀錄與探究紀錄
  - `climateSim_sandbox_v1` — 沙盒本機存檔
  - `cda_field_guide_seen` — 首次造訪自動開啟 Field Guide 旗標
  - `cda_student_info_v1` — 學生班別、學號、姓名（僅本機）
- **因素 ID 與圖檔對應**：
  - `src/data.js` 保留 canonical short IDs（如 `fossil_fuel`、`co2`、`cattle_population`、`global_temp`、`extreme_weather`）；`cattle_population` 介面顯示固定為 **`Cow Population`**。
  - 圖檔位於 `assets/factors/*.png`（完整英文檔名，如 `global_average_temperature.png`），統一透過 `FACTOR_ASSET_META` 對應。
- **部署檔案清單**：GitHub Pages 只需 `index.html`、`assets/`、`fonts/` 與 `.nojekyll`。

---

## 4. 不可變的科學與互動契約

- 全部 **17 條 `CAUSAL_RULES`**（12 條 core + 5 條 sandbox，含 `r09: global_temp -> extreme_weather (+)`）嚴禁翻轉 `sign`（`+1` / `-1`）、`from -> to` 方向或移除規則；權重保持在 `[0.3, 0.6]`。
- 學生於 Stage 1–4 與 Sandbox 皆可自由試錯建立連線；`Check ✓` 明確標示對錯（正確保留紅／藍顏色＋小綠 `✓` 徽章；錯誤／無效顯示紅虛線 `!` 與摘要彈窗），`stepSimulation()` 僅傳遞有效連線。
- 學生介面採**無單位中點雙向連續刻度**（左冷藍 ↔ 中央基準 ↔ 右暖紅）搭配方向箭號（`▼▼`–`▲▲`），不顯示原始 `-50..+50` 或 `0–100` 數字。
- **資產規範**：
  - UI 與吉祥物：`assets/ui/logo-icon.png`、`assets/ui/pip-mascot.png`（保留 `assets/ui/pip_polar_bear.png` 作備份勿刪）。
  - 4 區滿版背景：`assets/backgrounds/zone_bg_*.jpeg`（不隨畫布縮放）。
  - 嚴禁將文字、數字、按鈕、滑桿或箭頭烘焙進圖片中；圖示／吉祥物使用 `object-fit: contain` 且保留真實 RGBA 透明度。
