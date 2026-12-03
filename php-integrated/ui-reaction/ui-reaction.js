/**
 * ui-reaction.js：反應按鈕。蒐集使用者對網頁某一部分的反應，點擊後在背景送到 PHP 存進資料庫。
 *
 *   <script>window.UiReactionConfig = { sendUrl: '/php-integrated/ui-reaction/reaction.php' };</script>
 *
 *   <template id="rx-default">
 *     <reaction-item rid="clear"   label="看懂了" icon="emoji-smile"></reaction-item>
 *     <reaction-item rid="confuse" label="有點亂" icon="emoji-neutral"></reaction-item>
 *   </template>
 *
 *   <ui-reaction topic="lesson3-part1" source="rx-default"></ui-reaction>
 *   <ui-reaction topic="lesson3-part2" source="rx-default" button-style="fill"></ui-reaction>
 *
 * 圖示使用 Bootstrap Icons，請在頁面載入 bootstrap-icons 的 CSS。
 *
 * <ui-reaction> 屬性
 *   topic          這組反應屬於網頁的哪一部分（必填，最長 100 個字）；同一頁不能重複
 *   send-url       送出的網址；省略時用 window.UiReactionConfig.sendUrl
 *   source         <template> 的 id，從中複製 <reaction-item>（同 ui-cards 的 source）；和直接寫在裡面的 <reaction-item> 二選一
 *   title          按鈕列前面的提示文字
 *   show           both（預設，圖示加文字）、icon（只有圖示，文字變成滑鼠提示）、text（只有文字）
 *   button-style   outline（預設）、fill、soft、square（名稱同 ui-cards 的 tag-style）
 *   color          按鈕顏色，色票名稱或色碼，預設 key
 *   size           sm、md（預設）、lg
 *   align          left（預設）、center、right
 *
 * <reaction-item> 屬性
 *   rid            反應 id（必填）：英文、數字與 _ - : .，最長 60 個字；同一組不能重複
 *   label          反應名稱（必填，最長 120 個字），顯示在按鈕上，也會送到後端
 *   icon           Bootstrap Icons 名稱，emoji-smile 或 bi-emoji-smile 皆可
 *   color          只改這個按鈕的顏色
 *
 * 送出的資料（POST JSON）：topic、rid、label、page_url（完整網址）、visitor_id（匿名訪客代號）、client_time（瀏覽器時間）。
 * 每點一次送出一筆；同一個按鈕 1 秒內連點只算一次。送出失敗時先存在瀏覽器裡，下次載入頁面自動重送。
 *
 * 事件：reaction:send（detail：topic、rid、label）、reaction:sent（detail：topic、rid、ok、status、response）
 *
 * 違反下列任何一條，整組按鈕不顯示，並在主控台印出紅字錯誤：
 *   沒有 topic 或超過 100 個字、同一頁有兩組 topic 相同（兩組都不顯示）、沒有 send-url 也沒有全域設定、
 *   source 找不到或不是 <template>、同時有 source 和 <reaction-item>、沒有任何反應、
 *   rid 沒寫或格式不對、同一組 rid 重複、label 沒寫或超過 120 個字、
 *   show、button-style、size、align 的值不在清單裡。
 * 不使用 Shadow DOM。
 */
(() => {
  'use strict';
  if (customElements.get('ui-reaction')) return;

  const PALETTE = { background:'#0C0D0C', base:'#0C0D0C', shell:'#C6C7BD', vanilla:'#DBEDD8', yellow:'#E3D322', pink:'#FF91D7', red:'#EF6661', green:'#71CD76', blue:'#5DBAE8', brave:'#4F8BFF', violet:'#B484E8', gray:'#86877F', key:'#51DBCF', calm:'#A3C4BC', quiet:'#8EA4DE', sage:'#96AE76', playful:'#FFA987', urgent:'#FF2E63', energetic:'#B6FF00', dreamy:'#C394CD', salmon:'#FFC88A', 'bg-alternative':'#2D2D2D' };
  const color = v => { const t = String(v || '').trim(); return PALETTE[t.toLowerCase()] || t; };
  /* 兩個實色混成新的實色（soft 樣式的底色，不用透明度） */
  const mix = (hex, bg, k) => {
    const ok = h => /^#[0-9a-f]{3}([0-9a-f]{3})?$/i.test(h);
    if (!ok(hex) || !ok(bg)) return bg;
    const p = h => { h = h.replace('#', ''); if (h.length === 3) h = h.split('').map(c => c + c).join(''); return [0, 2, 4].map(i => parseInt(h.slice(i, i + 2), 16)); };
    const a = p(hex), b = p(bg);
    return '#' + a.map((v, i) => Math.round(v * k + b[i] * (1 - k)).toString(16).padStart(2, '0')).join('');
  };

  const SHOWS = ['both', 'icon', 'text'];
  const STYLES = ['outline', 'fill', 'soft', 'square'];
  const SIZES = ['sm', 'md', 'lg'];
  const ALIGNS = ['left', 'center', 'right'];
  const COOLDOWN = 1000;
  const QUEUE_KEY = 'ui-reaction:queue';
  const VISITOR_KEY = 'ui-reaction:visitor';

  const STYLE = `
ui-reaction{display:flex;flex-wrap:wrap;align-items:center;gap:10px;margin:12px 0;font-family:inherit;}
ui-reaction:not([data-ready]){visibility:hidden;}
ui-reaction[data-error]{visibility:hidden;}
ui-reaction[data-align="center"]{justify-content:center;}
ui-reaction[data-align="right"]{justify-content:flex-end;}
ui-reaction reaction-item{display:none;}
ui-reaction .urx-title{color:#86877F;font-size:0.95rem;margin:0 6px 0 0;}
ui-reaction .urx-btn{--c:#51DBCF;--on:#0C0D0C;--soft:#163734;display:inline-flex;align-items:center;gap:6px;font:inherit;line-height:1.5;cursor:pointer;
  border:2px solid var(--c);color:var(--c);background:transparent;border-radius:999px;padding:5px 16px;font-size:0.95rem;
  transition:background-color 188ms ease,color 188ms ease,transform 188ms ease;user-select:none;}
ui-reaction[data-size="sm"] .urx-btn{padding:3px 12px;font-size:0.85rem;}
ui-reaction[data-size="lg"] .urx-btn{padding:7px 20px;font-size:1.1rem;}
ui-reaction[data-style="fill"] .urx-btn{background:var(--c);color:var(--on);}
ui-reaction[data-style="soft"] .urx-btn{background:var(--soft);border-color:var(--soft);}
ui-reaction[data-style="square"] .urx-btn{border-radius:6px;}
ui-reaction .urx-btn:hover{background:var(--c);color:var(--on);}
ui-reaction[data-style="fill"] .urx-btn:hover{background:#DBEDD8;border-color:#DBEDD8;}
ui-reaction[data-show="icon"] .urx-btn{padding-left:10px;padding-right:10px;}
ui-reaction .urx-btn i{font-size:1.15em;line-height:1;}
ui-reaction .urx-btn .urx-ok{display:none;}
ui-reaction .urx-btn.urx-cool{cursor:default;}
ui-reaction .urx-btn.urx-done .urx-ok{display:inline;}
ui-reaction .urx-btn.urx-done .urx-ico{display:none;}
ui-reaction .urx-btn.urx-pop{animation:urx-pop 388ms ease;}
@keyframes urx-pop{0%{transform:scale(1);}38%{transform:scale(1.18);}100%{transform:scale(1);}}
`;
  const injectStyle = () => {
    if (document.querySelector('style[data-ui-reaction]')) return;
    const s = document.createElement('style');
    s.setAttribute('data-ui-reaction', '');
    s.textContent = STYLE;
    document.head.appendChild(s);
  };

  /* ---------- 匿名訪客代號 ---------- */
  const uuid = () => {
    if (window.crypto && crypto.randomUUID) return crypto.randomUUID();
    const b = new Uint8Array(16);
    (window.crypto || {}).getRandomValues ? crypto.getRandomValues(b) : b.forEach((_, i) => { b[i] = Math.floor(Math.random() * 256); });
    b[6] = (b[6] & 15) | 64; b[8] = (b[8] & 63) | 128;
    const h = [...b].map(x => x.toString(16).padStart(2, '0')).join('');
    return h.slice(0, 8) + '-' + h.slice(8, 12) + '-' + h.slice(12, 16) + '-' + h.slice(16, 20) + '-' + h.slice(20);
  };
  let visitor = null;
  const visitorId = () => {
    if (visitor) return visitor;
    try { visitor = localStorage.getItem(VISITOR_KEY); } catch (e) { visitor = null; }
    if (!visitor || !/^[0-9a-f-]{36}$/.test(visitor)) {
      visitor = uuid();
      try { localStorage.setItem(VISITOR_KEY, visitor); } catch (e) { /* 無法保存時，這次瀏覽仍用同一個代號 */ }
    }
    return visitor;
  };

  /* ---------- 送出與失敗重送 ---------- */
  const readQueue = () => { try { return JSON.parse(localStorage.getItem(QUEUE_KEY) || '[]') || []; } catch (e) { return []; } };
  const writeQueue = q => { try { localStorage.setItem(QUEUE_KEY, JSON.stringify(q.slice(-50))); } catch (e) { /* 略過 */ } };

  const post = (url, body) => fetch(url, {
    method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(body),
    keepalive: true, credentials: 'same-origin'
  }).then(r => r.json().catch(() => ({})).then(j => ({ status: r.status, json: j })));

  /* 網路失敗或伺服器錯誤（5xx）才重送；欄位錯誤（4xx）重送也沒用，直接放棄 */
  const shouldRetry = st => st === 0 || st >= 500;

  let flushed = false;
  const flushQueue = () => {
    if (flushed) return;
    flushed = true;
    const q = readQueue();
    if (!q.length) return;
    writeQueue([]);
    q.forEach(it => post(it.url, it.body).then(r => { if (shouldRetry(r.status)) writeQueue(readQueue().concat([it])); })
      .catch(() => writeQueue(readQueue().concat([it]))));
  };

  /* ---------- 同一頁的 topic 不能重複 ---------- */
  const topics = new Map();

  class UiReaction extends HTMLElement {
    connectedCallback() {
      if (this._started) return;
      this._started = true;
      injectStyle();
      /* 等整頁讀完，才能檢查 topic 有沒有重複 */
      const go = () => this._build();
      if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', go, { once: true });
      else go();
    }

    _fail(msgs) {
      msgs.forEach(m => console.error('[ui-reaction] 錯誤：' + m + '。整組按鈕不顯示。', this));
      this.setAttribute('data-error', '');
      this.replaceChildren();
    }

    _build() {
      const a = n => this.getAttribute(n), has = n => this.hasAttribute(n);
      const errs = [];
      const topic = (a('topic') || '').trim();
      const name = '<ui-reaction topic="' + topic + '">';
      if (!topic) errs.push('<ui-reaction> 沒有 topic');
      else if ([...topic].length > 100) errs.push(name + ' 的 topic 超過 100 個字');

      const cfg = window.UiReactionConfig || {};
      const url = (a('send-url') || cfg.sendUrl || '').trim();
      if (!url) errs.push(name + ' 沒有 send-url，也沒有 window.UiReactionConfig.sendUrl');

      const enumOk = (n, list, d) => { const v = (a(n) || d).trim().toLowerCase(); if (!list.includes(v)) errs.push(name + ' 的 ' + n + '="' + a(n) + '" 不是可用的值（' + list.join('、') + '）'); return v; };
      const show = enumOk('show', SHOWS, 'both');
      const bstyle = enumOk('button-style', STYLES, 'outline');
      const size = enumOk('size', SIZES, 'md');
      const align = enumOk('align', ALIGNS, 'left');

      /* 反應清單：source 的 template，或直接寫在裡面 */
      let items = [...this.querySelectorAll(':scope > reaction-item')];
      if (has('source')) {
        const id = (a('source') || '').replace(/^#/, '').trim();
        const t = document.getElementById(id);
        if (items.length) errs.push(name + ' 同時有 source 和 <reaction-item>，只能用一種');
        else if (!t) errs.push(name + ' 找不到 source="' + a('source') + '"');
        else if (t.tagName !== 'TEMPLATE') errs.push(name + ' 的 source="' + a('source') + '" 不是 <template>');
        else items = [...t.content.children].filter(n => n.localName === 'reaction-item');
      }
      if (!items.length && !errs.some(m => m.includes('source'))) errs.push(name + ' 沒有任何 <reaction-item>');

      const seen = new Set();
      const list = items.map((it, i) => {
        const rid = (it.getAttribute('rid') || '').trim(), label = (it.getAttribute('label') || '').trim();
        const nm = name + ' 第 ' + (i + 1) + ' 個反應';
        if (!rid) errs.push(nm + '沒有 rid');
        else if (!/^[A-Za-z0-9_\-:.]{1,60}$/.test(rid)) errs.push(nm + '的 rid="' + rid + '" 只能用英文、數字與 _ - : .，最長 60 個字');
        else if (seen.has(rid)) errs.push(name + ' 的 rid="' + rid + '" 重複');
        seen.add(rid);
        if (!label) errs.push(nm + '沒有 label');
        else if ([...label].length > 120) errs.push(nm + '的 label 超過 120 個字');
        return { rid, label, icon: (it.getAttribute('icon') || '').trim(), color: it.getAttribute('color') };
      });

      /* topic 重複：兩組都不顯示 */
      if (topic) {
        const other = topics.get(topic);
        if (other && other !== this && other.isConnected) {
          errs.push('同一頁有兩組 topic="' + topic + '"');
          if (!other.hasAttribute('data-error')) other._fail(['同一頁有兩組 topic="' + topic + '"']);
        } else topics.set(topic, this);
      }

      if (errs.length) { this._fail(errs); return; }

      this._topic = topic;
      /* 存成完整網址：失敗重送時可能是在別的頁面，相對網址會指錯地方 */
      this._url = new URL(url, location.href).href;
      this.setAttribute('data-show', show);
      this.setAttribute('data-style', bstyle);
      this.setAttribute('data-size', size);
      this.setAttribute('data-align', align);

      const base = color(a('color') || 'key');
      const parts = [];
      if (a('title')) {
        const t = document.createElement('span');
        t.className = 'urx-title';
        t.textContent = a('title');
        parts.push(t);
      }
      list.forEach(r => {
        const b = document.createElement('button');
        b.type = 'button';
        b.className = 'urx-btn';
        const c = r.color ? color(r.color) : base;
        b.style.setProperty('--c', c);
        b.style.setProperty('--soft', mix(c, '#0C0D0C', 0.18));
        if (show !== 'text' && r.icon) {
          const ic = document.createElement('i');
          ic.className = 'urx-ico bi ' + (r.icon.startsWith('bi-') ? r.icon : 'bi-' + r.icon);
          b.appendChild(ic);
        }
        const ok = document.createElement('i');
        ok.className = 'urx-ok bi bi-check-lg';
        b.appendChild(ok);
        if (show !== 'icon') {
          const s = document.createElement('span');
          s.className = 'urx-label';
          s.textContent = r.label;
          b.appendChild(s);
        } else b.title = r.label;
        b.addEventListener('click', () => this._click(b, r));
        parts.push(b);
      });
      this.replaceChildren(...parts);
      this.setAttribute('data-ready', '');
      flushQueue();
    }

    _click(btn, r) {
      /* 冷卻：同一個按鈕 1 秒內連點只算一次 */
      if (btn._cool) return;
      btn._cool = true;
      btn.classList.add('urx-cool', 'urx-done');
      btn.classList.remove('urx-pop');
      void btn.offsetWidth;
      btn.classList.add('urx-pop');
      setTimeout(() => { btn._cool = false; btn.classList.remove('urx-cool', 'urx-done', 'urx-pop'); }, COOLDOWN);

      const body = {
        topic: this._topic, rid: r.rid, label: r.label,
        page_url: location.href, visitor_id: visitorId(), client_time: new Date().toISOString()
      };
      this.dispatchEvent(new CustomEvent('reaction:send', { bubbles: true, detail: { topic: body.topic, rid: r.rid, label: r.label } }));
      const done = (ok, status, response) => this.dispatchEvent(new CustomEvent('reaction:sent', { bubbles: true, detail: { topic: body.topic, rid: r.rid, ok, status, response } }));
      post(this._url, body).then(res => {
        const ok = res.status === 200 && res.json && res.json.ok === true;
        if (!ok && shouldRetry(res.status)) writeQueue(readQueue().concat([{ url: this._url, body }]));
        if (!ok) console.warn('[ui-reaction] 送出失敗（HTTP ' + res.status + '）：' + ((res.json && res.json.error) || '沒有說明'), this);
        done(ok, res.status, res.json);
      }).catch(e => {
        writeQueue(readQueue().concat([{ url: this._url, body }]));
        console.warn('[ui-reaction] 送出失敗，已存在瀏覽器裡，下次載入頁面時重送：' + e.message, this);
        done(false, 0, null);
      });
    }
  }

  customElements.define('ui-reaction', UiReaction);
  customElements.define('reaction-item', class extends HTMLElement {});
  window.UiReaction = UiReaction;
})();
