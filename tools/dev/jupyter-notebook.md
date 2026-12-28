# Jupyter Notebook (.ipynb) 使用筆記

> 環境：macOS + Rex terminal + Neovim（molten-nvim + jupytext.nvim + image.nvim）
> 記錄日期：2026-12-20。實戰案例來自 Chapter_5_Linear_Regression.ipynb（Colab 匯出的課程 notebook）。

---

## 一、ipynb 的本質：檔案 ≠ 程式狀態

`.ipynb` 檔案其實是一個 **JSON**，內容分三塊：

| 組成 | 內容 |
| :--- | :--- |
| `cells` | 程式碼與文字（markdown）一格一格切開 |
| `outputs` | 每個 cell **執行過的結果**（含圖片的 base64）也存進檔案 |
| `metadata` | 用的 kernel、語言版本等設定 |

最重要的觀念：

> **檔案只是儲存格式，程式的狀態活在 kernel 裡。**
> 檔案裡有 `import matplotlib.pyplot as plt` 這個 cell，不代表 kernel 執行過它。

這解釋了新手最常見的崩潰：打開一個 notebook 直接跑中間的 cell，噴 `NameError: name 'plt' is not defined`——不是檔案壞了，是這個 kernel session 從頭到尾沒跑過 import。**Cell 的執行順序由你決定，跟檔案裡的排列順序無關**；頂多把 `Out[n]` 的 n 當作「這格是第 n 次執行」的線索。

---

## 二、Kernel：notebook 的心臟

- Kernel 是一個常駐的 Python 程序（process），cell 的程式碼都送到它那裡執行
- 所有變數、import、開過的檔案都活在 kernel 的記憶體裡
- **Restart kernel = 記憶體全部清空**，所有 cell 要重跑

兩個常用操作：

| 操作 | 時機 |
| :--- | :--- |
| Interrupt（中斷） | 卡在無窮迴圈、算太久想停 |
| Restart | 狀態亂了、想從頭乾淨跑一遍（最常見：變數名稱被覆蓋到不知道哪去了） |

### Kernel 怎麼來的：kernelspec

Jupyter 用 **kernelspec**（一個小設定檔）登記「有哪些 kernel 可選」，每個 kernelspec 指向一個 Python 環境（venv）。所以：

- notebook 選到哪個 kernelspec，就用哪個 venv 的套件
- `ModuleNotFoundError` 幾乎都是「選錯 kernel / venv 沒裝套件」

登記一個專案 venv 成為 kernel：

```bash
# 在專案 venv 有 ipykernel 的前提下（uv add --dev ipykernel）
uv run python -m ipykernel install --user --name 專案名
```

之後 notebook 就能選到 `專案名` 這個 kernel。習慣上把 kernelspec 名稱取成跟 venv 目錄同名，工具才能自動對應。

---

## 三、Cell 的種類與執行

| Cell 類型 | 用途 |
| :--- | :--- |
| code | 送進 kernel 執行，結果（含圖）顯示在下方並存進檔案 |
| markdown | 說明文字、標題、公式（LaTeX），不執行 |

跑 notebook 的黃金原則：**從上到下依序執行**。資料分析的 cell 之間有依賴（前面 `df = pd.read_csv(...)`，後面才畫圖），跳著跑就是 `NameError` 連發。

---

## 四、本機開 ipynb 的方式

| 方式 | 指令 | 適合 |
| :--- | :--- | :--- |
| JupyterLab | `uv run --with jupyterlab jupyter lab xxx.ipynb` | 經典瀏覽器體驗 |
| VS Code / Cursor | 直接開檔，裝 Jupyter extension | 圖多、想用滑鼠 |
| **Neovim（我的主力）** | `nvim xxx.ipynb` | 鍵盤流、跟程式碼同一個編輯器 |

---

## 五、我的 nvim 工作流（molten + jupytext + image.nvim）

### 開檔時發生什麼事

1. jupytext.nvim 攔截 `.ipynb`，把 buffer 內容換成 **markdown 表示法**（檔名維持 `.ipynb`）
2. 自動找 kernel：看 notebook metadata 記的 kernelspec 名稱 → 沒有就 fallback 到 venv 名稱
3. 自動 import 既有 outputs（Colab 下載的 notebook 就能看到跑過的結果）

因為 buffer 是 markdown，**pyright 補全、treesitter、格式化全部照常運作**。

### 存檔 = 雙向同步

`:w` 之後 jupytext 會：

1. 把 markdown 內容寫回 `.ipynb`（JSON）
2. 同步更新的 markdown 檔（`xxx.md`）
3. 補發一次 `BufWritePost`，讓 molten 把這次執行的 outputs 也寫回 `.ipynb`

所以送人 ipynb 時，對方照樣在 JupyterLab/Colab 開得到結果。副作用：markdown 表示法對 **git diff 非常友善**（JSON 不好 diff，markdown 一目了然）。

### Keymap 速查

| 按鍵 | 動作 |
| :--- | :--- |
| `<leader>mi` | 初始化 kernel（互動選單） |
| `<leader>mp` | 用目前 venv 對應的 kernel 初始化 |
| `<leader>rl` | 跑游標這一行 |
| `<leader>rr` | 重跑游標所在的 cell |
| `<leader>ra` | 全部 cell 依序重跑（不重啟 kernel、變數保留） |
| `<leader>ro` + `ib` | operator 跑一塊（`ib` = inside code block） |
| visual `<leader>r` | 跑選取範圍 |
| `<leader>os` | 開輸出浮窗（看圖、看長輸出） |
| `<leader>oh` | 收起輸出 |
| `<leader>rd` | 刪掉 molten cell |
| `<leader>mI` | 中斷 kernel |
| `<leader>mR` | 重啟 kernel（清空所有輸出） |
| `<leader>mx` | HTML 輸出丟瀏覽器 |
| `:MoltenImportOutput` | 從 `.ipynb` 匯入 outputs |
| `:MoltenGoto n` | 跳到第 n 個 cell |
| `:NewNotebook 路徑/名字` | 建立新的空 notebook |
| `:MoltenInfo` | 檢查 kernel 狀態 |

### 看圖

- 純文字輸出：直接黏在 cell 下方（virtual text）
- 圖片：在輸出浮窗裡渲染（kitty graphics protocol，Rex terminal 支援）
- 保險路線：`:MoltenImagePopup` 用 macOS Preview 開

---

## 六、常見陷阱（都是實戰踩過的）

| 症狀 | 原因 | 解法 |
| :--- | :--- | :--- |
| `NameError: name 'plt' is not defined` | 沒按順序跑，kernel 沒執行過 import cell | 從上往下依序跑；或 `<leader>ra` 全部重跑（不重啟） |
| `ModuleNotFoundError: No module named 'pandas'` | kernel 的 venv 沒裝套件 | `uv pip install --python ~/.virtualenvs/neovim/bin/python pandas ...` |
| `FileNotFoundError: 'Housing.csv'` | 相對路徑以 **nvim 啟動目錄**為準，資料檔不在那裡 | 把資料檔放進 cwd，或 cell 裡寫絕對路徑 |
| 變數內容「怪怪的」 | 之前的 cell 蓋掉過變數，狀態已經不可信 | `<leader>mR` restart，從頭重跑 |
| 圖片開不起來 | kernel 重啟後 outputs 清空 | 重新執行該 cell；或 `:MoltenImportOutput` 從檔案匯回 |

---

## 七、快速參考

```bash
# 開 notebook（cwd 會決定相對路徑的基準）
nvim Downloads/xxx.ipynb

# 給 notebook 用的 venv：裝 ipykernel 並登記成 kernel
uv add --dev ipykernel
uv run python -m ipykernel install --user --name 專案名

# 裝資料科學套件到 notebook venv
uv pip install --python ~/.virtualenvs/neovim/bin/python numpy pandas matplotlib seaborn scikit-learn

#只想轉檔不開編輯器
uvx jupytext --to py:percent xxx.ipynb      # 轉成 .py（percent 格式）
uvx jupytext --to ipynb --execute xxx.py    # 執行並寫回 ipynb
```

> 一句話總結：**檔案是紙，kernel 是腦**。畫面看到的 `Out[n]` 是紙上的痕跡，變數活在腦裡——紙腦不同步，就是所有 notebook 靈異事件的來源。
