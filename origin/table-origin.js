/* table-origin.js：表格出場動畫。
   先在通用的辦公、聊天、程式開發或筆記畫面裡演示一張表格怎麼產生，演完畫面淡出，再顯示真正的 <mini-table>。
   from 控制畫面：doc（文件，預設）、sheet（試算表）、db（資料庫）、note（筆記本）、chat（聊天）、ide（程式編輯器）、form（表單設計）、vault（Markdown 筆記庫）；
   也接受 word、excel、access、onenote、teams、vs、vb、obsidian 等別名。
   資料只寫一次：表格內容來自包在裡面的 <mini-table>，演示畫面依它畫出的表格產生。
   演完後 mini-table 原地顯示；寫 target 時搬到指定的元素或 <ui-cards> 的 <card-item>。
   語意標籤：<table-origin> <origin-text>
   需要載入 mini/mini-table.js（載入順序不拘）。單一檔案，CSS 內建，不使用 Shadow DOM。
   顏色一律實色，不使用透明度；只有最後的轉場用淡出淡入。畫面是自創的通用介面，不模仿任何真實產品。
   視窗上方預設是功能區（分頁加上分組按鈕），播放時會切分頁、按按鈕；ribbon="off" 改回單列工具列。 */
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

  const PALETTE = { base:'#0C0D0C', shell:'#C6C7BD', vanilla:'#DBEDD8', yellow:'#E3D322', pink:'#FF91D7', red:'#EF6661', green:'#71CD76', blue:'#5DBAE8', brave:'#4F8BFF', violet:'#B484E8', gray:'#86877F', key:'#51DBCF', calm:'#A3C4BC', quiet:'#8EA4DE', sage:'#96AE76', playful:'#FFA987', urgent:'#FF2E63', energetic:'#B6FF00', dreamy:'#C394CD', salmon:'#FFC88A', 'bg-alternative':'#2D2D2D' };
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

  const MODES = { doc: 'doc', word: 'doc', sheet: 'sheet', excel: 'sheet', db: 'db', access: 'db', note: 'note', onenote: 'note',
    chat: 'chat', teams: 'chat', ide: 'ide', vs: 'ide', visualstudio: 'ide', vs2026: 'ide', form: 'form', vb: 'form', vbnet: 'form', 'vb.net': 'form',
    vault: 'vault', obsidian: 'vault', markdown: 'vault', md: 'vault' };
  const ACCENT = { doc: 'blue', sheet: 'green', db: 'violet', note: 'brave', chat: 'quiet', ide: 'key', form: 'calm', vault: 'dreamy' };
  const PLAY = { doc: '_playDoc', sheet: '_playSheet', db: '_playDb', note: '_playNote', chat: '_playChat', ide: '_playIde', form: '_playForm', vault: '_playVault' };

  const sv = (w, h, body) => `<svg class="to-svg" viewBox="0 0 20 20" width="${w}" height="${h}">${body}</svg>`;
  const I = {
    doc: sv(18, 18, '<path d="M5 2H12L16 6V18H5Z" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linejoin="round"/><path d="M7.5 9H13.5M7.5 12H13.5M7.5 15H11" stroke="currentColor" stroke-width="1.6" stroke-linecap="round"/>'),
    sheet: sv(18, 18, '<rect x="2.5" y="3" width="15" height="15" rx="1.5" fill="none" stroke="currentColor" stroke-width="1.8"/><path d="M2.5 8H17.5M2.5 13H17.5M8 3V18" stroke="currentColor" stroke-width="1.6"/>'),
    note: sv(18, 18, '<path d="M5.5 2.5H16.5V17.5H5.5Z" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linejoin="round"/><path d="M3 6H8M3 10H8M3 13.5H8M9.5 7H13.5" stroke="currentColor" stroke-width="1.6" stroke-linecap="round"/>'),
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
  /* 功能區圖示：同一組線條，大按鈕 22px、小按鈕 16px */
  const R = {
    paste: '<rect x="3.5" y="3.5" width="13" height="15" rx="1.5"/><path d="M7 2H13V6H7Z" fill="currentColor"/>',
    cut: '<circle cx="6" cy="15" r="2.5"/><circle cx="13" cy="15" r="2.5"/><path d="M7.5 13L15 3M12 13L5 3"/>',
    copy: '<rect x="6" y="6" width="11" height="12" rx="1"/><path d="M3 13V3H12"/>',
    find: '<circle cx="8.5" cy="8.5" r="5.5"/><path d="M12.5 12.5L17.5 17.5"/>',
    page: '<path d="M5 2H15V18H5Z"/><path d="M10 7V13M7 10H13"/>',
    image: '<rect x="2.5" y="3.5" width="15" height="13" rx="1.5"/><circle cx="7" cy="8" r="1.5"/><path d="M3 15L8 10.5L11 13L13.5 10.5L17 15"/>',
    chart: '<path d="M3 17H17"/><path d="M6 15V9M10 15V5M13.5 15V11" stroke-width="2.5"/>',
    link: '<path d="M8 13H6A3.5 3.5 0 0 1 6 6H8M12 6H13A3.5 3.5 0 0 1 13 13H12M7 9.5H13"/>',
    comment: '<path d="M3 3.5H17V13.5H9L5 17V13.5H3Z"/>',
    list: '<path d="M7 5H17M7 10H17M7 15H17"/><circle cx="3.5" cy="5" r="1.2" fill="currentColor"/><circle cx="3.5" cy="10" r="1.2" fill="currentColor"/><circle cx="3.5" cy="15" r="1.2" fill="currentColor"/>',
    border: '<rect x="3" y="3" width="15" height="15"/><path d="M10.5 3V18M3 10.5H18" stroke-dasharray="1.5 1.5"/>',
    merge: '<rect x="2.5" y="5" width="15" height="10"/><path d="M6.5 10H13.5M11 7.5L13.5 10L11 12.5M9 7.5L6.5 10L9 12.5"/>',
    wrap: '<path d="M3 5H17M3 10H13.5A2.5 2.5 0 0 1 13.5 15H10M11.5 13L9.5 15L11.5 17M3 15H6"/>',
    design: '<path d="M3 17L5 12L13.5 3.5L16.5 6.5L8 15Z"/>',
    query: '<rect x="2.5" y="3" width="10" height="10" rx="1"/><path d="M2.5 6.5H12.5"/><circle cx="13" cy="13" r="3"/><path d="M15.2 15.2L18 18"/>',
    form: '<rect x="3" y="2.5" width="15" height="15" rx="1"/><path d="M6 7H9M11 7H15M6 11H9M11 11H15M6 15H9"/>',
    report: '<path d="M5 2H15V18H5Z"/><path d="M7.5 15V11M10 15V7.5M12.5 15V9.5"/>',
    plus: '<path d="M10 3V17M3 10H17"/>',
    save: '<path d="M3 3H15L17 5V17H3Z"/><path d="M6 17V11H13V17M6 3V7H12V3"/>',
    del: '<path d="M3 3L17 17M17 3L3 17"/>',
    table: '<rect x="2.5" y="3" width="15" height="13" rx="1"/><path d="M2.5 7.5H17.5M2.5 11.5H17.5M8 7.5V16"/>',
    sum: '<path d="M15 3H5L11 10L5 17H15"/>',
    sortA: '<path d="M6 3V17M3 13L6 17L9 13"/><path d="M12 6H17M12 10H16M12 15H15"/>',
    filter: '<path d="M3 3H17L11.5 10V16L8.5 17.5V10Z"/>',
    cal: '<rect x="3" y="3.5" width="15" height="13.5" rx="1.5"/><path d="M3 7.5H18M7 2V5M13.5 2V5"/>',
    tag: '<rect x="3" y="3" width="13" height="13" rx="2"/><path d="M6.5 9.5L9 12L13 6.5"/>',
    star: '<path d="M10 2.5L12.2 7.3L17.5 7.8L13.5 11.3L15 16.5L10 13.8L5.3 16.5L6.5 11.3L2.5 7.8L7.8 7.3Z"/>',
    ask: '<circle cx="10" cy="10" r="7.5"/><path d="M7.8 7.8A2.2 2.2 0 1 1 10 10V11.5M10 13.9V13.9"/>',
    bell: '<path d="M5 13.5V9A5 5 0 0 1 15 9V13.5L16.5 15.5H3.5Z"/><path d="M8.5 17.5H11.5"/>',
    people: '<circle cx="7.5" cy="7" r="3"/><path d="M2.5 17C2.5 13.5 5 11.5 7.5 11.5S12.5 13.5 12.5 17"/><circle cx="13.5" cy="7.5" r="2.5"/><path d="M13.5 11.5C15.8 11.5 17.5 13 17.5 16"/>',
    send: '<path d="M3 10L17 3L13 17L10 11Z"/>',
    attach: '<path d="M13 6.5L7.5 12A2 2 0 0 0 10.3 15L16 9.3A3.5 3.5 0 0 0 11 3.8L5 9.8A5 5 0 0 0 12 17"/>',
    code: '<path d="M7 5L2.5 10L7 15M13 5L17.5 10L13 15M11 3.5L9 16.5"/>',
    window: '<rect x="2.5" y="3.5" width="15" height="13" rx="1"/><path d="M2.5 7H17.5M6 10.5H11M6 13.5H13"/>',
    gem: '<path d="M10 2L16.5 7.5L10 18L3.5 7.5Z"/><path d="M3.5 7.5H16.5M10 2V18"/>',
    file: '<path d="M5 2H12L16 6V18H5Z"/><path d="M12 2V6H16"/>',
    folder: '<path d="M2.5 5H8L9.5 6.5H17.5V16H2.5Z"/>',
    book: '<path d="M10 5.5C8 3.8 5 3.5 2.5 3.5V15.5C5 15.5 8 16 10 17.5C12 16 15 15.5 17.5 15.5V3.5C15 3.5 12 3.8 10 5.5ZM10 5.5V17.5"/>',
    play: '<path d="M6 3.5L16 10L6 16.5Z" fill="currentColor"/>',
    alL: '<path d="M3 5H17M3 9H12M3 13H17M3 17H12"/>',
    alC: '<path d="M3 5H17M5.5 9H15.5M3 13H17M5.5 17H15.5"/>',
    alR: '<path d="M3 5H17M8 9H17M3 13H17M8 17H17"/>'
  };
  const ri = (n, w) => sv(w, w, `<g fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round">${R[n]}</g>`);
  const big = (b, n, label) => `<div class="to-rbig" data-b="${b}">${ri(n, 22)}<span>${label}</span></div>`;
  const sm = (b, n, label) => `<div class="to-rsm" data-b="${b}">${ri(n, 16)}<span>${label}</span></div>`;
  const tb = (b, inner) => `<div class="to-tb" data-b="${b}">${inner}</div>`;
  const tbi = (b, n) => tb(b, ri(n, 16));
  const dd = (text, w) => `<div class="to-tb to-box" style="min-width:${w}px"><span>${text}</span><span>▾</span></div>`;
  const grp = (label, body) => `<div class="to-rg"><div class="to-rgb">${body}</div><div class="to-rgl">${label}</div></div>`;
  const col = (...x) => `<div class="to-rcol">${x.join('')}</div>`;
  const line = (...x) => `<div class="to-rrow">${x.join('')}</div>`;
  const chk = (label, on) => `<div class="to-rsm"><span class="to-chk${on ? ' on' : ''}"></span><span>${label}</span></div>`;
  const clip = grp('剪貼簿', big('paste', 'paste', '貼上') + col(sm('cut', 'cut', '剪下'), sm('copy', 'copy', '複製')));
  const fontGrp = (face, size) => grp('字型', col(line(dd(face, 96), dd(size, 56)),
    line(tb('bold', '<b>B</b>'), tb('italic', '<i>I</i>'), tb('under', '<u>U</u>'), tb('fcolor', '<span class="to-fc">A</span>'))));
  const chip = (b, label, heavy, act) => `<div class="to-chip${act ? ' to-act' : ''}" data-b="${b}"><span class="to-chipt"${heavy ? ' style="font-weight:800"' : ''}>AaBb</span><span>${label}</span></div>`;
  const sw = (b, c, act) => `<div class="to-swatch${act ? ' to-act' : ''}" data-b="${b}" style="--to-sw:${c}"><i></i><i></i><i></i></div>`;
  const alignRow = () => line(tbi('alL', 'alL'), tbi('alC', 'alC'), tbi('alR', 'alR'));

  /* 紙張：vanilla 底、base 字；介面外框：base 與 bg-alternative */
  const PAPER = PALETTE.vanilla, INK = PALETTE.base, ALT = PALETTE['bg-alternative'];
  const GRID = mix(PAPER, INK, 0.78), HEADC = mix(PAPER, INK, 0.88), DESK = mix(ALT, INK, 0.6), MUTED = mix(PALETTE.shell, ALT, 0.6), RLINE = mix(PALETTE.shell, ALT, 0.18), NPAGES = mix(PALETTE.shell, ALT, 0.08), EDIT = mix(ALT, INK, 0.35), VBG = mix(ALT, INK, 0.55);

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

/* 功能區：分頁列加上分組面板，面板高度固定，切換分頁時畫面高度不變 */
table-origin .to-rtabs{height:30px;display:flex;align-items:stretch;gap:2px;padding:0 12px;background:${INK};font-size:0.82rem;}
table-origin .to-rtab{display:flex;align-items:center;padding:0 16px;color:${MUTED};border-radius:6px 6px 0 0;white-space:nowrap;}
table-origin .to-rtab.on{background:${ALT};color:${PALETTE.vanilla};font-weight:700;box-shadow:inset 0 -3px 0 var(--to-accent);}
table-origin .to-rtab.to-file{color:var(--to-accent);font-weight:700;}
table-origin .to-rtab.to-ctx{display:none;color:var(--to-accent);}
table-origin .to-rtab.to-ctx.show{display:flex;}
table-origin .to-rtab.to-ctx.on{color:${PALETTE.vanilla};}
table-origin .to-rpanel{display:none;height:92px;padding:6px 6px 0 6px;background:${ALT};border-bottom:1px solid ${INK};overflow:hidden;}
table-origin .to-rpanel.on{display:flex;}
table-origin .to-rg{display:flex;flex-direction:column;flex:none;padding:0 10px;border-right:1px solid ${RLINE};}
table-origin .to-rgb{flex:1;display:flex;align-items:center;gap:6px;}
table-origin .to-rgl{height:22px;display:flex;align-items:center;justify-content:center;font-size:0.7rem;color:${MUTED};white-space:nowrap;}
table-origin .to-rbig{min-width:58px;height:60px;padding:0 6px;border-radius:6px;display:flex;flex-direction:column;align-items:center;justify-content:center;gap:5px;color:${PALETTE.shell};font-size:0.75rem;white-space:nowrap;transition:background .15s,color .15s;}
table-origin .to-rcol{display:flex;flex-direction:column;justify-content:center;gap:2px;}
table-origin .to-rrow{display:flex;align-items:center;gap:2px;}
table-origin .to-rcol .to-tb{height:27px;}
table-origin .to-rsm{height:20px;display:flex;align-items:center;gap:6px;padding:0 6px;border-radius:5px;font-size:0.75rem;color:${PALETTE.shell};white-space:nowrap;transition:background .15s,color .15s;}
table-origin .to-tb{transition:background .15s,color .15s;}
table-origin .to-fc{font-family:Georgia,serif;font-weight:700;border-bottom:3px solid ${PALETTE.red};line-height:1.1;}
table-origin .to-chk{width:12px;height:12px;border:1px solid ${MUTED};border-radius:2px;flex:none;}
table-origin .to-chk.on{background:var(--to-accent);border-color:var(--to-accent);}
table-origin .to-chip{width:66px;height:56px;border:1px solid ${RLINE};border-radius:5px;background:${PAPER};color:${INK};display:flex;flex-direction:column;align-items:center;justify-content:center;gap:2px;font-size:0.7rem;transition:border-color .15s;}
table-origin .to-chip .to-chipt{font-size:1rem;line-height:1.2;}
table-origin .to-chip.to-act{border:2px solid var(--to-accent);background:${PAPER};color:${INK};}
table-origin .to-swatch{width:56px;height:38px;border:1px solid ${RLINE};display:flex;flex-direction:column;background:${PAPER};}
table-origin .to-swatch.to-act{border:2px solid var(--to-accent);background:${PAPER};}
table-origin .to-swatch i{flex:1;border-bottom:1px solid ${GRID};}
table-origin .to-swatch i:first-child{flex:1.2;background:var(--to-sw);}
table-origin .to-swatch i:nth-child(3){background:${HEADC};}
table-origin .to-act{background:var(--to-sel);color:${PALETTE.vanilla};}
table-origin .to-stage .to-press,table-origin .to-stage .to-press.to-act{background:var(--to-accent);color:${INK};}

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

/* 逐字顯示 */
table-origin .to-ch{visibility:hidden;font-style:normal;}
table-origin .to-ch.on{visibility:visible;}

/* 聊天 */
table-origin .to-cbody{display:flex;min-height:380px;}
table-origin .to-crail{width:68px;flex:none;background:${INK};padding:8px 0;display:flex;flex-direction:column;gap:2px;}
table-origin .to-crl{display:flex;flex-direction:column;align-items:center;gap:3px;padding:8px 0;color:${MUTED};font-size:0.68rem;}
table-origin .to-crl.on{color:var(--to-accent);box-shadow:inset 3px 0 0 var(--to-accent);}
table-origin .to-clist{width:230px;flex:none;background:${ALT};border-right:1px solid ${INK};font-size:0.82rem;}
table-origin .to-clh{height:52px;display:flex;align-items:center;justify-content:space-between;padding:0 16px;color:${PALETTE.vanilla};font-size:1.05rem;}
table-origin .to-cli{display:flex;align-items:center;gap:10px;padding:8px 12px;margin:0 6px;border-radius:6px;}
table-origin .to-cli.on{background:var(--to-sel);}
table-origin .to-clt{flex:1;min-width:0;}
table-origin .to-clt > div:first-child{display:flex;justify-content:space-between;gap:6px;color:${PALETTE.vanilla};}
table-origin .to-clt > div:first-child span{color:${MUTED};font-size:0.72rem;}
table-origin .to-clp{color:${MUTED};white-space:nowrap;overflow:hidden;text-overflow:ellipsis;font-size:0.78rem;}
table-origin .to-av{width:30px;height:30px;border-radius:50%;flex:none;display:flex;align-items:center;justify-content:center;color:${INK};font-weight:800;font-size:0.85rem;}
table-origin .to-cmain{flex:1;min-width:0;display:flex;flex-direction:column;background:${PAPER};}
table-origin .to-chead{height:52px;display:flex;align-items:center;gap:10px;padding:0 18px;background:${ALT};color:${PALETTE.vanilla};border-bottom:1px solid ${INK};font-size:0.9rem;}
table-origin .to-ctab{color:${MUTED};padding:0 8px;height:52px;display:flex;align-items:center;font-size:0.82rem;}
table-origin .to-ctab.on{color:${PALETTE.vanilla};box-shadow:inset 0 -3px 0 var(--to-accent);}
table-origin .to-thread{flex:1;padding:12px 22px;color:${INK};display:flex;flex-direction:column;gap:12px;}
table-origin .to-day{display:flex;align-items:center;gap:12px;color:${mix(INK, PAPER, 0.55)};font-size:0.75rem;}
table-origin .to-day::before,table-origin .to-day::after{content:"";flex:1;height:1px;background:${GRID};}
table-origin .to-msg{display:flex;gap:10px;align-items:flex-start;}
table-origin .to-msg.to-mine{justify-content:flex-end;}
table-origin .to-cmsg{visibility:hidden;}
table-origin .to-cmsg.on{visibility:visible;}
table-origin .to-bub{background:${HEADC};border-radius:8px;padding:8px 12px;max-width:78%;font-size:0.92rem;line-height:1.6;}
table-origin .to-mine .to-bub{background:var(--to-me);}
table-origin .to-meta{font-size:0.72rem;color:${mix(INK, PAPER, 0.6)};margin:0 0 2px 0;display:flex;gap:8px;}
table-origin .to-meta b{color:${INK};}
table-origin .to-doctable.to-ctable{margin:6px 0 2px 0;background:${PAPER};font-size:0.88rem;}
table-origin .to-ctable .to-row:not(.on) > *{border-color:var(--to-me);background:var(--to-me);}
table-origin .to-compose{margin:0 22px 16px 22px;border:1px solid ${GRID};border-bottom:2px solid var(--to-accent);border-radius:6px;background:${PAPER};color:${INK};}
table-origin .to-cin{height:38px;display:flex;align-items:center;padding:0 12px;white-space:nowrap;overflow:hidden;}
table-origin .to-cph{color:${mix(INK, PAPER, 0.5)};}
table-origin .to-cbar{display:flex;align-items:center;gap:2px;padding:0 6px 6px 6px;}
table-origin .to-cbar .to-tb{color:${mix(INK, PAPER, 0.7)};height:27px;}

/* 程式開發環境 */
table-origin .to-menu{height:28px;display:flex;align-items:center;gap:2px;padding:0 8px;background:${INK};font-size:0.8rem;color:${PALETTE.shell};}
table-origin .to-menu span{padding:0 8px;}
table-origin .to-run{gap:6px;padding:0 12px;border:1px solid ${MUTED};color:${PALETTE.green};}
table-origin .to-run span{color:${PALETTE.shell};}
table-origin .to-ide{display:flex;min-height:300px;background:${EDIT};}
table-origin .to-idemain{flex:1;min-width:0;display:flex;flex-direction:column;}
table-origin .to-dtabs{height:30px;display:flex;background:${ALT};font-size:0.8rem;}
table-origin .to-dtab{display:flex;align-items:center;gap:12px;padding:0 16px;color:${MUTED};}
table-origin .to-dtab.on{background:${EDIT};color:${PALETTE.vanilla};box-shadow:inset 0 2px 0 var(--to-accent);}
table-origin .to-editor{flex:1;padding:8px 0 12px 0;font-family:Consolas,"Cascadia Mono","Courier New",monospace;font-size:0.86rem;color:${PALETTE.shell};min-height:200px;}
table-origin .to-cl{display:flex;height:22px;line-height:22px;white-space:pre;}
table-origin .to-lnum{width:38px;flex:none;text-align:right;padding:0 16px 0 0;color:${MUTED};visibility:hidden;}
table-origin .to-cl.on .to-lnum{visibility:visible;}
table-origin .t-kw{color:${PALETTE.blue};}
table-origin .t-ty{color:${PALETTE.key};}
table-origin .t-st{color:${PALETTE.salmon};}
table-origin .t-cm{color:${PALETTE.green};}
table-origin .to-outp{border-top:1px solid ${INK};background:${INK};}
table-origin .to-otabs{height:28px;display:flex;align-items:stretch;gap:2px;padding:0 8px;background:${ALT};font-size:0.78rem;}
table-origin .to-otabs span{display:flex;align-items:center;padding:0 12px;color:${MUTED};}
table-origin .to-otabs span.on{color:${PALETTE.vanilla};box-shadow:inset 0 -2px 0 var(--to-accent);}
table-origin .to-obody{padding:8px 16px 12px 16px;font-family:Consolas,"Cascadia Mono","Courier New",monospace;font-size:0.82rem;color:${PALETTE.shell};}
table-origin .to-oline{visibility:hidden;line-height:1.7;}
table-origin .to-oline.on{visibility:visible;}
table-origin .to-otable{border-collapse:collapse;margin:6px 0 0 0;}
table-origin .to-otable th,table-origin .to-otable td{border:1px solid ${MUTED};padding:2px 12px;white-space:nowrap;}
table-origin .to-otable th{color:${PALETTE.vanilla};font-weight:700;}
table-origin .to-otable .to-row:not(.on) > *{border-color:${INK};}
table-origin .to-pane{background:${ALT};border-left:1px solid ${INK};flex:none;font-size:0.8rem;}
table-origin .to-paneh{height:28px;display:flex;align-items:center;padding:0 12px;color:${PALETTE.vanilla};background:${INK};font-size:0.78rem;}
table-origin .to-ph2{border-top:1px solid ${INK};margin:8px 0 0 0;}
table-origin .to-tree{padding:6px 0;}
table-origin .to-tree > div{height:25px;display:flex;align-items:center;gap:6px;color:${PALETTE.shell};white-space:nowrap;overflow:hidden;}
table-origin .to-tree > div.on{background:var(--to-sel);color:${PALETTE.vanilla};}
table-origin .to-status.to-sbar{background:var(--to-accent);color:${INK};}
table-origin .to-tbox{border-left:none;border-right:1px solid ${INK};}
table-origin .to-tbg{padding:6px 12px;color:${MUTED};font-size:0.75rem;}
table-origin .to-tbi{height:25px;display:flex;align-items:center;gap:8px;padding:0 12px 0 18px;color:${PALETTE.shell};transition:background .15s,color .15s;}
table-origin .to-glyph{width:18px;text-align:center;color:var(--to-accent);font-size:0.8rem;}
table-origin .to-stage .to-tbi.to-press .to-glyph{color:${INK};}
table-origin .to-fsurf{flex:1;background:${DESK};padding:22px;}
table-origin .to-form{border:1px solid ${MUTED};background:${PAPER};color:${INK};}
table-origin .to-ftitle{height:30px;display:flex;align-items:center;gap:8px;padding:0 10px;background:${HEADC};font-size:0.82rem;}
table-origin .to-fcap{flex:1;}
table-origin .to-fbtn{display:flex;gap:16px;}
table-origin .to-form.to-running .to-ftitle{background:var(--to-accent);}
table-origin .to-fclient{padding:16px 18px 20px 18px;min-height:200px;}
table-origin .to-fclient.to-dots{background-image:radial-gradient(circle,${GRID} 1px,${PAPER} 1.5px);background-size:10px 10px;}
table-origin .to-fctl{visibility:hidden;position:relative;margin:0 0 12px 0;}
table-origin .to-fctl.on{visibility:visible;}
table-origin .to-flab{display:inline-block;max-width:100%;}
table-origin .to-flabel{font-size:0.92rem;line-height:1.6;}
table-origin .to-picked{outline:1px dashed ${INK};outline-offset:3px;}
table-origin .to-picked::after{content:"";position:absolute;right:-6px;bottom:-6px;width:6px;height:6px;background:${PAPER};border:1px solid ${INK};}
table-origin .to-form.to-picked::after{display:none;}
table-origin .to-dgvw{display:block;background:${GRID};min-height:120px;}
table-origin .to-dgv{border-collapse:collapse;table-layout:fixed;width:100%;font-size:0.85rem;}
table-origin .to-dgv th,table-origin .to-dgv td{border:1px solid ${mix(INK, PAPER, 0.5)};padding:3px 8px;white-space:nowrap;overflow:hidden;text-overflow:ellipsis;}
table-origin .to-dgv th{background:${HEADC};font-weight:600;text-align:left;}
table-origin .to-dgv th.to-colh{visibility:hidden;}
table-origin .to-dgv th.to-colh.on{visibility:visible;}
table-origin .to-dgv .to-rh{width:22px;background:${HEADC};}
table-origin .to-dgv td{background:${PAPER};}
table-origin .to-dgv .to-row{visibility:hidden;}
table-origin .to-dgv .to-row.on{visibility:visible;}
table-origin .to-pobj{padding:6px 12px;color:${PALETTE.vanilla};font-size:0.75rem;white-space:nowrap;overflow:hidden;text-overflow:ellipsis;}
table-origin .to-ptab{width:100%;border-collapse:collapse;table-layout:fixed;font-size:0.75rem;}
table-origin .to-ptab td{border:1px solid ${INK};padding:3px 8px;white-space:nowrap;overflow:hidden;text-overflow:ellipsis;color:${PALETTE.shell};}
table-origin .to-ptab td:first-child{color:${MUTED};width:38%;}

/* Markdown 筆記庫 */
table-origin .to-vbody{display:flex;min-height:380px;background:${VBG};}
table-origin .to-vrail{width:46px;flex:none;background:${INK};display:flex;flex-direction:column;align-items:center;gap:6px;padding:10px 0;}
table-origin .to-vri{width:30px;height:30px;border-radius:6px;display:flex;align-items:center;justify-content:center;color:${MUTED};}
table-origin .to-vri.on{background:${ALT};color:var(--to-accent);}
table-origin .to-vexp{width:210px;flex:none;background:${ALT};border-right:1px solid ${INK};font-size:0.82rem;padding:6px 0;}
table-origin .to-vexph{display:flex;justify-content:center;gap:6px;padding:0 0 6px 0;}
table-origin .to-vbtn{width:28px;height:27px;border-radius:5px;display:flex;align-items:center;justify-content:center;color:${MUTED};transition:background .15s,color .15s;}
table-origin .to-vname{padding:6px 12px;color:${PALETTE.vanilla};font-weight:700;}
table-origin .to-vexp .to-tree{padding:0;}
table-origin .to-vexp .to-tree > div.to-vnew{visibility:hidden;}
table-origin .to-vexp .to-tree > div.to-vnew.on{visibility:visible;background:var(--to-sel);color:${PALETTE.vanilla};}
table-origin .to-vmain{flex:1;min-width:0;display:flex;flex-direction:column;}
table-origin .to-vtabs{height:32px;display:flex;align-items:flex-end;padding:0 8px;background:${ALT};}
table-origin .to-vtab{height:28px;display:flex;align-items:center;gap:16px;padding:0 16px;border-radius:6px 6px 0 0;background:${VBG};color:${PALETTE.vanilla};font-size:0.8rem;visibility:hidden;}
table-origin .to-vtab.on{visibility:visible;}
table-origin .to-vhead{height:32px;display:flex;align-items:center;justify-content:space-between;padding:0 12px 0 18px;color:${MUTED};font-size:0.78rem;}
table-origin .to-vstack{display:grid;flex:1;padding:12px 38px 28px 38px;color:${PALETTE.shell};}
table-origin .to-vsrc,table-origin .to-vread{grid-area:1/1;}
table-origin .to-vsrc.to-vhide,table-origin .to-vsrc.to-vhide .to-ch,table-origin .to-vsrc.to-vhide .to-caret{visibility:hidden;}
table-origin .to-vread{visibility:hidden;}
table-origin .to-vread.on{visibility:visible;}
table-origin .to-vl{min-height:1.7em;line-height:1.7;white-space:pre-wrap;font-size:0.95rem;}
table-origin .to-vh{font-size:1.6rem;font-weight:700;color:${PALETTE.vanilla};line-height:1.5;margin:0 0 6px 0;}
table-origin .to-vl.to-vh{margin:0;}
table-origin .t-mk{color:${MUTED};}
table-origin .to-vread p{margin:0 0 12px 0;line-height:1.7;}
table-origin .to-doctable.to-vtable{color:${PALETTE.shell};margin:6px 0 0 0;}
table-origin .to-vtable th,table-origin .to-vtable td{border:1px solid ${MUTED};}
table-origin .to-vtable th{background:${ALT};color:${PALETTE.vanilla};}

/* 筆記本 */
table-origin .to-nbody{display:flex;min-height:380px;}
table-origin .to-nav.to-nnav{width:180px;}
table-origin .to-nav .to-sec{width:6px;height:16px;border-radius:2px;flex:none;}
table-origin .to-npages{width:190px;flex:none;background:${NPAGES};border-right:1px solid ${INK};padding:10px 0;font-size:0.85rem;}
table-origin .to-newpage{display:flex;align-items:center;gap:8px;height:32px;padding:0 12px;margin:0 8px 6px 8px;border-radius:5px;color:var(--to-accent);font-weight:700;transition:background .15s,color .15s;}
table-origin .to-npg{height:32px;display:flex;align-items:center;padding:0 16px;color:${PALETTE.shell};white-space:nowrap;overflow:hidden;text-overflow:ellipsis;}
table-origin .to-npg.to-new{visibility:hidden;}
table-origin .to-npg.to-new.on{visibility:visible;background:var(--to-sel);color:${PALETTE.vanilla};font-weight:700;box-shadow:inset 3px 0 0 var(--to-accent);}
table-origin .to-ncanvas{flex:1;min-width:0;background:${PAPER};color:${INK};padding:30px 38px 38px 38px;}
table-origin .to-nh{font-size:1.6rem;font-weight:700;line-height:1.38;padding:0 0 6px 0;border-bottom:1px solid ${GRID};min-height:2.3rem;}
table-origin .to-ndate{font-size:0.8rem;color:${mix(INK, PAPER, 0.55)};margin:6px 0 22px 0;visibility:hidden;}
table-origin .to-ndate.on{visibility:visible;}
table-origin .to-nbox{border:1px solid ${PAPER};padding:16px 16px 10px 16px;margin:0 0 16px -17px;transition:border-color .2s,box-shadow .2s;}
table-origin .to-nbox.on{border-color:${GRID};box-shadow:inset 0 7px 0 ${GRID};}
table-origin .to-np{font-size:1rem;line-height:1.7;margin:0 0 6px 0;}
table-origin .to-doctable.to-ntable{margin:0 0 6px 0;}
table-origin .to-ntable th,table-origin .to-ntable td{border-color:${mix(INK, PAPER, 0.5)};}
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
      if (!from) { console.warn(`[table-origin] from 只接受 doc、sheet、db、note、chat、ide、form、vault（或 word、excel、access、onenote、teams、vs、vb、obsidian），已改用 doc：${f}`); from = 'doc'; }
      const canvas = Math.round(clamp(num(a('canvas-width'), 960), 720, 1600));
      const trig = String(a('trigger', 'click')).trim().toLowerCase();
      return {
        from, canvas, width: clamp(num(a('width'), canvas), 320, 1600),
        trigger: ['click', 'auto', 'none'].includes(trig) ? trig : 'click',
        delay: Math.max(0, num(a('delay'), 300)), typeSpeed: clamp(num(a('type-speed'), 55), 10, 600),
        rowInterval: clamp(num(a('row-interval'), 388), 60, 5000), hold: Math.max(0, num(a('hold'), 1200)),
        fileName: a('file-name', ({ doc: '新文件.docx', sheet: '活頁簿.xlsx', db: '資料庫.accdb', note: '我的筆記本', chat: '團隊', ide: 'Project1', form: 'WindowsApp1', vault: '我的知識庫' })[from]),
        title: this._title != null ? this._title : a('title', ''), accent: color(a('accent', ACCENT[from])),
        designView: on('design-view'), replay: on('replay'), replayHint: a('replay-hint', '再看一次'),
        hint: a('hint', '點擊開始'),
        ribbon: !['off', 'false', 'none', '0'].includes(String(a('ribbon', 'on')).trim().toLowerCase()),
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
      this.style.setProperty('--to-me', mix(o.accent, PAPER, 0.3));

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

    /* ── 畫面：各畫面共用標題列與功能區 ── */
    _chrome(icon, tools, rib) {
      const o = this._o;
      const title = `<div class="to-title"><div class="to-app">${I[icon] || ri(icon, 18)}</div><div class="to-fname">${esc(o.fileName)}</div><div class="to-winbtn">${I.min}${I.max}${I.close}</div></div>`;
      return title + (o.ribbon && rib ? this._ribbon(rib) : tools ? `<div class="to-tools">${tools}</div>` : '');
    }
    /* 功能區：tabs 是 [代號, 名稱, 是否為內容相關分頁]，panels 依代號放分組內容；沒有面板的分頁只顯示名稱 */
    _ribbon({ tabs, panels, active }) {
      const t = tabs.map(([k, label, ctx]) => `<div class="to-rtab${k === 'file' ? ' to-file' : ''}${ctx ? ' to-ctx' : ''}${k === active ? ' on' : ''}" data-t="${k}">${label}</div>`).join('');
      const p = Object.keys(panels).map(k => `<div class="to-rpanel${k === active ? ' on' : ''}" data-t="${k}">${panels[k]}</div>`).join('');
      return `<div class="to-rb"><div class="to-rtabs">${t}</div>${p}</div>`;
    }
    _rb(b) { return this.stage.querySelector(`[data-b="${b}"]`); }
    _tab(k) {
      this.stage.querySelectorAll('.to-rtab[data-t], .to-rpanel').forEach(el => el.classList.toggle('on', el.dataset.t === k));
    }
    _ctx(k) { const el = this.stage.querySelector(`.to-rtab.to-ctx[data-t="${k}"]`); if (el) el.classList.add('show'); }
    _press(b, ms) {
      const el = this._rb(b); if (!el) return;
      el.classList.add('to-press');
      setTimeout(() => el.classList.remove('to-press'), ms || 288);
    }
    _act(b, on) { const el = this._rb(b); if (el) el.classList.toggle('to-act', !!on); }
    _typed(cls, text) {
      return `<div class="to-type ${cls}"><span class="to-ghost">${esc(text)}</span><span class="to-live"></span></div>`;
    }
    _render() {
      const o = this._o;
      this.stage.innerHTML = this[`_${o.from}HTML`]();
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
      const rib = {
        active: 'home',
        tabs: [['file', '檔案'], ['home', '常用'], ['insert', '插入'], ['layout', '版面'], ['ref', '參考資料'], ['review', '校閱'], ['view', '檢視'], ['tdesign', '表格設計', true]],
        panels: {
          home: clip + fontGrp('預設字型', '12') + grp('段落', col(alignRow(), line(tbi('list', 'list'), tbi('border', 'border')))) +
            grp('樣式', chip('sty-h', '標題', true) + chip('sty-p', '內文', false, true)) + grp('編輯', big('find', 'find', '尋找')),
          insert: grp('頁面', big('page', 'page', '空白頁')) + grp('表格', big('table', 'table', '表格')) +
            grp('圖例', big('image', 'image', '圖片') + big('chart', 'chart', '圖表')) + grp('連結', big('link', 'link', '連結')) + grp('註解', big('comment', 'comment', '註解')),
          tdesign: grp('表格樣式選項', col(chk('標題列', true), chk('帶狀列', true), chk('第一欄', false))) +
            grp('表格樣式', sw('sw1', HEADC) + sw('sw2', o.accent, true) + sw('sw3', PALETTE.shell)) + grp('框線', big('border2', 'border', '框線'))
        }
      };
      return `${this._chrome('doc', tools, rib)}<div class="to-ruler"><div></div></div>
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
      const rib = {
        active: 'home',
        tabs: [['file', '檔案'], ['home', '常用'], ['insert', '插入'], ['page', '版面配置'], ['formula', '公式'], ['data', '資料'], ['view', '檢視']],
        panels: {
          home: clip + fontGrp('新細明體', '11') + grp('對齊方式', col(alignRow(), line(tbi('wrap', 'wrap'), tbi('merge', 'merge')))) +
            grp('數值', col(line(dd('通用格式', 96)), line(tb('cur', '$'), tb('pct', '%'), tb('dec', '.00')))) +
            grp('編輯', big('sum', 'sum', '加總') + big('sortf', 'filter', '排序與篩選') + big('find', 'find', '尋找'))
        }
      };
      return `${this._chrome('sheet', tools, rib)}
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
      const rib = {
        active: 'home',
        tabs: [['file', '檔案'], ['home', '常用'], ['create', '建立'], ['ext', '外部資料'], ['tools', '資料庫工具']],
        panels: {
          home: grp('檢視', big('view', o.designView ? 'design' : 'table', '檢視')) + clip +
            grp('排序與篩選', col(sm('asc', 'sortA', '遞增'), sm('flt', 'filter', '篩選'))) +
            grp('記錄', col(sm('newrec', 'plus', '新增'), sm('save', 'save', '儲存'), sm('del', 'del', '刪除'))) +
            grp('尋找', big('find', 'find', '尋找') + col(sm('total', 'sum', '合計'))),
          create: grp('資料表', big('tnew', 'table', '資料表') + big('tdesign', 'design', '資料表設計')) +
            grp('查詢', big('query', 'query', '查詢精靈') + big('qdesign', 'design', '查詢設計')) +
            grp('表單', big('form', 'form', '表單')) + grp('報表', big('report', 'report', '報表'))
        }
      };
      return `${this._chrome('db', tools, rib)}
<div class="to-dbbody" style="min-height:${this._dbH}px"><div class="to-nav"><div class="to-navh">所有物件</div><div class="to-navg">資料表</div><div class="to-navi">${I.table}<span>${esc(name)}</span></div></div>
<div class="to-dbmain"><div class="to-dbtabs"><div class="to-dbtab">${I.table}<span class="to-tabname">${esc(name)}</span></div></div>
${o.designView ? `<div class="to-dbview to-design">${design}</div>` : ''}
<div class="to-dbview to-data${o.designView ? ' to-hide' : ''}">${ds}</div>
<div class="to-recnav"><span>記錄：</span><span class="to-navbtn">${I.prev}</span><span class="to-reccount">0 / 共 0</span><span class="to-navbtn">${I.next}</span></div></div></div>
<div class="to-status"><span class="to-viewname">${o.designView ? '設計檢視' : '資料工作表檢視'}</span><span>100%</span></div>`;
    }

    /* 筆記本：左側章節、中間頁面清單、右側頁面；標題下有日期時間，說明文字與表格各放在一個筆記方塊裡 */
    _noteHTML() {
      const o = this._o, d = this._data, al = i => d.align[i] === 'l' ? '' : ` style="text-align:${d.align[i] === 'r' ? 'right' : 'center'}"`;
      const tools = `<div class="to-tb to-box"><span>預設字型</span><span>▾</span></div><div class="to-tb to-box" style="min-width:56px"><span>11</span><span>▾</span></div><div class="to-sep"></div>
<div class="to-tb"><b>B</b></div><div class="to-tb"><i>I</i></div><div class="to-tb"><u>U</u></div><div class="to-sep"></div>
<div class="to-tb">${ri('list', 16)}</div><div class="to-tb">${ri('tag', 16)}</div><div class="to-sep"></div><div class="to-tb">${I.table}</div>`;
      const rib = {
        active: 'home',
        tabs: [['file', '檔案'], ['home', '常用'], ['insert', '插入'], ['draw', '繪圖'], ['view', '檢視'], ['ttable', '表格', true]],
        panels: {
          home: clip + fontGrp('預設字型', '11') + grp('基本文字', col(alignRow(), line(tbi('list', 'list'), tbi('border', 'border')))) +
            grp('樣式', chip('sty-h', '標題', true) + chip('sty-p', '內文', false, true)) +
            grp('標籤', col(sm('todo', 'tag', '待辦事項'), sm('imp', 'star', '重要'), sm('ask', 'ask', '問題'))),
          insert: grp('插入', big('space', 'plus', '插入空間')) + grp('表格', big('table', 'table', '表格')) +
            grp('檔案', big('attach', 'copy', '附加檔案')) + grp('圖像', big('image', 'image', '圖片')) +
            grp('連結', big('link', 'link', '連結')) + grp('時間戳記', big('date', 'cal', '日期')),
          ttable: grp('插入', col(sm('rabove', 'plus', '在上方插入'), sm('rbelow', 'plus', '在下方插入'), sm('cright', 'plus', '在右側插入'))) +
            grp('刪除', big('tdel', 'del', '刪除')) + grp('格式', big('shade', 'border', '網底') + big('hidebd', 'table', '隱藏框線')) +
            grp('對齊', col(alignRow()))
        }
      };
      const nb = String(o.fileName || '').replace(/\.[^.]+$/, '') || '我的筆記本';
      const now = new Date(), wk = '日一二三四五六'[now.getDay()], h = now.getHours();
      const date = `${now.getFullYear()}年${now.getMonth() + 1}月${now.getDate()}日 星期${wk}　${h < 12 ? '上午' : '下午'} ${(h % 12) || 12}:${String(now.getMinutes()).padStart(2, '0')}`;
      const secs = [['上課筆記', o.accent], ['練習', PALETTE.yellow], ['單字', PALETTE.green]];
      return `${this._chrome('note', tools, rib)}
<div class="to-nbody"><div class="to-nav to-nnav"><div class="to-navh">${esc(nb)}</div><div class="to-navg">章節</div>
${secs.map(([n, c], i) => `<div class="to-navi${i === 0 ? ' on' : ''}"><span class="to-sec" style="background:${c}"></span><span>${n}</span></div>`).join('')}</div>
<div class="to-npages"><div class="to-newpage" data-b="newpage">${ri('plus', 16)}<span>新增頁面</span></div>
<div class="to-npg">學習計畫</div><div class="to-npg">上週回顧</div><div class="to-npg to-new">${esc(o.title || '未命名頁面')}</div></div>
<div class="to-ncanvas">${o.title ? this._typed('to-nh', o.title) : '<div class="to-nh"></div>'}
<div class="to-ndate">${esc(date)}</div>
${this._texts.length ? `<div class="to-nbox to-ntext">${this._texts.map(t => this._typed('to-np', t)).join('')}</div>` : ''}
<div class="to-nbox to-ntab"><table class="to-doctable to-ntable">${d.head ? `<thead><tr class="to-row">${d.head.map((h, i) => `<th${al(i)}>${esc(h)}</th>`).join('')}</tr></thead>` : ''}
<tbody>${d.rows.map(r => `<tr class="to-row">${r.map((c, i) => `<td${al(i)}>${esc(c)}</td>`).join('')}</tr>`).join('')}</tbody></table></div>
</div></div>`;
    }

    /* ── 逐字顯示：每個字是一個 .to-ch，依序出現，游標跟在後面 ── */
    async _revealLines(lines, alive, speed, onChar, perLine) {
      const caret = document.createElement('span'); caret.className = 'to-caret';
      for (const ln of lines) {
        ln.classList.add('on');
        const txt = ln.querySelector('.to-ltxt') || ln;
        const chars = [...txt.querySelectorAll('.to-ch')];
        if (!chars.length) txt.append(caret);
        const sp = typeof speed === 'function' ? speed(ln) : speed;
        for (const c of chars) {
          c.classList.add('on'); c.after(caret);
          if (onChar) onChar(c, ln);
          if (c.textContent.trim()) { await wait(sp); if (!alive()) return false; }
        }
        const pl = perLine ? perLine(ln) : 0;
        if (pl) { await wait(pl); if (!alive()) return false; }
      }
      caret.remove();
      return true;
    }
    _now() { const n = new Date(); return `${String(n.getHours()).padStart(2, '0')}:${String(n.getMinutes()).padStart(2, '0')}`; }

    /* ── 聊天：左側功能列、聊天清單、對話串；說明文字在輸入框打字後送出，接著貼出表格訊息 ── */
    _chatHTML() {
      const o = this._o, d = this._data, al = i => d.align[i] === 'l' ? '' : ` style="text-align:${d.align[i] === 'r' ? 'right' : 'center'}"`;
      const ch = o.title || '一般', now = this._now();
      const av = (t, c) => `<span class="to-av" style="background:${c}">${esc(Array.from(t)[0] || '?')}</span>`;
      const rail = [['bell', '活動'], ['comment', '聊天', 1], ['people', '團隊'], ['cal', '行事曆'], ['copy', '檔案']]
        .map(([i, l, on]) => `<div class="to-crl${on ? ' on' : ''}">${ri(i, 22)}<span>${l}</span></div>`).join('');
      const list = [[ch, '我：表格已更新', now, o.accent, 1], ['讀書會', '明天見', '昨天', PALETTE.yellow], ['助教', '收到，謝謝', '週六', PALETTE.green]]
        .map(([n, p, t, c, on]) => `<div class="to-cli${on ? ' on' : ''}">${av(n, c)}<div class="to-clt"><div><b>${esc(n)}</b><span>${t}</span></div><div class="to-clp">${esc(p)}</div></div></div>`).join('');
      const mine = t => `<div class="to-msg to-mine to-cmsg"><div class="to-bub"><div class="to-meta">${now}</div>${esc(t)}</div></div>`;
      const table = `<table class="to-doctable to-ctable">${d.head ? `<thead><tr class="to-row">${d.head.map((h, i) => `<th${al(i)}>${esc(h)}</th>`).join('')}</tr></thead>` : ''}
<tbody>${d.rows.map(r => `<tr class="to-row">${r.map((c, i) => `<td${al(i)}>${esc(c)}</td>`).join('')}</tr>`).join('')}</tbody></table>`;
      return `${this._chrome('comment', '')}
<div class="to-cbody"><div class="to-crail">${rail}</div>
<div class="to-clist"><div class="to-clh"><b>聊天</b>${ri('design', 16)}</div>${list}</div>
<div class="to-cmain"><div class="to-chead">${av(ch, o.accent)}<b>${esc(ch)}</b><span class="to-ctab on">貼文</span><span class="to-ctab">檔案</span><span class="to-ctab">筆記</span></div>
<div class="to-thread"><div class="to-day"><span>今天</span></div>
<div class="to-msg">${av('助教', PALETTE.green)}<div class="to-bub"><div class="to-meta"><b>助教</b>09:05</div>請把這週整理好的結果貼在這裡。</div></div>
${this._texts.map(mine).join('')}
<div class="to-msg to-mine to-cmsg to-ctbl"><div class="to-bub"><div class="to-meta">${now}</div>${table}</div></div></div>
<div class="to-compose"><div class="to-cin"><span class="to-cph">輸入訊息</span><span class="to-ctxt"></span></div>
<div class="to-cbar">${tb('fmt', '<span class="to-fc">A</span>')}${tbi('attach', 'attach')}${tbi('ctable', 'table')}${tbi('emo', 'star')}<span style="flex:1"></span>${tbi('send', 'send')}</div></div>
</div></div>`;
    }
    async _playChat(alive) {
      const o = this._o, s = this.stage, cin = s.querySelector('.to-ctxt'), ph = s.querySelector('.to-cph');
      const msgs = [...s.querySelectorAll('.to-cmsg:not(.to-ctbl)')];
      await wait(300); if (!alive()) return false;
      for (let i = 0; i < this._texts.length; i++) {
        ph.style.display = 'none';
        const caret = document.createElement('span'); caret.className = 'to-caret';
        const node = document.createTextNode(''); cin.textContent = ''; cin.append(node, caret);
        for (const c of Array.from(this._texts[i])) { node.data += c; await wait(o.typeSpeed); if (!alive()) return false; }
        await wait(200); if (!alive()) return false;
        this._press('send', 288); await wait(188); if (!alive()) return false;
        cin.textContent = ''; ph.style.display = '';
        msgs[i].classList.add('on');
        await wait(388); if (!alive()) return false;
      }
      this._press('ctable', 338); await wait(388); if (!alive()) return false;
      s.querySelector('.to-ctbl').classList.add('on');
      for (const tr of s.querySelectorAll('.to-ctable .to-row')) {
        tr.classList.add('on');
        await wait(o.rowInterval); if (!alive()) return false;
      }
      return true;
    }

    /* ── 程式開發環境共用：選單列、工具列（開始按鈕）、窗格 ── */
    _ideTop(menus) {
      return `<div class="to-menu">${menus.map(m => `<span>${m}</span>`).join('')}</div>
<div class="to-tools">${tbi('newf', 'file')}${tbi('save', 'save')}${tbi('copy', 'copy')}<div class="to-sep"></div>${dd('Debug', 88)}${dd('Any CPU', 96)}<div class="to-tb to-run" data-b="run">${ri('play', 16)}<span>開始</span></div><div class="to-sep"></div>${tbi('find', 'find')}</div>`;
    }
    _tree(items) {
      return `<div class="to-tree">${items.map(([t, dep, ic, on]) => `<div class="${on ? 'on' : ''}" style="padding-left:${12 + dep * 16}px">${ic ? ri(ic, 16) : ''}<span>${esc(t)}</span></div>`).join('')}</div>`;
    }
    _chars(text, cls) { return Array.from(String(text)).map(c => `<i class="to-ch${cls ? ' ' + cls : ''}">${esc(c)}</i>`).join(''); }

    /* ── 程式編輯器：逐字打出 C# 程式碼，按「開始」後在輸出窗格印出表格 ── */
    _ideHTML() {
      const o = this._o, d = this._data, proj = String(o.fileName || 'Project1');
      const q = v => '"' + String(v).replace(/\\/g, '\\\\').replace(/"/g, '\\"') + '"';
      const strs = arr => arr.flatMap((v, i) => i ? [[', ', ''], [q(v), 'st']] : [[q(v), 'st']]);
      const L = [];
      L.push({ s: [['using', 'kw'], [' System;', '']] });
      L.push({ s: [] });
      if (o.title) L.push({ s: [['// ' + o.title, 'cm']] });
      this._texts.forEach(t => L.push({ s: [['// ' + t, 'cm']] }));
      if (o.title || this._texts.length) L.push({ s: [] });
      if (d.head) L.push({ s: [['string', 'kw'], ['[] head = { ', ''], ...strs(d.head), [' };', '']] });
      L.push({ s: [['string', 'kw'], ['[][] rows =', '']] });
      L.push({ s: [['{', '']] });
      d.rows.forEach((r, i) => L.push({ k: 'row', s: [['    ', ''], ['new', 'kw'], ['[] { ', ''], ...strs(r), [' }' + (i < d.rows.length - 1 ? ',' : ''), '']] }));
      L.push({ s: [['};', '']] });
      L.push({ s: [['Table', 'ty'], ['.Print(' + (d.head ? 'head, rows' : 'rows') + ');', '']] });
      const code = L.map((l, i) => `<div class="to-cl${i === 0 ? ' on' : ''}"${l.k ? ` data-k="${l.k}"` : ''} data-n="${i + 1}"><span class="to-lnum">${i + 1}</span><span class="to-ltxt">${l.s.map(([t, c]) => this._chars(t, c ? 't-' + c : '')).join('')}</span></div>`).join('');
      const al = i => d.align[i] === 'l' ? '' : ` style="text-align:${d.align[i] === 'r' ? 'right' : 'center'}"`;
      const out = `<div class="to-oline">建置已開始…</div><div class="to-oline">========== 建置：1 成功，0 失敗 ==========</div>
<table class="to-otable">${d.head ? `<tr class="to-row">${d.head.map((h, i) => `<th${al(i)}>${esc(h)}</th>`).join('')}</tr>` : ''}${d.rows.map(r => `<tr class="to-row">${r.map((c, i) => `<td${al(i)}>${esc(c)}</td>`).join('')}</tr>`).join('')}</table>`;
      const tree = this._tree([[`方案 '${proj}'（1 個專案）`, 0, 'file'], [proj, 1, 'code'], ['相依性', 2, 'copy'], ['Properties', 2, 'save'], ['Program.cs', 2, 'file', 1]]);
      return `${this._chrome('code', '')}${this._ideTop(['檔案', '編輯', '檢視', '專案', '建置', '偵錯', '測試', '工具', '視窗', '說明'])}
<div class="to-ide"><div class="to-idemain"><div class="to-dtabs"><div class="to-dtab on">Program.cs<span>×</span></div></div>
<div class="to-editor">${code}</div>
<div class="to-outp"><div class="to-otabs"><span class="on" data-o="out">輸出</span><span data-o="term">終端機</span><span>錯誤清單</span></div><div class="to-obody">${out}</div></div></div>
<div class="to-pane" style="width:230px"><div class="to-paneh">方案總管</div>${tree}</div></div>
<div class="to-status to-sbar"><span class="to-sb1">就緒</span><span class="to-pos">第 1 行，第 1 欄</span></div>`;
    }
    async _playIde(alive) {
      const o = this._o, s = this.stage, pos = s.querySelector('.to-pos'), sb = s.querySelector('.to-sb1');
      const base = clamp(Math.round(o.typeSpeed / 2), 10, 300), fast = Math.max(8, Math.round(o.typeSpeed / 5));
      let last = null, col = 0;
      await wait(300); if (!alive()) return false;
      const ok = await this._revealLines([...s.querySelectorAll('.to-editor .to-cl')], alive,
        ln => ln.dataset.k === 'row' ? fast : base,
        (c, ln) => { if (ln !== last) { last = ln; col = 0; } col++; pos.textContent = `第 ${ln.dataset.n} 行，第 ${col + 1} 欄`; },
        ln => ln.dataset.k === 'row' ? Math.round(o.rowInterval / 2) : 0);
      if (!ok) return false;
      await wait(388); if (!alive()) return false;
      this._press('run', 388); sb.textContent = '建置中…';
      const lines = [...s.querySelectorAll('.to-oline')];
      await wait(588); if (!alive()) return false;
      lines[0].classList.add('on');
      await wait(388); if (!alive()) return false;
      lines[1].classList.add('on'); sb.textContent = '執行中';
      await wait(300); if (!alive()) return false;
      for (const tr of s.querySelectorAll('.to-otable .to-row')) {
        tr.classList.add('on');
        await wait(o.rowInterval); if (!alive()) return false;
      }
      return true;
    }

    /* ── 表單設計工具：從工具箱放 Label 與 DataGridView，屬性視窗同步，按「開始」後表格填入資料 ── */
    _formHTML() {
      const o = this._o, d = this._data, proj = String(o.fileName || 'WindowsApp1'), cap = o.title || 'Form1';
      const al = i => d.align[i] === 'l' ? '' : ` style="text-align:${d.align[i] === 'r' ? 'right' : 'center'}"`;
      const tools = [['↖', '指標'], ['▭', 'Button'], ['☑', 'CheckBox'], ['▾', 'ComboBox'], ['▦', 'DataGridView', 'tb-grid'], ['A', 'Label', 'tb-label'], ['≡', 'ListBox'], ['ab', 'TextBox']]
        .map(([g, n, b]) => `<div class="to-tbi"${b ? ` data-b="${b}"` : ''}><span class="to-glyph">${g}</span><span>${n}</span></div>`).join('');
      const labels = this._texts.map(t => `<div class="to-fctl to-flab">${this._typed('to-flabel', t)}</div>`).join('');
      const head = d.head || Array.from({ length: d.n }, (_, i) => `Column${i + 1}`);
      const grid = `<div class="to-fctl to-dgvw"><table class="to-dgv"><thead><tr><th class="to-rh"></th>${head.map((h, i) => `<th class="to-colh"${al(i)}>${esc(h)}</th>`).join('')}</tr></thead>
<tbody>${d.rows.map(r => `<tr class="to-row"><td class="to-rh"></td>${r.map((c, i) => `<td${al(i)}>${esc(c)}</td>`).join('')}</tr>`).join('')}</tbody></table></div>`;
      const tree = this._tree([[`方案 '${proj}'（1 個專案）`, 0, 'file'], [proj, 1, 'code'], ['My Project', 2, 'save'], ['Form1.vb', 2, 'window', 1]]);
      const props = `<table class="to-ptab"><tr><td>(Name)</td><td class="to-pv1">Form1</td></tr><tr><td class="to-pk2">Text</td><td class="to-pv2">Form1</td></tr>
<tr><td>BackColor</td><td>Control</td></tr><tr><td>Dock</td><td>None</td></tr><tr><td>Size</td><td class="to-pv5">520, 360</td></tr></table>`;
      return `${this._chrome('window', '')}${this._ideTop(['檔案', '編輯', '檢視', '專案', '建置', '偵錯', '格式', '工具', '視窗', '說明'])}
<div class="to-ide"><div class="to-pane to-tbox" style="width:170px"><div class="to-paneh">工具箱</div><div class="to-tbg">▾ 通用控制項</div>${tools}</div>
<div class="to-idemain"><div class="to-dtabs"><div class="to-dtab on">Form1.vb [設計]<span>×</span></div><div class="to-dtab">Form1.vb</div></div>
<div class="to-fsurf"><div class="to-form"><div class="to-ftitle">${ri('window', 16)}<span class="to-fcap">Form1</span><span class="to-fbtn">${I.min}${I.max}${I.close}</span></div>
<div class="to-fclient to-dots">${labels}${grid}</div></div></div></div>
<div class="to-pane" style="width:220px"><div class="to-paneh">方案總管</div>${tree}<div class="to-paneh to-ph2">屬性</div><div class="to-pobj">Form1　System.Windows.Forms.Form</div>${props}</div></div>
<div class="to-status to-sbar"><span class="to-sb1">就緒</span><span>${esc(cap)}</span></div>`;
    }
    async _playForm(alive) {
      const o = this._o, s = this.stage, d = this._data, sb = s.querySelector('.to-sb1');
      const pobj = s.querySelector('.to-pobj'), pv1 = s.querySelector('.to-pv1'), pk2 = s.querySelector('.to-pk2'), pv2 = s.querySelector('.to-pv2'), pv5 = s.querySelector('.to-pv5');
      const cap = s.querySelector('.to-fcap');
      const pick = el => { s.querySelectorAll('.to-picked').forEach(x => x.classList.remove('to-picked')); if (el) el.classList.add('to-picked'); };
      const typeProp = async (text, sync) => {
        pv2.textContent = '';
        for (const c of Array.from(text)) { pv2.textContent += c; if (sync) sync(pv2.textContent); await wait(o.typeSpeed); if (!alive()) return false; }
        return true;
      };
      await wait(300); if (!alive()) return false;
      pick(s.querySelector('.to-form'));
      if (o.title) {
        if (!(await typeProp(o.title, v => { cap.textContent = v; }))) return false;
        await wait(300); if (!alive()) return false;
      }
      const labs = [...s.querySelectorAll('.to-flab')];
      for (let i = 0; i < labs.length; i++) {
        this._press('tb-label', 338); await wait(388); if (!alive()) return false;
        labs[i].classList.add('on'); pick(labs[i]);
        pobj.textContent = `Label${i + 1}　System.Windows.Forms.Label`; pv1.textContent = `Label${i + 1}`; pk2.textContent = 'Text'; pv5.textContent = 'AutoSize';
        if (!(await this._type(labs[i].querySelector('.to-type'), alive, () => { pv2.textContent = labs[i].querySelector('.to-live').textContent; }))) return false;
        await wait(300); if (!alive()) return false;
      }
      this._press('tb-grid', 338); await wait(388); if (!alive()) return false;
      const gw = s.querySelector('.to-dgvw'); gw.classList.add('on'); pick(gw);
      pobj.textContent = 'DataGridView1　System.Windows.Forms.DataGridView'; pv1.textContent = 'DataGridView1'; pk2.textContent = 'Columns'; pv2.textContent = '(集合)'; pv5.textContent = 'Fill';
      const per = Math.max(60, Math.round(o.rowInterval / d.n));
      for (const th of s.querySelectorAll('.to-dgv .to-colh')) { th.classList.add('on'); await wait(per); if (!alive()) return false; }
      await wait(388); if (!alive()) return false;
      this._press('run', 388); sb.textContent = '建置中…';
      await wait(688); if (!alive()) return false;
      pick(null); s.querySelector('.to-fclient').classList.remove('to-dots'); s.querySelector('.to-form').classList.add('to-running');
      sb.textContent = '執行中';
      await wait(300); if (!alive()) return false;
      for (const tr of s.querySelectorAll('.to-dgv .to-row')) {
        tr.classList.add('on');
        await wait(o.rowInterval); if (!alive()) return false;
      }
      return true;
    }

    /* ── Markdown 筆記庫：左側檔案總管，逐字打出 Markdown 原始碼，最後切到閱讀檢視 ── */
    _vaultHTML() {
      const o = this._o, d = this._data, name = o.title || '未命名', vault = String(o.fileName || '我的知識庫');
      const al = i => d.align[i] === 'l' ? '' : ` style="text-align:${d.align[i] === 'r' ? 'right' : 'center'}"`;
      const head = d.head || Array.from({ length: d.n }, () => ' ');
      const mdRow = cells => [['| ', 'mk'], ...cells.flatMap((c, i) => i ? [[' | ', 'mk'], [c, '']] : [[c, '']]), [' |', 'mk']];
      const sepRow = Array.from({ length: d.n }, (_, i) => d.align[i] === 'r' ? '---:' : d.align[i] === 'c' ? ':---:' : '---');
      const L = [];
      if (o.title) L.push({ c: 'to-vh', s: [['# ', 'mk'], [o.title, '']] });
      if (o.title) L.push({ s: [] });
      this._texts.forEach(t => { L.push({ s: [[t, '']] }); L.push({ s: [] }); });
      L.push({ k: 'row', s: mdRow(head) });
      L.push({ k: 'row', s: [['| ' + sepRow.join(' | ') + ' |', 'mk']] });
      d.rows.forEach(r => L.push({ k: 'row', s: mdRow(r) }));
      const src = L.map(l => `<div class="to-vl${l.c ? ' ' + l.c : ''}"${l.k ? ` data-k="${l.k}"` : ''}><span class="to-ltxt">${l.s.map(([t, c]) => this._chars(t, c ? 't-' + c : '')).join('')}</span></div>`).join('');
      const read = `<div class="to-vread">${o.title ? `<div class="to-vh">${esc(o.title)}</div>` : ''}${this._texts.map(t => `<p>${esc(t)}</p>`).join('')}
<table class="to-doctable to-vtable">${d.head ? `<thead><tr>${d.head.map((h, i) => `<th${al(i)}>${esc(h)}</th>`).join('')}</tr></thead>` : ''}<tbody>${d.rows.map(r => `<tr>${r.map((c, i) => `<td${al(i)}>${esc(c)}</td>`).join('')}</tr>`).join('')}</tbody></table></div>`;
      const rail = ['copy', 'find', 'cal', 'gem', 'design'].map((i, k) => `<div class="to-vri${k === 0 ? ' on' : ''}">${ri(i, 18)}</div>`).join('');
      return `${this._chrome('gem', '')}
<div class="to-vbody"><div class="to-vrail">${rail}</div>
<div class="to-vexp"><div class="to-vexph"><span data-b="newnote" class="to-vbtn">${ri('design', 16)}</span><span class="to-vbtn">${ri('folder', 16)}</span><span class="to-vbtn">${ri('sortA', 16)}</span></div>
<div class="to-vname">${esc(vault)}</div>
${this._tree([['每日筆記', 0, 'folder'], ['課程', 0, 'folder'], ['學習計畫', 1, 'file'], ['上週回顧', 1, 'file']])}
<div class="to-tree"><div class="to-vnew" style="padding-left:28px">${ri('file', 16)}<span class="to-vfn">未命名</span></div><div style="padding-left:12px">${ri('folder', 16)}<span>附件</span></div></div></div>
<div class="to-vmain"><div class="to-vtabs"><div class="to-vtab"><span class="to-vfn">未命名</span><span>×</span></div></div>
<div class="to-vhead"><span class="to-vcrumb">課程 / <span class="to-vfn">未命名</span></span><span class="to-vbtn" data-b="read">${ri('book', 16)}</span></div>
<div class="to-vstack"><div class="to-vsrc">${src}</div>${read}</div></div></div>
<div class="to-status"><span>反向連結：0</span><span class="to-vwc">0 字</span><span class="to-vmode">編輯中</span></div>`;
    }
    async _playVault(alive) {
      const o = this._o, s = this.stage, fns = [...s.querySelectorAll('.to-vfn')], wc = s.querySelector('.to-vwc');
      const base = o.typeSpeed, fast = Math.max(8, Math.round(o.typeSpeed / 5));
      let words = 0, title = '';
      await wait(300); if (!alive()) return false;
      this._press('newnote', 338); await wait(388); if (!alive()) return false;
      s.querySelector('.to-vnew').classList.add('on'); s.querySelector('.to-vtab').classList.add('on');
      const ok = await this._revealLines([...s.querySelectorAll('.to-vsrc .to-vl')], alive,
        ln => ln.dataset.k === 'row' ? fast : base,
        (c, ln) => {
          if (ln.classList.contains('to-vh') && !c.classList.contains('t-mk')) { title += c.textContent; fns.forEach(f => { f.textContent = title; }); }
          if (!c.classList.contains('t-mk') && c.textContent.trim()) { words++; wc.textContent = words + ' 字'; }
        },
        ln => ln.dataset.k === 'row' ? Math.round(o.rowInterval / 2) : 0);
      if (!ok) return false;
      await wait(588); if (!alive()) return false;
      this._press('read', 338); await wait(300); if (!alive()) return false;
      s.querySelector('.to-vsrc').classList.add('to-vhide'); s.querySelector('.to-vread').classList.add('on');
      s.querySelector('.to-vmode').textContent = '閱讀檢視';
      return true;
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
      const ok = await this[PLAY[o.from]](alive);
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
        const h = box.classList.contains('to-h');
        this._act('sty-h', h); this._act('sty-p', !h);
        if (!(await this._type(box, alive, bump))) return false;
        await wait(200); if (!alive()) return false;
      }
      /* 功能區：切到「插入」按「表格」，接著出現「表格設計」分頁 */
      if (this._rb('table')) {
        this._tab('insert'); await wait(388); if (!alive()) return false;
        this._press('table', 338); await wait(388); if (!alive()) return false;
        this._ctx('tdesign'); this._tab('tdesign'); await wait(288); if (!alive()) return false;
      }
      for (const tr of s.querySelectorAll('.to-doctable .to-row')) {
        tr.classList.add('on');
        count += [...tr.cells].reduce((a, c) => a + Array.from(c.textContent.replace(/\s/g, '')).length, 0); words.textContent = '字數：' + count;
        await wait(this._o.rowInterval); if (!alive()) return false;
      }
      return true;
    }
    async _playNote(alive) {
      const o = this._o, s = this.stage, pg = s.querySelector('.to-npg.to-new');
      s.querySelectorAll('.to-npg:not(.to-new)').forEach(x => x.classList.remove('on'));
      await wait(300); if (!alive()) return false;
      this._press('newpage', 338); await wait(388); if (!alive()) return false;
      pg.classList.add('on');
      const head = s.querySelector('.to-ncanvas .to-type.to-nh');
      if (head) {
        this._act('sty-h', true); this._act('sty-p', false);
        pg.textContent = '';
        if (!(await this._type(head, alive, () => { pg.textContent = head.querySelector('.to-live').textContent; }))) return false;
        await wait(200); if (!alive()) return false;
      }
      s.querySelector('.to-ndate').classList.add('on');
      await wait(300); if (!alive()) return false;
      const tbox = s.querySelector('.to-ntext');
      if (tbox) {
        this._act('sty-h', false); this._act('sty-p', true);
        tbox.classList.add('on');
        for (const box of tbox.querySelectorAll('.to-type')) {
          if (!(await this._type(box, alive))) return false;
          await wait(200); if (!alive()) return false;
        }
        tbox.classList.remove('on');
      }
      /* 功能區：切到「插入」按「表格」，接著出現「表格」分頁；每長出一列就按一次「在下方插入」 */
      const nt = s.querySelector('.to-ntab');
      if (this._rb('table')) {
        this._tab('insert'); await wait(388); if (!alive()) return false;
        this._press('table', 338); await wait(388); if (!alive()) return false;
        this._ctx('ttable'); this._tab('ttable');
      }
      nt.classList.add('on');
      await wait(288); if (!alive()) return false;
      const rows = [...s.querySelectorAll('.to-ntable .to-row')];
      for (let i = 0; i < rows.length; i++) {
        if (i > 0) this._press('rbelow', Math.min(288, Math.round(o.rowInterval * 0.6)));
        rows[i].classList.add('on');
        await wait(o.rowInterval); if (!alive()) return false;
      }
      nt.classList.remove('on');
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
      /* 功能區跟著作用中的儲存格：粗體與對齊按鈕顯示目前的格式 */
      const tools = (bold, al) => { this._act('bold', bold); ['l', 'c', 'r'].forEach(k => this._act('al' + k.toUpperCase(), al === k)); };
      const lines = this._lines;
      for (let r = 0; r < lines.length; r++) {
        const L = lines[r]; if (L.kind === 'blank') continue;
        for (let c = 0; c < L.cells.length; c++) {
          const td = s.querySelector(`.to-grid td[data-r="${r + 1}"][data-c="${c + 1}"]`);
          move(td);
          tools(L.kind === 'head' || L.kind === 'text', L.kind === 'text' ? 'l' : d.align[c]);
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
      if (a1) { move(a1); fval.textContent = a1.textContent; tools(a1.classList.contains('to-bold'), lines[0] && lines[0].kind === 'text' ? 'l' : d.align[0]); }
      return true;
    }
    async _playDb(alive) {
      const o = this._o, s = this.stage;
      const navi = s.querySelector('.to-navi'), tab = s.querySelector('.to-dbtab'), rc = s.querySelector('.to-reccount');
      await wait(388); if (!alive()) return false;
      /* 功能區：切到「建立」按「資料表」或「資料表設計」，開好之後回到「常用」 */
      if (this._rb('tnew')) {
        this._tab('create'); await wait(388); if (!alive()) return false;
        this._press(o.designView ? 'tdesign' : 'tnew', 338); await wait(388); if (!alive()) return false;
      }
      navi.classList.add('on');
      await wait(388); if (!alive()) return false;
      tab.classList.add('on');
      this._tab('home');
      const step = async rows => {
        for (let i = 0; i < rows.length; i++) {
          if (rows[i].closest('.to-data')) this._press('newrec', Math.min(288, Math.round(o.rowInterval * 0.6)));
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
        await wait(388); if (!alive()) return false;
        this._press('view', 338); await wait(300); if (!alive()) return false;
        s.querySelector('.to-design').classList.add('to-hide');
        s.querySelector('.to-data').classList.remove('to-hide');
        s.querySelector('.to-tabname').textContent = o.title || '資料表1';
        s.querySelector('.to-viewname').textContent = '資料工作表檢視';
        const vb = this._rb('view'); if (vb) vb.querySelector('svg').outerHTML = ri('table', 22);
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
  window.TableOrigin = { modes: ['doc', 'sheet', 'db', 'note', 'chat', 'ide', 'form', 'vault'] };

  /* 支援 <link-when event="done">：link-when.js 先載入或後載入都可以 */
  const reg = () => { const L = window.LinkWhen; if (L && L.doneEvents && !L.doneEvents['table-origin']) L.doneEvents['table-origin'] = 'table-origin:done'; };
  reg(); customElements.whenDefined('link-when').then(reg);
})();
