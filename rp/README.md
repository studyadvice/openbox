# ui-repeat

`<ui-repeat>` 是資料樣板：寫一個樣板，再給一份資料，自動長出所有項目。產生的可以是任何元件，例如卡片、表格的列、流程方塊。元件不使用 Shadow DOM。

| 檔案 | 標籤 | 用途 |
| --- | --- | --- |
| `ui-repeat.js` | `<ui-repeat>` | 資料樣板。 |
| `ui-repeat-demo-11-25-26.html` | | 範例：產生卡片、產生表格的列、搭配 ui-connect、違反規則。 |

## 快速開始

```html
<ui-cards cols="3">
  <ui-repeat head="word | zh">
    mitigate  | 減輕
    resilient | 有韌性的
    <template><card-item label="{word}">{zh}</card-item></template>
  </ui-repeat>
</ui-cards>

<script src="ui-repeat.js"></script>   <!-- 放在其他元件的 js 之前 -->
<script src="ui-cards.js"></script>
```

## 屬性命名

同樣行為的屬性沿用既有元件的名稱：

| 屬性 | 沿用自 |
| --- | --- |
| `template`、`target`、`feed-mode` | link-when |
| `src`、`data-id` | ui-table |
| `source`、`head`、用 `\|` 分欄 | mini-table |
| `{欄位}` 代入 | ui-cards 的 `panel-title="{label}"` |

## 屬性

| 屬性 | 預設 | 說明 |
| --- | --- | --- |
| `<template>` 子元素 | | 樣板，直接寫在 ui-repeat 裡。和 `template` 屬性二選一。 |
| `template` | 無 | `<template>` 的 id。 |
| 標籤內的文字 | | 資料，一行一筆，用 `\|` 分欄；欄位裡的 `\|` 寫成 `\\|`。 |
| `source` | 無 | `<template>` 或元素的 id，內容一行一筆。 |
| `src` | 無 | JSON 檔網址（非同步載入）。 |
| `data-id` | 無 | 全域變數名稱，例如 `data-id="vocab"` 讀取 `window.vocab`。 |
| `head` | 無 | 欄位名稱，用 `\|` 分隔。 |
| `target` | 原位置 | 產生的內容要放進哪個元素（CSS 選擇器）。省略時放在 ui-repeat 原本的位置。 |
| `feed-mode` | `replace` | 搭配 `target`：`replace` 先清空目標再放入，`append` 接在後面。 |

資料來源四選一：標籤內的文字、`source`、`src`、`data-id`。JSON 可以是物件陣列、陣列的陣列，或 `{ "rows": [...] }`。

## 代入

| 寫法 | 代入的值 |
| --- | --- |
| `{word}` | `head` 裡名為 word 的欄位。 |
| `{1}`、`{2}` | 沒寫 `head` 時，依欄位順序。 |
| `{鍵名}`、`{a.b}` | JSON 物件的值，巢狀用點連接。 |
| `{#}` | 序號，從 1 開始。適合產生 id，例如 `id="step-{#}"`。 |

- 樣板裡不是欄位名稱的 `{文字}` 會原樣保留，並在主控台黃字提醒一次。例如樣板裡有 `<ui-cards panel-title="{label}">`，`{label}` 會留給 ui-cards 處理。
- 代入的值可以含 HTML。值裡的雙引號會轉成 `&quot;`，放在屬性裡也不會斷掉，但值裡的 HTML 標籤不要再帶有雙引號的屬性。

## 載入順序

`ui-repeat.js` 要放在其他元件的 js 之前，資料才會在元件建立前展開。ui-table 不是自訂元素，產生表格內容後 ui-repeat 會自動補一次 `UiTable.init()`。

用 `src` 非同步載入時，資料可能在元件建立後才到。目標如果是已經建立完成的元件，會被判定為錯誤；這時請把整個元件寫進 `<template>`：

```html
<ui-repeat src="vocab.json" head="word | zh">
  <template>
    <ui-cards cols="3"><card-item label="{word}">{zh}</card-item></ui-cards>
  </template>
</ui-repeat>
```

這種寫法每一筆都會產生一組 ui-cards；想要同一組卡片，請改用 `data-id` 或標籤內的文字。

## 事件

| 事件 | `detail` | 時機 |
| --- | --- | --- |
| `repeat:done` | `{ count }` | 展開完成，count 是產生的元素數。link-when 的 `event="done"` 就是這個事件。 |
| `repeat:error` | `{ errors }` | 違反規則，什麼都不產生。 |

ui-connect 會等頁面上的 ui-repeat 都結束（完成或錯誤）才畫線。

## 規則

違反下列任何一條，什麼都不產生，並在主控台印出紅字錯誤。看到一片空白就表示寫錯了。

| 情況 | 結果 |
| --- | --- |
| 沒有樣板，或同時有 `<template>` 子元素和 `template` 屬性 | 不產生 |
| `template` 找不到，或不是 `<template>` | 不產生 |
| 沒有資料，或同時有兩種以上資料來源 | 不產生 |
| `source` 找不到、`data-id` 的變數不存在、`src` 載入失敗、JSON 格式不對 | 不產生 |
| 資料是空的 | 不產生 |
| 有 `head` 時，某一筆的欄位數不等於 `head` | 不產生 |
| 沒有 `head` 時，各筆欄位數不一致 | 不產生 |
| `target` 找不到；`feed-mode` 不是 `replace` 或 `append`；寫了 `feed-mode` 卻沒有 `target` | 不產生 |
| 目標是已經建立完成的元件 | 不產生 |

## 授權

MIT License

Copyright (c) 2026 studyadvice

Permission is hereby granted, free of charge, to any person obtaining a copy of this software and associated documentation files (the "Software"), to deal in the Software without restriction, including without limitation the rights to use, copy, modify, merge, publish, distribute, sublicense, and/or sell copies of the Software, and to permit persons to whom the Software is furnished to do so, subject to the following conditions:

The above copyright notice and this permission notice shall be included in all copies or substantial portions of the Software.

THE SOFTWARE IS PROVIDED "AS IS", WITHOUT WARRANTY OF ANY KIND, EXPRESS OR IMPLIED, INCLUDING BUT NOT LIMITED TO THE WARRANTIES OF MERCHANTABILITY, FITNESS FOR A PARTICULAR PURPOSE AND NONINFRINGEMENT. IN NO EVENT SHALL THE AUTHORS OR COPYRIGHT HOLDERS BE LIABLE FOR ANY CLAIM, DAMAGES OR OTHER LIABILITY, WHETHER IN AN ACTION OF CONTRACT, TORT OR OTHERWISE, ARISING FROM, OUT OF OR IN CONNECTION WITH THE SOFTWARE OR THE USE OR OTHER DEALINGS IN THE SOFTWARE.
