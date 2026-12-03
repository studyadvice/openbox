/* ui-playlist.js：播放清單與同步逐字稿。
   左側是播放清單，中間是封面、波形與播放控制，右側是跟著播放進度亮起並自動捲動的逐字稿。
   寫了 src 就播放真的音檔；沒有 src（或音檔載入失敗）時，用內建的模擬時鐘依時間戳播放，錄教學影片時不放音檔也能用。
   精聽功能：點句子跳到那一句、單句重播、調整速度、前後跳秒、盲聽遮罩、關鍵字、同義替換註解。
   practice 模式時，<pl-gap> 變成填空格，可以批改。theme 一次套用整組主題，每一項都能再用屬性覆寫。
   語意標籤：<ui-playlist> <pl-track> <pl-line> <pl-key> <pl-gap> <pl-note>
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

  if (customElements.get('ui-playlist')) return;

  const PALETTE = { base:'#0C0D0C', shell:'#C6C7BD', vanilla:'#DBEDD8', yellow:'#E3D322', pink:'#FF91D7', red:'#EF6661', green:'#71CD76', blue:'#5DBAE8', brave:'#4F8BFF', violet:'#B484E8', gray:'#86877F', key:'#51DBCF', calm:'#A3C4BC', quiet:'#8EA4DE', sage:'#96AE76', playful:'#FFA987', urgent:'#FF2E63', energetic:'#B6FF00', dreamy:'#C394CD', salmon:'#FFC88A', 'bg-alternative':'#2D2D2D' };
  const color = v => { if (!v) return ''; const t = String(v).trim(); return PALETTE[t.toLowerCase()] || t; };
  const num = (v, d) => { const n = parseFloat(v); return Number.isFinite(n) ? n : d; };
  const clamp = (v, a, b) => Math.min(b, Math.max(a, v));
  const hex = h => { h = String(h).replace('#', ''); if (h.length === 3) h = h.split('').map(c => c + c).join(''); return [0, 1, 2].map(i => parseInt(h.slice(i * 2, i * 2 + 2), 16) || 0); };
  /* 兩個實色混合（k＝a 的比例），用來算深淺 */
  const mix = (a, b, k) => { const A = hex(a), B = hex(b); return '#' + A.map((v, i) => Math.round(v * k + B[i] * (1 - k)).toString(16).padStart(2, '0')).join(''); };
  const esc = s => String(s == null ? '' : s).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
  const first = s => Array.from(String(s).trim())[0] || '';
  const hash = s => Array.from(String(s)).reduce((h, c) => (h * 31 + c.codePointAt(0)) >>> 0, 7);
  const on = (el, n) => el.hasAttribute(n) && el.getAttribute(n) !== 'false';
  const norm = (s, cs) => { let t = String(s == null ? '' : s).replace(/\s+/g, ' ').trim().replace(/[.。,，]$/, ''); return cs ? t : t.toLowerCase(); };
  /* 時間：可以寫秒數（65、65.5）或 分:秒（1:05、1:05.5），也接受 時:分:秒 */
  const parseT = v => {
    const s = String(v == null ? '' : v).trim(); if (!s) return NaN;
    return s.split(':').reduce((acc, p) => acc * 60 + num(p, 0), 0);
  };
  const fmt = t => { t = Math.max(0, Math.floor(t || 0)); const m = Math.floor(t / 60), s = t % 60; return m >= 60 ? `${Math.floor(m / 60)}:${String(m % 60).padStart(2, '0')}:${String(s).padStart(2, '0')}` : `${m}:${String(s).padStart(2, '0')}`; };

  const sv = (body, w = 18) => `<svg class="pl-svg" viewBox="0 0 20 20" width="${w}" height="${w}" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round">${body}</svg>`;
  const I = {
    wave: sv('<path d="M2 10H3.5 M5.5 6V15 M9 3V17 M12.5 7V13 M16 5V15 M18 10H18.5"/>'),
    mic: sv('<rect x="7" y="2" width="6" height="10" rx="3"/><path d="M3.5 10A6.5 6.5 0 0 0 16.5 10 M10 16.5V19"/>'),
    cap: sv('<path d="M1 8L10 3L19 8L10 13Z M5 10V15C7 17 13 17 15 15V10"/>'),
    radio: sv('<rect x="2" y="7" width="16" height="11" rx="2"/><path d="M6 7L15 2"/><circle cx="7" cy="12.5" r="2.5"/><path d="M12 11H15.5 M12 15H15.5"/>'),
    headset: sv('<path d="M3 13V10A7 7 0 0 1 17 10V13"/><rect x="2" y="12" width="3.5" height="6" rx="1.5"/><rect x="15" y="12" width="3" height="6" rx="1.5"/>'),
    music: sv('<path d="M7 15V3.5L17 2V13"/><circle cx="5" cy="15" r="2"/><circle cx="15" cy="13" r="2"/>'),
    play: `<svg class="pl-svg" viewBox="0 0 20 20" width="22" height="22"><path d="M6 3.5L16.5 10L6 16.5Z" fill="currentColor"/></svg>`,
    pause: `<svg class="pl-svg" viewBox="0 0 20 20" width="22" height="22"><rect x="5" y="3.5" width="3.5" height="13" rx="1" fill="currentColor"/><rect x="11.5" y="3.5" width="3.5" height="13" rx="1" fill="currentColor"/></svg>`,
    prev: sv('<path d="M15 3.5L6 10L15 16.5Z M3.5 3.5V16.5"/>'),
    next: sv('<path d="M5 3.5L15 10L5 16.5Z M16.5 3.5V16.5"/>'),
    back: sv('<path d="M3 10A7 7 0 1 0 5.5 5 M3 2.5V6.5H7"/>'),
    fwd: sv('<path d="M17 10A7 7 0 1 1 15 5.5 M17 2.5V6.5H13"/>'),
    loop: sv('<path d="M3 9V8A3 3 0 0 1 6 5H16 M13 2L16 5L13 8 M17 11V12A3 3 0 0 1 13.5 15H3 M6 18L3 15L6 12"/>'),
    follow: sv('<path d="M10 3V15 M5 10L10 15L15 10 M3 18H17"/>'),
    eye: sv('<path d="M1.5 10C3.5 5.5 16.5 5.5 18.5 10C16.5 15 3.5 15 1.5 10Z"/><circle cx="10" cy="10" r="2.5"/>'),
    check: sv('<path d="M5 10.5L8.5 15L15.5 6"/>'),
    search: sv('<circle cx="9" cy="9" r="6"/><path d="M13.5 13.5L18 18"/>', 16),
    list: sv('<path d="M3 5H17 M3 10H17 M3 15H11"/>')
  };
  const hasBI = () => [...document.querySelectorAll('link[rel="stylesheet"]')].some(l => /bootstrap-icons/i.test(l.href || ''));
  const iconHTML = (name, label, bi, big) => {
    const n = String(name || '').trim();
    if (I[n]) return big ? I[n].replace(/width="\d+" height="\d+"/, 'width="72" height="72"') : I[n];
    if (/^bi-[a-z0-9-]+$/i.test(n) && bi) return `<i class="bi ${esc(n)} pl-bi"></i>`;
    return `<span class="pl-ichar">${esc(first(label || n || '?'))}</span>`;
  };

  /* 主題：一次設定配色、圖示、App 名稱、清單標題與介面語言。每一項都能再用屬性覆寫 */
  const THEMES = {
    default: { accent: 'key',     accent2: 'violet',    icon: 'wave',    app: 'Listening Lab', lang: 'zh' },
    podcast: { accent: 'playful', accent2: 'salmon',    icon: 'mic',     app: 'Podcast Studio', lang: 'en', list: 'Episodes' },
    lecture: { accent: 'brave',  accent2: 'quiet',     icon: 'cap',     app: 'Lecture Hall',  lang: 'en', list: 'Lectures' },
    radio:   { accent: 'yellow',  accent2: 'energetic', icon: 'radio',   app: 'City Radio',    lang: 'en', list: 'Programmes' },
    exam:    { accent: 'green',   accent2: 'calm',      icon: 'headset', app: 'Listening Test', lang: 'en', list: 'Sections' },
    music:   { accent: 'pink',    accent2: 'dreamy',    icon: 'music',   app: 'Tunes',         lang: 'en', list: 'Playlist' }
  };
  const LABELS = {
    zh: { list: '播放清單', transcript: '逐字稿', now: '正在播放', speed: '速度', check: '檢查答案', reveal: '顯示逐字稿', blind: '先專心聽，聽完再看逐字稿。', follow: '自動捲動', loop: '單句重播', right: '全部正確！', wrong: '有 {n} 題需要修正', answer: '答案：', unit: '首', search: '搜尋' },
    en: { list: 'Playlist', transcript: 'Transcript', now: 'Now playing', speed: 'Speed', check: 'Check answers', reveal: 'Show transcript', blind: 'Listen first, then read along.', follow: 'Follow', loop: 'Loop line', right: 'All correct!', wrong: '{n} answers need checking', answer: 'Answer: ', unit: 'tracks', search: 'Search' }
  };
  const BARS = 96;

  const STYLE = `
ui-playlist{display:block;position:relative;max-width:100%;}
ui-playlist > pl-track{display:none;}
ui-playlist [class^="pl-"],ui-playlist [class*=" pl-"]{box-sizing:border-box;}
ui-playlist .pl-svg{display:block;}
ui-playlist .pl-bi{font-size:1.05rem;line-height:1;display:block;}
ui-playlist .pl-ichar{display:inline-flex;align-items:center;justify-content:center;font-weight:800;line-height:1;}
ui-playlist .pl-frame{position:relative;overflow:hidden;border-radius:12px;width:100%;}
ui-playlist .pl-stage{position:absolute;left:0;top:0;transform-origin:0 0;background:var(--pl-bg);color:var(--pl-text);overflow:hidden;line-height:1.5;user-select:none;-webkit-user-select:none;text-align:left;display:flex;flex-direction:column;}
ui-playlist .pl-stage.pl-click{cursor:pointer;}
ui-playlist .pl-top{height:56px;flex:none;display:flex;align-items:center;gap:18px;padding:0 22px;border-bottom:1px solid var(--pl-line);}
ui-playlist .pl-logo{display:flex;align-items:center;gap:10px;font-weight:800;font-size:1.1rem;color:var(--pl-strong);white-space:nowrap;}
ui-playlist .pl-logo i{width:32px;height:32px;border-radius:9px;background:var(--pl-accent);color:var(--pl-on);display:flex;align-items:center;justify-content:center;font-style:normal;}
ui-playlist .pl-search{margin-left:auto;width:260px;height:36px;border-radius:18px;background:var(--pl-panel);color:var(--pl-dim);display:flex;align-items:center;gap:10px;padding:0 16px;font-size:0.88rem;}
ui-playlist .pl-me{width:36px;height:36px;border-radius:50%;background:var(--pl-accent2);color:var(--pl-on);display:flex;align-items:center;justify-content:center;font-weight:800;flex:none;}
ui-playlist .pl-body{flex:1;min-height:0;display:flex;gap:18px;padding:18px 22px 20px 22px;}
ui-playlist .pl-col{background:var(--pl-panel);border-radius:12px;border:1px solid var(--pl-line);display:flex;flex-direction:column;min-height:0;overflow:hidden;}
ui-playlist .pl-list{width:var(--pl-lw);flex:none;}
ui-playlist .pl-tx{width:var(--pl-tw);flex:none;position:relative;}
ui-playlist .pl-center{flex:1;min-width:0;display:flex;flex-direction:column;gap:16px;padding:20px 22px;}
ui-playlist .pl-h{display:flex;align-items:center;gap:10px;padding:13px 18px;border-bottom:1px solid var(--pl-line);font-weight:800;color:var(--pl-strong);}
ui-playlist .pl-h small{font-weight:normal;color:var(--pl-dim);font-size:0.8rem;margin-left:auto;white-space:nowrap;}
ui-playlist .pl-h .pl-tools{margin-left:auto;display:flex;gap:6px;}
ui-playlist .pl-tracks{flex:1;min-height:0;overflow:auto;padding:6px 0;}
ui-playlist .pl-row{display:flex;align-items:center;gap:12px;padding:9px 18px;border-left:3px solid var(--pl-panel);}
ui-playlist .pl-row.on{background:var(--pl-sel);border-left-color:var(--pl-accent);}
ui-playlist .pl-row:hover{background:var(--pl-card);}
ui-playlist .pl-row.on:hover{background:var(--pl-sel);}
ui-playlist .pl-live .pl-row{cursor:pointer;}
ui-playlist .pl-no{width:22px;flex:none;text-align:center;font-size:0.85rem;color:var(--pl-dim);display:flex;justify-content:center;}
ui-playlist .pl-cov{width:38px;height:38px;border-radius:8px;flex:none;display:flex;align-items:center;justify-content:center;color:var(--pl-on);font-size:0.95rem;}
ui-playlist .pl-ri{flex:1;min-width:0;}
ui-playlist .pl-ri b{display:-webkit-box;-webkit-box-orient:vertical;-webkit-line-clamp:2;font-size:0.92rem;color:var(--pl-strong);overflow:hidden;line-height:1.35;}
ui-playlist .pl-row.on .pl-ri b{color:var(--pl-accent);}
ui-playlist .pl-ri span{display:block;font-size:0.78rem;color:var(--pl-dim);white-space:nowrap;overflow:hidden;text-overflow:ellipsis;}
ui-playlist .pl-badge{font-size:0.7rem;font-weight:800;padding:1px 8px;border-radius:9px;background:var(--pl-card);color:var(--pl-accent2);border:1px solid var(--pl-line2);white-space:nowrap;}
ui-playlist .pl-dur{font-size:0.8rem;color:var(--pl-dim);flex:none;}
ui-playlist .pl-eq{display:none;align-items:flex-end;gap:2px;height:16px;}
ui-playlist .pl-eq i{width:3px;background:var(--pl-accent);border-radius:1px;height:6px;}
ui-playlist .pl-row.on.pl-playing .pl-eq{display:flex;}
ui-playlist .pl-row.on.pl-playing .pl-no span{display:none;}
ui-playlist .pl-playing .pl-eq i{animation:plEq .9s ease-in-out infinite;}
ui-playlist .pl-playing .pl-eq i:nth-child(2){animation-delay:.3s;}
ui-playlist .pl-playing .pl-eq i:nth-child(3){animation-delay:.6s;}
@keyframes plEq{0%,100%{height:5px;}50%{height:16px;}}
ui-playlist .pl-art{flex:1;min-height:120px;border-radius:12px;display:flex;align-items:center;justify-content:center;position:relative;overflow:hidden;color:var(--pl-on);}
ui-playlist .pl-art .pl-ichar{font-size:3.5rem;}
ui-playlist .pl-art .pl-bi{font-size:3.5rem;}
ui-playlist .pl-art-ring{position:absolute;width:260px;height:260px;border-radius:50%;border:2px solid var(--pl-on);}
ui-playlist .pl-art-ring.r2{width:380px;height:380px;}
ui-playlist .pl-meta{display:flex;align-items:flex-end;gap:12px;}
ui-playlist .pl-meta div{flex:1;min-width:0;}
ui-playlist .pl-now{font-size:0.75rem;letter-spacing:2px;color:var(--pl-accent);font-weight:800;text-transform:uppercase;}
ui-playlist .pl-title{font-size:1.35rem;font-weight:800;color:var(--pl-strong);white-space:nowrap;overflow:hidden;text-overflow:ellipsis;line-height:1.3;}
ui-playlist .pl-artist{font-size:0.9rem;color:var(--pl-dim);white-space:nowrap;overflow:hidden;text-overflow:ellipsis;}
ui-playlist .pl-wave{position:relative;height:68px;flex:none;}
ui-playlist .pl-live .pl-wave{cursor:pointer;}
ui-playlist .pl-bars{position:absolute;left:0;top:0;right:0;bottom:12px;display:flex;align-items:center;gap:2px;}
ui-playlist .pl-bars i{flex:1;border-radius:2px;background:var(--pl-line2);}
ui-playlist .pl-bars.pl-fill{clip-path:inset(0 calc(100% - var(--pl-p, 0%)) 0 0);}
ui-playlist .pl-bars.pl-fill i{background:var(--pl-accent);}
ui-playlist .pl-ticks{position:absolute;left:0;right:0;bottom:0;height:8px;}
ui-playlist .pl-ticks i{position:absolute;bottom:0;width:2px;height:8px;margin-left:-1px;background:var(--pl-dim);border-radius:1px;}
ui-playlist .pl-ticks i.on{background:var(--pl-accent2);height:8px;}
ui-playlist .pl-times{display:flex;justify-content:space-between;font-size:0.8rem;color:var(--pl-dim);margin:-8px 0 0 0;}
ui-playlist .pl-ctl{display:flex;align-items:center;justify-content:center;gap:16px;flex:none;}
ui-playlist .pl-b{width:38px;height:38px;border-radius:50%;display:flex;align-items:center;justify-content:center;color:var(--pl-text);flex:none;position:relative;}
ui-playlist .pl-b small{position:absolute;font-size:0.55rem;font-weight:800;top:13px;}
ui-playlist .pl-live .pl-b{cursor:pointer;}
ui-playlist .pl-live .pl-b:hover{background:var(--pl-card);}
ui-playlist .pl-b.pl-main{width:58px;height:58px;background:var(--pl-accent);color:var(--pl-on);}
ui-playlist .pl-live .pl-b.pl-main:hover{background:var(--pl-accent);}
ui-playlist .pl-b.on{color:var(--pl-accent);background:var(--pl-sel);}
ui-playlist .pl-speeds{display:flex;align-items:center;justify-content:center;gap:6px;font-size:0.8rem;color:var(--pl-dim);flex:none;}
ui-playlist .pl-sp{padding:2px 10px;border-radius:10px;border:1px solid var(--pl-line2);}
ui-playlist .pl-live .pl-sp{cursor:pointer;}
ui-playlist .pl-sp.on{background:var(--pl-accent);border-color:var(--pl-accent);color:var(--pl-on);font-weight:800;}
ui-playlist .pl-tb{height:30px;padding:0 10px;border-radius:15px;border:1px solid var(--pl-line2);display:flex;align-items:center;gap:6px;font-size:0.75rem;font-weight:700;color:var(--pl-dim);white-space:nowrap;}
ui-playlist .pl-live .pl-tb{cursor:pointer;}
ui-playlist .pl-tb.on{border-color:var(--pl-accent);color:var(--pl-accent);background:var(--pl-sel);}
ui-playlist .pl-tb .pl-svg{width:15px;height:15px;}
ui-playlist .pl-tb.pl-chk{background:var(--pl-accent);border-color:var(--pl-accent);color:var(--pl-on);}
ui-playlist .pl-pages{flex:1;min-height:0;overflow:auto;position:relative;}
ui-playlist .pl-page{display:none;padding:10px 0 60px 0;}
ui-playlist .pl-page.on{display:block;}
ui-playlist pl-line{display:flex;gap:12px;padding:9px 18px;border-left:3px solid var(--pl-panel);color:var(--pl-text);font-size:0.95rem;line-height:1.7;}
ui-playlist .pl-live pl-line{cursor:pointer;}
ui-playlist .pl-live pl-line:hover{background:var(--pl-card);}
ui-playlist pl-line .pl-t{flex:none;width:38px;font-size:0.75rem;color:var(--pl-dim);padding:5px 0 0 0;font-variant-numeric:tabular-nums;}
ui-playlist pl-line .pl-lb{flex:1;min-width:0;}
ui-playlist pl-line .pl-spk{display:block;font-size:0.75rem;font-weight:800;letter-spacing:1px;}
ui-playlist pl-line.pl-past{color:var(--pl-dim);}
ui-playlist pl-line.on{background:var(--pl-sel);border-left-color:var(--pl-accent);color:var(--pl-strong);}
ui-playlist pl-line.on .pl-t{color:var(--pl-accent);}
ui-playlist .pl-notime pl-line .pl-t{display:none;}
ui-playlist .pl-nospk pl-line .pl-spk{display:none;}
ui-playlist pl-key{color:var(--pl-accent2);font-weight:800;}
ui-playlist pl-line.on pl-key{box-shadow:inset 0 -3px 0 var(--pl-accent2);}
ui-playlist pl-note{position:relative;border-bottom:2px dotted var(--pl-accent);}
ui-playlist pl-note .pl-nt{display:inline-block;margin:0 0 0 6px;padding:0 8px;border-radius:9px;font-size:0.72rem;font-weight:700;background:var(--pl-card);color:var(--pl-accent);border:1px solid var(--pl-line2);vertical-align:2px;line-height:1.6;}
ui-playlist .pl-hidenotes pl-note .pl-nt{display:none;}
ui-playlist .pl-hidenotes pl-note{border-bottom:0;}
ui-playlist pl-gap{display:inline;}
ui-playlist pl-gap .pl-ga{color:var(--pl-accent);font-weight:800;box-shadow:inset 0 -2px 0 var(--pl-accent);}
ui-playlist pl-gap input{display:inline-block;height:28px;margin:0 2px;padding:0 8px;border:0;border-bottom:2px solid var(--pl-accent);border-radius:6px 6px 0 0;background:var(--pl-card);color:var(--pl-strong);font:inherit;font-size:0.92rem;outline:0;vertical-align:baseline;user-select:text;-webkit-user-select:text;}
ui-playlist pl-gap input:focus{background:var(--pl-sel);}
ui-playlist pl-gap.pl-ok input{border-bottom-color:${PALETTE.green};color:${PALETTE.green};}
ui-playlist pl-gap.pl-bad input{border-bottom-color:${PALETTE.red};color:${PALETTE.red};}
ui-playlist pl-gap .pl-gans{display:none;margin:0 2px;padding:0 8px;border-radius:9px;font-size:0.75rem;font-weight:800;background:var(--pl-card);color:${PALETTE.green};border:1px solid ${PALETTE.green};}
ui-playlist pl-gap.pl-bad .pl-gans{display:inline-block;}
ui-playlist .pl-blind{position:absolute;left:0;right:0;top:52px;bottom:0;z-index:3;background:var(--pl-panel);display:flex;flex-direction:column;align-items:center;justify-content:center;gap:16px;padding:22px;text-align:center;color:var(--pl-dim);font-size:0.92rem;}
ui-playlist .pl-blind.off{display:none;}
ui-playlist .pl-blind .pl-svg{width:38px;height:38px;color:var(--pl-accent);}
ui-playlist .pl-blind .pl-tb{color:var(--pl-accent);border-color:var(--pl-accent);cursor:pointer;height:36px;padding:0 18px;font-size:0.85rem;}
ui-playlist .pl-msg{padding:10px 18px;border-top:1px solid var(--pl-line);font-size:0.85rem;font-weight:700;text-align:center;}
ui-playlist .pl-msg:empty{display:none;}
ui-playlist .pl-msg.ok{color:${PALETTE.green};}
ui-playlist .pl-msg.bad{color:${PALETTE.red};}
ui-playlist .pl-hint{position:absolute;left:50%;bottom:18px;transform:translateX(-50%);padding:6px 20px;border-radius:19px;background:var(--pl-bg);border:1px solid var(--pl-accent);color:var(--pl-accent);font-size:0.9rem;letter-spacing:2px;white-space:nowrap;pointer-events:none;z-index:7;animation:plHint 1.6s ease-in-out infinite;}
ui-playlist .pl-hint.off{display:none;}
@keyframes plHint{0%,100%{transform:translate(-50%,0);}50%{transform:translate(-50%,-5px);}}
`;
  const st = document.createElement('style'); st.id = 'ui-playlist-style'; st.textContent = STYLE; document.head.appendChild(st);

  class UiPlaylist extends HTMLElement {
    connectedCallback() {
      if (this._init) return; this._init = true;
      if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', () => this._build(), { once: true });
      else this._build();
    }
    disconnectedCallback() {
      if (this._io) this._io.disconnect();
      if (this._built) this.pause();
    }

    _opt() {
      const a = (n, d) => this.hasAttribute(n) ? this.getAttribute(n) : d;
      const pick = (n, list, d) => {
        const v = String(a(n, d)).trim().toLowerCase();
        if (list.includes(v)) return v;
        console.warn(`[ui-playlist] ${n} 只接受 ${list.join('、')}，已改用 ${d}：${v}`);
        return d;
      };
      const themeName = pick('theme', Object.keys(THEMES), 'default'), th = THEMES[themeName];
      const lang = pick('ui-lang', ['zh', 'en'], th.lang), L = LABELS[lang];
      const canvas = Math.round(clamp(num(a('canvas-width'), 1200), 820, 1600));
      const speeds = String(a('speeds', '0.75|1|1.25|1.5')).split('|').map(x => num(x, NaN)).filter(x => x > 0 && x <= 3);
      const trigger = pick('trigger', ['button', 'click', 'auto'], 'button');
      return {
        theme: themeName, lang, canvas, height: Math.round(clamp(num(a('canvas-height'), 620), 500, 900)),
        width: clamp(num(a('width'), canvas), 520, 1600),
        mode: pick('mode', ['listen', 'practice'], 'listen'), trigger, delay: num(a('delay'), 300),
        app: a('app-name', th.app), icon: a('app-icon', th.icon), user: a('user', 'A'),
        listTitle: a('list-title', lang === th.lang && th.list ? th.list : L.list), txTitle: a('transcript-title', L.transcript),
        searchLabel: a('search-label', L.search), unit: a('count-unit', L.unit), nowLabel: a('now-label', L.now), speedLabel: a('speed-label', L.speed),
        checkLabel: a('check-label', L.check), revealLabel: a('reveal-label', L.reveal), blindText: a('blind-text', L.blind),
        followLabel: a('follow-label', L.follow), loopLabel: a('loop-label', L.loop),
        rightText: a('right-text', L.right), wrongText: a('wrong-text', L.wrong), answerLabel: a('answer-label', L.answer),
        listWidth: Math.round(clamp(num(a('list-width'), 300), 220, 520)), txWidth: Math.round(clamp(num(a('transcript-width'), 390), 280, 760)),
        hideTop: on(this, 'hide-top'), hideList: on(this, 'hide-list'), hideTx: on(this, 'hide-transcript'), hideSearch: on(this, 'hide-search'),
        hideSpeeds: on(this, 'hide-speeds'), hideNotes: on(this, 'hide-notes'),
        showTime: this.getAttribute('show-time') !== 'false', showSpeaker: this.getAttribute('show-speaker') !== 'false',
        follow: this.getAttribute('follow') !== 'false', loopLine: on(this, 'loop-line'), blind: on(this, 'blind'),
        autoNext: this.getAttribute('auto-next') !== 'false',
        speeds: speeds.length ? speeds : [1], rate: num(a('rate'), 1), skip: Math.max(1, num(a('skip'), 5)), startTrack: Math.max(0, Math.round(num(a('start-track'), 1)) - 1),
        showAnswer: this.getAttribute('show-answer') !== 'false', caseSensitive: on(this, 'case-sensitive'),
        hint: a('hint', trigger === 'click' ? '點擊播放' : ''),
        accent: color(a('accent', th.accent)), accent2: color(a('accent2', th.accent2)),
        bg: color(a('bg', 'base')), panel: color(a('panel', 'bg-alternative')), text: color(a('text-color', 'shell')),
        reveal: a('reveal-targets', ''), remove: a('remove-targets', '')
      };
    }

    _build() {
      if (this._built) return; this._built = true;
      const o = this._o = this._opt();
      this._bi = hasBI();
      this._done = { shown: [], removed: [] };
      this.style.width = o.width + 'px';
      const v = {
        bg: o.bg, panel: o.panel, text: o.text, accent: o.accent, accent2: o.accent2, on: o.bg,
        strong: mix(o.text, '#FFFFFF', 0.62), dim: mix(o.text, o.panel, 0.62), line: mix(o.text, o.panel, 0.12), line2: mix(o.text, o.panel, 0.28),
        card: mix(o.text, o.panel, 0.06), sel: mix(o.accent, o.panel, 0.18),
        lw: o.listWidth + 'px', tw: o.txWidth + 'px'
      };
      Object.keys(v).forEach(k => this.style.setProperty('--pl-' + k, v[k]));
      this._speakers = {};

      const frame = this.frame = document.createElement('div'); frame.className = 'pl-frame';
      const stage = this.stage = document.createElement('div');
      stage.className = 'pl-stage pl-live' + (o.showTime ? '' : ' pl-notime') + (o.showSpeaker ? '' : ' pl-nospk') + (o.hideNotes ? ' pl-hidenotes' : '');
      stage.style.width = o.canvas + 'px'; stage.style.height = o.height + 'px';
      frame.append(stage); this.append(frame);
      this._read();
      this._shell();
      this._pages();
      this._rate = o.speeds.includes(o.rate) ? o.rate : (o.speeds.includes(1) ? 1 : o.speeds[0]);
      this._loop = o.loopLine; this._follow = o.follow;
      this._syncTools();
      this._select(Math.min(o.startTrack, Math.max(0, this.tracks.length - 1)), false);
      if (o.trigger === 'click') { stage.classList.add('pl-click'); }
      this.hintEl.className = 'pl-hint' + (o.hint ? '' : ' off'); this.hintEl.textContent = o.hint;

      stage.addEventListener('click', e => this._click(e));
      stage.addEventListener('input', e => { const g = e.target.closest('pl-gap'); if (g) g.classList.remove('pl-ok', 'pl-bad'); });
      stage.addEventListener('keydown', e => { if (e.target.closest('pl-gap')) e.stopPropagation(); });
      this._fit();
      if (window.ResizeObserver) { this._ro = new ResizeObserver(() => this._fit()); this._ro.observe(this); }
      if (o.trigger === 'auto') {
        this._io = new IntersectionObserver(es => {
          if (es.some(e => e.isIntersecting) && !this._started) { this._io.disconnect(); setTimeout(() => this.play(), o.delay); }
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

    _read() {
      this.tracks = [...this.querySelectorAll(':scope > pl-track')].map((el, ti) => {
        const lines = [...el.querySelectorAll('pl-line')].map(l => ({ el: l, at: parseT(l.getAttribute('at')), speaker: l.getAttribute('speaker') || '' }));
        let last = 0;
        lines.forEach(l => { if (!Number.isFinite(l.at)) { l.at = last; console.warn('[ui-playlist] <pl-line> 缺少 at，已接在上一句的時間'); } last = l.at; });
        lines.sort((x, y) => x.at - y.at);
        const dAttr = parseT(el.getAttribute('duration'));
        return {
          el, i: ti, src: el.getAttribute('src') || '', title: el.getAttribute('title') || `Track ${ti + 1}`, artist: el.getAttribute('artist') || '',
          badge: el.getAttribute('badge') || '', icon: el.getAttribute('icon') || '', color: color(el.getAttribute('color')) || '',
          lines, dur: Number.isFinite(dAttr) && dAttr > 0 ? dAttr : (lines.length ? lines[lines.length - 1].at + 6 : 30), durFixed: Number.isFinite(dAttr) && dAttr > 0
        };
      });
      if (!this.tracks.length) console.warn('[ui-playlist] 沒有 <pl-track>，請至少寫一個音檔');
      const COV = ['accent', 'accent2'];
      this.tracks.forEach((t, i) => { if (!t.color) t.color = i % 2 ? this._o[COV[1]] : this._o[COV[0]]; });
    }

    _shell() {
      const o = this._o;
      const total = this.tracks.reduce((s, t) => s + t.dur, 0);
      this.stage.innerHTML = `${o.hideTop ? '' : `<div class="pl-top"><div class="pl-logo"><i>${iconHTML(o.icon, o.app, this._bi)}</i><span>${esc(o.app)}</span></div>${o.hideSearch ? '<div style="margin-left:auto"></div>' : `<div class="pl-search">${I.search}<span>${esc(o.searchLabel)}</span></div>`}${o.user ? `<div class="pl-me">${esc(first(o.user))}</div>` : ''}</div>`}
<div class="pl-body">
  ${o.hideList ? '' : `<div class="pl-col pl-list"><div class="pl-h">${I.list}<span>${esc(o.listTitle)}</span><small class="pl-sum">${this.tracks.length} ${esc(o.unit)} · ${fmt(total)}</small></div><div class="pl-tracks">${this.tracks.map((t, i) => `<div class="pl-row" data-t="${i}"><div class="pl-no"><span>${i + 1}</span><div class="pl-eq"><i></i><i></i><i></i></div></div><div class="pl-cov" style="background:${t.color}">${iconHTML(t.icon || o.icon, t.title, this._bi)}</div><div class="pl-ri"><b>${esc(t.title)}</b><span>${esc(t.artist)}</span></div>${t.badge ? `<span class="pl-badge">${esc(t.badge)}</span>` : ''}<span class="pl-dur">${fmt(t.dur)}</span></div>`).join('')}</div></div>`}
  <div class="pl-col pl-center">
    <div class="pl-art"><div class="pl-art-ring"></div><div class="pl-art-ring r2"></div><div class="pl-art-ico"></div></div>
    <div class="pl-meta"><div><div class="pl-now">${esc(o.nowLabel)}</div><div class="pl-title"></div><div class="pl-artist"></div></div></div>
    <div class="pl-wave"><div class="pl-bars"></div><div class="pl-bars pl-fill"></div><div class="pl-ticks"></div></div>
    <div class="pl-times"><span class="pl-cur">0:00</span><span class="pl-len">0:00</span></div>
    <div class="pl-ctl">
      <div class="pl-b" data-act="prev">${I.prev}</div>
      <div class="pl-b" data-act="back">${I.back}<small>${o.skip}</small></div>
      <div class="pl-b pl-main" data-act="toggle">${I.play}</div>
      <div class="pl-b" data-act="fwd">${I.fwd}<small>${o.skip}</small></div>
      <div class="pl-b" data-act="next">${I.next}</div>
    </div>
    ${o.hideSpeeds || o.speeds.length < 2 ? '' : `<div class="pl-speeds"><span>${esc(o.speedLabel)}</span>${o.speeds.map(s => `<span class="pl-sp" data-rate="${s}">${s}×</span>`).join('')}</div>`}
  </div>
  ${o.hideTx ? '' : `<div class="pl-col pl-tx"><div class="pl-h"><span>${esc(o.txTitle)}</span><div class="pl-tools"><div class="pl-tb" data-act="follow">${I.follow}<span>${esc(o.followLabel)}</span></div><div class="pl-tb" data-act="loop">${I.loop}<span>${esc(o.loopLabel)}</span></div>${o.mode === 'practice' ? `<div class="pl-tb pl-chk" data-act="check">${I.check}<span>${esc(o.checkLabel)}</span></div>` : ''}</div></div><div class="pl-pages"></div><div class="pl-msg"></div>${o.blind ? `<div class="pl-blind">${I.eye}<div>${esc(o.blindText)}</div><div class="pl-tb" data-act="reveal">${esc(o.revealLabel)}</div></div>` : ''}</div>`}
</div>
<div class="pl-hint off"></div>`;
      const q = s => this.stage.querySelector(s);
      this.rows = [...this.stage.querySelectorAll('.pl-row')];
      this.pagesEl = q('.pl-pages'); this.msgEl = q('.pl-msg'); this.blindEl = q('.pl-blind');
      this.artEl = q('.pl-art'); this.artIco = q('.pl-art-ico'); this.titleEl = q('.pl-title'); this.artistEl = q('.pl-artist');
      this.waveEl = q('.pl-wave'); this.barsEl = this.stage.querySelectorAll('.pl-bars'); this.fillEl = q('.pl-fill'); this.ticksEl = q('.pl-ticks');
      this.curEl = q('.pl-cur'); this.lenEl = q('.pl-len'); this.mainBtn = q('.pl-main'); this.hintEl = q('.pl-hint');
    }

    /* 每個音檔一個常駐的逐字稿頁面：句子只搬這一次 */
    _pages() {
      const o = this._o, practice = o.mode === 'practice';
      const spkColors = [o.accent, o.accent2, PALETTE.blue, PALETTE.salmon, PALETTE.green, PALETTE.dreamy];
      this.tracks.forEach(t => {
        const p = document.createElement('div'); p.className = 'pl-page'; t.page = p;
        t.lines.forEach((l, li) => {
          const el = l.el;
          const body = document.createElement('div'); body.className = 'pl-lb';
          while (el.firstChild) body.append(el.firstChild);
          if (l.speaker) {
            if (!(l.speaker in this._speakers)) this._speakers[l.speaker] = spkColors[Object.keys(this._speakers).length % spkColors.length];
            body.insertAdjacentHTML('afterbegin', `<span class="pl-spk" style="color:${this._speakers[l.speaker]}">${esc(l.speaker)}</span>`);
          }
          el.insertAdjacentHTML('afterbegin', `<span class="pl-t">${fmt(l.at)}</span>`);
          el.append(body);
          el.dataset.li = li;
          p.append(el);
        });
        if (!t.lines.length) p.innerHTML = `<div style="padding:18px;color:var(--pl-dim)">—</div>`;
        p.querySelectorAll('pl-note').forEach(n => {
          if (n._plDone) return; n._plDone = true;
          const txt = n.getAttribute('text') || n.getAttribute('of') || '';
          if (txt) n.insertAdjacentHTML('beforeend', `<span class="pl-nt">${esc(txt)}</span>`);
        });
        p.querySelectorAll('pl-gap').forEach(g => {
          if (g._plDone) return; g._plDone = true;
          const ans = g.getAttribute('answer') || g.textContent.trim();
          g._ans = ans; g.textContent = '';
          const show = ans.split('|')[0];
          if (practice) {
            const w = Math.round(clamp(num(g.getAttribute('size'), Math.max(...ans.split('|').map(s => s.length)) + 3), 3, 38));
            g.innerHTML = `<input type="text" autocomplete="off" spellcheck="false" style="width:${w}ch" placeholder="${esc(g.getAttribute('placeholder') || '')}"><span class="pl-gans">${esc(o.answerLabel + show)}</span>`;
          } else {
            g.innerHTML = `<span class="pl-ga">${esc(show)}</span>`;
          }
        });
        if (this.pagesEl) this.pagesEl.append(p);
      });
    }

    /* 波形：依標題產生固定的長條高度（不分析音檔），上面一層用剪裁顯示播放進度 */
    _wave(t) {
      let h = hash(t.title + t.artist);
      const rnd = () => { h = (Math.imul(h, 69069) + 1) >>> 0; return (h >>> 8) / 16777216; };
      const hs = []; let prev = 0.5;
      for (let i = 0; i < BARS; i++) { prev = clamp(prev * 0.55 + rnd() * 0.62 + 0.05, 0.12, 1); hs.push(prev); }
      const html = hs.map(x => `<i style="height:${Math.round(x * 100)}%"></i>`).join('');
      this.barsEl.forEach(b => { b.innerHTML = html; });
      this.ticksEl.innerHTML = t.lines.map((l, i) => `<i data-li="${i}" style="left:${(l.at / t.dur * 100).toFixed(2)}%"></i>`).join('');
    }

    /* ── 時鐘：有音檔時以音檔為準；沒有音檔或載入失敗時用模擬時鐘 ── */
    _audioFor(t) {
      if (!t.src) return null;
      if (!t.audio) {
        const a = new Audio(); a.preload = 'metadata'; a.src = t.src;
        a.addEventListener('loadedmetadata', () => {
          if (!t.durFixed && Number.isFinite(a.duration) && a.duration > 0) {
            t.dur = a.duration;
            const row = this.rows[t.i]; if (row) row.querySelector('.pl-dur').textContent = fmt(t.dur);
            if (this.cur === t) { this._wave(t); this._update(); }
          }
        });
        a.addEventListener('ended', () => { if (this.cur === t) this._ended(); });
        a.addEventListener('error', () => {
          console.warn(`[ui-playlist] 音檔載入失敗，改用模擬時鐘：${t.src}`);
          t.failed = true;
          if (this.cur === t && this._playing) { this._t = a.currentTime || this._t || 0; this._last = performance.now(); }
        });
        t.audio = a;
      }
      return t.failed ? null : t.audio;
    }
    get _sim() { return !this.cur || !this._audioFor(this.cur); }

    _select(i, autoplay) {
      const o = this._o; if (!this.tracks.length) return;
      i = clamp(i, 0, this.tracks.length - 1);
      const was = this.cur;
      if (was && was.audio) { try { was.audio.pause(); } catch (e) { /* 略過 */ } }
      this.cur = this.tracks[i]; this._t = 0; this._li = -1;
      const t = this.cur, a = this._audioFor(t);
      if (a) { try { a.currentTime = 0; } catch (e) { /* 略過 */ } a.playbackRate = this._rate; }
      this.rows.forEach((r, k) => r.classList.toggle('on', k === i));
      this.tracks.forEach(x => { if (x.page) x.page.classList.toggle('on', x === t); });
      t.lines.forEach(l => l.el.classList.remove('on', 'pl-past'));
      this.artEl.style.background = t.color;
      this.artIco.innerHTML = iconHTML(t.icon || o.icon, t.title, this._bi, true);
      this.titleEl.textContent = t.title; this.artistEl.textContent = t.artist;
      this._wave(t);
      if (this.pagesEl) this.pagesEl.scrollTop = 0;
      if (this.msgEl) { this.msgEl.textContent = ''; this.msgEl.className = 'pl-msg'; }
      this._update();
      if (was !== t && was !== undefined) this.dispatchEvent(new CustomEvent('ui-playlist:track', { bubbles: true, detail: { index: i, title: t.title } }));
      if (autoplay) this.play(); else this._setPlaying(false);
    }

    play() {
      if (!this.cur) return;
      this._started = true;
      this.hintEl.classList.add('off'); this.stage.classList.remove('pl-click');
      if (this._t >= this.cur.dur - 0.05) this.seek(0);
      const a = this._audioFor(this.cur);
      if (a) {
        a.playbackRate = this._rate;
        const p = a.play();
        if (p && p.catch) p.catch(err => {
          if (err && err.name === 'NotAllowedError') { console.warn('[ui-playlist] 瀏覽器不允許自動播放聲音，請按播放鍵'); this._setPlaying(false); }
          else { this.cur.failed = true; console.warn(`[ui-playlist] 音檔無法播放，改用模擬時鐘：${this.cur.src}`); }
        });
      }
      this._setPlaying(true);
      this._last = performance.now();
      cancelAnimationFrame(this._raf);
      this._raf = requestAnimationFrame(ts => this._tick(ts));
      this.dispatchEvent(new CustomEvent('ui-playlist:play', { bubbles: true, detail: { index: this.cur.i, time: this._t } }));
    }
    pause() {
      if (!this.cur) return;
      if (this.cur.audio) { try { this.cur.audio.pause(); } catch (e) { /* 略過 */ } }
      const was = this._playing;
      this._setPlaying(false);
      cancelAnimationFrame(this._raf);
      if (was) this.dispatchEvent(new CustomEvent('ui-playlist:pause', { bubbles: true, detail: { index: this.cur.i, time: this._t } }));
    }
    toggle() { if (this._playing) this.pause(); else this.play(); }
    _setPlaying(p) {
      this._playing = !!p;
      this.mainBtn.innerHTML = p ? I.pause : I.play;
      this.rows.forEach(r => r.classList.toggle('pl-playing', !!p));
    }
    _tick(ts) {
      if (!this._playing) return;
      const dt = Math.min(0.5, (ts - this._last) / 1000); this._last = ts;
      if (this._sim) {
        this._t = this._t + dt * this._rate;
        if (this._t >= this.cur.dur) { this._t = this.cur.dur; this._update(); this._ended(); return; }
      } else {
        this._t = this.cur.audio.currentTime;
      }
      this._update();
      this._raf = requestAnimationFrame(x => this._tick(x));
    }
    seek(sec) {
      if (!this.cur) return;
      const t = clamp(num(sec, 0), 0, this.cur.dur);
      this._t = t;
      const a = this.cur.audio && !this.cur.failed ? this.cur.audio : null;
      if (a) { try { a.currentTime = t; } catch (e) { /* 略過 */ } }
      this._update();
    }
    next() { if (this.cur && this.cur.i < this.tracks.length - 1) this._select(this.cur.i + 1, this._playing); }
    prev() {
      if (!this.cur) return;
      if (this._t > 3 || this.cur.i === 0) this.seek(0); else this._select(this.cur.i - 1, this._playing);
    }
    select(i) { this._select(Math.round(num(i, 1)) - 1, true); }
    setRate(r) {
      r = num(r, 1); if (!(r > 0)) return;
      this._rate = r;
      if (this.cur && this.cur.audio) this.cur.audio.playbackRate = r;
      this.stage.querySelectorAll('.pl-sp').forEach(s => s.classList.toggle('on', num(s.dataset.rate, 0) === r));
    }

    _ended() {
      const o = this._o, t = this.cur;
      this.pause();
      this.dispatchEvent(new CustomEvent('ui-playlist:ended', { bubbles: true, detail: { index: t.i, title: t.title } }));
      if (t.i < this.tracks.length - 1) { if (o.autoNext) this._select(t.i + 1, true); }
      else {
        const r = this._runTargets();
        this.dispatchEvent(new CustomEvent('ui-playlist:done', { bubbles: true, detail: r }));
      }
    }

    /* 依目前時間更新進度、目前這一句與自動捲動；單句重播時到下一句就跳回句首 */
    _update() {
      const t = this.cur; if (!t) return;
      let li = -1;
      for (let k = 0; k < t.lines.length; k++) { if (t.lines[k].at <= this._t + 0.02) li = k; else break; }
      if (this._loop && this._li >= 0 && this._playing) {
        const ln = t.lines[this._li], nx = t.lines[this._li + 1];
        const end = nx ? nx.at : t.dur;
        if (this._t >= end - 0.05) { this.seek(ln.at); return; }
        li = this._li;
      }
      const p = t.dur ? clamp(this._t / t.dur, 0, 1) : 0;
      this.fillEl.style.setProperty('--pl-p', (p * 100).toFixed(2) + '%');
      this.curEl.textContent = fmt(this._t); this.lenEl.textContent = fmt(t.dur);
      if (li !== this._li) {
        this._li = li;
        t.lines.forEach((l, k) => { l.el.classList.toggle('on', k === li); l.el.classList.toggle('pl-past', k < li); });
        this.ticksEl.querySelectorAll('i').forEach((x, k) => x.classList.toggle('on', k === li));
        if (li >= 0) {
          if (this._follow && this.pagesEl) {
            const el = t.lines[li].el, pg = this.pagesEl;
            const y = el.offsetTop - pg.clientHeight / 3;
            pg.scrollTo({ top: Math.max(0, y), behavior: 'smooth' });
          }
          const l = t.lines[li];
          this.dispatchEvent(new CustomEvent('ui-playlist:line', { bubbles: true, detail: { track: t.i, index: li, time: l.at, speaker: l.speaker, text: l.el.querySelector('.pl-lb').textContent.replace(/\s+/g, ' ').trim() } }));
        }
      }
    }

    _syncTools() {
      const f = this.stage.querySelector('[data-act="follow"]'), l = this.stage.querySelector('[data-act="loop"]');
      if (f) f.classList.toggle('on', this._follow);
      if (l) l.classList.toggle('on', this._loop);
      this.setRate(this._rate);
    }

    _click(e) {
      const o = this._o;
      if (o.trigger === 'click' && !this._started) { this.play(); return; }
      if (e.target.closest('pl-gap input')) return;
      const act = e.target.closest('[data-act]');
      if (act) {
        const k = act.dataset.act;
        if (k === 'toggle') this.toggle();
        else if (k === 'prev') this.prev();
        else if (k === 'next') this.next();
        else if (k === 'back') this.seek(this._t - o.skip);
        else if (k === 'fwd') this.seek(this._t + o.skip);
        else if (k === 'follow') { this._follow = !this._follow; this._syncTools(); }
        else if (k === 'loop') { this._loop = !this._loop; this._syncTools(); if (this._loop && this._li < 0 && this.cur && this.cur.lines.length) this._li = 0; }
        else if (k === 'check') this.check();
        else if (k === 'reveal') this.reveal();
        return;
      }
      const sp = e.target.closest('.pl-sp'); if (sp) { this.setRate(sp.dataset.rate); return; }
      const row = e.target.closest('.pl-row'); if (row) { const i = +row.dataset.t; if (this.cur && this.cur.i === i) this.toggle(); else this._select(i, true); return; }
      const line = e.target.closest('pl-line');
      if (line && this.cur) {
        const l = this.cur.lines[+line.dataset.li]; if (!l) return;
        this._li = -1; this.seek(l.at);
        if (this._loop) this._li = +line.dataset.li;
        if (!this._playing) this.play();
        return;
      }
      const wave = e.target.closest('.pl-wave');
      if (wave && this.cur) {
        const s = this._s || 1, r = wave.getBoundingClientRect();
        const tick = e.target.closest('.pl-ticks i');
        const sec = tick ? this.cur.lines[+tick.dataset.li].at : ((e.clientX - r.left) / s) / (r.width / s) * this.cur.dur;
        this._li = -1; this.seek(sec);
      }
    }

    /* 盲聽：拿掉逐字稿上的遮罩 */
    reveal() {
      if (!this.blindEl || this.blindEl.classList.contains('off')) return;
      this.blindEl.classList.add('off');
      this.dispatchEvent(new CustomEvent('ui-playlist:reveal', { bubbles: true }));
    }

    /* 練習模式：批改目前這個音檔的填空 */
    check() {
      const o = this._o; if (o.mode !== 'practice' || !this.cur || !this.cur.page) return null;
      const gaps = [...this.cur.page.querySelectorAll('pl-gap')];
      let right = 0; const wrong = [];
      gaps.forEach(g => {
        const inp = g.querySelector('input'); if (!inp) return;
        const ok = String(g._ans).split('|').some(a => norm(a, o.caseSensitive) === norm(inp.value, o.caseSensitive));
        g.classList.toggle('pl-ok', ok); g.classList.toggle('pl-bad', !ok);
        const ans = g.querySelector('.pl-gans'); if (ans) ans.style.display = o.showAnswer ? '' : 'none';
        if (ok) right++; else wrong.push(String(g._ans).split('|')[0]);
      });
      const all = right === gaps.length;
      if (this.msgEl) { this.msgEl.className = 'pl-msg ' + (all ? 'ok' : 'bad'); this.msgEl.textContent = all ? o.rightText : o.wrongText.replace('{n}', gaps.length - right); }
      const res = { track: this.cur.i, score: right, total: gaps.length, wrong };
      this.dispatchEvent(new CustomEvent('ui-playlist:check', { bubbles: true, detail: res }));
      return res;
    }

    reset() {
      if (!this._built) return;
      this.pause();
      this._undoTargets();
      this.stage.querySelectorAll('pl-gap').forEach(g => { g.classList.remove('pl-ok', 'pl-bad'); const i = g.querySelector('input'); if (i) i.value = ''; });
      if (this.blindEl) this.blindEl.classList.remove('off');
      this._loop = this._o.loopLine; this._follow = this._o.follow;
      this._rate = this._o.speeds.includes(this._o.rate) ? this._o.rate : (this._o.speeds.includes(1) ? 1 : this._o.speeds[0]);
      this._syncTools();
      this._started = false;
      this._select(Math.min(this._o.startTrack, Math.max(0, this.tracks.length - 1)), false);
      if (this._o.trigger === 'click') this.stage.classList.add('pl-click');
      this.hintEl.className = 'pl-hint' + (this._o.hint ? '' : ' off');
      this.dispatchEvent(new CustomEvent('ui-playlist:reset', { bubbles: true }));
    }
    get playing() { return !!this._playing; }
    get currentTime() { return this._t || 0; }
    get currentTrack() { return this.cur ? this.cur.i + 1 : 0; }

    /* ── 整個清單播完後：顯示、刪除指定元素。寫 id 可省略 #，也可以寫完整選擇器（如 .tip） ── */
    _targets(list) {
      return String(list || '').split(',').map(s => s.trim()).filter(Boolean).flatMap(s => {
        const sel = /^[#.\[]/.test(s) || /[\s>:~+]/.test(s) ? s : '#' + s;
        try {
          const found = [...document.querySelectorAll(sel)];
          if (!found.length) console.warn(`[ui-playlist] 找不到「${s}」`);
          return found;
        } catch (e) { console.warn(`[ui-playlist] 無效的選擇器「${s}」`); return []; }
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

  ['pl-track', 'pl-line', 'pl-key', 'pl-gap', 'pl-note'].forEach(t => customElements.define(t, class extends HTMLElement {}));
  customElements.define('ui-playlist', UiPlaylist);
  window.UiPlaylist = { colors: PALETTE, themes: Object.keys(THEMES) };

  /* 支援 <link-when event="done">：整個清單播完時觸發。link-when.js 先載入或後載入都可以 */
  const reg = () => { const L = window.LinkWhen; if (L && L.doneEvents && !L.doneEvents['ui-playlist']) L.doneEvents['ui-playlist'] = 'ui-playlist:done'; };
  reg(); customElements.whenDefined('link-when').then(reg);
})();
