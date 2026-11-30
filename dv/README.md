# ui-drive

`<ui-drive>` 是雲端硬碟介面：左側是新增按鈕、導覽與資料夾樹，中間是麵包屑與檔案清單（清單或格狀檢視），點檔案在右側預覽窗格顯示內容。適合整理一整課的教材、示範檔案管理、做出「完成這關就解鎖下一份檔案」的流程。

- **巢狀描述**：`<dv-folder>` 裡可以再放資料夾與 `<dv-file>`；檔案標籤之間的內容就是預覽內容，載入時只搬一次，可以放任何 HTML 與其他元件。
- **播放腳本**：`<dv-do>` 一步一個動作：開資料夾、選檔案、加星號、上傳、預覽。沒寫腳本時，`new` 的檔案依序上傳。
- **外部上傳**：`hold` 的檔案先待命，由 `upload()` 或 link-when（`do="upload"`）上傳，出現上傳視窗與進度條。
- **一次換整組主題**：`theme` 一次套用配色、圖示、App 名稱與介面語言，每一項都能再用屬性覆寫。

單一檔案，CSS 由 JS 自動注入，不使用 Shadow DOM。顏色一律實色，不使用透明度。畫面是自創的通用介面，不模仿任何真實產品。

| 檔案 | 標籤 | 用途 |
| --- | --- | --- |
| `ui-drive.js` | `<ui-drive>`、`<dv-folder>`、`<dv-file>`、`<dv-do>` | 雲端硬碟。 |
| `ui-drive-demo-11-28-26.html` | | 範例四則：課程資料夾播放腳本、格狀自由瀏覽、外部上傳、五種主題。 |

## 快速開始

```html
<ui-drive theme="school" storage-used="6.3 GB" storage-total="15 GB" replay>
  <dv-folder name="Week 3" open>
    <dv-file name="Task 2 prompt.docx" size="38 KB" modified="Nov 25">
      <p>Some people think that museums should be free.</p>
    </dv-file>
    <dv-file name="My essay.docx" id="essay" new size="22 KB" modified="Today"></dv-file>
  </dv-folder>
  <dv-do open="Week 3"></dv-do>
  <dv-do upload="#essay"></dv-do>
  <dv-do preview="#essay"></dv-do>
</ui-drive>

<script src="https://cdn.jsdelivr.net/gh/studyadvice/openbox@main/dv/ui-drive.js"></script>
```

## 資料夾 dv-folder

| 屬性 | 說明 |
| --- | --- |
| `name` | 名稱，也是路徑的一段。 |
| `color` | 資料夾顏色，預設強調色。 |
| `open` | 資料夾樹裡一開始就展開。 |
| `id` | 給 `start`、`<dv-do open>` 用 `#id` 指定。 |

## 檔案 dv-file

| 屬性 | 說明 |
| --- | --- |
| `name` | 檔名。 |
| `type` | `doc`、`sheet`、`slide`、`pdf`、`image`、`audio`、`video`、`zip`、`text`、`link`、`file`；沒寫時依副檔名判斷。每一種有自己的顏色與縮寫標籤。 |
| `size`、`modified`、`owner` | 大小、修改日期、擁有者（預設「我」），顯示在清單與預覽。 |
| `star` | 加上星號。 |
| `color`、`icon` | 個別指定顏色、圖示（Bootstrap Icons 的 `bi-` 名稱）。 |
| `new` | 一開始不在清單上，播放時上傳。 |
| `hold`、`id` | 待命，由 `upload()` 上傳。 |

標籤之間的內容是預覽內容；沒有內容時預覽窗格顯示大圖示與「沒有可以預覽的內容」。

## 播放腳本 dv-do

每個 `<dv-do>` 是一步，同一步可以寫多個屬性，依下列順序執行：

| 屬性 | 說明 |
| --- | --- |
| `view` | 切換 `list` 或 `grid`。 |
| `open` | 打開資料夾：名稱路徑（`Week 3/Reading`，從根目錄算）或 `#id`。 |
| `select` | 選取檔案或資料夾：名稱（先找目前的資料夾）、路徑或 `#id`。 |
| `upload` | 上傳 `new` 的檔案，逗號分隔可以一次上傳多個；會先打開檔案所在的資料夾。 |
| `star` | 切換星號。 |
| `preview` | 打開預覽；寫空值時預覽目前選取的檔案。 |
| `close` | 關閉預覽。 |
| `wait` | 這一步之後多等幾毫秒。 |

## 什麼時候可以重來

只要用 `upload()` 上傳過檔案，雲端硬碟就不能重來：「再播一次」不會出現，`reset()` 只會在主控台提醒。沒有 `<dv-do>` 也沒有 `new` 時不需要播放，一開始就可以點。

## 主題 theme

| `theme` | 強調色 | 圖示 | App 名稱 | 介面語言 |
| --- | --- | --- | --- | --- |
| `default` | key | 雲 | 雲端硬碟 | 中文 |
| `school` | indigo | 學士帽 | Class Drive | 英文 |
| `office` | blue | 公事包 | Team Files | 英文 |
| `studio` | pink | 調色盤 | Studio Assets | 英文 |
| `archive` | yellow | 箱子 | Archive | 英文 |

## ui-drive 屬性

| 屬性 | 預設 | 說明 |
| --- | --- | --- |
| `view` | list | 一開始的檢視：`list` 或 `grid`。 |
| `start` | 根目錄 | 一開始打開的資料夾，名稱路徑或 `#id`。 |
| `storage-used`、`storage-total` | 無 | 兩個都寫時，左下角顯示儲存空間與比例，例如 `6.3 GB`、`15 GB`。 |
| `nav` | 依介面語言 | 左側導覽，用 `\|` 分隔；第一個是根目錄的名稱。 |
| `show-owner`、`show-modified`、`show-size` | 顯示 | 寫 `="false"` 拿掉清單的欄位。 |
| `row-height`、`card-width` | 50、180 | 清單的列高、格狀檢視的卡片最小寬度。 |
| `trigger` | click | `click`、`auto`、`none`。 |
| `delay`、`interval` | 300、1100 | 自動開始前的等待、每一步之間的間隔（毫秒）。 |
| `replay`、`hint`、`replay-hint` | 關、點擊開始、再播一次 | 重播按鈕與提示文字。 |
| `reveal-targets`、`remove-targets` | 無 | 播放完結後要顯示或刪除的元素；link-when 的 `event="done"` 也對應這個時間點。 |
| `canvas-width`、`canvas-height` | 1200、680 | 設計畫面的大小，再依可用寬度等比縮放。 |
| `width` | 同 `canvas-width` | 顯示寬度（px）。 |
| `side-width`、`preview-width` | 260、500 | 左側欄與預覽窗格的寬度。 |
| `hide-top`、`hide-side`、`hide-tree` | 顯示 | 隱藏上方列、左側欄、資料夾樹。 |
| `theme`、`app-name`、`app-icon`、`user` | | 主題、App 名稱、圖示、右上角頭像文字。 |
| `accent`、`accent2`、`bg`、`panel`、`text-color` | | 顏色，可以寫色票名稱或 `#RRGGBB`。 |

**介面文字**：`ui-lang` 切換 `zh` 或 `en`，也可以覆寫 `new-label`、`search-label`、`storage-label`。

## 方法

| 方法 | 說明 |
| --- | --- |
| `play()` | 開始播放；link-when 的 `do="play"`（預設）。 |
| `openFolder(ref)`、`preview(ref)`、`setView(v)`、`toggleStar(ref)` | 打開資料夾、預覽檔案、切換檢視、切換星號。`ref` 是名稱路徑或 `#id`。 |
| `upload(ids)` | 上傳待命檔案，省略時上傳下一個；link-when 的 `do="upload"`。 |
| `reset()` | 回到起點；不能重來時回傳 `false`。 |
| `currentPath`、`heldCount`、`done` | 目前路徑、還沒上傳的待命檔案數、是否已播完（唯讀）。 |

## 授權

MIT License

Copyright (c) 2026 studyadvice

Permission is hereby granted, free of charge, to any person obtaining a copy of this software and associated documentation files (the "Software"), to deal in the Software without restriction, including without limitation the rights to use, copy, modify, merge, publish, distribute, sublicense, and/or sell copies of the Software, and to permit persons to whom the Software is furnished to do so, subject to the following conditions:

The above copyright notice and this permission notice shall be included in all copies or substantial portions of the Software.

THE SOFTWARE IS PROVIDED "AS IS", WITHOUT WARRANTY OF ANY KIND, EXPRESS OR IMPLIED, INCLUDING BUT NOT LIMITED TO THE WARRANTIES OF MERCHANTABILITY, FITNESS FOR A PARTICULAR PURPOSE AND NONINFRINGEMENT. IN NO EVENT SHALL THE AUTHORS OR COPYRIGHT HOLDERS BE LIABLE FOR ANY CLAIM, DAMAGES OR OTHER LIABILITY, WHETHER IN AN ACTION OF CONTRACT, TORT OR OTHERWISE, ARISING FROM, OUT OF OR IN CONNECTION WITH THE SOFTWARE OR THE USE OR OTHER DEALINGS IN THE SOFTWARE.
