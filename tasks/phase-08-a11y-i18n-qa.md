# Phase 8 — App(應用程式) 串接、Accessibility(無障礙)、EN/ZH 切換與最終 QA(品保)

## 目標
建立 `src/app.js` 統一協調所有模組（`Intro`、`Canvas`、`Charts`、`Coach`、`Missions`、`Sandbox`），實作完整鍵盤導覽、ARIA(無障礙網頁應用程式) 屬性與 `EN / 繁中` 即時雙語切換，稽核平板觸控目標（`>= 44px`）與字體大小（`>= 16px`），將 `tests/run-tests.mjs` 擴充至涵蓋全部 10 項 QA 檢查清單，並產出最終驗證過的 `index.html`。

## 前置條件
- `PROGRESS.md` 中 Phase 7 狀態為 `DONE`。
- 閱讀 `AGENT.md` 與 `DESIGN.md` 第 7、8 節。

## 允許建立／編輯的檔案
- `src/app.js`（建立）
- `src/styles.css`（最終修飾、焦點外框與響應式平板稽核）
- `src/template.html`（ARIA 地標與腳本掛鉤檢查）
- `tests/run-tests.mjs`（擴充為完整 10 項自動化驗證套件）
- `README.md`（僅在指令輸出需要對齊事實時更新）
- `index.html`（透過 `node scripts/build.mjs` 建置最終版）
- `PROGRESS.md`（標記 Phase 8 `DONE` 並附加最終交接紀錄）

**禁止：** 嚴禁編輯 `docs/`、`AGENT.md`、`DESIGN.md`、`scripts/safety-check.mjs` 或更改 `CAUSAL_RULES` 中任何規則。

---

## 精確實作規格

### 1. `src/app.js`
- 於 `DOMContentLoaded` 啟動：
  - 初始化狀態（`lang: 'en'`、`mode: 'intro' | 'mission' | 'sandbox'`、`activeMissionId`、`nodes`、`edges`）。
  - 綁定頂部導覽列按鈕（`#btn-lang`、`#btn-home`、`#btn-hint`、`#btn-check`、`#btn-reset`）。
  - 掛載 `window.runSelfTest = Engine.runSelfTest` 並於啟動時自動於 Console(主控台) 輸出摘要（`[SelfTest] 72/72 checks verified`）。
- **即時雙語切換（`EN / 繁中`）**：
  - 點擊 `#btn-lang` 在 `'en'` 與 `'zh'` 間切換 `state.lang`，更新 `<html lang>`，在不遺失當前畫布節點、連線與滑桿值的情況下重新渲染所有介面文字。
- **鍵盤無障礙操作**：
  - 支援 `Tab` 焦點遍歷、`Enter` / `Space` 操作、`Escape` 關閉彈窗／提示框，以及方向鍵以 `20px` 微調獲得焦點的畫布卡片。
  - 所有互動控制項具備清晰可見的 `:focus-visible` 外框（`3px solid #1D4ED8`）。

### 2. 平板與視覺底線稽核（`src/styles.css`）
- 確認所有按鈕、輸入框與連接埠高度／寬度皆 `>= 44px`。
- 確認內文字體 `>= 16px`。
- 確認 `768px`（iPad 直向）與 `1024px`（iPad 橫向）響應式堆疊無水平溢出。

### 3. 完整 10 項測試套件（`tests/run-tests.mjs`）
自動化驗證 `DESIGN.md` 第 8 節全部 10 項 QA(品保) 檢查：
1. `runSelfTest()` 通過全部 17 條規則（上升、下降、平衡態）與多跳因果鏈。
2. 驗證器拒絕自我迴圈、重複、反向、錯符號與非直接連結。
3. 2 次點擊漸進提示在第 1 次隱藏答案、第 2 次揭露答案。
4. 建置後的 `index.html` 含零外部 `http://` 或 `https://` `<script>`、`<link>`、`<img src>` URL。
5. `src/styles.css` 定義 `>= 16px` 基礎字體與 `>= 44px` 按鈕／觸控目標規則。
6. `src/canvas.js` / `src/styles.css` 具備色盲友善編碼權杖（`stroke-dasharray`、`#DC2626`、`#2563EB`）。
7. 全部 3 個 `MISSIONS` 與 3 個 `SANDBOX_PRESETS` 皆僅參照有效的因素 ID 與合法的 `CAUSAL_RULES` 邊。
8. `I18N` 的 `en` 與 `zh` 鍵完全一致。
9. `index.html` 包含 `TEACHER EDITABLE SECTION` 教師可編輯標記。
10. 全部 9 個模組依序打包進 `index.html` 且 `scripts/safety-check.mjs` 以 exit code `0` 結束。

---

## 驗證指令
```powershell
node scripts/build.mjs
node tests/run-tests.mjs
node scripts/safety-check.mjs
```

## 完成定義
- `tests/run-tests.mjs` 中全部自動化檢查通過。
- `node scripts/safety-check.mjs` 以 exit code `0` 通過。
- `index.html` 獨立、離線就緒且零錯誤。
- 更新 `PROGRESS.md`（標記 Phase 8 `DONE`、勾選所有檢查框、附加最終交接紀錄）並向使用者回報完成摘要。
