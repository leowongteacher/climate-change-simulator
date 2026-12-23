# Phase 6 — Guided Missions(引導任務) 1–3、星等評分與互動測驗

## 目標
建立 `src/missions.js` 以實作 3 個循序漸進的引導任務（循序解鎖、`localStorage` 星等存檔、任務 1 虛線插槽、任務 2 單選題（MCQ）、任務 3 先預測後模擬挑戰、檢查答案、2 步驟提示流程、重設與科學小知識卡片）。

## 前置條件
- `PROGRESS.md` 中 Phase 5 狀態為 `DONE`。
- 閱讀 `AGENT.md` 與 `DESIGN.md` 第 5、7 節。

## 允許建立／編輯的檔案
- `src/missions.js`（建立）
- `src/styles.css`（更新）
- `src/template.html`（必要時更新 `#mission-extra` / `#modal-overlay`）
- `index.html`（透過 `node scripts/build.mjs` 重建）
- `PROGRESS.md`（於本階段結束時更新）

**禁止：** 嚴禁編輯 `src/data.js`、`src/engine.js`、`docs/`、`AGENT.md`、`DESIGN.md` 或 `scripts/safety-check.mjs`。

---

## 精確實作規格（`src/missions.js`）

1. **進度與持久化儲存（`localStorage` 鍵：`climateSim_progress_v1`）**
   - 儲存 `{ unlocked: 1|2|3|4, stars: { m1: 0..3, m2: 0..3, m3: 0..3 } }`（`unlocked: 4` 代表 3 個任務全部完成）。
   - 追蹤每次挑戰指標（`totalHintsUsed`、`wrongAttempts`）以計算星等：
     - `3 顆星`：`totalHintsUsed === 0 && wrongAttempts <= 1`
     - `2 顆星`：`totalHintsUsed <= 1 && wrongAttempts <= 3`
     - `1 顆星`：使用較多提示或錯誤次數後完成

2. **任務生命週期（`loadMission(missionId)`）**
   - 設定允許顯示的因素庫卡片（`mission.allowedFactors`）。
   - 清空畫布並重設模擬狀態（`hintClicks = 0`、`wrongAttempts = 0`）。
   - 更新頂部導覽列：任務標題、目標橫幅、進度條（`Links: 目前 / 必備`）、`#btn-hint`、`#btn-check`、`#btn-reset`。
   - **任務 1（`m1` — 認識溫室效應）**：
     - 在 `#ghost-layer` 渲染 4 個半透明虛線插槽（Ghost Drop Slots），引導放置 `fossil_fuel`、`co2`、`ghg`、`global_temp`。
   - **任務 2（`m2` — 森林與畜牧業的角色）**：
     - 6 項因素、5 條必備連結。
     - 全部 5 條連結通過 `Check Answer` 後，開啟 1 題 MCQ(單選題) 視窗，提供光合作用吸收 CO₂（`forest_area -> co2 (−)`）的即時科學回饋。
   - **任務 3（`m3` — 全球暖化的後果）**：
     - 4 項因素、3 條必備連結。
     - **Predict-then-Simulate(先預測、後模擬) 挑戰**：全部 3 條連結通過後：
       1. 請學生預測當全球平均溫度上升時，洪水發生頻率會如何變化（`上升` / `維持不變` / `下降`）。
       2. 鎖定預測 → 自動調高 `global_temp` 並執行 20 步模擬。
       3. 並排顯示「你的預測」與「模擬結果」並授予星等與科學小知識。

3. **檢查答案、提示、重設與科學小知識彈窗**
   - `#btn-hint`：遞增 `hintClicks`，呼叫 `Engine.getProgressiveHint(...)`，更新 Pip 導師訊息，第 2 次點擊時脈衝高光目標卡片。
   - `#btn-check`：檢查是否已建立所有符合符號的 `mission.requiredEdges`；若未完成則告知尚缺幾條，不直接暴雷。
   - `#btn-reset`：重設當前任務畫布、提示與模擬狀態。
   - **完成彈窗**：顯示獲得星等（`★★★`）、2–3 句科學小知識，以及前往下一任務（或進入沙盒模式）按鈕。

---

## 驗證指令
```powershell
node scripts/build.mjs
node tests/run-tests.mjs
node scripts/safety-check.mjs
```

## 完成定義
- 全部 3 個任務皆可正常載入、驗證、評星、於 `localStorage` 保存解鎖狀態，並執行各自鷹架（M1 虛線插槽、M2 單選題、M3 先預測後模擬）。
- `tests/run-tests.mjs` 與 `scripts/safety-check.mjs` 以 exit code `0` 結束。
- 更新 `PROGRESS.md` 並停止。
