# DESIGN.md — Climate Change Simulator(氣候變化模擬器) 規格書

**目標受眾**：香港中一（Hong Kong Secondary 1，12–13 歲）綜合科學／Socio-Scientific Issues(社會性科學議題，SSI) 學生  
**預設 UI(使用者介面) 語言**：English(英文，`en`)，附可選的 `EN / 中文` 切換（全站統一，禁用 `EN / TC`）  
**交付格式**：單一獨立離線 `index.html`（HTML + CSS + JS，內聯 SVG(可縮放向量圖形)，零外部 CDN(內容傳遞網路) 或後端伺服器）  
**主要平台**：Tablet-first(平板優先：iPad / Android 觸控，使用 Pointer Events(指標事件) + Tap-to-Place(點選放置) 備援) 與 Desktop(桌面電腦：滑鼠 + 鍵盤)

---

## 1. 參考文件分析（`docs/`）

`docs/` 內全部 4 份唯讀參考檔案為教學與技術架構的依據：

1. **`docs/map concept.png`（初始未量化概念圖）**
   - 呈現學生早期腦力激盪的未量化標籤（例如 *Burning Fossil Fuels*、*Deforestation*、*Methane Gas Increases*、*Greenhouse Effect*、*Global Warming*、*Temperature Rise*、*Glacier Melting*、*Floods*、*Extreme Weather*）。
   - 說明為何任務 1 與任務 2 需要引導學生從簡單連結逐步過渡到可測量的系統變項。

2. **`docs/map.png`（目標 SageModeler 因果模型）**
   - 描繪包含 12 個節點、12 條邊的完整 SageModeler 圖表，以紅色 `+` 箭頭與藍色 `−` 箭頭表示。
   - 與 `CAUSAL_RULES` 中的 12 條核心規則 **1 對 1** 對應（頂部 4 個根驅動因素：全球能源需求、非化石燃料產能、森林面積、牛隻數量；經由 CO₂、甲烷與溫室氣體濃度匯聚至全球平均溫度與極端天氣事件，最後指向冰川面積與洪水發生頻率）。

3. **`docs/Building_an_interactive_system_to_explore_socio-scientific_issues_Ws_Chi.pdf`（HK EDB 學生工作紙）**
   - 教學順序：Concept Map(概念圖) → 量化為可測量變項（例如 *Glacier* → *Glacier Area*、*Forest* → *Forest Area*）→ 加入 `+` / `−` 因果符號 → 建構互動模型 → 預測與解釋。
   - 關鍵評量準則（第 4 頁）：
     - 模型中至少包含 4 個元件；
     - 正確的箭頭方向與 `+` / `−` 符號；
     - 一個結果受多個因素影響（例如：洪水發生頻率 ← 冰川面積與極端天氣）；
     - 一個因素影響多個結果（例如：溫室氣體 → 全球平均溫度與極端天氣）；
     - 預測任務 Q4：*「燃燒更多化石燃料將導致洪水發生頻率增加。」*

4. **`docs/Reference_Material.pdf`（HK EDB 課程簡報，2025 年 8 月）**
   - 強調 **Claim–Evidence–Reasoning(主張–證據–推理)** 科學論證（第 5 頁）與 **Systems Thinking(系統思考)**（第 6 頁）。
   - SageModeler 選用標準（第 8 頁）：免費、**EN/ZH 雙語**、視覺化建模、低成本裝置可用、即時模擬與圖表、自變項／依變項推理。
   - 即時卡片 UI(使用者介面) 模式（第 16 頁）：每個因素節點內嵌數值滑桿與即時指示條；模擬時視覺化傳遞下游變化。
   - 嚴格的因果紀律（第 17 頁）：學生不可跳過中間的因果機制（例如：不可不經由 `co2` → `ghg` → `global_temp` / `extreme_weather` 就直接從 `fossil_fuel` 連到 `flood_frequency`）。
   - 情境測試（第 18 頁）：植樹造林（`forest_area`↑ → `co2`↓ → `extreme_weather`↓）與減少食用牛肉（`cattle_population`↓ → `methane`↓）。
   - 反思模型限制（第 20 頁）：鼓勵學生體認簡化模型與真實世界複雜度之間的差異。

---

## 2. 已決議的設計決策

| 主題 | 決策 | 理由 |
| :--- | :--- | :--- |
| **UI(使用者介面) 語言** | 預設 **English(英文，`en`)**；全站頁首統一提供 **`EN / 中文`** 切換（禁用 `EN / TC`） | 符合規格要求（`介面語言為英語`）、HK EDB 簡報第 8 頁雙語準則與中文工作紙相容性。 |
| **模組化開發 → 單一 `index.html`** | 在 `src/` 撰寫模組化的 IIFE 相容檔案，統一由 `src/data.js` 提供常數（`src/config/assetsConfig.js` 保持同步參照），透過零依賴的 `node scripts/build.mjs` 打包為 `index.html`。 | 避免較輕量執行模型產生 Context Overload(上下文過載)，同時交付 100% 離線的單檔 `index.html`。 |
| **吉祥物與標誌資產** | **北極熊 Pip**（透明背景 `assets/ui/pip-mascot.png`，保留 `assets/ui/pip_polar_bear.png` 作備份）與合作標誌 **`assets/ui/logo-icon.png`**；使用相對路徑且嚴禁 `mix-blend-mode: multiply`。 | 統一首頁、Field Guide 與工作區視覺形象，維持透明 PNG 質感並相容 `file:///` 離線開啟。 |
| **統一 4 區架構與命名** | 全部關卡與沙盒統一將背景欄位與手牌分頁命名為 **`Human Choices`**（人類選擇）、**`Energy, Land & Farming`**（能源、森林與畜牧，含 `Cow Population`）、**`Gases`**（溫室氣體）、**`Impacts`**（氣候影響）。顯示名稱 `Cattle Population` 改為 **`Cow Population`**（規範 ID `cattle_population` 與圖檔名不變）。 | 消除 `Fossil Fuel Combustion` 與 `Cow Population` 歸類模糊，並以更貼近中一學生的用詞呈現。 |
| **自由試錯連線與 `Check ✓` 科學驗證** | Stage 1–4 與 Sandbox 皆允許學生**自由試錯**連線任意兩張卡片；按下 **`Check ✓`**（或沙盒執行模擬）時，正確連線保留紅／藍顏色並於中央徽章右上角加掛**小型綠色 `✓` 徽章**，錯誤／無效連線則以紅虛線 `!`、Pip 解說與檢查摘要彈窗標示。模擬運算 `stepSimulation()` 仍僅傳遞符合 `CAUSAL_RULES` 的有效邊。 | 兼顧探究式試錯學習與 HK EDB 簡報第 17 頁的科學因果紀律，避免錯誤因果汙染模擬結果。 |
| **無數字中點雙向刻度與移除 Planet Meter** | 移除獨立 `Planet Meter`（避免單獨調整 `Forest Area` 卻顯示 warming 的不合理回饋）；改以無單位的**中點零位雙向連續刻度**（左冷藍 ↔ 中央基準線 ↔ 右暖紅，配 `Less / Baseline / More` 滑桿與 `▼▼`–`▲▲` 箭號）＋即時下游連動與箭頭流動動畫。 | 防止中一學生將 `-50..+50` 或 `0–100` 誤讀為攝氏度（`°C`）溫差，直觀呈現系統相對變化。 |
| **4 階段任務與 Stage 4 科學探究（`/400` 分）** | 由 3 關升級為 **4 關（總分 `/400`、12 星、Level 1–5）**：任務 2 補入 `global_temp`（7 卡／6 邊）；任務 3 採用符合真實物理的 **`r09: global_temp -> extreme_weather (+)`**（4 卡／4 邊菱形）；新增 **任務 4 `Earth Rescue`**（8 卡／7 邊＋精簡 3 步科學探究彈窗）。全部關卡過關後提供 **`Stay & Explore`** 按鈕留在畫布繼續互動。 | 強化鷹架式系統思考與減緩方案實證探究，讓學生完成從成因、後果到行動方案的完整學習循環。 |
| **卡牌打出／收回互動** | 自底部手牌打出卡片後該卡從手牌消失；將畫布卡片拖回下方 `#palette-panel` 會收回到手牌並從畫布移除。滑桿氣泡的 `×` 按鈕**只關閉氣泡、不刪除卡片**。 | 提供直覺如卡牌遊戲的「打出／收回」操作，並避免學生誤刪已擺放的卡片。 |

---

## 3. 完整因素資料庫（`FACTORS`，共 17 項）

每個因素皆為可測量變項，內部初始基準值（Baseline）為 `50`（`0–100` 範圍；學生介面以無單位中點雙向連續刻度與方向箭號呈現，不暴露原始數值）。

### 統一 4 區畫布與沙盒分頁對應（`ZONES` / `DECK_TABS`）

| 區域順序 | 區域名稱（EN / 中文） | 包含因素（共 17 項） |
| :-: | :--- | :--- |
| 1 | `Human Choices` / 人類選擇 | `deforestation`, `reforestation`, `energy_saving`, `solar_wind`, `reduce_beef`（5） |
| 2 | `Energy, Land & Farming` / 能源、森林與畜牧 | `energy_demand`, `renewable_capacity`, `fossil_fuel`, `forest_area`, `cattle_population`（5） |
| 3 | `Gases` / 溫室氣體 | `co2`, `methane`, `ghg`（3） |
| 4 | `Impacts` / 氣候影響 | `extreme_weather`, `global_temp`, `glacier_area`, `flood_frequency`（4） |

### 類別色票（高對比與色盲友善）

| 類別 ID | 標籤（EN / 繁中） | 主色 | 淺底色 | 邊框色 |
| :--- | :--- | :--- | :--- | :--- |
| `energy` | Energy / 能源 | `#2563EB`（藍） | `#EFF6FF` | `#93C5FD` |
| `carbon` | Carbon & Gases / 碳與氣體 | `#059669`（綠） | `#ECFDF5` | `#6EE7B7` |
| `forest` | Forest & Ecosystems / 森林 | `#166534`（深綠） | `#F0FDF4` | `#86EFAC` |
| `consequence` | Climate Impacts / 後果 | `#EA580C`（紅橘） | `#FFF7ED` | `#FDBA74` |
| `intervention` | Human Actions (Sandbox) / 干擾因素 | `#7C3AED`（紫） | `#F5F3FF` | `#C4B5FD` |

### 核心因素（12 項）

| # | `id` | 英文名稱（`name.en`） | 中文名稱（`name.zh`） | 單位（`unit`） | `category` | 內聯 SVG 圖示鍵 |
| :-: | :--- | :--- | :--- | :--- | :--- | :--- |
| 1 | `energy_demand` | Global Energy Demand | 全球能源需求 | Index (0–100) | `energy` | `plug` |
| 2 | `renewable_capacity` | Non-Fossil Energy Capacity | 非化石燃料產能 | Index (0–100) | `energy` | `solar` |
| 3 | `fossil_fuel` | Fossil Fuel Combustion | 化石燃料燃燒量 | Index (0–100) | `energy` | `barrel` |
| 4 | `forest_area` | Forest Area | 森林面積 | Index (0–100) | `forest` | `trees` |
| 5 | `cattle_population` | Cow Population | 牛隻數量 | Index (0–100) | `carbon` | `cow` |
| 6 | `co2` | CO₂ Concentration | 二氧化碳濃度 | Index (0–100) | `carbon` | `co2` |
| 7 | `methane` | Methane Concentration | 甲烷濃度 | Index (0–100) | `carbon` | `molecule` |
| 8 | `ghg` | Greenhouse Gas Concentration | 溫室氣體濃度 | Index (0–100) | `carbon` | `greenhouse` |
| 9 | `global_temp` | Global Average Temperature | 全球平均溫度 | Index (0–100) | `consequence` | `thermometer` |
| 10 | `extreme_weather` | Extreme Weather Events | 極端天氣事件數量 | Index (0–100) | `consequence` | `storm` |
| 11 | `glacier_area` | Glacier Area | 冰川面積 | Index (0–100) | `consequence` | `glacier` |
| 12 | `flood_frequency` | Flood Frequency | 洪水發生頻率 | Index (0–100) | `consequence` | `flood` |

### 選用沙盒干擾因素（5 項）

| # | `id` | 英文名稱（`name.en`） | 中文名稱（`name.zh`） | 單位（`unit`） | `category` | 內聯 SVG 圖示鍵 |
| :-: | :--- | :--- | :--- | :--- | :--- | :--- |
| 13 | `deforestation` | Deforestation | 砍伐森林 | Index (0–100) | `intervention` | `axe` |
| 14 | `reforestation` | Reforestation | 植樹造林 | Index (0–100) | `intervention` | `sapling` |
| 15 | `energy_saving` | Energy Conservation | 節能措施 | Index (0–100) | `intervention` | `bulb` |
| 16 | `solar_wind` | Solar & Wind Development | 發展太陽能/風能 | Index (0–100) | `intervention` | `turbine` |
| 17 | `reduce_beef` | Reducing Beef Consumption | 減少食用牛肉 | Index (0–100) | `intervention` | `leaf_plate` |

---

## 4. 不可變的 `CAUSAL_RULES` JSON Schema(資料結構，17 條規則)

> **INVARIANT(不變量)：** 所有因果驗證、提示、模擬更新與 `runSelfTest()` 必須專門讀取 `CAUSAL_RULES`。嚴禁修改 `from`、`to` 或 `sign`。每條規則的 `weight` 嚴格介於 `[0.3, 0.6]` 之間。

```json
[
  {
    "id": "r01",
    "from": "energy_demand",
    "to": "fossil_fuel",
    "sign": 1,
    "weight": 0.55,
    "scope": "core",
    "hintWrongDir": {
      "en": "Think carefully: does energy demand drive fossil fuel burning, or does burning fossil fuels create energy demand?",
      "zh": "想一想，是全球能源需求帶動化石燃料燃燒，還是燃燒化石燃料產生需求？"
    },
    "hintWrongSign": {
      "en": "When global energy demand rises, do power plants burn MORE (+) or LESS (−) fossil fuels?",
      "zh": "當全球能源需求上升時，化石燃料燃燒量會增加 (+) 還是減少 (−)？"
    },
    "explanation": {
      "en": "Higher global energy demand increases fossil fuel combustion to generate electricity and transport power.",
      "zh": "全球能源需求上升會令發電及運輸消耗更多化石燃料。"
    }
  },
  {
    "id": "r02",
    "from": "renewable_capacity",
    "to": "fossil_fuel",
    "sign": -1,
    "weight": 0.50,
    "scope": "core",
    "hintWrongDir": {
      "en": "Which is the cause here: expanding renewable energy capacity or fossil fuel combustion?",
      "zh": "想一想，是再生能源產能影響化石燃料燃燒量，還是相反？"
    },
    "hintWrongSign": {
      "en": "If we produce MORE clean non-fossil energy, do we need MORE (+) or LESS (−) fossil fuels?",
      "zh": "當非化石燃料（再生能源）產能增加時，我們需要燃燒更多 (+) 還是更少 (−) 化石燃料？"
    },
    "explanation": {
      "en": "More non-fossil renewable energy replaces fossil fuels, reducing fossil fuel combustion.",
      "zh": "增加非化石燃料產能可替代化石燃料，減少其燃燒量。"
    }
  },
  {
    "id": "r03",
    "from": "fossil_fuel",
    "to": "co2",
    "sign": 1,
    "weight": 0.60,
    "scope": "core",
    "hintWrongDir": {
      "en": "Think carefully: does burning fossil fuels release CO₂, or does CO₂ cause fossil fuels to burn?",
      "zh": "想一想，是燃燒化石燃料釋放二氧化碳，還是二氧化碳導致燃燒？"
    },
    "hintWrongSign": {
      "en": "Burning coal, oil, and gas releases carbon. Does CO₂ concentration go UP (+) or DOWN (−)?",
      "zh": "燃燒化石燃料會釋放碳，二氧化碳濃度會上升 (+) 還是下降 (−)？"
    },
    "explanation": {
      "en": "Burning fossil fuels releases carbon dioxide (CO₂) into the atmosphere.",
      "zh": "燃燒化石燃料會把大量二氧化碳排放到大氣中。"
    }
  },
  {
    "id": "r04",
    "from": "forest_area",
    "to": "co2",
    "sign": -1,
    "weight": 0.50,
    "scope": "core",
    "hintWrongDir": {
      "en": "Think carefully: does forest area affect atmospheric CO₂, or does CO₂ directly change arrow direction here?",
      "zh": "想一想，是森林面積影響大氣中的二氧化碳濃度，還是相反？"
    },
    "hintWrongSign": {
      "en": "Trees absorb CO₂ during photosynthesis. When forest area increases, does CO₂ go UP (+) or DOWN (−)?",
      "zh": "樹木進行光合作用吸收 CO₂，森林面積增加時，二氧化碳濃度會增加 (+) 還是減少 (−)？"
    },
    "explanation": {
      "en": "Trees absorb CO₂ through photosynthesis, so larger forest area reduces atmospheric CO₂.",
      "zh": "樹木透過光合作用吸收二氧化碳，森林面積越大，二氧化碳濃度越低。"
    }
  },
  {
    "id": "r05",
    "from": "cattle_population",
    "to": "methane",
    "sign": 1,
    "weight": 0.60,
    "scope": "core",
    "hintWrongDir": {
      "en": "Think carefully: do cattle produce methane, or does methane create cattle?",
      "zh": "想一想，是牛隻數量影響甲烷濃度，還是甲烷產生牛隻？"
    },
    "hintWrongSign": {
      "en": "Cattle release methane during digestion. More cattle means MORE (+) or LESS (−) methane?",
      "zh": "牛隻消化過程會排放甲烷，牛隻數量增加時，甲烷濃度會上升 (+) 還是下降 (−)？"
    },
    "explanation": {
      "en": "Livestock digestion releases methane gas (CH₄), raising methane concentration.",
      "zh": "牛隻消化時會釋放甲烷，牛隻越多，甲烷濃度越高。"
    }
  },
  {
    "id": "r06",
    "from": "co2",
    "to": "ghg",
    "sign": 1,
    "weight": 0.55,
    "scope": "core",
    "hintWrongDir": {
      "en": "CO₂ is a specific greenhouse gas. Does CO₂ contribute to total greenhouse gas concentration?",
      "zh": "二氧化碳是溫室氣體的一種，應該由 CO₂ 指向溫室氣體濃度，還是相反？"
    },
    "hintWrongSign": {
      "en": "Since CO₂ is a greenhouse gas, when CO₂ rises, does total GHG rise (+) or fall (−)?",
      "zh": "二氧化碳屬於溫室氣體，CO₂ 上升時，溫室氣體總濃度會上升 (+) 還是下降 (−)？"
    },
    "explanation": {
      "en": "CO₂ is a major greenhouse gas, so higher CO₂ increases total greenhouse gas concentration.",
      "zh": "二氧化碳是主要溫室氣體，其濃度上升會推高整體溫室氣體濃度。"
    }
  },
  {
    "id": "r07",
    "from": "methane",
    "to": "ghg",
    "sign": 1,
    "weight": 0.45,
    "scope": "core",
    "hintWrongDir": {
      "en": "Methane is a specific greenhouse gas. Check the arrow direction from Methane to Greenhouse Gas.",
      "zh": "甲烷是溫室氣體的一種，請檢視甲烷濃度與溫室氣體濃度的因果方向。"
    },
    "hintWrongSign": {
      "en": "Since methane is a potent greenhouse gas, more methane means MORE (+) or LESS (−) GHG?",
      "zh": "甲烷是強力溫室氣體，甲烷上升時，溫室氣體濃度會上升 (+) 還是下降 (−)？"
    },
    "explanation": {
      "en": "Methane traps heat effectively and increases total greenhouse gas concentration.",
      "zh": "甲烷是強效溫室氣體，其上升會增加整體溫室氣體濃度。"
    }
  },
  {
    "id": "r08",
    "from": "ghg",
    "to": "global_temp",
    "sign": 1,
    "weight": 0.60,
    "scope": "core",
    "hintWrongDir": {
      "en": "Think carefully: do greenhouse gases trap heat to raise temperature, or does temperature create GHG here?",
      "zh": "想一想，是溫室氣體濃度影響全球平均溫度，還是相反？"
    },
    "hintWrongSign": {
      "en": "Greenhouse gases trap infrared heat around Earth. More GHG makes Earth WARMER (+) or COOLER (−)?",
      "zh": "溫室氣體會留住熱量，溫室氣體濃度上升時，全球平均溫度會上升 (+) 還是下降 (−)？"
    },
    "explanation": {
      "en": "Greenhouse gases trap heat in the atmosphere, raising global average temperature.",
      "zh": "溫室氣體在大氣中鎖住熱量，令全球平均溫度上升。"
    }
  },
  {
    "id": "r09",
    "from": "global_temp",
    "to": "extreme_weather",
    "sign": 1,
    "weight": 0.55,
    "scope": "core",
    "hintWrongDir": {
      "en": "Does rising global temperature drive more extreme weather, or do storms set global average temperature?",
      "zh": "想一想，是全球平均溫度上升導致極端天氣增多，還是極端天氣決定全球平均溫度？"
    },
    "hintWrongSign": {
      "en": "Warmer air holds more moisture and thermal energy. When global temperature rises, do extreme weather events go UP (+) or DOWN (−)?",
      "zh": "氣溫上升令大氣累積更多水氣與熱能，極端天氣事件數量會增加 (+) 還是減少 (−)？"
    },
    "explanation": {
      "en": "Higher global temperatures add heat energy and water vapour to the atmosphere, intensifying heatwaves, typhoons, and heavy rainfall.",
      "zh": "全球平均溫度上升會為大氣注入更多熱能與水氣，加劇熱浪、颱風與極端暴雨的發生次數。"
    }
  },
  {
    "id": "r10",
    "from": "global_temp",
    "to": "glacier_area",
    "sign": -1,
    "weight": 0.60,
    "scope": "core",
    "hintWrongDir": {
      "en": "Think carefully: does rising global temperature melt glaciers, or do glaciers control global temperature in this link?",
      "zh": "想一想，是全球平均溫度影響冰川面積，還是相反？"
    },
    "hintWrongSign": {
      "en": "When Earth gets warmer, ice melts! Does glacier area INCREASE (+) or DECREASE (−)?",
      "zh": "當全球溫度上升時冰川會融化，冰川面積會增加 (+) 還是減少 (−)？"
    },
    "explanation": {
      "en": "Higher global temperatures accelerate ice melting, shrinking glacier area.",
      "zh": "全球平均溫度上升會加速冰雪融化，導致冰川面積縮小。"
    }
  },
  {
    "id": "r11",
    "from": "glacier_area",
    "to": "flood_frequency",
    "sign": -1,
    "weight": 0.55,
    "scope": "core",
    "hintWrongDir": {
      "en": "Check the direction: does shrinking glacier area add meltwater that affects floods, or do floods change glacier area?",
      "zh": "想一想，是冰川面積減少影響洪水發生頻率，還是洪水影響冰川面積？"
    },
    "hintWrongSign": {
      "en": "Watch closely! When glacier area DECREASES (melts into the sea), flood frequency INCREASES. That is an OPPOSITE (−) relationship!",
      "zh": "留意：當冰川面積減少（融化成水流入海洋），洪水頻率會上升，兩者是反向 (−) 關係！"
    },
    "explanation": {
      "en": "As glacier area shrinks, meltwater raises sea levels and increases coastal flood frequency (negative correlation).",
      "zh": "冰川面積越少，融水使海平面上升，洪水發生頻率越高（負相關）。"
    }
  },
  {
    "id": "r12",
    "from": "extreme_weather",
    "to": "flood_frequency",
    "sign": 1,
    "weight": 0.55,
    "scope": "core",
    "hintWrongDir": {
      "en": "Think carefully: do extreme rainstorms cause floods, or do floods cause extreme weather events?",
      "zh": "想一想，是極端天氣事件（如暴雨）導致洪水，還是洪水導致極端天氣？"
    },
    "hintWrongSign": {
      "en": "More extreme rainstorms and typhoons make floods happen MORE (+) or LESS (−) often?",
      "zh": "當極端暴雨和風暴增多時，洪水發生頻率會上升 (+) 還是下降 (−)？"
    },
    "explanation": {
      "en": "More frequent extreme rainfall and storms directly increase flood frequency.",
      "zh": "極端暴雨與風暴增多會直接增加洪水發生的頻率。"
    }
  },
  {
    "id": "r13",
    "from": "deforestation",
    "to": "forest_area",
    "sign": -1,
    "weight": 0.55,
    "scope": "sandbox",
    "hintWrongDir": {
      "en": "Deforestation is a human action that directly changes Forest Area.",
      "zh": "砍伐森林是人類活動，會直接改變森林面積。"
    },
    "hintWrongSign": {
      "en": "Cutting down trees makes Forest Area go UP (+) or DOWN (−)?",
      "zh": "砍伐樹木會令森林面積上升 (+) 還是下降 (−)？"
    },
    "explanation": {
      "en": "Clearing forests directly reduces total forest area.",
      "zh": "砍伐森林會直接減少地球的森林面積。"
    }
  },
  {
    "id": "r14",
    "from": "reforestation",
    "to": "forest_area",
    "sign": 1,
    "weight": 0.55,
    "scope": "sandbox",
    "hintWrongDir": {
      "en": "Reforestation is a human action that directly changes Forest Area.",
      "zh": "植樹造林是人類行動，會直接影響森林面積。"
    },
    "hintWrongSign": {
      "en": "Planting new trees makes Forest Area go UP (+) or DOWN (−)?",
      "zh": "植樹造林會令森林面積增加 (+) 還是減少 (−)？"
    },
    "explanation": {
      "en": "Planting trees expands forest area over time.",
      "zh": "植樹造林有助擴大森林面積。"
    }
  },
  {
    "id": "r15",
    "from": "energy_saving",
    "to": "energy_demand",
    "sign": -1,
    "weight": 0.55,
    "scope": "sandbox",
    "hintWrongDir": {
      "en": "Energy conservation actions directly influence Global Energy Demand.",
      "zh": "節能措施會直接影響全球能源需求。"
    },
    "hintWrongSign": {
      "en": "When people save energy, does Global Energy Demand go UP (+) or DOWN (−)?",
      "zh": "推行節能措施後，全球能源需求會上升 (+) 還是下降 (−)？"
    },
    "explanation": {
      "en": "Energy efficiency and conservation lower total energy demand.",
      "zh": "節能措施能有效降低全球能源需求。"
    }
  },
  {
    "id": "r16",
    "from": "solar_wind",
    "to": "renewable_capacity",
    "sign": 1,
    "weight": 0.55,
    "scope": "sandbox",
    "hintWrongDir": {
      "en": "Developing solar and wind power directly expands Non-Fossil Energy Capacity.",
      "zh": "發展太陽能和風能會直接提升非化石燃料產能。"
    },
    "hintWrongSign": {
      "en": "Building more solar panels and wind turbines INCREASES (+) or DECREASES (−) renewable capacity?",
      "zh": "發展太陽能與風能會增加 (+) 還是減少 (−) 非化石燃料產能？"
    },
    "explanation": {
      "en": "Investing in solar and wind increases non-fossil renewable energy capacity.",
      "zh": "興建太陽能及風力發電設施可提高非化石燃料產能。"
    }
  },
  {
    "id": "r17",
    "from": "reduce_beef",
    "to": "cattle_population",
    "sign": -1,
    "weight": 0.55,
    "scope": "sandbox",
    "hintWrongDir": {
      "en": "Reducing beef consumption lowers demand for cattle farming.",
      "zh": "減少食用牛肉會直接影響牛隻養殖數量。"
    },
    "hintWrongSign": {
      "en": "If people eat less beef, does Cattle Population go UP (+) or DOWN (−)?",
      "zh": "當減少食用牛肉時，牛隻數量會上升 (+) 還是下降 (−)？"
    },
    "explanation": {
      "en": "Lower beef demand reduces global cattle population.",
      "zh": "減少食用牛肉能減少養牛需求，從而降低牛隻數量。"
    }
  }
]
```

---

## 5. 因果驗證與 2 步驟提示 State Machine(狀態機)

### `validateLink(fromId, toId, sign, existingEdges)`
必須嚴格依以下順序執行：
1. **Self-loop(自我迴圈)**：`fromId === toId` → `{ ok: false, reason: 'self_loop', message: ... }`
2. **Duplicate(重複連結)**：`existingEdges` 中已存在相同 `(from, to)` → `{ ok: false, reason: 'duplicate', message: ... }`
3. **Exact Rule Lookup(精確規則查詢)**：尋找 `rule.from === fromId && rule.to === toId`：
   - 若找到且 `rule.sign === sign` → `{ ok: true, reason: 'valid', rule }`
   - 若找到但 `rule.sign !== sign` → `{ ok: false, reason: 'wrong_sign', rule, message: rule.hintWrongSign }`
4. **Reverse Rule Lookup(反向規則查詢)**：尋找 `rev.from === toId && rev.to === fromId`：
   - 若找到 → `{ ok: false, reason: 'wrong_direction', rule: rev, message: rev.hintWrongDir }`
5. **No Direct Relationship(無直接因果關係)**：
   - 回傳 `{ ok: false, reason: 'no_relation', message: { en: "These two factors don't have a direct link here. Try connecting them through another factor!", zh: "這兩者之間沒有直接關係，試試經過其他因素連接。" } }`

### 2 次點擊漸進式提示狀態機（`getProgressiveHint`）
- 依任務追蹤 `state.hintClicks`（在載入任務、重設或成功新增連結時重設為 `0`）。
- **第 1 次點擊（`hintClicks === 1`）**：絕不直接揭露符號或確切箭頭。尋找當前任務中第一條缺少的必備邊 `(A, B)`：
  - 若 `A` 或 `B` 尚未在畫布上：*「試試先把 `[因素 A]` 拖曳到畫布上！」*
  - 若兩者皆已在畫布上：*「仔細看看 `[因素 A]` 與 `[因素 B]`。`[因素 A]` 會直接影響 `[因素 B]` 嗎？」*
- **第 2 次點擊（`hintClicks >= 2`）**：揭露該缺少邊的確切答案：
  - *「提示答案：用 `[+ / −]` 箭頭連接 `[因素 A]` → `[因素 B]`！（簡短解釋）」*
  - 同時短暫高光來源與目標卡片（`hint-pulse` class）。

---

## 6. 確定性單調模擬公式與 `runSelfTest()`

### 數學保證
設每個因素的基準值 $B = 50$，學生設定的滑桿值為 $I_j \in [0, 100]$，畫布上指向節點 $j$ 的有效入邊集合為 $E_{\text{in}}(j)$，每步平滑係數為 $\alpha = 0.25$。

1. 節點依 **Topological Order(拓撲順序)** 評估（因 `CAUSAL_RULES` 為 DAG(有向無環圖)，保證可排序）。
2. 對每個節點 $j$：
   - 若 $E_{\text{in}}(j) = \emptyset$（Independent/Root Node(自變項／根節點)）：
     $$v_j(t+1) = I_j$$
   - 若 $E_{\text{in}}(j) \neq \emptyset$（Dependent Node(依變項節點)）：
     $$\Delta_j(t) = \sum_{(i \to j) \in E_{\text{in}}(j)} \text{sign}_{ij} \cdot w_{ij} \cdot \big(v_i(t) - B\big)$$
     $$T_j(t) = \text{clamp}_{[0, 100]}\big(I_j + \Delta_j(t)\big)$$
     $$v_j(t+1) = \text{clamp}_{[0, 100]}\big(v_j(t) + \alpha \cdot (T_j(t) - v_j(t))\big)$$

**為何能滿足所有不變量：**
- 當所有滑桿都在 $50$ 時，$\Delta_j = 0 \implies v_j = 50$（穩定平衡態）。
- 每條規則權重 $w_{ij} \in [0.45, 0.60] \subset [0.3, 0.6]$。
- 因為 `CAUSAL_RULES` 為 DAG(有向無環圖) 且 $\alpha \in (0, 1)$，當 $v_i$ 上升時：
  - `+` 邊嚴格增加 $\Delta_j$ → $T_j$ 上升 → $v_j$ 單調上升。
  - `−` 邊嚴格減少 $\Delta_j$ → $T_j$ 下降 → $v_j$ 單調下降。
  - 連結永遠不會反轉方向或產生振盪。

### `runSelfTest()` 規格
在瀏覽器公開於 `window.runSelfTest`，並在 `src/engine.js` 匯出供 Node 測試使用：
1. 檢查 Schema(資料結構) 完整性：17 條規則、權重介於 `[0.3, 0.6]`、符號屬於 `{1, -1}`、所有 `from`/`to` ID 皆存在於 `FACTORS`、拓撲排序成功（無循環）。
2. 對 **17 條規則中的每一條** `(from -> to, sign)`：
   - 測試 A（來源上升）：設 `from = 80`、`to = 50`，執行 30 ticks → 若 `sign === 1` 斷言 `to.value > 50`，若 `sign === -1` 斷言 `to.value < 50`。
   - 測試 B（來源下降）：設 `from = 20`、`to = 50`，執行 30 ticks → 若 `sign === 1` 斷言 `to.value < 50`，若 `sign === -1` 斷言 `to.value > 50`。
   - 測試 C（平衡態）：設 `from = 50`、`to = 50`，執行 10 ticks → 斷言 `to.value === 50`。
3. 端到端因果鏈檢查（完整 12 核心圖）：
   - 工作紙 Q4：`fossil_fuel = 85` → `co2 > 50`、`ghg > 50`、`global_temp > 50`、`glacier_area < 50`、`extreme_weather > 50`、`flood_frequency > 50`。
   - 減緩情境：`forest_area = 85` → `co2 < 50`、`ghg < 50`、`global_temp < 50`。
4. 透過 `console.table` / `console.log` 輸出清晰摘要並回傳 `{ passed, total, failures }`。

---

## 7. UI(使用者介面) 版面、Accessibility(無障礙) 與遊戲流程

### 色彩、字體與立體元件規範（現行基準）
- **品牌與頂列色票**：海洋藍至青綠漸層（`#1B7FA3 → #2494C7 → #20B2AA`），Hero 深藍漸層（`#154E96 → #1E72BF → #2785CE`），深海藍文字 `#1A2E44`。
- **4 區頂端背景色（與 JPEG 頂部實測像素一致，消除 iPad 4:3 淺色接縫）**：`#e5dced`（`Human Choices`）、`#c9e5d5`（`Energy, Land & Farming`）、`#badff0`（`Gases`）、`#cde9f4`（`Impacts`）。
- **因果箭頭色盲友善配色**：正相關 `+` 紅實線 `#e85349`、負相關 `−` 藍虛線 `#2d82d6`（皆加白色外框描邊與白字圓徽）；`Check ✓` 正確保留紅／藍並於右上角加掛小型綠 `✓`。
- **立體 3D 按鍵**：頂部柔和高光＋底部厚實內斜邊（`inset 0 -3px / -4px 0`）＋`:active` 下壓；當前關卡分頁為暖奶油金（`#ffea94 → #ffd564 → #f5be41`）配右上金星徽章。
- **自架離線字體（`./fonts/`，約 341 KB，零外部 CDN）**：
  - `--font-display`：`"Fredoka", "Chiron GoRound TC", ...`（標題、Logo 字標、按鈕、膠囊、分區標籤）
  - `--font-body`：`"Nunito Sans", "Chiron GoRound TC", ...`（內文、卡片、彈窗說明）
  - 字重上限提醒：`Fredoka`／`Nunito Sans` 原生 `400–700`，`Chiron GoRound TC` 為 `500`／`700`（553 字子集）；首頁 `.qm-card-title` 使用 `font-weight: 600`。元件 CSS **禁止**硬編碼舊字體名稱（如 `"Nunito"`／`"Poppins"`），一律使用 `var(--font-display)` 或 `var(--font-body)`。
  - **Canvas PNG 中文保護**：Report Card 匯出前須等待 `document.fonts.ready`（含逾時保護），學生姓名含中文字時改用統一系統繁中字型堆疊（`PingFang TC`, `Hiragino Sans CNS`, `Microsoft JhengHei UI`, `Microsoft JhengHei`, `Noto Sans CJK TC`, `Heiti TC`）並限制字重 `700`。

### 首頁 Quest Map（單頁平板橫向零捲動）
- **背景與版面**：`min-h-dvh` 單頁平板適配（`1024×768` 橫向與桌機零垂直捲動，手機直向自然捲動）；低對比世界地圖大陸／經緯線／指南針 SVG + 底部柔和波浪冰山剪影 + 超慢速飄移雲朵（支援 `prefers-reduced-motion: reduce`）。
- **精簡頂部列（`56–60px`）**：左側為 `assets/ui/logo-icon.png` + 雙行描邊圓體 HTML 字標（`CLIMATE DETECTIVE` / `ADVENTURE`）；右側**僅保留 2 顆**白色立體按鈕：**`Field Guide`** 與 **`EN / 中文`**（非點擊統計不放頂部列）。
- **海洋藍 Pip Hero 橫幅**：加深海洋藍漸層（`#154E96 → #1E72BF → #2785CE`）+ 等高線 SVG + 透明底 `assets/ui/pip-mascot.png`（禁 `mix-blend-mode: multiply`）+ 對話氣泡。底部水平整合進度條（`Missions: X/4 Completed`、亮綠填充）與兩個半透明平面狀態膠囊（`X/12 Stars`、`Level 1..5 • Rank`）——**全站採單一星星制，不顯示 `Score /400`**。
- **4 欄 Quest Map 卡片**：`QUEST MAP` 標題列最右側對齊 `Report Card`、教師控制台圖示與青綠膠囊 **`Sandbox Mode →`**；下方 4 張等高 `16:10` 任務卡（`assets/mission-1..3-*.jpeg` + `assets/mission-4-earth-rescue.jpeg`），區分 `COMPLETED`（淡綠框 + `REPLAY MISSION →`）、`CURRENT MISSION`（亮藍框 + 綠開鎖 + `START MISSION →`）、鎖定（灰階閉鎖）。
- **Detective Field Guide 彈窗**：首次造訪自動開啟一次（`localStorage` 鍵 `cda_field_guide_seen`）。含 3 步驟向量預覽卡、`+` / `−` 箭頭比較卡、圓形 Pip 小提示列，底部僅保留單一主要按鈕 **`Got It! Let's Play →`**（支援 `×`、點擊遮罩與 `Escape` 關閉）。

### 模擬工作區版面（`100dvh`，`1024×768` 與 `1180×820` 零溢位）
- **Top Bar(頂部導覽列，`54px`)**：強制 `flex-wrap: nowrap !important`（防 iPad 跌行）；左側為可回首頁的 Logo 鎖定組合 + 獨立 **`44×44px` `Home` 圖示鍵**；中央為 `Stage 1`、`Stage 2`、`Stage 3`、`Stage 4`、`Report Card`、`Sandbox` 分頁；右側為冰白立體膠囊 **`Field Guide`**、**`Presets`**（僅沙盒）與 **`EN / 中文`**。切換任何關卡／沙盒／首頁皆呼叫 `CS.Canvas.closeAllPopovers()` 清除所有浮層。
- **右上角整合浮動 HUD（單行霧白膠囊）**：
  - 由左至右：**`Badges & Combos`**（`🏆 X/4` 黃色膠囊）、`▶ Run / ⏸ Pause`（藍）、`↺` 重設模擬（白）、單一循環速度鍵（`1x → 2x → 0.5x`）、**`Trend`**（翠綠，開啟可拖曳且可右下角縮放之 `#trend-drawer`），分隔線後為 **`Reset Stage`** 與 **`Check ✓`**（任務模式）或 **`Project ▾`** 與 **`Check ✓`**（沙盒模式：`Save Project (.json)` / `Load Saved` / `Import .json`）。`Hint` 收於 Pip `TIPS` 氣泡內（含低調次要 **`Show Answer`** 與重開任務目標入口）。
- **4 區滿版 Eco-World 畫布**：
  - 4 欄滿版 `.jpeg` 背景（`assets/backgrounds/zone_bg_*.jpeg`）置於 `#canvas-stage` 且**不隨縮放變形留白**；頂部為飽和漸層立體分區膠囊（`Human Choices`、`Energy, Land & Farming`、`Gases`、`Impacts`），水平對齊不換行。
  - **左下角**：放大版 **Pip 破框金邊圓章**（`84px` / 平板 `74px`、`assets/ui/pip-mascot.png` 透明底＋預設收合 `TIPS ▾` 對話氣泡，答對歡呼跳動＋紙花、答錯搖頭並展開提示）。
  - **右下角**：奶油白磨砂縮放與 **`Auto-Arrange`** 膠囊（**`− | 100% | + | Fit All | Auto-Arrange`**，支援點擊／雙擊輸入縮放百分比，縮放僅作用於卡片與 SVG 箭頭層）。
  - 可拖曳、右下角可調整大小的非阻擋浮動 **`#trend-drawer`**（支援 **`Focus / All`** 曲線篩選、`⤢` 放大檢視、無單位 Y 軸 `Lower / Baseline / Higher`、自動避開卡片垂直置中彈出）。
- **橫向扁卡、雙側磁吸連接點與精準 SVG 箭頭**：
  - 每區採**單欄直排＋微幅水平錯位（`±18px`）**；卡片為 **`176×58px` 橫向扁卡**（iPad `160×56px`；左圖示 `object-fit: contain`、右完整簡稱無單字孤行、底無單位中點雙向連續刻度＋`▼▼`–`▲▲` 箭號）。
  - 點擊卡身開啟浮動滑桿氣泡（`Less / Baseline / More`，`×` 僅關閉氣泡不刪卡），拖動即觸發下游即時連動（`propagateLive`）與箭頭白點流動動畫（`@keyframes ecoEdgeFlow`）。
  - 卡面左右兩側設有 **`18×18px` 連接圓點**（`.eco-port-in` / `.eco-port-out`，透明 `::before` 保留 `44×44px` 觸控區），支援磁吸接近放大發光動畫（`76px` 範圍）、**直接拖曳橡皮筋曲線連線**與 **Tap-to-Connect** 備援。
  - 箭頭依實際卡片邊界框精準對齊左右圓點中心（`ResizeObserver` 即時重算），採卡通配色 **`#e85349`**（紅實線 `+`）與 **`#2d82d6`**（藍虛線 `−`）配白色外框與白字圓形徽章，並具備**跨卡自動弧形繞行（Smart Bypass Arc）**。
  - 按下 **`Check ✓`** 後，正確連線**保留紅／藍顏色**並在中央徽章右上角加掛**小型綠色 `✓` 徽章**；錯誤／無效連線標示紅虛線 `!` 警示，並同步彈出雙語**檢查結果摘要彈窗**。
- **底部桌遊木質凹槽手牌列（`#palette-panel`）**：
  - 採「木塊底座＋深色雕刻橫向凹槽＋前置斜邊擋板」桌遊卡槽（`.eco-wood-tray`）；卡片為 `96×108px`（iPad `90×102px`）彩色粗外框＋暖奶油象牙卡身＋暖米桃插圖框。
  - 較長英文名稱使用 `FACTOR_NAMES.md` 記錄的 **Option B 雙層名稱**（底部手牌用 `deckLabel`，畫布上方與彈窗保留原定 `shortName`）。
  - 如卡牌遊戲般「打出即從手牌消失、拖回下方即平滑變形收回手牌」；**Stage 1–4** 隱藏分類分頁並**隨機洗牌**置中呈現，**Sandbox** 保留 5 個分類分頁；含 `env(safe-area-inset-bottom)` 安全邊距與獨立浮動放大預覽層（`#deck-inspect-portal`，`position: fixed; z-index: 9999`）。

### 遊戲流程與任務（共 4 關，單一星星制 `/12 ★`）
- 每次進入 **Stage 1–4** 會自動彈出精簡 **Mission Goal** 提示卡（含 `Start Mission!`）。全部關卡完成彈窗皆提供 **`Stay & Explore`**（`留在此關探索`）讓學生繼續留在畫布互動；Stage 4 另提供 **`View Report Card →`**。
- **鼓勵式 3 星里程碑**（每項各 1 星）：`Mission Complete`（完成連線）、`Smart Detective`（未看答案且提示 ≤ 2 次）、`Quiz Master`（完成科學問答／挑戰；Stage 1 以錯誤 ≤ 2 次計）。
1. **任務 1 — Understanding the Greenhouse Effect(認識溫室效應)**：
   - **卡片**：`fossil_fuel`、`co2`、`ghg`、`global_temp`（4 張）。
   - **必備連結（3 條）**：`fossil_fuel -> co2 (+)`、`co2 -> ghg (+)`、`ghg -> global_temp (+)`。
   - **鷹架支援**：虛線插槽（Ghost Drop Slots），拖至對應區域時**自動對齊置中**。
2. **任務 2 — Role of Forests & Cows(森林與畜牧的角色)**：
   - **卡片**：`fossil_fuel`、`forest_area`、`cattle_population`（`Cow Population`）、`co2`、`methane`、`ghg`、`global_temp`（7 張）。
   - **必備連結（6 條）**：`fossil_fuel -> co2 (+)`、`forest_area -> co2 (−)`、`cattle_population -> methane (+)`、`co2 -> ghg (+)`、`methane -> ghg (+)`、`ghg -> global_temp (+)`。
   - **連線後檢查（1 題 MCQ）**：*「如果化石燃料燃燒量不變，但將森林面積加倍，CO₂ 與溫室氣體會如何變化？」* → 選項與即時科學解釋 + 解鎖任務 3。
3. **任務 3 — Consequences of Global Warming(全球暖化的後果)**：
   - **卡片**：`global_temp`、`glacier_area`、`extreme_weather`、`flood_frequency`（4 張）。
   - **必備連結（4 條菱形結構）**：`global_temp -> glacier_area (−)`、`global_temp -> extreme_weather (+)`、`glacier_area -> flood_frequency (−)`、`extreme_weather -> flood_frequency (+)`。
   - **Predict-then-Simulate(先預測、後模擬) 挑戰**：先預測全球平均溫度升至「偏高」時 **洪水發生頻率** 的變化，鎖定後模擬並並排比較 + 解鎖任務 4。
4. **任務 4 — Earth Rescue(地球救援行動)**：
   - **卡片（8 張）**：`solar_wind`、`reforestation`、`renewable_capacity`、`fossil_fuel`、`forest_area`、`co2`、`ghg`、`global_temp`。
   - **必備連結（7 條）**：`solar_wind -> renewable_capacity (+)`、`renewable_capacity -> fossil_fuel (−)`、`fossil_fuel -> co2 (+)`、`reforestation -> forest_area (+)`、`forest_area -> co2 (−)`、`co2 -> ghg (+)`、`ghg -> global_temp (+)`。
   - **精簡 3 步驟科學探究彈窗**（單步顯示、可捲動卡片防爆版）：1. **Hypothesis(假說)** → 2. **Controlled A/B/C Experiment Table(控制變因實驗記錄表)** → 3. **Evidence-Based Reasoning(實證推理)**。
   - **首頁縮圖**：`assets/mission-4-earth-rescue.jpeg`（4:3 卡通風格、無文字）。
5. **Sandbox Mode(沙盒模式)**：
   - 解鎖全部 12 項核心 + 5 項人類選擇因素。
   - **3 個 Preset(預設情境) 按鈕**：`Load Complete Example`、`Low-Emission Scenario`、`High-Emission Scenario`（載入時自動執行 `CS.Charts.propagateLive()`）。
   - **自由試錯 + `Check ✓` 驗證**：容許自由試錯連線，按下 `Check ✓`（或執行模擬）明確標錯與解釋，模擬僅傳遞有效連線。
   - **`.json` 專案存取（`Project ▾` 選單）**：支援 `Save Project (.json)`（存本機＋下載 `climate-sandbox-project.json`）、`Load Saved`（載入本機存檔）與 `Import .json`（匯入檔案並保留學生自訂座標）。已移除舊版 Sandbox `Export PNG`。

---

## 8. 10 項驗證檢查清單與教師自訂指南

### 10 項驗證檢查清單（對應 `tests/run-tests.mjs` 19 項測試 + `scripts/safety-check.mjs` 6 項檢查）
1. **因果規則忠實度（17/17）**：`runSelfTest()` 100% 通過（含 `r09: global_temp -> extreme_weather (+)`，共 72 項檢查）。
2. **多跳因果鏈檢查**：提高 `fossil_fuel` 會單調推升 `co2`、`ghg`、`global_temp`、`extreme_weather`、`flood_frequency`，並降低 `glacier_area`。
3. **自由試錯驗證與提示防護**：正確識別自我迴圈、重複、反向、錯符號與非直接連結；模擬僅採計有效邊；`Check ✓` 彈出摘要與徽章回饋；`Hint` 採 2 段式提示（`Show Answer` 收於 `Hint` 彈窗內）。
4. **離線單檔與相對路徑檢查**：`index.html` 零外部 CDN 請求；本機圖檔與自架字體全採相對路徑且保留 PNG 透明通道。
5. **平板與觸控檢查**：實際觸控熱區 `>= 44px × 44px`；`1024×768` 與 `1180×820` 橫向零溢位；支援 Pointer 拖曳與 Tap-to-Connect；無單位中點雙向連續刻度。
6. **色盲無障礙**：`+` 為 `#e85349` 紅實線 + 圓形 `+` 徽章；`−` 為 `#2d82d6` 藍虛線 + 圓形 `−` 徽章；驗證正確保留紅／藍顏色並附小型綠 `✓` 徽章；支援鍵盤導覽。
7. **首頁與 Field Guide 完整性**：4 欄單頁平板版 Quest Map（單一星星制 `/12 ★`）、`cda_field_guide_seen` 首次自動開啟彈窗（單一 `Got It! Let's Play →` 按鈕）。
8. **任務 1–4 進度與探究**：循序解鎖、鼓勵式 3 星評分、M1 自動吸附插槽、M2 `global_temp` + MCQ、M3 菱形 + 先預測後模擬、M4 `Earth Rescue` 3 步探究彈窗，以及過關 `Stay & Explore`。
9. **沙盒功能、預設連動與課堂工具**：17 項因素、3 個預設情境自動執行 `propagateLive()`（`QA #8` 回歸測試）、`.json` 儲存／載入／匯入、Report Card 獨立頁面與 PNG 匯出（含中文姓名保護）、Teacher Console（PIN `Blmcsswcw`、示範全解鎖、清除本機進度）。
10. **雙語切換與工作區安全**：全站 **`EN / 中文`** 順暢切換；`node tests/run-tests.mjs`（19/19）與 `node scripts/safety-check.mjs`（6/6）皆以 exit `0` 通過。

### 教師自訂指南
- **快速修改 `index.html`**：在 `index.html` 中搜尋 `TEACHER EDITABLE SECTION`（或編輯 `src/data.js` 後執行 `node scripts/build.mjs`）。
- **新增因素**：在 `FACTORS` 中加入包含唯一 `id`、`name: { en, zh }`、`shortName: { en, zh }`、`category`、`baseline: 50` 與 `icon` 的新物件（並同步更新 `FACTOR_NAMES.md` 與 `src/config/assetsConfig.js`）。
- **新增因果規則**：在 `CAUSAL_RULES` 附加 `{ id, from, to, sign, weight, scope, hintWrongDir, hintWrongSign, explanation }`（權重保持於 `0.3` 至 `0.6` 且避免產生循環），然後開啟瀏覽器 DevTools Console 執行 `runSelfTest()` 確認一致性。
- **新增／編輯任務**：在 `MISSIONS` 中新增或修改項目，指定 `allowedFactors`、`requiredEdges`、`ghostSlots`（選填）、`quiz` / `predictionChallenge` 與 `scienceFact`。
