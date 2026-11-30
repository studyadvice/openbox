# ui-inbox

`<ui-inbox>` 是可完全自訂的收件匣介面與收信動畫：清單先顯示既有項目，鈴鐺搖晃、未讀數加一，新項目從頂端滑入並亮起；點開項目在右側閱讀窗格顯示內文。介面文字、側欄資料夾、欄位、頭像、側欄與閱讀窗格寬度都能自訂，可以當郵件、單字表、學習報告、回饋清單使用。

信裡可以放 `ui-btn`、`mini-table`、`ui-chart`，以及 [studyadvice/extras](https://github.com/studyadvice/extras) 的 `treasure-chest`、`ui-opener` 等動畫。元件外的 `ui-btn` 可以把待命的項目送進來，也可以把一封信的內容寄到頁面上的 div、`<ui-cards>` 的卡片或 `<template>` 裡；有 `key` 的附件可以點，交給 `link-when` 決定要做什麼。

單一檔案，CSS 由 JS 自動注入，不使用 Shadow DOM。顏色一律實色，不使用透明度。畫面是自創的通用介面，不模仿任何真實產品。

| 檔案 | 標籤 | 用途 |
| --- | --- | --- |
| `ui-inbox.js` | `<ui-inbox>`、`<inbox-item>`、`<inbox-folder>`、`<inbox-attach>` | 收件匣介面與收信動畫。 |
| `ui-inbox-demo-11-30-26.html` | | 範例七則：隱藏資料夾區並寄信到 div、卡片與 template；點窗格外面關閉；單字表、學習報告與圖表、外部送信、附件開寶箱、信裡播放片頭。 |

## 目錄

- [快速開始](#快速開始)
- [項目 inbox-item](#項目-inbox-item)
- [側欄 inbox-folder](#側欄-inbox-folder)
- [信裡放其他元件](#信裡放其他元件)
- [附件 inbox-attach](#附件-inbox-attach)
- [從外部送信進來](#從外部送信進來)
- [把信寄到頁面上](#把信寄到頁面上)
- [什麼時候可以重來](#什麼時候可以重來)
- [ui-inbox 屬性](#ui-inbox-屬性)
- [方法](#方法)
- [授權](#授權)

## 快速開始

```html
<ui-inbox replay>
  <inbox-item from="王老師" subject="本週口說作業" time="昨天" unread>請在週五前完成 Part 1 錄音。</inbox-item>
  <inbox-item from="教務處" subject="期中考時間公告" time="11月25日">考試地點在 B203。</inbox-item>
  <inbox-item new from="成績中心" subject="你的成績已公布">恭喜！口說 7.0，寫作 6.5。</inbox-item>
</ui-inbox>

<script src="https://cdn.jsdelivr.net/gh/studyadvice/openbox@main/ibx/ui-inbox.js"></script>
```

畫面先以 `canvas-width`（預設 960）× 560 排版，再依可用寬度等比縮放，放進較窄的欄位也不會跑版。

## 項目 inbox-item

每個 `<inbox-item>` 是清單上的一項，標籤之間的內容就是內文，可以寫任何 HTML 與其他元件。

- **既有項目**：沒有 `new`、`hold`，一開始就在清單上，依原始碼順序由上往下排。
- **新項目**（`new`）：播放時依原始碼順序一個一個抵達，最後抵達的排在最上面。
- **待命項目**（`hold`）：不在清單上，播放時也不會抵達，等外部送進來，見[從外部送信進來](#從外部送信進來)。
- **沒有內文的項目**：標籤之間是空的、也沒有 `attach` 時，點了只會標為已讀，不打開閱讀窗格；已經打開的窗格會關上。要照樣打開請在 `<ui-inbox>` 加 `open-empty`。

| 屬性 | 預設 | 說明 |
| --- | --- | --- |
| `new` | 無 | 播放時抵達。 |
| `hold` | 無 | 待命，由外部送進來。要被指定送出時請加 `id`。 |
| `from` | `default-from` | 清單第一欄的名稱，例如寄件人或單字。 |
| `subject` | `default-subject` | 主旨。 |
| `time` | 新項目為 `new-time` | 右側的短文字，例如「昨天」、「B2」。 |
| `email` | 無 | 只在閱讀窗格顯示。 |
| `unread` | 無 | 既有項目顯示成未讀，並算進起始未讀數。新項目與待命項目一律未讀。 |
| `star` | 無 | 加上星號。 |
| `attach` | 無 | 在內文最後顯示一個不能點的附件；寫檔名時顯示檔名。要可以點的附件請用 `<inbox-attach>`。 |
| `color` | 依名稱自動 | 頭像顏色。 |
| `avatar` | `from` 的第一個字 | 頭像文字，可以寫符號。 |
| `avatar-icon` | 無 | 頭像改用圖示，例如 `bi-pencil`。 |
| `preview` | 自動 | 清單上的灰色摘要。沒寫時取內文的文字，略過按鈕、表格、圖片與其他元件。 |

## 側欄 inbox-folder

```html
<inbox-folder icon="bi-book" active>今日單字</inbox-folder>
<inbox-folder icon="bi-star" count="3">重點字</inbox-folder>
<inbox-folder icon="bi-check2-circle">已熟記</inbox-folder>
```

- 資料夾只是畫面的一部分，點了不會切換清單。
- `active` 的資料夾會反白，旁邊顯示未讀數，名稱也是清單上方的標題；沒寫時第一個是 `active`。
- `count` 在其他資料夾旁顯示固定的數字。
- `sent` 指定寄件備份資料夾：用 `send()` 寄過信之後，這個資料夾變成粗體。沒寫 `sent` 時，用第一個圖示是 `send` 或 `bi-send` 開頭的資料夾；預設的五個資料夾裡是「寄件備份」。
- `icon` 可以寫 Bootstrap Icons（`bi-` 開頭，頁面要載入 bootstrap-icons 的 CSS），也可以寫內建的 `inbox`、`star`、`starO`、`send`、`draft`、`trash`、`book`、`mail`；都沒有時顯示名稱的第一個字。
- 沒寫 `<inbox-folder>` 時，使用郵件的五個資料夾，第一個的名稱是 `folder-name`。

## 信裡放其他元件

載入時，每一項的內文只搬一次到閱讀窗格裡各自的常駐頁面，之後開信只切換顯示，內容不再移出頁面。所以：

- 頁面上永遠只有一份內容，`id` 不會重複，`target`、`mini-table-id` 指向信裡或信外都可以。
- 元件的狀態會保留，切換到別封再回來，展開過的提示還是展開的，動畫也不會被打斷。
- 點內文時收件匣不攔截，按鈕、連結、表格徽章都能正常操作；內文可以選字，太長時在窗格裡捲動。
- 畫面是整張等比縮放，信裡的元件也會跟著縮放；空間不夠時，用 `reader-width="full"` 或加大 `canvas-width`。

| 元件 | 放進信裡 | 說明 |
| --- | --- | --- |
| `ui-btn`（ui-plus.js） | 可以 | 重來時用 `UiBtn.reset()` 一起還原。 |
| `mini-table` | 可以 | 搭配 ui-btn 的 `mini-table-id` 揭曉儲存格。 |
| `ui-chart` | 可以 | 打開信件時才畫出來；預設高 320px，建議搭配 `reader-width="full"`。 |
| `treasure-chest`、`cycling-sprint` | 可以 | 請寫 `trigger="none"` 由 link-when 觸發，或 `trigger="click"`。放在信裡時不要用 `trigger="auto"`。 |
| `ui-opener` | 可以 | 寫 `autoplay="false"`，由 link-when 的 `do="restart"` 播放。 |
| `rect-weave` | 可以 | 載入時就開始畫線，打開信件時通常已經畫完；用 link-when 的 `do="replay"` 重播，或寫 `no-animation`。 |

## 附件 inbox-attach

```html
<inbox-item new from="王老師" subject="本週獎勵">
  <p>恭喜完成本週練習！</p>
  <inbox-attach key="chest" icon="bi-gift">本週獎勵.box</inbox-attach>
  <inbox-attach>講義.pdf</inbox-attach>
</inbox-item>

<treasure-chest id="chest" hidden trigger="none"><chest-prize>Band 7.0 達成！</chest-prize></treasure-chest>
<link-when source="#box" event="ui-inbox:attach" detail-match="key:chest" target="#chest" do="play" enter="pop"></link-when>
```

- `<inbox-attach>` 寫在內文的哪裡，就顯示在哪裡；一封信可以有很多個。`icon` 寫法同資料夾，沒寫時是迴紋針。
- 有 `key` 的附件可以點：外框是強調色，點了打勾，並在 `<ui-inbox>` 上發出會冒泡的 `ui-inbox:attach` 事件，`e.detail` 含 `key`、`name`（附件文字）、`id`、`index`、`from`、`subject`。
- link-when 用 `event="ui-inbox:attach"` 搭配 `detail-match="key:…"` 分辨是哪一個附件，`target` 與 `do` 決定要做什麼：打開寶箱（`do="play"`）、播放片頭（`do="restart"`）、顯示提示（`do="show"`）等。
- link-when 預設只觸發一次；同一個附件要能重複觸發，請在 link-when 寫 `once="false"`。
- 沒有 `key` 的附件只是裝飾，不能點。

## 從外部送信進來

```html
<ui-inbox id="box">
  <inbox-item from="教務處" subject="期末報告繳交方式" time="昨天">請上傳 PDF。</inbox-item>
  <inbox-item hold id="card" from="王老師" subject="Part 2 題卡">Describe a place you would like to visit.</inbox-item>
  <inbox-item hold id="extra" from="助教" subject="加分題">用 resilient 寫一段短文。</inbox-item>
</ui-inbox>

<ui-btn inbox="box" inbox-item="card" inbox-open>送出題卡並打開</ui-btn>
<ui-btn inbox="box">每按一次送下一封</ui-btn>
```

需要載入 openbox 根目錄的 `ui-plus.js`。`ui-btn` 的三個屬性：

| 屬性 | 說明 |
| --- | --- |
| `inbox` | 收件匣的 `id`，`#` 可省略。 |
| `inbox-item` | 要送出的待命項目 `id`，逗號或空白分隔，依序抵達。沒寫時每按一次送出下一個待命項目。 |
| `inbox-open` | 送達後打開最後一封。收件匣有 `cursor` 時，游標會移過去點開。 |

- 抵達動畫和新項目相同：鈴鐺搖晃、滑入、未讀數加一，有 `toast` 時跳出通知卡。
- 收件匣正在播放時，會等播放結束再送。
- 每個待命項目只送一次。按鈕如果只負責送信，信都送完後自動停用；和 `target`、`toast` 等一起寫時，按鈕不會停用。
- link-when 的 `do="deliver"` 會送出下一個待命項目；用程式可以呼叫 `deliver('card')`。

## 把信寄到頁面上

```html
<ui-inbox id="box" hide-sidebar>
  <inbox-item from="王老師" subject="Part 2 題卡" send-to="board">
    <h5>Describe a place you would like to visit.</h5>
  </inbox-item>
  <inbox-item hold id="tip" from="助教" subject="提示" send-to="card-tip" send-mode="append">先講地點，再講原因。</inbox-item>
</ui-inbox>

<div id="board"></div>
<ui-cards><card-item id="card-tip" label="提示卡">控制在兩分鐘內。</card-item></ui-cards>

<ui-btn inbox="box" inbox-send>每按一次寄出下一封</ui-btn>
```

寄信是把一封信的內文**整段搬到**目標，頁面上仍然只有一份內容，信裡的 ui-btn、圖表等元件狀態都保留。收件匣畫面完全不動，不搖鈴、不跳通知卡，也不打開閱讀窗格；閱讀窗格裡那封信改成顯示 `sent-text`。

**寄出的方式**：只由外部觸發，開信或信抵達都不會自動寄。

- `<ui-btn inbox="box" inbox-send>`：需要載入 `ui-plus.js`。寫 `inbox-item` 時寄出指定的信，沒寫時每按一次寄出下一封。`inbox-send="board"` 會改用這個目標。
- link-when 的 `do="send"`：寄出下一封。
- 程式呼叫 `send(id, { to, mode })`。

**目標可以放在哪裡**

| 目標 | 結果 |
| --- | --- |
| 一般元素（div 等） | 內容放進元素裡。 |
| 自製元件子標籤裡的元素 | 可以，只要元件不使用 Shadow DOM（UIWorld 的元件都不使用）。寄出當下才找目標，所以元件把子標籤搬到別處也找得到。 |
| `<ui-cards>` 的 `<card-item>` | 內容放進卡片的內文區，不動標題、標籤與背面。卡片翻到背面時先翻回正面，外框閃一下強調色。`ui-cards.js` 還沒建好卡片時，內容先放進卡片，建立時一起整理進內文。 |
| `<template>` 裡的元素 | 可以，template 裡的 template 也找得到。內容放進 template 本身，只有**寄出之後**才複製出來的內容會有；寄出之前已經複製到頁面上的那幾份不會變。 |

- 頁面上和 template 裡有同一個 id 時，以頁面上的為準。
- 信裡有 `key` 的 `<inbox-attach>` 寄到頁面上之後照樣可以點，發出相同的 `ui-inbox:attach` 事件；複製自 template 的附件只是畫面，不能點。
- 有 `key` 的附件如果寄到會翻面的卡片（`flip`），點附件時卡片也會跟著翻面，建議寄到不翻面的卡片或一般元素。
- 寄出的內容包在 `<div class="ib-sent">` 裡，外觀交給目標所在的頁面樣式。
- 側欄看得見時，寄出後寄件備份資料夾改成粗體（見[側欄 inbox-folder](#側欄-inbox-folder) 的 `sent`）；`sidebar="narrow"` 只剩圖示，圖示改用較亮的文字色。
- 每封信只寄一次。`hold` 的信寄出後就不能再送進清單；已經送進清單的 `hold` 信不能再寄。
- 寄出時在 `<ui-inbox>` 上發出會冒泡的 `ui-inbox:send` 事件，`e.detail` 含 `id`、`to`、`kind`（`card` 或 `element`）、`mode`、`inTemplate`、`from`、`subject`、`button`。

| `inbox-item` 屬性 | 預設 | 說明 |
| --- | --- | --- |
| `send-to` | 無 | 寄信目標的 id，`#` 可省略。 |
| `send-mode` | replace | `replace` 取代目標原本的內容（卡片只取代內文區）；`append` 接在原內容後面。 |

## 什麼時候可以重來

只要**用外部送過信**、**寄過信**，或**點過有 `key` 的附件**，動作就已經影響到收件匣外面，收件匣不能再重來：「再收一次」不會出現，呼叫 `reset()` 只會在主控台提醒。

其他情況可以重來：清單回到起點，完結後顯示或刪除的元素還原，信裡的 ui-btn 也用 `UiBtn.reset()` 一起還原。

## ui-inbox 屬性

**播放**

| 屬性 | 預設 | 說明 |
| --- | --- | --- |
| `trigger` | click | `click` 點畫面開始；`auto` 捲動到畫面中自動開始；`none` 只由 link-when 或程式啟動。沒有新項目時不需要播放，一開始就能點開。 |
| `delay` | 300 | `trigger="auto"` 時，出現後等幾毫秒再開始。 |
| `interval` | 1200 | 多個新項目之間的間隔（毫秒），最少 600。 |
| `toast` | 關 | 每個項目抵達時，右上角滑出通知卡。 |
| `open-item` | 關 | 播放結束時打開最後抵達的項目。 |
| `cursor` | 關 | 顯示游標移過去點開的動作；寫了就會打開，不必再加 `open-item`。 |
| `replay` | 關 | 完結後下方出現重播按鈕。 |
| `hint`、`replay-hint` | 點擊收信、再收一次 | 提示文字與重播按鈕文字。 |
| `reveal-targets`、`remove-targets` | 無 | 播放完結後要顯示或刪除的元素，逗號分隔；只寫 id 可以省略 `#`，也可以寫選擇器。 |

**版面**

| 屬性 | 預設 | 說明 |
| --- | --- | --- |
| `canvas-width` | 960 | 設計畫面的寬度，720 到 1600。越寬，清單與閱讀窗格的空間越大。 |
| `canvas-height` | 560 | 設計畫面的高度，360 到 1200。 |
| `list-scroll` | 關 | 清單可以上下捲動，適合項目很多的收件匣。 |
| `width` | 同 `canvas-width` | 顯示寬度（px），放在較窄的容器裡會自動縮小。 |
| `sidebar` | medium | 側欄寬度：`narrow`（72px，只剩圖示）、`medium`（200px）、`wide`（260px）、`none`（不顯示）。 |
| `hide-sidebar` | 關 | 完全隱藏左側的撰寫按鈕與資料夾區，清單貼齊左邊，等同 `sidebar="none"`；兩個都寫時以這個為準。`active` 資料夾的名稱仍是清單上方的標題。 |
| `reader-width` | medium | 閱讀窗格佔右側的比例：`narrow` 50%、`medium` 62%、`wide` 78%、`full` 100%（右上角變成「返回」）。 |
| `close-outside` | 關 | 閱讀窗格打開時，點窗格以外的地方（清單空白處、側欄、上方列、元件外面）就關閉；點清單上的其他項目仍是換信。播放中不會關閉。 |
| `open-empty` | 關 | 沒有內文的項目預設點了只標為已讀，不打開閱讀窗格；寫了這個屬性才照樣打開，並顯示 `empty-text`。 |
| `density` | normal | 列高：`compact` 52px、`normal` 62px、`roomy` 72px。 |
| `filler` | auto | 骨架列數量；`auto` 補到清單看得見的列數，`0` 不補。 |
| `filler-max` | 無 | `filler="auto"` 時最多補幾列。 |
| `unread` | 自動 | 起始未讀數；沒寫時等於既有項目裡 `unread` 的數量。 |

**欄位與上方列**

| 屬性 | 預設 | 說明 |
| --- | --- | --- |
| `show-check`、`show-star`、`show-avatar`、`show-preview` | 顯示 | 寫 `="false"` 拿掉勾選框、星號、頭像、灰色摘要。 |
| `hide-search`、`hide-bell`、`hide-user`、`hide-compose` | 顯示 | 隱藏搜尋框、鈴鐺、右上角頭像、撰寫按鈕。 |
| `app-name` | Mailbox | 左上角名稱。 |
| `app-icon` | 信封 | 左上角圖示，寫法同資料夾。 |
| `user` | 我 | 右上角頭像取第一個字；閱讀窗格顯示在 `to-label` 後面。 |

**介面文字**

| 屬性 | 預設 |
| --- | --- |
| `folder-name` | 收件匣（沒寫 `<inbox-folder>` 時的第一個資料夾） |
| `search-label` | 搜尋郵件 |
| `compose-label` | 撰寫 |
| `toast-label` | 新郵件 |
| `count-unit` | 封（清單上方的「共 N 封」） |
| `to-label` | 寄給 |
| `close-label`、`back-label` | 關閉、返回（`reader-width="full"` 時用返回） |
| `empty-text` | （沒有內文）（寫了 `open-empty` 才會用到） |
| `sent-text` | （內容已寄到其他位置）（信寄出之後，閱讀窗格顯示的文字） |
| `default-from`、`default-subject` | 寄件人、（無主旨） |
| `new-time` | 剛剛 |

**配色**：`bg`（外框，預設 `base`）、`panel`（清單與閱讀窗格，預設 `bg-alternative`）、`accent`（強調色，預設 `key`）、`text-color`（預設 `shell`）、`badge-color`（未讀徽章，預設 `red`）、`user-color`（右上角頭像，預設 `violet`）。可以寫色票名稱或 `#RRGGBB` 色碼；深淺是用混色算出來的，請不要寫 `rgb()` 或顏色英文名稱。

## 方法

| 方法 | 說明 |
| --- | --- |
| `play()` | 開始播放，link-when 的 `do="play"`（預設）會呼叫它。 |
| `reset()` | 回到待機；不能重來時回傳 `false`。 |
| `deliver(ids, { open })` | 送出待命項目，`ids` 可以是陣列或逗號分隔的字串，省略時送下一個。 |
| `send(id, { to, mode })` | 把一封信的內文搬到目標，見[把信寄到頁面上](#把信寄到頁面上)；省略 `id` 時寄出下一封，回傳寄出的封數。 |
| `sendCount` | 還可以寄出的信數（唯讀）。 |
| `openItem(id)` | 打開清單上的某一項；沒有內文的項目只標為已讀（除非有 `open-empty`）。 |
| `heldCount` | 還沒送出、也還沒寄出的待命項目數（唯讀）。 |
| `locked` | 是否已經不能重來（唯讀）。 |

link-when 的 `event="done"` 對應播放完結。`ui-inbox.js` 與 `link-when.js` 誰先載入都可以。

## 授權

MIT License

Copyright (c) 2026 studyadvice

Permission is hereby granted, free of charge, to any person obtaining a copy of this software and associated documentation files (the "Software"), to deal in the Software without restriction, including without limitation the rights to use, copy, modify, merge, publish, distribute, sublicense, and/or sell copies of the Software, and to permit persons to whom the Software is furnished to do so, subject to the following conditions:

The above copyright notice and this permission notice shall be included in all copies or substantial portions of the Software.

THE SOFTWARE IS PROVIDED "AS IS", WITHOUT WARRANTY OF ANY KIND, EXPRESS OR IMPLIED, INCLUDING BUT NOT LIMITED TO THE WARRANTIES OF MERCHANTABILITY, FITNESS FOR A PARTICULAR PURPOSE AND NONINFRINGEMENT. IN NO EVENT SHALL THE AUTHORS OR COPYRIGHT HOLDERS BE LIABLE FOR ANY CLAIM, DAMAGES OR OTHER LIABILITY, WHETHER IN AN ACTION OF CONTRACT, TORT OR OTHERWISE, ARISING FROM, OUT OF OR IN CONNECTION WITH THE SOFTWARE OR THE USE OR OTHER DEALINGS IN THE SOFTWARE.
