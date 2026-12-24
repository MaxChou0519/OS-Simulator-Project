# OS 創意作業系統互動模擬器

> 🔗 **GitHub Pages：<https://你的GitHub帳號.github.io/OS-Simulator-Project/>**
> （上線後請把網址換成你自己的）

作業系統彈性學習專題。本專案用純 HTML / CSS / JavaScript 實作三個互動式模擬器，不需要安裝任何套件，打開網頁就能操作：

| 任務 | 主題 | 入口 |
|---|---|---|
| Task 1 | CPU Scheduling（CPU 排程） | [`task1/index.html`](task1/index.html) |
| Task 2 | Process Synchronization（程序同步） | [`task2/index.html`](task2/index.html) |
| Task 3 | Page Replacement（頁面置換） | [`task3/index.html`](task3/index.html) |

---

## 1. 專案結構

```
OS-Simulator-Project/
├── README.md
├── index.html            首頁（三個模擬器入口）
├── assets/common.css     共用樣式
├── task1/                CPU 排程
│   ├── index.html
│   ├── scheduler.js      演算法（FCFS / SJF / RR）
│   ├── app.js            介面與動畫
│   └── style.css
├── task2/                程序同步
│   ├── index.html
│   ├── sync.js           模擬引擎（無鎖 / Mutex）
│   ├── app.js
│   └── style.css
└── task3/                頁面置換
    ├── index.html
    ├── paging.js         演算法（FIFO / LRU / Clock / OPT）
    ├── app.js
    └── style.css
```

演算法邏輯（`scheduler.js`、`sync.js`、`paging.js`）和畫面程式（`app.js`）分開寫，演算法檔案也可以直接用 Node.js 載入測試。

---

## 2. 已實作功能

### Task 1｜CPU Scheduling
- [x] 自訂每個程序的 Arrival Time、Burst Time（可新增、刪除，最多 10 個）
- [x] 支援 **FCFS**、**SJF（非搶先）**、**RR**
- [x] RR 可調整 Time Quantum
- [x] 顯示 **Gantt Chart**（包含 CPU 閒置區段）
- [x] 計算每個程序的 Completion、Turnaround、Waiting Time，以及平均值
- [x] 輸入檢查（非整數、負數、Burst 為 0 會顯示錯誤訊息）

### Task 2｜Process Synchronization
- [x] 2 或 3 個 Thread 共用一個 `counter`
- [x] 手動點選要由哪個 Thread 執行下一個指令（LOAD／ADD／STORE）
- [x] 即時顯示共享變數 `counter` 和每個 Thread 的暫存器 `reg`
- [x] **無鎖模式**與 **Mutex 模式**（Mutex 模式多了 LOCK／UNLOCK）
- [x] 可自訂 counter 初值，結束時自動比對「預期值」與「實際值」

### Task 3｜Page Replacement
- [x] 自訂 Reference String 和 Frame 數量（1～10）
- [x] 支援 **FIFO**、**LRU**
- [x] 用表格呈現每次存取後所有 Frame 的內容
- [x] 顯示 Page Hit、Page Fault 次數和 Hit Ratio

---

## 3. 操作方式

**Task 1**
1. 在表格中輸入程序，或按「範例 1／範例 2／隨機產生」。
2. 選擇演算法（選 RR 時會出現 Time Quantum 欄位），按「執行排程」。
3. 用播放器（▶ 播放、◀、▶|、拖曳時間軸）逐步觀察 Gantt Chart、CPU 與 Ready Queue。
4. 按「比較三種演算法」可以用同一組輸入比較 FCFS、SJF、RR。

**Task 2**
1. 選擇無鎖或 Mutex 模式、Thread 數量和 counter 初值。
2. 點各 Thread 卡片下方的按鈕，自己決定執行順序。
3. 也可以按「示範：重現 Lost Update」或「示範：同樣順序加上 Mutex」自動播放。
4. 下方的執行紀錄會列出每一步的指令、counter 與各 Thread 暫存器的值。

**Task 3**
1. 輸入 Reference String（逗號或空白分隔）和 Frame 數量，選擇演算法，按「執行模擬」。
2. 用播放器逐步觀察，上方訊息會說明這一步為什麼 Hit、為什麼換掉某個頁面。
3. 按「比較所有演算法」可以看到各演算法的 Fault 次數，以及 Frame 數 1～N 的變化表。

---

## 4. 創意設計

設計重點是「讓使用者看懂為什麼」，而不只是顯示結果。

**Task 1**
- **逐步播放 Gantt Chart**：時間軸上有紅色游標，可以播放、暫停、單步前進或後退，也能調整速度。
- **Ready Queue 動態顯示**：每個時間點都顯示 CPU 正在執行誰（以及剩餘時間）、Ready Queue 的順序和已完成的程序。
- **事件說明**：每次派工都用一句話說明原因，例如「就緒程序中 P2 的 Burst Time 最短」、「時間片用完，排回佇列尾端」。
- **一鍵比較**：同一組輸入並排顯示三種演算法的 Gantt Chart 和平均等待時間長條圖，並標示最佳演算法 🏆。

**Task 2**
- **指令清單與程式計數器**：每個 Thread 卡片列出自己的指令，▶ 標示下一個要執行的指令，已執行的會劃掉。
- **鎖持有者與等待佇列**：Mutex 模式下顯示 🔒 由誰持有。Thread 嘗試 LOCK 失敗時，卡片變橘色並進入等待佇列。UNLOCK 時會自動把鎖交給等待中的 Thread。
- **Lost Update 自動偵測**：每次 LOAD 時記錄 counter 的版本，STORE 時如果版本已被別人改過，就在紀錄中用紅色標出「誰覆蓋了誰」。
- **自動示範**：一鍵重現 Lost Update，再用同樣的點擊順序在 Mutex 模式下執行，直接對照兩者的差別。

**Task 3**
- **額外演算法**：除了 FIFO、LRU，另外實作 **Clock（Second Chance）** 和 **OPT（理論最佳）** 作為比較基準。Clock 模式會顯示每個 Frame 的 reference bit 和指針位置。
- **置換原因提示**：每一步都說明換出哪個頁面以及原因，例如「頁面 2 最久沒被使用（上次在第 2 次存取）」。
- **逐步播放**：可以一步一步看 Frame 的變化，本次 Fault 的格子是紅色，Hit 的格子是綠色，表格底部列出被換出的頁面。
- **Belady 異常觀察**：比較表會列出 Frame 數 1～N 的 Fault 次數。若 Frame 變多、Fault 反而增加，會用紅色標示並說明。

---

## 5. 測試紀錄

以下測試都在網頁上實際操作過，也把演算法檔案載入 Node.js 驗證過。

### Task 1｜CPU Scheduling

**測試 1：課本經典（範例 1）**　P1(0, 8)、P2(1, 4)、P3(2, 9)、P4(3, 5)

| 演算法 | 預期 Gantt Chart | 預期各程序 Waiting | 預期平均 WT | 實際結果 |
|---|---|---|---|---|
| FCFS | P1 0–8, P2 8–12, P3 12–21, P4 21–26 | 0, 7, 10, 18 | 8.75 | 8.75 ✅ |
| SJF | P1 0–8, P2 8–12, P4 12–17, P3 17–26 | 0, 7, 15, 9 | 7.75 | 7.75 ✅ |
| RR (q=4) | P1 0–4, P2 4–8, P3 8–12, P4 12–16, P1 16–20, P3 20–24, P4 24–25, P3 25–26 | 12, 3, 15, 17 | 11.75 | 11.75 ✅ |

結論：這組輸入中 SJF 的平均等待時間最短；RR 因為長工作被切成很多段，平均等待時間最長。

**測試 2：含 CPU 閒置（範例 2）**　P1(0, 5)、P2(1, 3)、P3(2, 1)、P4(10, 2)

| 演算法 | 預期 Gantt Chart | 預期平均 WT | 實際結果 |
|---|---|---|---|
| FCFS | P1 0–5, P2 5–8, P3 8–9, **idle 9–10**, P4 10–12 | 2.5 | 2.5 ✅ |
| SJF | P1 0–5, P3 5–6, P2 6–9, **idle 9–10**, P4 10–12 | 2.0 | 2.0 ✅ |
| RR (q=2) | P1 0–2, P2 2–4, P3 4–5, P1 5–7, P2 7–8, P1 8–9, **idle 9–10**, P4 10–12 | 2.5 | 2.5 ✅ |

驗證重點：P4 在 t=10 才到達，Gantt Chart 正確顯示 t=9～10 的 CPU 閒置。

### Task 2｜Process Synchronization

| 測試 | 模式 | 參數 | 執行順序 | 預期結果 | 實際結果 |
|---|---|---|---|---|---|
| 1. 重現 Lost Update | 無鎖 | 2 Threads，初值 0 | T1 LOAD → T2 LOAD → T1 ADD → T1 STORE → T2 ADD → T2 STORE | counter = **1**（少一次更新） | 1 ✅，紀錄中標示 T2 覆蓋了 T1 的更新 |
| 2. 啟用 Mutex | Mutex | 2 Threads，初值 0 | 同樣的點擊順序：T1, T2, T1, T1, T1, T1, T2, T2, T2, T2 | T2 在 LOCK 被擋下，T1 UNLOCK 後才繼續；counter = **2** | 2 ✅ |
| 3. 無鎖但沒有交錯 | 無鎖 | 2 Threads，初值 0 | T1 完整執行完，T2 再執行 | counter = 2 | 2 ✅ |
| 4. 三個 Thread | Mutex | 3 Threads，初值 0 | 三個 Thread 依序搶鎖 | counter = 3 | 3 ✅ |

### Task 3｜Page Replacement

| 測試 | Reference String | Frame | 預期 Fault（FIFO / LRU） | 實際結果 |
|---|---|---|---|---|
| 1. FIFO 與 LRU 不同 | 1,2,3,1,4,2 | 3 | **4 / 5** | 4 / 5 ✅ |
| 2. 課本經典 | 7,0,1,2,0,3,0,4,2,3,0,3,2,1,2,0,1,7,0,1 | 3 | **15 / 12**（OPT 9） | 15 / 12（OPT 9）✅ |
| 3. Belady 異常 | 1,2,3,4,1,2,5,1,2,3,4,5 | 3 → 4 | FIFO：**9 → 10**（Frame 變多，Fault 反而增加） | 9 → 10 ✅ |

測試 1 的說明：第 4 次存取頁面 1 時兩者都 Hit，但 LRU 會把 1 更新為「最近使用」，所以第 5 次存取頁面 4 時，LRU 換掉頁面 2，FIFO 換掉頁面 1。第 6 次又存取頁面 2，因此 FIFO 命中、LRU 發生 Fault。

---

## 6. AI 使用說明

- **使用工具**：Claude（Anthropic）
- **用途**：
  - 解讀作業規格，規劃專案架構與三個模擬器的功能
  - 產生初版程式碼（HTML / CSS / JavaScript）與 README 架構
  - 協助設計測試案例（如 FIFO 與 LRU 結果不同的 Reference String）
- **自行修改與驗證**：
  - 所有測試案例都先手算預期結果，再到網頁上實際操作確認（見第 5 節）
  - <!-- TODO：請在這裡寫下你自己改了哪些地方，例如：調整了配色、修改了某個說明文字、修正了某個 bug、新增了某個功能 -->
  - <!-- TODO：寫下你驗證過程中發現的問題，以及怎麼解決 -->

---

## 7. 參考資料

- NITK OS Simulator（作業提供的參考網站，只參考功能設計，未複製程式碼）
- Silberschatz, Galvin, Gagne, *Operating System Concepts*：CPU Scheduling、Synchronization、Virtual Memory 章節（Task 3 測試 2 的 Reference String 取自本書範例）
- 本專案沒有使用任何外部函式庫或第三方程式碼
