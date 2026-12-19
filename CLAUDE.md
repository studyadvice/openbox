# openbox 工作指引

這個 repo 是一組以語意標籤撰寫的瀏覽器元件，專為深色底的教學頁面設計。每個元件都是單一 `.js` 檔，載入後自動注入 CSS，不使用 Shadow DOM，也不需要使用者寫 JavaScript。

## 先看哪裡

1. 找元件：先看下方「資料夾對照」，再開該資料夾的 `README.md`（含標籤、屬性、事件與範例頁連結）。
2. 根目錄的 `.js` 由根目錄 `README.md` 統一說明，裡面也有色票、色名標籤、隱藏與顯示規則。
3. 只讀這次需要的元件，不要整個 repo 逐檔掃描。
4. 另有一個叫 extras 的 repo，放輔助工具與元件對照表。它與這個 repo 互相獨立，文件、程式碼與說明裡一律只用純文字提到它，不放對方的網址。

## 資料夾對照

根目錄：arrow-flow、bp-stepper、chunk-demo、numeric-list、phrase-chip、practice-tracker、slider-show、ui-bank、ui-fillin、ui-match、ui-inputs、ui-plus、ui-tabs、ui-frame、ui-toast、ui-toast-beyond，另有 `bp-styles.css`、`index.html`。

| 資料夾 | 元件 |
| --- | --- |
| `bd` | card-badge、badge-targets |
| `btd` | block-td |
| `charts` | ui-charts |
| `cn` | ui-connect |
| `combo` | ui-combo |
| `dash` | ui-dashboard |
| `drag` | ui-drag-ans |
| `dv` | ui-drive |
| `editor` | md-editor、md-editor-beyond |
| `flow` | ui-play、ui-stream、ui-stream-beyond、play-maker、ui-contacts |
| `guide` | ui-guide |
| `hex` | hex-tactics |
| `ibx` | ui-inbox |
| `info` | info-region |
| `km-base` | ui-snippets、snippets.json |
| `ladder` | ui-detail-ladder、ui-insight |
| `layout` | ui-cards、ui-steps |
| `lens` | lens-read |
| `lesson` | lesson-unit |
| `lode` | lode-maker |
| `lw` | link-when（元件串接，見下） |
| `maze` | maze-quiz |
| `mini` | mini-table |
| `msk` | ui-mask |
| `note` | bp-popnote |
| `origin` | table-origin |
| `pen` | ink-pen、dot-go |
| `pg` | ui-progrid |
| `pl` | ui-playlist |
| `post` | ui-post、ui-post-beyond |
| `r2` | ui-reading2 |
| `rp` | ui-repeat |
| `rwd` | running-words |
| `sb` | sentence-build |
| `scn` | ui-screen、ui-scroll-scene |
| `shelf` | ui-shelf |
| `sky` | sky-raid |
| `sthd` | sticky-head |
| `story` | ui-storyboard |
| `sub` | ui-subtitle |
| `tbl` | ui-table |
| `tetris` | tetris-quiz |
| `tfx` | text-fx |
| `tg` | ui-teaching-guide |
| `tl` | ui-timeline |
| `tour` | page-tour、route-map |
| `vt` | v-title |
| `wb` | ui-workbook |
| `wk` | ui-week |
| `php`、`php-integrated` | PHP 版元件與整合範例 |

資料夾有新增、改名或刪除時，請同步更新這張表。

## 元件寫法

- 用語意標籤（例如 `<ui-table></ui-table>`），不用 Shadow DOM，JavaScript 與 CSS 都放在同一個 `.js` 檔，不分離。
- 各元件的 `.js` 內有同一段「顯示與隱藏」程式（`uivShow`、`uivHide`、`uivHidden`、`uivSave`、`uivRestore`），內容相同，修改時所有元件要一起改。
- 隱藏區塊的四種寫法（`bp-hidden`、`d-none`、`hidden`、`style="display: none;"`）元件都要認得。
- 事件與串接：元件之間用 `lw/link-when.js` 串起來。要讓某個元件能被 `event="done"` 自動對應，需要在 `link-when.js` 的 `DONE_EVENTS` 加一列，並同步更新 `lw/README.md` 與 demo 的對照表。
- 在別的元件裡引用 `<template>` 外框時，用 `frame` 屬性搭配 `ui-frame.js`。

## 樣式規則

- 字級用 `rem`，`margin` 與 `padding` 一律用 `px`。
- 版面用寬螢幕排版，前台與後台都是，不考慮無障礙規定。
- `rgba` 的透明度盡量不使用，需要時先和使用者討論。
- 使用者可以自己決定的數值（px、rem、em、%、ms、秒、比例、透明度、Bootstrap 間距類別如 `mb-3`）不含數字 4，改用最接近又不含 4 的數字。色碼、套件版本號、網址、日期與教學內容本身的數字不受限制。
- 提示訊息用 Bootstrap alert，不用 `alert()`，盡量減少需要使用者互動的對話框。
- 配色用色票：background `#0C0D0C`、bg-alternative `#2D2D2D`（background 之上的區域底色）、shell `#C6C7BD`、vanilla `#DBEDD8`、yellow `#E3D322`、pink `#FF91D7`、red `#EF6661`、green `#71CD76`、blue `#5DBAE8`、brave `#4F8BFF`、violet `#B484E8`、key `#51DBCF`、calm `#A3C4BC`、quiet `#8EA4DE`、sage `#96AE76`、playful `#FFA987`、urgent `#FF2E63`、energetic `#B6FF00`、dreamy `#C394CD`、salmon `#FFC88A`。

## 交付規則

- 一個元件交付 `{js 名稱}.js` 與 `{js 名稱}-demo-{mm-dd-yy}.html`，日期是建立日。
- 同一元件多次修改，把範例與程式碼對照附加在同一個 demo 檔，越新的放越上面。同一資料夾有多個針對同一元件的 demo，直接合併或改寫成一個，不必詢問。
- demo 與 README 不寫版本編號與更新日期。
- 每個資料夾放一份 `README.md`，依 GitHub 格式撰寫，內含 MIT 授權。
- 除了 `README.md`，其他說明文件一律做成 HTML 網頁，不用 `.md`。
- 完成後的摘要與說明檔不需要列舉 JavaScript 事件。
- 文字：中文句子用全形標點，英文句子用半形標點，不交叉；不使用破折號（em dash）；不要在同一句裡中英文夾雜。

## PHP（`php`、`php-integrated`）

- 資料庫一律用單一 PDO，並設定 `$pdo->exec("SET time_zone = '+08:00'");`。
- 自訂資料表一律加前綴再加資料表名稱，避免同一資料庫名稱衝突。
- 多頁面專案要加 AOP 操作日誌，後台所有操作排除在外。
- 需要 `install.php` 時，略過執行完自動改名與自動刪除的功能。

## Git 規則

- 只推到 `main`，不開分支。
- 只有使用者明確說「推送」或「push」，或在選項中點選「推送」才算許可，而且只限該次提到的修改。「更新」、「修改」、「完成」都不代表許可。
- 需要推送時，改完後用可點選的選項詢問（例如「推送」、「先不推」），不要只用文字問。
- 其他 repo 一律不推送，只可讀取。
