/* ui-match.js
 * 配合題 <ui-match>：左欄題目，右欄選項，學生在每題前面的下拉空格選選項代號。
 * 同一個代號只能選給一題。題目來自 ui-bank.js 的題庫，或直接寫在元件裡的 <q-item>。
 *
 *   <ui-match bank="unit3" bank-tags="vocab" bank-pick="6" extra="2" option-style="paren-digit"></ui-match>
 *
 *   <ui-match option-style="alpha">
 *     <q-item prompt="mitigate" answer="減輕、緩和"></q-item>
 *     <q-item prompt="resilient" answer="有韌性的"></q-item>
 *   </ui-match>
 *
 * 需要：ui-bank.js。
 */
(() => {
  'use strict';
  if (customElements.get('ui-match')) return;

  const PALETTE = {
    base: '#0C0D0C', shell: '#C6C7BD', vanilla: '#DBEDD8', yellow: '#E3D322',
    brave: '#4F8BFF', pink: '#FF91D7', red: '#EF6661', green: '#71CD76',
    blue: '#5DBAE8', violet: '#B484E8', gray: '#86877F', key: '#51DBCF',
    calm: '#A3C4BC', quiet: '#8EA4DE', sage: '#96AE76', playful: '#FFA987', urgent: '#FF2E63',
    energetic: '#B6FF00', dreamy: '#C394CD', salmon: '#FFC88A', 'bg-alternative': '#2D2D2D'
  };
  const color = v => {
    const t = String(v || '').trim(), k = t.toLowerCase();
    return PALETTE[k] || t;
  };

  const LABELS = {
    'label-left': '題目',
    'label-right': '選項',
    'label-submit': '提交答案',
    'label-reset': '重做',
    'label-clear': '清除選擇',
    'label-used': '已選給：',
    'label-unanswered': '未作答',
    'label-score': '答對 {score} / {total} 題',
    'label-correct-answer-prefix': '正確答案：',
    'label-explain': '解析',
    'label-extra': '補充',
    'label-no-bank': '找不到題庫，請檢查 bank 屬性，並確認頁面已載入 ui-bank.js。',
    'label-no-items': '沒有可用的題目。請確認題庫或元件裡有 <q-item>，而且每題都有答案。'
  };

  /* ---------- 選項代號 ---------- */

  const CIRCLED = '①②③④⑤⑥⑦⑧⑨⑩⑪⑫⑬⑭⑮⑯⑰⑱⑲⑳';
  const CJK = '甲乙丙丁戊己庚辛壬癸';
  const STYLES = {
    alpha: i => (i < 26 ? String.fromCharCode(65 + i) : null),
    'alpha-lower': i => (i < 26 ? String.fromCharCode(97 + i) : null),
    digit: i => String(i + 1),
    'paren-digit': i => '(' + (i + 1) + ')',
    'paren-alpha': i => (i < 26 ? '(' + String.fromCharCode(65 + i) + ')' : null),
    circled: i => CIRCLED[i] || null,
    cjk: i => CJK[i] || null
  };

  const CSS = `
ui-match{--um-c:#C6C7BD;--um-ok:#71CD76;--um-bad:#EF6661;
  display:block;box-sizing:border-box;background:#0C0D0C;color:#C6C7BD;border:1px solid #2D2D2D;border-radius:8px;padding:20px;
  font-family:"Noto Sans TC","PingFang TC","Microsoft JhengHei",system-ui,sans-serif;font-size:var(--um-fs, 1.1rem);line-height:1.5;}
ui-match > q-item{display:none}
ui-match .um-alerts:empty{display:none}
ui-match .um-alerts{margin:0 0 12px 0}
ui-match .um-alert{margin:0;padding:6px 12px;border-radius:6px;background:var(--um-c);color:#0C0D0C;font-size:.95rem}
ui-match .um-alert.is-bad{background:var(--um-bad)}
ui-match .um-grid{display:grid;grid-template-columns:minmax(0,3fr) minmax(0,2fr);gap:32px;align-items:start}
ui-match .um-head{margin:0 0 8px 0;color:#8EA4DE;font-size:.8rem;font-weight:700}
ui-match .um-rows,ui-match .um-opts{list-style:none;margin:0;padding:0}
ui-match .um-row{padding:10px 0;border-bottom:1px dashed #2D2D2D}
ui-match .um-row:first-child{padding-top:0}
ui-match .um-q{display:grid;grid-template-columns:auto minmax(0,1fr);gap:12px;align-items:baseline}
ui-match .um-blank{appearance:none;min-width:3.2rem;padding:2px 10px;border:1px solid var(--um-c);border-radius:6px;background:transparent;color:var(--um-c);
  font:inherit;font-weight:700;text-align:center;cursor:pointer;white-space:nowrap}
ui-match .um-blank:not(:disabled):hover,ui-match .um-blank.is-open{box-shadow:inset 0 0 0 1px var(--um-c)}
ui-match .um-blank.is-picked{background:var(--um-c);color:#0C0D0C}
ui-match .um-blank.is-ok{background:transparent;color:var(--um-ok);border-color:var(--um-ok)}
ui-match .um-blank.is-bad{background:transparent;color:var(--um-bad);border-color:var(--um-bad)}
ui-match .um-blank:disabled{cursor:default}
ui-match .um-prompt{min-width:0;overflow-wrap:anywhere}
ui-match .um-fix{margin-left:10px;color:var(--um-bad);font-size:.9rem;white-space:nowrap}
ui-match .um-opt{display:grid;grid-template-columns:auto minmax(0,1fr);gap:10px;align-items:baseline;padding:6px 10px;border-radius:6px}
ui-match .um-opt:nth-child(odd){background:#2D2D2D}
ui-match .um-code{font-weight:700;color:var(--um-c);white-space:nowrap}
ui-match .um-opt.is-used .um-text{color:#86877F}
ui-match .um-bar{display:flex;flex-wrap:wrap;align-items:center;gap:10px;margin:16px 0 0 0}
ui-match .um-btn{appearance:none;padding:5px 16px;border:1px solid var(--um-c);border-radius:6px;background:transparent;color:#C6C7BD;font:inherit;font-size:.9rem;cursor:pointer}
ui-match .um-btn.is-primary{background:var(--um-c);color:#0C0D0C}
ui-match .um-btn:disabled{background:transparent;color:#86877F;border-color:#2D2D2D;cursor:default}
ui-match .um-score{color:#DBEDD8;font-weight:700}
ui-match .um-notes{display:flex;flex-direction:column;gap:6px;margin:8px 0 0 0;font-size:.9rem}
ui-match .um-notes:not(:has(.um-note:not([hidden]))){display:none}
ui-match .um-note{padding:6px 10px;border-left:3px solid var(--um-c);background:#2D2D2D;border-radius:0 6px 6px 0}
ui-match .um-note[hidden]{display:none}
ui-match .um-note-label{font-weight:700;margin-right:8px;color:var(--um-c)}
ui-match .um-note-body{display:inline}
ui-match .um-note-extra{border-left-color:#8EA4DE}
ui-match .um-note-extra .um-note-label{color:#8EA4DE}
ui-match .um-menu{position:fixed;z-index:1000;display:flex;flex-direction:column;gap:2px;box-sizing:border-box;min-width:12rem;max-width:min(26rem,calc(100vw - 16px));
  max-height:60vh;overflow:auto;padding:6px;background:#0C0D0C;color:#C6C7BD;border:1px solid var(--um-c);border-radius:6px;font-size:1rem}
ui-match .um-menu[hidden]{display:none}
ui-match .um-mopt{appearance:none;display:grid;grid-template-columns:auto minmax(0,1fr);gap:10px;align-items:baseline;width:100%;box-sizing:border-box;padding:5px 10px;
  border:0;border-radius:5px;background:transparent;color:#C6C7BD;font:inherit;text-align:left;cursor:pointer}
ui-match .um-mopt .um-code{color:var(--um-c)}
ui-match .um-mopt:not(:disabled):hover{background:var(--um-c);color:#0C0D0C}
ui-match .um-mopt:not(:disabled):hover .um-code{color:#0C0D0C}
ui-match .um-mopt.is-on{box-shadow:inset 0 0 0 1px var(--um-c);color:var(--um-c)}
ui-match .um-mopt:disabled{color:#86877F;cursor:not-allowed}
ui-match .um-mopt:disabled .um-code{color:#86877F}
ui-match .um-used{display:block;font-size:.8rem;color:#86877F}
ui-match .um-mclear{grid-template-columns:minmax(0,1fr);color:#86877F;border-bottom:1px solid #2D2D2D;border-radius:5px 5px 0 0}
`;

  (function injectStyle() {
    if (document.getElementById('ui-match-style')) return;
    const s = document.createElement('style');
    s.id = 'ui-match-style';
    s.textContent = CSS;
    (document.head || document.documentElement).appendChild(s);
  })();

  const mk = (tag, cls, text) => {
    const n = document.createElement(tag);
    if (cls) n.className = cls;
    if (text != null) n.textContent = text;
    return n;
  };

  class UiMatch extends HTMLElement {
    constructor() {
      super();
      this._rows = [];
      this._opts = [];
      this._done = false;
      this._openRow = null;
      this._onDown = e => {
        if (!this._openRow) return;
        const t = e.target;
        if (this._menu.contains(t) || t === this._openRow.btn) return;
        this.closeMenu();
      };
      this._onKey = e => { if (e.key === 'Escape') this.closeMenu(); };
      this._onPlace = () => this._place();
    }

    _lab(n) {
      const v = this.getAttribute(n);
      return v != null && v !== '' ? v : LABELS[n];
    }

    connectedCallback() {
      document.addEventListener('pointerdown', this._onDown, true);
      document.addEventListener('keydown', this._onKey);
      window.addEventListener('resize', this._onPlace);
      window.addEventListener('scroll', this._onPlace, true);
      if (this._ready) return;
      if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', () => this._init(), { once: true });
      else this._init();
    }

    disconnectedCallback() {
      document.removeEventListener('pointerdown', this._onDown, true);
      document.removeEventListener('keydown', this._onKey);
      window.removeEventListener('resize', this._onPlace);
      window.removeEventListener('scroll', this._onPlace, true);
      this.closeMenu();
    }

    _init() {
      if (this._ready || !this.isConnected) return;
      this._ready = true;
      this.style.setProperty('--um-c', color(this.getAttribute('theme')) || PALETTE.shell);
      if (this.getAttribute('font-size')) {
        const m = /^\s*(\d*\.?\d+)\s*(rem)?\s*$/.exec(this.getAttribute('font-size'));
        if (m) this.style.setProperty('--um-fs', m[1] + 'rem');
      }

      this._alerts = mk('div', 'um-alerts');
      this._body = mk('div', 'um-body');
      this._menu = mk('div', 'um-menu');
      this._menu.hidden = true;

      /* ui-bank.js 可能比 ui-match.js 晚載入：整頁載入完畢前先等它 */
      if (window.UiBank || document.readyState === 'complete') this._go();
      else window.addEventListener('load', () => this._go(), { once: true });
    }

    _go() {
      const B = window.UiBank;
      const bankId = String(this.getAttribute('bank') || '').trim();
      if (!B) {
        this.append(this._alerts);
        this._alert(this._lab('label-no-bank'), true);
        return;
      }
      if (bankId) {
        B.ready(bankId).then(entry => {
          this._items = entry.items;
          this._mount();
        }).catch(() => {
          this.append(this._alerts);
          this._alert(this._lab('label-no-bank'), true);
        });
      } else {
        this._items = B.fromChildren(this);
        this._mount();
      }
    }

    _mount() {
      this.append(this._alerts, this._body, this._menu);
      this._body.addEventListener('click', e => {
        const b = e.target.closest('.um-blank');
        if (b && !this._done) {
          const row = this._rows[+b.dataset.k];
          if (this._openRow === row) this.closeMenu(); else this._openMenu(row);
          return;
        }
        const act = e.target.closest('[data-act]');
        if (act) act.dataset.act === 'submit' ? this.submit() : this.reset();
      });
      this._menu.addEventListener('click', e => {
        const b = e.target.closest('.um-mopt');
        if (!b || b.disabled || !this._openRow) return;
        this._pick(this._openRow, b.dataset.i === '' ? null : +b.dataset.i);
      });
      this._draw();
    }

    /* ---------- 出題 ---------- */

    _codes(n) {
      const custom = String(this.getAttribute('option-codes') || '').split(/[,，]/).map(s => s.trim()).filter(Boolean);
      if (custom.length) {
        if (custom.length >= n) return custom.slice(0, n);
        console.warn('[ui-match] option-codes 只有 ' + custom.length + ' 個，選項有 ' + n + ' 個，改用 digit');
      } else {
        let st = String(this.getAttribute('option-style') || 'alpha').trim().toLowerCase();
        if (!STYLES[st]) {
          console.warn('[ui-match] option-style 可用 ' + Object.keys(STYLES).join('、') + '，目前為「' + st + '」，改用 alpha');
          st = 'alpha';
        }
        const out = [];
        for (let i = 0; i < n; i++) out.push(STYLES[st](i));
        if (out.every(Boolean)) return out;
        console.warn('[ui-match] option-style="' + st + '" 的代號不夠 ' + n + ' 個，改用 digit');
      }
      const d = [];
      for (let i = 0; i < n; i++) d.push(String(i + 1));
      return d;
    }

    _draw() {
      const B = window.UiBank;
      const filter = { tags: this.getAttribute('bank-tags'), level: this.getAttribute('bank-level') };
      const pool = B.select(this._items, filter);
      const picked = B.select(this._items, Object.assign({}, filter, {
        pick: this.getAttribute('bank-pick'),
        group: this.getAttribute('bank-group'),
        random: this.hasAttribute('random'),
        unique: true
      }));
      this._picked = picked;
      this._body.textContent = '';
      this._alerts.textContent = '';
      this._done = false;
      if (!picked.length) {
        this._alert(this._lab('label-no-items'), true);
        return;
      }

      /* 右欄：抽到的答案，加上 extra 個多餘選項（先借其他題目的答案，不夠再用干擾項） */
      const answers = picked.map(it => it.answers[0]);
      const extraN = Math.max(0, parseInt(this.getAttribute('extra'), 10) || 0);
      const extras = [];
      const take = a => {
        if (extras.length < extraN && a && !answers.includes(a) && !extras.includes(a)) extras.push(a);
      };
      B.shuffle(pool.filter(it => !picked.includes(it))).forEach(it => take(it.answers[0]));
      B.shuffle([].concat(...picked.map(it => it.wrong))).forEach(take);
      if (extras.length < extraN) console.warn('[ui-match] extra="' + extraN + '"，但只找到 ' + extras.length + ' 個多餘選項');

      const texts = B.shuffle(answers.concat(extras));
      const codes = this._codes(texts.length);
      this._opts = texts.map((text, i) => ({ text, code: codes[i], el: null }));

      this._rows = picked.map((it, k) => ({
        k, item: it, sel: null,
        ok: texts.indexOf(it.answers[0]),
        btn: null, fix: null, notes: []
      }));

      const grid = mk('div', 'um-grid');
      const left = mk('div', 'um-left');
      const right = mk('div', 'um-right');
      left.append(mk('p', 'um-head', this._lab('label-left')));
      right.append(mk('p', 'um-head', this._lab('label-right')));

      const rows = mk('ol', 'um-rows');
      this._rows.forEach(r => {
        const li = mk('li', 'um-row');
        li.dataset.qid = r.item.id;
        const q = mk('div', 'um-q');
        const btn = mk('button', 'um-blank');
        btn.type = 'button';
        btn.dataset.k = r.k;
        const p = mk('div', 'um-prompt');
        p.innerHTML = r.item.prompt;
        const fix = mk('span', 'um-fix');
        fix.hidden = true;
        p.append(fix);
        q.append(btn, p);
        li.append(q);
        const list = B.notes(r.item);
        if (list.length) {
          const wrap = mk('div', 'um-notes');
          list.forEach(n => {
            const box = mk('div', 'um-note um-note-' + n.kind);
            const body = mk('div', 'um-note-body');
            body.innerHTML = n.html;
            box.append(mk('span', 'um-note-label', this._lab(n.kind === 'explain' ? 'label-explain' : 'label-extra')), body);
            wrap.append(box);
            r.notes.push({ note: n, el: box });
          });
          li.append(wrap);
        }
        r.btn = btn;
        r.fix = fix;
        r.li = li;
        rows.append(li);
      });
      left.append(rows);

      const opts = mk('ol', 'um-opts');
      this._opts.forEach(o => {
        const li = mk('li', 'um-opt');
        li.append(mk('span', 'um-code', o.code), mk('span', 'um-text', o.text));
        o.el = li;
        opts.append(li);
      });
      right.append(opts);
      grid.append(left, right);

      const bar = mk('div', 'um-bar');
      this._submitBtn = mk('button', 'um-btn is-primary', this._lab('label-submit'));
      this._submitBtn.type = 'button';
      this._submitBtn.dataset.act = 'submit';
      const reset = mk('button', 'um-btn', this._lab('label-reset'));
      reset.type = 'button';
      reset.dataset.act = 'reset';
      this._score = mk('span', 'um-score');
      bar.append(this._submitBtn, reset, this._score);

      this._body.append(grid, bar);
      this._paintAll();
    }

    /* ---------- 作答 ---------- */

    _ownerOf(i) {
      return this._rows.find(r => r.sel === i) || null;
    }

    _openMenu(row) {
      this.closeMenu();
      const m = this._menu;
      m.textContent = '';
      if (row.sel != null) {
        const c = mk('button', 'um-mopt um-mclear', this._lab('label-clear'));
        c.type = 'button';
        c.dataset.i = '';
        m.append(c);
      }
      this._opts.forEach((o, i) => {
        const b = mk('button', 'um-mopt');
        b.type = 'button';
        b.dataset.i = i;
        const owner = this._ownerOf(i);
        const txt = mk('span', 'um-text', o.text);
        if (owner && owner !== row) {
          b.disabled = true;
          const name = owner.li.querySelector('.um-prompt').cloneNode(true);
          name.querySelectorAll('.um-fix').forEach(x => x.remove());
          let t = UiBank.normalize(name.textContent);
          if (t.length > 20) t = t.slice(0, 20) + '…';
          txt.append(mk('span', 'um-used', this._lab('label-used') + t));
        }
        if (owner === row) b.classList.add('is-on');
        b.append(mk('span', 'um-code', o.code), txt);
        m.append(b);
      });
      m.hidden = false;
      this._openRow = row;
      row.btn.classList.add('is-open');
      this._place();
    }

    closeMenu() {
      if (!this._menu) return;
      if (this._openRow) this._openRow.btn.classList.remove('is-open');
      this._openRow = null;
      this._menu.hidden = true;
    }

    _place() {
      const row = this._openRow;
      if (!row) return;
      const m = this._menu;
      const r = row.btn.getBoundingClientRect();
      m.style.left = '0px';
      m.style.top = '0px';
      const mw = m.offsetWidth, mh = m.offsetHeight, vw = window.innerWidth, vh = window.innerHeight, gap = 6;
      let top = r.bottom + gap;
      if (top + mh > vh - 8) top = r.top - gap - mh >= 8 ? r.top - gap - mh : Math.max(8, vh - 8 - mh);
      m.style.left = Math.min(Math.max(8, r.left), Math.max(8, vw - 8 - mw)) + 'px';
      m.style.top = top + 'px';
    }

    _pick(row, i) {
      if (i != null && this._ownerOf(i) && this._ownerOf(i) !== row) return;
      row.sel = i;
      this.closeMenu();
      this._paintAll();
      this.dispatchEvent(new CustomEvent('match-change', {
        bubbles: true,
        detail: { no: row.k + 1, id: row.item.id, code: i == null ? '' : this._opts[i].code, option: i == null ? '' : this._opts[i].text }
      }));
    }

    _paintAll() {
      const B = window.UiBank;
      const done = this._done;
      const showFix = this.hasAttribute('show-answer-on-wrong');
      this._rows.forEach(r => {
        const picked = r.sel != null;
        const ok = r.sel === r.ok;
        r.btn.textContent = picked ? this._opts[r.sel].code : (done ? this._lab('label-unanswered') : '▾');
        r.btn.classList.toggle('is-picked', picked && !done);
        r.btn.classList.toggle('is-ok', done && ok);
        r.btn.classList.toggle('is-bad', done && !ok);
        r.btn.disabled = done;
        const fixOn = done && !ok && showFix;
        r.fix.hidden = !fixOn;
        r.fix.textContent = fixOn ? this._lab('label-correct-answer-prefix') + this._opts[r.ok].code : '';
        r.notes.forEach(n => { n.el.hidden = !B.visible(n.note, done, ok); });
      });
      this._opts.forEach((o, i) => o.el.classList.toggle('is-used', !!this._ownerOf(i)));
    }

    submit() {
      if (this._done || !this._rows.length) return;
      this.closeMenu();
      this._done = true;
      this._paintAll();
      if (this._submitBtn) this._submitBtn.disabled = true;
      const results = this._rows.map(r => ({ no: r.k + 1, id: r.item.id, correct: r.sel === r.ok, answered: r.sel != null }));
      const score = results.filter(r => r.correct).length;
      this._score.textContent = this._lab('label-score').replace('{score}', score).replace('{total}', results.length);
      const values = this._rows.map(r => ({ no: r.k + 1, id: r.item.id, value: r.sel == null ? '' : this._opts[r.sel].code }));
      this.dispatchEvent(new CustomEvent('match-submit', {
        bubbles: true,
        detail: { results, score, total: results.length, allCorrect: score === results.length, values, value: values.map(v => v.no + '. ' + v.value).join('\n') }
      }));
    }

    reset() {
      if (!this._rows.length && !this._picked) return;
      this.closeMenu();
      if (this.hasAttribute('reshuffle-on-reset')) {
        window.UiBank.release(this.getAttribute('bank-group'), this._picked);
        this._draw();
      } else {
        this._done = false;
        this._rows.forEach(r => { r.sel = null; });
        if (this._submitBtn) this._submitBtn.disabled = false;
        this._score.textContent = '';
        this._paintAll();
      }
      this.dispatchEvent(new CustomEvent('match-reset', { bubbles: true }));
    }

    _alert(msg, bad) {
      const a = mk('div', 'um-alert' + (bad ? ' is-bad' : ''), msg);
      a.setAttribute('role', 'alert');
      this._alerts.replaceChildren(a);
    }
  }

  customElements.define('ui-match', UiMatch);
})();
