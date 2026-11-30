# ui-playlist

`<ui-playlist>` 是播放清單與同步逐字稿：左側是播放清單，中間是封面、波形與播放控制，右側是跟著播放進度亮起、自動捲動的逐字稿。適合聽力精聽、跟讀、Section 1 到 4 的逐句講解與填空練習。

- **真的音檔或模擬時鐘**：寫了 `src` 就播放音檔；沒有 `src`，或音檔載入失敗時，用內建的模擬時鐘依時間戳播放。錄教學影片時，不放音檔也能看到同步效果。
- **精聽功能**：點句子跳到那一句、單句重播、調整速度、前後跳秒、點波形或刻度跳到那個時間、盲聽遮罩。
- **標註**：`<pl-key>` 關鍵字、`<pl-note>` 同義替換或註解、`<pl-gap>` 答案；`practice` 模式時 `<pl-gap>` 變成填空格，可以批改。
- **一次換整組主題**：`theme` 一次套用配色、圖示、App 名稱、清單標題與介面語言，每一項都能再用屬性覆寫。

單一檔案，CSS 由 JS 自動注入，不使用 Shadow DOM。顏色一律實色，不使用透明度。畫面是自創的通用介面，不模仿任何真實產品。

| 檔案 | 標籤 | 用途 |
| --- | --- | --- |
| `ui-playlist.js` | `<ui-playlist>`、`<pl-track>`、`<pl-line>`、`<pl-key>`、`<pl-gap>`、`<pl-note>` | 播放清單與同步逐字稿。 |
| `ui-playlist-demo-11-28-26.html` | | 範例六則：Section 1 標註、填空與盲聽、Podcast 清單、講座單句重播、主題與自訂配色、真的音檔。 |
| `demo-tone.wav` | | 範例 6 用的 12 秒測試音，每一句開頭有一聲短嗶。 |

## 目錄

- [快速開始](#快速開始)
- [音檔 pl-track](#音檔-pl-track)
- [句子 pl-line](#句子-pl-line)
- [句子裡的標註](#句子裡的標註)
- [播放與精聽](#播放與精聽)
- [填空練習與盲聽](#填空練習與盲聽)
- [主題 theme](#主題-theme)
- [ui-playlist 屬性](#ui-playlist-屬性)
- [方法](#方法)
- [授權](#授權)

## 快速開始

```html
<ui-playlist theme="exam">
  <pl-track src="section1.mp3" title="Section 1" artist="Booking a cottage">
    <pl-line at="0:00" speaker="Agent">Good morning, Lakeside Holidays. How can I help?</pl-line>
    <pl-line at="0:03" speaker="Caller">I'd like to <pl-key>book</pl-key> a cottage for <pl-gap answer="August">August</pl-gap>.</pl-line>
    <pl-line at="0:08" speaker="Agent">How many people will be <pl-note text="staying">in the group</pl-note>?</pl-line>
  </pl-track>
</ui-playlist>

<script src="https://cdn.jsdelivr.net/gh/studyadvice/openbox@main/pl/ui-playlist.js"></script>
```

畫面先以 `canvas-width`（預設 1200）× `canvas-height`（預設 620）排版，再依可用寬度等比縮放。

## 音檔 pl-track

| 屬性 | 說明 |
| --- | --- |
| `src` | 音檔網址。沒寫或載入失敗時，用模擬時鐘播放。 |
| `title`、`artist` | 標題與副標題，顯示在清單與中間的播放區。 |
| `duration` | 長度，寫秒數或 `分:秒`。有 `src` 時預設從音檔讀取；沒有 `src` 時預設是最後一句的時間加 6 秒。 |
| `badge` | 清單上的小標籤，例如 `Q1–5`。 |
| `icon` | 封面圖示：Bootstrap Icons（`bi-` 開頭，頁面要載入 bootstrap-icons 的 CSS），或內建的 `wave`、`mic`、`cap`、`radio`、`headset`、`music`；都沒有時顯示標題的第一個字。 |
| `color` | 封面顏色，預設強調色與第二強調色輪流。 |

音檔要和網頁同源，或伺服器允許跨來源讀取；瀏覽器規定第一次播放聲音必須由使用者按下按鈕，所以有聲音時建議用預設的 `trigger="button"`。

## 句子 pl-line

| 屬性 | 說明 |
| --- | --- |
| `at` | 這一句開始的時間：秒數（`65`、`65.5`）或 `分:秒`（`1:05`、`1:05.5`），也接受 `時:分:秒`。一句會亮到下一句開始為止。 |
| `speaker` | 說話者，同一個名字自動配同一個顏色。 |

## 句子裡的標註

| 標籤 | 說明 |
| --- | --- |
| `<pl-key>` | 關鍵字，用第二強調色加粗；播放到這一句時加上底線。 |
| `<pl-note text="…">` | 在字旁邊加一個小標籤，適合寫同義替換或中文意思。`hide-notes` 可以全部隱藏。 |
| `<pl-gap answer="…">` | 答案。一般模式直接標出答案；`practice` 模式變成填空格。`answer` 可以用 `|` 寫多個可接受的答案，標籤之間的文字沒寫 `answer` 時當作答案。`size` 指定填空格寬度（字數），`placeholder` 是提示文字。 |

## 播放與精聽

- **播放控制**：上一首（播放超過 3 秒時回到開頭）、往回跳、播放與暫停、往前跳、下一首。`skip` 指定跳幾秒。
- **速度**：`speeds` 是速度選項，用 `|` 分隔；`rate` 是起始速度；`hide-speeds` 隱藏速度列。
- **點句子**：跳到那一句並開始播放。
- **波形**：點波形跳到那個時間，點波形下方的刻度跳到那一句的開頭。波形依標題產生，不是分析音檔得到的。
- **自動捲動**：逐字稿右上角的按鈕，或屬性 `follow="false"` 預設關閉。
- **單句重播**：逐字稿右上角的按鈕，或屬性 `loop-line` 預設開啟。開啟後，播到下一句時會跳回這一句的開頭；點別的句子就換成重播那一句。
- **清單**：一首播完自動接下一首；`auto-next="false"` 改成停住。整個清單播完時，執行 `reveal-targets`、`remove-targets`（逗號分隔；只寫 id 可以省略 `#`，也可以寫選擇器），link-when 的 `event="done"` 也對應這個時間點。

## 填空練習與盲聽

- `mode="practice"`：`<pl-gap>` 變成填空格，逐字稿右上角出現「檢查答案」，批改目前這個音檔的填空。
- 大小寫、多餘空白與句尾標點不影響判斷；`case-sensitive` 改成要分大小寫。
- 答錯的填空變紅色，旁邊顯示答案；`show-answer="false"` 不顯示答案。學生修改後，該格的標記會清掉。
- 批改時在 `<ui-playlist>` 上發出會冒泡的 `ui-playlist:check` 事件，`e.detail` 含 `score`、`total`、`wrong`。
- `blind`：先用遮罩蓋住逐字稿，按「顯示逐字稿」才看得到；`blind-text`、`reveal-label` 可以改文字。

## 主題 theme

| `theme` | 強調色 | 圖示 | App 名稱 | 清單標題 | 介面語言 |
| --- | --- | --- | --- | --- | --- |
| `default` | key | 波形 | Listening Lab | 播放清單 | 中文 |
| `podcast` | playful | 麥克風 | Podcast Studio | Episodes | 英文 |
| `lecture` | indigo | 學士帽 | Lecture Hall | Lectures | 英文 |
| `radio` | yellow | 收音機 | City Radio | Programmes | 英文 |
| `exam` | green | 耳機 | Listening Test | Sections | 英文 |
| `music` | pink | 音符 | Tunes | Playlist | 英文 |

套用主題之後，用 `accent`、`accent2`、`app-icon`、`app-name`、`list-title`、`ui-lang` 覆寫其中任何一項。`ui-lang` 和主題的語言不同時，清單標題也會改用該語言。

## ui-playlist 屬性

**播放**

| 屬性 | 預設 | 說明 |
| --- | --- | --- |
| `mode` | listen | `listen` 一般模式，`practice` 填空練習。 |
| `trigger` | button | `button` 按播放鍵開始；`click` 點畫面任何地方開始；`auto` 捲到畫面中自動開始（有聲音時可能被瀏覽器擋下）。 |
| `delay` | 300 | `trigger="auto"` 時，出現後等幾毫秒再開始。 |
| `start-track` | 1 | 一開始選第幾首。 |
| `speeds` | 0.75\|1\|1.25\|1.5 | 速度選項。 |
| `rate` | 1 | 起始速度。 |
| `skip` | 5 | 前後跳幾秒。 |
| `auto-next` | 開 | 一首播完自動接下一首。 |
| `follow` | 開 | 逐字稿自動捲動。 |
| `loop-line` | 關 | 單句重播。 |
| `hint` | `trigger="click"` 時為「點擊播放」 | 提示文字。 |

**版面**

| 屬性 | 預設 | 說明 |
| --- | --- | --- |
| `canvas-width` | 1200 | 設計畫面的寬度，820 到 1600。 |
| `canvas-height` | 620 | 設計畫面的高度，500 到 900。 |
| `width` | 同 `canvas-width` | 顯示寬度（px），放在較窄的容器裡會自動縮小。 |
| `list-width` | 300 | 播放清單的寬度，220 到 520。 |
| `transcript-width` | 390 | 逐字稿的寬度，280 到 760。 |
| `hide-top`、`hide-list`、`hide-transcript`、`hide-search`、`hide-speeds`、`hide-notes` | 顯示 | 隱藏上方列、播放清單、逐字稿、搜尋框、速度列、`<pl-note>` 的小標籤。 |
| `show-time`、`show-speaker` | 顯示 | 寫 `="false"` 拿掉句子的時間戳、說話者。 |

**外觀**：`theme`、`app-name`、`app-icon`、`user`（右上角頭像的文字，取第一個字；寫空字串不顯示）、`accent`、`accent2`、`bg`（預設 `base`）、`panel`（預設 `bg-alternative`）、`text-color`（預設 `shell`）。顏色可以寫色票名稱或 `#RRGGBB` 色碼；深淺是用混色算出來的，請不要寫 `rgb()` 或顏色英文名稱。

**介面文字**：`ui-lang` 切換 `zh` 或 `en` 的整組預設文字，也可以逐項覆寫：`list-title`、`transcript-title`、`search-label`、`count-unit`、`now-label`、`speed-label`、`follow-label`、`loop-label`、`check-label`、`reveal-label`、`blind-text`、`right-text`、`wrong-text`（`{n}` 會換成題數）、`answer-label`。

**批改**：`show-answer`（預設顯示，寫 `="false"` 不顯示答案）、`case-sensitive`。

## 方法

| 方法 | 說明 |
| --- | --- |
| `play()`、`pause()`、`toggle()` | 播放、暫停、切換。link-when 的 `do="play"`（預設）會呼叫 `play()`。 |
| `seek(秒)` | 跳到目前這一首的某個時間。 |
| `select(n)`、`next()`、`prev()` | 換到第 n 首並播放、下一首、上一首。 |
| `setRate(r)` | 改變速度。 |
| `check()` | `practice` 模式批改目前這一首，回傳 `{ score, total, wrong }`。 |
| `reveal()` | 拿掉盲聽遮罩。 |
| `reset()` | 停止並回到第一首開頭，清除填空與批改標記，盲聽遮罩蓋回去。 |
| `playing`、`currentTime`、`currentTrack` | 是否正在播放、目前秒數、目前第幾首（唯讀）。 |

## 授權

MIT License

Copyright (c) 2026 studyadvice

Permission is hereby granted, free of charge, to any person obtaining a copy of this software and associated documentation files (the "Software"), to deal in the Software without restriction, including without limitation the rights to use, copy, modify, merge, publish, distribute, sublicense, and/or sell copies of the Software, and to permit persons to whom the Software is furnished to do so, subject to the following conditions:

The above copyright notice and this permission notice shall be included in all copies or substantial portions of the Software.

THE SOFTWARE IS PROVIDED "AS IS", WITHOUT WARRANTY OF ANY KIND, EXPRESS OR IMPLIED, INCLUDING BUT NOT LIMITED TO THE WARRANTIES OF MERCHANTABILITY, FITNESS FOR A PARTICULAR PURPOSE AND NONINFRINGEMENT. IN NO EVENT SHALL THE AUTHORS OR COPYRIGHT HOLDERS BE LIABLE FOR ANY CLAIM, DAMAGES OR OTHER LIABILITY, WHETHER IN AN ACTION OF CONTRACT, TORT OR OTHERWISE, ARISING FROM, OUT OF OR IN CONNECTION WITH THE SOFTWARE OR THE USE OR OTHER DEALINGS IN THE SOFTWARE.
