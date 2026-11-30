<?php
/**
 * UiCards、UiPost、UiPalette、UiMotion 範例頁。
 * 每個範例左邊是實際畫面，右邊是產生它的 PHP 程式碼（直接讀取本檔的原始碼）。
 */
require __DIR__ . '/autoload.php';

use StudyAdvice\Ui\UiCards;
use StudyAdvice\Ui\UiPost;
use StudyAdvice\Ui\UiPalette;
use StudyAdvice\Ui\UiMotion;
use StudyAdvice\Ui\UiElement;
use StudyAdvice\Ui\UiTable;

/* 讀出閉包的原始碼，去掉共同縮排 */
function demo_source(Closure $fn): string
{
    $r = new ReflectionFunction($fn);
    $lines = array_slice(file(__FILE__), $r->getStartLine(), $r->getEndLine() - $r->getStartLine() - 1);
    $indent = PHP_INT_MAX;
    foreach ($lines as $l) if (trim($l) !== '') $indent = min($indent, strlen($l) - strlen(ltrim($l)));
    return implode('', array_map(fn($l) => substr($l, $indent), $lines));
}

/* 執行範例；丟出例外時改成顯示 Bootstrap 警告框 */
function demo_run(Closure $fn): string
{
    try {
        return (string) $fn();
    } catch (InvalidArgumentException $e) {
        return '<div class="alert alert-danger" data-bs-theme="dark"><b>InvalidArgumentException</b><br>' . UiElement::esc($e->getMessage()) . '</div>';
    }
}

$examples = [];

/* ── UiTable：不需要 ui-table.js（越新的範例越上面） ── */

$examples[] = ['ui-table：PHP 方法組表格', '整張表在 PHP 排好，頁面沒有載入 tbl/ui-table.js。遮罩、展開、補充資訊照常可以點。', function () {
    $t = new UiTable(['theme' => 'blue', 'toggle-icon' => 'plus-circle', 'toggle-icon-open' => 'dash-circle', 'row-border' => '1px solid']);
    $head = $t->row(['col-widths' => '1:2:2', 'col-border' => '1px solid', 'cell-padding' => '10px 12px']);
    $head->cols([[['inverse' => true], '單字'], [['inverse' => true], '意思'], [['inverse' => true], '搭配詞']]);
    $r = $t->row(['col-widths' => '1:2:2', 'col-border' => '1px solid', 'cell-padding' => '10px 12px', 'auto-number' => 'outline-v']);
    $r->col([], 'mitigate');
    $r->col(['mask-text' => '點我看意思'], '減輕、緩和');
    $r->col(['toggle' => 'php-ex-1'], 'mitigate the impact of');
    $r = $t->row(['col-widths' => '1:2:2', 'col-border' => '1px solid', 'cell-padding' => '10px 12px', 'auto-number' => 'outline-v']);
    $r->col([], 'exacerbate');
    $r->col(['mask-text' => '先想一想', 'mask-text-2' => '再點一次', 'mask-gradient' => '3'], '使惡化');
    $r->col(['extra-info' => 'php-xi-1'], 'exacerbate the problem');
    $r->sourceCol('php-xi-1', '<p>常和 <c-pink>problem</c-pink>、<c-pink>situation</c-pink> 搭配。</p>');
    return $t . '<template id="php-ex-1"><p>Planting trees can mitigate the impact of flooding.</p></template>';
}];

$examples[] = ['ui-table：樹狀、輪播、欄間箭頭', '樹狀縮排、輪播的第一個畫面、箭頭預留的空間都在 PHP 算好，互動程式只負責點擊後的變化。', function () {
    $t = new UiTable(['theme' => 'key', 'tree-line' => true, 'tree-icon' => 'plus']);
    $p = $t->rowEnhance(['col-widths' => '3:2', 'border' => '1px solid', 'col-border' => '1px solid', 'cell-padding' => '10px 12px', 'tree-open' => true]);
    $p->cols(['口說課程改版', '進行中']);
    $p->child()->cols(['Part 1 題庫整理', [['font-color' => 'green'], '完成']]);
    $k = $p->child();
    $k->col([], 'Part 2 準備順序');
    $k->col(['carousel-interval' => 0, 'progress-bar' => true, 'item-number' => 'count'])->items(['開場', '契機', '困難', '收尾']);
    $a = $t->row(['arrow' => 'click', 'col-border' => '1px solid', 'cell-padding' => '10px 12px', 'border' => '1px solid']);
    $a->cols(['原句', '換詞', '換句型']);
    return $t;
}];

$examples[] = ['ui-table：轉換現有標記', 'UiTable::convert() 把一段 HTML 裡的 <ui-table> 全部換成排好的表格，其他內容不動。', function () {
    $html = '<ui-table theme="violet">
  <ui-group title-left="Part 1" title-right="2 題">
    <ui-row auto-number="fill"><ui-col show-next>Do you work or study?</ui-col></ui-row>
    <ui-row hidden><ui-col>先直接回答，再補一個理由。</ui-col></ui-row>
  </ui-group>
</ui-table>
<p>看這一格：<ui-flash target="php-flash-cell" color="pink">閃一下</ui-flash></p>
<ui-table theme="pink"><ui-row><ui-col id="php-flash-cell">I <mark-fx kind="underline" color="red">usually</mark-fx> study at night.</ui-col></ui-row></ui-table>';
    return UiTable::convert($html);
}];

$examples[] = ['ui-table：JSON 資料', 'UiTable::fromArray() 的鍵名與元件的 JSON 模式相同；也可以用 data-id 搭配 UiTable::register()，或用 src 讀 JSON 檔。', function () {
    return UiTable::fromArray([
        'treeLine' => true,
        'rows' => [[
            'enhance' => true, 'treeOpen' => true, 'colWidths' => '2:1', 'border' => '1px solid', 'cellPadding' => '10px 12px',
            'cols' => [['content' => '口說評分項目'], ['content' => '權重']],
            'children' => [
                ['cols' => [['content' => 'Fluency and Coherence'], ['content' => '25%']]],
                ['cols' => [['content' => 'Lexical Resource', 'iconsList' => ['bi-book', 'bi-book-fill']], ['content' => '25%']]],
            ],
        ]],
    ], ['theme' => 'green']);
}];

/* ── UiCards、UiPost ── */

$examples[] = ['ui-cards：卡片加細節內容區', '點卡片在下方內容區顯示細節。色名會依 ui-cards 認得的名稱輸出。', function () {
    $cards = new UiCards([
        'cols'        => 3,
        'gap'         => 16,
        'panel-title' => '{label}',
        'panel-theme' => ['top-bar', 'head-filled'],
        'panel-color' => 'key',
        'accent'      => 'yellow',
        'toggle'      => true,
    ]);
    $cards->card(['label' => 'Part 1', 'note' => '簡短問答', 'icon' => 'chat-dots', 'tags' => ['口說', '暖身' => 'green']],
                 '<p>日常話題，每題兩三句。</p>')
          ->detail('<p>Do you work or are you a student?</p><p>先直接回答，再補一個理由。</p>');
    $cards->card(['label' => 'Part 2', 'note' => '個人陳述', 'icon' => 'mic', 'tags' => ['獨白' => 'pink']],
                 '<p>準備一分鐘，說一到兩分鐘。</p>')
          ->detail('<p>Describe a place you would like to visit.</p>');
    $cards->card(['label' => 'Part 3', 'note' => '深入討論', 'icon' => 'people', 'badge' => '難', 'badge-color' => 'urgent'],
                 '<p>延伸 Part 2 的主題。</p>')
          ->detail('<p>Why do people like to travel abroad?</p>');
    return $cards;
}];

$examples[] = ['ui-cards：翻面卡片與標記動畫', '翻面設定來自 UiMotion::CARDS_FLIP；背面的 mark-fx 用 UiMotion::cardMark() 產生。', function () {
    $cards = (new UiCards(['cols' => 3, 'gap' => 16]))
        ->flipToggle(true)
        ->flipAnimation('slide')
        ->flipHint('再點一下翻回');
    $cards->card(['label' => 'mitigate', 'note' => '點卡片看意思', 'color' => 'blue'])
          ->back(UiMotion::cardMark('減輕、緩和', ['kind' => 'highlight', 'color' => 'yellow']) . '<br>mitigate the impact of');
    $cards->card(['label' => 'resilient', 'note' => '點卡片看意思', 'color' => 'violet'])
          ->back(UiMotion::cardMark('有韌性的', ['kind' => 'circle', 'color' => 'pink']) . '<br>a resilient economy');
    $cards->card(['label' => 'tackle', 'note' => '三秒後自動翻回', 'color' => 'key', 'auto-flip' => 3000, 'flip-bar-color' => 'key'])
          ->back(UiMotion::cardMark('處理', ['kind' => 'underline', 'color' => 'green']) . '<br>tackle the problem');
    return $cards;
}];

$examples[] = ['ui-cards：點卡片蓋章', '蓋章屬性來自 UiMotion::CARDS_STAMP，寫在 ui-cards 上就是整組預設。', function () {
    $cards = new UiCards([
        'cols'        => 3,
        'gap'         => 16,
        'stamp'       => '已讀',
        'stamp-icon'  => 'check2',
        'stamp-color' => 'red',
        'stamp-shape' => 'round',
        'stamp-rotate'=> 'random',
    ]);
    $cards->card(['label' => '第一課', 'note' => '點一下蓋章'], '<p>開場句不照抄題目。</p>');
    $cards->card(['label' => '第二課', 'note' => '點一下蓋章', 'stamp' => '完成', 'stamp-color' => 'green'], '<p>用具體例子支撐。</p>');
    $cards->card(['label' => '第三課', 'note' => '兩秒後淡出', 'stamp-stay' => 2000], '<p>結尾回扣題目。</p>');
    return $cards;
}];

$examples[] = ['ui-post：留言與特效', '節奏用 UiMotion::preset()，特效用 UiMotion 的工廠方法，依加入順序執行。', function () {
    $post = new UiPost(['author' => 'IELTS Examiner', 'badge' => 'Part 1', 'time' => '2h', 'theme' => 'quiet'],
                       'How often do you exercise?');
    $post->preset('quick');
    $post->item(['author' => 'Amy', 'likes' => 3, 'low' => true, 'tags' => ['照抄題目' => 'red']],
                'I exercise <span id="amy-w">very often</span>.')
         ->fx(UiMotion::mark(['kind' => 'strike', 'text' => 'very often']));
    $post->item(['author' => 'Ben', 'likes' => 1280, 'best' => true, 'tags' => ['具體運動' => 'green', '慣用語' => 'yellow']],
                'I go <c-key>jogging</c-key> every day, rain or shine.')
         ->fx(
             UiMotion::mark(['kind' => 'box', 'text' => 'rain or shine', 'color' => 'yellow']),
             UiMotion::stamp(['道地', '用法'], ['color' => 'salmon', 'icon' => 'star-fill', 'anchor' => 'right', 'offset-x' => 30])
         );
    $post->item(['author' => 'Examiner', 'examiner' => true, 'role-label' => '考官'],
                'Name the sport instead of repeating the question.')
         ->fx(UiMotion::swap('almost every day', ['target' => '#amy-w', 'mode' => 'retype']));
    return $post;
}];

$examples[] = ['ui-post：錄影用節奏與暫停', 'preset(\'record\') 會關掉自動播放並開啟自動捲動；pause 讓播放停在這一則。', function () {
    $post = (new UiPost(['author' => 'Nelson', 'badge' => '寫作', 'compact' => true]))
        ->preset('record', ['typing' => 900])
        ->append('Task 2 的開場句該怎麼寫？');
    $post->item(['author' => 'Leo', 'likes' => 12, 'pause' => '先想想，這句少了什麼？'],
                'Nowadays, technology is very important.')
         ->fx(UiMotion::note('太籠統，沒有回應題目', ['text' => 'very important', 'position' => 'bottom']));
    $post->item(['electric' => true, 'author' => 'Nelson'],
                '開場句要點出題目的爭議，再表明立場。');
    return $post;
}];

$examples[] = ['寫錯屬性時', '屬性名稱或值不合法會丟出 InvalidArgumentException，範例頁把它顯示成警告框。', function () {
    return new UiCards(['cols' => 3, 'panel-color' => '#123456']);
}];

$examples[] = ['直排標題的規則', '和元件一樣的規則在 PHP 端先檢查，元件整組不顯示之前就會知道。', function () {
    $cards = new UiCards(['cols' => 2]);
    $cards->card(['label' => 'Speaking 重點', 'vertical' => 6]);
    return $cards;
}];

?><!DOCTYPE html>
<html lang="zh-Hant" data-bs-theme="dark">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>PHP 類別範例：UiCards、UiPost、UiTable</title>
<link rel="stylesheet" href="https://cdn.jsdelivr.net/npm/bootstrap@5.3.6/dist/css/bootstrap.min.css">
<link rel="stylesheet" href="https://cdn.jsdelivr.net/npm/bootstrap-icons@1.13.1/font/bootstrap-icons.min.css">
<style>
  body{background:#0C0D0C;color:#C6C7BD;margin:0;font-size:1rem;}
  .page{max-width:1700px;margin:0 auto;padding:30px 30px 60px 30px;}
  h1{font-size:1.8rem;font-weight:700;color:#DBEDD8;margin:0 0 8px 0;}
  h2{font-size:1.25rem;font-weight:700;color:#B484E8;margin:0 0 6px 0;}
  .lead-note{color:#A3C4BC;margin:0 0 20px 0;}
  .demo{background:#2D2D2D;border-radius:10px;padding:20px;margin:0 0 30px 0;}
  .demo-grid{display:grid;grid-template-columns:minmax(0,1fr) minmax(0,1fr);gap:20px;align-items:start;}
  pre.code{background:#0C0D0C;color:#DBEDD8;font-size:0.85rem;line-height:1.6;padding:16px;border-radius:6px;margin:0;overflow:auto;max-height:560px;}
  .swatches{display:grid;grid-template-columns:repeat(10, minmax(0,1fr));gap:10px;}
  .sw{border-radius:8px;padding:10px;font-size:0.8rem;line-height:1.5;}
  code{color:#FFA987;}
</style>
</head>
<body>
<main class="page">
  <h1>PHP 類別範例：UiCards、UiPost、UiTable</h1>
  <p class="lead-note">UiCards、UiPost 由 PHP 產生標籤，畫面仍由 <code>ui-cards.js</code>、<code>ui-post.js</code> 渲染；UiTable 由 PHP 直接排好，這一頁沒有載入 <code>ui-table.js</code>。</p>

  <section class="demo">
    <h2>UiPalette 色票</h2>
    <p class="lead-note">字色用 <code>UiPalette::contrastText()</code> 依底色自動選擇。</p>
    <div class="swatches">
      <?php foreach (UiPalette::COLORS as $name => $hex): ?>
        <div class="sw" style="background:<?= $hex ?>;color:<?= UiPalette::contrastText($name) ?>;"><b><?= $name ?></b><br><?= $hex ?></div>
      <?php endforeach; ?>
    </div>
  </section>

  <?php foreach ($examples as [$title, $note, $fn]): ?>
  <section class="demo">
    <h2><?= UiElement::esc($title) ?></h2>
    <p class="lead-note"><?= UiElement::esc($note) ?></p>
    <div class="demo-grid">
      <div><?= demo_run($fn) ?></div>
      <pre class="code"><?= UiElement::esc(demo_source($fn)) ?></pre>
    </div>
  </section>
  <?php endforeach; ?>
</main>
<script src="../note/bp-popnote.js"></script>
<script src="../layout/ui-cards.js"></script>
<script src="../post/ui-post-beyond.js"></script>
<script src="../post/ui-post.js"></script>
</body>
</html>
