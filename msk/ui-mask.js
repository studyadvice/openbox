(function () {
  'use strict';
  if (window.customElements && customElements.get('ui-mask')) return;

  var PALETTE = {
    background: '#0C0D0C', base: '#0C0D0C',
    shell: '#C6C7BD', vanilla: '#DBEDD8', yellow: '#E3D322', pink: '#FF91D7',
    red: '#EF6661', green: '#71CD76', blue: '#5DBAE8',
    brave: '#4F8BFF', violet: '#B484E8', gray: '#86877F', key: '#51DBCF',
    calm: '#A3C4BC', quiet: '#8EA4DE', sage: '#96AE76', playful: '#FFA987',
    urgent: '#FF2E63',
    energetic: '#B6FF00',
    dreamy: '#C394CD',
    salmon: '#FFC88A',
    'bg-alternative': '#2D2D2D'
  };

  /* 與 ui-table 的 mask-gradient 相同的六組預設漸層 */
  var GRADIENTS = {
    '1': 'linear-gradient(135deg,#0d0814 0%,#1e1040 45%,#4F8BFF 100%)',
    '2': 'linear-gradient(135deg,#041418 0%,#073540 45%,#5DBAE8 100%)',
    '3': 'linear-gradient(135deg,#1c0900 0%,#6b3000 50%,#FFA987 100%)',
    '4': 'linear-gradient(135deg,#1a060e 0%,#5e1535 50%,#FF91D7 100%)',
    '5': 'linear-gradient(135deg,#041208 0%,#083820 50%,#71CD76 100%)',
    '6': 'linear-gradient(135deg,#060c1e 0%,#162060 50%,#4F8BFF 80%,#4F8BFF 100%)'
  };

  var STYLES = ['solid', 'stripe', 'dots', 'blur', 'underline', 'gradient', 'fog'];

  /* 遮罩生效的條件：未揭曉，而且不是 hover 模式下滑鼠正停在上面 */
  var M = 'ui-mask:not([revealed]):not([data-um-hover])';

  var CSS = [
    'ui-mask{display:inline;position:relative;border-radius:var(--um-r,4px);padding:var(--um-p,0 2px);' +
      '-webkit-box-decoration-break:clone;box-decoration-break:clone;' +
      'transition:background-color .25s ease,color .25s ease,text-shadow .25s ease,text-decoration-color .25s ease}',
    'ui-mask[display="block"]{display:block}',
    'ui-mask[display="inline-block"]{display:inline-block}',
    M + '{cursor:pointer;-webkit-user-select:none;user-select:none}',
    'ui-mask[revealed][toggle]{cursor:pointer}',
    /* 遮罩期間，子元素（色名標籤、粗體等）一律跟著淡出，避免自己的顏色透出來 */
    M + ' *{color:inherit !important;background:transparent !important;text-shadow:inherit !important;border-color:transparent !important}',
    M + ' img,' + M + ' svg,' + M + ' i{visibility:hidden}',

    /* 文字依透明度淡出：opacity 1 完全看不見，0.5 剩一半 */
    M + '[data-um-style="solid"],' + M + '[data-um-style="stripe"],' + M + '[data-um-style="dots"],' + M + '[data-um-style="gradient"]{' +
      'color:color-mix(in srgb,currentColor calc((1 - var(--um-o,1)) * 100%),transparent)}',

    M + '[data-um-style="solid"]{background-color:var(--um-bg)}',
    M + '[data-um-style="stripe"]{background-image:repeating-linear-gradient(45deg,var(--um-bg) 0 6px,var(--um-bg2) 6px 12px)}',
    M + '[data-um-style="dots"]{background-color:var(--um-bg);background-image:radial-gradient(circle,var(--um-bg2) 1.6px,transparent 2px);background-size:8px 8px}',
    /* 漸層本身不透明，opacity 只控制文字被遮住的程度 */
    M + '[data-um-style="gradient"]{background-image:var(--um-grad)}',

    /* 模糊：文字改成遮罩色的模糊光暈，opacity 控制光暈濃淡 */
    M + '[data-um-style="blur"]{color:transparent;text-shadow:0 0 var(--um-blur,5px) var(--um-bg)}',

    M + '[data-um-style="underline"]{color:transparent;text-decoration:underline;text-decoration-color:var(--um-c);' +
      'text-decoration-thickness:var(--um-lw,2px);text-underline-offset:6px;text-decoration-skip-ink:none}',
    M + '[data-um-style="underline"] *{text-decoration:inherit}',

    /* 提示文字（data-um-lv 由 JS 依 display 與 label-mode 決定）：
       不換行、置中，遮罩至少撐到提示文字的寬度；空間仍不夠時以 ... 截斷，不再溢出蓋到別行 */
    M + '[data-um-lv]{min-width:min(var(--um-lmin,0px),100%);min-height:1.6em;max-width:100%;box-sizing:border-box}',
    M + '[data-um-lv]:not([display="block"]){display:inline-block;vertical-align:bottom}',
    M + '[data-um-lv]::after{' +
      'content:attr(label);position:absolute;left:0;right:0;top:50%;transform:translateY(-50%);display:block;' +
      'padding:0 8px;box-sizing:border-box;text-align:center;white-space:nowrap;overflow:hidden;text-overflow:ellipsis;' +
      'color:var(--um-lc);font-size:0.95em;font-weight:700;line-height:1.3;pointer-events:none;' +
      'text-shadow:none;text-decoration:none}',
    /* 有提示文字時，原文完全隱藏，避免與提示文字疊在一起（模糊樣式保留光暈） */
    M + '[data-um-lv]:not([data-um-style="blur"]){color:transparent !important}',
    M + '[data-um-lv][data-um-style="blur"]{text-shadow:0 0 var(--um-blur,5px) color-mix(in srgb,var(--um-bg) 45%,transparent)}',

    /* ── 霧面擦拭（mask-style="fog"）：霧畫在 canvas 上，滑鼠或手指拖曳擦掉 ── */
    'ui-mask[data-um-style="fog"]:not([display="block"]){display:inline-block;vertical-align:bottom}',
    'ui-mask[data-um-style="fog"]{min-width:min(var(--um-lmin,0px),100%);max-width:100%;box-sizing:border-box}',
    M + '[data-um-style="fog"]{cursor:crosshair}',
    'ui-mask > canvas.um-fog{display:none}',
    'ui-mask[data-um-style="fog"] > canvas.um-fog{display:block;position:absolute;left:0;top:0;width:100%;height:100%;' +
      'border-radius:inherit;touch-action:none;z-index:2;' +
      'transition:opacity var(--um-fd,700ms) ease,transform var(--um-fd,700ms) ease,filter var(--um-fd,700ms) ease}',
    'ui-mask[data-um-style="fog"][revealed] > canvas.um-fog{opacity:0 !important;transform:scale(1.06);filter:blur(8px);pointer-events:none}',
    'ui-mask[data-um-style="fog"][revealed]{animation:none}',

    /* ── 圖片遮罩（<mask-cover>）：只要 ui-mask 裡有 mask-cover 就進入這個模式 ── */
    'ui-mask[data-um-cover]{display:block;position:relative;background:none !important;' +
      'transition:min-height var(--um-cd,450ms) ease}',
    M + '[data-um-cover]{min-height:var(--um-cover-h,0px);color:transparent}',
    M + '[data-um-cover] > :not(mask-cover){visibility:hidden}',
    'ui-mask > mask-cover{display:none}',
    'ui-mask[data-um-cover] > mask-cover{display:block;position:absolute;inset:0;z-index:3;overflow:hidden;' +
      'border-radius:var(--um-r,4px);cursor:pointer;' +
      'transition:opacity var(--um-cd,450ms) ease,transform var(--um-cd,450ms) ease,clip-path var(--um-cd,450ms) ease,visibility 0s linear 0s}',
    'ui-mask[data-um-cover]:not([revealed]) > mask-cover{background:var(--um-cover-bg,#C6C7BD) !important}',
    'ui-mask[data-um-cover] > mask-cover > svg,ui-mask[data-um-cover] > mask-cover > template{display:none}',
    'ui-mask[data-um-cover] .um-cover-in{display:flex;flex-direction:column;align-items:center;gap:0px;' +
      'padding:var(--um-cover-pad,16px);box-sizing:border-box}',
    'ui-mask[data-um-cover][data-um-cover-pos="center"] > mask-cover{display:flex;flex-direction:column;justify-content:center}',
    'ui-mask[data-um-cover][data-um-cover-pos="bottom"] > mask-cover{display:flex;flex-direction:column;justify-content:flex-end}',
    'ui-mask[data-um-cover] .um-cover-img{display:block;width:var(--um-cover-w,100%);max-width:100%;height:auto;' +
      'visibility:visible !important;-webkit-user-drag:none;user-select:none}',
    'ui-mask[data-um-cover] .um-cover-band{align-self:stretch;margin:12px 0 0 0;padding:8px 12px;border-radius:6px;' +
      'text-align:center;font-weight:700;font-size:0.95rem;line-height:1.4;' +
      'background:var(--um-c) !important;color:var(--um-lc) !important}',
    'ui-mask[data-um-cover] .um-cover-band:empty{display:none}',
    /* 揭曉：圖片層依效果離場，之後不再擋點擊 */
    'ui-mask[data-um-cover][revealed] > mask-cover,ui-mask[data-um-cover][data-um-hover] > mask-cover{' +
      'pointer-events:none;visibility:hidden;' +
      'transition:opacity var(--um-cd,450ms) ease,transform var(--um-cd,450ms) ease,clip-path var(--um-cd,450ms) ease,visibility 0s linear var(--um-cd,450ms)}',
    'ui-mask[data-um-cover][data-um-cover-fx="fade"][revealed] > mask-cover,ui-mask[data-um-cover][data-um-cover-fx="fade"][data-um-hover] > mask-cover{opacity:0}',
    'ui-mask[data-um-cover][data-um-cover-fx="lift"] > mask-cover{clip-path:inset(0 0 0 0)}',
    'ui-mask[data-um-cover][data-um-cover-fx="lift"][revealed] > mask-cover,ui-mask[data-um-cover][data-um-cover-fx="lift"][data-um-hover] > mask-cover{clip-path:inset(0 0 100% 0)}',
    'ui-mask[data-um-cover][data-um-cover-fx="shrink"][revealed] > mask-cover,ui-mask[data-um-cover][data-um-cover-fx="shrink"][data-um-hover] > mask-cover{opacity:0;transform:scale(.6)}',
    'ui-mask[data-um-cover][revealed]{animation:none}',

    /* <ui-mask-group> 只負責傳遞設定，本身不影響排版 */
    'ui-mask-group{display:contents}',

    /* 揭曉的瞬間淡入 */
    'ui-mask[revealed]{animation:um-in .3s ease}',
    '@keyframes um-in{from{opacity:.35}to{opacity:1}}'
  ].join('\n');

  function injectCss() {
    if (document.getElementById('ui-mask-style')) return;
    var s = document.createElement('style');
    s.id = 'ui-mask-style';
    s.textContent = CSS;
    (document.head || document.documentElement).appendChild(s);
  }

  function color(v, def) {
    v = (v || '').trim();
    if (!v) return def;
    return PALETTE[v.toLowerCase()] || v;
  }

  function px(v, def) {
    v = (v || '').trim();
    if (!v) return def;
    return v.split(/\s+/).map(function (t) { return /^-?\d+(\.\d+)?$/.test(t) ? t + 'px' : t; }).join(' ');
  }

  /* 依遮罩顏色決定提示文字用深色或淺色 */
  function labelColor(c) {
    var m = /^#([0-9a-f]{6})$/i.exec(c);
    if (!m) return '#0C0D0C';
    var n = parseInt(m[1], 16), r = n >> 16, g = (n >> 8) & 255, b = n & 255;
    return (r * 299 + g * 587 + b * 114) / 1000 < 140 ? '#DBEDD8' : '#0C0D0C';
  }

  /* 把任何 CSS 顏色轉成 [r, g, b] */
  function rgbOf(c) {
    var ctx = UiMask._ctx || (UiMask._ctx = document.createElement('canvas').getContext('2d'));
    ctx.fillStyle = '#000000';
    ctx.fillStyle = c;
    var v = ctx.fillStyle, m = /^#([0-9a-f]{6})$/i.exec(v);
    if (m) { var n = parseInt(m[1], 16); return [n >> 16, (n >> 8) & 255, n & 255]; }
    m = /(\d+)\D+(\d+)\D+(\d+)/.exec(v);
    return m ? [+m[1], +m[2], +m[3]] : [198, 199, 189];
  }
  function mixRgb(a, b, t) {
    return '#' + a.map(function (v, i) {
      var x = Math.round(v + (b[i] - v) * t);
      return (x < 16 ? '0' : '') + x.toString(16);
    }).join('');
  }

  var ATTRS = ['color', 'opacity', 'mask-style', 'blur', 'radius', 'padding', 'label', 'label-color', 'line-width', 'gradient', 'display', 'label-mode', 'trigger', 'brush', 'reveal-at', 'fade'];

  class UiMask extends HTMLElement {
    static get observedAttributes() { return ATTRS.concat(['revealed']); }

    constructor() {
      super();
      this._onClick = this._onClick.bind(this);
      this._onEnter = this._onEnter.bind(this);
      this._onLeave = this._onLeave.bind(this);
      this._onDown = function (e) { this._downAt = [e.clientX, e.clientY]; }.bind(this);
    }

    connectedCallback() {
      injectCss();
      this._apply();
      this.addEventListener('click', this._onClick);
      this.addEventListener('mouseenter', this._onEnter);
      this.addEventListener('mouseleave', this._onLeave);
      this.addEventListener('pointerdown', this._onDown, true);
    }

    disconnectedCallback() {
      this.removeEventListener('click', this._onClick);
      this.removeEventListener('mouseenter', this._onEnter);
      this.removeEventListener('mouseleave', this._onLeave);
      this.removeEventListener('pointerdown', this._onDown, true);
      this.removeAttribute('data-um-hover');
      if (this._fogRo) { this._fogRo.disconnect(); this._fogRo = null; }
    }

    attributeChangedCallback(name, oldV, newV) {
      if (oldV === newV || !this.isConnected) return;
      if (name === 'revealed') {
        this._syncTitle();
        if (newV === null && this._isFog()) this._fogPaint(true);   /* 遮回：霧重新長回來 */
        return;
      }
      this._apply();
    }

    /* ---- public api ---- */
    get revealed() { return this.hasAttribute('revealed'); }
    set revealed(v) { if (v) this.reveal(); else this.hide(); }
    reveal() { this._set(true, 'api'); }
    hide() { this._set(false, 'api'); }

    /* ---- internals ---- */
    _isHover() { return (this.getAttribute('trigger') || '').trim().toLowerCase() === 'hover'; }
    _isFog() { return this.getAttribute('data-um-style') === 'fog' && !this._coverEl(); }

    _apply() {
      var st = (this.getAttribute('mask-style') || 'solid').trim().toLowerCase();
      if (STYLES.indexOf(st) === -1) {
        console.warn('[ui-mask] mask-style="' + st + '" 不是有效的值（' + STYLES.join(' / ') + '），已改用 solid。');
        st = 'solid';
      }
      if (this.getAttribute('data-um-style') !== st) this.setAttribute('data-um-style', st);

      var c = color(this.getAttribute('color'), PALETTE.shell);
      var o = parseFloat(this.getAttribute('opacity'));
      if (!isFinite(o)) o = 1;
      o = Math.max(0, Math.min(1, o));
      var pct = Math.round(o * 1000) / 10 + '%';

      var s = this.style;
      s.setProperty('--um-c', c);
      s.setProperty('--um-o', String(o));
      s.setProperty('--um-bg', 'color-mix(in srgb,' + c + ' ' + pct + ',transparent)');
      s.setProperty('--um-bg2', 'color-mix(in srgb,color-mix(in srgb,' + c + ' 62%,#0C0D0C) ' + pct + ',transparent)');
      var g = (this.getAttribute('gradient') || '1').trim();
      s.setProperty('--um-grad', GRADIENTS[g] || g);
      s.setProperty('--um-blur', px(this.getAttribute('blur'), '5px'));
      s.setProperty('--um-r', px(this.getAttribute('radius'), '4px'));
      s.setProperty('--um-p', px(this.getAttribute('padding'), '0 2px'));
      s.setProperty('--um-lw', px(this.getAttribute('line-width'), '2px'));
      /* 提示文字預設色：色塊類取對比色；模糊、底線沒有底色，直接用遮罩色 */
      var lcDef = (st === 'blur' || st === 'underline') ? c : labelColor(st === 'gradient' ? '#0C0D0C' : c);
      s.setProperty('--um-lc', color(this.getAttribute('label-color'), lcDef));
      this._syncCover();
      this._syncLabel();
      this._syncTitle();
      this._syncFog(o);
    }

    /* 有 <mask-cover> 子元件時進入圖片遮罩模式 */
    _coverEl() { return this.querySelector(':scope > mask-cover'); }
    _syncCover() {
      var cv = this._coverEl();
      if (!cv) {
        ['data-um-cover', 'data-um-cover-fx', 'data-um-cover-pos'].forEach(function (a) { this.removeAttribute(a); }, this);
        return;
      }
      if (!this.hasAttribute('data-um-cover')) this.setAttribute('data-um-cover', '');
      if (cv._render) cv._render();
    }

    /* 提示文字是否顯示在遮罩上：區塊、行內區塊一律顯示；行內預設只當滑鼠提示，label-mode="show" 時才顯示 */
    _labelVisible() {
      if (!this.getAttribute('label')) return false;
      if (this._coverEl()) return false;   /* 圖片遮罩的提示語畫在圖片下方的橫帶 */
      if (this._isFog()) return false;     /* 霧面遮罩的提示語直接畫在霧上 */
      var d = (this.getAttribute('display') || 'inline').toLowerCase();
      if (d !== 'inline') return true;
      return (this.getAttribute('label-mode') || '').trim().toLowerCase() === 'show';
    }

    _syncLabel() {
      if (!this._labelVisible()) {
        this.removeAttribute('data-um-lv');
        this.style.removeProperty('--um-lmin');
        return;
      }
      if (!this.hasAttribute('data-um-lv')) this.setAttribute('data-um-lv', '');
      this._measureLabel();
    }

    /* 量出提示文字的寬度，讓遮罩至少這麼寬（加上左右各 8px 內距） */
    _measureLabel() {
      var cs = getComputedStyle(this);
      var size = parseFloat(cs.fontSize) * 0.95 || 15;
      var ctx = UiMask._ctx || (UiMask._ctx = document.createElement('canvas').getContext('2d'));
      ctx.font = '700 ' + size + 'px ' + cs.fontFamily;
      var w = Math.ceil(ctx.measureText(this.getAttribute('label')).width) + 16 + 4;
      this.style.setProperty('--um-lmin', w + 'px');
    }

    /* 行內模式沒有空間放提示文字，改用滑鼠提示；揭曉後移除 */
    _syncTitle() {
      var d = (this.getAttribute('display') || 'inline').toLowerCase();
      var label = this.getAttribute('label');
      if (label && d === 'inline' && !this._coverEl() && !this._isFog() && !this._labelVisible() && !this.revealed) this.setAttribute('title', label);
      else if (this.getAttribute('title') === label) this.removeAttribute('title');
    }

    _set(on, source) {
      if (on === this.revealed) return;
      if (on) this.setAttribute('revealed', '');
      else this.removeAttribute('revealed');
      this.dispatchEvent(new CustomEvent('mask-reveal', {
        bubbles: true,
        detail: { revealed: on, source: source }
      }));
    }

    _onClick(e) {
      var dragged = this._downAt && Math.abs(e.clientX - this._downAt[0]) + Math.abs(e.clientY - this._downAt[1]) > 6;
      if (this._isFog() && (!this.revealed || dragged || Date.now() - (this._fogUp || 0) < 400)) {
        /* 剛擦完放開滑鼠、或在揭曉後的文字上拖曳，也會產生點擊，略過以免 toggle 立刻遮回 */
        /* 霧面遮罩要用拖曳擦掉，點擊不揭曉，也不往上觸發格子或卡片的功能 */
        e.stopPropagation();
        e.preventDefault();
        return;
      }
      if (this._isHover() && !this._isFog()) return;
      if (!this.revealed) {
        /* 未揭曉：這次點擊只用來揭曉，不往上觸發格子或卡片的功能 */
        e.stopPropagation();
        e.preventDefault();
        this._set(true, 'click');
      } else if (this.hasAttribute('toggle')) {
        e.stopPropagation();
        e.preventDefault();
        this._set(false, 'click');
      }
    }

    _onEnter() { if (this._isHover() && !this._isFog() && !this.revealed) this.setAttribute('data-um-hover', ''); }
    _onLeave() { this.removeAttribute('data-um-hover'); }

    /* ══ 霧面擦拭 ══════════════════════════════════════════════════════ */
    _syncFog(o) {
      var self = this;
      Array.prototype.forEach.call(this.querySelectorAll(':scope > canvas.um-fog'), function (n) {
        if (n !== self._fog) n.remove();   /* 元件被複製重建時，清掉跟著複製進來的舊畫布 */
      });
      if (!this._isFog()) {
        if (this._fog) { this._fog.remove(); this._fog = null; this._fogKey = ''; }
        if (this._fogRo) { this._fogRo.disconnect(); this._fogRo = null; }
        this.style.removeProperty('--um-lmin');
        return;
      }
      if (!this._fog) this._fogCreate();
      if (this._fog.parentNode !== this) this.appendChild(this._fog);
      this._fog.style.opacity = String(o);
      var fd = parseInt(this.getAttribute('fade'), 10);
      this.style.setProperty('--um-fd', (isFinite(fd) && fd >= 0 ? fd : 700) + 'ms');
      if (this.getAttribute('label')) this._measureLabel();
      else this.style.removeProperty('--um-lmin');
      if (!this._fogRo && window.ResizeObserver) {
        this._fogRo = new ResizeObserver(function () { self._fogPaint(false); });
        this._fogRo.observe(this);
      }
      this._fogPaint(false);
    }

    _fogCreate() {
      var self = this, cv = document.createElement('canvas');
      cv.className = 'um-fog';
      this._fog = cv;
      this._fogKey = '';
      var drawing = false, last = null, lastCheck = 0;
      function pt(e) {
        var r = cv.getBoundingClientRect();
        return [(e.clientX - r.left) * cv.width / (r.width || 1), (e.clientY - r.top) * cv.height / (r.height || 1)];
      }
      cv.addEventListener('pointerdown', function (e) {
        if (self.revealed || (e.pointerType === 'mouse' && e.button !== 0)) return;
        e.preventDefault();
        e.stopPropagation();
        drawing = true;
        try { cv.setPointerCapture(e.pointerId); } catch (err) {}
        last = pt(e);
        self._fogErase(last, last);
      });
      cv.addEventListener('pointermove', function (e) {
        if (!drawing) return;
        e.preventDefault();
        e.stopPropagation();
        var p = pt(e);
        self._fogErase(last, p);
        last = p;
        var now = Date.now();
        if (now - lastCheck > 150) { lastCheck = now; self._fogCheck(); }
      });
      function end(e) {
        if (!drawing) return;
        drawing = false;
        self._fogUp = Date.now();
        e.stopPropagation();
        self._fogCheck();
      }
      cv.addEventListener('pointerup', end);
      cv.addEventListener('pointercancel', end);
    }

    /* 畫霧。reset 為 true 時整片重畫；尺寸或顏色改變時保留已擦掉的部分 */
    _fogPaint(reset) {
      var cv = this._fog;
      if (!cv) return;
      var W0 = this.offsetWidth, H0 = this.offsetHeight;
      if (!W0 || !H0) return;
      var dpr = Math.min(window.devicePixelRatio || 1, 2);
      var W = Math.round(W0 * dpr), H = Math.round(H0 * dpr);
      var cs = getComputedStyle(this);
      var c = color(this.getAttribute('color'), PALETTE.shell);
      var label = this.getAttribute('label') || '';
      var lc = color(this.getAttribute('label-color'), labelColor(mixRgb(rgbOf(c), [12, 13, 12], 0.08)));
      var key = [W, H, c, label, lc, cs.fontFamily, cs.fontSize].join('|');
      if (!reset && key === this._fogKey) return;

      var keep = null;
      if (!reset && this._fogDirty && cv.width && cv.height) {
        keep = document.createElement('canvas');
        keep.width = cv.width; keep.height = cv.height;
        keep.getContext('2d').drawImage(cv, 0, 0);
      }
      this._fogKey = key;
      if (reset || !keep) this._fogDirty = false;
      cv.width = W; cv.height = H;
      var ctx = cv.getContext('2d');

      /* 底色比遮罩色略深，再用「變亮」疊上一團團較淺的霧氣，疊合處不會出現邊界 */
      var rgb = rgbOf(c);
      var base = mixRgb(rgb, [12, 13, 12], 0.1);
      var light = mixRgb(rgb, [255, 255, 255], 0.24);
      ctx.globalCompositeOperation = 'source-over';
      ctx.fillStyle = base;
      ctx.fillRect(0, 0, W, H);
      ctx.globalCompositeOperation = 'lighten';
      var n = Math.max(14, Math.min(220, Math.round(W * H / (3600 * dpr * dpr))));
      for (var i = 0; i < n; i++) {
        var x = Math.random() * W, y = Math.random() * H;
        var r = (28 + Math.random() * 80) * dpr;
        var mid = mixRgb(rgb, [255, 255, 255], 0.06 + Math.random() * 0.14);
        var g = ctx.createRadialGradient(x, y, 0, x, y, r);
        g.addColorStop(0, Math.random() < 0.35 ? light : mid);
        g.addColorStop(1, base);
        ctx.fillStyle = g;
        ctx.beginPath(); ctx.arc(x, y, r, 0, Math.PI * 2); ctx.fill();
      }
      ctx.globalCompositeOperation = 'source-over';

      if (label) {
        var size = (parseFloat(cs.fontSize) || 16) * 0.95 * dpr;
        ctx.font = '700 ' + size + 'px ' + cs.fontFamily;
        var maxW = W - 16 * dpr;
        while (size > 10 * dpr && ctx.measureText(label).width > maxW) {
          size -= dpr;
          ctx.font = '700 ' + size + 'px ' + cs.fontFamily;
        }
        ctx.fillStyle = lc;
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        ctx.fillText(label, W / 2, H / 2, maxW);
      }
      if (keep) {
        ctx.globalCompositeOperation = 'destination-in';
        ctx.drawImage(keep, 0, 0, W, H);
        ctx.globalCompositeOperation = 'source-over';
      }
    }

    /* 沿著拖曳路徑擦掉霧：一路蓋上邊緣柔和的圓形筆刷 */
    _fogErase(a, b) {
      var cv = this._fog;
      if (!cv || !cv.width) return;
      var ctx = cv.getContext('2d');
      var dpr = cv.width / (this.offsetWidth || cv.width);
      var bs = parseFloat(this.getAttribute('brush'));
      if (!isFinite(bs) || bs <= 0) bs = 36;
      var r = bs * dpr / 2;
      var dx = b[0] - a[0], dy = b[1] - a[1];
      var dist = Math.sqrt(dx * dx + dy * dy);
      var steps = Math.max(1, Math.ceil(dist / (r / 3)));
      ctx.globalCompositeOperation = 'destination-out';
      for (var i = 0; i <= steps; i++) {
        var x = a[0] + dx * i / steps, y = a[1] + dy * i / steps;
        var g = ctx.createRadialGradient(x, y, r * 0.72, x, y, r);
        g.addColorStop(0, '#000000');
        g.addColorStop(1, 'transparent');
        ctx.fillStyle = g;
        ctx.beginPath(); ctx.arc(x, y, r, 0, Math.PI * 2); ctx.fill();
      }
      ctx.globalCompositeOperation = 'source-over';
      this._fogDirty = true;
    }

    /* 擦掉的比例到達 reveal-at 就整片散去 */
    _fogCheck() {
      var cv = this._fog;
      if (!cv || !cv.width || this.revealed) return;
      var at = parseFloat(this.getAttribute('reveal-at'));
      if (!isFinite(at)) at = 60;
      at = Math.max(1, Math.min(100, at));
      var sw = Math.min(120, cv.width), sh = Math.max(1, Math.round(cv.height * sw / cv.width));
      var t = UiMask._fogTmp || (UiMask._fogTmp = document.createElement('canvas'));
      t.width = sw; t.height = sh;
      var tx = t.getContext('2d', { willReadFrequently: true });
      tx.clearRect(0, 0, sw, sh);
      tx.drawImage(cv, 0, 0, sw, sh);
      var d = tx.getImageData(0, 0, sw, sh).data, clear = 0, total = sw * sh;
      for (var i = 3; i < d.length; i += 4) if (d[i] < 80) clear++;
      var pct = clear / total * 100;
      if (pct >= (at >= 100 ? 99 : at)) this._set(true, 'scratch');
    }
  }


  /* ══ <mask-cover>：圖片遮罩 ══════════════════════════════════════════════
     放在 <ui-mask> 裡第一層。圖片來源三選一：src（網址）、template（<template> 的 id）、直接把 <svg> 寫在裡面。
     SVG 一律轉成 <img> 顯示，同一張圖用在多處時，SVG 內的 id 與樣式不會互相干擾。 */
  var SVGNS = 'http://www.w3.org/2000/svg';
  var COVER_ATTRS = ['src', 'template', 'width', 'bg', 'effect', 'duration', 'position', 'padding', 'alt'];
  var COVER_FX = ['fade', 'lift', 'shrink'];
  var _svgCache = {}, _fetchCache = {};

  function cssLen(v, def) {
    v = (v || '').trim();
    if (!v) return def;
    if (/^\d+(\.\d+)?$/.test(v)) return v + 'px';
    if (/^\d*\.?\d+(px|rem|em|%|vw)$/.test(v)) return v;
    console.warn('[mask-cover] 長度格式無效：' + v + '，已改用 ' + def + '。');
    return def;
  }

  /* 從 SVG 原始碼找出鋪滿整張圖的底色（第一個 rect 或 path 鋪滿 viewBox 時才算） */
  function svgBackground(text) {
    try {
      var doc = new DOMParser().parseFromString(text, 'image/svg+xml');
      var root = doc.documentElement;
      if (!root || root.nodeName.toLowerCase() !== 'svg') return '';
      var vb = (root.getAttribute('viewBox') || '').trim().split(/[\s,]+/).map(parseFloat);
      var W = vb.length === 4 ? vb[2] : parseFloat(root.getAttribute('width'));
      var H = vb.length === 4 ? vb[3] : parseFloat(root.getAttribute('height'));
      var first = null;
      for (var n = root.firstElementChild; n; n = n.nextElementSibling) {
        var tag = n.nodeName.toLowerCase();
        if (tag === 'defs' || tag === 'title' || tag === 'desc' || tag === 'style') continue;
        first = n; break;
      }
      if (!first || first.nodeName.toLowerCase() !== 'rect') return '';
      var w = first.getAttribute('width'), h = first.getAttribute('height');
      var full = (w === '100%' || parseFloat(w) >= W * 0.98) && (h === '100%' || parseFloat(h) >= H * 0.98);
      var fill = first.getAttribute('fill') || '';
      return full && fill && fill !== 'none' ? fill : '';
    } catch (e) { return ''; }
  }

  function svgToUrl(text) {
    if (_svgCache[text]) return _svgCache[text];
    if (!/xmlns=/.test(text.slice(0, 400))) text = text.replace(/<svg\b/i, '<svg xmlns="' + SVGNS + '"');
    var url = URL.createObjectURL(new Blob([text], { type: 'image/svg+xml' }));
    _svgCache[text] = url;
    return url;
  }

  class MaskCover extends HTMLElement {
    static get observedAttributes() { return COVER_ATTRS; }

    connectedCallback() {
      injectCss();
      var host = this.parentElement;
      /* ui-mask 可能比本元件先連上頁面，這時通知它切換成圖片遮罩模式 */
      if (host && host.localName === 'ui-mask' && host._apply) host._apply();
      else console.warn('[mask-cover] 必須直接放在 <ui-mask> 裡第一層。');
    }
    disconnectedCallback() {
      if (this._ro) { this._ro.disconnect(); this._ro = null; }
      var host = this._host;
      this._host = null;
      if (host && host.isConnected && host._apply) host._apply();
    }
    attributeChangedCallback(n, o, v) { if (o !== v && this.isConnected) this._render(); }

    /* 取得 SVG 原始碼或圖片網址；回傳 Promise<{url, svg}> */
    _source() {
      var self = this;
      var inline = this.querySelector(':scope > svg');
      if (inline) return Promise.resolve({ svg: inline.outerHTML });
      var tid = (this.getAttribute('template') || '').replace(/^#/, '').trim();
      if (tid) {
        var t = document.getElementById(tid);
        var svg = t && t.content ? t.content.querySelector('svg') : (t ? t.querySelector('svg') : null);
        if (svg) return Promise.resolve({ svg: svg.outerHTML });
        console.warn('[mask-cover] 找不到 template="' + tid + '"，或裡面沒有 <svg>。');
      }
      var src = (this.getAttribute('src') || '').trim();
      if (!src) return Promise.resolve({});
      /* .svg 網址先嘗試讀原始碼，才能自動偵測底色；讀不到就直接當圖片網址用。
         直接開啟本機檔案（file:）時瀏覽器不允許讀取，略過以免主控台出現錯誤。同一網址只讀一次 */
      var abs;
      try { abs = new URL(src, document.baseURI); } catch (e) { abs = null; }
      if (abs && /\.svg$/i.test(abs.pathname) && window.fetch && abs.protocol !== 'file:' && location.protocol !== 'file:') {
        var key = abs.href;
        if (!_fetchCache[key]) {
          _fetchCache[key] = fetch(key).then(function (r) { if (!r.ok) throw 0; return r.text(); })
            .then(function (txt) { return /<svg\b/i.test(txt) ? { svg: txt } : { url: src }; })
            .catch(function () { return { url: src }; });
        }
        return _fetchCache[key];
      }
      return Promise.resolve({ url: src });
    }

    _render() {
      var host = this.parentElement;
      if (!host || host.localName !== 'ui-mask') return;
      this._host = host;
      var self = this, a = this.getAttribute.bind(this);
      var fx = (a('effect') || 'fade').trim().toLowerCase();
      if (COVER_FX.indexOf(fx) === -1) { console.warn('[mask-cover] effect="' + fx + '" 請用 ' + COVER_FX.join('、') + '，已改用 fade。'); fx = 'fade'; }
      var pos = (a('position') || 'center').trim().toLowerCase();
      if (['top', 'center', 'bottom'].indexOf(pos) === -1) pos = 'center';
      host.setAttribute('data-um-cover-fx', fx);
      host.setAttribute('data-um-cover-pos', pos);
      var dur = parseInt(a('duration'), 10);
      host.style.setProperty('--um-cd', (isFinite(dur) && dur >= 0 ? dur : 450) + 'ms');
      host.style.setProperty('--um-cover-w', cssLen(a('width'), '100%'));
      host.style.setProperty('--um-cover-pad', px(a('padding'), '16px'));

      /* 內部結構：每次重建，被複製進來的舊結構一併清掉 */
      Array.prototype.forEach.call(this.querySelectorAll(':scope > .um-cover-in'), function (n) { n.remove(); });
      var box = document.createElement('div'); box.className = 'um-cover-in';
      var img = document.createElement('img'); img.className = 'um-cover-img'; img.alt = a('alt') || '';
      img.draggable = false;
      var band = document.createElement('div'); band.className = 'um-cover-band';
      band.textContent = host.getAttribute('label') || '';
      box.appendChild(img); box.appendChild(band);
      this.appendChild(box);

      /* 遮罩期間，區塊至少撐到圖片的高度 */
      if (this._ro) this._ro.disconnect();
      if (window.ResizeObserver) {
        this._ro = new ResizeObserver(function () { host.style.setProperty('--um-cover-h', box.offsetHeight + 'px'); });
        this._ro.observe(box);
      }
      img.addEventListener('load', function () { host.style.setProperty('--um-cover-h', box.offsetHeight + 'px'); });
      img.addEventListener('error', function () { console.warn('[mask-cover] 圖片載入失敗：' + (a('src') || '（內嵌 SVG）')); });

      var token = (this._token || 0) + 1;
      this._token = token;
      var bgAttr = (a('bg') || 'auto').trim();
      var fallback = color(host.getAttribute('color'), PALETTE.shell);
      host.style.setProperty('--um-cover-bg', bgAttr.toLowerCase() === 'auto' ? fallback : color(bgAttr, fallback));
      this._source().then(function (res) {
        if (token !== self._token) return;
        if (res.svg) {
          img.src = svgToUrl(res.svg);
          if (bgAttr.toLowerCase() === 'auto') {
            var b = svgBackground(res.svg);
            if (b) host.style.setProperty('--um-cover-bg', color(b, b));
          }
        } else if (res.url) {
          img.src = res.url;
        } else {
          console.warn('[mask-cover] 沒有圖片來源：請設定 src、template，或直接放一個 <svg>。');
        }
      });
    }
  }

  /* ══ <ui-mask-group>：共用設定與 [[ ]] 簡寫 ══════════════════════════════
     1. 寫在群組上的屬性，自動套用到群組內每個 <ui-mask>；遮罩自己寫的屬性優先。
     2. 群組內的文字用 [[ ]] 框住，自動轉成 <ui-mask>。
     群組內容之後被改寫（例如 ui-table 重建格子、ui-cards 複製面板）時會自動再處理一次。 */
  var GROUP_ATTRS = ATTRS.concat(['toggle']);
  var SKIP_TAGS = { SCRIPT: 1, STYLE: 1, TEMPLATE: 1, TEXTAREA: 1, CODE: 1, PRE: 1, 'UI-MASK': 1, 'MASK-COVER': 1 };
  var SHORT_RE = /\[\[([\s\S]+?)\]\]/;

  class UiMaskGroup extends HTMLElement {
    static get observedAttributes() { return GROUP_ATTRS; }

    connectedCallback() {
      injectCss();
      var self = this;
      if (!this._mo) {
        this._mo = new MutationObserver(function () { self._schedule(); });
      }
      this._mo.observe(this, { childList: true, subtree: true, characterData: true });
      this._run();
    }
    disconnectedCallback() { if (this._mo) this._mo.disconnect(); }
    attributeChangedCallback(n, o, v) { if (o !== v && this.isConnected) this._run(); }

    _schedule() {
      if (this._pending) return;
      this._pending = true;
      var self = this;
      Promise.resolve().then(function () { self._pending = false; self._run(); });
    }

    _run() {
      this._expand();
      this._inherit();
    }

    /* 把 [[文字]] 換成 <ui-mask>文字</ui-mask> */
    _expand() {
      var walker = document.createTreeWalker(this, NodeFilter.SHOW_TEXT, {
        acceptNode: function (n) {
          for (var p = n.parentNode; p; p = p.parentNode) {
            if (p.nodeType === 1 && SKIP_TAGS[p.nodeName]) return NodeFilter.FILTER_REJECT;
            if (p.nodeType === 1 && p.localName === 'ui-mask-group') break;
          }
          return SHORT_RE.test(n.nodeValue) ? NodeFilter.FILTER_ACCEPT : NodeFilter.FILTER_SKIP;
        }
      });
      var list = [];
      while (walker.nextNode()) list.push(walker.currentNode);
      list.forEach(function (node) {
        var text = node.nodeValue, frag = document.createDocumentFragment(), m;
        while ((m = SHORT_RE.exec(text))) {
          if (m.index) frag.appendChild(document.createTextNode(text.slice(0, m.index)));
          var mk = document.createElement('ui-mask');
          mk.textContent = m[1];
          frag.appendChild(mk);
          text = text.slice(m.index + m[0].length);
        }
        if (text) frag.appendChild(document.createTextNode(text));
        node.parentNode.replaceChild(frag, node);
      });
    }

    /* 群組屬性套用到遮罩上；從群組來的屬性記在 data-um-from-group，群組改設定時跟著更新 */
    _inherit() {
      var self = this;
      Array.prototype.forEach.call(this.querySelectorAll('ui-mask'), function (m) {
        if (m.parentElement && m.parentElement.closest('ui-mask-group') !== self) return;   /* 交給最近的群組 */
        var from = (m.getAttribute('data-um-from-group') || '').split(' ').filter(Boolean);
        var next = [];
        GROUP_ATTRS.forEach(function (a) {
          var mine = m.hasAttribute(a) && from.indexOf(a) === -1;
          if (mine) return;
          if (self.hasAttribute(a)) {
            var v = self.getAttribute(a);
            if (m.getAttribute(a) !== v) m.setAttribute(a, v);
            next.push(a);
          } else if (from.indexOf(a) !== -1) {
            m.removeAttribute(a);
          }
        });
        if (next.length) m.setAttribute('data-um-from-group', next.join(' '));
        else m.removeAttribute('data-um-from-group');
      });
    }
  }

  function scopeOf(scope) {
    if (!scope) return document;
    if (typeof scope === 'string') return document.querySelector(scope) || document;
    return scope;
  }

  UiMask.revealAll = function (scope) {
    Array.prototype.forEach.call(scopeOf(scope).querySelectorAll('ui-mask'), function (m) { m._set(true, 'api'); });
  };
  UiMask.hideAll = function (scope) {
    Array.prototype.forEach.call(scopeOf(scope).querySelectorAll('ui-mask'), function (m) { m._set(false, 'api'); });
  };

  /* 網頁字型載入後重新量一次提示文字寬度 */
  if (document.fonts && document.fonts.ready) {
    document.fonts.ready.then(function () {
      Array.prototype.forEach.call(document.querySelectorAll('ui-mask[data-um-lv],ui-mask[data-um-style="fog"][label]'), function (m) {
        if (m._measureLabel) m._measureLabel();
        if (m._fog) m._fogPaint(false);
      });
    });
  }

  window.UiMask = UiMask;
  injectCss();
  customElements.define('ui-mask', UiMask);
  customElements.define('mask-cover', MaskCover);
  customElements.define('ui-mask-group', UiMaskGroup);
})();
