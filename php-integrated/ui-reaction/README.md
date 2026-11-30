# ui-reaction

`<ui-reaction>` 是反應按鈕：蒐集使用者對網頁某一部分的反應。元件在網頁上畫出一排「圖示加文字」的按鈕，使用者點擊後，在背景把反應 id、名稱、時間與完整網址送到 PHP，存進 MariaDB。同一頁可以放很多組。前端元件不使用 Shadow DOM，CSS 由 JS 自動注入。

| 檔案 | 用途 |
| --- | --- |
| `ui-reaction.js` | 前端元件 `<ui-reaction>`、`<reaction-item>`。 |
| `config.php` | 設定：資料庫帳號密碼、資料表前綴、允許的網域、防灌票上限。 |
| `lib.php` | 共用函式：讀取設定、單一 PDO 連線、資料表名稱。 |
| `reaction.php` | 接收端：檢查後寫入資料庫。 |
| `install.php` | 建立資料表。 |
| `test/ui-reaction-demo-11-25-26.html` | 測試頁：多組反應、各種按鈕樣式、違反規則，右邊即時顯示送出結果。 |
| `test/records.php` | 測試用：看最近寫入的資料與各反應的數量。 |

## 安裝

1. 修改 `config.php` 的資料庫帳號密碼與前綴。
2. 用瀏覽器開啟 `install.php`，按「建立資料表」。資料表已經存在時不會改動。
3. 開啟 `test/ui-reaction-demo-11-25-26.html` 點按鈕，再到 `test/records.php` 確認資料寫進去了。
4. 正式上線前，自行刪除或限制存取 `install.php` 與 `test/` 資料夾。程式不會自己改名或刪除。

需求：PHP 7.4 以上（PDO、pdo_mysql、mbstring），MariaDB 10.0 以上。

## 快速開始

```html
<link rel="stylesheet" href="https://cdn.jsdelivr.net/npm/bootstrap-icons@1.11.3/font/bootstrap-icons.min.css">

<script>window.UiReactionConfig = { sendUrl: '/php-integrated/ui-reaction/reaction.php' };</script>

<template id="rx-default">
  <reaction-item rid="clear"   label="看懂了"       icon="emoji-smile"></reaction-item>
  <reaction-item rid="confuse" label="有點亂"       icon="emoji-neutral"></reaction-item>
  <reaction-item rid="more"    label="想看更多例子" icon="plus-circle"></reaction-item>
</template>

<ui-reaction topic="lesson3-part1" source="rx-default" title="這段你覺得？"></ui-reaction>
<ui-reaction topic="lesson3-part2" source="rx-default" title="這段你覺得？"></ui-reaction>

<script src="/php-integrated/ui-reaction/ui-reaction.js"></script>
```

- `topic` 是這組反應屬於網頁的哪一部分，同一頁不能重複。
- 反應清單寫在一個 `<template>` 裡，各組用 `source` 引用；也可以直接把 `<reaction-item>` 寫在 `<ui-reaction>` 裡。
- `send-url` 寫在全域設定 `UiReactionConfig` 就不用每組重寫；元件自己寫的 `send-url` 優先。

## 前端屬性

### `<ui-reaction>`

| 屬性 | 預設 | 說明 |
| --- | --- | --- |
| `topic` | 必填 | 這組反應屬於網頁的哪一部分，最長 100 個字；同一頁不能重複。 |
| `send-url` | 全域設定 | 送出的網址；省略時用 `window.UiReactionConfig.sendUrl`。 |
| `source` | 無 | `<template>` 的 id，從中複製反應清單。名稱同 ui-cards。 |
| `title` | 無 | 按鈕列前面的提示文字。 |
| `show` | `both` | `both` 圖示加文字、`icon` 只有圖示（文字變成滑鼠提示）、`text` 只有文字。 |
| `button-style` | `outline` | `outline`、`fill`、`soft`、`square`。名稱同 ui-cards 的 `tag-style`。 |
| `color` | `key` | 按鈕顏色，色票名稱或色碼。 |
| `size` | `md` | `sm`、`md`、`lg`。 |
| `align` | `left` | `left`、`center`、`right`。 |

### `<reaction-item>`

| 屬性 | 預設 | 說明 |
| --- | --- | --- |
| `rid` | 必填 | 反應 id：英文、數字與 `_ - : .`，最長 60 個字；同一組不能重複。 |
| `label` | 必填 | 反應名稱，最長 120 個字。顯示在按鈕上，也會送到後端。 |
| `icon` | 無 | Bootstrap Icons 名稱，`emoji-smile` 或 `bi-emoji-smile` 皆可。 |
| `color` | 同整組 | 只改這個按鈕的顏色。 |

## 點擊與送出

- 每點一次送出一筆。同一個按鈕 1 秒內連點只算一次，冷卻中的點擊直接忽略。
- 點擊後按鈕輕彈一下、圖示變成勾號，1 秒後恢復。沒有「已選」狀態。
- 只送不收，不顯示數量。
- 送出時用 `fetch` 加 `keepalive`，使用者點完馬上換頁也送得到。
- 網路失敗或伺服器錯誤（5xx）時，先存在瀏覽器裡，下次載入有反應按鈕的頁面時自動重送。欄位錯誤（4xx）重送也沒用，直接放棄並在主控台提醒。

送出的資料（POST，JSON）：

| 欄位 | 說明 |
| --- | --- |
| `topic`、`rid`、`label` | 元件與反應的屬性。 |
| `page_url` | 完整網址 `location.href`，包含查詢字串與 `#` 後面的部分。 |
| `visitor_id` | 匿名訪客代號，第一次點擊時由瀏覽器產生，存在 localStorage。 |
| `client_time` | 瀏覽器的點擊時間，僅供參考。 |

## 事件

| 事件 | `detail` | 時機 |
| --- | --- | --- |
| `reaction:send` | `topic`、`rid`、`label` | 點擊、開始送出。 |
| `reaction:sent` | `topic`、`rid`、`ok`、`status`、`response` | 收到伺服器回應或送出失敗。 |

## 後端

### config.php

| 設定 | 說明 |
| --- | --- |
| `db_host`、`db_port`、`db_name`、`db_user`、`db_pass` | 資料庫連線。 |
| `prefix` | 資料表前綴，實際的資料表是「前綴 + reactions」，例如 `sa_reactions`。只能用小寫英文、數字與底線，最長 20 個字。前綴只寫在伺服器上，前端改不到。 |
| `allowed_origins` | 允許送出反應的網域。空陣列表示只接受和 `reaction.php` 同一個網域的網頁。 |
| `rate_window`、`rate_per_visitor`、`rate_per_ip` | 防灌票：同一個訪客在 60 秒內最多 30 筆；同一個 IP 最多 600 筆（教室常共用 IP，所以放寬）。 |

### reaction.php 的檢查

| 情況 | 回應 |
| --- | --- |
| 不是 POST | 405 |
| 沒有來源網域，或來源網域不在允許清單 | 403 |
| 內容不是 JSON，或欄位格式、長度不對 | 400，`error` 列出所有問題 |
| 超過防灌票上限 | 429 |
| 資料庫錯誤 | 500，詳細原因寫進 PHP 錯誤紀錄，不回傳給前端 |
| 成功 | 200，`{ "ok": true, "id": 新編號 }` |

- 只用一個 PDO 連線，連線後執行 `SET time_zone = '+08:00'`。
- 一律用預處理語句寫入。
- `created_at` 是伺服器收到的時間（台灣時間）；`client_time` 轉成台灣時間另存。失敗重送時，兩者會不同。
- IP 存原始值（`REMOTE_ADDR`）。

### 資料表

| 欄位 | 型別 | 說明 |
| --- | --- | --- |
| `id` | BIGINT UNSIGNED 自動遞增 | 主鍵 |
| `topic` | VARCHAR(100) | 網頁的哪一部分 |
| `rid` | VARCHAR(60) | 反應 id |
| `label` | VARCHAR(120) | 反應名稱 |
| `page_url` | VARCHAR(2048) | 完整網址 |
| `url_hash` | CHAR(40) | 網址的 sha1，用來依網址查詢 |
| `visitor_id` | CHAR(36) | 匿名訪客代號 |
| `ip` | VARCHAR(45) | 來源 IP |
| `user_agent` | VARCHAR(255) | 瀏覽器資訊 |
| `client_time` | DATETIME | 瀏覽器時間（台灣時間） |
| `created_at` | DATETIME | 伺服器時間（台灣時間） |

索引：`topic` 加 `rid`、`created_at`、`url_hash`、`visitor_id` 加 `created_at`。MariaDB 10.0 預設的索引上限是 767 位元組，utf8mb4 一個字最多 4 位元組，所以 `topic` 用 100 字、`rid` 用 60 字（聯合索引 640 位元組）；完整網址太長不建索引，改用雜湊值。

## 規則

違反下列任何一條，整組按鈕不顯示，並在主控台印出紅字錯誤。

| 情況 |
| --- |
| 沒有 `topic`，或超過 100 個字 |
| 同一頁有兩組 `topic` 相同（兩組都不顯示） |
| 沒有 `send-url`，也沒有 `window.UiReactionConfig.sendUrl` |
| `source` 找不到或不是 `<template>`；同時有 `source` 和 `<reaction-item>` |
| 沒有任何反應 |
| `rid` 沒寫、格式不對，或同一組重複 |
| `label` 沒寫，或超過 120 個字 |
| `show`、`button-style`、`size`、`align` 的值不在清單裡 |

## 授權

MIT License

Copyright (c) 2026 studyadvice

Permission is hereby granted, free of charge, to any person obtaining a copy of this software and associated documentation files (the "Software"), to deal in the Software without restriction, including without limitation the rights to use, copy, modify, merge, publish, distribute, sublicense, and/or sell copies of the Software, and to permit persons to whom the Software is furnished to do so, subject to the following conditions:

The above copyright notice and this permission notice shall be included in all copies or substantial portions of the Software.

THE SOFTWARE IS PROVIDED "AS IS", WITHOUT WARRANTY OF ANY KIND, EXPRESS OR IMPLIED, INCLUDING BUT NOT LIMITED TO THE WARRANTIES OF MERCHANTABILITY, FITNESS FOR A PARTICULAR PURPOSE AND NONINFRINGEMENT. IN NO EVENT SHALL THE AUTHORS OR COPYRIGHT HOLDERS BE LIABLE FOR ANY CLAIM, DAMAGES OR OTHER LIABILITY, WHETHER IN AN ACTION OF CONTRACT, TORT OR OTHERWISE, ARISING FROM, OUT OF OR IN CONNECTION WITH THE SOFTWARE OR THE USE OR OTHER DEALINGS IN THE SOFTWARE.
