# Climate Detective Adventure · 氣候小偵探大冒險

**[🌐 Play Online / 立即試玩](https://leowongteacher.github.io/climate-change-simulator/)**

---

## English

An interactive, offline-first systems-modeling web app designed for **Hong Kong Secondary 1 students (ages 12–13)** to explore cause-and-effect relationships in climate change through **4 guided missions** and a **Sandbox Mode**. Inspired by [SageModeler](https://sagemodeler.concord.org) and the HK EDB Socio-Scientific Issues (SSI) framework.

- **Live App:** https://leowongteacher.github.io/climate-change-simulator/
- **Language:** Defaults to **English (`en`)** with an instant **`EN / 中文`** toggle in the header.
- **Target Devices:** Tablet-first (iPad `1024×768` / `1180×820` landscape & portrait touch UI, Pointer Events + Tap-to-Connect, `>= 16px` base font, `>= 44px` touch targets) and Desktop.
- **Offline-Ready & Self-Hosted:** Single bundled `index.html` with local `assets/` and self-hosted `fonts/` (`Fredoka`, `Nunito Sans`, `Chiron GoRound TC`) — zero external CDNs or backend required.

### Classroom & Teacher Features

1. **Student Report Card (PNG Export):** Available anytime from the **`Report Card`** button in the top bar (next to `Stage 4`), the Home screen, or upon completing **Stage 4** (students can choose to *View Report Card* or *Stay & Explore*). Enter Class, Class No., and Name (supports Traditional Chinese names cleanly) to export a `1200×760` PNG report showing completed missions, stars (`0–12 ★`), record, and offline `Verify ID` — ready for iPad *Save to Photos* and Google Classroom / Teams upload.
2. **Offline Cartoon SFX (`CS.Sound` + `assets/sounds/*.mp3`):** Built-in Web Audio cartoon sound engine with optional local MP3 overrides in [`assets/sounds/`](./assets/sounds/README.txt). Volume is controlled directly via the device's physical buttons.
3. **Teacher Console:** Click the graduation cap icon on the Home screen (or **long-press the logo for 1.2s**) and enter the Teacher PIN (default **`Blmcsswcw`**) to:
   - Toggle **Unlock All 4 Stages** for classroom demonstration without affecting student stars;
   - Toggle **Shared iPad Mode** (re-show the Field Guide on every new tab);
   - Open and export the Report Card;
   - **Reset All Student Progress** (two-step confirmation) between classes.

### Quick Commands

Run from the repository root:

```powershell
# 1. Bundle src/ into standalone index.html
node scripts/build.mjs

# 2. Run automated unit tests & causal self-test (19 tests, incl. 72 SelfTest checks)
node tests/run-tests.mjs

# 3. Verify harness safety, offline compliance & 17 immutable CAUSAL_RULES
node scripts/safety-check.mjs
```

---

## 繁體中文

這是一款專為**香港中一學生（Hong Kong Secondary 1，12–13 歲）**設計的互動式離線優先（Offline-First）系統建模網頁應用程式，讓學生透過 **4 個引導關卡**與**沙盒模式（Sandbox）**探索氣候變化的因果關係。設計靈感來自 [SageModeler](https://sagemodeler.concord.org) 與香港教育局（HK EDB）社會性科學議題（SSI）框架。

- **線上使用連結：** https://leowongteacher.github.io/climate-change-simulator/
- **介面語言**：預設 **English（英文，`en`）**，頁首提供統一的 **`EN / 中文`** 切換按鈕。
- **目標裝置**：平板電腦優先（支援 iPad `1024×768`／`1180×820` 橫向與直向響應式觸控，Pointer Events + 點兩下連線，字體 `>= 16px`，觸控熱區 `>= 44px`）及桌面電腦。
- **零外部依賴與離線就緒**：單一 `index.html`，搭配同層 `assets/` 圖檔與 `fonts/` 自架開源字體（`Fredoka`、`Nunito Sans`、`Chiron GoRound TC`），100% 離線可用、無須後端伺服器。

### 課堂與教師功能

1. **學生學習成績表（PNG 匯出）**：學生可隨時點選工作區頂部列 **`Stage 4` 右邊的 `成績表 / Report Card`**、首頁「`成績表`」或完成 **Stage 4** 後自由選擇「前往成績表」或「留在此關探索」。填寫班別、學號、姓名（已針對學生中文姓名加入字體等待保護與完整系統繁中字型後備）後即可一鍵離線產生 `1200×760` PNG 成績表（顯示完成關卡、星數 `0–12 ★`、完成紀錄與離線防偽碼 `Verify ID`），支援 iPad 長按儲存相片與上載 Google Classroom / Teams。
2. **離線卡通遊戲音效（`CS.Sound` + `assets/sounds/*.mp3`）**：內建卡通 Web Audio 特效音與升級版過關慶祝樂曲（由各部 iPad 實體音量／靜音鍵控制）；若想替換為真實 MP3，只需放入 [`assets/sounds/`](./assets/sounds/README.txt)（免改程式碼，自動優先載入）。
3. **教師課堂控制台**：點選首頁「畢業帽」圖示，或**長按 Logo 1.2 秒**並輸入教師 PIN 碼（預設 **`Blmcsswcw`**），即可：
   - 開關 **示範全解鎖（Unlock All 4 Stages）** 供課堂講解而不影響學生星數；
   - 開關 **課堂共用 iPad 模式**（每次開新分頁自動重現 Field Guide 教學）；
   - 快速檢視與匯出學生成績表；
   - **兩步確認重置全部學生進度**（清除星等、沙盒存檔與姓名，方便下一節課堂交接）。

### 給教師的指引（自訂因素、任務與教師 PIN）

1. **在原始碼中修改**：編輯 `src/data.js`（包含 `TEACHER_PIN`、`FACTORS`、`CAUSAL_RULES`、`MISSIONS`），然後執行 `node scripts/build.mjs` 重新產生 `index.html`。
2. **直接在 `index.html` 中修改**：用純文字編輯器開啟 `index.html`，搜尋 `TEACHER EDITABLE SECTION` 即可直接調整 `TEACHER_PIN`、因素、規則或任務。詳細步驟請參閱 [`DESIGN.md`](./DESIGN.md) 第 8 節。

---

## Project Structure · 專案結構

| Path / 檔案或目錄 | Description / 用途 |
| :--- | :--- |
| [`index.html`](./index.html) | Standalone bundled app (deploy with `assets/`, `fonts/`, `.nojekyll`) / 打包後的獨立主程式（部署時須與 `assets/`、`fonts/`、`.nojekyll` 一併放置） |
| [`assets/`](./assets) | Offline UI, Pip mascot, 17 factor icons, 4 mission thumbnails, 4 zone backgrounds & sounds / 離線圖檔與音效 |
| [`fonts/`](./fonts) | Self-hosted `.woff2` fonts (`Fredoka`, `Nunito Sans`, `Chiron GoRound TC`) / 自架離線字體 |
| [`AGENT.md`](./AGENT.md) | Agent operating manual, safety guardrails & engineering invariants / AI 操作手冊與安全規範 |
| [`DESIGN.md`](./DESIGN.md) | Pedagogical design, causal model, data schema & UI specs / 教學設計與技術規格書 |
| [`FACTOR_NAMES.md`](./FACTOR_NAMES.md) | Bilingual 3-tier naming registry for all 17 factors / 17 個因素三層中英文名稱對照表 |
| [`PROGRESS.md`](./PROGRESS.md) | Phase tracking & session handoff log / 階段進度與交接紀錄 |
| [`tasks/`](./tasks) | Step-by-step phase blueprints (`phase-01` to `phase-08`) / 分階段執行藍圖 |
| [`docs/`](./docs) | Read-only HK EDB reference materials / 唯讀參考文件 |
| [`scripts/safety-check.mjs`](./scripts/safety-check.mjs) | Automated safety, offline compliance & `CAUSAL_RULES` check / 自動化安全與離線合規檢查腳本 |
