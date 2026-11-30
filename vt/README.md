# v-title

`<v-title>` 是直排標題標籤，用在字數不多、要吸引注意的標題。可以放在任何地方：卡片內文、表格儲存格、投影片或一般段落。它只負責把文字轉成直排，不調整外層版面。元件不使用 Shadow DOM，CSS 由 JS 自動注入。

卡片和表格的直排標題另有專用屬性，會連版面一起調整：`ui-cards` 的 `<card-item vertical>`、`ui-table` 的 `<ui-group vertical>` 與 `<ui-col vertical>`，說明在各自的 README。

| 檔案 | 標籤 | 用途 |
| --- | --- | --- |
| `v-title.js` | `<v-title>` | 直排標題。 |
| `v-title-demo-11-25-26.html` | | 範例：基本用法、搭配橫排內容、違反規則。 |

## 快速開始

```html
<v-title max="5" color="yellow">重點提醒</v-title>

<script src="v-title.js"></script>
```

## 屬性

| 屬性 | 預設 | 說明 |
| --- | --- | --- |
| `max` | 不限 | 最多幾個字，必須是正整數。 |
| `size` | `1.6rem` | 字級，純數字視為 rem。 |
| `color` | 跟著外層文字色 | 色票名稱或色碼。 |
| `spacing` | `0.18em` | 字距，純數字視為 em。 |
| `weight` | `700` | 字重。 |

## 字數與排法

- 每個中文字與全形標點算 1 個字，空白不算。
- 連續 1 到 3 位數字算 1 個字，縮在一格裡橫擺，例如「28」。
- 1 到 2 個英文字母會站直顯示。
- 全形標點自動換成直排樣式，需要字型支援（例如 Noto Sans TC、思源黑體）。

## 規則

違反下列任何一條，這個標題不顯示，並在主控台印出紅字錯誤。看到一片空白就表示寫錯了。

| 情況 | 結果 |
| --- | --- |
| `max` 不是正整數 | 不顯示 |
| 字數超過 `max` | 不顯示 |
| 連續 4 位以上數字 | 不顯示 |
| 連續 3 個以上英文字母 | 不顯示 |
| 沒有文字 | 不顯示 |
| 裡面放了 `<mark-fx>`、`<note-fx>`、`<ui-trans>`、`<ui-flash>`、`<lens-word>`、`<text-fx>` | 不顯示 |

## 授權

MIT License

Copyright (c) 2026 studyadvice

Permission is hereby granted, free of charge, to any person obtaining a copy of this software and associated documentation files (the "Software"), to deal in the Software without restriction, including without limitation the rights to use, copy, modify, merge, publish, distribute, sublicense, and/or sell copies of the Software, and to permit persons to whom the Software is furnished to do so, subject to the following conditions:

The above copyright notice and this permission notice shall be included in all copies or substantial portions of the Software.

THE SOFTWARE IS PROVIDED "AS IS", WITHOUT WARRANTY OF ANY KIND, EXPRESS OR IMPLIED, INCLUDING BUT NOT LIMITED TO THE WARRANTIES OF MERCHANTABILITY, FITNESS FOR A PARTICULAR PURPOSE AND NONINFRINGEMENT. IN NO EVENT SHALL THE AUTHORS OR COPYRIGHT HOLDERS BE LIABLE FOR ANY CLAIM, DAMAGES OR OTHER LIABILITY, WHETHER IN AN ACTION OF CONTRACT, TORT OR OTHERWISE, ARISING FROM, OUT OF OR IN CONNECTION WITH THE SOFTWARE OR THE USE OR OTHER DEALINGS IN THE SOFTWARE.
