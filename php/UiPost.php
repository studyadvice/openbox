<?php
/**
 * UiPost：產生 <ui-post> 標籤，屬性對齊 post/ui-post.js 與 post/ui-post-beyond.js。
 *
 *   $post = new UiPost(['author' => 'IELTS Examiner', 'badge' => 'Part 1'], 'How often do you exercise?');
 *   $post->item(['author' => 'Ben', 'likes' => 1280, 'best' => true], 'I go jogging every day.')
 *        ->fx(UiMotion::mark(['text' => 'jogging']));
 *   echo $post;
 *
 * 頁面仍要載入 post/ui-post.js 才會渲染。
 */

namespace StudyAdvice\Ui;

use InvalidArgumentException;

final class UiPost extends UiElement
{
    protected string $tag = 'ui-post';
    protected string $component = 'post';

    protected function spec(): array
    {
        return [
            /* 貼文本身 */
            'author'        => 'text',
            'time'          => 'text',
            'avatar'        => 'text',
            'avatar-color'  => 'color',
            'badge'         => 'text',
            'brand'         => 'text',
            'likes'         => 'int',
            'shares'        => 'int',
            'share'         => 'switch',
            'share-label'   => 'text',
            'share-color'   => 'color',
            'sort'          => 'switch',
            'low-style'     => 'enum:dim,fold,keep',
            'count-format'  => 'enum:short,full',
            /* 版面 */
            'width'         => 'len',
            'min-height'    => 'len',
            'font-size'     => 'len',
            'theme'         => 'color',
            'border-color'  => 'color',
            'border-width'  => 'len',
            'divider-color' => 'color',
            'compact'       => 'switch',
            'head-style'    => 'enum:linkedin',
            'headline'      => 'text',
            'follow'          => 'switch',
            'follow-label'    => 'text',
            'following-label' => 'text',
            'follow-color'    => 'color',
            'grip'             => 'switch',
            'grip-label'       => 'text',
            'grip-color'       => 'color',
            'grip-hover-color' => 'color',
            'profile-target'   => 'id',
            'profile-width'    => 'len',
            /* 顏色 */
            'bg-color'       => 'color',
            'bubble-color'   => 'color',
            'text-color'     => 'color',
            'heart-color'    => 'color',
            'best-color'     => 'color',
            'examiner-color' => 'color',
            'btn-color'      => 'color',
            /* 控制列與介面文字 */
            'controls'       => 'switch',
            'continue-label' => 'text',
            'best-label'     => 'text',
            'examiner-label' => 'text',
            'fold-label'     => 'text',
            'typing-label'   => 'text',
            'comment-label'  => 'text',
            'like-label'     => 'text',
            /* 首字放大與講評標籤 */
            'drop-cap'       => 'switch',
            'drop-cap-color' => 'color',
            'tag-icons'      => 'switch',
            /* live 模式 */
            'mode'           => 'enum:live',
            /* ui-post-beyond.js：板主頭像光暈，true 或顏色 */
            'avatar-glow'    => 'glow',
        ] + UiMotion::POST_PLAYBACK;
    }

    /** avatar-glow 可寫 true（用頭像底色）或顏色 */
    public function set(string $name, $value): static
    {
        if (strtolower($name) === 'avatar-glow') return $this->setGlow($value);
        return parent::set($name, $value);
    }

    private function setGlow($value): static
    {
        if ($value === null || $value === false) { unset($this->attrs['avatar-glow']); return $this; }
        $this->attrs['avatar-glow'] = $value === true ? null : UiPalette::normalize((string) $value, 'post', '<' . $this->tag . '> 的 avatar-glow');
        return $this;
    }

    /** 新增一則留言並回傳它，方便接著加特效 */
    public function item(array $attrs = [], $content = null): PostItem
    {
        $it = new PostItem($attrs, $content);
        $this->children[] = $it;
        return $it;
    }

    /** 套用節奏預設組：normal、quick、slow、record */
    public function preset(string $name, array $override = []): static
    {
        return $this->setMany(UiMotion::preset($name, $override));
    }

    protected function validate(): void
    {
        if ($this->get('mode') === 'live') {
            foreach ($this->children as $c) {
                if ($c instanceof PostItem && ($c->has('badge-target') || $c->has('badge-content') || $c->has('badge-title'))) {
                    throw new InvalidArgumentException('mode="live" 不支援可點擊的自訂徽章（badge-target、badge-content、badge-title）。');
                }
            }
        }
    }
}

final class PostItem extends UiElement
{
    protected string $tag = 'post-item';
    protected string $component = 'post';

    protected function spec(): array
    {
        return [
            'author'       => 'text',
            'avatar'       => 'text',
            'avatar-color' => 'color',
            'time'         => 'text',
            'likes'        => 'int',
            'start-likes'  => 'int',
            'shares'       => 'int',
            'start-shares' => 'int',
            'best'         => 'bool',
            'low'          => 'enum?:dim,fold,keep',
            'examiner'     => 'bool',
            'role-label'   => 'text',
            'after'        => 'switch',
            'reply'        => 'switch',
            'tags'         => 'tags::',
            'width'        => 'len',
            'max-width'    => 'len',
            'bg-color'     => 'color',
            'border-color' => 'color',
            'border-width' => 'len',
            'border-style' => 'enum:solid,dashed,dotted,double,groove,ridge,none',
            'badge'          => 'text',
            'badge-color'    => 'color',
            'badge-target'   => 'ref',
            'badge-content'  => 'text',
            'badge-title'    => 'text',
            'badge-popover-*' => 'text',
            'drop-cap'       => 'switch',
            'drop-cap-color' => 'color',
            'tag-icons'      => 'switch',
            'liked'          => 'bool',
            'grip'           => 'switch',
            'electric'           => 'switch',
            'electric-color'     => 'color',
            'electric-hot-color' => 'color',
            'pause'          => 'pause',
            'continue-label' => 'text',
            'avatar-glow'    => 'glow',
        ] + UiMotion::POST_ITEM_TIMING;
    }

    public function set(string $name, $value): static
    {
        $k = strtolower($name);
        if ($k === 'avatar-glow') {
            if ($value === null || $value === false) { unset($this->attrs[$k]); return $this; }
            $this->attrs[$k] = $value === true ? null : UiPalette::normalize((string) $value, 'post', '<post-item> 的 avatar-glow');
            return $this;
        }
        /* badge-target 寫純 id 時，元件會自動補 #，這裡保留原樣 */
        return parent::set($name, $value);
    }

    /** 加入特效標籤（mark-fx、stamp-fx、note-fx、remove-fx、swap-fx），依加入順序執行 */
    public function fx(UiFx ...$effects): static
    {
        foreach ($effects as $e) {
            if (!in_array($e->tagName(), ['mark-fx', 'stamp-fx', 'note-fx', 'remove-fx', 'swap-fx'], true)) {
                throw new InvalidArgumentException('<post-item> 不能放 <' . $e->tagName() . '>。');
            }
            if ($e->tagName() === 'mark-fx' && $e->forComponent() !== 'post') {
                throw new InvalidArgumentException('<post-item> 的 mark-fx 請用 UiMotion::mark()，UiMotion::cardMark() 是給 ui-cards 用的。');
            }
            $this->children[] = $e;
        }
        return $this;
    }

    protected function validate(): void
    {
        if ($this->has('role-label') && !$this->has('examiner')) {
            throw new InvalidArgumentException('<post-item> 的 role-label 只對 examiner 留言有效。');
        }
    }
}
