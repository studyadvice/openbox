# php：ui-cards、ui-post、ui-table 的 PHP 類別

- **UiCards、UiPost**：用 PHP 產生 `<ui-cards>`、`<ui-post>` 標籤，屬性與 `layout/ui-cards.js`、`post/ui-post.js`、`post/ui-post-beyond.js` 完整對齊。畫面仍由前端元件渲染，頁面要照常載入對應的 `.js`。
- **UiTable**：PHP 直接排出 `<ui-table>` 的完整 HTML，**不需要** `tbl/ui-table.js`。屬性與 `tbl/ui-table.js` 完整對齊，見 [UiTable](#uitable伺服器端排好的-ui-table)。

寫錯屬性名稱或值時會丟出 `InvalidArgumentException`，不會等到瀏覽器裡才發現畫面不對。

| 檔案 | 類別 | 用途 |
| --- | --- | --- |
| `autoload.php` | | 一次載入全部類別。 |
| `UiPalette.php` | `UiPalette` | 色票：檢查顏色、色名轉色碼、依元件換成它認得的色名、自動選字色、輸出 CSS 變數。 |
| `UiMotion.php` | `UiMotion`、`UiFx` | 動畫：播放節奏、翻面、蓋章的屬性表，特效標籤（`mark-fx`、`stamp-fx`、`note-fx`、`remove-fx`、`swap-fx`），節奏預設組。 |
| `UiElement.php` | `UiElement` | 所有標籤類別的共同基底：屬性檢查、跳脫、輸出。 |
| `UiCards.php` | `UiCards`、`CardItem`、`CardDetail`、`CardBack`、`UiButton` | `<ui-cards>` 與它的子標籤、細節按鈕、顯示按鈕。 |
| `UiPost.php` | `UiPost`、`PostItem` | `<ui-post>` 與 `<post-item>`。 |
| `UiTable.php` | `UiTable`、`UiGroup`、`UiRow`、`UiCol`、`CellItem`、`UiFlash`、`UiTrans` | 在 PHP 端排好的 `<ui-table>`，以及閃電按鈕、行內翻譯。 |
| `assets/ui-table.css`、`assets/ui-table-runtime.js` | | UiTable 的樣式與互動程式，第一次輸出表格時自動內嵌，不必另外載入。 |
| `ui-php-demo-11-29-26.php` | | 範例頁：左邊實際畫面，右邊產生它的 PHP 程式碼。 |

需要 PHP 8.0 以上，不需要資料庫，也不依賴任何套件。類別都在 `StudyAdvice\Ui` 命名空間。

## 目錄

- [快速開始](#快速開始)
- [設定屬性的三種寫法](#設定屬性的三種寫法)
- [屬性值的寫法](#屬性值的寫法)
- [UiCards](#uicards)
- [UiPost](#uipost)
- [UiTable：伺服器端排好的 ui-table](#uitable伺服器端排好的-ui-table)
- [UiMotion 動畫](#uimotion-動畫)
- [UiPalette 色票](#uipalette-色票)
- [PHP 端先做的檢查](#php-端先做的檢查)
- [沒有收錄的寫法](#沒有收錄的寫法)

## 快速開始

```php
<?php
require __DIR__ . '/php/autoload.php';

use StudyAdvice\Ui\UiCards;
use StudyAdvice\Ui\UiPost;
use StudyAdvice\Ui\UiMotion;

$cards = new UiCards(['cols' => 3, 'gap' => 16, 'panel-title' => '{label}']);
$cards->card(['label' => 'Part 1', 'note' => '簡短問答', 'icon' => 'chat-dots'], '<p>日常話題。</p>')
      ->detail('<p>Do you work or are you a student?</p>');
$cards->card(['label' => 'Part 2', 'note' => '個人陳述', 'icon' => 'mic'], '<p>準備一分鐘。</p>')
      ->detail('<p>Describe a place you would like to visit.</p>');

$post = new UiPost(['author' => 'IELTS Examiner', 'badge' => 'Part 1'], 'How often do you exercise?');
$post->preset('quick');
$post->item(['author' => 'Ben', 'likes' => 1280, 'best' => true, 'tags' => ['具體運動' => 'green']],
            'I go <c-key>jogging</c-key> every day.')
     ->fx(UiMotion::mark(['kind' => 'box', 'text' => 'jogging']));
?>
<?= $cards ?>
<?= $post ?>

<script src="layout/ui-cards.js"></script>
<script src="post/ui-post.js"></script>
```

輸出：

```html
<ui-cards cols="3" gap="16" panel-title="{label}">
  <card-item label="Part 1" note="簡短問答" icon="chat-dots"><p>日常話題。</p><card-detail>…</card-detail></card-item>
  …
</ui-cards>
<ui-post author="IELTS Examiner" badge="Part 1" delay="300" item-delay="350" …>
  How often do you exercise?
  <post-item author="Ben" likes="1280" best tags="具體運動:green">I go <c-key>jogging</c-key> every day.<mark-fx kind="box" text="jogging"></mark-fx></post-item>
</ui-post>
```

## 設定屬性的三種寫法

```php
// 1. 建構時給陣列
$cards = new UiCards(['cols' => 3, 'panel-title' => '{label}']);

// 2. set() 一個一個設定，值為 null 時移除
$cards->set('accent', 'yellow')->set('panel-title', null);

// 3. 方法鏈：駝峰名稱自動轉成連字號，不給參數等於 true
$cards->panelTheme(['top-bar', 'head-filled'])->frameColor2('pink')->toggle();
```

- 陣列的鍵名寫連字號或駝峰都可以：`'panel-title'` 與 `'panelTitle'` 相同。
- 每個標籤都另外接受 `id`、`class`、`style`、`hidden`，以及任何 `data-*`、`aria-*`。
- `attributes()` 回傳這個標籤接受的全部屬性與型別，可以用來查表。

內容的寫法：

```php
$item->append('<p>字串會原樣當作 HTML 輸出</p>');
$item->text('使用者輸入的文字用 text()，會自動跳脫');
echo UiElement::esc($userInput);   // 也可以自己先跳脫
```

## 屬性值的寫法

| 型別 | PHP 寫法 | 輸出 |
| --- | --- | --- |
| 開關（bool） | `true` / `false` | `toggle` / 不輸出 |
| 預設開啟的開關（switch） | `true` / `false` | `autoplay` / `autoplay="false"` |
| 數字（px、毫秒） | `16`、`'16'` | `gap="16"` |
| 長度（len） | `1.2`、`'1.2rem'`、`'640px'`、`'50%'` | 原樣輸出 |
| 顏色 | `'key'`、`'#51DBCF'`、`'rgb(81,219,207)'` | 色名依元件轉換，見 [UiPalette](#uipalette-色票) |
| 選項（enum） | `'below'` | 不在清單裡會丟出例外 |
| 元素 id | `'tip-1'` 或 `'#tip-1'` | `tip-1` |
| 圖示 | `'star-fill'`、`'bi-star-fill'` | 原樣輸出；`frame-icon` 可給陣列 |
| 標籤列 | `['口說', 'Part 2' => 'pink']` | ui-cards 為 `口說,Part 2\|pink`，ui-post 為 `口說,Part 2:pink` |
| 內容區主題 | `'top-bar head-filled'` 或 `['top-bar', 'head-filled']` | 檢查關鍵字 |
| `panel-columns` | `'8,3'` 或 `[8, 3]` | `8,3` |

`divider`、`low` 這類「只寫屬性名稱也有意義」的選項，可以給 `true`（只輸出名稱）、`false`（不輸出）或選項值。`pause` 可以給 `true`、`false` 或提示文字。

## UiCards

```php
$cards = new UiCards(array $attrs = []);
$card  = $cards->card(array $attrs = [], $content = null);   // 回傳 CardItem
$card->detail($content = null, array $attrs = []);            // <card-detail>，一張卡片一個
$card->back($content = null, array $attrs = []);              // <card-back>，有它就是翻面卡片
UiCards::detailButton('看範例', 'ex-1', ['detail-theme' => 'tint']);
UiCards::revealButton('顯示答案', 'ans', ['reveal-scroll' => true]);
```

### 範例：細節內容區

```php
$cards = new UiCards(['cols' => 3, 'panel-title' => '{label}', 'panel-theme' => 'top-bar head-filled', 'panel-color' => 'key']);
$cards->card(['label' => '規則一', 'source' => 'rule-quiet']);
$cards->card(['label' => '規則二'], '<p>直接寫的內文。</p>' . UiCards::detailButton('看規則一', 'rule-quiet'))
      ->detail('<p>點卡片後顯示的細節</p>', ['theme' => 'tint', 'color' => 'violet']);
```

### 範例：翻面卡片與牌組

```php
$cards = (new UiCards(['cols' => 3]))->flipToggle()->flipAnimation('slide')->flipDeck('all');
foreach ([['mitigate', '減輕'], ['tackle', '處理'], ['resilient', '有韌性的']] as [$en, $zh]) {
    $cards->card(['label' => $en, 'auto-flip' => 3000])
          ->back(UiMotion::cardMark($zh, ['kind' => 'highlight']));
}
```

### 範例：點卡片蓋章

```php
$cards = new UiCards(['cols' => 3, 'stamp' => '已讀', 'stamp-icon' => 'check2', 'stamp-rotate' => 'random']);
$cards->card(['label' => '第一課']);
$cards->card(['label' => '第二課', 'stamp' => '完成', 'stamp-color' => 'green']);
```

`stamp` 系列屬性在 `ui-cards.js` 裡可以用，但元件的 README 還沒有寫到：`stamp`（章上文字）、`stamp-icon`、`stamp-color`（預設 `red`）、`stamp-shape`（`rect`、`round`、`circle`、`ellipse`）、`stamp-rotate`（角度或 `random`）、`stamp-offset-x`、`stamp-offset-y`、`stamp-stay`（幾毫秒後淡出，0 為不淡出）、`stamp-size`。寫在 `<ui-cards>` 是整組預設，寫在卡片上優先。

### 屬性對照

| 標籤 | 屬性來源 |
| --- | --- |
| `UiCards` | 元件 README 的「網格與卡片外觀」「內容區與互動」兩張表、卡片相框、字級，加上 `UiMotion::CARDS_FLIP`、`CARDS_DECK`、`CARDS_STAMP`。 |
| `CardItem` | 元件 README 的 `<card-item>` 表、翻面角標，加上 `UiMotion::CARDS_FLIP`、`CARD_DECK`、`CARDS_STAMP`。 |
| `CardDetail` | `source`、`theme`、`color`，以及 `<template frame>` 的外框屬性。 |
| `CardBack` | `source`，以及 `<template frame>` 的外框屬性。 |
| `UiButton` | 細節按鈕表、顯示按鈕表。 |

## UiPost

```php
$post = new UiPost(array $attrs = [], $content = null);   // $content 是貼文本文
$item = $post->item(array $attrs = [], $content = null); // 回傳 PostItem
$item->fx(UiFx ...$effects);                              // 依加入順序執行
$post->preset('record', ['typing' => 900]);               // 套用節奏預設組
```

### 範例：最佳回答、改寫與評語

```php
$post = new UiPost(['author' => 'IELTS Examiner', 'badge' => 'Part 1', 'theme' => 'quiet'], 'How often do you exercise?');
$post->item(['author' => 'Amy', 'likes' => 3, 'low' => 'fold', 'tags' => ['照抄題目' => 'red']],
            'I exercise <span id="amy-w">very often</span>.');
$post->item(['author' => 'Ben', 'likes' => 1280, 'best' => true], 'I go jogging every day, rain or shine.')
     ->fx(
         UiMotion::mark(['kind' => 'box', 'text' => 'rain or shine', 'color' => 'yellow']),
         UiMotion::stamp(['道地', '用法'], ['color' => 'salmon', 'icon' => 'star-fill', 'anchor' => 'right'])
     );
$post->item(['author' => 'Examiner', 'examiner' => true, 'role-label' => '考官'], 'Name the sport.')
     ->fx(UiMotion::swap('almost every day', ['target' => '#amy-w', 'mode' => 'retype']));
```

### 範例：可點擊的徽章

```php
$post->item([
    'author' => 'Ben', 'best' => true,
    'badge' => '語塊', 'badge-color' => 'pink', 'badge-target' => 'tip-jog',
    'badge-popover-placement' => 'bottom',      // badge-popover-* 原樣轉給 bp-popnote
], 'I go jogging every day.');
```

頁面要另外載入 `note/bp-popnote.js`。

### 範例：頭像光暈（ui-post-beyond.js）

```php
$post = new UiPost(['author' => 'Amy', 'avatar-glow' => true]);          // 用頭像本身的底色
$post->item(['author' => 'Ben', 'avatar-glow' => 'yellow'], '重點留言');
```

### 屬性對照

| 標籤 | 屬性來源 |
| --- | --- |
| `UiPost` | 元件 README 的「ui-post 屬性」表、live 模式表、`avatar-glow`，加上 `UiMotion::POST_PLAYBACK`。 |
| `PostItem` | 元件 README 的「post-item 屬性」表、`badge-popover-*`、`avatar-glow`，加上 `UiMotion::POST_ITEM_TIMING`。 |

## UiTable：伺服器端排好的 ui-table

`UiTable` 在 PHP 端把表格排成和 `tbl/ui-table.js` 渲染結果相同的 HTML：欄寬、框線、配色、自動編號、直排、遮罩、輪播的第一個畫面、樹狀縮排與欄間箭頭都在 PHP 算好。點擊、滑過、動畫與 API 交給內嵌的互動程式。頁面**不需要**載入 `tbl/ui-table.js`。

```php
<?php
require __DIR__ . '/php/autoload.php';
use StudyAdvice\Ui\UiTable;

$t = new UiTable(['theme' => 'blue', 'toggle-icon' => 'plus-circle', 'toggle-icon-open' => 'dash-circle']);
$r = $t->row(['col-widths' => '1:3', 'border' => '1px solid', 'col-border' => '1px solid', 'cell-padding' => '12px 16px']);
$r->col([], '題目');
$r->col([], 'Describe a skill you learned as an adult.');
$r = $t->row(['col-widths' => '1:3', 'border' => '1px solid', 'col-border' => '1px solid', 'cell-padding' => '12px 16px']);
$r->col([], '提示');
$r->col(['mask-text' => '點我看提示', 'toggle' => 'ex-1'], '先說是什麼技能，再說學習的契機。');
echo $t;
?>
<template id="ex-1"><p>I learned to swim when I was thirty.</p></template>
```

頁面上第一個表格會自動附上樣式與互動程式（`<style id="uit-css">`、`<script id="uit-runtime">`），之後的表格不再重複。要自己決定位置時，先設 `UiTable::$autoAssets = false`，再在 `<head>` 輸出 `UiTable::assets()`。

### 四種建立方式

| 方式 | 寫法 | 說明 |
| --- | --- | --- |
| PHP 方法 | `$t->row()`、`$t->rowEnhance()`、`$t->group()`、`$row->col()`、`$row->cols()`、`$row->child()`、`$col->item()` | 從零組出表格。 |
| 原本的標記 | `UiTable::fromHtml($html)` | 讀取現有的 `<ui-table>…</ui-table>`，屬性一樣會檢查。 |
| 整頁轉換 | `UiTable::convert($html)` | 把一段 HTML 裡所有的 `<ui-table>` 換成排好的表格，其他內容不動。 |
| JSON 資料 | `UiTable::fromArray($data)`、`UiTable::fromJson($json)`、`src`、`data-id` | 鍵名與元件的 JSON 模式相同。 |

```php
// 現有頁面直接轉換
echo UiTable::convert(file_get_contents('lesson.html'));

// data-id：先登記資料，等同元件讀取 window[data-id]
UiTable::register('demoData', ['treeLine' => true, 'rows' => [/* … */]]);
echo new UiTable(['theme' => 'green', 'data-id' => 'demoData']);

// src：在 PHP 端讀取 JSON 檔或網址；相對路徑以 UiTable::$srcBase 為準
UiTable::$srcBase = __DIR__;
echo new UiTable(['theme' => 'blue', 'src' => 'data/table.json']);
```

### 樹狀、遮罩、輪播

```php
$t = new UiTable(['theme' => 'blue', 'tree-line' => true, 'tree-icon' => 'plus']);
$p = $t->rowEnhance(['col-widths' => '3:1', 'border' => '1px solid', 'col-border' => '1px solid', 'tree-open' => true]);
$p->cols(['課程改版', '進行中']);
$p->child()->cols(['Part 1 題庫整理', [['mask-text' => '看狀態'], '完成']]);
$c = $p->child()->col(['carousel-interval' => 0, 'progress-bar' => true, 'item-number' => 'count']);
$c->items(['開場', '契機', '收尾']);
```

子列沒寫的 `col-widths`（欄數相同時）、`cell-padding`、`border`、`col-border` 沿用父列，與元件相同。

### 行內元件

```php
UiTable::flash('w-mitigate', '看這裡', ['color' => 'pink', 'flash-loops' => 3]);   // <ui-flash> 閃電按鈕
UiTable::trans('a tiny flat', 't-flat', ['hint-style' => 'pill-fill']);         // <ui-trans> 行內翻譯
UiMotion::tableMark('key phrase', ['kind' => 'underline', 'color' => 'red']);   // 格子裡的 <mark-fx>
```

三者都可以當成格子內容，或放在表格外的一般段落裡。

### 全域設定

```php
UiTable::config(['theme' => 'violet', 'cellPadding' => '10px 12px', 'treeIndent' => '28px']);
```

鍵名與元件的 `UiTableConfig` 相同，共 28 項；寫了不存在的項目會丟出例外。和互動有關的項目（`iconsListInterval`、`flash*`、`trans*`）會跟著 `assets()` 一起輸出到頁面。

### 屬性對照

| 類別 | 屬性來源 |
| --- | --- |
| `UiTable` | 元件 README 的「ui-table 屬性」表，加上 `UiMotion::TABLE_REVEAL`。`data-id` 走共用的 `data-*`。 |
| `UiGroup` | 「ui-group 屬性」表。 |
| `UiRow` | 「ui-row 與 ui-row-enhance 屬性」表，`new UiRow(true)` 或 `rowEnhance()` 為 ui-row-enhance。 |
| `UiCol` | 「ui-col 屬性」表，加上 `UiMotion::TABLE_CAROUSEL`、`TABLE_ICONS_LIST`、`TABLE_FLASH`。 |
| `UiFlash` | 「注意力動畫」表，屬性來自 `UiMotion::FLASH_BUTTON`。 |
| `UiTrans` | 「行內翻譯」表。 |
| `UiMotion::tableMark()` | 「文字標記效果」表，屬性來自 `UiMotion::MARK_TABLE`。 |

### 和元件一致的規則

- **直排規則**：違反時元件整張表不顯示。`UiTable::$strict = true`（預設）時丟出例外；設成 `false` 時不輸出表格，改在主控台印出相同的錯誤。
- **互斥規則**：`mask-text` 加 `expandable` 這類組合，同樣忽略後者，並在主控台印出相同的警告。`$t->warnings()` 可以在 PHP 端讀到這次的警告；`UiTable::$consoleWarnings = false` 可關閉輸出。
- **事件與 API**：`uit-toggle`、`uit-hover`、`uit-tree-toggle`、`uit-row-hide`、`uit-countdown-end` 照常發出；`UiTable.expandAll()`、`collapseAll()`、`showHidden()`、`flash()`、`stopFlash()`、`replayMark()` 照常可用。

### 和元件不同的地方

- **id 的位置**：元件把 `<ui-table>` 的 id 留在隱藏的原始標籤上；PHP 版直接放在排好的 `div.uit-wrap` 上。`document.getElementById`、`link-when source="#id"` 和 `UiTable.expandAll('#id')` 都能直接對到表格，事件也從這裡發出。
- **格子 id**：有 `id` 的 `<ui-col>`，id 直接放在排好的格子上，`<ui-flash>` 照常找得到。
- **uit-tree-toggle 的 `detail.row`**：PHP 版沒有原始的 `<ui-row-enhance>` 元素，固定是 `null`；畫面上的列仍在 `detail.rowEl`。
- **JSON 多支援 `maskGradient`**：元件的 JSON 模式目前不支援，PHP 版可以用。
- **同時載入兩者**：頁面若也載入 `tbl/ui-table.js`，`window.UiTable` 以先載入的為準；PHP 版的 API 一律可用 `window.UiTablePhp`。

### 驗證方式

用元件 README 的全部範例，加上涵蓋每個屬性的測試表，同一份標記分別交給 `tbl/ui-table.js` 與 `UiTable::convert()`，逐一截圖比對：初始畫面 20 張表像素完全相同；遮罩、依序解鎖、show-next、展開、群組、toggle、手動輪播、欄間箭頭、樹狀、眼睛隱藏、API、extra-info、翻譯、閃電共 30 項操作後的畫面與事件也相同。

## UiMotion 動畫

和動畫、播放、特效有關的屬性都集中在這裡，`UiCards`、`UiPost` 再把它們合併進自己的屬性表。

| 常數 | 內容 | 用在 |
| --- | --- | --- |
| `POST_PLAYBACK` | `autoplay`、`auto-scroll`、`scroll-space`、`rate`、`delay`、`item-delay`、`typing`、`surge-delay`、`surge`、`end-delay`、`burst`、`live-surge` | `UiPost` |
| `POST_ITEM_TIMING` | `delay`、`typing`、`electric-speed` | `PostItem` |
| `CARDS_FLIP` | `flip-toggle`、`flip-hint`、`auto-flip`、`flip-bar-color`、`flip-color`、`flip-animation` | `UiCards`、`CardItem` |
| `CARDS_DECK` | `flip-deck`、`deck-loop`、`deck-counter` | `UiCards` |
| `CARD_DECK` | `flip-deck`（只能寫 `false`）、`deck-start` | `CardItem` |
| `CARDS_STAMP` | `stamp` 系列 | `UiCards`、`CardItem` |
| `MARK_POST`、`STAMP`、`NOTE`、`REMOVE`、`SWAP` | 各特效標籤的屬性 | `PostItem` 的特效 |
| `MARK_CARDS` | ui-cards 的 `mark-fx` 屬性 | 卡片背面、內容區 |
| `TABLE_REVEAL` | `auto-reveal-interval` | `UiTable` |
| `TABLE_CAROUSEL` | `carousel-interval`、`progress-bar`、`progress-bar-color`、`progress-bar-color1`、`progress-bar-color2`、`item-number` | `UiCol` |
| `TABLE_ICONS_LIST` | `icons-list`、`icons-list-interval` | `UiCol` |
| `TABLE_FLASH` | `flash-width`、`flash-speed`、`flash-loops`、`flash-length` | `UiCol` |
| `FLASH_BUTTON` | `<ui-flash>` 的屬性 | `UiFlash` |
| `MARK_TABLE` | ui-table 的 `mark-fx` 屬性 | 格子、輪播項目、展開內容 |

### 特效標籤

| 方法 | 產生 | 說明 |
| --- | --- | --- |
| `UiMotion::mark(array $attrs)` | `<mark-fx>` | ui-post 的文字標記，`kind` 多一個 `color`。 |
| `UiMotion::cardMark(string $html, array $attrs)` | `<mark-fx>文字</mark-fx>` | ui-cards 背面或內容區裡，包住要標記的文字。 |
| `UiMotion::tableMark(string $html, array $attrs)` | `<mark-fx>文字</mark-fx>` | ui-table 格子裡，包住要標記的文字；`seed` 可以是任意字串。 |
| `UiMotion::stamp($lines, array $attrs)` | `<stamp-fx>` | `$lines` 給陣列時自動用 `\|` 分行，文字自動跳脫。 |
| `UiMotion::note(string $html, array $attrs)` | `<note-fx>` | 評語，可含 HTML。 |
| `UiMotion::remove(array $attrs)` | `<remove-fx>` | 依 `name` 或位置移除先前的效果。 |
| `UiMotion::swap(string $to, array $attrs)` | `<swap-fx>` | 改寫文字，`to` 必填。 |

### 節奏預設組

```php
$post->preset('quick');                       // 課堂快速帶過
$post->preset('record', ['typing' => 900]);   // 錄影用，再覆寫部分值
$attrs = UiMotion::preset('slow');            // 只取陣列
```

| 名稱 | `delay` | `item-delay` | `typing` | `surge-delay` | `surge` | `end-delay` | 其他 |
| --- | --- | --- | --- | --- | --- | --- | --- |
| `normal` | 600 | 700 | 1100 | 700 | 3500 | 900 | 與元件預設相同 |
| `quick` | 300 | 350 | 600 | 300 | 2000 | 500 | |
| `slow` | 900 | 1200 | 1600 | 1000 | 5000 | 1300 | |
| `record` | 800 | 900 | 1300 | 900 | 3800 | 1100 | `autoplay="false"`、`auto-scroll`、`scroll-space="60"` |

## UiPalette 色票

```php
UiPalette::COLORS;                         // 名稱 => 色碼，共 21 色
UiPalette::hex('key');                     // '#51DBCF'
UiPalette::isValid('#51DBCF');             // true
UiPalette::normalize('background', 'cards'); // 'base'：ui-cards 認得的名稱
UiPalette::contrastText('yellow');         // '#0C0D0C'：黃底用深色字
UiPalette::cssVars();                      // ':root{--c-background:#0C0D0C;...}'
```

- 顏色屬性接受色名、`#RGB`、`#RRGGBB`、`#RRGGBBAA`、`rgb()`、`hsl()`、`var()`。
- `ui-cards` 把底色叫 `base`，`ui-post` 叫 `background`，`ui-table` 沒有底色名稱。寫哪一種都可以，類別會依元件輸出它認得的名稱；元件不認得的色名自動換成色碼。
- `panel-color`、`detail-color`、`<card-detail>` 的 `color` 只接受色名，這是元件本身的限制。

## PHP 端先做的檢查

除了屬性名稱與型別，下面這些元件會讓畫面出錯的情況，也會在 PHP 端先丟出例外：

- **直排標題**：有 `vertical` 但沒有 `label`；字數超過 `vertical`；有連續 3 個以上英文字母或 4 位以上數字；同時寫 `media-position="left"` 或 `"inline"`；同時寫 `meta`。
- **卡片**：一張卡片寫兩個 `<card-detail>` 或兩個 `<card-back>`；翻面卡片又寫 `stamp`。
- **貼文**：`mode="live"` 的留言用可點擊徽章；不是 `examiner` 的留言寫 `role-label`。
- **特效**：`swap-fx` 沒有 `to`；`post-item` 放了 `UiMotion::cardMark()`。

## 沒有收錄的寫法

- `back`、`back-source`：元件已移除，請改用 `back()`。
- `span`：元件仍可用但會提示改名，請改用 `span-col`。
- 事件、`flip()`、`add()` 這類前端 API：在瀏覽器裡操作，不屬於標籤產生的範圍。

## 授權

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
