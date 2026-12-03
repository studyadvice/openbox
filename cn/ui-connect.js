/**
 * ui-connect.js：萬用連線。在頁面上任意兩個元素之間畫線，元素移動或視窗縮放時線會跟著走。
 *
 *   <ui-connect open color="key">
 *     <connect-line source="#cause" target="#effect" label="導致"></connect-line>
 *     <connect-line source="#effect" target="#result" path="curve" line-style="dashed"></connect-line>
 *   </ui-connect>
 *
 * 屬性命名沿用既有元件：source、target 同 link-when（A 到 B）；exit、enter、color、line-width、line-style、
 * dot-size、gap、lane、mode、open、stagger、draw-speed、no-animation 同 ui-guide；arrow-tip、arrow-glow 同 arrow-flow；
 * label-color 同 ui-cards。
 *
 * <ui-connect> 屬性（只寫在容器上）
 *   mode          all（預設）：一次全部顯示或隱藏；step：一次多一條
 *   open          布林：載入時就全部顯示
 *   stagger       全部顯示時，每條線之間的間隔（ms），預設 300
 *   draw-speed    線畫出來的時間（ms），預設 600
 *   no-animation  布林：不播放畫線動畫
 *   key-next      顯示下一條的按鍵，預設 ctrl+f18
 *   key-prev      收回最後一條的按鍵，預設 ctrl+f19
 *                 按鍵寫法：單鍵（f18）、輔助鍵組合（ctrl+shift+f18）、非輔助鍵組合（ctrl+alt+y+f6），用 | 寫多組；off 停用
 *
 * 兩者皆可（寫在 <ui-connect> 是整組預設，寫在 <connect-line> 只改這一條）
 *   color         線、箭頭與圓點的顏色，預設 shell
 *   line-width    線的粗細（px），預設 2
 *   line-style    solid（預設）、dashed、dotted
 *   path          elbow（預設，直角折線）、straight（直線）、curve（曲線）
 *   arrow         end（預設）、start、both、none：箭頭畫在哪一端
 *   arrow-tip     sm、md（預設）、lg、xl：箭頭大小
 *   arrow-glow    布林：線加上發光
 *   dot-size      起點圓點的半徑（px），預設 3；0 不畫
 *   gap           線離開元素邊緣的距離（px），預設 6
 *   label-color   線上文字的顏色，預設同 color
 *   label-bg      線上文字的底色，預設 background
 *
 * <connect-line> 屬性（只寫在單條線上）
 *   source        起點元素的 CSS 選擇器（必填）
 *   target        終點元素的 CSS 選擇器（必填）
 *   exit、enter   線從起點哪一邊出去、從終點哪一邊進來：left、right、top、bottom、auto（預設，自動判斷）
 *   lane          錯開距離，每加 1 多 12px，用來分開重疊的線
 *   label         線中央的文字，支援 HTML
 *
 * 方法：show()、hide()、toggle()、next()、prev()、reset()、refresh()
 * 事件：ui-connect:change（detail：shown、step、total）、ui-connect:end（全部顯示完）
 *
 * 違反下列任何一條，整組線都不畫，並在主控台印出紅字錯誤：
 *   沒有 <connect-line>、source 或 target 沒寫、選擇器找不到元素、起點和終點是同一個元素、
 *   列舉屬性的值不在可用清單裡、line-width 不是正數、dot-size 或 gap 或 lane 不是數字。
 * 不使用 Shadow DOM。
 */
(() => {
  'use strict';
  if (customElements.get('ui-connect')) return;

  const PALETTE = { background:'#0C0D0C', base:'#0C0D0C', shell:'#C6C7BD', vanilla:'#DBEDD8', yellow:'#E3D322', pink:'#FF91D7', red:'#EF6661', green:'#71CD76', blue:'#5DBAE8', brave:'#4F8BFF', violet:'#B484E8', gray:'#86877F', key:'#51DBCF', calm:'#A3C4BC', quiet:'#8EA4DE', sage:'#96AE76', playful:'#FFA987', urgent:'#FF2E63', energetic:'#B6FF00', dreamy:'#C394CD', salmon:'#FFC88A', 'bg-alternative':'#2D2D2D' };
  const color = v => { if (!v) return ''; const t = String(v).trim(); return PALETTE[t.toLowerCase()] || t; };
  const NS = 'http://www.w3.org/2000/svg';
  const svg = (tag, attrs, parent) => { const e = document.createElementNS(NS, tag); for (const k in attrs) e.setAttribute(k, attrs[k]); if (parent) parent.appendChild(e); return e; };

  const ENUMS = {
    mode: ['all', 'step'],
    'line-style': ['solid', 'dashed', 'dotted'],
    path: ['elbow', 'straight', 'curve'],
    arrow: ['end', 'start', 'both', 'none'],
    'arrow-tip': ['sm', 'md', 'lg', 'xl'],
    exit: ['auto', 'left', 'right', 'top', 'bottom'],
    enter: ['auto', 'left', 'right', 'top', 'bottom']
  };
  const TIP = { sm: 6, md: 9, lg: 12, xl: 15 };
  const SHARED = ['color', 'line-width', 'line-style', 'path', 'arrow', 'arrow-tip', 'arrow-glow', 'dot-size', 'gap', 'label-color', 'label-bg'];
  const DEF = { color: 'shell', 'line-width': '2', 'line-style': 'solid', path: 'elbow', arrow: 'end', 'arrow-tip': 'md', 'dot-size': '3', gap: '6', 'label-bg': 'background' };

  /* ---------- 快捷鍵：單鍵、ctrl+f18、ctrl+alt+y+f6，用 | 寫多組，off 停用 ---------- */
  const MODS = { ctrl: 'ctrl', control: 'ctrl', shift: 'shift', alt: 'alt', option: 'alt', meta: 'meta', cmd: 'meta', command: 'meta', win: 'meta' };
  const ALIAS = { esc: 'escape', del: 'delete', space: ' ', spacebar: ' ', return: 'enter', left: 'arrowleft', right: 'arrowright', up: 'arrowup', down: 'arrowdown' };
  const parseKeys = spec => {
    const s = String(spec == null ? '' : spec).trim();
    if (!s || s.toLowerCase() === 'off') return [];
    return s.split('|').map(b => {
      const m = { ctrl: false, shift: false, alt: false, meta: false }, keys = [];
      b.trim().split('+').map(t => t.trim().toLowerCase()).filter(Boolean).forEach(t => { if (MODS[t]) m[MODS[t]] = true; else keys.push(ALIAS[t] || t); });
      return keys.length ? { m, keys } : null;
    }).filter(Boolean);
  };
  const keyNames = e => {
    const n = [String(e.key || '').toLowerCase()], c = e.code || '';
    const x = /^Key([A-Z])$/.exec(c) || /^Digit(\d)$/.exec(c) || /^Numpad(\d)$/.exec(c);
    if (x) n.push(x[1].toLowerCase()); else if (/^F\d+$/.test(c)) n.push(c.toLowerCase());
    return n;
  };
  const HELD = new Set();
  let heldReady = false;
  const trackHeld = () => {
    if (heldReady) return;
    heldReady = true;
    document.addEventListener('keydown', e => keyNames(e).forEach(k => HELD.add(k)), true);
    document.addEventListener('keyup', e => keyNames(e).forEach(k => HELD.delete(k)), true);
    window.addEventListener('blur', () => HELD.clear());
  };
  const matchKeys = (binds, e) => {
    const names = keyNames(e);
    return binds.some(b => {
      const loose = !b.m.shift && b.keys.length === 1 && /^[^a-z0-9]$/.test(b.keys[0]);
      if (b.m.ctrl !== e.ctrlKey || b.m.alt !== e.altKey || b.m.meta !== e.metaKey || (!loose && b.m.shift !== e.shiftKey)) return false;
      return b.keys.some(k => names.indexOf(k) >= 0) && b.keys.every(k => names.indexOf(k) >= 0 || HELD.has(k));
    });
  };

  const STYLE = `
ui-connect,connect-line{display:none;}
.ucn-layer{position:absolute;left:0;top:0;width:0;height:0;overflow:visible;pointer-events:none;z-index:1070;}
.ucn-layer svg{position:absolute;left:0;top:0;overflow:visible;}
.ucn-label{position:absolute;transform:translate(-50%,-50%);white-space:nowrap;font-size:0.85rem;line-height:1.5;font-weight:700;padding:2px 8px;border-radius:6px;
  font-family:system-ui,"Noto Sans TC",sans-serif;opacity:0;transition:opacity 288ms ease;}
.ucn-label.ucn-on{opacity:1;}
`;
  const injectStyle = () => {
    if (document.querySelector('style[data-ui-connect]')) return;
    const s = document.createElement('style');
    s.setAttribute('data-ui-connect', '');
    s.textContent = STYLE;
    document.head.appendChild(s);
  };

  /* 頁面上還沒展開完的 ui-repeat：等它們結束再找元素 */
  const waitRepeats = () => {
    const pending = [...document.querySelectorAll('ui-repeat')].filter(r => !r.hasAttribute('data-done') && !r.hasAttribute('data-error'));
    if (!pending.length) return Promise.resolve();
    return Promise.all(pending.map(r => new Promise(res => {
      const end = () => res();
      r.addEventListener('repeat:done', end, { once: true });
      r.addEventListener('repeat:error', end, { once: true });
    })));
  };

  let seq = 0;

  class UiConnect extends HTMLElement {
    connectedCallback() {
      if (this._started) return;
      this._started = true;
      injectStyle();
      const go = () => waitRepeats().then(() => requestAnimationFrame(() => this._build()));
      if (document.readyState === 'complete') go();
      else window.addEventListener('load', go, { once: true });
    }

    disconnectedCallback() {
      if (!this._ready) return;
      this._ready = false;
      if (this._layer) this._layer.remove();
      if (this._ro) this._ro.disconnect();
      if (this._mo) this._mo.disconnect();
      window.removeEventListener('resize', this._sched);
      document.removeEventListener('scroll', this._sched, true);
      document.removeEventListener('transitionend', this._sched, true);
      document.removeEventListener('animationend', this._sched, true);
      document.removeEventListener('keydown', this._onKey, true);
    }

    /* 屬性：線自己的優先，其次容器，最後預設值 */
    _opt(line, name) {
      if (line.hasAttribute(name)) return line.getAttribute(name);
      if (SHARED.includes(name) && this.hasAttribute(name)) return this.getAttribute(name);
      return DEF[name] != null ? DEF[name] : null;
    }

    _check(lines) {
      const errs = [];
      const add = (el, msg) => errs.push({ el, msg });
      if (!lines.length) add(this, '沒有任何 <connect-line>');
      const enumOk = (el, name, v) => {
        if (v == null || !ENUMS[name]) return;
        const t = String(v).trim().toLowerCase();
        if (!ENUMS[name].includes(t)) add(el, name + '="' + v + '" 不是可用的值（' + ENUMS[name].join('、') + '）');
      };
      enumOk(this, 'mode', this.getAttribute('mode'));
      const nums = (el, get) => {
        const lw = get('line-width');
        if (lw != null && !(parseFloat(lw) > 0 && /^\d*\.?\d+$/.test(String(lw).trim()))) add(el, 'line-width="' + lw + '" 不是正數');
        ['dot-size', 'gap'].forEach(n => { const v = get(n); if (v != null && !/^\d*\.?\d+$/.test(String(v).trim())) add(el, n + '="' + v + '" 不是數字'); });
      };
      SHARED.forEach(n => enumOk(this, n, this.getAttribute(n)));
      nums(this, n => this.getAttribute(n));
      lines.forEach((ln, i) => {
        const name = '第 ' + (i + 1) + ' 條 <connect-line>';
        const s = (ln.getAttribute('source') || '').trim(), t = (ln.getAttribute('target') || '').trim();
        let se = null, te = null;
        if (!s) add(ln, name + ' 沒有 source');
        if (!t) add(ln, name + ' 沒有 target');
        try { if (s) se = document.querySelector(s); } catch (e) { add(ln, name + ' 的 source="' + s + '" 不是正確的選擇器'); }
        try { if (t) te = document.querySelector(t); } catch (e) { add(ln, name + ' 的 target="' + t + '" 不是正確的選擇器'); }
        if (s && !se) add(ln, name + ' 找不到 source="' + s + '"');
        if (t && !te) add(ln, name + ' 找不到 target="' + t + '"');
        if (se && te && se === te) add(ln, name + ' 的起點和終點是同一個元素');
        SHARED.concat(['exit', 'enter']).forEach(n => enumOk(ln, n, ln.getAttribute(n)));
        nums(ln, n => ln.getAttribute(n));
        const lane = ln.getAttribute('lane');
        if (lane != null && !/^-?\d+$/.test(lane.trim())) add(ln, name + ' 的 lane="' + lane + '" 不是整數');
        ln._ucn = { se, te };
      });
      return errs;
    }

    _build() {
      const lines = [...this.querySelectorAll(':scope > connect-line')];
      const errs = this._check(lines);
      if (errs.length) {
        errs.forEach(e => console.error('[ui-connect] 錯誤：' + e.msg + '。整組線都不畫。', e.el));
        this.setAttribute('data-error', '');
        return;
      }
      this._ready = true;
      const id = 'ucn' + (++seq);
      const layer = this._layer = document.createElement('div');
      layer.className = 'ucn-layer';
      const root = this._svg = svg('svg', { width: '1', height: '1', 'aria-hidden': 'true' }, null);
      const defs = svg('defs', {}, root);
      layer.appendChild(root);
      document.body.appendChild(layer);

      this._lines = lines.map((ln, i) => {
        const o = n => this._opt(ln, n);
        const col = color(o('color'));
        const lw = parseFloat(o('line-width'));
        const tip = TIP[String(o('arrow-tip')).toLowerCase()];
        const g = svg('g', { 'data-i': i }, root);
        g.style.display = 'none';
        if (o('arrow-glow') != null && o('arrow-glow') !== 'false') g.style.filter = 'drop-shadow(0 0 5px ' + col + ')';
        /* 箭頭：用 orient="auto-start-reverse"，兩端共用同一個形狀 */
        const mid = id + 'm' + i;
        const mk = svg('marker', { id: mid, viewBox: '0 0 10 10', refX: '8', refY: '5', markerUnits: 'userSpaceOnUse', markerWidth: String(tip), markerHeight: String(tip), orient: 'auto-start-reverse' }, defs);
        svg('path', { d: 'M0 0 L10 5 L0 10 z', fill: col }, mk);
        /* 畫線動畫：用遮罩從起點揭開，虛線與點線也適用 */
        const maskId = id + 'k' + i;
        const mask = svg('mask', { id: maskId, maskUnits: 'userSpaceOnUse', x: '-100000', y: '-100000', width: '300000', height: '300000' }, defs);
        const mp = svg('path', { fill: 'none', stroke: '#FFFFFF', 'stroke-width': String(lw + tip * 2 + 8), 'stroke-linecap': 'square', pathLength: '1', 'stroke-dasharray': '1 1', 'stroke-dashoffset': '0' }, mask);
        const ls = String(o('line-style')).toLowerCase();
        const dash = ls === 'dashed' ? (lw * 3) + ' ' + (lw * 2.5) : ls === 'dotted' ? '0.1 ' + (lw * 2.2) : '';
        const p = svg('path', { fill: 'none', stroke: col, 'stroke-width': String(lw), 'stroke-linecap': ls === 'dotted' ? 'round' : 'butt', 'stroke-linejoin': 'round' }, g);
        if (dash) p.setAttribute('stroke-dasharray', dash);
        const ar = String(o('arrow')).toLowerCase();
        if (ar === 'end' || ar === 'both') p.setAttribute('marker-end', 'url(#' + mid + ')');
        if (ar === 'start' || ar === 'both') p.setAttribute('marker-start', 'url(#' + mid + ')');
        const ds = parseFloat(o('dot-size'));
        const dot = ds > 0 ? svg('circle', { r: String(ds), fill: col }, g) : null;
        let lab = null;
        const ltxt = ln.getAttribute('label');
        if (ltxt) {
          lab = document.createElement('div');
          lab.className = 'ucn-label';
          lab.innerHTML = ltxt;
          lab.style.color = color(o('label-color')) || col;
          lab.style.background = color(o('label-bg'));
          lab.style.display = 'none';
          layer.appendChild(lab);
        }
        return {
          ln, se: ln._ucn.se, te: ln._ucn.te, g, p, dot, lab, mask: maskId, mp, shown: false,
          gap: parseFloat(o('gap')), lane: parseInt(ln.getAttribute('lane') || '0', 10),
          path: String(o('path')).toLowerCase(),
          exit: (ln.getAttribute('exit') || 'auto').toLowerCase(), enter: (ln.getAttribute('enter') || 'auto').toLowerCase()
        };
      });

      this._step = 0;
      this._mode = (this.getAttribute('mode') || 'all').toLowerCase();
      this._speed = this.hasAttribute('no-animation') ? 0 : Math.max(0, parseFloat(this.getAttribute('draw-speed')) || 600);
      this._stagger = Math.max(0, parseFloat(this.getAttribute('stagger')) || 300);

      /* 版面改變時重畫 */
      let raf = 0;
      this._sched = () => { if (!raf) raf = requestAnimationFrame(() => { raf = 0; this._layout(); }); };
      window.addEventListener('resize', this._sched);
      document.addEventListener('scroll', this._sched, true);
      document.addEventListener('transitionend', this._sched, true);
      document.addEventListener('animationend', this._sched, true);
      this._ro = new ResizeObserver(this._sched);
      this._ro.observe(document.documentElement);
      this._lines.forEach(L => { this._ro.observe(L.se); this._ro.observe(L.te); });
      this._mo = new MutationObserver(muts => { if (muts.some(m => !layer.contains(m.target))) this._sched(); });
      this._mo.observe(document.body, { subtree: true, childList: true, attributes: true, characterData: true });

      this._keys = {
        next: parseKeys(this.hasAttribute('key-next') ? this.getAttribute('key-next') : 'ctrl+f18'),
        prev: parseKeys(this.hasAttribute('key-prev') ? this.getAttribute('key-prev') : 'ctrl+f19')
      };
      this._onKey = e => {
        if (e.isComposing || e.repeat) return;
        const t = e.target;
        if (t && (t.isContentEditable || /^(INPUT|TEXTAREA|SELECT)$/.test(t.tagName))) return;
        if (matchKeys(this._keys.next, e)) { e.preventDefault(); this.next(); }
        else if (matchKeys(this._keys.prev, e)) { e.preventDefault(); this.prev(); }
      };
      trackHeld();
      document.addEventListener('keydown', this._onKey, true);

      this.setAttribute('data-ready', '');
      this._layout();
      if (this.hasAttribute('open')) this.show();
      (this._pending || []).splice(0).forEach(n => this[n]());
    }

    /* ---------- 幾何 ---------- */
    _side(r, side, gap, lane) {
      const cx = r.left + r.width / 2, cy = r.top + r.height / 2, off = lane * 12;
      if (side === 'left') return { x: r.left - gap, y: cy + off, d: [-1, 0] };
      if (side === 'right') return { x: r.right + gap, y: cy + off, d: [1, 0] };
      if (side === 'top') return { x: cx + off, y: r.top - gap, d: [0, -1] };
      return { x: cx + off, y: r.bottom + gap, d: [0, 1] };
    }

    _route(L, a, b) {
      const sc = [a.left + a.width / 2, a.top + a.height / 2], tc = [b.left + b.width / 2, b.top + b.height / 2];
      const dx = tc[0] - sc[0], dy = tc[1] - sc[1], horiz = Math.abs(dx) >= Math.abs(dy);
      const ex = L.exit !== 'auto' ? L.exit : horiz ? (dx >= 0 ? 'right' : 'left') : (dy >= 0 ? 'bottom' : 'top');
      const en = L.enter !== 'auto' ? L.enter : horiz ? (dx >= 0 ? 'left' : 'right') : (dy >= 0 ? 'top' : 'bottom');
      const p0 = this._side(a, ex, L.gap, L.lane), p1 = this._side(b, en, L.gap, L.lane);
      if (L.path === 'straight') return { d: 'M' + p0.x + ' ' + p0.y + ' L' + p1.x + ' ' + p1.y, p0 };
      if (L.path === 'curve') {
        const k = Math.max(38, Math.hypot(p1.x - p0.x, p1.y - p0.y) * 0.38);
        return { d: 'M' + p0.x + ' ' + p0.y + ' C' + (p0.x + p0.d[0] * k) + ' ' + (p0.y + p0.d[1] * k) + ' ' + (p1.x + p1.d[0] * k) + ' ' + (p1.y + p1.d[1] * k) + ' ' + p1.x + ' ' + p1.y, p0 };
      }
      return { d: this._elbow(p0, p1), p0 };
    }

    /* 直角折線：起點、終點各往外伸一小段，再用水平與垂直線段接起來，轉角稍微圓角 */
    _elbow(p0, p1) {
      const s = 18, h0 = p0.d[0] !== 0, h1 = p1.d[0] !== 0;
      const a0 = { x: p0.x + p0.d[0] * s, y: p0.y + p0.d[1] * s }, a1 = { x: p1.x + p1.d[0] * s, y: p1.y + p1.d[1] * s };
      let pts;
      if (h0 && h1) {
        const forward = p0.d[0] > 0 ? a1.x >= a0.x : a1.x <= a0.x;
        if (forward && p0.d[0] === -p1.d[0]) { const mx = (p0.x + p1.x) / 2; pts = [p0, { x: mx, y: p0.y }, { x: mx, y: p1.y }, p1]; }
        else { const my = (p0.y + p1.y) / 2; pts = [p0, a0, { x: a0.x, y: my }, { x: a1.x, y: my }, a1, p1]; }
      } else if (!h0 && !h1) {
        const forward = p0.d[1] > 0 ? a1.y >= a0.y : a1.y <= a0.y;
        if (forward && p0.d[1] === -p1.d[1]) { const my = (p0.y + p1.y) / 2; pts = [p0, { x: p0.x, y: my }, { x: p1.x, y: my }, p1]; }
        else { const mx = (p0.x + p1.x) / 2; pts = [p0, a0, { x: mx, y: a0.y }, { x: mx, y: a1.y }, a1, p1]; }
      } else if (h0) {
        const c = { x: p1.x, y: p0.y };
        const ok = (c.x - p0.x) * p0.d[0] > 0 && (c.y - p1.y) * p1.d[1] > 0;
        pts = ok ? [p0, c, p1] : [p0, a0, { x: a0.x, y: a1.y }, a1, p1];
      } else {
        const c = { x: p0.x, y: p1.y };
        const ok = (c.y - p0.y) * p0.d[1] > 0 && (c.x - p1.x) * p1.d[0] > 0;
        pts = ok ? [p0, c, p1] : [p0, a0, { x: a1.x, y: a0.y }, a1, p1];
      }
      /* 去掉重複點，轉角用圓角 */
      pts = pts.filter((q, i) => i === 0 || Math.abs(q.x - pts[i - 1].x) + Math.abs(q.y - pts[i - 1].y) > 0.5);
      let d = 'M' + pts[0].x + ' ' + pts[0].y;
      for (let i = 1; i < pts.length - 1; i++) {
        const A = pts[i - 1], B = pts[i], C = pts[i + 1];
        const r = Math.min(8, Math.hypot(B.x - A.x, B.y - A.y) / 2, Math.hypot(C.x - B.x, C.y - B.y) / 2);
        const u = (P, Q) => { const l = Math.hypot(Q.x - P.x, Q.y - P.y) || 1; return { x: (Q.x - P.x) / l, y: (Q.y - P.y) / l }; };
        const u1 = u(B, A), u2 = u(B, C);
        d += ' L' + (B.x + u1.x * r) + ' ' + (B.y + u1.y * r) + ' Q' + B.x + ' ' + B.y + ' ' + (B.x + u2.x * r) + ' ' + (B.y + u2.y * r);
      }
      const z = pts[pts.length - 1];
      return d + ' L' + z.x + ' ' + z.y;
    }

    _layout() {
      if (!this._ready) return;
      const sx = window.scrollX, sy = window.scrollY;
      const de = document.documentElement;
      this._svg.setAttribute('width', String(Math.max(de.scrollWidth, 1)));
      this._svg.setAttribute('height', String(Math.max(de.scrollHeight, 1)));
      this._lines.forEach(L => {
        const ra = L.se.getBoundingClientRect(), rb = L.te.getBoundingClientRect();
        const visible = L.se.isConnected && L.te.isConnected && L.se.getClientRects().length && L.te.getClientRects().length;
        if (!visible || !L.shown) { L.g.style.display = 'none'; if (L.lab) L.lab.style.display = 'none'; return; }
        const off = r => ({ left: r.left + sx, top: r.top + sy, right: r.right + sx, bottom: r.bottom + sy, width: r.width, height: r.height });
        const R = this._route(L, off(ra), off(rb));
        L.g.style.display = '';
        L.p.setAttribute('d', R.d);
        L.mp.setAttribute('d', R.d);
        if (L.dot) { L.dot.setAttribute('cx', String(R.p0.x)); L.dot.setAttribute('cy', String(R.p0.y)); }
        if (L.lab) {
          const len = L.p.getTotalLength(), m = L.p.getPointAtLength(len / 2);
          L.lab.style.display = '';
          L.lab.style.left = m.x + 'px';
          L.lab.style.top = m.y + 'px';
        }
      });
    }

    /* ---------- 顯示與收回 ---------- */
    _reveal(L, delay) {
      L.shown = true;
      this._layout();
      const ms = this._speed;
      if (L.lab) L.lab.classList.remove('ucn-on');
      if (!ms) { L.g.removeAttribute('mask'); if (L.lab) L.lab.classList.add('ucn-on'); return; }
      L.g.setAttribute('mask', 'url(#' + L.mask + ')');
      L.mp.setAttribute('stroke-dashoffset', '1');
      if (L.anim) L.anim.cancel();
      L.anim = L.mp.animate([{ strokeDashoffset: 1 }, { strokeDashoffset: 0 }], { duration: ms, delay: delay || 0, easing: 'ease-in-out', fill: 'forwards' });
      L.anim.onfinish = () => {
        L.mp.setAttribute('stroke-dashoffset', '0');
        L.g.removeAttribute('mask');
        if (L.lab && L.shown) L.lab.classList.add('ucn-on');
      };
    }

    _conceal(L) {
      L.shown = false;
      if (L.anim) { L.anim.cancel(); L.anim = null; }
      if (L.lab) L.lab.classList.remove('ucn-on');
      this._layout();
    }

    _changed() {
      const total = this._lines.length, shown = this._lines.filter(L => L.shown).length;
      this.dispatchEvent(new CustomEvent('ui-connect:change', { bubbles: true, detail: { shown, step: this._step, total } }));
      if (shown === total) this.dispatchEvent(new CustomEvent('ui-connect:end', { bubbles: true, detail: { total } }));
    }

    show() {
      if (!this._ready) { this._queue('show'); return; }
      let k = 0;
      this._lines.forEach(L => { if (!L.shown) this._reveal(L, this._speed ? (k++) * this._stagger : 0); });
      this._step = this._lines.length;
      this._changed();
    }

    hide() {
      if (!this._ready) { this._queue('hide'); return; }
      this._lines.forEach(L => this._conceal(L));
      this._step = 0;
      this._changed();
    }

    toggle() { if (!this._ready) { this._queue('toggle'); return; } if (this._lines.some(L => L.shown)) this.hide(); else this.show(); }

    next() {
      if (!this._ready) { this._queue('next'); return; }
      if (this._mode !== 'step') { this.show(); return; }
      const L = this._lines.find(x => !x.shown);
      if (!L) return;
      this._reveal(L, 0);
      this._step = this._lines.filter(x => x.shown).length;
      this._changed();
    }

    prev() {
      if (!this._ready) { this._queue('prev'); return; }
      const shown = this._lines.filter(x => x.shown);
      const L = shown[shown.length - 1];
      if (!L) return;
      this._conceal(L);
      this._step = shown.length - 1;
      this._changed();
    }

    reset() { this.hide(); }

    /* 還沒建好就被呼叫：記下來，建好後依序執行；有錯誤時不執行 */
    _queue(name) {
      if (this.hasAttribute('data-error')) return;
      (this._pending = this._pending || []).push(name);
    }

    refresh() { this._layout(); }
  }

  customElements.define('ui-connect', UiConnect);
  customElements.define('connect-line', class extends HTMLElement {});
  window.UiConnect = UiConnect;
})();
