# block-td

`<block-td>` 是方塊塔防遊戲與地圖編輯器。玩家用俄羅斯方塊形狀的平台排迷宮，把砲塔蓋在平台上，擋住六波敵人與超級頭目，之後可以進入無盡模式。元件不使用 Shadow DOM，CSS 由 JS 自動注入，不需要其他函式庫，也沒有音效。

| 檔案 | 標籤 | 用途 |
| --- | --- | --- |
| `block-td.js` | `<block-td>` | 地圖編輯器、波次編輯器與遊戲引擎。 |
| `block-td-demo-12-10-26.html` | | 示範頁，含完整編輯器與遊戲、規則說明與地圖檔格式。 |

## 快速開始

```html
<block-td></block-td>

<script src="https://cdn.jsdelivr.net/gh/studyadvice/openbox@main/btd/block-td.js"></script>
```

## 編輯器

- 地圖工具：岩石、禁建地、入口、出口、橡皮擦，支援方框填滿；地圖大小可選 30 × 18、36 × 20、50 × 28。
- 波次：六波各自設定敵人種類、數量、出場間隔、出發時間與入口；也可以依亂數種子自動排波次。第六波固定出現鑽地巨獸。
- 地圖設定：名稱、亂數種子、基地生命、起始金幣、每波送的平台數、掘洞者觸發點的浮動幅度。
- 檢查結果會提醒缺少入口或出口、入口走不到出口等狀況。
- 地圖會自動存在瀏覽器，可以匯出匯入 JSON 檔。內建兩張範例地圖。

## 遊戲規則

- 開局：亂數出兩張全局優勢二選一，可以花金幣重抽，牌中混有附帶代價的牌。
- 祝福平台：選到這張全局優勢後，每塊平台隨機帶一個「升」或「遠」標示；蓋在「升」上的砲塔直接升一級，蓋在「遠」上的砲塔範圍永久加一格，標示用一次就消失。
- 平台：每次從幾個方塊形狀挑一個，可以旋轉，放下就不能拆。每波送固定塊數，用完要花金幣買。平台只能在波與波之間蓋。
- 砲塔：機關槍、砲塔、落雷區、冰霜區、詛咒區、輔助塔，隨時都能蓋在平台上。每座各自升到三級，等級越高插槽越多。
- 零件：只能從破牆者身上取得，分普通、稀有、傳說三種稀有度；同種零件效果遞減。
- 堵死賭局：開波時迷宮完全堵死，就會派出破牆者，最多三隻，分頭找最少、最薄的牆打穿。越賭越強、掉寶越好；牆被打穿時，上面的砲塔和零件一起消失。
- 第六波：鑽地巨獸沿路線鑽地跳躍，出洞位置提前標示；走到終點扣掉一半基地生命。
- 畫面：遊戲時右側欄收起，戰況改成地圖上方的狀態列；可以切換一倍速、二倍速、三倍速，也可以全螢幕。
- 無盡模式：撐過六波後繼續，每三波再選一張全局優勢，每六波鑽地巨獸再來一次。

## 敵人

| 敵人 | 特性 |
| --- | --- |
| 步兵 | 血量、速度普通。 |
| 疾行者 | 速度快、血少。 |
| 重甲兵 | 護甲高、走得慢。 |
| 分裂者 | 死亡時分裂成三隻。 |
| 治療兵 | 幫附近的敵人回血。 |
| 掘洞者 | 挖一次蟲洞，帶最先跟上的三隻敵人往前跳至少八格。 |
| 蜂群 | 飛行，直線飛向出口。 |
| 重甲飛艇 | 飛行，護甲高。 |
| 破牆者 | 堵死時出現，會打穿平台。 |
| 鑽地巨獸 | 超級頭目，沿路線鑽地跳躍。 |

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

## 授權

MIT License

Copyright (c) 2026 studyadvice

Permission is hereby granted, free of charge, to any person obtaining a copy of this software and associated documentation files (the "Software"), to deal in the Software without restriction, including without limitation the rights to use, copy, modify, merge, publish, distribute, sublicense, and/or sell copies of the Software, and to permit persons to whom the Software is furnished to do so, subject to the following conditions:

The above copyright notice and this permission notice shall be included in all copies or substantial portions of the Software.

THE SOFTWARE IS PROVIDED "AS IS", WITHOUT WARRANTY OF ANY KIND, EXPRESS OR IMPLIED, INCLUDING BUT NOT LIMITED TO THE WARRANTIES OF MERCHANTABILITY, FITNESS FOR A PARTICULAR PURPOSE AND NONINFRINGEMENT. IN NO EVENT SHALL THE AUTHORS OR COPYRIGHT HOLDERS BE LIABLE FOR ANY CLAIM, DAMAGES OR OTHER LIABILITY, WHETHER IN AN ACTION OF CONTRACT, TORT OR OTHERWISE, ARISING FROM, OUT OF OR IN CONNECTION WITH THE SOFTWARE OR THE USE OR OTHER DEALINGS IN THE SOFTWARE.
