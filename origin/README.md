# table-origin

`<table-origin>` 是表格的出場動畫：先在通用的辦公、聊天、程式開發或筆記畫面裡演示一張表格怎麼產生，演完畫面淡出，再顯示真正的 [`<mini-table>`](../mini/README.md)。資料只寫一次，寫在 mini-table 裡；演完之後的表格就是一般的 mini-table，揭曉儲存格、徽章圖表都照常可以用。

單一檔案，CSS 由 JS 自動注入，不使用 Shadow DOM。顏色一律實色，不使用透明度，只有最後的轉場用淡出淡入。八種畫面都是自創的通用介面，不模仿任何真實產品。

| 檔案 | 標籤 | 用途 |
| --- | --- | --- |
| `table-origin.js` | `<table-origin>`、`<origin-text>` | 文件、試算表、資料庫、筆記本、聊天、程式編輯器、表單設計、Markdown 筆記庫八種出場畫面。 |
| `table-origin-demo-11-30-26.html` | | 範例十則：聊天、程式編輯器、表單設計、Markdown 筆記庫、筆記本、功能區、文件、試算表、資料庫與設計檢視、演完放進卡片。 |

## 目錄

- [快速開始](#快速開始)
- [八種畫面 from](#八種畫面-from)
- [功能區 ribbon](#功能區-ribbon)
- [說明文字 origin-text](#說明文字-origin-text)
- [演完放到其他地方 target](#演完放到其他地方-target)
- [屬性](#屬性)
- [方法與事件](#方法與事件)
- [授權](#授權)

## 快速開始

```html
<table-origin title="口說模考成績" file-name="第三週成績.docx" replay>
  <origin-text>以下為本週模考結果。</origin-text>
  <mini-table pre-theme="score" head="Name | Fluency | Lexical">
    Amy | 7 | 6.5
    Ben | 6 | 6
  </mini-table>
</table-origin>

<script src="https://cdn.jsdelivr.net/gh/studyadvice/openbox@main/mini/mini-table.js"></script>
<script src="https://cdn.jsdelivr.net/gh/studyadvice/openbox@main/origin/table-origin.js"></script>
```

- 需要載入 `mini/mini-table.js`，兩支檔案的載入順序不拘。
- 裡面放一個 `<mini-table>`；它的 `head`、`source`、`head-source`、`align` 都照常使用，演示畫面依 mini-table 畫好的表格產生。
- 演示畫面裡的儲存格只顯示文字：徽章、色名標籤的顏色要等真表格出現後才看得到，徽章也要在真表格上才能點。
- 演示畫面以 `canvas-width`（預設 960）的寬度排版，再依可用寬度等比縮放；高度依內容而定，播放時不會變。

## 八種畫面 from

| `from` | 別名 | 畫面 | `title` 用在 |
| --- | --- | --- | --- |
| `doc`（預設） | `word` | 文件編輯器：功能區、尺規、一張紙。標題與段落有游標打字，打完後表格一列一列長出來；狀態列的字數跟著增加。 | 文件標題 |
| `sheet` | `excel` | 試算表：功能區、欄字母、列號、名稱方塊與資料編輯列。作用中的儲存格框從 A1 開始逐格移動，資料編輯列同步顯示內容，表頭粗體；最後回到 A1。 | 下方的工作表分頁 |
| `db` | `access` | 資料庫：功能區、左側物件清單；點開資料表後，記錄一筆一筆加入，底部導覽列的記錄數跟著增加，最下面一列是新增記錄列。 | 資料表名稱 |

| `chat` | `teams` | 聊天：左側功能列、聊天清單、對話串。說明文字在輸入框打字後送出；接著按輸入框的表格按鈕，貼出表格訊息，表格一列一列長出來。 | 頻道名稱，預設「一般」 |
| `ide` | `vs`、`visualstudio`、`vs2026` | 程式編輯器：選單列、工具列、程式碼、方案總管、輸出窗格。逐字打出 C# 程式碼，標題與說明文字是註解，表頭與每一列是字串陣列；按「開始」後輸出窗格先顯示建置訊息，再一列一列印出表格。 | 第一行註解 |
| `form` | `vb`、`vbnet`、`vb.net` | 表單設計工具：工具箱、表單、方案總管與屬性視窗。標題在屬性視窗打字並同步到表單標題；每段說明文字從工具箱放一個 Label；接著放 DataGridView，欄位標題逐欄出現；按「開始」後表單執行，資料一列一列填入。 | 表單標題，預設「Form1」 |
| `vault` | `obsidian`、`markdown`、`md` | Markdown 筆記庫：左側檔案總管、分頁、編輯區。先新增筆記，逐字打出 Markdown 原始碼（`#` 標題、段落、`|` 表格語法，對齊依 mini-table），標題同步成為檔名與分頁名稱；打完切到閱讀檢視。 | 筆記標題，預設「未命名」 |
| `note` | `onenote` | 筆記本：功能區、左側章節、中間頁面清單、右側頁面。先按「新增頁面」，標題在頁面上打字並同步出現在頁面清單，標題下方是今天的日期時間；說明文字打在筆記方塊裡，再插入表格，表格一列一列長出來。 | 頁面標題 |

- 寫了不認得的值時，改用 `doc`，主控台會提醒。
- 紙張是 vanilla（`#DBEDD8`）、字是 `#0C0D0C`；視窗外框用 `#0C0D0C` 與 `bg-alternative`。
- 各畫面預設的強調色（應用程式圖示、游標、作用中的儲存格框）：`doc` 是 `blue`、`sheet` 是 `green`、`db` 是 `violet`、`note` 是 `indigo`、`chat` 是 `quiet`、`ide` 是 `key`、`form` 是 `calm`、`vault` 是 `dreamy`，用 `accent` 換。

**資料庫的設計檢視**

```html
<table-origin from="db" design-view title="學生名單">
  <mini-table head="學號 | 姓名 | 目標分數">
    S01 | Amy | 7
  </mini-table>
</table-origin>
```

加上 `design-view` 時，先列出欄位名稱與資料類型，再切到資料工作表。資料類型沿用 mini-table 的數字欄判斷：整欄都是數字標「數字」，其他標「文字」；第一個欄位前面有鑰匙圖示。mini-table 沒有表頭時，欄位名稱是「欄位1」、「欄位2」…。

## 功能區 ribbon

視窗上方預設是功能區：一排分頁，下面是分組的大小按鈕，每組下方有組名。面板高度固定，切換分頁時畫面高度不變；放不下的組別在右側裁掉。

| `from` | 分頁 | 播放時 |
| --- | --- | --- |
| `doc` | 檔案、常用、插入、版面、參考資料、校閱、檢視 | 「常用」的「樣式」依目前打字的位置標出「標題」或「內文」；打完後切到「插入」按「表格」，接著出現「表格設計」分頁，表格開始長出來。 |
| `sheet` | 檔案、常用、插入、版面配置、公式、資料、檢視 | 停在「常用」；粗體與靠左、置中、靠右按鈕跟著作用中的儲存格顯示目前的格式。 |
| `note` | 檔案、常用、插入、繪圖、檢視 | 打標題時「樣式」標出「標題」，打說明文字時標出「內文」；接著切到「插入」按「表格」，出現「表格」分頁，每長出一列按一次「在下方插入」。 |
| `db` | 檔案、常用、建立、外部資料、資料庫工具 | 先切到「建立」按「資料表」（有 `design-view` 時按「資料表設計」），開好後回到「常用」；從設計檢視切到資料工作表時按「檢視」，每加一筆記錄按一次「新增」。 |

```html
<table-origin from="db" ribbon="off" title="練習紀錄">
  <mini-table head="日期 | 題目 | 分數">…</mini-table>
</table-origin>
```

寫 `ribbon="off"`（或 `false`、`none`）時改回單列工具列，畫面比較矮。

功能區只用在 `doc`、`sheet`、`db`、`note`。`ide` 與 `form` 是選單列加工具列（有「開始」按鈕），`chat` 與 `vault` 沒有功能區，`ribbon` 對這四種沒有作用。

## 說明文字 origin-text

```html
<table-origin from="sheet">
  <origin-text>第三週語塊使用次數</origin-text>
  <mini-table head="語塊 | 次數">…</mini-table>
</table-origin>
```

- `doc`：每個 `<origin-text>` 是標題下方的一個段落，依序打字。
- `sheet`：寫在 A 欄、表格的上方，在資料編輯列打字後填入儲存格，接著空一列再開始表格。
- `note`：放在標題下方的一個筆記方塊裡，依序打字；表格放在下一個筆記方塊。
- `chat`：每段是一則訊息，在輸入框打字後送出。
- `ide`：每段是一行註解，接在標題註解後面。
- `form`：每段是表單上的一個 Label。
- `vault`：每段是一個 Markdown 段落。
- `db`：沒有地方放，會略過並在主控台提醒。
- `<origin-text>` 本身不會顯示在頁面上，只取文字。

## 演完放到其他地方 target

```html
<table-origin from="sheet" target="ex-card" target-mode="replace" replay>
  <mini-table head="Part | 分鐘">…</mini-table>
</table-origin>

<ui-cards>
  <card-item id="ex-card" label="練習時間"><p>表格會放進這張卡片。</p></card-item>
</ui-cards>
```

- 沒寫 `target` 時，真表格在原地出現，演示畫面收起來。
- 寫 `target` 時，真表格搬到那個元素；演示畫面收起來，`replay` 的按鈕留在原處。
- 目標是 `<ui-cards>` 的 `<card-item>` 時，表格放進卡片的內文區，不動標題與背面；卡片翻到背面時先翻回正面。ui-cards 還沒建好卡片時，表格先放進卡片，建立時一起整理進內文。
- `target-mode="replace"` 先拿掉目標原本的內容（卡片只拿掉內文區）；預設 `append` 接在後面。
- 重播時，表格回到元件裡，目標原本的內容放回去。
- 找不到目標時，表格改在原地出現，主控台會提醒。

## 屬性

**畫面**

| 屬性 | 預設 | 說明 |
| --- | --- | --- |
| `from` | doc | `doc`、`sheet`、`db`、`note`、`chat`、`ide`、`form`、`vault`，或別名 `word`、`excel`、`access`、`onenote`、`teams`、`vs`、`visualstudio`、`vs2026`、`vb`、`vbnet`、`vb.net`、`obsidian`、`markdown`、`md`。 |
| `title` | 無 | 文件標題、工作表分頁名稱、資料表名稱、筆記頁面標題、頻道名稱、程式第一行註解、表單標題或 Markdown 筆記標題。沒寫時，工作表叫「工作表1」，資料表叫「資料表1」，筆記頁面在清單上叫「未命名頁面」。 |
| `file-name` | 依畫面 | 視窗標題列的檔名，預設是「新文件.docx」、「活頁簿.xlsx」、「資料庫.accdb」、「我的筆記本」、「團隊」、「Project1」、「WindowsApp1」、「我的知識庫」；`note` 也用它當左側的筆記本名稱（去掉副檔名），`ide`、`form` 用它當專案名稱，`vault` 用它當筆記庫名稱。 |
| `ribbon` | on | 視窗上方用功能區；寫 `off` 改回單列工具列。 |
| `design-view` | 關 | 只用在 `db`：先演設計檢視。 |
| `accent` | 依畫面 | 強調色，可以寫色票名稱或 `#RRGGBB`。 |
| `canvas-width` | 960 | 設計畫面的寬度，720 到 1600。 |
| `width` | 同 `canvas-width` | 顯示寬度（px），放在較窄的容器裡會自動縮小。 |

**播放**

| 屬性 | 預設 | 說明 |
| --- | --- | --- |
| `trigger` | click | `click` 點畫面開始；`auto` 捲動到畫面中自動開始；`none` 只由 link-when 或程式啟動。 |
| `delay` | 300 | `trigger="auto"` 時，出現後等幾毫秒再開始。 |
| `type-speed` | 55 | 打字時每個字的毫秒數。 |
| `row-interval` | 388 | 每一列（試算表是每一列的所有儲存格）花的毫秒數，最少 60。 |
| `hold` | 1200 | 全部出現後停留多久才淡出（毫秒）。 |
| `hint` | 點擊開始 | `trigger="click"` 時畫面下方的提示文字；寫空白就不顯示。 |
| `replay`、`replay-hint` | 關、再看一次 | 演完後在表格下方顯示重播按鈕。 |
| `target`、`target-mode` | 無、append | 演完後把表格搬到指定的 id，見上方說明。 |
| `reveal-targets` | 無 | 演完後要顯示的元素，逗號分隔；只寫 id 可以省略 `#`，也可以寫選擇器。重播時再藏起來。 |

## 方法與事件

| 方法 | 說明 |
| --- | --- |
| `play()` | 開始播放，link-when 的 `do="play"`（預設）會呼叫它。 |
| `reset()` | 回到播放前：表格放回元件裡藏起來，目標原本的內容放回去。 |
| `done` | 是否已經演完（唯讀）。 |

| 事件 | 說明 |
| --- | --- |
| `table-origin:start` | 開始播放，`e.detail.from` 是畫面種類。 |
| `table-origin:done` | 演完，`e.detail` 含 `from`、`target`（有搬過去時是目標 id）、`revealed`。 |
| `table-origin:reset` | 回到播放前。 |

link-when 的 `event="done"` 對應 `table-origin:done`。`table-origin.js` 與 `link-when.js` 誰先載入都可以。

## 授權

MIT License

Copyright (c) 2026 studyadvice

Permission is hereby granted, free of charge, to any person obtaining a copy of this software and associated documentation files (the "Software"), to deal in the Software without restriction, including without limitation the rights to use, copy, modify, merge, publish, distribute, sublicense, and/or sell copies of the Software, and to permit persons to whom the Software is furnished to do so, subject to the following conditions:

The above copyright notice and this permission notice shall be included in all copies or substantial portions of the Software.

THE SOFTWARE IS PROVIDED "AS IS", WITHOUT WARRANTY OF ANY KIND, EXPRESS OR IMPLIED, INCLUDING BUT NOT LIMITED TO THE WARRANTIES OF MERCHANTABILITY, FITNESS FOR A PARTICULAR PURPOSE AND NONINFRINGEMENT. IN NO EVENT SHALL THE AUTHORS OR COPYRIGHT HOLDERS BE LIABLE FOR ANY CLAIM, DAMAGES OR OTHER LIABILITY, WHETHER IN AN ACTION OF CONTRACT, TORT OR OTHERWISE, ARISING FROM, OUT OF OR IN CONNECTION WITH THE SOFTWARE OR THE USE OR OTHER DEALINGS IN THE SOFTWARE.
