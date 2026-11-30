# ui-connect

`<ui-connect>` 是萬用連線：在頁面上任意兩個元素之間畫線，元素移動或視窗縮放時線會跟著走。可以連普通的 div，也可以連卡片、表格格子等任何元件，讓既有版面變成流程圖。元件不使用 Shadow DOM，CSS 由 JS 自動注入。

| 檔案 | 標籤 | 用途 |
| --- | --- | --- |
| `ui-connect.js` | `<ui-connect>`、`<connect-line>` | 連線容器與單條線。 |
| `ui-connect-demo-11-26-26.html` | | 範例（越新越上面）：與 ui-table、ui-repeat、ui-cards、ui-tabs、link-when、text-fx、ui-storyboard 聯動的詳細步驟與排查清單；三種路徑、逐步畫出、連接 ui-cards、違反規則。 |

## 快速開始

```html
<div id="cause">原因</div>
<div id="effect">結果</div>

<ui-connect open color="key">
  <connect-line source="#cause" target="#effect" label="導致"></connect-line>
</ui-connect>

<script src="ui-connect.js"></script>
```

`source`、`target` 寫 CSS 選擇器。連 ui-table 的格子時，格子的 id 留在原本的 `<ui-col>` 上，要用 `[data-uit-id="格子id"]` 選取畫出來的格子。

## 屬性命名

同樣行為的屬性沿用既有元件的名稱：

| 屬性 | 沿用自 |
| --- | --- |
| `source`、`target` | link-when（A 到 B） |
| `exit`、`enter`、`color`、`line-width`、`line-style`、`dot-size`、`gap`、`lane`、`mode`、`open`、`stagger`、`draw-speed`、`no-animation`；方法 `show`、`hide`、`toggle`、`next`、`prev`、`reset` | ui-guide |
| `arrow-tip`、`arrow-glow` | arrow-flow |
| `label-color` | ui-cards |
| `key-next` | ui-play；按鍵寫法同 ui-teaching-guide、lens-read |

注意：ui-guide 的 `target` 是被框起來的元素（線的起點），這裡的 `target` 跟 link-when 一樣是終點。

## `<ui-connect>` 屬性（只寫在容器上）

| 屬性 | 預設 | 說明 |
| --- | --- | --- |
| `mode` | `all` | `all` 一次全部顯示或隱藏；`step` 一次多一條。 |
| `open` | 關 | 載入時就全部顯示。沒寫時要呼叫 `show()` 或 `next()` 才出現。 |
| `stagger` | `300` | 全部顯示時，每條線之間的間隔（ms）。 |
| `draw-speed` | `600` | 線畫出來的時間（ms）。 |
| `no-animation` | 關 | 不播放畫線動畫。 |
| `key-next`、`key-prev` | `ctrl+f18`、`ctrl+f19` | 顯示下一條、收回最後一條，見[快捷鍵](#快捷鍵)。 |

## 兩者皆可

寫在 `<ui-connect>` 是整組預設，寫在 `<connect-line>` 只改這一條。

| 屬性 | 預設 | 說明 |
| --- | --- | --- |
| `color` | `shell` | 線、箭頭與圓點的顏色，色票名稱或色碼。 |
| `line-width` | `2` | 線的粗細（px）。 |
| `line-style` | `solid` | `solid`、`dashed`、`dotted`。 |
| `path` | `elbow` | `elbow` 直角折線、`straight` 直線、`curve` 曲線。 |
| `arrow` | `end` | 箭頭畫在哪一端：`end`、`start`、`both`、`none`。 |
| `arrow-tip` | `md` | 箭頭大小：`sm`、`md`、`lg`、`xl`。 |
| `arrow-glow` | 關 | 線加上發光。 |
| `dot-size` | `3` | 起點圓點的半徑（px），`0` 不畫。 |
| `gap` | `6` | 線離開元素邊緣的距離（px）。 |
| `label-color` | 同 `color` | 線上文字的顏色。 |
| `label-bg` | `background` | 線上文字的底色。 |

## `<connect-line>` 屬性（只寫在單條線上）

| 屬性 | 預設 | 說明 |
| --- | --- | --- |
| `source` | 必填 | 起點元素的 CSS 選擇器。 |
| `target` | 必填 | 終點元素的 CSS 選擇器。 |
| `exit`、`enter` | `auto` | 線從起點哪一邊出去、從終點哪一邊進來：`left`、`right`、`top`、`bottom`、`auto`。 |
| `lane` | `0` | 錯開距離，每加 1 多 12px，用來分開重疊的線。 |
| `label` | 無 | 線中央的文字，支援 HTML。 |

## 快捷鍵

| 按鍵 | 動作 | 屬性 |
| --- | --- | --- |
| `Ctrl+F18` | 顯示下一條（`mode="all"` 時全部顯示）。 | `key-next` |
| `Ctrl+F19` | 收回最後一條。 | `key-prev` |

預設用一般鍵盤沒有的按鍵，給實體導播裝置使用。寫法不分大小寫、不分順序：單鍵（`f18`）、輔助鍵組合（`ctrl+shift+f18`）、非輔助鍵組合（`ctrl+alt+y+f6`），用 `|` 寫多組，例如 `ctrl+f18 | ctrl+alt+8`；`off` 停用。游標在輸入框裡時不作用。

## 方法與事件

| 方法 | 說明 |
| --- | --- |
| `show()`、`hide()`、`toggle()` | 全部顯示、全部隱藏、切換。 |
| `next()`、`prev()` | 逐步模式下一條、收回最後一條。 |
| `reset()` | 全部收回。 |
| `refresh()` | 立刻重新計算線的位置。版面改變時會自動重算，通常不需要呼叫。 |

這些方法都可以由 link-when 的 `do` 呼叫，例如 `<link-when source="#intro" target="#lines" do="next">`。目標是 ui-connect 時，`do="show"`、`do="hide"` 也會呼叫它自己的方法，把線畫出或收回。線還沒建好就被觸發時，動作會先記下來，建好後再執行。

| 事件 | `detail` | 時機 |
| --- | --- | --- |
| `ui-connect:change` | `{ shown, step, total }` | 顯示的線改變。 |
| `ui-connect:end` | `{ total }` | 全部顯示完。在最後一條線開始畫時就發出，不等畫線動畫結束，要接在動畫之後請用 link-when 的 `delay`。link-when 的 `event="done"` 就是這個事件。 |

## 載入時機

線在整頁載入完成後才畫。頁面上有 ui-repeat 時，會等它們都展開完，所以可以連到 ui-repeat 產生的元素。

## 規則

違反下列任何一條，整組線都不畫，並在主控台印出紅字錯誤。看到線沒出現就打開主控台。

| 情況 | 結果 |
| --- | --- |
| 沒有任何 `<connect-line>` | 整組不畫 |
| `source` 或 `target` 沒寫，或不是正確的選擇器 | 整組不畫 |
| 選擇器找不到元素 | 整組不畫 |
| 起點和終點是同一個元素 | 整組不畫 |
| `mode`、`line-style`、`path`、`arrow`、`arrow-tip`、`exit`、`enter` 的值不在可用清單裡 | 整組不畫 |
| `line-width` 不是正數；`dot-size`、`gap` 不是數字；`lane` 不是整數 | 整組不畫 |

## 授權

MIT License

Copyright (c) 2026 studyadvice

Permission is hereby granted, free of charge, to any person obtaining a copy of this software and associated documentation files (the "Software"), to deal in the Software without restriction, including without limitation the rights to use, copy, modify, merge, publish, distribute, sublicense, and/or sell copies of the Software, and to permit persons to whom the Software is furnished to do so, subject to the following conditions:

The above copyright notice and this permission notice shall be included in all copies or substantial portions of the Software.

THE SOFTWARE IS PROVIDED "AS IS", WITHOUT WARRANTY OF ANY KIND, EXPRESS OR IMPLIED, INCLUDING BUT NOT LIMITED TO THE WARRANTIES OF MERCHANTABILITY, FITNESS FOR A PARTICULAR PURPOSE AND NONINFRINGEMENT. IN NO EVENT SHALL THE AUTHORS OR COPYRIGHT HOLDERS BE LIABLE FOR ANY CLAIM, DAMAGES OR OTHER LIABILITY, WHETHER IN AN ACTION OF CONTRACT, TORT OR OTHERWISE, ARISING FROM, OUT OF OR IN CONNECTION WITH THE SOFTWARE OR THE USE OR OTHER DEALINGS IN THE SOFTWARE.
