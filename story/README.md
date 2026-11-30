# ui-storyboard

`<ui-storyboard>` 是分鏡控制台：用一份分鏡表集中寫好每一步要做的事，按一次「下一步」就同時指揮頁面上好幾個元件，例如卡片出現、文字開始播放、畫出一條連線。元件不使用 Shadow DOM，CSS 由 JS 自動注入。

link-when 處理「A 做完，B 自動接著做」的連鎖；分鏡控制台處理「你手動推進」的節奏。兩者可以並用。

| 檔案 | 標籤 | 用途 |
| --- | --- | --- |
| `ui-storyboard.js` | `<ui-storyboard>`、`<story-step>`、`<story-do>` | 分鏡控制台。 |
| `ui-storyboard-demo-11-25-26.html` | | 範例十則：基本與進場效果、指揮多個元件、wait-done、等事件自動前進、自動播放、兩種退回方式、跳步按鍵、搭配 ui-repeat 與 link-when、違反規則。 |

## 快速開始

```html
<ui-storyboard controls="always">
  <story-step label="開場" target="#title" do="play"></story-step>

  <story-step label="說明原因" target="#lines" do="next"></story-step>

  <story-step label="揭曉答案">
    <story-do target="#card-b" do="show" enter="pop"></story-do>
    <story-do target="#tbl" do="next" delay="600"></story-do>
  </story-step>
</ui-storyboard>

<script src="ui-storyboard.js"></script>
```

- 只做一件事的步驟，動作直接寫在 `<story-step>` 上。
- 做好幾件事的步驟，裡面放多個 `<story-do>`，屬性和 link-when 幾乎一樣。

## 屬性命名

同樣行為的屬性沿用既有元件的名稱：

| 屬性 | 沿用自 |
| --- | --- |
| `target`、`do`、`call`、`call-arg`、`delay`、`enter`、`enter-speed`、`exit-speed`、`source`、`event`、`detail-match` | link-when |
| `current` | arrow-flow |
| `loop` | ui-guide |
| `play-interval`、`play()`、`pause()` | ui-steps |
| `controls`、`controls-position` | ui-play |
| `persist`、`hotkeys` | ui-teaching-guide |
| `label` | ui-cards |
| `stay` | text-fx |
| `key-next`、`key-prev` | ui-play、ui-connect |

新名稱：`back`、`key-reset`、`key`（跳到這一步）、`scroll`、`undo`、`wait-done`。`wait-done` 沒有沿用 text-fx 的 `wait-fx`，因為 `wait-fx` 等的是自己的效果，`wait-done` 等的是上一個動作的目標。

## `<ui-storyboard>` 屬性

| 屬性 | 預設 | 說明 |
| --- | --- | --- |
| `current` | `0` | 載入時直接執行到第幾步。0 是什麼都還沒做。 |
| `loop` | 關 | 最後一步之後再按下一步，回到開頭。 |
| `play-interval` | 不設 | 設了就自動播放，每一步停留這麼多毫秒。單一步驟可用 `stay` 覆寫。 |
| `back` | `replay` | 退回一步的方式，見[退回一步](#退回一步)。 |
| `controls` | `none` | 控制列：`none` 不顯示、`hover` 滑鼠移到畫面邊緣才出現、`always` 一直顯示。 |
| `controls-position` | `bottom` | 控制列的位置：`bottom`、`top`。固定在視窗上，不跟著頁面捲動。 |
| `persist` | 關 | 重新整理後停在原本那一步。預設不保留，方便重錄。 |
| `key-next` | `ctrl+f20` | 下一步。 |
| `key-prev` | `ctrl+f21` | 上一步。 |
| `key-reset` | `ctrl+f22` | 回到開頭。 |
| `hotkeys` | 開 | `off` 關閉所有快捷鍵。 |

## `<story-step>` 屬性

| 屬性 | 說明 |
| --- | --- |
| `label` | 這一步的名稱，顯示在控制列上。 |
| `target`、`do` 等 | 只有一個動作時直接寫在這裡，屬性同 `<story-do>`。和 `<story-do>` 子元素不能同時使用。 |
| `stay` | 自動播放時，這一步停留多久（ms），覆寫 `play-interval`。 |
| `source`、`event` | 這一步的動作做完後，等 `source` 發出 `event` 就自動前進到下一步。`event` 預設 `done`，使用 link-when 的完成事件對照表。 |
| `detail-match` | 搭配 `source`：事件內容符合條件才前進，格式同 link-when，例如 `index:3, role:system`。 |
| `key` | 直接跳到這一步的按鍵，例如 `ctrl+shift+1`。往前跳時，中間的步驟會快速執行。 |
| `scroll` | 布林：執行這一步時，把第一個 `target` 捲到畫面中央。 |

## `<story-do>` 屬性

| 屬性 | 預設 | 說明 |
| --- | --- | --- |
| `target` | 必填 | 要指揮的元素（CSS 選擇器）。 |
| `do` | `play` | `play`、`next`、`reset`、`show`、`hide`、`scroll`，或目標身上任何方法名稱。目標是 ui-connect 時，`show`、`hide` 呼叫它自己的方法，和 link-when 一樣。 |
| `call`、`call-arg` | 不設 | 改為呼叫全域函式，目標當第一個參數，`call-arg` 當第二個參數。退回時不會還原。 |
| `delay` | `0` | 這一步開始後等多久才執行（ms）。 |
| `enter`、`enter-speed` | `fade`、`500` | `do="show"` 時的進場效果：`fade`、`slide-up`、`slide-down`、`zoom`、`pop`、`none`。 |
| `exit`、`exit-speed` | `none`、`400` | `do="hide"` 時的退場效果：`none`（直接隱藏）、`fade`、`collapse`。 |
| `undo` | 自動 | `back="undo"` 時退回要執行的動作，見下節。 |
| `wait-done` | 關 | 等同一步裡上一個動作的目標發出完成事件，才開始這個動作。用來排出「文字播完才畫線」這類順序。 |

一開始要隱藏的目標，寫上 `hidden` 即可，分鏡控制台會補上 `display:none`，避免元件自己的樣式蓋過 `hidden`。

## 退回一步

| `back` | 做法 | 適合 |
| --- | --- | --- |
| `replay`（預設） | 先把所有目標還原成載入時的樣子（隱藏的藏回去、元件呼叫 `reset()`），再從第 1 步快速執行到上一步。text-fx 這類有 `finish()` 的元件會直接跳到播完。 | 大部分情況。只要元件有 `reset()` 就正確。 |
| `undo` | 只把這一步的動作反向執行。 | 步驟很多、從頭重跑太慢時，或目標元件沒有 `reset()`。 |
| `none` | 不能退回，上一步的按鍵沒有作用。 | 單向的正式錄影。 |

`back="undo"` 時，`undo` 沒寫的預設反向動作：

| 原本的 `do` | 預設的 `undo` |
| --- | --- |
| `show` | `hide` |
| `hide` | `show` |
| `next` | `prev` |
| `play` | `reset` |
| 其他方法 | 沒有預設，必須寫 `undo`，例如 `do="increase" undo="decrease"` |

## 控制列

`controls` 打開時，畫面邊緣出現控制列：回到開頭、上一步、目前進度（例如「3 / 7」）、下一步、這一步的 `label`，以及按鍵提示。有 `play-interval` 時多一顆暫停鈕。錄影時可以用 OBS 裁掉，或設 `controls="none"` 只用導播按鍵。

## 快捷鍵

| 按鍵 | 動作 | 屬性 |
| --- | --- | --- |
| `Ctrl+F20` | 下一步 | `key-next` |
| `Ctrl+F21` | 上一步 | `key-prev` |
| `Ctrl+F22` | 回到開頭 | `key-reset` |
| 自訂 | 跳到某一步 | `<story-step key>` |

預設用一般鍵盤沒有的按鍵，給實體導播裝置使用，和其他元件不重複（lens-read 用 F13，ui-teaching-guide 用 F15 到 F17，ui-connect 用 F18、F19）。寫法不分大小寫、不分順序：單鍵（`f20`）、輔助鍵組合（`ctrl+shift+f20`）、非輔助鍵組合（`ctrl+alt+y+f6`），用 `|` 寫多組，例如 `ctrl+f20 | ctrl+alt+8`；`off` 停用。游標在輸入框裡時不作用。

## 方法與事件

| 方法 | 說明 |
| --- | --- |
| `next()`、`prev()` | 下一步、上一步。 |
| `goto(n)` | 跳到第 n 步。往前跳會快速執行中間的步驟，往回跳依 `back` 的方式處理。 |
| `reset()` | 回到第 0 步。 |
| `play()`、`pause()` | 自動播放與暫停（需要 `play-interval`）。 |
| `current`、`total` | 目前在第幾步、總步數（唯讀）。 |

| 事件 | `detail` | 時機 |
| --- | --- | --- |
| `storyboard:step` | `index`、`label`、`direction`（`next`、`prev` 或 `reset`） | 每次換步。 |
| `storyboard:end` | `total` | 執行完最後一步。link-when 的 `event="done"` 就是這個事件。 |

## 載入時機

分鏡控制台在整頁載入完成後才檢查目標。頁面上有 ui-repeat 時，會等它們都展開完，所以可以指揮 ui-repeat 產生的元素。目標是自訂元件時，會等元件定義好（最多 3 秒）再檢查方法。

## 規則

違反下列任何一條，整個分鏡控制台不運作、控制列不顯示，主控台印出紅字錯誤。

| 情況 |
| --- |
| 沒有任何 `<story-step>`，或某一步沒有任何動作 |
| `<story-step>` 上直接寫了 `target`，又同時有 `<story-do>` 子元素 |
| `target` 或 `source` 不是正確的選擇器，或找不到元素 |
| `do` 是方法名稱，但目標沒有這個方法；`do="feed"`（請用 link-when） |
| `call` 找不到全域函式 |
| `back`、`controls`、`controls-position`、`enter`、`exit` 的值不在可用清單裡 |
| `play-interval`、`stay`、`delay`、`enter-speed`、`exit-speed` 不是數字 |
| `current` 不是 0 以上的整數，或超過步驟數 |
| `back="replay"` 時，方法動作的目標沒有 `reset()` |
| `back="undo"` 時，動作沒有預設的反向動作也沒寫 `undo`，或 `undo` 的方法不存在 |
| 兩個按鍵相同（容器按鍵與各步驟的 `key` 都算） |
| 某一步的第一個動作就寫了 `wait-done` |
| `source` 的元件沒有對應的完成事件，又沒寫 `event` |

## 授權

MIT License

Copyright (c) 2026 studyadvice

Permission is hereby granted, free of charge, to any person obtaining a copy of this software and associated documentation files (the "Software"), to deal in the Software without restriction, including without limitation the rights to use, copy, modify, merge, publish, distribute, sublicense, and/or sell copies of the Software, and to permit persons to whom the Software is furnished to do so, subject to the following conditions:

The above copyright notice and this permission notice shall be included in all copies or substantial portions of the Software.

THE SOFTWARE IS PROVIDED "AS IS", WITHOUT WARRANTY OF ANY KIND, EXPRESS OR IMPLIED, INCLUDING BUT NOT LIMITED TO THE WARRANTIES OF MERCHANTABILITY, FITNESS FOR A PARTICULAR PURPOSE AND NONINFRINGEMENT. IN NO EVENT SHALL THE AUTHORS OR COPYRIGHT HOLDERS BE LIABLE FOR ANY CLAIM, DAMAGES OR OTHER LIABILITY, WHETHER IN AN ACTION OF CONTRACT, TORT OR OTHERWISE, ARISING FROM, OUT OF OR IN CONNECTION WITH THE SOFTWARE OR THE USE OR OTHER DEALINGS IN THE SOFTWARE.
