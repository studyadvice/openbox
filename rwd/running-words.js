/* =========================================================================
 * running-words.js  <running-words> 點陣字體跑馬燈
 *
 * 把文字用 Noto Sans TC Black 畫出來，取樣成 LED 點陣，一格一格往左或往右跑。
 * 中文、全形符號、英文數字都用同一套字型。不使用 Shadow DOM，樣式與畫布由元件自己建立。
 *
 *   <running-words theme="energetic" direction="left">
 *     歡迎來到雅思口說課，<rw-span theme="pink">Part 1</rw-span> 開始！
 *   </running-words>
 *
 * 標籤
 *   <running-words>   跑馬燈本體，標籤內的文字就是跑馬燈的內容（空白與換行會合併成一個空格）。
 *   <rw-span>         標籤內的文字用另一個顏色，寫 theme 覆蓋整條跑馬燈的 theme，可以只包一個字；
 *                     寫 pause="毫秒"，這段文字的最後一個字出現時停住。
 *
 * 屬性
 *   text         跑馬燈文字；有寫就取代標籤內的內容
 *   theme        亮點顏色，色票名稱或任何 CSS 顏色，預設 energetic
 *   direction    left：文字往左跑（預設）；right：文字往右跑。也接受 rtl（同 left）、ltr（同 right）
 *   rows         點陣行數，預設 28，範圍 7 到 60
 *   dot          點的直徑（px），預設 9
 *   gap          點與點的間距（px），預設 2
 *   speed        每秒跑幾欄，預設 36
 *   cols         可見的欄數；不寫就依容器寬度自動算
 *   bg           底色，預設 background（#0C0D0C）
 *   off-color    沒亮的點的顏色，預設 bg-alternative（#2D2D2D）
 *   shape        circle（預設）或 square
 *   padding      四周內距（px），預設 12
 *   radius       外框圓角（px），預設 8
 *   fit          字高佔點陣行數的比例，預設 0.9
 *   tracking     字與字之間多留幾欄，預設 1
 *   threshold    一格被蓋住多少比例才算亮，0 到 1，預設 0.5
 *   shift        字整體上下移幾行，正數往下，預設 0
 *   pause-at     讓文字在指定的字停下來。寫「第幾個字:毫秒」，多組用逗號分隔，例如 pause-at="5:1500, 10:1000"。
 *                第幾個字依閱讀順序算，標點與空格都算一個字；該字完整出現在畫面上時停住，停完再繼續跑。
 *                兩個方向都適用，每一輪都會停。<rw-span pause="毫秒"> 則是在這段文字的最後一個字出現時停住。
 *   loops        跑幾輪就停，預設 0（一直跑）
 *   loop-delay   每輪之間停多久（ms），預設 0
 *   autoplay     false：載入後不自動開始，要呼叫 play()
 *   font         字型名稱，預設 Noto Sans TC
 *   weight       字重，預設 900（Black）
 *   font-url     載入字型的樣式表網址；預設是 Google Fonts；寫 none 表示不載入，直接用系統字型
 *   顏色屬性都可以寫色票名稱：background、bg-alternative、shell、vanilla、yellow、pink、red、green、blue、
 *   brave、violet、gray、key、calm、quiet、sage、playful、urgent、energetic、dreamy、salmon。
 *
 * 方法：play()、pause()、restart()、setText(文字)
 * 事件：running-words:ready（字型到位、畫面建好）、running-words:pause（停住時，detail 有 index、ms）、
 *       running-words:loop（跑完一輪）、
 *       running-words:end（loops 輪數跑完）。可以用 link-when 串接。
 *
 * 字型從網路載入，錄影前先讓頁面載入完成即可。載入失敗時改用系統的黑體，並在主控台警告一次。
 * ========================================================================= */
(function () {
  'use strict';
  if (customElements.get('running-words')) return;

  const PALETTE = {
    background: '#0C0D0C', 'bg-alternative': '#2D2D2D', base: '#0C0D0C',
    shell: '#C6C7BD', vanilla: '#DBEDD8', yellow: '#E3D322', pink: '#FF91D7',
    red: '#EF6661', green: '#71CD76', blue: '#5DBAE8', brave: '#4F8BFF',
    violet: '#B484E8', gray: '#86877F', key: '#51DBCF', calm: '#A3C4BC',
    quiet: '#8EA4DE', sage: '#96AE76', playful: '#FFA987', urgent: '#FF2E63', energetic: '#B6FF00',
    dreamy: '#C394CD', salmon: '#FFC88A'
  };
  const SS = 5;                 /* 取樣時每格放大的倍數，縮回來時才有平滑的覆蓋率 */
  const FONT_TIMEOUT = 10000;
  const OFF_WORDS = ['false', 'off', 'no', '0'];

  const color = (v, d) => {
    const t = String(v == null ? '' : v).trim();
    if (!t) return d;
    return PALETTE[t.toLowerCase()] || t;
  };
  const num = (v, d, lo, hi) => {
    const n = parseFloat(v);
    if (!Number.isFinite(n)) return d;
    return Math.min(hi == null ? Infinity : hi, Math.max(lo == null ? -Infinity : lo, n));
  };

  const CSS = 'running-words{display:block;box-sizing:border-box;overflow:hidden;line-height:0;}'
    + 'running-words > canvas{display:block;margin:0 auto;}'
    + 'rw-span{display:inline;}';
  function injectStyle() {
    if (document.getElementById('rw-style')) return;
    const s = document.createElement('style');
    s.id = 'rw-style';
    s.textContent = CSS;
    document.head.appendChild(s);
  }

  /* ---------- 字型載入 ---------- */
  const sheets = new Map();
  function loadSheet(url) {
    if (!url) return Promise.resolve(false);
    if (sheets.has(url)) return sheets.get(url);
    const p = new Promise((resolve) => {
      const l = document.createElement('link');
      l.rel = 'stylesheet';
      l.href = url;
      l.onload = () => resolve(true);
      l.onerror = () => resolve(false);
      document.head.appendChild(l);
      setTimeout(() => resolve(false), FONT_TIMEOUT);
    });
    sheets.set(url, p);
    return p;
  }
  async function ensureFont(url, family, weight, text) {
    if (url) await loadSheet(url);
    const spec = weight + ' 32px "' + family + '"';
    try {
      const faces = await Promise.race([
        document.fonts.load(spec, text),
        new Promise((r) => setTimeout(() => r([]), FONT_TIMEOUT))
      ]);
      return !!(faces && faces.length);
    } catch (e) { return false; }
  }

  class RunningWords extends HTMLElement {
    connectedCallback() {
      if (this._inited) { this._layout(); if (this._playing) this.play(); return; }
      const go = () => { if (this.isConnected && !this._inited) this._init(); };
      if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', go, { once: true });
      else go();
    }

    disconnectedCallback() {
      if (!this._inited) return;
      cancelAnimationFrame(this._raf);
      this._raf = 0;
      if (this._ro) this._ro.disconnect();
    }

    static get observedAttributes() {
      return ['text', 'theme', 'rows', 'dot', 'gap', 'cols', 'bg', 'off-color', 'shape', 'padding', 'radius',
        'fit', 'tracking', 'threshold', 'shift', 'font', 'weight', 'font-url', 'direction', 'speed', 'pause-at'];
    }
    attributeChangedCallback() {
      if (!this._inited) return;
      clearTimeout(this._rebuildT);
      this._rebuildT = setTimeout(() => this._boot(), 0);
    }

    /* ---------- 初始化 ---------- */
    _init() {
      injectStyle();
      this._inited = true;
      this._segs = this._readSource();
      this.textContent = '';
      this._canvas = document.createElement('canvas');
      this.appendChild(this._canvas);
      this._acc = 0;
      this._loops = 0;
      this._p = -1;
      this._playing = !OFF_WORDS.includes((this.getAttribute('autoplay') || '').trim().toLowerCase());
      this._ro = new ResizeObserver(() => { if (this._bm) this._layout(); });
      this._ro.observe(this);
      this._boot();
    }

    _readSource() {
      const segs = [];
      const walk = (node, theme, pause) => {
        node.childNodes.forEach((n) => {
          if (n.nodeType === 3) segs.push({ text: n.textContent, theme, pause });
          else if (n.nodeType === 1) {
            const span = n.localName === 'rw-span';
            walk(n, span ? (n.getAttribute('theme') || theme) : theme, span ? num(n.getAttribute('pause'), 0, 0) : pause);
          }
        });
      };
      walk(this, '', 0);
      return this._tidy(segs);
    }

    _tidy(segs) {
      const out = segs.map((s) => ({ text: s.text.replace(/\s+/g, ' '), theme: s.theme, pause: s.pause || 0 }));
      while (out.length && !out[0].text.trim()) out.shift();
      while (out.length && !out[out.length - 1].text.trim()) out.pop();
      if (out.length) {
        out[0].text = out[0].text.replace(/^ /, '');
        out[out.length - 1].text = out[out.length - 1].text.replace(/ $/, '');
      }
      return out;
    }

    setText(str) {
      this._segs = this._tidy([{ text: String(str == null ? '' : str), theme: '', pause: 0 }]);
      this.removeAttribute('text');
      this._boot();
    }

    _cfg() {
      const a = (n) => this.getAttribute(n);
      const family = (a('font') || 'Noto Sans TC').trim();
      const weight = (a('weight') || '900').trim();
      let url = a('font-url');
      if (url == null || !url.trim()) url = 'https://fonts.googleapis.com/css2?family=' + encodeURIComponent(family).replace(/%20/g, '+') + ':wght@' + weight + '&display=swap';
      else if (url.trim().toLowerCase() === 'none') url = '';
      const d = (a('direction') || 'left').trim().toLowerCase();
      return {
        theme: (a('theme') || 'energetic').trim(),
        dir: d === 'right' || d === 'ltr' ? 'right' : 'left',
        rows: Math.round(num(a('rows'), 28, 7, 60)),
        dot: num(a('dot'), 9, 2),
        gap: num(a('gap'), 2, 0),
        speed: num(a('speed'), 36, 1),
        cols: Math.round(num(a('cols'), 0, 0)),
        bg: color(a('bg'), PALETTE.background),
        off: color(a('off-color'), PALETTE['bg-alternative']),
        shape: (a('shape') || 'circle').trim().toLowerCase() === 'square' ? 'square' : 'circle',
        padding: num(a('padding'), 12, 0),
        radius: num(a('radius'), 8, 0),
        fit: num(a('fit'), 0.9, 0.3, 1.5),
        tracking: num(a('tracking'), 1, 0),
        threshold: num(a('threshold'), 0.5, 0.05, 1),
        shift: num(a('shift'), 0),
        loops: Math.round(num(a('loops'), 0, 0)),
        loopDelay: num(a('loop-delay'), 0, 0),
        pauseAt: String(a('pause-at') || ''),
        family, weight, url
      };
    }

    /* ---------- 建立點陣 ---------- */
    async _boot() {
      const tok = (this._tok = (this._tok || 0) + 1);
      const cfg = this._cfg();
      if (this.hasAttribute('text')) this._segs = this._tidy([{ text: this.getAttribute('text'), theme: '', pause: 0 }]);
      const pitch = cfg.dot + cfg.gap;
      this.style.minHeight = (cfg.rows * pitch - cfg.gap + cfg.padding * 2) + 'px';
      this.style.background = cfg.bg;
      this.style.padding = cfg.padding + 'px';
      this.style.borderRadius = cfg.radius + 'px';
      this.style.width = cfg.cols ? 'fit-content' : '';
      this.style.maxWidth = cfg.cols ? '100%' : '';
      this.setAttribute('data-state', 'loading');

      const text = this._segs.map((s) => s.text).join('');
      const ok = await ensureFont(cfg.url, cfg.family, cfg.weight, text || ' ');
      if (tok !== this._tok) return;
      if (!ok && cfg.url && !RunningWords._warned) {
        RunningWords._warned = true;
        console.warn('[running-words] 字型「' + cfg.family + '」載入失敗，改用系統的黑體。');
      }
      this._bm = this._makeBitmap(cfg);
      this._layout();
      this.setAttribute('data-state', 'ready');
      this.dispatchEvent(new CustomEvent('running-words:ready', { bubbles: true }));
      this._acc = 0;
      this._loops = 0;
      this._p = -1;
      this._pi = 0;
      this._waitUntil = 0;
      this._draw(0);
      if (this._playing) { cancelAnimationFrame(this._raf); this._raf = 0; this.play(); }
    }

    _makeBitmap(cfg) {
      const rows = cfg.rows, H = rows * SS;
      const chars = [];
      this._segs.forEach((s) => {
        const list = Array.from(s.text);
        list.forEach((ch, i) => chars.push({ ch, theme: s.theme, pause: i === list.length - 1 ? s.pause : 0 }));
      });
      const themes = [''];
      chars.forEach((o) => { if (!themes.includes(o.theme)) themes.push(o.theme); });
      const palette = [cfg.off].concat(themes.map((t) => color(t || cfg.theme, PALETTE.energetic)));
      if (!chars.length) return { cols: 0, rows, data: new Uint8Array(0), palette, marks: [] };

      const stack = '"' + cfg.family + '","Noto Sans CJK TC","Noto Sans TC","Microsoft JhengHei","PingFang TC",sans-serif';
      const font = cfg.weight + ' ' + (H * cfg.fit) + 'px ' + stack;
      const c = document.createElement('canvas');
      let ctx = c.getContext('2d', { willReadFrequently: true });
      ctx.font = font;
      let x = 0;
      chars.forEach((o) => {
        o.x0 = x;
        x += ctx.measureText(o.ch).width + cfg.tracking * SS;
        o.x1 = x;
      });
      const cols = Math.max(1, Math.ceil(x / SS) - cfg.tracking);
      c.width = cols * SS;
      c.height = H;
      ctx = c.getContext('2d', { willReadFrequently: true });
      ctx.font = font;
      ctx.textBaseline = 'middle';
      ctx.textAlign = 'left';
      ctx.fillStyle = '#FFFFFF';
      const cy = H / 2 + cfg.shift * SS;
      chars.forEach((o) => { if (o.ch !== ' ') ctx.fillText(o.ch, o.x0, cy); });
      const img = ctx.getImageData(0, 0, c.width, H).data;
      const W = c.width, data = new Uint8Array(rows * cols);
      const area = SS * SS * 255;
      let ci = 0;
      for (let col = 0; col < cols; col++) {
        const cx = (col + 0.5) * SS;
        while (ci < chars.length - 1 && cx >= chars[ci].x1) ci++;
        const idx = themes.indexOf(chars[ci].theme) + 1;
        for (let r = 0; r < rows; r++) {
          let sum = 0;
          for (let yy = 0; yy < SS; yy++) {
            const base = ((r * SS + yy) * W + col * SS) * 4 + 3;
            for (let xx = 0; xx < SS; xx++) sum += img[base + xx * 4];
          }
          if (sum / area >= cfg.threshold) data[r * cols + col] = idx;
        }
      }
      /* 每個字佔的欄範圍，以及要停住的字（第幾個字、停幾毫秒），給 _layout 依方向換算成停住的位置 */
      const spans = chars.map((o) => ({
        a: Math.floor(o.x0 / SS),
        b: Math.min(cols, Math.ceil((o.x1 - cfg.tracking * SS) / SS))
      }));
      const marks = [];
      chars.forEach((o, i) => { if (o.pause > 0) marks.push({ n: i + 1, ms: o.pause }); });
      String(cfg.pauseAt).split(/[,;|\s]+/).filter(Boolean).forEach((t) => {
        const m = t.split(':');
        const n = Math.round(parseFloat(m[0])), ms = parseFloat(m[1]);
        if (!(n >= 1 && n <= chars.length) || !(ms > 0)) {
          console.warn('[running-words] pause-at 的「' + t + '」無法使用，請寫「第幾個字:毫秒」，字數範圍是 1 到 ' + chars.length + '。');
          return;
        }
        marks.push({ n, ms });
      });
      return { cols, rows, data, palette, spans, marks };
    }

    /* ---------- 版面與繪製 ---------- */
    _layout() {
      if (!this._bm) return;
      const cfg = this._cfg();
      const pitch = cfg.dot + cfg.gap;
      const avail = this.clientWidth - cfg.padding * 2;
      this._vis = cfg.cols > 0 ? cfg.cols : Math.max(1, Math.floor((avail + cfg.gap) / pitch));
      const cw = this._vis * pitch - cfg.gap, ch = cfg.rows * pitch - cfg.gap;
      const dpr = window.devicePixelRatio || 1;
      const cv = this._canvas;
      cv.width = Math.round(cw * dpr);
      cv.height = Math.round(ch * dpr);
      cv.style.width = cw + 'px';
      cv.style.height = ch + 'px';
      this._dpr = dpr;
      this._pitch = pitch;
      const ds = Math.max(1, Math.round(cfg.dot * dpr));
      this._ds = ds;
      this._sprites = this._bm.palette.map((col) => {
        const s = document.createElement('canvas');
        s.width = s.height = ds;
        const g = s.getContext('2d');
        g.fillStyle = col;
        if (cfg.shape === 'square') g.fillRect(0, 0, ds, ds);
        else { g.beginPath(); g.arc(ds / 2, ds / 2, ds / 2, 0, Math.PI * 2); g.fill(); }
        return s;
      });
      this._dir = cfg.dir;
      /* 字完整出現在畫面上的那一步：往左跑是字的右緣進來，往右跑是字的左緣進來 */
      const bm = this._bm, byStep = new Map();
      (bm.marks || []).forEach((k) => {
        const sp = bm.spans[k.n - 1];
        const step = cfg.dir === 'left' ? sp.b : bm.cols - sp.a;
        byStep.set(step, (byStep.get(step) || 0) + k.ms);
      });
      this._pauses = Array.from(byStep, ([step, ms]) => ({ p: Math.max(1, step), ms })).sort((x, y) => x.p - y.p);
      this._pi = this._pauses.filter((x) => x.p <= Math.max(0, this._p)).length;
      this._acc = Math.min(this._acc, this._vis + this._bm.cols);
      this._draw(Math.max(0, this._p));
    }

    _draw(p) {
      if (!this._sprites) return;
      const bm = this._bm, vis = this._vis, dpr = this._dpr, pitch = this._pitch;
      const g = this._canvas.getContext('2d');
      g.clearRect(0, 0, this._canvas.width, this._canvas.height);
      for (let r = 0; r < bm.rows; r++) {
        const y = Math.round(r * pitch * dpr);
        for (let c = 0; c < vis; c++) {
          const s = this._dir === 'left' ? c - vis + p : c + bm.cols - p;
          const v = s >= 0 && s < bm.cols ? bm.data[r * bm.cols + s] : 0;
          g.drawImage(this._sprites[v], Math.round(c * pitch * dpr), y);
        }
      }
    }

    /* ---------- 播放 ---------- */
    play() {
      this._playing = true;
      if (!this._bm || this._raf) return;
      this._last = 0;
      const tick = (t) => {
        const cfg = this._cfg();
        const total = this._vis + this._bm.cols;
        if (!this._last) this._last = t;
        const dt = Math.min(0.1, (t - this._last) / 1000);
        this._last = t;
        if (this._waitUntil) {
          if (t < this._waitUntil) { this._raf = requestAnimationFrame(tick); return; }
          this._waitUntil = 0;
        }
        this._acc += dt * cfg.speed;
        const pt = this._pauses[this._pi];
        if (pt && this._acc >= pt.p) {
          this._pi++;
          this._acc = pt.p;
          this._p = pt.p;
          this._draw(pt.p);
          this._waitUntil = t + pt.ms;
          this.dispatchEvent(new CustomEvent('running-words:pause', { bubbles: true, detail: { step: pt.p, ms: pt.ms } }));
          this._raf = requestAnimationFrame(tick);
          return;
        }
        const p = Math.min(total, Math.floor(this._acc));
        if (p !== this._p) { this._p = p; this._draw(p); }
        if (this._acc >= total) {
          this._loops++;
          this.dispatchEvent(new CustomEvent('running-words:loop', { bubbles: true, detail: { loops: this._loops } }));
          if (cfg.loops > 0 && this._loops >= cfg.loops) {
            this._raf = 0;
            this._playing = false;
            this.dispatchEvent(new CustomEvent('running-words:end', { bubbles: true, detail: { loops: this._loops } }));
            return;
          }
          this._acc -= total;
          this._p = -1;
          this._pi = 0;
          if (cfg.loopDelay > 0) { this._waitUntil = t + cfg.loopDelay; this._draw(total); }
        }
        this._raf = requestAnimationFrame(tick);
      };
      this._raf = requestAnimationFrame(tick);
    }

    pause() {
      this._playing = false;
      cancelAnimationFrame(this._raf);
      this._raf = 0;
    }

    restart() {
      cancelAnimationFrame(this._raf);
      this._raf = 0;
      this._acc = 0;
      this._loops = 0;
      this._p = -1;
      this._pi = 0;
      this._waitUntil = 0;
      this._draw(0);
      this.play();
    }
  }

  customElements.define('running-words', RunningWords);
  window.RunningWords = RunningWords;
})();
