# ui-combo

`<ui-combo>` 是分類、列表、詳細內容三段式的組合面板：左側選分類，右側選項目，底部橫條顯示詳細內容。適合題庫、單字表、課程目錄、常見問題。

- **只要輸入文字**：一行就是一個項目，用 `|` 分隔名稱、說明、詳細內容。
- **自動產生**：「全部」分類、項目數量、編號、圖示底色。
- **15 組配色**：`theme` 一次換整組，分成相近色、雙色、三色；也可以用 `colors` 自訂一到三色。

單一檔案，CSS 由 JS 自動注入，不使用 Shadow DOM。顏色一律實色，不使用透明度。

| 檔案 | 標籤 | 用途 |
| --- | --- | --- |
| `ui-combo.js` | `<ui-combo>`、`<combo-group>`、`<combo-item>` | 組合面板。 |
| [`ui-combo-demo-12-19-26.html`](ui-combo-demo-12-19-26.html) | | 範例四則：口說題庫、15 組配色、詳細內容放 HTML、沒有分類的清單。 |

## 目錄

- [快速開始](#快速開始)
- [一行一個項目](#一行一個項目)
- [配色 theme](#配色-theme)
- [ui-combo 屬性](#ui-combo-屬性)
- [combo-group 屬性](#combo-group-屬性)
- [combo-item 屬性](#combo-item-屬性)
- [搭配 link-when](#搭配-link-when)
- [授權](#授權)

## 快速開始

```html
<link rel="stylesheet" href="https://cdn.jsdelivr.net/npm/bootstrap-icons@1.13.1/font/bootstrap-icons.min.css">

<ui-combo theme="ember" heading="IELTS Speaking" badge="第 3 週">
  <combo-group name="Part 1">
    Hometown | 家鄉與居住地 | What do you like most about your hometown?
    Work or study | 工作與學業
  </combo-group>
  <combo-group name="Part 2" icon="bi-mic-fill">
    A useful object | 描述物品 | Describe an object you use every day.
  </combo-group>
</ui-combo>

<script src="https://cdn.jsdelivr.net/gh/studyadvice/openbox@main/combo/ui-combo.js"></script>
```

只有用到 `bi-` 圖示時才需要引用 Bootstrap Icons。沒有引用時，圖示的位置顯示名稱的第一個字。

## 一行一個項目

```text
圖示 名稱 | 說明 | 詳細內容
```

- 圖示、說明、詳細內容都可以省略。要寫詳細內容但不要說明時，中間留空：`名稱 | | 詳細內容`。
- 圖示寫在行首，以 `bi-` 開頭，空一格再接名稱，例如 `bi-house-fill Hometown`。整份內容都沒有圖示時，列表只顯示編號。
- 文字裡可以用 `<b>`、`<c-key>` 這類行內標籤。詳細內容本身要出現 `|` 時可以直接寫，名稱與說明不行。
- 需要清單、表格、圖片或其他元件時，改用 `<combo-item>`，標籤之間的內容就是詳細內容。兩種寫法可以混用。
- 不寫 `<combo-group>`、直接把項目放進 `<ui-combo>` 時，左側欄與分類大標都不出現，只留列表。

## 配色 theme

| 類型 | `theme` | 第一色 | 第二色 | 第三色 |
| --- | --- | --- | --- | --- |
| 相近色 | `ember`（預設） | playful | salmon | |
| 相近色 | `lagoon` | key | blue | |
| 相近色 | `cobalt` | brave | quiet | |
| 相近色 | `orchid` | violet | pink | |
| 相近色 | `moss` | green | sage | |
| 相近色 | `mono` | shell | calm | |
| 雙色 | `dusk` | playful | violet | |
| 雙色 | `citrus` | yellow | key | |
| 雙色 | `berry` | pink | brave | |
| 雙色 | `tide` | blue | salmon | |
| 三色 | `carnival` | pink | yellow | key |
| 三色 | `primary` | red | blue | yellow |
| 三色 | `garden` | green | salmon | dreamy |
| 三色 | `neon` | energetic | pink | brave |
| 三色 | `festival` | urgent | salmon | key |

- **第一色**：標題圖示、橫線起點、選取中的項目。
- **第二色**：橫線第二段、分類大圖示與它後方的漸層底色、項目的小標籤。
- **第三色**：右上角標籤、底部橫條的圖示。只有兩色時改用第一色。
- 分類與項目的圖示底色依序輪流使用這組顏色。

`colors` 會蓋過 `theme`，用空格分隔一到三個色名或色碼：

```html
<ui-combo colors="pink yellow #51DBCF" heading="IELTS Speaking">
```

載入後修改 `theme` 或 `colors`，畫面會立刻換色；其他屬性只在載入時讀取一次。

## ui-combo 屬性

| 屬性 | 預設 | 說明 |
| --- | --- | --- |
| `heading` | 無 | 大標題。`heading` 與 `badge` 都沒寫時，標題列與橫線都不出現。 |
| `icon` | 標題第一個字 | 標題圖示，`bi-` 圖示名稱或一個符號。 |
| `badge` | 無 | 右上角的小標籤。 |
| `theme` | `ember` | 內建配色，見上表。 |
| `colors` | 無 | 自訂一到三色，蓋過 `theme`。 |
| `all` | `全部` | 自動產生的第一個分類名稱；寫 `false` 不產生。只有一個 `<combo-group>` 時不會出現。 |
| `all-icon` | `bi-grid-fill` | 「全部」的圖示。 |
| `unit` | `項` | 數量的單位，例如 `題`、`songs`。 |
| `side-heading` | `分類` | 左側欄上方的文字，寫空值不顯示。 |
| `side-note` | 無 | 左側欄下方的提醒文字。 |
| `side-width` | `280` | 左側欄寬度（px）。 |
| `height` | 依內容 | 中間區塊的固定高度（px）。沒寫時依內容撐開，最高 620，超過時列表自己捲動。 |
| `start` | 第一項 | 一開始打開的位置：`2` 是第 2 個 `<combo-group>`，`2,3` 是它的第 3 項。 |
| `detail-bar` | 顯示 | 寫 `false` 拿掉底部橫條。 |

## combo-group 屬性

| 屬性 | 預設 | 說明 |
| --- | --- | --- |
| `name` | 無 | 分類名稱。 |
| `icon` | 名稱第一個字 | `bi-` 圖示名稱或一個符號。 |
| `note` | 無 | 接在數量後面的補充文字。 |
| `color` | 依序輪流 | 這個分類的圖示底色。 |

## combo-item 屬性

| 屬性 | 預設 | 說明 |
| --- | --- | --- |
| `name` | 無 | 項目名稱。 |
| `note` | 無 | 名稱下方的說明。 |
| `icon` | 名稱第一個字 | `bi-` 圖示名稱或一個符號。 |
| `badge` | 無 | 列表右側的小標籤。 |
| `color` | 依序輪流 | 這個項目的圖示底色。 |

## 搭配 link-when

`event="done"` 在每一個項目都點過時觸發，一開始就打開的那一項也算看過。當目標時，`do` 可寫 `next`、`prev`、`reset`，或用 `call` 指定項目與分類：

```html
<!-- 全部看過後顯示測驗 -->
<link-when source="#combo1" event="done" target="#quiz" do="show"></link-when>

<!-- 打開指定的分類 -->
<link-when source="#other" event="done" target="#combo1" call="UiCombo.open" call-arg="Part 2"></link-when>

<!-- 選取目前分類的第 3 項 -->
<link-when source="#other" event="done" target="#combo1" call="UiCombo.select" call-arg="3"></link-when>
```

## 授權

MIT License

Copyright (c) 2026 studyadvice

Permission is hereby granted, free of charge, to any person obtaining a copy of this software and associated documentation files (the "Software"), to deal in the Software without restriction, including without limitation the rights to use, copy, modify, merge, publish, distribute, sublicense, and/or sell copies of the Software, and to permit persons to whom the Software is furnished to do so, subject to the following conditions:

The above copyright notice and this permission notice shall be included in all copies or substantial portions of the Software.

THE SOFTWARE IS PROVIDED "AS IS", WITHOUT WARRANTY OF ANY KIND, EXPRESS OR IMPLIED, INCLUDING BUT NOT LIMITED TO THE WARRANTIES OF MERCHANTABILITY, FITNESS FOR A PARTICULAR PURPOSE AND NONINFRINGEMENT. IN NO EVENT SHALL THE AUTHORS OR COPYRIGHT HOLDERS BE LIABLE FOR ANY CLAIM, DAMAGES OR OTHER LIABILITY, WHETHER IN AN ACTION OF CONTRACT, TORT OR OTHERWISE, ARISING FROM, OUT OF OR IN CONNECTION WITH THE SOFTWARE OR THE USE OR OTHER DEALINGS IN THE SOFTWARE.
