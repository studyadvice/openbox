/**
 * ui-repeat.js：資料樣板。寫一個樣板，再給一份資料，自動長出所有項目。產生的可以是任何元件。
 *
 *   <ui-repeat head="word | zh">
 *     mitigate  | 減輕
 *     resilient | 有韌性的
 *     <template><card-item label="{word}">{zh}</card-item></template>
 *   </ui-repeat>
 *
 * 屬性命名沿用既有元件：template、target、feed-mode 同 link-when；src、data-id 同 ui-table；
 * source、head 與 | 分欄同 mini-table；{欄位} 代入同 ui-cards 的 panel-title。
 *
 * 樣板（二選一）
 *   <template> 子元素   直接寫在 ui-repeat 裡
 *   template            <template> 的 id
 *
 * 資料（四選一）
 *   標籤內的文字        一行一筆，用 | 分欄（欄位裡的 | 寫成 \|）
 *   source              <template> 或元素的 id，內容同上，一行一筆
 *   src                 JSON 檔網址
 *   data-id             全域變數名稱，例如 data-id="vocab" 讀取 window.vocab
 *   JSON 可以是物件陣列、陣列的陣列，或 { "rows": [...] }。
 *
 * 欄位與代入
 *   head                欄位名稱，用 | 分隔，例如 head="word | zh"；之後用 {word}、{zh} 代入
 *   沒寫 head 時用 {1}、{2} 依欄位順序代入；JSON 物件用 {鍵名}，巢狀可寫 {a.b}
 *   {#}                 序號，從 1 開始
 *   樣板裡不是欄位名稱的 {文字} 會原樣保留（例如給 ui-cards 用的 {label}），並在主控台提醒一次。
 *   代入的值可以含 HTML；值裡的雙引號會轉成 &quot;，放在屬性裡也不會斷掉。
 *
 * 放到哪裡
 *   target              目標元素的 CSS 選擇器；省略時放在 ui-repeat 原本的位置
 *   feed-mode           搭配 target：replace（預設）先清空目標再放入，append 接在後面
 *
 * 載入順序：ui-repeat.js 要放在其他元件的 js 之前，資料才會在元件建立前展開。
 * src 是非同步載入，目標如果是已經建立完成的元件（例如 ui-cards），請把整個元件寫進 <template>。
 *
 * 事件：repeat:done（detail：count）、repeat:error
 *
 * 違反下列任何一條，什麼都不產生，並在主控台印出紅字錯誤：
 *   沒有樣板或同時有兩種樣板、template 找不到或不是 <template>、
 *   沒有資料或同時有兩種以上資料來源、source 找不到、data-id 的變數不存在、JSON 格式不對、src 載入失敗、
 *   資料是空的、有 head 時某一筆的欄位數不等於 head、沒有 head 時各筆欄位數不一致、
 *   target 找不到、feed-mode 不是 replace 或 append、寫了 feed-mode 卻沒有 target、
 *   目標是已經建立完成的元件。
 * 不使用 Shadow DOM。
 */
(() => {
  'use strict';
  if (customElements.get('ui-repeat')) return;

  const style = document.createElement('style');
  style.setAttribute('data-ui-repeat', '');
  style.textContent = 'ui-repeat{display:none;}';
  (document.head || document.documentElement).appendChild(style);

  /* 一行一筆，用 | 分欄；\| 是欄位裡的 | */
  const parseRows = text => String(text || '').split(/\r?\n/).map(l => l.trim()).filter(Boolean)
    .map(l => l.split(/(?<!\\)\|/).map(c => c.trim().replace(/\\\|/g, '|')));

  const esc = v => String(v == null ? '' : v).replace(/"/g, '&quot;');

  const getPath = (obj, path) => path.split('.').reduce((o, k) => (o != null && typeof o === 'object' && k in o ? o[k] : undefined), obj);

  const warned = new Set();

  class UiRepeat extends HTMLElement {
    connectedCallback() {
      if (this._started) return;
      this._started = true;
      /* 文件還在載入時，等這個標籤的內容讀完（後面出現兄弟節點）再展開，讓資料在其他元件建立前就位 */
      if (document.readyState !== 'loading' || this.nextSibling) { this._run(); return; }
      const parent = this.parentNode;
      const mo = new MutationObserver(() => { if (this.nextSibling) { mo.disconnect(); this._run(); } });
      mo.observe(parent, { childList: true });
      document.addEventListener('DOMContentLoaded', () => { mo.disconnect(); this._run(); }, { once: true });
    }

    _fail(msgs) {
      msgs.forEach(m => console.error('[ui-repeat] 錯誤：' + m + '。什麼都不產生。', this));
      this.setAttribute('data-error', '');
      this.dispatchEvent(new CustomEvent('repeat:error', { bubbles: true, detail: { errors: msgs } }));
    }

    _run() {
      if (this._ran) return;
      this._ran = true;
      const a = n => this.getAttribute(n), has = n => this.hasAttribute(n);
      const errs = [];

      /* 樣板 */
      const inner = this.querySelector(':scope > template');
      let tpl = null;
      if (inner && has('template')) errs.push('同時有 <template> 子元素和 template 屬性，只能用一種');
      else if (inner) tpl = inner;
      else if (has('template')) {
        const t = document.getElementById((a('template') || '').replace(/^#/, '').trim());
        if (!t) errs.push('找不到 template="' + a('template') + '"');
        else if (t.tagName !== 'TEMPLATE') errs.push('template="' + a('template') + '" 不是 <template>');
        else tpl = t;
      } else errs.push('沒有樣板：請在裡面放 <template>，或用 template 屬性指定');

      /* 資料來源 */
      const text = [...this.childNodes].filter(n => n.nodeType === 3).map(n => n.data).join('\n');
      const kinds = [];
      if (text.trim()) kinds.push('標籤內的文字');
      if (has('source')) kinds.push('source');
      if (has('src')) kinds.push('src');
      if (has('data-id')) kinds.push('data-id');
      if (!kinds.length) errs.push('沒有資料：請寫在標籤內，或用 source、src、data-id 指定');
      if (kinds.length > 1) errs.push('同時有 ' + kinds.join('、') + '，資料來源只能用一種');

      /* 放到哪裡 */
      let target = null;
      const fm = has('feed-mode') ? String(a('feed-mode')).trim().toLowerCase() : 'replace';
      if (fm !== 'replace' && fm !== 'append') errs.push('feed-mode="' + a('feed-mode') + '" 不是可用的值（replace、append）');
      if (has('feed-mode') && !has('target')) errs.push('寫了 feed-mode 但沒有 target');
      if (has('target')) {
        try { target = document.querySelector(a('target')); } catch (e) { errs.push('target="' + a('target') + '" 不是正確的選擇器'); }
        if (!target && !errs.some(m => m.indexOf('target=') === 0)) errs.push('找不到 target="' + a('target') + '"');
      }

      if (errs.length) { this._fail(errs); return; }

      const done = data => {
        const e2 = [];
        let rows = data, keys = null;
        if (rows && !Array.isArray(rows) && Array.isArray(rows.rows)) rows = rows.rows;
        if (!Array.isArray(rows)) { this._fail(['資料不是陣列']); return; }
        if (!rows.length) { this._fail(['資料是空的']); return; }
        const head = has('head') ? String(a('head')).split('|').map(s => s.trim()).filter(Boolean) : null;
        if (has('head') && !head.length) e2.push('head 沒有任何欄位名稱');
        const arrays = rows.every(r => Array.isArray(r));
        if (arrays) {
          rows.forEach((r, i) => {
            if (head && r.length !== head.length) e2.push('第 ' + (i + 1) + ' 筆有 ' + r.length + ' 個欄位，head 有 ' + head.length + ' 個');
          });
          if (!head && new Set(rows.map(r => r.length)).size > 1) e2.push('各筆的欄位數不一致（' + rows.map(r => r.length).join('、') + '），請寫 head 或補齊欄位');
          keys = head;
        } else if (rows.some(r => Array.isArray(r) || r == null || typeof r !== 'object')) {
          e2.push('JSON 資料要全部是物件，或全部是陣列');
        }
        if (target && target.hasAttribute('data-ready')) e2.push('目標 ' + a('target') + ' 已經建立完成，新產生的內容不會被它處理；請把整個元件寫進 <template>');
        if (e2.length) { this._fail(e2); return; }

        /* 代入 */
        const src = tpl.innerHTML;
        const unknown = new Set();
        const html = rows.map((r, i) => src.replace(/\{([^{}\s]+)\}/g, (m, k) => {
          if (k === '#') return String(i + 1);
          let v;
          if (arrays) {
            if (keys && keys.includes(k)) v = r[keys.indexOf(k)];
            else if (!keys && /^[1-9]\d*$/.test(k) && +k <= r.length) v = r[+k - 1];
          } else v = getPath(r, k);
          if (v === undefined) { unknown.add(k); return m; }
          return esc(v);
        })).join('');
        unknown.forEach(k => {
          const w = k + '|' + (this.id || '');
          if (warned.has(w)) return;
          warned.add(w);
          console.warn('[ui-repeat] 樣板裡的 {' + k + '} 不是資料欄位，已原樣保留（如果是其他元件要用的寫法可以忽略）。', this);
        });

        const holder = document.createElement('template');
        holder.innerHTML = html;
        const nodes = [...holder.content.childNodes];
        const count = nodes.filter(n => n.nodeType === 1).length;
        if (target) {
          if (fm === 'replace') target.replaceChildren(...nodes); else target.append(...nodes);
        } else {
          this.before(...nodes);
        }
        /* ui-table 不是自訂元素，產生後補一次初始化 */
        if (window.UiTable && typeof window.UiTable.init === 'function' && document.readyState !== 'loading') window.UiTable.init();
        this.repeatCount = count;
        this.setAttribute('data-done', '');
        this.dispatchEvent(new CustomEvent('repeat:done', { bubbles: true, detail: { count } }));
      };

      if (has('src')) {
        fetch(a('src')).then(r => { if (!r.ok) throw new Error('HTTP ' + r.status); return r.json(); })
          .then(done, e => this._fail(['src="' + a('src') + '" 載入失敗（' + e.message + '）']));
        return;
      }
      if (has('data-id')) {
        const v = window[a('data-id')];
        if (v === undefined) { this._fail(['找不到全域變數 ' + a('data-id')]); return; }
        done(v);
        return;
      }
      if (has('source')) {
        const s = document.getElementById((a('source') || '').replace(/^#/, '').trim());
        if (!s) { this._fail(['找不到 source="' + a('source') + '"']); return; }
        done(parseRows(s.tagName === 'TEMPLATE' ? s.innerHTML : s.textContent));
        return;
      }
      done(parseRows(text));
    }
  }

  customElements.define('ui-repeat', UiRepeat);
  window.UiRepeat = UiRepeat;
})();
