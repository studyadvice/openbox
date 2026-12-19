/* ui-combo.js：分類、列表、詳細內容三段式的組合面板。
   左側是分類，右側是該分類的列表，底部橫條顯示選取項目的詳細內容。
   只需要輸入文字：<combo-group> 裡一行就是一個項目，用 | 依序分隔名稱、說明、詳細內容。
   「全部」分類、數量、編號、圖示底色都自動產生。theme 一次換整組配色，colors 可以自己寫一到三色。
   語意標籤：<ui-combo> <combo-group> <combo-item>
   單一檔案，CSS 內建，不使用 Shadow DOM。顏色一律實色，不使用透明度。 */
(() => {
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

  if (customElements.get('ui-combo')) return;

  const PALETTE = { base:'#0C0D0C', background:'#0C0D0C', shell:'#C6C7BD', vanilla:'#DBEDD8', yellow:'#E3D322', pink:'#FF91D7', red:'#EF6661', green:'#71CD76', blue:'#5DBAE8', brave:'#4F8BFF', violet:'#B484E8', gray:'#86877F', key:'#51DBCF', calm:'#A3C4BC', quiet:'#8EA4DE', sage:'#96AE76', playful:'#FFA987', urgent:'#FF2E63', energetic:'#B6FF00', dreamy:'#C394CD', salmon:'#FFC88A', 'bg-alternative':'#2D2D2D' };
  const color = v => { const t = String(v || '').trim(); return PALETTE[t.toLowerCase()] || t; };
  const esc = s => String(s == null ? '' : s).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
  const first = s => Array.from(String(s).trim())[0] || '';
  const plain = h => { const d = document.createElement('template'); d.innerHTML = h; return d.content.textContent.trim(); };

  /* 任何 CSS 顏色都先轉成 RGB，再混合成實色 */
  const ctx = document.createElement('canvas').getContext('2d', { willReadFrequently: true });
  const rgb = c => { ctx.fillStyle = '#000'; ctx.fillStyle = color(c); ctx.fillRect(0, 0, 1, 1); return [...ctx.getImageData(0, 0, 1, 1).data].slice(0, 3); };
  /* 兩個實色混合（k＝a 的比例） */
  const mix = (a, b, k) => { const A = rgb(a), B = rgb(b); return '#' + A.map((v, i) => Math.round(v * k + B[i] * (1 - k)).toString(16).padStart(2, '0')).join(''); };
  /* 色塊上的文字：亮色塊配深字，暗色塊配淺字 */
  const ink = c => { const [r, g, b] = rgb(c); return r * 0.299 + g * 0.587 + b * 0.115 > 105 ? '#0C0D0C' : '#DBEDD8'; };
  const valid = c => !!c && CSS.supports('color', color(c));

  /* 主題：依序是第一、第二、第三色。只有兩色時，第三色的位置改用第一色 */
  const THEMES = {
    /* 相近色 */
    ember: ['playful', 'salmon'], lagoon: ['key', 'blue'], cobalt: ['brave', 'quiet'],
    orchid: ['violet', 'pink'], moss: ['green', 'sage'], mono: ['shell', 'calm'],
    /* 雙色 */
    dusk: ['playful', 'violet'], citrus: ['yellow', 'key'], berry: ['pink', 'brave'], tide: ['blue', 'salmon'],
    /* 三色 */
    carnival: ['pink', 'yellow', 'key'], primary: ['red', 'blue', 'yellow'], garden: ['green', 'salmon', 'dreamy'],
    neon: ['energetic', 'pink', 'brave'], festival: ['urgent', 'salmon', 'key']
  };
  const BG = '#0C0D0C';

  const STYLE = `
ui-combo{display:block;max-width:100%;}
ui-combo:not(.cbo-ready){visibility:hidden;}
ui-combo [class^="cbo-"],ui-combo [class*=" cbo-"]{box-sizing:border-box;}
ui-combo .cbo-wrap{background:${BG};border:1px solid var(--cbo-line);border-radius:18px;padding:22px;color:#C6C7BD;font-size:1rem;line-height:1.5;text-align:left;}
ui-combo .cbo-top{display:flex;align-items:center;gap:16px;}
ui-combo .cbo-tile{display:flex;align-items:center;justify-content:center;flex:none;font-weight:800;line-height:1;overflow:hidden;}
ui-combo .cbo-tile .bi{line-height:1;display:block;}
ui-combo .cbo-logo{width:50px;height:50px;border-radius:12px;font-size:1.5rem;}
ui-combo .cbo-heading{flex:1;min-width:0;font-size:1.8rem;font-weight:800;color:#DBEDD8;line-height:1.3;}
ui-combo .cbo-badge{flex:none;border:1px solid var(--cbo-c3);color:var(--cbo-c3);border-radius:20px;padding:5px 18px;font-size:0.9rem;font-weight:700;white-space:nowrap;}
ui-combo .cbo-rule{height:2px;margin:18px 0;background:linear-gradient(90deg,var(--cbo-c1) 0%,var(--cbo-c1) 16%,var(--cbo-c2) 36%,var(--cbo-line) 62%,var(--cbo-line) 100%);}
ui-combo .cbo-body{display:grid;grid-template-columns:var(--cbo-side) minmax(0,1fr);grid-template-rows:minmax(0,1fr);gap:18px;max-height:var(--cbo-max);}
ui-combo .cbo-body.cbo-fixed{height:var(--cbo-max);}
ui-combo .cbo-body.cbo-single{grid-template-columns:minmax(0,1fr);}
ui-combo .cbo-box{background:var(--cbo-panel);border:1px solid var(--cbo-line);border-radius:16px;overflow:hidden;min-height:0;}
ui-combo .cbo-side{display:flex;flex-direction:column;padding:16px 0;}
ui-combo .cbo-cap{flex:none;font-size:0.85rem;font-weight:700;color:var(--cbo-dim);padding:0 20px 10px 20px;}
ui-combo .cbo-groups{flex:1;min-height:0;overflow:auto;scrollbar-width:thin;scrollbar-color:var(--cbo-thumb) var(--cbo-panel);}
ui-combo .cbo-group,ui-combo .cbo-row{display:flex;align-items:center;gap:16px;cursor:pointer;border-left:5px solid var(--cbo-panel);}
ui-combo .cbo-group{padding:9px 16px 9px 15px;}
ui-combo .cbo-group:hover,ui-combo .cbo-row:hover{background:var(--cbo-hover);border-left-color:var(--cbo-hover);}
ui-combo .cbo-group.cbo-on,ui-combo .cbo-row.cbo-on{background:var(--cbo-sel);border-left-color:var(--cbo-c1);}
ui-combo .cbo-group .cbo-tile{width:39px;height:39px;border-radius:10px;font-size:1.15rem;}
ui-combo .cbo-txt{flex:1;min-width:0;}
ui-combo .cbo-name{display:block;font-size:1.05rem;font-weight:700;color:#DBEDD8;line-height:1.35;overflow-wrap:anywhere;}
ui-combo .cbo-sub{display:block;font-size:0.88rem;color:var(--cbo-dim);overflow-wrap:anywhere;}
ui-combo .cbo-tip{flex:none;font-size:0.88rem;color:var(--cbo-dim);line-height:1.6;padding:16px 20px 0 20px;}
ui-combo .cbo-main{display:flex;flex-direction:column;}
ui-combo .cbo-hero{flex:none;display:flex;align-items:center;gap:22px;padding:22px;background:linear-gradient(180deg,var(--cbo-hero),var(--cbo-panel));}
ui-combo .cbo-hero .cbo-tile{width:92px;height:92px;border-radius:16px;font-size:2.6rem;}
ui-combo .cbo-hero b{display:block;font-size:2rem;font-weight:800;color:#DBEDD8;line-height:1.25;overflow-wrap:anywhere;}
ui-combo .cbo-hero span.cbo-count{display:block;font-size:0.95rem;color:#C6C7BD;margin:3px 0 0 0;}
ui-combo .cbo-lists{flex:1 1 auto;min-height:0;display:grid;grid-template-rows:minmax(0,1fr);}
ui-combo .cbo-list{grid-area:1/1;min-width:0;min-height:0;overflow:auto;padding:0 0 12px 0;visibility:hidden;scrollbar-width:thin;scrollbar-color:var(--cbo-thumb) var(--cbo-panel);}
ui-combo .cbo-list.cbo-on{visibility:visible;}
ui-combo .cbo-row{padding:9px 22px 9px 17px;}
ui-combo .cbo-no{flex:none;width:30px;text-align:center;font-size:0.95rem;color:var(--cbo-dim);}
ui-combo .cbo-row .cbo-tile{width:39px;height:39px;border-radius:9px;font-size:1.1rem;}
ui-combo .cbo-row.cbo-on .cbo-name,ui-combo .cbo-row.cbo-on .cbo-no{color:var(--cbo-c1);}
ui-combo .cbo-mark{flex:none;font-size:0.8rem;font-weight:700;color:var(--cbo-c2);background:${BG};border:1px solid var(--cbo-c2);border-radius:12px;padding:1px 12px;white-space:nowrap;}
ui-combo .cbo-detail{display:flex;align-items:flex-start;gap:20px;margin:18px 0 0 0;padding:18px 22px;min-height:101px;}
ui-combo .cbo-detail>.cbo-tile{width:63px;height:63px;border-radius:12px;font-size:1.6rem;}
ui-combo .cbo-detail.cbo-brief{align-items:center;}
ui-combo .cbo-dh{display:flex;flex-wrap:wrap;align-items:baseline;gap:3px 16px;}
ui-combo .cbo-dh b{font-size:1.25rem;font-weight:800;color:#DBEDD8;}
ui-combo .cbo-dh span{font-size:0.95rem;color:var(--cbo-dim);}
ui-combo .cbo-pane{font-size:1.05rem;line-height:1.7;margin:5px 0 0 0;overflow-wrap:anywhere;}
ui-combo .cbo-pane>:last-child{margin-bottom:0;}
`;
  if (!document.getElementById('ui-combo-style')) {
    const s = document.createElement('style'); s.id = 'ui-combo-style'; s.textContent = STYLE;
    document.head.appendChild(s);
  }

  const hasBI = () => [...document.querySelectorAll('link[rel="stylesheet"]')].some(l => /bootstrap-icons/i.test(l.href || '')) ||
    !!(document.fonts && [...document.fonts].some(f => /bootstrap-icons/i.test(f.family)));
  const tileHTML = (icon, text) => {
    const n = String(icon || '').trim();
    if (/^bi-[a-z0-9-]+$/i.test(n)) return hasBI() ? `<i class="bi ${esc(n)}"></i>` : esc(first(text));
    return esc(n || first(text));
  };

  /* 把標籤裡的內容整理成項目：純文字一行一項，<combo-item> 一個一項，可以混寫 */
  function parseItems(root) {
    const out = []; let buf = '';
    const flush = () => {
      buf.split('\n').map(l => l.trim()).filter(Boolean).forEach(line => {
        let icon = '';
        const m = line.match(/^(bi-[a-z0-9-]+)\s+(?=\S)/i);
        if (m) { icon = m[1]; line = line.slice(m[0].length); }
        const p = line.split('|').map(x => x.trim());
        const body = p.slice(2).join(' | ');
        out.push({ icon, name: p[0], note: p[1] || '', body, mark: '', tone: '', nodes: null });
      });
      buf = '';
    };
    [...root.childNodes].forEach(n => {
      if (n.nodeType === 3) { buf += esc(n.data); return; }
      if (n.nodeType !== 1) return;
      const tag = n.localName;
      if (tag === 'combo-group') return;
      if (tag === 'combo-item') {
        flush();
        out.push({
          icon: n.getAttribute('icon') || '', name: esc(n.getAttribute('name') || ''), note: esc(n.getAttribute('note') || ''),
          mark: n.getAttribute('badge') || '', tone: n.getAttribute('color') || '', body: '',
          nodes: n.textContent.trim() || n.children.length ? [...n.childNodes] : null
        });
        return;
      }
      /* 行內標籤（例如 <b>、<c-key>）留在同一行，裡面的換行與 | 不當作分隔 */
      buf += n.outerHTML.replace(/\s*\n\s*/g, ' ').replace(/\|/g, '&#124;');
    });
    flush();
    return out;
  }

  class UiCombo extends HTMLElement {
    static get observedAttributes() { return ['theme', 'colors']; }

    connectedCallback() {
      /* 只初始化一次：被其他元件搬移時不重建 */
      if (this._init) return;
      this._init = true;
      const go = () => this._build();
      if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', go, { once: true });
      else setTimeout(go, 0);
    }
    attributeChangedCallback() { if (this._built) this._paint(); }

    _build() {
      if (this._built) return;
      this._built = true;
      const at = (n, d) => this.hasAttribute(n) ? this.getAttribute(n).trim() : d;
      const px = (n, d) => { const v = parseFloat(at(n, '')); return v > 0 ? v : d; };
      this._unit = at('unit', '項');

      const loose = parseItems(this);
      let groups = [...this.children].filter(c => c.localName === 'combo-group').map(g => ({
        name: g.getAttribute('name') || '', icon: g.getAttribute('icon') || '', note: g.getAttribute('note') || '',
        tone: g.getAttribute('color') || '', items: parseItems(g)
      }));
      const single = !groups.length;
      if (single) groups = [{ name: at('all', '全部'), icon: '', note: '', tone: '', items: loose }];
      else if (loose.length) groups.unshift({ name: '其他', icon: '', note: '', tone: '', items: loose });
      const items = groups.flatMap(g => g.items);
      if (!items.length) console.warn('[ui-combo] 沒有任何項目，請在標籤裡一行寫一個項目。');
      items.forEach((it, i) => { it.i = i; it.text = plain(it.name); });
      this._hasAll = !single && groups.length > 1 && at('all', '全部') !== 'false';
      if (this._hasAll) groups.unshift({ name: at('all', '全部') || '全部', icon: at('all-icon', 'bi-grid-fill'), note: '', tone: '', items });
      this._groups = groups; this._items = items;

      const el = (cls, html) => { const d = document.createElement('div'); d.className = cls; if (html != null) d.innerHTML = html; return d; };
      const wrap = this._wrap = el('cbo-wrap');
      const heading = at('heading', ''), badge = at('badge', ''), icon = at('icon', '');
      if (heading || badge) {
        wrap.append(el('cbo-top', `<div class="cbo-tile cbo-logo" data-c="1">${tileHTML(icon, heading || badge)}</div><div class="cbo-heading">${esc(heading)}</div>${badge ? `<div class="cbo-badge">${esc(badge)}</div>` : ''}`), el('cbo-rule'));
      }
      const body = el('cbo-body' + (single ? ' cbo-single' : '') + (this.hasAttribute('height') ? ' cbo-fixed' : ''));
      body.style.setProperty('--cbo-max', px('height', 620) + 'px');
      body.style.setProperty('--cbo-side', px('side-width', 280) + 'px');

      if (!single) {
        const side = el('cbo-box cbo-side'), cap = at('side-heading', '分類'), tip = at('side-note', '');
        if (cap) side.append(el('cbo-cap', esc(cap)));
        const gs = el('cbo-groups');
        groups.forEach((g, i) => {
          g.el = el('cbo-group', `<div class="cbo-tile" data-g="${i}">${tileHTML(g.icon, g.name)}</div><div class="cbo-txt"><span class="cbo-name">${esc(g.name)}</span><span class="cbo-sub">${g.items.length} ${esc(this._unit)}</span></div>`);
          g.el.addEventListener('click', () => this._openGroup(i, true));
          gs.append(g.el);
        });
        side.append(gs);
        if (tip) side.append(el('cbo-tip', esc(tip)));
        body.append(side);
      }

      const main = el('cbo-box cbo-main'), lists = el('cbo-lists');
      if (!single) { this._hero = el('cbo-hero'); main.append(this._hero); }
      else lists.style.paddingTop = '12px';
      groups.forEach((g, gi) => {
        g.list = el('cbo-list'); g.rows = [];
        const tiles = g.items.some(it => it.icon);
        g.items.forEach((it, i) => {
          const r = el('cbo-row', `<div class="cbo-no">${i + 1}</div>${tiles ? `<div class="cbo-tile" data-i="${it.i}">${tileHTML(it.icon, it.text)}</div>` : ''}<div class="cbo-txt"><span class="cbo-name">${it.name}</span>${it.note ? `<span class="cbo-sub">${it.note}</span>` : ''}</div>${it.mark ? `<div class="cbo-mark">${esc(it.mark)}</div>` : ''}`);
          r.addEventListener('click', () => this._pick(gi, i, true));
          g.rows.push(r); g.list.append(r);
        });
        lists.append(g.list);
      });
      main.append(lists); body.append(main); wrap.append(body);

      const bar = this._bar = el('cbo-box cbo-detail', '<div class="cbo-tile" data-c="3"></div><div class="cbo-txt"><div class="cbo-dh"><b></b><span></span></div></div>');
      items.forEach(it => {
        if (!it.body && !it.nodes) return;
        it.pane = el('cbo-pane', it.body);
        if (it.nodes) it.pane.append(...it.nodes);
        bar.lastElementChild.append(it.pane);
      });
      if (at('detail-bar', '') !== 'false') wrap.append(bar);

      this.replaceChildren(wrap);
      items.forEach(it => { if (it.pane) uivHide(it.pane); });
      this._paint();
      this._seen = new Set();
      this._startAt();
      this.classList.add('cbo-ready');
    }

    /* start="2" 打開第 2 個分類；start="2,3" 打開第 2 個分類的第 3 項。「全部」不算在內 */
    _startAt() {
      const [g, i] = String(this.getAttribute('start') || '').split(',').map(v => parseInt(v, 10));
      const gi = g > 0 ? g - 1 + (this._hasAll ? 1 : 0) : 0;
      const ok = this._groups[gi] ? gi : 0;
      this._g = -1;
      this._pick(ok, i > 0 ? i - 1 : 0, false);
    }

    _paint() {
      const own = (this.getAttribute('colors') || '').trim().split(/[\s,]+(?![^(]*\))/).filter(Boolean).filter(c => {
        if (valid(c)) return true;
        console.warn(`[ui-combo] 認不得顏色「${c}」`); return false;
      }).slice(0, 3);
      const t = (this.getAttribute('theme') || 'ember').trim().toLowerCase();
      if (!own.length && !THEMES[t]) console.warn(`[ui-combo] 沒有「${t}」這組 theme，改用 ember。可用的有：${Object.keys(THEMES).join('、')}`);
      const cs = (own.length ? own : THEMES[t] || THEMES.ember).map(color);
      const c1 = cs[0], c2 = cs[1] || c1, c3 = cs[2] || c1;
      const V = {
        c1, c2, c3, hero: mix(c2, BG, 0.36), panel: mix(c1, BG, 0.05), hover: mix(c1, BG, 0.11), sel: mix(c1, BG, 0.2),
        line: mix('shell', BG, 0.25), thumb: mix('shell', BG, 0.5), dim: mix('shell', BG, 0.77)
      };
      Object.entries(V).forEach(([k, v]) => this._wrap.style.setProperty('--cbo-' + k, v));
      this._cs = cs;
      const fill = (el, c) => { el.style.background = c; el.style.color = ink(c); };
      this._fill = fill;
      /* 只處理自己的色塊，不動詳細內容裡的其他元件 */
      const logo = this._wrap.querySelector(':scope > .cbo-top > .cbo-logo'); if (logo) fill(logo, c1);
      fill(this._bar.firstElementChild, c3);
      const tone = (x, i) => valid(x.tone) ? color(x.tone) : cs[i % cs.length];
      this._groups.forEach((g, i) => {
        if (g.el) fill(g.el.firstElementChild, tone(g, i));
        g.rows.forEach((r, j) => { const tl = r.querySelector(':scope > .cbo-tile'); if (tl) fill(tl, tone(g.items[j], g.items[j].i)); });
      });
      if (this._g >= 0) this._heroTile();
    }
    _heroTile() {
      const g = this._groups[this._g], tl = this._hero && this._hero.firstElementChild;
      if (tl) this._fill(tl, valid(g.tone) ? color(g.tone) : this._cs[1] || this._cs[0]);
    }

    _openGroup(gi, user) {
      if (gi === this._g) return;
      this._pick(gi, 0, user);
    }
    _pick(gi, i, user) {
      const g = this._groups[gi]; if (!g) return;
      if (gi !== this._g) {
        this._g = gi;
        this._groups.forEach((x, k) => { x.list.classList.toggle('cbo-on', k === gi); if (x.el) x.el.classList.toggle('cbo-on', k === gi); });
        g.list.scrollTop = 0;
        if (this._hero) {
          this._hero.innerHTML = `<div class="cbo-tile">${tileHTML(g.icon, g.name)}</div><div class="cbo-txt"><b>${esc(g.name)}</b><span class="cbo-count">${g.items.length} ${esc(this._unit)}${g.note ? ' · ' + esc(g.note) : ''}</span></div>`;
          this._heroTile();
        }
      }
      i = Math.min(Math.max(0, i), g.items.length - 1);
      this._i = i;
      const it = g.items[i];
      g.rows.forEach((r, k) => r.classList.toggle('cbo-on', k === i));
      const tile = this._bar.firstElementChild, dh = this._bar.querySelector('.cbo-dh');
      this._items.forEach(x => { if (x.pane && x !== it) uivHide(x.pane); });
      if (!it) { uivHide(this._bar); return; }
      tile.innerHTML = it.icon ? tileHTML(it.icon, it.text) : String(i + 1);
      dh.firstElementChild.innerHTML = it.name;
      dh.lastElementChild.innerHTML = it.note;
      this._bar.classList.toggle('cbo-brief', !it.pane);
      if (it.pane) uivShow(it.pane);
      /* 只捲動列表本身，不捲動整個頁面 */
      const r = g.rows[i], L = g.list, a = r.offsetTop - L.offsetTop;
      if (a < L.scrollTop) L.scrollTop = a;
      else if (a + r.offsetHeight > L.scrollTop + L.clientHeight) L.scrollTop = a + r.offsetHeight - L.clientHeight;

      const before = this._seen.size;
      this._seen.add(it.i);
      if (!user) return;
      this.dispatchEvent(new CustomEvent('ui-combo:select', { bubbles: true, detail: { group: g.name, index: i + 1, name: it.text } }));
      if (before < this._items.length && this._seen.size === this._items.length) this.dispatchEvent(new CustomEvent('ui-combo:done', { bubbles: true }));
    }

    /* ── 給 link-when 或程式使用 ── */
    select(n) { if (this._built) { const i = parseInt(n, 10); if (i > 0 && i <= this._groups[this._g].items.length) this._pick(this._g, i - 1, true); } }
    next() { if (this._built && this._i < this._groups[this._g].items.length - 1) this._pick(this._g, this._i + 1, true); }
    prev() { if (this._built && this._i > 0) this._pick(this._g, this._i - 1, true); }
    open(name) { if (this._built) { const i = this._groups.findIndex(g => g.name === String(name).trim()); if (i >= 0) this._openGroup(i, true); else console.warn(`[ui-combo] 找不到分類「${name}」`); } }
    reset() { if (this._built) { this._seen.clear(); this._startAt(); } }
  }

  ['combo-group', 'combo-item'].forEach(t => { if (!customElements.get(t)) customElements.define(t, class extends HTMLElement {}); });
  customElements.define('ui-combo', UiCombo);
  window.UiCombo = {
    colors: PALETTE, themes: THEMES,
    select: (el, n) => el && el.select(n), open: (el, name) => el && el.open(name),
    next: el => el && el.next(), prev: el => el && el.prev(), reset: el => el && el.reset()
  };

  /* 支援 <link-when event="done">：每一個項目都看過時觸發。link-when.js 先載入或後載入都可以 */
  const reg = () => { const L = window.LinkWhen; if (L && L.doneEvents && !L.doneEvents['ui-combo']) L.doneEvents['ui-combo'] = 'ui-combo:done'; };
  reg(); customElements.whenDefined('link-when').then(reg);
})();

/* 色名標籤 <c-key> 等，與其他元件共用同一段 */
(function () {
  'use strict';
  if (typeof document === 'undefined' || document.getElementById('ui-color-tags')) return;
  var COLORS = { shell:'#C6C7BD', vanilla:'#DBEDD8', yellow:'#E3D322', pink:'#FF91D7', red:'#EF6661', green:'#71CD76', blue:'#5DBAE8', brave:'#4F8BFF', violet:'#B484E8', gray:'#86877F', key:'#51DBCF', calm:'#A3C4BC', quiet:'#8EA4DE', sage:'#96AE76', playful:'#FFA987', urgent:'#FF2E63', energetic:'#B6FF00', dreamy:'#C394CD', salmon:'#FFC88A' };
  var css = [];
  Object.keys(COLORS).forEach(function (k) { css.push('c-' + k + '{color:' + COLORS[k] + '}'); });
  var s = document.createElement('style'); s.id = 'ui-color-tags'; s.textContent = css.join('\n');
  (document.head || document.documentElement).appendChild(s);
  if (typeof window !== 'undefined' && !window.UiColorTags) { window.UiColorTags = { colors: COLORS }; }
})();
