# ui-week

`<ui-week>` 是週行事曆：上方是 App 列與週次，左側是分類與本週行程清單，右側是七天（或自訂天數）× 時段的格線。行程依時間排進格子，時間重疊時自動並排。適合讀書計畫、課表、雅思口說 Part 1 的作息題、聽力 Section 1 的預約與改期情境。

- **播放**：`new` 的行程依序從上方落入；`move-to` 的行程從舊時段滑到新時段，舊位置留下「已改期」的虛線框。
- **詳細內容**：點行程或左側清單，右側抽屜顯示時間、地點、分類與內文。內文載入時只搬一次，可以放任何 HTML 與其他元件。
- **外部加入**：`hold` 的行程先待命，由 `add()` 或 link-when（`do="add"`）加入。
- **一次換整組主題**：`theme` 一次套用配色、圖示、App 名稱與介面語言，每一項都能再用屬性覆寫。

單一檔案，CSS 由 JS 自動注入，不使用 Shadow DOM。顏色一律實色，不使用透明度。畫面是自創的通用介面，不模仿任何真實產品。

| 檔案 | 標籤 | 用途 |
| --- | --- | --- |
| `ui-week.js` | `<ui-week>`、`<wk-event>`、`<wk-cat>` | 週行事曆。 |
| `ui-week-demo-11-28-26.html` | | 範例四則：讀書計畫與改期、診所改約、外部加入、六種主題。 |

## 快速開始

```html
<ui-week week-label="11 月 23 日 – 29 日" today="週三" open-item replay>
  <wk-cat name="上課" color="indigo"></wk-cat>
  <wk-event day="週一" start="9:00" end="10:30" title="寫作課" cat="上課" location="301 教室">帶 Task 2 草稿。</wk-event>
  <wk-event day="週二" start="14:00" end="15:30" title="口說練習" cat="上課" move-to="週四 15:00"></wk-event>
  <wk-event day="週五" start="9:00" end="12:00" title="全真模考" new></wk-event>
</ui-week>

<script src="https://cdn.jsdelivr.net/gh/studyadvice/openbox@main/wk/ui-week.js"></script>
```

## 行程 wk-event

| 屬性 | 說明 |
| --- | --- |
| `day` | 哪一天：`days` 裡的名稱（可以只寫開頭，例如 `Mon`），或 1 到天數的序號。 |
| `start`、`end` | 開始與結束時間：`9`、`9:30`、`13:05`、`1:30 pm` 都可以。沒寫 `end` 時用 `dur`（分鐘，預設 60）。 |
| `title`、`location`、`note` | 標題、地點、標題下方的短文字。 |
| `cat` | 分類名稱，顏色取自同名的 `<wk-cat>`；沒有定義的分類自動配色。 |
| `color`、`icon` | 個別指定顏色、右上角圖示（Bootstrap Icons 的 `bi-` 名稱，頁面要載入 bootstrap-icons 的 CSS）。 |
| `new` | 播放時依原始碼順序落入。 |
| `move-to` | 播放時改到新時段，寫 `週四 15:00`、`Thu`（只換日）或 `15:00`（只換時間），長度不變。 |
| `hold`、`id` | 待命，由 `add()` 加入。 |

標籤之間的內容是詳細內文。

## 分類 wk-cat

`<wk-cat name="上課" color="indigo">` 定義分類名稱與顏色，會列在左側。

## 什麼時候可以重來

只要用 `add()` 加入過行程，行事曆就不能重來：「再播一次」不會出現，`reset()` 只會在主控台提醒。沒有 `new` 與 `move-to` 時不需要播放，一開始就可以點。

## 主題 theme

| `theme` | 強調色 | 圖示 | App 名稱 | 介面語言 |
| --- | --- | --- | --- | --- |
| `default` | key | 月曆 | 行事曆 | 中文 |
| `school` | indigo | 學士帽 | Class Timetable | 英文 |
| `clinic` | green | 十字 | Clinic Diary | 英文 |
| `fitness` | energetic | 啞鈴 | Gym Schedule | 英文 |
| `travel` | blue | 飛機 | Trip Planner | 英文 |
| `work` | playful | 公事包 | Team Calendar | 英文 |

## ui-week 屬性

**日期與時段**

| 屬性 | 預設 | 說明 |
| --- | --- | --- |
| `days` | 依介面語言 | 欄位名稱，用 `\|` 分隔，可以自訂天數，例如 `Day 1\|Day 2\|Day 3`。 |
| `weekdays` | 關 | 只顯示前五天。 |
| `dates` | 無 | 每一天的日期，用 `\|` 分隔。 |
| `today` | 無 | 標出今天，寫名稱或序號。 |
| `now` | 無 | 在格子上畫出現在時間的紅線，例如 `週三 13:20`。 |
| `from`、`to` | 8、20 | 顯示的時段（整點）。 |
| `hour-height` | 自動 | 一小時的高度（px）。沒寫時讓整個時段剛好放進畫面，太擠時改用捲動。 |
| `time-format` | 24 | 寫 `12` 改用 am、pm。 |
| `week-label` | 無 | 上方的週次文字。 |

**播放**

| 屬性 | 預設 | 說明 |
| --- | --- | --- |
| `trigger` | click | `click` 點畫面開始、`auto` 捲到畫面中自動開始、`none` 只由 link-when 或程式啟動。 |
| `delay` | 300 | `trigger="auto"` 時，出現後等幾毫秒再開始。 |
| `interval` | 900 | 每個動作之間的間隔（毫秒）。 |
| `open-item` | 關 | 播放結束時打開最後一個落入或改期的行程。 |
| `replay`、`hint`、`replay-hint` | 關、點擊開始、再播一次 | 重播按鈕與提示文字。 |
| `reveal-targets`、`remove-targets` | 無 | 播放完結後要顯示或刪除的元素，逗號分隔；只寫 id 可以省略 `#`。link-when 的 `event="done"` 也對應這個時間點。 |

**版面與外觀**

| 屬性 | 預設 | 說明 |
| --- | --- | --- |
| `canvas-width`、`canvas-height` | 1200、680 | 設計畫面的大小，寬 820 到 1600、高 500 到 900，再依可用寬度等比縮放。 |
| `width` | 同 `canvas-width` | 顯示寬度（px）。 |
| `side-width`、`detail-width` | 250、360 | 左側欄與詳細抽屜的寬度。 |
| `hide-top`、`hide-side`、`hide-agenda` | 顯示 | 隱藏上方列、左側欄、本週行程清單。 |
| `theme`、`app-name`、`app-icon`、`user` | | 主題、App 名稱、圖示、右上角頭像文字。 |
| `accent`、`accent2`、`bg`、`panel`、`text-color` | | 顏色，可以寫色票名稱或 `#RRGGBB`，請不要寫 `rgb()` 或顏色英文名稱。 |

**介面文字**：`ui-lang` 切換 `zh` 或 `en`，也可以逐項覆寫：`today-label`、`views`（用 `|` 分隔）、`agenda-title`、`cats-title`、`close-label`、`empty-text`、`moved-label`、`none-text`。

## 方法

| 方法 | 說明 |
| --- | --- |
| `play()` | 開始播放；link-when 的 `do="play"`（預設）會呼叫它。 |
| `add(ids)` | 加入待命行程，`ids` 可以是陣列或逗號分隔，省略時加入下一個；link-when 的 `do="add"`。 |
| `openEvent(id)` | 打開某個行程的詳細內容。 |
| `reset()` | 回到起點；不能重來時回傳 `false`。 |
| `heldCount`、`done` | 還沒加入的待命行程數、是否已播完（唯讀）。 |

## 授權

MIT License

Copyright (c) 2026 studyadvice

Permission is hereby granted, free of charge, to any person obtaining a copy of this software and associated documentation files (the "Software"), to deal in the Software without restriction, including without limitation the rights to use, copy, modify, merge, publish, distribute, sublicense, and/or sell copies of the Software, and to permit persons to whom the Software is furnished to do so, subject to the following conditions:

The above copyright notice and this permission notice shall be included in all copies or substantial portions of the Software.

THE SOFTWARE IS PROVIDED "AS IS", WITHOUT WARRANTY OF ANY KIND, EXPRESS OR IMPLIED, INCLUDING BUT NOT LIMITED TO THE WARRANTIES OF MERCHANTABILITY, FITNESS FOR A PARTICULAR PURPOSE AND NONINFRINGEMENT. IN NO EVENT SHALL THE AUTHORS OR COPYRIGHT HOLDERS BE LIABLE FOR ANY CLAIM, DAMAGES OR OTHER LIABILITY, WHETHER IN AN ACTION OF CONTRACT, TORT OR OTHERWISE, ARISING FROM, OUT OF OR IN CONNECTION WITH THE SOFTWARE OR THE USE OR OTHER DEALINGS IN THE SOFTWARE.
