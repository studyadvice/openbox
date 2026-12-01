# layout 版面元件：ui-cards、ui-steps

兩個以語意標籤撰寫的版面元件，共用同一套「內容來源、外觀、互動」約定。每個元件都是單一 `.js` 檔，載入後自動注入樣式，不使用 Shadow DOM。

| 檔案 | 標籤 | 用途 |
| --- | --- | --- |
| `ui-cards.js` | `<ui-cards>` `<card-item>` | 卡片網格與細節內容區，支援顯示按鈕與內容區角標。 |
| `ui-steps.js` | `<ui-steps>` `<step-item>` | 橫向或直向的流程與時間軸，點步驟顯示內容。 |

## 目錄

- [共同約定](#共同約定)
- [ui-cards.js](#ui-cardsjs)
- [ui-steps.js](#ui-stepsjs)

---

## 共同約定

`ui-cards`、`ui-steps` 共用同一套屬性命名，學會一個就能套用到另一個。完整說明見 `ui-conventions.html`。

| 屬性 | 說明 |
| --- | --- |
| `source` | 指向 `div` 或 `<template>` 的 id，填入主要內容區。 |
| `detail` | 指向 id，填入細節區。項目本身或已顯示內容裡的任何元素都可以帶這個屬性。 |
| `detail-title` | 寫在觸發元素上，覆寫細節區標題。 |
| `title` | 容器標題，讀取後會從元素移除，避免出現瀏覽器原生提示。 |
| `label`、`note`、`tooltip`、`icon`、`badge` | 項目名稱、次要說明、滑鼠提示、Bootstrap 圖示（`star-fill` 或 `bi-star-fill` 皆可）、角標。 |
| `gap`、`padding`、`size`、`height`、`*-width` | 數字，單位一律是 px。 |
| `icon-size` | 數字，單位是 rem。 |
| `color`、`accent`、`*-color` | 品牌色名稱或色碼。`accent` 一律表示選中或目前狀態的顏色。 |
| `trigger`、`detail-trigger` | `click` 或 `hover`。 |
| `toggle` | 寫在容器上，再點一次已選項目時取消；寫在觸發元素上，再點一次收起細節。 |
| `active`、`active-detail` | 初始選中的項目與初始開啟的細節。 |
| `disabled` | 停用項目或按鈕。 |
| `href`、`target` | 項目改為連結。 |
| `placeholder` | 尚未選擇時的提示，設空字串則不顯示。 |

- 內容一律複製，同一份來源可被多個元件、多個項目共用。找不到 id 時在該處顯示紅框警告，不中斷其他功能。
- 帶 `detail` 的元素自動套用按鈕樣式；已有 Bootstrap `btn` 類別時不覆蓋。
- 屬性只在載入時讀取一次，之後修改屬性不會更新畫面。沒有切換動畫。
- 元件可以放在其他元件的內容來源裡，複製出來時會自動建立，可以一層一層嵌套。

---

## ui-cards.js

`<ui-cards>` 把多張 `<card-item>` 排成卡片網格。卡片可以只是展示，也可以點擊後在下方或右側的內容區顯示細節（細節與翻面背面都直接寫在卡片裡的 `<card-detail>`、`<card-back>`）；卡片內與內容區裡任何帶 `detail` 的按鈕也能開啟細節。另外支援 `reveal` 按鈕，按下後顯示頁面上另一個隱藏區塊。遵守 ui 元件共同約定：屬性只在載入時讀取一次，內容一律複製，數字單位為 px（字級為 rem），顏色可填品牌色名稱或色碼。

> [!CAUTION]
> # ⚠️ `reveal` 的目標一律用 `<div hidden>`
> ## 不要用 `<template>`，按下按鈕後畫面會是空的
>
> `reveal` 只會移除目標的 `hidden`、`d-none` 或 `display:none`，不會展開 `<template>` 的內容。目標是 `<template>` 時，內容不會顯示；若按鈕又帶 `remove-cards`，整組卡片被移除後畫面就只剩空白。`<div hidden>` 裡可以再放 `<ui-cards>` 和下一層 `reveal` 按鈕，一層一層往下接。
>
> ```html
> <button reveal="starting-block" remove-cards>開始</button>
>
> <div id="starting-block" hidden>
>   <ui-cards>...</ui-cards>
> </div>
> ```

### 標籤

| 標籤 | 用途 |
| --- | --- |
| `<ui-cards>` | 外層容器，網格、內容區與互動設定都寫在這裡。 |
| `<card-item>` | 一張卡片，子內容會放進卡片的內文區。 |
| `<card-detail>` | 寫在 `<card-item>` 裡第一層：點卡片時在內容區顯示的細節。 |
| `<card-back>` | 寫在 `<card-item>` 裡第一層：有它的卡片就是翻面卡片，內容是背面。 |
| 任何帶 `detail` 的元素 | 細節按鈕，可放在卡片內或內容區裡。 |
| 任何帶 `reveal` 的元素 | 顯示按鈕，按下後顯示指定 id 的區塊。 |

### `<ui-cards>` 屬性：網格與卡片外觀

| 屬性 | 值 | 預設 | 說明 |
| --- | --- | --- | --- |
| `title` | 文字 | 無 | 元件大標題。 |
| `title-size` | 數字（rem）或長度 | `1.2rem` | 大標題字級。 |
| `title-color` | 顏色 | `violet` | 大標題顏色。 |
| `cols` | 整數 | `3` | 每列卡片數。 |
| `gap` | 數字（px） | `16` | 卡片間距，也是網格與內容區的距離。 |
| `align` | `center` | 靠左 | 卡片內容置中。 |
| `bordered` | 布林 | 關閉 | 整個元件加外框。 |
| `card-style` | `filled`、`plain` | 外框卡片 | 整組卡片的外觀。`filled` 以 `color` 填滿卡片；`plain` 拿掉外框與底色。個別卡片可用自己的 `card-style` 覆寫。 |
| `color` | 顏色 | `shell` | 卡片外框色，`filled` 時為底色。沒寫 `label-color` 時，標題也用這個顏色。 |
| `label-color` | 顏色 | 跟隨 `color` | 整組卡片標題（含直排標題）的顏色，和外框色分開設定。`filled` 實心卡片不套用，維持自動對比色；實心卡片要換標題顏色，請寫在那張 `<card-item>` 上。 |
| `vertical-side` | `left`、`right` | `left` | 整組直排標題的預設位置，見「直排標題」。 |
| `vertical-size` | 數字（rem）或長度 | `1.6rem` | 整組直排標題的字級。 |
| `accent` | 顏色 | `blue` | 選中卡片的外框與光暈色。 |
| `active-style` | `filled` | 無 | 目前選中的卡片以 `accent` 色實心顯示，其他卡片維持原本外觀。 |
| `card-padding` | 數字（px） | `16` | 卡片內距。 |
| `card-radius` | 數字（px） | `8` | 卡片圓角。 |
| `card-height` | 數字（px） | 自動 | 卡片最小高度。 |
| `row-height` | 數字（px） | 自動 | 網格每列的最小高度。卡片用 `span-row` 跨列時建議設定，跨列卡片的高度等於列高乘以列數再加上間距；內容較長時該列會自動加高。 |
| `frame`、`frame-color`、`frame-color-2`、`frame-width`、`frame-icon`、`frame-spacing` | 見「卡片相框」 | 無 | 整組卡片的相框預設值，卡片自己的設定優先。 |
| `stripes`、`stripe-color`、`stripe-width`、`stripe-gap`、`stripe-opacity`、`stripe-angle` | 見「斜線底紋」 | 無 | 整組卡片的斜線底紋預設值，卡片自己的設定優先。 |
| `dense` | 布林 | 關閉 | 後面的小卡片往前補跨欄、跨列留下的空格。畫面上的順序可能和 HTML 順序不同，卡片有先後順序時不建議開啟。 |
| `border-width` | 數字（px） | `1` | 卡片框線粗細。 |
| `hover-color` | 顏色 | `vanilla` | 滑鼠移到卡片上的框線色。 |
| `hover-width` | 數字（px） | 不變 | 滑過時的框線粗細，往內加粗，卡片大小與內容位置不會跳動。沒設時只換顏色。 |
| `hover-all` | 布林 | 關閉 | 讓純展示的卡片也有滑過效果。沒設時只有帶 `<card-detail>`、`<card-back>` 或 `href` 的卡片會反應；停用的卡片一律不反應。 |
| `media-position` | `left`、`inline` | 上方 | `left`：圖示或圖片放在卡片左側。`inline`：圖示縮成方框，和標題排在同一行。 |
| `media-height` | 數字（px） | `140` | 圖片高度（圖片在上方時）。 |
| `media-width` | 數字（px） | `120` | 圖示或圖片寬度（在左側時）。 |
| `icon-size` | 數字（rem）或長度 | `2rem` | 圖示大小。 |
| `icon-color` | 顏色 | 跟隨文字 | 圖示顏色。 |
| `divider` | `solid`、`dashed`、`dotted`、`none` | 無 | 卡片頁尾上方的分隔線。只寫屬性不給值時為 `solid`。 |
| `divider-color` | 顏色 | 跟隨 `color` | 分隔線顏色。 |
| `badge-color` | 顏色 | 內建 | 所有卡片角標的底色，文字色自動取對比。 |
| `tag-color` | 顏色 | `blue` | 所有卡片標籤的顏色，實心樣式的文字色自動取對比。 |
| `tag-style` | `outline`、`fill`、`soft`、`square`、`dot`、`underline` | `outline` | 所有卡片標籤的樣式：空心 pill、實心、淡底、直角空心、前置圓點、底線。 |
| `label-size`、`note-size`、`tag-size`、`body-size`、`footer-size`、`badge-size` | 數字（rem）或長度 | 內建 | 卡片各部位字級。 |

### `<ui-cards>` 屬性：內容區與互動

| 屬性 | 值 | 預設 | 說明 |
| --- | --- | --- | --- |
| `panel` | `below`、`right`、`none` | `below` | 內容區位置。只有網格裡有 `<card-detail>` 或細節按鈕時才會建立內容區。 |
| `panel-columns` | `網格,內容區` | `8,4` | `panel="right"` 時的寬度比例。 |
| `panel-height` | 數字（px） | 自動 | 內容區最大高度，超過時捲動。 |
| `panel-title` | 文字 | 空 | 內容區標題，可用 `{label}` 代入卡片的 `label`。 |
| `panel-title-size` | 數字（rem）或長度 | `1.1rem` | 內容區標題字級。 |
| `panel-title-color` | 顏色 | `violet` | 內容區標題顏色。 |
| `panel-title-line` | 顏色或 `none` | 跟隨標題色 | 標題底線顏色；`none` 移除底線。 |
| `placeholder` | 文字 | `請點選卡片。` | 尚未選擇時的提示；設空字串則不顯示。 |
| `hide-empty-panel` | 布林 | 關閉 | 尚未選擇時隱藏內容區。 |
| `panel-badge` | 文字 | 無 | 內容區右上角的角標文字。 |
| `panel-badge-icon` | Bootstrap Icons 名稱 | 無 | 內容區角標圖示。 |
| `panel-badge-color` | 顏色 | 內建 | 內容區角標底色。 |
| `panel-theme` | 關鍵字，空格分隔 | 無 | 內容區主題，見下方「內容區主題」。 |
| `panel-color` | 色名 | 跟隨 `panel-title-color` | 內容區主題的強調色。 |
| `trigger` | `click`、`hover` | `click` | 卡片開啟細節的方式。 |
| `detail-trigger` | `click`、`hover` | `click` | 細節按鈕開啟細節的方式。 |
| `toggle` | 布林 | 關閉 | 再點一次已選的卡片或按鈕時收起細節。 |
| `active-detail` | 元素 id | 無 | 載入時就開啟的細節：`<card-detail id>` 或細節按鈕的 `detail` 值。 |
| `button-color` | 顏色 | `blue` | 細節按鈕的預設底色。 |

### `<card-item>` 屬性

| 屬性 | 值 | 說明 |
| --- | --- | --- |
| `label` | 文字 | 卡片標題。 |
| `label-color` | 顏色 | 這張卡片的標題顏色，優先於 `<ui-cards>` 的 `label-color`。 |
| `vertical` | 正整數或空 | 標題直排，數字是最多幾個字；只寫 `vertical` 不限字數。見「直排標題」。 |
| `vertical-side` | `left`、`right` | 直排標題在卡片左側或右側，優先於 `<ui-cards>` 的設定。 |
| `vertical-size` | 數字（rem）或長度 | 這張卡片的直排標題字級。 |
| `note` | 文字 | 標題下方的次要說明。 |
| `card-style` | `filled`、`plain`、`outline` | 只設定這張卡片的外觀，優先於 `<ui-cards>` 的 `card-style`。整組實心時，可用 `outline` 讓這張恢復外框。 |
| `tags` | 逗號分隔文字 | 一排小標籤。個別標籤可用 `\|` 指定自己的顏色，例如 `tags="Part 2\|pink,口說\|green,雅思"`。 |
| `tag-color` | 顏色 | 這張卡片所有標籤的顏色，優先於 `<ui-cards>`；標籤自己的 `\|顏色` 最優先。 |
| `tag-style` | `outline`、`fill`、`soft`、`square`、`dot`、`underline` | 這張卡片的標籤樣式，優先於 `<ui-cards>`。 |
| `icon` | Bootstrap Icons 名稱 | 卡片圖示，`star` 或 `bi-star` 皆可。 |
| `image` | 圖片網址 | 卡片圖片，優先於 `icon`。 |
| `source` | 元素 id | 把該元素（或 `<template>`）的內容複製到卡片內文。 |
| `footer` | 文字 | 卡片頁尾。 |
| `meta` | 文字 | 標題列右側的灰色小字，例如資料來源。 |
| `media-position` | `inline` | 只讓這張卡片的圖示和標題排在同一行。 |
| `badge` | 文字 | 右上角角標。有標題列（`inline` 或 `meta`）時，角標排在標題列最右側。 |
| `badge-icon` | Bootstrap Icons 名稱 | 角標圖示。 |
| `badge-color` | 顏色 | 這張卡片的角標底色。 |
| `color`、`icon-color`、`icon-size` | 同 `<ui-cards>` | 只覆寫這張卡片。 |
| `border-width`、`hover-color`、`hover-width` | 同 `<ui-cards>` | 只覆寫這張卡片的框線與滑過效果。 |
| `label-size` 等字級屬性 | 同 `<ui-cards>` | 只覆寫這張卡片。 |
| `span-col` | 整數 | 卡片橫跨的欄數。舊寫法 `span` 仍可使用，但主控台會提示改名。 |
| `span-row` | 整數 | 卡片橫跨的列數。圖片在上方的卡片跨兩列以上時，多出來的高度會給圖片，文字區維持內容高度。 |
| `tooltip` | 文字 | 滑鼠提示。 |
| `detail-title` | 文字 | 覆寫內容區標題。 |
| `href`、`target` | 網址、視窗名稱 | 卡片改為連結。 |
| `disabled` | 布林 | 停用，外框改虛線並轉灰。 |
| `toggle` | 布林 | 再點一次這張卡片時收起細節。 |
| `stripes`、`stripe-*` | 見「斜線底紋」 | 這張卡片的斜線底紋，優先於 `<ui-cards>` 的設定。 |

### 直排標題

字數不多、要吸引注意的卡片標題可以直排。寫上 `vertical`，`label` 就變成卡片側邊的一條直欄，涵蓋卡片正面的所有區塊；`note`、`tags`、圖示、圖片、內文與頁尾照常橫排，放在直欄旁邊。

```html
<ui-cards cols="3" label-color="yellow">
  <card-item label="重點提醒" vertical="5" note="考前必看">每一題先寫出結論。</card-item>
  <card-item label="口說第2題" vertical="6" vertical-side="right" icon="mic">準備 1 分鐘。</card-item>
</ui-cards>
```

字數：每個中文字與全形標點算 1 個字；連續 1 到 3 位數字算 1 個字（縮在一格裡橫擺）；空白不算。

**違反下列任何一條，整組卡片不顯示，並在主控台印出紅字錯誤。** 看到一片空白就表示寫錯了。

| 情況 | 結果 |
| --- | --- |
| 有 `vertical` 但沒有 `label` | 整組不顯示 |
| `vertical` 的值不是正整數 | 整組不顯示 |
| 標題字數超過 `vertical` 的數字 | 整組不顯示 |
| 標題有連續 3 個以上英文字母，或連續 4 位以上數字 | 整組不顯示 |
| `vertical-side` 不是 `left` 或 `right` | 整組不顯示 |
| 同時有 `media-position="left"` 或 `"inline"`（自己寫或從 `<ui-cards>` 繼承） | 整組不顯示 |
| 同時有 `meta` | 整組不顯示 |
| 同時有 `note`、`tags`、`badge`、`footer`、`icon`、`image` | 允許，橫排放在內文區 |
| 翻面卡片、`span-col`、`span-row`、`frame` | 允許，只有正面標題直排 |

其他地方需要直排標題時，可以用 [`vt/`](../vt/README.md) 的 `<v-title>`。

### 卡片細節 `<card-detail>`

點卡片時在內容區顯示的內容，直接寫在卡片裡，不必另外寫 `<template id>`。一張卡片只能有一個 `<card-detail>`。

```html
<ui-cards cols="3" panel-title="{label}" toggle>
  <card-item icon="chat-quote" label="開場句">
    第一句不照搬題目
    <card-detail>
      <p>點卡片後在內容區顯示的完整說明……</p>
    </card-detail>
  </card-item>
</ui-cards>
```

| `<card-detail>` 屬性 | 值 | 說明 |
| --- | --- | --- |
| `id` | 文字 | 給 `<ui-cards>` 的 `active-detail` 指定載入時開啟哪一張。不需要時可省略。 |
| `source` | 元素 id | 改用頁面上該元素（建議用 `<template>`）的內容，`<card-detail>` 本身留空。多張卡片要顯示同一份細節時使用。 |
| `theme`、`color` | 同 `panel-theme`、`panel-color` | 這份細節的內容區主題與強調色，見[內容區主題](#內容區主題)。 |
| `frame`、`frame-*` | 同 `<template frame>` | 內容包進 `<ui-frame>` 外框，需要載入 `ui-frame.js`。 |

- `<card-detail>` 在網頁上看不見，載入時會轉成頁面底部的 `<template>`，內容一律複製到內容區。
- 卡片裡的細節按鈕（任何帶 `detail` 的元素）照舊指向頁面上的 id，見[細節按鈕屬性](#細節按鈕屬性)。
- 舊寫法 `<card-item detail="id">` 已移除，寫了會被忽略，並在主控台提示改用 `<card-detail>`。

### 翻面屬性

`<card-item>` 裡放一個 `<card-back>` 就變成翻面卡片：點卡片本身換成背面，卡片內的按鈕、連結與輸入框照常運作。

```html
<card-item label="mitigate" note="點卡片看意思">
  <card-back><b>減輕、緩和</b><br>mitigate the impact of</card-back>
</card-item>

<!-- 多張卡片共用同一個背面：source 指向頁面上的元素 -->
<card-item label="pervasive"><card-back source="bk-pervasive"></card-back></card-item>
```

`<card-back>` 可寫 `source`（改用該 id 的內容）與 `frame`、`frame-*`（背面包進 `<ui-frame>` 外框）。舊寫法 `back`、`back-source` 屬性已移除，寫了會被忽略，並在主控台提示改用 `<card-back>`。

| 屬性 | 寫在哪裡 | 值 | 說明 |
| --- | --- | --- | --- |
| `back-badge` | `<card-item>` | 文字 | 背面右上角的角標文字。翻到背面時，正面角標會隱藏，換成這個。沒寫則正面角標在背面照常顯示。 |
| `back-badge-icon` | `<card-item>` | Bootstrap Icons 名稱 | 背面角標圖示。 |
| `back-badge-color` | `<card-item>` | 顏色 | 背面角標底色，沒寫則沿用 `badge-color`。 |
| `flip-toggle` | 兩者皆可 | 布林 | 背面可再點一次翻回正面，並顯示「點擊翻回」。沒設時翻面後固定。卡片可寫 `flip-toggle="false"` 例外。 |
| `flip-hint` | 兩者皆可 | 文字 | 翻回提示文字，預設「點擊翻回」；設空字串不顯示。 |
| `auto-flip` | 兩者皆可 | 毫秒 | 翻面後倒數自動翻回，卡片底部顯示倒數條。 |
| `flip-bar-color` | 兩者皆可 | 顏色 | 倒數條顏色，預設跟隨卡片色。 |
| `flip-color` | 兩者皆可 | 顏色 | 翻面期間的卡片色，翻回時恢復。 |
| `flip-animation` | 兩者皆可 | `fade`、`slide`、`none` | 翻面動畫，預設 `fade`。 |
| `flip-deck` | `<ui-cards>` | 2 以上的整數、`all`、`false` | 翻面牌組（11-11-26 新增）：連續 N 張有 `auto-flip` 的翻面卡片合成同一格，翻回正面時直接換成下一張的正面。`all` 為連續的全部合成一格；不寫或 `false` 維持原狀，每張各佔一格。 |
| `flip-deck="false"` | `<card-item>` | 布林 | 這張不參與合併。 |
| `deck-start` | `<card-item>` | 布林 | 從這張另起一組。 |
| `deck-loop` | `<ui-cards>` | `false` | 最後一張翻回後停在那張的正面。預設回到第一張。 |
| `deck-counter` | `<ui-cards>` | `false` | 不顯示右下角的「目前 / 總數」。 |

- 寫在 `<ui-cards>` 上的 `flip-*` 是整組預設值，卡片自己的設定優先。
- 翻面時卡片維持原本高度，背面較短也不會讓版面跳動。
- 翻面卡片可以用 Tab 取得焦點，按 Enter 或空白鍵翻面。
- 翻面卡片本身的 `<card-detail>`、`href` 不作用；要開細節請在卡片內放 `detail` 按鈕。
- 翻面牌組只合併「連續」且有 `auto-flip` 的翻面卡片；沒有 `auto-flip`、停用或寫了 `flip-deck="false"` 的卡片會中斷合併，維持獨立一格。
- 翻面牌組的格子高度取組內最高的一張，換張時版面不會跳動；組內第一張的 `span-col`、`span-row` 會套用到整格。
- 翻回的方式不限：倒數結束、點擊翻回（`flip-toggle`）或 `flip(卡片, false)` 都會換到下一張；`unflipAll()` 只翻回、不換張。

### 斜線底紋

`stripes` 在卡片底色上加一層淡淡的 45 度斜線，畫在文字下方，不影響閱讀和點擊。寫在 `<card-item>` 只改這一張；寫在 `<ui-cards>` 是整組預設，個別卡片可用 `stripes="false"` 關掉。

| 屬性 | 寫在哪裡 | 值 | 預設 | 說明 |
| --- | --- | --- | --- | --- |
| `stripes` | 兩者皆可 | 布林、顏色、`false` | 關閉 | 開啟斜線。也可以直接寫顏色，例如 `stripes="yellow"`；`stripes="false"` 關閉整組預設。 |
| `stripe-color` | 兩者皆可 | 顏色 | 跟隨卡片的 `color` | 斜線顏色。實心卡片預設改用文字色，才看得見。 |
| `stripe-width` | 兩者皆可 | 數字（px） | `2` | 線寬。 |
| `stripe-gap` | 兩者皆可 | 數字（px） | `10` | 線與線之間的距離，越小越密。 |
| `stripe-opacity` | 兩者皆可 | `0` 到 `1` | `0.12` | 透明度，越小越淡。 |
| `stripe-angle` | 兩者皆可 | 數字（度） | `45` | 斜線角度，`-45` 是另一個方向。 |

```html
<ui-cards cols="3" color="key">
  <card-item label="預設斜線" stripes>淡淡的 45 度斜線。</card-item>
  <card-item label="細而密" stripes stripe-width="1" stripe-gap="5" stripe-opacity="0.2">…</card-item>
  <card-item label="直接寫顏色" color="pink" stripes="yellow">…</card-item>
</ui-cards>
```

### 卡片相框

`<card-item>` 加上 `frame` 就會在卡片外圈加一圈相框。卡片內容往內縮一個框寬，原本的 1px 外框線保留在最外面。相框只用在沒有跨欄、跨列的卡片：`span-col` 或 `span-row` 大於 1 的卡片會略過相框，並在主控台提示。

| 值 | 樣子 | `frame-color-2` 的用途 |
| --- | --- | --- |
| `map` | 地圖框：四角實心方塊，四邊為兩色交替的色段，每段中央一個反色圓點。段數依邊長自動計算並取奇數，緊鄰四角的都是第二色，四邊對稱。 | 色段的第二色，預設 `bg-alternative`；實心卡片預設為卡片底色。 |
| `hatch` | 45 度斜線。 | 斜線之間的底色，預設露出卡片底色。 |
| `cross` | 交叉斜線。 | 同上。 |
| `dots` | 圓點，自動縮放到剛好排滿。 | 同上。 |
| `checker` | 棋盤格，自動縮放到剛好排滿。 | 同上。 |
| `icons` | 圖示圍成一圈，四角各一個，每一邊的間距平均分配，不會出現被切掉的圖示。預設為實心愛心。 | 交替的第二色。沒寫時全部同色。 |

| 屬性 | 寫在哪裡 | 值 | 預設 | 說明 |
| --- | --- | --- | --- | --- |
| `frame` | 兩者皆可 | 上表的值、`none` | 無 | 寫在 `<ui-cards>` 上是整組預設；卡片可寫 `frame="none"` 例外。 |
| `frame-color` | 兩者皆可 | 顏色 | 跟隨卡片的 `color` | 相框主色。實心卡片預設改用和底色對比的文字色。 |
| `frame-color-2` | 兩者皆可 | 顏色 | 見上表 | 相框第二色。 |
| `frame-width` | 兩者皆可 | 數字（px） | `12` | 相框寬度，也是 `icons` 的圖示大小。 |
| `frame-icon` | 兩者皆可 | Bootstrap Icons 名稱，逗號分隔 | `heart-fill` | 只用在 `icons`。寫兩個以上時圖示輪流出現。 |
| `frame-spacing` | 兩者皆可 | 數字（px） | `icons` 為框寬的 1.4 倍；`map` 為框寬的 3 倍 | `icons` 的圖示間距、`map` 的色段長度。實際值會微調到剛好排滿。 |

- `icons` 寫兩個圖示又設定 `frame-color-2` 時，圖示和顏色一起輪流，例如星星都是第一色、愛心都是第二色。
- 卡片大小改變時，`map` 和 `icons` 會自動重排。
- 角標、翻面倒數條與牌組張數會一起往內移，不會壓在相框上。
- 翻面後相框照常顯示；有 `flip-color` 時相框跟著換色。
- 翻面牌組跨欄或跨列時，組內卡片都不加相框。

### 依序揭曉

`<ui-cards>` 加上 `sequence`，整組卡片依順序揭曉。三種方式互斥，同一組只能選一種：

| 值 | 揭曉前 | 揭曉時 |
| --- | --- | --- |
| `flip` | 正面 | 翻到 `<card-back>`，停在背面不翻回。沒有背面的卡片不參與。 |
| `show` | 佔位框（虛線框和順序編號），大小與揭曉後相同 | 顯示整張卡片，內容照常由 `source` 帶入頁面上的 `<template>`。 |
| `mask` | 遮罩蓋住整張卡片，中央顯示順序編號 | 遮罩淡出。 |

加上 `sequence-frame`，目前這張卡片會有單獨的外框，樣式和卡片相框相同。打開下一張時，前一張恢復原狀，下一張換上外框。

| 屬性 | 寫在哪裡 | 值 | 預設 | 說明 |
| --- | --- | --- | --- | --- |
| `sequence` | `<ui-cards>` | `flip`、`show`、`mask` | 無 | 揭曉方式。 |
| `sequence-trigger` | `<ui-cards>` | `click`、`order`、`auto` | `click` | `click`：點任一張還沒揭曉的卡片，就照順序揭開下一步。`order`：只有輪到的卡片有反應。`auto`：依時間自動揭開，點卡片沒有反應。 |
| `sequence-interval` | `<ui-cards>` | 數字（毫秒） | `1500` | `auto` 的間隔。 |
| `sequence-start` | `<ui-cards>` | `load`、`view`、`manual` | `load` | `auto` 何時開始：載入就開始、捲到畫面才開始、呼叫 `start()` 才開始。 |
| `sequence-loop` | `<ui-cards>` | 布林 | 無 | 全部揭完後回到開頭。`auto` 會接著下一輪；其他方式在全部揭完後按「下一步」回到開頭。 |
| `step` | `<card-item>` | 數字 | HTML 位置 | 揭曉順序，數字相同的卡片同一步揭曉。沒寫的卡片以 HTML 位置當作步數（第 1 張是 1）。 |
| `sequence-mask` | 兩者皆可 | `solid`、`stripe`、`dots`、`blur`、`gradient`、`fog` | `solid` | 遮罩樣式。`blur` 是霧化玻璃，底下的字會糊掉。 |
| `sequence-mask-color` | 兩者皆可 | 顏色 | `bg-alternative` | 遮罩顏色，文字色依底色自動選擇。 |
| `sequence-mask-text` | 兩者皆可 | 文字 | 順序編號 | 遮罩上的文字；寫空字串則不顯示。 |
| `sequence-placeholder-text` | 兩者皆可 | 文字 | 順序編號 | `show` 佔位框裡的文字；寫空字串則不顯示。 |
| `sequence-number-size` | `<ui-cards>` | 字級 | `2rem` | 編號與遮罩文字的字級。 |
| `sequence-frame` | `<ui-cards>` | `map`、`hatch`、`cross`、`dots`、`checker`、`icons` | 無 | active 外框樣式。 |
| `sequence-frame-color` | 兩者皆可 | 顏色 | `accent` | 外框主色。 |
| `sequence-frame-color-2` | 兩者皆可 | 顏色 | 同卡片相框 | 外框第二色。 |
| `sequence-frame-width` | `<ui-cards>` | 數字（px） | 同 `frame-width` | 外框寬度。寫了之後，參與卡片自己的相框也改用這個寬度。 |
| `sequence-frame-icon`、`sequence-frame-spacing` | 兩者皆可 | 同 `frame-icon`、`frame-spacing` | | 只用在 `icons`、`map`。 |
| `sequence-frame-on` | `<ui-cards>` | `opened`、`next` | `opened` | 外框放在剛打開的那張，或下一張要打開的那張。 |
| `sequence-frame-end` | `<ui-cards>` | `keep`、`clear` | `keep` | 全部揭完後，外框留在最後一步或清掉。 |

- 還沒揭曉的卡片，點擊時不會打開細節、連結，也不會蓋章或翻面。
- 參與的卡片都預留框寬，只有目前這張畫出外框，換卡時版面不會跳動。
- 卡片原本有 `frame` 時，輪到它的期間暫時換成 active 外框，離開後換回原本的相框。
- 跨欄、跨列的卡片不加相框，改用 `accent` 色外框線標示。
- `flip` 模式下，參與的卡片不使用 `auto-flip` 與 `flip-toggle`。
- 同時寫了 `flip-deck` 時，`sequence` 優先，略過牌組並在主控台提示。

頁面上的按鈕可以直接控制，值是 `<ui-cards>` 的 id：

```html
<ui-cards id="parts" cols="3" sequence="mask" sequence-frame="hatch" sequence-frame-color="key">
  <card-item label="Part 1">…</card-item>
  <card-item label="Part 2">…</card-item>
  <card-item label="Part 3">…</card-item>
</ui-cards>
<button sequence-prev="parts">上一步</button>
<button sequence-next="parts">下一步</button>
<button sequence-reset="parts">重來</button>
<button sequence-start="parts">開始</button>
```

```html
<template id="q1"><p>Do you work or are you a student?</p></template>
<template id="q2"><p>What do you like most about your hometown?</p></template>
<ui-cards cols="2" sequence="show" sequence-trigger="order" sequence-frame="checker" sequence-frame-on="next">
  <card-item label="Work or study" source="q1"></card-item>
  <card-item label="Hometown" source="q2"></card-item>
</ui-cards>
```

### 細節按鈕屬性

| 屬性 | 值 | 說明 |
| --- | --- | --- |
| `detail` | 元素 id | 要顯示的內容。 |
| `detail-title` | 文字 | 覆寫內容區標題。 |
| `color` | 顏色 | 按鈕底色，預設為 `button-color`。 |
| `toggle` | 布林 | 再點一次收起細節。 |
| `disabled` | 布林 | 停用。 |
| `detail-badge`、`detail-badge-icon`、`detail-badge-color` | 同 `panel-badge` | 開啟這個細節時使用的內容區角標，優先於 `<ui-cards>` 的設定；寫空值可隱藏角標。 |
| `detail-theme`、`detail-color` | 同 `panel-theme`、`panel-color` | 開啟這個細節時疊加的內容區主題與強調色，優先於內容來源與 `<ui-cards>` 的設定。 |

### 顯示按鈕屬性

> [!CAUTION]
> ## ⚠️ `reveal` 的目標一律用 `<div hidden>`，不要用 `<template>`

| 屬性 | 值 | 說明 |
| --- | --- | --- |
| `reveal` | 元素 id | 按下後顯示這個區塊（移除 `hidden`、`d-none` 或 `display:none`）。目標必須是 `<div hidden>` 這類一般元素，`<template>` 不會顯示。 |
| `remove-cards` | 布林 | 顯示後把整個 `<ui-cards>` 從頁面移除。 |
| `reveal-scroll` | 布林 | 顯示後平滑捲動到該區塊。 |
| `color` | 顏色 | 按鈕底色。 |
| `disabled` | 布林 | 停用。 |

### 屬性解說

- **內容來源**：卡片的細節與背面直接寫在 `<card-detail>`、`<card-back>` 裡；`source`、細節按鈕的 `detail`、`reveal` 則指向頁面上的 id。`source` 和 `detail` 可以用 `<template>` 或加上 `hidden` 的 `div`；`reveal` 一律用加上 `hidden` 的 `div`。內容一律複製，同一份來源可以被多張卡片共用。找不到 id 時會在該處顯示紅框警告。
- **按鈕樣式**：帶 `detail` 或 `reveal` 的元素會自動套用按鈕樣式；已有 Bootstrap `btn` 類別時不覆蓋，並在選中時加上 `active`。
- **點擊優先順序**：`reveal` 按鈕最優先，其次是帶 `detail` 的元素，最後才是帶 `href` 的卡片。卡片內一般的連結與按鈕不會被卡片攔截。
- **實心的文字色**：卡片實心時（`card-style="filled"` 或 `active-style="filled"` 的選中卡片），文字、圖示與標籤依底色亮度自動選擇深色或淺色。
- **跨欄與跨列**：`span-col` 和 `span-row` 可以同時使用，例如 `span-col="2" span-row="2"` 佔四格。同一列的卡片會自動拉成一樣高，旁邊的小卡片會填滿跨列卡片留下的高度。
- **巢狀**：內容區裡可以再放 `<ui-cards>` 或其他 ui 元件，複製出來時會自動建立。

### 範例

**展示用卡片**

```html
<ui-cards title="本課重點" cols="3" color="blue" divider="dashed">
  <card-item icon="chat-quote" label="開場句" note="第一句不照搬題目" tags="Part 2,Part 3" footer="約 1 分鐘"></card-item>
  <card-item icon="arrow-left-right" label="橫向練習" note="同一語塊跨題使用" badge="新"></card-item>
  <card-item icon="signpost-split" label="銜接敘事" note="從開場句自然展開"></card-item>
</ui-cards>
```

**點卡片在右側顯示細節**

```html
<ui-cards cols="2" panel="right" panel-columns="7,5" panel-title="{label}" accent="pink" toggle>
  <card-item label="湖畔營地" icon="tree-fill">
    <card-detail><p>可容納 20 頂帳篷。</p></card-detail>
  </card-item>
  <card-item label="山頂小屋" icon="house">
    <button detail="camp-b-rule" color="energetic" detail-title="入住須知">須知</button>
    <card-detail><p>需提前一週預約。</p></card-detail>
  </card-item>
  <card-item label="溪谷營地" note="整修中" icon="tree" disabled></card-item>
</ui-cards>

<!-- 卡片內細節按鈕的內容照舊寫在 template -->
<template id="camp-b-rule"><p>晚上十點後保持安靜。</p></template>
```

**實心卡片、圖示在左與預設開啟**

```html
<ui-cards cols="4" card-style="filled" media-position="left" media-width="64" icon-size="1.6"
          active-detail="sum-a" hide-empty-panel>
  <card-item label="今日訂單" icon="cart-check-fill" color="blue"><card-detail id="sum-a">…</card-detail></card-item>
  <card-item label="新會員" icon="person-plus-fill" color="green"><card-detail>…</card-detail></card-item>
  <card-item label="退貨申請" icon="arrow-return-left" color="energetic" badge="3" badge-color="red"></card-item>
  <card-item label="說明" icon="info-circle" color="violet" href="#help"></card-item>
</ui-cards>
```

**單張實心與選中實心**

```html
<ui-cards cols="3" color="shell" accent="blue" active-style="filled" active-detail="d-open" toggle panel-title="{label}">
  <card-item icon="chat-quote" label="開場句"><card-detail id="d-open">…</card-detail></card-item>
  <card-item icon="arrow-left-right" label="橫向練習" card-style="filled" color="pink"><card-detail>…</card-detail></card-item>
  <card-item icon="signpost-split" label="銜接敘事"><card-detail>…</card-detail></card-item>
</ui-cards>
```

**框線粗細與滑過效果**

```html
<ui-cards cols="3" hover-all border-width="2" hover-color="pink" hover-width="4">
  <card-item label="開場句" note="第一句不照搬題目"></card-item>
  <card-item label="重點" color="yellow" border-width="3" hover-color="yellow" hover-width="5"></card-item>
  <card-item label="停用" disabled></card-item>
</ui-cards>
```

**標題列與資料表**

`media-position="inline"` 讓圖示和標題排在同一行，`meta` 放右側小字，角標會排進同一列。卡片內文放 `mini/mini-table.js` 的 `<mini-table>`，就是一張資料卡片。

```html
<ui-cards cols="3">
  <card-item icon="snow" label="Top accounts" meta="Snowflake" media-position="inline" badge="新">
    <mini-table head="Account | Region | Seats" align="l, l, r">
      Northwind | EMEA | 1,200
      Globex    | EMEA | 860
    </mini-table>
  </card-item>
</ui-cards>
```

**翻面字卡**

```html
<ui-cards cols="3" flip-toggle flip-color="green">
  <card-item label="mitigate" note="點卡片看意思"><card-back><b>減輕、緩和</b><br>mitigate the impact of</card-back></card-item>
  <card-item label="pervasive" auto-flip="4000" flip-toggle="false"><card-back source="bk-pervasive"></card-back></card-item>
</ui-cards>
<template id="bk-pervasive"><p>widespread、prevalent</p></template>
```

**翻面牌組（每三張合成一格）**

```html
<ui-cards cols="2" flip-deck="3" auto-flip="2500" flip-toggle flip-color="green">
  <card-item label="mitigate"><card-back>減輕、緩和</card-back></card-item>
  <card-item label="pervasive"><card-back>普遍的</card-back></card-item>
  <card-item label="resilient"><card-back>有韌性的</card-back></card-item>
  <card-item label="tangible"><card-back>具體的</card-back></card-item>
  <card-item label="viable"><card-back>可行的</card-back></card-item>
  <card-item label="scrutiny"><card-back>仔細審查</card-back></card-item>
</ui-cards>
```

**顯示按鈕與內容區角標**

```html
<ui-cards cols="1" panel-badge="範例" panel-badge-icon="stars">
  <card-item icon="door-open" label="準備好了嗎？" note="按下按鈕開始練習">
    <button reveal="practice-1" remove-cards reveal-scroll color="violet">開始練習</button>
    <button detail="intro" detail-badge="說明" detail-badge-color="blue">先看說明</button>
  </card-item>
</ui-cards>

<section id="practice-1" hidden>練習內容</section>
<template id="intro"><p>每題限時兩分鐘。</p></template>
```

### 標記效果（mark-fx）

`<ui-cards>` 的卡片背面（`<card-back>`）、內容區與細節 裡的文字都可以包上 `<mark-fx>`，加上與 `ui-play.js` 相同的手繪標記效果。內容是之後才出現的（翻面或點擊後），標記會在內容出現時才畫出來；文字進入畫面才播放動畫，版面改變時自動重畫。不需要呼叫任何函式。

```html
<card-item label="mitigate"><card-back><mark-fx kind='highlight'>減輕、緩和</mark-fx></card-back></card-item>
```

屬性：`kind`（`highlight`、`underline`、`strike`、`circle`、`double`、`wavy`、`cross`、`arrow`、`box`、`bracket`，預設 `highlight`）、`color`（色票名稱、`#` 或 RGB，預設 `yellow`）、`text-color`（僅 `highlight`）、`thickness`、`rough`、`padding`、`speed`、`line-style`、`direction`、`arrow-length`、`animate`、`seed`。各屬性的預設值與說明見 [`bp-stepper` 的標記效果章節](../README.md#標記效果mark-fx)。

### 事件

| 事件 | 發出位置 | `detail` | 觸發時機 |
| --- | --- | --- | --- |
| `ui-cards:reveal` | 被顯示的區塊（會冒泡） | `{ id, removed, button }` | `reveal` 按鈕顯示區塊時。 |
| `ui-cards:flip` | 被翻面的卡片（會冒泡） | `{ card, flipped }` | 卡片翻面或翻回時。 |
| `ui-cards:deck` | 換上來的卡片（會冒泡） | `{ card, index, total, from }` | 翻面牌組換到下一張時。 |
| `ui-cards:sequence` | `<ui-cards>`（會冒泡） | `{ index, total, forward, cards }` | 依序揭曉前進或退回一步時。`index` 是已揭曉的步數，`cards` 是第 `index` 步的卡片。 |
| `ui-cards:sequence-end` | `<ui-cards>`（會冒泡） | `{ total }` | 依序揭曉全部揭完時。 |

```js
const uc = document.querySelector('ui-cards');
uc.flip(0);          // 第一張卡片翻面或翻回；也可以傳入 card-item 元素
uc.flip(0, false);   // 強制翻回
uc.unflipAll();      // 全部翻回正面（翻面牌組不換張）
uc.resetDecks();     // 翻面牌組全部回到第一張的正面
uc.decks;            // 翻面牌組清單：[{ cards, index }, ...]
uc.flip(4);          // 牌組裡沒在顯示的卡片，會先換到那一張再翻面

// 依序揭曉
uc.next();           // 揭開下一步；全部揭完且有 sequence-loop 時回到開頭
uc.prev();           // 退回一步
uc.reset();          // 全部蓋回，並停止 auto 計時
uc.revealAll();      // 全部揭開
uc.start();          // 開始 auto 計時
uc.stop();           // 停止 auto 計時
uc.sequenceIndex;    // 已揭曉的步數
uc.sequenceTotal;    // 總步數
```

---

## ui-steps.js

`<ui-steps>` 是流程與時間軸元件。`<step-item>` 依序排成橫向或直向的節點，節點之間有連接線與箭頭，並依狀態（完成、目前、未開始）上色。點擊帶 `source` 的步驟會在內容區顯示對應內容；內容裡帶 `detail` 的元素再在下方細節區顯示更多內容。遵守 ui 元件共同約定：屬性只在載入時讀取一次，內容一律複製。

### 標籤

| 標籤 | 用途 |
| --- | --- |
| `<ui-steps>` | 外層容器。 |
| `<step-item>` | 一個步驟節點。 |
| 任何帶 `detail` 的元素 | 內容區裡的細節按鈕。 |

### `<ui-steps>` 屬性：排列與狀態

| 屬性 | 值 | 預設 | 說明 |
| --- | --- | --- | --- |
| `title` | 文字 | 無 | 元件標題。 |
| `direction` | `vertical` | 橫向 | 改為直向排列，內容區放在右側。 |
| `columns` | `步驟,內容區` | `4,8` | 直向時兩欄的寬度比例。 |
| `current` | 整數（1 起算） | 無 | 目前進行到第幾步；之前的為完成，之後的為未開始。 |
| `numbered` | 布林 | 關閉 | 沒有圖示的節點顯示編號。 |
| `done-icon` | Bootstrap Icons 名稱 | 無 | 完成狀態的節點改用這個圖示。 |
| `node-size` | 數字（px） | `48` | 節點直徑。 |
| `icon-size` | 數字（rem） | `1.3` | 節點圖示大小。 |
| `label-width` | 數字（px） | 自動 | 步驟文字的寬度。 |
| `gap` | 數字（px） | `24` | 軌道與內容區的距離。 |
| `padding` | 數字（px） | `16` | 內容區內距。 |
| `connector-length` | 數字（px） | `48` | 節點之間的連接長度。 |

### `<ui-steps>` 屬性：顏色

| 屬性 | 預設 | 說明 |
| --- | --- | --- |
| `color` | `shell` | 未開始節點的顏色。 |
| `accent` | `blue` | 目前節點與選中節點的顏色，也是亮起的連接線與箭頭的預設色。 |
| `done-color` | `green` | 完成節點的顏色。 |
| `icon-color` | `base` | 節點內圖示與編號的顏色。 |

### `<ui-steps>` 屬性：連接線與箭頭

| 屬性 | 值 | 預設 | 說明 |
| --- | --- | --- | --- |
| `line` | `solid`、`dashed`、`dotted`、`none` | 無 | 顯示連接線，只寫屬性時為 `solid`。 |
| `line-width` | 數字（px） | `2` | 連接線粗細。 |
| `line-color` | 顏色 | `shell` | 連接線顏色。 |
| `line-active-color` | 顏色 | 跟隨 `accent` | 兩端都已完成或進行中時的連接線顏色。 |
| `arrows` | 布林 | 關閉 | 在連接處放箭頭。 |
| `arrow-shape` | `arrow`、`chevron`、`triangle` | `arrow` | 箭頭形狀。 |
| `arrow-icon` | Bootstrap Icons 名稱 | 無 | 改用圖示當箭頭，優先於 `arrow-shape`。 |
| `arrow-size` | 數字（px） | `20` | 箭頭大小。 |
| `arrow-color` | 顏色 | `shell` | 箭頭顏色。 |
| `arrow-active-color` | 顏色 | 跟隨 `accent` | 亮起的箭頭顏色。 |

### `<ui-steps>` 屬性：內容區與互動

| 屬性 | 值 | 預設 | 說明 |
| --- | --- | --- | --- |
| `panel-title` | 文字 | 空 | 內容區標題，可用 `{label}` 代入步驟名稱。 |
| `detail-title` | 文字 | 空 | 細節區標題。 |
| `panel-height` | 數字（px） | 自動 | 內容區最大高度，超過時捲動。 |
| `placeholder` | 文字 | `請點選步驟。` | 尚未選擇時的提示；設空字串則不顯示。 |
| `trigger` | `click`、`hover` | `click` | 步驟開啟內容的方式。 |
| `detail-trigger` | `click`、`hover` | `click` | 細節按鈕開啟細節的方式。 |
| `toggle` | 布林 | 關閉 | 再點一次已選步驟時收起內容。 |
| `active` | 步驟的 `source` | 無 | 載入時就選取的步驟。 |
| `active-detail` | 元素 id | 無 | 載入時就開啟的細節。 |
| `button-color` | 顏色 | `blue` | 細節按鈕的預設底色。 |

### `<step-item>` 屬性

| 屬性 | 值 | 說明 |
| --- | --- | --- |
| `label` | 文字 | 步驟名稱。 |
| `note` | 文字 | 名稱下方的次要說明，例如日期。 |
| `icon` | Bootstrap Icons 名稱 | 節點圖示。 |
| `badge` | 文字 | 節點角標。 |
| `status` | `done`、`current`、`todo` | 指定狀態，優先於 `current`。 |
| `color` | 顏色 | 只覆寫這個節點的顏色（三種狀態都用此色）。 |
| `icon-color` | 顏色 | 這個節點的圖示顏色。 |
| `source` | 元素 id | 選取時在內容區顯示的內容。 |
| `detail` | 元素 id | 選取時同時在細節區顯示的內容。 |
| `href`、`target` | 網址、視窗名稱 | 步驟改為連結。 |
| `tooltip` | 文字 | 滑鼠提示。 |
| `disabled` | 布林 | 停用。 |

### 細節按鈕屬性

| 屬性 | 值 | 說明 |
| --- | --- | --- |
| `detail` | 元素 id | 要在細節區顯示的內容。 |
| `detail-title` | 文字 | 覆寫細節區標題。 |
| `color` | 顏色 | 按鈕底色，預設為 `button-color`。 |
| `toggle` | 布林 | 再點一次收起細節。 |
| `disabled` | 布林 | 停用。 |

### 屬性解說

- **狀態**：每個步驟的狀態先看自己的 `status`，沒有時依 `<ui-steps>` 的 `current` 推算。兩者都沒有時全部為未開始。
- **可點擊的步驟**：只有帶 `source`、`detail` 或 `href` 且未停用的步驟可以點擊；其餘只是展示用的節點。
- **內容區**：只要有任何步驟帶 `source` 或 `detail` 才會建立。橫向時內容區在軌道下方，直向時在右側。
- **內容來源**：建議用 `<template>` 或加上 `hidden` 的 `div`。找不到 id 時會在該處顯示紅框警告。

### 範例

**橫向進度**

```html
<ui-steps current="3" numbered line arrows arrow-shape="chevron" done-icon="check-lg" accent="violet">
  <step-item label="報名" note="9 月"></step-item>
  <step-item label="分級測驗" note="10 月"></step-item>
  <step-item label="上課" note="11 月"></step-item>
  <step-item label="模擬考" note="12 月"></step-item>
</ui-steps>
```

**直向時間軸與內容區**

```html
<ui-steps direction="vertical" columns="4,8" line="dashed" panel-title="{label}" active="s-1" toggle>
  <step-item label="審題" icon="search" source="s-1"></step-item>
  <step-item label="列大綱" icon="list-ol" source="s-2"></step-item>
  <step-item label="寫作" icon="pencil" source="s-3" badge="40'"></step-item>
</ui-steps>

<template id="s-1"><p>找出題目要求的立場。</p><button detail="s-1-more">看範例</button></template>
<template id="s-1-more"><p>To what extent do you agree or disagree?</p></template>
<template id="s-2"><p>決定兩個主體段的主題句。</p></template>
<template id="s-3"><p>預留五分鐘檢查。</p></template>
```

**指定狀態與連結步驟**

```html
<ui-steps line arrows arrow-icon="arrow-right-circle" color="indigo" done-color="green">
  <step-item label="第一課" status="done" href="lesson-1.html"></step-item>
  <step-item label="第二課" status="current" color="energetic"></step-item>
  <step-item label="第三課" status="todo" disabled tooltip="尚未開放"></step-item>
</ui-steps>
```

### 推進與事件

`<ui-steps>` 也能像播放器一樣推進，搭配 `lw/link-when.js` 就能和其他元件串接。推進到某一步時，若該步驟帶 `source`，內容區會一併切換。

```js
const st = document.querySelector('ui-steps');
st.next();          // 前進一步
st.prev();          // 後退一步
st.setCurrent(3);   // 第 3 步設為目前步驟；超過步驟數代表全部完成
st.play();          // 每隔 play-interval 毫秒（預設 1500）自動前進，走完自動停止
st.pause();
st.reset();         // 回到載入時的狀態
st.current;         // 目前步驟（從 1 起算；0 為尚未開始，total + 1 為全部完成）
st.total;
```

| 事件 | `detail` | 觸發時機 |
| --- | --- | --- |
| `steps:change` | `{ index, total, label }` | 目前步驟改變時。 |
| `steps:end` | `{ total }` | 全部步驟完成時。 |
| `steps:reset` | `{}` | 呼叫 `reset()` 時。 |

## 內容區主題

內容區（panel detail）可以用關鍵字組合外觀。主題寫在 `<card-detail>`（或細節按鈕指向的 `<template>`）上，就會跟著內容走，不管哪張卡打開都一樣。

```html
<ui-cards panel-title="{label}">
  <card-item label="重點"><card-detail theme="gold electric"><p>...</p></card-detail>...</card-item>
  <card-item label="範文"><card-detail theme="top-bar head-filled" color="key"><p>...</p></card-detail>...</card-item>
</ui-cards>

```

| 組別 | 關鍵字 | 說明 |
| --- | --- | --- |
| 外框 | `outline`（預設）、`top-bar`、`double`、`corner` | 細框、上方粗色條、強調色雙線框、只畫四個角。 |
| 底色 | `plain`（預設）、`tint`、`hatch`、`gold` | 透明、強調色淡底、淡斜紋、金箔版（與 info-region 的 `ir-gold` 相同，會蓋掉外框與顏色）。 |
| 標題 | `head-line`（預設）、`head-filled`、`head-tab`、`head-chip`、`head-under` | 下方細線、實心色帶、框外頁籤、膠囊外框、標題字下方粗底線。 |
| 密度 | `normal`（預設）、`compact` | 一般、緊湊。 |
| 特效 | `electric`、`pulse`、`no-fx` | 電流環加閃電、外圈呼吸光、取消上層給的特效。 |

- **疊加順序：** `<ui-cards>` 的 `panel-theme`，再疊內容來源的 `theme`，最後疊按鈕或卡片的 `detail-theme`。同一組後寫的蓋掉先寫的，例如 `panel-theme="compact"` 加上 `theme="tint"` 等於 `compact tint`。
- **顏色：** `detail-color` 優先，其次是內容來源的 `color`，再來是 `panel-color`，都只接受 18 色色名。都沒寫時跟著 `panel-title-color`，預設 `violet`。金箔版固定金色。
- **`head-tab` 與 `panel-height`：** 內容區可捲動時，頁籤改成放在框內左上角，避免被裁掉。
- **電流的閃電：** 在右上角；有角標或用 `head-filled` 時移到右下角。

## 授權

MIT License

Copyright (c) 2026 studyadvice

Permission is hereby granted, free of charge, to any person obtaining a copy of this software and associated documentation files (the "Software"), to deal in the Software without restriction, including without limitation the rights to use, copy, modify, merge, publish, distribute, sublicense, and/or sell copies of the Software, and to permit persons to whom the Software is furnished to do so, subject to the following conditions:

The above copyright notice and this permission notice shall be included in all copies or substantial portions of the Software.

THE SOFTWARE IS PROVIDED "AS IS", WITHOUT WARRANTY OF ANY KIND, EXPRESS OR IMPLIED, INCLUDING BUT NOT LIMITED TO THE WARRANTIES OF MERCHANTABILITY, FITNESS FOR A PARTICULAR PURPOSE AND NONINFRINGEMENT. IN NO EVENT SHALL THE AUTHORS OR COPYRIGHT HOLDERS BE LIABLE FOR ANY CLAIM, DAMAGES OR OTHER LIABILITY, WHETHER IN AN ACTION OF CONTRACT, TORT OR OTHERWISE, ARISING FROM, OUT OF OR IN CONNECTION WITH THE SOFTWARE OR THE USE OR OTHER DEALINGS IN THE SOFTWARE.
