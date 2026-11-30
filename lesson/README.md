# lesson-unit

用語意標籤宣告教材單元：`<lesson-unit>` 包住一個單元，`<lesson-nav>` 依照頁面上的單元自動產生 `ui-list` 導覽；單元寫了 `sh-heading`，就會在最上方自動產生 `sticky-head` 吸頂標題列。單元名稱只寫一次，改名、增刪、調整順序時，導覽和標題列會一起變。

元件不使用 Shadow DOM。範例頁：[`lesson-unit-demo-11-27-26.html`](lesson-unit-demo-11-27-26.html)。

| 檔案 | 標籤 | 用途 |
| --- | --- | --- |
| `lesson-unit.js` | `<lesson-unit>` `<lesson-nav>` | 宣告單元，自動產生 ui-list 導覽與 sticky-head 吸頂標題列。 |

## 目錄

- [快速開始](#快速開始)
- [lesson-unit 屬性](#lesson-unit-屬性)
- [lesson-nav 屬性](#lesson-nav-屬性)
- [單元的隱藏與顯示](#單元的隱藏與顯示)
- [屬性命名](#屬性命名)
- [載入](#載入)
- [授權](#授權)

## 快速開始

```html
<lesson-nav mode="fab" position="left" theme-color="calm" home-href="lesson1-sec01.html"></lesson-nav>

<lesson-unit id="strategy-1" nav-label="策略" class="bp-hidden"
             sh-heading="先學習、再練習" sh-top-btn="回本節" sh-accent="key">
  ……單元內容……
</lesson-unit>

<lesson-unit id="strategy-2" nav-label="模式" class="bp-hidden">
  ……沒有寫 sh-heading，這個單元不會有吸頂標題列……
</lesson-unit>

<script src="../numeric-list.js"></script>
<script src="../sthd/sticky-head.js"></script>
<script src="lesson-unit.js"></script>
```

產生的結果等同於手寫：

```html
<ui-list mode="fab" position="left" theme-color="calm">
  <list-item icon="house-fill" href="lesson1-sec01.html">首頁</list-item>
  <list-item icon="1-circle" href="#strategy-1">策略</list-item>
  <list-item icon="2-circle" href="#strategy-2">模式</list-item>
</ui-list>

<lesson-unit id="strategy-1" …>
  <sticky-head scope="#strategy-1" opacity="1" label="策略" top-btn="回本節" accent="key">
    <h2>先學習、再練習</h2>
  </sticky-head>
  ……
</lesson-unit>
```

## lesson-unit 屬性

| 屬性 | 預設 | 說明 |
| --- | --- | --- |
| `id` | 自動編號 | 導覽按鈕連到這個 id。省略時自動編成 `lesson-unit-1`、`lesson-unit-2`…… |
| `nav-label` | 無 | 寫了才會出現在導覽裡，值是按鈕文字。 |
| `nav-icon` | 依順序 | Bootstrap Icons 圖示名稱。省略時依導覽順序用 `1-circle`、`2-circle`……，第 10 個以後用 `circle`。 |
| `sh-heading` | 無 | 寫了才會在單元最上方產生 `<sticky-head>`，值是標題文字。 |
| `sh-*` | | 其他 `sh-` 開頭的屬性去掉前綴後交給 `<sticky-head>`，可用的屬性見 [sticky-head 說明](../sthd/README.md)。例如 `sh-top-btn`、`sh-accent`、`sh-label`、`sh-top`、`sh-auto-hide`。 |

自動帶入的 `sticky-head` 設定：

- `scope` 指向這個單元，吸頂範圍限制在單元裡。
- `opacity` 為 `1`，標題列底色不透明；要改請寫 `sh-opacity`。
- `label`（右側章節標籤）沿用 `nav-label`；不要標籤請寫 `sh-label=""`。

## lesson-nav 屬性

| 屬性 | 預設 | 說明 |
| --- | --- | --- |
| `home-href` | 無 | 寫了才產生第一顆「首頁」按鈕，值是連結網址。 |
| `home-label` | `首頁` | 首頁按鈕文字。 |
| `home-icon` | `house-fill` | 首頁按鈕圖示。 |
| 其他屬性 | | 原封不動交給產生的 `<ui-list>`，例如 `mode`、`position`、`bottom`、`offset`、`gap`、`theme-color`。`mode` 省略時為 `fab`。 |

- 導覽依單元在頁面上的順序排列，只收錄寫了 `nav-label` 的單元。
- 頁面上沒有任何寫了 `nav-label` 的單元時，`<lesson-nav>` 的位置會顯示紅色提示。
- `<lesson-nav>` 放在哪裡，導覽就跟著那個區塊：放在一開始隱藏的區塊裡，區塊出現後導覽才出現。
- 單元有增減或改了 `nav-label` 之後，呼叫 `LessonUnit.refresh()` 重新產生導覽。

## 單元的隱藏與顯示

單元可以用 `bp-hidden`、`d-none`、`hidden`、行內 `display: none` 任何一種寫法先隱藏，點導覽按鈕後顯示，同一組導覽一次只開一個單元。單元裡的其他元件（`ui-cards`、`text-fx`、`ui-play`、`card-badge`、`ui-btn` 等）照常運作。單元一開始隱藏時，吸頂標題列在單元出現後會自動重新量測。

## 屬性命名

自製屬性一律加前綴（`nav-`、`sh-`、`home-`），不和 HTML 標籤或全域屬性同名。例如 `sticky-head` 本身的 `label` 和 `<label>` 標籤同名，在 `<lesson-unit>` 上寫成 `sh-label`。

## 載入

- 需要 `numeric-list.js`（產生的 `ui-list`），有寫 `sh-heading` 時需要 `sthd/sticky-head.js`。
- 三個檔案的載入順序不拘。
- 錄影前可用 [component-check](https://github.com/studyadvice/extras/tree/main/helpers) 書籤檢查是否都有載入。

## 授權

本專案以 MIT 授權釋出。

```
MIT License

Copyright (c) 2026 Nelson

Permission is hereby granted, free of charge, to any person obtaining a copy
of this software and associated documentation files (the "Software"), to deal
in the Software without restriction, including without limitation the rights
to use, copy, modify, merge, publish, distribute, sublicense, and/or sell
copies of the Software, and to permit persons to whom the Software is
furnished to do so, subject to the following conditions:

The above copyright notice and this permission notice shall be included in all
copies or substantial portions of the Software.

THE SOFTWARE IS PROVIDED "AS IS", WITHOUT WARRANTY OF ANY KIND, EXPRESS OR
IMPLIED, INCLUDING BUT NOT LIMITED TO THE WARRANTIES OF MERCHANTABILITY,
FITNESS FOR A PARTICULAR PURPOSE AND NONINFRINGEMENT. IN NO EVENT SHALL THE
AUTHORS OR COPYRIGHT HOLDERS BE LIABLE FOR ANY CLAIM, DAMAGES OR OTHER
LIABILITY, WHETHER IN AN ACTION OF CONTRACT, TORT OR OTHERWISE, ARISING FROM,
OUT OF OR IN CONNECTION WITH THE SOFTWARE OR THE USE OR OTHER DEALINGS IN THE
SOFTWARE.
```
