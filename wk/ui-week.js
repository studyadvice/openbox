/* ui-week.js：週行事曆。
   上方是 App 列與週次，左側是分類與本週行程清單，右側是七天（或自訂天數）× 時段的格線，行程依時間排在格子裡，時間重疊時自動並排。
   播放時，new 的行程依序落入格子，move-to 的行程從舊時段滑到新時段（舊位置留下虛線框）。點行程在右側抽屜顯示詳細內容。
   hold 的行程先待命，由 add() 或 link-when（do="add"）加入。theme 一次套用整組主題，每一項都能再用屬性覆寫。
   適合讀書計畫、課表、雅思口說 Part 1 的作息題、聽力 Section 1 的預約與改期情境。
   語意標籤：<ui-week> <wk-event> <wk-cat>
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

  if (customElements.get('ui-week')) return;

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
  /* 時間：9、9:30、13:05、1:30 pm 都可以，回傳小時（9.5 代表 9:30） */
  const parseH = v => {
    const s = String(v == null ? '' : v).trim().toLowerCase(); if (!s) return NaN;
    const m = s.match(/^(\d{1,2})(?:[:.](\d{1,2}))?\s*(am|pm)?$/); if (!m) return NaN;
    let h = +m[1]; const mi = m[2] ? +m[2] : 0;
    if (m[3] === 'pm' && h < 12) h += 12; if (m[3] === 'am' && h === 12) h = 0;
    return h + mi / 60;
  };

  const sv = (body, w = 18) => `<svg class="wk-svg" viewBox="0 0 20 20" width="${w}" height="${w}" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round">${body}</svg>`;
  const I = {
    calendar: sv('<path d="M3 5H17V17H3Z M3 9H17 M7 3V6 M13 3V6"/>'),
    cap: sv('<path d="M1 8L10 3L19 8L10 13Z M5 10V15C7 17 13 17 15 15V10"/>'),
    cross: sv('<path d="M8 3H12V8H17V12H12V17H8V12H3V8H8Z"/>'),
    dumbbell: sv('<path d="M2 8V12 M5 6V15 M15 6V15 M18 8V12 M5 10H15"/>'),
    plane: sv('<path d="M2 10L18 3L13 17L10 11Z M10 11L18 3"/>'),
    briefcase: sv('<path d="M3 7H17V17H3Z M7 7V5A1.5 1.5 0 0 1 8.5 3.5H11.5A1.5 1.5 0 0 1 13 5V7 M3 11.5H17"/>'),
    pin: sv('<path d="M10 18C10 18 16 12.5 16 8A6.5 6.5 0 0 0 3 8C3 12.5 10 18 10 18Z"/><circle cx="10" cy="8" r="2"/>', 13),
    clock: sv('<circle cx="10" cy="10" r="7.5"/><path d="M10 5.5V10L13 12"/>', 13),
    left: sv('<path d="M12.5 5L7.5 10L12.5 15"/>', 16),
    right: sv('<path d="M7.5 5L12.5 10L7.5 15"/>', 16)
  };
  const hasBI = () => [...document.querySelectorAll('link[rel="stylesheet"]')].some(l => /bootstrap-icons/i.test(l.href || ''));
  const iconHTML = (name, label, bi) => {
    const n = String(name || '').trim();
    if (I[n]) return I[n];
    if (/^bi-[a-z0-9-]+$/i.test(n) && bi) return `<i class="bi ${esc(n)} wk-bi"></i>`;
    return `<span class="wk-ichar">${esc(first(label || n || '?'))}</span>`;
  };

  const THEMES = {
    default: { accent: 'key',       accent2: 'violet', icon: 'calendar',  app: '行事曆',          lang: 'zh' },
    school:  { accent: 'brave',    accent2: 'quiet',  icon: 'cap',       app: 'Class Timetable', lang: 'en' },
    clinic:  { accent: 'green',     accent2: 'calm',   icon: 'cross',     app: 'Clinic Diary',    lang: 'en' },
    fitness: { accent: 'energetic', accent2: 'green',  icon: 'dumbbell',  app: 'Gym Schedule',    lang: 'en' },
    travel:  { accent: 'blue',      accent2: 'salmon', icon: 'plane',     app: 'Trip Planner',    lang: 'en' },
    work:    { accent: 'playful',   accent2: 'salmon', icon: 'briefcase', app: 'Team Calendar',   lang: 'en' }
  };
  const LABELS = {
    zh: { days: '週一|週二|週三|週四|週五|週六|週日', today: '今天', views: '日|週|月', agenda: '本週行程', cats: '分類', close: '關閉', empty: '沒有其他說明。', moved: '已改期', none: '本週沒有行程' },
    en: { days: 'Mon|Tue|Wed|Thu|Fri|Sat|Sun', today: 'Today', views: 'Day|Week|Month', agenda: 'This week', cats: 'Categories', close: 'Close', empty: 'No further details.', moved: 'Moved', none: 'Nothing this week' }
  };

  const STYLE = `
ui-week{display:block;position:relative;max-width:100%;}
ui-week > wk-event,ui-week > wk-cat{display:none;}
ui-week [class^="wk-"],ui-week [class*=" wk-"]{box-sizing:border-box;}
ui-week .wk-svg{display:block;}
ui-week .wk-bi{font-size:1rem;line-height:1;display:block;}
ui-week .wk-ichar{display:inline-flex;align-items:center;justify-content:center;font-weight:800;line-height:1;}
ui-week .wk-frame{position:relative;overflow:hidden;border-radius:12px;width:100%;}
ui-week .wk-stage{position:absolute;left:0;top:0;transform-origin:0 0;background:var(--wk-bg);color:var(--wk-text);overflow:hidden;line-height:1.5;user-select:none;-webkit-user-select:none;text-align:left;display:flex;flex-direction:column;}
ui-week .wk-stage.wk-click{cursor:pointer;}
ui-week .wk-top{height:56px;flex:none;display:flex;align-items:center;gap:16px;padding:0 22px;border-bottom:1px solid var(--wk-line);}
ui-week .wk-logo{display:flex;align-items:center;gap:10px;font-weight:800;font-size:1.05rem;color:var(--wk-strong);white-space:nowrap;}
ui-week .wk-logo i{width:32px;height:32px;border-radius:9px;background:var(--wk-accent);color:var(--wk-on);display:flex;align-items:center;justify-content:center;font-style:normal;}
ui-week .wk-todaybtn{height:32px;padding:0 16px;border-radius:16px;border:1px solid var(--wk-line2);display:flex;align-items:center;font-size:0.85rem;font-weight:700;margin-left:12px;}
ui-week .wk-arrows{display:flex;gap:2px;color:var(--wk-dim);}
ui-week .wk-arrows span{width:30px;height:30px;border-radius:50%;display:flex;align-items:center;justify-content:center;}
ui-week .wk-wl{font-size:1.2rem;font-weight:800;color:var(--wk-strong);white-space:nowrap;}
ui-week .wk-views{margin-left:auto;display:flex;border:1px solid var(--wk-line2);border-radius:16px;overflow:hidden;font-size:0.82rem;}
ui-week .wk-views span{padding:5px 15px;color:var(--wk-dim);}
ui-week .wk-views span.on{background:var(--wk-accent);color:var(--wk-on);font-weight:800;}
ui-week .wk-me{width:36px;height:36px;border-radius:50%;background:var(--wk-accent2);color:var(--wk-on);display:flex;align-items:center;justify-content:center;font-weight:800;flex:none;}
ui-week .wk-body{flex:1;min-height:0;display:flex;gap:18px;padding:16px 20px 18px 20px;}
ui-week .wk-side{width:var(--wk-sw);flex:none;display:flex;flex-direction:column;gap:16px;min-height:0;}
ui-week .wk-box{background:var(--wk-panel);border:1px solid var(--wk-line);border-radius:12px;padding:12px 16px;}
ui-week .wk-box.wk-grow{flex:1;min-height:0;display:flex;flex-direction:column;}
ui-week .wk-bt{font-size:0.78rem;font-weight:800;letter-spacing:1px;color:var(--wk-dim);margin:0 0 8px 0;text-transform:uppercase;}
ui-week .wk-cat{display:flex;align-items:center;gap:10px;font-size:0.88rem;padding:3px 0;}
ui-week .wk-cat i{width:12px;height:12px;border-radius:3px;flex:none;}
ui-week .wk-agenda{flex:1;min-height:0;overflow:auto;}
ui-week .wk-ag{display:flex;gap:10px;padding:7px 8px;border-radius:8px;font-size:0.83rem;align-items:flex-start;}
ui-week .wk-live .wk-ag{cursor:pointer;}
ui-week .wk-live .wk-ag:hover{background:var(--wk-card);}
ui-week .wk-ag i{width:3px;align-self:stretch;border-radius:2px;flex:none;}
ui-week .wk-ag b{display:block;color:var(--wk-strong);font-weight:700;white-space:nowrap;overflow:hidden;text-overflow:ellipsis;}
ui-week .wk-ag div{flex:1;min-width:0;}
ui-week .wk-ag small{color:var(--wk-dim);}
ui-week .wk-ag.wk-gone{display:none;}
ui-week .wk-main{flex:1;min-width:0;position:relative;background:var(--wk-panel);border:1px solid var(--wk-line);border-radius:12px;overflow:hidden;display:flex;flex-direction:column;}
ui-week .wk-head{display:flex;flex:none;border-bottom:1px solid var(--wk-line);}
ui-week .wk-gut{width:58px;flex:none;}
ui-week .wk-dh{flex:1;min-width:0;text-align:center;padding:8px 0;border-left:1px solid var(--wk-line);}
ui-week .wk-dh span{display:block;font-size:0.75rem;color:var(--wk-dim);font-weight:700;letter-spacing:1px;}
ui-week .wk-dh b{display:inline-flex;align-items:center;justify-content:center;min-width:30px;height:30px;padding:0 6px;border-radius:15px;font-size:1.05rem;color:var(--wk-strong);}
ui-week .wk-dh.wk-today span{color:var(--wk-accent);}
ui-week .wk-dh.wk-today b{background:var(--wk-accent);color:var(--wk-on);}
ui-week .wk-scroll{flex:1;min-height:0;overflow:auto;position:relative;}
ui-week .wk-grid{display:flex;position:relative;}
ui-week .wk-hours{width:58px;flex:none;position:relative;}
ui-week .wk-hours span{position:absolute;right:8px;font-size:0.72rem;color:var(--wk-dim);transform:translateY(-50%);}
ui-week .wk-col{flex:1;min-width:0;position:relative;border-left:1px solid var(--wk-line);}
ui-week .wk-col.wk-today{background:var(--wk-tcol);}
ui-week .wk-hl{position:absolute;left:0;right:0;height:1px;background:var(--wk-line);}
ui-week .wk-hl.wk-half{background:var(--wk-half);}
ui-week .wk-ev{position:absolute;padding:5px 7px 5px 8px;border-radius:7px;border-left:3px solid var(--c);background:var(--cb);color:var(--wk-strong);overflow:hidden;font-size:0.78rem;line-height:1.35;z-index:1;}
ui-week .wk-live .wk-ev{cursor:pointer;}
ui-week .wk-ev:hover{z-index:2;}
ui-week .wk-ev.on{box-shadow:0 0 0 2px var(--c);z-index:3;}
ui-week .wk-ev b{display:block;font-weight:800;font-size:0.82rem;white-space:nowrap;overflow:hidden;text-overflow:ellipsis;}
ui-week .wk-ev .wk-et{color:var(--c);font-weight:700;font-size:0.72rem;white-space:nowrap;}
ui-week .wk-ev .wk-el{display:flex;align-items:center;gap:3px;color:var(--wk-dim);font-size:0.72rem;white-space:nowrap;overflow:hidden;}
ui-week .wk-ev .wk-en{color:var(--wk-text);font-size:0.72rem;}
ui-week .wk-ev .wk-ei{float:right;margin:0 0 0 6px;color:var(--c);}
ui-week .wk-ev.wk-short .wk-el,ui-week .wk-ev.wk-short .wk-en{display:none;}
ui-week .wk-ghost{position:absolute;border:2px dashed var(--c);border-radius:7px;background:var(--wk-panel);color:var(--wk-dim);font-size:0.72rem;padding:5px 8px;overflow:hidden;z-index:0;text-decoration:line-through;}
ui-week .wk-ghost span{display:inline-block;text-decoration:none;font-weight:800;color:var(--c);margin:0 6px 0 0;}
ui-week .wk-now{position:absolute;left:0;right:0;height:2px;background:${PALETTE.red};z-index:5;pointer-events:none;}
ui-week .wk-now::before{content:"";position:absolute;left:-5px;top:-4px;width:10px;height:10px;border-radius:50%;background:${PALETTE.red};}
ui-week .wk-drawer{position:absolute;top:0;right:0;bottom:0;width:var(--wk-dw);background:var(--wk-panel);border-left:3px solid var(--wk-bg);z-index:6;transform:translateX(102%);transition:transform .52s cubic-bezier(.2,.8,.3,1);}
ui-week .wk-drawer.on{transform:none;}
ui-week .wk-page{position:absolute;left:0;top:0;right:0;bottom:0;overflow:auto;display:none;padding:0 0 22px 0;cursor:auto;}
ui-week .wk-page.on{display:block;}
ui-week .wk-pbar{height:8px;background:var(--c);}
ui-week .wk-pin{padding:18px 22px 0 22px;}
ui-week .wk-px{position:absolute;right:16px;top:20px;height:28px;padding:0 12px;border-radius:15px;border:1px solid var(--wk-line2);color:var(--wk-dim);font-size:0.78rem;display:flex;align-items:center;cursor:pointer;}
ui-week .wk-pt{font-size:1.25rem;font-weight:800;color:var(--wk-strong);margin:0 70px 10px 0;line-height:1.35;}
ui-week .wk-pm{display:flex;align-items:center;gap:8px;font-size:0.85rem;color:var(--wk-text);margin:0 0 6px 0;}
ui-week .wk-pm .wk-svg{color:var(--c);}
ui-week .wk-chip{display:inline-block;margin:6px 0 0 0;padding:2px 10px;border-radius:10px;font-size:0.75rem;font-weight:800;background:var(--cb);color:var(--c);}
ui-week .wk-pb{margin:16px 0 0 0;padding:16px 0 0 0;border-top:1px solid var(--wk-line);font-size:0.92rem;line-height:1.75;user-select:text;-webkit-user-select:text;}
ui-week .wk-pb p{margin:0 0 10px 0;}
ui-week .wk-pb .wk-empty{color:var(--wk-dim);}
ui-week .wk-hint{position:absolute;left:50%;bottom:18px;transform:translateX(-50%);padding:6px 20px;border-radius:19px;background:var(--wk-bg);border:1px solid var(--wk-accent);color:var(--wk-accent);font-size:0.9rem;letter-spacing:2px;white-space:nowrap;pointer-events:none;z-index:7;animation:wkHint 1.6s ease-in-out infinite;}
ui-week .wk-hint.off{display:none;}
ui-week .wk-hint.wk-replay{pointer-events:auto;cursor:pointer;}
@keyframes wkHint{0%,100%{transform:translate(-50%,0);}50%{transform:translate(-50%,-5px);}}
`;
  const st = document.createElement('style'); st.id = 'ui-week-style'; st.textContent = STYLE; document.head.appendChild(st);

  class UiWeek extends HTMLElement {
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
        console.warn(`[ui-week] ${n} 只接受 ${list.join('、')}，已改用 ${d}：${v}`);
        return d;
      };
      const themeName = pick('theme', Object.keys(THEMES), 'default'), th = THEMES[themeName];
      const lang = pick('ui-lang', ['zh', 'en'], th.lang), L = LABELS[lang];
      let days = String(a('days', L.days)).split('|').map(s => s.trim()).filter(Boolean);
      if (on(this, 'weekdays') && !this.hasAttribute('days')) days = days.slice(0, 5);
      const canvas = Math.round(clamp(num(a('canvas-width'), 1200), 820, 1600));
      const from = clamp(Math.floor(num(a('from'), 8)), 0, 23), to = clamp(Math.ceil(num(a('to'), 20)), from + 1, 24);
      return {
        theme: themeName, lang, canvas, height: Math.round(clamp(num(a('canvas-height'), 680), 500, 900)),
        width: clamp(num(a('width'), canvas), 520, 1600),
        days, dates: String(a('dates', '')).split('|').map(s => s.trim()), today: a('today', ''), now: a('now', ''),
        from, to, hourH: this.hasAttribute('hour-height') ? clamp(num(a('hour-height'), 52), 28, 160) : 0, h12: a('time-format', '24') === '12',
        trigger: a('trigger', 'click'), delay: num(a('delay'), 300), interval: Math.max(300, num(a('interval'), 900)),
        open: on(this, 'open-item'), replay: on(this, 'replay'), hint: a('hint', '點擊開始'), replayHint: a('replay-hint', '再播一次'),
        app: a('app-name', th.app), icon: a('app-icon', th.icon), user: a('user', 'A'), weekLabel: a('week-label', ''),
        hideTop: on(this, 'hide-top'), hideSide: on(this, 'hide-side'), hideAgenda: on(this, 'hide-agenda'),
        sideWidth: Math.round(clamp(num(a('side-width'), 250), 180, 520)), drawerWidth: Math.round(clamp(num(a('detail-width'), 360), 260, 620)),
        todayLabel: a('today-label', L.today), views: a('views', L.views), agendaTitle: a('agenda-title', L.agenda), catsTitle: a('cats-title', L.cats),
        closeLabel: a('close-label', L.close), emptyText: a('empty-text', L.empty), movedLabel: a('moved-label', L.moved), noneText: a('none-text', L.none),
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
        strong: mix(o.text, '#FFFFFF', 0.62), dim: mix(o.text, o.panel, 0.62), line: mix(o.text, o.panel, 0.12), line2: mix(o.text, o.panel, 0.28),
        half: mix(o.text, o.panel, 0.06), card: mix(o.text, o.panel, 0.06), tcol: mix(o.accent, o.panel, 0.06),
        sw: o.sideWidth + 'px', dw: o.drawerWidth + 'px'
      };
      Object.keys(v).forEach(k => this.style.setProperty('--wk-' + k, v[k]));
      const frame = this.frame = document.createElement('div'); frame.className = 'wk-frame';
      const stage = this.stage = document.createElement('div'); stage.className = 'wk-stage';
      stage.style.width = o.canvas + 'px'; stage.style.height = o.height + 'px';
      frame.append(stage); this.append(frame);
      this._read();
      this._shell();
      this._pages();
      this._place();
      this._news = this.events.filter(e => e.isNew).length + this.events.filter(e => e.moveTo).length;
      this._idle();
      stage.addEventListener('click', e => this._click(e));
      this._fit();
      if (window.ResizeObserver) { this._ro = new ResizeObserver(() => this._fit()); this._ro.observe(this); }
      this._scrollFirst();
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

    _day(v) {
      const s = String(v == null ? '' : v).trim(); if (!s) return -1;
      const k = this._o.days.findIndex(d => d.toLowerCase() === s.toLowerCase() || d.toLowerCase().startsWith(s.toLowerCase()));
      if (k >= 0) return k;
      const n = Math.round(num(s, NaN)); return Number.isFinite(n) && n >= 1 && n <= this._o.days.length ? n - 1 : -1;
    }
    /* "Thu 13:00" 或 "Thu" 或 "13:00" */
    _slot(v, ev) {
      const parts = String(v || '').trim().split(/\s+/);
      let d = ev.day, h = ev.start;
      parts.forEach(p => { const k = this._day(p); if (k >= 0 && !/^\d/.test(p)) d = k; else if (Number.isFinite(parseH(p))) h = parseH(p); else if (k >= 0) d = k; });
      return { day: d, start: h };
    }
    _fmt(h) {
      const H = Math.floor(h + 1e-6), M = Math.round((h - H) * 60);
      if (!this._o.h12) return `${H}:${String(M).padStart(2, '0')}`;
      const ap = H >= 12 ? 'pm' : 'am', h12 = H % 12 === 0 ? 12 : H % 12;
      return `${h12}${M ? ':' + String(M).padStart(2, '0') : ''} ${ap}`;
    }

    _read() {
      const o = this._o;
      this.cats = {};
      [...this.querySelectorAll(':scope > wk-cat')].forEach(c => { const n = c.getAttribute('name') || c.textContent.trim(); if (n) this.cats[n] = color(c.getAttribute('color')) || ''; });
      const cycle = [o.accent, o.accent2, PALETTE.blue, PALETTE.salmon, PALETTE.green, PALETTE.pink, PALETTE.yellow];
      let ci = 0;
      Object.keys(this.cats).forEach(n => { if (!this.cats[n]) this.cats[n] = cycle[ci++ % cycle.length]; });
      this.events = [...this.querySelectorAll(':scope > wk-event')].map((el, i) => {
        const day = this._day(el.getAttribute('day'));
        let start = parseH(el.getAttribute('start')), end = parseH(el.getAttribute('end'));
        if (!Number.isFinite(start)) { console.warn('[ui-week] <wk-event> 缺少 start，已改成 from 的時間'); start = o.from; }
        if (!Number.isFinite(end)) end = start + num(el.getAttribute('dur'), 60) / 60;
        if (end <= start) end = start + 0.5;
        if (day < 0) console.warn(`[ui-week] 找不到 day「${el.getAttribute('day')}」，請寫 days 裡的名稱或 1 到 ${o.days.length}`);
        const cat = el.getAttribute('cat') || '';
        if (cat && !(cat in this.cats)) this.cats[cat] = cycle[ci++ % cycle.length];
        const c = color(el.getAttribute('color')) || (cat ? this.cats[cat] : cycle[i % cycle.length]);
        const ev = {
          el, i, id: el.id || '', day: Math.max(0, day), start, end, day0: Math.max(0, day), start0: start, end0: end,
          title: el.getAttribute('title') || '', location: el.getAttribute('location') || '', note: el.getAttribute('note') || '', icon: el.getAttribute('icon') || '',
          cat, c, cb: mix(c, o.panel, 0.22), isNew: on(el, 'new') && !on(el, 'hold'), hold: on(el, 'hold'), moveTo: el.getAttribute('move-to') || '', added: false
        };
        if (ev.moveTo) { const s = this._slot(ev.moveTo, ev); ev.day1 = s.day; ev.start1 = s.start; ev.end1 = s.start + (end - start); }
        return ev;
      });
    }

    _shell() {
      const o = this._o, n = o.days.length;
      const ti = this._day(o.today);
      this._todayIdx = ti;
      const cats = Object.keys(this.cats);
      this.stage.innerHTML = `${o.hideTop ? '' : `<div class="wk-top"><div class="wk-logo"><i>${iconHTML(o.icon, o.app, this._bi)}</i><span>${esc(o.app)}</span></div>
<div class="wk-todaybtn">${esc(o.todayLabel)}</div><div class="wk-arrows"><span>${I.left}</span><span>${I.right}</span></div><div class="wk-wl">${esc(o.weekLabel)}</div>
<div class="wk-views">${o.views.split('|').map((x, k, arr) => `<span${k === Math.min(1, arr.length - 1) ? ' class="on"' : ''}>${esc(x)}</span>`).join('')}</div>${o.user ? `<div class="wk-me">${esc(first(o.user))}</div>` : ''}</div>`}
<div class="wk-body">
  ${o.hideSide ? '' : `<div class="wk-side">${cats.length ? `<div class="wk-box"><div class="wk-bt">${esc(o.catsTitle)}</div>${cats.map(c => `<div class="wk-cat"><i style="background:${this.cats[c]}"></i><span>${esc(c)}</span></div>`).join('')}</div>` : ''}
    ${o.hideAgenda ? '' : `<div class="wk-box wk-grow"><div class="wk-bt">${esc(o.agendaTitle)}</div><div class="wk-agenda"></div></div>`}</div>`}
  <div class="wk-main">
    <div class="wk-head"><div class="wk-gut"></div>${o.days.map((d, k) => `<div class="wk-dh${k === ti ? ' wk-today' : ''}"><span>${esc(d)}</span>${o.dates[k] ? `<b>${esc(o.dates[k])}</b>` : ''}</div>`).join('')}</div>
    <div class="wk-scroll"><div class="wk-grid"><div class="wk-hours"></div>${o.days.map((d, k) => `<div class="wk-col${k === ti ? ' wk-today' : ''}" data-d="${k}"></div>`).join('')}</div></div>
    <div class="wk-drawer"></div>
  </div>
</div>
<div class="wk-hint off"></div>`;
      const q = s => this.stage.querySelector(s);
      this.scroller = q('.wk-scroll'); this.gridEl = q('.wk-grid'); this.cols = [...this.stage.querySelectorAll('.wk-col')];
      this.drawer = q('.wk-drawer'); this.agendaEl = q('.wk-agenda'); this.hintEl = q('.wk-hint');
      /* 一小時的高度：沒指定時，讓整個時段剛好放進畫面；太擠時至少 38px，改用捲動 */
      const avail = o.height - (o.hideTop ? 0 : 56) - (16 + 18) - 58;
      this._hh = o.hourH || Math.max(38, Math.floor(avail / (o.to - o.from)));
      const H = (o.to - o.from) * this._hh;
      this.gridEl.style.height = H + 'px';
      const hours = q('.wk-hours');
      let hh = '';
      for (let h = o.from; h <= o.to; h++) {
        if (h > o.from && h < o.to) hh += `<span style="top:${(h - o.from) * this._hh}px">${esc(this._fmt(h))}</span>`;
      }
      hours.innerHTML = hh;
      this.cols.forEach(c => {
        let lines = '';
        for (let h = o.from; h < o.to; h++) {
          lines += `<div class="wk-hl" style="top:${(h - o.from) * this._hh}px"></div><div class="wk-hl wk-half" style="top:${(h - o.from + 0.5) * this._hh}px"></div>`;
        }
        c.innerHTML = lines;
      });
      if (o.now) {
        const s = this._slot(o.now, { day: ti >= 0 ? ti : 0, start: NaN });
        if (Number.isFinite(s.start) && s.start >= o.from && s.start <= o.to && this.cols[s.day]) {
          this.cols[s.day].insertAdjacentHTML('beforeend', `<div class="wk-now" style="top:${(s.start - o.from) * this._hh}px"></div>`);
        }
      }
    }

    /* 每個行程一個常駐的詳細頁面：內容只搬這一次 */
    _pages() {
      const o = this._o;
      this.events.forEach(ev => {
        const p = document.createElement('div'); p.className = 'wk-page'; p.style.setProperty('--c', ev.c); p.style.setProperty('--cb', ev.cb);
        p.innerHTML = `<div class="wk-pbar"></div><div class="wk-px">${esc(o.closeLabel)}</div><div class="wk-pin"><div class="wk-pt">${esc(ev.title)}</div>
<div class="wk-pm wk-when">${I.clock}<span></span></div>${ev.location ? `<div class="wk-pm">${I.pin}<span>${esc(ev.location)}</span></div>` : ''}${ev.cat ? `<span class="wk-chip">${esc(ev.cat)}</span>` : ''}<div class="wk-pb"></div></div>`;
        const body = p.querySelector('.wk-pb');
        const has = [...ev.el.childNodes].some(n => n.nodeType === 1 || n.textContent.trim());
        if (has) while (ev.el.firstChild) body.append(ev.el.firstChild);
        else body.innerHTML = `<span class="wk-empty">${esc(ev.note || o.emptyText)}</span>`;
        ev.page = p;
        this.drawer.append(p);
      });
    }
    _when(ev) { return `${this._o.days[ev.day] || ''} ${this._fmt(ev.start)} – ${this._fmt(ev.end)}`; }

    _card(ev) {
      const short = (ev.end - ev.start) * this._hh < 50;
      const d = document.createElement('div'); d.className = 'wk-ev' + (short ? ' wk-short' : ''); d.dataset.e = ev.i;
      d.style.setProperty('--c', ev.c); d.style.setProperty('--cb', ev.cb);
      d.innerHTML = `${ev.icon ? `<span class="wk-ei">${iconHTML(ev.icon, ev.title, this._bi)}</span>` : ''}<span class="wk-et">${esc(this._fmt(ev.start))}${short ? '' : ' – ' + esc(this._fmt(ev.end))}</span><b>${esc(ev.title)}</b>${ev.location ? `<span class="wk-el">${I.pin}${esc(ev.location)}</span>` : ''}${ev.note ? `<span class="wk-en">${esc(ev.note)}</span>` : ''}`;
      return d;
    }

    /* 排版：每一天依開始時間分群，時間重疊的放進同一群，依序分配欄位並排 */
    _layout(day) {
      const o = this._o, col = this.cols[day]; if (!col) return;
      const list = this.events.filter(e => e.card && e.day === day).sort((a, b) => a.start - b.start || b.end - a.end);
      let group = [], gEnd = -1;
      const flush = () => {
        const lanes = [];
        group.forEach(e => { let k = lanes.findIndex(end => end <= e.start + 1e-6); if (k < 0) { k = lanes.length; lanes.push(0); } lanes[k] = e.end; e.lane = k; });
        group.forEach(e => { e.lanes = lanes.length; });
        group = []; gEnd = -1;
      };
      list.forEach(e => { if (group.length && e.start >= gEnd - 1e-6) flush(); group.push(e); gEnd = Math.max(gEnd, e.end); });
      flush();
      list.forEach(e => {
        const c = e.card, w = 100 / e.lanes;
        if (c.parentNode !== col) col.append(c);
        c.style.top = ((e.start - o.from) * this._hh + 1) + 'px';
        c.style.height = Math.max(20, (e.end - e.start) * this._hh - 3) + 'px';
        c.style.left = `calc(${w * e.lane}% + 3px)`;
        c.style.width = `calc(${w}% - 6px)`;
        c.querySelector('.wk-et').textContent = this._fmt(e.start) + (c.classList.contains('wk-short') ? '' : ' – ' + this._fmt(e.end));
      });
    }
    _place() {
      this.events.forEach(ev => { if (ev.card) ev.card.remove(); ev.card = null; ev.ghost && ev.ghost.remove(); ev.ghost = null; });
      this.events.forEach(ev => {
        ev.day = ev.day0; ev.start = ev.start0; ev.end = ev.end0; ev.added = false;
        if (!ev.isNew && !ev.hold) ev.card = this._card(ev);
      });
      this._o.days.forEach((d, k) => this._layout(k));
      this._agenda();
    }
    _agenda() {
      if (!this.agendaEl) return;
      const list = this.events.filter(e => e.card).sort((a, b) => a.day - b.day || a.start - b.start);
      this.agendaEl.innerHTML = list.length ? list.map(e => `<div class="wk-ag" data-e="${e.i}"><i style="background:${e.c}"></i><div><b>${esc(e.title)}</b><small>${esc(this._o.days[e.day] || '')} ${esc(this._fmt(e.start))}${e.location ? ' · ' + esc(e.location) : ''}</small></div></div>`).join('')
        : `<div class="wk-ag"><small>${esc(this._o.noneText)}</small></div>`;
    }
    _scrollFirst() {
      const vis = this.events.filter(e => e.card || e.isNew || e.hold);
      if (!vis.length) return;
      const m = Math.min(...vis.map(e => e.start));
      this.scroller.scrollTop = Math.max(0, (m - this._o.from - 0.5) * this._hh);
    }
    _reveal(ev) {
      const sc = this.scroller, top = (ev.start - this._o.from) * this._hh, h = (ev.end - ev.start) * this._hh;
      if (top < sc.scrollTop + 8 || top + h > sc.scrollTop + sc.clientHeight - 8) sc.scrollTo({ top: Math.max(0, top - sc.clientHeight / 3), behavior: 'smooth' });
    }

    _idle() {
      const o = this._o;
      this.stage.classList.remove('wk-click', 'wk-live');
      if (!this._news) { this.state = 'done'; this.stage.classList.add('wk-live'); this.hintEl.className = 'wk-hint off'; return; }
      this.state = 'ready';
      this.stage.classList.toggle('wk-click', o.trigger === 'click');
      this.hintEl.className = 'wk-hint' + (o.hint && o.trigger === 'click' ? '' : ' off');
      this.hintEl.textContent = o.hint;
    }

    play() {
      if (!this._o || this.state !== 'ready') return this._playP || Promise.resolve();
      this._playP = this._play().finally(() => { this._playP = null; });
      return this._playP;
    }
    start() { return this.play(); }
    async _play() {
      const o = this._o, run = ++this._runId, alive = () => run === this._runId;
      this.state = 'playing'; this.hintEl.classList.add('off'); this.stage.classList.remove('wk-click');
      this.dispatchEvent(new CustomEvent('ui-week:start', { bubbles: true }));
      let last = null;
      const news = this.events.filter(e => e.isNew);
      for (let k = 0; k < news.length; k++) {
        this._reveal(news[k]); await wait(250); if (!alive()) return;
        this._drop(news[k]); last = news[k];
        await wait(o.interval); if (!alive()) return;
      }
      const moves = this.events.filter(e => e.moveTo);
      for (let k = 0; k < moves.length; k++) {
        const ev = moves[k];
        if (!ev.card) continue;
        this._reveal(ev); await wait(388); if (!alive()) return;
        this._move(ev); last = ev;
        await wait(o.interval + 388); if (!alive()) return;
      }
      if (o.open && last) { this._open(last); await wait(588); if (!alive()) return; }
      this.state = 'done'; this.stage.classList.add('wk-live');
      const r = this._runTargets();
      if (o.replay && o.replayHint && !this._locked) { this.hintEl.className = 'wk-hint wk-replay'; this.hintEl.textContent = o.replayHint; }
      this.dispatchEvent(new CustomEvent('ui-week:done', { bubbles: true, detail: r }));
    }
    /* 新行程落入：從上方落下、亮一下 */
    _drop(ev) {
      ev.card = this._card(ev); ev.added = true;
      this._layout(ev.day); this._agenda();
      ev.card.animate([{ transform: 'translateY(-28px) scale(.92)' }, { transform: 'translateY(3px) scale(1.02)', offset: 0.7 }, { transform: 'none' }], { duration: 588, easing: 'cubic-bezier(.2,.8,.3,1)' });
      ev.card.animate([{ boxShadow: `0 0 0 3px ${ev.c}` }, { boxShadow: `0 0 0 3px ${ev.c}`, offset: 0.5 }, { boxShadow: `0 0 0 0 ${ev.c}` }], { duration: 1200 });
      this.dispatchEvent(new CustomEvent('ui-week:add', { bubbles: true, detail: { id: ev.id, title: ev.title, day: this._o.days[ev.day], start: this._fmt(ev.start) } }));
    }
    /* 改時段：舊位置留下虛線框，卡片從舊位置滑到新位置 */
    _move(ev) {
      const o = this._o, s = this._s || 1, before = ev.card.getBoundingClientRect();
      const g = document.createElement('div'); g.className = 'wk-ghost'; g.style.setProperty('--c', ev.c);
      g.style.top = ev.card.style.top; g.style.height = ev.card.style.height; g.style.left = ev.card.style.left; g.style.width = ev.card.style.width;
      g.innerHTML = `<span>${esc(o.movedLabel)}</span>${esc(this._fmt(ev.start))} ${esc(ev.title)}`;
      this.cols[ev.day].append(g); ev.ghost = g;
      const oldDay = ev.day;
      ev.day = ev.day1; ev.start = ev.start1; ev.end = ev.end1;
      this._layout(oldDay); if (ev.day !== oldDay) this._layout(ev.day);
      this._agenda();
      const after = ev.card.getBoundingClientRect();
      const dx = (before.left - after.left) / s, dy = (before.top - after.top) / s;
      ev.card.animate([{ transform: `translate(${dx}px, ${dy}px)` }, { transform: 'none' }], { duration: 888, easing: 'cubic-bezier(.5,0,.3,1)' });
      if (ev.page) ev.page.querySelector('.wk-when span').textContent = this._when(ev);
      this.dispatchEvent(new CustomEvent('ui-week:move', { bubbles: true, detail: { id: ev.id, title: ev.title, day: o.days[ev.day], start: this._fmt(ev.start) } }));
    }

    /* 外部加入待命的行程：ids 可以是陣列或逗號分隔；省略時加入下一個 */
    add(ids) {
      if (!this._o) return 0;
      const arr = Array.isArray(ids) ? ids : String(ids == null ? '' : ids).split(/[\s,]+/).filter(Boolean);
      let list = arr.length ? arr.map(s => s.replace(/^#/, '')).map(id => {
        const e = this.events.find(x => x.id === id);
        if (!e) console.warn(`[ui-week] 找不到 id 為「${id}」的 wk-event`); else if (!e.hold) console.warn(`[ui-week] 「${id}」沒有 hold`);
        return e && e.hold && !e.added ? e : null;
      }).filter(Boolean) : this.events.filter(e => e.hold && !e.added).slice(0, 1);
      list.forEach((e, k) => { e.added = true; setTimeout(() => { this._reveal(e); setTimeout(() => this._drop(e), 250); }, k * this._o.interval); });
      if (list.length) { this._locked = true; if (this.hintEl.classList.contains('wk-replay')) this.hintEl.className = 'wk-hint off'; }
      return list.length;
    }
    get heldCount() { return this.events ? this.events.filter(e => e.hold && !e.added).length : 0; }

    _open(ev) {
      this.events.forEach(e => e.card && e.card.classList.toggle('on', e === ev));
      this.drawer.querySelectorAll('.wk-page.on').forEach(p => p.classList.remove('on'));
      ev.page.querySelector('.wk-when span').textContent = this._when(ev);
      ev.page.classList.add('on'); ev.page.scrollTop = 0;
      this.drawer.classList.add('on');
      this.dispatchEvent(new CustomEvent('ui-week:open', { bubbles: true, detail: { id: ev.id, title: ev.title } }));
    }
    openEvent(id) { const e = this.events.find(x => x.id === String(id).replace(/^#/, '')); if (e && e.card) this._open(e); }
    _close() { this.drawer.classList.remove('on'); this.events.forEach(e => e.card && e.card.classList.remove('on')); }

    _click(e) {
      const o = this._o;
      if (this.state === 'ready' && o.trigger === 'click') { this.play(); return; }
      if (e.target.closest('.wk-replay')) { if (this.reset() !== false) this.play(); return; }
      if (e.target.closest('.wk-px')) { this._close(); return; }
      if (e.target.closest('.wk-drawer')) return;
      if (this.state === 'playing') return;
      const c = e.target.closest('.wk-ev, .wk-ag[data-e]');
      if (c) { const ev = this.events[+c.dataset.e]; if (ev && ev.card) { this._reveal(ev); this._open(ev); } return; }
      if (e.target.closest('.wk-col')) this._close();
    }

    reset() {
      if (!this._o) return false;
      if (this._locked) { console.warn('[ui-week] 已經用 add() 加入過行程，不能重來'); return false; }
      this._runId++;
      this._undoTargets();
      if (window.UiBtn && typeof window.UiBtn.reset === 'function') window.UiBtn.reset(this);
      this._close();
      this._place();
      this.events.forEach(ev => { if (ev.page) ev.page.querySelector('.wk-when span').textContent = this._when(ev); });
      this._idle();
      this._scrollFirst();
      this.dispatchEvent(new CustomEvent('ui-week:reset', { bubbles: true }));
      return true;
    }
    get done() { return this.state === 'done'; }

    /* ── 播放完結後：顯示、刪除指定元素。寫 id 可省略 #，也可以寫完整選擇器（如 .tip） ── */
    _targets(list) {
      return String(list || '').split(',').map(s => s.trim()).filter(Boolean).flatMap(s => {
        const sel = /^[#.\[]/.test(s) || /[\s>:~+]/.test(s) ? s : '#' + s;
        try {
          const found = [...document.querySelectorAll(sel)];
          if (!found.length) console.warn(`[ui-week] 找不到「${s}」`);
          return found;
        } catch (e) { console.warn(`[ui-week] 無效的選擇器「${s}」`); return []; }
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

  customElements.define('wk-event', class extends HTMLElement {});
  customElements.define('wk-cat', class extends HTMLElement {});
  customElements.define('ui-week', UiWeek);
  window.UiWeek = { colors: PALETTE, themes: Object.keys(THEMES) };

  const reg = () => { const L = window.LinkWhen; if (L && L.doneEvents && !L.doneEvents['ui-week']) L.doneEvents['ui-week'] = 'ui-week:done'; };
  reg(); customElements.whenDefined('link-when').then(reg);
})();
