# Linux Pro Tips（cheat-sheet）

> 進階組合技與黑帶寫法。macOS（BSD）與 Linux（GNU）有差異的地方會標註。
> 深入的歷史與原理在同目錄 `linux-tutorial.md`。

---

## 1. 管線組合技

```bash
# 排行榜萬用模板：出現次數 Top 10
awk '{print $1}' access.log | sort | uniq -c | sort -rn | head

# 找出吃掉一個目錄的元兇（人類可讀排序）
du -sh */ 2>/dev/null | sort -rh

# 中途存檔 + 畫面照看（tee = T 型分流器）
make 2>&1 | tee build.log | grep -E "error|warning"

# 兩個指令的輸出直接 diff（process substitution）
diff <(sort a.txt) <(sort b.txt)

# 並行下載：xargs 開 4 個行程
cat urls.txt | xargs -P 4 -n 1 curl -sO

# 只統計不重複 IP 的數量
cut -d' ' -f1 access.log | sort -u | wc -l
```

---

## 2. 重導向黑帶

| 寫法 | 意義 |
|------|------|
| `cmd > f 2>&1` | stdout 和 stderr 都進 f（**順序重要**：先指檔案，再讓 2 跟進） |
| `cmd &> f` | bash 的簡寫（同上） |
| `cmd > /dev/null 2>&1` | 全丟黑洞（只想看 exit code） |
| `cmd 2>/dev/null` | 只丟掉錯誤訊息（如 `find` 的 permission denied 轟炸） |
| `(cmd1; cmd2) > f` | 一組指令共用輸出檔 |
| `cat <<EOF > f` | heredoc：多行文字直接寫進檔案 |
| `cmd \| head -1` 之後管線會收 SIGPIPE | `head` 拿夠就關水龍頭 |

```bash
# heredoc 範例
cat <<EOF > config.yml
name: myapp
port: 3000
EOF

# 黑洞的正確用途：只要「成功/失敗」不要訊息
grep -q "ready" status.log && echo up || echo down
```

---

## 3. 檔案操作黑帶

```bash
# cp 的完整形態：遞迴 + 保留權限/時間/連結（備份必用）
cp -a src/ backup/

# rsync 比 cp 強在哪：斷點續傳、增量、可看進度
rsync -avh --progress src/ /mnt/backup/
rsync -avh --delete src/ host:dst/   # --delete 讓目的地同步刪除（想清楚再打）

# 硬連結做增量備份（相同檔案不佔雙倍空間）
cp -al day1 day2        # Linux；macOS 用 rsync --link-dest

# 找出沒有擁有者的孤兒檔案（使用者被刪掉後的殘骸）
find / -nouser -o -nogroup 2>/dev/null

# 安全替代 rm：先丟回收桶
brew install trash && alias rm='trash'   # 三思，會改變肌肉記憶
```

---

## 4. find / xargs 黑帶

```bash
# 時間：-mtime +7 = 7 天前；-7 = 7 天內；mmin 分鐘版
find /var/log -name "*.log" -mtime +30 -delete     # 清 30 天前的 log
find . -mmin -10 -type f                            # 最近 10 分鐘改過的檔

# 大小：+100M / -1k
find / -type f -size +500M 2>/dev/null              # 全機大檔案掃描

# 權限與擁有者
find . -type f -perm 777                            # 誰把權限開成 777
find . -type f ! -perm 644                          # 不是 644 的（! = 反選）

# 排除某目錄（-prune 是「跳過」不是「砍」）
find . -name node_modules -prune -o -name "*.ts" -print

# -exec 兩種收尾：\; 逐個跑；+ 攒批跑（快很多）
find . -name "*.tmp" -exec rm {} +
find . -name "*.conf" -exec grep -l "debug" {} +

# 含空格的檔名安全法：print0 配 xargs -0
find . -name "*.jpg" -print0 | xargs -0 -I{} cp {} /dest/

# 找比某檔新的（增量處理）
find . -newer reference.txt -type f
```

---

## 5. 文字處理一行流

```bash
# sed：就地替換（⚠️ BSD/macOS 要加 ''；GNU 不用）
sed -i '' 's/localhost/0.0.0.0/g' config.yml          # macOS
sed -i 's/localhost/0.0.0.0/g' config.yml              # Linux

# sed 多重表達式
sed -e 's/foo/bar/g' -e '/^#/d' file

# awk：欄位條件 + 統計
awk '$3 > 1000 {count++; total+=$3} END {print count, total}' data.txt
awk -F',' '{print $2}' data.csv                        # CSV 第二欄
awk 'NR>1' file                                        # 跳過標題行
awk '!seen[$0]++' file                                 # 去重（不用 sort，保留順序）

# 欄位組合拳
paste -d',' a.txt b.txt                                # 兩個檔案逐行合併
join -1 1 -2 2 users.csv orders.csv                    # SQL 式 join
comm -12 <(sort a.txt) <(sort b.txt)                   # 兩個清單的共同行（-23 = 只在 a 有）
column -t -s',' data.csv                               # CSV 對齊成人類可讀表格

# 修 Windows 斷行 / 加行號
tr -d '\r' < win.txt > unix.txt
nl -ba file                                            # 行號（比 cat -n 強，可控制編號邏輯）
```

---

## 6. 行程與訊號黑帶

| 寫法 | 意義 |
|------|------|
| `kill -l` | 列出全部訊號 |
| `kill -TERM <pid>` | 訊號用名字送（比數字可讀） |
| `kill -HUP <pid>` | 慣用法：請行程重讀設定檔（nginx 等） |
| `nohup cmd &` | 登出也活（不怕 SIGHUP；輸出進 nohup.out） |
| `disown -h %1` | 已跑的背景工作補買保險 |
| `pgrep -f myapp` | 只查 PID 不殺 |
| `pkill -9 -f myapp` | 按完整命令列強殺 |
| `watch -n 2 'df -h'` | 每 2 秒重跑（macOS 需 `brew install watch`） |

```bash
# 經典：殺掉佔住 port 的行程
kill -9 $(lsof -t -i :3000)

# 等待遠端行程結束
while pgrep -f myjob > /dev/null; do sleep 5; done
```

---

## 7. Shell 本身的黑帶

| 寫法 | 意義 |
|------|------|
| `mkdir -p src/{a,b,c}/tests` | brace expansion：一次開出 6 個目錄 |
| `cp file.txt{,.bak}` | 展開成 `cp file.txt file.txt.bak`（改檔前備份神器） |
| `mv file.{txt,md}` | 改副檔名 |
| `!!` | 上一條指令（配 sudo：`sudo !!`） |
| `!$` | 上一條的最後一個參數 |
| `^old^new` | 重跑上一條但替換 old→new（打錯字救星） |
| `Ctrl + X E` | 把目前這行丟進編輯器寫（長指令救星） |
| `command -v git` | 比 which 正確（找得到 alias/builtin） |
| `cmd1 \|\| cmd2` | cmd1 失敗才跑 cmd2 |
| `cmd1 && cmd2` | cmd1 成功才跑 cmd2 |

```bash
# 腳本開頭保命三行（一錯就停、用未定義變數就停、管線任一段失敗就停）
set -euo pipefail

# 腳本被 Ctrl-C 殺掉時先清理
trap 'rm -f /tmp/lock' EXIT
```

---

## 8. 網路黑帶

```bash
# curl：完整 API 測試
curl -sS -X POST localhost:3000/api \
  -H 'Content-Type: application/json' \
  -d '{"name":"x"}' | jq .

# 失敗自動重試 + 逾時
curl --retry 3 --retry-delay 2 --max-time 10 -sO https://example.com/big.iso

# 量測各階段延遲（DNS/連線/TLS/首字節）
curl -s -o /dev/null -w '%{time_namelookup} %{time_connect} %{time_appconnect} %{time_total}\n' https://example.com

# SSH 通道：把遠端的 5432 借到本機
ssh -N -L 5432:localhost:5432 user@host     # 本機連 localhost:5432 = 遠端 DB

# rsync 只同步差異 + 保留可刪除權限
rsync -avh --progress --exclude '.git' src/ host:dst/

# 誰佔了 port（三種槍）
lsof -i :3000
lsof -t -i :3000        # 只吐 PID（配 kill -9 $(...)）
netstat -anv | grep LISTEN    # macOS；Linux 用 ss -tlnp
```

---

## 9. 磁碟急救

```bash
# 快速定位：哪層開始爆的
df -h; du -sh /* 2>/dev/null | sort -rh

# inode 爆了（df -h 明明有空間卻寫不進去 → 查 inode）
df -i
find /var -xdev -type f | cut -d/ -f1-4 | sort | uniq -c | sort -rn | head   # 小檔海嘯源頭

# 「檔案刪了空間沒回來」→ 有行程還開著它
lsof +L1                      # 列出已刪除但仍被開啟的檔案
# 解法：重啟那個行程（log 場景常用 truncate：> /var/log/big.log）

# 互動式挖空間怪獸
ncdu /                        # brew install ncdu / apt install ncdu；d 刪除、q 離開
```

---

## 10. macOS（BSD）vs Linux（GNU）差異速查

| 差異點 | Linux（GNU） | macOS（BSD） |
|--------|-------------|--------------|
| `sed -i` | `sed -i 's/a/b/' f` | `sed -i '' 's/a/b/' f`（空備份副檔名） |
| `grep -P` | 有（Perl 正規） | 沒有（用 `-E` 或 `brew install grep`） |
| `ls --color` | 有 | 用 `CLICOLOR_FORCE=1` |
| `date -d 'yesterday'` | 有 | 沒有（用 `date -v-1d`） |
| `watch` | 內建 | 需 brew install |
| `stat` | `stat -c '%y' f` | `stat -f '%Sm' f` |
| `head -c` / `tail -c` | `c`=bytes | 一樣（相容） |
| `xargs -r` | 空輸入不執行 | 沒有 `-r`（BSD 本來就不跑空輸入） |
| `readlink -f` | 有 | 舊版沒有（用 `realpath` 或 brew coreutils） |
| 一次裝齊 GNU | — | `brew install coreutils gnu-sed grep` |

---

## 附：一秒救命的組合速查

```bash
sudo !!                                  # sudo 重跑上一條
du -sh * | sort -rh | head               # 誰吃空間
lsof -i :3000                            # 誰佔 port
find . -name "todo" -not -path "*/node_modules/*"   # 找檔排除雜訊
grep -rn "FIXME" . --include="*.py"      # 找字限定副檔名
history | awk '{a[$2]++} END {for (i in a) print a[i], i}' | sort -rn | head   # 你的指令使用排行
```
