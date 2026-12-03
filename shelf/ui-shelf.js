/* =========================================================================
 * <ui-shelf> 等角投影底座上的一排立體方塊，每塊有圖示與標籤
 *
 * <ui-shelf tile="110" depth="26" gap="8" angle="30" autoplay grid>
 *   <iso-item icon="film" label="Editor" href="editor.html"></iso-item>
 *   <iso-item icon="book" label="Lessons" href="#lessons"></iso-item>
 *   <iso-item icon="image" label="Photoshop"></iso-item>
 * </ui-shelf>
 *
 * href 是網址就跳頁；是 #id 就把同頁的該區域顯示出來（同一組的其他區域隱藏）。
 * 沒寫 href 的方塊點選後亮起，並發出 ui-shelf:select。
 * 進場動畫跑完（或 done="all" 時每塊都點過）發出 ui-shelf:end，供 link-when 的 event="done" 使用。
 * 方法：play()、reset()、next()、prev()、select(n)；全域 UiShelf.select(el, n) 供 link-when 的 call 使用。
 * ========================================================================= */
(function () {
  'use strict';
  /* ── 顯示與隱藏（UIWorld 元件共用同一段，各檔內容相同，修改時請一起改）──
     頁面上的區塊可用四種寫法隱藏：class="bp-hidden"、class="d-none"、hidden 屬性、style="display: none;"。
     uivShow：四種全部清掉；仍被其他樣式隱藏時，才補 display:block。
     uivHide：加上 bp-hidden；仍看得見時（例如 Bootstrap 的 d-flex、行內 display:flex，或頁面沒載入 bp-styles.css），才補行內 display:none !important。
     uivHidden：目前是否隱藏。uivSave、uivRestore：記下與還原顯示狀態，重播或退回時使用。 */
  function uivShow(el) {
    if (!el || !el.style) return;
    if (el.classList) { el.classList.remove('bp-hidden'); el.classList.remove('d-none'); }
    if (el.hasAttribute && el.hasAttribute('hidden')) el.removeAttribute('hidden');
    if (el.style.display === 'none') el.style.removeProperty('display');
    if (el.isConnected && getComputedStyle(el).display === 'none') el.style.display = 'block';
  }
  function uivHide(el) {
    if (!el || !el.style) return;
    if (el.classList) el.classList.add('bp-hidden');
    if (!el.isConnected || getComputedStyle(el).display !== 'none') el.style.setProperty('display', 'none', 'important');
  }
  function uivHidden(el) {
    if (!el || !el.style) return true;
    if (el.isConnected) return getComputedStyle(el).display === 'none';
    return el.hidden || el.style.display === 'none' ||
      !!(el.classList && (el.classList.contains('bp-hidden') || el.classList.contains('d-none')));
  }
  function uivSave(el) {
    return {
      hidden: el.hasAttribute('hidden'), display: el.style.display,
      bp: el.classList.contains('bp-hidden'), dn: el.classList.contains('d-none')
    };
  }
  function uivRestore(el, s) {
    if (!el || !s) return;
    if (s.hidden) el.setAttribute('hidden', ''); else el.removeAttribute('hidden');
    el.style.display = s.display;
    el.classList.toggle('bp-hidden', s.bp);
    el.classList.toggle('d-none', s.dn);
  }

  if (customElements.get('ui-shelf')) return;

  const PALETTE = {
    background: '#0C0D0C', 'bg-alternative': '#2D2D2D', shell: '#C6C7BD', vanilla: '#DBEDD8', yellow: '#E3D322',
    pink: '#FF91D7', red: '#EF6661', green: '#71CD76', blue: '#5DBAE8', brave: '#4F8BFF', violet: '#B484E8',
    gray: '#86877F', key: '#51DBCF', calm: '#A3C4BC', quiet: '#8EA4DE', sage: '#96AE76', playful: '#FFA987', urgent: '#FF2E63',
    energetic: '#B6FF00', dreamy: '#C394CD', salmon: '#FFC88A'
  };
  const color = (v, d) => {
    const t = (v || '').trim();
    if (!t) return d;
    return PALETTE[t.toLowerCase()] || t;
  };
  const num = (v, d) => { const n = parseFloat(v); return Number.isFinite(n) ? n : d; };
  const LIFT = 8;
  const PAD = 20;

  const STYLE_ID = 'ui-shelf-style';
  if (!document.getElementById(STYLE_ID) && document.head) {
    const st = document.createElement('style');
    st.id = STYLE_ID;
    st.textContent = `
ui-shelf{display:block;position:relative;background:var(--us-bg);border-radius:8px;
  --us-bg:#0C0D0C;--us-face:#2D2D2D;--us-line:#C6C7BD;--us-active:#51DBCF;--us-label:#DBEDD8;--us-dot:#2D2D2D}
ui-shelf[hidden]{display:none}
ui-shelf[grid]{background-image:radial-gradient(circle,var(--us-dot) 1px,var(--us-bg) 1.5px);background-size:36px 36px}
ui-shelf iso-item{display:none}
ui-shelf .us-wrap{position:relative;margin:0 auto;overflow:hidden}
ui-shelf[align="left"] .us-wrap{margin:0}
ui-shelf .us-stage{position:absolute;left:0;top:0;transform-origin:0 0}
ui-shelf .us-f{position:absolute;left:0;top:0;transform-origin:0 0;box-sizing:border-box;border:1px solid var(--l);pointer-events:none}
ui-shelf .us-in{position:absolute;inset:9px;border:1px solid color-mix(in srgb,var(--l) 38%,var(--us-face));border-radius:6px}
ui-shelf .us-slab{--l:color-mix(in srgb,var(--us-line) 70%,var(--us-face))}
ui-shelf .us-slab-top{background:color-mix(in srgb,var(--us-face) 62%,#000)}
ui-shelf .us-slab-top .us-in{inset:8px;border-radius:3px;border-color:color-mix(in srgb,var(--us-line) 30%,var(--us-face))}
ui-shelf .us-slab-front{background:color-mix(in srgb,var(--us-face) 50%,#000)}
ui-shelf .us-slab-end{background:color-mix(in srgb,var(--us-face) 38%,#000)}
ui-shelf .us-shadow{border:0;background:linear-gradient(90deg,#050605,var(--us-bg))}
ui-shelf .us-tile{position:absolute;left:0;top:0;opacity:0;color:inherit;text-decoration:none;--l:var(--us-line)}
ui-shelf .us-tile.is-on{opacity:1}
ui-shelf .us-tile.is-sel{--l:var(--us-tile-active,var(--us-active))}
ui-shelf .us-body{position:absolute;left:0;top:0;transition:transform 250ms ease}
ui-shelf.is-played .us-tile:hover .us-body,ui-shelf .us-tile.is-sel .us-body{transform:translateY(-${LIFT}px)}
ui-shelf .us-front{background:var(--us-face)}
ui-shelf .us-side{background:color-mix(in srgb,var(--us-face) 60%,#000)}
ui-shelf .us-top{background:color-mix(in srgb,var(--us-face) 92%,var(--us-line))}
ui-shelf .us-icon{position:absolute;inset:0;display:flex;align-items:center;justify-content:center;color:var(--l);line-height:1}
ui-shelf .us-hit{position:absolute;left:0;top:0;transform-origin:0 0;cursor:pointer}
ui-shelf .us-label{position:absolute;left:0;top:0;white-space:nowrap;color:var(--us-label);font-weight:600;line-height:1.3;opacity:0;pointer-events:none;transition:color 250ms ease}
ui-shelf .us-label.is-on{opacity:1}
ui-shelf .us-label.is-sel{color:var(--us-tile-active,var(--us-active))}
ui-shelf .us-start{position:absolute;left:50%;top:50%;transform:translate(-50%,-50%);z-index:5;display:flex;align-items:center;gap:8px;
  padding:10px 18px;border-radius:999px;background:#2D2D2D;border:1px solid var(--us-line);color:var(--us-label);
  font-size:0.95rem;font-weight:600;white-space:nowrap;cursor:pointer;transition:border-color 250ms ease,color 250ms ease}
ui-shelf .us-start:hover{border-color:var(--us-active);color:var(--us-active)}
ui-shelf .us-start[hidden]{display:none}
`;
    document.head.appendChild(st);
  }

  const mat = (a, b, c, d, e, f) => `matrix(${a},${b},${c},${d},${e},${f})`;
  const iconClass = (v) => {
    const t = (v || '').trim();
    if (!t) return '';
    if (t.indexOf(' ') !== -1) return t;
    return 'bi ' + (t.indexOf('bi-') === 0 ? t : 'bi-' + t);
  };
  const showEl = (el) => {
    if (!el) return;
    const was = uivHidden(el);
    uivShow(el);
    if (was && el.animate) {
      el.animate([{ opacity: 0, transform: 'translateY(10px)' }, { opacity: 1, transform: 'none' }],
        { duration: 360, easing: 'ease-out' });
    }
  };
  const hideEl = (el) => { if (el) uivHide(el); };

  const GEOMETRY = ['tile', 'tile-height', 'depth', 'gap', 'angle', 'ledge', 'base', 'fit', 'label-size', 'icon-size', 'align'];
  const COLORS = ['face', 'line', 'active', 'label-color', 'bg', 'dot'];

  class UiShelf extends HTMLElement {
    static get observedAttributes() { return GEOMETRY.concat(COLORS); }

    connectedCallback() {
      /* 只初始化一次：被 link-when 的 in-place 或 swap 搬移時不重建 */
      if (this._init) return;
      this._init = true;
      const go = () => this._build();
      if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', go, { once: true });
      else setTimeout(go, 0);
    }

    attributeChangedCallback(name) {
      if (!this._built) return;
      if (COLORS.indexOf(name) !== -1) this._colors();
      else this._layout();
    }

    /* ---------- 建立 ---------- */
    _build() {
      if (this._built) return;
      this._built = true;
      this._items = [...this.querySelectorAll(':scope > iso-item')].map((el, i) => ({
        el, i,
        label: el.getAttribute('label') || '',
        icon: el.getAttribute('icon') || '',
        href: (el.getAttribute('href') || '').trim(),
        target: el.getAttribute('target') || '',
        accent: el.getAttribute('accent') || '',
        id: el.id || ''
      }));
      this._items.forEach((it) => { it.region = it.href.charAt(0) === '#' ? document.querySelector(it.href) : null; });
      this._sel = -1;
      this._visited = new Set();

      const wrap = document.createElement('div');
      wrap.className = 'us-wrap';
      const stage = document.createElement('div');
      stage.className = 'us-stage';
      wrap.appendChild(stage);
      this.appendChild(wrap);
      this._wrap = wrap;
      this._stage = stage;

      const face = (cls, parent, inset) => {
        const f = document.createElement('div');
        f.className = 'us-f ' + cls;
        if (inset) { const n = document.createElement('div'); n.className = 'us-in'; f.appendChild(n); }
        parent.appendChild(f);
        return f;
      };

      /* 陰影 → 底座 → 方塊 → 標籤，依前後順序疊放 */
      const slab = document.createElement('div');
      slab.className = 'us-slab';
      stage.appendChild(slab);
      this._shadow = face('us-shadow', slab);
      this._slabTop = face('us-slab-top', slab, true);
      this._slabFront = face('us-slab-front', slab);
      this._slabEnd = face('us-slab-end', slab);

      this._items.forEach((it) => {
        const tile = document.createElement(it.href ? 'a' : 'div');
        tile.className = 'us-tile';
        if (it.href) {
          tile.href = it.href;
          if (it.target) tile.target = it.target;
          if (it.target === '_blank') tile.rel = 'noopener';
        }
        if (it.accent) tile.style.setProperty('--us-tile-active', color(it.accent));
        const body = document.createElement('div');
        body.className = 'us-body';
        tile.appendChild(body);
        it.top = face('us-top', body);
        it.side = face('us-side', body);
        it.front = face('us-front', body, true);
        const ic = document.createElement('i');
        ic.className = 'us-icon ' + iconClass(it.icon);
        it.front.appendChild(ic);
        it.iconEl = ic;
        const hit = document.createElement('div');
        hit.className = 'us-hit';
        tile.appendChild(hit);
        it.hit = hit;
        it.tile = tile;
        tile.addEventListener('click', (e) => this._onTile(it, e));
        stage.appendChild(tile);
      });

      this._items.forEach((it) => {
        const lb = document.createElement('div');
        lb.className = 'us-label';
        lb.textContent = it.label;
        if (it.accent) lb.style.setProperty('--us-tile-active', color(it.accent));
        stage.appendChild(lb);
        it.labelEl = lb;
      });

      const start = document.createElement('button');
      start.type = 'button';
      start.className = 'us-start';
      const txt = this.getAttribute('start-text');
      start.innerHTML = '<i class="bi bi-play-fill"></i><span></span>';
      start.querySelector('span').textContent = txt == null || txt.trim() === '' ? '點擊開始' : txt;
      wrap.appendChild(start);
      this._start = start;
      this._startOff = (txt || '').trim().toLowerCase() === 'none';

      /* 點擊開始：還沒播過時，點元件任何地方都開始進場 */
      this.addEventListener('click', (e) => {
        if (this._played || this._playing) return;
        e.preventDefault();
        this.play();
      });

      this._initRegions();
      this._colors();
      this._layout();
      this._prePlay();

      if (window.ResizeObserver) {
        let lastW = -1;
        this._ro = new ResizeObserver(() => {
          const w = this.clientWidth;
          if (w === lastW) return;
          lastW = w;
          if (this._guessed) this._layout(); else this._fit();
        });
        this._ro.observe(this);
      }
      if (document.fonts && document.fonts.ready) document.fonts.ready.then(() => this._layout());

      if (this.hasAttribute('autoplay')) {
        if (window.IntersectionObserver) {
          const io = new IntersectionObserver((list) => {
            if (list.some((x) => x.isIntersecting)) { io.disconnect(); if (!this._played) this.play(); }
          }, { threshold: 0.3 });
          io.observe(this);
        } else {
          this.play();
        }
      }
    }

    /* #id 目標區域：一開始全部隱藏，只留下 selected 那塊對應的區域 */
    _initRegions() {
      const def = this._items.find((it) => it.el.hasAttribute('selected'));
      this._items.forEach((it) => {
        if (!it.region) return;
        if (def && def.region === it.region) showEl(it.region);
        else hideEl(it.region);
      });
    }

    _colors() {
      const s = this.style;
      const set = (k, v) => { if (v) s.setProperty(k, v); else s.removeProperty(k); };
      set('--us-face', color(this.getAttribute('face'), ''));
      set('--us-line', color(this.getAttribute('line'), ''));
      set('--us-active', color(this.getAttribute('active'), ''));
      set('--us-label', color(this.getAttribute('label-color'), ''));
      set('--us-bg', color(this.getAttribute('bg'), ''));
      set('--us-dot', color(this.getAttribute('dot'), ''));
    }

    /* ---------- 版面：所有面都用 matrix 投影到畫面上 ---------- */
    _layout() {
      if (!this._built) return;
      const t = Math.max(20, num(this.getAttribute('tile'), 110));
      const h = Math.max(20, num(this.getAttribute('tile-height'), Math.round(t * 1.3)));
      const d = Math.max(0, num(this.getAttribute('depth'), 26));
      const g = Math.max(0, num(this.getAttribute('gap'), 8));
      const deg = Math.min(60, Math.max(5, num(this.getAttribute('angle'), 30)));
      const ledge = Math.max(0, num(this.getAttribute('ledge'), Math.round(t * 0.5)));
      const base = Math.max(0, num(this.getAttribute('base'), 16));
      const rad = deg * Math.PI / 180;
      const tan = Math.tan(rad), cos = Math.cos(rad), sin = Math.sin(rad);
      const n = this._items.length;

      /* r：沿著這一排（往右下），s：深度（往右上），z：高度 */
      const P = (r, s, z) => [r + s * cos, r * tan - s * sin - z];
      const padRow = Math.round(t * 0.3);
      const r0 = -padRow;
      const r1 = n ? n * (t + g) - g + padRow : t;
      const sF = -ledge;
      const sB = d + Math.round(d * 0.6) + 6;
      const shadowLen = Math.round(t * 0.9);

      const faces = [];
      const add = (el, w, hh, m, pts) => faces.push({ el, w, h: hh, m, pts });
      /* 底面（x 軸沿 r，y 軸朝前）：原點在後左角 */
      const ground = (el, ra, rb, sa, sb, z) => {
        const o = P(ra, sb, z);
        add(el, rb - ra, sb - sa, [1, tan, -cos, sin, o[0], o[1]],
          [P(ra, sa, z), P(rb, sa, z), P(ra, sb, z), P(rb, sb, z)]);
      };
      /* 正面（x 軸沿 r，y 軸朝下） */
      const front = (el, ra, rb, s, zTop, hh) => {
        const o = P(ra, s, zTop);
        add(el, rb - ra, hh, [1, tan, 0, 1, o[0], o[1]],
          [o, P(rb, s, zTop), P(ra, s, zTop - hh), P(rb, s, zTop - hh)]);
      };
      /* 側面（x 軸沿 s，y 軸朝下） */
      const side = (el, r, sa, sb, zTop, hh) => {
        const o = P(r, sa, zTop);
        add(el, sb - sa, hh, [cos, -sin, 0, 1, o[0], o[1]],
          [o, P(r, sb, zTop), P(r, sa, zTop - hh), P(r, sb, zTop - hh)]);
      };

      ground(this._shadow, r1, r1 + shadowLen, sF, sB, -base);
      ground(this._slabTop, r0, r1, sF, sB, 0);
      front(this._slabFront, r0, r1, sF, 0, base);
      side(this._slabEnd, r1, sF, sB, 0, base);

      const labels = [];
      this._items.forEach((it, i) => {
        const ra = i * (t + g), rb = ra + t;
        ground(it.top, ra, rb, 0, d, h);
        side(it.side, rb, 0, d, h, d ? h : 0);
        front(it.front, ra, rb, 0, h, h);
        it._hitO = P(ra, 0, h);
        const lb = it.labelEl;
        let lw = lb.offsetWidth, lh = lb.offsetHeight;
        if (!lw && it.label) { lw = it.label.length * 9; lh = 20; this._guessed = true; }
        else if (lw) this._guessed = false;
        const a = P(ra + t * 0.12, sF * 0.6, 0);
        labels.push({ el: lb, x: a[0], y: a[1] - lh * 0.3, w: lw, h: lh });
      });

      let minX = Infinity, minY = Infinity, maxX = -Infinity, maxY = -Infinity;
      const grow = (x, y) => { if (x < minX) minX = x; if (x > maxX) maxX = x; if (y < minY) minY = y; if (y > maxY) maxY = y; };
      faces.forEach((f) => f.pts.forEach((p) => grow(p[0], p[1])));
      labels.forEach((l) => { grow(l.x, l.y); grow(l.x + l.w, l.y + l.h); });
      minY -= LIFT;

      const ox = PAD - minX, oy = PAD - minY;
      faces.forEach((f) => {
        f.el.style.width = f.w + 'px';
        f.el.style.height = f.h + 'px';
        const [ma, mb, mc, md, me, mf] = f.m;
        f.el.style.transform = mat(ma, mb, mc, md, me + ox, mf + oy);
      });
      labels.forEach((l) => { l.el.style.left = (l.x + ox) + 'px'; l.el.style.top = (l.y + oy) + 'px'; });

      /* 點擊範圍不跟著方塊浮起，避免滑鼠在邊緣時上下抖動 */
      this._items.forEach((it) => {
        const o = it._hitO;
        it.hit.style.width = (t + d * cos) + 'px';
        it.hit.style.height = (h + d * sin + LIFT) + 'px';
        it.hit.style.transform = mat(1, tan, 0, 1, o[0] + ox, o[1] + oy - d * sin - LIFT);
      });

      const iconSize = this.getAttribute('icon-size');
      const labelSize = this.getAttribute('label-size') || '1rem';
      this._items.forEach((it) => {
        it.iconEl.style.fontSize = iconSize || ((t * 0.36) / 16).toFixed(3) + 'rem';
        it.labelEl.style.fontSize = labelSize;
      });

      this._W = Math.ceil(maxX - minX + PAD * 2);
      this._H = Math.ceil(maxY - minY + PAD * 2);
      this._stage.style.width = this._W + 'px';
      this._stage.style.height = this._H + 'px';
      this._fit();
    }

    /* 寬度不夠時縮小；寫 fit 時放大或縮小到填滿寬度 */
    _fit() {
      if (!this._W) return;
      const avail = this.clientWidth;
      let k = 1;
      if (avail > 0) {
        k = avail / this._W;
        if (!this.hasAttribute('fit')) k = Math.min(1, k);
      }
      this._stage.style.transform = k === 1 ? '' : `scale(${k})`;
      this._wrap.style.width = Math.floor(this._W * k) + 'px';
      this._wrap.style.height = Math.floor(this._H * k) + 'px';
    }

    /* ---------- 進場 ---------- */
    _prePlay() {
      this._played = false;
      this._playing = false;
      this.classList.remove('is-played');
      this._items.forEach((it) => {
        it.tile.classList.remove('is-on', 'is-sel');
        it.labelEl.classList.remove('is-on', 'is-sel');
      });
      this._start.hidden = this._startOff || this.hasAttribute('autoplay') && !this._autoDone;
    }

    play() {
      if (!this._built) {
        return new Promise((r) => setTimeout(r, 0)).then(() => this.play());
      }
      if (this._playing) return this._playP;
      this._cancel();
      this._prePlay();
      this._autoDone = true;
      this._playing = true;
      this._start.hidden = true;
      this._emit('ui-shelf:start', {});

      const sp = Math.max(0, num(this.getAttribute('speed'), 520));
      const st = Math.max(0, num(this.getAttribute('stagger'), 130));
      const runs = [];
      this._items.forEach((it, i) => {
        it.tile.classList.add('is-on');
        it.labelEl.classList.add('is-on');
        if (!sp || !it.tile.animate) return;
        const delay = i * st;
        runs.push(it.tile.animate([
          { opacity: 0, transform: 'translateY(36px)' },
          { opacity: 1, transform: 'translateY(-6px)', offset: 0.7 },
          { opacity: 1, transform: 'none' }
        ], { duration: sp, delay, easing: 'ease-out', fill: 'backwards' }).finished);
        runs.push(it.labelEl.animate([
          { opacity: 0, transform: 'translateY(8px)' },
          { opacity: 1, transform: 'none' }
        ], { duration: 300, delay: delay + sp * 0.6, easing: 'ease-out', fill: 'backwards' }).finished);
      });

      const token = this._token = (this._token || 0) + 1;
      this._playP = Promise.all(runs).catch(() => {}).then(() => {
        if (token !== this._token) return;
        this._playing = false;
        this._played = true;
        this.classList.add('is-played');
        const def = this._items.find((it) => it.el.hasAttribute('selected'));
        if (def) this._mark(def.i);
        if ((this.getAttribute('done') || '').trim().toLowerCase() !== 'all') this._end();
      });
      return this._playP;
    }

    _cancel() {
      this._token = (this._token || 0) + 1;
      this._items.forEach((it) => {
        it.tile.getAnimations().forEach((a) => a.cancel());
        it.labelEl.getAnimations().forEach((a) => a.cancel());
      });
    }

    reset() {
      if (!this._built) return;
      this._cancel();
      this._sel = -1;
      this._visited.clear();
      this._ended = false;
      this._prePlay();
      this._start.hidden = this._startOff;
      this._initRegions();
    }

    /* ---------- 選取 ---------- */
    get current() { return this._sel + 1; }

    _onTile(it, e) {
      if (!this._played) { e.preventDefault(); return; }
      if (it.href && !it.region && it.href.charAt(0) !== '#') {
        this._visit(it.i);
        return;
      }
      e.preventDefault();
      this._activate(it.i);
    }

    _mark(i) {
      this._sel = i;
      this._items.forEach((it) => {
        it.tile.classList.toggle('is-sel', it.i === i);
        it.labelEl.classList.toggle('is-sel', it.i === i);
      });
    }

    _activate(i) {
      const it = this._items[i];
      if (!it) return;
      this._mark(i);
      if (it.href.charAt(0) === '#') {
        this._items.forEach((x) => { if (x.region && x.region !== it.region) hideEl(x.region); });
        if (it.region) {
          showEl(it.region);
          if (!this.hasAttribute('no-scroll')) it.region.scrollIntoView({ behavior: 'smooth', block: 'nearest' });
        }
      } else if (!it.href) {
        this._emit('ui-shelf:select', this._detail(it));
      }
      this._visit(i);
    }

    _visit(i) {
      this._visited.add(i);
      if ((this.getAttribute('done') || '').trim().toLowerCase() === 'all' && this._visited.size >= this._items.length) this._end();
    }

    _end() {
      if (this._ended) return;
      this._ended = true;
      const it = this._items[this._sel];
      this._emit('ui-shelf:end', it ? this._detail(it) : { index: 0, label: '', id: '' });
    }

    _detail(it) { return { index: it.i + 1, label: it.label, id: it.id, href: it.href, item: it.el }; }
    _emit(name, detail) { this.dispatchEvent(new CustomEvent(name, { bubbles: true, detail })); }

    async select(n) {
      if (!this._built) await new Promise((r) => setTimeout(r, 0));
      const i = Math.round(num(n, 1)) - 1;
      if (i < 0 || i >= this._items.length) return;
      if (!this._played) await this.play();
      this._activate(i);
    }
    next() { return this.select(Math.min(this._items.length, this._sel + 2)); }
    prev() { return this.select(Math.max(1, this._sel)); }
  }

  customElements.define('ui-shelf', UiShelf);
  window.UiShelf = {
    select: (el, n) => el && el.select(n),
    next: (el) => el && el.next(),
    prev: (el) => el && el.prev(),
    play: (el) => el && el.play(),
    reset: (el) => el && el.reset()
  };
})();
