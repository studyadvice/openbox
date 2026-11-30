# ui-workbook

`<ui-workbook>` 是試算表：上方是 App 列、工具列與公式列，中間是欄列格線，右側可以放圖表，下方是工作表分頁。選取範圍時，圖表上對應的長條或資料點會亮起，其他的變暗，適合雅思寫作 Task 1 一句一句對照數據，也適合示範公式與資料整理。

- **資料與公式**：`<wb-sheet>` 裡一行一列、用 `|` 分隔儲存格；`=` 開頭是公式。
- **圖表連動**：`<wb-chart>` 畫長條圖或折線圖，資料直接取自儲存格，數字改變時圖表跟著重畫。
- **播放腳本**：`<wb-do>` 一步一個動作：切換分頁、選取範圍、顯示註解泡泡、在儲存格輸入內容（有打字動畫）。
- **互動**：點儲存格看公式，Shift 加點選取範圍，點欄或列的標頭選整欄整列；`editable` 時可以雙擊編輯。
- **一次換整組主題**：`theme` 一次套用配色、圖示、App 名稱、圖表色組與介面語言，每一項都能再用屬性覆寫。

單一檔案，CSS 由 JS 自動注入，不使用 Shadow DOM。顏色一律實色，不使用透明度。畫面是自創的通用介面，不模仿任何真實產品。

| 檔案 | 標籤 | 用途 |
| --- | --- | --- |
| `ui-workbook.js` | `<ui-workbook>`、`<wb-sheet>`、`<wb-chart>`、`<wb-do>` | 試算表。 |
| `ui-workbook-demo-11-28-26.html` | | 範例四則：Task 1 長條圖對照、折線圖與公式、可編輯的預算表、多個工作表。 |

## 快速開始

```html
<ui-workbook theme="report" title="Visitors to three museums" replay>
  <wb-sheet name="Visitors" formats="||||pct">
    Year | Science | History | Art | Change
    2016 | 120 | 85 | 60 |
    2017 | 135 | 90 | 72 | =B3/B2-1
    Total | =SUM(B2:B3) | =SUM(C2:C3) | =SUM(D2:D3) |
    <wb-chart type="bar" labels="A2:A3" data="B2:B3,C2:C3,D2:D3" title="Visitors"></wb-chart>
  </wb-sheet>
  <wb-do select="B2:B3" note="Science rose from 120 to 135."></wb-do>
  <wb-do cell="F2" value="=AVERAGE(B2:D2)"></wb-do>
</ui-workbook>

<script src="https://cdn.jsdelivr.net/gh/studyadvice/openbox@main/wb/ui-workbook.js"></script>
```

## 工作表 wb-sheet

標籤之間的文字一行是一列，用 `|` 分隔儲存格，空行略過。第一列預設當作標題列（粗體、底色）。

| 屬性 | 說明 |
| --- | --- |
| `name` | 分頁名稱，預設「工作表1」或 `Sheet1`。 |
| `header` | 寫 `="false"` 不把第一列當標題。 |
| `widths` | 各欄寬度（px），用 `\|` 分隔；沒寫的欄用 `col-width`。 |
| `formats` | 各欄公式結果的顯示格式，用 `\|` 分隔：`auto`（預設）、`int`、`n1`、`n2`、`pct`、`pct1`、`money`。只影響公式結果，一般文字照原樣顯示。 |
| `currency` | `money` 格式的貨幣符號，預設 `$`。 |
| `decimals` | `auto` 格式最多顯示幾位小數，預設 2。 |
| `rows`、`cols` | 至少顯示幾列、幾欄，預設比資料多 6 列、2 欄。 |
| `select` | 一開始選取的範圍，例如 `B2:B6`。 |

**一般文字**：`1,250`、`$80`、`35%`、`-2.5` 都會被當作數字參與計算，畫面上照你寫的樣子顯示。

**公式**：四則運算 `+ - * /`、次方 `^`、括號、百分比（`50%`）、儲存格（`B2`）、範圍（`B2:D6`），以及函式 `SUM`、`AVERAGE`（或 `AVG`）、`MIN`、`MAX`、`COUNT`、`ROUND(x, 位數)`、`ABS`。算不出來時顯示 `#ERROR` 或 `#DIV/0`。不支援跨工作表參照。

## 圖表 wb-chart

寫在 `<wb-sheet>` 裡，顯示在格線右側。

| 屬性 | 說明 |
| --- | --- |
| `type` | `bar`（預設，長條圖）或 `line`（折線圖）。 |
| `labels` | X 軸標籤的範圍，例如 `A2:A6`。 |
| `data` | 資料範圍，多個系列用逗號分隔，例如 `B2:B6,C2:C6`。 |
| `names` | 系列名稱，用 `\|` 分隔；沒寫時取每個範圍上方那一格的文字。 |
| `colors` | 系列顏色，用 `\|` 分隔；沒寫時用 `series-colors`。 |
| `title` | 圖表標題。 |
| `max`、`min` | Y 軸的最大值與最小值；沒寫時自動取整齊的刻度。 |

選取範圍包含圖表的資料時，範圍內的長條或資料點亮起並加上外框，其他的變暗。

## 播放腳本 wb-do

每個 `<wb-do>` 是一步，同一步可以寫多個屬性，依下列順序執行：

| 屬性 | 說明 |
| --- | --- |
| `sheet` | 切換工作表：序號（從 1 開始）或名稱。 |
| `chart` | `show` 或 `hide` 圖表。 |
| `select` | 選取範圍，例如 `B2:B6` 或 `E5`；選取框會滑過去。 |
| `cell`、`value` | 在儲存格輸入內容，公式列有打字動畫，完成後重算並讓變動的儲存格亮一下。 |
| `note` | 在選取範圍下方顯示註解泡泡；下一步選取或輸入時自動收起。 |
| `wait` | 這一步之後多等幾毫秒。 |

`advance="click"` 讓每一步停住，點畫面才繼續，方便老師邊講解邊推進。

## 主題 theme

| `theme` | 強調色 | 圖示 | App 名稱 | 介面語言 |
| --- | --- | --- | --- | --- |
| `default` | green | 格線 | 試算表 | 中文 |
| `finance` | yellow | 錢幣 | Ledger | 英文 |
| `science` | blue | 燒瓶 | Lab Data | 英文 |
| `report` | indigo | 長條圖 | Report Builder | 英文 |
| `school` | key | 學士帽 | Gradebook | 英文 |

每一組也包含一套圖表色組，可以用 `series-colors` 覆寫。

## ui-workbook 屬性

| 屬性 | 預設 | 說明 |
| --- | --- | --- |
| `title` | 未命名的試算表 | 上方的檔名。 |
| `editable` | 關 | 播放結束後或沒有腳本時，可以雙擊儲存格編輯，Enter 確定、Esc 取消。 |
| `trigger` | click | `click`、`auto`、`none`。 |
| `delay`、`interval` | 300、1500 | 自動開始前的等待、每一步之間的間隔（毫秒）。 |
| `advance` | auto | `click`：每一步停住，點畫面才繼續。 |
| `type-speed` | 78 | 輸入動畫每個字幾毫秒。 |
| `replay`、`hint`、`replay-hint` | 關、點擊開始、再播一次 | 重播按鈕與提示文字。 |
| `reveal-targets`、`remove-targets` | 無 | 播放完結後要顯示或刪除的元素；link-when 的 `event="done"` 也對應這個時間點。 |
| `canvas-width`、`canvas-height` | 1200、620 | 設計畫面的大小，再依可用寬度等比縮放。 |
| `width` | 同 `canvas-width` | 顯示寬度（px）。 |
| `chart-width` | 390 | 圖表區的寬度。 |
| `row-height`、`col-width` | 30、110 | 列高與預設欄寬。 |
| `hide-top`、`hide-tools`、`hide-formula`、`hide-tabs` | 顯示 | 隱藏上方列、工具列、公式列、分頁列。 |
| `menus` | 依介面語言 | 上方的選單文字，用 `\|` 分隔。 |
| `theme`、`app-name`、`app-icon`、`user` | | 主題、App 名稱、圖示、右上角頭像文字。 |
| `accent`、`accent2`、`bg`、`panel`、`text-color`、`series-colors` | | 顏色，可以寫色票名稱或 `#RRGGBB`；`series-colors` 用 `\|` 分隔。 |

## 方法

| 方法 | 說明 |
| --- | --- |
| `play()` | 開始播放；link-when 的 `do="play"`（預設）。 |
| `next()` | `advance="click"` 時繼續下一步。 |
| `setCell(ref, value)` | 改變目前工作表某一格的內容，例如 `setCell('B2', '=B3*2')`，會重算並重畫圖表。 |
| `getValue(ref, sheet)` | 取得某一格的數值（公式會先算好）。 |
| `reset()` | 還原所有工作表的內容，回到起點。 |
| `done` | 是否已播完（唯讀）。 |

## 授權

MIT License

Copyright (c) 2026 studyadvice

Permission is hereby granted, free of charge, to any person obtaining a copy of this software and associated documentation files (the "Software"), to deal in the Software without restriction, including without limitation the rights to use, copy, modify, merge, publish, distribute, sublicense, and/or sell copies of the Software, and to permit persons to whom the Software is furnished to do so, subject to the following conditions:

The above copyright notice and this permission notice shall be included in all copies or substantial portions of the Software.

THE SOFTWARE IS PROVIDED "AS IS", WITHOUT WARRANTY OF ANY KIND, EXPRESS OR IMPLIED, INCLUDING BUT NOT LIMITED TO THE WARRANTIES OF MERCHANTABILITY, FITNESS FOR A PARTICULAR PURPOSE AND NONINFRINGEMENT. IN NO EVENT SHALL THE AUTHORS OR COPYRIGHT HOLDERS BE LIABLE FOR ANY CLAIM, DAMAGES OR OTHER LIABILITY, WHETHER IN AN ACTION OF CONTRACT, TORT OR OTHERWISE, ARISING FROM, OUT OF OR IN CONNECTION WITH THE SOFTWARE OR THE USE OR OTHER DEALINGS IN THE SOFTWARE.
