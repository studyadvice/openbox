/* table-origin.js：表格出場動畫。
   先在通用的文件、試算表或資料庫畫面裡演示一張表格怎麼產生，演完畫面淡出，再顯示真正的 <mini-table>。
   from 控制畫面：doc（文件，預設）、sheet（試算表）、db（資料庫）；也接受 word、excel、access 當別名。
   資料只寫一次：表格內容來自包在裡面的 <mini-table>，演示畫面依它畫出的表格產生。
   演完後 mini-table 原地顯示；寫 target 時搬到指定的元素或 <ui-cards> 的 <card-item>。
   語意標籤：<table-origin> <origin-text>
   需要載入 mini/mini-table.js（載入順序不拘）。單一檔案，CSS 內建，不使用 Shadow DOM。
   顏色一律實色，不使用透明度；只有最後的轉場用淡出淡入。畫面是自創的通用介面，不模仿任何真實產品。 */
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

  if (customElements.get('table-origin')) return;

  const PALETTE = { base:'#0C0D0C', shell:'#C6C7BD', vanilla:'#DBEDD8', yellow:'#E3D322', pink:'#FF91D7', red:'#EF6661', green:'#71CD76', blue:'#5DBAE8', indigo:'#778CE1', violet:'#B484E8', gray:'#86877F', key:'#51DBCF', calm:'#A3C4BC', quiet:'#8EA4DE', playful:'#FFA987', urgent:'#FF2E63', energetic:'#B6FF00', dreamy:'#C394CD', salmon:'#FFC88A', 'bg-alternative':'#2D2D2D' };
  const color = v => { if (!v) return ''; const t = String(v).trim(); return PALETTE[t.toLowerCase()] || t; };
  const num = (v, d) => { const n = parseFloat(v); return Number.isFinite(n) ? n : d; };
  const clamp = (v, a, b) => Math.min(b, Math.max(a, v));
  const hex = h => { h = String(h).replace('#', ''); if (h.length === 3) h = h.split('').map(c => c + c).join(''); return [0, 1, 2].map(i => parseInt(h.slice(i * 2, i * 2 + 2), 16) || 0); };
  /* 兩個實色混合（k＝a 的比例），用來算深淺 */
  const mix = (a, b, k) => { const A = hex(a), B = hex(b); return '#' + A.map((v, i) => Math.round(v * k + B[i] * (1 - k)).toString(16).padStart(2, '0')).join(''); };
  const esc = s => String(s == null ? '' : s).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
  const wait = ms => new Promise(r => setTimeout(r, ms));
  /* 欄號轉字母：1 → A，27 → AA */
  const letters = n => { let s = ''; while (n > 0) { const m = (n - 1) % 26; s = String.fromCharCode(65 + m) + s; n = Math.floor((n - 1) / 26); } return s; };

  const MODES = { doc: 'doc', word: 'doc', sheet: 'sheet', excel: 'sheet', db: 'db', access: 'db' };
  const ACCENT = { doc: 'blue', sheet: 'green', db: 'violet' };

  const sv = (w, h, body) => `<svg class="to-svg" viewBox="0 0 20 20" width="${w}" height="${h}">${body}</svg>`;
  const I = {
    doc: sv(18, 18, '<path d="M5 2H12L16 6V18H5Z" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linejoin="round"/><path d="M7.5 9H13.5M7.5 12H13.5M7.5 15H11" stroke="currentColor" stroke-width="1.6" stroke-linecap="round"/>'),
    sheet: sv(18, 18, '<rect x="2.5" y="3" width="15" height="15" rx="1.5" fill="none" stroke="currentColor" stroke-width="1.8"/><path d="M2.5 8H17.5M2.5 13H17.5M8 3V18" stroke="currentColor" stroke-width="1.6"/>'),
    db: sv(18, 18, '<ellipse cx="10" cy="5" rx="6.5" ry="2.5" fill="none" stroke="currentColor" stroke-width="1.8"/><path d="M3.5 5V15C3.5 16.5 6.5 17.5 10 17.5C13.5 17.5 16.5 16.5 16.5 15V5M3.5 10C3.5 11.5 6.5 12.5 10 12.5C13.5 12.5 16.5 11.5 16.5 10" fill="none" stroke="currentColor" stroke-width="1.6"/>'),
    table: sv(16, 16, '<rect x="2.5" y="3" width="15" height="13" rx="1" fill="none" stroke="currentColor" stroke-width="1.8"/><path d="M2.5 7.5H17.5M2.5 11.5H17.5M8 7.5V16" stroke="currentColor" stroke-width="1.5"/>'),
    min: sv(12, 12, '<path d="M3 10H17" stroke="currentColor" stroke-width="2"/>'),
    max: sv(12, 12, '<rect x="3" y="3" width="13" height="13" fill="none" stroke="currentColor" stroke-width="2"/>'),
    close: sv(12, 12, '<path d="M3 3L17 17M17 3L3 17" stroke="currentColor" stroke-width="2"/>'),
    alL: sv(16, 16, '<path d="M3 5H17M3 9H12M3 13H17M3 17H12" stroke="currentColor" stroke-width="1.8"/>'),
    alC: sv(16, 16, '<path d="M3 5H17M5.5 9H15.5M3 13H17M5.5 17H15.5" stroke="currentColor" stroke-width="1.8"/>'),
    alR: sv(16, 16, '<path d="M3 5H17M8 9H17M3 13H17M8 17H17" stroke="currentColor" stroke-width="1.8"/>'),
    sum: sv(16, 16, '<path d="M15 3H5L11 10L5 17H15" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linejoin="round"/>'),
    sortA: sv(16, 16, '<path d="M6 3V17M3 13L6 17L9 13" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linejoin="round"/><path d="M12 6H17M12 10H16M12 15H15" stroke="currentColor" stroke-width="1.6"/>'),
    filter: sv(16, 16, '<path d="M3 3H17L11.5 10V16L8.5 17.5V10Z" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linejoin="round"/>'),
    key: sv(16, 16, '<circle cx="6.5" cy="10" r="3.5" fill="none" stroke="currentColor" stroke-width="1.8"/><path d="M10 10H17.5M15 10V13M17.5 10V12.5" stroke="currentColor" stroke-width="1.8"/>'),
    prev: sv(10, 10, '<path d="M13 3L6 10L13 17" fill="none" stroke="currentColor" stroke-width="2.5"/>'),
    next: sv(10, 10, '<path d="M7 3L13 10L7 17" fill="none" stroke="currentColor" stroke-width="2.5"/>'),
    cur: sv(10, 10, '<path d="M6 3L15 10L6 17Z" fill="currentColor"/>')
  };

  /* 紙張：vanilla 底、base 字；介面外框：base 與 bg-alternative */
  const PAPER = PALETTE.vanilla, INK = PALETTE.base, ALT = PALETTE['bg-alternative'];
  const GRID = mix(PAPER, INK, 0.78), HEADC = mix(PAPER, INK, 0.88), DESK = mix(ALT, INK, 0.6), MUTED = mix(PALETTE.shell, ALT, 0.6);

  const STYLE = `
table-origin{display:block;position:relative;max-width:100%;}
table-origin > origin-text{display:none;}
table-origin:not([data-shown]) > mini-table{display:none;}
table-origin [class^="to-"],table-origin [class*=" to-"]{box-sizing:border-box;}
table-origin .to-svg{display:block;}
table-origin .to-wrap{position:relative;overflow:hidden;border-radius:10px;width:100%;}
table-origin .to-wrap.to-off{display:none;}
table-origin .to-stage{position:absolute;left:0;top:0;transform-origin:0 0;background:${INK};color:${PALETTE.shell};line-height:1.5;user-select:none;-webkit-user-select:none;text-align:left;font-size:1rem;}
table-origin .to-stage.to-click{cursor:pointer;}
table-origin .to-title{height:36px;display:flex;align-items:center;gap:10px;padding:0 16px;background:${INK};font-size:0.85rem;}
table-origin .to-title .to-app{width:26px;height:26px;border-radius:6px;background:var(--to-accent);color:${INK};display:flex;align-items:center;justify-content:center;flex:none;}
table-origin .to-title .to-fname{flex:1;min-width:0;white-space:nowrap;overflow:hidden;text-overflow:ellipsis;color:${PALETTE.vanilla};}
table-origin .to-title .to-winbtn{display:flex;gap:18px;color:${MUTED};}
table-origin .to-tools{height:38px;display:flex;align-items:center;gap:6px;padding:0 12px;background:${ALT};border-bottom:1px solid ${INK};}
table-origin .to-tb{height:28px;min-width:28px;padding:0 8px;border-radius:5px;display:flex;align-items:center;justify-content:center;color:${PALETTE.shell};font-size:0.85rem;}
table-origin .to-tb b,table-origin .to-tb i,table-origin .to-tb u{font-family:Georgia,serif;font-size:0.95rem;}
table-origin .to-tb.to-box{border:1px solid ${MUTED};justify-content:space-between;gap:12px;min-width:96px;font-size:0.8rem;}
table-origin .to-sep{width:1px;height:20px;background:${MUTED};margin:0 6px;}
table-origin .to-status{height:26px;display:flex;align-items:center;gap:22px;padding:0 16px;background:${ALT};color:${MUTED};font-size:0.75rem;border-top:1px solid ${INK};}
table-origin .to-status span:last-child{margin-left:auto;}
table-origin .to-type{position:relative;}
table-origin .to-ghost{visibility:hidden;}
table-origin .to-live{position:absolute;left:0;top:0;right:0;}
table-origin .to-caret{display:inline-block;width:2px;height:1.1em;margin:0 0 0 1px;background:var(--to-accent);vertical-align:-0.15em;animation:toBlink 1s steps(1) infinite;}
@keyframes toBlink{50%{visibility:hidden;}}
table-origin .to-row{visibility:hidden;}
table-origin .to-row.on{visibility:visible;}
table-origin .to-hint{position:absolute;left:50%;bottom:18px;transform:translateX(-50%);padding:6px 20px;border-radius:19px;background:${INK};border:1px solid var(--to-accent);color:var(--to-accent);font-size:0.9rem;letter-spacing:2px;white-space:nowrap;pointer-events:none;z-index:5;animation:toHint 1.6s ease-in-out infinite;}
table-origin .to-hint.off{display:none;}
@keyframes toHint{0%,100%{transform:translate(-50%,0);}50%{transform:translate(-50%,-5px);}}
table-origin .to-replay{display:none;margin:12px 0 0 0;}
table-origin[data-shown] .to-replay.on{display:block;}
table-origin .to-replay span{display:inline-flex;align-items:center;height:32px;padding:0 18px;border-radius:16px;border:1px solid var(--to-accent);color:var(--to-accent);font-size:0.85rem;cursor:pointer;}
table-origin .to-replay span:hover{background:var(--to-accent);color:${INK};}

/* 文件 */
table-origin .to-ruler{height:22px;background:${DESK};display:flex;justify-content:center;}
table-origin .to-ruler div{width:var(--to-pw);height:22px;background:${HEADC};background-image:repeating-linear-gradient(90deg,${GRID} 0,${GRID} 1px,transparent 1px,transparent 38px);background-size:38px 7px;background-repeat:repeat-x;background-position:62px 15px;}
table-origin .to-desk{background:${DESK};padding:22px 0 28px 0;display:flex;justify-content:center;}
table-origin .to-page{width:var(--to-pw);min-height:360px;background:${PAPER};color:${INK};padding:52px 62px 56px 62px;}
table-origin .to-h{font-size:1.6rem;font-weight:800;margin:0 0 16px 0;line-height:1.38;}
table-origin .to-p{font-size:1rem;line-height:1.8;margin:0 0 12px 0;}
table-origin .to-doctable{width:100%;border-collapse:collapse;margin:18px 0 0 0;font-size:0.95rem;}
table-origin .to-doctable th,table-origin .to-doctable td{border:1px solid ${INK};padding:6px 12px;}
table-origin .to-doctable th{font-weight:800;background:${HEADC};}
table-origin .to-doctable .to-row:not(.on) > *{border-color:${PAPER};background:${PAPER};}

/* 試算表 */
table-origin .to-fbar{height:32px;display:flex;align-items:center;gap:10px;padding:0 12px;background:${ALT};border-bottom:1px solid ${INK};font-size:0.85rem;}
table-origin .to-namebox{width:80px;height:23px;border:1px solid ${MUTED};border-radius:3px;display:flex;align-items:center;padding:0 8px;color:${PALETTE.vanilla};}
table-origin .to-fx{color:${MUTED};font-style:italic;font-family:Georgia,serif;}
table-origin .to-fval{flex:1;height:23px;border:1px solid ${MUTED};border-radius:3px;display:flex;align-items:center;padding:0 10px;color:${PALETTE.vanilla};white-space:nowrap;overflow:hidden;}
table-origin .to-gridbox{position:relative;background:${PAPER};overflow:hidden;}
table-origin .to-grid{border-collapse:collapse;table-layout:fixed;color:${INK};font-size:0.88rem;}
table-origin .to-grid td,table-origin .to-grid th{height:28px;border:1px solid ${GRID};padding:0 8px;white-space:nowrap;overflow:hidden;text-overflow:ellipsis;}
table-origin .to-grid th{background:${HEADC};font-weight:600;font-size:0.78rem;color:${mix(INK, HEADC, 0.7)};text-align:center;padding:0;}
table-origin .to-grid th.to-hl{background:${GRID};color:${INK};}
table-origin .to-grid td.to-bold{font-weight:800;}
table-origin .to-grid .to-r{text-align:right;}
table-origin .to-grid .to-c{text-align:center;}
table-origin .to-active{position:absolute;border:2px solid var(--to-accent);pointer-events:none;display:none;transition:left .12s ease,top .12s ease,width .12s ease;}
table-origin .to-active.on{display:block;}
table-origin .to-tabs{height:30px;display:flex;align-items:stretch;gap:2px;padding:0 0 0 12px;background:${ALT};border-top:1px solid ${INK};font-size:0.8rem;}
table-origin .to-tabs .to-tab{display:flex;align-items:center;padding:0 18px;background:${PAPER};color:${INK};font-weight:700;border-bottom:3px solid var(--to-accent);}
table-origin .to-tabs .to-plus{display:flex;align-items:center;padding:0 12px;color:${MUTED};font-size:1rem;}

/* 資料庫 */
table-origin .to-dbbody{display:flex;min-height:300px;}
table-origin .to-nav{width:200px;flex:none;background:${ALT};border-right:1px solid ${INK};padding:10px 0;font-size:0.85rem;}
table-origin .to-nav .to-navh{padding:0 16px 8px 16px;color:${PALETTE.vanilla};font-weight:700;border-bottom:1px solid ${INK};margin:0 0 6px 0;}
table-origin .to-nav .to-navg{padding:6px 16px;color:${MUTED};font-size:0.78rem;}
table-origin .to-nav .to-navi{display:flex;align-items:center;gap:8px;height:30px;padding:0 16px 0 22px;color:${PALETTE.shell};white-space:nowrap;overflow:hidden;}
table-origin .to-nav .to-navi.on{background:var(--to-sel);color:${PALETTE.vanilla};font-weight:700;}
table-origin .to-dbmain{flex:1;min-width:0;display:flex;flex-direction:column;background:${PAPER};}
table-origin .to-dbtabs{height:32px;display:flex;align-items:stretch;background:${ALT};font-size:0.82rem;}
table-origin .to-dbtab{display:flex;align-items:center;gap:8px;padding:0 18px;background:${PAPER};color:${INK};font-weight:700;border-top:3px solid var(--to-accent);visibility:hidden;}
table-origin .to-dbtab.on{visibility:visible;}
table-origin .to-dbview{flex:1;overflow:hidden;}
table-origin .to-dbview.to-hide{display:none;}
table-origin .to-ds{border-collapse:collapse;table-layout:fixed;color:${INK};font-size:0.88rem;}
table-origin .to-ds td,table-origin .to-ds th{height:28px;border:1px solid ${GRID};padding:0 10px;white-space:nowrap;overflow:hidden;text-overflow:ellipsis;}
table-origin .to-ds th{background:${HEADC};font-weight:700;text-align:left;}
table-origin .to-ds .to-row:not(.on){display:none;}
table-origin .to-ds .to-sel{width:22px;padding:0;background:${HEADC};color:var(--to-accent);}
table-origin .to-ds .to-sel .to-svg{margin:0 auto;visibility:hidden;}
table-origin .to-ds tr.to-cur .to-sel .to-svg{visibility:visible;}
table-origin .to-ds .to-newrow .to-sel{color:${INK};text-align:center;font-weight:800;}
table-origin .to-ds .to-r{text-align:right;}
table-origin .to-ds .to-c{text-align:center;}
table-origin .to-ds .to-k{display:flex;align-items:center;gap:6px;color:var(--to-accent);}
table-origin .to-recnav{height:28px;display:flex;align-items:center;gap:10px;padding:0 12px;background:${HEADC};color:${INK};font-size:0.78rem;border-top:1px solid ${GRID};}
table-origin .to-recnav .to-navbtn{display:flex;color:${mix(INK, HEADC, 0.6)};}
`;
  const st = document.createElement('style'); st.id = 'table-origin-style'; st.textContent = STYLE; document.head.appendChild(st);

  class TableOrigin extends HTMLElement {
    connectedCallback() {
      if (this._init) return;
      this._init = true;
      if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', () => this._start(), { once: true });
      else this._start();
    }
    disconnectedCallback() {
      if (this._io) this._io.disconnect();
      this._runId = (this._runId || 0) + 1;
    }

    _opt() {
      const a = (n, d) => this.hasAttribute(n) ? this.getAttribute(n) : d;
      const on = n => this.hasAttribute(n) && this.getAttribute(n) !== 'false';
      const f = String(a('from', 'doc')).trim().toLowerCase();
      let from = MODES[f];
      if (!from) { console.warn(`[table-origin] from 只接受 doc、sheet、db（或 word、excel、access），已改用 doc：${f}`); from = 'doc'; }
      const canvas = Math.round(clamp(num(a('canvas-width'), 960), 720, 1600));
      const trig = String(a('trigger', 'click')).trim().toLowerCase();
      return {
        from, canvas, width: clamp(num(a('width'), canvas), 320, 1600),
        trigger: ['click', 'auto', 'none'].includes(trig) ? trig : 'click',
        delay: Math.max(0, num(a('delay'), 300)), typeSpeed: clamp(num(a('type-speed'), 55), 10, 600),
        rowInterval: clamp(num(a('row-interval'), 388), 60, 5000), hold: Math.max(0, num(a('hold'), 1200)),
        fileName: a('file-name', ({ doc: '新文件.docx', sheet: '活頁簿.xlsx', db: '資料庫.accdb' })[from]),
        title: this._title != null ? this._title : a('title', ''), accent: color(a('accent', ACCENT[from])),
        designView: on('design-view'), replay: on('replay'), replayHint: a('replay-hint', '再看一次'),
        hint: a('hint', '點擊開始'),
        target: (a('target', '') || '').replace(/^#/, '').trim(),
        targetMode: String(a('target-mode', 'append')).trim().toLowerCase() === 'replace' ? 'replace' : 'append',
        reveal: a('reveal-targets', '')
      };
    }

    /* 等 mini-table 畫好再建立畫面 */
    _start() {
      this._mt = this.querySelector(':scope > mini-table');
      if (!this._mt) { console.warn('[table-origin] 裡面需要一個 <mini-table>'); return; }
      const go = () => setTimeout(() => this._build(), 0);
      if (customElements.get('mini-table')) go();
      else {
        const warn = setTimeout(() => console.warn('[table-origin] 還沒有載入 mini/mini-table.js'), 3000);
        customElements.whenDefined('mini-table').then(() => { clearTimeout(warn); go(); });
      }
    }

    _build() {
      if (this._built) return; this._built = true;
      /* title 讀進來後拿掉，避免滑過時跳出瀏覽器的提示框 */
      if (this.hasAttribute('title')) { this._title = this.getAttribute('title'); this.removeAttribute('title'); }
      const o = this._o = this._opt();
      this._data = this._read();
      if (!this._data) { console.warn('[table-origin] 讀不到 mini-table 的表格'); this.setAttribute('data-shown', ''); return; }
      this._texts = [...this.querySelectorAll(':scope > origin-text')].map(t => t.textContent.replace(/\s+/g, ' ').trim()).filter(Boolean);
      if (o.from === 'db' && this._texts.length) console.warn('[table-origin] from="db" 沒有地方放 <origin-text>，已略過');
      this._runId = 0; this._done = { shown: [] }; this._moved = null;
      this.style.width = o.width + 'px';
      this.style.setProperty('--to-accent', o.accent);
      this.style.setProperty('--to-sel', mix(o.accent, PALETTE['bg-alternative'], 0.3));

      const wrap = this.wrap = document.createElement('div'); wrap.className = 'to-wrap';
      const stage = this.stage = document.createElement('div'); stage.className = 'to-stage';
      stage.style.width = o.canvas + 'px';
      wrap.append(stage); this.prepend(wrap);
      const rp = this.replayEl = document.createElement('div'); rp.className = 'to-replay';
      rp.innerHTML = `<span>${esc(o.replayHint)}</span>`;
      rp.firstChild.addEventListener('click', () => { if (this.reset()) this.play(); });
      this.append(rp);

      this._render();
      stage.addEventListener('click', () => { if (this.state === 'ready' && o.trigger === 'click') this.play(); });
      if (window.ResizeObserver) { this._ro = new ResizeObserver(() => this._fit()); this._ro.observe(this); }
      if (o.trigger === 'auto') this._watch();
    }
    _watch() {
      if (this._io) this._io.disconnect();
      this._io = new IntersectionObserver(es => {
        if (es.some(e => e.isIntersecting) && this.state === 'ready') { this._io.disconnect(); setTimeout(() => this.play(), this._o.delay); }
      }, { threshold: 0.5 });
      this._io.observe(this.wrap);
    }

    /* 從 mini-table 畫好的表格讀出表頭、內容、對齊與數字欄；儲存格只取文字，略過徽章 */
    _read() {
      const t = this._mt.querySelector('table'); if (!t) return null;
      const txt = c => { const x = c.cloneNode(true); x.querySelectorAll('mt-badge').forEach(b => b.remove()); return x.textContent.replace(/\s+/g, ' ').trim(); };
      const head = t.tHead && t.tHead.rows[0] ? [...t.tHead.rows[0].cells].map(txt) : null;
      const body = t.tBodies[0] ? [...t.tBodies[0].rows].filter(r => !r.querySelector('.mt-empty')) : [];
      const rows = body.map(r => [...r.cells].map(txt));
      const ref = t.tHead && t.tHead.rows[0] ? [...t.tHead.rows[0].cells] : (body[0] ? [...body[0].cells] : []);
      const n = Math.max(ref.length, ...rows.map(r => r.length), 1);
      const align = [], numc = [];
      for (let i = 0; i < n; i++) {
        const c = ref[i];
        align[i] = c && c.classList.contains('mt-r') ? 'r' : c && c.classList.contains('mt-c') ? 'c' : 'l';
        numc[i] = !!(c && c.classList.contains('mt-num'));
      }
      return { head, rows, n, align, numc };
    }

    /* 依實際寬度等比縮放；高度跟著畫面內容 */
    _fit() {
      if (!this.stage || this.wrap.classList.contains('to-off')) return;
      const w = this.clientWidth || this._o.width;
      this._s = w / this._o.canvas;
      this.wrap.style.height = Math.round(this.stage.offsetHeight * this._s) + 'px';
      this.stage.style.transform = `scale(${this._s})`;
    }

    /* ── 畫面：三種畫面共用標題列與狀態列 ── */
    _chrome(icon, tools) {
      const o = this._o;
      return `<div class="to-title"><div class="to-app">${I[icon]}</div><div class="to-fname">${esc(o.fileName)}</div><div class="to-winbtn">${I.min}${I.max}${I.close}</div></div><div class="to-tools">${tools}</div>`;
    }
    _typed(cls, text) {
      return `<div class="to-type ${cls}"><span class="to-ghost">${esc(text)}</span><span class="to-live"></span></div>`;
    }
    _render() {
      const o = this._o;
      this.stage.innerHTML = o.from === 'sheet' ? this._sheetHTML() : o.from === 'db' ? this._dbHTML() : this._docHTML();
      if (o.from === 'sheet') this._sheetLayout();
      this.hintEl = document.createElement('div'); this.hintEl.className = 'to-hint off';
      this.stage.append(this.hintEl);
      this._fit();
      this._idle();
    }
    _idle() {
      const o = this._o;
      this.state = 'ready';
      this.stage.classList.toggle('to-click', o.trigger === 'click');
      this.hintEl.textContent = o.hint;
      this.hintEl.classList.toggle('off', !(o.hint && o.trigger === 'click'));
    }

    _docHTML() {
      const o = this._o, d = this._data, al = i => d.align[i] === 'l' ? '' : ` style="text-align:${d.align[i] === 'r' ? 'right' : 'center'}"`;
      const tools = `<div class="to-tb to-box"><span>內文</span><span>▾</span></div><div class="to-tb to-box" style="min-width:56px"><span>12</span><span>▾</span></div><div class="to-sep"></div>
<div class="to-tb"><b>B</b></div><div class="to-tb"><i>I</i></div><div class="to-tb"><u>U</u></div><div class="to-sep"></div>
<div class="to-tb">${I.alL}</div><div class="to-tb">${I.alC}</div><div class="to-tb">${I.alR}</div><div class="to-sep"></div><div class="to-tb">${I.table}</div>`;
      const pw = Math.round(o.canvas * 0.78);
      this.stage.style.setProperty('--to-pw', pw + 'px');
      return `${this._chrome('doc', tools)}<div class="to-ruler"><div></div></div>
<div class="to-desk"><div class="to-page">
${o.title ? this._typed('to-h', o.title) : ''}
${this._texts.map(t => this._typed('to-p', t)).join('')}
<table class="to-doctable">${d.head ? `<thead><tr class="to-row">${d.head.map((h, i) => `<th${al(i)}>${esc(h)}</th>`).join('')}</tr></thead>` : ''}
<tbody>${d.rows.map(r => `<tr class="to-row">${r.map((c, i) => `<td${al(i)}>${esc(c)}</td>`).join('')}</tr>`).join('')}</tbody></table>
</div></div>
<div class="to-status"><span>第 1 頁，共 1 頁</span><span class="to-words">字數：0</span><span>100%</span></div>`;
    }

    _sheetHTML() {
      const o = this._o, d = this._data;
      const tools = `<div class="to-tb to-box"><span>新細明體</span><span>▾</span></div><div class="to-tb to-box" style="min-width:56px"><span>11</span><span>▾</span></div><div class="to-sep"></div>
<div class="to-tb"><b>B</b></div><div class="to-tb"><i>I</i></div><div class="to-sep"></div>
<div class="to-tb">${I.alL}</div><div class="to-tb">${I.alC}</div><div class="to-tb">${I.alR}</div><div class="to-sep"></div>
<div class="to-tb">$</div><div class="to-tb">%</div><div class="to-tb">${I.sum}</div><div class="to-tb">${I.sortA}</div><div class="to-tb">${I.filter}</div>`;
      /* 儲存格排列：說明文字在 A 欄，接著空一列，再來是表頭與內容，最後補三列空白 */
      const lines = [];
      this._texts.forEach(t => lines.push({ kind: 'text', cells: [t] }));
      if (this._texts.length) lines.push({ kind: 'blank', cells: [] });
      if (d.head) lines.push({ kind: 'head', cells: d.head });
      d.rows.forEach(r => lines.push({ kind: 'row', cells: r }));
      for (let i = 0; i < 3; i++) lines.push({ kind: 'blank', cells: [] });
      this._lines = lines;
      const rowW = 38, dataW = clamp(Math.floor(760 / d.n), 96, 210), extraW = 110;
      const extra = Math.max(1, Math.ceil((o.canvas - rowW - d.n * dataW) / extraW));
      const cols = d.n + extra;
      this._cols = cols;
      const colg = `<colgroup><col style="width:${rowW}px">${Array.from({ length: cols }, (_, i) => `<col style="width:${i < d.n ? dataW : extraW}px">`).join('')}</colgroup>`;
      const cls = i => i < d.n && d.align[i] !== 'l' ? ` class="to-${d.align[i]}"` : '';
      const body = lines.map((L, r) => `<tr><th data-r="${r + 1}">${r + 1}</th>${Array.from({ length: cols }, (_, c) => `<td${cls(c)} data-c="${c + 1}" data-r="${r + 1}"></td>`).join('')}</tr>`).join('');
      return `${this._chrome('sheet', tools)}
<div class="to-fbar"><div class="to-namebox">A1</div><div class="to-fx">fx</div><div class="to-fval"></div></div>
<div class="to-gridbox"><table class="to-grid">${colg}<thead><tr><th></th>${Array.from({ length: cols }, (_, c) => `<th data-c="${c + 1}">${letters(c + 1)}</th>`).join('')}</tr></thead><tbody>${body}</tbody></table><div class="to-active"></div></div>
<div class="to-tabs"><div class="to-tab">${esc(o.title || '工作表1')}</div><div class="to-plus">+</div></div>
<div class="to-status"><span>就緒</span><span>100%</span></div>`;
    }
    _sheetLayout() {
      const g = this.stage.querySelector('.to-grid');
      g.style.width = this._o.canvas + 'px';
    }

    _dbHTML() {
      const o = this._o, d = this._data, name = o.title || '資料表1';
      const fields = d.head ? d.head.map((h, i) => h || `欄位${i + 1}`) : Array.from({ length: d.n }, (_, i) => `欄位${i + 1}`);
      this._fields = fields;
      const tools = `<div class="to-tb">${I.table}</div><div class="to-sep"></div><div class="to-tb">${I.sortA}</div><div class="to-tb">${I.filter}</div><div class="to-sep"></div><div class="to-tb">${I.sum}</div><div class="to-tb">${I.key}</div>`;
      const w = clamp(Math.floor((o.canvas - 200 - 22) / Math.max(d.n, 3)), 110, 260);
      /* 先算好最多幾列，播放時畫面高度不變 */
      const most = Math.max(d.rows.length + 1, o.designView ? fields.length : 0);
      this._dbH = Math.max(300, 32 + 28 * (most + 1) + 28 + 30);
      const cls = i => d.align[i] !== 'l' ? ` class="to-${d.align[i]}"` : '';
      const ds = `<table class="to-ds"><colgroup><col style="width:22px">${fields.map(() => `<col style="width:${w}px">`).join('')}</colgroup>
<thead><tr><th class="to-sel"></th>${fields.map(f => `<th>${esc(f)}</th>`).join('')}</tr></thead>
<tbody>${d.rows.map(r => `<tr class="to-row"><td class="to-sel">${I.cur}</td>${r.map((c, i) => `<td${cls(i)}>${esc(c)}</td>`).join('')}</tr>`).join('')}
<tr class="to-newrow"><td class="to-sel">*</td>${fields.map(() => '<td></td>').join('')}</tr></tbody></table>`;
      const design = `<table class="to-ds"><colgroup><col style="width:22px"><col style="width:220px"><col style="width:150px"><col style="width:260px"></colgroup>
<thead><tr><th class="to-sel"></th><th>欄位名稱</th><th>資料類型</th><th>描述</th></tr></thead>
<tbody>${fields.map((f, i) => `<tr class="to-row"><td class="to-sel">${I.cur}</td><td>${i === 0 ? `<span class="to-k">${I.key}<span style="color:${INK}">${esc(f)}</span></span>` : esc(f)}</td><td>${d.numc[i] ? '數字' : '文字'}</td><td></td></tr>`).join('')}</tbody></table>`;
      return `${this._chrome('db', tools)}
<div class="to-dbbody" style="min-height:${this._dbH}px"><div class="to-nav"><div class="to-navh">所有物件</div><div class="to-navg">資料表</div><div class="to-navi">${I.table}<span>${esc(name)}</span></div></div>
<div class="to-dbmain"><div class="to-dbtabs"><div class="to-dbtab">${I.table}<span class="to-tabname">${esc(name)}</span></div></div>
${o.designView ? `<div class="to-dbview to-design">${design}</div>` : ''}
<div class="to-dbview to-data${o.designView ? ' to-hide' : ''}">${ds}</div>
<div class="to-recnav"><span>記錄：</span><span class="to-navbtn">${I.prev}</span><span class="to-reccount">0 / 共 0</span><span class="to-navbtn">${I.next}</span></div></div></div>
<div class="to-status"><span class="to-viewname">${o.designView ? '設計檢視' : '資料工作表檢視'}</span><span>100%</span></div>`;
    }

    /* ── 播放 ── */
    play() {
      if (!this._o || this.state !== 'ready') return this._playP || Promise.resolve();
      this._playP = this._play().finally(() => { this._playP = null; });
      return this._playP;
    }
    start() { return this.play(); }
    async _play() {
      const o = this._o, run = ++this._runId, alive = () => run === this._runId;
      this.state = 'playing'; this.hintEl.classList.add('off'); this.stage.classList.remove('to-click');
      this.dispatchEvent(new CustomEvent('table-origin:start', { bubbles: true, detail: { from: o.from } }));
      const ok = o.from === 'sheet' ? await this._playSheet(alive) : o.from === 'db' ? await this._playDb(alive) : await this._playDoc(alive);
      if (!ok || !alive()) return;
      await wait(o.hold); if (!alive()) return;
      await this._swap(alive);
    }

    /* 打字：游標跟在文字後面 */
    async _type(box, alive, onChar) {
      const live = box.querySelector('.to-live'), text = box.querySelector('.to-ghost').textContent;
      const caret = document.createElement('span'); caret.className = 'to-caret';
      live.textContent = ''; live.append(caret);
      const node = document.createTextNode(''); live.insertBefore(node, caret);
      for (const ch of Array.from(text)) {
        node.data += ch; if (onChar) onChar();
        await wait(this._o.typeSpeed); if (!alive()) return false;
      }
      caret.remove();
      return true;
    }
    async _playDoc(alive) {
      const s = this.stage, words = s.querySelector('.to-words');
      let count = 0;
      const bump = () => { count++; words.textContent = '字數：' + count; };
      for (const box of s.querySelectorAll('.to-page .to-type')) {
        if (!(await this._type(box, alive, bump))) return false;
        await wait(200); if (!alive()) return false;
      }
      for (const tr of s.querySelectorAll('.to-doctable .to-row')) {
        tr.classList.add('on');
        count += [...tr.cells].reduce((a, c) => a + Array.from(c.textContent.replace(/\s/g, '')).length, 0); words.textContent = '字數：' + count;
        await wait(this._o.rowInterval); if (!alive()) return false;
      }
      return true;
    }
    async _playSheet(alive) {
      const o = this._o, d = this._data, s = this.stage;
      const box = s.querySelector('.to-active'), nameBox = s.querySelector('.to-namebox'), fval = s.querySelector('.to-fval');
      const per = Math.max(60, Math.round(o.rowInterval / d.n));
      const move = td => {
        box.classList.add('on');
        box.style.left = td.offsetLeft + 'px'; box.style.top = td.offsetTop + 'px';
        box.style.width = (td.offsetWidth + 1) + 'px'; box.style.height = (td.offsetHeight + 1) + 'px';
        const c = td.dataset.c, r = td.dataset.r;
        nameBox.textContent = letters(+c) + r;
        s.querySelectorAll('.to-grid th.to-hl').forEach(h => h.classList.remove('to-hl'));
        s.querySelectorAll(`.to-grid th[data-c="${c}"], .to-grid th[data-r="${r}"]`).forEach(h => h.classList.add('to-hl'));
      };
      const lines = this._lines;
      for (let r = 0; r < lines.length; r++) {
        const L = lines[r]; if (L.kind === 'blank') continue;
        for (let c = 0; c < L.cells.length; c++) {
          const td = s.querySelector(`.to-grid td[data-r="${r + 1}"][data-c="${c + 1}"]`);
          move(td);
          if (L.kind === 'text') {
            /* 說明文字：在資料編輯列打字，打完才寫進儲存格 */
            fval.textContent = '';
            for (const ch of Array.from(L.cells[c])) { fval.textContent += ch; await wait(Math.max(10, Math.round(o.typeSpeed / 2))); if (!alive()) return false; }
          } else {
            fval.textContent = L.cells[c];
            await wait(per); if (!alive()) return false;
          }
          td.textContent = L.cells[c];
          if (L.kind === 'head' || L.kind === 'text') td.classList.add('to-bold');
        }
        if (L.kind !== 'text') { await wait(Math.round(per / 2)); if (!alive()) return false; }
      }
      /* 最後回到 A1 */
      const a1 = s.querySelector('.to-grid td[data-r="1"][data-c="1"]');
      if (a1) { move(a1); fval.textContent = a1.textContent; }
      return true;
    }
    async _playDb(alive) {
      const o = this._o, s = this.stage;
      const navi = s.querySelector('.to-navi'), tab = s.querySelector('.to-dbtab'), rc = s.querySelector('.to-reccount');
      await wait(388); if (!alive()) return false;
      navi.classList.add('on');
      await wait(388); if (!alive()) return false;
      tab.classList.add('on');
      const step = async rows => {
        for (let i = 0; i < rows.length; i++) {
          rows.forEach(r => r.classList.remove('to-cur'));
          rows[i].classList.add('on', 'to-cur');
          if (rc && rows[i].closest('.to-data')) rc.textContent = `${i + 1} / 共 ${i + 1}`;
          await wait(o.rowInterval); if (!alive()) return false;
        }
        return true;
      };
      if (o.designView) {
        s.querySelector('.to-tabname').textContent = (o.title || '資料表1') + '：設計';
        if (!(await step([...s.querySelectorAll('.to-design .to-row')]))) return false;
        await wait(688); if (!alive()) return false;
        s.querySelector('.to-design').classList.add('to-hide');
        s.querySelector('.to-data').classList.remove('to-hide');
        s.querySelector('.to-tabname').textContent = o.title || '資料表1';
        s.querySelector('.to-viewname').textContent = '資料工作表檢視';
        this._fit();
        await wait(300); if (!alive()) return false;
      }
      return step([...s.querySelectorAll('.to-data .to-row')]);
    }

    /* 畫面淡出，真的 mini-table 淡入：原地顯示，或搬到 target */
    async _swap(alive) {
      const o = this._o, mt = this._mt;
      await this.stage.animate([{ opacity: 1 }, { opacity: 0 }], { duration: 388, easing: 'ease-in', fill: 'forwards' }).finished.catch(() => {});
      if (!alive()) return;
      this.wrap.classList.add('to-off');
      let placed = false;
      if (o.target) placed = this._toTarget(mt);
      this.setAttribute('data-shown', '');
      uivShow(mt);
      this.replayEl.classList.toggle('on', o.replay);
      mt.animate([{ opacity: 0, transform: 'translateY(12px)' }, { opacity: 1, transform: 'none' }], { duration: 588, easing: 'cubic-bezier(.2,.8,.3,1)' });
      this.state = 'done';
      const r = this._runTargets();
      this.dispatchEvent(new CustomEvent('table-origin:done', { bubbles: true, detail: { from: o.from, target: placed ? o.target : '', revealed: r } }));
    }

    /* 搬到 target：一般元素放進裡面；<card-item> 放進卡片內文區（ui-cards 還沒建好就先放在卡片裡） */
    _toTarget(mt) {
      const o = this._o, t = document.getElementById(o.target);
      if (!t) { console.warn(`[table-origin] 找不到 target「${o.target}」，表格改在原地顯示`); return false; }
      let box = t;
      if (t.localName === 'card-item') {
        const main = t.querySelector(':scope > .uic-main');
        if (main) {
          box = main.querySelector(':scope > .uic-body');
          if (!box) { box = document.createElement('div'); box.className = 'uic-body'; main.append(box); }
          const cards = t.closest('ui-cards');
          if (t.hasAttribute('data-flipped') && cards && typeof cards.flip === 'function') cards.flip(t, false);
        }
      }
      const saved = [];
      if (o.targetMode === 'replace') [...box.childNodes].forEach(n => {
        if (box === t && n.nodeType === 1 && /^card-(detail|back)$/.test(n.localName)) return;
        saved.push(n); n.remove();
      });
      box.append(mt);
      this._moved = { box, saved };
      return true;
    }

    /* 重來：表格放回元件裡藏起來，目標原本的內容放回去，畫面重新建立 */
    reset() {
      if (!this._o) return false;
      this._runId++;
      const mt = this._mt;
      if (this._moved) {
        const { box, saved } = this._moved;
        this.insertBefore(mt, this.replayEl);
        saved.forEach(n => box.append(n));
        this._moved = null;
      }
      this.removeAttribute('data-shown');
      this.replayEl.classList.remove('on');
      this._undoTargets();
      this.wrap.classList.remove('to-off');
      this.stage.getAnimations().forEach(a => a.cancel());
      this._render();
      if (this._o.trigger === 'auto') this._watch();
      this.dispatchEvent(new CustomEvent('table-origin:reset', { bubbles: true }));
      return true;
    }
    get done() { return this.state === 'done'; }

    /* ── 演完之後顯示指定元素。寫 id 可省略 #，也可以寫完整選擇器 ── */
    _targets(list) {
      return String(list || '').split(',').map(s => s.trim()).filter(Boolean).flatMap(s => {
        const sel = /^[#.\[]/.test(s) || /[\s>:~+]/.test(s) ? s : '#' + s;
        try {
          const found = [...document.querySelectorAll(sel)];
          if (!found.length) console.warn(`[table-origin] 找不到「${s}」`);
          return found;
        } catch (e) { console.warn(`[table-origin] 無效的選擇器「${s}」`); return []; }
      });
    }
    _runTargets() {
      const shown = [];
      this._targets(this._o.reveal).forEach(el => {
        if (!uivHidden(el)) return;
        shown.push({ el, vis: uivSave(el) });
        uivShow(el);
      });
      this._done = { shown };
      return shown.map(x => x.el);
    }
    _undoTargets() {
      (this._done ? this._done.shown : []).forEach(x => uivRestore(x.el, x.vis));
      this._done = { shown: [] };
    }
  }

  customElements.define('origin-text', class extends HTMLElement {});
  customElements.define('table-origin', TableOrigin);
  window.TableOrigin = { modes: ['doc', 'sheet', 'db'] };

  /* 支援 <link-when event="done">：link-when.js 先載入或後載入都可以 */
  const reg = () => { const L = window.LinkWhen; if (L && L.doneEvents && !L.doneEvents['table-origin']) L.doneEvents['table-origin'] = 'table-origin:done'; };
  reg(); customElements.whenDefined('link-when').then(reg);
})();
