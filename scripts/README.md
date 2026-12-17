# scripts/

終端小工具集合。每支腳本都設計成可以不 clone、直接從 GitHub raw 一行執行：

```bash
bash <(curl -s https://raw.githubusercontent.com/benben6515/learning-records/main/scripts/<腳本名>.sh)
```

後面直接接參數即可：`bash <(curl -s <URL>) "Tokyo"`。

## 一覽

| 腳本 | 用途 | 相依 |
| --- | --- | --- |
| `weather.sh` | 終端天氣儀表板（wttr.in） | `curl`、`jq`、`python3` |
| `ai-usage.sh` | AI / API 額度儀表板（剩量 HP 條） | `curl`、`jq` |
| `qr-code.sh` | 文字 / 網址轉成終端 QR code | `qrencode` |
| `google-ai-training-optout.sh` | 互動式精靈：退出 Google AI 訓練設定 | 無（需可互動的終端機） |
| `api.sh` | Postman 式的 curl 包裝 | ⚠️ 需本機檔案，見下方說明 |

相依套件用 Homebrew 補齊：`brew install jq qrencode`。

## weather.sh — 天氣儀表板

```bash
bash <(curl -s https://raw.githubusercontent.com/benben6515/learning-records/main/scripts/weather.sh)          # 桃園（預設）
bash <(curl -s https://raw.githubusercontent.com/benben6515/learning-records/main/scripts/weather.sh) "Tokyo" # 指定地點
bash <(curl -s https://raw.githubusercontent.com/benben6515/learning-records/main/scripts/weather.sh) --oneline
```

選項：

- `weather [location]` — 完整儀表板（預設地點：Taoyuan）
- `--oneline` — 單行摘要（適合 status bar、herdr pane）
- `--loop [分鐘]` — 自動刷新畫面（預設 30 分鐘）
- `--no-cache` — 略過 10 分鐘的檔案快取
- `--color=auto|always|never` — 顏色（也吃 `NO_COLOR` / `TERM=dumb`）

常用的話加個 alias：

```bash
alias weather='bash <(curl -s https://raw.githubusercontent.com/benben6515/learning-records/main/scripts/weather.sh)'
```

## ai-usage.sh — AI / API 額度

```bash
bash <(curl -s https://raw.githubusercontent.com/benben6515/learning-records/main/scripts/ai-usage.sh)
bash <(curl -s https://raw.githubusercontent.com/benben6515/learning-records/main/scripts/ai-usage.sh) --oneline
```

選項：`--oneline`（單行摘要）、`--loop [分鐘]`（預設 5 分鐘）、`--color=`。
資料來源：`https://api.benben.me/usage`，可用環境變數 `AI_USAGE_URL` 覆蓋 endpoint。

## qr-code.sh — 終端 QR code

```bash
bash <(curl -s https://raw.githubusercontent.com/benben6515/learning-records/main/scripts/qr-code.sh) "https://example.com"
```

## google-ai-training-optout.sh — 退出 Google AI 訓練

互動式精靈，一步一步帶你在瀏覽器把 Gemini 對話與 Google 搜尋記錄退出 AI 訓練。
需要在真的終端機裡跑（會問 y/N、等你操作完按 Enter）：

```bash
bash <(curl -s https://raw.githubusercontent.com/benben6515/learning-records/main/scripts/google-ai-training-optout.sh)
```

設定是每個 Google 帳號分開的；中途 Ctrl-C 隨時可停，之後重跑即可。

## api.sh — API 測試工具

⚠️ 這支**不適合** `bash <(curl ...)`：它會讀自己目錄下的 `env.sh`（BASE_URL 設定）與 `.token`（JWT），process substitution 的路徑旁邊沒有這些檔案。請 clone 或整包下載後在本機跑：

```bash
git clone https://github.com/benben6515/learning-records.git
./learning-records/scripts/api.sh -m GET -e /users
```

JWT 存在 `scripts/.token`（已 gitignore），或用環境變數 `TOKEN` 帶入；BASE_URL 可用環境變數覆蓋。常用參數：

```bash
./api.sh -m GET    -e /machine/opcuaSwitch
./api.sh -m POST   -e /users -d '{"name":"John"}'
./api.sh -m PUT    -e /users/1 -d '{"name":"John Updated"}' -i   # -i 顯示 response headers
./api.sh -m DELETE -e /users/1
./api.sh -v ...                                                  # verbose
```
