<?php
/**
 * UiMotion：動畫類別。
 *
 * 集中管理 ui-cards、ui-post、ui-table 和動畫、播放、特效有關的屬性：
 * - 屬性表：ui-post 的播放節奏、ui-cards 的翻面與蓋章、ui-table 的輪播、icons-list、注意力動畫與逐列顯示
 * - 特效標籤：mark-fx、stamp-fx、note-fx、remove-fx、swap-fx
 * - 節奏預設組：一次套用 ui-post 的時間設定
 */

namespace StudyAdvice\Ui;

use InvalidArgumentException;

final class UiMotion
{
    /* ══ 容器層的動畫屬性 ══ */

    /** ui-post：播放與節奏 */
    public const POST_PLAYBACK = [
        'autoplay'     => 'switch',
        'auto-scroll'  => 'bool',
        'scroll-space' => 'px',
        'rate'         => 'num:0.1:8',
        'delay'        => 'ms',
        'item-delay'   => 'ms',
        'typing'       => 'ms',
        'surge-delay'  => 'ms',
        'surge'        => 'ms',
        'end-delay'    => 'ms',
        'burst'        => 'enum:big,small,none',
        'live-surge'   => 'ms',
    ];

    /** post-item：單則留言的節奏 */
    public const POST_ITEM_TIMING = [
        'delay'          => 'ms',
        'typing'         => 'ms',
        'electric-speed' => 'num:0.4:20',
    ];

    /** ui-cards 與 card-item：翻面 */
    public const CARDS_FLIP = [
        'flip-toggle'    => 'switch',
        'flip-hint'      => 'text',
        'auto-flip'      => 'ms',
        'flip-bar-color' => 'color',
        'flip-color'     => 'color',
        'flip-animation' => 'enum:fade,slide,none',
    ];

    /** ui-cards：翻面牌組 */
    public const CARDS_DECK = [
        'flip-deck'    => 'deck',
        'deck-loop'    => 'switch',
        'deck-counter' => 'switch',
    ];

    /** card-item：牌組例外 */
    public const CARD_DECK = [
        'flip-deck'  => 'switch',
        'deck-start' => 'bool',
    ];

    /** ui-cards 與 card-item：點卡片蓋章（只用在一般卡片，翻面卡片會略過） */
    public const CARDS_STAMP = [
        'stamp'          => 'text',
        'stamp-icon'     => 'icon',
        'stamp-color'    => 'color',
        'stamp-shape'    => 'enum:rect,round,circle,ellipse',
        'stamp-rotate'   => 'num|random',
        'stamp-offset-x' => 'num',
        'stamp-offset-y' => 'num',
        'stamp-stay'     => 'ms',
        'stamp-size'     => 'len',
    ];

    /** ui-table：逐列自動顯示 */
    public const TABLE_REVEAL = [
        'auto-reveal-interval' => 'ms',
    ];

    /** ui-col：輪播 */
    public const TABLE_CAROUSEL = [
        'carousel-interval'   => 'ms',
        'progress-bar'        => 'bool',
        'progress-bar-color'  => 'color',
        'progress-bar-color1' => 'color',
        'progress-bar-color2' => 'color',
        'item-number'         => 'enum?:outline,fill,count',
    ];

    /** ui-col：icons-list 滑入動畫（僅 ui-row-enhance） */
    public const TABLE_ICONS_LIST = [
        'icons-list'          => 'list',
        'icons-list-interval' => 'ms',
    ];

    /** ui-col：注意力動畫的預設值 */
    public const TABLE_FLASH = [
        'flash-width'  => 'pxnum:1:20',
        'flash-speed'  => 'dur:200:20000',
        'flash-loops'  => 'int:1:20',
        'flash-length' => 'num:0.05:0.9',
    ];

    /** <ui-flash> 閃電按鈕 */
    public const FLASH_BUTTON = [
        'target'      => 'id',
        'flash-width' => 'pxnum:1:20',
        'flash-speed' => 'dur:200:20000',
        'flash-loops' => 'int:1:20',
        'color'       => 'color',
        'size'        => 'size',
    ];

    /* ══ 特效標籤的屬性 ══ */

    private const FX_COMMON = [
        'name'     => 'text',
        'target'   => 'ref',
        'text'     => 'text',
        'nth'      => 'int+',
        'start'    => 'enum:after,with',
        'delay'    => 'ms',
        'speed'    => 'ms',
        'stay'     => 'ms|forever',
        'fade-out' => 'ms',
    ];

    private const FX_OFFSET = ['offset-x' => 'num', 'offset-y' => 'num'];

    /** ui-post 的 mark-fx */
    public const MARK_POST = self::FX_COMMON + [
        'kind'         => 'enum:box,strike,wavy,cross,arrow,color,highlight,underline,double,circle,bracket',
        'color'        => 'color',
        'text-color'   => 'color',
        'line-style'   => 'enum:solid,dashed,dotted',
        'thickness'    => 'num:0',
        'rough'        => 'num:0:1',
        'seed'         => 'int',
        'padding'      => 'num:0',
        'radius'       => 'num:0',
        'to'           => 'text',
        'to-nth'       => 'int+',
        'to-target'    => 'ref',
        'direction'    => 'enum:left,right,top,bottom',
        'arrow-length' => 'num:0',
        'side'         => 'enum:top,bottom',
        'bend'         => 'num',
        'head'         => 'num:0',
    ];

    /** ui-cards 背面、內容區裡的 mark-fx（包住要標記的文字） */
    public const MARK_CARDS = [
        'kind'         => 'enum:highlight,underline,strike,circle,double,wavy,cross,arrow,box,bracket',
        'color'        => 'color',
        'text-color'   => 'color',
        'thickness'    => 'num:0',
        'rough'        => 'num:0:1',
        'padding'      => 'num:0',
        'speed'        => 'ms',
        'line-style'   => 'enum:solid,dashed,dotted',
        'direction'    => 'enum:left,right,top,bottom',
        'arrow-length' => 'num:0',
        'animate'      => 'switch',
        'seed'         => 'int',
    ];

    /** ui-table 格子裡的 mark-fx（包住要標記的文字）；seed 可以是任意字串 */
    public const MARK_TABLE = [
        'kind'         => 'enum:highlight,underline,strike,circle,double,wavy,cross,arrow,box,bracket',
        'color'        => 'color',
        'text-color'   => 'color',
        'thickness'    => 'num:0',
        'rough'        => 'num:0:1',
        'padding'      => 'num:0',
        'speed'        => 'ms',
        'line-style'   => 'enum:solid,dashed,dotted',
        'direction'    => 'enum:left,right,top,bottom',
        'arrow-length' => 'num:0',
        'animate'      => 'switch',
        'seed'         => 'text',
    ];

    /** ui-post 的 stamp-fx（內文是章上的字，用 | 分行） */
    public const STAMP = self::FX_COMMON + self::FX_OFFSET + [
        'color'          => 'color',
        'icon'           => 'icon',
        'icon-position'  => 'enum:left,right,top,bottom',
        'icon-size'      => 'num:0',
        'icon-gap'       => 'len',
        'size'           => 'len',
        'shape'          => 'enum:rect,round,circle,ellipse',
        'border-width'   => 'num:0',
        'inner-border'   => 'enum:single,double,none',
        'direction'      => 'enum:horizontal,vertical',
        'letter-spacing' => 'len',
        'padding'        => 'len',
        'font-family'    => 'text',
        'rotate'         => 'num|random',
        'rotate-range'   => 'num:0',
        'anchor'         => 'enum:center,top,bottom,left,right,top-left,top-right,bottom-left,bottom-right',
        'ink'            => 'num:0:1',
        'edge'           => 'num:0:1',
        'bleed'          => 'num:0:1',
        'pressure'       => 'enum:left,right,top,bottom,even,random',
        'seed'           => 'int',
        'drop-scale'     => 'num:1',
        'bounce'         => 'num:0',
        'shake'          => 'num:0',
    ];

    /** ui-post 的 note-fx（內文是評語，可含 HTML） */
    public const NOTE = self::FX_COMMON + self::FX_OFFSET + [
        'position'     => 'enum:auto,top,bottom,left,right',
        'color'        => 'color',
        'bg-color'     => 'color',
        'border-color' => 'color',
        'font-size'    => 'len',
        'max-width'    => 'len',
        'pointer'      => 'switch',
    ];

    /** ui-post 的 remove-fx */
    public const REMOVE = [
        'name'     => 'text',
        'target'   => 'ref',
        'text'     => 'text',
        'nth'      => 'int+',
        'effect'   => 'enum:stamp,note,mark',
        'speed'    => 'ms',
        'fade-out' => 'ms',
        'start'    => 'enum:after,with',
        'delay'    => 'ms',
    ];

    /** ui-post 的 swap-fx */
    public const SWAP = [
        'to'        => 'text',
        'mode'      => 'enum:strike,replace,retype',
        'del-color' => 'color',
        'ins-color' => 'color',
        'speed'     => 'ms',
        'target'    => 'ref',
        'text'      => 'text',
        'nth'       => 'int+',
        'start'     => 'enum:after,with',
        'delay'     => 'ms',
    ];

    /* ══ 節奏預設組（ui-post） ══ */

    public const PRESETS = [
        /* 與元件預設相同 */
        'normal' => ['delay' => 600, 'item-delay' => 700, 'typing' => 1100, 'surge-delay' => 700, 'surge' => 3500, 'end-delay' => 900],
        /* 課堂快速帶過 */
        'quick'  => ['delay' => 300, 'item-delay' => 350, 'typing' => 600, 'surge-delay' => 300, 'surge' => 2000, 'end-delay' => 500],
        /* 慢慢看 */
        'slow'   => ['delay' => 900, 'item-delay' => 1200, 'typing' => 1600, 'surge-delay' => 1000, 'surge' => 5000, 'end-delay' => 1300],
        /* 螢幕錄影：按 ▶ 才開始，新內容自動捲進畫面並在下方留白 */
        'record' => ['autoplay' => false, 'auto-scroll' => true, 'scroll-space' => 60,
                     'delay' => 800, 'item-delay' => 900, 'typing' => 1300, 'surge-delay' => 900, 'surge' => 3800, 'end-delay' => 1100],
    ];

    /** 取得節奏預設組，可再用 $override 覆寫部分值 */
    public static function preset(string $name, array $override = []): array
    {
        if (!isset(self::PRESETS[$name])) {
            throw new InvalidArgumentException(sprintf('沒有「%s」這個節奏預設組，可用：%s', $name, implode('、', array_keys(self::PRESETS))));
        }
        return array_merge(self::PRESETS[$name], $override);
    }

    /* ══ 特效標籤 ══ */

    /** ui-post：<mark-fx> 文字標記 */
    public static function mark(array $attrs = []): UiFx
    {
        return new UiFx('mark-fx', 'post', self::MARK_POST, $attrs);
    }

    /** ui-cards：<mark-fx> 包住文字，在背面或內容區出現時畫標記 */
    public static function cardMark(string $html, array $attrs = []): UiFx
    {
        return new UiFx('mark-fx', 'cards', self::MARK_CARDS, $attrs, $html);
    }

    /** ui-table：<mark-fx> 包住格子裡的文字，文字出現在畫面上時畫標記 */
    public static function tableMark(string $html, array $attrs = []): UiFx
    {
        return new UiFx('mark-fx', 'table', self::MARK_TABLE, $attrs, $html);
    }

    /** ui-post：<stamp-fx> 蓋章；$lines 可給陣列，自動用 | 分行 */
    public static function stamp($lines, array $attrs = []): UiFx
    {
        $text = is_array($lines) ? implode('|', $lines) : (string) $lines;
        return new UiFx('stamp-fx', 'post', self::STAMP, $attrs, UiElement::esc($text));
    }

    /** ui-post：<note-fx> 評語，$html 可含標籤 */
    public static function note(string $html, array $attrs = []): UiFx
    {
        return new UiFx('note-fx', 'post', self::NOTE, $attrs, $html);
    }

    /** ui-post：<remove-fx> 移除先前的效果 */
    public static function remove(array $attrs = []): UiFx
    {
        return new UiFx('remove-fx', 'post', self::REMOVE, $attrs);
    }

    /** ui-post：<swap-fx> 改寫文字 */
    public static function swap(string $to, array $attrs = []): UiFx
    {
        return new UiFx('swap-fx', 'post', self::SWAP, ['to' => $to] + $attrs);
    }
}

/** 特效標籤：由 UiMotion 建立，屬性表依標籤不同 */
final class UiFx extends UiElement
{
    private array $fxSpec;

    public function __construct(string $tag, string $component, array $spec, array $attrs = [], ?string $html = null)
    {
        $this->tag = $tag;
        $this->component = $component;
        $this->fxSpec = $spec;
        parent::__construct($attrs, $html);
    }

    protected function spec(): array
    {
        return $this->fxSpec;
    }

    protected function validate(): void
    {
        if ($this->tag === 'swap-fx' && !$this->has('to')) {
            throw new InvalidArgumentException('<swap-fx> 必須寫 to。');
        }
    }
}
