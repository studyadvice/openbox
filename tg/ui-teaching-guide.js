/**
 * ui-teaching-guide.js：螢幕錄影用的操作指引欄。
 *
 *   <ui-teaching-guide side="right"></ui-teaching-guide>
 *
 *   <h2 data-teaching-step="1" data-teaching-note="先介紹標題">...</h2>
 *   <text-fx data-teaching-step="2">...</text-fx>
 *   <mark-fx data-teaching-step="3" kind="circle" text="very"></mark-fx>
 *
 * 頁面上任何標籤寫了 data-teaching-step 就收錄成一個步驟，依數字排序（可寫小數，例如 2.5）。
 * 相同數字的多個元素合併成同一步，全部完成才算完成。
 * 元件只在畫面側邊加上指引欄，不改動教材元素的外觀，也不攔截任何事件。
 *
 * 容器 <ui-teaching-guide> 屬性
 *   side           right（預設）或 left
 *   width          指引欄寬度（px），預設 320
 *   title          標題，預設「操作指引」
 *   collapsed      布林：一開始就收合
 *   offset-top     指引欄距離視窗頂端（px），頁面有固定導覽列時使用，預設 0
 *   current-color  目前步驟的顏色，預設 yellow
 *   pending-color  未完成步驟的文字顏色，預設 shell
 *   done-color     已完成步驟的文字顏色（調暗），預設 #5F6059
 *   check-color    勾號與進度條的顏色，預設 green
 *   panel-bg       指引欄底色，預設 bg-alternative（#2D2D2D）
 *   cascade        off：完成某一步時，不自動把前面的步驟也標成完成
 *   hotkeys        off：關閉快捷鍵
 *   key-done       完成目前步驟的按鍵，預設 ctrl+f15
 *   key-undo       取消最後完成的步驟，預設 ctrl+f16
 *   key-toggle     收合或展開指引欄，預設 ctrl+f17
 *                  按鍵寫法不分大小寫與順序：單鍵（f15）、輔助鍵組合（ctrl+shift+f15）、非輔助鍵組合（ctrl+alt+y+f6），
 *                  用 | 寫多組，任一組都有效（ctrl+f15 | ctrl+alt+1）；off 停用這個按鍵
 *   remove-self-when-complete  false：全部步驟完成後，指引欄不自行移除（預設 true，完成後停留片刻再淡出並從頁面移除，
 *                  移除後無法再退回或重設；重新整理後重新建立）
 *   persist        布林：重新整理後保留進度與收合狀態（預設不保留，方便重錄）
 *   scroll         off：點步驟文字時不捲動到該元素
 *   顏色可寫色票名稱（yellow、key、green 等）或色碼。
 *
 * 步驟元素屬性
 *   data-teaching-step  步驟數字
 *   data-teaching-note  指引欄顯示的說明；省略時取元素開頭的文字
 *   data-teaching-done  完成條件，省略時自動判斷（見 README）。可寫多個，以空白分隔，任一個成立就完成：
 *                       auto、click、change、input、ended、toggle、submit、view、view 2000、manual，
 *                       或任何事件名稱（例如 text-fx:end、my-event）
 *
 * 方法：done(n)、undo()、reset()、toggle()
 * 事件：teaching-guide:change、teaching-guide:complete（全部完成、準備移除前，只在 remove-self-when-complete 為 true 時發出）
 * 不使用 Shadow DOM。
 */
(() => {
  'use strict';
  if (customElements.get('ui-teaching-guide')) return;

  const PALETTE = { base:'#0C0D0C', shell:'#C6C7BD', vanilla:'#DBEDD8', yellow:'#E3D322', pink:'#FF91D7', red:'#EF6661', green:'#71CD76', blue:'#5DBAE8', brave:'#4F8BFF', violet:'#B484E8', gray:'#86877F', key:'#51DBCF', calm:'#A3C4BC', quiet:'#8EA4DE', sage:'#96AE76', playful:'#FFA987', urgent:'#FF2E63', energetic:'#B6FF00', dreamy:'#C394CD', salmon:'#FFC88A', 'bg-alternative':'#2D2D2D' };
  const color = (v, d) => { if (!v) return d; const t = String(v).trim(); return PALETTE[t.toLowerCase()] || t; };
  const num = (v, d) => { const n = parseFloat(v); return Number.isFinite(n) ? n : d; };
  /* 兩個實色混成新的實色（不用透明度） */
  const mix = (hex, bg, k) => {
    const p = h => { h = h.replace('#', ''); if (h.length === 3) h = h.split('').map(c => c + c).join(''); return [0, 2, 4].map(i => parseInt(h.slice(i, i + 2), 16)); };
    if (!/^#[0-9a-f]{3}([0-9a-f]{3})?$/i.test(hex) || !/^#[0-9a-f]{3}([0-9a-f]{3})?$/i.test(bg)) return bg;
    const a = p(hex), b = p(bg);
    return '#' + a.map((v, i) => Math.round(v * k + b[i] * (1 - k)).toString(16).padStart(2, '0')).join('');
  };
  const el = (t, c, p) => { const e = document.createElement(t); if (c) e.className = c; if (p) p.append(e); return e; };

  /* ---------- 快捷鍵：單鍵、ctrl+f15、ctrl+alt+y+f6，用 | 寫多組，off 停用 ---------- */
  const MODS = { ctrl: 'ctrl', control: 'ctrl', shift: 'shift', alt: 'alt', option: 'alt', meta: 'meta', cmd: 'meta', command: 'meta', win: 'meta' };
  const ALIAS = { esc: 'escape', del: 'delete', space: ' ', spacebar: ' ', return: 'enter', left: 'arrowleft', right: 'arrowright', up: 'arrowup', down: 'arrowdown' };
  const parseKeys = spec => {
    const s = String(spec == null ? '' : spec).trim();
    if (!s || s.toLowerCase() === 'off') return [];
    return s.split('|').map(b => {
      const m = { ctrl: false, shift: false, alt: false, meta: false }, keys = [];
      b.trim().split('+').map(t => t.trim().toLowerCase()).filter(Boolean).forEach(t => { if (MODS[t]) m[MODS[t]] = true; else keys.push(ALIAS[t] || t); });
      return keys.length ? { m, keys } : null;
    }).filter(Boolean);
  };
  /* 同一個按鍵可能有兩種名稱：e.key（受 Shift 影響）與 e.code 換算的名稱 */
  const keyNames = e => {
    const n = [String(e.key || '').toLowerCase()], c = e.code || '';
    const x = /^Key([A-Z])$/.exec(c) || /^Digit(\d)$/.exec(c) || /^Numpad(\d)$/.exec(c);
    if (x) n.push(x[1].toLowerCase()); else if (/^F\d+$/.test(c)) n.push(c.toLowerCase());
    return n;
  };
  const HELD = new Set();
  let heldReady = false;
  const trackHeld = () => {
    if (heldReady) return;
    heldReady = true;
    document.addEventListener('keydown', e => keyNames(e).forEach(k => HELD.add(k)), true);
    document.addEventListener('keyup', e => keyNames(e).forEach(k => HELD.delete(k)), true);
    window.addEventListener('blur', () => HELD.clear());
  };
  const matchKeys = (binds, e) => {
    const names = keyNames(e);
    return binds.some(b => {
      const loose = !b.m.shift && b.keys.length === 1 && /^[^a-z0-9]$/.test(b.keys[0]);
      if (b.m.ctrl !== e.ctrlKey || b.m.alt !== e.altKey || b.m.meta !== e.metaKey || (!loose && b.m.shift !== e.shiftKey)) return false;
      return b.keys.some(k => names.indexOf(k) >= 0) && b.keys.every(k => names.indexOf(k) >= 0 || HELD.has(k));
    });
  };
  /* 顯示用：只顯示第一組，例如 Ctrl+F15 */
  const showKeys = binds => {
    const b = binds[0];
    if (!b) return '';
    const cap = k => k === ' ' ? 'Space' : k.length === 1 ? k.toUpperCase() : k.charAt(0).toUpperCase() + k.slice(1);
    return ['ctrl', 'alt', 'shift', 'meta'].filter(m => b.m[m]).map(m => ({ ctrl: 'Ctrl', alt: 'Alt', shift: 'Shift', meta: 'Win' })[m]).concat(b.keys.map(cap)).join('+');
  };

  /* text-fx 段落內的效果標籤 */
  const FX_TAGS = ['MARK-FX', 'NOTE-FX', 'ZOOM-FX', 'SWAP-FX', 'INSERT-FX', 'SHAKE-FX', 'GLOW-FX', 'DISSOLVE-FX'];
  const FX_SEL = FX_TAGS.map(t => t.toLowerCase()).join(',');
  const FX_METHODS = ['_fxMark', '_fxNote', '_fxZoom', '_fxSwap', '_fxInsert', '_fxShake', '_fxGlow', '_fxDissolve'];

  /* 讓 text-fx 的每個效果播完時多發出 text-fx:fx-end（只加事件，不改變動畫） */
  customElements.whenDefined('text-fx').then(() => {
    const C = customElements.get('text-fx');
    const P = C && C.prototype;
    if (!P || P.__utgPatched) return;
    P.__utgPatched = true;
    FX_METHODS.forEach(name => {
      const orig = P[name];
      if (typeof orig !== 'function') return;
      P[name] = function (fx, seg, run) {
        const r = orig.apply(this, arguments);
        Promise.resolve(r).then(() => {
          if (run && run.dead) return;
          fx.dispatchEvent(new CustomEvent('text-fx:fx-end', { bubbles: true, detail: { tag: fx.tagName.toLowerCase() } }));
        }, () => {});
        return r;
      };
    });
  });

  const LABEL = { fx: '效果播完', tfx: '動畫播完', seg: '段落出現', inner: '內含動畫播完', media: '播放完畢', change: '輸入完成', input: '開始輸入', toggle: '展開', submit: '送出', click: '點擊', view: '停留畫面', manual: '手動' };

  const STYLE = `
ui-teaching-guide{position:fixed;top:var(--utg-top,0px);bottom:0;z-index:1090;display:block;font-family:system-ui,"Noto Sans TC",sans-serif;font-size:1rem;line-height:1.5;}
ui-teaching-guide.utg-right{right:0;}
ui-teaching-guide.utg-left{left:0;}
ui-teaching-guide *{box-sizing:border-box;}
ui-teaching-guide button{font:inherit;color:inherit;background:none;border:0;padding:0;margin:0;cursor:pointer;text-align:left;}
ui-teaching-guide .utg-panel{width:var(--utg-w,320px);height:100%;display:flex;flex-direction:column;background:var(--utg-bg);color:var(--utg-pending);}
ui-teaching-guide.utg-right .utg-panel{border-left:1px solid var(--utg-line);}
ui-teaching-guide.utg-left .utg-panel{border-right:1px solid var(--utg-line);}
ui-teaching-guide .utg-head{display:flex;align-items:center;gap:10px;padding:12px 16px 10px 16px;}
ui-teaching-guide .utg-toggle{width:30px;height:30px;border-radius:6px;display:flex;align-items:center;justify-content:center;color:var(--utg-pending);border:1px solid var(--utg-line);font-size:1rem;flex:none;}
ui-teaching-guide .utg-toggle:hover{border-color:var(--utg-current);color:var(--utg-current);}
ui-teaching-guide.utg-left .utg-head{flex-direction:row-reverse;}
ui-teaching-guide .utg-title{flex:1;font-weight:700;color:#DBEDD8;font-size:1.05rem;}
ui-teaching-guide .utg-count{color:var(--utg-current);font-variant-numeric:tabular-nums;font-size:0.95rem;}
ui-teaching-guide .utg-bar{height:6px;margin:0 16px 10px 16px;background:var(--utg-line);border-radius:3px;overflow:hidden;}
ui-teaching-guide .utg-bar i{display:block;height:100%;width:0;background:var(--utg-check);transition:width 288ms ease;}
ui-teaching-guide .utg-list{list-style:none;margin:0;padding:6px 10px 10px 10px;flex:1;overflow-y:auto;}
ui-teaching-guide .utg-item{display:flex;align-items:flex-start;gap:10px;padding:8px 8px;margin:0 0 3px 0;border-radius:8px;border:1px solid transparent;transition:background-color 188ms ease,color 188ms ease;}
ui-teaching-guide .utg-mark{flex:none;min-width:38px;height:28px;padding:0 6px;border-radius:15px;white-space:nowrap;border:2px solid currentColor;display:flex;align-items:center;justify-content:center;font-size:0.8rem;font-weight:700;font-variant-numeric:tabular-nums;}
ui-teaching-guide .utg-text{flex:1;min-width:0;display:flex;flex-direction:column;gap:2px;padding:3px 0 0 0;}
ui-teaching-guide .utg-note{word-break:break-word;}
ui-teaching-guide .utg-meta{font-size:0.75rem;color:var(--utg-meta);}
ui-teaching-guide .utg-item.is-pending{color:var(--utg-pending);}
ui-teaching-guide .utg-item.is-current{color:var(--utg-current);background:var(--utg-current-bg);border-color:var(--utg-current);}
ui-teaching-guide .utg-item.is-current .utg-note{font-weight:700;}
ui-teaching-guide .utg-item.is-done{color:var(--utg-done);}
ui-teaching-guide .utg-item.is-done .utg-mark{border-color:var(--utg-check);background:var(--utg-check);color:var(--utg-bg);}
ui-teaching-guide .utg-item.is-done .utg-meta{color:var(--utg-done);}
ui-teaching-guide .utg-item.is-missing .utg-note{text-decoration:line-through;}
ui-teaching-guide .utg-text:hover .utg-note{text-decoration:underline;}
ui-teaching-guide .utg-alerts{padding:0 12px;}
ui-teaching-guide .utg-alerts .alert{margin:0 0 10px 0;padding:8px 12px;border-radius:6px;font-size:0.85rem;border:1px solid;}
ui-teaching-guide .utg-alerts .alert-success{background:#1F2E20;border-color:#71CD76;color:#DBEDD8;}
ui-teaching-guide .utg-alerts .alert-info{background:#1C2A31;border-color:#5DBAE8;color:#DBEDD8;}
ui-teaching-guide .utg-foot{display:flex;align-items:center;justify-content:space-between;flex-wrap:wrap;gap:8px 10px;padding:10px 16px 12px 16px;border-top:1px solid var(--utg-line);font-size:0.8rem;color:var(--utg-meta);}
ui-teaching-guide .utg-reset{border:1px solid var(--utg-line);border-radius:6px;padding:3px 12px;color:var(--utg-pending);}
ui-teaching-guide .utg-reset:hover{border-color:#EF6661;color:#EF6661;}
ui-teaching-guide .utg-keys{display:flex;flex-wrap:wrap;gap:3px 8px;}
ui-teaching-guide .utg-keys kbd{font-family:inherit;border:1px solid var(--utg-line);border-radius:3px;padding:0 5px;margin:0 2px;color:var(--utg-pending);}
ui-teaching-guide .utg-strip{display:none;width:36px;height:100%;background:var(--utg-bg);flex-direction:column;align-items:center;gap:12px;padding:12px 0;}
ui-teaching-guide.utg-right .utg-strip{border-left:1px solid var(--utg-line);}
ui-teaching-guide.utg-left .utg-strip{border-right:1px solid var(--utg-line);}
ui-teaching-guide .utg-strip .utg-arrow{color:var(--utg-pending);font-size:1rem;}
ui-teaching-guide .utg-strip .utg-vcount{writing-mode:vertical-rl;color:var(--utg-current);font-variant-numeric:tabular-nums;font-size:0.9rem;}
ui-teaching-guide .utg-strip .utg-vbar{flex:1;width:6px;background:var(--utg-line);border-radius:3px;overflow:hidden;display:flex;flex-direction:column;}
ui-teaching-guide .utg-strip .utg-vbar i{display:block;width:100%;height:0;background:var(--utg-check);transition:height 288ms ease;}
ui-teaching-guide .utg-strip:hover .utg-arrow{color:var(--utg-current);}
ui-teaching-guide.utg-collapsed .utg-panel{display:none;}
ui-teaching-guide.utg-collapsed .utg-strip{display:flex;}
ui-teaching-guide .utg-empty{padding:16px;color:var(--utg-meta);font-size:0.9rem;}
`;

  let styled = false;
  const injectStyle = () => {
    if (styled) return;
    styled = true;
    const s = document.createElement('style');
    s.setAttribute('data-ui-teaching-guide', '');
    s.textContent = STYLE;
    document.head.appendChild(s);
  };

  class UiTeachingGuide extends HTMLElement {
    connectedCallback() {
      if (this._ready) return;
      const go = () => { if (this.isConnected && !this._ready) this._init(); };
      if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', go, { once: true });
      else go();
    }

    disconnectedCallback() {
      if (!this._ready) return;
      this._ready = false;
      if (this._mo) this._mo.disconnect();
      if (this._io) this._io.disconnect();
      this._timers.forEach(clearTimeout);
      this._types.forEach(t => document.removeEventListener(t, this._onEvent, true));
      document.removeEventListener('keydown', this._onKey, true);
      this.innerHTML = '';
    }

    /* ---------- 初始化 ---------- */
    _init() {
      injectStyle();
      this._ready = true;
      this._steps = [];
      this._done = new Set();      /* 已完成的步驟（以數字字串為 key） */
      this._order = [];            /* 完成順序，給 undo 用 */
      this._types = new Set();     /* 目前監聽的事件 */
      this._timers = new Set();
      this._sig = '';
      this._onEvent = this._onEvent.bind(this);
      this._onKey = this._onKey.bind(this);

      const a = n => this.getAttribute(n);
      this._side = (a('side') || 'right').toLowerCase() === 'left' ? 'left' : 'right';
      this._cascade = (a('cascade') || '').toLowerCase() !== 'off';
      this._hotkeys = (a('hotkeys') || '').toLowerCase() !== 'off';
      this._scroll = (a('scroll') || '').toLowerCase() !== 'off';
      this._removeWhenComplete = !['false', 'off', 'no', '0'].includes((a('remove-self-when-complete') || '').trim().toLowerCase());
      this._persist = this.hasAttribute('persist');
      const kv = (n, d) => this.hasAttribute(n) ? a(n) : d;
      this._keys = { done: parseKeys(kv('key-done', 'ctrl+f15')), undo: parseKeys(kv('key-undo', 'ctrl+f16')), toggle: parseKeys(kv('key-toggle', 'ctrl+f17')) };
      this._storeKey = 'ui-teaching-guide:' + location.pathname + ':' + (this.id || '');

      const bg = color(a('panel-bg'), '#2D2D2D');
      const cur = color(a('current-color'), '#E3D322');
      const st = this.style;
      st.setProperty('--utg-w', num(a('width'), 320) + 'px');
      st.setProperty('--utg-top', num(a('offset-top'), 0) + 'px');
      st.setProperty('--utg-bg', bg);
      st.setProperty('--utg-current', cur);
      st.setProperty('--utg-current-bg', mix(cur, bg, 0.13));
      st.setProperty('--utg-pending', color(a('pending-color'), '#C6C7BD'));
      st.setProperty('--utg-done', color(a('done-color'), '#5F6059'));
      st.setProperty('--utg-check', color(a('check-color'), '#71CD76'));
      st.setProperty('--utg-line', mix('#C6C7BD', bg, 0.18));
      st.setProperty('--utg-meta', '#86877F');

      this.classList.add('utg', 'utg-' + this._side);
      this._build();

      let collapsed = this.hasAttribute('collapsed');
      if (this._persist) {
        try {
          const saved = JSON.parse(localStorage.getItem(this._storeKey) || 'null');
          if (saved) {
            (saved.done || []).forEach(k => this._done.add(k));
            this._order = (saved.order || []).filter(k => this._done.has(k));
            if (typeof saved.collapsed === 'boolean') collapsed = saved.collapsed;
          }
        } catch (e) { /* localStorage 無法使用時略過 */ }
      }
      this.classList.toggle('utg-collapsed', collapsed);

      if (this._hotkeys) { trackHeld(); document.addEventListener('keydown', this._onKey, true); }
      this._scan();

      this._mo = new MutationObserver(muts => {
        if (muts.every(m => this.contains(m.target))) return;
        this._later(() => this._scan(), 188, 'scan');
      });
      this._mo.observe(document.body, { subtree: true, childList: true, attributes: true, attributeFilter: ['data-teaching-step', 'data-teaching-note', 'data-teaching-done'] });
    }

    _later(fn, ms, id) {
      if (id && this['_t_' + id]) return;
      const t = setTimeout(() => { this._timers.delete(t); if (id) this['_t_' + id] = 0; if (this._ready) fn(); }, ms);
      this._timers.add(t);
      if (id) this['_t_' + id] = t;
    }

    _build() {
      this.innerHTML = '';
      const right = this._side === 'right';
      const panel = el('div', 'utg-panel', this);
      const head = el('div', 'utg-head', panel);
      this._toggleBtn = el('button', 'utg-toggle', head);
      this._toggleBtn.type = 'button';
      this._toggleBtn.title = '收合';
      this._toggleBtn.textContent = right ? '›' : '‹';
      el('div', 'utg-title', head).textContent = this.getAttribute('title') || '操作指引';
      this._countEl = el('div', 'utg-count', head);
      this._barEl = el('i', '', el('div', 'utg-bar', panel));
      this._listEl = el('ol', 'utg-list', panel);
      this._alertEl = el('div', 'utg-alerts', panel);
      const foot = el('div', 'utg-foot', panel);
      const reset = el('button', 'utg-reset', foot);
      reset.type = 'button';
      reset.textContent = '全部重設';
      if (this._hotkeys) {
        const k = el('span', 'utg-keys', foot);
        const kb = (label, b) => { const t = showKeys(b); return t ? '<span>' + label + '<kbd>' + t.replace(/&/g, '&amp;').replace(/</g, '&lt;') + '</kbd></span>' : ''; };
        k.innerHTML = kb('完成', this._keys.done) + kb('退回', this._keys.undo) + kb('收合', this._keys.toggle);
      }

      const strip = el('button', 'utg-strip', this);
      strip.type = 'button';
      strip.title = '展開指引';
      el('span', 'utg-arrow', strip).textContent = right ? '‹' : '›';
      this._vcountEl = el('span', 'utg-vcount', strip);
      this._vbarEl = el('i', '', el('span', 'utg-vbar', strip));

      this._toggleBtn.addEventListener('click', () => this.toggle());
      strip.addEventListener('click', () => this.toggle());
      reset.addEventListener('click', () => this.reset());
      this._listEl.addEventListener('click', e => {
        const li = e.target.closest('.utg-item');
        if (!li) return;
        const step = this._steps.find(s => s.key === li.dataset.key);
        if (!step) return;
        if (e.target.closest('.utg-mark')) {
          if (this._done.has(step.key)) this._unmark(step.key); else this._complete(step.key);
        } else if (e.target.closest('.utg-text') && this._scroll) {
          const t = step.items.map(i => i.el).find(x => x.isConnected);
          if (t) t.scrollIntoView({ behavior: 'smooth', block: 'center' });
        }
      });
    }

    /* ---------- 收錄步驟 ---------- */
    _scan() {
      const nodes = Array.from(document.querySelectorAll('[data-teaching-step]')).filter(n => !this.contains(n));
      const sig = nodes.map((n, i) => i + '|' + n.getAttribute('data-teaching-step') + '|' + (n.getAttribute('data-teaching-done') || '') + '|' + (n.getAttribute('data-teaching-note') || '')).join('\n');
      const same = sig === this._sig && this._steps.every(s => s.items.every(i => i.el.isConnected)) && nodes.every(n => this._steps.some(s => s.items.some(i => i.el === n)));
      if (same) { this._refreshNotes(); return; }
      this._sig = sig;

      const old = new Map();
      this._steps.forEach(s => s.items.forEach(i => old.set(i.el, i.hit)));

      const map = new Map();
      nodes.forEach((n, idx) => {
        const v = num(n.getAttribute('data-teaching-step'), NaN);
        if (!Number.isFinite(v)) return;
        const key = String(v);
        if (!map.has(key)) map.set(key, { key, value: v, first: idx, items: [] });
        map.get(key).items.push(this._arm(n, old.get(n)));
      });
      this._steps = Array.from(map.values()).sort((a, b) => a.value - b.value || a.first - b.first);
      this._listen();
      this._render();
    }

    /* 依元素決定完成條件 */
    _arm(n, prevHit) {
      const item = { el: n, hit: prevHit || null, rules: [], labels: [] };
      const spec = (n.getAttribute('data-teaching-done') || 'auto').trim().split(/\s+/).filter(Boolean);
      let viewMs = 1200;
      spec.forEach(t => { if (/^\d+(\.\d+)?$/.test(t)) viewMs = num(t, viewMs); });
      const words = spec.filter(t => !/^\d+(\.\d+)?$/.test(t));
      if (!words.length) words.push('auto');

      const inside = e => e.target === n || (e.target instanceof Node && n.contains(e.target));
      const add = (type, test, label) => { item.rules.push({ type, test }); if (label && item.labels.indexOf(label) < 0) item.labels.push(label); };

      words.forEach(w => {
        const lw = w.toLowerCase();
        if (lw === 'auto') this._auto(n, item, add, inside);
        else if (lw === 'manual') { if (item.labels.indexOf(LABEL.manual) < 0) item.labels.push(LABEL.manual); }
        else if (lw === 'view') { item.view = viewMs; item.labels.push(LABEL.view); }
        else if (lw === 'click') add('click', inside, LABEL.click);
        else if (lw === 'change') add('change', inside, LABEL.change);
        else if (lw === 'input') add('input', inside, LABEL.input);
        else if (lw === 'ended') add('ended', inside, LABEL.media);
        else if (lw === 'toggle') add('toggle', e => inside(e) && e.target.open, LABEL.toggle);
        else if (lw === 'submit') add('submit', inside, LABEL.submit);
        else add(w, inside, w);
      });
      return item;
    }

    _auto(n, item, add, inside) {
      const tag = n.tagName;
      const tf = n.closest('text-fx');

      /* text-fx 本身 */
      if (tag === 'TEXT-FX') { add('text-fx:end', e => e.target === n, LABEL.tfx); return; }

      /* 段落內的效果標籤：這個效果播完（或整個 text-fx 播完） */
      if (FX_TAGS.indexOf(tag) >= 0 && tf) {
        add('text-fx:fx-end', e => e.target === n, LABEL.fx);
        add('text-fx:end', e => e.target === tf);
        return;
      }

      /* 內含 text-fx：全部播完 */
      const inner = Array.from(n.querySelectorAll('text-fx'));
      if (inner.length) {
        const hit = new Set();
        add('text-fx:end', e => { if (inner.indexOf(e.target) < 0) return false; hit.add(e.target); return hit.size >= inner.length; }, LABEL.inner);
        return;
      }

      /* text-fx 的虛擬段落 */
      if (tf && n.parentElement === tf) {
        const fxs = Array.from(n.querySelectorAll(FX_SEL)).filter(f => f.closest('text-fx') === tf);
        if (fxs.length) {
          const hit = new Set();
          add('text-fx:fx-end', e => { if (fxs.indexOf(e.target) < 0) return false; hit.add(e.target); return hit.size >= fxs.length; }, LABEL.fx);
        } else {
          let idx = -1;
          add('text-fx:seg', e => {
            if (e.target !== tf || !e.detail) return false;
            if (e.detail.el === n) { idx = e.detail.index; return false; }
            return idx >= 0 && e.detail.index > idx;
          }, LABEL.seg);
        }
        add('text-fx:end', e => e.target === tf);
        return;
      }

      /* 影音 */
      if (tag === 'VIDEO' || tag === 'AUDIO' || n.querySelector('video,audio')) { add('ended', inside, LABEL.media); return; }
      /* 表單欄位 */
      if (tag === 'INPUT' || tag === 'TEXTAREA' || tag === 'SELECT') {
        const ty = (n.type || '').toLowerCase();
        if (ty === 'button' || ty === 'submit' || ty === 'reset') add('click', inside, LABEL.click);
        else add('change', inside, LABEL.change);
        return;
      }
      if (tag === 'DETAILS') { add('toggle', e => e.target === n && n.open, LABEL.toggle); return; }
      if (tag === 'FORM') { add('submit', inside, LABEL.submit); add('click', e => inside(e) && !!e.target.closest('button,[type=submit],[type=button]')); return; }
      /* 其他元素：在元素內點擊 */
      add('click', inside, LABEL.click);
    }

    /* ---------- 事件監聽（document 捕獲階段，只觀察，不攔截） ---------- */
    _listen() {
      const need = new Set();
      this._steps.forEach(s => s.items.forEach(i => i.rules.forEach(r => need.add(r.type))));
      this._types.forEach(t => { if (!need.has(t)) { document.removeEventListener(t, this._onEvent, true); this._types.delete(t); } });
      need.forEach(t => { if (!this._types.has(t)) { document.addEventListener(t, this._onEvent, { capture: true, passive: true }); this._types.add(t); } });

      if (this._io) this._io.disconnect();
      const views = [];
      this._steps.forEach(s => s.items.forEach(i => { if (i.view != null) views.push(i); }));
      if (!views.length || !('IntersectionObserver' in window)) return;
      this._io = new IntersectionObserver(entries => {
        entries.forEach(en => {
          const it = views.find(v => v.el === en.target);
          if (!it) return;
          const vh = window.innerHeight || 1;
          const seen = en.isIntersecting && (en.intersectionRatio >= 0.6 || en.intersectionRect.height >= vh * 0.5);
          if (seen && !it.viewTimer) {
            it.viewTimer = setTimeout(() => { it.viewTimer = 0; this._hit(it); }, it.view);
          } else if (!seen && it.viewTimer) {
            clearTimeout(it.viewTimer);
            it.viewTimer = 0;
          }
        });
      }, { threshold: [0, 0.3, 0.6, 1] });
      views.forEach(v => this._io.observe(v.el));
    }

    _onEvent(e) {
      if (e.target instanceof Node && this.contains(e.target)) return;
      this._steps.forEach(s => {
        if (this._done.has(s.key)) return;
        s.items.forEach(i => {
          if (i.hit) return;
          if (i.rules.some(r => r.type === e.type && r.test(e))) this._hit(i);
        });
      });
    }

    _hit(item) {
      if (item.hit) return;
      item.hit = true;
      const step = this._steps.find(s => s.items.indexOf(item) >= 0);
      if (!step || this._done.has(step.key)) return;
      if (step.items.every(i => i.hit || !i.el.isConnected)) this._complete(step.key);
      else this._render();
    }

    /* ---------- 完成、退回、重設 ---------- */
    _complete(key) {
      const idx = this._steps.findIndex(s => s.key === key);
      if (idx < 0) return;
      const keys = this._cascade ? this._steps.slice(0, idx + 1).map(s => s.key) : [key];
      keys.forEach(k => { if (!this._done.has(k)) { this._done.add(k); this._order.push(k); } });
      this._changed();
      this._maybeRemove();
    }

    /* 全部步驟完成：停留片刻讓「全部步驟完成」的提示看得到，再淡出並移除指引欄。
       停留期間如果退回了步驟就取消；只有「操作完成」才會觸發，重新整理後還原的進度（persist）不會 */
    _maybeRemove() {
      if (!this._removeWhenComplete || this._removing) return;
      if (!this._steps.length || this._steps.some(s => !this._done.has(s.key))) return;
      this._removing = true;
      this.dispatchEvent(new CustomEvent('teaching-guide:complete', { bubbles: true, detail: { total: this._steps.length } }));
      this._later(() => {
        this._removing = false;
        if (!this._steps.length || this._steps.some(s => !this._done.has(s.key))) return;
        const gone = () => { if (this.isConnected) this.remove(); };
        if (this.animate) {
          const an = this.animate([{ opacity: 1 }, { opacity: 0 }], { duration: 500, easing: 'ease', fill: 'forwards' });
          an.onfinish = gone;
          setTimeout(gone, 560);
        } else gone();
      }, 1888);
    }

    _unmark(key) {
      this._done.delete(key);
      this._order = this._order.filter(k => k !== key);
      const s = this._steps.find(x => x.key === key);
      if (s) s.items.forEach(i => { i.hit = null; });
      this._changed();
    }

    done(n) {
      if (n == null) { const cur = this._current(); if (cur) this._complete(cur.key); return; }
      this._complete(String(num(n, NaN)));
    }

    undo() {
      const k = this._order[this._order.length - 1];
      if (k) this._unmark(k);
    }

    reset() {
      this._done.clear();
      this._order = [];
      this._steps.forEach(s => s.items.forEach(i => { i.hit = null; }));
      this._changed();
      this._alert('info', '已全部重設。', 1888);
    }

    toggle(force) {
      const c = typeof force === 'boolean' ? force : !this.classList.contains('utg-collapsed');
      this.classList.toggle('utg-collapsed', c);
      this._save();
    }

    _current() { return this._steps.find(s => !this._done.has(s.key)) || null; }

    _changed() {
      this._render();
      this._save();
      this.dispatchEvent(new CustomEvent('teaching-guide:change', { bubbles: true, detail: { done: this._steps.filter(s => this._done.has(s.key)).length, total: this._steps.length } }));
    }

    _save() {
      if (!this._persist) return;
      try { localStorage.setItem(this._storeKey, JSON.stringify({ done: Array.from(this._done), order: this._order, collapsed: this.classList.contains('utg-collapsed') })); } catch (e) { /* 略過 */ }
    }

    _onKey(e) {
      if (e.isComposing || e.repeat) return;
      const t = e.target;
      if (t && (t.isContentEditable || /^(INPUT|TEXTAREA|SELECT)$/.test(t.tagName))) return;
      let act = null;
      if (matchKeys(this._keys.done, e)) act = () => this.done();
      else if (matchKeys(this._keys.undo, e)) act = () => this.undo();
      else if (matchKeys(this._keys.toggle, e)) act = () => this.toggle();
      if (!act) return;
      e.preventDefault();
      act();
    }

    /* ---------- 畫面 ---------- */
    _noteOf(step) {
      for (const i of step.items) {
        const v = i.el.getAttribute('data-teaching-note');
        if (v) return v;
      }
      const n = step.items[0].el;
      if (FX_TAGS.indexOf(n.tagName) >= 0 && n.getAttribute('text')) return n.tagName.toLowerCase() + '：' + n.getAttribute('text');
      const txt = (n.getAttribute('aria-label') || n.getAttribute('title') || n.textContent || n.getAttribute('placeholder') || '').replace(/\s+/g, ' ').trim();
      if (txt) return txt.length > 36 ? txt.slice(0, 36) + '…' : txt;
      return '<' + n.tagName.toLowerCase() + '>';
    }

    _refreshNotes() {
      if (!this._listEl) return;
      this._steps.forEach(s => {
        const li = this._listEl.querySelector('.utg-item[data-key="' + CSS.escape(s.key) + '"] .utg-note');
        if (li) { const t = this._noteOf(s); if (li.textContent !== t) li.textContent = t; }
      });
    }

    _render() {
      const list = this._listEl;
      list.innerHTML = '';
      const cur = this._current();
      if (!this._steps.length) {
        el('li', 'utg-empty', list).textContent = '頁面上還沒有 data-teaching-step。';
      }
      let curLi = null;
      this._steps.forEach(s => {
        const done = this._done.has(s.key);
        const li = el('li', 'utg-item ' + (done ? 'is-done' : s === cur ? 'is-current' : 'is-pending'), list);
        if (s.items.every(i => !i.el.isConnected)) li.classList.add('is-missing');
        li.dataset.key = s.key;
        const mark = el('button', 'utg-mark', li);
        mark.type = 'button';
        mark.title = done ? '改回未完成' : '標記完成';
        mark.textContent = done ? '✓' : s.key;
        const txt = el('button', 'utg-text', li);
        txt.type = 'button';
        el('span', 'utg-note', txt).textContent = this._noteOf(s);
        const labels = [];
        s.items.forEach(i => i.labels.forEach(l => { if (labels.indexOf(l) < 0) labels.push(l); }));
        let meta = (done ? '步驟 ' + s.key + '，' : '') + (labels.join('、') || LABEL.manual);
        if (s.items.length > 1) meta += '（' + s.items.filter(i => i.hit).length + ' / ' + s.items.length + '）';
        el('span', 'utg-meta', txt).textContent = meta;
        if (s === cur) curLi = li;
      });

      const total = this._steps.length;
      const n = this._steps.filter(s => this._done.has(s.key)).length;
      const pct = total ? (n / total * 100) : 0;
      this._countEl.textContent = n + ' / ' + total;
      this._vcountEl.textContent = n + ' / ' + total;
      this._barEl.style.width = pct + '%';
      this._vbarEl.style.height = pct + '%';

      if (curLi) {
        const top = curLi.offsetTop - list.clientHeight / 2 + curLi.offsetHeight / 2;
        list.scrollTo({ top: Math.max(0, top), behavior: 'smooth' });
      }

      const allDone = total > 0 && n === total;
      if (allDone && !this._wasAllDone) this._alert('success', '全部步驟完成。');
      if (!allDone && this._doneAlert) { this._doneAlert.remove(); this._doneAlert = null; }
      this._wasAllDone = allDone;
    }

    /* Bootstrap alert 樣式的提示（沒有載入 Bootstrap 時用內建樣式） */
    _alert(kind, text, ms) {
      const a = el('div', 'alert alert-' + kind, this._alertEl);
      a.setAttribute('role', 'alert');
      a.textContent = text;
      if (kind === 'success') { if (this._doneAlert) this._doneAlert.remove(); this._doneAlert = a; }
      if (ms) this._later(() => a.remove(), ms);
    }
  }

  customElements.define('ui-teaching-guide', UiTeachingGuide);
  window.UiTeachingGuide = UiTeachingGuide;
})();
