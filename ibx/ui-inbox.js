/* ui-inbox.js：可完全自訂的收件匣介面與收信動畫。
   清單先顯示既有項目，鈴鐺搖晃、未讀數加一，新項目從頂端滑入並亮起；點開項目在右側閱讀窗格顯示內文。
   介面文字、側欄資料夾、欄位、頭像、版面寬度都能自訂，可以當郵件、單字表、回饋清單等使用。
   內文載入時只搬一次到閱讀窗格裡各自的常駐頁面，之後開信只切換顯示，所以 ui-btn、mini-table、ui-chart、
   treasure-chest 等元件放在信裡都能正常運作，動畫不會因為切換信件而中斷。
   hold 的項目先待命，由外部 ui-btn（inbox、inbox-item 屬性）、link-when（do="deliver"）或 deliver() 送進來。
   inbox-attach 有 key 時可以點，點擊發出 ui-inbox:attach 事件，交給 link-when 決定要做什麼。
   用外部送過信或點過有 key 的附件之後，收件匣不能重來。
   canvas-height 調整設計畫面的高度（預設 560）；list-scroll 讓清單可以上下捲動，適合項目很多的真實收件匣。
   hide-sidebar 完全隱藏左側的撰寫按鈕與資料夾區，等同 sidebar="none"。
   寄信：inbox-item 寫 send-to 指定目標 id，由外部 ui-btn（inbox-send）、link-when（do="send"）或 send() 寄出，
   內文整段搬到目標，收件匣畫面不動。目標可以是任何元素，也可以是 <ui-cards> 的 <card-item>（放進卡片內文），
   或寫在 <template> 裡的元素（之後複製出來的內容才會有）。寄過信之後，收件匣不能重來。
   語意標籤：<ui-inbox> <inbox-item> <inbox-folder> <inbox-attach>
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

  if (customElements.get('ui-inbox')) return;

  const PALETTE = { base:'#0C0D0C', shell:'#C6C7BD', vanilla:'#DBEDD8', yellow:'#E3D322', pink:'#FF91D7', red:'#EF6661', green:'#71CD76', blue:'#5DBAE8', brave:'#4F8BFF', violet:'#B484E8', gray:'#86877F', key:'#51DBCF', calm:'#A3C4BC', quiet:'#8EA4DE', sage:'#96AE76', playful:'#FFA987', urgent:'#FF2E63', energetic:'#B6FF00', dreamy:'#C394CD', salmon:'#FFC88A', 'bg-alternative':'#2D2D2D' };
  const color = v => { if (!v) return ''; const t = String(v).trim(); return PALETTE[t.toLowerCase()] || t; };
  const num = (v, d) => { const n = parseFloat(v); return Number.isFinite(n) ? n : d; };
  const clamp = (v, a, b) => Math.min(b, Math.max(a, v));
  const hex = h => { h = String(h).replace('#', ''); if (h.length === 3) h = h.split('').map(c => c + c).join(''); return [0, 1, 2].map(i => parseInt(h.slice(i * 2, i * 2 + 2), 16) || 0); };
  /* 兩個實色混合（k＝a 的比例），用來算深淺 */
  const mix = (a, b, k) => { const A = hex(a), B = hex(b); return '#' + A.map((v, i) => Math.round(v * k + B[i] * (1 - k)).toString(16).padStart(2, '0')).join(''); };
  const esc = s => String(s).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
  const first = s => Array.from(String(s).trim())[0] || '?';
  const wait = ms => new Promise(r => setTimeout(r, ms));
  const AVATAR = ['pink', 'blue', 'green', 'violet', 'playful', 'salmon', 'brave', 'yellow', 'calm', 'dreamy'].map(c => PALETTE[c]);
  const hash = s => Array.from(String(s)).reduce((h, c) => (h * 31 + c.codePointAt(0)) >>> 0, 7);

  /* 設計畫面：寬度由 canvas-width 決定（預設 960），高度由 canvas-height 決定（預設 560），再依實際寬度等比縮放 */
  const DH = 560, TOP = 56, HEAD = 38;
  const SIDEBAR = { narrow: 72, medium: 200, wide: 260, none: 0 };
  const DENSITY = { compact: 52, normal: 62, roomy: 72 };
  const READER = { narrow: '50%', medium: '62%', wide: '78%', full: '100%' };
  /* 骨架列的長度（px 與 %），依序循環 */
  const SKEL_FROM = [96, 118, 82, 106, 90, 128, 100, 112];
  const SKEL_SUB = [62, 78, 55, 70, 86, 58, 66, 73];

  const sv = (w, h, vb, body) => `<svg class="ib-svg" viewBox="${vb}" width="${w}" height="${h}">${body}</svg>`;
  const I = {
    mail: sv(18, 18, '0 0 20 20', '<rect x="2" y="5" width="16" height="11" rx="2" fill="none" stroke="currentColor" stroke-width="2"/><path d="M3 6.5L10 11.5L17 6.5" fill="none" stroke="currentColor" stroke-width="2" stroke-linejoin="round"/>'),
    search: sv(16, 16, '0 0 20 20', '<circle cx="9" cy="9" r="6" fill="none" stroke="currentColor" stroke-width="2"/><path d="M13.5 13.5L18 18" stroke="currentColor" stroke-width="2" stroke-linecap="round"/>'),
    bell: sv(22, 22, '0 0 22 22', '<path d="M11 3A6 6 0 0 0 5 9V12L3 15H19L17 12V9A6 6 0 0 0 11 3Z" fill="none" stroke="currentColor" stroke-width="2" stroke-linejoin="round"/><path d="M9 17A2 2 0 0 0 13 17" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"/>'),
    inbox: sv(18, 18, '0 0 20 20', '<rect x="2.5" y="3" width="15" height="15" rx="2" fill="none" stroke="currentColor" stroke-width="1.8"/><path d="M2.5 12H7L8 13.5H12L13 12H17.5" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linejoin="round"/>'),
    star: sv(18, 18, '0 0 20 20', '<polygon points="10,2 12.5,7.5 18,8 13.9,12 15,17.5 10,15 5,17.5 6.1,12 2,8 7.5,7.5" fill="currentColor"/>'),
    starO: sv(18, 18, '0 0 20 20', '<polygon points="10,2 12.5,7.5 18,8 13.9,12 15,17.5 10,15 5,17.5 6.1,12 2,8 7.5,7.5" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linejoin="round"/>'),
    send: sv(18, 18, '0 0 20 20', '<path d="M3 10L18 3L12 18L10 12Z" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linejoin="round"/>'),
    draft: sv(18, 18, '0 0 20 20', '<path d="M3 17L3.5 13L13 3.5L16.5 7L7 16Z" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linejoin="round"/>'),
    trash: sv(18, 18, '0 0 20 20', '<path d="M5 6H15L13.8 17H6.2Z M3 6H17 M7.5 6V3H12.5V6" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linejoin="round"/>'),
    book: sv(18, 18, '0 0 20 20', '<path d="M3 3.5H8.5A1.5 1.5 0 0 1 10 5V17A1.5 1.5 0 0 0 8.5 15.5H3Z M17 3.5H11.5A1.5 1.5 0 0 0 10 5V17A1.5 1.5 0 0 1 11.5 15.5H17Z" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linejoin="round"/>'),
    check: sv(16, 16, '0 0 20 20', '<path d="M3.5 10.5L8.5 15L16 5.5" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"/>'),
    clip: sv(16, 16, '0 0 20 20', '<path d="M13 6L7 12A2 2 0 0 0 10 15L16 9A3.5 3.5 0 0 0 11 3.9L5 9.9A5 5 0 0 0 12 17L17 12" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round"/>'),
    pen: sv(16, 16, '0 0 20 20', '<path d="M3 17L3.5 13L13 3.5L16.5 7L7 16Z" fill="currentColor"/>'),
    cursor: sv(26, 30, '0 0 26 30', '<path d="M2 2L2 23L7.5 17.5L11 26L15 23.5L11.5 15.5L19 15.5Z" fill="#F2F2EC" stroke="#0C0D0C" stroke-width="1.5" stroke-linejoin="round"/>')
  };
  /* 頁面有載入 Bootstrap Icons 時，bi- 開頭的圖示才用字型；否則改顯示文字的第一個字 */
  const hasBI = () => [...document.querySelectorAll('link[rel="stylesheet"]')].some(l => /bootstrap-icons/i.test(l.href || '')) ||
    [...document.styleSheets].some(s => /bootstrap-icons/i.test(s.href || ''));
  const iconHTML = (name, label, bi) => {
    const n = String(name || '').trim();
    if (I[n]) return I[n];
    if (/^bi-[a-z0-9-]+$/i.test(n) && bi) return `<i class="bi ${esc(n)} ib-bi"></i>`;
    return `<span class="ib-ichar">${esc(first(label || n || '?'))}</span>`;
  };

  const STYLE = `
ui-inbox{display:block;position:relative;max-width:100%;}
ui-inbox > inbox-item,ui-inbox > inbox-folder{display:none;}
ui-inbox [class^="ib-"],ui-inbox [class*=" ib-"]{box-sizing:border-box;}
ui-inbox .ib-svg{display:block;}
ui-inbox .ib-wrap{position:relative;overflow:hidden;border-radius:12px;width:100%;}
ui-inbox .ib-stage{position:absolute;left:0;top:0;height:${DH}px;transform-origin:0 0;background:var(--ib-bg);color:var(--ib-text);overflow:hidden;line-height:1.5;user-select:none;-webkit-user-select:none;text-align:left;}
ui-inbox .ib-stage.ib-click{cursor:pointer;}
ui-inbox .ib-bi{font-size:1.05rem;line-height:1;display:block;}
ui-inbox .ib-ichar{display:inline-flex;width:18px;height:18px;align-items:center;justify-content:center;font-size:0.8rem;font-weight:800;line-height:1;}
ui-inbox .ib-top{position:absolute;left:0;top:0;right:0;height:${TOP}px;display:flex;align-items:center;gap:18px;padding:0 20px;}
ui-inbox .ib-logo{display:flex;align-items:center;gap:10px;width:calc(var(--ib-sw) - 28px);flex:none;font-weight:800;font-size:1.1rem;color:var(--ib-strong);white-space:nowrap;overflow:hidden;}
ui-inbox .ib-logo i{width:30px;height:30px;border-radius:8px;background:var(--ib-accent);color:var(--ib-bg);display:flex;align-items:center;justify-content:center;flex:none;font-style:normal;}
ui-inbox .ib-search{flex:1;height:38px;border-radius:19px;background:var(--ib-panel);color:var(--ib-dim);display:flex;align-items:center;gap:10px;padding:0 18px;font-size:0.9rem;}
ui-inbox .ib-search.ib-invis{visibility:hidden;}
ui-inbox .ib-bell{position:relative;width:38px;height:38px;display:flex;align-items:center;justify-content:center;color:var(--ib-text);transform-origin:50% 8px;flex:none;}
ui-inbox .ib-badge{position:absolute;right:-3px;top:-1px;min-width:20px;height:20px;padding:0 6px;border-radius:10px;background:var(--ib-badge);color:var(--ib-bg);font-size:0.72rem;font-weight:800;display:flex;align-items:center;justify-content:center;line-height:1;}
ui-inbox .ib-badge.off{display:none;}
ui-inbox .ib-me{width:36px;height:36px;border-radius:50%;background:var(--ib-me);color:var(--ib-bg);font-weight:800;font-size:0.95rem;display:flex;align-items:center;justify-content:center;flex:none;}
ui-inbox .ib-side{position:absolute;left:0;top:${TOP}px;bottom:0;width:var(--ib-sw);padding:10px 12px 0 0;overflow:hidden;}
ui-inbox .ib-compose{display:inline-flex;align-items:center;gap:10px;height:38px;padding:0 18px;margin:0 0 16px 12px;border-radius:12px;border:1px solid var(--ib-accent);color:var(--ib-accent);font-weight:700;font-size:0.95rem;white-space:nowrap;}
ui-inbox .ib-folder{display:flex;align-items:center;gap:12px;height:36px;padding:0 12px 0 20px;border-radius:0 18px 18px 0;font-size:0.92rem;color:var(--ib-text);white-space:nowrap;}
ui-inbox .ib-folder span{overflow:hidden;text-overflow:ellipsis;}
ui-inbox .ib-folder.on{background:var(--ib-sel);color:var(--ib-strong);font-weight:700;}
ui-inbox .ib-folder b{margin-left:auto;font-size:0.8rem;font-weight:800;}
ui-inbox .ib-folder b.off{display:none;}
ui-inbox .ib-folder.ib-fsent{font-weight:800;color:var(--ib-strong);}
ui-inbox .ib-sb-narrow .ib-logo span{display:none;}
ui-inbox .ib-sb-narrow .ib-compose{width:38px;height:38px;padding:0;margin:0 0 16px 17px;border-radius:50%;justify-content:center;}
ui-inbox .ib-sb-narrow .ib-compose span{display:none;}
ui-inbox .ib-sb-narrow .ib-folder{position:relative;justify-content:center;padding:0 0 0 12px;}
ui-inbox .ib-sb-narrow .ib-folder span{display:none;}
ui-inbox .ib-sb-narrow .ib-folder b{position:absolute;right:12px;top:6px;margin:0;width:8px;height:8px;border-radius:50%;background:var(--ib-badge);font-size:0;overflow:hidden;}
ui-inbox .ib-sb-none .ib-side{display:none;}
ui-inbox .ib-sb-none .ib-logo{width:auto;}
ui-inbox .ib-main{position:absolute;left:var(--ib-sw);top:${TOP}px;right:0;bottom:0;background:var(--ib-panel);border-radius:12px 0 0 0;overflow:hidden;}
ui-inbox .ib-head{height:${HEAD}px;display:flex;align-items:center;gap:12px;padding:0 18px;font-size:0.85rem;color:var(--ib-dim);border-bottom:1px solid var(--ib-line);}
ui-inbox .ib-head strong{color:var(--ib-strong);font-weight:700;}
ui-inbox .ib-list{position:absolute;left:0;right:0;top:${HEAD}px;bottom:0;overflow:hidden;}
ui-inbox .ib-scroll .ib-list{overflow-y:auto;overflow-x:hidden;scrollbar-width:thin;scrollbar-color:var(--ib-line2) var(--ib-panel);}
ui-inbox .ib-row{height:var(--ib-row);border-bottom:1px solid var(--ib-line);border-left:3px solid var(--ib-panel);background:var(--ib-panel);overflow:hidden;}
ui-inbox .ib-in{height:calc(var(--ib-row) - 1px);display:flex;align-items:center;gap:12px;padding:0 18px 0 15px;}
ui-inbox .ib-chk{width:16px;height:16px;border:2px solid var(--ib-dim);border-radius:3px;flex:none;}
ui-inbox .ib-star{flex:none;color:var(--ib-dim);}
ui-inbox .ib-star.on{color:${PALETTE.yellow};}
ui-inbox .ib-av{width:32px;height:32px;border-radius:50%;flex:none;display:flex;align-items:center;justify-content:center;font-weight:800;font-size:0.9rem;color:${PALETTE.base};overflow:hidden;}
ui-inbox .ib-from{width:150px;flex:none;white-space:nowrap;overflow:hidden;text-overflow:ellipsis;font-size:0.95rem;color:var(--ib-text);}
ui-inbox .ib-sub{flex:1;min-width:0;white-space:nowrap;overflow:hidden;text-overflow:ellipsis;font-size:0.95rem;color:var(--ib-text);}
ui-inbox .ib-sub span{color:var(--ib-dim);}
ui-inbox .ib-clip{flex:none;color:var(--ib-dim);}
ui-inbox .ib-time{flex:none;width:68px;text-align:right;font-size:0.8rem;color:var(--ib-dim);white-space:nowrap;overflow:hidden;}
ui-inbox .ib-row.ib-unread{background:var(--ib-unread);border-left-color:var(--ib-accent);}
ui-inbox .ib-row.ib-unread .ib-from,ui-inbox .ib-row.ib-unread .ib-sub b{font-weight:800;color:var(--ib-strong);}
ui-inbox .ib-row.ib-unread .ib-time{font-weight:700;color:var(--ib-strong);}
ui-inbox .ib-row.ib-sel{background:var(--ib-sel);border-left-color:var(--ib-accent);}
ui-inbox .ib-row .ib-bar{height:10px;border-radius:5px;background:var(--ib-skel);}
ui-inbox .ib-row .ib-av.ib-bar{height:32px;border-radius:50%;}
ui-inbox .ib-stage.ib-open-ok .ib-row[data-i]{cursor:pointer;}
ui-inbox .ib-read{position:absolute;top:0;right:0;bottom:0;width:var(--ib-rw);background:var(--ib-panel);border-left:3px solid var(--ib-bg);transform:translateX(102%);transition:transform .52s cubic-bezier(.2,.8,.3,1);cursor:auto;}
ui-inbox .ib-rw-full .ib-read{border-left:0;}
ui-inbox .ib-read.on{transform:none;}
ui-inbox .ib-page{position:absolute;left:0;top:0;right:0;bottom:0;padding:22px 28px 28px 28px;overflow:auto;display:none;}
ui-inbox .ib-page.on{display:block;}
ui-inbox .ib-p-x{position:absolute;right:16px;top:16px;height:30px;padding:0 12px;border-radius:15px;border:1px solid var(--ib-line2);color:var(--ib-dim);font-size:0.8rem;display:flex;align-items:center;cursor:pointer;z-index:1;}
ui-inbox .ib-p-sub{font-size:1.3rem;font-weight:800;color:var(--ib-strong);margin:0 90px 16px 0;line-height:1.5;}
ui-inbox .ib-p-meta{display:flex;align-items:center;gap:12px;padding:0 0 16px 0;margin:0 0 18px 0;border-bottom:1px solid var(--ib-line);}
ui-inbox .ib-p-meta .ib-av{width:38px;height:38px;font-size:1rem;}
ui-inbox .ib-p-who{flex:1;min-width:0;font-size:0.9rem;color:var(--ib-text);}
ui-inbox .ib-p-who b{color:var(--ib-strong);}
ui-inbox .ib-p-who small{display:block;color:var(--ib-dim);font-size:0.8rem;}
ui-inbox .ib-p-time{font-size:0.8rem;color:var(--ib-dim);white-space:nowrap;}
ui-inbox .ib-body{font-size:0.95rem;line-height:1.8;color:var(--ib-text);user-select:text;-webkit-user-select:text;cursor:auto;}
ui-inbox .ib-body p{margin:0 0 12px 0;}
ui-inbox .ib-body .ib-empty{color:var(--ib-dim);}
ui-inbox inbox-attach,ui-inbox .ib-att,.ib-sent inbox-attach,.ib-sent .ib-att{display:inline-flex;align-items:center;gap:8px;margin:12px 8px 0 0;padding:8px 16px;border-radius:10px;border:1px solid var(--ib-line2);color:var(--ib-text);font-size:0.85rem;line-height:1.5;vertical-align:middle;user-select:none;-webkit-user-select:none;}
ui-inbox inbox-attach[key],.ib-sent inbox-attach[key]{border-color:var(--ib-accent);color:var(--ib-strong);cursor:pointer;}
ui-inbox inbox-attach[key]:hover,.ib-sent inbox-attach[key]:hover{background:var(--ib-sel);}
ui-inbox inbox-attach .ib-a-ico,.ib-sent inbox-attach .ib-a-ico{display:flex;color:var(--ib-dim);}
ui-inbox inbox-attach[key] .ib-a-ico,.ib-sent inbox-attach[key] .ib-a-ico{color:var(--ib-accent);}
ui-inbox inbox-attach .ib-a-ok,.ib-sent inbox-attach .ib-a-ok{display:none;color:var(--ib-accent);}
ui-inbox inbox-attach.ib-opened .ib-a-ok,.ib-sent inbox-attach.ib-opened .ib-a-ok{display:flex;}
ui-inbox .ib-toast{position:absolute;right:20px;top:68px;width:300px;padding:12px 16px;border-radius:12px;background:var(--ib-toast);border:1px solid var(--ib-accent);display:flex;align-items:center;gap:12px;z-index:5;transform:translateX(330px);transition:transform .388s cubic-bezier(.2,.8,.3,1.1);}
ui-inbox .ib-toast.on{transform:none;}
ui-inbox .ib-toast .ib-t-txt{flex:1;min-width:0;}
ui-inbox .ib-toast .ib-t-lab{font-size:0.72rem;color:var(--ib-accent);font-weight:800;letter-spacing:1px;}
ui-inbox .ib-toast .ib-t-from{font-size:0.9rem;font-weight:800;color:var(--ib-strong);white-space:nowrap;overflow:hidden;text-overflow:ellipsis;}
ui-inbox .ib-toast .ib-t-sub{font-size:0.82rem;color:var(--ib-text);white-space:nowrap;overflow:hidden;text-overflow:ellipsis;}
ui-inbox .ib-cursor{position:absolute;left:0;top:0;z-index:6;pointer-events:none;display:none;transform-origin:2px 2px;}
ui-inbox .ib-cursor.on{display:block;}
ui-inbox .ib-ripple{position:absolute;width:36px;height:36px;margin:-18px 0 0 -18px;border-radius:50%;border:3px solid var(--ib-accent);z-index:5;pointer-events:none;}
ui-inbox .ib-hint{position:absolute;left:50%;bottom:18px;transform:translateX(-50%);padding:6px 20px;border-radius:19px;background:var(--ib-bg);border:1px solid var(--ib-accent);color:var(--ib-accent);font-size:0.9rem;letter-spacing:2px;white-space:nowrap;pointer-events:none;z-index:7;animation:ibHint 1.6s ease-in-out infinite;}
ui-inbox .ib-hint.off{display:none;}
.ib-sent{display:block;}
.ib-sent .ib-svg{display:block;}
ui-inbox .ib-hint.ib-replay{pointer-events:auto;cursor:pointer;}
@keyframes ibHint{0%,100%{transform:translate(-50%,0);}50%{transform:translate(-50%,-5px);}}
`;
  const st = document.createElement('style'); st.id = 'ui-inbox-style'; st.textContent = STYLE; document.head.appendChild(st);

  class UiInbox extends HTMLElement {
    connectedCallback() {
      if (this._init) { if (this._docClick) document.addEventListener('click', this._docClick); return; }
      this._init = true;
      if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', () => this._build(), { once: true });
      else this._build();
    }
    disconnectedCallback() {
      if (this._io) this._io.disconnect();
      if (this._docClick) document.removeEventListener('click', this._docClick);
      this._runId = (this._runId || 0) + 1; clearTimeout(this._toastT);
    }

    _opt() {
      const a = (n, d) => this.hasAttribute(n) ? this.getAttribute(n) : d;
      const on = n => this.hasAttribute(n) && this.getAttribute(n) !== 'false';
      const show = n => this.getAttribute(n) !== 'false';
      const pick = (n, map, d) => {
        const v = String(a(n, d)).trim().toLowerCase();
        if (v in map) return v;
        console.warn(`[ui-inbox] ${n} 只接受 ${Object.keys(map).join('、')}，已改用 ${d}：${v}`);
        return d;
      };
      const canvas = Math.round(clamp(num(a('canvas-width'), 960), 720, 1600));
      return {
        canvas, width: clamp(num(a('width'), canvas), 520, 1600),
        height: Math.round(clamp(num(a('canvas-height'), DH), 360, 1200)), scroll: on('list-scroll'),
        trigger: a('trigger', 'click'), delay: num(a('delay'), 300), interval: Math.max(600, num(a('interval'), 1200)),
        cursor: on('cursor'), open: on('open-item') || on('cursor'), closeOutside: on('close-outside'), openEmpty: on('open-empty'), toast: on('toast'), replay: on('replay'),
        appName: a('app-name', 'Mailbox'), appIcon: a('app-icon', ''), user: a('user', '我'), folder: a('folder-name', '收件匣'),
        filler: a('filler', 'auto'), fillerMax: a('filler-max', ''), unread: a('unread', ''),
        sidebar: on('hide-sidebar') ? 'none' : pick('sidebar', SIDEBAR, 'medium'), density: pick('density', DENSITY, 'normal'), reader: pick('reader-width', READER, 'medium'),
        showCheck: show('show-check'), showStar: show('show-star'), showAvatar: show('show-avatar'), showPreview: show('show-preview'),
        hideSearch: on('hide-search'), hideBell: on('hide-bell'), hideUser: on('hide-user'), hideCompose: on('hide-compose'),
        searchLabel: a('search-label', '搜尋郵件'), composeLabel: a('compose-label', '撰寫'), toastLabel: a('toast-label', '新郵件'),
        countUnit: a('count-unit', '封'), toLabel: a('to-label', '寄給'), closeLabel: a('close-label', '關閉'), backLabel: a('back-label', '返回'),
        emptyText: a('empty-text', '（沒有內文）'), fromDefault: a('default-from', '寄件人'), subjectDefault: a('default-subject', '（無主旨）'),
        newTime: a('new-time', '剛剛'), sentText: a('sent-text', '（內容已寄到其他位置）'),
        bg: color(a('bg', 'base')), panel: color(a('panel', 'bg-alternative')), accent: color(a('accent', 'key')),
        text: color(a('text-color', 'shell')), badge: color(a('badge-color', 'red')), me: color(a('user-color', 'violet')),
        hint: a('hint', '點擊收信'), replayHint: a('replay-hint', '再收一次'),
        reveal: a('reveal-targets', ''), remove: a('remove-targets', '')
      };
    }

    /* 讀取 <inbox-item>：沒有 new、hold 的是既有項目；new 播放時依序抵達；hold 待命，等外部送進來 */
    _items() {
      const o = this._o;
      const on = (m, n) => m.hasAttribute(n) && m.getAttribute(n) !== 'false';
      /* 清單的灰色摘要只取文字：略過其他元件（標籤名稱有 -）、按鈕、表格與圖片 */
      const plain = m => {
        const c = m.cloneNode(true);
        c.querySelectorAll('*').forEach(x => { if (!c.contains(x)) return; if (x.localName.includes('-') ||/^(button|script|style|template|svg|canvas|img|table|select|textarea)$/.test(x.localName)) x.remove(); });
        return c.textContent.replace(/\s+/g, ' ').trim();
      };
      return [...this.querySelectorAll(':scope > inbox-item')].map(m => {
        const hold = on(m, 'hold'), isNew = !hold && on(m, 'new'), att = m.getAttribute('attach');
        return {
          el: m, id: m.id || '', hold, isNew,
          from: m.getAttribute('from') || o.fromDefault, email: m.getAttribute('email') || '',
          subject: m.getAttribute('subject') || o.subjectDefault,
          time: m.getAttribute('time') || (isNew || hold ? o.newTime : ''),
          unread0: isNew || hold || on(m, 'unread'), read: false, star: on(m, 'star'),
          attach: att === null || att === 'false' ? '' : (att.trim() && att !== 'true' ? att.trim() : '附件'),
          hasAttach: !!(att !== null && att !== 'false') || !!m.querySelector('inbox-attach'),
          color: color(m.getAttribute('color')), avatar: m.getAttribute('avatar') || '', avatarIcon: m.getAttribute('avatar-icon') || '',
          text: m.hasAttribute('preview') ? m.getAttribute('preview') : plain(m),
          sendTo: (m.getAttribute('send-to') || '').replace(/^#/, '').trim(),
          sendMode: (m.getAttribute('send-mode') || 'replace').trim().toLowerCase() === 'append' ? 'append' : 'replace',
          queued: false, sent: false
        };
      });
    }

    /* 讀取 <inbox-folder>；沒寫時用郵件的五個預設資料夾 */
    _folders() {
      const o = this._o;
      const list = [...this.querySelectorAll(':scope > inbox-folder')].map(f => ({
        icon: f.getAttribute('icon') || '', label: f.textContent.trim(), active: f.hasAttribute('active') && f.getAttribute('active') !== 'false',
        count: f.getAttribute('count') || '', sent: f.hasAttribute('sent') && f.getAttribute('sent') !== 'false'
      }));
      const out = list.length ? list : [['inbox', o.folder, true], ['starO', '已加星號'], ['send', '寄件備份'], ['draft', '草稿'], ['trash', '垃圾桶']]
        .map(f => ({ icon: f[0], label: f[1], active: !!f[2], count: '', sent: false }));
      let k = out.findIndex(f => f.active); if (k < 0) k = 0;
      out.forEach((f, i) => { f.active = i === k; });
      /* 寄件備份資料夾：寫了 sent 的那一個；都沒寫時找第一個圖示是 send 或 bi-send 開頭的 */
      let sk = out.findIndex(f => f.sent);
      if (sk < 0) sk = out.findIndex(f => /^(send|bi-send)/i.test(String(f.icon).trim()));
      out.forEach((f, i) => { f.sent = i === sk; });
      return out;
    }

    _build() {
      if (this._built) return; this._built = true;
      const o = this._o = this._opt();
      this._dw = o.canvas; this._dh = o.height; this._rh = DENSITY[o.density];
      this._bi = hasBI();
      this._data = this._items();
      this._fold = this._folders();
      this.state = 'ready'; this._runId = 0; this._done = { shown: [], removed: [] }; this._locked = false;
      this.style.width = o.width + 'px';
      const v = {
        bg: o.bg, panel: o.panel, accent: o.accent, text: o.text, badge: o.badge, me: o.me,
        strong: mix(o.text, '#FFFFFF', 0.62), dim: mix(o.text, o.panel, 0.62), line: mix(o.text, o.panel, 0.12), line2: mix(o.text, o.panel, 0.3),
        unread: mix(o.text, o.panel, 0.07), sel: mix(o.accent, o.panel, 0.2), flash: mix(o.accent, o.panel, 0.55),
        skel: mix(o.text, o.panel, 0.18), toast: mix(o.text, o.panel, 0.1)
      };
      this._flash = v.flash; this._unreadBg = v.unread;
      Object.keys(v).forEach(k => this.style.setProperty('--ib-' + k, v[k]));

      const wrap = this.wrap = document.createElement('div'); wrap.className = 'ib-wrap';
      const stage = this.stage = document.createElement('div');
      stage.className = `ib-stage ib-sb-${o.sidebar} ib-rw-${o.reader}` + (o.scroll ? ' ib-scroll' : '');
      stage.style.width = this._dw + 'px';
      stage.style.height = this._dh + 'px';
      stage.style.setProperty('--ib-sw', SIDEBAR[o.sidebar] + 'px');
      stage.style.setProperty('--ib-rw', READER[o.reader]);
      stage.style.setProperty('--ib-row', this._rh + 'px');
      wrap.append(stage); this.append(wrap);
      this._shell();
      this._pages();
      this._list();
      this._news = this._data.filter(m => m.isNew).length;
      this._idle();

      stage.addEventListener('click', e => this._click(e));
      /* close-outside：閱讀窗格打開時，點窗格以外的地方就關閉 */
      this._docClick = e => this._outside(e);
      document.addEventListener('click', this._docClick);
      this._fit();
      if (window.ResizeObserver) { this._ro = new ResizeObserver(() => this._fit()); this._ro.observe(this); }
      if (o.trigger === 'auto' && this.state === 'ready') {
        this._io = new IntersectionObserver(es => {
          if (es.some(e => e.isIntersecting) && this.state === 'ready') { this._io.disconnect(); setTimeout(() => this.play(), o.delay); }
        }, { threshold: 0.6 });
        this._io.observe(wrap);
      }
    }

    /* 依實際寬度等比縮放 */
    _fit() {
      const w = this.clientWidth || this._o.width;
      this._s = w / this._dw;
      this.wrap.style.height = Math.round(this._dh * this._s) + 'px';
      this.stage.style.transform = `scale(${this._s})`;
    }

    _av(m, cls = 'ib-av') {
      const c = m.color || AVATAR[hash(m.from) % AVATAR.length];
      const inner = m.avatarIcon ? iconHTML(m.avatarIcon, m.from, this._bi) : esc(m.avatar ? m.avatar : first(m.from));
      return `<div class="${cls}" style="background:${c}">${inner}</div>`;
    }

    /* 外框：上方列、側欄、清單、閱讀窗格與道具，只建立一次 */
    _shell() {
      const o = this._o, f = this._fold, act = f.find(x => x.active);
      const logo = o.appIcon ? iconHTML(o.appIcon, o.appName, this._bi) : I.mail;
      this.stage.innerHTML = `
<div class="ib-top">
  <div class="ib-logo"><i>${logo}</i><span>${esc(o.appName)}</span></div>
  <div class="ib-search${o.hideSearch ? ' ib-invis' : ''}">${I.search}<span>${esc(o.searchLabel)}</span></div>
  ${o.hideBell ? '' : `<div class="ib-bell">${I.bell}<span class="ib-badge"></span></div>`}
  ${o.hideUser ? '' : `<div class="ib-me">${esc(first(o.user))}</div>`}
</div>
<div class="ib-side">
  ${o.hideCompose ? '' : `<div class="ib-compose">${I.pen}<span>${esc(o.composeLabel)}</span></div>`}
  ${f.map(x => `<div class="ib-folder${x.active ? ' on' : ''}"${x.sent ? ' data-sent' : ''}>${iconHTML(x.icon, x.label, this._bi)}<span>${esc(x.label)}</span>${x.active ? '<b class="ib-fcount"></b>' : (x.count ? `<b>${esc(x.count)}</b>` : '')}</div>`).join('')}
</div>
<div class="ib-main">
  <div class="ib-head">${o.showCheck ? '<span class="ib-chk"></span>' : ''}<strong>${esc(act ? act.label : o.folder)}</strong><span class="ib-total"></span></div>
  <div class="ib-list"></div>
  <div class="ib-read"></div>
</div>
<div class="ib-toast"></div>
<div class="ib-cursor">${I.cursor}</div>
<div class="ib-hint off"></div>`;
      const q = s => this.stage.querySelector(s);
      this.list = q('.ib-list'); this.read = q('.ib-read'); this.toastEl = q('.ib-toast'); this.cursor = q('.ib-cursor');
      this.sentFolder = q('.ib-folder[data-sent]');
      this.bell = q('.ib-bell'); this.badge = q('.ib-badge'); this.fcount = q('.ib-fcount'); this.totalEl = q('.ib-total'); this.hintEl = q('.ib-hint');
    }

    /* 每封信一個常駐頁面：內文只搬這一次，之後開信只切換顯示，裡面的元件不會被移出頁面 */
    _pages() {
      const o = this._o;
      this._data.forEach((m, i) => {
        const p = document.createElement('div'); p.className = 'ib-page'; p.dataset.i = i;
        p.innerHTML = `<div class="ib-p-x">${esc(o.reader === 'full' ? o.backLabel : o.closeLabel)}</div><div class="ib-p-sub">${esc(m.subject)}</div>
<div class="ib-p-meta">${this._av(m)}<div class="ib-p-who"><b>${esc(m.from)}</b>${m.email ? ` &lt;${esc(m.email)}&gt;` : ''}<small>${esc(o.toLabel)} ${esc(o.user)}</small></div><div class="ib-p-time">${esc(m.time)}</div></div>
<div class="ib-body"></div>`;
        const body = p.querySelector('.ib-body');
        const has = [...m.el.childNodes].some(n => n.nodeType === 1 || n.textContent.trim());
        if (has) while (m.el.firstChild) body.append(m.el.firstChild);
        else body.innerHTML = `<span class="ib-empty">${esc(o.emptyText)}</span>`;
        /* 沒有內文、也沒有 attach 的項目：預設點了只標為已讀，不打開閱讀窗格 */
        m.empty = !has && !m.attach;
        if (m.attach) body.insertAdjacentHTML('beforeend', `<div><span class="ib-att">${I.clip}<span>${esc(m.attach)}</span></span></div>`);
        body.querySelectorAll('inbox-attach').forEach(at => {
          if (at._ibDone) return; at._ibDone = true;
          at._ibName = at.textContent.trim(); at._ibBox = this; at._ibIdx = i;
          const ic = at.getAttribute('icon');
          at.insertAdjacentHTML('afterbegin', `<span class="ib-a-ico">${ic ? iconHTML(ic, at._ibName, this._bi) : I.clip}</span>`);
          at.insertAdjacentHTML('beforeend', `<span class="ib-a-ok">${I.check}</span>`);
        });
        m.page = p; m.body = body;
        this.read.append(p);
      });
    }

    /* 清單重畫（初次建立與 reset 時）：既有項目加骨架列 */
    _list() {
      const o = this._o, d = this._data;
      d.forEach(m => { m.read = false; });
      const base = d.filter(m => !m.isNew && !m.hold);
      this._unread = o.unread !== '' ? Math.max(0, Math.round(num(o.unread, 0))) : base.filter(m => m.unread0).length;
      this._total = base.length;
      this.list.innerHTML = ''; this.list.scrollTop = 0;
      d.forEach((m, i) => { if (!m.isNew && !m.hold) this.list.append(this._row(m, i)); });
      /* 骨架列：auto 補到清單看得見的列數，filler-max 限制 auto 最多補幾列；寫數字就固定那個列數 */
      const fit = Math.ceil((this._dh - TOP - HEAD) / this._rh);
      let fill = o.filler === 'auto' ? Math.max(0, fit - this._total) : Math.max(0, Math.round(num(o.filler, 0)));
      if (o.filler === 'auto' && o.fillerMax !== '') fill = Math.min(fill, Math.max(0, Math.round(num(o.fillerMax, fill))));
      for (let i = 0; i < fill; i++) this.list.append(this._skel(i));
      this._counts();
    }

    _row(m, i) {
      const o = this._o, r = document.createElement('div');
      r.className = 'ib-row' + (m.unread0 && !m.read ? ' ib-unread' : ''); r.dataset.i = i;
      const pre = o.showPreview && m.text ? `<span>　${esc(m.text)}</span>` : '';
      r.innerHTML = `<div class="ib-in">${o.showCheck ? '<span class="ib-chk"></span>' : ''}${o.showStar ? `<span class="ib-star${m.star ? ' on' : ''}">${m.star ? I.star : I.starO}</span>` : ''}${o.showAvatar ? this._av(m) : ''}<span class="ib-from">${esc(m.from)}</span><span class="ib-sub"><b>${esc(m.subject)}</b>${pre}</span>${m.hasAttach ? `<span class="ib-clip">${I.clip}</span>` : ''}<span class="ib-time">${esc(m.time)}</span></div>`;
      return r;
    }
    _skel(i) {
      const o = this._o, r = document.createElement('div'); r.className = 'ib-row ib-skel';
      const f = SKEL_FROM[i % SKEL_FROM.length], s = SKEL_SUB[i % SKEL_SUB.length];
      r.innerHTML = `<div class="ib-in">${o.showCheck ? '<span class="ib-chk"></span>' : ''}${o.showStar ? `<span class="ib-star">${I.starO}</span>` : ''}${o.showAvatar ? '<div class="ib-av ib-bar"></div>' : ''}<span class="ib-from"><div class="ib-bar" style="width:${f}px"></div></span><span class="ib-sub"><div class="ib-bar" style="width:${s}%"></div></span><span class="ib-time"><div class="ib-bar" style="width:36px;margin-left:auto"></div></span></div>`;
      return r;
    }
    _counts() {
      const n = this._unread;
      if (this.badge) { this.badge.textContent = n > 99 ? '99+' : n; this.badge.classList.toggle('off', !n); }
      if (this.fcount) { this.fcount.textContent = n > 999 ? '999+' : n; this.fcount.classList.toggle('off', !n); }
      this.totalEl.textContent = `共 ${this._total} ${this._o.countUnit}`;
    }

    /* 待機畫面：有新項目時等待播放；沒有新項目時直接可以點開 */
    _idle() {
      const o = this._o;
      this.stage.classList.remove('ib-open-ok');
      if (!this._news) { this.state = 'done'; this.stage.classList.add('ib-open-ok'); this.hintEl.className = 'ib-hint off'; return; }
      this.state = 'ready';
      this.stage.classList.toggle('ib-click', o.trigger === 'click');
      this.hintEl.className = 'ib-hint' + (o.hint && o.trigger === 'click' ? '' : ' off');
      this.hintEl.textContent = o.hint;
    }

    /* ── 播放 ── */
    play() {
      if (!this._o || this.state !== 'ready') return this._playP || Promise.resolve();
      this._playP = this._play().finally(() => { this._playP = null; });
      return this._playP;
    }
    async _play() {
      const o = this._o, run = ++this._runId, alive = () => run === this._runId;
      this.state = 'playing'; this.hintEl.classList.add('off'); this.stage.classList.remove('ib-click');
      this.dispatchEvent(new CustomEvent('ui-inbox:start', { bubbles: true }));
      const news = this._data.map((m, i) => [m, i]).filter(x => x[0].isNew);
      let lastRow = null, lastIdx = -1;
      for (let k = 0; k < news.length; k++) {
        const [m, i] = news[k];
        this._ring();
        await wait(200); if (!alive()) return;
        lastRow = this._arrive(m, i); lastIdx = i;
        this.dispatchEvent(new CustomEvent('ui-inbox:arrive', { bubbles: true, detail: { index: k, id: m.id, from: m.from, subject: m.subject, delivered: false } }));
        if (k < news.length - 1) { await wait(o.interval - 200); if (!alive()) return; }
      }
      await wait(o.open ? 900 : 1600); if (!alive()) return;
      if (o.open && lastRow) {
        await this._press(lastRow); if (!alive()) return;
        this._openMail(lastIdx);
        await wait(588); if (!alive()) return;
      }
      this._finish();
    }
    /* link-when 的 do="play"（預設）會呼叫 play() */
    start() { return this.play(); }

    _ring() {
      if (!this.bell) return;
      this.bell.animate([
        { transform: 'rotate(0deg)' }, { transform: 'rotate(-18deg)' }, { transform: 'rotate(15deg)' }, { transform: 'rotate(-12deg)' },
        { transform: 'rotate(9deg)' }, { transform: 'rotate(-5deg)' }, { transform: 'rotate(0deg)' }
      ], { duration: 588, easing: 'ease-out' });
    }
    _arrive(m, i) {
      const row = this._row(m, i), h = this._rh;
      this.list.prepend(row);
      if (this._o.scroll) this.list.scrollTop = 0;
      row.animate([{ height: '0px' }, { height: h + 'px' }], { duration: 588, easing: 'cubic-bezier(.2,.8,.3,1)' });
      row.firstChild.animate([{ transform: 'translateX(-36px)' }, { transform: 'none' }], { duration: 688, easing: 'cubic-bezier(.2,.8,.3,1)' });
      row.animate([{ backgroundColor: this._flash }, { backgroundColor: this._flash, offset: 0.3 }, { backgroundColor: this._unreadBg }], { duration: 1600, easing: 'ease-out' });
      this._unread++; this._total++; this._counts();
      if (this.badge) this.badge.animate([{ transform: 'scale(1)' }, { transform: 'scale(1.38)' }, { transform: 'scale(1)' }], { duration: 388, easing: 'ease-out' });
      if (this._o.toast) this._toast(m);
      return row;
    }
    _toast(m) {
      const t = this.toastEl;
      t.innerHTML = `${this._av(m)}<div class="ib-t-txt"><div class="ib-t-lab">${esc(this._o.toastLabel)}</div><div class="ib-t-from">${esc(m.from)}</div><div class="ib-t-sub">${esc(m.subject)}</div></div>`;
      if (t.classList.contains('on')) t.animate([{ transform: 'scale(1)' }, { transform: 'scale(1.03)' }, { transform: 'scale(1)' }], { duration: 288 });
      t.classList.add('on');
      clearTimeout(this._toastT);
      this._toastT = setTimeout(() => t.classList.remove('on'), 2800);
    }
    /* 打開前的動作：有 cursor 時游標移過去按一下；沒有時那一列輕壓一下 */
    async _press(row) {
      if (this._o.cursor) return this._point(row);
      row.animate([{ transform: 'none' }, { transform: 'scale(.985)' }, { transform: 'none' }], { duration: 288 });
      await wait(288);
    }
    /* 游標從右下角移到項目上，按下，出現點擊波紋 */
    async _point(row) {
      const run = this._runId, s = this._s || 1, sr = this.stage.getBoundingClientRect(), rr = row.getBoundingClientRect();
      const x = (rr.left - sr.left) / s + 260, y = (rr.top - sr.top) / s + this._rh / 2;
      const c = this.cursor; c.classList.add('on');
      const from = `translate(${this._dw - 120}px, ${this._dh - 60}px)`, to = `translate(${x}px, ${y}px)`;
      c.animate([{ transform: from }, { transform: to }], { duration: 788, easing: 'cubic-bezier(.5,0,.3,1)', fill: 'forwards' });
      await wait(888); if (run !== this._runId) return;
      c.animate([{ transform: to }, { transform: to + ' scale(.85)' }, { transform: to }], { duration: 188, fill: 'forwards' });
      row.classList.add('ib-sel');
      const rp = document.createElement('div'); rp.className = 'ib-ripple'; rp.style.left = x + 'px'; rp.style.top = y + 'px';
      this.stage.append(rp);
      rp.animate([{ transform: 'scale(.3)' }, { transform: 'scale(1.8)' }], { duration: 388, easing: 'ease-out' }).onfinish = () => rp.remove();
      await wait(288);
    }

    /* 在閱讀窗格顯示第 i 項，並標為已讀 */
    _openMail(i) {
      const m = this._data[i]; if (!m || !m.page) return;
      clearTimeout(this._toastT); this.toastEl.classList.remove('on');
      this.list.querySelectorAll('.ib-sel').forEach(r => r.classList.remove('ib-sel'));
      const row = this.list.querySelector(`.ib-row[data-i="${i}"]`);
      const shut = m.empty && !this._o.openEmpty;
      if (row) {
        row.getAnimations().forEach(a => a.cancel());
        if (row.classList.contains('ib-unread')) { row.classList.remove('ib-unread'); m.read = true; this._unread = Math.max(0, this._unread - 1); this._counts(); }
      }
      /* 沒有內文：只標為已讀，關掉已打開的窗格 */
      if (shut) {
        this._closeMail();
        this.dispatchEvent(new CustomEvent('ui-inbox:open', { bubbles: true, detail: { index: i, id: m.id, from: m.from, subject: m.subject, empty: true } }));
        return;
      }
      if (row) {
        row.classList.add('ib-sel');
        /* 清單可以捲動時，把這一列捲到看得見的位置 */
        if (this._o.scroll) {
          const L = this.list, top = row.offsetTop;
          if (top < L.scrollTop || top + this._rh > L.scrollTop + L.clientHeight) L.scrollTop = Math.max(0, top - Math.round(L.clientHeight / 3));
        }
      }
      this.read.querySelectorAll('.ib-page.on').forEach(p => { if (p !== m.page) p.classList.remove('on'); });
      m.page.classList.add('on');
      this.read.classList.add('on');
      /* 同一次點擊冒泡到 document 時，不要馬上被 close-outside 關掉（例如外部按鈕呼叫 openItem） */
      this._justOpened = true; setTimeout(() => { this._justOpened = false; }, 0);
      this.dispatchEvent(new CustomEvent('ui-inbox:open', { bubbles: true, detail: { index: i, id: m.id, from: m.from, subject: m.subject, empty: false } }));
    }
    _outside(e) {
      /* 寄到收件匣外面的附件：點了照樣交給收件匣處理 */
      const at = e.target && e.target.closest ? e.target.closest('inbox-attach[key]') : null;
      if (at && at._ibBox === this && this._o && !this.read.contains(at)) { this._attach(at); return; }
      if (!this._o || !this._o.closeOutside || !this.isConnected) return;
      if (this._justOpened || this.state === 'playing' || !this.read.classList.contains('on')) return;
      const t = e.target;
      if (!t || !t.isConnected || this.read.contains(t)) return;
      /* 點清單上的其他項目由 _click 換信，不在這裡關閉 */
      if (this.contains(t) && t.closest && t.closest('.ib-row[data-i]')) return;
      this._closeMail();
    }
    _closeMail() {
      this.read.classList.remove('on');
      this.list.querySelectorAll('.ib-sel').forEach(r => r.classList.remove('ib-sel'));
    }
    /* 依 id 打開一項（必須已經在清單上） */
    openItem(id) {
      const i = this._data.findIndex(m => m.id === String(id).replace(/^#/, ''));
      if (i < 0 || !this.list.querySelector(`.ib-row[data-i="${i}"]`)) { console.warn(`[ui-inbox] 清單上找不到「${id}」`); return; }
      this._openMail(i);
    }

    _finish() {
      this.state = 'done'; this.stage.classList.add('ib-open-ok');
      const r = this._runTargets();
      if (this._o.replay && this._o.replayHint && !this._locked) {
        this.hintEl.className = 'ib-hint ib-replay'; this.hintEl.textContent = this._o.replayHint;
      }
      this.dispatchEvent(new CustomEvent('ui-inbox:done', { bubbles: true, detail: r }));
    }

    _click(e) {
      const o = this._o;
      if (this.state === 'ready' && o.trigger === 'click' && !this.read.contains(e.target)) { this.play(); return; }
      const at = e.target.closest('inbox-attach[key]');
      if (at && this.read.contains(at)) { this._attach(at); return; }
      if (e.target.closest('.ib-replay')) { if (this.reset() !== false) this.play(); return; }
      if (e.target.closest('.ib-p-x')) { this._closeMail(); return; }
      if (e.target.closest('.ib-read')) return;
      if (this.state === 'playing') return;
      const row = e.target.closest('.ib-row[data-i]');
      if (row) this._openMail(+row.dataset.i);
    }

    /* 點有 key 的附件：打勾、鎖定重來，發出 ui-inbox:attach 交給 link-when 或頁面處理 */
    _attach(at) {
      const idx = Number.isInteger(at._ibIdx) ? at._ibIdx : -1, m = idx >= 0 ? this._data[idx] : null;
      at.classList.add('ib-opened');
      this._lock();
      this.dispatchEvent(new CustomEvent('ui-inbox:attach', {
        bubbles: true,
        detail: { key: at.getAttribute('key'), name: at._ibName || at.textContent.trim(), id: m ? m.id : '', index: idx, from: m ? m.from : '', subject: m ? m.subject : '' }
      }));
    }

    /* ── 外部送信：hold 的項目依序抵達 ──
       ids 可以是陣列或逗號、空白分隔的字串；省略時送出下一封待命的項目。
       ui-btn 的 inbox、inbox-item 屬性與 link-when 的 do="deliver" 都呼叫這裡。回傳 Promise，完成時得到送出的封數 */
    deliver(ids, opts) {
      if (!this._o) { console.warn('[ui-inbox] 尚未建立完成，無法送信'); return Promise.resolve(0); }
      const list = this._held(ids);
      if (!list.length) return Promise.resolve(0);
      list.forEach(m => { m.queued = true; });
      this._lock();
      this._chain = (this._chain || Promise.resolve()).catch(() => {}).then(() => this._deliverNow(list, opts || {}));
      return this._chain;
    }
    get heldCount() { return this._data ? this._data.filter(m => m.hold && !m.queued).length : 0; }
    _held(ids) {
      const arr = Array.isArray(ids) ? ids.map(String) : String(ids == null ? '' : ids).split(/[\s,]+/).filter(Boolean);
      if (!arr.length) return this._data.filter(m => m.hold && !m.queued).slice(0, 1);
      const out = [];
      arr.map(s => s.replace(/^#/, '').trim()).forEach(id => {
        const m = this._data.find(x => x.id === id);
        if (!m) { console.warn(`[ui-inbox] 找不到 id 為「${id}」的 inbox-item`); return; }
        if (!m.hold) { console.warn(`[ui-inbox] 「${id}」沒有 hold，不是待命的項目`); return; }
        if (!m.queued && !out.includes(m)) out.push(m);
      });
      return out;
    }
    async _deliverNow(list, opts) {
      if (this._playP) await this._playP;
      const o = this._o;
      let lastRow = null, lastIdx = -1;
      for (let k = 0; k < list.length; k++) {
        const m = list[k], i = this._data.indexOf(m);
        this._ring();
        await wait(200);
        lastRow = this._arrive(m, i); lastIdx = i;
        this.dispatchEvent(new CustomEvent('ui-inbox:arrive', { bubbles: true, detail: { index: k, id: m.id, from: m.from, subject: m.subject, delivered: true } }));
        if (k < list.length - 1) await wait(o.interval - 200);
      }
      if (opts.open && lastRow) {
        await wait(900);
        await this._press(lastRow);
        this._openMail(lastIdx);
        await wait(588);
      } else {
        await wait(600);
      }
      this.dispatchEvent(new CustomEvent('ui-inbox:delivered', { bubbles: true, detail: { ids: list.map(m => m.id), button: opts.button || null } }));
      return list.length;
    }

    /* ── 寄信：把一封信的內文整段搬到頁面上的目標，收件匣畫面不動 ──
       id 省略時寄出下一封有 send-to、還沒寄過的信；opts.to 可以改寫目標，opts.mode 為 replace 或 append。
       ui-btn 的 inbox-send 與 link-when 的 do="send" 都呼叫這裡。回傳寄出的封數（0 或 1） */
    send(id, opts) {
      if (!this._o) { console.warn('[ui-inbox] 尚未建立完成，無法寄信'); return 0; }
      opts = opts || {};
      let m;
      if (id == null || String(id).trim() === '') {
        m = this._data.find(x => x.sendTo && !x.sent && !x.queued);
        if (!m) { console.warn('[ui-inbox] 沒有可以寄出的信（需要 send-to，且還沒寄過）'); return 0; }
      } else {
        const key = String(id).replace(/^#/, '').trim();
        m = this._data.find(x => x.id === key);
        if (!m) { console.warn(`[ui-inbox] 找不到 id 為「${key}」的 inbox-item`); return 0; }
      }
      if (m.sent) { console.warn(`[ui-inbox] 「${m.id}」已經寄出過了`); return 0; }
      if (m.hold && m.queued) { console.warn(`[ui-inbox] 「${m.id}」已經送進清單，不能再寄`); return 0; }
      const to = String(opts.to || m.sendTo || '').replace(/^#/, '').trim();
      if (!to) { console.warn(`[ui-inbox] 「${m.id || m.subject}」沒有寫 send-to`); return 0; }
      const mode = String(opts.mode || m.sendMode).toLowerCase() === 'append' ? 'append' : 'replace';
      const found = this._findTarget(to);
      if (!found) { console.warn(`[ui-inbox] 找不到寄信目標「${to}」（頁面上與 template 裡都沒有）`); return 0; }
      const nodes = [...m.body.childNodes];
      if (!nodes.length || m.empty) { console.warn(`[ui-inbox] 「${m.id || m.subject}」沒有內文可以寄`); return 0; }

      /* 內文包進 .ib-sent，帶著收件匣的配色變數，附件在外面也維持原樣 */
      const pack = document.createElement('div'); pack.className = 'ib-sent';
      ['accent', 'text', 'strong', 'dim', 'line2', 'sel'].forEach(k => pack.style.setProperty('--ib-' + k, this.style.getPropertyValue('--ib-' + k)));
      pack.append(...nodes);
      const kind = found.el.localName === 'card-item' ? 'card' : 'element';
      if (kind === 'card') this._toCard(found.el, pack, mode, found.inTemplate);
      else { if (mode === 'replace') found.el.replaceChildren(); found.el.append(pack); }

      /* 閱讀窗格留一行說明；hold 的信寄出後不能再送進清單 */
      m.body.innerHTML = `<span class="ib-empty">${esc(this._o.sentText)}</span>`;
      m.sent = true; if (m.hold) m.queued = true;
      /* 側欄看得見時，寄件備份資料夾改成粗體（沒有動畫） */
      if (this.sentFolder) this.sentFolder.classList.add('ib-fsent');
      this._lock();
      this.dispatchEvent(new CustomEvent('ui-inbox:send', {
        bubbles: true, detail: { id: m.id, to, kind, mode, inTemplate: found.inTemplate, from: m.from, subject: m.subject, button: opts.button || null }
      }));
      return 1;
    }
    /* 還可以寄出的封數（唯讀） */
    get sendCount() { return this._data ? this._data.filter(m => m.sendTo && !m.sent && !m.queued).length : 0; }

    /* 先找頁面上的元素（自製元件的子標籤也找得到），找不到再找 <template> 的內容，包含 template 裡的 template */
    _findTarget(id) {
      const el = document.getElementById(id);
      if (el) return { el, inTemplate: false };
      const look = root => {
        for (const t of root.querySelectorAll('template')) {
          const c = t.content, hit = c.getElementById ? c.getElementById(id) : c.querySelector('#' + CSS.escape(id));
          if (hit) return hit;
          const deep = look(c); if (deep) return deep;
        }
        return null;
      };
      const hit = look(document);
      return hit ? { el: hit, inTemplate: true } : null;
    }

    /* 放進 <card-item>：ui-cards 建好的卡片放進 .uic-body；還沒建好（或在 template 裡）就放在卡片裡，等 ui-cards 建立時整理進內文 */
    _toCard(c, pack, mode, inTemplate) {
      const main = c.querySelector(':scope > .uic-main');
      if (!main) {
        if (mode === 'replace') [...c.childNodes].forEach(n => { if (!(n.nodeType === 1 && /^card-(detail|back)$/.test(n.localName))) n.remove(); });
        c.append(pack);
        return;
      }
      let body = main.querySelector(':scope > .uic-body');
      if (!body) { body = document.createElement('div'); body.className = 'uic-body'; main.append(body); }
      if (mode === 'replace') body.replaceChildren();
      body.append(pack);
      if (inTemplate) return;
      /* 翻到背面時先翻回正面，外框閃一下強調色 */
      const box = c.closest('ui-cards');
      if (c.hasAttribute('data-flipped') && box && typeof box.flip === 'function') box.flip(c, false);
      const ac = this._o.accent;
      if (c.animate) c.animate([{ boxShadow: `0 0 0 0 ${ac}` }, { boxShadow: `0 0 0 3px ${ac}`, offset: 0.3 }, { boxShadow: `0 0 0 0 ${ac}` }], { duration: 988, easing: 'ease-out' });
    }

    /* 用外部送過信或點過有 key 的附件後，動作已經影響到收件匣外面，不能再重來 */
    _lock() {
      if (this._locked) return;
      this._locked = true;
      if (this.hintEl.classList.contains('ib-replay')) this.hintEl.className = 'ib-hint off';
    }
    get locked() { return !!this._locked; }

    reset() {
      if (!this._o) return false;
      if (this._locked) { console.warn('[ui-inbox] 已經用外部送過信、寄過信或點過附件，收件匣不能重來'); return false; }
      this._runId++; clearTimeout(this._toastT); this.toastEl.classList.remove('on');
      this.cursor.classList.remove('on');
      if (window.UiBtn && typeof window.UiBtn.reset === 'function') window.UiBtn.reset(this);
      this._undoTargets();
      this._closeMail();
      this.read.querySelectorAll('.ib-page.on').forEach(p => p.classList.remove('on'));
      this._list();
      this._idle();
      this.dispatchEvent(new CustomEvent('ui-inbox:reset', { bubbles: true }));
      return true;
    }
    get done() { return this.state === 'done'; }

    /* ── 播放完結後：顯示、刪除指定元素。寫 id 可省略 #，也可以寫完整選擇器（如 .tip） ── */
    _targets(list) {
      return String(list || '').split(',').map(s => s.trim()).filter(Boolean).flatMap(s => {
        const sel = /^[#.\[]/.test(s) || /[\s>:~+]/.test(s) ? s : '#' + s;
        try {
          const found = [...document.querySelectorAll(sel)];
          if (!found.length) console.warn(`[ui-inbox] 找不到「${s}」`);
          return found;
        } catch (e) { console.warn(`[ui-inbox] 無效的選擇器「${s}」`); return []; }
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
    /* reset() 時還原：顯示過的再藏起來，刪除過的放回原位 */
    _undoTargets() {
      const d = this._done || { shown: [], removed: [] };
      d.shown.forEach(x => { uivRestore(x.el, x.vis); });
      d.removed.slice().reverse().forEach(x => { x.parent.insertBefore(x.el, x.next && x.next.parentNode === x.parent ? x.next : null); });
      this._done = { shown: [], removed: [] };
    }
  }

  customElements.define('inbox-item', class extends HTMLElement {});
  customElements.define('inbox-folder', class extends HTMLElement {});
  customElements.define('inbox-attach', class extends HTMLElement {});
  customElements.define('ui-inbox', UiInbox);
  window.UiInbox = { colors: PALETTE };

  /* 支援 <link-when event="done">：把完成事件登記到 link-when 的對照表。link-when.js 先載入或後載入都可以 */
  const reg = () => { const L = window.LinkWhen; if (L && L.doneEvents && !L.doneEvents['ui-inbox']) L.doneEvents['ui-inbox'] = 'ui-inbox:done'; };
  reg(); customElements.whenDefined('link-when').then(reg);
})();
