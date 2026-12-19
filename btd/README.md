# block-td

`<block-td>` 是方塊塔防遊戲與地圖編輯器。玩家用俄羅斯方塊形狀的平台排迷宮，把砲塔蓋在平台上，擋住六波敵人與首領，之後可以進入無盡模式。元件不使用 Shadow DOM，CSS 由 JS 自動注入，不需要其他函式庫，也沒有音效。

| 檔案 | 標籤 | 用途 |
| --- | --- | --- |
| `block-td.js` | `<block-td>` | 地圖編輯器、波次編輯器與遊戲引擎。 |
| `block-td-demo-12-10-26.html` | | 示範頁，含完整編輯器與遊戲、首領試玩地圖、規則說明與地圖檔格式。 |

## 快速開始

```html
<block-td></block-td>

<script src="https://cdn.jsdelivr.net/gh/studyadvice/openbox@main/btd/block-td.js"></script>
```

## 編輯器

- 地圖工具：岩石、禁建地、入口、出口、橡皮擦，支援方框填滿；地圖大小可選 30 × 18、36 × 20、50 × 28。
- 波次：六波各自設定敵人種類、數量、出場間隔、出發時間與入口；也可以依亂數種子自動排波次。首領也能排進任何一波。
- 地圖設定：名稱、亂數種子、基地生命、起始金幣、每波送的平台數、掘洞者觸發點的浮動幅度、第六波首領。
- 檢查結果會提醒缺少入口或出口、入口走不到出口等狀況。
- 地圖會自動存在瀏覽器，可以匯出匯入 JSON 檔。內建兩張範例地圖。

## 遊戲規則

- 開局：亂數出兩張全局優勢二選一，可以花金幣重抽，牌中混有附帶代價的牌。
- 祝福平台：選到這張全局優勢後，每塊平台隨機帶一個「升」或「遠」標示；蓋在「升」上的砲塔直接升一級，蓋在「遠」上的砲塔範圍永久加一格，標示用一次就消失。
- 平台：每次從幾個方塊形狀挑一個，可以旋轉，放下就不能拆。每波送固定塊數，用完要花金幣買。平台只能在波與波之間蓋。
- 砲塔：機關槍、砲塔、落雷區、冰霜區、詛咒區、輔助塔，隨時都能蓋在平台上。每座各自升到三級，等級越高插槽越多。
- 零件：只能從破牆者身上取得，分普通、稀有、傳說三種稀有度；同種零件效果遞減。
- 堵死賭局：開波時迷宮完全堵死，就會派出破牆者，最多三隻，分頭找最少、最薄的牆打穿。越賭越強、掉寶越好；牆被打穿時，上面的砲塔和零件一起消失。
- 第六波：五種首領之一登場，預設依亂數種子決定，也可以在地圖設定指定；走到終點扣掉一半基地生命。
- 畫面：遊戲時右側欄收起，戰況改成地圖上方的狀態列；可以切換一倍速、二倍速、三倍速，也可以全螢幕。
- 無盡模式：撐過六波後繼續，每三波再選一張全局優勢，每六波來一隻首領，五種輪流出場。

## 敵人

| 敵人 | 特性 |
| --- | --- |
| 步兵 | 血量、速度普通。 |
| 疾行者 | 速度快、血少。 |
| 重甲兵 | 護甲高、走得慢。 |
| 分裂者 | 死亡時分裂成三隻。 |
| 治療兵 | 幫附近的敵人回血。 |
| 掘洞者 | 挖一次蟲洞，帶最先跟上的三隻敵人往前跳至少八格。 |
| 盾衛兵 | 盾牌擋下前 8 次攻擊，不管傷害高低。 |
| 戰鼓手 | 讓 2.5 格內的敵人加速 35%，不疊加。 |
| 潛伏者 | 不從入口進場。在離每個出口都超過 10 格的隨機空地倒數 3 秒後現身，倒數時打不到。 |
| 蜂群 | 飛行，直線飛向出口。 |
| 重甲飛艇 | 飛行，護甲高。 |
| 破牆者 | 堵死時出現，會打穿平台。 |

沒有符合條件的空地時（例如地圖太小，或迷宮堵死後剩下的空間不夠），潛伏者改從入口倒數後出現。

## 首領

| 首領 | `boss` 值 | 特殊能力 |
| --- | --- | --- |
| 鑽地巨獸 | `boss` | 沿路線鑽地跳躍，出洞位置提前標示，血量越低跳得越遠。 |
| 蟲后 | `queen` | 每 8 秒停下來生 3 隻幼蟲，血量減半後一次 5 隻。 |
| 雷霆巨像 | `golem` | 每 10 秒蓄力放出震波，讓 3.2 格內的砲塔停擺 3 秒，血量減半後擴大到 5 格。護甲是首領中最高的。 |
| 晶盾守衛 | `warden` | 每 13 秒展開晶盾，自己擋 30 次攻擊，3.5 格內的小兵各擋 5 次，最多維持 8 秒。 |
| 風暴飛龍 | `dragon` | 飛行，每 6 秒空投 2 隻步兵，血量每少三分之一就衝刺 2 秒。 |

除了風暴飛龍，首領遇到堵死的迷宮都會打穿平台。

## 屬性

| 屬性 | 預設值 | 說明 |
| --- | --- | --- |
| `save-key` | block-td-levels | 瀏覽器存檔的名稱。 |
| `cell-max` | 60 | 每一格最大的像素寬度。 |

## 地圖檔格式

| 字元 | 意義 |
| --- | --- |
| `.` | 空地，可以放平台 |
| `#` | 岩石，不能通行也不能建造 |
| `x` | 禁建地，可以通行但不能建造 |
| `S` | 入口 |
| `E` | 出口 |

`boss` 欄位指定第六波首領，寫上表的 `boss` 值；寫 `auto` 或省略時依亂數種子決定。舊的地圖檔可以直接使用。

## 授權

MIT License

Copyright (c) 2026 studyadvice

Permission is hereby granted, free of charge, to any person obtaining a copy of this software and associated documentation files (the "Software"), to deal in the Software without restriction, including without limitation the rights to use, copy, modify, merge, publish, distribute, sublicense, and/or sell copies of the Software, and to permit persons to whom the Software is furnished to do so, subject to the following conditions:

The above copyright notice and this permission notice shall be included in all copies or substantial portions of the Software.

THE SOFTWARE IS PROVIDED "AS IS", WITHOUT WARRANTY OF ANY KIND, EXPRESS OR IMPLIED, INCLUDING BUT NOT LIMITED TO THE WARRANTIES OF MERCHANTABILITY, FITNESS FOR A PARTICULAR PURPOSE AND NONINFRINGEMENT. IN NO EVENT SHALL THE AUTHORS OR COPYRIGHT HOLDERS BE LIABLE FOR ANY CLAIM, DAMAGES OR OTHER LIABILITY, WHETHER IN AN ACTION OF CONTRACT, TORT OR OTHERWISE, ARISING FROM, OUT OF OR IN CONNECTION WITH THE SOFTWARE OR THE USE OR OTHER DEALINGS IN THE SOFTWARE.
