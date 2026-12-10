# sky-raid

`<sky-raid>` 是縱向捲軸射擊遊戲的關卡編輯器，排好航線就能立刻試玩。敵機路線由亂數種子自動生成，編輯器只需要決定每一段的地形、長度、敵人密度，以及最後的頭目。元件不使用 Shadow DOM，CSS 由 JS 自動注入，不需要其他函式庫，也沒有音效。

| 檔案 | 標籤 | 用途 |
| --- | --- | --- |
| `sky-raid.js` | `<sky-raid>` | 關卡編輯器與射擊遊戲引擎。 |
| `sky-raid-demo-12-10-26.html` | | 示範頁，含完整編輯器、地形、頭目與系統介紹。 |

## 快速開始

```html
<sky-raid></sky-raid>

<script src="https://cdn.jsdelivr.net/gh/studyadvice/openbox@main/sky/sky-raid.js"></script>
```

## 編輯器

- 航線由多個段落組成，最多二十段，每段可以設定地形、長度與敵人密度。
- 群島可以設定島嶼多寡，峽谷可以設定最窄的程度，太空可以設定隕石大小與速度。
- 頭目可以自由選擇種類與強度，砲台配置依亂數種子組合。
- 可以從頭試玩、從選取的段落試玩，或直接練頭目戰。
- 關卡會自動存在瀏覽器，可以匯出單一關卡或全部關卡成 JSON 檔，也可以匯入。
- 內建四個範例關卡，分別對應四種頭目。

## 地形

| 名稱 | 特色 |
| --- | --- |
| 外海 | 基本地形，有小飛機、轟炸機與小船艦。 |
| 群島 | 島上有會開火的固定砲台。 |
| 峽谷 | 兩側岩壁越收越窄，撞到會扣能量。 |
| 太空 | 隕石飛來，大隕石打碎會分裂。 |

## 頭目

| 名稱 | 特色 |
| --- | --- |
| 巨型戰艦 | 拆光砲台後弱點才會露出。 |
| 航空母艦 | 護衛機在場時有護盾，打掉彈射器可延長護衛機起飛間隔。 |
| 巨型轟炸機 | 會投下延遲爆炸的炸彈，打掉四具引擎後駕駛艙才會受傷。 |
| 隕石母艦 | 用隕石當盾牌並丟向主角，打掉吸引裝置後隕石反撞母艦。 |

## 主角

- 能量條：時間經過、被打中、撞岩壁都會扣，撿補給回補。
- 受傷後短暫無敵，期間碰到的敵彈會反彈回去。
- 防護罩道具可以擋三發子彈。
- 按住射擊鍵累積憤怒值，放開發射大砲彈。
- 擦彈加分，蓄力時擦彈會讓憤怒值漲得更快。
- 特殊攻擊消耗二十點能量，清除全畫面敵彈。

## 屬性

| 屬性 | 預設值 | 說明 |
| --- | --- | --- |
| `save-key` | sky-raid-levels | 瀏覽器存檔的名稱。 |
| `view-max` | 780 | 遊戲畫面最大的顯示高度。 |

## 操作

| 按鍵 | 動作 |
| --- | --- |
| 方向鍵或 `W` `A` `S` `D` | 移動 |
| `Shift` | 慢速移動 |
| `Z` 或 `J` | 射擊與蓄力 |
| `X` 或 `K` | 特殊攻擊 |
| 空白鍵 | 暫停 |
| `R` | 重來 |
| `Esc` | 回編輯器 |

## 授權

MIT License

Copyright (c) 2026 studyadvice

Permission is hereby granted, free of charge, to any person obtaining a copy of this software and associated documentation files (the "Software"), to deal in the Software without restriction, including without limitation the rights to use, copy, modify, merge, publish, distribute, sublicense, and/or sell copies of the Software, and to permit persons to whom the Software is furnished to do so, subject to the following conditions:

The above copyright notice and this permission notice shall be included in all copies or substantial portions of the Software.

THE SOFTWARE IS PROVIDED "AS IS", WITHOUT WARRANTY OF ANY KIND, EXPRESS OR IMPLIED, INCLUDING BUT NOT LIMITED TO THE WARRANTIES OF MERCHANTABILITY, FITNESS FOR A PARTICULAR PURPOSE AND NONINFRINGEMENT. IN NO EVENT SHALL THE AUTHORS OR COPYRIGHT HOLDERS BE LIABLE FOR ANY CLAIM, DAMAGES OR OTHER LIABILITY, WHETHER IN AN ACTION OF CONTRACT, TORT OR OTHERWISE, ARISING FROM, OUT OF OR IN CONNECTION WITH THE SOFTWARE OR THE USE OR OTHER DEALINGS IN THE SOFTWARE.
