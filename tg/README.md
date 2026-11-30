# ui-teaching-guide

`<ui-teaching-guide>` 是螢幕錄影用的操作指引欄。頁面上任何標籤寫了 `data-teaching-step`，就會收錄到畫面側邊的指引欄，依數字排序。目前步驟最亮，未完成的一般亮度，已完成的調暗並打勾。完成條件會依元素自動判斷，text-fx 播完、mark-fx 等效果播完、按鈕被點擊、欄位填完、影片播完都會自動標記。

指引欄只是疊在畫面側邊，不改變教材元素的外觀，也不攔截任何操作。錄影時可以用 OBS 把指引欄裁掉。元件不使用 Shadow DOM。

| 檔案 | 標籤 | 用途 |
| --- | --- | --- |
| `ui-teaching-guide.js` | `<ui-teaching-guide>` | 收錄步驟、顯示指引欄、自動標記完成。 |
| `ui-teaching-guide-demo-11-25-26.html` | | 範例：完整操作流程、屬性與完成條件一覽。 |

## 快速開始

```html
<ui-teaching-guide side="right"></ui-teaching-guide>

<h3 data-teaching-step="1" data-teaching-note="介紹題目">Part 1：Hometown</h3>

<text-fx data-teaching-step="2">
  <p autoplay="false">Where is your hometown?</p>
</text-fx>

<text-fx>
  <p>I <mark-fx data-teaching-step="3" kind="circle" text="very"></mark-fx>very like it.</p>
</text-fx>

<button data-teaching-step="5">顯示答案</button>

<script src="text-fx.js"></script>
<script src="ui-teaching-guide.js"></script>
```

- 步驟數字可寫小數，例如 `2.5`，方便日後插入步驟。
- 相同數字的多個元素合併成同一步，全部完成才算完成。
- 完成某一步時，前面還沒完成的步驟會一起標成完成（`cascade="off"` 可關閉）。
- 後來才加到頁面上的元素也會自動收錄。

## 操作方式

| 操作 | 說明 |
| --- | --- |
| 點步驟前的圓圈 | 手動標成完成，再點一次改回未完成。 |
| 點步驟文字 | 捲動到該元素。 |
| 點標題旁的箭頭 | 收合成一條窄邊，窄邊上顯示進度；點窄邊展開。 |
| 全部重設 | 所有步驟改回未完成。 |
| `Ctrl+F15` | 完成目前步驟。 |
| `Ctrl+F16` | 退回最後完成的步驟。 |
| `Ctrl+F17` | 收合或展開。 |

預設用 F15 這類一般鍵盤沒有的按鍵，給實體導播裝置使用，不會和作業系統、瀏覽器或 OBS 衝突。按鍵寫法不分大小寫、不分順序：

| 寫法 | 說明 |
| --- | --- |
| `f15` | 單鍵。 |
| `ctrl+shift+f15` | 輔助鍵組合，輔助鍵要完全相同才算。 |
| `ctrl+alt+y+f6` | 非輔助鍵組合：按住 Y 再按 F6。 |
| `ctrl+f15 \| ctrl+alt+1` | 用 `\|` 寫多組，任一組都有效；手邊只有一般鍵盤時可以加一組備用。 |
| `off` | 停用這個按鍵。 |

游標在輸入框裡或正在用輸入法選字時，快捷鍵不作用。只有按鍵符合時才會阻止瀏覽器的預設動作。

## 容器屬性

| 屬性 | 預設 | 說明 |
| --- | --- | --- |
| `side` | `right` | 指引欄在右側或左側（`left`）。 |
| `width` | `320` | 指引欄寬度（px）。 |
| `title` | `操作指引` | 指引欄標題。 |
| `collapsed` | 關 | 一開始就收合。 |
| `offset-top` | `0` | 距離視窗頂端（px），頁面有固定導覽列時使用。 |
| `current-color` | `yellow` | 目前步驟的顏色，底色由這個顏色和指引欄底色混出實色。 |
| `pending-color` | `shell` | 未完成步驟的文字顏色。 |
| `done-color` | `#5F6059` | 已完成步驟的文字顏色，數值越暗越不顯眼。 |
| `check-color` | `green` | 勾號與進度條的顏色。 |
| `panel-bg` | `bg-alternative` | 指引欄底色。 |
| `cascade` | 開 | `off`：完成某一步時，不把前面的步驟一起標成完成。 |
| `hotkeys` | 開 | `off`：關閉快捷鍵。 |
| `key-done`、`key-undo`、`key-toggle` | `ctrl+f15`、`ctrl+f16`、`ctrl+f17` | 自訂快捷鍵，寫法見[操作方式](#操作方式)。 |
| `remove-self-when-complete` | `true` | 全部步驟完成後，停留片刻再淡出並把指引欄從頁面移除，錄影畫面自動乾淨。寫 `false` 保留指引欄。移除後無法退回或重設，重新整理頁面才會重新建立。停留期間退回步驟會取消移除；用 `persist` 還原的進度不會觸發移除。 |
| `persist` | 關 | 重新整理後保留進度與收合狀態。預設不保留，重錄時重新整理即可從頭開始。 |
| `scroll` | 開 | `off`：點步驟文字時不捲動。 |

顏色可寫色票名稱（`yellow`、`key`、`green`、`vanilla` 等）或色碼。

## 步驟元素屬性

| 屬性 | 值 | 說明 |
| --- | --- | --- |
| `data-teaching-step` | `1`、`2`、`2.5` … | 步驟數字。 |
| `data-teaching-note` | 文字 | 指引欄顯示的說明。省略時取元素開頭的文字。 |
| `data-teaching-done` | 見下表 | 完成條件，省略時自動判斷。可寫多個，以空白分隔，任一個成立就完成。 |

### 自動判斷的完成條件

| 元素 | 完成時機 |
| --- | --- |
| `<text-fx>` | 整段播完。 |
| `<mark-fx>`、`<note-fx>`、`<zoom-fx>`、`<swap-fx>`、`<insert-fx>`、`<shake-fx>`、`<glow-fx>`、`<dissolve-fx>` | 這個效果播完。所屬的 text-fx 整段播完時也算完成。 |
| text-fx 的虛擬段落 | 段落內有效果標籤：效果全部播完。沒有：下一段開始出現或整段播完。 |
| 內含 text-fx 的容器 | 裡面的 text-fx 全部播完。 |
| `<video>`、`<audio>` | 播放完畢。 |
| `<input>`、`<textarea>`、`<select>` | 內容改變後離開欄位。按鈕類型的 input 是點擊。 |
| `<details>` | 展開。 |
| `<form>` | 送出或點擊表單裡的按鈕。 |
| 其他元素 | 在元素內點擊。 |

### data-teaching-done 可用的值

| 值 | 說明 |
| --- | --- |
| `auto` | 自動判斷（預設）。 |
| `click`、`change`、`input`、`ended`、`toggle`、`submit` | 指定事件。 |
| `view`、`view 2000` | 元素停留在畫面上指定毫秒數（預設 1200）。 |
| `manual` | 只能手動完成。 |
| 其他名稱 | 當成事件名稱，例如 `text-fx:end`。 |

## 與 text-fx 的搭配

text-fx 原本只在整段播完時發出 `text-fx:end`。載入 `ui-teaching-guide.js` 後，text-fx 的每個效果標籤播完時會多發出一個會冒泡的 `text-fx:fx-end`，指引欄靠它判斷單一效果是否播完。text-fx 的動畫、時間與外觀都不受影響。兩個檔案的載入順序不限。

## 授權

MIT License

Copyright (c) 2026 studyadvice

Permission is hereby granted, free of charge, to any person obtaining a copy of this software and associated documentation files (the "Software"), to deal in the Software without restriction, including without limitation the rights to use, copy, modify, merge, publish, distribute, sublicense, and/or sell copies of the Software, and to permit persons to whom the Software is furnished to do so, subject to the following conditions:

The above copyright notice and this permission notice shall be included in all copies or substantial portions of the Software.

THE SOFTWARE IS PROVIDED "AS IS", WITHOUT WARRANTY OF ANY KIND, EXPRESS OR IMPLIED, INCLUDING BUT NOT LIMITED TO THE WARRANTIES OF MERCHANTABILITY, FITNESS FOR A PARTICULAR PURPOSE AND NONINFRINGEMENT. IN NO EVENT SHALL THE AUTHORS OR COPYRIGHT HOLDERS BE LIABLE FOR ANY CLAIM, DAMAGES OR OTHER LIABILITY, WHETHER IN AN ACTION OF CONTRACT, TORT OR OTHERWISE, ARISING FROM, OUT OF OR IN CONNECTION WITH THE SOFTWARE OR THE USE OR OTHER DEALINGS IN THE SOFTWARE.
