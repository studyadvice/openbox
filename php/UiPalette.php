<?php
/**
 * UiPalette：色票類別。
 *
 * 檢查顏色屬性的值，並依元件支援的色名轉換。各元件的色名清單略有不同
 * （ui-cards 用 base，ui-post 用 background，ui-table 沒有底色名稱），元件不認得的色名會自動換成色碼。
 */

namespace StudyAdvice\Ui;

use InvalidArgumentException;

final class UiPalette
{
    /** 色票：名稱 => 色碼 */
    public const COLORS = [
        'background'     => '#0C0D0C',
        'bg-alternative' => '#2D2D2D',
        'shell'          => '#C6C7BD',
        'vanilla'        => '#DBEDD8',
        'yellow'         => '#E3D322',
        'pink'           => '#FF91D7',
        'red'            => '#EF6661',
        'green'          => '#71CD76',
        'blue'           => '#5DBAE8',
        'brave'          => '#4F8BFF',
        'violet'         => '#B484E8',
        'gray'           => '#86877F',
        'key'            => '#51DBCF',
        'calm'           => '#A3C4BC',
        'quiet'          => '#8EA4DE',
        'sage'           => '#96AE76',
        'playful'        => '#FFA987',
        'urgent'         => '#FF2E63',
        'energetic'      => '#B6FF00',
        'dreamy'         => '#C394CD',
        'salmon'         => '#FFC88A',
    ];

    /** 別名：寫別名時視為同一個顏色 */
    public const ALIASES = [
        'base' => 'background',
        'bg'   => 'background',
    ];

    /** 各元件 JS 認得的色名；不在清單裡的色名會換成色碼輸出 */
    public const COMPONENT_NAMES = [
        'cards' => ['base', 'shell', 'vanilla', 'yellow', 'brave', 'pink', 'red', 'green', 'blue', 'violet',
                    'gray', 'key', 'calm', 'quiet', 'sage', 'playful', 'urgent', 'energetic', 'dreamy', 'salmon', 'bg-alternative'],
        'post'  => ['background', 'bg-alternative', 'shell', 'vanilla', 'yellow', 'pink', 'red', 'green', 'blue',
                    'brave', 'violet', 'gray', 'key', 'calm', 'quiet', 'sage', 'playful', 'urgent', 'energetic', 'dreamy', 'salmon'],
        'table' => ['shell', 'vanilla', 'yellow', 'brave', 'pink', 'red', 'green', 'blue', 'violet', 'gray',
                    'key', 'calm', 'quiet', 'sage', 'playful', 'urgent', 'energetic', 'dreamy', 'salmon', 'bg-alternative'],
    ];

    /** 依底色自動選字色時，這些色名用淺色字 */
    private const LIGHT_TEXT = ['background', 'bg-alternative', 'gray', 'brave'];

    /** 色票名稱清單 */
    public static function names(): array
    {
        return array_keys(self::COLORS);
    }

    /** 把別名換成正式名稱；不是色名時回傳 null */
    public static function canonical(string $name): ?string
    {
        $k = strtolower(trim($name));
        if (isset(self::ALIASES[$k])) $k = self::ALIASES[$k];
        return isset(self::COLORS[$k]) ? $k : null;
    }

    public static function has(string $name): bool
    {
        return self::canonical($name) !== null;
    }

    /** 色名轉色碼；不是色名時原樣回傳 */
    public static function hex(string $value): string
    {
        $k = self::canonical($value);
        return $k === null ? trim($value) : self::COLORS[$k];
    }

    /** 是否為可接受的顏色：色名、#RGB、#RRGGBB、#RRGGBBAA、rgb()、hsl()、var() */
    public static function isValid(string $value): bool
    {
        $v = trim($value);
        if ($v === '') return false;
        if (self::has($v)) return true;
        if (preg_match('/^#([0-9a-f]{3}|[0-9a-f]{6}|[0-9a-f]{8})$/i', $v)) return true;
        return (bool) preg_match('/^(rgb|rgba|hsl|hsla|var)\(.+\)$/i', $v);
    }

    /**
     * 轉成元件能用的值。
     * $component 為 'cards'、'post' 或 'table'；$namesOnly 為 true 時只接受色名（例如 ui-cards 的 panel-color）。
     */
    public static function normalize(string $value, string $component, string $attr = '', bool $namesOnly = false): string
    {
        $v = trim($value);
        if (!self::isValid($v)) {
            throw new InvalidArgumentException(sprintf('%s 的值「%s」不是色票名稱或色碼。可用色名：%s',
                $attr ?: '顏色', $value, implode('、', self::names())));
        }
        $k = self::canonical($v);
        if ($k === null) {
            if ($namesOnly) throw new InvalidArgumentException(sprintf('%s 只接受色票名稱，不接受「%s」', $attr, $value));
            return $v;
        }
        $accepted = self::COMPONENT_NAMES[$component] ?? [];
        if (in_array($k, $accepted, true)) return $k;
        /* 元件用別名認得：例如 ui-cards 的 base */
        foreach (self::ALIASES as $alias => $target) {
            if ($target === $k && in_array($alias, $accepted, true)) return $alias;
        }
        if ($namesOnly) throw new InvalidArgumentException(sprintf('%s 不支援色名「%s」', $attr, $value));
        return self::COLORS[$k];
    }

    /** 依底色選擇深色或淺色字，回傳色碼 */
    public static function contrastText(string $background): string
    {
        $k = self::canonical($background);
        if ($k !== null) return in_array($k, self::LIGHT_TEXT, true) ? self::COLORS['vanilla'] : self::COLORS['background'];
        if (!preg_match('/^#([0-9a-f]{6})$/i', trim($background), $m)) return self::COLORS['background'];
        [$r, $g, $b] = array_map(fn($h) => hexdec($h) / 255, str_split($m[1], 2));
        return (0.2126 * $r + 0.7152 * $g + 0.0722 * $b) < 0.5 ? self::COLORS['vanilla'] : self::COLORS['background'];
    }

    /** 輸出 CSS 變數，例如 :root{--c-key:#51DBCF;...} */
    public static function cssVars(string $selector = ':root', string $prefix = '--c-'): string
    {
        $lines = [];
        foreach (self::COLORS as $name => $hex) $lines[] = $prefix . $name . ':' . $hex . ';';
        return $selector . '{' . implode('', $lines) . '}';
    }
}
