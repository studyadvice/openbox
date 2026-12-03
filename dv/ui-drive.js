/* ui-drive.js：雲端硬碟。
   左側是新增按鈕、導覽與資料夾樹，中間是麵包屑與檔案清單（清單或格狀檢視），點檔案在右側預覽窗格顯示內容。
   檔案與資料夾用巢狀標籤描述；檔案標籤之間的內容就是預覽內容，可以放任何 HTML 與其他元件（載入時只搬一次，切換不會中斷）。
   播放時依 <dv-do> 腳本開資料夾、選檔案、預覽、上傳、加星號；沒寫腳本時，new 的檔案依序上傳。
   hold 的檔案先待命，由 upload() 或 link-when（do="upload"）上傳。theme 一次套用整組主題，每一項都能再用屬性覆寫。
   語意標籤：<ui-drive> <dv-folder> <dv-file> <dv-do>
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

  if (customElements.get('ui-drive')) return;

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

  /* 檔案類型：type 屬性優先，沒寫時看副檔名 */
  const TYPES = {
    doc:   { label: 'DOC', c: 'blue',    ext: ['doc', 'docx', 'odt', 'rtf'] },
    sheet: { label: 'XLS', c: 'green',   ext: ['xls', 'xlsx', 'csv', 'ods'] },
    slide: { label: 'PPT', c: 'playful', ext: ['ppt', 'pptx', 'key', 'odp'] },
    pdf:   { label: 'PDF', c: 'red',     ext: ['pdf'] },
    image: { label: 'IMG', c: 'pink',    ext: ['png', 'jpg', 'jpeg', 'gif', 'svg', 'webp'] },
    audio: { label: 'AUD', c: 'violet',  ext: ['mp3', 'wav', 'm4a', 'ogg'] },
    video: { label: 'VID', c: 'urgent',  ext: ['mp4', 'mov', 'webm'] },
    zip:   { label: 'ZIP', c: 'yellow',  ext: ['zip', 'rar', '7z'] },
    text:  { label: 'TXT', c: 'calm',    ext: ['txt', 'md'] },
    link:  { label: 'URL', c: 'key',     ext: ['url', 'link'] },
    file:  { label: 'FILE', c: 'gray',   ext: [] }
  };
  const typeOf = (t, name) => {
    t = String(t || '').trim().toLowerCase(); if (TYPES[t]) return t;
    const ext = (String(name).match(/\.([a-z0-9]+)$/i) || [])[1];
    if (ext) for (const k in TYPES) if (TYPES[k].ext.includes(ext.toLowerCase())) return k;
    return 'file';
  };

  const sv = (body, w = 18) => `<svg class="dv-svg" viewBox="0 0 20 20" width="${w}" height="${w}" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round">${body}</svg>`;
  const I = {
    cloud: sv('<path d="M6 16H15A3.5 3.5 0 0 0 15 9A5 5 0 0 0 5.5 8.5A3.5 3.5 0 0 0 6 16Z"/>'),
    cap: sv('<path d="M1 8L10 3L19 8L10 13Z M5 10V15C7 17 13 17 15 15V10"/>'),
    briefcase: sv('<path d="M3 7H17V17H3Z M7 7V5A1.5 1.5 0 0 1 8.5 3.5H11.5A1.5 1.5 0 0 1 13 5V7 M3 11.5H17"/>'),
    palette: sv('<path d="M10 2.5A7.5 7.5 0 0 0 10 17.5C11.5 17.5 11.5 15.5 11 15C10 13.5 11 12 12.5 12H15A2.5 2.5 0 0 0 17.5 9.5C17.5 5.5 13.5 2.5 10 2.5Z"/><circle cx="6.5" cy="9" r="1"/><circle cx="9" cy="6" r="1"/><circle cx="13" cy="6.5" r="1"/>'),
    box: sv('<path d="M2.5 6L10 2.5L17.5 6V13.5L10 17.5L2.5 13.5Z M2.5 6L10 9.5L17.5 6 M10 9.5V17.5"/>'),
    plus: sv('<path d="M10 3V17 M3 10H17"/>'),
    search: sv('<circle cx="9" cy="9" r="6"/><path d="M13.5 13.5L18 18"/>', 16),
    home: sv('<path d="M3 9L10 3L17 9V17H3Z"/>', 17),
    users: sv('<circle cx="7.5" cy="7" r="3"/><path d="M2 17C2 13 13 13 13 17 M13 5A3 3 0 0 1 13 10.5 M15 13.5C16.5 13.5 18 15 18 17"/>', 17),
    clock: sv('<circle cx="10" cy="10" r="7.5"/><path d="M10 5.5V10L13 12"/>', 17),
    star: sv('<polygon points="10,2 12.5,7.5 18,8 13.9,12 15,17.5 10,15 5,17.5 6.1,12 2,8 7.5,7.5"/>', 17),
    trash: sv('<path d="M5 6H15L13.8 17H6.2Z M3 6H17 M7.5 6V3H12.5V6"/>', 17),
    caret: sv('<path d="M7.5 5L12.5 10L7.5 15"/>', 13),
    listv: sv('<path d="M3 5H17 M3 10H17 M3 15H17"/>', 16),
    gridv: sv('<rect x="3" y="3" width="5.5" height="5.5" rx="1"/><rect x="11.5" y="3" width="5.5" height="5.5" rx="1"/><rect x="3" y="11.5" width="5.5" height="5.5" rx="1"/><rect x="11.5" y="11.5" width="5.5" height="5.5" rx="1"/>', 16),
    check: sv('<path d="M5 10.5L8.5 15L15.5 6"/>', 16),
    up: sv('<path d="M10 16V3.5 M5 8.5L10 3.5L15 8.5"/>', 16)
  };
  const starFill = '<svg class="dv-svg" viewBox="0 0 20 20" width="15" height="15"><polygon points="10,2 12.5,7.5 18,8 13.9,12 15,17.5 10,15 5,17.5 6.1,12 2,8 7.5,7.5" fill="currentColor"/></svg>';
  const folderSVG = (c, w = 22) => `<svg class="dv-svg" viewBox="0 0 20 20" width="${w}" height="${w}"><path d="M2 5.5A1.5 1.5 0 0 1 3.5 3.5H8L9.5 6H16.5A1.5 1.5 0 0 1 18 7.5V15A1.5 1.5 0 0 1 16.5 16.5H3.5A1.5 1.5 0 0 1 2 15Z" fill="${c}"/></svg>`;
  const hasBI = () => [...document.querySelectorAll('link[rel="stylesheet"]')].some(l => /bootstrap-icons/i.test(l.href || ''));
  const iconHTML = (name, label, bi) => {
    const n = String(name || '').trim();
    if (I[n]) return I[n];
    if (/^bi-[a-z0-9-]+$/i.test(n) && bi) return `<i class="bi ${esc(n)} dv-bi"></i>`;
    return `<span class="dv-ichar">${esc(first(label || n || '?'))}</span>`;
  };

  const THEMES = {
    default: { accent: 'key',    accent2: 'violet',  icon: 'cloud',     app: '雲端硬碟',      lang: 'zh' },
    school:  { accent: 'brave', accent2: 'quiet',   icon: 'cap',       app: 'Class Drive',   lang: 'en' },
    office:  { accent: 'blue',   accent2: 'salmon',  icon: 'briefcase', app: 'Team Files',    lang: 'en' },
    studio:  { accent: 'pink',   accent2: 'dreamy',  icon: 'palette',   app: 'Studio Assets', lang: 'en' },
    archive: { accent: 'yellow', accent2: 'playful', icon: 'box',       app: 'Archive',       lang: 'en' }
  };
  const LABELS = {
    zh: { nav: '我的雲端硬碟|與我共用|最近|已加星號|垃圾桶', newL: '新增', search: '搜尋檔案', name: '名稱', owner: '擁有者', modified: '修改日期', size: '大小', storage: '儲存空間', used: '已使用 {used}，共 {total}', uploading: '正在上傳 {n} 個項目', uploaded: '上傳完成', close: '關閉', empty: '這個資料夾是空的', me: '我', folders: '資料夾', files: '檔案', preview: '沒有可以預覽的內容' },
    en: { nav: 'My Drive|Shared with me|Recent|Starred|Trash', newL: 'New', search: 'Search files', name: 'Name', owner: 'Owner', modified: 'Modified', size: 'Size', storage: 'Storage', used: '{used} of {total} used', uploading: 'Uploading {n} item(s)', uploaded: 'Upload complete', close: 'Close', empty: 'This folder is empty', me: 'me', folders: 'Folders', files: 'Files', preview: 'No preview available' }
  };
  const NAV_ICONS = ['home', 'users', 'clock', 'star', 'trash'];

  const STYLE = `
ui-drive{display:block;position:relative;max-width:100%;}
ui-drive > dv-folder,ui-drive > dv-file,ui-drive > dv-do,ui-drive dv-folder,ui-drive dv-file{display:none;}
ui-drive [class^="dv-"],ui-drive [class*=" dv-"]{box-sizing:border-box;}
ui-drive .dv-svg{display:block;flex:none;}
ui-drive .dv-bi{font-size:1rem;line-height:1;display:block;}
ui-drive .dv-ichar{display:inline-flex;align-items:center;justify-content:center;font-weight:800;line-height:1;}
ui-drive .dv-frame{position:relative;overflow:hidden;border-radius:12px;width:100%;}
ui-drive .dv-stage{position:absolute;left:0;top:0;transform-origin:0 0;background:var(--dv-bg);color:var(--dv-text);overflow:hidden;line-height:1.5;user-select:none;-webkit-user-select:none;text-align:left;display:flex;flex-direction:column;}
ui-drive .dv-stage.dv-click{cursor:pointer;}
ui-drive .dv-top{height:58px;flex:none;display:flex;align-items:center;gap:18px;padding:0 22px;}
ui-drive .dv-logo{display:flex;align-items:center;gap:10px;font-weight:800;font-size:1.1rem;color:var(--dv-strong);white-space:nowrap;width:calc(var(--dv-sw) - 18px);flex:none;}
ui-drive .dv-logo i{width:32px;height:32px;border-radius:9px;background:var(--dv-accent);color:var(--dv-on);display:flex;align-items:center;justify-content:center;font-style:normal;}
ui-drive .dv-search{flex:1;max-width:620px;height:38px;border-radius:19px;background:var(--dv-panel);color:var(--dv-dim);display:flex;align-items:center;gap:10px;padding:0 18px;font-size:0.9rem;}
ui-drive .dv-me{margin-left:auto;width:36px;height:36px;border-radius:50%;background:var(--dv-accent2);color:var(--dv-on);display:flex;align-items:center;justify-content:center;font-weight:800;flex:none;}
ui-drive .dv-body{flex:1;min-height:0;display:flex;gap:16px;padding:0 20px 18px 0;}
ui-drive .dv-side{width:var(--dv-sw);flex:none;display:flex;flex-direction:column;min-height:0;padding:0 0 0 16px;}
ui-drive .dv-new{display:inline-flex;align-items:center;gap:10px;height:50px;padding:0 22px;margin:0 0 12px 6px;border-radius:15px;background:var(--dv-panel);border:1px solid var(--dv-line2);font-weight:800;color:var(--dv-strong);align-self:flex-start;}
ui-drive .dv-new .dv-svg{color:var(--dv-accent);}
ui-drive .dv-nav{display:flex;align-items:center;gap:12px;height:36px;padding:0 15px 0 16px;border-radius:18px;font-size:0.88rem;color:var(--dv-text);white-space:nowrap;}
ui-drive .dv-nav.on{background:var(--dv-sel);color:var(--dv-strong);font-weight:700;}
ui-drive .dv-tree{flex:1;min-height:0;overflow:auto;margin:6px 0 0 0;padding:6px 0 0 0;border-top:1px solid var(--dv-line);}
ui-drive .dv-tn{display:flex;align-items:center;gap:6px;height:30px;padding:0 10px 0 calc(var(--d) * 16px + 6px);border-radius:15px;font-size:0.85rem;white-space:nowrap;}
ui-drive .dv-live .dv-tn{cursor:pointer;}
ui-drive .dv-live .dv-tn:hover{background:var(--dv-card);}
ui-drive .dv-tn.on{background:var(--dv-sel);color:var(--dv-strong);font-weight:700;}
ui-drive .dv-tn .dv-car{width:16px;color:var(--dv-dim);transition:transform .2s;}
ui-drive .dv-tn .dv-car.open{transform:rotate(90deg);}
ui-drive .dv-tn .dv-car.none{visibility:hidden;}
ui-drive .dv-tn span{overflow:hidden;text-overflow:ellipsis;}
ui-drive .dv-store{padding:12px 10px 0 10px;font-size:0.78rem;color:var(--dv-dim);}
ui-drive .dv-meter{height:5px;border-radius:3px;background:var(--dv-line2);margin:6px 0;overflow:hidden;}
ui-drive .dv-meter i{display:block;height:100%;background:var(--dv-accent);border-radius:3px;}
ui-drive .dv-main{flex:1;min-width:0;position:relative;background:var(--dv-panel);border-radius:16px;overflow:hidden;display:flex;flex-direction:column;}
ui-drive .dv-mh{display:flex;align-items:center;gap:12px;padding:15px 20px 10px 20px;flex:none;}
ui-drive .dv-crumbs{flex:1;min-width:0;display:flex;align-items:center;gap:6px;font-size:1.15rem;color:var(--dv-dim);white-space:nowrap;overflow:hidden;}
ui-drive .dv-crumbs span{padding:2px 8px;border-radius:12px;}
ui-drive .dv-live .dv-crumbs span{cursor:pointer;}
ui-drive .dv-live .dv-crumbs span:hover{background:var(--dv-card);}
ui-drive .dv-crumbs span:last-child{color:var(--dv-strong);font-weight:800;}
ui-drive .dv-views{display:flex;border:1px solid var(--dv-line2);border-radius:17px;overflow:hidden;flex:none;}
ui-drive .dv-views span{width:38px;height:30px;display:flex;align-items:center;justify-content:center;color:var(--dv-dim);}
ui-drive .dv-live .dv-views span{cursor:pointer;}
ui-drive .dv-views span.on{background:var(--dv-sel);color:var(--dv-accent);}
ui-drive .dv-list{flex:1;min-height:0;overflow:auto;padding:0 12px 16px 12px;position:relative;}
ui-drive .dv-th{display:flex;align-items:center;gap:12px;height:38px;padding:0 10px;border-bottom:1px solid var(--dv-line);font-size:0.8rem;font-weight:700;color:var(--dv-dim);}
ui-drive .dv-row{display:flex;align-items:center;gap:12px;height:var(--dv-rh);padding:0 10px;border-bottom:1px solid var(--dv-line);font-size:0.88rem;border-radius:8px;}
ui-drive .dv-live .dv-row,ui-drive .dv-live .dv-card{cursor:pointer;}
ui-drive .dv-live .dv-row:hover{background:var(--dv-card);}
ui-drive .dv-row.on,ui-drive .dv-card.on{background:var(--dv-sel);}
ui-drive .dv-cn{flex:1;min-width:0;display:flex;align-items:center;gap:12px;color:var(--dv-strong);}
ui-drive .dv-cn b{font-weight:600;overflow:hidden;text-overflow:ellipsis;white-space:nowrap;}
ui-drive .dv-cn .dv-st{color:${PALETTE.yellow};}
ui-drive .dv-co{width:var(--dv-ow);flex:none;color:var(--dv-dim);white-space:nowrap;overflow:hidden;text-overflow:ellipsis;}
ui-drive .dv-cm{width:120px;flex:none;color:var(--dv-dim);white-space:nowrap;}
ui-drive .dv-cs{width:80px;flex:none;color:var(--dv-dim);text-align:right;white-space:nowrap;}
ui-drive .dv-ft{width:30px;height:36px;border-radius:5px;flex:none;position:relative;display:flex;align-items:flex-end;justify-content:center;padding:0 0 5px 0;font-size:0.52rem;font-weight:800;letter-spacing:0.5px;color:var(--dv-on);background:var(--c);}
ui-drive .dv-ft::after{content:"";position:absolute;right:0;top:0;width:9px;height:9px;background:var(--dv-fold);border-radius:0 5px 0 3px;}
ui-drive .dv-sec{font-size:0.78rem;font-weight:800;color:var(--dv-dim);letter-spacing:1px;margin:16px 6px 10px 6px;}
ui-drive .dv-grid{display:grid;grid-template-columns:repeat(auto-fill,minmax(var(--dv-cw),1fr));gap:16px;}
ui-drive .dv-card{border-radius:12px;background:var(--dv-card);border:1px solid var(--dv-line);overflow:hidden;}
ui-drive .dv-card .dv-thumb{height:96px;display:flex;align-items:center;justify-content:center;background:var(--tb);}
ui-drive .dv-card .dv-thumb .dv-ft{transform:scale(1.5);}
ui-drive .dv-card .dv-cap{display:flex;align-items:center;gap:8px;padding:9px 12px;font-size:0.85rem;color:var(--dv-strong);}
ui-drive .dv-card .dv-cap b{flex:1;min-width:0;font-weight:600;white-space:nowrap;overflow:hidden;text-overflow:ellipsis;}
ui-drive .dv-card.dv-fold{display:flex;align-items:center;gap:12px;padding:10px 15px;}
ui-drive .dv-card.dv-fold b{flex:1;min-width:0;font-weight:600;white-space:nowrap;overflow:hidden;text-overflow:ellipsis;color:var(--dv-strong);font-size:0.88rem;}
ui-drive .dv-emptyf{padding:60px 0;text-align:center;color:var(--dv-dim);}
ui-drive .dv-prev{position:absolute;top:0;right:0;bottom:0;width:var(--dv-pw);background:var(--dv-panel);border-left:3px solid var(--dv-bg);z-index:5;transform:translateX(102%);transition:transform .52s cubic-bezier(.2,.8,.3,1);}
ui-drive .dv-prev.on{transform:none;}
ui-drive .dv-page{position:absolute;left:0;top:0;right:0;bottom:0;overflow:auto;display:none;cursor:auto;}
ui-drive .dv-page.on{display:block;}
ui-drive .dv-ph{display:flex;align-items:center;gap:12px;padding:16px 18px;border-bottom:1px solid var(--dv-line);position:sticky;top:0;background:var(--dv-panel);z-index:1;}
ui-drive .dv-ph b{flex:1;min-width:0;color:var(--dv-strong);font-size:1rem;overflow:hidden;text-overflow:ellipsis;white-space:nowrap;}
ui-drive .dv-px{height:28px;padding:0 12px;border-radius:15px;border:1px solid var(--dv-line2);color:var(--dv-dim);font-size:0.78rem;display:flex;align-items:center;cursor:pointer;flex:none;}
ui-drive .dv-pm{display:flex;gap:18px;padding:10px 18px;font-size:0.78rem;color:var(--dv-dim);border-bottom:1px solid var(--dv-line);}
ui-drive .dv-pm b{color:var(--dv-text);font-weight:700;}
ui-drive .dv-pb{padding:18px;font-size:0.92rem;line-height:1.75;user-select:text;-webkit-user-select:text;}
ui-drive .dv-pb p{margin:0 0 10px 0;}
ui-drive .dv-pe{display:flex;flex-direction:column;align-items:center;gap:16px;padding:60px 0;color:var(--dv-dim);}
ui-drive .dv-pe .dv-ft{transform:scale(2);margin:16px 0;}
ui-drive .dv-up{position:absolute;right:22px;bottom:22px;width:330px;border-radius:12px;background:var(--dv-panel);border:1px solid var(--dv-line2);z-index:8;overflow:hidden;transform:translateY(160%);transition:transform .388s cubic-bezier(.2,.8,.3,1.1);}
ui-drive .dv-up.on{transform:none;}
ui-drive .dv-uh{display:flex;align-items:center;gap:10px;padding:12px 16px;background:var(--dv-card);font-weight:800;font-size:0.88rem;color:var(--dv-strong);}
ui-drive .dv-uh .dv-svg{color:var(--dv-accent);}
ui-drive .dv-ui{display:flex;align-items:center;gap:12px;padding:10px 16px;font-size:0.85rem;}
ui-drive .dv-ui span{flex:1;min-width:0;white-space:nowrap;overflow:hidden;text-overflow:ellipsis;}
ui-drive .dv-ui .dv-ok{color:${PALETTE.green};display:none;}
ui-drive .dv-ui.done .dv-ok{display:block;}
ui-drive .dv-bar{height:3px;background:var(--dv-line);}
ui-drive .dv-bar i{display:block;height:100%;width:0;background:var(--dv-accent);}
ui-drive .dv-ripple{position:absolute;width:36px;height:36px;margin:-18px 0 0 -18px;border-radius:50%;border:3px solid var(--dv-accent);pointer-events:none;z-index:9;}
ui-drive .dv-hint{position:absolute;left:50%;bottom:18px;transform:translateX(-50%);padding:6px 20px;border-radius:19px;background:var(--dv-bg);border:1px solid var(--dv-accent);color:var(--dv-accent);font-size:0.9rem;letter-spacing:2px;white-space:nowrap;pointer-events:none;z-index:9;animation:dvHint 1.6s ease-in-out infinite;}
ui-drive .dv-hint.off{display:none;}
ui-drive .dv-hint.dv-replay{pointer-events:auto;cursor:pointer;}
@keyframes dvHint{0%,100%{transform:translate(-50%,0);}50%{transform:translate(-50%,-5px);}}
`;
  const st = document.createElement('style'); st.id = 'ui-drive-style'; st.textContent = STYLE; document.head.appendChild(st);

  class UiDrive extends HTMLElement {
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
        console.warn(`[ui-drive] ${n} 只接受 ${list.join('、')}，已改用 ${d}：${v}`);
        return d;
      };
      const themeName = pick('theme', Object.keys(THEMES), 'default'), th = THEMES[themeName];
      const lang = pick('ui-lang', ['zh', 'en'], th.lang), L = LABELS[lang];
      const canvas = Math.round(clamp(num(a('canvas-width'), 1200), 820, 1600));
      return {
        theme: themeName, lang, L, canvas, height: Math.round(clamp(num(a('canvas-height'), 680), 500, 900)), width: clamp(num(a('width'), canvas), 520, 1600),
        view: pick('view', ['list', 'grid'], 'list'), start: a('start', ''),
        trigger: a('trigger', 'click'), delay: num(a('delay'), 300), interval: Math.max(300, num(a('interval'), 1100)),
        replay: on(this, 'replay'), hint: a('hint', '點擊開始'), replayHint: a('replay-hint', '再播一次'),
        app: a('app-name', th.app), icon: a('app-icon', th.icon), user: a('user', 'A'),
        nav: String(a('nav', L.nav)).split('|').map(s => s.trim()).filter(Boolean),
        newLabel: a('new-label', L.newL), searchLabel: a('search-label', L.search),
        storageUsed: a('storage-used', ''), storageTotal: a('storage-total', ''), storageLabel: a('storage-label', L.storage),
        hideTop: on(this, 'hide-top'), hideSide: on(this, 'hide-side'), hideTree: on(this, 'hide-tree'),
        showOwner: this.getAttribute('show-owner') !== 'false', showModified: this.getAttribute('show-modified') !== 'false', showSize: this.getAttribute('show-size') !== 'false',
        sideWidth: Math.round(clamp(num(a('side-width'), 260), 200, 520)), previewWidth: Math.round(clamp(num(a('preview-width'), 500), 300, 900)),
        rowHeight: Math.round(clamp(num(a('row-height'), 50), 36, 80)), cardWidth: Math.round(clamp(num(a('card-width'), 180), 130, 320)),
        accent: color(a('accent', th.accent)), accent2: color(a('accent2', th.accent2)),
        bg: color(a('bg', 'base')), panel: color(a('panel', 'bg-alternative')), text: color(a('text-color', 'shell')),
        reveal: a('reveal-targets', ''), remove: a('remove-targets', '')
      };
    }

    _build() {
      if (this._built) return; this._built = true;
      const o = this._o = this._opt();
      this._bi = hasBI(); this._runId = 0; this._done = { shown: [], removed: [] }; this._locked = false;
      this.style.width = o.width + 'px';
      const v = {
        bg: o.bg, panel: o.panel, text: o.text, accent: o.accent, accent2: o.accent2, on: o.bg,
        strong: mix(o.text, '#FFFFFF', 0.62), dim: mix(o.text, o.panel, 0.62), line: mix(o.text, o.panel, 0.1), line2: mix(o.text, o.panel, 0.28),
        card: mix(o.text, o.panel, 0.06), sel: mix(o.accent, o.panel, 0.2), fold: o.panel,
        sw: o.sideWidth + 'px', pw: o.previewWidth + 'px', rh: o.rowHeight + 'px', cw: o.cardWidth + 'px', ow: '130px'
      };
      Object.keys(v).forEach(k => this.style.setProperty('--dv-' + k, v[k]));
      this._read();
      const frame = this.frame = document.createElement('div'); frame.className = 'dv-frame';
      const stage = this.stage = document.createElement('div'); stage.className = 'dv-stage';
      stage.style.width = o.canvas + 'px'; stage.style.height = o.height + 'px';
      frame.append(stage); this.append(frame);
      this._shell();
      this._pages();
      this._view = o.view;
      this._initState();
      stage.addEventListener('click', e => this._click(e));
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

    /* 讀取巢狀的資料夾與檔案，以及播放腳本 */
    _read() {
      const o = this._o;
      this.nodes = [];
      const walk = (el, parent, depth) => {
        [...el.children].forEach(c => {
          if (c.localName !== 'dv-folder' && c.localName !== 'dv-file') return;
          const isF = c.localName === 'dv-folder', name = c.getAttribute('name') || (isF ? 'Folder' : 'Untitled');
          const t = isF ? 'folder' : typeOf(c.getAttribute('type'), name);
          const n = {
            k: this.nodes.length, el: c, folder: isF, name, id: c.id || '', parent, depth, children: [], type: t,
            size: c.getAttribute('size') || '', modified: c.getAttribute('modified') || '', owner: c.getAttribute('owner') || o.L.me,
            star: on(c, 'star'), star0: on(c, 'star'), open0: on(c, 'open'), hold: !isF && on(c, 'hold'), isNew: !isF && on(c, 'new') && !on(c, 'hold'),
            c: color(c.getAttribute('color')) || (isF ? o.accent : color(TYPES[t].c)), icon: c.getAttribute('icon') || '', shown: true
          };
          this.nodes.push(n); parent.children.push(n);
          if (isF) walk(c, n, depth + 1);
        });
      };
      this.root = { k: -1, folder: true, name: o.nav[0] || 'Drive', children: [], depth: -1, parent: null, root: true };
      walk(this, this.root, 0);
      this.steps = [...this.querySelectorAll(':scope > dv-do')].map(d => {
        const x = {}; ['open', 'select', 'preview', 'close', 'upload', 'star', 'view', 'wait'].forEach(k => { if (d.hasAttribute(k)) x[k] = d.getAttribute(k); });
        return x;
      });
      if (!this.steps.length) {
        this.nodes.filter(n => n.isNew).forEach(n => this.steps.push({ upload: n.id ? '#' + n.id : n }));
      }
    }
    /* 依路徑（名稱/名稱）或 #id 找節點；相對於目前資料夾找不到時，從根目錄找 */
    _find(ref, from) {
      if (ref && typeof ref === 'object') return ref;
      const s = String(ref || '').trim(); if (!s) return null;
      if (s.startsWith('#')) return this.nodes.find(n => n.id === s.slice(1)) || null;
      const go = (base, path) => path.split('/').map(p => p.trim()).filter(Boolean).reduce((cur, p) => cur && cur.children.find(c => c.name === p) || null, base);
      return go(from || this.cur || this.root, s) || go(this.root, s) || this.nodes.find(n => n.name === s) || null;
    }
    _path(n) { const p = []; for (let x = n; x; x = x.parent) p.unshift(x); return p; }

    _shell() {
      const o = this._o, L = o.L;
      const used = num(o.storageUsed, NaN), total = num(o.storageTotal, NaN);
      const ratio = Number.isFinite(used) && Number.isFinite(total) && total > 0 ? clamp(used / total, 0, 1) : null;
      this.stage.innerHTML = `${o.hideTop ? '' : `<div class="dv-top"><div class="dv-logo"><i>${iconHTML(o.icon, o.app, this._bi)}</i><span>${esc(o.app)}</span></div><div class="dv-search">${I.search}<span>${esc(o.searchLabel)}</span></div>${o.user ? `<div class="dv-me">${esc(first(o.user))}</div>` : ''}</div>`}
<div class="dv-body"${o.hideTop ? ' style="padding-top:18px"' : ''}>
  ${o.hideSide ? '<div style="width:2px"></div>' : `<div class="dv-side"><div class="dv-new">${I.plus}<span>${esc(o.newLabel)}</span></div>
    ${o.nav.map((t, k) => `<div class="dv-nav${k === 0 ? ' on' : ''}">${I[NAV_ICONS[k]] || I.home}<span>${esc(t)}</span></div>`).join('')}
    ${o.hideTree ? '<div style="flex:1"></div>' : '<div class="dv-tree"></div>'}
    ${ratio !== null ? `<div class="dv-store"><div>${esc(o.storageLabel)}</div><div class="dv-meter"><i style="width:${(ratio * 100).toFixed(1)}%"></i></div><div>${esc(L.used.replace('{used}', o.storageUsed).replace('{total}', o.storageTotal))}</div></div>` : ''}</div>`}
  <div class="dv-main">
    <div class="dv-mh"><div class="dv-crumbs"></div><div class="dv-views"><span data-view="list">${I.listv}</span><span data-view="grid">${I.gridv}</span></div></div>
    <div class="dv-list"></div>
    <div class="dv-prev"></div>
  </div>
</div>
<div class="dv-up"><div class="dv-uh">${I.up}<span class="dv-ut"></span></div><div class="dv-uis"></div></div>
<div class="dv-hint off"></div>`;
      const q = s => this.stage.querySelector(s);
      this.treeEl = q('.dv-tree'); this.crumbsEl = q('.dv-crumbs'); this.listEl = q('.dv-list'); this.prevEl = q('.dv-prev');
      this.upEl = q('.dv-up'); this.hintEl = q('.dv-hint');
    }

    /* 每個檔案一個常駐的預覽頁面：內容只搬這一次 */
    _pages() {
      const o = this._o, L = o.L;
      this.nodes.filter(n => !n.folder).forEach(n => {
        const p = document.createElement('div'); p.className = 'dv-page';
        p.innerHTML = `<div class="dv-ph">${this._ft(n)}<b>${esc(n.name)}</b><div class="dv-px">${esc(L.close)}</div></div>
<div class="dv-pm">${n.owner ? `<span>${esc(L.owner)}　<b>${esc(n.owner)}</b></span>` : ''}${n.modified ? `<span>${esc(L.modified)}　<b>${esc(n.modified)}</b></span>` : ''}${n.size ? `<span>${esc(L.size)}　<b>${esc(n.size)}</b></span>` : ''}</div><div class="dv-pb"></div>`;
        const body = p.querySelector('.dv-pb');
        const kids = [...n.el.childNodes].filter(x => !(x.nodeType === 1 && (x.localName === 'dv-file' || x.localName === 'dv-folder')));
        const has = kids.some(x => x.nodeType === 1 || x.textContent.trim());
        if (has) kids.forEach(x => body.append(x));
        else body.innerHTML = `<div class="dv-pe">${this._ft(n)}<span>${esc(L.preview)}</span></div>`;
        n.page = p; this.prevEl.append(p);
      });
    }
    _ft(n) { return `<span class="dv-ft" style="--c:${n.c}">${esc(n.icon ? '' : TYPES[n.type].label)}${n.icon ? iconHTML(n.icon, n.name, this._bi) : ''}</span>`; }

    _initState() {
      this.nodes.forEach(n => { n.shown = !(n.hold || n.isNew); n.star = n.star0; n.expanded = n.open0; });
      const st = this._o.start ? this._find(this._o.start, this.root) : null;
      this.cur = st && st.folder ? st : this.root;
      this._path(this.cur).forEach(x => { x.expanded = true; });
      this._sel = null;
      this.prevEl.classList.remove('on');
      this.upEl.classList.remove('on');
      this._render();
      const o = this._o;
      this.stage.classList.remove('dv-click', 'dv-live');
      if (!this.steps.length) { this.state = 'done'; this.stage.classList.add('dv-live'); this.hintEl.className = 'dv-hint off'; return; }
      this.state = 'ready';
      this.stage.classList.toggle('dv-click', o.trigger === 'click');
      this.hintEl.className = 'dv-hint' + (o.hint && o.trigger === 'click' ? '' : ' off');
      this.hintEl.textContent = o.hint;
    }

    _render() { this._tree(); this._crumbs(); this._content(); this.stage.querySelectorAll('[data-view]').forEach(s => s.classList.toggle('on', s.dataset.view === this._view)); }
    _tree() {
      if (!this.treeEl) return;
      const rows = [];
      const walk = (n, d) => {
        n.children.filter(c => c.folder).forEach(c => {
          const hasSub = c.children.some(x => x.folder);
          rows.push(`<div class="dv-tn${c === this.cur ? ' on' : ''}" data-k="${c.k}" style="--d:${d}"><span class="dv-car${hasSub ? (c.expanded ? ' open' : '') : ' none'}" data-car="${c.k}">${I.caret}</span>${folderSVG(c.c, 18)}<span>${esc(c.name)}</span></div>`);
          if (c.expanded) walk(c, d + 1);
        });
      };
      walk(this.root, 0);
      this.treeEl.innerHTML = rows.join('');
      this.stage.querySelectorAll('.dv-nav').forEach((x, k) => x.classList.toggle('on', k === 0 && this.cur === this.root));
    }
    _crumbs() {
      this.crumbsEl.innerHTML = this._path(this.cur).map((n, i, a) => `<span data-k="${n.k}">${esc(n.name)}</span>${i < a.length - 1 ? I.caret : ''}`).join('');
    }
    _content() {
      const o = this._o, L = o.L, kids = this.cur.children.filter(n => n.shown);
      const folders = kids.filter(n => n.folder), files = kids.filter(n => !n.folder);
      if (!kids.length) { this.listEl.innerHTML = `<div class="dv-emptyf">${esc(L.empty)}</div>`; return; }
      if (this._view === 'list') {
        const head = `<div class="dv-th"><div class="dv-cn">${esc(L.name)}</div>${o.showOwner ? `<div class="dv-co">${esc(L.owner)}</div>` : ''}${o.showModified ? `<div class="dv-cm">${esc(L.modified)}</div>` : ''}${o.showSize ? `<div class="dv-cs">${esc(L.size)}</div>` : ''}</div>`;
        this.listEl.innerHTML = head + [...folders, ...files].map(n => this._row(n)).join('');
      } else {
        this.listEl.innerHTML = (folders.length ? `<div class="dv-sec">${esc(L.folders)}</div><div class="dv-grid">${folders.map(n => `<div class="dv-card dv-fold" data-k="${n.k}">${folderSVG(n.c, 26)}<b>${esc(n.name)}</b>${n.star ? `<span class="dv-st" style="color:${PALETTE.yellow}">${starFill}</span>` : ''}</div>`).join('')}</div>` : '')
          + (files.length ? `<div class="dv-sec">${esc(L.files)}</div><div class="dv-grid">${files.map(n => `<div class="dv-card" data-k="${n.k}" style="--tb:${mix(n.c, o.panel, 0.18)}"><div class="dv-thumb">${this._ft(n)}</div><div class="dv-cap">${this._ft(n).replace('class="dv-ft"', 'class="dv-ft" style="transform:scale(.7);--c:' + n.c + '"')}<b>${esc(n.name)}</b>${n.star ? `<span style="color:${PALETTE.yellow}">${starFill}</span>` : ''}</div></div>`).join('')}</div>` : '');
      }
      if (this._sel) { const r = this._el(this._sel); if (r) r.classList.add('on'); }
    }
    _row(n) {
      const o = this._o;
      return `<div class="dv-row" data-k="${n.k}"><div class="dv-cn">${n.folder ? folderSVG(n.c, 26) : this._ft(n)}<b>${esc(n.name)}</b>${n.star ? `<span class="dv-st">${starFill}</span>` : ''}</div>${o.showOwner ? `<div class="dv-co">${esc(n.owner)}</div>` : ''}${o.showModified ? `<div class="dv-cm">${esc(n.modified || '—')}</div>` : ''}${o.showSize ? `<div class="dv-cs">${esc(n.folder ? '—' : (n.size || '—'))}</div>` : ''}</div>`;
    }
    _el(n) { return this.listEl.querySelector(`[data-k="${n.k}"]`); }

    /* ── 動作 ── */
    openFolder(ref) {
      const n = this._find(ref); if (!n || !n.folder) { console.warn(`[ui-drive] 找不到資料夾「${ref}」`); return; }
      this.cur = n; this._sel = null; this._path(n).forEach(x => { x.expanded = true; });
      this._closePreview(); this._render();
      if (this.listEl.animate) this.listEl.animate([{ transform: 'translateX(18px)' }, { transform: 'none' }], { duration: 288, easing: 'ease-out' });
      this.dispatchEvent(new CustomEvent('ui-drive:open', { bubbles: true, detail: { name: n.name, id: n.id, path: this._path(n).map(x => x.name).join('/') } }));
    }
    _selectNode(n) {
      this.listEl.querySelectorAll('.on').forEach(x => x.classList.remove('on'));
      this._sel = n; const r = this._el(n); if (r) { r.classList.add('on'); this._scrollTo(r); }
    }
    _scrollTo(r) {
      const sc = this.listEl, s = this._s || 1;
      const y = (r.getBoundingClientRect().top - sc.getBoundingClientRect().top) / s + sc.scrollTop;
      if (y < sc.scrollTop + 30 || y + r.offsetHeight > sc.scrollTop + sc.clientHeight - 10) sc.scrollTo({ top: Math.max(0, y - sc.clientHeight / 3), behavior: 'smooth' });
    }
    preview(ref) {
      const n = this._find(ref); if (!n || n.folder || !n.shown) { console.warn(`[ui-drive] 找不到檔案「${ref}」`); return; }
      if (n.parent !== this.cur) this.openFolder(n.parent.root ? this.root : n.parent);
      this._selectNode(n);
      this.prevEl.querySelectorAll('.dv-page.on').forEach(p => p.classList.remove('on'));
      n.page.classList.add('on'); n.page.scrollTop = 0;
      this.prevEl.classList.add('on');
      this.dispatchEvent(new CustomEvent('ui-drive:preview', { bubbles: true, detail: { name: n.name, id: n.id, type: n.type } }));
    }
    _closePreview() { this.prevEl.classList.remove('on'); }
    setView(v) { if (v === 'list' || v === 'grid') { this._view = v; this._content(); this.stage.querySelectorAll('[data-view]').forEach(s => s.classList.toggle('on', s.dataset.view === v)); } }
    toggleStar(ref) {
      const n = this._find(ref); if (!n) return;
      n.star = !n.star; this._content();
      const r = this._el(n), s = r && r.querySelector('svg polygon');
      if (r) r.animate([{ transform: 'scale(1)' }, { transform: 'scale(1.03)' }, { transform: 'scale(1)' }], { duration: 288 });
      return s;
    }

    /* 上傳：右下角出現上傳視窗與進度條，完成後檔案滑進資料夾 */
    async _upload(list) {
      const o = this._o, L = o.L;
      list = list.filter(n => n && !n.folder && !n.shown);
      if (!list.length) return;
      const folder = list[0].parent;
      if (folder !== this.cur) { this.openFolder(folder.root ? this.root : folder); await wait(388); }
      this.upEl.querySelector('.dv-ut').textContent = L.uploading.replace('{n}', list.length);
      this.upEl.querySelector('.dv-uis').innerHTML = list.map(n => `<div class="dv-ui" data-u="${n.k}">${this._ft(n)}<span>${esc(n.name)}</span><span class="dv-ok">${I.check}</span></div><div class="dv-bar"><i></i></div>`).join('');
      this.upEl.classList.add('on');
      await wait(388);
      for (const n of list) {
        const bar = this.upEl.querySelector(`[data-u="${n.k}"] + .dv-bar i`);
        bar.animate([{ width: '0%' }, { width: '100%' }], { duration: 1100, easing: 'ease-in-out', fill: 'forwards' });
        await wait(1100);
        this.upEl.querySelector(`[data-u="${n.k}"]`).classList.add('done');
        n.shown = true;
        if (n.parent === this.cur) {
          this._content();
          const r = this._el(n);
          if (r) {
            this._scrollTo(r);
            r.animate([{ transform: 'translateY(-16px)', backgroundColor: mix(o.accent, o.panel, 0.38) }, { transform: 'none', backgroundColor: mix(o.accent, o.panel, 0.38), offset: 0.38 }, { transform: 'none', backgroundColor: o.panel }], { duration: 1500, easing: 'ease-out' });
          }
        }
        this.dispatchEvent(new CustomEvent('ui-drive:upload', { bubbles: true, detail: { name: n.name, id: n.id } }));
      }
      this.upEl.querySelector('.dv-ut').textContent = L.uploaded;
      clearTimeout(this._upT); this._upT = setTimeout(() => this.upEl.classList.remove('on'), 2600);
    }
    /* 外部上傳待命的檔案：ids 可以是陣列或逗號分隔；省略時上傳下一個 */
    upload(ids) {
      if (!this._o) return 0;
      const arr = Array.isArray(ids) ? ids : String(ids == null ? '' : ids).split(/[\s,]+/).filter(Boolean);
      const list = arr.length ? arr.map(s => { const n = this._find(s.startsWith('#') ? s : '#' + s); if (!n) console.warn(`[ui-drive] 找不到「${s}」`); return n && n.hold && !n.shown && !n.queued ? n : null; }).filter(Boolean)
        : this.nodes.filter(n => n.hold && !n.shown && !n.queued).slice(0, 1);
      if (!list.length) return 0;
      list.forEach(n => { n.queued = true; });
      this._locked = true; if (this.hintEl.classList.contains('dv-replay')) this.hintEl.className = 'dv-hint off';
      this._chain = (this._chain || Promise.resolve()).then(() => this._upload(list));
      return list.length;
    }
    get heldCount() { return this.nodes ? this.nodes.filter(n => n.hold && !n.shown && !n.queued).length : 0; }

    _press(el) {
      if (!el) return;
      const s = this._s || 1, sr = this.stage.getBoundingClientRect(), r = el.getBoundingClientRect();
      const rp = document.createElement('div'); rp.className = 'dv-ripple';
      rp.style.left = ((r.left - sr.left) / s + Math.min(r.width / s, 120) * 0.62) + 'px'; rp.style.top = ((r.top - sr.top) / s + r.height / s / 2) + 'px';
      this.stage.append(rp);
      rp.animate([{ transform: 'scale(.3)' }, { transform: 'scale(1.8)' }], { duration: 388, easing: 'ease-out' }).onfinish = () => rp.remove();
    }

    play() {
      if (!this._o || this.state !== 'ready') return this._playP || Promise.resolve();
      this._playP = this._play().finally(() => { this._playP = null; });
      return this._playP;
    }
    start() { return this.play(); }
    async _play() {
      const o = this._o, run = ++this._runId, alive = () => run === this._runId;
      this.state = 'playing'; this.hintEl.classList.add('off'); this.stage.classList.remove('dv-click');
      this.dispatchEvent(new CustomEvent('ui-drive:start', { bubbles: true }));
      await wait(300); if (!alive()) return;
      for (const s of this.steps) {
        if (s.view) this.setView(String(s.view).trim());
        if (s.open != null) {
          const n = this._find(s.open, this.root);
          if (n && n.folder) {
            const r = this._el(n) || (this.treeEl && this.treeEl.querySelector(`[data-k="${n.k}"]`));
            if (r) { this._press(r); await wait(288); if (!alive()) return; }
            this.openFolder(n);
          } else console.warn(`[ui-drive] <dv-do open> 找不到資料夾「${s.open}」`);
        }
        if (s.select != null) { const n = this._find(s.select); if (n && n.shown) { if (n.parent !== this.cur) this.openFolder(n.parent.root ? this.root : n.parent); this._selectNode(n); this._press(this._el(n)); } }
        if (s.upload != null) { await this._upload([].concat(typeof s.upload === 'object' ? s.upload : String(s.upload).split(',').map(x => this._find(x.trim(), this.root)))); if (!alive()) return; }
        if (s.star != null) { const n = this._find(s.star); if (n) this.toggleStar(n); }
        if (s.preview != null) { const n = this._find(s.preview || (this._sel && this._sel.k >= 0 ? this._sel : '')); if (n) { const r = this._el(n); if (r) { this._press(r); await wait(288); if (!alive()) return; } this.preview(n); } }
        if (s.close != null) this._closePreview();
        await wait(o.interval + num(s.wait, 0)); if (!alive()) return;
      }
      this.state = 'done'; this.stage.classList.add('dv-live');
      const r = this._runTargets();
      if (o.replay && o.replayHint && !this._locked) { this.hintEl.className = 'dv-hint dv-replay'; this.hintEl.textContent = o.replayHint; }
      this.dispatchEvent(new CustomEvent('ui-drive:done', { bubbles: true, detail: r }));
    }

    _click(e) {
      const o = this._o;
      if (this.state === 'ready' && o.trigger === 'click') { this.play(); return; }
      if (e.target.closest('.dv-replay')) { if (this.reset() !== false) this.play(); return; }
      if (e.target.closest('.dv-px')) { this._closePreview(); return; }
      if (e.target.closest('.dv-prev')) return;
      if (this.state === 'playing') return;
      const car = e.target.closest('[data-car]');
      if (car) { const n = this.nodes[+car.dataset.car]; n.expanded = !n.expanded; this._tree(); return; }
      const tn = e.target.closest('.dv-tn'); if (tn) { this.openFolder(this.nodes[+tn.dataset.k]); return; }
      const cr = e.target.closest('.dv-crumbs [data-k]'); if (cr) { const k = +cr.dataset.k; this.openFolder(k < 0 ? this.root : this.nodes[k]); return; }
      const nav = e.target.closest('.dv-nav'); if (nav && nav === this.stage.querySelector('.dv-nav')) { this.openFolder(this.root); return; }
      const vw = e.target.closest('[data-view]'); if (vw) { this.setView(vw.dataset.view); return; }
      const it = e.target.closest('.dv-row[data-k], .dv-card[data-k]');
      if (it) { const n = this.nodes[+it.dataset.k]; if (n.folder) this.openFolder(n); else this.preview(n); }
    }

    reset() {
      if (!this._o) return false;
      if (this._locked) { console.warn('[ui-drive] 已經用 upload() 上傳過檔案，不能重來'); return false; }
      this._runId++;
      this._undoTargets();
      if (window.UiBtn && typeof window.UiBtn.reset === 'function') window.UiBtn.reset(this);
      this._view = this._o.view;
      this._initState();
      this.dispatchEvent(new CustomEvent('ui-drive:reset', { bubbles: true }));
      return true;
    }
    get done() { return this.state === 'done'; }
    get currentPath() { return this.cur ? this._path(this.cur).map(x => x.name).join('/') : ''; }

    /* ── 播放完結後：顯示、刪除指定元素。寫 id 可省略 #，也可以寫完整選擇器（如 .tip） ── */
    _targets(list) {
      return String(list || '').split(',').map(s => s.trim()).filter(Boolean).flatMap(s => {
        const sel = /^[#.\[]/.test(s) || /[\s>:~+]/.test(s) ? s : '#' + s;
        try {
          const found = [...document.querySelectorAll(sel)];
          if (!found.length) console.warn(`[ui-drive] 找不到「${s}」`);
          return found;
        } catch (e) { console.warn(`[ui-drive] 無效的選擇器「${s}」`); return []; }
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

  ['dv-folder', 'dv-file', 'dv-do'].forEach(t => customElements.define(t, class extends HTMLElement {}));
  customElements.define('ui-drive', UiDrive);
  window.UiDrive = { colors: PALETTE, themes: Object.keys(THEMES), types: Object.keys(TYPES) };

  const reg = () => { const L = window.LinkWhen; if (L && L.doneEvents && !L.doneEvents['ui-drive']) L.doneEvents['ui-drive'] = 'ui-drive:done'; };
  reg(); customElements.whenDefined('link-when').then(reg);
})();
