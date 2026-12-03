# ui-shelf

`<ui-shelf>` 在等角投影的底座上排出一排立體方塊，每塊有 Bootstrap Icons 圖示與標籤。尺寸、角度、顏色、文字、圖示都能用屬性調整。方塊可以連到其他網頁，或把同一頁的指定區域顯示出來，也可以用 [`<link-when>`](../lw/README.md) 和其他元件串接。單一 `.js` 檔，載入後自動注入樣式，不使用 Shadow DOM。頁面需要先引用 Bootstrap Icons。

互動範例：[`ui-shelf-demo-11-25-26.html`](ui-shelf-demo-11-25-26.html)。

```html
<link rel="stylesheet" href="https://cdn.jsdelivr.net/npm/bootstrap-icons@1.11.3/font/bootstrap-icons.min.css">

<ui-shelf autoplay grid>
  <iso-item icon="film" label="Editor" href="editor.html"></iso-item>
  <iso-item icon="book" label="Lessons" href="#lessons"></iso-item>
  <iso-item icon="image" label="Photoshop" selected></iso-item>
  <iso-item icon="list-check" label="Align"></iso-item>
  <iso-item icon="circle-square" label="Elements"></iso-item>
</ui-shelf>

<script src="ui-shelf.js"></script>
```

## 進場

- 寫了 `autoplay`：元件捲進畫面就開始進場，方塊依序從底座升起，標籤隨後淡入。
- 沒寫 `autoplay`：底座先出現，中間有開始按鈕，點元件任何地方都會開始進場。按鈕文字用 `start-text` 修改，寫 `none` 不顯示按鈕。

## 點選方塊

- `href` 是網址：直接連過去，`target="_blank"` 開新分頁。
- `href` 是 `#id`：顯示同一頁的該區域，同一組的其他 `#id` 區域會隱藏。這些區域一開始都是隱藏的，只有 `selected` 那塊對應的區域會先顯示。
- 沒寫 `href`：方塊亮起，可以用 link-when 串接其他元件。

## 搭配 link-when

```html
<!-- 進場跑完後播放下一組 -->
<link-when source="#shelf1" event="done" target="#shelf2" do="play"></link-when>

<!-- 點選第 2 塊（沒寫 href 的方塊，從 1 起算）時顯示區塊，可重複觸發 -->
<link-when source="#shelf1" event="ui-shelf:select" detail-match="index:2"
           target="#panel" do="show" once="false"></link-when>

<!-- 指定選取第 3 塊 -->
<link-when source="#other" event="done" target="#shelf1"
           call="UiShelf.select" call-arg="3"></link-when>
```

`event="done"` 預設是進場跑完；`<ui-shelf>` 寫了 `done="all"` 時，改成每一塊都點過才觸發。當目標時，`do` 可寫 `play`、`reset`、`next`、`prev`。

## `<ui-shelf>` 屬性

| 屬性 | 預設 | 說明 |
| --- | --- | --- |
| `tile` | `110` | 方塊正面寬度（px），其他尺寸依此比例計算。 |
| `tile-height` | `tile` × 1.3 | 方塊高度（px）。 |
| `depth` | `26` | 方塊厚度（px）。 |
| `gap` | `8` | 方塊間距（px）。 |
| `angle` | `30` | 等角投影的斜度（度），範圍 5 到 60。 |
| `ledge` | `tile` × 0.5 | 方塊前方底座的寬度（px），標籤放在這裡。 |
| `base` | `16` | 底座厚度（px）。 |
| `autoplay` | 不設 | 捲進畫面就開始進場。 |
| `start-text` | `點擊開始` | 開始按鈕的文字；`none` 不顯示按鈕。 |
| `speed` | `520` | 每塊方塊進場的時間（ms），`0` 為直接顯示。 |
| `stagger` | `130` | 方塊之間的進場間隔（ms）。 |
| `done` | 不設 | 寫 `all` 時，完成改成每一塊都點過。 |
| `fit` | 不設 | 放大或縮小到填滿寬度。不寫時只在寬度不夠時縮小。 |
| `align` | 置中 | 寫 `left` 靠左。 |
| `grid` | 不設 | 加上點狀背景，點的顏色用 `dot` 調整。 |
| `no-scroll` | 不設 | 顯示同頁區域時不自動捲動過去。 |
| `face` | `bg-alternative` | 方塊正面顏色，側面、頂面、底座的深淺由它算出。 |
| `line` | `shell` | 線條與圖示顏色。 |
| `active` | `key` | 選取時的線條、圖示、標籤顏色。 |
| `label-color` | `vanilla` | 標籤文字顏色。 |
| `label-size` | `1rem` | 標籤字級。 |
| `icon-size` | 依 `tile` 計算 | 圖示字級，例如 `2.5rem`。 |
| `bg` | `background` | 元件背景色，也是陰影漸層的終點色。 |

顏色屬性接受 19 色色名（`background`、`bg-alternative`、`shell`、`vanilla`、`yellow`、`pink`、`red`、`green`、`blue`、`brave`、`violet`、`key`、`calm`、`quiet`、`sage`、`playful`、`urgent`、`energetic`、`dreamy`、`salmon`）或色碼。

## `<iso-item>` 屬性

| 屬性 | 說明 |
| --- | --- |
| `icon` | Bootstrap Icons 名稱，寫 `film` 或 `bi-film` 都可以。 |
| `label` | 標籤文字。 |
| `href` | 網址時連過去；`#id` 時顯示同一頁的該區域。 |
| `target` | 外部連結的開啟方式，例如 `_blank`。 |
| `accent` | 這一塊亮起時的顏色，蓋過 `active`。 |
| `selected` | 進場後預設亮起；有 `#id` 時該區域一開始就顯示。 |

## 授權

MIT License

Copyright (c) 2026 studyadvice

Permission is hereby granted, free of charge, to any person obtaining a copy of this software and associated documentation files (the "Software"), to deal in the Software without restriction, including without limitation the rights to use, copy, modify, merge, publish, distribute, sublicense, and/or sell copies of the Software, and to permit persons to whom the Software is furnished to do so, subject to the following conditions:

The above copyright notice and this permission notice shall be included in all copies or substantial portions of the Software.

THE SOFTWARE IS PROVIDED "AS IS", WITHOUT WARRANTY OF ANY KIND, EXPRESS OR IMPLIED, INCLUDING BUT NOT LIMITED TO THE WARRANTIES OF MERCHANTABILITY, FITNESS FOR A PARTICULAR PURPOSE AND NONINFRINGEMENT. IN NO EVENT SHALL THE AUTHORS OR COPYRIGHT HOLDERS BE LIABLE FOR ANY CLAIM, DAMAGES OR OTHER LIABILITY, WHETHER IN AN ACTION OF CONTRACT, TORT OR OTHERWISE, ARISING FROM, OUT OF OR IN CONNECTION WITH THE SOFTWARE OR THE USE OR OTHER DEALINGS IN THE SOFTWARE.
