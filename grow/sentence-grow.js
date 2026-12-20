/* sentence-grow：文法九宮格「句子長大器」
   左邊是九宮格骨架，模擬滑鼠點一格，箭頭指向句子，句子同時長出對應的語塊。
   用法：
   <sentence-grow autoplay>
     <grow-part>Young people</grow-part>
     <grow-part cell="adj-2" step="1">living in big cities</grow-part>
     <grow-part>.</grow-part>
   </sentence-grow>
*/
(function () {
  if (customElements.get('sentence-grow')) return;

  var BASE_COLS = [
    { key: 'noun', name: '名詞', color: '#5DBAE8' },
    { key: 'adj', name: '形容詞', color: '#FF91D7' },
    { key: 'adv', name: '副詞', color: '#E3D322' }
  ];
  var ROWS = ['單字', '片語', '子句'];
  var PALETTE = { background: '#0C0D0C', 'bg-alternative': '#2D2D2D', shell: '#C6C7BD', vanilla: '#DBEDD8', yellow: '#E3D322', pink: '#FF91D7', red: '#EF6661', green: '#71CD76', blue: '#5DBAE8', brave: '#4F8BFF', violet: '#B484E8', key: '#51DBCF', calm: '#A3C4BC', quiet: '#8EA4DE', sage: '#96AE76', playful: '#FFA987', urgent: '#FF2E63', energetic: '#B6FF00', dreamy: '#C394CD', salmon: '#FFC88A' };
  function pickColor(v, fallback) { if (!v) return fallback; v = String(v).trim(); return PALETTE[v.toLowerCase()] || v; }
  var uid = 0;
  var PUNCT = /^[,.;:!?)]/;

  var CSS = `
sentence-grow{display:block;position:relative;background:#0C0D0C;color:#DBEDD8;border-radius:20px;padding:50px 60px;font-family:'Noto Sans TC','Noto Sans CJK TC',sans-serif;overflow:hidden}
sentence-grow grow-part{display:none}
.sg-top{display:flex;justify-content:space-between;align-items:center;margin-bottom:30px;gap:20px}
.sg-headline{font-size:1.6rem;font-weight:900;color:#FFFFFF;margin:0}
.sg-replay{background:#2D2D2D;color:#DBEDD8;border:2px solid #C6C7BD;border-radius:999px;padding:8px 22px;font-size:.95rem;cursor:pointer;font-family:inherit}
.sg-replay:hover{border-color:#5DBAE8;color:#5DBAE8}
.sg-body{display:grid;grid-template-columns:minmax(360px,1fr) 1.7fr;gap:70px;align-items:center}
.sg-grid{display:grid;grid-template-columns:80px repeat(3,1fr);grid-auto-rows:minmax(90px,auto);gap:10px}
.sg-grid .sg-ch{display:flex;align-items:center;justify-content:center;font-weight:900;font-size:1.15rem;min-height:50px}
.sg-grid .sg-rh{display:flex;align-items:center;justify-content:center;font-weight:700;font-size:1.05rem;color:#FFFFFF;background:#2D2D2D;border-radius:12px}
.sg-cell{background:#2D2D2D;border:3px solid #2D2D2D;border-radius:12px;display:flex;align-items:center;justify-content:center;font-family:Inter,sans-serif;font-size:.95rem;color:#C6C7BD;transition:background .3s,border-color .3s,color .3s,transform .3s}
.sg-cell.sg-on{transform:scale(1.06)}
.sg-cell.sg-used{color:#0C0D0C}
.sg-sentence{font-family:Inter,'Noto Sans TC',sans-serif;font-size:2.1rem;line-height:1.3;color:#FFFFFF;font-weight:600}
.sg-part{display:inline-block;position:relative;white-space:nowrap;vertical-align:top;line-height:1.3;margin-top:.7em;margin-bottom:.7em;overflow:visible;max-width:1500px;opacity:1;transition:max-width .6s ease,opacity .5s ease,margin-left .5s ease,color .3s}
.sg-part.sg-sp{margin-left:.28em}
.sg-part.sg-closed{max-width:0;opacity:0;margin-left:0;overflow:hidden}
.sg-part.sg-done{white-space:normal;max-width:none}
.sg-part.sg-chunk::after{content:'';position:absolute;left:0;right:0;bottom:-6px;height:5px;background:currentColor;border-radius:3px}
.sg-code{position:absolute;left:50%;top:100%;transform:translateX(-50%);margin-top:15px;font-size:.85rem;font-weight:700;color:#0C0D0C;padding:1px 10px;border-radius:999px;line-height:1.5;white-space:nowrap;opacity:0;transition:opacity .5s}
.sg-part.sg-done .sg-code{opacity:1}
.sg-swap{transition:opacity .3s}
.sg-svg{position:absolute;left:0;top:0;pointer-events:none;overflow:visible}
.sg-svg path.sg-arrow{fill:none;stroke-width:3;stroke-linecap:round;transition:opacity .3s}
.sg-cursor{position:absolute;left:0;top:0;width:30px;height:30px;pointer-events:none;z-index:3;transition:transform .7s cubic-bezier(.5,0,.3,1),opacity .3s;opacity:0}
.sg-ripple{position:absolute;width:20px;height:20px;margin:-10px 0 0 -10px;border-radius:50%;border:3px solid #FFFFFF;pointer-events:none;z-index:2;animation:sg-ripple .6s ease-out forwards}
@keyframes sg-ripple{from{transform:scale(.3);opacity:1}to{transform:scale(2.6);opacity:0}}
`;
  function injectCSS() {
    if (document.getElementById('sentence-grow-css')) return;
    var s = document.createElement('style');
    s.id = 'sentence-grow-css';
    s.textContent = CSS;
    document.head.appendChild(s);
  }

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

  var NS = 'http://www.w3.org/2000/svg';
  var CURSOR_SVG = '<svg viewBox="0 0 30 30" width="30" height="30"><path d="M5 3 L5 25 L11 19 L15 28 L19 26 L15 17 L23 17 Z" fill="#FFFFFF" stroke="#0C0D0C" stroke-width="2" stroke-linejoin="round"/></svg>';

  function parseCell(v) {
    var m = String(v || '').trim().toLowerCase().match(/^(noun|adj|adv)-([123])$/);
    if (!m) return null;
    var ci = BASE_COLS.findIndex(function (c) { return c.key === m[1]; });
    return { col: ci, row: Number(m[2]) - 1 };
  }

  class SentenceGrow extends HTMLElement {
    connectedCallback() {
      if (this._built) return;
      injectCSS();
      var self = this;
      requestAnimationFrame(function () { self._build(); });
    }
    disconnectedCallback() { this._stop(); if (this._io) this._io.disconnect(); }

    _speed() { var s = parseFloat(this.getAttribute('speed')); return s > 0 ? s : 1; }
    _t(ms) { return ms / this._speed(); }

    _build() {
      if (this._built) return;
      this._built = true;
      var self = this;
      var me = this;
      var COLS = this._cols = BASE_COLS.map(function (c) { return { key: c.key, name: c.name, color: pickColor(me.getAttribute(c.key + '-color'), c.color) }; });
      this._uid = ++uid;
      this._parts = Array.from(this.querySelectorAll('grow-part')).map(function (p) {
        var cell = parseCell(p.getAttribute('cell'));
        return {
          text: p.textContent.trim(),
          step: parseInt(p.getAttribute('step'), 10) || 0,
          cell: cell,
          code: p.getAttribute('code') || (cell ? (cell.col + 1) + '-' + (cell.row + 1) : ''),
          becomes: p.getAttribute('becomes'),
          when: parseInt(p.getAttribute('when'), 10) || 0
        };
      });
      this._steps = Array.from(new Set(this._parts.filter(function (p) { return p.step; }).map(function (p) { return p.step; }))).sort(function (a, b) { return a - b; });
      this.innerHTML = '';

      var top = document.createElement('div'); top.className = 'sg-top';
      var h = document.createElement('p'); h.className = 'sg-headline'; h.textContent = this.getAttribute('headline') || '';
      var btn = document.createElement('button'); btn.type = 'button'; btn.className = 'sg-replay'; btn.textContent = this.getAttribute('replay-text') || '重播';
      btn.addEventListener('click', function () { self.play(); });
      top.appendChild(h);
      var noReplay = this.getAttribute('replay') === 'false';
      if (!noReplay) top.appendChild(btn);
      if (noReplay && !h.textContent) top.style.display = 'none';

      var body = document.createElement('div'); body.className = 'sg-body';
      var grid = document.createElement('div'); grid.className = 'sg-grid';
      grid.appendChild(document.createElement('div'));
      COLS.forEach(function (c) {
        var d = document.createElement('div'); d.className = 'sg-ch'; d.textContent = c.name; d.style.color = c.color; grid.appendChild(d);
      });
      this._cells = [];
      ROWS.forEach(function (r, ri) {
        var rh = document.createElement('div'); rh.className = 'sg-rh'; rh.textContent = r; grid.appendChild(rh);
        self._cells[ri] = [];
        COLS.forEach(function (c, ci) {
          var cell = document.createElement('div'); cell.className = 'sg-cell'; cell.textContent = (ci + 1) + '-' + (ri + 1);
          grid.appendChild(cell); self._cells[ri][ci] = cell;
        });
      });
      var sent = document.createElement('div'); sent.className = 'sg-sentence';
      this._parts.forEach(function (p) {
        var s = document.createElement('span'); s.className = 'sg-part';
        var t = document.createElement('span'); t.className = 'sg-swap'; t.textContent = p.text;
        s.appendChild(t);
        if (p.cell) {
          var color = COLS[p.cell.col].color;
          var tag = document.createElement('span'); tag.className = 'sg-code'; tag.textContent = p.code; tag.style.background = color;
          s.appendChild(tag);
        }
        p.el = s; p.txt = t;
        sent.appendChild(s);
      });
      body.appendChild(grid); body.appendChild(sent);

      this._svg = document.createElementNS(NS, 'svg'); this._svg.setAttribute('class', 'sg-svg');
      var defs = document.createElementNS(NS, 'defs');
      COLS.forEach(function (c) {
        var m = document.createElementNS(NS, 'marker');
        m.setAttribute('id', 'sg-head-' + self._uid + '-' + c.key); m.setAttribute('viewBox', '0 0 10 10');
        m.setAttribute('refX', '8'); m.setAttribute('refY', '5'); m.setAttribute('markerWidth', '7'); m.setAttribute('markerHeight', '7'); m.setAttribute('orient', 'auto-start-reverse');
        var pth = document.createElementNS(NS, 'path'); pth.setAttribute('d', 'M0 0 L10 5 L0 10 Z'); pth.setAttribute('fill', c.color);
        m.appendChild(pth); defs.appendChild(m);
      });
      this._svg.appendChild(defs);

      this._cursor = document.createElement('div'); this._cursor.className = 'sg-cursor'; this._cursor.innerHTML = CURSOR_SVG;

      this.appendChild(top); this.appendChild(body); this.appendChild(this._svg); this.appendChild(this._cursor);
      this._grid = grid; this._sent = sent;
      this._reset();

      if (this.hasAttribute('autoplay')) {
        this._io = new IntersectionObserver(function (es) {
          es.forEach(function (e) {
            if (e.isIntersecting && !uivHidden(self) && !self._played) { self._played = true; self.play(); }
          });
        }, { threshold: 0.6 });
        this._io.observe(this);
      } else {
        this.addEventListener('click', function (e) {
          if (e.target.closest('.sg-replay')) return;
          if (!self._running && !self._played) { self._played = true; self.play(); }
        });
      }
    }

    _stop() { this._token = (this._token || 0) + 1; this._running = false; }

    _reset() {
      var self = this;
      this._parts.forEach(function (p) {
        p.el.classList.remove('sg-done', 'sg-chunk');
        p.el.style.color = '';
        p.txt.textContent = p.text;
        if (p.step) p.el.classList.add('sg-closed'); else { p.el.classList.remove('sg-closed'); p.el.classList.add('sg-done'); }
      });
      this._cells.forEach(function (r) { r.forEach(function (c) { c.classList.remove('sg-on', 'sg-used'); c.style.background = ''; c.style.borderColor = ''; c.style.color = ''; }); });
      Array.from(this._svg.querySelectorAll('path.sg-arrow')).forEach(function (a) { a.remove(); });
      this._cursor.style.opacity = '0';
      this._spacing();
      requestAnimationFrame(function () { self._placeCursorHome(); });
    }

    _spacing() {
      var seen = false;
      this._parts.forEach(function (p) {
        var open = !p.el.classList.contains('sg-closed');
        var txt = p.txt.textContent;
        p.el.classList.toggle('sg-sp', open && seen && !PUNCT.test(txt));
        if (open) seen = true;
      });
    }

    _rel(el) {
      var r = el.getBoundingClientRect(), o = this.getBoundingClientRect();
      return { x: r.left - o.left, y: r.top - o.top, w: r.width, h: r.height };
    }

    _placeCursorHome() {
      var g = this._rel(this._grid);
      this._cursor.style.transition = 'none';
      this._cursor.style.transform = 'translate(' + (g.x + g.w * 0.6) + 'px,' + (g.y + g.h + 30) + 'px)';
      void this._cursor.offsetWidth;
      this._cursor.style.transition = '';
    }

    _wait(ms, tk) {
      var self = this;
      return new Promise(function (res, rej) { setTimeout(function () { if (tk !== self._token) rej('stop'); else res(); }, self._t(ms)); });
    }

    play() {
      var self = this;
      if (!this._built) return;
      this._stop();
      var tk = this._token;
      this._reset();
      this._running = true;
      var delay = parseInt(this.getAttribute('delay'), 10);
      if (isNaN(delay)) delay = 800;
      var chain = this._wait(delay, tk).then(function () { self._cursor.style.opacity = '1'; return self._wait(300, tk); });
      this._steps.forEach(function (n) { chain = chain.then(function () { return self._runStep(n, tk); }); });
      chain.then(function () {
        self._running = false;
        self._cursor.style.opacity = '0';
        self.dispatchEvent(new CustomEvent('sentence-grow-done', { bubbles: true }));
        if (self.hasAttribute('loop')) return self._wait(2500, tk).then(function () { if (tk === self._token) self.play(); });
      }).catch(function () {});
    }

    _runStep(n, tk) {
      var self = this;
      var COLS = this._cols;
      var parts = this._parts.filter(function (p) { return p.step === n; });
      var lead = parts.find(function (p) { return p.cell; }) || parts[0];
      var col = lead.cell ? COLS[lead.cell.col] : COLS[0];
      var cell = lead.cell ? this._cells[lead.cell.row][lead.cell.col] : null;
      var cr = cell ? this._rel(cell) : null;
      if (cr) {
        this._cursor.style.transitionDuration = this._t(700) + 'ms';
        this._cursor.style.transform = 'translate(' + (cr.x + cr.w / 2 - 6) + 'px,' + (cr.y + cr.h / 2 - 3) + 'px)';
      }
      return this._wait(750, tk).then(function () {
        if (cr) {
          var rp = document.createElement('div'); rp.className = 'sg-ripple';
          rp.style.left = (cr.x + cr.w / 2) + 'px'; rp.style.top = (cr.y + cr.h / 2) + 'px'; rp.style.borderColor = col.color;
          self.appendChild(rp); setTimeout(function () { rp.remove(); }, 700);
          cell.classList.add('sg-on', 'sg-used'); cell.style.background = col.color; cell.style.borderColor = col.color;
        }
        self._parts.forEach(function (p) {
          if (p.when === n && p.becomes != null) {
            p.txt.style.opacity = '0';
            setTimeout(function () { p.txt.textContent = p.becomes; p.txt.style.opacity = '1'; self._spacing(); }, self._t(300));
          }
        });
        parts.forEach(function (p) {
          p.el.classList.remove('sg-closed');
          if (p.cell) { p.el.classList.add('sg-chunk'); p.el.style.color = COLS[p.cell.col].color; }
        });
        self._spacing();
        return self._wait(650, tk);
      }).then(function () {
        parts.forEach(function (p) { p.el.classList.add('sg-done'); });
        if (cell) cell.classList.remove('sg-on');
        if (!cr) return self._wait(600, tk);
        var o = self.getBoundingClientRect();
        self._svg.setAttribute('width', o.width); self._svg.setAttribute('height', o.height);
        var tr = self._rel(lead.el);
        var fx = cr.x + cr.w, fy = cr.y + cr.h / 2;
        var tx = tr.x + Math.min(tr.w / 2, 60), ty = tr.y - 8;
        var d = 'M' + fx + ' ' + fy + ' C' + (fx + (tx - fx) * 0.55) + ' ' + fy + ', ' + tx + ' ' + (ty - 90) + ', ' + tx + ' ' + ty;
        var a = document.createElementNS(NS, 'path');
        a.setAttribute('class', 'sg-arrow'); a.setAttribute('d', d); a.setAttribute('stroke', col.color);
        a.setAttribute('marker-end', 'url(#sg-head-' + self._uid + '-' + col.key + ')');
        self._svg.appendChild(a);
        var len = a.getTotalLength();
        a.style.strokeDasharray = len; a.style.strokeDashoffset = len;
        a.getBoundingClientRect();
        a.style.transition = 'stroke-dashoffset ' + self._t(500) + 'ms ease, opacity .3s';
        a.style.strokeDashoffset = '0';
        return self._wait(1600, tk).then(function () {
          a.style.opacity = '0';
          setTimeout(function () { a.remove(); }, 350);
          return self._wait(300, tk);
        });
      });
    }
  }

  customElements.define('sentence-grow', SentenceGrow);
  if (!customElements.get('grow-part')) customElements.define('grow-part', class extends HTMLElement {});
  window.SentenceGrowUtil = { uivShow: uivShow, uivHide: uivHide, uivHidden: uivHidden, uivSave: uivSave, uivRestore: uivRestore };
})();
