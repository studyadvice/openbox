# lens-read

`<lens-read>` 是點擊式放大鏡。主文保持乾淨，要標註的字只留一條提示底線；點一下，放大鏡出現在點擊處，鏡內放大文字，並在字的上方與下方顯示標註，鏡片旁另有說明框。圖片用子元件 `<lens-img>` 放大，可以另外指定高解析度圖與倍率，並用 `<lens-spot>` 在圖上標註。開鏡後可以把鏡片展開成全螢幕，上方保留一條原網頁。為觸控筆與螢幕錄影設計，不需要滑鼠滑過。元件不使用 Shadow DOM，CSS 由 JS 自動注入，不需要其他函式庫。

| 檔案 | 標籤 | 用途 |
| --- | --- | --- |
| `lens-read.js` | `<lens-read>`、`<lens-word>`、`<lens-img>`、`<lens-spot>` | 放大鏡、標註字、放大圖片與圖上標註點。 |
| `lens-img-demo-map-600.png`、`lens-img-demo-map.svg` | | 範例用的地圖：600px 小圖與高解析度向量圖。 |
| `lens-read-demo-11-12-26.html` | | 互動範例，含歷次修訂的範例與修改前後對照，越新越上面。 |

## 目錄

- [快速開始](#快速開始)
- [操作方式](#操作方式)
- [lens-word 屬性](#lens-word-屬性)
- [放大圖片：lens-img 與 lens-spot](#放大圖片lens-img-與-lens-spot)
- [lens-read 屬性](#lens-read-屬性)
- [鏡片全螢幕](#鏡片全螢幕)
- [快捷鍵](#快捷鍵)
- [JavaScript API](#javascript-api)
- [事件](#事件)
- [授權](#授權)

## 快速開始

```html
<lens-read radius="110" zoom="1.5">
  <p>Many people believe that working from home
  <lens-word above="提高" below="<b>V</b> ＋ productivity"
             extra-info="<b>boost</b> 比 increase 更口語。">boosts</lens-word> productivity.</p>
</lens-read>

<script src="https://cdn.jsdelivr.net/gh/studyadvice/openbox@main/lens/lens-read.js"></script>
```

## 操作方式

| 動作 | 一般模式 | 固定模式（`pin`） |
| --- | --- | --- |
| 點擊文字 | 在點擊處開鏡；已開鏡時滑到新位置 | 未開鏡時開鏡；已開鏡時不動 |
| 拖曳鏡面 | 移動放大鏡 | 不動 |
| 點一下鏡面 | 關閉（`close-on-tap="off"` 時不關閉） | 不動 |
| Esc | 關閉 | 不動 |
| 右上角 × | 關閉 | 關閉 |
| 左上角放大鈕或 Ctrl+F13 | 鏡片全螢幕 | 鏡片全螢幕 |

`trigger="hover"` 時，滑鼠移入開鏡、移出關閉；觸控筆仍是點擊操作。設定 `pin` 時 hover 不作用。

## lens-word 屬性

| 屬性 | 說明 |
| --- | --- |
| 內文 | 要標註的字詞，可含 HTML。 |
| `above` | 字上方的標註，支援 HTML。舊屬性 `zh` 等同此屬性。 |
| `below` | 字下方的標註，支援 HTML。舊屬性 `note` 等同此屬性。 |
| `extra-info` | 鏡片旁說明框的內容，支援 HTML。鏡心最靠近哪個字，就顯示哪個字的說明。 |
| `above-template`、`below-template`、`extra-template` | 讀取對應 id 的 `<template>`，優先於同名屬性；找不到時在主控台提示並改用屬性。 |

三種標註都可以只寫其中幾個。

## 放大圖片：lens-img 與 lens-spot

`<lens-img>` 放在 `<lens-read>` 裡面，可以和文字混排。主畫面顯示一般尺寸的圖，開鏡時才載入 `zoom-src` 指定的高解析度圖，放大後依然清楚。`<lens-spot>` 是圖上的標註點，平常只是一個小圓點，鏡內才顯示上下標註，說明框的規則和 `lens-word` 相同。

```html
<lens-read radius="120">
  <lens-img src="map-600.png" zoom-src="map.svg" zoom="3" alt="Avonford 地圖">
    <lens-spot x="32" y="38" label="1" above="取代" below="replace ＋ N"
               extra-info="<b>The factory was replaced by a shopping centre.</b>"></lens-spot>
    <lens-spot x="11" y="73" label="2" above="新建" below="construct ＋ N"></lens-spot>
  </lens-img>
</lens-read>
```

### lens-img 屬性

| 屬性 | 預設 | 說明 |
| --- | --- | --- |
| `src` | 必填 | 主畫面顯示的圖片。 |
| `zoom-src` | 無 | 鏡內與全螢幕使用的高解析度圖，第一次開鏡時才在背景載入，載好才替換。長寬比要和 `src` 相同。 |
| `zoom` | 同 `lens-read` | 鏡心在這張圖上時的倍率，1 到 8。鏡心在圖片與文字之間移動時，倍率平滑切換。 |
| `alt` | 無 | 圖片的替代文字。 |
| `width` | 容器寬度 | 圖片寬度，純數字視為 px，也可以寫 `60%` 等 CSS 寬度。 |
| `cue` | `dot` | 主畫面標註點的樣子：`dot` 實心圓點、`ring` 空心圓環、`none` 主畫面不顯示，只在鏡內出現。 |
| `spot-color` | 同 `word-color` | 這張圖所有標註點的顏色，可寫色票名稱。 |
| `spot-size` | `12` | 標註點的直徑（px），最小 6。 |

### lens-spot 屬性

| 屬性 | 說明 |
| --- | --- |
| `x`、`y` | 標註點的位置，純數字視為圖片寬高的百分比，例如 `x="32" y="38"`；也可以寫 `32%` 或 `120px`。 |
| `label` | 圓點裡的文字，例如 `1`、`A`，有寫時圓點變成膠囊形。 |
| `color` | 這個點的顏色，優先於 `spot-color`。 |
| `above`、`below`、`extra-info` | 同 `lens-word`，支援 HTML。 |
| `above-template`、`below-template`、`extra-template` | 同 `lens-word`。 |

鏡內與全螢幕的標註點和文字會抵銷放大倍率，保持容易閱讀的大小，不會跟著圖片變得巨大。上下標註的顏色沿用 `above-color`、`below-color`，`show` 也一樣有效。

## lens-read 屬性

顏色可以寫色票名稱（`background`、`bg-alternative`、`shell`、`vanilla`、`yellow`、`pink`、`red`、`green`、`blue`、`brave`、`violet`、`gray`、`key`、`calm`、`quiet`、`sage`、`playful`、`urgent`、`energetic`、`dreamy`）或任何 CSS 顏色。純數字視為 px。

| 屬性 | 預設 | 說明 |
| --- | --- | --- |
| `pin` | 無 | 開鏡後固定位置，只有 × 能關閉，此時 × 一律顯示。`pin="off"` 等同未設定。 |
| `trigger` | `click` | `click` 或 `hover`。 |
| `radius` | `100` | 鏡片半徑，最小 30。 |
| `zoom` | `1.4` | 鏡內放大倍率，1 到 4。`lens-img` 可以用自己的 `zoom` 放大到 8 倍。 |
| `show` | 全部 | 要顯示的標註，空白分隔：`above`、`below`、`extra`。舊值 `zh`、`note`、`both` 仍可用。 |
| `lens-bg` | `bg-alternative` | 鏡片底色。 |
| `lens-text` | `vanilla` | 鏡內一般文字顏色。 |
| `lens-border` | `3 solid key` | 鏡框，例如 `3 dashed pink`；`none` 為無鏡框。關閉鈕跟著鏡框顏色。 |
| `word-color` | `yellow` | 鏡內標註字的顏色。 |
| `above-color` | `pink` | 字上方標註的顏色（舊名 `zh-color`）。 |
| `below-color` | `key` | 字下方標註的顏色（舊名 `note-color`）。 |
| `extra-position` | `below` | 說明框在鏡片下方或上方：`below`、`above`。 |
| `extra-bg`、`extra-text` | `background`、`vanilla` | 說明框底色與文字色。 |
| `extra-border` | 同鏡框顏色 | 說明框邊框；`none` 為無邊框。 |
| `extra-width` | `320` | 說明框最大寬度，最小 160。 |
| `text-color` | `shell` | 主文顏色。 |
| `page-bg` | `background` | 關閉鈕底色，配合網頁底色。 |
| `line-gap` | `2.6` | 行高倍數，為上下兩行標註留空間；只顯示一種標註時可降到 2.2。 |
| `cue` | `dotted` | 主文中標註字的提示底線：`dotted`、`dashed`、`solid`、`wavy`、`none`。 |
| `cue-color` | `gray` | 提示底線顏色。 |
| `close-on-tap` | `on` | 一般模式下，點一下鏡面是否關閉。 |
| `close-button` | `on` | `off` 隱藏 ×（固定模式下仍會顯示）。 |
| `full` | `on` | `off`：關閉鏡片全螢幕功能。 |
| `full-zoom` | `2.5` | 全螢幕的放大倍率，1 到 6。在 `lens-img` 上展開時，圖片倍率較高就沿用圖片倍率。 |
| `full-gap` | `88` | 全螢幕上方保留的原網頁高度（px）。 |
| `full-bg` | 同 `lens-bg` | 全螢幕底色。 |
| `full-key` | `ctrl+f13` | 開鏡時切換全螢幕的按鍵，寫法見[快捷鍵](#快捷鍵)；`off` 停用按鍵。 |
| `full-button` | `on` | `off` 隱藏鏡框左上角的放大鈕。 |

## 鏡片全螢幕

開鏡後按鏡框左上角的放大鈕或 `full-key` 指定的按鍵，鏡片從原位展開成全螢幕，鏡心移到畫面中央，倍率從 `zoom` 逐漸變成 `full-zoom`。畫面上方保留 `full-gap` 高度的原網頁，全螢幕上緣用鏡框的線條與顏色，方便分辨現在是在鏡片裡還是原網頁。

| 動作 | 說明 |
| --- | --- |
| 拖曳、滾輪 | 移動看的位置。 |
| 畫面中央的字 | 最靠近的標註字，它的 extra-info 顯示在畫面下方。 |
| 右上角縮回鈕、`full-key`、Esc | 縮回鏡片，鏡片停在最後看的位置；那個位置不在畫面內時，網頁會先捲過去。 |

固定模式（`pin`）也能展開全螢幕，縮回後鏡片停在最後看的位置。

## 快捷鍵

| 按鍵 | 動作 | 屬性 |
| --- | --- | --- |
| `Ctrl+F13` | 開鏡時切換鏡片全螢幕。 | `full-key` |
| `Esc` | 全螢幕時縮回鏡片；一般模式下關閉放大鏡。 | 固定 |

預設用 F13 這類一般鍵盤沒有的按鍵，給實體導播裝置使用，不會和作業系統、瀏覽器或 OBS 衝突。按鍵寫法不分大小寫、不分順序：

| 寫法 | 說明 |
| --- | --- |
| `f13` | 單鍵。 |
| `ctrl+shift+f13` | 輔助鍵組合，輔助鍵要完全相同才算。 |
| `ctrl+alt+y+f6` | 非輔助鍵組合：按住 Y 再按 F6。 |
| `ctrl+f13 \| ctrl+alt+5` | 用 `\|` 寫多組，任一組都有效；手邊只有一般鍵盤時可以加一組備用。 |
| `off` | 停用。 |

游標在輸入框裡或正在用輸入法選字時，快捷鍵不作用。只有按鍵符合時才會阻止瀏覽器的預設動作。

## JavaScript API

```js
const lens = document.querySelector('lens-read');
lens.open(200, 40);   // 在元件左上角往右 200px、往下 40px 處開鏡
lens.close();
lens.expand();     // 鏡片全螢幕（還沒開鏡時，先在元件上方中央開鏡）
lens.collapse();   // 縮回鏡片
```

## 事件

| 事件 | `detail` | 時機 |
| --- | --- | --- |
| `lens-read:open` | `{ x, y }` | 開鏡。 |
| `lens-read:move` | `{ x, y }` | 放大鏡移到新位置或拖曳結束。 |
| `lens-read:close` | `{ x, y }` | 關閉。 |
| `lens-read:expand` | `{ x, y }` | 鏡片展開成全螢幕。 |
| `lens-read:collapse` | `{ x, y }` | 縮回鏡片。 |

## 授權

MIT License

Copyright (c) 2026 studyadvice

Permission is hereby granted, free of charge, to any person obtaining a copy of this software and associated documentation files (the "Software"), to deal in the Software without restriction, including without limitation the rights to use, copy, modify, merge, publish, distribute, sublicense, and/or sell copies of the Software, and to permit persons to whom the Software is furnished to do so, subject to the following conditions:

The above copyright notice and this permission notice shall be included in all copies or substantial portions of the Software.

THE SOFTWARE IS PROVIDED "AS IS", WITHOUT WARRANTY OF ANY KIND, EXPRESS OR IMPLIED, INCLUDING BUT NOT LIMITED TO THE WARRANTIES OF MERCHANTABILITY, FITNESS FOR A PARTICULAR PURPOSE AND NONINFRINGEMENT. IN NO EVENT SHALL THE AUTHORS OR COPYRIGHT HOLDERS BE LIABLE FOR ANY CLAIM, DAMAGES OR OTHER LIABILITY, WHETHER IN AN ACTION OF CONTRACT, TORT OR OTHERWISE, ARISING FROM, OUT OF OR IN CONNECTION WITH THE SOFTWARE OR THE USE OR OTHER DEALINGS IN THE SOFTWARE.
