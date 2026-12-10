# hex-tactics

`<hex-tactics>` 是六角格的回合制團隊戰棋，附戰場、敵人與裝備編輯器，做好就能直接組隊試打。元件不使用 Shadow DOM，CSS 由 JS 自動注入，不需要其他函式庫，也沒有音效。

| 檔案 | 標籤 | 用途 |
| --- | --- | --- |
| `hex-tactics.js` | `<hex-tactics>` | 編輯器與戰鬥引擎。 |
| `hex-tactics-demo-12-10-26.html` | | 示範頁，含完整編輯器、職業技能、地形、敵人與規則介紹。 |

## 快速開始

```html
<hex-tactics></hex-tactics>

<script src="https://cdn.jsdelivr.net/gh/studyadvice/openbox@main/hex/hex-tactics.js"></script>
```

## 遊戲流程

1. 在編輯器選一張戰場，按「開始戰鬥」。
2. 組隊：決定人數（三到五人）、死亡模式，以及每名隊員的職業、等級與裝備。
3. 部署：在綠框的部署區調整隊員位置，按「開戰」。
4. 戰鬥：依速度輪流行動，每次可以移動一次、行動一次，最後選面向結束。戰鬥時右欄收起，紀錄併到左欄，讓戰場盡量放大。

## 戰鬥規則

- 速度決定行動順序，上方時間軸會列出接下來的順序。只移動或什麼都不做，下一次會更快輪到。
- 面向：從側前方、側後方、正後方攻擊，傷害與命中依序提高，正後方傷害一點五倍。
- 合擊：緊鄰目標的其他隊友有機會補一刀，敵人也會。
- 命中率最低百分之五，最高百分之九十九；暴擊造成一點五倍傷害。
- 技能消耗魔力並有冷卻回合。
- 遠程攻擊與大部分法術需要視線，牆壁會擋住。
- 元素相剋：火剋冰，冰剋雷，雷剋火；光與暗互剋。

## 死亡模式

| 模式 | 說明 |
| --- | --- |
| 休閒 | 倒下後瀕死，三次自己的行動內可以被僧侶救起。 |
| 經典 | 倒下就退出戰鬥，僧侶的復甦改成給「不倒」狀態。 |

## 職業與技能

等級上限十級，每個職業六招，依等級自動解鎖（1、3、5、6、8、10 級）。

| 職業 | 技能 |
| --- | --- |
| 戰士 | 重斬、嘲諷、盾牆、衝鋒、旋風斬、不屈（被動） |
| 弓兵 | 瞄準射擊、連射、穿透箭、後撤步、箭雨、鷹眼（被動） |
| 咒師 | 火球、冰錐、連鎖閃電、弱化詛咒、隕石、元素共鳴（被動） |
| 僧侶 | 治療、聖光、淨化、守護、群體治療、復甦 |

## 地形

| 字元 | 名稱 | 效果 |
| --- | --- | --- |
| `.` | 草地 | 一般地形 |
| `#` | 牆壁 | 不能通過，擋住視線 |
| `w` | 水面 | 不能通過，不擋視線 |
| `L` | 熔岩 | 停留或開始回合時受到火屬性傷害 |
| `I` | 冰面 | 停在上面會再滑一格 |
| `P` | 毒沼 | 停留或開始回合時中毒 |
| `H` | 聖地 | 開始回合時恢復一成生命 |
| `D` | 暗影地 | 閃避提高，受到光屬性攻擊更痛 |
| `A` | 部署區 | 開戰前隊員可以站的位置 |
| `G` | 目標格 | 勝利條件為抵達目標格時使用 |

## 編輯器

- 地圖：用筆刷畫地形，放置敵人並設定面向。地圖大小有 12 × 9、16 × 11、20 × 13 三種。
- 敵人資料：能力值、外形、顏色、行為模式、攻擊屬性、元素抗性、技能、頭目機制都可以調整。
- 裝備資料：部位、稀有度、屬性、可裝備職業、能力加成、元素抗性與特殊效果。
- 戰場設定：名稱、勝利條件、回合數、敵人強度、建議等級，右側會自動檢查地圖是否有問題。
- 資料會自動存在瀏覽器，可以匯出單一戰場或全部資料成 JSON 檔，也可以匯入。

## 頭目機制

| 機制 | 效果 |
| --- | --- |
| 多階段 | 生命剩一半時狂怒並回復一次。 |
| 召喚 | 每三次行動召喚兩隻手下。 |
| 元素轉換 | 進入第二階段時弱點與抗性互換。 |
| 反擊 | 被近戰攻擊時反擊。 |

## 屬性

| 屬性 | 預設值 | 說明 |
| --- | --- | --- |
| `save-key` | hex-tactics-data | 瀏覽器存檔的名稱。 |
| `hex-max` | 60 | 六角格最大的半徑，可以設 15 到 90。 |

## 操作

| 操作 | 動作 |
| --- | --- |
| 左鍵點藍框 | 移動 |
| 左邊行動清單 | 選攻擊、技能或防禦，再點目標 |
| 右鍵或 `Esc` | 取消目前選的技能 |
| `Enter` | 進入選面向，再按一次保持目前面向結束 |

## 授權

MIT License

Copyright (c) 2026 studyadvice

Permission is hereby granted, free of charge, to any person obtaining a copy of this software and associated documentation files (the "Software"), to deal in the Software without restriction, including without limitation the rights to use, copy, modify, merge, publish, distribute, sublicense, and/or sell copies of the Software, and to permit persons to whom the Software is furnished to do so, subject to the following conditions:

The above copyright notice and this permission notice shall be included in all copies or substantial portions of the Software.

THE SOFTWARE IS PROVIDED "AS IS", WITHOUT WARRANTY OF ANY KIND, EXPRESS OR IMPLIED, INCLUDING BUT NOT LIMITED TO THE WARRANTIES OF MERCHANTABILITY, FITNESS FOR A PARTICULAR PURPOSE AND NONINFRINGEMENT. IN NO EVENT SHALL THE AUTHORS OR COPYRIGHT HOLDERS BE LIABLE FOR ANY CLAIM, DAMAGES OR OTHER LIABILITY, WHETHER IN AN ACTION OF CONTRACT, TORT OR OTHERWISE, ARISING FROM, OUT OF OR IN CONNECTION WITH THE SOFTWARE OR THE USE OR OTHER DEALINGS IN THE SOFTWARE.
