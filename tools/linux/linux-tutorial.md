# Linux 指令深入教學：全名、歷史與進階用法

> 前提：基本操作已會。這份筆記補兩件事——每個指令的**全名與歷史脈絡**，加上**中階用法與通用慣例**。
> 目標：靠理解記住，而不是背。

---

## 目錄

1. [為什麼指令都這麼短？](#1-為什麼指令都這麼短)
2. [Unix 五分鐘簡史](#2-unix-五分鐘簡史)
3. [讓你不用死記的三個慣例](#3-讓你不用死記的三個慣例)
4. [殼層族譜（Shell family tree）](#4-殼層族譜)
5. [指令深入解析](#5-指令深入解析)
   - [檔案與目錄](#檔案與目錄) · [看內容](#看內容) · [搜尋與過濾](#搜尋與過濾) · [文字處理](#文字處理)
   - [行程與訊號](#行程與訊號) · [磁碟](#磁碟) · [權限](#權限) · [打包壓縮](#打包壓縮) · [網路](#網路) · [雜項](#雜項)
6. [歷史冷知識彙整](#6-歷史冷知識彙整)
7. [延伸資源](#7-延伸資源)

---

## 1. 為什麼指令都這麼短？

1970 年代早期的 Unix 使用者，面對的不是螢幕，而是**電傳打字機（teletype）**——
一台像打字機的機器，透過電話線連到電腦。你的每一個字元都會被**實體印在紙上**。

- 機器型號如 ASR-33，速度約 110 baud ≈ **每秒 10 個字元**。
- 打 `directory` 五個字要等半秒以上才印完，紙也浪費。
- 所以指令被縮到極限：`ls`（2 字）、`cp`、`mv`、`df`、`du`——**縮寫不是炫技，是硬體逼的**。

你也順便得到幾個至今還在的名字：

| 詞 | 全名 | 來由 |
|---|---|---|
| `tty` | **t**ele**t**ype（電傳打字機） | 終端機的通稱，裝置檔 `/dev/ttys001` 由此而來 |
| `console` | 控制台 | 最早直連主機的那台打字機，後來指系統主終端 |
| `nohup` | **no** **h**ang**up** | hangup = 掛斷電話。撥接上 Unix 的年代，電話一掛斷（SIGHUP）程式就死；`nohup` 讓程式免疫 |

> 這就是「不背」的第一課：**很多指令名的怪，都怪在打字機時代。**

---

## 2. Unix 五分鐘簡史

```
1964  Multics（MIT/Bell Labs/GE 合作案：龐大的分時系統）
1969  Bell Labs 退出 Multics → Ken Thompson 在 PDP-7 上寫出 Unix（原本叫「太空旅行」遊戲的開發環境）
1970  Brian Kernighan 玩笑取名 Unics（UNiplexed Information and Computing Service），
      對龐然大物 Multics（MULTiplexed...）反諷 → 後來拼成 Unix
1971  第一版 Unix + 第一版手冊（Thompson & Ritchie 印在紙上，man page 的起源）
1973  用 C 語言重寫（第四版）→ 可攜性，Unix 開始移植到不同機器
1974  CACM 論文發表 → 學術界瘋狂索取原始碼
1977+ Berkeley 版本 BSD（Bill Joy）與 AT&T 版本 System V 分頭發展 ← 現代 flag 差異的根源
1983  Richard Stallman 宣布 GNU 計畫（GNU's Not Unix）
1988  POSIX 標準出現：試圖統一 BSD 和 System V 的行為
1991  Linus Torvalds 發布 Linux 核心（原想叫 Freax，FTP 站管理員 Ari Lemmke 把目錄命名為 linux）
1997+ macOS 血統：NeXTSTEP → Darwin，核心是 Mach + BSD，使用者工具多半是 BSD 版
```

**這段歷史直接解釋了你的日常**：

- 為什麼 macOS 的 `sed -i` 和 Linux 的 `sed -i` 不一樣？→ macOS 是 **BSD 血統**，Linux 工具鏈是 **GNU 版**。
- 為什麼有些說法叫 `ps aux`、有些叫 `ps -ef`？→ 前者是 BSD 風格，後者是 System V 風格。
- 為什麼 POSIX 存在？→ 兩大派系打架太久了，大家都受夠了。

### 你機器上的血統速查

| 平台 | 核心與工具 | 心智標籤 |
|---|---|---|
| Ubuntu/Debian/RHEL | Linux 核心 + GNU 工具 | GNU |
| macOS | XNU 核心（Mach+BSD）+ BSD 工具 | BSD |
| Alpine/嵌入式 | Linux 核心 + BusyBox | 極簡合體版 |

---

## 3. 讓你不用死記的三個慣例

### 3.1 Flag 慣例表（絕大多數指令共用）

記住「意義→flag」的方向，而不是「指令→flag」：

| Flag | 慣用意義 | 例子 |
|---|---|---|
| `-h` | **h**uman-readable 人類可讀 | `df -h`、`du -h`、`free -h` |
| `-a` | **a**ll 全部 | `ls -a`、`du -a`、`ps aux` |
| `-r` / `-R` | **r**ecursive 遞迴 | `cp -r`、`rm -r`、`grep -r`、`ls -R` |
| `-f` | **f**orce 強制（不問、不因錯誤中止） | `rm -f`、`mv -f` |
| `-v` | **v**erbose 囉唆模式（多講話） | `tar -v`、`curl -v`、`rsync -v` |
| `-q` | **q**uiet 安靜模式（少講話） | `grep -q`、`apt -q` |
| `-o` | **o**utput 輸出到哪 | `gcc -o app`、`curl -o file` |
| `-i` | **i**nteractive 動手前先問 | `cp -i`、`rm -i` |
| `-n` | **n**umber 加行號／數字 | `cat -n`、`grep -n`、`head -n 20` |
| `-u` | **u**pdate 只更新較新的 | `cp -u`、`mv -u`、`rsync -u` |

**衝突警示**（例外才是要「背」的部分，因為慣例在這裡失效）：

| Flag | 大部分指令 | 少數叛逆者 |
|---|---|---|
| `-v` | verbose | `grep -v` = **invert**（反選不匹配的行！）；`-V` 通常才是 version |
| `-r` | recursive | `sort -r` = **reverse**（倒序，不是遞迴） |
| `-f` | force | `tail -f` = **follow**；`cut -f` = **field**；`tar -f` = **file**（接檔名） |
| `-i` | interactive | `grep -i` = **ignore case**；`sed -i` = **in-place**（直接改檔） |
| `-l` | 通常 list | `ls -l` = **long**（詳細格式）；`wc -l` = **lines**（行數） |

### 3.2 命名詞根

字首/字尾就像中文的部首，會拼就會猜：

| 詞根 | 意義 | 例子 |
|---|---|---|
| `ch` | change 改 | `chmod`（change mode）、`chown`（change owner）、`chgrp`、`chsh`（change shell） |
| `mk` | make 建立 | `mkdir`、`mktemp` |
| `rm` | remove 移除 | `rm`、`rmdir` |
| `ls` | list 列出 | `ls`、`lsblk`（list block devices） |
| `p` | print/path | `pwd`（print working directory）、`printf` |
| `*stat` | status 狀態 | `ps`（process status）、`netstat`、`stat`、`vmstat` |
| `r*` | **remote**（不是 recursive！） | `rsh`、`rcp`、`rlogin`（1983 年代 Berkeley 遠端三兄弟，後來被 ssh 系取代） |
| `*sh` | shell | `sh`、`bash`、`zsh`、`csh`、`fish` |
| `*dir` | directory | `mkdir`、`rmdir`、`pwd` |
| `*count`/`wc` | 數數 | `wc`（word count） |
| `fsck` | **f**ile **s**ystem chec**k** | 檔案系統檢查 |

### 3.3 man 手冊的章節編號

`man` 不是一整本書，是 **8 個章節**（源自 1971 年實體活頁夾的存放順序）：

| 章節 | 內容 | 例子 |
|---|---|---|
| 1 | 一般使用者指令 | `man 1 ls` |
| 2 | 系統呼叫（向核心要服務的介面） | `man 2 open` |
| 3 | C 函式庫 | `man 3 printf` |
| 4 | 特殊檔案（裝置） | `man 4 tty` |
| 5 | 檔案格式 | `man 5 passwd`（解釋 `/etc/passwd` 每個欄位！） |
| 6 | 遊戲 | 歷史遺跡 |
| 7 | 雜項 | `man 7 ascii`（ASCII 表） |
| 8 | 系統管理指令 | `man 8 mount` |

為什麼要指定章節？因為**同名**：`printf` 同時是 shell 指令（1）和 C 函式（3）。
不指定時 man 從第 1 章找起。另有兩個好用伴侶：

```bash
man -k copy       # 關鍵字搜尋所有手冊（等於 apropos copy）
# apropos 是法文 "à propos"（關於、恰好）——搜尋手冊簡介的工具
```

---

## 4. 殼層族譜

```
Thompson shell (1971, Ken Thompson) — 第一個 Unix shell
  └─ Bourne shell `sh` (1977-79, Stephen Bourne) — 語法之祖，POSIX sh 的原型
  └─ C shell `csh` (1978, Bill Joy, Berkeley) — 語法仿 C 語言；現代繼承者 tcsh（t = TENEX 系統）
       └─ `zsh` (1990, Paul Falstad, Princeton)
Korn shell `ksh` (1983, David Korn, AT&T) — Bourne + csh 優點合體
  └─ `bash` (1989, Brian Fox, GNU 計畫) — Bourne **A**gain **Sh**ell
      「Bourne again」雙關「born again（重生）」：GNU 重生 Bourne shell
  └─ `zsh` 也大量參考 ksh
fish (2005) — **f**riendly **i**nteractive **sh**ell，拋棄 POSIX 相容，為人類體驗設計
```

**zsh 名字冷知識**：Paul Falstad 在 Princeton 就讀時，用助教 **Zhong Shao** 的帳號名 `zsh` 當名字——他覺得這個名字很好聽，也順便排隊排在 `ksh` 後面（字母 Z > K）。

為什麼 Linux 佈景主題圈這麼愛 zsh/oh-my-zsh？可定制性（補全、主題、外掛系統）；macOS 從 2019 Catalina 起預設 shell 也是 zsh。

---

## 5. 指令深入解析

格式：**全名** → **歷史一句** → **心智模型** → **進階用法**。

### 檔案與目錄

#### `ls` — list
**全名**：list。**歷史**：1971 第一版 Unix。
**心智模型**：目錄就是一份「檔案清單」，`ls` 把清單印出來。

```bash
ls -lah                # 長格式 + 全部 + 人類可讀（日常三件套）
ls -lt                 # 按修改時間排（最新在上）
ls -lS                 # 按大小排（最大在上）
ls -lh --color         # GNU 版上色；macOS 用 export CLICOLOR_FORCE=1
ls -ld mydir           # 只看目錄本身的資訊（不鑽進去）
ls -i file             # inode 編號（硬連結判斷用）
```

#### `pwd` — print working directory
**心智模型**：shell 每一刻都「站在」某個目錄裡，`pwd` 印出你現在站哪。

#### `cd` — change directory
```bash
cd -                   # 回上一個目錄（- = $OLDPWD）
cd ~                   # 回家；cd 直接打也回家
pushd / popd / dirs    # 目錄堆疊：適合在兩三個目錄間反覆橫跳
```

#### `cp` — copy　／　`mv` — move
**心智模型**：`mv` 同時是「搬移」和「改名」——因為 Unix 眼裡**檔名只是目錄裡的一個條目**，改名和搬移在本質上是同一件事（改的是「條目指向哪」）。

```bash
cp -p src dst          # preserve：保留權限、時間戳（備份場景必備）
cp -a src dst          # archive：-p 再加遞迴+連結處理，最接近「完整複製」
cp -u src dst          # 只複製比目的地新的檔案（增量同步的土法）
mv -i a b              # 覆蓋前先問（防手滑）
```

#### `rm` — remove
**歷史**：`rm -rf /` 毀掉無數系統，所以現代 GNU 版有防呆 `--preserve-root`（預設開啟）。
**心智模型**：Unix **沒有資源回收桶**——rm 就是拔掉目錄裡的條目（檔案資料區塊等著被回收），刪了就是刷了。

```bash
rm -i file             # 每個檔案都問
rm -rf dir             # 無聲遞迴全刪——下 Enter 前把路徑再讀一遍
trash file             # 替代方案：brew install trash（丟回收桶）
```

#### `mkdir` — make directory
```bash
mkdir -p a/b/c         # 缺整層就補整層（-p = parents；已存在也不報錯）
```

#### `ln` — link
**心智模型**：目錄條目 → inode（檔案的本體）。硬連結 = 兩個條目指同一個 inode；符號連結 = 一個「指路牌」，指別的**路徑**。

```bash
ln a b                 # 硬連結：b 和 a 是同一顆檔案的兩個名字
ln -s /path/to/target linkname   # 符號連結（symlink）：路徑的捷徑
ls -li                 # -i 看 inode 編號：編號相同 = 同一顆檔案
```
**歷史細節**：符號連結是 BSD 加的（4.2BSD, 1983），AT&T 後來才跟進——又一個兩派差異的例子。

### 看內容

#### `cat` — conCATenate
**全名**：catenate（連接）。**歷史**：1971 第一版 Unix 手冊寫的本業是「**串接**多個檔案輸出」——讀單一檔案只是副業。
**冷知識**：網路有個經典玩笑獎 **Useless Use of Cat**，頒給 `cat file | grep x` 這種寫法——正解是 `grep x file`，cat 完全多餘。

```bash
cat -n file            # 加行號
cat a.txt b.txt > merged.txt    # 本業：串接成新檔
cat -A file            # GNU：顯示所有隱藏字元（tab 顯示 ^I、行尾顯示 $）
cat -ev file           # macOS/BSD 等效用法
tac file               # 反轉版 cat：整個檔案倒著印（cat 倒著拼）
```

#### `more` ／ `less` — 分頁閱讀器
**歷史**：`more`（1978，Daniel Halbert，Berkeley）只能往下翻；`less`（1983，Mark Nudelman）補上了上下都行、搜尋等——名字是雙關成語 **less is more**（少即是多）。
**心智模型**：看大檔案不要 `cat`（一次全倒出來），用 `less`（一頁一頁、隨時退）。

```bash
less +F app.log        # 進入跟隨模式（等於 tail -f），Ctrl-C 退回瀏覽、q 離開
less -S wide.txt       # 長行不換行（-S = chop long lines），左右方向鍵捲動
less -N file           # 顯示行號
```
less 內建操作：`/關鍵字` 搜尋、`n`/`N` 下一個/上一個、`g`/`G` 跳頭/尾、`q` 離開。

#### `head` ／ `tail`
**心智模型**：`cat` 的切片版——只要開頭或結尾 n 行。

```bash
tail -f app.log        # -f = follow：檔案長出新的就即時印（盯 log 必備）
tail -F app.log        # 大寫 F：log 被輪替（rotate、換新檔案）也繼續追
head -n 50 file        # 前 50 行
tail -n +100 file      # 從第 100 行開始印到尾（+ 是「從哪行開始」）
```

### 搜尋與過濾

#### `grep` — **g**lobal / regular **e**xpression / **p**rint
**全名**：直接來自 `ed` 編輯器的一行指令 `g/re/p`（在**全檔**範圍套用**正規表示式**並**印出**）。
**歷史**：1973，Ken Thompson 一個晚上把 ed 的這個功能抽成獨立程式（同事要用它分析《聯邦黨人文集》的文字歸屬）。
**心智模型**：`grep` = 「一行一行過濾器：正規表示式是濾網」。

```bash
grep -rn "TODO" .            # 遞迴 + 行號（專案裡找字兩件套）
grep -i "error" app.log      # 忽略大小寫
grep -v "^#" config          # 反選：濾掉註解行（-v = invert）
grep -c "404" access.log     # 只報數量
grep -o "[0-9]\{3\}" file  # 只印匹配到的片段（-o = only matching）
grep -A 3 "panic" app.log    # 匹配行**後** 3 行也印（After）——log 除錯神器
grep -B 2 "panic" app.log    # **前** 2 行（Before）
grep -C 2 "timeout" app.log  # 前後各 2 行（Context）
grep -E "err|warn" app.log   # 擴充正規：| 表示「或」不用跳脫
grep -l "foo" *.py           # 只列出「哪些檔案有」不印內容（-l = list files）
ps aux | grep nginx | grep -v grep   # 經典：排除 grep 自己那行
```

#### `find`
**心智模型**：`grep` 過濾**內容**，`find` 過濾**檔案本身**（名字、大小、時間、類型），還能對結果做事。

```bash
find . -name "*.log" -mtime +7         # 7 天以前改過的 log（+7 = 超過 7 天，-7 = 7 天內）
find . -type f -size +100M             # 大於 100MB 的普通檔
find . -name "*.tmp" -delete           # 直接刪
find . -name "*.jpg" -exec cp {} ~/pics/ \;   # 對每個結果執行 cp（{} = 檔名）
find . -name "*.txt" -exec grep -l "foo" {} + # + = 湊一批一次執行（比 \; 快）
find . -print0 | xargs -0 rm           # 檔名含空格也安全（\0 分隔）
```

#### `which` ／ `type` ／ `whereis`
**心智模型**：打指令時 shell 到底執行了「哪一個」？`which` 查 PATH；`type` 是 shell 內建，連 alias、函式都揭穿；`whereis` 連 man 手冊一起找。

```bash
type python3           # 可能回答：python3 is aliased to `python3.12'
type cd                # cd is a shell builtin（內建不走 PATH）
```

#### `apropos` — à propos（法文：關於）
**心智模型**：「我知道想幹嘛、不知道指令名」時用——按關鍵字搜尋所有手冊的簡介行。等於 `man -k`。

### 文字處理

> Unix 哲學核心戰場：每個工具只做一件事，用 `|`（pipe，管線）串起來。
> **Pipe 的由來**：Doug McIlroy 從 1964 年就提案「程式應該像水管一樣串接」，
> 1973 年 Ken Thompson 一個晚上把它做進 Unix。McIlroy 的名言成為 Unix 哲學：
> *"Write programs that do one thing and do it well. Write programs to work together.
> Write programs to handle text streams, because that is a universal interface."*
> （寫只做一件事並做好的程式；寫能協作的程式；寫處理文字流的程式，因為那是通用介面。）

#### `sed` — stream editor
**歷史**：1974，Lee E. McMahon，把 `ed` 的編輯指令語言搬到「資料流」上用。
**心智模型**：`s/old/new/g` 這個語法就是 ed 的——你已經在 vim 的 `:s` 用過它了（vim 的替換語法繼承自 ed）。

```bash
sed 's/2025/2026/g' a.txt           # 全部替換（g = global），印到 stdout 不改檔
sed -i '' 's/2025/2026/g' a.txt     # macOS（BSD）：直接改檔，'' 是備份副檔名（空=不備份）
sed -i 's/2025/2026/g' a.txt        # Linux（GNU）：不需要 ''
sed -n '10,20p' a.txt               # 只印第 10-20 行
sed '/^#/d' config                  # 刪掉所有 # 開頭的行
```

#### `awk` — Aho・Weinberger・Kernighan
**全名**：三位作者姓氏首字母（Alfred **A**ho、Peter **W**einberger、Brian **K**ernighan，Bell Labs）——唯一以人名命名的常用 Unix 指令。**歷史**：1977。
**心智模型**：把每一行照分隔符**切欄位**（`$1 $2...`），適合「欄位式」文字（log、CSV、`ps` 輸出）。

```bash
awk '{print $1}' file            # 印第一欄
awk -F: '{print $1, $7}' /etc/passwd   # -F 指定分隔符：帳號與 shell
awk '{s+=$1} END {print s}' file       # 第一欄總和（END 區塊在讀完後跑）
awk '$3 > 500 {print $1}' file   # 條件過濾：第三欄大於 500 才印第一欄
awk 'NR==5' file                 # 只印第 5 行（NR = number of record/行號）
```

#### `sort` ／ `uniq`
**心智模型**：`uniq` 只合併**相鄰**的重複行——所以它幾乎總是排在 `sort` 後面。這一點理解了，`sort | uniq -c` 就不用背。

```bash
sort -n nums.txt         # 當數字排（預設是字典序：10 會排在 2 前面！）
sort -h sizes.txt        # 當「人類可讀大小」排（1K < 1M < 1G）
sort -t, -k2 data.csv    # -t 分隔符、-k2 按第二欄排
sort | uniq -c | sort -rn     # 計數排行榜：統計某欄位出現次數的萬用組合
```

#### `wc` — word count
```bash
wc -l file              # 幾行（lines）；-w 字數；-c 位元組數
grep -c ERROR app.log   # 數行數的另一種寫法
ls | wc -l              # 這個目錄幾個條目
```

#### `tr` — translate
**心智模型**：只做「字元對字元」的轉換／刪除，不管欄位和正規。

```bash
tr a-z A-Z < file       # 全轉大寫
tr -d '\r' < win.txt > unix.txt  # 刪掉所有 CR（修 Windows 斷行）
tr -s ' '               # -s squeeze：連續空格壓成一個
```

#### `tee` — T 型水管
**全名**：水管的 T 型分流器——水流（資料流）一分為二。
**心智模型**：管線中途「複製一份」給檔案，主幹繼續往下流。

```bash
make install 2>&1 | tee install.log    # 畫面照看、log 照存
cmd | tee -a log.txt                   # -a = append 附加不覆蓋
```

#### `xargs` — extended arguments
**心智模型**：把 stdin 的「資料」變成參數「接在指令後面」。有些工具（如 `rm`）不吃 stdin，只吃參數——xargs 就是橋樑。

```bash
ls *.txt | xargs rm              # 等於 rm a.txt b.txt ...
cat urls.txt | xargs -n 1 curl -O   # -n 1：一次只塞一個參數
cat urls.txt | xargs -P 4 -n 1 curl -O  # -P 4：開 4 個行程並行下載
find . -name "*.bak" | xargs -I {} cp {} /tmp/  # -I {}：自訂參數放置點
```

### 行程與訊號

#### `ps` — process status
**歷史**：兩大派語法之爭的活化石——BSD 不肯在選項前加 `-`。
**心智模型**：`ps` 是拍照（靜態快照），`top` 是錄影（持續更新）。

```bash
ps aux            # BSD 風：a=別人的行程、u=使用者格式、x=無終端機的（背景服務）
ps -ef            # System V 風：e=全部、f=完整格式
ps aux | grep nginx
ps -o pid,ppid,pcpu,command -p 1234   # 自選欄位、指定 PID
```

#### `kill` ／ `pkill` — 送訊號（不是只有殺）
**心智模型**：`kill` 的本業是「**送訊號**給行程」，絕大多數訊號都能被行程攔截處理——只有 SIGKILL 攔不住（直接由核心執行）。`pkill` 按名字送。

```bash
kill -l           # 列出所有訊號（l = list）
kill 1234         # 預設送 SIGTERM(15)：禮貌請求「請自己結束」（可以攔、可以善後）
kill -9 1234      # SIGKILL：核心直接拔掉，行程無法處理遺言（最後手段）
pkill -f myscript # -f 連完整命令列一起比對
kill -HUP 1234    # SIGHUP：現代常用當「請重讀設定檔」（nginx 常見用法）
```

| 訊號 | 數字 | 意義 | 歷史 |
|---|---|---|---|
| SIGHUP | 1 | 掛斷 | 數據機掛斷電話線 → 今天的慣用法是「重讀設定」 |
| SIGINT | 2 | 中斷 | 你按的 **Ctrl-C** 就是它 |
| SIGKILL | 9 | 強殺 | 無法攔截 |
| SIGTERM | 15 | 請求結束 | kill 的預設 |
| SIGSTOP/CONT | 19/18 | 暫停/續行 | Ctrl-Z 送 STOP，`fg` 送 CONT |

#### `top` ／ `htop`
**歷史**：`top`（1984 年代）；`htop`（2004，Hisham Muhammad——開頭的 H 就是 Hisham 自己的名字）。
```bash
top               # 按 P 以 CPU 排、M 以記憶體排、k 送訊號、q 離開（大小寫有差！）
htop              # 方向鍵、F9 殺行程、F5 樹狀顯示（brew install htop）
```

#### `nohup` ／ 行程控制 — no hangup
**全名**：見第 1 節——不怕電話掛斷。**心智模型**：登出時 shell 對子行程送 SIGHUP；`nohup` 讓行程對它免疫，輸出轉存 `nohup.out`。

```bash
nohup ./longjob &         # & 丟背景；登出也繼續跑
jobs                      # 看背景工作
fg %1 / bg %1             # 拉回前景／讓它在背景繼續
Ctrl-Z                    # 前景暫停（送 SIGSTOP）→ 配 bg 變成丟背景
```

### 磁碟

#### `df` — disk free　／　`du` — disk usage
（詳見對話紀錄與 `cheat-sheet` 練習；心法：`df` 看的是「**檔案系統**」的剩餘空間，`du` 算的是「**檔案與目錄**」的佔用。）

```bash
df -h              # 檔案系統層級：整顆磁碟剩多少
df -i              # inode 用量——爆的常常不是空間而是 inode（一堆小檔）
du -sh *           # 目錄層級：這層每個東西多大
du -h -d 2 ~       # 往下鑽 2 層
```

#### `ncdu` — **NC**urses **d**isk **u**sage
**心智模型**：互動式 du——方向鍵鑽進去找空間怪獸，`d` 直接刪。`brew install ncdu` / `apt install ncdu`。

#### `lsblk` — list block devices（Linux）／ `diskutil list`（macOS）
**心智模型**：硬體層視角——磁碟 → 分割區 → 掛載點的樹狀圖。macOS 的等價物是 `diskutil list`。

### 權限

#### `chmod` — change mode
**心智模型**：權限 = 三組人（**u**ser/**g**roup/**o**thers）各三個位元（**r**ead=4、**w**rite=2、e**x**ecute=1），mode 就是把數字加起來。

```
-rw-r--r--  644 = rw-(4+2+0) r--(4) r--(4)
-rwxr-xr-x  755 = rwx(7) r-x(5) r-x(5)   ← 程式/目錄的常見值
```

```bash
chmod +x script.sh        # 所有人加執行
chmod 644 file            # 標準檔案權限
chmod -R 755 webdir       # 遞迴
chmod u+x,g-w file        # 符號式：user 加 x、group 減 w
umask                     # 預設遮罩：新檔案的權限 = 666 的位元被它遮掉（掩碼，不是減法）
```

#### `su` — substitute user　／　`sudo` — superuser do
**歷史**：`su` 更古老（1970s），把整個環境換成別人；**sudo** 誕生於 1980 年，SUNY Buffalo 資工系，作者 Bob Coggeshall 與 Cliff Spencer——本意是「委託特定特權」，不是「全程當 root」。現代版維護者是 Todd Miller（OpenBSD 陣營）。
**冷知識**：作者堅持讀音是 `/ˈsuːduː/`（「蘇-杜」），不是「蘇-渡」。

```bash
sudo cmd                  # 以 root 跑一條指令（5 分鐘內免再驗證）
sudo -u www-data cmd      # 假裝成指定使用者（substitute user，不只 root！）
sudo !!                   # 用 sudo 重跑上一條（!! = 上一條指令）
sudo -i                   # 登入式 root shell；su - 同類
```

### 打包壓縮

#### `tar` — tape archive
**歷史**：1979（第七版 Unix），本業是把檔案**依序寫進磁帶**（tape 是線性的，所以 tar 只會依序打包）。**全名**：**tar** = tape archive。
**心智模型**：Unix 哲學「一件事做好」的活教材——**tar 只管打包，不管壓縮**。壓縮是另一支程式的事（gzip/zstd），所以副檔名是 `.tar.gz` 兩段。

```bash
tar -czf backup.tar.gz dir/    # c=create z=gzip f=file（三件套）
tar -xzf backup.tar.gz         # x=extract
tar -tzf backup.tar.gz         # t=list 只看內容不解開（下載了先驗貨）
tar -xzf backup.tar.gz -C /tmp # -C 指定解到哪
tar -cJf x.tar.xz dir/         # J=xz 壓得更狠也更慢
```

#### `gzip` — GNU zip　／　`zip`
**歷史**：gzip（1992，Jean-loup Gailly & Mark Adler）誕生的原因是舊工具 `compress` 用的 LZW 演算法**有專利**——GNU 陣營乾脆自己寫個免專利的（DEFLATE）。`.zip` 格式來自 Phil Katz 的 PKZIP（1989，DOS 時代）。
**心智模型**：`gzip file` 會**原地替換**成 `file.gz`（不是多生一份）；zip 則是「打包+壓縮」二合一（跟 tar+gzip 的分體設計相反）。

```bash
gzip -k file            # -k = keep 保留原檔
gunzip file.gz          # 解回來
zcat file.gz            # 不解壓直接看內容
zip -r out.zip dir/     # 遞迴壓縮
unzip out.zip -d dest/  # 解到指定目錄
```

### 網路

#### `ping` — 聲納
**歷史**：1983，Mike Muuss，名字取自**潛艇聲納**——發出聲波（封包）、聽回音（回應）、算時間（延遲）。ICMP echo request/reply 就是「數位聲納」。

```bash
ping -c 4 example.com       # -c count 只打 4 次（macOS/Linux 預設行為不同）
ping -i 0.2 example.com     # 間隔縮短（需要權限）
```

#### `curl` — Client for URLs
**歷史**：Daniel Stenberg 1996 年寫了 `httpget`（為了查匯率），改名 `urlget`，1998 年定名 `curl`。今天幾乎每台車、電視、手機裡都嵌著它。
**心智模型**：命令列的瀏覽器（不渲染）——API 測試與下載兩用。

```bash
curl https://example.com              # 印出 body
curl -O https://example.com/a.zip     # 用遠端檔名存檔
curl -I https://example.com           # 只看 header（HEAD 請求）
curl -L https://example.com           # 跟隨 301/302 轉址
curl -X POST -H "Content-Type: application/json" -d '{"a":1}' http://localhost:3000/api
curl -w "%{http_code} %{time_total}s\n" -o /dev/null -s https://example.com  # 狀態碼+耗時
```

#### `wget` — World Wide Web get
**歷史**：1996，Hrvoje Nikšić。與 curl 的分野：**wget 為下載而生**（遞迴抓站），curl 為「與 URL 互動」而生（API、上傳、協定多）。

```bash
wget -r https://example.com/docs/    # -r recursive 遞迴抓整個目錄
wget -c https://example.com/big.iso  # -c continue 斷點續傳
```

#### `ssh` — secure shell　／　`scp` ／ `rsync`
**歷史**：1995，Tatu Ylönen（赫爾辛基理工），動機是校網上發生**密碼側錄攻擊**——他寫了 ssh 取代 1983 年代不加密的 Berkeley 遠端三兄弟（rsh/rlogin/rcp）。1999 年 OpenBSD 陣營分支出 **OpenSSH**（今天 macOS/Linux 內建的都是它）。
`rsync`（1996，Andrew Tridgell & Paul Mackerras）的靈魂是**差異傳輸演算法**：只送兩端不同的區塊，所以第二次同步極快。

```bash
ssh user@host
ssh -p 2222 user@host
scp file user@host:/tmp/             # secure copy，走 ssh 通道
rsync -avh --progress src/ host:dst/ # 增量同步；src/ 的斜線 = 同步「內容」
rsync -avh --delete src/ dst/        # --delete 讓目的地也刪除多餘檔案（先想清楚再用）
```

#### `lsof` — list open files
**全名**：列出「打開的檔案」。**心智模型**：Unix 哲學 "everything is a file" 的兌現處——**socket 也是檔案**，所以「誰佔了 port 3000」=「誰開了那個 socket 檔案」。

```bash
lsof -i :3000           # 誰佔了 3000 port（macOS 開發日常）
lsof -i tcp             # 所有 TCP 連線
lsof +D /var/log        # 誰開著這個目錄裡的檔案（找出「刪不掉」的元兇）
lsof -u benben          # 某使用者開的所有檔案
```

### 雜項

#### `man` — manual
**歷史**：1971 第一版 Unix 的紙本手冊就是 man page 的祖先（作者 Thompson & Ritchie）。「RTFM」（Read The F\*\*\*ing Manual）文化的載體。

```bash
man ls                  # 看手冊；q 離開；/關鍵字 搜尋
man 5 passwd            # 指定章節（見 3.3）
ls --help               # 懶人版：摘要（GNU 工具幾乎都有）
tldr ls                 # 社群版「常用例大全」（brew install tlrc 或 apt install tldr）
```

#### `uname` — unix name
```bash
uname -a                # 全部資訊：核心名、版本、架構
uname -r                # 只看核心版本
```

#### `whoami` — who am i
**歷史**：早期 Unix 的指令字面上就是 `who am i`（這句法至今仍可用）——印出你登入的身分。

#### `echo`
**心智模型**：把參數原樣回聲。管線世界的「印表機」。
```bash
echo $PATH              # 看環境變數
echo "done" >> log.txt  # 附加一行到檔案
echo -n no-newline      # 不換行
```

#### `cron` / `crontab` — χρόνος（希臘：時間）
**心智模型**：背景常駐的排程器（daemon），`crontab` 是每個人的排程表（cron table）。
**順帶解釋 daemon（守護行程）**：取名自物理學的「馬克士威妖」（Maxwell's demon）——一個在背景默默分類分子的想像存在，MIT Project MAC 的人借來指「背景默默服務的行程」。

```bash
crontab -e              # 編輯自己的排程
crontab -l              # 列出
# 分 時 日 月 週  指令
0 9 * * 1  /usr/local/bin/backup.sh    # 每週一 09:00
```

---

## 6. 歷史冷知識彙整

| 名字 | 來由 |
|---|---|
| `tty` | tele**ty**pe（電傳打字機） |
| `grep` | ed 指令 **g**lobal/**r**egular **e**xpression/**p**rint |
| `awk` | 三位作者 Aho・Weinberger・Kernighan |
| `bash` | Bourne **A**gain **SH**ell ≈ born again（重生），GNU 重寫 Bourne shell |
| `zsh` | Princeton 助教 **Zhong Shao** 的帳號名 `zsh` |
| `sudo` | **su**peruser **do**；1980 SUNY Buffalo；作者堅持讀 /ˈsuːduː/ |
| `tar` | **t**ape **ar**chive——本業是寫磁帶 |
| `gzip` | **G**NU zip；為繞開 compress 的 LZW 專利而生 |
| `curl` | Client for URLs；前身 httpget → urlget（1996-98） |
| `wget` | **W**orld **W**ide **W**eb get |
| `ping` | 潛艇聲納的 ping（1983） |
| `tee` | 水管的 T 型分流器 |
| `nohup`/SIGHUP | hangup = 掛斷數據機電話線 |
| `cron` | Chronos（希臘時間之神） |
| `daemon` | 馬克士威妖（Maxwell's demon） |
| `Unix` | 對 Multics 的反諷：Unics（UNiplexed Information and Computing Service） |
| `GNU` | 遞迴縮寫 **G**NU's **N**ot **U**nix |
| `XNU`（macOS 核心） | 遞迴縮寫 **X** is **N**ot **U**nix——macOS 根本不是 Unix，只是 POSIX 相容 |
| `Linux` | 原名 Freax（free + freak + x），FTP 站管理員 Ari Lemmke 偷改成 linux |
| `less` | 雙關 less is more（比 more 功能強、名字反著取） |
| `dd` | 來自 IBM JCL 的 DD（Data Definition）語句；因為殺傷力被戲稱 disk destroyer |
| Useless Use of Cat | 網路玩笑獎：頒給 `cat file | grep x`——正解 `grep x file` |

**遞迴縮寫家族**（ hacker 文化品味）：GNU's Not Unix、PNG's Not Gif、Wine Is Not an Emulator、YAML Ain't Markup Language。

---

## 7. 延伸資源

- **explainshell.com** — 貼上一整行指令，逐段解釋每個 flag。管線看不懂就丟這裡。
- **tldr pages**（`tldr <cmd>`）— 每個指令 5 個常用例，比 man 快。
- 《The UNIX Programming Environment》（Kernighan & Pike, 1984）— Unix 哲學的原點，管線與小工具思想的教科書。
- 《The Art of UNIX Programming》（Eric S. Raymond, 2003）— 歷史、哲學與文化，正是這份筆記想補的 context。
- MIT **Missing Semester**（missing.csail.mit.edu）— shell、git、除錯等「課表上沒教」的工具課，免費。
- `man bash` 太長？先讀 **`man zsh`** 的「EXPANSION」一節或 Google「shell expansion order」——理解展開順序（變數→glob→切詞）後，引號問題就不用背了。

---

*建立：2026-12-20 · 來源：對話練習筆記（df/du、tty、常用指令）擴充而成*
