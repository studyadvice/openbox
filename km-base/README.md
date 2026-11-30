# km-base：元件組合範例庫

把「幾個元件怎麼組合」的範例程式碼存成一個 JSON 檔，用 `<ui-snippets>` 查詢台依用途或元件篩選，每筆都附注意事項與即時預覽。不需要後端與資料庫。

| 檔案 | 用途 |
| --- | --- |
| `snippets.json` | 範例資料，唯一的資料來源。 |
| `ui-snippets.js` | `<ui-snippets>` 查詢台元件：搜尋、元件篩選、程式碼複製、寬版 Modal 預覽。 |
| `index.html` | 查詢台頁面。 |
| `ui-snippets-demo-11-28-26.html` | 元件範例、屬性與 JSON 欄位說明。 |

## 使用方式

```html
<link rel="stylesheet" href="https://cdn.jsdelivr.net/npm/bootstrap@5.3.6/dist/css/bootstrap.min.css">

<ui-snippets src="snippets.json"></ui-snippets>

<script src="ui-snippets.js"></script>
```

頁面要透過網址開啟，例如 GitHub Pages 或主機。直接開啟本機檔案時，瀏覽器會擋下讀取 JSON。

## 屬性

| 屬性 | 預設 | 說明 |
| --- | --- | --- |
| `src` | 無，必填 | 範例 JSON 檔的網址。 |
| `base` | JSON 的 `base` | 預覽的根目錄，以本頁為準。 |
| `preview` | `modal` | `modal`：按「預覽」打開寬版 Modal，可切換上一筆、下一筆與重播。`inline`：預覽並排在程式碼右邊。 |
| `placeholder` | 內建提示 | 搜尋框的提示文字。 |

## 新增一筆範例

在 `snippets.json` 的 `items` 加一個物件：

```json
{
  "id": "cards-chart-top",
  "title": "圖表當卡片上方的圖",
  "purpose": "把 `<ui-chart>` 寫在卡片內文最前面，看起來就是圖表在上、內容在下。",
  "components": ["ui-cards", "ui-chart"],
  "tags": ["卡片", "圖表"],
  "scripts": ["layout/ui-cards.js", "charts/ui-charts.js"],
  "code": "<ui-cards cols=\"3\">…</ui-cards>",
  "notes": ["不要寫 `label`，會排到圖表上面。"],
  "related": ["cards-image-top"]
}
```

| 欄位 | 說明 |
| --- | --- |
| `id` | 必填，英文小寫加連字號。網址 `#snip-id` 可直接跳到這一筆。 |
| `title` | 標題。 |
| `purpose` | 一句話寫要解決什麼。搜尋主要靠這一欄，請寫成「想做什麼」的說法。 |
| `components` | 用到的元件標籤名稱，會變成篩選標籤。 |
| `tags` | 補充關鍵字。 |
| `scripts` | 預覽要載入的元件腳本，路徑相對於 `base`（本資料夾設為 repo 根目錄），依序載入。 |
| `head` | 這一筆另外要放進 `<head>` 的標籤。整份共用的寫在最外層的 `head`。 |
| `code` | 必填，完整可執行的 HTML 片段，不含 `<script>`。 |
| `notes` | 限制與注意事項，每項一句；反引號包住的文字顯示成程式碼。 |
| `related` | 相關範例的 id。 |

## 目前收錄

| id | 內容 |
| --- | --- |
| `cards-image-top` | ui-cards 圖片在上、內容在下。 |
| `cards-chart-top` | ui-chart 放進 ui-cards 當上方的圖。 |
| `cards-mask-shorthand` | ui-cards 內文用 `[[ ]]` 簡寫遮罩（搭配 ui-mask-group）。 |
| `table-basic` | ui-table 基本表格。 |
| `plus-basic` | ui-plus 閱讀標記與展開按鈕。 |
| `post-basic` | ui-post 社群貼文留言動畫。 |
| `play-basic` | ui-play 錄影用的修改示範。 |
| `cards-basic-panel` | ui-cards 點卡片看細節。 |
| `stream-basic` | ui-stream 聊天室回放。 |
| `stepper-basic` | bp-stepper 步驟流程圖。 |
| `popnote-basic` | bp-popnote 單字提示框與公告列。 |
| `textfx-basic` | text-fx 文字逐段出現。 |
| `inkpen-basic` | ink-pen 觸控筆手寫與填空。 |
| `inputs-basic` | ui-inputs 驗證碼與填充題。 |
| `tetris-basic` | tetris-quiz 俄羅斯方塊填空。 |
| `tpl-frame` | <template frame> 內容自動加外框。 |
| `tpl-ui-btn` | ui-btn 按鈕展開 template。 |
| `tpl-ui-tabs` | ui-tabs 頁籤內容放在 template。 |
| `tpl-popnote` | bp-popnote 提示框內容放在 template，多頁輪播。 |
| `tpl-ui-cards` | ui-cards 卡片內容與細節放在 template。 |
| `tpl-ui-steps` | ui-steps 每一步的內容放在 template。 |
| `tpl-ui-insight` | ui-insight 選到句子時顯示 template 補充，並自動分欄。 |
| `tpl-ui-timeline` | ui-timeline 查看全部時才載入 template。 |
| `tpl-layer-switch` | layer-switch 每一層的說明放在 template。 |
| `tpl-ui-stream` | ui-stream 暫停後揭露 template 答案。 |
| `tpl-ui-table` | ui-table 格子按鈕展開 template。 |
| `tpl-tetris` | tetris-quiz 播完顯示 template 解說。 |
| `tpl-maze` | maze-quiz 播完顯示 template 解說。 |
| `tpl-link-when-feed` | link-when 把作答內容代入 template。 |
| `tpl-lens-read` | lens-read 放大鏡標註放在 template。 |
| `tpl-ui-guide` | ui-guide 說明卡內容放在 template。 |
| `tpl-mini-table` | mini-table 表頭與資料放在 template。 |
| `tpl-ui-repeat` | ui-repeat 用 template 樣板產生卡片。 |
| `tpl-ui-post-badge` | ui-post 徽章點開 template 窗格。 |
| `tpl-badge-targets` | badge-targets 點角標顯示 template。 |
| `post-frame-features` | ui-post 貼文用 ui-frame 外框列出課程特色，留言附圖片。 |

## 授權

本專案以 MIT 授權釋出。

```
MIT License

Copyright (c) 2026 studyadvice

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
