/* ui-bank.js
 * 共用題庫 <q-bank>：題目只寫一次，ui-fillin（選擇、輸入）與 ui-match（配合題）都能抽題使用。
 *
 *   <q-bank id="unit3" src="unit3.json">
 *     <q-item tags="tense" level="2">
 *       <q-prompt>She has lived here ___ ten years.</q-prompt>
 *       <q-answer>for</q-answer>
 *       <q-wrong>since</q-wrong>
 *       <q-explain>for 接一段時間。</q-explain>
 *       <extra-info>例：for three years</extra-info>
 *     </q-item>
 *     <q-item tags="vocab" prompt="mitigate" answer="減輕、緩和"></q-item>
 *   </q-bank>
 *
 * 比對規則（所有題型共用）：大小寫永遠敏感；頭尾空白去掉，中間連續空白（含全形空白）合併成一個。
 */
(() => {
  'use strict';
  if (window.UiBank) return;

  const BLANK_RE = /_{3,}/;
  const warned = new Set();
  const warn = m => {
    if (warned.has(m)) return;
    warned.add(m);
    console.warn('[ui-bank] ' + m);
  };

  const style = document.createElement('style');
  style.id = 'ui-bank-style';
  style.textContent = 'q-bank,q-item,q-prompt,q-answer,q-wrong,q-explain,extra-info{display:none}' +
    'ui-match q-item,ui-match q-item *{display:none}';
  (document.head || document.documentElement).appendChild(style);

  /* ---------- 文字工具 ---------- */

  /* \s 已涵蓋一般空白、Tab、不斷行空格與全形空白 */
  const normalize = s => String(s == null ? '' : s).replace(/\s+/g, ' ').trim();
  const same = (a, b) => normalize(a) === normalize(b);

  /* 以 | 分隔，\| 表示字面的直線 */
  const splitBar = s => {
    const out = [];
    let cur = '';
    const t = String(s || '');
    for (let i = 0; i < t.length; i++) {
      const c = t[i];
      if (c === '\\' && i + 1 < t.length) { cur += t[++i]; continue; }
      if (c === '|') { out.push(cur); cur = ''; continue; }
      cur += c;
    }
    out.push(cur);
    return out.map(normalize).filter(Boolean);
  };

  /* 給 ui-fillin 大括號語法用的跳脫 */
  const escapeBrace = s => String(s).replace(/[\\|{}*]/g, c => '\\' + c);

  const shuffle = arr => {
    const a = arr.slice();
    for (let i = a.length - 1; i > 0; i--) {
      let j;
      if (window.crypto && window.crypto.getRandomValues) {
        const u = new Uint32Array(1);
        window.crypto.getRandomValues(u);
        j = u[0] % (i + 1);
      } else {
        j = Math.floor(Math.random() * (i + 1));
      }
      const t = a[i]; a[i] = a[j]; a[j] = t;
    }
    return a;
  };

  const splitList = s => String(s || '').split(/[\s,，、]+/).map(x => x.trim()).filter(Boolean);

  /* level="2" 或 "1-3" */
  const parseLevel = s => {
    const t = String(s || '').trim();
    if (!t) return null;
    const m = /^(\d+)\s*(?:-\s*(\d+))?$/.exec(t);
    if (!m) { warn('level「' + t + '」格式應為數字或範圍，例如 2 或 1-3，已忽略'); return null; }
    const a = +m[1], b = m[2] != null ? +m[2] : a;
    return [Math.min(a, b), Math.max(a, b)];
  };

  const SHOWS = ['after', 'wrong', 'always'];
  const normShow = (v, where) => {
    const t = String(v || '').trim().toLowerCase();
    if (!t) return 'after';
    if (SHOWS.includes(t)) return t;
    warn(where + ' 的 show 可用 ' + SHOWS.join('、') + '，目前為「' + t + '」，已改用 after');
    return 'after';
  };

  /* ---------- 題目解析 ---------- */

  let autoId = 0;

  /* 標準化成：{ id, bank, prompt(html), answers[], wrong[], explain:{html,show}|null, extras:[{html,show}], tags[], level } */
  function makeItem(raw, bankId) {
    const answers = [].concat(raw.answers || []).map(normalize).filter(Boolean);
    const uniq = [];
    answers.forEach(a => { if (!uniq.includes(a)) uniq.push(a); });
    const wrong = [];
    [].concat(raw.wrong || []).map(normalize).filter(Boolean).forEach(w => {
      if (!uniq.includes(w) && !wrong.includes(w)) wrong.push(w);
    });
    return {
      id: String(raw.id || '').trim() || (bankId + '-' + (++autoId)),
      bank: bankId,
      prompt: String(raw.prompt || '').trim(),
      answers: uniq,
      wrong,
      explain: raw.explain && String(raw.explain.html || '').trim() ? { html: String(raw.explain.html).trim(), show: raw.explain.show || 'after' } : null,
      extras: [].concat(raw.extras || []).filter(x => x && String(x.html || '').trim()).map(x => ({ html: String(x.html).trim(), show: x.show || 'after' })),
      tags: [].concat(raw.tags || []),
      level: raw.level != null && raw.level !== '' && isFinite(+raw.level) ? +raw.level : null
    };
  }

  function fromElement(q, bankId) {
    const kids = tag => [...q.children].filter(c => c.localName === tag);
    const promptEl = kids('q-prompt')[0];
    const answers = q.hasAttribute('answer') ? splitBar(q.getAttribute('answer')) : [];
    kids('q-answer').forEach(a => answers.push(a.textContent));
    const wrong = q.hasAttribute('wrong') ? splitBar(q.getAttribute('wrong')) : [];
    kids('q-wrong').forEach(w => wrong.push(w.textContent));
    const ex = kids('q-explain');
    let explain = null;
    if (ex.length) {
      explain = { html: ex.map(e => e.innerHTML.trim()).filter(Boolean).join('<br>'), show: normShow(ex[0].getAttribute('show'), '<q-explain>') };
    } else if (q.hasAttribute('explain')) {
      explain = { html: escHTML(q.getAttribute('explain')), show: 'after' };
    }
    const extras = kids('extra-info').map(e => ({ html: e.innerHTML, show: normShow(e.getAttribute('show'), '<extra-info>') }));
    return makeItem({
      id: q.getAttribute('id') || q.getAttribute('qid'),
      prompt: promptEl ? promptEl.innerHTML : escHTML(q.getAttribute('prompt') || ''),
      answers, wrong, explain, extras,
      tags: splitList(q.getAttribute('tags')),
      level: q.getAttribute('level')
    }, bankId);
  }

  function escHTML(s) {
    return String(s).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
  }

  /* JSON：陣列，或 { items: [...] }。answer、wrong 可為字串或陣列；extra 可為字串、物件或陣列 */
  function fromJSON(o, bankId) {
    const list = v => (v == null ? [] : Array.isArray(v) ? v : [v]);
    const asNote = (v, where) => (typeof v === 'string' ? { html: v, show: 'after' } : v && typeof v === 'object' ? { html: v.html || '', show: normShow(v.show, where) } : null);
    return makeItem({
      id: o.id,
      prompt: o.prompt || '',
      answers: list(o.answer).map(String),
      wrong: list(o.wrong).map(String),
      explain: o.explain != null ? asNote(o.explain, 'JSON 的 explain') : null,
      extras: list(o.extra).map(x => asNote(x, 'JSON 的 extra')).filter(Boolean),
      tags: Array.isArray(o.tags) ? o.tags.map(String) : splitList(o.tags),
      level: o.level
    }, bankId);
  }

  function parseChildren(host, bankId) {
    const items = [...host.children].filter(c => c.localName === 'q-item').map(q => fromElement(q, bankId));
    items.forEach(it => { if (!it.answers.length) warn('題目「' + it.id + '」沒有答案，已略過'); });
    return items.filter(it => it.answers.length);
  }

  /* ---------- 題庫登記 ---------- */

  const banks = {};     /* id -> { items, promise } */
  const waits = {};     /* id -> { promise, resolve, reject } */

  const waitFor = id => {
    if (!waits[id]) {
      let resolve, reject;
      const promise = new Promise((a, b) => { resolve = a; reject = b; });
      promise.catch(() => {});
      waits[id] = { promise, resolve, reject };
    }
    return waits[id];
  };

  function ready(id) {
    id = String(id || '').trim();
    if (!id) return Promise.reject(new Error('沒有指定題庫 id'));
    const w = waitFor(id);
    /* 整頁載入完畢仍沒有這個題庫，就放棄等待 */
    const giveUp = () => setTimeout(() => {
      if (!banks[id]) w.reject(new Error('找不到題庫 <q-bank id="' + id + '">'));
    }, 0);
    if (document.readyState === 'complete') giveUp();
    else window.addEventListener('load', giveUp, { once: true });
    return w.promise;
  }

  class QBank extends HTMLElement {
    connectedCallback() {
      if (this._started) return;
      this._started = true;
      if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', () => this._load(), { once: true });
      else this._load();
    }

    _load() {
      const id = String(this.id || '').trim();
      if (!id) { warn('<q-bank> 需要 id，其他元件才能用 bank="…" 指向它'); return; }
      const w = waitFor(id);
      const entry = banks[id] = { id, items: parseChildren(this, id) };
      const src = String(this.getAttribute('src') || '').trim();
      const done = () => {
        const seen = new Set();
        entry.items = entry.items.filter(it => {
          if (seen.has(it.id)) { warn('題庫「' + id + '」有重複的題目 id「' + it.id + '」，只保留第一題'); return false; }
          seen.add(it.id);
          return true;
        });
        this.dispatchEvent(new CustomEvent('bank-ready', { bubbles: true, detail: { id, count: entry.items.length } }));
        w.resolve(entry);
      };
      if (!src) { done(); return; }
      fetch(src)
        .then(r => { if (!r.ok) throw new Error('HTTP ' + r.status); return r.json(); })
        .then(data => {
          const arr = Array.isArray(data) ? data : (data && Array.isArray(data.items) ? data.items : null);
          if (!arr) throw new Error('JSON 應為陣列或 { "items": [...] }');
          const extra = arr.map(o => fromJSON(o || {}, id)).filter(it => {
            if (!it.answers.length) warn('題目「' + it.id + '」沒有答案，已略過');
            return it.answers.length;
          });
          entry.items = entry.items.concat(extra);
          done();
        })
        .catch(err => {
          warn('題庫「' + id + '」讀不到 ' + src + '（' + err.message + '）。用 file:// 直接開啟頁面時無法讀取 JSON，請放在網站上測試。頁面上的題目照常可用。');
          done();
        });
    }
  }

  /* ---------- 抽題 ---------- */

  const groups = {};    /* group -> Set(bankId:itemId) */
  const gkey = it => it.bank + ':' + it.id;

  /* opts: { tags, level, pick, group, random, unique, need } */
  function select(items, opts) {
    opts = opts || {};
    const tags = splitList(opts.tags);
    const lv = parseLevel(opts.level);
    let pool = items.filter(it =>
      (!tags.length || it.tags.some(t => tags.includes(t))) &&
      (!lv || (it.level != null && it.level >= lv[0] && it.level <= lv[1])) &&
      (!opts.need || opts.need(it)));
    const used = opts.group ? (groups[opts.group] || (groups[opts.group] = new Set())) : null;
    if (used) pool = pool.filter(it => !used.has(gkey(it)));

    const n = parseInt(opts.pick, 10);
    const limit = n > 0 ? n : pool.length;
    if (limit < pool.length || opts.random) pool = shuffle(pool);

    const out = [];
    const seen = [];
    for (const it of pool) {
      if (out.length >= limit) break;
      if (opts.unique) {
        const a = it.answers[0];
        if (seen.includes(a)) continue;
        seen.push(a);
      }
      out.push(it);
    }
    if (n > 0 && out.length < n) warn('想抽 ' + n + ' 題，但符合條件的只有 ' + out.length + ' 題');
    if (used) out.forEach(it => used.add(gkey(it)));
    /* bank-pick 決定抽哪幾題；沒有 random 時，抽到的題目照題庫原本的順序排 */
    if (!opts.random) out.sort((a, b) => items.indexOf(a) - items.indexOf(b));
    return out;
  }

  function release(group, list) {
    const used = group && groups[group];
    if (!used) return;
    (list || []).forEach(it => used.delete(gkey(it)));
  }

  /* 從其他題目的答案借干擾項：排除本題所有可接受答案、已有的干擾項，不重複 */
  function borrow(item, pool, n, avoid) {
    const block = item.answers.concat(item.wrong, avoid || []);
    const cands = [];
    pool.forEach(o => {
      if (o === item) return;
      const a = o.answers[0];
      if (a && !block.includes(a) && !cands.includes(a)) cands.push(a);
    });
    return shuffle(cands).slice(0, Math.max(0, n));
  }

  /* 題目說明區塊：q-explain 與 extra-info 依 show 與對錯決定要不要顯示 */
  function notes(item) {
    const out = [];
    if (item.explain) out.push({ kind: 'explain', html: item.explain.html, show: item.explain.show });
    item.extras.forEach(x => out.push({ kind: 'extra', html: x.html, show: x.show }));
    return out;
  }
  const visible = (note, done, correct) => note.show === 'always' || (done && (note.show === 'after' || (note.show === 'wrong' && !correct)));

  customElements.define('q-bank', QBank);

  window.UiBank = {
    ready, select, release, borrow, notes, visible,
    normalize, same, splitBar, escapeBrace, shuffle,
    fromChildren: (host, id) => parseChildren(host, id || ('inline' + (++autoId))),
    hasBlank: it => BLANK_RE.test(it.prompt),
    BLANK_RE,
    get banks() { return banks; }
  };
})();
