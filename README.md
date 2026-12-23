# Climate Detective Adventure(氣候小偵探大冒險)

這是一款專為**香港中一學生（Hong Kong Secondary 1，12–13 歲）**設計的互動式離線優先（Offline-First）系統建模網頁應用程式，讓學生透過 4 個引導關卡與沙盒模式探索氣候變化的因果關係。設計靈感來自 [SageModeler](https://sagemodeler.concord.org) 與香港教育局（HK EDB）Socio-Scientific Issues(社會性科學議題，SSI) 框架。

- **預設介面語言**：English(英文，`en`)，頁首提供統一的 **`EN / 中文`** 切換按鈕。
- **目標裝置**：Tablet-first(平板電腦優先，支援 iPad `1024×768`／`1180×820` 橫向與直向響應式觸控，Pointer Events + Tap-to-Connect，字體 `>= 16px`，觸控熱區 `>= 44px`) 及 Desktop(桌面電腦)。
- **零依賴與離線就緒**：單一 `index.html`（搭配同層 `assets/` 圖檔資料夾即可 100% 離線使用，零外部 CDN 或後端伺服器）。

---

## 課堂與教師功能

1. **學生學習成績表（PNG 匯出）**：學生完成 **Stage 4** 後會自動跳轉至成績表；亦可隨時點選工作區頂部列 **`Stage 4` 右邊的 `Report Card / 成績表`**、首頁「`Report Card / 成績表`」或獎盃彈窗開啟。填寫班別、學號、姓名後一鍵離線產生 `1200×840` PNG 成績表（含 4 關分數、星等、提示次數、錯誤次數、Stage 4 科學探究紀錄與離線防偽碼 `Verify ID`），支援 iPad 長按儲存相片與上載 Google Classroom / Teams。
2. **離線卡通遊戲音效（`CS.Sound` + `assets/sounds/*.mp3`）**：內建 14 種卡通木琴／氣泡／紙牌刷聲 Web Audio 特效音與升級版過關慶祝樂曲（由各部 iPad 實體音量／靜音鍵控制）；若想換成 Pixabay 等處下載的真實 MP3，只需放進 [assets/sounds/](file:///c:/Projects/climate-change-simulator/assets/sounds/README.txt)（免改程式碼，自動優先載入，100% 離線）。
3. **教師課堂控制台**：點選首頁右上「畢業帽」圖示，或**長按 Logo 1.2 秒**並輸入教師 PIN 碼（預設 **`Blmcsswcw`**），即可：
   - 開關 **示範全解鎖（Unlock All 4 Stages）** 供課堂講解而不影響學生分數；
   - 開關 **課堂共用 iPad 模式**（每次開新分頁自動重現 Field Guide 教學）；
   - 快速檢視與匯出學生成績表；
   - **兩步確認重置全部學生進度**（清除分數、星等、沙盒存檔與姓名，方便下一節課堂交接）。

---

## 架構與關鍵文件

| 檔案／目錄 | 用途 |
| :--- | :--- |
| [AGENT.md](file:///c:/Projects/climate-change-simulator/AGENT.md) | AI Agent(人工智慧代理) 操作手冊、Harness(框架) 安全防護規則與工程不變量 |
| [DESIGN.md](file:///c:/Projects/climate-change-simulator/DESIGN.md) | 完整的教學設計、數學模型、資料結構（`FACTORS`、`CAUSAL_RULES`、`MISSIONS`）、UI 與測試規格書 |
| [PROGRESS.md](file:///c:/Projects/climate-change-simulator/PROGRESS.md) | 階段追蹤表（Phase 0–8）與所有迭代交接紀錄 |
| [assets/](file:///c:/Projects/climate-change-simulator/assets) | 離線 UI、北極熊 Pip、17 張因素圖示、4 張任務縮圖與 4 區背景圖（**發佈時須與 `index.html` 一併放置**） |
| [tasks/](file:///c:/Projects/climate-change-simulator/tasks) | 逐步執行藍圖（`phase-01` 至 `phase-08`） |
| [docs/](file:///c:/Projects/climate-change-simulator/docs) | 唯讀的 HK EDB 參考工作紙、簡報與概念圖 |
| [scripts/safety-check.mjs](file:///c:/Projects/climate-change-simulator/scripts/safety-check.mjs) | 自動化守護腳本（工作區邊界、`docs/` 完整性、離線合規與 17 條 `CAUSAL_RULES` 驗證） |

---

## 快速指令

請在專案根目錄（`c:\Projects\climate-change-simulator`）執行所有指令：

```powershell
# 1. 將 src/ 打包為獨立離線的 index.html
node scripts/build.mjs

# 2. 執行自動化單元測試與因果自我檢測（17 項測試，含 72 項 SelfTest）
node tests/run-tests.mjs

# 3. 驗證框架安全性、離線合規性與因果規則完整性
node scripts/safety-check.mjs
```

---

## 給教師的指引（自訂因素、任務與教師 PIN）

1. **在原始碼中修改**：編輯 `src/data.js`（包含 `TEACHER_PIN`、`FACTORS`、`CAUSAL_RULES`、`MISSIONS`），然後執行 `node scripts/build.mjs` 重新產生 `index.html`。
2. **直接在 `index.html` 中修改**：用純文字編輯器開啟 `index.html`，搜尋 `TEACHER EDITABLE SECTION` 即可直接調整 `TEACHER_PIN`、因素、規則或任務。詳細步驟請參閱 [DESIGN.md](file:///c:/Projects/climate-change-simulator/DESIGN.md) 第 8 節。
