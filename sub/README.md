# ui-subtitle

`<ui-subtitle>` 是字幕條，給教學影片與錄影用的中英混雜字幕。預設手動一句一句切換，沒有任何動畫：出現、換句、消失都是瞬間完成。字幕可以固定在視窗下方中央、顯示在標籤所在的位置，或疊在影片上；也可以用 link-when 在按下按鈕、某個元件播完時，播放指定的一段字幕。

單一檔案，CSS 由 JS 自動注入，不使用 Shadow DOM。旁白可以用[簡寫](#簡寫一行一句)一行寫一句，也可以放在[外部旁白檔](#外部旁白檔src)，和網頁分開管理。

| 檔案 | 標籤 | 用途 |
| --- | --- | --- |
| `ui-subtitle.js` | `<ui-subtitle>`、`<sub-group>`、`<sub-line>` | 字幕條。 |
| `ui-subtitle-demo-11-29-26.html` | | 範例十一則：外部旁白檔、句數代入、簡寫、結尾圖示、手動切換、按鈕與 ui-post 觸發、依時間自動播放、跟著音檔、顯示在標籤的位置、疊在元素上、搭配 ui-storyboard。 |
| `ui-subtitle-demo-narration.js` | | 範例用的旁白檔，示範 `src` 的寫法。 |

## 目錄

- [快速開始](#快速開始)
- [簡寫：一行一句](#簡寫一行一句)
- [句數代入](#句數代入)
- [外部旁白檔（src）](#外部旁白檔src)
- [多個網頁與不同科目](#多個網頁與不同科目)
- [從舊寫法改成簡寫](#從舊寫法改成簡寫)
- [常見問題](#常見問題)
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

## 簡寫：一行一句

不想每句都寫 `<sub-line>` 時，直接在 `<ui-subtitle>` 裡寫文字，一行就是一句，元件會自動轉成 `<sub-line>`。

```html
<ui-subtitle id="sub1" bottom="12px" end-dot="true" end-dot-icon="bi-arrow-right">
  Nelson||剛起步，東看一影片、西讀一網頁，眾說紛紜，不知何去何從嗎？
  上岸心得、各家影片、高分模板、補習、讀書會全試過，仍卡關嗎？
  雅思口說起步走課程
</ui-subtitle>
```

上面三行等同於：

```html
<ui-subtitle id="sub1" bottom="12px" end-dot="true" end-dot-icon="bi-arrow-right">
  <sub-line speaker="Nelson">剛起步，東看一影片、西讀一網頁，眾說紛紜，不知何去何從嗎？</sub-line>
  <sub-line>上岸心得、各家影片、高分模板、補習、讀書會全試過，仍卡關嗎？</sub-line>
  <sub-line>雅思口說起步走課程</sub-line>
</ui-subtitle>
```

### 規則一覽

| 寫法 | 等同於 | 說明 |
| --- | --- | --- |
| 一行文字 | `<sub-line>文字</sub-line>` | 每一行前後的空白自動去掉，縮排怎麼排都可以。 |
| `Nelson\|\|文字` | `speaker="Nelson"` | 兩個半形豎線。只看每一行的第一個 `\|\|`，前後的空白自動去掉。 |
| `[1:05] 文字` | `at="1:05"` | 寫在行首，時間寫法同 `at`。 |
| `[1:05~1:09] 文字` | `at="1:05" end="1:09"` | 開始時間與提早消失的時間，中間用 `~`。 |
| `{#tip}` | `<sub-group id="tip">` | 單獨一行，從這裡開始是一段，直到下一個 `{#…}`。 |
| 空行 | | 只是排版，不分段。 |
| `<br>` | | 句中換行。 |
| `<b>`、`<u>`、`<c-key>` 等 | | 句中格式，和原本一樣。 |

### 說話者

- 說話者只套用在那一行。下一行沒寫，就不顯示名字。
- 名字可以有空格，例如 `Mr. Lin||Good morning.`。
- `||` 前後可以留空白：`Nelson || 剛起步` 和 `Nelson||剛起步` 一樣。
- 時間與說話者並用時，時間寫前面：`[1:05] Nelson||剛起步`。
- 要指定說話者顏色時，那一句改用完整的 `<sub-line speaker="Nelson" speaker-color="pink">`。

### 新舊寫法混用

簡寫與完整的 `<sub-line>`、`<sub-group>` 可以寫在一起，偶爾需要少用的屬性時，那一句寫完整的標籤就好。

```html
<ui-subtitle>
  Nelson||先圈出題目的 <c-calm>keywords</c-calm>。
  再看時態。
  <sub-line speaker="Student" speaker-color="yellow">I went to Tainan last month.</sub-line>
  <sub-group id="tip">
    Nelson||這一段有 id，可以用 link-when 指定播放。
    <b>describe</b> 要講細節。
  </sub-group>
</ui-subtitle>
```

### 用 {#id} 分段

整支影片一段到底時不用分段。需要 link-when 或 ui-storyboard 指定播放某一段時，有兩種寫法，效果相同：

```html
<!-- 寫法一：{#id} 單獨一行 -->
<ui-subtitle id="sub1">
  {#intro}
  Nelson||大家好，今天練習 Part 2。
  先看題目。
  {#tip}
  先圈出 <c-calm>keywords</c-calm>。
</ui-subtitle>

<!-- 寫法二：包 sub-group -->
<ui-subtitle id="sub1">
  <sub-group id="intro">
    Nelson||大家好，今天練習 Part 2。
    先看題目。
  </sub-group>
  <sub-group id="tip">
    先圈出 <c-calm>keywords</c-calm>。
  </sub-group>
</ui-subtitle>
```

`{#id}` 也可以帶 `sub-group` 的屬性，寫法和 HTML 屬性相同：

```
{#auto next-by="time" stay}
[0] 這一段依時間自動播放。
[2] 最後一句留在畫面上。
```

- `{#id}` 只能寫在 `<ui-subtitle>` 底下（或旁白檔裡），寫在 `<sub-group>` 裡會被略過。
- 第一個 `{#…}` 之前的句子，自動成為一段沒有 id 的段落。
- 用 `{#id}` 分段時，每一段播完都要再按一次清空，才會接著播下一段，和原本的 `<sub-group>` 一樣。

### 照原樣顯示的符號

- 句子裡的 `||`：寫成 `\||`。例如 `a \|| b` 顯示為 a || b，不會被當成說話者。教程式時用得到。
- 行首的方括號：寫成 `\[`。例如 `\[2] 選項` 顯示為 [2] 選項。行首方括號裡只有數字時會被當成時間，`[Part 2]` 這種含文字的不受影響。
- `${current}` 這幾個字本身：寫成 `\${current}`，見[句數代入](#句數代入)。

### 注意

- 一句不要跨兩行寫。要換行請寫 `<br>`。
- 句中可以用的標籤：`<b>`、`<strong>`、`<u>`、`<i>`、`<em>`、`<br>`、`<span>`、`<small>`、`<sup>`、`<sub>`、`<mark>`、`<s>`、`<code>`、`<kbd>`、`<a>`、`<img>`，以及所有色名標籤（`<c-key>` 等）。其他標籤（例如 `<div>`）會把前後的文字切開，分別處理。
- 現有用 `<sub-line>` 寫的網頁不受影響，不需要改。

## 句數代入

句子裡寫 `${current}`，顯示時換成目前第幾句；`${total}` 換成總句數。錄影時看一眼就知道還剩幾句。

```html
<ui-subtitle>
  [${current}/${total}] 先圈出題目的 keywords。
  [${current}/${total}] 再看時態。
  [${current}/${total}] 最後想一個例子。
</ui-subtitle>
```

顯示為 `[1/3] 先圈出題目的 keywords。`、`[2/3] 再看時態。`、`[3/3] 最後想一個例子。`

- 整條字幕的所有段落一起依順序數，第一句是 1。
- 大小寫不拘，大括號裡可以留空白：`${ Current }` 也可以。
- 簡寫、完整的 `<sub-line>`、旁白檔裡都能用。
- 要顯示這幾個字本身時，寫成 `\${current}`。
- 寫在 `${…}` 裡的其他文字不會被代入，照原樣顯示。

## 外部旁白檔（src）

旁白可以寫在另一個 `.js` 檔，網頁裡只留一個空的字幕條。改旁白只動旁白檔，網頁完全不用碰。

### 第一步：建立旁白檔

在網頁旁邊建一個 `.js` 檔，例如 `ielts-trailer-narration.js`。第一行與最後一行是固定的外殼，照抄就好；中間就是[簡寫](#簡寫一行一句)：

```js
UiSubtitle.text(function () {/*
Nelson||剛起步，東看一影片、西讀一網頁，眾說紛紜、甚至於相互牴觸，不知何去何從嗎？
上岸心得、各家影片、高分模板、補習、讀書會全試過，仍卡關嗎？
雅思口說起步走課程
我是 Nelson，十八年輔考經驗，
帶你認清卡關的根本原因：<c-key>腦內直譯</c-key>。
革除這個習慣，實現自由造句，
說得有道理，也說得有條理。（${current}/${total}）
*/});
```

外殼只有兩行：

- 第一行：`UiSubtitle.text(function () {/*`
- 最後一行：`*/});`

中間的內容可以寫任何文字，包含引號、反引號與 `${current}`，不用另外處理。唯一不能出現的是 `*/` 這兩個字元連在一起。

### 第二步：網頁加上 src

```html
<ui-subtitle id="sub1" src="ielts-trailer-narration.js" bottom="12px" end-dot="true" end-dot-icon="bi-arrow-right"></ui-subtitle>

<script src="https://cdn.jsdelivr.net/gh/studyadvice/openbox@main/sub/ui-subtitle.js"></script>
```

- `src` 的路徑相對於網頁，寫法和 `<img src>` 一樣，可以是 `narration/trailer.js`、`../narration/trailer.js`，也可以是完整網址。
- 外觀、快捷鍵、結尾圖示這些屬性照舊寫在 `<ui-subtitle>` 上，旁白檔只放旁白。
- 網頁不需要另外寫 `<script src="ielts-trailer-narration.js">`，字幕條會自己載入。
- 直接雙擊開啟本機網頁也能用，不需要伺服器。

### 載入時機

- 旁白檔還沒載入完成時按下的快捷鍵、link-when 的 `do="next"` 等動作，會先記著，載入後依序補做，不會漏掉。
- 寫了 `autoplay` 時，等旁白檔載入完成才開始。
- 旁白檔找不到或寫錯時，字幕框會直接顯示「旁白檔 xxx.js 找不到檔案或無法載入」或「裡面沒有呼叫 UiSubtitle.text()」，錄影前開一次網頁就看得到。

### 旁白檔裡的段落與 link-when

旁白檔一樣可以用 `{#id}` 分段，網頁裡的 link-when 直接指定這個 id：

```js
UiSubtitle.text(function () {/*
{#intro}
Nelson||剛起步，東看一影片、西讀一網頁……
上岸心得、各家影片、高分模板……

{#core}
帶你認清卡關的根本原因：<c-key>腦內直譯</c-key>。
*/});
```

```html
<ui-subtitle id="sub1" src="ielts-trailer-narration.js"></ui-subtitle>
<button id="btn-core" type="button">講重點</button>

<link-when source="#btn-core" event="click" target="#core" do="play" once="false"></link-when>
```

`#core` 是旁白檔載入後才出現的，所以在載入完成前觸發的 link-when 找不到它。一般情況下，網頁打開後不到一秒就載入完成，不會遇到。

### 網頁裡和旁白檔都有內容時

旁白檔的內容放在字幕條原有內容的後面。例如網頁裡先寫一句開場，其他放在旁白檔：

```html
<ui-subtitle src="ielts-trailer-narration.js">
  Nelson||大家好。
</ui-subtitle>
```

### 另一種載入方式

不想用 `src` 時，也可以在網頁自己載入旁白檔。這時旁白檔的第一個參數要寫字幕條：

```js
UiSubtitle.text('#sub1', function () {/*
Nelson||剛起步……
*/});
```

```html
<ui-subtitle id="sub1"></ui-subtitle>

<script src="https://cdn.jsdelivr.net/gh/studyadvice/openbox@main/sub/ui-subtitle.js"></script>
<script src="ielts-trailer-narration.js"></script>
```

旁白檔一定要放在 `ui-subtitle.js` 後面。一般建議用 `src`，比較單純。

## 多個網頁與不同科目

每個網頁搭配自己的旁白檔，旁白檔之間互不影響，科目、內容都不限。建議依課程分資料夾：

```
ielts/
  ielts-trailer.html
  ielts-trailer-2.html
  narration/
    ielts-trailer.js
    ielts-trailer-2.js
toeic/
  unit3.html
  narration/
    unit3.js
```

```html
<!-- ielts/ielts-trailer.html -->
<ui-subtitle id="sub1" src="narration/ielts-trailer.js"></ui-subtitle>

<!-- toeic/unit3.html -->
<ui-subtitle id="sub1" src="narration/unit3.js"></ui-subtitle>
```

同一頁可以有好幾條字幕，各自指定不同的旁白檔：

```html
<ui-subtitle id="sub-teacher" src="narration/teacher.js"></ui-subtitle>
<ui-subtitle id="sub-student" src="narration/student.js" place="inline" key-next="ctrl+alt+num6"></ui-subtitle>
```

兩條字幕指定同一個旁白檔時，旁白檔只載入一次。

## 從舊寫法改成簡寫

以原本的預告片頁面為例。改寫前：

```html
<ui-subtitle id="sub1" bottom="12px" end-dot="true" end-dot-icon="bi-arrow-right">
  <sub-line speaker="Nelson">剛起步，東看一影片、西讀一網頁，眾說紛紜、甚至於相互牴觸，不知何去何從嗎？</sub-line>
  <sub-line>上岸心得、各家影片、高分模板、補習、讀書會全試過，仍卡關嗎？</sub-line>
  <sub-line>雅思口說起步走課程</sub-line>
</ui-subtitle>
```

改成網頁內簡寫：

```html
<ui-subtitle id="sub1" bottom="12px" end-dot="true" end-dot-icon="bi-arrow-right">
  Nelson||剛起步，東看一影片、西讀一網頁，眾說紛紜、甚至於相互牴觸，不知何去何從嗎？
  上岸心得、各家影片、高分模板、補習、讀書會全試過，仍卡關嗎？
  雅思口說起步走課程
</ui-subtitle>
```

或改成外部旁白檔：

```html
<ui-subtitle id="sub1" src="narration/ielts-trailer.js" bottom="12px" end-dot="true" end-dot-icon="bi-arrow-right"></ui-subtitle>
```

```js
// narration/ielts-trailer.js
UiSubtitle.text(function () {/*
Nelson||剛起步，東看一影片、西讀一網頁，眾說紛紜、甚至於相互牴觸，不知何去何從嗎？
上岸心得、各家影片、高分模板、補習、讀書會全試過，仍卡關嗎？
雅思口說起步走課程
*/});
```

步驟：

1. 把 `<sub-line speaker="Nelson">` 換成 `Nelson||`。
2. 把其他的 `<sub-line>` 刪掉。
3. 把所有 `</sub-line>` 刪掉。
4. 要用旁白檔時，把整段文字剪下，貼進旁白檔的外殼中間，網頁的 `<ui-subtitle>` 加上 `src`。

## 常見問題

**字幕沒出現，字幕框顯示「找不到檔案或無法載入」**

`src` 的路徑寫錯，或旁白檔沒有放在對的位置。路徑是相對於網頁，不是相對於 `ui-subtitle.js`。

**字幕框顯示「裡面沒有呼叫 UiSubtitle.text()」**

旁白檔的外殼寫錯了，常見的是第一行少了 `{/*`，或最後一行少了 `*/});`。也可能是旁白內容裡出現了 `*/`，讓外殼提早結束。

**改了旁白檔，網頁卻還是舊的**

網頁放在伺服器上時，瀏覽器可能記住了舊的旁白檔。按 Ctrl+F5 強制重新整理即可。

**改了元件，網頁卻還是舊的**

用 jsDelivr 載入 `@main` 的元件時，更新可能要一段時間才生效。

**某一句被誤判成說話者**

句子裡有 `||`，例如程式的 `a || b`。寫成 `a \|| b` 即可。

**某一句的開頭被當成時間**

句子開頭是 `[2]` 這種方括號裡只有數字的寫法。寫成 `\[2]` 即可。

**簡寫的句子被拆成兩句**

一句跨了兩行。把它接成一行，需要換行的地方寫 `<br>`。

**網頁剛打開時，畫面上閃過一整段旁白文字**

這是元件載入前，瀏覽器先把字幕條裡的文字顯示出來。改用外部旁白檔就不會發生，因為網頁裡的字幕條是空的。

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
| `src` | 不設 | 外部旁白檔（`.js`）的路徑，相對於網頁，見[外部旁白檔](#外部旁白檔src)。 |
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
