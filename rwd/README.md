# running-words

`<running-words>` 是點陣字體跑馬燈。文字用 Noto Sans TC Black 畫出來，再取樣成 LED 點陣，一格一格往左或往右跑。中文、全形符號、英文數字都用同一套字型。元件不使用 Shadow DOM，畫布與樣式由元件自己建立，不需要寫 JavaScript。

| 檔案 | 標籤 | 用途 |
| --- | --- | --- |
| `running-words.js` | `<running-words>` `<rw-span>` | 點陣字體跑馬燈，可左右兩個方向，每個字可覆蓋 theme。 |
| `running-words-demo-11-26-26.html` | | 範例：基本、方向、個別上色、尺寸與形狀、跑完串接下一步、屬性速查。 |

## 目錄

- [快速開始](#快速開始)
- [字型載入](#字型載入)
- [標籤](#標籤)
- [屬性](#屬性)
- [搭配其他元件](#搭配其他元件)
- [授權](#授權)

## 快速開始

```html
<running-words theme="energetic" direction="left">
  歡迎來到雅思口說課，<rw-span theme="pink">Part 1</rw-span> 開始！
</running-words>

<script src="running-words.js"></script>
```

- 標籤內的文字就是跑馬燈的內容，空白與換行會合併成一個空格。
- 預設 28 行、點 9px、間距 2px，往左跑，亮點 `energetic`，底色 `background`，沒亮的點 `bg-alternative`。
- 容器寬度決定看得到幾欄，視窗縮放時會自動重算。

## 字型載入

字型是 Google Fonts 的 Noto Sans TC，只載入 Black（字重 900），而且只下載頁面上用到的字。元件會等字型到位才開始跑，所以錄影前先讓頁面載入完成即可。

- 載入失敗時改用系統的黑體，主控台警告一次，跑馬燈照常運作，只是字形不同。
- 不想依賴外部網站：把字型放在自己的伺服器，用 `font-url` 指向你的樣式表；或寫 `font-url="none"`，直接使用系統已安裝的字型。
- 全形標點的位置由字型決定，例如「，」「。」會落在字框左下角，點陣照著畫，不需要另外調整。
- 行數會影響清晰度：筆畫多的中文建議不少於 16 行，預設 28 行最清楚。

## 標籤

| 標籤 | 位置 | 用途 |
| --- | --- | --- |
| `<running-words>` | 任意位置 | 跑馬燈本體，標籤內的文字就是內容。 |
| `<rw-span>` | `<running-words>` 內 | 標籤內的文字改用另一個顏色，寫 `theme` 覆蓋整條跑馬燈的 `theme`，可以只包一個字；寫 `pause`（毫秒）則在這段文字的最後一個字出現時停住。 |

## 屬性

顏色可寫色票名稱（`background`、`bg-alternative`、`shell`、`vanilla`、`yellow`、`pink`、`red`、`green`、`blue`、`brave`、`violet`、`gray`、`key`、`calm`、`quiet`、`sage`、`playful`、`urgent`、`energetic`、`dreamy`、`salmon`）或任何 CSS 顏色。

| 屬性 | 預設 | 說明 |
| --- | --- | --- |
| `text` | 標籤內文字 | 跑馬燈文字；有寫就取代標籤內的內容。 |
| `theme` | `energetic` | 亮點顏色。`<rw-span theme>` 可覆蓋個別文字。 |
| `direction` | `left` | `left`：文字往左跑；`right`：文字往右跑。也接受 `rtl`（同 `left`）、`ltr`（同 `right`）。字形不會翻轉。 |
| `rows` | `28` | 點陣行數，範圍 7 到 60。 |
| `dot` | `9` | 點的直徑（px）。 |
| `gap` | `2` | 點與點的間距（px）。 |
| `speed` | `36` | 每秒跑幾欄。 |
| `cols` | 自動 | 可見的欄數；不寫就依容器寬度自動算。 |
| `bg` | `background` | 底色。 |
| `off-color` | `bg-alternative` | 沒亮的點的顏色。 |
| `shape` | `circle` | `circle` 或 `square`。 |
| `padding` | `12` | 四周內距（px）。 |
| `radius` | `8` | 外框圓角（px）。 |
| `fit` | `0.9` | 字高佔點陣行數的比例。 |
| `tracking` | `1` | 字與字之間多留幾欄。 |
| `threshold` | `0.5` | 一格被字蓋住多少比例才算亮，0 到 1，數字越小字越粗。 |
| `shift` | `0` | 字整體上下移幾行，正數往下。 |
| `pause-at` | 無 | 在指定的字停住，寫「第幾個字:毫秒」，多組用逗號分隔，例如 `5:1500, 10:1000`。見下方「在指定的字暫停」。 |
| `loops` | `0` | 跑幾輪就停；`0` 是一直跑。 |
| `loop-delay` | `0` | 每輪之間停多久（ms）。 |
| `autoplay` | 開 | `false`：載入後不自動開始，要呼叫 `play()`。 |
| `font` | `Noto Sans TC` | 字型名稱。 |
| `weight` | `900` | 字重。 |
| `font-url` | Google Fonts | 載入字型的樣式表網址；`none` 表示不載入。 |

## 在指定的字暫停

有兩種寫法，可以同時使用：

```html
<running-words pause-at="5:1500, 10:1500">先看題目，再想點子，最後開口說。</running-words>

<running-words>
  先說 <rw-span pause="1500">Part 1</rw-span> 的開場，再說 <rw-span pause="1500">Part 2</rw-span> 的故事。
</running-words>
```

- `pause-at` 的第幾個字，依閱讀順序算，標點與空格都算一個字，從 1 開始。超出範圍或格式錯誤會在主控台警告，並略過那一組。
- `<rw-span pause="毫秒">` 不必數字數，那段文字的最後一個字出現時停住，英文單字或片語特別好用。
- 「出現」指整個字完整進到畫面。往左跑時，句子前面的字先出現；往右跑時，句子後面的字先出現，所以停住的先後順序會不同。
- 同一個位置寫了兩組，停住的時間會相加。
- 每一輪都會停；`loop-delay` 是每輪之間的停頓，兩者互不影響。

## 搭配其他元件

寫了 `loops` 的跑馬燈，跑完最後一輪會發出 `running-words:end`，可以用 `link-when` 串接下一步：

```html
<running-words id="rw-main" loops="1">預備，開始！</running-words>
<div id="next" hidden>下一步……</div>

<link-when source="#rw-main" event="running-words:end" target="#next" do="show"></link-when>
```

## 授權

MIT License

Copyright (c) 2026 studyadvice

Permission is hereby granted, free of charge, to any person obtaining a copy of this software and associated documentation files (the "Software"), to deal in the Software without restriction, including without limitation the rights to use, copy, modify, merge, publish, distribute, sublicense, and/or sell copies of the Software, and to permit persons to whom the Software is furnished to do so, subject to the following conditions:

The above copyright notice and this permission notice shall be included in all copies or substantial portions of the Software.

THE SOFTWARE IS PROVIDED "AS IS", WITHOUT WARRANTY OF ANY KIND, EXPRESS OR IMPLIED, INCLUDING BUT NOT LIMITED TO THE WARRANTIES OF MERCHANTABILITY, FITNESS FOR A PARTICULAR PURPOSE AND NONINFRINGEMENT. IN NO EVENT SHALL THE AUTHORS OR COPYRIGHT HOLDERS BE LIABLE FOR ANY CLAIM, DAMAGES OR OTHER LIABILITY, WHETHER IN AN ACTION OF CONTRACT, TORT OR OTHERWISE, ARISING FROM, OUT OF OR IN CONNECTION WITH THE SOFTWARE OR THE USE OR OTHER DEALINGS IN THE SOFTWARE.
