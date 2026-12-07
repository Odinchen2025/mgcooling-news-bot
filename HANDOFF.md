# 交接文件：MGCooling 產業情報站 v2 上線

> 給 Claude Code 執行。請從頭讀完再動手；遇到「需要人確認」的步驟，停下來問使用者。

## 1. 目標

把 `Odinchen2025/mgcooling-news-bot`（GitHub Pages：https://odinchen2025.github.io/mgcooling-news-bot/）從舊版「關鍵字 × 3 則連結清單」換成 v2「產業情報站」，並讓每日自動更新恢復運作。

使用對象：元鈦科技（MGCooling）的業務主管和老闆，多數人用手機看。

## 2. 現況（2026-12-07 確認）

- 網站資料停在 **2026-11-06**，自動排程已經一個月沒有產生 commit。最後一筆 commit 是 `40f8aef Auto-update: Daily AI Cooling News & JSON Data`。原因還沒查，可能是排程被 GitHub 停用，或是 workflow 一直失敗。
- 舊版架構：`daily_bot.py` 讀 `keywords.txt`，抓 Google News RSS，產生 `README.md`，再由 Jekyll（cayman 主題）把 README 當首頁。
- 舊版問題：雜訊多（B100 會抓到 Casio 手錶、H100 會抓到 2023 年的遊戲評測）、沒有排序、沒有來源、沒有標出重點。

## 3. v2 已完成的內容

v2 已在雲端工作區寫好並實際測試過：真的抓了 Google News 和證交所報價，也用 Playwright 截圖檢查桌機與手機版，console 沒有錯誤。改動有兩種交付形式，內容相同：

- `0001-v2.patch`：以 `40f8aef` 為基底的 `git format-patch`，包含刪除舊檔。**優先用這個。**
- `mgcooling-news-bot-v2.zip`：完整檔案，可直接覆蓋。

### 檔案變更

| 檔案 | 動作 | 說明 |
|---|---|---|
| `index.html` | 新增 | 單檔前端（純 HTML/CSS/JS，不需建置），讀取 `data/news.json` |
| `daily_bot.py` | 重寫 | 爬蟲：分類、去重、過濾、標籤、股價、選用的 AI 摘要 |
| `config.json` | 新增 | 取代 `keywords.txt`；分類、搜尋字串、排除字、標籤、個股都在這裡設定 |
| `data/news.json` | 新增 | 滾動資料庫（保留 30 天），已預先放入 12/07 的資料 |
| `README.md` | 改由程式產生 | 文字版日報，在 GitHub 上瀏覽用 |
| `.github/workflows/daily_scan.yml` | 改寫 | 每天跑兩次、checkout v5 / setup-python v6、Python 3.13（Ubuntu 26.04 沒有 3.9 和 3.12 的預編版本）、`concurrency`、`pull --rebase` |
| `.nojekyll` | 新增 | 關掉 Jekyll，讓 Pages 直接提供 `index.html` |
| `.gitignore` | 新增 | `__pycache__/` |
| `keywords.txt`、`news.json`（根目錄）、`_config.yml`、`assets/css/style.scss` | 刪除 | v2 不再使用 |

### 架構

```
GitHub Actions（cron，台北 06:30 每天、14:10 週一到週五）
  └─ python daily_bot.py
       ├─ Google News RSS（zh-TW）：config.json 每個 category 的每個 query，加上 when:<window>
       ├─ 證交所 MIS API：台股（.TW 上市 / .TWO 上櫃）
       ├─ Yahoo Finance chart API：美股
       ├─ （選用）Anthropic API：有 ANTHROPIC_API_KEY 才產生「今日重點」
       └─ 輸出 data/news.json + README.md，然後 commit 並 push
GitHub Pages（main 分支根目錄）
  └─ index.html 用 fetch 讀 data/news.json，在前端渲染
```

### data/news.json 結構

```jsonc
{
  "generated_at": "ISO8601 UTC",
  "new_count": 14,
  "summary": ["…"] | null,        // AI 摘要；沒有金鑰時為 null（不沿用舊摘要）
  "summary_at": "ISO" | null,
  "categories": [{"id","name","icon","priority"}],
  "tags": [{"name","icon"}],
  "stocks": [{"symbol","name","price","change_pct","currency","updated","stale"}],
  "items": [{"id","title","source","link","published","first_seen","category","query","tags":[]}]
}
```

### 重要邏輯

- **去重**：正規化後的標題取前 40 字當 key，另外和既有標題做 `SequenceMatcher`，相似度 > 0.82 就視為重複。跨分類、跨次執行都適用，先抓到的分類優先，所以 priority 分類要排在 config 前面。
- **過濾**：`exclude_keywords` 比對標題；`company` 分類另外有 `must_include`，標題必須含「元鈦 / MGCooling」。
- **保留期限**：一般新聞保留 `keep_days`（30 天）；`company` 分類不受期限限制，前端時間篩選也不會擋掉它。
- **股價失敗時**：沿用上次的資料，並標 `stale: true`，前端會把該格調淡。
- **「新」標記**：`first_seen` 和 `generated_at` 相差在 6 小時內，且新聞在 48 小時內發布。**第一次上線時每一則都會標「新」，這是正常的。**
- 前端的篩選狀態會寫進 URL hash（`#cat=competitors&h=72`），方便分享。

## 4. 執行步驟

### Step 1：取得 repo 並套用改動

```bash
git clone https://github.com/Odinchen2025/mgcooling-news-bot.git
cd mgcooling-news-bot
git log -1 --format=%h      # 預期是 40f8aef；如果不是，代表 bot 之後又有 commit，請看下方注意事項
git am /path/to/0001-v2.patch
```

如果 `git am` 衝突（通常是 README.md 或 news.json 被 bot 更新過），就用 zip 的版本覆蓋，並手動刪除舊檔：

```bash
git am --abort
unzip -o /path/to/mgcooling-news-bot-v2.zip -d .
git rm -q --ignore-unmatch keywords.txt news.json _config.yml assets/css/style.scss
git add -A && git commit -m "改版：MGCooling 產業情報站 v2"
```

### Step 2：在本機驗證

```bash
pip install -r requirements.txt
python daily_bot.py          # 大約 1 分鐘；預期輸出「✅ 新增 N 則」「💾 已輸出」
python -m http.server 8000   # 開 http://localhost:8000/ 檢查
```

檢查清單：
- [ ] 頁首顯示今天日期，而且沒有出現黃色的「資料已經 X 天沒有更新」提醒
- [ ] 個股色塊有出現（美股可能因為 Yahoo 429 而缺少，見第 5 節）
- [ ] 業務快報三欄都有內容
- [ ] 分類 chip、時間範圍、標籤、搜尋都能篩選
- [ ] 「複製今日重點」能複製文字
- [ ] 手機寬度（390px）版面沒有破

### Step 3：Push（⚠️ 需要使用者確認）

push 到 `main` 會直接改到公司對外的網站，**push 前請先問使用者**。

```bash
git push origin main
```

### Step 4：GitHub 設定（⚠️ 部分要使用者在網頁上操作）

1. **Pages**：Settings → Pages → Source 要設成「Deploy from a branch」→ `main` / `(root)`。現在應該已經是這樣，確認就好。
2. **Actions 寫入權限**：Settings → Actions → General → Workflow permissions 要設成「Read and write permissions」（workflow 檔裡也有宣告 `contents: write`）。
3. **排程是否啟用**：如果裝了 `gh` 並且已登入，可以這樣檢查：
   ```bash
   gh workflow list
   gh workflow enable daily_scan.yml     # 如果狀態是 disabled_inactivity 或 disabled_manually
   gh run list --workflow daily_scan.yml -L 5
   ```
   看最近幾次執行是 failure 還是根本沒有執行，再把原因回報給使用者。
4. **手動跑一次**：`gh workflow run daily_scan.yml`，或在 Actions 頁面按「Run workflow」。
5. （選用，⚠️ 要使用者自己做）**AI 摘要**：Settings → Secrets and variables → Actions → 新增 `ANTHROPIC_API_KEY`。模型可以用 repo variable 或 env `ANTHROPIC_MODEL` 覆蓋，預設是 `claude-haiku-5-5`。**不要替使用者輸入或保存金鑰。**

### Step 5：上線驗收

- [ ] Actions 執行成功，而且 bot 有產生新的 commit（`Auto-update: YYYY-MM-DD HH:MM`）
- [ ] 大約 1–2 分鐘後打開 https://odinchen2025.github.io/mgcooling-news-bot/ ，看到的是新版頁面，不是舊的 Jekyll 版（如果還是舊版，強制重新整理，或確認 `.nojekyll` 有在 repo 裡）
- [ ] `data/news.json` 的 `generated_at` 是剛剛的時間

## 5. 已知問題與注意事項

| 問題 | 說明 / 處理 |
|---|---|
| Yahoo Finance 回 429 | 共用 IP 常被擋。程式會重試 query2 → query1 → query2，失敗就沿用舊資料並標 stale。Actions runner 通常成功率較高。如果長期失敗，可以考慮改用其他美股報價來源，或直接把美股從 config 拿掉。 |
| 證交所 MIS 偶爾斷線 | 有 4 次重試和退避。注意：**加了自訂 User-Agent 反而會被 reset**，所以台股請求刻意不帶 UA，不要「修正」這一點。 |
| Google News 偶爾回 503 | 每個 query 重試 3 次，每次請求之間間隔 0.6 秒。 |
| 元鈦（7892）是興櫃股 | MIS 抓不到，所以沒有放進個股；如果要加，需要另外找資料來源。 |
| 排程在沒有活動後被停用 | GitHub 對公開 repo 有 60 天沒有活動就會停用排程的規則。如果再發生，可以考慮加 keepalive action，或請使用者定期確認。前端在資料超過 30 小時沒更新時會顯示提醒。 |
| Google News 連結很長 | 是 `news.google.com/rss/articles/...` 轉址連結，屬正常現象。 |
| 第一次上線全部標「新」 | 正常，第二次執行之後就只有新增的新聞會標。 |
| config 搜尋字串 | 支援 Google News 語法：`OR`、`"完整詞"`、`-排除詞`。調整後建議在本機跑一次，確認沒有引進雜訊。 |

## 6. 不要做的事

- 不要把 `index.html` 改成需要建置的框架（React 等）；單檔的設計是為了讓非工程人員也能維護。
- 不要沿用舊的 AI 摘要（舊摘要會被當成今天的重點），沒有摘要時就隱藏該區塊。
- 不要移除「紅漲綠跌」：這是台灣使用者的慣例。
- 不要在 commit、README 或程式碼裡放任何金鑰。

## 7. 後續可做（未排程，等使用者決定）

- 每天早上把「今日重點」推播到 LINE（Messaging API；LINE Notify 已停止服務）、Slack 或 Email。
- 加入「薪資 / 人才市場」分類（使用者原本提到「科學薪資」，目前理解為「科技資訊」，尚待確認）。
- 每週自動產生週報。
- 客戶與競爭者名單交給業務自己維護（例如改成讀 Google Sheet）。
