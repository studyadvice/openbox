# lode-maker

`<lode-maker>` 是淘金者風格的關卡編輯器，畫好關卡可以立刻在同一個畫面試玩。除了經典的磚塊、梯子、橫桿、金塊與逃生梯，還加入四種敵人與六種新機關。元件不使用 Shadow DOM，CSS 由 JS 自動注入，不需要其他函式庫。

| 檔案 | 標籤 | 用途 |
| --- | --- | --- |
| `lode-maker.js` | `<lode-maker>` | 關卡編輯器與試玩引擎。 |
| `lode-maker-demo-12-10-26.html` | | 示範頁，含完整編輯器、機關介紹與關卡檔格式。 |

## 快速開始

```html
<lode-maker></lode-maker>

<script src="https://cdn.jsdelivr.net/gh/studyadvice/openbox@main/lode/lode-maker.js"></script>
```

## 功能

- 圖塊分成地形、物件、敵人、機關四組，左鍵畫、右鍵擦，可以拖曳連續畫，也有方框填滿。
- 可以復原與重做，關卡會自動存在瀏覽器。
- 關卡清單可以新增、複製、排序、刪除，每一關可以設定大小、洞口維持秒數與鬼的速度。
- 檢查結果會提醒缺少主角起點、傳送門不成對、金塊要挖洞才拿得到、走不到最上排等狀況。
- 可以匯出單一關卡或全部關卡成 JSON 檔，也可以匯入。

## 敵人

| 名稱 | 字元 | 特性 |
| --- | --- | --- |
| 追蹤鬼 | `E` | 經典敵人，會找路追你。 |
| 快腿鬼 | `F` | 速度快很多。 |
| 補洞鬼 | `R` | 走到洞口旁會立刻把洞補回。 |
| 掙脫鬼 | `J` | 掉進洞裡很快就爬出來。 |

## 機關

| 名稱 | 字元 | 特性 |
| --- | --- | --- |
| 崩塌磚 | `~` | 有人站上去就崩掉，不會補回。 |
| 冰面 | `I` | 主角會一路滑，按反方向才停。 |
| 岩漿磚 | `L` | 落在上面就死，鬼也一樣。 |
| 移動橋 | `M` | 同一列相連的橋格會一起左右來回移動，站在上面會被載著走。 |
| 單向門 | `<`、`>` | 只能朝箭頭方向穿過。 |
| 傳送門 | `a`、`b`、`c` | 同名的兩個互通。 |

## 屬性

| 屬性 | 預設值 | 說明 |
| --- | --- | --- |
| `grid-w` | 28 | 新增關卡時的寬度。 |
| `grid-h` | 16 | 新增關卡時的高度。 |
| `tile-max` | 36 | 每一格最大的像素寬度。 |
| `save-key` | lode-maker-levels | 瀏覽器存檔的名稱。 |

## 操作

| 按鍵 | 動作 |
| --- | --- |
| 方向鍵或 `W` `A` `S` `D` | 移動 |
| `Z` 或 `Q` | 往左下挖洞 |
| `X` 或 `E` | 往右下挖洞 |
| `R` | 重來 |
| 空白鍵 | 暫停 |
| `Esc` | 回編輯器 |

金塊撿完後，爬到最上排再按上就過關。

## 授權

MIT License

Copyright (c) 2026 studyadvice

Permission is hereby granted, free of charge, to any person obtaining a copy of this software and associated documentation files (the "Software"), to deal in the Software without restriction, including without limitation the rights to use, copy, modify, merge, publish, distribute, sublicense, and/or sell copies of the Software, and to permit persons to whom the Software is furnished to do so, subject to the following conditions:

The above copyright notice and this permission notice shall be included in all copies or substantial portions of the Software.

THE SOFTWARE IS PROVIDED "AS IS", WITHOUT WARRANTY OF ANY KIND, EXPRESS OR IMPLIED, INCLUDING BUT NOT LIMITED TO THE WARRANTIES OF MERCHANTABILITY, FITNESS FOR A PARTICULAR PURPOSE AND NONINFRINGEMENT. IN NO EVENT SHALL THE AUTHORS OR COPYRIGHT HOLDERS BE LIABLE FOR ANY CLAIM, DAMAGES OR OTHER LIABILITY, WHETHER IN AN ACTION OF CONTRACT, TORT OR OTHERWISE, ARISING FROM, OUT OF OR IN CONNECTION WITH THE SOFTWARE OR THE USE OR OTHER DEALINGS IN THE SOFTWARE.
