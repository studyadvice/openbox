<?php
/**
 * UiTable：在 PHP 端把 <ui-table> 排成完整的 HTML，不需要 tbl/ui-table.js。
 *
 * 屬性與 tbl/ui-table.js 完整對齊。PHP 負責排版、配色、編號、直排、遮罩、輪播的初始畫面；
 * 點擊、滑過、動畫與 API 由 assets/ui-table-runtime.js 處理，第一次輸出表格時自動內嵌。
 *
 *   $t = new UiTable(['theme' => 'blue']);
 *   $r = $t->row(['col-widths' => '1:3', 'border' => '1px solid', 'col-border' => '1px solid']);
 *   $r->col([], '題目');
 *   $r->col(['mask-text' => '點我看提示'], '先說是什麼技能。');
 *   echo $t;
 */

namespace StudyAdvice\Ui;

use DOMDocument;
use DOMElement;
use DOMNode;
use DOMText;
use InvalidArgumentException;
use RuntimeException;

/* ══════════════════════ 標籤類別 ══════════════════════ */

final class UiTable extends UiElement
{
    protected string $tag = 'ui-table';
    protected string $component = 'table';

    /** 全域設定，鍵名同 UiTableConfig */
    public const DEFAULT_CONFIG = [
        'theme' => 'shell', 'cellPadding' => '6px', 'fontSize' => '1rem', 'autoRevealInterval' => 0,
        'cellAlignment' => 'left', 'verticalAlignment' => 'top', 'hoverBgColor' => '', 'cellMinHeight' => '',
        'rowBorder' => '', 'arrowSize' => '1.5rem', 'arrowColor' => 'focus', 'arrowPos' => 'center',
        'extraInfoSize' => '', 'extraInfoColor' => '', 'treeCol' => 1, 'treeIndent' => '20px',
        'treeIcon' => 'chevron', 'treeLineColor' => '#3A3B38', 'iconsListInterval' => 500,
        'flashWidth' => 3, 'flashSpeed' => 1600, 'flashLoops' => 2, 'flashLength' => 0.22,
        'transTheme' => 'blue', 'transHintStyle' => 'dashed', 'transDelay' => 60, 'transWidth' => '', 'transFontSize' => '',
    ];

    private static array $config = self::DEFAULT_CONFIG;
    private static array $registry = [];
    private static bool $assetsSent = false;

    /** 第一次輸出表格時自動附上樣式與互動程式 */
    public static bool $autoAssets = true;
    /** 直排規則違反時丟出例外；false 時改為不顯示表格並在主控台印出錯誤，與元件相同 */
    public static bool $strict = true;
    /** 把警告輸出成 console.warn，與元件的主控台訊息相同 */
    public static bool $consoleWarnings = true;
    /** src 寫相對路徑時的基準資料夾，預設為目前的工作資料夾 */
    public static ?string $srcBase = null;

    /** 這次輸出時產生的警告 */
    private array $warnings = [];

    protected function spec(): array
    {
        return [
            'theme'              => 'color',
            'src'                => 'text',
            'font-size'          => 'len',
            'font-color'         => 'color',
            'cell-alignment'     => 'enum:left,center,right',
            'vertical-alignment' => 'enum:top,middle,bottom',
            'hover-bg-color'     => 'color',
            'cell-min-height'    => 'len',
            'row-border'         => 'css',
            'extra-info-size'    => 'size',
            'extra-info-color'   => 'color',
            'toggle-icon'        => 'icon',
            'toggle-icon-open'   => 'icon',
            'toggle-color'       => 'color',
            'hover-target'       => 'id',
            'tree-col'           => 'int+',
            'tree-indent'        => 'size',
            'tree-icon'          => 'enum:chevron,caret,plus',
            'tree-line'          => 'bool',
            'tree-line-color'    => 'color',
            'tree-accordion'     => 'bool',
            'tree-open'          => 'bool',
        ] + UiMotion::TABLE_REVEAL;
    }

    /* ── 建立子標籤 ── */

    public function group(array $attrs = []): UiGroup
    {
        $g = new UiGroup($attrs);
        $this->children[] = $g;
        return $g;
    }

    public function row(array $attrs = []): UiRow
    {
        $r = new UiRow(false, $attrs);
        $this->children[] = $r;
        return $r;
    }

    public function rowEnhance(array $attrs = []): UiRow
    {
        $r = new UiRow(true, $attrs);
        $this->children[] = $r;
        return $r;
    }

    /* ── 全域設定與資料 ── */

    /** 等同 window.UiTableConfig，只要寫要改的項目 */
    public static function config(array $cfg = []): array
    {
        foreach ($cfg as $k => $v) {
            if (!array_key_exists($k, self::DEFAULT_CONFIG)) {
                throw new InvalidArgumentException("UiTableConfig 沒有「{$k}」這個項目。");
            }
            self::$config[$k] = $v;
        }
        return self::$config;
    }

    public static function cfg(string $k)
    {
        return self::$config[$k];
    }

    /** 等同 window[data-id]：先登記資料，<ui-table data-id="名稱"> 就會讀它 */
    public static function register(string $name, array $data): void
    {
        self::$registry[$name] = $data;
    }

    /** JSON 資料模式：鍵名與元件的 JSON 模式相同 */
    public static function fromArray(array $data, array $attrs = []): self
    {
        $t = new self($attrs);
        $t->applyData($data);
        return $t;
    }

    public static function fromJson(string $json, array $attrs = []): self
    {
        $d = json_decode($json, true);
        if (!is_array($d)) throw new InvalidArgumentException('JSON 格式錯誤：' . json_last_error_msg());
        return self::fromArray($d, $attrs);
    }

    /** 讀取原本的 <ui-table> 標記，轉成 UiTable 物件；屬性一樣會檢查 */
    public static function fromHtml(string $html): self
    {
        $doc = UiTableKit::loadFragment($html);
        $el = $doc->getElementsByTagName('ui-table')->item(0);
        if (!$el) throw new InvalidArgumentException('找不到 <ui-table>。');
        return UiTableKit::tableFromDom($el);
    }

    /** 把一段 HTML 裡所有的 <ui-table> 換成排好的表格 */
    public static function convert(string $html): string
    {
        return preg_replace_callback('#<ui-table\b[^>]*>.*?</ui-table>#s', function ($m) {
            return (string) self::fromHtml($m[0]);
        }, UiTableKit::protectNested($html));
    }

    public function applyData(array $data): void
    {
        $map = ['fontSize', 'fontColor', 'autoRevealInterval', 'cellAlignment', 'verticalAlignment', 'hoverBgColor',
                'cellMinHeight', 'rowBorder', 'extraInfoSize', 'extraInfoColor', 'toggleIcon', 'toggleIconOpen',
                'toggleColor', 'hoverTarget', 'treeCol', 'treeIndent', 'treeIcon', 'treeLineColor'];
        foreach ($map as $k) if (!empty($data[$k])) $this->set(self::kebab($k), $data[$k]);
        foreach (['treeLine', 'treeAccordion', 'treeOpen'] as $k) if (!empty($data[$k])) $this->set(self::kebab($k), true);
        $this->children = [];
        foreach ($data['groups'] ?? [] as $gd) {
            $g = $this->group();
            if (!empty($gd['titleLeft']))   $g->set('title-left', $gd['titleLeft']);
            if (!empty($gd['titleRight']))  $g->set('title-right', $gd['titleRight']);
            if (!empty($gd['iniCollapse'])) $g->set('ini-collapse', true);
            if (isset($gd['vertical']) && $gd['vertical'] !== false) $g->set('vertical', $gd['vertical']);
            if (!empty($gd['verticalSize'])) $g->set('vertical-size', $gd['verticalSize']);
            foreach ($gd['rows'] ?? [] as $rd) $g->addRow(UiTableKit::rowFromData($rd, false));
        }
        if (empty($data['groups'])) {
            foreach ($data['rows'] ?? [] as $rd) $this->children[] = UiTableKit::rowFromData($rd, false);
        }
    }

    /* ── 行內元件 ── */

    /** <ui-flash> 閃電按鈕，按下後讓指定格子播放注意力動畫 */
    public static function flash(string $target, string $label = '', array $attrs = []): UiFlash
    {
        return new UiFlash(['target' => $target] + $attrs, $label === '' ? null : UiElement::esc($label));
    }

    /** <ui-trans> 行內翻譯 */
    public static function trans(string $html, string $source, array $attrs = []): UiTrans
    {
        return new UiTrans(['source' => $source] + $attrs, $html);
    }

    /* ── 樣式與互動程式 ── */

    /** 樣式與互動程式；一頁只需要一次，表格第一次輸出時會自動附上 */
    public static function assets(): string
    {
        self::$assetsSent = true;
        $css = file_get_contents(__DIR__ . '/assets/ui-table.css');
        $js  = file_get_contents(__DIR__ . '/assets/ui-table-runtime.js');
        $cfg = json_encode(array_intersect_key(self::$config, array_flip([
            'iconsListInterval', 'flashWidth', 'flashSpeed', 'flashLoops', 'flashLength',
            'transTheme', 'transHintStyle', 'transDelay', 'transWidth', 'transFontSize'])), JSON_UNESCAPED_UNICODE);
        return '<style id="uit-css">' . $css . '</style>'
             . '<script>window.UiTablePhpConfig=Object.assign(window.UiTablePhpConfig||{},' . $cfg . ');</script>'
             . '<script id="uit-runtime">' . $js . '</script>';
    }

    public function warnings(): array
    {
        return $this->warnings;
    }

    /** $msg 為文字（console.warn），或 ['error', 文字] */
    public function warn($msg): void
    {
        $this->warnings[] = $msg;
    }

    /* ── 輸出 ── */

    public function render(): string
    {
        $this->warnings = [];
        $t = $this;
        if ($this->has('src')) {
            $t = $this->loadSrc();
        } elseif ($this->has('data-id')) {
            $name = (string) $this->get('data-id');
            if (!isset(self::$registry[$name])) {
                return $this->finish('', ['error', '[ui-table] data-id 找不到: ' . $name]);
            }
            $t = self::fromArray(self::$registry[$name], $this->attrs);
            $t->set('data-id', null);
        }
        if ($t === null) return $this->finish('');
        $html = (new UiTableRenderer($t))->render();
        $this->warnings = array_merge($this->warnings, $t === $this ? [] : $t->warnings);
        return $this->finish($html);
    }

    private function loadSrc(): ?self
    {
        $src = (string) $this->get('src');
        $path = $src;
        if (!preg_match('#^https?://#', $src) && !str_starts_with($src, '/')) {
            $path = rtrim(self::$srcBase ?? getcwd(), '/') . '/' . $src;
        }
        $json = @file_get_contents($path);
        if ($json === false) {
            $this->warnings[] = ['error', '[ui-table] src 載入失敗: ' . $src];
            return null;
        }
        $d = json_decode($json, true);
        if (!is_array($d)) {
            $this->warnings[] = ['error', '[ui-table] src 載入失敗: JSON 格式錯誤'];
            return null;
        }
        $attrs = $this->attrs;
        unset($attrs['src']);
        $t = new self();
        $t->attrs = $attrs;
        $t->applyData($d);
        return $t;
    }

    private function finish(string $html, array $extra = []): string
    {
        if ($extra) $this->warnings[] = $extra;
        $out = '';
        if (self::$autoAssets && !self::$assetsSent) $out .= self::assets();
        $out .= $html;
        if (self::$consoleWarnings && $this->warnings) {
            $js = [];
            foreach ($this->warnings as $w) {
                [$lvl, $msg] = is_array($w) ? $w : ['warn', $w];
                $js[] = 'console.' . $lvl . '(' . json_encode($msg, JSON_UNESCAPED_UNICODE) . ');';
            }
            $out .= '<script>' . implode('', $js) . '</script>';
        }
        return $out;
    }

    /** 給渲染器讀取子標籤 */
    public function kids(): array
    {
        return $this->children;
    }
}

final class UiGroup extends UiElement
{
    protected string $tag = 'ui-group';
    protected string $component = 'table';

    protected function spec(): array
    {
        return [
            'title-left'    => 'text',
            'title-right'   => 'text',
            'ini-collapse'  => 'bool',
            'vertical'      => 'vertical',
            'vertical-size' => 'len',
        ];
    }

    public function set(string $name, $value): static
    {
        if (strtolower($name) === 'vertical') return UiTableKit::setVertical($this, $this->attrs, $value);
        return parent::set($name, $value);
    }

    public function row(array $attrs = []): UiRow
    {
        $r = new UiRow(false, $attrs);
        $this->children[] = $r;
        return $r;
    }

    public function rowEnhance(array $attrs = []): UiRow
    {
        $r = new UiRow(true, $attrs);
        $this->children[] = $r;
        return $r;
    }

    public function addRow(UiRow $r): static
    {
        $this->children[] = $r;
        return $this;
    }

    public function kids(): array
    {
        return $this->children;
    }

    /** 直接寫入屬性（給 UiTableKit 使用） */
    public function &rawAttrs(): array
    {
        return $this->attrs;
    }
}

/** <ui-row> 或 <ui-row-enhance> */
final class UiRow extends UiElement
{
    protected string $component = 'table';
    private bool $enhance;

    public function __construct(bool $enhance = false, array $attrs = [])
    {
        $this->enhance = $enhance;
        $this->tag = $enhance ? 'ui-row-enhance' : 'ui-row';
        parent::__construct($attrs);
    }

    protected function spec(): array
    {
        return [
            'col-widths'       => 'ratio',
            'cell-padding'     => 'css',
            'border'           => 'css',
            'col-border'       => 'css',
            'font-size'        => 'len',
            'font-color'       => 'color',
            'line-height'      => 'css',
            'text-indent'      => 'len',
            'auto-number'      => 'enum?:outline,fill,outline-v,fill-v,v',
            'arrow'            => 'enum?:right,click,none',
            'arrow-size'       => 'size',
            'arrow-color'      => 'color',
            'arrow-pos'        => 'enum:top,center,middle,bottom',
            'arrow-open'       => 'bool',
            'extra-info-size'  => 'size',
            'extra-info-color' => 'color',
            'tree-open'        => 'bool',
            'min-height'       => 'len',
            'can-hide'         => 'canhide',
            'can-hide-size'    => 'size',
            'can-hide-color'   => 'color',
        ];
    }

    public function isEnhance(): bool
    {
        return $this->enhance;
    }

    /** 新增一格並回傳它 */
    public function col(array $attrs = [], $content = null): UiCol
    {
        $c = new UiCol($attrs, $content);
        $this->children[] = $c;
        return $c;
    }

    /** 一次新增多格：每一項是內容字串，或 [屬性陣列, 內容] */
    public function cols(array $list): static
    {
        foreach ($list as $it) {
            if (is_array($it)) $this->col($it[0] ?? [], $it[1] ?? null);
            else $this->col([], $it);
        }
        return $this;
    }

    /** 不渲染的來源格（hidden + id），可以當 extra-info 的內容 */
    public function sourceCol(string $id, string $html): static
    {
        $this->children[] = new UiCol(['id' => $id, 'hidden' => true], $html);
        return $this;
    }

    /** 巢狀子列（僅 ui-row-enhance），回傳子列 */
    public function child(array $attrs = []): UiRow
    {
        if (!$this->enhance) throw new InvalidArgumentException('巢狀子列只支援 ui-row-enhance，請用 rowEnhance() 建立父列。');
        $r = new UiRow(true, $attrs);
        $this->children[] = $r;
        return $r;
    }

    /** 加入已建立的子列或格子 */
    public function addChild(UiElement $el): static
    {
        if (!$el instanceof UiRow && !$el instanceof UiCol) throw new InvalidArgumentException('<' . $this->tag . '> 只能放 ui-col 或巢狀的 ui-row-enhance。');
        $this->children[] = $el;
        return $this;
    }

    public function kids(): array
    {
        return $this->children;
    }

    public function &rawAttrs(): array
    {
        return $this->attrs;
    }
}

final class UiCol extends UiElement
{
    protected string $tag = 'ui-col';
    protected string $component = 'table';

    protected function spec(): array
    {
        return [
            'icon'             => 'text',
            'font-color'       => 'color',
            'inverse'          => 'bool',
            'vertical'         => 'vertical',
            'vertical-size'    => 'len',
            'span'             => 'span',
            'width'            => 'css',
            'fixed'            => 'enum:left,right',
            'show-next'        => 'enum?:true,row,col',
            'expandable'       => 'bool',
            'mask-text'        => 'text',
            'mask-text-2'      => 'text',
            'mask-color'       => 'color',
            'mask-invert'      => 'bool',
            'mask-gradient'    => 'text',
            'mask-order'       => 'int',
            'extra-info'       => 'id',
            'extra-info-size'  => 'size',
            'extra-info-color' => 'color',
            'toggle'           => 'id',
            'toggle-icon'      => 'icon',
            'toggle-icon-open' => 'icon',
            'toggle-color'     => 'color',
            'hover-source'     => 'id',
            'hover-target'     => 'id',
            'arrow'            => 'enum?:right,click,none',
            'arrow-size'       => 'size',
            'arrow-color'      => 'color',
            'arrow-pos'        => 'enum:top,center,middle,bottom',
            'arrow-open'       => 'bool',
        ] + UiMotion::TABLE_CAROUSEL + UiMotion::TABLE_ICONS_LIST + UiMotion::TABLE_FLASH;
    }

    public function set(string $name, $value): static
    {
        $k = strtolower($name);
        if ($k === 'vertical') return UiTableKit::setVertical($this, $this->attrs, $value);
        if ($k === 'icon' && $value !== null && !preg_match('/^(bi-[a-z0-9-]+|i-(arrow-down|arrow-up|arrow-right|arrow-left|check|expand|collapse|lock|grip))$/', (string) $value)) {
            throw new InvalidArgumentException('<ui-col> 的 icon 要寫 bi- 開頭的 Bootstrap Icons，或內建的 i-arrow-down、i-check 等名稱。');
        }
        if ($k === 'mask-gradient' && $value !== null && !preg_match('/^[1-6]$|gradient\(/', (string) $value)) {
            throw new InvalidArgumentException('<ui-col> 的 mask-gradient 要寫 1 到 6，或 CSS 漸層。');
        }
        return parent::set($name, $value);
    }

    /** 輪播項目 <cell-item> */
    public function item(string $html): static
    {
        $this->children[] = new CellItem([], $html);
        return $this;
    }

    public function items(array $list): static
    {
        foreach ($list as $h) $this->item($h);
        return $this;
    }

    public function kids(): array
    {
        return $this->children;
    }

    public function &rawAttrs(): array
    {
        return $this->attrs;
    }
}

final class CellItem extends UiElement
{
    protected string $tag = 'cell-item';
    protected string $component = 'table';

    protected function spec(): array
    {
        return [];
    }

    public function html(): string
    {
        $h = '';
        foreach ($this->children as $c) $h .= $c instanceof UiElement ? $c->render() : $c;
        return $h;
    }
}

/** <ui-flash> 閃電按鈕，PHP 先排好按鈕 */
final class UiFlash extends UiElement
{
    protected string $tag = 'ui-flash';
    protected string $component = 'table';

    protected function spec(): array
    {
        return UiMotion::FLASH_BUTTON;
    }

    public function render(): string
    {
        if (!$this->has('target')) throw new InvalidArgumentException('<ui-flash> 需要 target="格子id"。');
        $label = '';
        foreach ($this->children as $c) $label .= $c instanceof UiElement ? $c->render() : $c;
        $style = [];
        if ($this->has('color')) $style['--uit-fbc'] = UiTableKit::color((string) $this->get('color'));
        if ($this->has('size'))  $style['--uit-fbs'] = UiTableKit::normSize((string) $this->get('size'), '');
        $btn = '<button type="button" class="uit-fb"' . UiTableKit::styleAttr($style) . ' title="播放注意力動畫：' . self::esc((string) $this->get('target')) . '">'
             . '<i class="bi bi-lightning-charge-fill" aria-hidden="true"></i>'
             . (trim(strip_tags($label)) !== '' ? '<span class="uit-fb-txt">' . trim($label) . '</span>' : '')
             . '</button>';
        $saved = $this->children;
        $this->children = [$btn];
        $html = parent::render();
        $this->children = $saved;
        return $html;
    }
}

/** <ui-trans> 行內翻譯，PHP 先套好標示樣式 */
final class UiTrans extends UiElement
{
    protected string $tag = 'ui-trans';
    protected string $component = 'table';

    protected function spec(): array
    {
        return [
            'source'         => 'id',
            'theme'          => 'color',
            'hint-style'     => 'enum:dashed,pill-fill,pill-outline,square-fill,icon',
            'hint-width'     => 'len',
            'hint-font-size' => 'size',
        ];
    }

    public function render(): string
    {
        if (!$this->has('source')) throw new InvalidArgumentException('<ui-trans> 需要 source="來源區塊的id"。');
        $hs = (string) ($this->get('hint-style') ?? UiTable::cfg('transHintStyle'));
        $color = UiTableKit::color((string) ($this->get('theme') ?? UiTable::cfg('transTheme'))) ?? UiTableKit::BRAND['blue'];
        $inner = '';
        foreach ($this->children as $c) $inner .= $c instanceof UiElement ? $c->render() : $c;
        if ($hs === 'icon') {
            $inner = '<ruby><span class="uit-tr-base">' . $inner . '</span><rt><i class="bi bi-translate" aria-hidden="true"></i></rt></ruby>';
        }
        $attrs = $this->attrs;
        $attrs['class'] = trim(($attrs['class'] ?? '') . ' uit-tr hs-' . $hs);
        $attrs['style'] = trim(($attrs['style'] ?? '') . ';--uit-trc:' . $color, ';');
        $attrs['data-uit-ready'] = null;
        return '<ui-trans' . UiTableKit::attrString($attrs) . '>' . $inner . '</ui-trans>';
    }
}

/* ══════════════════════ 工具 ══════════════════════ */

final class UiTableKit
{
    public const BG = '#0C0D0C';
    public const BRAND = [
        'shell' => '#C6C7BD', 'vanilla' => '#DBEDD8', 'yellow' => '#E3D322', 'brave' => '#4F8BFF', 'pink' => '#FF91D7',
        'red' => '#EF6661', 'green' => '#71CD76', 'blue' => '#5DBAE8', 'violet' => '#B484E8', 'gray' => '#86877F',
        'key' => '#51DBCF', 'calm' => '#A3C4BC', 'quiet' => '#8EA4DE', 'sage' => '#96AE76', 'playful' => '#FFA987', 'urgent' => '#FF2E63',
        'energetic' => '#B6FF00', 'dreamy' => '#C394CD', 'salmon' => '#FFC88A', 'bg-alternative' => '#2D2D2D',
    ];

    public const MASK_GRADIENTS = [
        '1' => 'linear-gradient(135deg,#0d0814 0%,#1e1040 45%,#4F8BFF 100%)',
        '2' => 'linear-gradient(135deg,#041418 0%,#073540 45%,#5DBAE8 100%)',
        '3' => 'linear-gradient(135deg,#1c0900 0%,#6b3000 50%,#FFA987 100%)',
        '4' => 'linear-gradient(135deg,#1a060e 0%,#5e1535 50%,#FF91D7 100%)',
        '5' => 'linear-gradient(135deg,#041208 0%,#083820 50%,#71CD76 100%)',
        '6' => 'linear-gradient(135deg,#060c1e 0%,#162060 50%,#4F8BFF 80%,#4F8BFF 100%)',
    ];
    public const MASK_GRAD_TEXT = '#DBEDD8';

    public const TREE_ICO = [
        'chevron' => '<svg class="rot" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M9 18 15 12 9 6"/></svg>',
        'caret'   => '<svg class="rot" viewBox="0 0 16 16" aria-hidden="true"><path d="M5.5 3 11.5 8 5.5 13Z" fill="currentColor"/></svg>',
        'plus'    => '<svg viewBox="0 0 16 16" fill="none" stroke="currentColor" stroke-width="1.4" stroke-linecap="round" aria-hidden="true"><rect x="1.7" y="1.7" width="12.6" height="12.6" rx="2"/><path d="M5 8h6"/><path class="uit-tv" d="M8 5v6"/></svg>',
    ];

    public const ARROW_SHAPE = [
        'fat' => ['ratio' => 1.7, 'vb' => '0 0 34 20', 'd' => 'M0 6H20V0L34 10L20 20V14H0Z'],
        'tri' => ['ratio' => 0.7, 'vb' => '0 0 14 20', 'd' => 'M0 0L14 10L0 20Z'],
    ];

    public const TREE_INHERIT = ['col-widths', 'cell-padding', 'border', 'col-border'];

    public static function ico(string $name): string
    {
        $p = fn($d) => '<svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round"><path d="' . $d . '"/></svg>';
        switch ($name) {
            case 'i-arrow-down': case 'i-expand':   return $p('M6 9 12 15 18 9');
            case 'i-arrow-up':   case 'i-collapse': return $p('M18 15 12 9 6 15');
            case 'i-arrow-right': return $p('M9 18 15 12 9 6');
            case 'i-arrow-left':  return $p('M15 18 9 12 15 6');
            case 'i-check':       return $p('M20 6 9 17 4 12');
            case 'i-lock': return '<svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round"><rect x="3" y="11" width="18" height="11" rx="2"/><path d="M7 11V7a5 5 0 0 1 10 0v4"/></svg>';
            case 'i-grip': return '<svg width="0.65em" height="1em" viewBox="0 0 10 16" fill="currentColor" aria-hidden="true"><circle cx="2.5" cy="3" r="1.4"/><circle cx="7.5" cy="3" r="1.4"/><circle cx="2.5" cy="8" r="1.4"/><circle cx="7.5" cy="8" r="1.4"/><circle cx="2.5" cy="13" r="1.4"/><circle cx="7.5" cy="13" r="1.4"/></svg>';
        }
        return '';
    }

    /** 格子前的圖示 */
    public static function mkIco(string $name): string
    {
        if ($name === '') return '';
        if (str_starts_with($name, 'bi-')) return '<span class="uit-ico"><i class="bi ' . UiElement::esc($name) . '" aria-hidden="true"></i></span>';
        $svg = self::ico($name);
        return $svg ? '<span class="uit-ico">' . $svg . '</span>' : '';
    }

    /** 圓圈編號：1 到 9 用 Bootstrap Icons，10 以上用 SVG */
    public static function mkNum(int $n, bool $fill): string
    {
        if ($n >= 0 && $n <= 9) {
            return '<span class="uit-ico"><i class="bi bi-' . $n . '-circle' . ($fill ? '-fill' : '') . '" aria-hidden="true"></i></span>';
        }
        return '<span class="uit-ico"><svg width="1em" height="1em" viewBox="0 0 16 16" aria-hidden="true">'
             . '<circle cx="8" cy="8" r="7.2" stroke="currentColor" stroke-width="1.2" fill="' . ($fill ? 'currentColor' : 'none') . '"/>'
             . '<text x="8" y="8" text-anchor="middle" dominant-baseline="central" font-size="8" font-weight="600" fill="'
             . ($fill ? self::BG : 'currentColor') . '">' . $n . '</text></svg></span>';
    }

    /** 色名轉色碼；色碼與 rgb() 原樣；其他回傳 null */
    public static function color(?string $v): ?string
    {
        if ($v === null) return null;
        $v = trim($v);
        if ($v === '') return null;
        if (isset(self::BRAND[$v])) return self::BRAND[$v];
        if (UiPalette::has($v)) return UiPalette::hex($v);
        return preg_match('/^(#|rgb|hsl|var\()/i', $v) ? $v : null;
    }

    /** 元件的 hexRgba：不透明度最低 0.78 */
    public static function hexRgba(string $c, float $a): string
    {
        if (!preg_match('/^#([0-9a-f]{3}|[0-9a-f]{6})$/i', $c, $m)) return $c;
        $h = $m[1];
        if (strlen($h) === 3) $h = $h[0] . $h[0] . $h[1] . $h[1] . $h[2] . $h[2];
        $a = max($a, 0.78);
        return 'rgba(' . hexdec(substr($h, 0, 2)) . ',' . hexdec(substr($h, 2, 2)) . ',' . hexdec(substr($h, 4, 2)) . ',' . $a . ')';
    }

    public static function alignH(string $v): string { return $v === 'center' ? 'center' : ($v === 'right' ? 'flex-end' : 'flex-start'); }
    public static function alignV(string $v): string { return $v === 'middle' ? 'center' : ($v === 'bottom' ? 'flex-end' : 'flex-start'); }
    public static function alignTxt(string $v): string { return in_array($v, ['center', 'right'], true) ? $v : 'left'; }

    public static function normSize($v, string $fb): string
    {
        $v = trim((string) ($v ?? ''));
        if (preg_match('/^\d*\.?\d+$/', $v)) return $v . 'px';
        if (preg_match('/^\d*\.?\d+(px|rem|em)$/', $v)) return $v;
        return $fb;
    }

    public static function vSize($v): string
    {
        $v = trim((string) ($v ?? ''));
        if ($v === '') return '';
        return preg_match('/^\d*\.?\d+$/', $v) ? $v . 'rem' : $v;
    }

    /** 直排字數與錯誤 */
    public static function vScan(string $text): array
    {
        $t = preg_replace('/\s+/u', '', $text);
        $n = 0; $err = '';
        preg_match_all('/(\d+)|([A-Za-z]+)|(.)/us', $t, $mm, PREG_SET_ORDER);
        foreach ($mm as $m) {
            if (($m[1] ?? '') !== '') { if (strlen($m[1]) > 3 && !$err) $err = '連續數字「' . $m[1] . '」超過 3 位'; $n += 1; }
            elseif (($m[2] ?? '') !== '') { if (strlen($m[2]) >= 3 && !$err) $err = '連續英文字母「' . $m[2] . '」有 3 個以上'; $n += strlen($m[2]); }
            else $n += 1;
        }
        return [$n, $err];
    }

    /** 直排用的寫法：數字縮在一格裡橫擺，英文字母站直（處理 HTML 裡的文字節點） */
    public static function vFill(string $html): string
    {
        $doc = self::loadFragment($html);
        $body = $doc->getElementsByTagName('body')->item(0);
        $texts = [];
        $walk = function (DOMNode $n) use (&$walk, &$texts) {
            foreach (iterator_to_array($n->childNodes) as $c) {
                if ($c instanceof DOMText) $texts[] = $c; else $walk($c);
            }
        };
        $walk($body);
        foreach ($texts as $tn) {
            $t = $tn->data;
            if (!preg_match('/\d{1,3}|[A-Za-z]{1,2}/', $t)) continue;
            $frag = $doc->createDocumentFragment();
            $last = 0;
            preg_match_all('/(\d{1,3})|([A-Za-z]{1,2})/', $t, $mm, PREG_SET_ORDER | PREG_OFFSET_CAPTURE);
            foreach ($mm as $m) {
                $pos = $m[0][1];
                if ($pos > $last) $frag->appendChild($doc->createTextNode(substr($t, $last, $pos - $last)));
                $sp = $doc->createElement('span');
                $sp->setAttribute('class', ($m[1][1] ?? -1) >= 0 && $m[1][0] !== '' ? 'uit-tcy' : 'uit-up');
                $sp->appendChild($doc->createTextNode($m[0][0]));
                $frag->appendChild($sp);
                $last = $pos + strlen($m[0][0]);
            }
            if ($last < strlen($t)) $frag->appendChild($doc->createTextNode(substr($t, $last)));
            $tn->parentNode->replaceChild($frag, $tn);
        }
        return self::innerHtml($body);
    }

    /** padding 簡寫拆成上右下左 */
    public static function padSides(string $pad): array
    {
        $p = preg_split('/\s+/', trim($pad));
        switch (count($p)) {
            case 1: return [$p[0], $p[0], $p[0], $p[0]];
            case 2: return [$p[0], $p[1], $p[0], $p[1]];
            case 3: return [$p[0], $p[1], $p[2], $p[1]];
            default: return [$p[0], $p[1], $p[2], $p[3]];
        }
    }

    public static function styleAttr(array $style): string
    {
        $s = self::styleStr($style);
        return $s === '' ? '' : ' style="' . UiElement::esc($s) . '"';
    }

    public static function styleStr(array $style): string
    {
        $out = [];
        foreach ($style as $k => $v) if ($v !== null && $v !== '') $out[] = $k . ':' . $v;
        return implode(';', $out);
    }

    public static function attrString(array $attrs): string
    {
        $h = '';
        foreach ($attrs as $k => $v) {
            if ($v === false) continue;
            $h .= $v === null ? ' ' . $k : ' ' . $k . '="' . UiElement::esc((string) $v) . '"';
        }
        return $h;
    }

    public static function setVertical(UiElement $el, array &$attrs, $value): UiElement
    {
        if ($value === null || $value === false) { unset($attrs['vertical']); return $el; }
        if ($value === true || $value === '') { $attrs['vertical'] = null; return $el; }
        $attrs['vertical'] = trim((string) $value);   /* 不合法的值交給直排檢查回報，與元件相同 */
        return $el;
    }

    /* ── HTML 解析 ── */

    public static function loadFragment(string $html): DOMDocument
    {
        $doc = new DOMDocument();
        $prev = libxml_use_internal_errors(true);
        $doc->loadHTML('<!DOCTYPE html><html><head><meta charset="utf-8"></head><body>' . $html . '</body></html>');
        libxml_clear_errors();
        libxml_use_internal_errors($prev);
        return $doc;
    }

    public static function innerHtml(DOMNode $n): string
    {
        $h = '';
        foreach ($n->childNodes as $c) $h .= $n->ownerDocument->saveHTML($c);
        return $h;
    }

    /** convert() 用：目前不處理巢狀在其他 ui-table 裡的 ui-table */
    public static function protectNested(string $html): string
    {
        return $html;
    }

    public static function tableFromDom(DOMElement $el): UiTable
    {
        $t = new UiTable(self::domAttrs($el));
        foreach ($el->childNodes as $c) {
            if (!$c instanceof DOMElement) continue;
            $tag = strtolower($c->tagName);
            if ($tag === 'ui-group') {
                $g = $t->group(self::domAttrs($c));
                foreach ($c->childNodes as $r) {
                    if ($r instanceof DOMElement && in_array(strtolower($r->tagName), ['ui-row', 'ui-row-enhance'], true)) $g->addRow(self::rowFromDom($r));
                }
            } elseif ($tag === 'ui-row' || $tag === 'ui-row-enhance') {
                $t->append(self::rowFromDom($c));
            }
        }
        return $t;
    }

    public static function rowFromDom(DOMElement $el): UiRow
    {
        $r = new UiRow(strtolower($el->tagName) === 'ui-row-enhance', self::domAttrs($el));
        foreach ($el->childNodes as $c) {
            if (!$c instanceof DOMElement) continue;
            $tag = strtolower($c->tagName);
            if ($tag === 'ui-col') {
                $col = new UiCol(self::domAttrs($c));
                $items = [];
                $rest = '';
                foreach ($c->childNodes as $x) {
                    if ($x instanceof DOMElement && strtolower($x->tagName) === 'cell-item') $items[] = self::innerHtml($x);
                    else $rest .= $c->ownerDocument->saveHTML($x);
                }
                if (trim($rest) !== '') $col->append(trim($rest));
                foreach ($items as $h) $col->item($h);
                $r->addChild($col);
            } elseif ($tag === 'ui-row' || $tag === 'ui-row-enhance') {
                $r->addChild(self::rowFromDom($c));
            }
        }
        return $r;
    }

    private static function domAttrs(DOMElement $el): array
    {
        $a = [];
        foreach ($el->attributes as $at) {
            $v = $at->value;
            $type = null;
            /* 只寫屬性名稱（值為空字串）時當作 true */
            $a[$at->name] = $v === '' ? true : $v;
        }
        return $a;
    }

    /** JSON 模式的一列 */
    public static function rowFromData(array $rd, bool $nested): UiRow
    {
        $enh = $nested || !empty($rd['enhance']);
        $r = new UiRow($enh);
        if (!empty($rd['treeOpen'])) $r->set('tree-open', true);
        if (!empty($rd['hidden']))   $r->set('hidden', true);
        foreach (['cellPadding', 'border', 'colWidths', 'colBorder', 'fontSize', 'fontColor', 'lineHeight', 'textIndent',
                  'minHeight', 'arrowSize', 'arrowColor', 'arrowPos', 'extraInfoSize', 'extraInfoColor', 'canHideSize', 'canHideColor'] as $k) {
            if (!empty($rd[$k])) $r->set(UiElement::kebab($k), $rd[$k]);
        }
        if (!empty($rd['autoNumber'])) $r->set('auto-number', $rd['autoNumber'] === true ? true : $rd['autoNumber']);
        if (array_key_exists('arrow', $rd) && $rd['arrow'] !== null) $r->set('arrow', $rd['arrow'] === true ? true : $rd['arrow']);
        if (!empty($rd['arrowOpen'])) $r->set('arrow-open', true);
        if (isset($rd['canHide']) && $rd['canHide'] !== false) $r->set('can-hide', $rd['canHide'] === true ? 'true' : $rd['canHide']);
        foreach ($rd['cols'] ?? [] as $cd) $r->addChild(self::colFromData($cd));
        if (!empty($rd['children'])) {
            if (!$enh) {
                trigger_error('[ui-table] children（巢狀子列）僅支援 enhance 列，已忽略。', E_USER_WARNING);
            } else {
                foreach ($rd['children'] as $kd) $r->addChild(self::rowFromData($kd, true));
            }
        }
        return $r;
    }

    public static function colFromData(array $cd): UiCol
    {
        $c = new UiCol();
        foreach (['icon', 'fontColor', 'span', 'width', 'fixed', 'maskText', 'maskText2', 'extraInfo', 'toggle', 'toggleIcon',
                  'toggleIconOpen', 'toggleColor', 'hoverSource', 'hoverTarget', 'extraInfoSize', 'extraInfoColor', 'maskColor',
                  'progressBarColor', 'progressBarColor1', 'progressBarColor2', 'arrowSize', 'arrowColor', 'arrowPos',
                  'iconsListInterval', 'id', 'flashWidth', 'flashSpeed', 'flashLoops', 'verticalSize', 'maskGradient'] as $k) {
            if (!empty($cd[$k])) $c->set(UiElement::kebab($k), $cd[$k]);
        }
        foreach (['expandable', 'inverse', 'maskInvert', 'progressBar', 'arrowOpen'] as $k) if (!empty($cd[$k])) $c->set(UiElement::kebab($k), true);
        if (!empty($cd['showNext'])) $c->set('show-next', 'true');
        if (isset($cd['vertical']) && $cd['vertical'] !== false) $c->set('vertical', $cd['vertical']);
        if (isset($cd['maskOrder'])) $c->set('mask-order', $cd['maskOrder']);
        if (isset($cd['carouselInterval'])) $c->set('carousel-interval', $cd['carouselInterval']);
        if (!empty($cd['itemNumber'])) $c->set('item-number', $cd['itemNumber'] === true ? true : $cd['itemNumber']);
        if (array_key_exists('arrow', $cd) && $cd['arrow'] !== null) $c->set('arrow', $cd['arrow'] === true ? true : $cd['arrow']);
        if (!empty($cd['iconsList'])) $c->set('icons-list', is_array($cd['iconsList']) ? $cd['iconsList'] : array_map('trim', explode(',', $cd['iconsList'])));
        if (!empty($cd['items'])) $c->items($cd['items']);
        else $c->append((string) ($cd['content'] ?? ''));
        return $c;
    }
}

/* ══════════════════════ 渲染器 ══════════════════════ */

/** 把 UiTable 物件排成 ui-table.js 會產生的同一份 DOM */
final class UiTableRenderer
{
    private UiTable $t;
    private string $color;
    private ?string $fontColor;
    private int $colN = 0;
    private string $rowBorder;
    private array $tree;
    private string $fs;

    public function __construct(UiTable $t)
    {
        $this->t = $t;
    }

    private function a(UiElement $el, string $n)
    {
        return $el->has($n) ? ($el->get($n) ?? '') : null;
    }

    private function warn($m): void
    {
        $this->t->warn($m);
    }

    public function render(): string
    {
        $t = $this->t;
        $errs = $this->vcheck();
        if ($errs) {
            if (UiTable::$strict) throw new InvalidArgumentException('ui-table 直排錯誤：' . implode('；', $errs) . '。');
            foreach ($errs as $e) $t->warn(['error', '[ui-table] 直排錯誤：' . $e . '。整張表不顯示。']);
            return '';
        }
        $theme = (string) ($this->a($t, 'theme') ?? UiTable::cfg('theme'));
        $this->color = UiTableKit::color($theme) ?? UiTableKit::BRAND['shell'];
        $this->fontColor = UiTableKit::color($this->a($t, 'font-color'));
        $this->colN = $this->colCount();
        $this->fs = (string) ($this->a($t, 'font-size') ?: UiTable::cfg('fontSize'));
        $ca = (string) ($this->a($t, 'cell-alignment') ?: UiTable::cfg('cellAlignment'));
        $va = (string) ($this->a($t, 'vertical-alignment') ?: UiTable::cfg('verticalAlignment'));
        $hover = UiTableKit::color((string) ($this->a($t, 'hover-bg-color') ?: UiTable::cfg('hoverBgColor')));
        $minh = (string) ($this->a($t, 'cell-min-height') ?: UiTable::cfg('cellMinHeight'));
        $this->rowBorder = (string) ($this->a($t, 'row-border') ?: UiTable::cfg('rowBorder'));
        $c = $this->color;

        $vars = [
            '--uit-tm' => $c, '--uit-fs' => $this->fs,
            '--uit-tm15' => UiTableKit::hexRgba($c, 0.15), '--uit-tm20' => UiTableKit::hexRgba($c, 0.20),
            '--uit-halign' => UiTableKit::alignH($ca), '--uit-valign' => UiTableKit::alignV($va), '--uit-txtalign' => UiTableKit::alignTxt($ca),
        ];
        if ($hover) $vars['--uit-hover'] = str_starts_with($hover, '#') ? UiTableKit::hexRgba($hover, 0.12) : $hover;
        if ($minh !== '') $vars['--uit-minh'] = $minh;

        $this->tree = [
            'col'       => (int) ($this->a($t, 'tree-col') ?: UiTable::cfg('treeCol')) ?: 1,
            'icon'      => (string) ($this->a($t, 'tree-icon') ?: UiTable::cfg('treeIcon')),
            'line'      => $t->has('tree-line'),
            'accordion' => $t->has('tree-accordion'),
            'openAll'   => $t->has('tree-open'),
        ];
        if (!isset(UiTableKit::TREE_ICO[$this->tree['icon']])) $this->tree['icon'] = 'chevron';
        $vars['--uit-tind'] = UiTableKit::normSize($this->a($t, 'tree-indent'), UiTableKit::normSize(UiTable::cfg('treeIndent'), '20px'));
        $vars['--uit-tlc'] = UiTableKit::color($this->a($t, 'tree-line-color')) ?? UiTableKit::color(UiTable::cfg('treeLineColor')) ?? '#3A3B38';

        $groups = array_values(array_filter($t->kids(), fn($k) => $k instanceof UiGroup));
        if ($groups) {
            $inner = '';
            foreach ($groups as $g) $inner .= $this->renderGroup($g);
            $scroll = '<div class="uit-scroll">' . $inner . '</div>';
        } else {
            $rows = array_values(array_filter($t->kids(), fn($k) => $k instanceof UiRow));
            $scroll = '<div class="uit-scroll" data-uit-mscope>' . $this->renderRows($rows) . '</div>';
        }

        $attrs = ['class' => trim('uit-wrap ' . ($t->get('class') ?? '')), 'data-uitp' => null];
        if ($t->has('id')) $attrs['id'] = $t->get('id');
        $attrs['data-uit-color'] = $this->color;
        if ($this->fontColor) $attrs['data-uit-font-color'] = $this->fontColor;
        $attrs['data-uit-fs'] = $this->fs;
        if ($this->tree['accordion']) $attrs['data-uit-accordion'] = null;
        $reveal = (int) ($this->a($t, 'auto-reveal-interval') ?: UiTable::cfg('autoRevealInterval'));
        if ($reveal > 0) $attrs['data-uit-reveal'] = $reveal;
        $style = UiTableKit::styleStr($vars) . ($t->has('style') ? ';' . $t->get('style') : '');
        $attrs['style'] = $style;
        /* hidden + id 的來源格：不渲染成欄位，但留在頁面上給 extra-info 讀取（元件也是留在隱藏的原始標記裡） */
        $srcCols = '';
        foreach ($this->allRows() as [$r]) {
            foreach ($r->kids() as $k) {
                if ($k instanceof UiCol && $k->has('hidden') && $k->has('id')) {
                    $srcCols .= '<ui-col id="' . UiElement::esc((string) $k->get('id')) . '" hidden>' . $this->colHtml($k) . '</ui-col>';
                }
            }
        }
        return '<div' . UiTableKit::attrString($attrs) . '>' . $scroll . $srcCols . '</div>';
    }

    /* ── 直排檢查：任何一條違反就整張表不顯示 ── */
    private function vcheck(): array
    {
        $errs = [];
        $treeCol = (int) ($this->a($this->t, 'tree-col') ?: UiTable::cfg('treeCol')) ?: 1;
        $vtext = function (string $label, string $raw, string $text, callable $add) {
            if ($raw !== '' && !preg_match('/^[1-9]\d*$/', $raw)) $add('vertical="' . $raw . '" 不是正整數');
            [$n, $err] = UiTableKit::vScan($text);
            if (!$n) $add('沒有文字可以直排');
            if ($err) $add($err . '，不能直排');
            if (preg_match('/^[1-9]\d*$/', $raw) && $n > (int) $raw) $add($label . '有 ' . $n . ' 個字，超過 vertical="' . $raw . '"');
        };
        foreach ($this->allGroups() as $g) {
            if (!$g->has('vertical')) continue;
            $tl = trim((string) $this->a($g, 'title-left'));
            $add = function ($m) use (&$errs, $tl) { $errs[] = '<ui-group title-left="' . $tl . '"> ' . $m; };
            if ($tl === '') $add('有 vertical 但沒有 title-left');
            else $vtext('標題', trim((string) $this->a($g, 'vertical')), $tl, $add);
            if (trim((string) $this->a($g, 'title-right')) !== '') $add('不能和 title-right 同時使用（直排標題沒有標題列）');
        }
        foreach ($this->allRows() as [$row, $parent]) {
            $act = $this->activeCols($row);
            foreach ($act as $i => $c) {
                if (!$c->has('vertical')) continue;
                $html = $this->colHtml($c);
                $txt = html_entity_decode(strip_tags($html), ENT_QUOTES, 'UTF-8');
                $add = function ($m) use (&$errs, $txt) { $errs[] = '<ui-col>「' . mb_substr(trim($txt), 0, 12) . '」' . $m; };
                $vtext('格子', trim((string) $this->a($c, 'vertical')), $txt, $add);
                foreach (['mask-text', 'mask-text-2', 'expandable', 'carousel-interval', 'toggle', 'hover-source', 'extra-info', 'icons-list', 'icon'] as $n) {
                    if ($c->has($n)) $add('不能和 ' . $n . ' 同時使用');
                }
                foreach (['mark-fx', 'ui-trans', 'ui-flash'] as $n) if (stripos($html, '<' . $n) !== false) $add('格子裡不能放 <' . $n . '>');
                if ($row->has('auto-number')) $add('所在的列有 auto-number（編號會放在文字前面）');
                if ($row->isEnhance()) {
                    $idx = $i + 1;
                    $ch = $this->a($row, 'can-hide');
                    if ($ch !== null) {
                        $v = strtolower(trim((string) $ch));
                        $n = (int) $v;
                        $eh = $v === 'false' ? 0 : (($v === '' || $v === 'true' || $n < 1 || $n > count($act)) ? count($act) : $n);
                        if ($eh === $idx) $add('所在的格子放了 can-hide 的眼睛圖示');
                    }
                    $inTree = $this->kidRows($row) || ($parent instanceof UiRow && $parent->isEnhance());
                    if ($inTree && $idx === $treeCol) $add('位在樹狀展開鈕所在的欄（tree-col）');
                }
            }
        }
        return $errs;
    }

    private function allGroups(): array
    {
        return array_values(array_filter($this->t->kids(), fn($k) => $k instanceof UiGroup));
    }

    /** 全部的列（含巢狀），回傳 [列, 父元素] */
    private function allRows(): array
    {
        $out = [];
        $walk = function (array $list, $parent) use (&$walk, &$out) {
            foreach ($list as $k) {
                if ($k instanceof UiGroup) $walk($k->kids(), $k);
                elseif ($k instanceof UiRow) { $out[] = [$k, $parent]; $walk(array_filter($k->kids(), fn($x) => $x instanceof UiRow), $k); }
            }
        };
        $walk($this->t->kids(), $this->t);
        return $out;
    }

    private function activeCols(UiRow $r): array
    {
        return array_values(array_filter($r->kids(), fn($c) => $c instanceof UiCol && !($c->has('hidden') && $c->has('id'))));
    }

    private function kidRows(UiRow $r): array
    {
        return $r->isEnhance() ? array_values(array_filter($r->kids(), fn($x) => $x instanceof UiRow && $x->isEnhance())) : [];
    }

    private function colHtml(UiCol $c): string
    {
        $h = '';
        foreach ($c->kids() as $k) {
            if ($k instanceof CellItem) continue;
            $h .= $k instanceof UiElement ? $k->render() : $k;
        }
        return trim($h);
    }

    private function colCount(): int
    {
        foreach ($this->allRows() as [$r]) {
            if ($r->isEnhance()) continue;
            $n = count($this->activeCols($r));
            if ($n) return $n;
        }
        return 0;
    }

    /* ── 群組 ── */
    private function renderGroup(UiGroup $g): string
    {
        $tl = (string) ($this->a($g, 'title-left') ?? '');
        $tr = (string) ($this->a($g, 'title-right') ?? '');
        $ini = $g->has('ini-collapse');
        $rows = array_values(array_filter($g->kids(), fn($k) => $k instanceof UiRow));
        $gb = '<div class="uit-gb' . ($ini ? ' collapsed' : '') . '" data-uit-mscope>' . $this->renderRows($rows) . '</div>';
        $tog = '<span class="uit-gtog" style="color:' . UiTableKit::BG . '">' . UiTableKit::ico('i-arrow-down') . '</span>';
        $cls = 'uit-group' . ($ini ? ' collapsed' : '');
        if ($g->has('vertical')) {
            $style = ['background' => $this->color, 'color' => UiTableKit::BG];
            $vfs = UiTableKit::vSize($this->a($g, 'vertical-size'));
            if ($vfs !== '') $style['--uit-vfs'] = $vfs;
            $gv = '<div class="uit-gv"' . UiTableKit::styleAttr($style) . '><span class="uit-gvt">' . UiTableKit::vFill(UiElement::esc(trim($tl))) . '</span>' . $tog . '</div>';
            return '<div class="' . $cls . ' uit-vgroup">' . $gv . $gb . '</div>';
        }
        $gh = '<div class="uit-gh" style="background:' . UiTableKit::hexRgba($this->color, 0.15) . '">'
            . '<span class="uit-gtl" style="color:' . UiTableKit::BG . '">' . UiElement::esc($tl) . '</span>'
            . '<span class="uit-gtr" style="color:' . UiTableKit::BG . '">' . UiElement::esc($tr) . '</span>'
            . $tog . '</div>';
        return '<div class="' . $cls . '">' . $gh . $gb . '</div>';
    }

    /* ── 同一個範圍（群組或整張表）的列 ── */
    private function renderRows(array $rows): string
    {
        $vCounter = 0;
        $mo = [];
        $count = function (array $list) use (&$count, &$mo) {
            foreach ($list as $r) {
                foreach ($this->activeCols($r) as $c) {
                    $v = $this->a($c, 'mask-order');
                    if ($v !== null && is_numeric($v)) $mo[(int) $v] = ($mo[(int) $v] ?? 0) + 1;
                }
                $count($this->kidRows($r));
            }
        };
        $count($rows);
        $html = $this->renderList($rows, 0, null, $mo, $vCounter);
        $orders = [];
        foreach ($mo as $k => $n) if ($n === 1) $orders[] = $k;
        sort($orders);
        for ($i = 1; $i < count($orders); $i++) {
            if ($orders[$i] !== $orders[$i - 1] + 1) $this->warn('[ui-table] mask-order 不連續: ' . $orders[$i - 1] . ' → ' . $orders[$i]);
        }
        return $html;
    }

    private function renderList(array $rows, int $depth, ?UiRow $parent, array $mo, int &$vCounter): string
    {
        $html = '';
        $treeOn = $depth > 0;
        foreach ($rows as $r) if ($this->kidRows($r)) $treeOn = true;
        foreach ($rows as $r) {
            $enh = $r->isEnhance();
            if (!$enh && array_filter($r->kids(), fn($x) => $x instanceof UiRow)) $this->warn('[ui-table] 巢狀子列只支援 ui-row-enhance，ui-row 裡面的子列已忽略。');
            if ($enh && array_filter($r->kids(), fn($x) => $x instanceof UiRow && !$x->isEnhance())) $this->warn('[ui-table] 巢狀子列請使用 ui-row-enhance，裡面的 ui-row 已忽略。');
            if ($parent) $this->inherit($r, $parent);
            $row = $this->renderRow($r, $mo, $enh, $vCounter);
            if ($row === null) continue;
            $kids = $enh ? $this->kidRows($r) : [];
            $open = $kids && ($r->has('tree-open') || $this->tree['openAll']);
            if ($enh && $treeOn) $this->treeCell($row, $depth, (bool) $kids, $open);
            if ($enh && $kids) $row['attrs']['data-uit-depth'] = $depth;
            $html .= $this->rowHtml($row);
            if (!$kids) continue;
            $html .= '<div class="uit-tk' . ($open ? ' open' : '') . '"><div class="uit-tk-in">'
                   . $this->renderList($kids, $depth + 1, $r, $mo, $vCounter) . '</div></div>';
        }
        return $html;
    }

    private function inherit(UiRow $r, UiRow $p): void
    {
        $ra = &$r->rawAttrs();
        foreach (UiTableKit::TREE_INHERIT as $a) {
            if ($r->has($a) || !$p->has($a)) continue;
            $v = $p->get($a);
            if ($a === 'col-widths' && count(explode(':', (string) $v)) !== count($this->activeCols($r))) continue;
            $ra[$a] = $v;
        }
    }

    private function treeCell(array &$row, int $depth, bool $hasKids, bool $open): void
    {
        if (!$row['cells']) return;
        $k = min(max($this->tree['col'], 1), count($row['cells'])) - 1;
        $tr = '<span class="uit-tree' . ($this->tree['line'] ? ' has-line' : '') . '">' . str_repeat('<span class="uit-tind"></span>', $depth)
            . '<span class="uit-tt' . ($hasKids ? ($open ? ' open' : '') : ' is-leaf' . ($depth > 0 ? ' is-dot' : '')) . '">'
            . ($hasKids ? UiTableKit::TREE_ICO[$this->tree['icon']] : '') . '</span></span>';
        $row['cells'][$k]['ciPrefix'] = $tr . $row['cells'][$k]['ciPrefix'];
        $row['cells'][$k]['ciStyle']['justify-content'] = 'flex-start';
        $row['cells'][$k]['cls'][] = 'is-tree';
    }

    /* ── 一列 ── */
    private function renderRow(UiRow $r, array $mo, bool $useLocalN, int &$vCounter): ?array
    {
        $active = $this->activeCols($r);
        if (!$active) return null;
        $hasSpan = (bool) array_filter($active, fn($c) => $c->has('span'));
        $colN = $useLocalN ? count($active) : $this->colN;
        $cw = $hasSpan ? null : $this->a($r, 'col-widths');
        if ($cw) {
            $parts = explode(':', $cw);
            if (count($parts) !== $colN) {
                $this->warn(['error', '[ui-table] col-widths="' . $cw . '" 比例數(' . count($parts) . ')與欄數(' . $colN . ')不符，略過此列渲染。']);
                return null;
            }
        }
        if ($hasSpan && ($r->has('col-widths') || $r->has('col-border'))) {
            /* 元件不發警告，只忽略；這裡照做 */
        }
        $row = ['cls' => ['uit-row'], 'style' => [], 'attrs' => [], 'cells' => [], 'arrows' => ''];
        if ($r->has('hidden')) $row['cls'][] = 'uit-hidden';
        $row['style']['grid-template-columns'] = $cw
            ? implode(' ', array_map(fn($v) => (0 + $v) . 'fr', explode(':', $cw)))
            : 'repeat(' . $colN . ',1fr)';
        $rmh = $this->a($r, 'min-height');
        if ($rmh !== null && trim($rmh) !== '') {
            $v = trim($rmh);
            if (preg_match('/^\d*\.?\d+$/', $v)) $v .= 'px';
            if (preg_match('/^\d*\.?\d+(px|rem|em|vh)$/', $v)) $row['style']['--uit-minh'] = $v;
            else $this->warn('[ui-table] min-height="' . $rmh . '" 不是有效的高度（例如 220px、12rem），已忽略。');
        }
        $bdr = $this->a($r, 'border') ?: $this->rowBorder;
        if ($bdr) $row['style']['border'] = $bdr . ' ' . $this->color;
        $pad = (string) ($this->a($r, 'cell-padding') ?: UiTable::cfg('cellPadding'));

        $anRaw = $r->has('auto-number') ? strtolower((string) ($this->a($r, 'auto-number') ?: 'outline')) : null;
        $rs = [
            'fontSize'   => $this->a($r, 'font-size'),
            'fontColor'  => UiTableKit::color($this->a($r, 'font-color')),
            'an'         => $anRaw !== null,
            'anFill'     => $anRaw !== null && str_starts_with($anRaw, 'fill'),
            'anV'        => $anRaw !== null && preg_match('/(^v$|-v$)/', $anRaw),
            'lineHeight' => $this->a($r, 'line-height'),
            'textIndent' => $this->a($r, 'text-indent'),
            'colBorder'  => $hasSpan ? null : $this->a($r, 'col-border'),
            'xiSize'     => $this->a($r, 'extra-info-size'),
            'xiColor'    => $this->a($r, 'extra-info-color'),
            'enhance'    => $useLocalN,
            'ehSize'     => $this->a($r, 'can-hide-size'),
            'ehColor'    => $this->a($r, 'can-hide-color'),
        ];
        $ehCol = $this->canHideCol($r, $useLocalN, count($active));
        $vSeq = null;
        if ($rs['an'] && $rs['anV']) { $vCounter++; $vSeq = $vCounter; }
        foreach ($active as $idx => $c) {
            $num = $rs['anV'] ? $vSeq : $idx + 1;
            $cell = $this->renderCol($c, $pad, $rs, $mo, $num, $ehCol === $idx + 1);
            if ($rs['colBorder'] && $idx < count($active) - 1) $cell['style']['border-right'] = $rs['colBorder'] . ' ' . $this->color;
            $row['cells'][] = $cell;
        }
        $this->arrows($row, $r, $active, $pad);
        return $row;
    }

    private function canHideCol(UiRow $r, bool $enh, int $total): int
    {
        if (!$r->has('can-hide')) return 0;
        if (!$enh) { $this->warn('[ui-table] can-hide 僅支援 ui-row-enhance，ui-row 裡的 can-hide 已忽略。'); return 0; }
        $v = strtolower(trim((string) ($this->a($r, 'can-hide') ?? '')));
        if ($v === 'false') return 0;
        if ($v === '' || $v === 'true') return $total;
        $n = (int) $v;
        if ($n < 1) return $total;
        if ($n > $total) { $this->warn('[ui-table] can-hide="' . $n . '" 超過欄數（' . $total . '），已改放最後一欄。'); return $total; }
        return $n;
    }

    /* ── 欄間箭頭 ── */
    private function arrows(array &$row, UiRow $r, array $cols, string $pad): void
    {
        $rowArrow = $this->a($r, 'arrow');
        $last = count($cols) - 1;
        foreach ($cols as $i => $c) {
            $explicit = $c->has('arrow');
            $raw = $explicit ? $this->a($c, 'arrow') : $rowArrow;
            if ($raw === null) continue;
            $mode = strtolower(trim((string) $raw));
            if ($mode === 'none') continue;
            if ($i === $last) { if ($explicit) $this->warn('[ui-table] 最後一欄右邊沒有下一欄，arrow 已忽略。'); continue; }
            if ($c->has('mask-text') || $cols[$i + 1]->has('mask-text')) { $this->warn('[ui-table] arrow 與 mask-text 互斥，此處的 arrow 已忽略。'); continue; }
            $click = $mode === 'click';
            $kind = $click ? 'tri' : 'fat';
            $pick = fn($n) => ($this->a($c, $n) ?: $this->a($r, $n)) ?: '';
            $size = UiTableKit::normSize($pick('arrow-size'), UiTableKit::normSize(UiTable::cfg('arrowSize'), '1.5rem'));
            $color = UiTableKit::color($pick('arrow-color')) ?? UiTableKit::color((string) UiTable::cfg('arrowColor')) ?? UiTableKit::BRAND['vanilla'];
            $pos = strtolower($pick('arrow-pos') ?: UiTable::cfg('arrowPos'));
            if ($pos === 'middle') $pos = 'center';
            if ($pos !== 'top' && $pos !== 'bottom') $pos = 'center';
            $sh = UiTableKit::ARROW_SHAPE[$kind];
            $open = $c->has('arrow-open') || $r->has('arrow-open');
            $row['arrows'] .= '<div class="uit-arrow p-' . $pos . ($click ? ' is-click' : '') . '" data-l="' . $i . '" data-r="' . ($i + 1) . '"'
                . ($open ? ' data-open' : '') . ' style="--uit-asz:' . $size . ';--uit-ar:' . $sh['ratio'] . '">'
                . '<svg viewBox="' . $sh['vb'] . '" aria-hidden="true"><path d="' . $sh['d'] . '" fill="' . UiElement::esc($color) . '" stroke="' . UiTableKit::BG . '"'
                . ' stroke-width="3" stroke-linejoin="round" vector-effect="non-scaling-stroke" paint-order="stroke"/></svg></div>';
            $half = max($sh['ratio'], 1) / 2;
            $reserve = 'calc(' . $size . ' * ' . $half . ' + 12px)';
            foreach ([[$i, 'padding-right', 1], [$i + 1, 'padding-left', 3]] as [$ci, $prop, $side]) {
                $cur = $row['cells'][$ci]['style'][$prop] ?? UiTableKit::padSides($pad)[$side];
                $row['cells'][$ci]['style'][$prop] = 'max(' . ($cur ?: '0px') . ', ' . $reserve . ')';
            }
            /* 點擊箭頭：右邊的格子一開始就藏起來，等互動程式依 arrow-open 決定 */
            if ($click && !$open) $row['cells'][$i + 1]['cls'][] = 'uit-arrow-off';
        }
    }

    /* ── 一格 ── */
    private function renderCol(UiCol $c, string $pad, array $rs, array $mo, ?int $num, bool $eye): array
    {
        $t = $this->t;
        $cell = ['cls' => ['uit-col'], 'style' => ['padding' => $pad], 'attrs' => [], 'ciCls' => ['uit-ci'], 'ciStyle' => [],
                 'ciPrefix' => '', 'ci' => '', 'after' => '', 'tail' => ''];
        $id = trim((string) ($this->a($c, 'id') ?? ''));
        if ($id !== '') {
            $cell['attrs']['id'] = $id;
            $cell['attrs']['data-uit-id'] = $id;
            foreach (['flash-width', 'flash-speed', 'flash-loops', 'flash-length'] as $f) {
                if ($c->has($f)) $cell['attrs']['data-' . $f] = $c->get($f);
            }
        }
        $span = $this->a($c, 'span');
        if ($span) {
            if ($span === 'all') $cell['style']['grid-column'] = '1 / -1';
            elseif ((int) $span > 1) $cell['style']['grid-column'] = 'span ' . (int) $span;
        }
        if ($w = $this->a($c, 'width')) $cell['style']['width'] = $w;
        $fx = $this->a($c, 'fixed');
        if ($fx === 'left')  { $cell['cls'][] = 'fix-l'; $cell['style']['background'] = UiTableKit::BG; }
        if ($fx === 'right') { $cell['cls'][] = 'fix-r'; $cell['style']['background'] = UiTableKit::BG; }

        $hasMask = $c->has('mask-text');
        $hasCar = $c->has('carousel-interval');
        $hasExp = $c->has('expandable');
        $hasSN = $c->has('show-next');
        $hasMO = $c->has('mask-order');
        $hasInv = $c->has('inverse');
        $xid = trim((string) ($this->a($c, 'extra-info') ?? ''));
        $hasExtra = $c->has('extra-info');

        if ($hasMask && $hasExp) $this->warn('[ui-table] mask-text+expandable 互斥，expandable 已忽略。');
        if ($hasMask && $hasCar) $this->warn('[ui-table] mask-text+carousel-interval 互斥，carousel-interval 已忽略。');
        if ($c->has('item-number') && !$hasCar) $this->warn('[ui-table] item-number 只在有 carousel-interval 的格子（cell-item 輪播）生效，已忽略。');
        if ($hasExtra && $hasMask) $this->warn('[ui-table] mask-text+extra-info 互斥，extra-info 已忽略。');
        if ($hasExtra && $hasCar) $this->warn('[ui-table] carousel-interval+extra-info 互斥，extra-info 已忽略。');
        $useCar = $hasCar && !$hasMask;
        $useExp = $hasExp && !$hasMask;
        $useExtra = $hasExtra && $xid !== '' && !$hasMask && !$hasCar;
        if ($eye && $hasExtra) { $this->warn('[ui-table] can-hide+extra-info 互斥，眼睛所在格子的 extra-info 已忽略。'); $useExtra = false; }

        $ilList = [];
        if ($c->has('icons-list')) $ilList = array_values(array_filter(array_map('trim', explode(',', (string) $this->a($c, 'icons-list'))), 'strlen'));
        $useIL = (bool) $ilList;
        if ($c->has('icons-list') && !$ilList) $this->warn('[ui-table] icons-list 沒有任何圖示名稱，已忽略。');
        if ($useIL && !$rs['enhance']) { $this->warn('[ui-table] icons-list 僅支援 ui-row-enhance，ui-row 裡的 icons-list 已忽略。'); $useIL = false; }
        if ($useIL && $hasMask) { $this->warn('[ui-table] mask-text+icons-list 互斥，icons-list 已忽略。'); $useIL = false; }
        if ($useIL && $hasCar) { $this->warn('[ui-table] carousel-interval+icons-list 互斥，icons-list 已忽略。'); $useIL = false; }

        if ($hasSN) {
            $cell['cls'][] = 'has-sn';
            $cell['attrs']['data-sn-mode'] = strtolower((string) ($this->a($c, 'show-next') ?? ''));
        }

        $fc = UiTableKit::color($this->a($c, 'font-color')) ?? $rs['fontColor'] ?? $this->fontColor ?? $this->color;
        if ($hasInv) {
            $cell['cls'][] = 'is-inv';
            $cell['style']['background'] = str_starts_with($fc, '#') ? UiTableKit::hexRgba($fc, 0.97) : $fc;
            $cell['ciStyle']['color'] = UiTableKit::BG;
        } else {
            $cell['ciStyle']['color'] = $fc;
        }

        $ci = '';
        $ico = (string) ($this->a($c, 'icon') ?? '');
        if ($ico !== '') $ci .= UiTableKit::mkIco($ico);
        elseif ($rs['an'] && $num) $ci .= UiTableKit::mkNum($num, $rs['anFill']);

        if ($useCar) {
            $items = array_values(array_filter($c->kids(), fn($k) => $k instanceof CellItem));
            $ms = (int) $this->a($c, 'carousel-interval');
            $manual = $ms === 0;
            if (!$manual && $ms <= 0) $ms = 3000;
            $hasPb = $c->has('progress-bar');
            $pbFill = $this->pbPaint($c, $hasInv ? UiTableKit::BG : $this->color);
            if ($hasInv) $cell['style']['--uit-pbtrk'] = '#6B6C66';
            if ($manual && !$hasPb) $this->warn('[ui-table] carousel-interval="0"（手動輪播）需要搭配 progress-bar，目前只顯示第一個項目。');
            $numMode = '';
            if ($c->has('item-number')) {
                $numMode = strtolower(trim((string) ($this->a($c, 'item-number') ?: 'outline')));
            }
            if ($items) {
                $n = count($items);
                $fill = function (int $i) use ($items, $numMode, $n) {
                    if ($numMode === '') return $items[$i]->html();
                    $badge = $numMode === 'count' ? '<span class="uit-icnt">' . ($i + 1) . ' / ' . $n . '</span>' : UiTableKit::mkNum($i + 1, $numMode === 'fill');
                    return $badge . '<div class="uit-inb">' . $items[$i]->html() . '</div>';
                };
                $ci .= '<div class="uit-car"><div class="uit-car-item' . ($numMode !== '' ? ' has-num' : '') . '">' . $fill(0) . '</div></div>';
                $tpls = '';
                foreach ($items as $i => $_) $tpls .= '<template class="uit-car-src"' . ($numMode !== '' ? ' data-num' : '') . '>' . $fill($i) . '</template>';
                $cell['tail'] .= $tpls;
                $cell['attrs']['data-car-ms'] = $manual ? 0 : $ms;
                if ($manual && $hasPb) {
                    $period = '(100% + 3px) / ' . $n;
                    $mask = 'repeating-linear-gradient(to right,#000 0 calc(' . $period . ' - 3px),transparent 0 calc(' . $period . '))';
                    $clip = 1 >= $n ? 'inset(0 0 0 0)' : 'inset(0 calc(100% - 1 * ' . $period . ') 0 0)';
                    $cell['after'] .= '<div class="uit-pb-sp"></div><div class="uit-pb is-man"><div class="uit-pbt" style="--uit-pbmask:' . UiElement::esc($mask) . '">'
                        . '<div class="uit-pf" style="background:' . UiElement::esc($pbFill) . ';clip-path:' . $clip . '"></div></div></div>';
                } elseif (!$manual && $hasPb) {
                    $cell['after'] .= '<div class="uit-pb"><div class="uit-pf" style="background:' . UiElement::esc($pbFill) . ';animation:uit-prog ' . $ms . 'ms linear infinite"></div></div>';
                }
            }
            if ($eye) $ci .= $this->eye($rs);
        } else {
            $content = $this->colHtml($c);
            $ctStyle = [];
            if ($c->has('vertical')) {
                $cell['cls'][] = 'is-vt';
                $content = UiTableKit::vFill($content);
                $vfs = UiTableKit::vSize($this->a($c, 'vertical-size'));
                if ($vfs !== '') $cell['style']['--uit-vfs'] = $vfs;
            }
            if ($rs['fontSize'])   $ctStyle['font-size'] = $rs['fontSize'];
            if ($rs['lineHeight']) $ctStyle['line-height'] = $rs['lineHeight'];
            if ($rs['textIndent']) $ctStyle['text-indent'] = $rs['textIndent'];
            $ci .= '<div class="uit-ct"' . UiTableKit::styleAttr($ctStyle) . '>' . $content . '</div>';

            if ($useExtra) {
                $xs = [];
                if ($rs['fontSize']) $xs['font-size'] = $rs['fontSize'];
                $sz = $this->a($c, 'extra-info-size') ?: $rs['xiSize'] ?: $this->a($t, 'extra-info-size') ?: UiTable::cfg('extraInfoSize');
                if ($sz) { $v = UiTableKit::normSize($sz, ''); if ($v) $xs['--uit-xsz'] = $v; }
                $xc = $this->a($c, 'extra-info-color') ?: $rs['xiColor'] ?: $this->a($t, 'extra-info-color') ?: UiTable::cfg('extraInfoColor');
                if ($xc) { $v = UiTableKit::color($xc); if ($v) $xs['color'] = $v; }
                $ci .= '<span class="uit-xi" data-xi="' . UiElement::esc($xid) . '"' . UiTableKit::styleAttr($xs) . '>' . UiTableKit::ico('i-grip') . '</span>';
            }
            if ($useExp) {
                $cell['cls'][] = 'is-exp';
                $ci .= '<span class="uit-etog">' . UiTableKit::ico('i-expand') . '</span>';
            }
            if ($hasSN) $ci .= '<span class="uit-sn-ico"><i class="bi bi-chevron-down" aria-hidden="true"></i></span>';
            if ($eye) $ci .= $this->eye($rs);
        }

        if ($c->has('toggle')) $ci .= $this->toggleBtn($c, $cell);
        if ($c->has('hover-source')) {
            $sid = trim((string) $this->a($c, 'hover-source'));
            $tid = trim((string) ($this->a($c, 'hover-target') ?: $this->a($t, 'hover-target') ?: ''));
            if ($sid === '' || $tid === '') $this->warn('[ui-table] hover-source 需要搭配 hover-target（寫在 ui-col 或 ui-table），已忽略。');
            else { $cell['attrs']['data-hs'] = $sid; $cell['attrs']['data-ht'] = $tid; }
        }

        if ($hasMask) {
            $cell['cls'][] = 'has-mask';
            $grad = (string) ($this->a($c, 'mask-gradient') ?? '');
            $t2 = (string) ($this->a($c, 'mask-text-2') ?? '');
            $mcA = UiTableKit::color($this->a($c, 'mask-color'));
            $mc = $mcA ?? $this->color;
            if ($c->has('mask-invert')) $ms = ['background' => UiTableKit::hexRgba(UiTableKit::BG, 0.97), 'color' => $mcA ?? $fc];
            elseif ($grad !== '') $ms = ['background' => UiTableKit::MASK_GRADIENTS[$grad] ?? $grad, 'color' => UiTableKit::MASK_GRAD_TEXT];
            else $ms = ['background' => UiTableKit::hexRgba($mc, 0.97), 'color' => UiTableKit::BG];
            $mcls = ['uit-mask'];
            $mattr = '';
            $lock = '';
            if ($hasMO) {
                $v = (int) $this->a($c, 'mask-order');
                if (($mo[$v] ?? 0) > 1) {
                    $this->warn(['error', '[ui-table] mask-order="' . $v . '" 重複，視為無序。']);
                    $mcls[] = 'unlockable';
                } else {
                    $mcls[] = 'locked';
                    $mattr = ' data-mask-order="' . $v . '"';
                    $lock = '<span class="uit-mlock">' . UiTableKit::ico('i-lock') . '</span>';
                }
            } else {
                $mcls[] = 'unlockable';
                if ($t2 !== '') $mattr = ' data-mask2="' . UiElement::esc($t2) . '"';
            }
            $cell['tail'] .= '<div class="' . implode(' ', $mcls) . '"' . $mattr . UiTableKit::styleAttr($ms) . '><span>' . UiElement::esc((string) $this->a($c, 'mask-text')) . '</span>' . $lock . '</div>';
        }

        if ($useIL) {
            $cell['attrs']['data-il'] = json_encode($ilList, JSON_UNESCAPED_UNICODE);
            $ms2 = (int) $this->a($c, 'icons-list-interval');
            $cell['attrs']['data-il-ms'] = $ms2 > 0 ? $ms2 : ((int) UiTable::cfg('iconsListInterval') ?: 500);
            $cell['ciStyle']['position'] = 'relative';
            $ci .= '<span class="uit-ils"></span>';
        }
        $cell['ci'] = $ci;
        return $cell;
    }

    private function pbPaint(UiCol $c, string $fallback): string
    {
        $c1 = UiTableKit::color($this->a($c, 'progress-bar-color1'));
        $c2 = UiTableKit::color($this->a($c, 'progress-bar-color2'));
        if ($c1 && $c2) return 'linear-gradient(to right,' . $c1 . ',' . $c2 . ')';
        if ($c1 || $c2) {
            $this->warn('[ui-table] 漸層需要同時設定 progress-bar-color1 與 progress-bar-color2，已改用單色。');
            return $c1 ?: $c2;
        }
        return UiTableKit::color($this->a($c, 'progress-bar-color')) ?? $fallback;
    }

    private function toggleBtn(UiCol $c, array &$cell): string
    {
        $id = trim((string) ($this->a($c, 'toggle') ?? ''));
        if ($id === '') { $this->warn('[ui-table] toggle 需要填入 template 或元素的 id，已忽略。'); return ''; }
        $pick = fn($n, $fb) => ($this->a($c, $n) ?: $this->a($this->t, $n)) ?: $fb;
        $bi = fn($v) => str_starts_with($v, 'bi-') ? $v : 'bi-' . $v;
        $ic = $bi($pick('toggle-icon', 'bi-chevron-down'));
        $io = $bi($pick('toggle-icon-open', 'bi-chevron-up'));
        $tc = UiTableKit::color($pick('toggle-color', ''));
        if ($tc) $cell['style']['--uit-tgc'] = $tc;
        return '<span class="uit-tgb" role="button" tabindex="0" aria-expanded="false" data-tg="' . UiElement::esc($id) . '"'
             . ' data-ico="' . UiElement::esc($ic) . '" data-ico-open="' . UiElement::esc($io) . '"' . ($tc ? ' data-tgc="' . UiElement::esc($tc) . '"' : '') . '>'
             . '<i class="bi ' . UiElement::esc($ic) . '" aria-hidden="true"></i></span>';
    }

    private function eye(array $rs): string
    {
        $s = [];
        if ($rs['fontSize']) $s['font-size'] = $rs['fontSize'];
        if ($rs['ehSize']) { $v = UiTableKit::normSize($rs['ehSize'], ''); if ($v) $s['--uit-esz'] = $v; }
        if ($rs['ehColor']) { $v = UiTableKit::color($rs['ehColor']); if ($v) $s['color'] = $v; }
        return '<span class="uit-eye" title="隱藏這一列"' . UiTableKit::styleAttr($s) . '>'
             . '<i class="bi bi-eye uit-eye-on" aria-hidden="true"></i><i class="bi bi-eye-slash uit-eye-off" aria-hidden="true"></i></span>';
    }

    private function rowHtml(array $row): string
    {
        $h = '<div class="' . implode(' ', $row['cls']) . '"' . UiTableKit::attrString($row['attrs']) . UiTableKit::styleAttr($row['style']) . '>';
        foreach ($row['cells'] as $cell) {
            $h .= '<div class="' . implode(' ', array_unique($cell['cls'])) . '"' . UiTableKit::attrString($cell['attrs']) . UiTableKit::styleAttr($cell['style']) . '>'
                . '<div class="' . implode(' ', $cell['ciCls']) . '"' . UiTableKit::styleAttr($cell['ciStyle']) . '>' . $cell['ciPrefix'] . $cell['ci'] . '</div>'
                . $cell['after'] . $cell['tail'] . '</div>';
        }
        return $h . $row['arrows'] . '</div>';
    }
}
