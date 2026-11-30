# text-fx

`<text-fx>` 控制「虛擬段落」的出現時機：直接子元素是一個虛擬段落，依序出現；用 `delay`、`together`、`typing` 排時間，第一個段落的 `autoplay` 決定要不要在進入畫面時自動開始。段落內可用 `<c-key>` 等色名標籤，也可以放 `<mark-fx>`、`<note-fx>`、`<zoom-fx>`、`<swap-fx>`、`<insert-fx>`、`<shake-fx>`、`<glow-fx>`、`<dissolve-fx>` 做標記、註解、放大、替換、插入、抖動、發光與溶解。可以放進 `mini-table` 的儲存格、`slider-show` 的投影片。元件不使用 Shadow DOM。

| 檔案 | 標籤 | 用途 |
| --- | --- | --- |
| `text-fx.js` | `<text-fx>` | 控制虛擬段落的出現、消失與段落內的標記效果。 |
| `text-fx-demo-11-23-26.html` | | 範例（越新越上面）：新的出現效果、swap-fx、insert-fx、shake-fx 與 glow-fx、dissolve-fx、zoom-fx、autoplay、mark-fx 與 note-fx、基本用法、效果、打字、時間編排、消失、step 與 loop、link-when、mini-table、slider-show。 |

## 快速開始

```html
<script src="text-fx.js"></script>

<text-fx>
  <span autoplay="false">I enjoy traveling</span>
  <span delay="600">, which is why</span>
  <span typing="1200">I save up for a <c-key>luxury trip</c-key> abroad ...</span>
  <p delay="400">這一段自成一行。</p>
</text-fx>
```

`<p>`、`<div>`、`<li>`、`<h1>` 到 `<h6>` 等區塊標籤自成一行，不用寫 `<br>`；`<span>`、`<b>` 等行內標籤接在上一段後面。`<p>` 要接在上一段後面就寫 `inline`，`<span>` 要自成一行就寫 `block`。容器寫了 `inline`（放進句子裡）時，`<p>` 也會接在一起。段落之間的空白由元件處理：下一段以標點開頭、或前後是中日韓文字時不加空白，其他情況補一個空白。

## 自動播放

`autoplay` 只寫在第一個虛擬段落上。

| 寫法 | 說明 |
| --- | --- |
| 不寫（預設） | 元件進入畫面時自動開始。 |
| `autoplay="false"` | 不自動開始，畫面中央出現 ▶，點 ▶ 或點區域才開始。 |

## 容器屬性

| 屬性 | 預設 | 說明 |
| --- | --- | --- |
| `effect` | `fade` | `fade`、`slide-up`、`slide-down`、`slide-left`、`slide-right`、`zoom`、`pop`、`wipe`、`words`、`scramble`、`drop`、`dissolve`、`none`。前九個名稱同 ui-play 的 `show-fx`；`words` 逐詞浮現，`scramble` 由亂碼解成正確文字，`drop` 逐字落下回彈，`dissolve` 由碎片聚合。 |
| `speed` | `400`（`fade` 900、`pop` 550、`words` 500、`drop` 550、`dissolve` 1000、`scramble` 1200） | 效果時間（ms）。`words`、`drop` 是每個單位的時間，`scramble`、`dissolve` 是總時間。 |
| `stagger` | `words` 80、`drop` 40 | `words`、`drop` 每個單位之間的間隔（ms）。 |
| `scramble-color` | `key` | `scramble` 尚未解出的亂碼顏色。 |
| `distance` | `24px` | slide 的滑入距離。 |
| `delay` | `0` | 每一段開始前的預設等待（ms）。 |
| `end-delay` | `0` | 全部播完後等多久才發出 `text-fx:end`（ms）；有 `loop` 時也延後重播。 |
| `out` | `fade` | 消失效果，名稱同 `effect`（`scramble` 除外）。 |
| `collapse` | 關 | 還沒出現與消失後的段落不保留空間；預設保留，版面不跳動。 |
| `cursor` | 顯示 | `off` 打字時不顯示游標。 |
| `type-speed` | `50` | 打字沒給總時間時，每字所需 ms。 |
| `step` | 關 | 每一段都等點擊才出現。 |
| `replay` | 無 | `show`：每次離開畫面再回來都重播。 |
| `loop`、`loop-delay` | 關、`1800` | 播完後淡出並重播，`loop-delay` 是等待時間（ms）。 |
| `inline` | 關 | 容器改成 inline，可放進句子裡。 |
| `motion` | 無 | `always`：系統設定為「減少動態」時仍播放動畫。 |

屬性只在載入時讀取一次。

## 虛擬段落屬性

| 屬性 | 說明 |
| --- | --- |
| `autoplay` | 只在第一個段落有效，見上節。 |
| `delay` | 這一段開始前等多久（ms，也可寫 `1.2s`）。 |
| `together` | 和上一段同時開始，`delay` 從上一段開始時算起。舊名 `with` 已停用。 |
| `effect`、`speed`、`stagger`、`scramble-color`、`distance`、`out`、`out-speed`、`collapse` | 同容器，只管這一段。 |
| `typing` | 打字效果，值是總時間（ms）；不寫值就用 `type-speed` 計算。段落裡的標籤樣式會保留。 |
| `stay` | 出現完成後停留幾 ms 再消失；只寫屬性名稱時為 1500。 |
| `wait-fx` | 段落內的效果標籤播完，下一段才開始（預設不等）。 |
| `block` | 自成一行，給 `<span>` 等行內標籤用（區塊標籤預設就自成一行）。 |
| `inline` | 接在上一段後面，給 `<p>`、`<div>` 等區塊標籤用。 |
| `space`、`no-space` | 強制加上或取消與上一段之間的空白。 |

`fade` 一開始模糊 16px 並發亮，前半段慢慢收斂，後半段才完全清晰。位移類效果（slide、zoom、pop、wipe）會讓段落變成 inline-block，長句會整塊換行；長句建議用 `fade`、`typing`，或逐詞、逐字處理的 `words`、`scramble`、`drop`、`dissolve`，這些效果不影響換行。

## 段落內的效果標籤

寫在虛擬段落裡，段落出現後依書寫順序執行，寫法與 ui-play、ui-post 一致。空標籤加 `text`（與 `nth`）是「指令形式」，指定段落裡要處理的文字，省略 `text` 就是整個段落；把文字包在標籤裡是「包覆形式」（`mark-fx`、`zoom-fx`）。

```html
<p>Yes, I very like reading novels.
  <mark-fx kind="strike" text="very"></mark-fx>
  <note-fx text="very">very 不能修飾動詞，改成 really</note-fx>
  <zoom-fx text="novels" delay="400" stay="800"></zoom-fx>
</p>

<p>先讀<mark-fx kind="underline" color="red">題目</mark-fx>，再用一句話點題。</p>

<p>Remember this key phrase.
  <mark-fx kind="box" color="key" text="key phrase" delay="400" stay="1500"></mark-fx>
</p>

<p>Reading is good for children.
  <swap-fx text="good" to="beneficial" mode="roll"></swap-fx>
</p>

<p>I went to library yesterday.
  <insert-fx before="library">the</insert-fx>
</p>

<p>He don't like vegetables.
  <shake-fx text="don't" color="red" keep-color></shake-fx>
  <swap-fx text="don't" to="doesn't"></swap-fx>
</p>

<p>Avoid fillers like you know.
  <dissolve-fx text="you know" color="red"></dissolve-fx>
</p>
```

| 標籤 | 屬性 | 說明 |
| --- | --- | --- |
| `<mark-fx>` | `kind`、`color`、`text`、`nth`、`target`、`thickness`、`rough`、`padding`、`speed`、`line-style`、`direction`、`arrow-length`、`text-color`、`seed` | `kind` 有 `highlight`、`underline`、`circle`、`box`、`strike`、`bracket`、`wavy`、`double`、`cross`、`arrow`、`color`。 |
| `<note-fx>` | `text`、`nth`、`target`、`position`、`offset-x`、`offset-y`、`color`、`bg-color`、`border-color`、`font-size`、`max-width`、`pointer`、`variant`、`icon`、`icon-color`、`rotate`、`shadow`、`shadow-color`、`radius`、`border-width`、`speed` | 註解內容寫在標籤內。 |
| `<zoom-fx>` | `text`、`nth`、`target`、`scale`、`speed`、`stay` | 放大一下再恢復：`scale` 預設 `1.15`，`speed` 是放大與縮回各自的時間（預設 `300`），`stay` 是放大後停留（預設 `600`）。用 transform 放大，不推擠旁邊的文字；整句放大時 inline 段落會暫時變成 inline-block，長句建議用 `text` 指定幾個字。 |
| `<swap-fx>` | `text`、`nth`、`target`、`to`、`mode`、`color`、`speed`、`type-speed`、`stay` | 把文字換成 `to`，也可以把要換的字包在標籤裡。`mode`：`flip`（翻牌，預設）、`roll`（上下捲動，寬度平順變化）、`retype`（倒退鍵刪掉後重新打字）。`color` 是新文字顏色（預設 `green`，`inherit` 不換色）。加 `stay` 會在停留後換回原文字。省略 `text` 時不處理整個段落。 |
| `<insert-fx>` | `before`、`after`、`nth`、`color`、`mark-color`、`mark`、`space`、`speed`、`stay` | 內容是要插入的字，插在 `before` 或 `after` 指定的文字旁，插入點下方出現 `^`。英文自動補空白（`space="none"` 關閉），中文不補。`color` 預設 `green`，`mark-color` 預設 `red`，`mark="off"` 不顯示 `^`。 |
| `<shake-fx>` | `text`、`nth`、`target`、`distance`、`times`、`speed`、`color`、`keep-color` | 左右抖動，幅度逐漸變小。`distance` 預設 `5px`，`times` 預設 `3`，`speed` 預設 `500`。`color` 是抖動時的文字顏色，`keep-color` 抖完保留。 |
| `<glow-fx>` | `text`、`nth`、`target`、`color`、`size`、`times`、`speed`、`text-color`、`keep-color`、`stay` | 發光脈動。用實色的 text-shadow 加模糊做光暈，不使用透明色。`color` 預設 `key`，`size` 預設 `10px`，`times` 預設 `2`（`infinite` 一直發光，可配合 `stay` 停止），`speed` 是每次脈動的時間（預設 `900`）。 |
| `<dissolve-fx>` | `text`、`nth`、`target`、`speed`、`stay`、`spread`、`color`、`seed` | 逐字溶解成碎片，停留 `stay`（預設 `500`）後聚合，最後恢復原狀。`speed` 是溶解與聚合各自的時間（預設 `900`），`spread` 是散開距離（預設 `1`，單位 em），`color` 是碎片顏色。省略 `text` 就是整個段落。 |
| 共用 | `delay`、`start`、`stay`、`fade-out` | `delay` 延後執行；`start="together"` 和前一個效果同時開始（舊寫法 `start="with"` 已停用）；`stay` 停留多久後消失或恢復（`mark-fx`、`note-fx`、`swap-fx`、`insert-fx` 預設 `forever`）。 |

想要「外框標示一下就恢復」，就在 `mark-fx` 加 `stay`。標記與註解會隨版面寬度改變自動重新對位。

## 方法與串接

`play()`、`replay()`、`reset()`、`finish()`、`next()` 可以由 `link-when` 的 `do` 呼叫。播完時發出會冒泡的 `text-fx:end`，可以用 `<link-when source="#a" event="text-fx:end" target="#b" do="play">` 串接。

## 授權


本專案以 MIT 授權釋出。

```
MIT License

Copyright (c) 2026 studyadvice

Permission is hereby granted, free of charge, to any person obtaining a copy
of this software and associated documentation files (the "Software"), to deal
in the Software without restriction, including without limitation the rights
to use, copy, modify, merge, publish, distribute, sublicense, and/or sell
copies of the Software, and to permit persons to whom the Software is
furnished to do so, subject to the following conditions:

The above copyright notice and this permission notice shall be included in all
copies or substantial portions of the Software.

THE SOFTWARE IS PROVIDED "AS IS", WITHOUT WARRANTY OF ANY KIND, EXPRESS OR
IMPLIED, INCLUDING BUT NOT LIMITED TO THE WARRANTIES OF MERCHANTABILITY,
FITNESS FOR A PARTICULAR PURPOSE AND NONINFRINGEMENT. IN NO EVENT SHALL THE
AUTHORS OR COPYRIGHT HOLDERS BE LIABLE FOR ANY CLAIM, DAMAGES OR OTHER
LIABILITY, WHETHER IN AN ACTION OF CONTRACT, TORT OR OTHERWISE, ARISING FROM,
OUT OF OR IN CONNECTION WITH THE SOFTWARE OR THE USE OR OTHER DEALINGS IN THE
SOFTWARE.
```
