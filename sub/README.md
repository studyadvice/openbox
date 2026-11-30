# ui-subtitle

`<ui-subtitle>` 是字幕條，給教學影片與錄影用的中英混雜字幕。預設手動一句一句切換，沒有任何動畫：出現、換句、消失都是瞬間完成。字幕可以固定在視窗下方中央、顯示在標籤所在的位置，或疊在影片上；也可以用 link-when 在按下按鈕、某個元件播完時，播放指定的一段字幕。

單一檔案，CSS 由 JS 自動注入，不使用 Shadow DOM。

| 檔案 | 標籤 | 用途 |
| --- | --- | --- |
| `ui-subtitle.js` | `<ui-subtitle>`、`<sub-group>`、`<sub-line>` | 字幕條。 |
| `ui-subtitle-demo-11-29-26.html` | | 範例七則：手動切換、按鈕與 ui-post 觸發、依時間自動播放、跟著音檔、顯示在標籤的位置、疊在元素上、搭配 ui-storyboard。 |

## 目錄

- [快速開始](#快速開始)
- [切換規則](#切換規則)
- [文字標記](#文字標記)
- [結尾圖示](#結尾圖示)
- [依時間播放](#依時間播放)
- [跟著影片或音檔](#跟著影片或音檔)
- [顯示位置](#顯示位置)
- [快捷鍵](#快捷鍵)
- [搭配 link-when](#搭配-link-when)
- [搭配 ui-storyboard](#搭配-ui-storyboard)
- [屬性](#屬性)
- [授權](#授權)

## 快速開始

```html
<ui-subtitle>
  <sub-group id="tip">
    <sub-line speaker="Teacher">這題是 Part 2，先圈出題目的 <c-calm>keywords</c-calm>。</sub-line>
    <sub-line speaker="Teacher"><b>describe</b> 要講細節，<u>recently</u> 提醒你用 <c-key>past simple</c-key>。</sub-line>
  </sub-group>
  <sub-group id="answer">
    <sub-line speaker="Student">I went to Tainan last month with my family.</sub-line>
  </sub-group>
</ui-subtitle>

<script src="https://cdn.jsdelivr.net/gh/studyadvice/openbox@main/sub/ui-subtitle.js"></script>
```

按 Ctrl+Alt+數字鍵盤 5，字幕一句一句出現在視窗下方中央，字級預設 1rem。

## 切換規則

- 每按一次快捷鍵，換下一句。
- 一段的最後一句之後再按一次，字幕清空；再按一次，接著播下一段。
- 畫面上永遠只有一句字幕。某一段播到一半時，另一段被觸發，就直接換成新的那一段。
- 直接寫在 `<ui-subtitle>` 底下、沒包 `<sub-group>` 的句子，連續的幾句自動當成一段。
- 頁面上有好幾個字幕條、快捷鍵又相同時，只有最近一次被觸發的那一個會換句。

## 文字標記

字幕裡可以用 `<b>` 粗體、`<u>` 底線，以及所有色名標籤，例如 `<c-calm>`、`<c-key>`、`<c-pink>`。色名標籤和其他元件共用同一份樣式，頁面上只注入一次。

`speaker` 會顯示在句子前面，同一個名字自動配同一個顏色；要指定顏色時寫 `speaker-color`。

## 結尾圖示

錄影時把字幕當提詞機用，最好知道哪一句是這一段的最後一句。寫了 `end-dot="true"`，每一段的最後一句結尾會多一個小圖示，提示「再按一次字幕就清空」。

```html
<ui-subtitle end-dot="true" end-dot-icon="bi-star">
  <sub-group>
    <sub-line>大家好，今天練習 Part 2 的 <c-calm>cue card</c-calm>。</sub-line>
    <sub-line>先花一分鐘寫 <b>notes</b>，再開始講。</sub-line>
  </sub-group>
  <sub-group end-dot-icon="bi-flag-fill" end-dot-color="pink">
    <sub-line>記得用 <c-key>past simple</c-key> 描述經過。</sub-line>
  </sub-group>
  <sub-group end-dot="false">
    <sub-line>這一段沒有結尾圖示。</sub-line>
  </sub-group>
</ui-subtitle>
```

- `end-dot-icon` 寫 Bootstrap Icons 類別，`bi-star` 或 `bi bi-star` 都可以，預設 `bi-star`。頁面要載入 bootstrap-icons 的 CSS。
- `end-dot-color` 是圖示顏色，預設 yellow。
- 三個屬性也可以寫在 `<sub-group>` 上，只改這一段；`end-dot="false"` 讓這一段不加圖示。
- 只有一句的段落，那一句就是最後一句，也會加上圖示。

## 依時間播放

段落寫 `next-by="time"`，句子用 `at` 寫開始時間，從這一段開始播放起算。

```html
<ui-subtitle>
  <sub-group id="timed" next-by="time">
    <sub-line at="0">這一段依時間自動播放。</sub-line>
    <sub-line at="2" end="3.5">第二句在 2 秒出現，3.5 秒提早消失。</sub-line>
    <sub-line at="5">第三句在 5 秒出現，3 秒後消失。</sub-line>
  </sub-group>
</ui-subtitle>
```

- 時間可以寫秒數（`65`、`65.5`）或 分:秒（`1:05`、`1:05.5`），也接受 時:分:秒，和 ui-playlist 的 `<pl-line at>` 相同。
- 每一句顯示到下一句開始為止；`end` 讓它提早消失。
- 最後一句沒寫 `end` 時顯示 3 秒。段落寫了 `stay`，最後一句會留在畫面上，再按一次才清空。
- 播放中按快捷鍵，直接跳到下一句。
- 整個字幕條都要依時間播放時，`next-by="time"` 寫在 `<ui-subtitle>` 上。

## 跟著影片或音檔

段落寫 `for`，值是影片或音檔的 id，`at` 就是它的播放時間。播放、暫停、拖曳進度條，字幕都會跟著換。這種段落不受快捷鍵控制。

```html
<video id="lesson" src="lesson.mp4" controls></video>

<ui-subtitle over="#lesson">
  <sub-group for="lesson">
    <sub-line at="1:05">這一段是 Section 2 的開頭。</sub-line>
    <sub-line at="1:09.5">注意聽 <c-key>numbers</c-key> 和地名。</sub-line>
  </sub-group>
</ui-subtitle>
```

## 顯示位置

| 寫法 | 位置 |
| --- | --- |
| `place="page"`（預設） | 固定在視窗下方中央，標籤寫在哪裡都一樣。字幕框掛在 body 底下，所以標籤寫在有縮放或裁切的容器裡也不會跑位。 |
| `place="inline"` | 顯示在標籤所在的位置並水平置中，會佔版面空間。沒有字幕時保留一行的高度，換句時下方內容不會跳動；句子長到換成兩行時，下方內容才會往下移。 |
| `over="#id"` | 疊在指定元素的下方中央，例如影片。元素捲動或改變大小時，字幕跟著移動。 |

`bottom` 是與底邊的距離：page 預設 80px，剛好在 ui-storyboard 控制列的上方；over 預設 28px。`max-width` 預設 80%，page 以視窗寬度計算，over 以元素寬度計算，inline 以外層寬度計算。

page 與 over 的字幕不會擋住滑鼠，底下的按鈕照樣可以點。

## 快捷鍵

| 屬性 | 預設 | 說明 |
| --- | --- | --- |
| `key-next` | `ctrl+alt+num5` | 下一句。 |
| `key-prev` | 不設 | 上一句。 |
| `hotkeys` | 開 | 寫 `off` 關閉快捷鍵。 |

寫法同 ui-storyboard：單鍵（`f20`）、組合鍵（`ctrl+alt+num5`），用 `|` 寫多組，例如 `key-next="ctrl+alt+num5 | ctrl+f23"`。`num0` 到 `num9` 是數字鍵盤，關閉 Num Lock 時也有效。焦點在輸入框裡時，快捷鍵不作用。

## 搭配 link-when

`<sub-group>` 不用加 `hidden`，字幕會立刻出現，不經過 link-when 的淡入。

```html
<button id="btn-tip" type="button">看提示</button>
<ui-post id="post1">…</ui-post>

<ui-subtitle id="sub1">
  <sub-group id="tip">…</sub-group>
  <sub-group id="after-post">…</sub-group>
</ui-subtitle>

<!-- 按按鈕播放 #tip；按鈕會按好幾次，所以寫 once="false" -->
<link-when source="#btn-tip" event="click" target="#tip" do="play" once="false"></link-when>

<!-- ui-post 播完 0.5 秒後播放 #after-post -->
<link-when source="#post1" event="done" target="#after-post" do="play" delay="500"></link-when>

<!-- #after-post 播完（最後一句之後再按一次）時顯示下一個區塊 -->
<link-when source="#after-post" event="done" target="#next" do="show" enter="none"></link-when>
```

| `do` | 對 `<sub-group>` | 對 `<ui-subtitle>` |
| --- | --- | --- |
| `play` | 從頭播放這一段 | 從第一段開始 |
| `next` | 下一句；這一段還沒開始時，從頭播放 | 下一句，與按快捷鍵相同 |
| `prev` | 上一句 | 上一句 |
| `stop` | 清掉這一段的字幕 | 清掉字幕 |
| `reset` | 回到這一段還沒播的狀態 | 回到最開始 |

當 source 時，`event="done"` 對 `<sub-group>` 是這一段播完，對 `<ui-subtitle>` 是最後一段播完。

## 搭配 ui-storyboard

分鏡控制台的每一步可以播放某一段字幕，或對字幕下 `do="next"`。字幕只想聽分鏡控制台的指揮時，寫 `hotkeys="off"`。

```html
<ui-subtitle hotkeys="off">
  <sub-group id="sg1"><sub-line>Part 1 是日常問答。</sub-line></sub-group>
  <sub-group id="sg2">
    <sub-line>Part 2 要講滿 <c-key>two minutes</c-key>。</sub-line>
    <sub-line>開始前有一分鐘，可以先寫 <b>notes</b>。</sub-line>
  </sub-group>
</ui-subtitle>

<ui-storyboard controls="always">
  <story-step label="Part 1" target="#sg1" do="play"></story-step>
  <story-step label="Part 2" target="#sg2" do="play"></story-step>
  <story-step label="寫筆記" target="#sg2" do="next"></story-step>
</ui-storyboard>
```

## 屬性

### ui-subtitle

| 屬性 | 預設 | 說明 |
| --- | --- | --- |
| `place` | `page` | `page` 或 `inline`，見[顯示位置](#顯示位置)。 |
| `over` | 不設 | 疊在指定元素的下方中央，寫 id 或選擇器；寫了就忽略 `place`。 |
| `bottom` | `80px`（over 為 `28px`） | 與底邊的距離，只寫數字時單位是 px。 |
| `font-size` | `1rem` | 字級，只寫數字時單位是 rem。 |
| `max-width` | `80%` | 最大寬度，超過就換行。 |
| `text-color`、`bg`、`border-color` | `vanilla`、`base`、`gray` | 文字、底色、外框顏色，色票名稱或色碼。 |
| `next-by` | `key` | `key` 手動切換，`time` 依 `at` 自動播放；各段可以用自己的 `next-by` 覆寫。 |
| `key-next`、`key-prev`、`hotkeys` | | 見[快捷鍵](#快捷鍵)。 |
| `autoplay` | 關 | 載入後直接開始第一段。 |
| `end-dot`、`end-dot-icon`、`end-dot-color` | 關、`bi-star`、`yellow` | 見[結尾圖示](#結尾圖示)。 |

### sub-group

| 屬性 | 預設 | 說明 |
| --- | --- | --- |
| `id` | 不設 | 給 link-when 或 ui-storyboard 指定這一段。 |
| `next-by` | 同 ui-subtitle | `key` 或 `time`。 |
| `for` | 不設 | 影片或音檔的 id，跟著它的播放進度顯示。 |
| `stay` | 關 | 依時間播放時，最後一句留在畫面上。 |
| `end-dot`、`end-dot-icon`、`end-dot-color` | 同 ui-subtitle | 只改這一段的結尾圖示。 |

### sub-line

| 屬性 | 預設 | 說明 |
| --- | --- | --- |
| `at` | 不設 | 依時間播放時的開始時間；有 `for` 時是影片的時間。 |
| `end` | 不設 | 提早消失的時間，寫法同 `at`。 |
| `speaker` | 不設 | 說話者，顯示在句子前面。 |
| `speaker-color` | 自動 | 說話者的顏色，色票名稱或色碼。 |

## 授權

MIT License

Copyright (c) 2026 studyadvice

Permission is hereby granted, free of charge, to any person obtaining a copy of this software and associated documentation files (the "Software"), to deal in the Software without restriction, including without limitation the rights to use, copy, modify, merge, publish, distribute, sublicense, and/or sell copies of the Software, and to permit persons to whom the Software is furnished to do so, subject to the following conditions:

The above copyright notice and this permission notice shall be included in all copies or substantial portions of the Software.

THE SOFTWARE IS PROVIDED "AS IS", WITHOUT WARRANTY OF ANY KIND, EXPRESS OR IMPLIED, INCLUDING BUT NOT LIMITED TO THE WARRANTIES OF MERCHANTABILITY, FITNESS FOR A PARTICULAR PURPOSE AND NONINFRINGEMENT. IN NO EVENT SHALL THE AUTHORS OR COPYRIGHT HOLDERS BE LIABLE FOR ANY CLAIM, DAMAGES OR OTHER LIABILITY, WHETHER IN AN ACTION OF CONTRACT, TORT OR OTHERWISE, ARISING FROM, OUT OF OR IN CONNECTION WITH THE SOFTWARE OR THE USE OR OTHER DEALINGS IN THE SOFTWARE.
