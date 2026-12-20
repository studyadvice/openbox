# sentence-grow

`<sentence-grow>` 是文法九宮格的句子長大器。左邊是名詞、形容詞、副詞三欄乘上單字、片語、子句三列的九宮格骨架，元件模擬滑鼠點擊一格，畫出箭頭指向右邊的句子，句子同時長出對應顏色的語塊，語塊下方標出九宮格編碼。適合錄製課程介紹影片。元件不使用 Shadow DOM，不需要其他函式庫。

| 檔案 | 標籤 | 用途 |
| --- | --- | --- |
| `sentence-grow.js` | `<sentence-grow>` `<grow-part>` | 九宮格點擊動畫與句子逐步長出語塊。 |

範例頁：`sentence-grow-demo-12-20-26.html`

## 標籤

| 標籤 | 位置 | 用途 |
| --- | --- | --- |
| `<sentence-grow>` | 任意位置 | 元件本體。 |
| `<grow-part>` | `<sentence-grow>` 內 | 句子的一段，依最終句子的順序撰寫。 |

## `<sentence-grow>` 屬性

| 屬性 | 值 | 預設 | 說明 |
| --- | --- | --- | --- |
| `autoplay` | 布林 | 關閉 | 元件捲進畫面時自動播放一次。沒有設定時，點一下元件開始播放。 |
| `loop` | 布林 | 關閉 | 播完停留 2.5 秒後重新播放。 |
| `speed` | 數字 | `1` | 播放速度倍率，`2` 是兩倍速，`0.5` 是半速。 |
| `delay` | 毫秒 | `800` | 開始播放前的等待時間。 |
| `headline` | 文字 | 無 | 元件左上角的標題。 |
| `replay` | `true`、`false` | `true` | 寫 `false` 隱藏重播按鈕，適合錄影。 |
| `replay-text` | 文字 | `重播` | 重播按鈕的文字。 |
| `noun-color` | 色名或色碼 | `blue` | 名詞欄的顏色。 |
| `adj-color` | 色名或色碼 | `pink` | 形容詞欄的顏色。 |
| `adv-color` | 色名或色碼 | `yellow` | 副詞欄的顏色。 |

## `<grow-part>` 屬性

| 屬性 | 值 | 預設 | 說明 |
| --- | --- | --- | --- |
| `step` | 數字 | 無 | 第幾步長出來。沒有設定的段落一開始就顯示，是句子的骨幹。 |
| `cell` | `noun-1` 到 `adv-3` | 無 | 對應九宮格哪一格。前半是欄（`noun`、`adj`、`adv`），後半是列（`1` 單字、`2` 片語、`3` 子句）。 |
| `code` | 文字 | 欄號加列號 | 語塊下方的編碼，預設像 `2-2`，可改成自己的寫法。 |
| `becomes` | 文字 | 無 | 到了 `when` 那一步，這段文字換成新的寫法，例如句首加了語塊後，`Young` 改成小寫。 |
| `when` | 數字 | 無 | 搭配 `becomes`，指定第幾步換字。 |

三個顏色屬性可以寫色票名稱，例如 `sage`、`calm`、`quiet`，也可以直接寫色碼，例如 `#96AE76`。

以逗號或句點開頭的段落，元件不會在前面補空格，所以 `, because rents have doubled` 會緊接前一個字。

## 範例

```html
<script src="sentence-grow.js"></script>

<sentence-grow autoplay headline="一句話，一格一格長大">
  <grow-part becomes="young people" when="2">Young people</grow-part>
  <grow-part cell="adj-2" step="1">living in big cities</grow-part>
  <grow-part>move back home</grow-part>
  <grow-part cell="adv-3" step="3">, because rents have doubled</grow-part>
  <grow-part>.</grow-part>
</sentence-grow>
```

## 授權

MIT License
