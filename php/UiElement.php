<?php
/**
 * UiElement：所有標籤類別的共同基底。
 *
 * 負責屬性檢查、跳脫與輸出。每個子類別用 spec() 列出它接受的屬性與型別，
 * 寫了不存在的屬性或不合法的值會丟出 InvalidArgumentException，避免拼錯字卻沒發現。
 *
 * 型別寫法：
 *   text        任何文字，可為空字串
 *   int / int+  整數；int+ 為 1 以上；int:最小:最大 會檢查範圍
 *   pxnum:a:b   數字或 px，例如 3、3px，檢查範圍
 *   dur:a:b     毫秒數，也接受 1.6s、1600ms，檢查範圍
 *   size        數字（px）或 px、rem、em
 *   css         任何非空的 CSS 值，例如 1px solid、12px 16px
 *   ratio       欄寬比例：'1:2:1' 或 [1, 2, 1]
 *   span        跨欄數（1 以上）或 all
 *   canhide     true、false 或欄位編號
 *   num         數字；num:最小:最大 會檢查範圍
 *   ms          0 以上的整數（毫秒）
 *   px          0 以上的數字，輸出純數字
 *   len         數字或 CSS 長度（1.2rem、640px、50%）
 *   color       色票名稱或色碼；color-name 只接受色名；color|none 另外接受 none
 *   bool        true 輸出屬性名稱，false 不輸出
 *   switch      true 輸出屬性名稱，false 輸出 ="false"
 *   enum:a,b    只接受列出的值
 *   enum?:a,b   列出的值，或 true（只寫屬性名稱）、false（不輸出）
 *   pause       true、false 或提示文字
 *   id          元素 id，自動去掉開頭的 #
 *   ref         id 或 CSS 選擇器，原樣輸出
 *   icon        Bootstrap Icons 名稱；icons 為逗號分隔或陣列
 *   list        陣列以逗號連接
 *   tags:|      標籤陣列：['口說', 'Part 2' => 'pink']，用 | 連接顏色（ui-cards）
 *   tags::      同上，用 : 連接顏色（ui-post）
 *   themes      內容區主題關鍵字，空白分隔或陣列
 *   cols        panel-columns：'8,3' 或 [8, 3]
 *   deck        flip-deck：2 以上整數、all 或 false
 *   num|random  數字或 random
 *   ms|forever  毫秒或 forever
 */

namespace StudyAdvice\Ui;

use InvalidArgumentException;

abstract class UiElement
{
    /** 標籤名稱 */
    protected string $tag = '';
    /** 色票轉換的對象：cards 或 post */
    protected string $component = 'post';
    /** 已設定的屬性：名稱 => 輸出值（null 表示只輸出名稱） */
    protected array $attrs = [];
    /** 子內容：字串（HTML）或 UiElement */
    protected array $children = [];

    /** 名稱 => 型別；鍵名結尾為 * 表示前綴，例如 badge-popover-* */
    abstract protected function spec(): array;

    /** 一律可用的屬性 */
    private const GLOBAL_ATTRS = ['id' => 'text', 'class' => 'text', 'style' => 'text', 'hidden' => 'bool'];

    public function __construct(array $attrs = [], $content = null)
    {
        $this->setMany($attrs);
        if ($content !== null) $this->append($content);
    }

    /* ── 屬性 ── */

    /** 設定一個屬性；值為 null 時移除 */
    public function set(string $name, $value): static
    {
        $name = strtolower(trim($name));
        if ($value === null) { unset($this->attrs[$name]); return $this; }
        $type = $this->typeOf($name);
        if ($type === null) {
            throw new InvalidArgumentException(sprintf('<%s> 沒有「%s」這個屬性。', $this->tag, $name));
        }
        $out = self::normalize($type, $value, $name, $this->component, $this->tag);
        if ($out === false) unset($this->attrs[$name]);
        else $this->attrs[$name] = $out;
        return $this;
    }

    public function setMany(array $attrs): static
    {
        foreach ($attrs as $k => $v) $this->set(self::kebab((string) $k), $v);
        return $this;
    }

    public function get(string $name)
    {
        return $this->attrs[strtolower($name)] ?? null;
    }

    public function has(string $name): bool
    {
        return array_key_exists(strtolower($name), $this->attrs);
    }

    /** 方法鏈：->panelTitle('x') 等於 ->set('panel-title', 'x')；不給參數時等於 true */
    public function __call(string $method, array $args)
    {
        return $this->set(self::kebab($method), $args ? $args[0] : true);
    }

    public function tagName(): string
    {
        return $this->tag;
    }

    /** 色票轉換的對象：cards 或 post */
    public function forComponent(): string
    {
        return $this->component;
    }

    /** 這個標籤接受的屬性名稱與型別 */
    public function attributes(): array
    {
        return self::GLOBAL_ATTRS + $this->spec();
    }

    private function typeOf(string $name): ?string
    {
        if (str_starts_with($name, 'data-') || str_starts_with($name, 'aria-')) return 'text';
        $all = $this->attributes();
        if (isset($all[$name])) return $all[$name];
        foreach ($all as $k => $t) {
            if (str_ends_with($k, '*') && str_starts_with($name, substr($k, 0, -1))) return $t;
        }
        return null;
    }

    /* ── 內容 ── */

    /** 加入子內容。字串視為 HTML 原樣輸出；使用者輸入請先用 UiElement::esc() */
    public function append(...$items): static
    {
        foreach ($items as $it) {
            if (is_array($it)) { $this->append(...$it); continue; }
            if ($it === null || $it === '') continue;
            if (!is_string($it) && !$it instanceof UiElement) {
                throw new InvalidArgumentException(sprintf('<%s> 的內容只能是字串或 UiElement。', $this->tag));
            }
            $this->children[] = $it;
        }
        return $this;
    }

    /** 加入純文字（自動跳脫） */
    public function text(string $s): static
    {
        $this->children[] = self::esc($s);
        return $this;
    }

    public static function esc(string $s): string
    {
        return htmlspecialchars($s, ENT_QUOTES | ENT_SUBSTITUTE, 'UTF-8');
    }

    /* ── 輸出 ── */

    /** 輸出前的檢查，子類別可覆寫 */
    protected function validate(): void {}

    public function render(): string
    {
        $this->validate();
        $html = '<' . $this->tag;
        foreach ($this->attrs as $k => $v) {
            $html .= $v === null ? ' ' . $k : ' ' . $k . '="' . self::esc((string) $v) . '"';
        }
        $html .= '>';
        foreach ($this->children as $c) $html .= $c instanceof UiElement ? $c->render() : $c;
        return $html . '</' . $this->tag . '>';
    }

    public function __toString(): string
    {
        return $this->render();
    }

    /* ── 工具 ── */

    /** panelTitle → panel-title、frameColor2 → frame-color-2、offsetX → offset-x */
    public static function kebab(string $s): string
    {
        if (str_contains($s, '-') || strtolower($s) === $s) return strtolower($s);
        $s = preg_replace('/([a-z])([A-Z0-9])/', '$1-$2', $s);
        return strtolower($s);
    }

    /** 依型別檢查與轉換；回傳 null 表示只輸出屬性名稱，false 表示不輸出 */
    public static function normalize(string $type, $value, string $name, string $component, string $tag)
    {
        $fail = function (string $why) use ($name, $value, $tag) {
            $shown = is_scalar($value) ? (is_bool($value) ? ($value ? 'true' : 'false') : (string) $value) : gettype($value);
            throw new InvalidArgumentException(sprintf('<%s> 的 %s 值「%s」不合法：%s', $tag, $name, $shown, $why));
        };
        $isNum = fn($v) => is_int($v) || is_float($v) || (is_string($v) && is_numeric(trim($v)));
        $numStr = fn($v) => (string) (0 + (is_string($v) ? trim($v) : $v));

        [$base, $arg] = array_pad(explode(':', $type, 2), 2, '');

        switch ($base) {
            case 'text':
                if (!is_scalar($value) || is_bool($value)) $fail('要寫文字');
                return (string) $value;

            case 'bool':
                if (!is_bool($value)) $fail('要寫 true 或 false');
                return $value ? null : false;

            case 'switch':
                if ($value === 'false') return 'false';
                if (!is_bool($value)) $fail('要寫 true 或 false');
                return $value ? null : 'false';

            case 'pause':
                if ($value === true) return null;
                if ($value === false) return 'false';
                if (!is_string($value)) $fail('要寫 true、false 或提示文字');
                return $value;

            case 'int':
            case 'int+':
                if (!$isNum($value) || (int) $value != $value) $fail('要寫整數');
                if ($base === 'int+' && (int) $value < 1) $fail('要大於等於 1');
                if ($arg !== '') {
                    [$min, $max] = array_pad(explode(':', $arg), 2, '');
                    if ($min !== '' && $value < (float) $min) $fail("不能小於 {$min}");
                    if ($max !== '' && $value > (float) $max) $fail("不能大於 {$max}");
                }
                return (string) (int) $value;

            case 'pxnum':
            case 'dur':
                $raw = is_string($value) ? trim($value) : $value;
                $re = $base === 'pxnum' ? '/^(\d*\.?\d+)(px)?$/' : '/^(\d*\.?\d+)(ms|s)?$/';
                if (!is_scalar($raw) || is_bool($raw) || !preg_match($re, (string) $raw, $m)) {
                    $fail($base === 'pxnum' ? '要寫數字或 px，例如 3、3px' : '要寫毫秒數，也可以寫 1.6s');
                }
                $n = (float) $m[1] * (($m[2] ?? '') === 's' ? 1000 : 1);
                [$min, $max] = array_pad(explode(':', $arg), 2, '');
                if ($min !== '' && $n < (float) $min) $fail("不能小於 {$min}");
                if ($max !== '' && $n > (float) $max) $fail("不能大於 {$max}");
                return (string) $raw;

            case 'size':
                if ($isNum($value) && $value >= 0) return $numStr($value);
                if (is_string($value) && preg_match('/^\d*\.?\d+(px|rem|em)$/', trim($value))) return trim($value);
                $fail('要寫數字（px）或 px、rem、em');

            case 'css':
                if (!is_scalar($value) || is_bool($value) || trim((string) $value) === '') $fail('要寫 CSS 值');
                return trim((string) $value);

            case 'ratio':
                $p = is_array($value) ? $value : explode(':', (string) $value);
                foreach ($p as $x) if (!$isNum($x) || $x <= 0) $fail('要寫比例，例如 1:2:1');
                return implode(':', array_map(fn($x) => trim((string) $x), $p));

            case 'span':
                if ($value === 'all') return 'all';
                if (!$isNum($value) || (int) $value < 1) $fail('要寫 1 以上的整數或 all');
                return (string) (int) $value;

            case 'canhide':
                if ($value === true || $value === 'true') return $value === true ? null : 'true';
                if ($value === false || $value === 'false') return 'false';
                if (!$isNum($value) || (int) $value < 1) $fail('要寫 true、false 或欄位編號');
                return (string) (int) $value;

            case 'num':
                if (!$isNum($value)) $fail('要寫數字');
                if ($arg !== '') {
                    [$min, $max] = array_pad(explode(':', $arg), 2, '');
                    if ($min !== '' && $value < (float) $min) $fail("不能小於 {$min}");
                    if ($max !== '' && $value > (float) $max) $fail("不能大於 {$max}");
                }
                return $numStr($value);

            case 'ms':
                if (!$isNum($value) || $value < 0) $fail('要寫 0 以上的毫秒數');
                return (string) (int) round((float) $value);

            case 'px':
                if (!$isNum($value) || $value < 0) $fail('要寫 0 以上的數字（px）');
                return $numStr($value);

            case 'len':
                if ($isNum($value)) return $numStr($value);
                if (is_string($value) && preg_match('/^-?\d*\.?\d+(px|rem|em|%|vw|vh|ch)$/', trim($value))) return trim($value);
                $fail('要寫數字或 CSS 長度，例如 1.2rem、640px');

            case 'color':
            case 'color-name':
                if (!is_string($value)) $fail('要寫色票名稱或色碼');
                return UiPalette::normalize($value, $component, "<{$tag}> 的 {$name}", $base === 'color-name');

            case 'color|none':
                if ($value === 'none') return 'none';
                if (!is_string($value)) $fail('要寫色票名稱、色碼或 none');
                return UiPalette::normalize($value, $component, "<{$tag}> 的 {$name}");

            case 'enum':
            case 'enum?':
                if ($base === 'enum?' && is_bool($value)) return $value ? null : false;
                $opts = explode(',', $arg);
                if (!is_string($value) || !in_array($value, $opts, true)) $fail('可用值：' . implode('、', $opts));
                return $value;

            case 'id':
                if (!is_string($value) || !preg_match('/^#?[A-Za-z_][\w:.-]*$/', trim($value))) $fail('要寫元素 id');
                return ltrim(trim($value), '#');

            case 'ref':
                if (!is_string($value) || trim($value) === '') $fail('要寫 id 或 CSS 選擇器');
                return trim($value);

            case 'icon':
                if (!is_string($value) || !preg_match('/^(bi-)?[a-z0-9-]+$/', trim($value))) $fail('要寫 Bootstrap Icons 名稱，例如 star-fill');
                return trim($value);

            case 'icons':
                $list = is_array($value) ? $value : explode(',', (string) $value);
                $list = array_map('trim', $list);
                foreach ($list as $i) if (!preg_match('/^(bi-)?[a-z0-9-]+$/', $i)) $fail("「{$i}」不是 Bootstrap Icons 名稱");
                return implode(',', $list);

            case 'list':
                if (is_array($value)) return implode(',', array_map('strval', $value));
                if (!is_string($value)) $fail('要寫陣列或逗號分隔文字');
                return $value;

            case 'tags':
                if (is_string($value)) return $value;
                if (!is_array($value)) $fail('要寫陣列，例如 [\'口說\', \'Part 2\' => \'pink\']');
                $sep = $arg;
                $out = [];
                foreach ($value as $k => $v) {
                    if (is_int($k)) { $out[] = (string) $v; continue; }
                    $out[] = $k . $sep . UiPalette::normalize((string) $v, $component, "<{$tag}> 的 {$name}");
                }
                return implode(',', $out);

            case 'themes':
                $allowed = ['outline', 'top-bar', 'double', 'corner', 'plain', 'tint', 'hatch', 'gold',
                            'head-line', 'head-filled', 'head-tab', 'head-chip', 'head-under',
                            'normal', 'compact', 'electric', 'pulse', 'no-fx'];
                $list = is_array($value) ? $value : preg_split('/\s+/', trim((string) $value));
                foreach ($list as $t) if (!in_array($t, $allowed, true)) $fail("「{$t}」不是內容區主題關鍵字，可用：" . implode('、', $allowed));
                return implode(' ', $list);

            case 'cols':
                $p = is_array($value) ? $value : explode(',', (string) $value);
                if (count($p) !== 2 || !$isNum($p[0]) || !$isNum($p[1])) $fail('要寫「網格,內容區」，例如 8,3');
                return trim((string) $p[0]) . ',' . trim((string) $p[1]);

            case 'deck':
                if ($value === false || $value === 'false') return 'false';
                if ($value === 'all') return 'all';
                if (!$isNum($value) || (int) $value < 2) $fail('要寫 2 以上的整數、all 或 false');
                return (string) (int) $value;

            case 'num|random':
                if ($value === 'random') return 'random';
                if (!$isNum($value)) $fail('要寫數字或 random');
                return $numStr($value);

            case 'ms|forever':
                if ($value === 'forever') return 'forever';
                if (!$isNum($value) || $value < 0) $fail('要寫毫秒數或 forever');
                return (string) (int) $value;
        }
        throw new InvalidArgumentException("未知的型別 {$type}");
    }
}
