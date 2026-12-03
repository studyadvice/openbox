/* ui-toast-beyond.js
 * 通知面板 <ui-toast-panel>：固定在畫面角落的鈴鐺，點開是通知紀錄抽屜。
 * ui-toast.js 跳出的每一則提示都會記進 localStorage，重新整理或換頁後仍然看得到。
 *
 *   <ui-toast-panel></ui-toast-panel>
 *   <ui-toast-panel position="bottom-right" frame="map" frame-color="key"></ui-toast-panel>
 *
 * 需要：ui-toast.js（發出 ui-toast:show 事件的版本）。
 * 選用：ui-frame.js，寫了 frame 屬性時抽屜外圈加框。
 * 不想記錄的提示，在觸發元素加 toast-history="false"，或 UiToast.show(msg, { history: false })。
 */
(() => {
  'use strict';
  if (customElements.get('ui-toast-panel')) return;

  const PALETTE = {
    base: '#0C0D0C', shell: '#C6C7BD', vanilla: '#DBEDD8', yellow: '#E3D322',
    brave: '#4F8BFF', pink: '#FF91D7', red: '#EF6661', green: '#71CD76',
    blue: '#5DBAE8', violet: '#B484E8', gray: '#86877F', key: '#51DBCF',
    calm: '#A3C4BC', quiet: '#8EA4DE', sage: '#96AE76', playful: '#FFA987', urgent: '#FF2E63',
    energetic: '#B6FF00', dreamy: '#C394CD', salmon: '#FFC88A', 'bg-alternative': '#2D2D2D'
  };
  const PREFIX = 'uitoast-history:';
  const POSITIONS = ['top-right', 'top-left', 'bottom-right', 'bottom-left'];
  const ATTRS = ['position', 'theme', 'width', 'height', 'heading', 'storage-key', 'max',
    'frame', 'frame-color', 'frame-color-2', 'frame-width', 'frame-icon', 'frame-spacing', 'frame-padding', 'frame-radius'];
  const HAS_POPOVER = 'showPopover' in HTMLElement.prototype;
  const BELL = '<svg viewBox="0 0 16 16" width="22" height="22" fill="currentColor" aria-hidden="true"><path d="M8 16a2 2 0 0 0 2-2H6a2 2 0 0 0 2 2m.995-14.901a1 1 0 1 0-1.99 0A5 5 0 0 0 3 6c0 1.098-.5 6-2 7h14c-1.5-1-2-5.902-2-7 0-2.42-1.72-4.44-4.005-4.901"/></svg>';

  const warn = m => console.warn('[ui-toast-beyond] ' + m);
  const color = v => {
    const t = String(v || '').trim(), k = t.toLowerCase();
    return PALETTE[k] || t;
  };
  const len = v => {
    const t = String(v).trim();
    return /^\d*\.?\d+$/.test(t) ? t + 'px' : t;
  };
  const mk = (tag, cls, html) => {
    const n = document.createElement(tag);
    if (cls) n.className = cls;
    if (html != null) n.innerHTML = html;
    return n;
  };

  const CSS = `
ui-toast-panel{display:contents;}
.utp-root{position:fixed;inset:auto;margin:0;padding:0;border:0;background:transparent;color:#C6C7BD;overflow:visible;
  width:max-content;height:auto;display:flex;flex-direction:column;gap:10px;z-index:2000000000;font-family:inherit;}
.utp-top-right{top:16px;right:16px;align-items:flex-end;}
.utp-top-left{top:16px;left:16px;align-items:flex-start;}
.utp-bottom-right{bottom:16px;right:16px;align-items:flex-end;flex-direction:column-reverse;}
.utp-bottom-left{bottom:16px;left:16px;align-items:flex-start;flex-direction:column-reverse;}
.utp-bell{position:relative;width:50px;height:50px;border-radius:50%;border:1px solid var(--utp-c);background:#2D2D2D;color:var(--utp-c);
  display:flex;align-items:center;justify-content:center;cursor:pointer;padding:0;transition:background .2s ease,color .2s ease;}
.utp-bell:hover,.utp-root[data-open] .utp-bell{background:var(--utp-c);color:#0C0D0C;}
.utp-badge{position:absolute;top:-6px;right:-6px;min-width:22px;height:22px;padding:0 6px;border-radius:11px;background:#EF6661;color:#0C0D0C;
  font-size:.75rem;font-weight:700;line-height:22px;text-align:center;box-sizing:border-box;}
.utp-badge[hidden]{display:none;}
.utp-drawer{box-sizing:border-box;width:var(--utp-w, 380px);max-width:calc(100vw - 32px);max-height:var(--utp-h, calc(100vh - 110px));
  background:#2D2D2D;border:1px solid #86877F;border-radius:12px;display:flex;flex-direction:column;animation:utp-in .2s ease;}
.utp-drawer[hidden]{display:none;}
.utp-drawer[data-framed]{border:0;}
@keyframes utp-in{from{opacity:0;transform:translateY(-6px);}to{opacity:1;transform:none;}}
.utp-bottom-right .utp-drawer,.utp-bottom-left .utp-drawer{animation-name:utp-in-up;}
@keyframes utp-in-up{from{opacity:0;transform:translateY(6px);}to{opacity:1;transform:none;}}
.utp-drawer > .utp-body,.utp-drawer > ui-frame{flex:1 1 auto;min-height:0;display:flex;flex-direction:column;}
.utp-drawer > .utp-body{padding:16px;}
.utp-head{flex:none;display:flex;align-items:center;gap:8px;margin:0 0 12px 0;}
.utp-title{font-weight:700;font-size:1.1rem;color:#DBEDD8;}
.utp-count{color:#86877F;font-size:.8rem;}
.utp-clear{margin-left:auto;background:#0C0D0C;color:#C6C7BD;border:1px solid #86877F;border-radius:6px;padding:3px 10px;font:inherit;font-size:.8rem;cursor:pointer;}
.utp-clear:hover{border-color:#EF6661;color:#EF6661;}
.utp-clear:disabled{color:#86877F;border-color:#2D2D2D;cursor:default;}
.utp-list{flex:1 1 auto;min-height:0;overflow-y:auto;display:flex;flex-direction:column;gap:8px;padding:0 2px 0 0;}
.utp-empty{margin:0;padding:20px 0;text-align:center;color:#86877F;font-size:.9rem;}
.utp-item{display:grid;grid-template-columns:auto minmax(0,1fr) auto;align-items:start;gap:10px;background:#0C0D0C;border:1px solid #0C0D0C;
  border-left:3px solid var(--utp-ic);border-radius:6px;padding:10px 10px 10px 12px;}
.utp-item:hover{border-color:var(--utp-ic);}
.utp-item > .bi{color:var(--utp-ic);font-size:1rem;line-height:1.5;}
.utp-main{min-width:0;cursor:pointer;}
.utp-text{color:#C6C7BD;font-size:.95rem;line-height:1.5;overflow-wrap:anywhere;}
.utp-item[data-fresh] .utp-text{color:#DBEDD8;font-weight:700;}
.utp-text a{color:#5DBAE8;}
.utp-text a:hover{color:#51DBCF;}
.utp-time{margin:2px 0 0 0;color:#86877F;font-size:.75rem;display:flex;align-items:center;gap:6px;}
.utp-item[data-fresh] .utp-time::before{content:'';width:6px;height:6px;border-radius:50%;background:#51DBCF;}
.utp-del{background:none;border:0;color:#86877F;cursor:pointer;font-size:1.1rem;line-height:1;padding:0 2px;font-weight:700;}
.utp-del:hover{color:#EF6661;}
/* 提示和鈴鐺在同一角時，提示讓開鈴鐺 */
html[data-utp-top-right] .utoast-stack.utoast-top-right{top:76px;}
html[data-utp-top-left] .utoast-stack.utoast-top-left{top:76px;}
html[data-utp-bottom-right] .utoast-stack.utoast-bottom-right{bottom:76px;}
html[data-utp-bottom-left] .utoast-stack.utoast-bottom-left{bottom:76px;}
`;

  (function injectStyle() {
    if (document.getElementById('ui-toast-beyond-style')) return;
    const s = mk('style');
    s.id = 'ui-toast-beyond-style';
    s.textContent = CSS;
    (document.head || document.documentElement).appendChild(s);
  })();

  /* ---------- HTML 白名單：只留簡單的文字標籤，其餘拆掉只留文字 ---------- */

  const KEEP = new Set(['B', 'STRONG', 'I', 'EM', 'U', 'BR', 'SPAN', 'CODE', 'SMALL', 'MARK', 'SUB', 'SUP', 'A']);
  const DROP = new Set(['SCRIPT', 'STYLE', 'IFRAME', 'OBJECT', 'EMBED', 'TEMPLATE', 'SVG', 'MATH', 'LINK', 'META']);

  const sanitize = html => {
    const tpl = document.createElement('template');
    tpl.innerHTML = String(html || '');
    const walk = node => {
      [...node.childNodes].forEach(n => {
        if (n.nodeType === 3) return;
        if (n.nodeType !== 1) { n.remove(); return; }
        if (DROP.has(n.tagName)) { n.remove(); return; }
        walk(n);
        if (!KEEP.has(n.tagName)) { n.replaceWith(...n.childNodes); return; }
        const cls = n.getAttribute('class') || '';
        const href = n.getAttribute('href') || '';
        [...n.attributes].forEach(at => n.removeAttribute(at.name));
        if (n.tagName === 'I' && /^bi(\s+bi-[\w-]+)+$/.test(cls.trim())) n.setAttribute('class', cls.trim());
        if (n.tagName === 'A' && /^(https?:\/\/|\/|\.\/|#)/i.test(href.trim())) {
          n.setAttribute('href', href.trim());
          n.setAttribute('target', '_blank');
          n.setAttribute('rel', 'noopener');
        }
      });
    };
    walk(tpl.content);
    return tpl.innerHTML;
  };

  /* ---------- 儲存：localStorage，失敗時（無痕模式、空間已滿）改記在記憶體 ---------- */

  const mem = {};
  const load = key => {
    try {
      const raw = localStorage.getItem(PREFIX + key);
      if (raw != null) {
        const v = JSON.parse(raw);
        if (Array.isArray(v)) return v;
      }
    } catch (e) { /* 改用記憶體 */ }
    return mem[key] ? mem[key].slice() : [];
  };
  const save = (key, list) => {
    mem[key] = list.slice();
    try { localStorage.setItem(PREFIX + key, JSON.stringify(list)); } catch (e) { /* 只留在記憶體 */ }
  };

  const panels = new Set();
  const panelsOf = key => [...panels].filter(p => p._key === key);
  const refresh = key => panelsOf(key).forEach(p => p._renderList());
  const uid = () => Date.now().toString(36) + Math.random().toString(36).slice(2, 8);

  /* 同一個 storage-key 有多個面板時，只記一次；上限取其中最大的 */
  document.addEventListener('ui-toast:show', e => {
    const d = e.detail || {};
    if (d.history === false) return;
    const keys = new Set([...panels].map(p => p._key));
    keys.forEach(key => {
      const ps = panelsOf(key);
      const max = Math.max(...ps.map(p => p._max));
      const open = ps.some(p => p._open);
      const entry = {
        id: uid(),
        text: d.html ? sanitize(d.message) : String(d.message || ''),
        html: !!d.html,
        theme: d.theme || '', icon: d.icon || '', variant: d.variant || '', position: d.position || '',
        time: d.time || Date.now(),
        read: open
      };
      const list = load(key);
      list.push(entry);
      while (list.length > max) list.shift();
      save(key, list);
      ps.forEach(p => { if (p._open) p._fresh.add(entry.id); });
      refresh(key);
    });
  });

  /* 其他分頁寫入時同步 */
  window.addEventListener('storage', e => {
    if (!e.key || e.key.indexOf(PREFIX) !== 0) return;
    const key = e.key.slice(PREFIX.length);
    delete mem[key];
    refresh(key);
  });

  /* ---------- 時間：固定顯示台灣時間 ---------- */

  const FMT = new Intl.DateTimeFormat('zh-TW', {
    timeZone: 'Asia/Taipei', year: 'numeric', month: '2-digit', day: '2-digit',
    hour: '2-digit', minute: '2-digit', hour12: false
  });
  const parts = t => {
    const o = {};
    FMT.formatToParts(new Date(t)).forEach(p => { o[p.type] = p.value; });
    if (o.hour === '24') o.hour = '00';
    return o;
  };
  const fmtTime = t => {
    const a = parts(t), now = parts(Date.now());
    const hm = a.hour + ':' + a.minute;
    if (a.year === now.year && a.month === now.month && a.day === now.day) return '今天 ' + hm;
    if (a.year === now.year) return a.month + '/' + a.day + ' ' + hm;
    return a.year + '/' + a.month + '/' + a.day + ' ' + hm;
  };

  /* ---------- 元件 ---------- */

  class UiToastPanel extends HTMLElement {
    static get observedAttributes() { return ATTRS; }

    constructor() {
      super();
      this._open = false;
      this._fresh = new Set();
      this._onDoc = e => {
        if (!this._open) return;
        const t = e.target;
        if (this._root && this._root.contains(t)) return;
        if (t && t.closest && t.closest('.utoast-stack,[toast],[toast-target],[toast-keep-panel]')) return;
        this.close();
      };
      this._onKey = e => { if (this._open && e.key === 'Escape') this.close(); };
    }

    connectedCallback() {
      panels.add(this);
      this._build();
      document.addEventListener('pointerdown', this._onDoc, true);
      document.addEventListener('keydown', this._onKey);
    }

    disconnectedCallback() {
      panels.delete(this);
      document.removeEventListener('pointerdown', this._onDoc, true);
      document.removeEventListener('keydown', this._onKey);
      this._markCorner(null);
      if (this._root) this._root.remove();
      this._root = null;
    }

    attributeChangedCallback() { if (this.isConnected && this._root) this._build(); }

    get _key() {
      const k = String(this.getAttribute('storage-key') || '').trim();
      return k || 'default';
    }

    get _max() {
      const n = parseInt(this.getAttribute('max'), 10);
      return n > 0 ? n : 50;
    }

    _markCorner(pos) {
      const de = document.documentElement;
      if (this._corner && this._corner !== pos) {
        const still = [...panels].some(p => p !== this && p._corner === this._corner);
        if (!still) de.removeAttribute('data-utp-' + this._corner);
      }
      this._corner = pos;
      if (pos) de.setAttribute('data-utp-' + pos, '');
    }

    _build() {
      const a = n => this.getAttribute(n);
      let pos = String(a('position') || 'top-right').trim().toLowerCase();
      if (!POSITIONS.includes(pos)) {
        warn('position 可用 ' + POSITIONS.join('、') + '，目前為「' + pos + '」，已改用 top-right');
        pos = 'top-right';
      }
      this._markCorner(pos);

      const wasOpen = this._open;
      if (this._root) this._root.remove();

      const root = mk('div', 'utp-root utp-' + pos);
      root.style.setProperty('--utp-c', color(a('theme')) || PALETTE.key);
      if (a('width')) root.style.setProperty('--utp-w', len(a('width')));
      if (a('height')) root.style.setProperty('--utp-h', len(a('height')));
      if (HAS_POPOVER) root.setAttribute('popover', 'manual');

      const bell = mk('button', 'utp-bell', BELL);
      bell.type = 'button';
      bell.title = '通知紀錄';
      const badge = mk('span', 'utp-badge');
      badge.hidden = true;
      bell.append(badge);
      bell.addEventListener('click', () => this.toggle());

      const drawer = mk('div', 'utp-drawer');
      drawer.hidden = true;

      const head = mk('div', 'utp-head');
      const title = mk('span', 'utp-title');
      title.textContent = a('heading') || '通知紀錄';
      const count = mk('span', 'utp-count');
      const clear = mk('button', 'utp-clear');
      clear.type = 'button';
      clear.textContent = '全部清除';
      clear.addEventListener('click', () => {
        this._fresh.clear();
        save(this._key, []);
        refresh(this._key);
      });
      head.append(title, count, clear);

      const list = mk('div', 'utp-list');

      /* 有 frame 時包進 <ui-frame>；ui-frame.js 晚一點載入也會自動升級 */
      let body;
      const kind = String(a('frame') || '').trim().toLowerCase();
      if (kind && kind !== 'none') {
        body = document.createElement('ui-frame');
        [...this.attributes].forEach(at => {
          if (at.name === 'frame' || at.name.startsWith('frame-')) body.setAttribute(at.name, at.value);
        });
        if (!this.hasAttribute('frame-radius')) body.setAttribute('frame-radius', '12');
        drawer.setAttribute('data-framed', '');
        checkFrame();
      } else {
        body = mk('div', 'utp-body');
      }
      body.append(head, list);
      drawer.append(body);
      root.append(bell, drawer);
      this.append(root);

      this._root = root;
      this._bell = bell;
      this._badge = badge;
      this._drawer = drawer;
      this._list = list;
      this._count = count;
      this._clearBtn = clear;

      if (HAS_POPOVER) { try { root.showPopover(); } catch (e) { /* 忽略 */ } }
      this._open = false;
      if (wasOpen) this.open(true); else this._renderList();
    }

    _renderList() {
      if (!this._list) return;
      const items = load(this._key);
      const unread = items.filter(x => !x.read).length;
      this._badge.hidden = unread === 0;
      this._badge.textContent = unread > 99 ? '99+' : String(unread);
      this._count.textContent = items.length ? '共 ' + items.length + ' 則' : '';
      this._clearBtn.disabled = items.length === 0;
      if (!this._open) return;

      const frag = document.createDocumentFragment();
      if (!items.length) {
        const p = mk('p', 'utp-empty');
        p.textContent = '目前沒有通知';
        frag.append(p);
      }
      items.slice().reverse().forEach(it => {
        const row = mk('div', 'utp-item');
        row.style.setProperty('--utp-ic', it.theme || PALETTE.green);
        if (this._fresh.has(it.id)) row.setAttribute('data-fresh', '');

        const icon = String(it.icon || '');
        if (/^bi-[\w-]+$/.test(icon)) row.append(mk('i', 'bi ' + icon));
        else row.append(mk('i', 'bi bi-dot'));

        const main = mk('div', 'utp-main');
        main.title = '再顯示一次';
        const text = mk('div', 'utp-text');
        if (it.html) text.innerHTML = sanitize(it.text); else text.textContent = it.text;
        const time = mk('div', 'utp-time');
        time.append(document.createTextNode(fmtTime(it.time)));
        main.append(text, time);
        main.addEventListener('click', e => {
          if (e.target.closest('a')) return;
          if (!window.UiToast) { warn('沒有載入 ui-toast.js，無法重新顯示'); return; }
          window.UiToast.show(it.text, {
            theme: it.theme, icon: it.icon, variant: it.variant, position: it.position,
            html: it.html, history: false
          });
        });

        const del = mk('button', 'utp-del', '&times;');
        del.type = 'button';
        del.title = '刪除這則';
        del.addEventListener('click', () => {
          save(this._key, load(this._key).filter(x => x.id !== it.id));
          refresh(this._key);
        });

        row.append(main, del);
        frag.append(row);
      });
      this._list.replaceChildren(frag);
    }

    /* 已開著或重建外框時，沿用「這次才收到」的標記 */
    open(keep) {
      if (!this._root) return;
      const items = load(this._key);
      const prev = (keep === true || this._open) ? [...this._fresh] : [];
      this._fresh = new Set(prev.concat(items.filter(x => !x.read).map(x => x.id)));
      if (items.some(x => !x.read)) save(this._key, items.map(x => Object.assign({}, x, { read: true })));
      this._open = true;
      this._drawer.hidden = false;
      this._root.setAttribute('data-open', '');
      this.setAttribute('open', '');
      /* 面板移到最上層，再把已顯示的提示放回面板上面 */
      if (HAS_POPOVER) {
        try { this._root.hidePopover(); this._root.showPopover(); } catch (e) { /* 忽略 */ }
        document.querySelectorAll('.utoast-stack').forEach(s => {
          try { if (s.matches(':popover-open') && s.children.length) { s.hidePopover(); s.showPopover(); } } catch (e) { /* 忽略 */ }
        });
      }
      refresh(this._key);
    }

    close() {
      if (!this._root) return;
      this._open = false;
      this._fresh.clear();
      this._drawer.hidden = true;
      this._root.removeAttribute('data-open');
      this.removeAttribute('open');
      this._renderList();
    }

    toggle() { this._open ? this.close() : this.open(); }
  }

  /* 寫了 frame 卻沒載入 ui-frame.js：頁面載入完成後提示一次 */
  let frameChecked = false;
  function checkFrame() {
    if (frameChecked) return;
    frameChecked = true;
    const run = () => { if (!customElements.get('ui-frame')) warn('寫了 frame 屬性，但頁面沒有載入 ui-frame.js，抽屜不會有外框'); };
    if (document.readyState === 'complete') setTimeout(run, 0);
    else window.addEventListener('load', run, { once: true });
  }

  customElements.define('ui-toast-panel', UiToastPanel);

  const keyOf = k => String(k || '').trim() || 'default';
  window.UiToastBeyond = {
    list: key => load(keyOf(key)),
    clear: key => { save(keyOf(key), []); refresh(keyOf(key)); },
    remove: (key, id) => { save(keyOf(key), load(keyOf(key)).filter(x => x.id !== id)); refresh(keyOf(key)); },
    markAllRead: key => { save(keyOf(key), load(keyOf(key)).map(x => Object.assign({}, x, { read: true }))); refresh(keyOf(key)); },
    sanitize,
    PREFIX
  };
})();
