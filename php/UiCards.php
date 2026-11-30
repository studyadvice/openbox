<?php
/**
 * UiCards：產生 <ui-cards> 標籤，屬性對齊 layout/ui-cards.js。
 *
 *   $cards = new UiCards(['cols' => 3, 'gap' => 16, 'panel-title' => '{label}']);
 *   $cards->card(['label' => 'Part 1', 'note' => '簡短問答'], '<p>內文</p>')
 *         ->detail('<p>點卡片後顯示的細節</p>');
 *   echo $cards;
 *
 * 頁面仍要載入 layout/ui-cards.js 才會渲染。
 */

namespace StudyAdvice\Ui;

use InvalidArgumentException;

/** 卡片相框（ui-cards、card-item 共用） */
const UIC_FRAME = [
    'frame'         => 'enum:map,hatch,cross,dots,checker,icons,none',
    'frame-color'   => 'color',
    'frame-color-2' => 'color',
    'frame-width'   => 'px',
    'frame-icon'    => 'icons',
    'frame-spacing' => 'px',
];

/** <template frame> 外框（card-detail、card-back 用，需要 ui-frame.js） */
const UIC_TPL_FRAME = [
    'frame'         => 'enum:map,hatch,cross,dots,checker,icons,none',
    'frame-color'   => 'color',
    'frame-color-2' => 'color',
    'frame-width'   => 'len',
    'frame-padding' => 'len',
    'frame-radius'  => 'len',
    'frame-icon'    => 'icons',
    'frame-spacing' => 'px',
];

/** 卡片各部位字級 */
const UIC_SIZES = [
    'label-size'  => 'len',
    'note-size'   => 'len',
    'tag-size'    => 'len',
    'body-size'   => 'len',
    'footer-size' => 'len',
    'badge-size'  => 'len',
];

const UIC_TAG_STYLE = 'enum:outline,fill,soft,square,dot,underline';

final class UiCards extends UiElement
{
    protected string $tag = 'ui-cards';
    protected string $component = 'cards';

    protected function spec(): array
    {
        return [
            /* 網格與卡片外觀 */
            'title'          => 'text',
            'title-size'     => 'len',
            'title-color'    => 'color',
            'cols'           => 'int+',
            'gap'            => 'px',
            'align'          => 'enum:center',
            'bordered'       => 'bool',
            'card-style'     => 'enum:filled,plain',
            'color'          => 'color',
            'label-color'    => 'color',
            'vertical-side'  => 'enum:left,right',
            'vertical-size'  => 'len',
            'accent'         => 'color',
            'active-style'   => 'enum:filled',
            'card-padding'   => 'px',
            'card-radius'    => 'px',
            'card-height'    => 'px',
            'row-height'     => 'px',
            'dense'          => 'bool',
            'border-width'   => 'px',
            'hover-color'    => 'color',
            'hover-width'    => 'px',
            'hover-all'      => 'bool',
            'media-position' => 'enum:left,inline',
            'media-height'   => 'px',
            'media-width'    => 'px',
            'icon-size'      => 'len',
            'icon-color'     => 'color',
            'divider'        => 'enum?:solid,dashed,dotted,none',
            'divider-color'  => 'color',
            'badge-color'    => 'color',
            'tag-color'      => 'color',
            'tag-style'      => UIC_TAG_STYLE,
            /* 內容區與互動 */
            'panel'             => 'enum:below,right,none',
            'panel-columns'     => 'cols',
            'panel-height'      => 'px',
            'panel-title'       => 'text',
            'panel-title-size'  => 'len',
            'panel-title-color' => 'color',
            'panel-title-line'  => 'color|none',
            'placeholder'       => 'text',
            'hide-empty-panel'  => 'bool',
            'panel-badge'       => 'text',
            'panel-badge-icon'  => 'icon',
            'panel-badge-color' => 'color',
            'panel-theme'       => 'themes',
            'panel-color'       => 'color-name',
            'trigger'           => 'enum:click,hover',
            'detail-trigger'    => 'enum:click,hover',
            'toggle'            => 'bool',
            'active-detail'     => 'id',
            'button-color'      => 'color',
        ] + UIC_FRAME + UIC_SIZES + UiMotion::CARDS_FLIP + UiMotion::CARDS_DECK + UiMotion::CARDS_STAMP;
    }

    /** 新增一張卡片並回傳它，方便接著設定細節或背面 */
    public function card(array $attrs = [], $content = null): CardItem
    {
        $c = new CardItem($attrs, $content);
        $this->children[] = $c;
        return $c;
    }

    /** 細節按鈕：<button detail="id"> */
    public static function detailButton(string $label, string $detailId, array $attrs = []): UiButton
    {
        return (new UiButton(UiButton::DETAIL, ['detail' => $detailId] + $attrs))->text($label);
    }

    /** 顯示按鈕：<button reveal="id">；目標一律用 <div hidden>，不要用 <template> */
    public static function revealButton(string $label, string $targetId, array $attrs = []): UiButton
    {
        return (new UiButton(UiButton::REVEAL, ['reveal' => $targetId] + $attrs))->text($label);
    }
}

final class CardItem extends UiElement
{
    protected string $tag = 'card-item';
    protected string $component = 'cards';
    private ?CardDetail $detailEl = null;
    private ?CardBack $backEl = null;

    protected function spec(): array
    {
        return [
            'label'          => 'text',
            'label-color'    => 'color',
            'vertical'       => 'vertical',
            'vertical-side'  => 'enum:left,right',
            'vertical-size'  => 'len',
            'note'           => 'text',
            'card-style'     => 'enum:filled,plain,outline',
            'tags'           => 'tags:|',
            'tag-color'      => 'color',
            'tag-style'      => UIC_TAG_STYLE,
            'icon'           => 'icon',
            'image'          => 'text',
            'source'         => 'id',
            'footer'         => 'text',
            'meta'           => 'text',
            'media-position' => 'enum:left,inline',
            'badge'          => 'text',
            'badge-icon'     => 'icon',
            'badge-color'    => 'color',
            'color'          => 'color',
            'icon-color'     => 'color',
            'icon-size'      => 'len',
            'border-width'   => 'px',
            'hover-color'    => 'color',
            'hover-width'    => 'px',
            'span-col'       => 'int+',
            'span-row'       => 'int+',
            'tooltip'        => 'text',
            'detail-title'   => 'text',
            'href'           => 'text',
            'target'         => 'text',
            'disabled'       => 'bool',
            'toggle'         => 'bool',
            /* 翻面卡片的背面角標 */
            'back-badge'       => 'text',
            'back-badge-icon'  => 'icon',
            'back-badge-color' => 'color',
        ] + UIC_FRAME + UIC_SIZES + UiMotion::CARDS_FLIP + UiMotion::CARD_DECK + UiMotion::CARDS_STAMP;
    }

    /** vertical 可寫 true（不限字數）或正整數（最多幾個字） */
    public function set(string $name, $value): static
    {
        if (strtolower($name) === 'vertical') {
            if ($value === null || $value === false) { unset($this->attrs['vertical']); return $this; }
            if ($value === true) { $this->attrs['vertical'] = null; return $this; }
            if ((is_int($value) || ctype_digit((string) $value)) && (int) $value >= 1) {
                $this->attrs['vertical'] = (string) (int) $value;
                return $this;
            }
            throw new InvalidArgumentException('<card-item> 的 vertical 要寫 true 或正整數。');
        }
        return parent::set($name, $value);
    }

    /** 點卡片時在內容區顯示的細節；一張卡片只能有一個 */
    public function detail($content = null, array $attrs = []): static
    {
        if ($this->detailEl) throw new InvalidArgumentException('一張卡片只能有一個 <card-detail>。');
        $this->detailEl = new CardDetail($attrs, $content);
        $this->children[] = $this->detailEl;
        return $this;
    }

    /** 翻面卡片的背面 */
    public function back($content = null, array $attrs = []): static
    {
        if ($this->backEl) throw new InvalidArgumentException('一張卡片只能有一個 <card-back>。');
        $this->backEl = new CardBack($attrs, $content);
        $this->children[] = $this->backEl;
        return $this;
    }

    /** 直排標題的規則與元件相同；違反時元件整組不顯示，這裡提早丟出例外 */
    protected function validate(): void
    {
        if ($this->backEl && $this->has('stamp')) {
            throw new InvalidArgumentException('<card-item> 翻面卡片不能蓋章：有 <card-back> 時不要寫 stamp。');
        }
        if (!$this->has('vertical')) return;
        $label = (string) $this->get('label');
        $where = '<card-item label="' . $label . '"> 的直排標題';
        if ($label === '') throw new InvalidArgumentException('<card-item> 有 vertical 但沒有 label。');
        $mp = $this->get('media-position');
        if ($mp === 'left' || $mp === 'inline') throw new InvalidArgumentException($where . '不能和 media-position="' . $mp . '" 並用。');
        if ($this->has('meta')) throw new InvalidArgumentException($where . '不能和 meta 並用。');
        if (preg_match('/[A-Za-z]{3,}/', $label)) throw new InvalidArgumentException($where . '不能有連續 3 個以上英文字母。');
        if (preg_match('/\d{4,}/', $label)) throw new InvalidArgumentException($where . '不能有連續 4 位以上數字。');
        $max = $this->get('vertical');
        if ($max !== null) {
            $n = self::verticalLength($label);
            if ($n > (int) $max) throw new InvalidArgumentException($where . "有 {$n} 個字，超過 vertical=\"{$max}\"。");
        }
    }

    /** 直排字數：每個字算 1，連續 1 到 3 位數字算 1，空白不算 */
    public static function verticalLength(string $label): int
    {
        $s = preg_replace('/\s+/u', '', $label);
        $s = preg_replace('/\d{1,3}/', '#', $s);
        return mb_strlen($s, 'UTF-8');
    }
}

final class CardDetail extends UiElement
{
    protected string $tag = 'card-detail';
    protected string $component = 'cards';

    protected function spec(): array
    {
        return ['source' => 'id', 'theme' => 'themes', 'color' => 'color-name'] + UIC_TPL_FRAME;
    }
}

final class CardBack extends UiElement
{
    protected string $tag = 'card-back';
    protected string $component = 'cards';

    protected function spec(): array
    {
        return ['source' => 'id'] + UIC_TPL_FRAME;
    }
}

/** 細節按鈕或顯示按鈕 */
final class UiButton extends UiElement
{
    public const DETAIL = 'detail';
    public const REVEAL = 'reveal';

    protected string $tag = 'button';
    protected string $component = 'cards';
    private string $kind;

    public function __construct(string $kind, array $attrs = [], $content = null)
    {
        $this->kind = $kind;
        parent::__construct(['type' => 'button'] + $attrs, $content);
    }

    protected function spec(): array
    {
        $common = ['type' => 'enum:button', 'color' => 'color', 'disabled' => 'bool'];
        if ($this->kind === self::REVEAL) {
            return $common + ['reveal' => 'id', 'remove-cards' => 'bool', 'reveal-scroll' => 'bool'];
        }
        return $common + [
            'detail'             => 'id',
            'detail-title'       => 'text',
            'toggle'             => 'bool',
            'detail-badge'       => 'text',
            'detail-badge-icon'  => 'icon',
            'detail-badge-color' => 'color',
            'detail-theme'       => 'themes',
            'detail-color'       => 'color-name',
        ];
    }
}
