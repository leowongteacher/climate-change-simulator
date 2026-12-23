# AGENT.md — AI Agent(人工智慧代理) 主操作手冊與 Harness(框架) 安全合約

本檔案是所有在 `climate-change-simulator` 工作的 AI Coding Agent(人工智慧程式代理) 的**強制性操作手冊**。在閱讀程式碼或執行任何指令前，必須先完整閱讀本檔案。

---

## 1. 不可協商的 Harness(框架) 與安全防護規則

1. **Workspace Jail(工作區邊界限制)**
   - 僅能於專案根目錄（`c:\Projects\climate-change-simulator`，即 `.`）內進行讀取、寫入與執行。
   - 嚴禁跳出專案根目錄（`..`、`~`、`C:\Users\...`、`%APPDATA%`、系統目錄或相鄰儲存庫）。
   - 嚴禁建立、跟隨或檢查任何解析至專案根目錄之外的 Symlinks(符號連結)／Junctions(接合點)。

2. **Git 與遠端操作禁止（禁止 Push 至 GitHub）**
   - 嚴禁執行 `git push`、`git push --force`、`git remote add`、`git remote set-url`、`gh`、`git reset --hard` 或 `git config --global`。
   - 嚴禁自行初始化遠端儲存庫或推送至 GitHub。
   - 僅在 `.git` 已存在時，允許執行唯讀的本機檢查（`git status`、`git diff`、`git log`）。

3. **Offline(離線) 與網路隔離**
   - 嚴禁執行 `npm install`、`pnpm`、`yarn`、`pip install`、`curl`、`wget`、`Invoke-WebRequest` 或任何網路擷取／上傳指令。
   - 嚴禁在 `src/` 或 `index.html` 中嵌入外部 CDN(內容傳遞網路) `<script>`、`<link>`、`@import`、字型 URL 或外部圖片 URL。
   - 最終交付的 `index.html` 在瀏覽器中直接透過 `file://` 開啟時，必須能 **100% 離線運作**。

4. **唯讀參考資料保護（`docs/`）**
   - 嚴禁編輯、重新命名、移動或刪除 `docs/` 內的任何檔案：
     - `docs/map concept.png`
     - `docs/map.png`
     - `docs/Building_an_interactive_system_to_explore_socio-scientific_issues_Ws_Chi.pdf`
     - `docs/Reference_Material.pdf`

5. **禁止破壞性指令**
   - 嚴禁對 `.`、`docs/`、`src/`、`tasks/` 或 `tests/` 執行遞迴強制刪除指令（`rm -rf`、`Remove-Item -Recurse -Force`、`del /s /q`）。

6. **Secret(機密) 與憑證衛生**
   - 嚴禁搜尋或讀取 `.env`、SSH keys(金鑰)、API tokens(權杖)、瀏覽器 Cookies 或使用者憑證。
   - 嚴禁注入分析追蹤、Telemetry(遙測)、追蹤像素或外部連結。

7. **嚴格的 Phase Scope Lock(階段範圍鎖定)**
   - 僅能編輯當前啟用之 `tasks/phase-XX-*.md` 藍圖中 **「允許建立／編輯的檔案」** 明確列出的檔案。
   - 預設每個 Session(工作階段) **最多完成一個階段（Phase）**，驗證完成後更新 `PROGRESS.md` 並妥善停止。

8. **Stop-on-Block Protocol(遇阻即停協議)**
   - 若同一項驗證檢查失敗**兩次**、缺少相依檔案，或兩項需求互相矛盾：
     - **立即停止。** 不要自行拼湊權宜之計、放寬 Assert(斷言) 條件或繞過 `scripts/safety-check.mjs`。
     - 將確切的阻塞原因記錄在 `PROGRESS.md` 的 **Session Handoff Log(工作階段交接紀錄)** 中，並向使用者回報。

---

## 2. 強制性 7 步驟 Session Protocol(工作階段協議，適用於輕量／執行型模型)

每個新的編碼工作階段必須嚴格依序執行以下步驟：

1. **閱讀 `AGENT.md`**（本檔案）以載入所有防護規則與不變量。
2. **閱讀 `PROGRESS.md`** 以找出下一個唯一的 `PENDING`（或 `IN_PROGRESS`）階段。
3. **僅閱讀**該執行階段的藍圖（`tasks/phase-XX-*.md`）與 `DESIGN.md` 中對應的章節。不要載入無關的未來階段檔案。
4. **嚴格實作**該藍圖列出的交付項目，遵守每個檔案白名單、函式簽章、DOM ID(文件物件模型識別碼) 與狀態合約。
5. **執行藍圖要求的所有驗證指令**：
   - 永遠執行 `node scripts/safety-check.mjs`
   - Phase 1 起：`node scripts/build.mjs` 與 `node tests/run-tests.mjs`
6. **更新 `PROGRESS.md`**：
   - 在 Master Status Table(主狀態表) 中將已完成的階段狀態改為 `DONE`。
   - 勾選（`[x]`）該階段每一個已驗證的驗收項目。
   - 在 **Session Handoff Log(工作階段交接紀錄)** 底部附加簡潔的紀錄。
7. **總結並停止**：僅回報實際觀察到的檔案路徑、符號名稱與指令輸出。除非使用者明確要求，否則不要自動開始下一個階段。

---

## 3. 不可變的工程與科學不變量

1. **Single Source of Truth(單一事實來源：`CAUSAL_RULES`)**
   - `DESIGN.md` 第 4 節中的全部 17 條規範因果規則（12 條核心規則 + 5 條人類選擇／沙盒規則，含符合真實氣候物理的 `r09: global_temp -> extreme_weather (+)`）與規範短 ID（`fossil_fuel`、`co2`、`cattle_population`、`global_temp` 等）在科學上是固定不變的。
   - 嚴禁翻轉任何 `sign`（`+1` / `-1`）或 `from -> to` 的因果方向，或更動 `src/data.js` 的規範短 ID。
   - 所有因果驗證、提示產生、模擬數學運算與 `runSelfTest()` 必須專門讀取 `CAUSAL_RULES`。
   - **自由試錯與驗證合約**：學生在 Stage 1–4 與 Sandbox 皆可自由試錯建立連線；按下 **`Check ✓`** 時會明確標示對錯（正確箭頭保留紅／藍顏色並附小型綠 `✓` 徽章，錯誤／無效連線顯示紅虛線 `!`、Pip 解說與檢查摘要彈窗），而模擬引擎 `stepSimulation()` **僅傳遞科學上有效的連線**。

2. **UI(使用者介面) 語言政策**
   - 預設介面語言必須為 **English(英文，`en`)**（`介面語言為英語`），涵蓋首頁、Detective Field Guide 彈窗、Stage 1–4 與 Sandbox 全部檢視。
   - 頂部導覽列固定使用 **`EN / 中文`** 雙語切換按鈕（嚴禁改回 `EN / TC` 或 `EN / 繁中`），並為香港中一學生／教師保留完整繁體中文對照翻譯。

3. **Tablet-First(平板優先) 與 Accessibility(無障礙) 底線**
   - 採用 `100dvh` / `min-h-dvh` 視窗外殼，確保 iPad 橫向（`1024×768` 與 `1180×820`）下頂部列、單行 HUD（零右側溢位）與底部手牌安全邊距（`padding-bottom: env(safe-area-inset-bottom)`）皆不被裁切。
   - 內文字體大小 `>= 16px`（最小 `1rem = 16px`）；互動式 UI(使用者介面) 文字絕不低於 `14px`（說明文字）或 `16px`（標籤／按鈕）。
   - 所有互動控制項、按鈕、滑桿與連接埠（Ports）的實際觸控熱區（Touch Targets）必須 `>= 44px × 44px`；因素卡左右兩側 `18×18px` 可見連接圓點透過透明 `::before` 維持 `44×44px` 隱形觸控區，並具備磁吸接近放大發光回饋。
   - 使用原生 SVG(可縮放向量圖形) + Pointer Events(指標事件)（在可拖曳區域設定 `touch-action: none`），並加上**點選連接（Tap-to-Connect）**備援機制以支援觸控與鍵盤無障礙操作。
   - **無數字中點雙向連續刻度**：因素卡與滑桿採用中點零位雙向連續刻度（左冷藍 ↔ 中央基準線 ↔ 右暖紅）搭配純方向箭號（`▼▼` / `▼` / `•` / `▲` / `▲▲`），**嚴禁**在學生介面直接顯示原始 `-50..+50` 或 `0–100` 數字，避免誤解為 `°C` 溫差。
   - 因果連結的色盲友善（Colorblind-safe）卡通配色編碼：
     - 正相關（`+`）：紅色實線（`#e85349`）+ 白色外框描邊 + 圓形紅底白字 `+` 徽章。
     - 負相關（`−`）：藍色虛線（`#2d82d6`，`stroke-dasharray`）+ 白色外框描邊 + 圓形藍底白字 `−` 徽章。
     - 經 `Check ✓` 驗證正確之連線保留紅／藍顏色，僅於中央徽章右上角加上**小型綠色 `✓` 徽章**；錯誤／無效連線則標示紅虛線 `!`。

4. **模組化開發 → 單一檔案發佈**
   - 開發者／代理在 `src/` 中撰寫簡潔、單一職責的 IIFE 相容模組，並統一由 `src/data.js` 提供全域常數（`UI_ASSETS`、`DECK_TABS`、`ZONES`、`ARROW_STYLES`、`FACTOR_ASSET_META`、`FACTORS`、`CAUSAL_RULES`、`MISSIONS`、`SANDBOX_PRESETS`、`I18N`）。
   - `src/config/assetsConfig.js` 須與 `src/data.js` 保持同步作為資產參照註冊表，避免文件與程式碼漂移。
   - 零依賴的 `scripts/build.mjs` 將 `src/` 打包為單一獨立運作的 `index.html`，並清楚標示教師可編輯區塊（`/* === TEACHER EDITABLE SECTION === */`）。

5. **離線相對資產路徑與圖像規範**
   - 所有本機圖檔路徑必須使用**相對路徑（不可加開頭 `/`）**，確保 `file:///` 離線開啟正常運作：
     - UI 與吉祥物：`assets/ui/logo-icon.png`、`assets/ui/pip-mascot.png`（保留 `assets/ui/pip_polar_bear.png` 作備份勿刪）。
     - 4 區滿版背景：`assets/backgrounds/zone_bg_*.jpeg`（不隨畫布縮放）。
     - 因素圖示與任務縮圖：`assets/factors/*.png`、`assets/mission-1..4-*.jpeg`。
   - `logo-icon.png` 與 `pip-mascot.png` 必須保留真實 PNG 透明 alpha 通道，**嚴禁使用 `mix-blend-mode: multiply`**（會把白毛染成藍綠）。
   - 嚴禁將文字、數字、滑桿、按鈕或箭頭烘焙進圖片中；圖示／吉祥物須使用 `object-fit: contain`。

---

## 4. 儲存庫結構與擁有權對照表

| 路徑 | 角色 | 可變性 |
| :--- | :--- | :--- |
| `AGENT.md` | Agent(代理) 框架規則、工作階段協議、不變量 | 僅於使用者明確確認規則／架構修訂時更新 |
| `DESIGN.md` | 完整的教學、科學、數學與 UI(使用者介面) 規格 | 僅於使用者明確確認產品／科學規格修訂時更新 |
| `PROGRESS.md` | 階段檢查表、狀態表、工作階段交接紀錄 | 每個階段／迭代結束時更新 |
| `README.md` | 專案總覽、快速指令、教師指南指標 | Phase 1–7 期間唯讀；Phase 8 驗證 |
| `docs/` | HK EDB 參考 PDF 與概念圖 | **永遠嚴格唯讀** |
| `assets/` | 離線 UI／Pip／17 張因素圖示／4 張任務縮圖／4 區 `.jpeg` 背景 | 依需求新增或維護（保留備份檔勿誤刪） |
| `tasks/` | 細粒度 Phase 1–8 執行藍圖 | 執行期間唯讀 |
| `scripts/safety-check.mjs` | 自動化工作區、離線與規則完整性守護腳本 | Phase 1–8 期間唯讀（隨科學修訂經確認後同步） |
| `scripts/build.mjs` | 輸出 `index.html` 的零依賴 Bundler(打包工具) | 於 Phase 1 建立 |
| `src/` | 模組化的 HTML/CSS/JS 原始碼 | 依當前階段／任務白名單編輯 |
| `src/config/assetsConfig.js` | 與 `src/data.js` 同步的資產與規則參照註冊表 | 資產／規則變更時同步更新 |
| `tests/run-tests.mjs` | 零依賴 Node 單元與因果測試套件 | 隨功能與回歸測試擴充 |
| `index.html` | 最終獨立離線交付檔案（自動產生） | 透過 `node scripts/build.mjs` 產生 |
