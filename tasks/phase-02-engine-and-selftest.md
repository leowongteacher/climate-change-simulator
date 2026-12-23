# Phase 2 — 因果驗證引擎、2 步驟提示與 `runSelfTest()`

## 目標
實作 `src/engine.js`，包含因果連結驗證器、2 次點擊漸進式提示產生器、DAG(有向無環圖) 拓撲排序器、確定性單調模擬步進器與 `runSelfTest()`，並在 `tests/run-tests.mjs` 接入完整因果測試。

## 前置條件
- `PROGRESS.md` 中 Phase 1 狀態為 `DONE`。
- 閱讀 `AGENT.md` 與 `DESIGN.md` 第 4、5、6 節。

## 允許建立／編輯的檔案
- `src/engine.js`（建立）
- `tests/run-tests.mjs`（更新）
- `index.html`（透過 `node scripts/build.mjs` 重建）
- `PROGRESS.md`（於本階段結束時更新）

**禁止：** 嚴禁編輯 `src/data.js`、`docs/`、`AGENT.md`、`DESIGN.md` 或 `scripts/safety-check.mjs`。

---

## 精確實作規格（`src/engine.js`）

將匯出函式掛載至 `window.ClimateSim.Engine`，並在 Node 環境下透過 `module.exports` 匯出。所有邏輯必須嚴格讀取 `CAUSAL_RULES` 與 `FACTORS`。

1. **`validateLink(fromId, toId, sign, existingEdges, lang = 'en')`**
   - 步驟 1：若 `fromId === toId` → `{ ok: false, reason: 'self_loop', message: ... }`
   - 步驟 2：若 `existingEdges.some(e => e.from === fromId && e.to === toId)` → `{ ok: false, reason: 'duplicate', message: ... }`
   - 步驟 3：於 `CAUSAL_RULES` 尋找 `r.from === fromId && r.to === toId`：
     - 找到且 `rule.sign === sign` → `{ ok: true, reason: 'valid', rule }`
     - 找到但 `rule.sign !== sign` → `{ ok: false, reason: 'wrong_sign', rule, message: rule.hintWrongSign[lang] }`
   - 步驟 4：於 `CAUSAL_RULES` 尋找 `r.from === toId && r.to === fromId`：
     - 找到 → `{ ok: false, reason: 'wrong_direction', rule: rev, message: rev.hintWrongDir[lang] }`
   - 步驟 5：否則 → `{ ok: false, reason: 'no_relation', message: ... }`

2. **`getProgressiveHint(mission, placedFactorIds, activeEdges, hintClicks, lang = 'en')`**
   - 找出 `mission.requiredEdges` 中第一條未出現在 `activeEdges`（符合 `from`、`to`、`sign`）的缺少必備邊 `{ from, to, sign }`。
   - 若 `hintClicks <= 1`：回傳 `{ level: 1, revealAnswer: false, message, highlightIds: [] }`（僅給線索，絕不洩露 `+` 或 `−` 答案）。
   - 若 `hintClicks >= 2`：回傳 `{ level: 2, revealAnswer: true, targetEdge, message, highlightIds: [targetEdge.from, targetEdge.to] }`。
   - 若所有必備邊皆已完成：回傳 `{ level: 0, revealAnswer: false, message: ..., highlightIds: [] }`。

3. **`topologicalSort(nodeIds, edges)`**
   - 標準 Kahn's Algorithm(卡恩演算法)，回傳排序後的 `nodeIds` 陣列。
   - 若偵測到循環（Cycle），必須拋出明確的 `Error("Cycle detected in causal graph")`。

4. **`stepSimulation(nodesMap, edges, baseline = 50, alpha = 0.25)`**
   - `nodesMap`：`{ [id]: { id, initial: number, value: number } }`
   - 依拓撲順序評估節點：
     - 令 `incoming = edges.filter(e => e.to === id)`
     - 若 `incoming.length === 0`：`nextValue = clamp(node.initial, 0, 100)`
     - 否則：
       - `delta = sum(e.sign * ruleWeight(e) * (nextMap[e.from].value - baseline))`
       - `target = clamp(node.initial + delta, 0, 100)`
       - `nextValue = clamp(node.value + alpha * (target - node.value), 0, 100)`
   - 回傳更新後的新 Map（Pure Function(純函式)，不修改輸入物件）。

5. **`runSelfTest()`**
   - 於瀏覽器公開於 `window.runSelfTest = runSelfTest`，並匯出供 Node 測試使用。
   - 驗證項目：
     - Schema(資料結構) 與 DAG(有向無環圖) 檢查（對全部 17 條 `CAUSAL_RULES` 執行 `topologicalSort`）。
     - 單一規則測試（全部 17 條規則）：
       - `from = 80, to = 50` 經 30 步 → `sign === 1` 時 `to > 50`，`sign === -1` 時 `to < 50`。
       - `from = 20, to = 50` 經 30 步 → `sign === 1` 時 `to < 50`，`sign === -1` 時 `to > 50`。
       - `from = 50, to = 50` 經 10 步 → `to === 50`。
     - 完整 12 核心因果鏈測試（`fossil_fuel = 85` → `co2 > 50`、`ghg > 50`、`global_temp > 50`、`glacier_area < 50`、`extreme_weather > 50`、`flood_frequency > 50`）。
     - 減緩因果鏈測試（`forest_area = 85` → `co2 < 50`、`ghg < 50`、`global_temp < 50`）。
   - 於 `console` 印出摘要並回傳 `{ passed, total, failures }`。

### 測試（`tests/run-tests.mjs`）
新增單元測試涵蓋：
- `runSelfTest()` 回傳 `failures.length === 0`。
- `validateLink` 正確攔截 `self_loop`、`duplicate`、`wrong_direction`、`wrong_sign`、`no_relation`，並接受合法規則。
- `getProgressiveHint` 在第 1 次點擊絕不洩露 `+`/`−` 答案，第 2 次點擊才揭露。

---

## 驗證指令
```powershell
node scripts/build.mjs
node tests/run-tests.mjs
node scripts/safety-check.mjs
```

## 完成定義
- `runSelfTest()` 100% 通過全部 17 條因果規則（上升與下降）與多跳因果鏈。
- `tests/run-tests.mjs` 與 `scripts/safety-check.mjs` 皆以 exit code `0` 結束。
- 更新 `PROGRESS.md` 並停止。
