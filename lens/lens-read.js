(function () {
  'use strict';

  /* <template frame="…">：內容包進 <ui-frame>，外框由 ui-frame.js 繪製；沒載入 ui-frame.js 時只提示一次 */
  function uifWrap(src, content) {
    if (!src || !src.hasAttribute || !src.hasAttribute('frame')) return content;
    var f = document.createElement('ui-frame');
    for (var i = 0; i < src.attributes.length; i++) {
      var at = src.attributes[i];
      if (at.name === 'frame' || at.name.indexOf('frame-') === 0) f.setAttribute(at.name, at.value);
    }
    if (content) f.appendChild(content);
    if (!uifWrap.warned) {
      uifWrap.warned = true;
      setTimeout(function () {
        if (!customElements.get('ui-frame')) console.warn('<template frame> 需要載入 ui-frame.js 才會顯示外框。');
      }, 0);
    }
    return f;
  }
  function uifWrapHTML(src, html) {
    if (!src || !src.hasAttribute || !src.hasAttribute('frame')) return html;
    var f = uifWrap(src, null);
    f.innerHTML = html;
    return f.outerHTML;
  }
  if (customElements.get('lens-read')) return;

  var PALETTE = {
    background: '#0C0D0C', base: '#0C0D0C', 'bg-alternative': '#2D2D2D',
    shell: '#C6C7BD', vanilla: '#DBEDD8', yellow: '#E3D322', pink: '#FF91D7',
    red: '#EF6661', green: '#71CD76', blue: '#5DBAE8', brave: '#4F8BFF',
    violet: '#B484E8', gray: '#86877F', key: '#51DBCF', calm: '#A3C4BC',
    quiet: '#8EA4DE', sage: '#96AE76', playful: '#FFA987', urgent: '#FF2E63',
    energetic: '#B6FF00', dreamy: '#C394CD', salmon: '#FFC88A'
  };
  function color(v, d) { v = (v || '').trim(); return v ? (PALETTE[v.toLowerCase()] || v) : d; }
  function num(v, d) { var n = parseFloat(v); return isFinite(n) ? n : d; }
  function border(v, d) {
    v = (v || '').trim();
    if (!v) return d;
    if (v === 'none' || v === '0') return 'none';
    return v.split(/\s+/).map(function (t) {
      if (/^-?\d+(\.\d+)?$/.test(t)) return t + 'px';
      return PALETTE[t.toLowerCase()] || t;
    }).join(' ');
  }

  var CSS = [
    'lens-read{display:block;position:relative;font-size:1.25rem;color:var(--lr-text);line-height:var(--lr-lh);}',
    'lens-read .lr-box{position:relative;}',
    'lens-read.lr-open .lr-box{touch-action:none;}',
    'lens-read .lr-base{position:relative;}',
    'lens-read .lr-base > :last-child,lens-read .lr-layer > :last-child{margin-bottom:0;}',
    'lens-read .lr-base > :first-child,lens-read .lr-layer > :first-child{margin-top:0;}',
    'lens-read[trigger="click"] .lr-box,lens-read:not([trigger]) .lr-box{cursor:zoom-in;}',
    'lens-read.lr-open .lr-box{cursor:crosshair;}',

    /* 標註字：主文中只留提示記號 */
    'lens-read lens-word,.lr-full lens-word{position:relative;display:inline;}',
    'lens-read .lr-base lens-word{text-decoration:var(--lr-cue);text-decoration-color:var(--lr-cue-color);text-underline-offset:6px;text-decoration-thickness:2px;}',
    'lens-read .lr-ann,.lr-full .lr-ann{position:absolute;left:50%;transform:translateX(-50%);white-space:nowrap;font-size:0.6em;line-height:1.2;font-weight:700;pointer-events:none;}',
    'lens-read .lr-below,.lr-full .lr-below{top:calc(100% + 1px);color:var(--lr-below);}',
    'lens-read .lr-above,.lr-full .lr-above{bottom:calc(100% + 1px);color:var(--lr-above);}',
    'lens-read .lr-ann b,lens-read .lr-ann strong,.lr-full .lr-ann b,.lr-full .lr-ann strong{font-weight:900;}',
    'lens-read .lr-base .lr-ann{visibility:hidden;}',
    'lens-read:not(.lr-show-above) .lr-above,lens-read:not(.lr-show-below) .lr-below,.lr-full:not(.lr-show-above) .lr-above,.lr-full:not(.lr-show-below) .lr-below{display:none;}',

    /* extra-info：鏡片下方（或上方）的說明框，不放大 */
    'lens-read .lr-extra{position:absolute;left:0;top:0;z-index:2;box-sizing:border-box;width:max-content;max-width:var(--lr-extra-w);' +
      'padding:10px 14px;border:var(--lr-extra-border);border-radius:8px;background:var(--lr-extra-bg);color:var(--lr-extra-text);' +
      'font-size:0.95rem;line-height:1.6;pointer-events:none;}',
    'lens-read .lr-extra > :first-child{margin-top:0;}',
    'lens-read .lr-extra > :last-child{margin-bottom:0;}',
    'lens-read .lr-extra ul,lens-read .lr-extra ol{padding-left:20px;}',

    /* 鏡內圖層：同一份內容，放大並顯示標註 */
    'lens-read .lr-layer{position:absolute;left:calc(var(--lr-pad) * -1);top:calc(var(--lr-pad) * -1);width:calc(100% + var(--lr-pad) * 2);height:calc(100% + var(--lr-pad) * 2);padding:var(--lr-pad);box-sizing:border-box;background:var(--lr-bg);color:var(--lr-lens-text);' +
      'pointer-events:none;-webkit-user-select:none;user-select:none;visibility:hidden;will-change:clip-path,transform;}',
    'lens-read .lr-layer lens-word{color:var(--lr-word);font-weight:700;}',

    /* 鏡框與關閉鈕 */
    'lens-read .lr-ring{position:absolute;left:0;top:0;box-sizing:border-box;border:var(--lr-border);border-radius:50%;pointer-events:auto;cursor:grab;visibility:hidden;}',
    'lens-read .lr-close,lens-read .lr-expand{position:absolute;width:32px;height:32px;border-radius:50%;border:2px solid var(--lr-ring-color);background:var(--lr-page);' +
      'color:var(--lr-ring-color);font-size:1.1rem;line-height:1;padding:0;cursor:pointer;pointer-events:auto;display:flex;align-items:center;justify-content:center;}',
    'lens-read .lr-close:focus-visible,lens-read .lr-expand:focus-visible{outline:2px solid var(--lr-ring-color);outline-offset:2px;}',
    'lens-read .lr-expand svg,.lr-full .lr-full-close svg{width:16px;height:16px;display:block;}',
    'lens-read[full-button="off"] .lr-expand,lens-read[full="off"] .lr-expand{display:none;}',
    'lens-read[close-button="off"] .lr-close{display:none;}',
    /* pin：固定位置，關閉鈕一律顯示（否則無法關閉） */
    'lens-read.lr-pinned.lr-open .lr-box,lens-read.lr-pinned .lr-ring{cursor:default;}',
    'lens-read.lr-pinned[close-button="off"] .lr-close{display:flex;}',

    /* 鏡片全螢幕：放在 body 底下，上方保留一條原網頁 */
    '.lr-full{position:fixed;left:0;right:0;bottom:0;top:var(--lr-full-gap);z-index:1080;overflow:hidden;box-sizing:border-box;background:var(--lr-full-bg);' +
      'border-top:var(--lr-border);border-radius:12px 12px 0 0;color:var(--lr-lens-text);touch-action:none;cursor:grab;-webkit-user-select:none;user-select:none;}',
    '.lr-full.lr-dragging{cursor:grabbing;}',
    '.lr-full .lr-full-stage{position:absolute;left:0;top:0;transform-origin:0 0;pointer-events:none;will-change:transform;}',
    '.lr-full .lr-full-stage > :first-child{margin-top:0;}',
    '.lr-full .lr-full-stage > :last-child{margin-bottom:0;}',
    '.lr-full lens-word{color:var(--lr-word);font-weight:700;}',
    '.lr-full .lr-full-close{position:absolute;top:12px;right:16px;width:36px;height:36px;border-radius:50%;border:2px solid var(--lr-ring-color);background:var(--lr-page);' +
      'color:var(--lr-ring-color);padding:0;cursor:pointer;display:flex;align-items:center;justify-content:center;z-index:2;}',
    '.lr-full .lr-full-close:focus-visible{outline:2px solid var(--lr-ring-color);outline-offset:2px;}',
    '.lr-full .lr-full-extra{position:absolute;left:50%;bottom:28px;transform:translateX(-50%);z-index:1;box-sizing:border-box;width:max-content;max-width:calc(100% - 56px);' +
      'padding:12px 18px;border:var(--lr-extra-border);border-radius:8px;background:var(--lr-extra-bg);color:var(--lr-extra-text);font-size:1.15rem;line-height:1.6;pointer-events:none;}',
    '.lr-full .lr-full-extra > :first-child{margin-top:0;}',
    '.lr-full .lr-full-extra > :last-child{margin-bottom:0;}',
    '.lr-full .lr-full-extra ul,.lr-full .lr-full-extra ol{padding-left:20px;}',

    /* lens-img：放大圖片；lens-spot：圖上的標註點 */
    'lens-img{display:block;position:relative;line-height:0;max-width:100%;}',
    'lens-img > img.lr-img{display:block;width:100%;height:auto;-webkit-user-drag:none;-webkit-user-select:none;user-select:none;}',
    /* --lr-k：標註點在畫面上的大小倍數；鏡內與全螢幕會抵銷放大倍率，點與標註不會跟著圖片變得巨大 */
    'lens-spot{position:absolute;width:0;height:0;line-height:1.2;--lr-k:1;--lr-dh:1;}',
    'lens-spot.lr-has-label{--lr-dh:1.8;}',
    'lens-read .lr-layer lens-spot,.lr-full .lr-full-stage lens-spot{--lr-k:calc(1.3 / var(--lr-z, 1));}',
    'lens-spot .lr-dot{position:absolute;left:0;top:0;transform:translate(-50%,-50%);box-sizing:border-box;' +
      'width:calc(var(--lr-dot) * var(--lr-k));height:calc(var(--lr-dot) * var(--lr-k));border-radius:50%;background:var(--lr-spot);' +
      'border:calc(2px * var(--lr-k)) solid var(--lr-page);display:flex;align-items:center;justify-content:center;' +
      'font-size:calc(var(--lr-dot) * 1.05 * var(--lr-k));font-weight:800;line-height:1;color:var(--lr-page);white-space:nowrap;pointer-events:none;}',
    'lens-spot .lr-dot.lr-dot-label{width:auto;min-width:calc(var(--lr-dot) * 1.8 * var(--lr-k));height:calc(var(--lr-dot) * 1.8 * var(--lr-k));' +
      'padding:0 calc(5px * var(--lr-k));border-radius:calc(var(--lr-dot) * 0.9 * var(--lr-k));}',
    'lens-img[cue="ring"] lens-spot .lr-dot{background:transparent;border:calc(3px * var(--lr-k)) solid var(--lr-spot);}',
    'lens-img[cue="ring"] lens-spot .lr-dot.lr-dot-label{color:var(--lr-spot);}',
    'lens-read .lr-base lens-img[cue="none"] .lr-dot{visibility:hidden;}',
    'lens-read lens-spot .lr-ann,.lr-full lens-spot .lr-ann{font-size:calc(0.75rem * var(--lr-k));background:var(--lr-bg);padding:0.15em 0.45em;border-radius:0.35em;}',
    'lens-read lens-spot .lr-below,.lr-full lens-spot .lr-below{top:calc((var(--lr-dot) * var(--lr-dh) / 2 + 5px) * var(--lr-k));}',
    'lens-read lens-spot .lr-above,.lr-full lens-spot .lr-above{bottom:calc((var(--lr-dot) * var(--lr-dh) / 2 + 5px) * var(--lr-k));}'
  ].join('\n');

  var ICON_EXPAND = '<svg viewBox="0 0 16 16" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M2 6V2h4M10 2h4v4M14 10v4h-4M6 14H2v-4"/></svg>';
  var ICON_SHRINK = '<svg viewBox="0 0 16 16" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M6 2v4H2M14 6h-4V2M10 14v-4h4M2 10h4v4"/></svg>';
  function lerp(a, b, k) { return a + (b - a) * k; }

  /* 快捷鍵：單鍵、ctrl+f13、ctrl+alt+y+f6，用 | 寫多組，off 停用 */
  var MODS = { ctrl: 'ctrl', control: 'ctrl', shift: 'shift', alt: 'alt', option: 'alt', meta: 'meta', cmd: 'meta', command: 'meta', win: 'meta' };
  var ALIAS = { esc: 'escape', del: 'delete', space: ' ', spacebar: ' ', 'return': 'enter', left: 'arrowleft', right: 'arrowright', up: 'arrowup', down: 'arrowdown' };
  function parseKeys(spec) {
    var s = String(spec == null ? '' : spec).trim();
    if (!s || s.toLowerCase() === 'off') return [];
    return s.split('|').map(function (b) {
      var m = { ctrl: false, shift: false, alt: false, meta: false }, keys = [];
      b.trim().split('+').map(function (t) { return t.trim().toLowerCase(); }).filter(Boolean).forEach(function (t) {
        if (MODS[t]) m[MODS[t]] = true; else keys.push(ALIAS[t] || t);
      });
      return keys.length ? { m: m, keys: keys } : null;
    }).filter(Boolean);
  }
  /* 同一個按鍵可能有兩種名稱：e.key（受 Shift 影響）與 e.code 換算的名稱 */
  function keyNames(e) {
    var n = [String(e.key || '').toLowerCase()], c = e.code || '';
    var x = /^Key([A-Z])$/.exec(c) || /^Digit(\d)$/.exec(c) || /^Numpad(\d)$/.exec(c);
    if (x) n.push(x[1].toLowerCase()); else if (/^F\d+$/.test(c)) n.push(c.toLowerCase());
    return n;
  }
  var HELD = {}, heldReady = false;
  function trackHeld() {
    if (heldReady) return;
    heldReady = true;
    document.addEventListener('keydown', function (e) { keyNames(e).forEach(function (k) { HELD[k] = true; }); }, true);
    document.addEventListener('keyup', function (e) { keyNames(e).forEach(function (k) { delete HELD[k]; }); }, true);
    window.addEventListener('blur', function () { HELD = {}; });
  }
  function matchKeys(binds, e) {
    var names = keyNames(e);
    return binds.some(function (b) {
      var loose = !b.m.shift && b.keys.length === 1 && /^[^a-z0-9]$/.test(b.keys[0]);
      if (b.m.ctrl !== e.ctrlKey || b.m.alt !== e.altKey || b.m.meta !== e.metaKey || (!loose && b.m.shift !== e.shiftKey)) return false;
      return b.keys.some(function (k) { return names.indexOf(k) >= 0; }) &&
        b.keys.every(function (k) { return names.indexOf(k) >= 0 || HELD[k]; });
    });
  }
  function ease(k) { return k < 0.5 ? 2 * k * k : 1 - Math.pow(-2 * k + 2, 2) / 2; }

  function injectCss() {
    if (document.getElementById('lens-read-style')) return;
    var s = document.createElement('style');
    s.id = 'lens-read-style';
    s.textContent = CSS;
    (document.head || document.documentElement).appendChild(s);
  }

  customElements.define('lens-word', class extends HTMLElement {});
  customElements.define('lens-img', class extends HTMLElement {});
  customElements.define('lens-spot', class extends HTMLElement {});

  /* 位置：純數字或 % 視為百分比，px 照用 */
  function spotPos(v) {
    v = String(v == null ? '' : v).trim();
    if (/^-?\d*\.?\d+$/.test(v)) return v + '%';
    if (/^-?\d*\.?\d+(%|px)$/.test(v)) return v;
    return null;
  }

  /* 把 <lens-img> 換成圖片加標註點；高解析度的 zoom-src 等開鏡時才載入 */
  function buildImg(im) {
    if (im._lrBuilt) return;
    im._lrBuilt = true;
    var src = (im.getAttribute('src') || '').trim();
    if (!src) console.warn('[lens-read] <lens-img> 需要 src。');
    var img = document.createElement('img');
    img.className = 'lr-img';
    img.src = src;
    img.alt = im.getAttribute('alt') || '';
    img.draggable = false;
    img.decoding = 'async';
    var hi = (im.getAttribute('zoom-src') || '').trim();
    if (hi) img.setAttribute('data-lr-hi', hi);
    im.insertBefore(img, im.firstChild);
    var w = (im.getAttribute('width') || '').trim();
    if (w) im.style.width = /^\d*\.?\d+$/.test(w) ? w + 'px' : w;
    var sc = (im.getAttribute('spot-color') || '').trim();
    if (sc) im.style.setProperty('--lr-spot', color(sc, ''));
    var ds = num(im.getAttribute('spot-size'), NaN);
    if (isFinite(ds)) im.style.setProperty('--lr-dot', Math.max(6, ds) + 'px');
    Array.prototype.forEach.call(im.querySelectorAll('lens-spot'), function (sp, i) {
      var x = spotPos(sp.getAttribute('x')), y = spotPos(sp.getAttribute('y'));
      if (x == null || y == null) console.warn('[lens-read] 第 ' + (i + 1) + ' 個 <lens-spot> 的 x、y 要寫數字（百分比）或 px，已放在圖片左上角。');
      sp.style.left = x || '0%';
      sp.style.top = y || '0%';
      var c = (sp.getAttribute('color') || '').trim();
      if (c) sp.style.setProperty('--lr-spot', color(c, ''));
      var dot = document.createElement('span');
      dot.className = 'lr-dot';
      var label = (sp.getAttribute('label') || '').trim();
      if (label) { dot.className += ' lr-dot-label'; dot.textContent = label; sp.classList.add('lr-has-label'); }
      sp.insertBefore(dot, sp.firstChild);
    });
  }

  /* 圖層裡的圖片換成高解析度版本：先在背景載入，載好才換，避免閃白 */
  function useHiRes(root) {
    Array.prototype.forEach.call(root.querySelectorAll('img[data-lr-hi]'), function (img) {
      var hi = img.getAttribute('data-lr-hi');
      img.removeAttribute('data-lr-hi');
      var pre = new Image();
      pre.onload = function () { img.src = hi; };
      pre.onerror = function () { console.warn('[lens-read] zoom-src 載入失敗：' + hi + '，改用原圖。'); };
      pre.src = hi;
    });
  }

  /* 讀取標註內容（HTML 字串）：<name>-template 優先，其次是屬性 name，再來是舊屬性 alias；空白回傳空字串 */
  function readHtml(w, name, alias, tplAttr) {
    var id = (w.getAttribute(tplAttr || name + '-template') || '').replace(/^#/, '').trim();
    if (id) {
      var t = document.getElementById(id);
      if (t && t.tagName === 'TEMPLATE') return uifWrapHTML(t, t.innerHTML.trim());
      console.warn('[lens-read] 找不到 <template id="' + id + '">，改用屬性內容。');
    }
    var v = w.getAttribute(name);
    if ((v == null || !v.trim()) && alias) v = w.getAttribute(alias);
    return (v || '').trim();
  }

  var ATTRS = ['radius', 'zoom', 'lens-bg', 'lens-text', 'lens-border', 'word-color', 'note-color', 'zh-color',
               'above-color', 'below-color', 'extra-text', 'extra-bg', 'extra-border', 'extra-width', 'extra-position',
               'text-color', 'page-bg', 'line-gap', 'cue', 'cue-color', 'trigger', 'show', 'close-on-tap', 'close-button', 'pin',
               'full', 'full-zoom', 'full-gap', 'full-bg', 'full-key', 'full-button'];

  class LensRead extends HTMLElement {
    static get observedAttributes() { return ATTRS; }

    constructor() {
      super();
      this._pos = { x: 0, y: 0 };
      this._r = 0;
      this._isOpen = false;
      this._raf = 0;
      this._drag = null;
      this._onKey = this._onKey.bind(this);
      this._full = null;
      this._onResize = this._onResize.bind(this);
    }

    connectedCallback() {
      injectCss();
      if (!this._built) this._build();
      this._apply();
      trackHeld();
      document.addEventListener('keydown', this._onKey);
    }
    disconnectedCallback() { document.removeEventListener('keydown', this._onKey); cancelAnimationFrame(this._raf); this._dropFull(); }
    attributeChangedCallback() { if (this._built) { this._apply(); this._render(); } }

    _build() {
      this._built = true;
      var self = this;
      Array.prototype.forEach.call(this.querySelectorAll('lens-img'), buildImg);
      /* 在每個 lens-word 與 lens-spot 裡加上標註 */
      Array.prototype.forEach.call(this.querySelectorAll('lens-word, lens-spot'), function (w) {
        if (w.querySelector(':scope > .lr-ann')) return;
        var above = readHtml(w, 'above', 'zh'), below = readHtml(w, 'below', 'note');
        w._lrExtra = readHtml(w, 'extra-info', null, 'extra-template');
        if (above) { var a = document.createElement('span'); a.className = 'lr-ann lr-above'; a.innerHTML = above; w.appendChild(a); }
        if (below) { var b = document.createElement('span'); b.className = 'lr-ann lr-below'; b.innerHTML = below; w.appendChild(b); }
      });
      var box = document.createElement('div'); box.className = 'lr-box';
      var base = document.createElement('div'); base.className = 'lr-base';
      while (this.firstChild) base.appendChild(this.firstChild);
      var layer = base.cloneNode(true);
      layer.className = 'lr-layer';
      layer.setAttribute('aria-hidden', 'true');
      Array.prototype.forEach.call(layer.querySelectorAll('[id]'), function (n) { n.removeAttribute('id'); });
      var ring = document.createElement('div'); ring.className = 'lr-ring';
      var close = document.createElement('button');
      close.type = 'button'; close.className = 'lr-close'; close.setAttribute('aria-label', '關閉放大鏡'); close.textContent = '×';
      ring.appendChild(close);
      var expand = document.createElement('button');
      expand.type = 'button'; expand.className = 'lr-expand'; expand.setAttribute('aria-label', '鏡片全螢幕'); expand.title = '鏡片全螢幕';
      expand.innerHTML = ICON_EXPAND;
      ring.appendChild(expand);
      var extra = document.createElement('div'); extra.className = 'lr-extra'; extra.hidden = true;
      box.appendChild(base); box.appendChild(layer); box.appendChild(ring); box.appendChild(extra);
      this.appendChild(box);
      this._box = box; this._layer = layer; this._ring = ring; this._closeBtn = close; this._expandBtn = expand; this._extra = extra;
      this._words = Array.prototype.slice.call(base.querySelectorAll('lens-word, lens-spot'));
      this._imgs = Array.prototype.slice.call(base.querySelectorAll('lens-img'));

      close.addEventListener('click', function (e) { e.stopPropagation(); self.close(); });
      close.addEventListener('pointerdown', function (e) { e.stopPropagation(); });
      expand.addEventListener('click', function (e) { e.stopPropagation(); self.expand(); });
      expand.addEventListener('pointerdown', function (e) { e.stopPropagation(); });
      box.addEventListener('pointerdown', this._down.bind(this));
      box.addEventListener('pointermove', this._move.bind(this));
      box.addEventListener('pointerup', this._up.bind(this));
      box.addEventListener('pointercancel', this._up.bind(this));
      box.addEventListener('pointerleave', function (e) {
        if (!self.pinned && !self._full && self._trigger() === 'hover' && e.pointerType === 'mouse') self.close();
      });
    }

    _trigger() { var t = (this.getAttribute('trigger') || 'click').trim().toLowerCase(); return t === 'hover' ? 'hover' : 'click'; }
    get radius() { return Math.max(30, num(this.getAttribute('radius'), 100)); }
    /* pin 或 pin="on" 為固定；pin="off" 或未設定為可移動 */
    get pinned() { var v = this.getAttribute('pin'); return v != null && v.trim().toLowerCase() !== 'off' && v.trim().toLowerCase() !== 'false'; }
    get zoom() { return Math.min(4, Math.max(1, num(this.getAttribute('zoom'), 1.4))); }

    /* 鏡心落在有 zoom 的 lens-img 上時，改用圖片的倍率（1 到 8） */
    _zoomAt(x, y) {
      var imgs = this._imgs || [];
      if (!imgs.length) return this.zoom;
      var br = this._box.getBoundingClientRect();
      for (var i = 0; i < imgs.length; i++) {
        var im = imgs[i];
        if (!im.hasAttribute('zoom')) continue;
        var r = im.getBoundingClientRect(), lx = r.left - br.left, ly = r.top - br.top;
        if (x >= lx && x <= lx + r.width && y >= ly && y <= ly + r.height) return Math.min(8, Math.max(1, num(im.getAttribute('zoom'), this.zoom)));
      }
      return this.zoom;
    }
    get curZoom() { return this._zNow || this.zoom; }

    _apply() {
      var s = this.style, a = this.getAttribute.bind(this);
      var ringColor = color(a('word-color'), '#E3D322');
      s.setProperty('--lr-text', color(a('text-color'), '#C6C7BD'));
      s.setProperty('--lr-page', color(a('page-bg'), '#0C0D0C'));
      s.setProperty('--lr-bg', color(a('lens-bg'), '#2D2D2D'));
      s.setProperty('--lr-lens-text', color(a('lens-text'), '#DBEDD8'));
      s.setProperty('--lr-word', ringColor);
      s.setProperty('--lr-spot', ringColor);
      s.setProperty('--lr-dot', '12px');
      s.setProperty('--lr-below', color(a('below-color') || a('note-color'), '#51DBCF'));
      s.setProperty('--lr-above', color(a('above-color') || a('zh-color'), '#FF91D7'));
      s.setProperty('--lr-extra-text', color(a('extra-text'), '#DBEDD8'));
      s.setProperty('--lr-extra-bg', color(a('extra-bg'), '#0C0D0C'));
      s.setProperty('--lr-extra-w', Math.max(160, num(a('extra-width'), 320)) + 'px');
      /* show：above below extra 任意組合，空白分隔；舊值 zh、note、both 仍可用 */
      var show = (a('show') || 'all').trim().toLowerCase().split(/[\s,]+/), self = this;
      var on = { above: false, below: false, extra: false };
      show.forEach(function (t) {
        if (t === 'all' || t === 'both') { on.above = on.below = on.extra = true; }
        else if (t === 'zh' || t === 'above') on.above = true;
        else if (t === 'note' || t === 'below') on.below = true;
        else if (t === 'extra' || t === 'extra-info') on.extra = true;
      });
      ['above', 'below', 'extra'].forEach(function (k) { self.classList.toggle('lr-show-' + k, on[k]); });
      this.classList.toggle('lr-pinned', this.pinned);
      this._showExtra = on.extra;
      s.setProperty('--lr-border', border(a('lens-border'), '3px solid #51DBCF'));
      var bm = (s.getPropertyValue('--lr-border') || '').match(/#[0-9a-f]{3,8}|[a-z]+\([^)]*\)/i);
      s.setProperty('--lr-ring-color', bm ? bm[0] : ringColor);
      s.setProperty('--lr-extra-border', border(a('extra-border'), '2px solid ' + (bm ? bm[0] : ringColor)));
      s.setProperty('--lr-lh', String(num(a('line-gap'), 2.6)));
      s.setProperty('--lr-pad', this.radius + 'px');
      var cue = (a('cue') || 'dotted').trim().toLowerCase();
      s.setProperty('--lr-cue', cue === 'none' ? 'none' : 'underline ' + (cue === 'solid' || cue === 'dashed' || cue === 'wavy' ? cue : 'dotted'));
      s.setProperty('--lr-cue-color', color(a('cue-color'), '#86877F'));
      s.setProperty('--lr-full-gap', Math.max(0, num(a('full-gap'), 88)) + 'px');
      s.setProperty('--lr-full-bg', color(a('full-bg'), color(a('lens-bg'), '#2D2D2D')));
      if (this._full) this._syncFullVars();
    }

    /* ---- 指標事件：點擊開鏡、拖曳移動、點鏡面關閉 ---- */
    _local(e) {
      var r = this._box.getBoundingClientRect();
      return { x: e.clientX - r.left, y: e.clientY - r.top };
    }
    _inside(p) { var dx = p.x - this._pos.x, dy = p.y - this._pos.y; return Math.sqrt(dx * dx + dy * dy) <= this.radius; }

    _down(e) {
      if (e.button !== 0) return;
      if (this.pinned) {
        /* 固定模式：已開鏡時一律不動，只有 × 能關閉；未開鏡時點擊開鏡 */
        if (!this._isOpen) { var q0 = this._local(e); this.open(q0.x, q0.y); }
        e.preventDefault();
        return;
      }
      if (this._trigger() === 'hover' && e.pointerType === 'mouse') return;
      var p = this._local(e);
      if (this._isOpen && this._inside(p)) {
        this._drag = { id: e.pointerId, sx: p.x, sy: p.y, dx: p.x - this._pos.x, dy: p.y - this._pos.y, moved: false };
        try { this._box.setPointerCapture(e.pointerId); } catch (err) {}
      } else {
        this.open(p.x, p.y);
      }
      e.preventDefault();
    }
    _move(e) {
      if (this.pinned) return;
      if (this._trigger() === 'hover' && e.pointerType === 'mouse' && !this._drag) {
        var q = this._local(e);
        if (!this._isOpen) this.open(q.x, q.y, true); else this._setPos(q.x, q.y);
        return;
      }
      var d = this._drag;
      if (!d || d.id !== e.pointerId) return;
      var p = this._local(e);
      if (!d.moved && Math.abs(p.x - d.sx) + Math.abs(p.y - d.sy) > 5) d.moved = true;
      if (d.moved) { cancelAnimationFrame(this._raf); this._setPos(p.x - d.dx, p.y - d.dy); }
    }
    _up(e) {
      var d = this._drag;
      if (!d || d.id !== e.pointerId) return;
      this._drag = null;
      if (d.moved) this._emit('lens-read:move');
      else if ((this.getAttribute('close-on-tap') || 'on').trim().toLowerCase() !== 'off') this.close();
    }
    _onKey(e) {
      if (this._full) {
        if (e.key === 'Escape') { this.collapse(); return; }
      } else if (e.key === 'Escape' && this._isOpen && !this.pinned) { this.close(); return; }
      if (!this._isOpen || !this._fullAllowed() || e.isComposing || e.repeat) return;
      var t = e.target;
      if (t && (t.isContentEditable || /^(INPUT|TEXTAREA|SELECT)$/.test(t.tagName))) return;
      var spec = this.hasAttribute('full-key') ? this.getAttribute('full-key') : 'ctrl+f13';
      if (!matchKeys(parseKeys(spec), e)) return;
      e.preventDefault();
      if (this._full) this.collapse(); else this.expand();
    }

    _clamp(x, y) {
      var w = this._box.clientWidth, h = this._box.clientHeight;
      return { x: Math.max(0, Math.min(w, x)), y: Math.max(0, Math.min(h, y)) };
    }
    _setPos(x, y) { this._pos = this._clamp(x, y); this._render(); }

    /* ---- 公開方法 ---- */
    open(x, y, instant) {
      var self = this, to = this._clamp(x, y), R = this.radius;
      var from = { x: this._pos.x, y: this._pos.y }, r0 = this._r;
      var moving = this._isOpen;
      if (!moving) { from = to; r0 = 0; this._zNow = this._zoomAt(to.x, to.y); }
      if (!this._hiDone) { this._hiDone = true; useHiRes(this._layer); }
      this._isOpen = true;
      this.classList.add('lr-open');
      cancelAnimationFrame(this._raf);
      if (instant) { this._pos = to; this._r = R; this._render(); this._emit('lens-read:open'); return; }
      var t0 = performance.now(), dur = moving ? 260 : 200;
      function tick(now) {
        var k = Math.min(1, (now - t0) / dur), e = 1 - Math.pow(1 - k, 3);
        self._pos = { x: from.x + (to.x - from.x) * e, y: from.y + (to.y - from.y) * e };
        self._r = r0 + (R - r0) * e;
        self._render();
        if (k < 1) self._raf = requestAnimationFrame(tick);
      }
      this._raf = requestAnimationFrame(tick);
      this._emit(moving ? 'lens-read:move' : 'lens-read:open');
    }

    close() {
      if (!this._isOpen) return;
      this._dropFull();
      var self = this, r0 = this._r, t0 = performance.now();
      this._isOpen = false;
      this._drag = null;
      this.classList.remove('lr-open');
      cancelAnimationFrame(this._raf);
      function tick(now) {
        var k = Math.min(1, (now - t0) / 160);
        self._r = r0 * (1 - k);
        self._render();
        if (k < 1) self._raf = requestAnimationFrame(tick);
      }
      this._raf = requestAnimationFrame(tick);
      this._emit('lens-read:close');
    }

    _render() {
      if (!this._layer) return;
      var x = this._pos.x, y = this._pos.y, r = this._r, P = this.radius;
      var target = this._zoomAt(x, y);
      if (this._zNow == null) this._zNow = target;
      this._zTarget = target;
      if (Math.abs(target - this._zNow) > 0.002 && !this._zraf) {
        var self = this;
        this._zraf = requestAnimationFrame(function () {
          self._zraf = 0;
          self._zNow += (self._zTarget - self._zNow) * 0.22;
          if (Math.abs(self._zTarget - self._zNow) <= 0.002) self._zNow = self._zTarget;
          self._render();
        });
      }
      var z = this._zNow;
      var vis = r > 0.5 ? 'visible' : 'hidden';
      this._layer.style.visibility = vis;
      /* 圖層向外延伸 P（= radius），座標要加回 P */
      this._layer.style.clipPath = 'circle(' + (r / z).toFixed(2) + 'px at ' + (x + P).toFixed(1) + 'px ' + (y + P).toFixed(1) + 'px)';
      this._layer.style.transformOrigin = (x + P).toFixed(1) + 'px ' + (y + P).toFixed(1) + 'px';
      this._layer.style.transform = 'scale(' + z + ')';
      this._layer.style.setProperty('--lr-z', z.toFixed(3));
      var ring = this._ring;
      ring.style.visibility = vis;
      ring.style.width = ring.style.height = (2 * r).toFixed(1) + 'px';
      ring.style.transform = 'translate(' + (x - r).toFixed(1) + 'px,' + (y - r).toFixed(1) + 'px)';
      /* 關閉鈕放在鏡框右上 45 度 */
      var c = r * 0.7071;
      this._closeBtn.style.left = (r + c - 16).toFixed(1) + 'px';
      this._closeBtn.style.top = (r - c - 16).toFixed(1) + 'px';
      this._closeBtn.style.visibility = r > this.radius * 0.6 ? 'visible' : 'hidden';
      this._expandBtn.style.left = (r - c - 16).toFixed(1) + 'px';
      this._expandBtn.style.top = (r - c - 16).toFixed(1) + 'px';
      this._expandBtn.style.visibility = r > this.radius * 0.6 ? 'visible' : 'hidden';
      this._renderExtra(x, y, r);
    }

    /* 找出鏡心附近的標註字，顯示它的 extra-info */
    _renderExtra(x, y, r) {
      var box = this._extra;
      if (!this._showExtra || !this._isOpen || r < this.radius * 0.6) { box.hidden = true; this._extraWord = null; return; }
      var br = this._box.getBoundingClientRect(), reach = this.radius / this.curZoom, best = null, bestD = Infinity;
      this._words.forEach(function (w) {
        if (!w._lrExtra) return;
        Array.prototype.forEach.call(w.getClientRects(), function (rc) {
          var dx = Math.max(rc.left - br.left - x, 0, x - (rc.right - br.left));
          var dy = Math.max(rc.top - br.top - y, 0, y - (rc.bottom - br.top));
          var d = Math.sqrt(dx * dx + dy * dy);
          if (d < bestD) { bestD = d; best = w; }
        });
      });
      if (!best || bestD > reach * 0.8) { box.hidden = true; this._extraWord = null; return; }
      if (best !== this._extraWord) { this._extraWord = best; box.innerHTML = best._lrExtra; }
      box.hidden = false;
      var above = (this.getAttribute('extra-position') || 'below').trim().toLowerCase() === 'above';
      var bw = box.offsetWidth, bh = box.offsetHeight, W = this._box.clientWidth;
      var left = Math.max(0, Math.min(W - bw, x - bw / 2));
      var top = above ? y - r - 12 - bh : y + r + 12;
      box.style.transform = 'translate(' + left.toFixed(1) + 'px,' + top.toFixed(1) + 'px)';
    }

    /* ---- 鏡片全螢幕 ---- */
    _fullAllowed() { return (this.getAttribute('full') || '').trim().toLowerCase() !== 'off'; }
    get fullZoom() { return Math.min(6, Math.max(1, num(this.getAttribute('full-zoom'), 2.5))); }
    get isFull() { return !!this._full; }

    _syncFullVars() {
      var o = this._full && this._full.el;
      if (!o) return;
      for (var i = 0; i < this.style.length; i++) {
        var n = this.style[i];
        if (n.indexOf('--lr-') === 0) o.style.setProperty(n, this.style.getPropertyValue(n));
      }
      var cs = getComputedStyle(this);
      ['fontFamily', 'fontSize', 'lineHeight', 'letterSpacing', 'wordSpacing'].forEach(function (k) { o.style[k] = cs[k]; });
      ['above', 'below', 'extra'].forEach(function (k) { o.classList.toggle('lr-show-' + k, this.classList.contains('lr-show-' + k)); }, this);
    }

    /* 放大到全螢幕：從目前的鏡片展開，鏡心移到畫面中央 */
    expand() {
      if (this._full || !this._fullAllowed() || !this._built) return;
      var self = this;
      if (!this._isOpen) { var br0 = this._box.getBoundingClientRect(); this.open(br0.width / 2, Math.min(br0.height / 2, 120), true); }
      cancelAnimationFrame(this._raf);
      this._r = this.radius; this._render();

      var o = document.createElement('div'); o.className = 'lr-full';
      o.setAttribute('role', 'dialog'); o.setAttribute('aria-label', '放大鏡全螢幕');
      var stage = this._box.querySelector('.lr-base').cloneNode(true);
      stage.className = 'lr-full-stage';
      stage.setAttribute('aria-hidden', 'true');
      Array.prototype.forEach.call(stage.querySelectorAll('[id]'), function (n) { n.removeAttribute('id'); });
      useHiRes(stage);
      var btn = document.createElement('button');
      btn.type = 'button'; btn.className = 'lr-full-close'; btn.setAttribute('aria-label', '縮回鏡片'); btn.title = '縮回鏡片';
      btn.innerHTML = ICON_SHRINK;
      var extra = document.createElement('div'); extra.className = 'lr-full-extra'; extra.hidden = true;
      o.appendChild(stage); o.appendChild(extra); o.appendChild(btn);
      document.body.appendChild(o);
      var z0 = this.curZoom;
      this._full = { el: o, stage: stage, extra: extra, fx: this._pos.x, fy: this._pos.y, k: 0, drag: null, word: null, z0: z0, z1: Math.max(this.fullZoom, z0) };
      this._syncFullVars();

      btn.addEventListener('pointerdown', function (e) { e.stopPropagation(); });
      btn.addEventListener('click', function (e) { e.stopPropagation(); self.collapse(); });
      o.addEventListener('pointerdown', function (e) {
        if (e.button !== 0 || !self._full) return;
        self._full.drag = { id: e.pointerId, x: e.clientX, y: e.clientY };
        o.classList.add('lr-dragging');
        try { o.setPointerCapture(e.pointerId); } catch (err) {}
        e.preventDefault();
      });
      o.addEventListener('pointermove', function (e) {
        var F = self._full, d = F && F.drag;
        if (!d || d.id !== e.pointerId) return;
        var s = self._fullScale();
        self._panFull((d.x - e.clientX) / s, (d.y - e.clientY) / s);
        d.x = e.clientX; d.y = e.clientY;
      });
      var end = function (e) {
        var F = self._full;
        if (!F || !F.drag || F.drag.id !== e.pointerId) return;
        F.drag = null; o.classList.remove('lr-dragging');
        self._emitFull('lens-read:move');
      };
      o.addEventListener('pointerup', end);
      o.addEventListener('pointercancel', end);
      o.addEventListener('wheel', function (e) {
        if (!self._full) return;
        e.preventDefault();
        var s = self._fullScale();
        self._panFull(e.deltaX / s, e.deltaY / s);
      }, { passive: false });
      window.addEventListener('resize', this._onResize);

      this._animFull(0, 1, 388, function () { btn.focus({ preventScroll: true }); });
      this._emitFull('lens-read:expand');
    }

    /* 縮回鏡片：鏡片停在全螢幕最後看的位置 */
    collapse() {
      var F = this._full;
      if (!F || F.closing) return;
      F.closing = true;
      var self = this;
      this._pos = this._clamp(F.fx, F.fy);
      /* 要回去的位置不在畫面內時，先把網頁捲過去 */
      var br = this._box.getBoundingClientRect(), vy = br.top + this._pos.y, R = this.radius;
      var gap = num(this.getAttribute('full-gap'), 88);
      if (vy < gap + R || vy > window.innerHeight - R) window.scrollBy(0, vy - window.innerHeight / 2);
      this._render();
      this._animFull(F.k, 0, 288, function () { self._dropFull(); self._emit('lens-read:collapse'); });
    }

    _dropFull() {
      var F = this._full;
      if (!F) return;
      cancelAnimationFrame(F.raf);
      if (F.el.parentNode) F.el.parentNode.removeChild(F.el);
      window.removeEventListener('resize', this._onResize);
      this._full = null;
    }

    _onResize() { if (this._full) this._renderFull(); }

    _animFull(from, to, dur, done) {
      var F = this._full, self = this, t0 = performance.now();
      cancelAnimationFrame(F.raf);
      var tick = function (now) {
        if (self._full !== F) return;
        var k = Math.min(1, (now - t0) / dur);
        F.k = lerp(from, to, ease(k));
        self._renderFull();
        if (k < 1) F.raf = requestAnimationFrame(tick); else if (done) done();
      };
      F.raf = requestAnimationFrame(tick);
    }

    /* 全螢幕倍率從開鏡時的倍率過渡到 full-zoom；圖片倍率較高時沿用圖片倍率 */
    _fullScale() {
      var F = this._full;
      return F ? lerp(F.z0, F.z1, F.k) : this.fullZoom;
    }

    _panFull(dx, dy) {
      var F = this._full;
      if (!F || F.closing) return;
      var p = this._clamp(F.fx + dx, F.fy + dy);
      F.fx = p.x; F.fy = p.y;
      this._renderFull();
    }

    _renderFull() {
      var F = this._full;
      if (!F) return;
      var o = F.el, W = o.clientWidth, H = o.clientHeight, top = o.getBoundingClientRect().top;
      var br = this._box.getBoundingClientRect(), k = F.k, s = this._fullScale();
      F.stage.style.width = this._box.clientWidth + 'px';
      /* 起點：鏡心在網頁上的位置；終點：畫面中央 */
      var ax = lerp(br.left + F.fx, W / 2, k), ay = lerp(br.top + F.fy - top, H / 2, k);
      F.stage.style.transform = 'translate(' + (ax - F.fx * s).toFixed(1) + 'px,' + (ay - F.fy * s).toFixed(1) + 'px) scale(' + s.toFixed(3) + ')';
      F.stage.style.setProperty('--lr-z', s.toFixed(3));
      var rad = lerp(this.radius, Math.sqrt(W * W + H * H), k);
      o.style.clipPath = k >= 1 ? 'none' : 'circle(' + rad.toFixed(1) + 'px at ' + ax.toFixed(1) + 'px ' + ay.toFixed(1) + 'px)';
      this._renderFullExtra(k, s, W, H, br);
    }

    /* 全螢幕的說明框：畫面中央最靠近哪個字，就顯示哪個字的 extra-info */
    _renderFullExtra(k, s, W, H, br) {
      var F = this._full, box = F.extra;
      if (!this._showExtra || k < 0.88) { box.hidden = true; F.word = null; return; }
      var x = F.fx, y = F.fy, reach = Math.min(W, H) / 2 / s, best = null, bestD = Infinity;
      this._words.forEach(function (w) {
        if (!w._lrExtra) return;
        Array.prototype.forEach.call(w.getClientRects(), function (rc) {
          var dx = Math.max(rc.left - br.left - x, 0, x - (rc.right - br.left));
          var dy = Math.max(rc.top - br.top - y, 0, y - (rc.bottom - br.top));
          var d = Math.sqrt(dx * dx + dy * dy);
          if (d < bestD) { bestD = d; best = w; }
        });
      });
      if (!best || bestD > reach * 0.5) { box.hidden = true; F.word = null; return; }
      if (best !== F.word) { F.word = best; box.innerHTML = best._lrExtra; }
      box.hidden = false;
    }

    _emitFull(name) {
      var F = this._full;
      this.dispatchEvent(new CustomEvent(name, { bubbles: true, detail: { x: F ? F.fx : this._pos.x, y: F ? F.fy : this._pos.y } }));
    }

    _emit(name) {
      this.dispatchEvent(new CustomEvent(name, { bubbles: true, detail: { x: this._pos.x, y: this._pos.y } }));
    }
  }

  customElements.define('lens-read', LensRead);
  window.LensRead = LensRead;
})();
