/* ui-workbook.js：試算表。
   上方是 App 列、工具列與公式列，中間是欄列格線，右側可以放圖表，下方是工作表分頁。
   資料寫在 <wb-sheet> 裡，一行一列、用 | 分隔儲存格；= 開頭是公式，支援四則運算、次方、百分比與 SUM、AVERAGE、MIN、MAX、COUNT、ROUND、ABS。
   選取範圍時，圖表上對應的長條或資料點會亮起，其他的變暗，適合雅思寫作 Task 1 一句一句對照數據。
   播放時依 <wb-do> 腳本切換分頁、選取範圍、顯示註解泡泡、在儲存格輸入內容；沒寫腳本時可以自由點選，editable 時可以雙擊編輯。
   theme 一次套用整組主題，每一項都能再用屬性覆寫。
   語意標籤：<ui-workbook> <wb-sheet> <wb-chart> <wb-do>
   單一檔案，CSS 內建，不使用 Shadow DOM。顏色一律實色，不使用透明度。畫面是自創的通用介面，不模仿任何真實產品。 */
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

  if (customElements.get('ui-workbook')) return;

  const PALETTE = { base:'#0C0D0C', shell:'#C6C7BD', vanilla:'#DBEDD8', yellow:'#E3D322', pink:'#FF91D7', red:'#EF6661', green:'#71CD76', blue:'#5DBAE8', brave:'#4F8BFF', violet:'#B484E8', gray:'#86877F', key:'#51DBCF', calm:'#A3C4BC', quiet:'#8EA4DE', sage:'#96AE76', playful:'#FFA987', urgent:'#FF2E63', energetic:'#B6FF00', dreamy:'#C394CD', salmon:'#FFC88A', 'bg-alternative':'#2D2D2D' };
  const color = v => { if (!v) return ''; const t = String(v).trim(); return PALETTE[t.toLowerCase()] || t; };
  const num = (v, d) => { const n = parseFloat(v); return Number.isFinite(n) ? n : d; };
  const clamp = (v, a, b) => Math.min(b, Math.max(a, v));
  const hex = h => { h = String(h).replace('#', ''); if (h.length === 3) h = h.split('').map(c => c + c).join(''); return [0, 1, 2].map(i => parseInt(h.slice(i * 2, i * 2 + 2), 16) || 0); };
  /* 兩個實色混合（k＝a 的比例），用來算深淺 */
  const mix = (a, b, k) => { const A = hex(a), B = hex(b); return '#' + A.map((v, i) => Math.round(v * k + B[i] * (1 - k)).toString(16).padStart(2, '0')).join(''); };
  const esc = s => String(s == null ? '' : s).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
  const first = s => Array.from(String(s).trim())[0] || '';
  const wait = ms => new Promise(r => setTimeout(r, ms));
  const on = (el, n) => el.hasAttribute(n) && el.getAttribute(n) !== 'false';

  /* ── 儲存格位址：A1、AB12；範圍：A1:C5 ── */
  const colName = c => { let s = ''; c++; while (c > 0) { const m = (c - 1) % 26; s = String.fromCharCode(65 + m) + s; c = Math.floor((c - 1) / 26); } return s; };
  const colIndex = s => s.toUpperCase().split('').reduce((n, ch) => n * 26 + ch.charCodeAt(0) - 64, 0) - 1;
  const parseRef = s => { const m = String(s || '').trim().toUpperCase().match(/^([A-Z]{1,3})(\d{1,5})$/); return m ? { r: +m[2] - 1, c: colIndex(m[1]) } : null; };
  const parseRange = s => {
    const p = String(s || '').trim().split(':'); const a = parseRef(p[0]), b = p[1] ? parseRef(p[1]) : a;
    if (!a || !b) return null;
    return { r1: Math.min(a.r, b.r), c1: Math.min(a.c, b.c), r2: Math.max(a.r, b.r), c2: Math.max(a.c, b.c) };
  };
  const rangeName = g => g.r1 === g.r2 && g.c1 === g.c2 ? `${colName(g.c1)}${g.r1 + 1}` : `${colName(g.c1)}${g.r1 + 1}:${colName(g.c2)}${g.r2 + 1}`;
  /* 一般文字轉數字：接受 1,250、$80、35%、-2.5；不是數字時回傳 NaN */
  const toNum = raw => {
    const s = String(raw == null ? '' : raw).trim(); if (!s) return NaN;
    const m = s.match(/^([-+]?)[\$£€¥]?\s*([\d,]*\.?\d+)\s*(%?)$/); if (!m) return NaN;
    const v = parseFloat(m[2].replace(/,/g, '')) * (m[1] === '-' ? -1 : 1);
    return m[3] ? v / 100 : v;
  };

  /* ── 公式：遞迴下降解析。運算子 + - * / ^ 與括號；百分比 50%；函式 SUM AVERAGE MIN MAX COUNT ROUND ABS ── */
  const FUNCS = {
    SUM: a => a.reduce((s, x) => s + x, 0),
    AVERAGE: a => a.length ? a.reduce((s, x) => s + x, 0) / a.length : NaN,
    AVG: a => FUNCS.AVERAGE(a),
    MIN: a => a.length ? Math.min(...a) : 0,
    MAX: a => a.length ? Math.max(...a) : 0,
    COUNT: a => a.length,
    ROUND: a => { const f = Math.pow(10, a[1] || 0); return Math.round(a[0] * f) / f; },
    ABS: a => Math.abs(a[0])
  };
  function evaluate(expr, get) {
    const src = String(expr).replace(/^=/, ''); let i = 0;
    const ws = () => { while (src[i] === ' ') i++; };
    const peek = () => { ws(); return src[i]; };
    const err = m => { throw new Error(m); };
    const list = () => {
      const vals = [];
      if (peek() === ')') return vals;
      for (;;) {
        ws();
        const m = src.slice(i).match(/^([A-Za-z]{1,3}\d{1,5}):([A-Za-z]{1,3}\d{1,5})/);
        if (m) {
          i += m[0].length; const g = parseRange(m[0]);
          for (let r = g.r1; r <= g.r2; r++) for (let c = g.c1; c <= g.c2; c++) { const v = get(r, c); if (Number.isFinite(v)) vals.push(v); }
        } else vals.push(add());
        if (peek() === ',') { i++; continue; }
        break;
      }
      return vals;
    };
    const prim = () => {
      const ch = peek();
      if (ch === '(') { i++; const v = add(); if (peek() !== ')') err(')'); i++; return v; }
      if (ch === '-') { i++; return -unary(); }
      if (ch === '+') { i++; return unary(); }
      let m = src.slice(i).match(/^(\d*\.?\d+)(%?)/);
      if (m) { i += m[0].length; return m[2] ? +m[1] / 100 : +m[1]; }
      m = src.slice(i).match(/^([A-Za-z]+)\s*\(/);
      if (m) {
        const f = FUNCS[m[1].toUpperCase()]; if (!f) err('NAME');
        i += m[0].length; const args = list(); if (peek() !== ')') err(')'); i++; return f(args);
      }
      m = src.slice(i).match(/^([A-Za-z]{1,3})(\d{1,5})/);
      if (m) { i += m[0].length; const p = parseRef(m[0]); const v = get(p.r, p.c); return Number.isFinite(v) ? v : 0; }
      err('VALUE');
    };
    const unary = () => { const b = prim(); if (peek() === '^') { i++; return Math.pow(b, unary()); } return b; };
    const mul = () => { let v = unary(); for (;;) { const ch = peek(); if (ch === '*') { i++; v *= unary(); } else if (ch === '/') { i++; v /= unary(); } else return v; } };
    const add = () => { let v = mul(); for (;;) { const ch = peek(); if (ch === '+') { i++; v += mul(); } else if (ch === '-') { i++; v -= mul(); } else return v; } };
    const v = add(); ws(); if (i < src.length) err('VALUE');
    return v;
  }

  const sv = (body, w = 18) => `<svg class="wb-svg" viewBox="0 0 20 20" width="${w}" height="${w}" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round">${body}</svg>`;
  const I = {
    grid: sv('<rect x="3" y="3" width="15" height="15" rx="2"/><path d="M3 8H18 M3 13H18 M8.5 3V18"/>'),
    coins: sv('<ellipse cx="8" cy="6" rx="5" ry="2.5"/><path d="M3 6V10C3 11.5 5.5 12.5 8 12.5 M13 6V8"/><ellipse cx="12.5" cy="11.5" rx="5" ry="2.5"/><path d="M7.5 11.5V15.5C7.5 17 10 18 12.5 18S17.5 17 17.5 15.5V11.5"/>'),
    flask: sv('<path d="M7.5 2.5H12.5 M8.5 2.5V8L3.5 16.5A1 1 0 0 0 5 18H15A1 1 0 0 0 16.5 16.5L11.5 8V2.5 M5.5 13H13.5"/>'),
    chart: sv('<path d="M3 17H18 M5.5 17V11 M9.5 17V6 M13.5 17V9 M17 17V3.5"/>'),
    cap: sv('<path d="M1 8L10 3L19 8L10 13Z M5 10V15C7 17 13 17 15 15V10"/>'),
    undo: sv('<path d="M7 5L3 9L7 13 M3 9H12A5 5 0 0 1 12 19"/>', 16),
    redo: sv('<path d="M13 5L17 9L13 13 M17 9H8A5 5 0 0 0 8 19"/>', 16),
    fx: '<span class="wb-fx"><i>f</i>x</span>'
  };
  const hasBI = () => [...document.querySelectorAll('link[rel="stylesheet"]')].some(l => /bootstrap-icons/i.test(l.href || ''));
  const iconHTML = (name, label, bi) => {
    const n = String(name || '').trim();
    if (I[n] && n !== 'fx') return I[n];
    if (/^bi-[a-z0-9-]+$/i.test(n) && bi) return `<i class="bi ${esc(n)} wb-bi"></i>`;
    return `<span class="wb-ichar">${esc(first(label || n || '?'))}</span>`;
  };

  const THEMES = {
    default: { accent: 'green',  accent2: 'key',     icon: 'grid',   app: '試算表',          lang: 'zh', series: 'green|key|violet|salmon|blue|pink' },
    finance: { accent: 'yellow', accent2: 'playful', icon: 'coins',  app: 'Ledger',          lang: 'en', series: 'yellow|playful|salmon|key|violet|blue' },
    science: { accent: 'blue',   accent2: 'key',     icon: 'flask',  app: 'Lab Data',        lang: 'en', series: 'blue|key|quiet|green|pink|salmon' },
    report:  { accent: 'brave', accent2: 'pink',    icon: 'chart',  app: 'Report Builder',  lang: 'en', series: 'brave|pink|salmon|key|yellow|green' },
    school:  { accent: 'key',    accent2: 'violet',  icon: 'cap',    app: 'Gradebook',       lang: 'en', series: 'key|violet|playful|blue|green|pink' }
  };
  const LABELS = {
    zh: { menus: '檔案|編輯|檢視|插入|格式|資料', untitled: '未命名的試算表', chart: '圖表', sheet: '工作表' },
    en: { menus: 'File|Edit|View|Insert|Format|Data', untitled: 'Untitled spreadsheet', chart: 'Chart', sheet: 'Sheet' }
  };

  const STYLE = `
ui-workbook{display:block;position:relative;max-width:100%;}
ui-workbook > wb-sheet,ui-workbook > wb-do,ui-workbook wb-chart{display:none;}
ui-workbook [class^="wb-"],ui-workbook [class*=" wb-"]{box-sizing:border-box;}
ui-workbook .wb-svg{display:block;flex:none;}
ui-workbook .wb-bi{font-size:1rem;line-height:1;display:block;}
ui-workbook .wb-ichar{display:inline-flex;align-items:center;justify-content:center;font-weight:800;line-height:1;}
ui-workbook .wb-frame{position:relative;overflow:hidden;border-radius:12px;width:100%;}
ui-workbook .wb-stage{position:absolute;left:0;top:0;transform-origin:0 0;background:var(--wb-bg);color:var(--wb-text);overflow:hidden;line-height:1.5;user-select:none;-webkit-user-select:none;text-align:left;display:flex;flex-direction:column;}
ui-workbook .wb-stage.wb-click{cursor:pointer;}
ui-workbook .wb-top{height:56px;flex:none;display:flex;align-items:center;gap:12px;padding:0 20px;}
ui-workbook .wb-logo{width:36px;height:36px;border-radius:9px;background:var(--wb-accent);color:var(--wb-on);display:flex;align-items:center;justify-content:center;flex:none;}
ui-workbook .wb-doc{flex:1;min-width:0;}
ui-workbook .wb-doc b{display:block;font-size:1.02rem;color:var(--wb-strong);white-space:nowrap;overflow:hidden;text-overflow:ellipsis;line-height:1.3;}
ui-workbook .wb-menus{display:flex;gap:16px;font-size:0.8rem;color:var(--wb-dim);}
ui-workbook .wb-app{font-size:0.8rem;font-weight:800;color:var(--wb-accent);letter-spacing:1px;white-space:nowrap;}
ui-workbook .wb-me{width:36px;height:36px;border-radius:50%;background:var(--wb-accent2);color:var(--wb-on);display:flex;align-items:center;justify-content:center;font-weight:800;flex:none;}
ui-workbook .wb-tools{height:38px;flex:none;display:flex;align-items:center;gap:6px;margin:0 16px;padding:0 12px;border-radius:19px;background:var(--wb-panel);font-size:0.8rem;color:var(--wb-dim);}
ui-workbook .wb-tools span{min-width:26px;height:26px;padding:0 6px;border-radius:6px;display:flex;align-items:center;justify-content:center;}
ui-workbook .wb-tools i{width:1px;height:18px;background:var(--wb-line2);margin:0 6px;}
ui-workbook .wb-tools b{font-weight:800;}
ui-workbook .wb-fbar{height:38px;flex:none;display:flex;align-items:center;margin:8px 16px 0 16px;border:1px solid var(--wb-line);border-bottom:0;border-radius:8px 8px 0 0;background:var(--wb-panel);}
ui-workbook .wb-ref{width:96px;flex:none;height:100%;display:flex;align-items:center;padding:0 12px;border-right:1px solid var(--wb-line);font-size:0.85rem;font-weight:700;color:var(--wb-strong);white-space:nowrap;overflow:hidden;}
ui-workbook .wb-fx{width:38px;flex:none;text-align:center;color:var(--wb-dim);font-size:0.85rem;font-weight:700;}
ui-workbook .wb-fx i{font-family:Georgia,serif;}
ui-workbook .wb-fv{flex:1;min-width:0;padding:0 12px;font-size:0.9rem;color:var(--wb-strong);white-space:nowrap;overflow:hidden;font-family:Consolas,"Courier New",monospace;}
ui-workbook .wb-caret{display:inline-block;width:2px;height:1.05em;margin:0 0 -2px 1px;background:var(--wb-accent);animation:wbBlink 1s steps(2) infinite;}
@keyframes wbBlink{0%{background:var(--wb-accent);}100%{background:var(--wb-panel);}}
ui-workbook .wb-body{flex:1;min-height:0;display:flex;margin:0 16px;border:1px solid var(--wb-line);background:var(--wb-panel);}
ui-workbook .wb-gridw{flex:1;min-width:0;overflow:auto;position:relative;}
ui-workbook .wb-t{border-collapse:separate;border-spacing:0;font-size:0.85rem;table-layout:fixed;position:relative;}
ui-workbook .wb-t th,ui-workbook .wb-t td{height:var(--wb-rh);padding:0 8px;border-right:1px solid var(--wb-line);border-bottom:1px solid var(--wb-line);white-space:nowrap;overflow:hidden;text-overflow:ellipsis;}
ui-workbook .wb-t thead th{position:sticky;top:0;z-index:2;background:var(--wb-head);color:var(--wb-dim);font-weight:700;text-align:center;font-size:0.75rem;}
ui-workbook .wb-t tbody th{position:sticky;left:0;z-index:1;background:var(--wb-head);color:var(--wb-dim);font-weight:700;text-align:center;font-size:0.75rem;width:50px;}
ui-workbook .wb-t thead th:first-child{left:0;z-index:3;}
ui-workbook .wb-t td{color:var(--wb-strong);background:var(--wb-panel);}
ui-workbook .wb-t td.wb-n{text-align:right;font-variant-numeric:tabular-nums;}
ui-workbook .wb-t td.wb-hd{font-weight:800;background:var(--wb-hbg);color:var(--wb-strong);}
ui-workbook .wb-t td.wb-f{color:var(--wb-accent);}
ui-workbook .wb-t td.wb-err{color:${PALETTE.red};}
ui-workbook .wb-t td.in{background:var(--wb-sel);}
ui-workbook .wb-t td.wb-hd.in{background:var(--wb-selh);}
ui-workbook .wb-t thead th.in,ui-workbook .wb-t tbody th.in{background:var(--wb-selhead);color:var(--wb-accent);}
ui-workbook .wb-live .wb-t td{cursor:cell;}
ui-workbook .wb-box{position:absolute;border:2px solid var(--wb-accent);pointer-events:none;z-index:2;transition:left .3s cubic-bezier(.2,.8,.3,1),top .3s cubic-bezier(.2,.8,.3,1),width .3s cubic-bezier(.2,.8,.3,1),height .3s cubic-bezier(.2,.8,.3,1);display:none;}
ui-workbook .wb-box.on{display:block;}
ui-workbook .wb-box i{position:absolute;right:-5px;bottom:-5px;width:8px;height:8px;background:var(--wb-accent);border:1px solid var(--wb-panel);}
ui-workbook .wb-edit{position:absolute;z-index:5;border:2px solid var(--wb-accent);background:var(--wb-panel);color:var(--wb-strong);font:inherit;font-size:0.85rem;padding:0 6px;outline:0;user-select:text;-webkit-user-select:text;}
ui-workbook .wb-note{position:absolute;z-index:6;max-width:300px;padding:10px 15px;border-radius:10px;background:var(--wb-accent2);color:var(--wb-on);font-size:0.88rem;font-weight:700;line-height:1.5;pointer-events:none;white-space:normal;}
ui-workbook .wb-note::before{content:"";position:absolute;left:18px;top:-7px;border-left:7px solid transparent;border-right:7px solid transparent;border-bottom:7px solid var(--wb-accent2);}
ui-workbook .wb-note.off{display:none;}
ui-workbook .wb-chartp{width:var(--wb-cw);flex:none;border-left:1px solid var(--wb-line);display:flex;flex-direction:column;min-height:0;}
ui-workbook .wb-chartp.off{display:none;}
ui-workbook .wb-ch{padding:12px 16px 0 16px;font-weight:800;color:var(--wb-strong);font-size:0.95rem;}
ui-workbook .wb-cl{display:flex;flex-wrap:wrap;gap:6px 16px;padding:6px 16px 0 16px;font-size:0.75rem;color:var(--wb-dim);}
ui-workbook .wb-cl span{display:flex;align-items:center;gap:6px;}
ui-workbook .wb-cl i{width:10px;height:10px;border-radius:3px;}
ui-workbook .wb-cs{flex:1;min-height:0;padding:8px 10px 10px 6px;}
ui-workbook .wb-cs svg{display:block;width:100%;height:100%;overflow:visible;}
ui-workbook .wb-cs text{font-size:11px;fill:var(--wb-dim);font-family:inherit;}
ui-workbook .wb-cs .wb-gl{stroke:var(--wb-line);stroke-width:1;}
ui-workbook .wb-cs .wb-ax{stroke:var(--wb-line2);stroke-width:1;}
ui-workbook .wb-cs .wb-bar,ui-workbook .wb-cs .wb-pt{transition:fill .25s;}
ui-workbook .wb-cs .wb-bar.hi{stroke:var(--wb-strong);stroke-width:2;}
ui-workbook .wb-cs .wb-pt.hi{stroke:var(--wb-strong);stroke-width:3;}
ui-workbook .wb-cs .wb-ln{fill:none;stroke-width:3;transition:stroke .25s;}
ui-workbook .wb-tabs{height:38px;flex:none;display:flex;align-items:flex-end;gap:2px;margin:0 16px 15px 16px;padding:0 0 0 8px;border:1px solid var(--wb-line);border-top:0;border-radius:0 0 8px 8px;background:var(--wb-head);}
ui-workbook .wb-tab{height:32px;padding:0 18px;display:flex;align-items:center;font-size:0.82rem;color:var(--wb-dim);border-radius:0 0 8px 8px;white-space:nowrap;}
ui-workbook .wb-live .wb-tab{cursor:pointer;}
ui-workbook .wb-tab.on{background:var(--wb-panel);color:var(--wb-accent);font-weight:800;box-shadow:inset 0 -3px 0 var(--wb-accent);}
ui-workbook .wb-hint{position:absolute;left:50%;bottom:18px;transform:translateX(-50%);padding:6px 20px;border-radius:19px;background:var(--wb-bg);border:1px solid var(--wb-accent);color:var(--wb-accent);font-size:0.9rem;letter-spacing:2px;white-space:nowrap;pointer-events:none;z-index:9;animation:wbHint 1.6s ease-in-out infinite;}
ui-workbook .wb-hint.off{display:none;}
ui-workbook .wb-hint.wb-replay{pointer-events:auto;cursor:pointer;}
@keyframes wbHint{0%,100%{transform:translate(-50%,0);}50%{transform:translate(-50%,-5px);}}
`;
  const st = document.createElement('style'); st.id = 'ui-workbook-style'; st.textContent = STYLE; document.head.appendChild(st);

  /* 圖表座標軸：取整齊的刻度 */
  const niceMax = v => { if (!(v > 0)) return 1; const p = Math.pow(10, Math.floor(Math.log10(v))), f = v / p; return (f <= 1 ? 1 : f <= 2 ? 2 : f <= 2.5 ? 2.5 : f <= 5 ? 5 : 10) * p; };
  const short = n => { const a = Math.abs(n); if (a >= 1e6) return +(n / 1e6).toFixed(1) + 'M'; if (a >= 1e3) return +(n / 1e3).toFixed(1) + 'k'; return String(+n.toFixed(2)); };

  class UiWorkbook extends HTMLElement {
    connectedCallback() {
      if (this._init) return; this._init = true;
      if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', () => this._build(), { once: true });
      else this._build();
    }
    disconnectedCallback() { if (this._io) this._io.disconnect(); this._runId = (this._runId || 0) + 1; }

    _opt() {
      const a = (n, d) => this.hasAttribute(n) ? this.getAttribute(n) : d;
      const pick = (n, list, d) => {
        const v = String(a(n, d)).trim().toLowerCase();
        if (list.includes(v)) return v;
        console.warn(`[ui-workbook] ${n} 只接受 ${list.join('、')}，已改用 ${d}：${v}`);
        return d;
      };
      const themeName = pick('theme', Object.keys(THEMES), 'default'), th = THEMES[themeName];
      const lang = pick('ui-lang', ['zh', 'en'], th.lang), L = LABELS[lang];
      const canvas = Math.round(clamp(num(a('canvas-width'), 1200), 820, 1600));
      return {
        theme: themeName, lang, L, canvas, height: Math.round(clamp(num(a('canvas-height'), 620), 500, 900)), width: clamp(num(a('width'), canvas), 520, 1600),
        trigger: a('trigger', 'click'), delay: num(a('delay'), 300), interval: Math.max(300, num(a('interval'), 1500)),
        advance: pick('advance', ['auto', 'click'], 'auto'), typeSpeed: Math.max(10, num(a('type-speed'), 78)),
        replay: on(this, 'replay'), hint: a('hint', '點擊開始'), replayHint: a('replay-hint', '再播一次'),
        app: a('app-name', th.app), icon: a('app-icon', th.icon), title: a('title', L.untitled), user: a('user', 'A'), menus: a('menus', L.menus),
        hideTop: on(this, 'hide-top'), hideTools: on(this, 'hide-tools'), hideFormula: on(this, 'hide-formula'), hideTabs: on(this, 'hide-tabs'),
        editable: on(this, 'editable'), chartWidth: Math.round(clamp(num(a('chart-width'), 390), 260, 760)),
        rowHeight: Math.round(clamp(num(a('row-height'), 30), 22, 60)), colWidth: Math.round(clamp(num(a('col-width'), 110), 50, 360)),
        series: String(a('series-colors', th.series)).split('|').map(color).filter(Boolean),
        accent: color(a('accent', th.accent)), accent2: color(a('accent2', th.accent2)),
        bg: color(a('bg', 'base')), panel: color(a('panel', 'bg-alternative')), text: color(a('text-color', 'shell')),
        reveal: a('reveal-targets', ''), remove: a('remove-targets', '')
      };
    }

    _build() {
      if (this._built) return; this._built = true;
      const o = this._o = this._opt();
      this._bi = hasBI(); this._runId = 0; this._done = { shown: [], removed: [] };
      this.style.width = o.width + 'px';
      const v = {
        bg: o.bg, panel: o.panel, text: o.text, accent: o.accent, accent2: o.accent2, on: o.bg,
        strong: mix(o.text, '#FFFFFF', 0.62), dim: mix(o.text, o.panel, 0.62), line: mix(o.text, o.panel, 0.12), line2: mix(o.text, o.panel, 0.28),
        head: mix(o.text, o.panel, 0.05), hbg: mix(o.accent, o.panel, 0.1), sel: mix(o.accent, o.panel, 0.15), selh: mix(o.accent, o.panel, 0.25), selhead: mix(o.accent, o.panel, 0.2),
        cw: o.chartWidth + 'px', rh: o.rowHeight + 'px'
      };
      this._lo = k => mix(k, o.panel, 0.3);
      this._flashC = mix(o.accent, o.panel, 0.5); this._panel = o.panel;
      Object.keys(v).forEach(k => this.style.setProperty('--wb-' + k, v[k]));
      this._read();
      const frame = this.frame = document.createElement('div'); frame.className = 'wb-frame';
      const stage = this.stage = document.createElement('div'); stage.className = 'wb-stage';
      stage.style.width = o.canvas + 'px'; stage.style.height = o.height + 'px';
      frame.append(stage); this.append(frame);
      this._shell();
      this._initState();
      stage.addEventListener('click', e => this._click(e));
      stage.addEventListener('dblclick', e => this._dbl(e));
      this._fit();
      if (window.ResizeObserver) { this._ro = new ResizeObserver(() => this._fit()); this._ro.observe(this); }
      if (o.trigger === 'auto' && this.state === 'ready') {
        this._io = new IntersectionObserver(es => {
          if (es.some(e => e.isIntersecting) && this.state === 'ready') { this._io.disconnect(); setTimeout(() => this.play(), o.delay); }
        }, { threshold: 0.6 });
        this._io.observe(frame);
      }
    }
    _fit() {
      const w = this.clientWidth || this._o.width;
      this._s = w / this._o.canvas;
      this.frame.style.height = Math.round(this._o.height * this._s) + 'px';
      this.stage.style.transform = `scale(${this._s})`;
    }

    /* 讀取工作表：一行一列，| 分隔儲存格；空行略過 */
    _read() {
      const o = this._o;
      this.sheets = [...this.querySelectorAll(':scope > wb-sheet')].map((el, si) => {
        const charts = [...el.querySelectorAll('wb-chart')].map(c => ({
          type: (c.getAttribute('type') || 'bar').toLowerCase() === 'line' ? 'line' : 'bar', title: c.getAttribute('title') || '',
          labels: c.getAttribute('labels') || '', data: c.getAttribute('data') || '', names: c.getAttribute('names') || '', colors: c.getAttribute('colors') || '',
          max: c.hasAttribute('max') ? num(c.getAttribute('max'), NaN) : NaN, min: num(c.getAttribute('min'), 0)
        }));
        let text = ''; el.childNodes.forEach(n => { if (n.nodeType === 3) text += n.textContent; else if (n.nodeType === 1 && n.localName !== 'wb-chart') text += n.textContent; });
        const rows = text.split('\n').map(l => l.trim()).filter(Boolean).map(l => l.split('|').map(c => c.trim()));
        const ncol = Math.max(1, ...rows.map(r => r.length));
        const minR = Math.round(num(el.getAttribute('rows'), rows.length + 6)), minC = Math.round(num(el.getAttribute('cols'), ncol + 2));
        const R = Math.max(rows.length, minR), C = Math.max(ncol, minC);
        const cells = []; for (let r = 0; r < R; r++) { cells.push([]); for (let c = 0; c < C; c++) cells[r].push(rows[r] && rows[r][c] != null ? rows[r][c] : ''); }
        const widths = String(el.getAttribute('widths') || '').split('|').map(x => num(x, NaN));
        const formats = String(el.getAttribute('formats') || '').split('|').map(x => x.trim().toLowerCase());
        return {
          el, i: si, name: el.getAttribute('name') || `${o.L.sheet}${si + 1}`, R, C, cells, cells0: cells.map(r => r.slice()),
          header: el.getAttribute('header') !== 'false', widths, formats, currency: el.getAttribute('currency') || '$',
          decimals: Math.round(clamp(num(el.getAttribute('decimals'), 2), 0, 6)), charts, select0: el.getAttribute('select') || ''
        };
      });
      if (!this.sheets.length) console.warn('[ui-workbook] 沒有 <wb-sheet>，請至少寫一個工作表');
      this.steps = [...this.querySelectorAll(':scope > wb-do')].map(d => {
        const x = {}; ['sheet', 'select', 'note', 'cell', 'value', 'chart', 'wait'].forEach(k => { if (d.hasAttribute(k)) x[k] = d.getAttribute(k); });
        return x;
      });
    }

    /* ── 計算：公式結果與顯示文字 ── */
    _val(sh, r, c, stack) {
      if (r < 0 || c < 0 || r >= sh.R || c >= sh.C) return NaN;
      const raw = sh.cells[r][c];
      if (String(raw).startsWith('=')) {
        const key = r + ',' + c; stack = stack || new Set();
        if (stack.has(key)) return NaN;
        stack.add(key);
        try { const v = evaluate(raw, (rr, cc) => this._val(sh, rr, cc, stack)); stack.delete(key); return v; }
        catch (e) { stack.delete(key); return NaN; }
      }
      return toNum(raw);
    }
    _show(sh, r, c) {
      const raw = sh.cells[r][c];
      if (!String(raw).startsWith('=')) return { text: raw, numeric: Number.isFinite(toNum(raw)), formula: false };
      let v;
      try { v = evaluate(raw, (rr, cc) => this._val(sh, rr, cc, new Set([r + ',' + c]))); } catch (e) { return { text: '#ERROR', numeric: true, formula: true, err: true }; }
      if (!Number.isFinite(v)) return { text: '#DIV/0', numeric: true, formula: true, err: true };
      const f = sh.formats[c] || 'auto', d = sh.decimals;
      const fixed = (n, k) => { const s = n.toFixed(k); const [ip, dp] = s.split('.'); return ip.replace(/\B(?=(\d{3})+(?!\d))/g, ',') + (dp ? '.' + dp : ''); };
      let text;
      if (f === 'pct') text = fixed(v * 100, 0) + '%';
      else if (f === 'pct1') text = fixed(v * 100, 1) + '%';
      else if (f === 'money') text = sh.currency + fixed(v, 2);
      else if (f === 'int') text = fixed(v, 0);
      else if (f === 'n1') text = fixed(v, 1);
      else if (f === 'n2') text = fixed(v, 2);
      else text = Number.isInteger(v) ? fixed(v, 0) : fixed(+v.toFixed(d), d).replace(/\.?0+$/, '');
      return { text, numeric: true, formula: true };
    }

    _shell() {
      const o = this._o, L = o.L;
      this.stage.innerHTML = `${o.hideTop ? '' : `<div class="wb-top"><div class="wb-logo">${iconHTML(o.icon, o.app, this._bi)}</div><div class="wb-doc"><b>${esc(o.title)}</b><div class="wb-menus">${o.menus.split('|').map(m => `<span>${esc(m.trim())}</span>`).join('')}</div></div><div class="wb-app">${esc(o.app)}</div>${o.user ? `<div class="wb-me">${esc(first(o.user))}</div>` : ''}</div>`}
${o.hideTools ? '' : `<div class="wb-tools"><span>${I.undo}</span><span>${I.redo}</span><i></i><span>100%</span><i></i><span>$</span><span>%</span><span>.0</span><span>.00</span><i></i><span><b>B</b></span><span><i style="width:auto;height:auto;margin:0;background:none;font-style:italic">I</i></span><span><s>S</s></span><i></i><span>${I.chart}</span></div>`}
${o.hideFormula ? '' : `<div class="wb-fbar"><div class="wb-ref"></div>${I.fx}<div class="wb-fv"></div></div>`}
<div class="wb-body"${o.hideFormula ? ' style="margin-top:8px;border-radius:8px 8px 0 0"' : ''}><div class="wb-gridw"></div><div class="wb-chartp off"><div class="wb-ch"></div><div class="wb-cl"></div><div class="wb-cs"></div></div></div>
${o.hideTabs ? '<div style="height:15px"></div>' : `<div class="wb-tabs">${this.sheets.map((s, i) => `<div class="wb-tab" data-s="${i}">${esc(s.name)}</div>`).join('')}</div>`}
<div class="wb-hint off"></div>`;
      const q = s => this.stage.querySelector(s);
      this.gridW = q('.wb-gridw'); this.refEl = q('.wb-ref'); this.fvEl = q('.wb-fv'); this.chartP = q('.wb-chartp');
      this.chTitle = q('.wb-ch'); this.chLegend = q('.wb-cl'); this.chSvg = q('.wb-cs'); this.hintEl = q('.wb-hint');
    }

    _initState() {
      const o = this._o;
      this.sheets.forEach(s => { s.cells = s.cells0.map(r => r.slice()); s.sel = parseRange(s.select0) || null; s.chartOn = s.charts.length > 0; });
      this._sheet(0, true);
      this.stage.classList.remove('wb-click', 'wb-live');
      if (!this.steps.length) { this.state = 'done'; this.stage.classList.add('wb-live'); this.hintEl.className = 'wb-hint off'; return; }
      this.state = 'ready';
      this.stage.classList.toggle('wb-click', o.trigger === 'click');
      this.hintEl.className = 'wb-hint' + (o.hint && o.trigger === 'click' ? '' : ' off');
      this.hintEl.textContent = o.hint;
    }

    /* 切換工作表：重畫格線與圖表 */
    _sheet(i, quiet) {
      const o = this._o;
      if (typeof i === 'string' && !/^\d+$/.test(i.trim())) { const k = this.sheets.findIndex(s => s.name === i.trim()); if (k < 0) { console.warn(`[ui-workbook] 找不到工作表「${i}」`); return; } i = k; }
      else i = Math.round(num(i, 0));
      const sh = this.sh = this.sheets[clamp(i, 0, this.sheets.length - 1)];
      if (!sh) return;
      this.stage.querySelectorAll('.wb-tab').forEach(t => t.classList.toggle('on', +t.dataset.s === sh.i));
      const w = c => Math.round(num(sh.widths[c], o.colWidth));
      let html = `<table class="wb-t"><colgroup><col style="width:50px">${Array.from({ length: sh.C }, (_, c) => `<col style="width:${w(c)}px">`).join('')}</colgroup><thead><tr><th></th>${Array.from({ length: sh.C }, (_, c) => `<th data-h="${c}">${colName(c)}</th>`).join('')}</tr></thead><tbody>`;
      for (let r = 0; r < sh.R; r++) {
        html += `<tr><th data-rh="${r}">${r + 1}</th>`;
        for (let c = 0; c < sh.C; c++) html += `<td data-r="${r}" data-c="${c}"></td>`;
        html += '</tr>';
      }
      html += '</tbody></table><div class="wb-box"><i></i></div><div class="wb-note off"></div>';
      this.gridW.innerHTML = html;
      this.tbl = this.gridW.querySelector('.wb-t'); this.box = this.gridW.querySelector('.wb-box'); this.noteEl = this.gridW.querySelector('.wb-note');
      this.gridW.scrollTop = 0; this.gridW.scrollLeft = 0;
      this._paint();
      this._chart();
      this._select(sh.sel, true);
      if (!quiet) {
        this.tbl.animate([{ transform: 'translateY(8px)' }, { transform: 'none' }], { duration: 288, easing: 'ease-out' });
        this.dispatchEvent(new CustomEvent('ui-workbook:sheet', { bubbles: true, detail: { index: sh.i, name: sh.name } }));
      }
    }
    _td(r, c) { return this.tbl.querySelector(`td[data-r="${r}"][data-c="${c}"]`); }
    /* 重新計算並更新所有儲存格的顯示；changed 為真時讓變動的儲存格亮一下 */
    _paint(flash) {
      const sh = this.sh;
      for (let r = 0; r < sh.R; r++) for (let c = 0; c < sh.C; c++) {
        const td = this._td(r, c), s = this._show(sh, r, c);
        const before = td.textContent;
        td.textContent = s.text;
        td.className = (s.numeric ? 'wb-n' : '') + (s.formula ? ' wb-f' : '') + (s.err ? ' wb-err' : '') + (sh.header && r === 0 && String(sh.cells[r][c]).trim() ? ' wb-hd' : '');
        if (flash && before !== s.text && td.animate) td.animate([{ backgroundColor: this._flashC }, { backgroundColor: this._panel }], { duration: 1100, easing: 'ease-out' });
      }
      if (this.sh.sel) this._mark(this.sh.sel);
    }

    /* ── 選取：格子底色、外框、欄列標頭、公式列，以及圖表連動 ── */
    _select(g, quiet) {
      const sh = this.sh;
      if (!g) { this.box.classList.remove('on'); this._mark(null); this._formula(null); this._chartHi(null); return; }
      g = { r1: clamp(g.r1, 0, sh.R - 1), r2: clamp(g.r2, 0, sh.R - 1), c1: clamp(g.c1, 0, sh.C - 1), c2: clamp(g.c2, 0, sh.C - 1) };
      sh.sel = g;
      const a = this._td(g.r1, g.c1), b = this._td(g.r2, g.c2);
      const L = a.offsetLeft, T = a.offsetTop, W = b.offsetLeft + b.offsetWidth - L, H = b.offsetTop + b.offsetHeight - T;
      this.box.classList.add('on');
      Object.assign(this.box.style, { left: (L - 1) + 'px', top: (T - 1) + 'px', width: (W + 1) + 'px', height: (H + 1) + 'px' });
      this._mark(g); this._formula(g); this._chartHi(g);
      if (!quiet) {
        const sc = this.gridW;
        if (T < sc.scrollTop + 30 || T + H > sc.scrollTop + sc.clientHeight - 20) sc.scrollTo({ top: Math.max(0, T - 60), behavior: 'smooth' });
        if (L < sc.scrollLeft + 50 || L + W > sc.scrollLeft + sc.clientWidth) sc.scrollTo({ left: Math.max(0, L - 80), behavior: 'smooth' });
        this.dispatchEvent(new CustomEvent('ui-workbook:select', { bubbles: true, detail: { range: rangeName(g), sheet: sh.name } }));
      }
    }
    _mark(g) {
      this.tbl.querySelectorAll('.in').forEach(x => x.classList.remove('in'));
      if (!g) return;
      for (let r = g.r1; r <= g.r2; r++) for (let c = g.c1; c <= g.c2; c++) { const td = this._td(r, c); if (td) td.classList.add('in'); }
      for (let c = g.c1; c <= g.c2; c++) { const h = this.tbl.querySelector(`th[data-h="${c}"]`); if (h) h.classList.add('in'); }
      for (let r = g.r1; r <= g.r2; r++) { const h = this.tbl.querySelector(`th[data-rh="${r}"]`); if (h) h.classList.add('in'); }
    }
    _formula(g, typed) {
      if (!this.refEl) return;
      this.refEl.textContent = g ? rangeName(g) : '';
      if (typed != null) { this.fvEl.innerHTML = esc(typed) + '<span class="wb-caret"></span>'; return; }
      this.fvEl.textContent = g ? this.sh.cells[g.r1][g.c1] : '';
    }
    /* 註解泡泡：顯示在選取範圍的下方 */
    _note(text) {
      const n = this.noteEl, g = this.sh.sel;
      if (!text || !g) { n.classList.add('off'); return; }
      n.textContent = text; n.classList.remove('off');
      const a = this._td(g.r1, g.c1), b = this._td(g.r2, g.c2);
      const left = Math.min(a.offsetLeft, this.tbl.offsetWidth - 300), top = b.offsetTop + b.offsetHeight + 10;
      n.style.left = Math.max(50, left) + 'px'; n.style.top = top + 'px';
      n.animate([{ transform: 'translateY(8px) scale(.96)' }, { transform: 'none' }], { duration: 288, easing: 'cubic-bezier(.2,.8,.3,1.2)' });
      const sc = this.gridW;
      if (top + 70 > sc.scrollTop + sc.clientHeight) sc.scrollTo({ top: top + 90 - sc.clientHeight, behavior: 'smooth' });
    }

    /* ── 圖表：長條圖或折線圖，每個長條與資料點記住來源儲存格 ── */
    _chart() {
      const sh = this.sh, o = this._o, ch = sh.charts[0];
      this.chartP.classList.toggle('off', !ch || !sh.chartOn);
      if (!ch) { this._cdata = null; return; }
      const lab = parseRange(ch.labels), ranges = ch.data.split(',').map(s => parseRange(s)).filter(Boolean);
      if (!ranges.length) { console.warn('[ui-workbook] <wb-chart> 需要 data，例如 data="B2:B6,C2:C6"'); return; }
      const names = ch.names ? ch.names.split('|') : ranges.map(g => { const r = g.r1 - 1; return r >= 0 ? String(sh.cells[r][g.c1]) : colName(g.c1); });
      const cols = ch.colors ? ch.colors.split('|').map(color) : o.series;
      const series = ranges.map((g, k) => {
        const pts = []; for (let r = g.r1; r <= g.r2; r++) for (let c = g.c1; c <= g.c2; c++) pts.push({ r, c, v: this._val(sh, r, c) });
        return { name: names[k] || '', color: cols[k % cols.length] || o.accent, pts };
      });
      const n = Math.max(...series.map(s => s.pts.length));
      const labels = []; if (lab) { for (let r = lab.r1; r <= lab.r2; r++) for (let c = lab.c1; c <= lab.c2; c++) labels.push(String(this._show(sh, r, c).text)); }
      while (labels.length < n) labels.push(String(labels.length + 1));
      this.chTitle.textContent = ch.title || '';
      this.chLegend.innerHTML = series.map(s => `<span><i style="background:${s.color}"></i>${esc(s.name)}</span>`).join('');
      const W = Math.max(160, (this.chSvg.clientWidth || o.chartWidth) - 16), H = Math.max(160, (this.chSvg.clientHeight || 318) - 18), padL = 38, padB = 26, padT = 10, padR = 8;
      const vals = series.flatMap(s => s.pts.map(p => p.v)).filter(Number.isFinite);
      const top = Number.isFinite(ch.max) ? ch.max : niceMax(Math.max(0, ...vals)), bot = Math.min(ch.min, ...vals.filter(v => v < 0), 0);
      const y = v => padT + (H - padT - padB) * (1 - (v - bot) / (top - bot || 1));
      const cw = (W - padL - padR) / n;
      let g = '';
      for (let k = 0; k <= 5; k++) { const v = bot + (top - bot) * k / 5, yy = y(v); g += `<line class="wb-gl" x1="${padL}" x2="${W - padR}" y1="${yy}" y2="${yy}"/><text x="${padL - 6}" y="${yy + 3}" text-anchor="end">${short(v)}</text>`; }
      g += `<line class="wb-ax" x1="${padL}" x2="${W - padR}" y1="${y(0)}" y2="${y(0)}"/>`;
      labels.slice(0, n).forEach((t, k) => { g += `<text x="${padL + cw * (k + 0.5)}" y="${H - 8}" text-anchor="middle">${esc(t.length > 9 ? t.slice(0, 8) + '…' : t)}</text>`; });
      if (ch.type === 'bar') {
        const gw = cw * 0.72, bw = gw / series.length;
        series.forEach((s, si) => s.pts.forEach((p, k) => {
          if (!Number.isFinite(p.v)) return;
          const x = padL + cw * k + (cw - gw) / 2 + bw * si, y0 = y(Math.max(0, p.v)), y1 = y(Math.min(0, p.v));
          g += `<rect class="wb-bar" data-r="${p.r}" data-c="${p.c}" data-k="${si}" x="${x + 1}" y="${y0}" width="${Math.max(2, bw - 2)}" height="${Math.max(1, y1 - y0)}" rx="2" style="fill:${s.color}"/>`;
        }));
      } else {
        series.forEach((s, si) => {
          const pts = s.pts.map((p, k) => Number.isFinite(p.v) ? [padL + cw * (k + 0.5), y(p.v), p] : null).filter(Boolean);
          g += `<polyline class="wb-ln" data-k="${si}" points="${pts.map(q => q[0] + ',' + q[1]).join(' ')}" style="stroke:${s.color}"/>`;
          pts.forEach(q => { g += `<circle class="wb-pt" data-r="${q[2].r}" data-c="${q[2].c}" data-k="${si}" cx="${q[0]}" cy="${q[1]}" r="5" style="fill:${s.color}"/>`; });
        });
      }
      this.chSvg.innerHTML = `<svg viewBox="0 0 ${W} ${H}">${g}</svg>`;
      this._cdata = series;
      if (sh.sel) this._chartHi(sh.sel);
    }
    /* 選取範圍有包含圖表資料時：範圍內的長條、資料點亮起，其他變暗 */
    _chartHi(g) {
      if (!this._cdata) return;
      const els = [...this.chSvg.querySelectorAll('.wb-bar, .wb-pt')];
      const inR = el => g && +el.dataset.r >= g.r1 && +el.dataset.r <= g.r2 && +el.dataset.c >= g.c1 && +el.dataset.c <= g.c2;
      const any = els.some(inR);
      els.forEach(el => {
        const s = this._cdata[+el.dataset.k], hi = any && inR(el);
        el.classList.toggle('hi', hi);
        el.style.fill = any && !hi ? this._lo(s.color) : s.color;
      });
      this.chSvg.querySelectorAll('.wb-ln').forEach(l => { const s = this._cdata[+l.dataset.k]; const hit = any && els.some(e => +e.dataset.k === +l.dataset.k && inR(e)); l.style.stroke = any && !hit ? this._lo(s.color) : s.color; });
    }

    /* ── 寫入儲存格（播放時有打字動畫） ── */
    async _type(ref, value, alive) {
      const p = parseRef(ref); if (!p) { console.warn(`[ui-workbook] 無效的儲存格「${ref}」`); return; }
      const sh = this.sh;
      this._select({ r1: p.r, c1: p.c, r2: p.r, c2: p.c });
      const td = this._td(p.r, p.c), chars = Array.from(String(value));
      let typed = '';
      for (const ch of chars) {
        typed += ch; this._formula(sh.sel, typed); td.textContent = typed; td.className = 'in' + (String(typed).startsWith('=') ? ' wb-f' : '');
        await wait(this._o.typeSpeed); if (alive && !alive()) return;
      }
      await wait(200);
      this.setCell(ref, value);
    }
    setCell(ref, value) {
      const p = parseRef(ref); if (!p) return;
      const sh = this.sh; if (p.r >= sh.R || p.c >= sh.C) { console.warn(`[ui-workbook] ${ref} 超出工作表範圍`); return; }
      sh.cells[p.r][p.c] = String(value);
      this._paint(true); this._chart(); this._formula(sh.sel);
      this.dispatchEvent(new CustomEvent('ui-workbook:change', { bubbles: true, detail: { cell: ref.toUpperCase(), value: String(value), shown: this._show(sh, p.r, p.c).text, sheet: sh.name } }));
    }
    getValue(ref, sheet) {
      const sh = sheet != null ? this.sheets.find(s => s.name === sheet || s.i === sheet - 1) || this.sh : this.sh, p = parseRef(ref);
      return p ? this._val(sh, p.r, p.c) : NaN;
    }

    play() {
      if (!this._o || this.state !== 'ready') return this._playP || Promise.resolve();
      this._playP = this._play().finally(() => { this._playP = null; });
      return this._playP;
    }
    start() { return this.play(); }
    async _play() {
      const o = this._o, run = ++this._runId, alive = () => run === this._runId;
      this.state = 'playing'; this.hintEl.classList.add('off'); this.stage.classList.remove('wb-click');
      this.dispatchEvent(new CustomEvent('ui-workbook:start', { bubbles: true }));
      await wait(300); if (!alive()) return;
      for (const s of this.steps) {
        if (s.sheet != null) {
          const k = /^\d+$/.test(String(s.sheet).trim()) ? +s.sheet - 1 : this.sheets.findIndex(x => x.name === String(s.sheet).trim());
          if (k >= 0 && this.sheets[k] !== this.sh) { this._sheet(k); await wait(388); if (!alive()) return; }
        }
        if (s.chart != null) { this.sh.chartOn = s.chart !== 'hide'; this._chart(); }
        if (s.select != null) { const g = parseRange(s.select); if (g) { this._note(''); this._select(g); await wait(388); if (!alive()) return; } else console.warn(`[ui-workbook] 無效的範圍「${s.select}」`); }
        if (s.cell != null) { this._note(''); await this._type(s.cell, s.value || '', alive); if (!alive()) return; }
        if (s.note != null) this._note(s.note);
        if (o.advance === 'click') {
          await new Promise(r => { this._waitNext = r; }); if (!alive()) return;
        } else { await wait(o.interval + num(s.wait, 0)); if (!alive()) return; }
      }
      this.state = 'done'; this.stage.classList.add('wb-live');
      const r = this._runTargets();
      if (o.replay && o.replayHint) { this.hintEl.className = 'wb-hint wb-replay'; this.hintEl.textContent = o.replayHint; }
      this.dispatchEvent(new CustomEvent('ui-workbook:done', { bubbles: true, detail: r }));
    }
    next() { if (this._waitNext) { const r = this._waitNext; this._waitNext = null; r(); } }

    _click(e) {
      const o = this._o;
      if (this.state === 'ready' && o.trigger === 'click') { this.play(); return; }
      if (e.target.closest('.wb-replay')) { this.reset(); this.play(); return; }
      if (this.state === 'playing') { if (o.advance === 'click') this.next(); return; }
      if (e.target.closest('.wb-edit')) return;
      const tab = e.target.closest('.wb-tab'); if (tab) { this._note(''); this._sheet(+tab.dataset.s); return; }
      const td = e.target.closest('td[data-r]');
      if (td) {
        const r = +td.dataset.r, c = +td.dataset.c, g = this.sh.sel;
        this._note('');
        if (e.shiftKey && g) this._select({ r1: g.r1, c1: g.c1, r2: r, c2: c });
        else this._select({ r1: r, c1: c, r2: r, c2: c });
        return;
      }
      const hc = e.target.closest('th[data-h]'); if (hc) { const c = +hc.dataset.h; this._select({ r1: 0, r2: this.sh.R - 1, c1: c, c2: c }); return; }
      const hr = e.target.closest('th[data-rh]'); if (hr) { const r = +hr.dataset.rh; this._select({ r1: r, r2: r, c1: 0, c2: this.sh.C - 1 }); }
    }
    /* editable：雙擊儲存格編輯，Enter 確定，Esc 取消 */
    _dbl(e) {
      if (!this._o.editable || this.state === 'playing' || this.state === 'ready') return;
      const td = e.target.closest('td[data-r]'); if (!td) return;
      const r = +td.dataset.r, c = +td.dataset.c, sh = this.sh;
      const inp = document.createElement('input'); inp.className = 'wb-edit'; inp.value = sh.cells[r][c];
      Object.assign(inp.style, { left: td.offsetLeft + 'px', top: td.offsetTop + 'px', width: td.offsetWidth + 'px', height: td.offsetHeight + 'px' });
      this.gridW.append(inp); inp.focus(); inp.select();
      let done = false;
      const finish = ok => { if (done) return; done = true; const v = inp.value; inp.remove(); if (ok) this.setCell(colName(c) + (r + 1), v); };
      inp.addEventListener('keydown', k => { k.stopPropagation(); if (k.key === 'Enter') finish(true); else if (k.key === 'Escape') finish(false); });
      inp.addEventListener('input', () => this._formula(sh.sel, inp.value));
      inp.addEventListener('blur', () => finish(true));
    }

    reset() {
      if (!this._o) return;
      this._runId++; this._waitNext = null;
      this._undoTargets();
      if (window.UiBtn && typeof window.UiBtn.reset === 'function') window.UiBtn.reset(this);
      this._initState();
      this.dispatchEvent(new CustomEvent('ui-workbook:reset', { bubbles: true }));
    }
    get done() { return this.state === 'done'; }

    /* ── 播放完結後：顯示、刪除指定元素。寫 id 可省略 #，也可以寫完整選擇器（如 .tip） ── */
    _targets(list) {
      return String(list || '').split(',').map(s => s.trim()).filter(Boolean).flatMap(s => {
        const sel = /^[#.\[]/.test(s) || /[\s>:~+]/.test(s) ? s : '#' + s;
        try {
          const found = [...document.querySelectorAll(sel)];
          if (!found.length) console.warn(`[ui-workbook] 找不到「${s}」`);
          return found;
        } catch (e) { console.warn(`[ui-workbook] 無效的選擇器「${s}」`); return []; }
      });
    }
    _runTargets() {
      const o = this._o, shown = [], removed = [];
      this._targets(o.reveal).forEach(el => {
        shown.push({ el, vis: uivSave(el) });
        uivShow(el);
        if (el.animate) el.animate([{ transform: 'translateY(16px) scale(.97)' }, { transform: 'none' }], { duration: 520, easing: 'cubic-bezier(.2,.9,.3,1.2)' });
      });
      this._targets(o.remove).forEach(el => { if (!el.parentNode) return; removed.push({ el, parent: el.parentNode, next: el.nextSibling }); el.remove(); });
      this._done = { shown, removed };
      return { revealed: shown.map(x => x.el), removed: removed.map(x => x.el) };
    }
    _undoTargets() {
      const d = this._done || { shown: [], removed: [] };
      d.shown.forEach(x => { uivRestore(x.el, x.vis); });
      d.removed.slice().reverse().forEach(x => { x.parent.insertBefore(x.el, x.next && x.next.parentNode === x.parent ? x.next : null); });
      this._done = { shown: [], removed: [] };
    }
  }

  ['wb-sheet', 'wb-chart', 'wb-do'].forEach(t => customElements.define(t, class extends HTMLElement {}));
  customElements.define('ui-workbook', UiWorkbook);
  window.UiWorkbook = { colors: PALETTE, themes: Object.keys(THEMES), evaluate };

  const reg = () => { const L = window.LinkWhen; if (L && L.doneEvents && !L.doneEvents['ui-workbook']) L.doneEvents['ui-workbook'] = 'ui-workbook:done'; };
  reg(); customElements.whenDefined('link-when').then(reg);
})();
