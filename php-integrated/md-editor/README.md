# md-editor 留言後端

讓學員用 [`<md-editor>`](../../editor/README.md) 留言給老師。前端載入 `md-editor.js` 之後，再載入加強檔 `md-editor-beyond.js`，在 `<md-editor>` 寫上 `send-url` 與 `topic`，按下送出時就會把 Markdown 原文、純文字、暱稱與回覆電郵送到這裡的 PHP，存進 MariaDB。這是單向留言：只存資料庫，不寄信，也沒有後台；之後要做後台時，直接讀同一張資料表即可。

| 檔案 | 用途 |
| --- | --- |
| `../../editor/md-editor-beyond.js` | 前端加強檔：送到後端、回覆欄位、草稿保存。 |
| `config.php` | 設定：資料庫帳號密碼、資料表前綴、允許的網域、字數與防洗版上限。 |
| `lib.php` | 共用函式：讀取設定、單一 PDO 連線、資料表名稱。 |
| `receive.php` | 接收端：檢查後寫入資料庫。 |
| `install.php` | 建立資料表。 |
| `test/md-editor-beyond-demo-11-25-26.html` | 測試頁：只送留言、回覆欄位、外觀調整、違反規則，右邊即時顯示送出結果。 |
| `test/records.php` | 測試用：看最近寫入的留言與「等待回覆」的數量。 |

## 安裝

1. 修改 `config.php` 的資料庫帳號密碼與前綴。
2. 用瀏覽器開啟 `install.php`，按「建立資料表」。資料表已經存在時不會改動。
3. 開啟 `test/md-editor-beyond-demo-11-25-26.html` 留言，再到 `test/records.php` 確認資料寫進去了。
4. 正式上線前，自行刪除或限制存取 `install.php` 與 `test/` 資料夾。程式不會自己改名或刪除。

需求：PHP 7.4 以上（PDO、pdo_mysql、mbstring），MariaDB 10.0 以上。

## 快速開始

```html
<md-editor topic="lesson-12" send-url="/php-integrated/md-editor/receive.php" reply
           label-submit="留言給老師"></md-editor>

<script src="/editor/md-editor.js"></script>
<script src="/editor/md-editor-beyond.js"></script>
```

整個網站共用一個接收端時，可以改用全域設定，標籤上就不必每次寫 `send-url`：

```html
<script>window.MdEditorBeyondConfig = { sendUrl: '/php-integrated/md-editor/receive.php' };</script>
```

沒有 `send-url`、也沒有全域設定的 `<md-editor>` 完全照舊，`md-editor-beyond.js` 不會碰它。

## 送出流程

1. 學員按下送出（或 Ctrl + Enter）。先檢查字數、必填暱稱、電郵格式；不通過時欄位變紅框，不送出。
2. 照常觸發 `md-submit`，所以原本接在 `md-editor` 上的 `link-when` 仍然有效。
3. 送出期間按鈕顯示「送出中…」並停用。
4. 成功：顯示綠色訊息，清空輸入框與草稿，觸發 `md-sent`。
5. 失敗：顯示紅色訊息與伺服器說明，內容保留不清空，觸發 `md-sent`。

`md-sent` 的 `detail`：`{ ok, status, id, error }`。

## 回覆欄位

加上 `reply` 才會顯示：

- 暱稱欄位一律顯示，預設選填（`nickname-required` 改成必填），會先帶入 `md-editor` 的 `name`。
- 「需要回覆」勾選框。沒勾選時不顯示電郵欄位，也不會送出電郵。
- 勾選後出現電郵欄位，而且必填，格式不對不能送出。
- 暱稱與電郵存在瀏覽器裡，下次自動填好（`remember="false"` 關閉）。

回覆方式只存資料庫：`wants_reply = 1` 且 `replied_at` 是 NULL 的就是還沒回的留言。

## 屬性

寫在 `<md-editor>` 上。外觀先沿用 md-editor 本身的 `width`（總寬度）、`font-size`、`accent`、`border-color`、`bg`；回覆欄位要和編輯器不一樣時，用 `reply-` 開頭的屬性。顏色可以寫色票名稱或色碼。

| 屬性 | 預設 | 說明 |
| --- | --- | --- |
| `send-url` | 全域設定 | 接收端網址；省略時用 `window.MdEditorBeyondConfig.sendUrl`。 |
| `topic` | 必填 | 留言屬於哪一課、哪一段，最長 100 個字。 |
| `draft` | 開 | 輸入中自動存草稿，重新整理後還在；`draft="false"` 關閉。 |
| `label-sending` | 送出中… | 送出期間的按鈕文字。 |
| `label-success` | 已送出，謝謝你的留言。 | 成功訊息。 |
| `label-fail` | 送出失敗： | 失敗訊息開頭，後面接伺服器說明。 |
| `reply` | 關 | 顯示暱稱欄位與「需要回覆」勾選框。 |
| `nickname-required` | 關 | 暱稱必填。 |
| `label-nickname` | 暱稱 | 暱稱欄位標題。 |
| `label-reply` | 需要回覆 | 勾選框文字。 |
| `label-email` | 回覆用電郵 | 電郵欄位標題。 |
| `placeholder-nickname`、`placeholder-email` | 無 | 欄位提示文字。 |
| `reply-note` | 只用來回覆你，不會公開。 | 電郵欄位下方的小字，空字串隱藏。 |
| `remember` | 開 | 記住暱稱與電郵。 |
| `reply-font-size` | 同 `font-size` | 欄位字級；純數字視為 rem，也可寫 px、rem、em。 |
| `reply-border` | 同 `border-color` | 欄位框線，例如 `2 solid key`、`1px dashed #4F8BFF`。 |
| `reply-accent` | 同 `accent` | 欄位聚焦框與勾選框的主題色。 |
| `reply-bg` | 同 `bg` | 欄位底色。 |
| `reply-padding` | `8 12` | 欄位內距（px），一個或兩個數字。 |
| `reply-gap` | `12` | 欄位之間的間距（px）。 |
| `reply-radius` | `6` | 欄位圓角（px）。 |
| `reply-layout` | `row` | `row` 並排、`stack` 上下排列。 |
| `reply-position` | `top` | `top` 放在編輯器上方、`bottom` 放在送出按鈕之前。 |

## 規則

違反下列規則時，整個 `<md-editor>` 不顯示，主控台印出紅字錯誤說明原因：

- 寫了 `reply` 或任何 `reply-` 屬性，卻沒有 `send-url`，也沒有全域設定。
- 要送到後端，卻沒有 `topic`，或 `topic` 超過 100 個字。
- `reply-layout`、`reply-position` 不是可用的值。
- `reply-gap`、`reply-radius`、`reply-padding`、`reply-font-size`、`reply-border` 格式不正確。

## 後端檢查

`receive.php` 只接受 POST 的 JSON，依序檢查：

| 情況 | 回應 |
| --- | --- |
| 不是 POST | 405 |
| 來源網域不是同網域，也不在 `allowed_origins` | 403 |
| 內容太大或不是 JSON | 413、400 |
| `topic`、字數、暱稱、電郵、網址、訪客代號不正確 | 400 |
| 同一訪客 `gap_seconds` 秒內再送 | 429 |
| 同一訪客或同一 IP 每小時超過上限 | 429 |
| 隱藏的防機器人欄位有值 | 200，但不寫入 |
| 寫入成功 | 200，`{ "ok": true, "id": 12 }` |

資料庫時間一律用台灣時間（`SET time_zone = '+08:00'`），前端送來的時間也換算成台灣時間存放。

## 資料表

`{前綴}md_messages`，例如 `sa_md_messages`：

| 欄位 | 說明 |
| --- | --- |
| `id` | 流水號。 |
| `topic` | 元件的 `topic`。 |
| `markdown` | 原始 Markdown。 |
| `plain_text` | 純文字版本，方便搜尋與預覽。 |
| `char_count` | Markdown 字數。 |
| `nickname` | 暱稱，可空白。 |
| `wants_reply` | 1 表示需要回覆。 |
| `email` | 回覆用電郵；不需要回覆時一律空白。 |
| `page_url`、`url_hash` | 完整網址與它的 SHA-1。 |
| `visitor_id` | 匿名訪客代號（與 `ui-reaction` 共用）。 |
| `ip`、`user_agent` | 原始 IP 與瀏覽器資訊。 |
| `client_time` | 學員端送出時間（換算成台灣時間）。 |
| `created_at` | 伺服器寫入時間。 |
| `replied_at` | 預留給之後的後台，回覆後填入時間。 |

## 授權

MIT License

Copyright (c) 2026 studyadvice

Permission is hereby granted, free of charge, to any person obtaining a copy of this software and associated documentation files (the "Software"), to deal in the Software without restriction, including without limitation the rights to use, copy, modify, merge, publish, distribute, sublicense, and/or sell copies of the Software, and to permit persons to whom the Software is furnished to do so, subject to the following conditions:

The above copyright notice and this permission notice shall be included in all copies or substantial portions of the Software.

THE SOFTWARE IS PROVIDED "AS IS", WITHOUT WARRANTY OF ANY KIND, EXPRESS OR IMPLIED, INCLUDING BUT NOT LIMITED TO THE WARRANTIES OF MERCHANTABILITY, FITNESS FOR A PARTICULAR PURPOSE AND NONINFRINGEMENT. IN NO EVENT SHALL THE AUTHORS OR COPYRIGHT HOLDERS BE LIABLE FOR ANY CLAIM, DAMAGES OR OTHER LIABILITY, WHETHER IN AN ACTION OF CONTRACT, TORT OR OTHERWISE, ARISING FROM, OUT OF OR IN CONNECTION WITH THE SOFTWARE OR THE USE OR OTHER DEALINGS IN THE SOFTWARE.
