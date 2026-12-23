# Linux Beginner Guide（cheat-sheet）

> 每天會碰的指令，一頁掃完。想懂「為什麼」請看同目錄的 `linux-tutorial.md`。

---

## 導航

| 指令 | 功能 |
|------|------|
| `pwd` | 我現在在哪（print working directory） |
| `cd ~` | 回家目錄（打 `cd` 一樣） |
| `cd ..` | 上一層 |
| `cd -` | 回上一個待過的目錄（來回切換） |
| `ls` | 列出檔案 |
| `ls -l` | 詳細格式（權限、大小、時間） |
| `ls -a` | 含隱藏檔（`.` 開頭） |
| `ls -lah` | 詳細 + 隱藏 + 人類可讀大小（日常三件套） |
| `ls -lt` | 按時間排，最新在上 |
| `ls -lhS` | 按大小排，最大在上 |

---

## 檔案操作

| 指令 | 功能 |
|------|------|
| `touch new.txt` | 建立空檔 |
| `mkdir mydir` | 建目錄 |
| `mkdir -p a/b/c` | 一次建整層 |
| `cp src dst` | 複製 |
| `cp -r dir1 dir2` | 複製整個目錄 |
| `mv old new` | 改名（搬移同一件事） |
| `mv file /tmp/` | 搬去 /tmp |
| `rm file` | 刪除 |
| `rm -i file` | 刪之前問我（推薦手滑族） |
| `rm -r dir` | 刪目錄（含內容） |
| `rm -rf dir` | 不問、遞迴全刪（⚠️ Enter 前把路徑讀三遍） |
| `ln -s /real/path link` | 建符號連結（捷徑） |

---

## 看檔案內容

| 指令 | 功能 |
|------|------|
| `cat file` | 全部印出來 |
| `cat -n file` | 加行號 |
| `less bigfile` | 分頁看（`q` 離開、`/關鍵字` 搜尋、`空格` 翻頁） |
| `head file` | 看前 10 行 |
| `head -n 50 file` | 前 50 行 |
| `tail file` | 看後 10 行 |
| `tail -f app.log` | 即時盯著 log 長出來的行（follow） |
| `wc -l file` | 數有幾行 |
| `diff -u a.txt b.txt` | 比較兩個檔案的差異 |

---

## 找東西

| 指令 | 功能 |
|------|------|
| `grep "error" app.log` | 檔案裡找字 |
| `grep -i "error" app.log` | 忽略大小寫 |
| `grep -rn "TODO" src/` | 整個目錄遞迴找 + 行號 |
| `grep -v "^#" config` | 反過來：**不含** `#` 開頭的行 |
| `grep -c "404" access.log` | 只數有幾行 |
| `find . -name "*.log"` | 依檔名找 |
| `find . -type f -name "*.py"` | 限定普通檔 |
| `find . -mtime -1` | 最近 24 小時改過的 |
| `which python3` | 指令裝在哪 |
| `type cd` | 揭穿指令的真身（alias？內建？） |

---

## 管線與重導向（shell 的超能力）

| 寫法 | 功能 |
|------|------|
| `cmd1 \| cmd2` | cmd1 的輸出餵給 cmd2 當輸入 |
| `ls > list.txt` | 輸出寫入檔案（覆蓋） |
| `echo done >> log.txt` | 輸出附加到檔尾 |
| `cmd < input.txt` | 檔案內容當輸入 |
| `cmd 2> err.log` | 只把錯誤訊息寫入檔案 |
| `cmd > out.log 2>&1` | 輸出和錯誤都寫同一個檔（順序不能反） |
| `cmd \| tee log.txt` | 螢幕照看，同時存一份 |

**經典組合**：

```bash
ls -lh | sort -k5 -h      # 檔案按大小排
ps aux | grep nginx        # 找行程
history | grep ssh         # 查以前打過的指令
```

---

## 系統資訊

| 指令 | 功能 |
|------|------|
| `df -h` | 磁碟還剩多少（disk free） |
| `du -sh mydir` | 這個目錄多大（disk usage） |
| `du -sh *` | 這層每個東西各多大 |
| `du -h -d 2 ~` | 家目錄往下看兩層 |
| `uname -a` | 系統與核心版本 |
| `uptime` | 開機多久 + 負載 |
| `top` | 即時資源監控（`q` 離開） |
| `free -h` | 記憶體（Linux；macOS 用 `vm_stat`） |

---

## 行程管理

| 指令 | 功能 |
|------|------|
| `ps aux` | 全部行程快照 |
| `ps aux \| grep nginx` | 找特定行程 |
| `kill <pid>` | 禮貌請求行程結束（SIGTERM） |
| `kill -9 <pid>` | 強制殺（核心直接拔，最後手段） |
| `pkill node` | 按名字殺 |
| `Ctrl + C` | 中斷前景行程（SIGINT） |
| `Ctrl + Z` | 暫停前景行程 |
| `bg` / `fg` | 丟背景繼續 / 拉回前景 |
| `jobs` | 看背景工作清單 |

---

## 權限入門

| 指令 | 功能 |
|------|------|
| `ls -l` | 欄位一：`-rw-r--r--` 就是權限 |
| `chmod +x script.sh` | 加上可執行 |
| `chmod 644 file` | 標準檔案權限 |
| `chmod 755 dir` | 標準目錄權限 |
| `chown user:group file` | 改擁有者（常需 sudo） |
| `sudo <cmd>` | 以 root 身份跑一條 |
| `sudo !!` | 忘了 sudo？用 root 重跑上一條 |

數字怎麼來：`r`=4、`w`=2、`x`=1，三組人（自己/群組/其他人）各加總。
`644` = `rw-` `r--` `r--` = 6+4+4。

---

## 打包與壓縮

| 指令 | 功能 |
|------|------|
| `tar -czf out.tar.gz dir/` | 打包 + gzip 壓縮（czf = create/gzip/file） |
| `tar -xzf out.tar.gz` | 解開 |
| `tar -tzf out.tar.gz` | 只看內容不解（先驗貨） |
| `tar -xzf out.tar.gz -C /tmp` | 解到指定目錄 |
| `zip -r out.zip dir/` | zip 壓縮 |
| `unzip out.zip -d dest/` | 解壓到指定目錄 |
| `gzip file` | 原地壓成 file.gz（原檔消失） |
| `gunzip file.gz` | 解回來 |

---

## 求助（最重要的兩行）

| 指令 | 功能 |
|------|------|
| `man <cmd>` | 官方手冊（`q` 離開、`/關鍵字` 搜尋） |
| `<cmd> --help` | 快速摘要版 |
| `man -k copy` | 忘了指令名？按關鍵字搜手冊 |
| `tldr <cmd>` | 社群寫的常用例大全（要另裝） |

---

## 快捷鍵（省力核心）

| 按鍵 | 功能 |
|------|------|
| `Tab` | 自動補全（檔名、指令名） |
| `Tab Tab` | 補全候選列出來 |
| `↑` / `↓` | 上一條 / 下一條歷史指令 |
| `Ctrl + R` | 搜歷史指令（打關鍵字，再按往上找） |
| `Ctrl + C` | 取消目前這一行 / 中斷行程 |
| `Ctrl + L` | 清畫面（= `clear`） |
| `Ctrl + A` / `Ctrl + E` | 跳行首 / 行尾 |
| `Ctrl + W` | 刪掉前一個單字 |
| `Ctrl + U` | 刪掉整行 |
