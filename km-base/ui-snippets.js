/* ui-snippets.js
 * 元件組合範例查詢台 <ui-snippets>：讀取 snippets.json，依關鍵字與元件篩選，顯示程式碼、注意事項與即時預覽。
 *
 *   <ui-snippets src="snippets.json"></ui-snippets>
 *
 * 預覽預設開在寬版 Modal（preview="modal"）；preview="inline" 改回程式碼旁邊的並排預覽。
 *
 * 不需要後端與資料庫；頁面要透過網址開啟（GitHub Pages 或主機），直接開本機檔案時瀏覽器會擋下讀取 JSON。
 */
(() => {
  'use strict';
  if (customElements.get('ui-snippets')) return;

  const C = {
    base: '#0C0D0C', alt: '#2D2D2D', shell: '#C6C7BD', vanilla: '#DBEDD8',
    key: '#51DBCF', violet: '#B484E8', brave: '#4F8BFF', quiet: '#8EA4DE', sage: '#96AE76',
    playful: '#FFA987', yellow: '#E3D322', red: '#EF6661', gray: '#86877F', line: '#3A3B38'
  };

  const CSS = `
ui-snippets{display:block;color:${C.shell};font-size:1rem;}
ui-snippets:not([data-ready]) .us-list{visibility:hidden;}
ui-snippets .us-bar{display:grid;grid-template-columns:minmax(0,1fr) auto;gap:12px;align-items:center;margin:0 0 12px 0;}
ui-snippets .us-search{width:100%;box-sizing:border-box;background:${C.alt};color:${C.vanilla};border:1px solid ${C.line};border-radius:8px;padding:10px 12px;font-size:1rem;outline:none;}
ui-snippets .us-search:focus{border-color:${C.key};}
ui-snippets .us-count{color:${C.gray};font-size:0.9rem;white-space:nowrap;}
ui-snippets .us-chips{display:flex;flex-wrap:wrap;gap:6px;margin:0 0 20px 0;}
ui-snippets .us-chip{font:inherit;font-size:0.85rem;line-height:1.5;background:${C.base};color:${C.quiet};border:1px solid ${C.quiet};border-radius:999px;padding:2px 10px;cursor:pointer;}
ui-snippets .us-chip[data-on]{background:${C.quiet};color:${C.base};}
ui-snippets .us-chip-clear{border-style:dashed;color:${C.gray};border-color:${C.gray};}
ui-snippets .us-list{display:flex;flex-direction:column;gap:20px;}
ui-snippets .us-empty{color:${C.brave};text-align:center;border:1px dashed ${C.brave};border-radius:8px;padding:30px 16px;}
ui-snippets .us-item{position:relative;background:${C.alt};border:1px solid ${C.line};border-radius:8px;padding:16px;}
ui-snippets .us-item[data-hit]{border-color:${C.key};}
ui-snippets .us-head{display:flex;flex-wrap:wrap;align-items:baseline;gap:6px 12px;margin:0 0 6px 0;}
ui-snippets .us-title{font-size:1.15rem;font-weight:700;color:${C.violet};margin:0;}
ui-snippets .us-id{font-size:0.8rem;color:${C.gray};text-decoration:none;}
ui-snippets .us-purpose{margin:0 0 10px 0;line-height:1.6;}
ui-snippets .us-meta{display:flex;flex-wrap:wrap;gap:6px;margin:0 0 12px 0;}
ui-snippets .us-comp{font-size:0.8rem;line-height:1.5;border:1px solid ${C.key};color:${C.key};border-radius:6px;padding:1px 8px;cursor:pointer;background:none;font-family:inherit;}
ui-snippets .us-tag{font-size:0.8rem;line-height:1.5;color:${C.playful};padding:1px 2px;}
ui-snippets .us-tag::before{content:'#';}
ui-snippets .us-notes{margin:0 0 12px 0;padding:10px 12px 10px 30px;border-left:3px solid ${C.yellow};background:${C.base};border-radius:0 6px 6px 0;line-height:1.6;font-size:0.92rem;}
ui-snippets .us-notes li + li{margin-top:3px;}
ui-snippets .us-notes code,ui-snippets .us-purpose code{color:${C.vanilla};}
ui-snippets .us-body{display:grid;grid-template-columns:minmax(0,1fr) minmax(0,1fr);gap:12px;}
ui-snippets .us-pane{min-width:0;display:flex;flex-direction:column;border:1px solid ${C.line};border-radius:6px;background:${C.base};overflow:hidden;}
ui-snippets .us-pane-head{display:flex;align-items:center;justify-content:space-between;gap:8px;padding:6px 10px;border-bottom:1px solid ${C.line};font-size:0.8rem;color:${C.gray};}
ui-snippets .us-copy{font:inherit;font-size:0.8rem;background:none;color:${C.key};border:1px solid ${C.key};border-radius:6px;padding:1px 10px;cursor:pointer;}
ui-snippets .us-copy:hover{background:${C.key};color:${C.base};}
ui-snippets .us-code{margin:0;padding:12px;overflow:auto;max-height:520px;font-family:ui-monospace,SFMono-Regular,Menlo,Consolas,monospace;font-size:0.85rem;line-height:1.55;color:${C.vanilla};white-space:pre;tab-size:2;}
ui-snippets .us-frame{display:block;width:100%;height:160px;border:0;background:${C.base};}
ui-snippets .us-wait{padding:30px 12px;text-align:center;color:${C.gray};font-size:0.85rem;}
ui-snippets .us-related{margin:12px 0 0 0;font-size:0.85rem;color:${C.gray};}
ui-snippets .us-related a{color:${C.quiet};margin-left:8px;}
ui-snippets .us-alert{position:absolute;top:12px;right:16px;margin:0;padding:6px 12px;font-size:0.85rem;z-index:2;}
ui-snippets[data-preview="modal"] .us-body{grid-template-columns:minmax(0,1fr);}
ui-snippets .us-tools{display:flex;gap:6px;}
ui-snippets .us-open{font:inherit;font-size:0.8rem;background:${C.key};color:${C.base};border:1px solid ${C.key};border-radius:6px;padding:1px 10px;cursor:pointer;}
ui-snippets .us-open:hover{background:${C.vanilla};border-color:${C.vanilla};}
@media (max-width:900px){ui-snippets .us-body{grid-template-columns:minmax(0,1fr);}}
dialog.us-modal{width:min(92vw, 1600px);max-width:none;max-height:90vh;padding:0;border:1px solid ${C.key};border-radius:10px;background:${C.base};color:${C.shell};overflow:hidden;}
dialog.us-modal::backdrop{background:${C.base};}
dialog.us-modal[open]{display:flex;flex-direction:column;}
dialog.us-modal .us-mhead{display:flex;align-items:center;gap:12px;padding:10px 16px;background:${C.alt};border-bottom:1px solid ${C.line};}
dialog.us-modal .us-mtitle{flex:1 1 auto;min-width:0;font-size:1.05rem;font-weight:700;color:${C.violet};white-space:nowrap;overflow:hidden;text-overflow:ellipsis;}
dialog.us-modal .us-mbtn{font:inherit;font-size:0.85rem;background:none;color:${C.shell};border:1px solid ${C.line};border-radius:6px;padding:2px 12px;cursor:pointer;}
dialog.us-modal .us-mbtn:hover{border-color:${C.key};color:${C.key};}
dialog.us-modal .us-mbody{flex:1 1 auto;overflow:auto;}
dialog.us-modal .us-frame{display:block;width:100%;height:300px;border:0;background:${C.base};}
`;

  if (!document.getElementById('ui-snippets-style')) {
    const s = document.createElement('style');
    s.id = 'ui-snippets-style';
    s.textContent = CSS;
    (document.head || document.documentElement).appendChild(s);
  }

  const esc = v => String(v == null ? '' : v)
    .replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
  /* 說明文字裡的 `程式碼` 轉成 <code> */
  const inline = v => esc(v).replace(/`([^`]+)`/g, '<code>$1</code>');
  const arr = v => (Array.isArray(v) ? v : (v ? [v] : []));
  const el = (tag, cls, html) => {
    const n = document.createElement(tag);
    if (cls) n.className = cls;
    if (html != null) n.innerHTML = html;
    return n;
  };

  class UiSnippets extends HTMLElement {
    static get observedAttributes() { return ['src']; }

    connectedCallback() {
      if (this._init) return;
      this._init = true;
      this._mode = (this.getAttribute('preview') || 'modal').trim().toLowerCase() === 'inline' ? 'inline' : 'modal';
      this.setAttribute('data-preview', this._mode);
      this._sel = new Set();
      this._build();
      this._load();
    }

    attributeChangedCallback(name, oldV, newV) {
      if (this._init && oldV !== newV) this._load();
    }

    _build() {
      this.innerHTML = '';
      const bar = el('div', 'us-bar');
      this._q = el('input', 'us-search');
      this._q.type = 'search';
      this._q.placeholder = this.getAttribute('placeholder') || '輸入用途、元件或屬性，例如「圖表 卡片」';
      this._count = el('div', 'us-count');
      bar.append(this._q, this._count);
      this._chips = el('div', 'us-chips');
      this._list = el('div', 'us-list');
      this.append(bar, this._chips, this._list);
      if (this._mode === 'modal') this._buildModal();

      let t = 0;
      this._q.addEventListener('input', () => {
        clearTimeout(t);
        t = setTimeout(() => this._filter(), 120);
      });
    }

    async _load() {
      const src = this.getAttribute('src');
      if (!src) return this._fail('請在 <ui-snippets> 寫上 src，指向範例 JSON 檔。');
      let data;
      try {
        const res = await fetch(src, { cache: 'no-cache' });
        if (!res.ok) throw new Error(res.status + ' ' + res.statusText);
        data = await res.json();
      } catch (e) {
        const local = location.protocol === 'file:' ? '目前是直接開啟本機檔案，請改用網址開啟這一頁。' : '';
        return this._fail('讀取「' + src + '」失敗：' + e.message + '。' + local);
      }
      const jsonURL = new URL(src, location.href);
      /* 預覽的根目錄：屬性 base 以頁面為準；JSON 的 base 以 JSON 檔為準 */
      this._base = this.hasAttribute('base')
        ? new URL(this.getAttribute('base'), location.href).href
        : new URL(data.base || './', jsonURL).href;
      this._head = arr(data.head);
      this._items = arr(data.items).filter(it => it && it.id && it.code);
      this._ids = new Set(this._items.map(it => it.id));
      this._renderChips();
      this._renderList();
      this._filter();
      this.setAttribute('data-ready', '');
      this._jump(location.hash.replace(/^#snip-/, ''));
    }

    _fail(msg) {
      this._list.innerHTML = '';
      this._list.append(el('div', 'alert alert-danger', esc(msg)));
      this.setAttribute('data-ready', '');
    }

    _renderChips() {
      const all = [...new Set(this._items.flatMap(it => arr(it.components)))].sort();
      this._chips.innerHTML = '';
      all.forEach(name => {
        const b = el('button', 'us-chip', esc(name));
        b.type = 'button';
        b.dataset.comp = name;
        b.addEventListener('click', () => this._toggle(name));
        this._chips.append(b);
      });
      const clr = el('button', 'us-chip us-chip-clear', '清除篩選');
      clr.type = 'button';
      clr.addEventListener('click', () => this._clear());
      this._chips.append(clr);
    }

    _toggle(name) {
      if (this._sel.has(name)) this._sel.delete(name); else this._sel.add(name);
      this._filter();
    }

    _clear() {
      this._sel.clear();
      this._q.value = '';
      this._filter();
    }

    _renderList() {
      this._list.innerHTML = '';
      this._cards = this._items.map(it => {
        const card = el('article', 'us-item');
        card.id = 'snip-' + it.id;
        card._item = it;
        card._hay = [it.id, it.title, it.purpose, arr(it.components).join(' '), arr(it.tags).join(' '),
          arr(it.notes).join(' '), it.code].join(' ').toLowerCase();

        const head = el('div', 'us-head');
        head.append(el('h3', 'us-title', esc(it.title || it.id)));
        const link = el('a', 'us-id', '#' + esc(it.id));
        link.href = '#snip-' + it.id;
        head.append(link);
        card.append(head);
        if (it.purpose) card.append(el('p', 'us-purpose', inline(it.purpose)));

        const meta = el('div', 'us-meta');
        arr(it.components).forEach(c => {
          const b = el('button', 'us-comp', esc(c));
          b.type = 'button';
          b.title = '只看用到 ' + c + ' 的範例';
          b.addEventListener('click', () => { this._sel.add(c); this._filter(); this.scrollIntoView({ behavior: 'smooth' }); });
          meta.append(b);
        });
        arr(it.tags).forEach(t => meta.append(el('span', 'us-tag', esc(t))));
        card.append(meta);

        const notes = arr(it.notes);
        if (notes.length) {
          const ul = el('ul', 'us-notes');
          notes.forEach(n => ul.append(el('li', null, inline(n))));
          card.append(ul);
        }

        const body = el('div', 'us-body');
        const codePane = el('div', 'us-pane');
        const ch = el('div', 'us-pane-head', '<span>程式碼</span>');
        const tools = el('div', 'us-tools');
        if (this._mode === 'modal') {
          const open = el('button', 'us-open', '預覽');
          open.type = 'button';
          open.addEventListener('click', () => this._openModal(card));
          tools.append(open);
        }
        const copy = el('button', 'us-copy', '複製');
        copy.type = 'button';
        copy.addEventListener('click', () => this._copy(card, it.code));
        tools.append(copy);
        ch.append(tools);
        const pre = el('pre', 'us-code');
        pre.textContent = it.code;
        codePane.append(ch, pre);

        body.append(codePane);
        if (this._mode === 'inline') {
          const viewPane = el('div', 'us-pane');
          viewPane.append(el('div', 'us-pane-head', '<span>預覽</span>'));
          viewPane.append(el('div', 'us-wait', '捲動到這裡時載入預覽'));
          card._view = viewPane;
          body.append(viewPane);
        }
        card.append(body);

        const rel = arr(it.related).filter(id => this._ids.has(id));
        if (rel.length) {
          const r = el('div', 'us-related', '相關範例：');
          rel.forEach(id => {
            const a = el('a', null, esc((this._items.find(x => x.id === id) || {}).title || id));
            a.href = '#snip-' + id;
            a.addEventListener('click', e => { e.preventDefault(); this._jump(id); });
            r.append(a);
          });
          card.append(r);
        }

        this._list.append(card);
        return card;
      });

      if (this._io) this._io.disconnect();
      this._io = null;
      if (this._mode === 'inline') this._io = new IntersectionObserver(entries => {
        entries.forEach(en => {
          if (!en.isIntersecting) return;
          this._io.unobserve(en.target);
          this._preview(en.target);
        });
      }, { rootMargin: '300px 0px' });
      if (this._io) this._cards.forEach(c => this._io.observe(c));
      this._empty = el('div', 'us-empty', '沒有符合的範例。');
      this._list.append(this._empty);
    }

    _filter() {
      const terms = this._q.value.trim().toLowerCase().split(/\s+/).filter(Boolean);
      let shown = 0;
      this._cards.forEach(card => {
        const comps = arr(card._item.components);
        const ok = terms.every(t => card._hay.includes(t)) && [...this._sel].every(s => comps.includes(s));
        card.hidden = !ok;
        if (ok) shown++;
      });
      this._empty.hidden = shown > 0;
      this._chips.querySelectorAll('.us-chip[data-comp]').forEach(b => b.toggleAttribute('data-on', this._sel.has(b.dataset.comp)));
      this._count.textContent = '共 ' + this._cards.length + ' 筆，符合 ' + shown + ' 筆';
    }

    _jump(id) {
      if (!id || !this._ids.has(id)) return;
      const card = this._cards.find(c => c._item.id === id);
      if (card.hidden) this._clear();
      this._cards.forEach(c => c.toggleAttribute('data-hit', c === card));
      card.scrollIntoView({ behavior: 'smooth', block: 'start' });
      history.replaceState(null, '', '#snip-' + id);
    }

    /* 建立一個預覽用的 iframe，高度跟著內容 */
    _frame(it) {
      const head = this._head.concat(arr(it.head)).join('\n');
      const scripts = arr(it.scripts).map(s => '<script src="' + esc(s) + '"></' + 'script>').join('\n');
      const doc = '<!DOCTYPE html><html lang="zh-Hant"><head><meta charset="utf-8">' +
        '<base href="' + esc(this._base) + '">' + head +
        '<style>html,body{margin:0;background:#0C0D0C;color:#C6C7BD;}body{padding:20px;font-family:system-ui,sans-serif;}</style>' +
        '</head><body>' + it.code + '\n' + scripts + '</body></html>';
      const fr = el('iframe', 'us-frame');
      fr.title = (it.title || it.id) + ' 預覽';
      fr.srcdoc = doc;
      fr.addEventListener('load', () => {
        const w = fr.contentWindow, d = fr.contentDocument;
        if (!w || !d) return;
        const fit = () => { fr.style.height = Math.max(120, d.documentElement.scrollHeight) + 'px'; };
        fit();
        new w.ResizeObserver(fit).observe(d.body);
      });
      return fr;
    }

    _preview(card) {
      card._view.querySelector('.us-wait').replaceWith(this._frame(card._item));
    }

    _buildModal() {
      const dlg = el('dialog', 'us-modal');
      const head = el('div', 'us-mhead');
      this._mTitle = el('div', 'us-mtitle');
      const mk = (text, fn) => { const b = el('button', 'us-mbtn', text); b.type = 'button'; b.addEventListener('click', fn); return b; };
      head.append(this._mTitle,
        mk('上一筆', () => this._step(-1)),
        mk('下一筆', () => this._step(1)),
        mk('重播', () => this._showIn(this._mCard)),
        mk('關閉', () => dlg.close()));
      this._mBody = el('div', 'us-mbody');
      dlg.append(head, this._mBody);
      /* 點 Modal 外圍關閉 */
      dlg.addEventListener('click', e => { if (e.target === dlg) dlg.close(); });
      /* 關閉時清掉 iframe，停止裡面的動畫 */
      dlg.addEventListener('close', () => { this._mBody.innerHTML = ''; });
      document.body.append(dlg);
      this._dlg = dlg;
    }

    _showIn(card) {
      if (!card) return;
      this._mCard = card;
      this._mTitle.textContent = card._item.title || card._item.id;
      this._mBody.replaceChildren(this._frame(card._item));
    }

    _openModal(card) {
      this._showIn(card);
      if (!this._dlg.open) this._dlg.showModal();
    }

    /* 上一筆、下一筆只在目前篩選後看得到的範例之間切換 */
    _step(d) {
      const vis = this._cards.filter(c => !c.hidden);
      if (!vis.length) return;
      const i = vis.indexOf(this._mCard);
      this._showIn(vis[(i + d + vis.length) % vis.length]);
    }

    _copy(card, text) {
      const done = (ok) => {
        const old = card.querySelector('.us-alert');
        if (old) old.remove();
        const a = el('div', 'alert ' + (ok ? 'alert-success' : 'alert-danger') + ' us-alert',
          ok ? '已複製程式碼。' : '無法自動複製，請在程式碼區手動選取。');
        a.setAttribute('role', 'status');
        a.setAttribute('data-bs-theme', 'dark');
        card.append(a);
        setTimeout(() => a.remove(), 1800);
      };
      if (navigator.clipboard && navigator.clipboard.writeText) {
        navigator.clipboard.writeText(text).then(() => done(true), () => done(false));
      } else done(false);
    }
  }

  customElements.define('ui-snippets', UiSnippets);
})();
