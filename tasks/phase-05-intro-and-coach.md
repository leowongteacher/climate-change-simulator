# Phase 5 — Intro Page(首頁) 與北極熊 Pip 導師

## 目標
建立 `src/intro.js`（包含 3 步驟視覺教學與 `+`/`−` 圖例的氣候偵探首頁）與 `src/coach.js`（提供蘇格拉底式回饋、鼓勵與 2 步驟漸進式提示的內聯 SVG(可縮放向量圖形) 北極熊 Pip 吉祥物）。

## 前置條件
- `PROGRESS.md` 中 Phase 4 狀態為 `DONE`。
- 閱讀 `AGENT.md` 與 `DESIGN.md` 第 2、5、7 節。

## 允許建立／編輯的檔案
- `src/intro.js`（建立）
- `src/coach.js`（建立）
- `src/styles.css`（更新）
- `src/template.html`（必要時更新 `#intro-screen` 與 `#coach-box` 容器）
- `index.html`（透過 `node scripts/build.mjs` 重建）
- `PROGRESS.md`（於本階段結束時更新）

**禁止：** 嚴禁編輯 `src/data.js`、`src/engine.js`、`docs/`、`AGENT.md`、`DESIGN.md` 或 `scripts/safety-check.mjs`。

---

## 精確實作規格

### 1. `src/intro.js`
渲染 `#intro-screen` 包含：
1. **Hero Banner(主視覺橫幅)**：
   - 應用程式標題：*Climate Change Simulator(氣候變化模擬器)*（支援雙語顯示）。
   - 簡短偵探故事：邀請學生化身氣候偵探，協助北極熊 Pip 揭開全球升溫之謎。
   - 歡迎畫面的北極熊 Pip 與地球內聯 SVG 插圖。
2. **3 步驟動畫／視覺教學（純 CSS Keyframes(關鍵影格) 柔和動畫，零外部資源）**：
   - 步驟 1：**拖曳因素**（卡片移至點狀網格）
   - 步驟 2：**連接箭頭**（形成 `+` / `−` 因果連結）
   - 步驟 3：**運行模擬**（滑桿調整 → 量條與趨勢圖即時回應）
3. **`+` 與 `−` 圖例卡片（附具體中一生活例子）**：
   - **紅色實線 `+`（Same Direction(同向變化)）**：*陽光 ↑ → 植物生長 ↑*。
   - **藍色虛線 `−`（Opposite Direction(反向變化)）**：*撐開雨傘 ↑ → 淋濕 ↓*。
4. **行動按鈕（高度 `>= 48px`）**：
   - `#btn-start-mission`：開始關卡 1（Primary CTA(主要行動呼籲)）
   - `#btn-start-sandbox`：自由探索（沙盒模式）（Secondary CTA(次要行動呼籲)）
   - 關卡選擇膠囊按鈕，顯示任務 1–3 的解鎖狀態與已獲得星等（`★☆☆`）。
   - 首頁右上角可直接存取 `EN / 繁中` 語言切換按鈕。

### 2. `src/coach.js`
渲染 `#coach-box` 包含：
- **北極熊 Pip 內聯 SVG 頭像**：具備 4 種表情狀態（`happy`、`thinking`、`celebrate`、`oops`），嚴格使用**北極熊**造形（非企鵝）。
- **對話氣泡（`#coach-message`，`aria-live="polite"`）**：
  - `setMessage(text, mood = 'happy', hintBadge = '')`
  - 以 `>= 16px` 易讀字體呈現蘇格拉底式提示、驗證錯誤回饋與過關讚美。
  - 使用第 1 次提示時顯示精簡提示徽章（`Hint 1/2 — click Hint again to reveal answer`）。

---

## 驗證指令
```powershell
node scripts/build.mjs
node tests/run-tests.mjs
node scripts/safety-check.mjs
```

## 完成定義
- 首頁在平板與桌面上皆清晰呈現故事、3 步驟教學、`+`/`−` 例子、開始／沙盒按鈕與任務徽章。
- 北極熊 Pip 導師能順暢更新蘇格拉底式提示與驗證訊息。
- `tests/run-tests.mjs` 與 `scripts/safety-check.mjs` 以 exit code `0` 結束。
- 更新 `PROGRESS.md` 並停止。
