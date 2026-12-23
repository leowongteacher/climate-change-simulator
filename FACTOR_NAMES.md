# Factor Names Reference / 氣候因素名稱對照表

> 最後更新：2026-12-23  
> 用途：集中記錄全部 **17 個氣候因素** 的規範 ID、完整名稱、畫布扁卡原定名稱，以及底部木槽手牌簡稱，避免日後修改 UI 時遺漏或混淆。

## 三層命名規則

| 欄位 | 顯示位置 | 來源 | 說明 |
| :--- | :--- | :--- | :--- |
| **`id`** | 程式邏輯、`CAUSAL_RULES`、`localStorage` | `src/data.js` (`FACTORS[].id`) | **不可改動（Immutable）** |
| **`name`**（完整名稱） | 滑桿說明、無障礙標籤、提示與報告 | `src/data.js` (`FACTORS[].name`) | 完整科學名詞 |
| **`shortName`**（原定卡面名） | **畫布上方扁平卡**（`.eco-tile-title`）、**滑鼠懸停／長按放大預覽卡**（`.eco-deck-portal-card`）、滑桿氣泡標題、引導虛線槽 | `src/data.js` (`FACTOR_ASSET_META[].shortName`) | 維持原定名稱 |
| **`deckLabel`**（手牌簡稱） | **底部木槽直式手牌**（`.eco-deck-card`）、手牌拖曳中預覽（`.eco-drag-ghost`）、卡片收回變形後的卡面 | `src/data.js` (`FACTOR_ASSET_META[].deckLabel`) | 僅精簡 5 個較長英文名稱；未填寫時自動沿用 `shortName` |

## 全部 17 個因素對照表

標記 **`★`** 表示底部手牌有獨立簡稱（`deckLabel`），拖拉上畫布後仍會還原顯示原定 `shortName`。

### 1. Human Choices（人類選擇）— 5 張

| ID | Full Name (`EN` / `中文`) | Canvas Flat Card `shortName` (`EN` / `中文`) | Bottom Deck `deckLabel` (`EN` / `中文`) | 備註 |
| :--- | :--- | :--- | :--- | :---: |
| `energy_saving` | Energy Conservation / 節能措施 | Energy Conservation / 節能措施 | **Energy Saving** / 節能措施 | ★ |
| `solar_wind` | Solar & Wind Development / 發展太陽能/風能 | Solar & Wind / 太陽能/風能 | Solar & Wind / 太陽能/風能 | — |
| `deforestation` | Deforestation / 砍伐森林 | Deforestation / 砍伐森林 | Deforestation / 砍伐森林 | — |
| `reforestation` | Reforestation / 植樹造林 | Reforestation / 植樹造林 | Reforestation / 植樹造林 | — |
| `reduce_beef` | Reducing Beef Consumption / 減少食用牛肉 | Reducing Beef / 減少食牛 | Reducing Beef / 減少食牛 | — |

### 2. Energy, Land & Farming（能源、森林與畜牧）— 5 張

| ID | Full Name (`EN` / `中文`) | Canvas Flat Card `shortName` (`EN` / `中文`) | Bottom Deck `deckLabel` (`EN` / `中文`) | 備註 |
| :--- | :--- | :--- | :--- | :---: |
| `energy_demand` | Global Energy Demand / 全球能源需求 | Global Energy Demand / 能源需求 | **Energy Demand** / 能源需求 | ★ |
| `renewable_capacity` | Non-Fossil Energy Capacity / 非化石燃料產能 | Non-Fossil Energy / 非化石能源 | Non-Fossil Energy / 非化石能源 | — |
| `fossil_fuel` | Fossil Fuel Combustion / 化石燃料燃燒量 | Fossil Fuel Combustion / 化石燃料 | **Fossil Fuels** / 化石燃料 | ★ |
| `forest_area` | Forest Area / 森林面積 | Forest Area / 森林面積 | Forest Area / 森林面積 | — |
| `cattle_population` | Cow Population / 牛隻數量 | Cow Population / 牛隻數量 | Cow Population / 牛隻數量 | — |

### 3. Gases（溫室氣體）— 3 張

| ID | Full Name (`EN` / `中文`) | Canvas Flat Card `shortName` (`EN` / `中文`) | Bottom Deck `deckLabel` (`EN` / `中文`) | 備註 |
| :--- | :--- | :--- | :--- | :---: |
| `co2` | CO₂ Concentration / 二氧化碳濃度 | CO₂ Concentration / 二氧化碳 | **CO₂ Conc.** / 二氧化碳 | ★ |
| `methane` | Methane Concentration / 甲烷濃度 | Methane Conc. / 甲烷濃度 | Methane Conc. / 甲烷濃度 | — |
| `ghg` | Greenhouse Gas Concentration / 溫室氣體濃度 | Greenhouse Gas Conc. / 溫室氣體 | **GHG Conc.** / 溫室氣體 | ★ |

### 4. Impacts（氣候影響）— 4 張

| ID | Full Name (`EN` / `中文`) | Canvas Flat Card `shortName` (`EN` / `中文`) | Bottom Deck `deckLabel` (`EN` / `中文`) | 備註 |
| :--- | :--- | :--- | :--- | :---: |
| `extreme_weather` | Extreme Weather Events / 極端天氣事件數量 | Extreme Weather / 極端天氣 | Extreme Weather / 極端天氣 | — |
| `global_temp` | Global Average Temperature / 全球平均溫度 | Global Temp. / 全球溫度 | Global Temp. / 全球溫度 | — |
| `glacier_area` | Glacier Area / 冰川面積 | Glacier Area / 冰川面積 | Glacier Area / 冰川面積 | — |
| `flood_frequency` | Flood Frequency / 洪水發生頻率 | Flood Frequency / 洪水頻率 | Flood Frequency / 洪水頻率 | — |

## 維護與修改清單

日後如需調整任何因素的顯示文字，請依序同步更新以下檔案：

1. [src/data.js](src/data.js) — `FACTORS`（`name`）與 `FACTOR_ASSET_META`（`shortName`／`deckLabel`）。
2. [src/config/assetsConfig.js](src/config/assetsConfig.js) — 同步對應的 `shortName`／`deckLabel` 欄位，避免文件與設定檔漂移。
3. 本檔案 [FACTOR_NAMES.md](FACTOR_NAMES.md) — 更新對應表格欄位與「最後更新」日期。
4. 執行以下三條指令確認打包、測試與安全規範全數通過：
   - `node scripts/build.mjs`
   - `node tests/run-tests.mjs`
   - `node scripts/safety-check.mjs`

> **注意：** 切勿更改任何因素的規範 `id` 或改動 17 條 `CAUSAL_RULES`。
