/* =========================================================================
 * <ui-subtitle> 字幕條：教學用的中英混雜字幕，預設手動一句一句切換，沒有任何動畫
 *
 * <ui-subtitle>
 *   <sub-group id="tip">
 *     <sub-line speaker="Teacher">先圈出題目裡的 <c-calm>keywords</c-calm>。</sub-line>
 *     <sub-line>像 <b>describe</b> 和 <u>recently</u> 都要注意。</sub-line>
 *   </sub-group>
 *   <sub-group id="auto" next-by="time">
 *     <sub-line at="0">這一段依時間自動播放。</sub-line>
 *     <sub-line at="2.5" end="6">第二句提早消失。</sub-line>
 *   </sub-group>
 * </ui-subtitle>
 *
 * 手動切換：每按一次 key-next 換下一句；一段的最後一句之後再按，字幕清空；再按，接著播下一段。
 * 直接寫在 <ui-subtitle> 底下、沒包 <sub-group> 的句子，連續的幾句自動當成一段。
 *
 * <ui-subtitle> 屬性
 *   place          page（預設）：固定在視窗下方中央；inline：顯示在標籤所在的位置
 *   over           疊在指定元素的下方中央，例如影片；寫了就忽略 place
 *   bottom         與底邊的距離，page 預設 80px，over 預設 28px
 *   font-size      字級，預設 1rem
 *   max-width      最大寬度，預設 80%（page 是視窗寬度、over 是元素寬度、inline 是外層寬度）
 *   text-color、bg、border-color   文字、底色、外框顏色，接受色票名稱或色碼
 *   next-by        key（預設）：手動切換；time：依 at 自動播放。各段可用自己的 next-by 覆寫
 *   key-next       下一句，預設 ctrl+alt+num5
 *   key-prev       上一句，預設不設
 *   hotkeys        off：關閉快捷鍵
 *   autoplay       布林：載入後直接開始第一段
 *   end-dot        布林：每一段的最後一句，結尾加上小圖示，提示再按一次就清空
 *   end-dot-icon   結尾圖示，Bootstrap Icons 類別，預設 bi-star（頁面要載入 bootstrap-icons 的 CSS）
 *   end-dot-color  結尾圖示的顏色，預設 yellow
 *   按鍵寫法同 ui-storyboard：單鍵（f20）、組合（ctrl+alt+num5），用 | 寫多組；num0 到 num9 是數字鍵盤
 *
 * <sub-group> 屬性：next-by、for（影片或音檔的 id，跟著它的播放進度）、stay（依時間播放時最後一句留著）、
 *                   end-dot、end-dot-icon、end-dot-color（只改這一段）
 * <sub-line> 屬性：at（開始時間，從這一段開始起算；有 for 時是影片的時間）、end（提早消失）、speaker、speaker-color
 *
 * 簡寫：直接在 <ui-subtitle> 或 <sub-group> 裡寫文字，一行就是一句，元件自動轉成 <sub-line>
 *   Nelson||剛起步……        說話者||句子
 *   [1:05] 句子              at="1:05"
 *   [1:05~1:09] 句子         at="1:05" end="1:09"
 *   {#tip next-by="time"}    單獨一行：從這裡開始是 id 為 tip 的一段（只能寫在 <ui-subtitle> 底下）
 *   空行只是排版，不分段；句中換行寫 <br>；\|| 與 \[ 照原樣顯示
 * 代入：句子裡的 ${current}、${total} 顯示時換成目前第幾句、總句數（整條字幕一起數）；\${current} 照原樣顯示
 * src：<ui-subtitle src="narration.js"> 從外部 .js 讀旁白，旁白檔寫法：
 *   UiSubtitle.text(function () {/*
 *   Nelson||第一句
 *   第二句
 *   *\/});
 *   也可以在頁面直接載入旁白檔，第一個參數寫字幕條：UiSubtitle.text('#sub1', function () {/* … *\/});
 *
 * 方法：<ui-subtitle> 與 <sub-group> 都有 play()、next()、prev()、stop()、reset()
 * 事件：subtitle:line（detail：index、group、text、last）、subtitle:end（一段播完，從 sub-group 發出）、
 *       subtitle:finish（最後一段播完，從 ui-subtitle 發出），都會冒泡
 * ========================================================================= */
(function () {
  'use strict';
  if (customElements.get('ui-subtitle')) return;

  /* ---------- 色票 ---------- */
  const PALETTE = {
    base: '#0C0D0C', background: '#0C0D0C', shell: '#C6C7BD', vanilla: '#DBEDD8', yellow: '#E3D322', pink: '#FF91D7',
    red: '#EF6661', green: '#71CD76', blue: '#5DBAE8', brave: '#4F8BFF', violet: '#B484E8', gray: '#86877F',
    key: '#51DBCF', calm: '#A3C4BC', quiet: '#8EA4DE', sage: '#96AE76', playful: '#FFA987', urgent: '#FF2E63', energetic: '#B6FF00',
    dreamy: '#C394CD', salmon: '#FFC88A', 'bg-alternative': '#2D2D2D'
  };
  /* speaker 依出現順序輪流配色，同一個名字同一個顏色 */
  const SPEAKER = ['key', 'pink', 'yellow', 'blue', 'violet', 'playful', 'green', 'salmon', 'quiet', 'dreamy'];
  const LAST_HOLD = 3;   // 依時間播放時，最後一句沒寫 end 的顯示秒數

  const color = (v, d) => { const t = String(v == null ? '' : v).trim(); return t ? (PALETTE[t.toLowerCase()] || t) : d; };
  const num = (v, d) => { const n = parseFloat(v); return Number.isFinite(n) ? n : d; };
  /* 只寫數字時補上單位 */
  const len = (v, d, unit) => { const t = String(v == null ? '' : v).trim(); if (!t) return d; return /^\d*\.?\d+$/.test(t) ? t + unit : t; };
  const isOn = (el, n) => el.hasAttribute(n) && String(el.getAttribute(n)).trim().toLowerCase() !== 'false';
  /* Bootstrap Icons 類別：bi-star 或 bi bi-star 都可以，只留 bi- 開頭的類別 */
  const iconOf = v => String(v == null ? '' : v).trim().split(/\s+/).filter(t => /^bi-[a-z0-9-]+$/.test(t)).join(' ');
  /* 時間：秒數（65、65.5）、分:秒（1:05、1:05.5）或 時:分:秒，和 ui-playlist 相同 */
  const parseT = v => {
    const s = String(v == null ? '' : v).trim();
    if (!/^\d+(\.\d+)?(:\d+(\.\d+)?){0,2}$/.test(s)) return NaN;
    return s.split(':').reduce((acc, p) => acc * 60 + num(p, 0), 0);
  };

  /* ---------- 快捷鍵（寫法與 ui-storyboard 相同，另外支援數字鍵盤 num0 到 num9） ---------- */
  const MODS = { ctrl: 'ctrl', control: 'ctrl', shift: 'shift', alt: 'alt', option: 'alt', meta: 'meta', cmd: 'meta', command: 'meta', win: 'meta' };
  const ALIAS = { esc: 'escape', del: 'delete', space: ' ', spacebar: ' ', return: 'enter', left: 'arrowleft', right: 'arrowright', up: 'arrowup', down: 'arrowdown' };
  const keyAlias = t => { const m = /^(?:numpad|num)(\d)$/.exec(t); return m ? 'num' + m[1] : (ALIAS[t] || t); };
  const parseKeys = spec => {
    const s = String(spec == null ? '' : spec).trim();
    if (!s || s.toLowerCase() === 'off') return [];
    return s.split('|').map(b => {
      const m = { ctrl: false, shift: false, alt: false, meta: false }, keys = [];
      b.trim().split('+').map(t => t.trim().toLowerCase()).filter(Boolean).forEach(t => { if (MODS[t]) m[MODS[t]] = true; else keys.push(keyAlias(t)); });
      return keys.length ? { m, keys } : null;
    }).filter(Boolean);
  };
  const keyNames = e => {
    const n = [String(e.key || '').toLowerCase()], c = e.code || '';
    const x = /^Key([A-Z])$/.exec(c) || /^Digit(\d)$/.exec(c) || /^Numpad(\d)$/.exec(c);
    if (x) n.push(x[1].toLowerCase()); else if (/^F\d+$/.test(c)) n.push(c.toLowerCase());
    const p = /^Numpad(\d)$/.exec(c);
    if (p) n.push('num' + p[1]);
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

  /* ---------- 樣式（CSS 與 JS 同檔；沒有 transition 與 animation） ---------- */
  const STYLE_ID = 'ui-subtitle-style';
  const injectStyle = () => {
    if (document.getElementById(STYLE_ID)) return;
    const s = document.createElement('style');
    s.id = STYLE_ID;
    s.textContent = [
      'ui-subtitle{display:block;}',
      'ui-subtitle sub-group{display:block;}',
      'ui-subtitle sub-line{display:none;}',
      '.usub-slot{display:flex;justify-content:center;align-items:flex-end;box-sizing:border-box;min-height:calc(var(--usub-fs) * 1.6 + 18px);}',
      '.usub-box{box-sizing:border-box;max-width:var(--usub-max);margin:0;padding:8px 20px;background:var(--usub-bg);color:var(--usub-text);' +
        'border:1px solid var(--usub-border);border-radius:8px;font-size:var(--usub-fs);line-height:1.6;font-weight:500;text-align:center;overflow-wrap:break-word;}',
      '.usub-box.usub-fixed{position:fixed;z-index:1080;width:max-content;transform:translateX(-50%);pointer-events:none;}',
      '.usub-box.usub-empty{display:none;}',
      '.usub-box b,.usub-box strong{font-weight:700;}',
      '.usub-box u{text-decoration:underline;text-underline-offset:3px;}',
      '.usub-who{font-weight:700;margin-right:8px;color:var(--usub-who);}',
      '.usub-end{font-size:.75em;margin-left:6px;color:var(--usub-end);}'
    ].join('\n');
    (document.head || document.documentElement).appendChild(s);
  };

  /* ---------- 共用：所有字幕條、快捷鍵與影片 ---------- */
  const INSTANCES = [];
  let ACTIVE = null;   // 最近一次被觸發的字幕條；同一組快捷鍵只控制它

  let keyReady = false;
  const listenKeys = () => {
    if (keyReady) return;
    keyReady = true;
    document.addEventListener('keydown', e => {
      if (e.isComposing || e.repeat) return;
      const t = e.target;
      if (t && (t.isContentEditable || /^(INPUT|TEXTAREA|SELECT)$/.test(t.tagName))) return;
      const hits = INSTANCES.filter(s => s.isConnected && s._opts && (matchKeys(s._opts.keys.next, e) || matchKeys(s._opts.keys.prev, e)));
      if (!hits.length) return;
      const s = hits.indexOf(ACTIVE) >= 0 ? ACTIVE : hits[0];
      e.preventDefault();
      if (matchKeys(s._opts.keys.next, e)) s.next(); else s.prev();
    }, true);
  };

  /* 影片與音檔的事件不會冒泡，在 document 的捕獲階段接收；播放中用 requestAnimationFrame 讀時間，比 timeupdate 準 */
  const MEDIA_LOOP = new WeakMap();
  const mediaTick = m => INSTANCES.forEach(s => s._onMedia(m));
  ['timeupdate', 'seeked', 'seeking', 'loadedmetadata', 'play', 'pause', 'ended'].forEach(type => {
    document.addEventListener(type, e => {
      const m = e.target;
      if (!(m instanceof HTMLMediaElement)) return;
      mediaTick(m);
      if (type === 'play' && !MEDIA_LOOP.get(m)) {
        const loop = () => {
          mediaTick(m);
          if (!m.paused && !m.ended) MEDIA_LOOP.set(m, requestAnimationFrame(loop)); else MEDIA_LOOP.delete(m);
        };
        MEDIA_LOOP.set(m, requestAnimationFrame(loop));
      }
    }, true);
  });
  const forTarget = g => String(g.getAttribute('for') || '').trim();
  const mediaMatch = (g, m) => {
    const sel = forTarget(g);
    if (!sel) return false;
    if (m.id && m.id === sel.replace(/^#/, '')) return true;
    try { return m.matches(sel); } catch (e) { return false; }
  };
  const findEl = sel => {
    const s = String(sel || '').trim();
    if (!s) return null;
    let el = document.getElementById(s.replace(/^#/, ''));
    if (!el) { try { el = document.querySelector(s); } catch (e) { el = null; } }
    return el;
  };

  /* ---------- 簡寫：一行一句 ---------- */
  const esc = s => String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
  const unesc = s => { const d = document.createElement('div'); d.innerHTML = s; return d.textContent; };
  /* 可以夾在句子裡的行內標籤；其他標籤會把前後的文字分開處理 */
  const INLINE = /^(b|strong|u|i|em|br|span|small|sup|sub|mark|s|del|ins|code|kbd|q|a|img|wbr)$|^c-[a-z-]+$/;
  const isLoose = n => n.nodeType === 3 || (n.nodeType === 1 && INLINE.test(n.localName));
  const MARK = /^\{#([A-Za-z][\w-]*)\s*([^}]*)\}$/;
  const TIME = /^\[\s*(\d[\d:.]*)\s*(?:~\s*(\d[\d:.]*)\s*)?\]\s*/;
  const ATTR = /([A-Za-z][\w-]*)(?:\s*=\s*(?:"([^"]*)"|'([^']*)'|([^\s"']+)))?/g;
  /* 找第一個沒有反斜線在前面的 || */
  const findBar = s => {
    let k = s.indexOf('||');
    while (k > 0 && s[k - 1] === '\\') k = s.indexOf('||', k + 2);
    return k;
  };
  /* 一行文字（HTML）轉成 <sub-line>；空行回傳 null */
  const lineOf = h => {
    let s = h.trim();
    if (!s) return null;
    const el = document.createElement('sub-line');
    const t = TIME.exec(s);
    if (t) {
      el.setAttribute('at', t[1]);
      if (t[2]) el.setAttribute('end', t[2]);
      s = s.slice(t[0].length);
    } else if (s.slice(0, 2) === '\\[') {
      s = s.slice(1);
    }
    const k = findBar(s);
    if (k > 0) {
      const who = s.slice(0, k).trim();
      if (who && who.indexOf('<') < 0) { el.setAttribute('speaker', unesc(who)); s = s.slice(k + 2).trim(); }
    }
    el.innerHTML = s.replace(/\\\|\|/g, '||');
    return el;
  };
  /* 一串連續的文字與行內標籤，依換行切成一行一行（標籤內部的換行不切） */
  const splitRun = nodes => {
    const out = [''];
    nodes.forEach(n => {
      if (n.nodeType === 3) {
        const parts = n.nodeValue.split(/\r?\n/);
        out[out.length - 1] += esc(parts[0]);
        for (let i = 1; i < parts.length; i++) out.push(esc(parts[i]));
      } else {
        out[out.length - 1] += n.outerHTML;
      }
    });
    return out;
  };

  /* ---------- src：外部旁白檔 ---------- */
  const SRC = new Map();   // 旁白檔網址 → { state: loading、ok、fail, html, why, subs }
  const absUrl = s => { try { return new URL(s, document.baseURI).href; } catch (e) { return String(s); } };
  /* 旁白檔的內容：function () {/* … *\/} 取註解裡的文字；也接受字串 */
  const contentOf = v => {
    if (typeof v === 'function') {
      const s = Function.prototype.toString.call(v), a = s.indexOf('/*'), b = s.lastIndexOf('*/');
      return a >= 0 && b > a ? s.slice(a + 2, b) : '';
    }
    return v == null ? '' : String(v);
  };
  const deliver = r => { const subs = Array.from(r.subs); r.subs.clear(); subs.forEach(s => s._srcDone(r)); };
  const loadSrc = (url, sub) => {
    let r = SRC.get(url);
    if (r && r.state !== 'loading') { sub._srcDone(r); return; }
    if (!r) {
      r = { state: 'loading', html: null, why: '', subs: new Set() };
      SRC.set(url, r);
      const sc = document.createElement('script');
      sc.src = url;
      sc.onload = () => {
        if (r.html == null) { r.state = 'fail'; r.why = 'empty'; } else r.state = 'ok';
        deliver(r);
      };
      sc.onerror = () => { r.state = 'fail'; r.why = 'missing'; deliver(r); };
      (document.head || document.documentElement).appendChild(sc);
    }
    r.subs.add(sub);
  };

  /* ---------- <ui-subtitle> ---------- */
  class UiSubtitle extends HTMLElement {
    connectedCallback() {
      injectStyle();
      if (INSTANCES.indexOf(this) < 0) INSTANCES.push(this);
      if (document.readyState === 'loading') {
        document.addEventListener('DOMContentLoaded', () => { if (this.isConnected) this._setup(); }, { once: true });
      } else {
        this._setup();
      }
    }

    disconnectedCallback() {
      this._halt();
      this._overLoop(false);
      if (this._mo) this._mo.disconnect();
      if (this._box && this._box.parentNode && this._opts && this._opts.place !== 'inline') this._box.remove();
      if (this._slot) this._slot.remove();
      this._box = this._slot = null;
      this._ready = false;
      const i = INSTANCES.indexOf(this);
      if (i >= 0) INSTANCES.splice(i, 1);
      if (ACTIVE === this) ACTIVE = null;
    }

    _setup() {
      if (this._ready) return;
      this._ready = true;
      this._speakers = new Map();
      this._g = 0;            // 目前或下一段在手動序列中的位置
      this._i = -1;           // 目前這一段的第幾句
      this._phase = 'idle';   // idle：下一次按鍵開始第 _g 段；show：正在播第 _g 段；done：第 _g 段已播完
      this._shown = null;     // 畫面上的字幕來自哪一段：{ g, i }
      this._read();
      this._mount();
      this._build();
      this._mo = new MutationObserver(muts => { if (muts.some(m => !this._isOwnMutation(m))) this._rebuildSoon(); });
      this._mo.observe(this, { childList: true, subtree: true });
      if (this._opts.keys.next.length || this._opts.keys.prev.length) { trackHeld(); listenKeys(); }
      this._groups.forEach(g => { if (forTarget(g)) { const m = findEl(forTarget(g)); if (m instanceof HTMLMediaElement) this._onMedia(m); } });
      /* src：旁白檔載入前按下的鍵先記著，載入後再補做 */
      const src = String(this.getAttribute('src') || '').trim();
      this._queue = [];
      if (src && this._srcUrl !== absUrl(src)) {
        this._loading = true;
        if (this._opts.autoplay) this._queue.push('next');
        loadSrc(absUrl(src), this);
        return;
      }
      if (this._opts.autoplay) this.next();
    }
    /* 旁白檔載入完成或失敗 */
    _srcDone(r) {
      this._loading = false;
      const q = this._queue || [];
      this._queue = [];
      if (!this._ready) return;
      const name = this.getAttribute('src');
      if (r.state !== 'ok') {
        const why = r.why === 'empty' ? '裡面沒有呼叫 UiSubtitle.text()' : '找不到檔案或無法載入';
        console.warn(`[ui-subtitle] 旁白檔 ${name} ${why}。`, this);
        const msg = document.createElement('sub-line');
        msg.textContent = `旁白檔 ${name} ${why}`;
        this._paint(msg);
        return;
      }
      this._srcUrl = absUrl(name);
      const t = document.createElement('template');
      t.innerHTML = r.html;
      this.insertBefore(t.content, this._slot && this._slot.parentNode === this ? this._slot : null);
      this._build();
      q.forEach(act => this[act]());
    }
    _ensure() { if (!this._ready && this.isConnected) this._setup(); return this._ready; }

    _read() {
      const a = n => this.getAttribute(n);
      let place = String(a('place') || 'page').trim().toLowerCase();
      if (place !== 'page' && place !== 'inline') {
        console.warn(`[ui-subtitle] place="${a('place')}" 只支援 page、inline，已改用 page。`);
        place = 'page';
      }
      const over = String(a('over') || '').trim();
      if (over) place = 'over';
      const hot = String(a('hotkeys') || '').trim().toLowerCase() !== 'off';
      this._opts = {
        place, over,
        bottom: len(a('bottom'), place === 'over' ? '28px' : '80px', 'px'),
        fs: len(a('font-size'), '1rem', 'rem'),
        max: String(a('max-width') || '80%').trim(),
        text: color(a('text-color'), PALETTE.vanilla),
        bg: color(a('bg'), PALETTE.base),
        border: color(a('border-color'), PALETTE.gray),
        nextBy: this._nextBy(a('next-by'), 'key'),
        autoplay: isOn(this, 'autoplay'),
        endDot: isOn(this, 'end-dot'),
        endIcon: iconOf(a('end-dot-icon')) || 'bi-star',
        endColor: color(a('end-dot-color'), PALETTE.yellow),
        keys: {
          next: hot ? parseKeys(a('key-next') == null ? 'ctrl+alt+num5' : a('key-next')) : [],
          prev: hot ? parseKeys(a('key-prev')) : []
        }
      };
    }
    _nextBy(v, d) {
      const t = String(v == null ? '' : v).trim().toLowerCase();
      if (!t) return d;
      if (t === 'key' || t === 'time') return t;
      console.warn(`[ui-subtitle] next-by="${v}" 只支援 key、time，已改用 ${d}。`);
      return d;
    }

    /* 字幕框：page 與 over 掛在 body 底下，不受外層 transform、overflow 影響；inline 放在標籤裡 */
    _mount() {
      const o = this._opts, box = document.createElement('div');
      box.className = 'usub-box usub-empty';
      const st = box.style;
      st.setProperty('--usub-fs', o.fs);
      st.setProperty('--usub-text', o.text);
      st.setProperty('--usub-bg', o.bg);
      st.setProperty('--usub-border', o.border);
      this._box = box;
      if (o.place === 'inline') {
        const slot = document.createElement('div');
        slot.className = 'usub-slot';
        slot.style.setProperty('--usub-fs', o.fs);
        st.setProperty('--usub-max', o.max);
        slot.appendChild(box);
        this.appendChild(slot);
        this._slot = slot;
      } else {
        box.classList.add('usub-fixed');
        this._pagePlace();
        document.body.appendChild(box);
        if (o.place === 'over' && !findEl(o.over)) console.warn(`[ui-subtitle] 找不到 over="${o.over}"，先顯示在視窗下方中央。`);
      }
    }
    _pagePlace() {
      const o = this._opts, st = this._box.style;
      st.left = '50%';
      st.bottom = o.bottom;
      st.setProperty('--usub-max', /%$/.test(o.max) ? parseFloat(o.max) + 'vw' : o.max);
    }
    _overPlace() {
      const o = this._opts, t = findEl(o.over);
      if (!t) { this._pagePlace(); return; }
      const r = t.getBoundingClientRect(), H = document.documentElement.clientHeight, st = this._box.style;
      st.left = (r.left + r.width / 2) + 'px';
      st.bottom = 'calc(' + (H - r.bottom) + 'px + ' + o.bottom + ')';
      st.setProperty('--usub-max', /%$/.test(o.max) ? (r.width * parseFloat(o.max) / 100) + 'px' : o.max);
    }
    /* over：字幕顯示時每一格畫面對齊一次，元素捲動或改變大小都跟得上 */
    _overLoop(on) {
      if (!this._opts || this._opts.place !== 'over') return;
      if (!on) { if (this._oraf) cancelAnimationFrame(this._oraf); this._oraf = 0; return; }
      if (this._oraf) return;
      const loop = () => {
        if (!this._box || !this._box.isConnected) { this._oraf = 0; return; }
        this._overPlace();
        this._oraf = requestAnimationFrame(loop);
      };
      loop();
    }

    /* 簡寫轉成 <sub-line>：box 是 <ui-subtitle> 或 <sub-group>；{#id} 只在 <ui-subtitle> 底下有效 */
    _expand(box, top) {
      const kids = Array.from(box.childNodes);
      let mark = null;   // 目前 {#id} 開出來的段落
      let i = 0;
      while (i < kids.length) {
        const k = kids[i];
        if (!isLoose(k)) {
          if (k.nodeType === 1 && k.localName === 'sub-line' && mark) mark.appendChild(k);
          else if (k.nodeType === 1 && k !== this._slot) mark = null;
          i++;
          continue;
        }
        const run = [];
        while (i < kids.length && isLoose(kids[i])) run.push(kids[i++]);
        if (!run.some(n => n.nodeType === 1 || /\S/.test(n.nodeValue))) continue;
        const frag = document.createDocumentFragment();
        splitRun(run).forEach(h => {
          const m = MARK.exec(h.trim());
          if (m) {
            if (!top) { console.warn(`[ui-subtitle] {#${m[1]}} 只能寫在 <ui-subtitle> 底下，已略過。`, box); return; }
            mark = document.createElement('sub-group');
            mark.id = m[1];
            let a;
            ATTR.lastIndex = 0;
            while ((a = ATTR.exec(unesc(m[2])))) mark.setAttribute(a[1], a[2] != null ? a[2] : a[3] != null ? a[3] : a[4] != null ? a[4] : '');
            frag.appendChild(mark);
            return;
          }
          const ln = lineOf(h);
          if (ln) (mark || frag).appendChild(ln);
        });
        box.insertBefore(frag, run[0]);
        run.forEach(n => n.remove());
      }
    }

    /* 沒包 <sub-group> 的句子，連續的幾句包成一段 */
    _build() {
      this._expand(this, true);
      Array.from(this.querySelectorAll('sub-group')).filter(g => g.closest('ui-subtitle') === this).forEach(g => this._expand(g, false));
      let run = null;
      Array.from(this.children).forEach(k => {
        if (k.localName === 'sub-line') {
          if (!run) { run = document.createElement('sub-group'); run.setAttribute('data-auto', ''); this.insertBefore(run, k); }
          run.appendChild(k);
        } else if (k !== this._slot) {
          run = null;
        }
      });
      this._groups = Array.from(this.querySelectorAll('sub-group')).filter(g => g.closest('ui-subtitle') === this);
      this._cache = new WeakMap();
      if (this._mo) this._mo.takeRecords();
    }
    _isOwnMutation(m) {
      const slot = this._slot;
      if (!slot) return false;
      if (slot.contains(m.target)) return true;
      const nodes = Array.from(m.addedNodes).concat(Array.from(m.removedNodes));
      return nodes.length > 0 && nodes.every(n => n === slot);
    }
    _rebuildSoon() {
      if (this._pending) return;
      this._pending = true;
      queueMicrotask(() => {
        this._pending = false;
        if (!this._ready) return;
        const cur = this._seq()[this._g];
        this._build();
        const k = this._seq().indexOf(cur);
        if (k >= 0) { this._g = k; return; }
        this._halt();
        this._paint(null);
        this._shown = null;
        this._phase = 'idle';
        this._i = -1;
        this._g = Math.min(this._g, Math.max(0, this._seq().length - 1));
      });
    }

    _seq() { return (this._groups || []).filter(g => !forTarget(g)); }
    _lines(g) { return Array.from(g.querySelectorAll('sub-line')); }
    _mode(g) { return this._nextBy(g.getAttribute('next-by'), this._opts.nextBy); }
    /* 每一句的顯示區間：到下一句開始為止；end 可以提早；最後一句沒寫 end 時顯示 3 秒，stay 則一直留著 */
    _times(g) {
      if (this._cache.has(g)) return this._cache.get(g);
      const out = [];
      let prev = 0;
      this._lines(g).forEach((ln, i) => {
        let at = parseT(ln.getAttribute('at'));
        if (!Number.isFinite(at)) {
          if (ln.hasAttribute('at')) console.warn(`[ui-subtitle] at="${ln.getAttribute('at')}" 不是正確的時間。`, ln);
          at = i ? prev + LAST_HOLD : 0;
        }
        out.push({ at, end: parseT(ln.getAttribute('end')) });
        prev = at;
      });
      const stay = isOn(g, 'stay');
      out.forEach((t, i) => {
        const nx = out[i + 1];
        let e = Number.isFinite(t.end) ? t.end : nx ? nx.at : (stay ? Infinity : t.at + LAST_HOLD);
        if (nx && e > nx.at) e = nx.at;
        if (e < t.at) e = t.at;
        t.end = e;
      });
      this._cache.set(g, out);
      return out;
    }

    /* ---------- 畫面 ---------- */
    _paint(line, end, html) {
      const box = this._box;
      if (!box) return;
      if (!line) {
        box.classList.add('usub-empty');
        box.innerHTML = '';
        this._overLoop(false);
        return;
      }
      const who = String(line.getAttribute('speaker') || '').trim();
      box.innerHTML = (who ? '<span class="usub-who"></span>' : '') + '<span class="usub-text"></span>';
      if (who) {
        const w = box.firstChild;
        w.textContent = who;
        w.style.setProperty('--usub-who', this._speakerColor(who, line));
      }
      const text = box.lastChild;
      text.innerHTML = html == null ? line.innerHTML : html;
      /* 最後一句的結尾圖示：接在文字後面，換行時跟著最後一個字 */
      if (end) {
        const ic = document.createElement('i');
        ic.className = 'bi ' + end.icon + ' usub-end';
        ic.setAttribute('aria-hidden', 'true');
        ic.style.setProperty('--usub-end', end.color);
        text.appendChild(ic);
      }
      box.classList.remove('usub-empty');
      this._overLoop(true);
    }
    /* 這一段的結尾圖示設定；沒開時回傳 null。sub-group 上的 end-dot、end-dot-icon、end-dot-color 優先 */
    _endOf(g) {
      const o = this._opts;
      const on = g.hasAttribute('end-dot') ? isOn(g, 'end-dot') : o.endDot;
      if (!on) return null;
      return {
        icon: iconOf(g.getAttribute('end-dot-icon')) || o.endIcon,
        color: g.hasAttribute('end-dot-color') ? color(g.getAttribute('end-dot-color'), o.endColor) : o.endColor
      };
    }
    _display(g, i) {
      const lines = this._lines(g), line = lines[i];
      if (!line) return;
      const last = i === lines.length - 1;
      this._shown = { g, i };
      this._paint(line, last ? this._endOf(g) : null, this._fill(line.innerHTML, g, i));
      g.dispatchEvent(new CustomEvent('subtitle:line', {
        bubbles: true,
        detail: { index: i, group: g.id || '', text: this._fill(line.textContent, g, i).replace(/\s+/g, ' ').trim(), last }
      }));
    }
    /* ${current}、${total}：整條字幕依順序一起數，第一句是 1 */
    _fill(s, g, i) {
      if (s.indexOf('${') < 0) return s;
      let cur = 0, tot = 0;
      this._groups.forEach(x => { if (x === g) cur = tot + i + 1; tot += this._lines(x).length; });
      return s.replace(/(\\?)\$\{\s*(current|total)\s*\}/gi, (m, bs, k) => bs ? m.slice(1) : String(k.toLowerCase() === 'current' ? cur : tot));
    }
    /* 只清掉來自這一段的字幕；g 為 null 時一律清掉 */
    _blank(g) {
      if (g && this._shown && this._shown.g !== g) return;
      this._shown = null;
      this._paint(null);
    }
    _speakerColor(name, line) {
      const own = line.getAttribute('speaker-color');
      if (own) return color(own, PALETTE.key);
      if (!this._speakers.has(name)) this._speakers.set(name, PALETTE[SPEAKER[this._speakers.size % SPEAKER.length]]);
      return this._speakers.get(name);
    }

    /* ---------- 手動序列 ---------- */
    _halt() {
      if (this._raf) cancelAnimationFrame(this._raf);
      this._raf = 0;
      this._T = null;
    }
    _start(k, fromEnd) {
      const g = this._seq()[k];
      if (!g) return;
      ACTIVE = this;
      const old = this._seq()[this._g];
      this._halt();
      if (old && old !== g) this._blank(old);
      this._g = k;
      this._phase = 'show';
      const n = this._lines(g).length;
      if (!n) { this._finish(); return; }
      if (this._mode(g) === 'time') {
        this._T = this._times(g);
        this._t0 = performance.now() - (fromEnd ? this._T[n - 1].at : 0) * 1000;
        this._tk = null;
        this._tick();
      } else {
        this._i = fromEnd ? n - 1 : 0;
        this._display(g, this._i);
      }
    }
    _tick() {
      const T = this._T, g = this._seq()[this._g];
      if (!T || !g) return;
      const t = (performance.now() - this._t0) / 1000, last = T.length - 1;
      if (Number.isFinite(T[last].end) && t >= T[last].end) { this._finish(); return; }
      let i = -1;
      for (let k = 0; k < T.length; k++) if (t >= T[k].at) i = k;
      const vis = i >= 0 && t < T[i].end, key = i + (vis ? 's' : 'g');
      if (key !== this._tk) {
        this._tk = key;
        this._i = i;
        if (vis) this._display(g, i); else this._blank(g);
      }
      if (i === last && vis && !Number.isFinite(T[last].end)) { this._raf = 0; return; }   // stay：停在最後一句
      this._raf = requestAnimationFrame(() => this._tick());
    }
    _jump(i) {
      const g = this._seq()[this._g];
      if (this._T) {
        if (this._raf) cancelAnimationFrame(this._raf);
        this._t0 = performance.now() - this._T[i].at * 1000;
        this._tk = null;
        this._tick();
      } else {
        this._i = i;
        this._display(g, i);
      }
    }
    _finish() {
      const seq = this._seq(), k = this._g, g = seq[k];
      this._halt();
      if (g) this._blank(g);
      this._phase = 'done';
      this._i = -1;
      if (g) g.dispatchEvent(new CustomEvent('subtitle:end', { bubbles: true, detail: { group: g.id || '' } }));
      if (k === seq.length - 1) this.dispatchEvent(new CustomEvent('subtitle:finish', { bubbles: true }));
    }

    /* ---------- 方法 ---------- */
    /* 旁白檔還在載入時，先記下這個動作 */
    _wait(act) {
      if (!this._loading) return false;
      ACTIVE = this;
      if (act === 'reset' || act === 'stop') this._queue = [];
      else this._queue.push(act);
      return true;
    }
    play() {
      if (!this._ensure() || this._wait('play')) return;
      this._start(0);
    }
    next() {
      if (!this._ensure() || this._wait('next')) return;
      ACTIVE = this;
      const seq = this._seq();
      if (!seq.length) return;
      if (this._phase === 'idle') { this._start(this._g); return; }
      if (this._phase === 'done') { if (this._g + 1 < seq.length) this._start(this._g + 1); return; }
      const n = this._lines(seq[this._g]).length;
      if (this._i < n - 1) this._jump(this._i + 1); else this._finish();
    }
    prev() {
      if (!this._ensure() || this._wait('prev')) return;
      ACTIVE = this;
      if (this._phase === 'show') {
        const gap = this._T && this._tk && this._tk.slice(-1) === 'g';
        if (gap && this._i >= 0) { this._jump(this._i); return; }
        if (this._i > 0) { this._jump(this._i - 1); return; }
        this._halt();
        this._blank(this._seq()[this._g]);
        this._phase = 'idle';
        this._i = -1;
        return;
      }
      if (this._phase === 'done') { this._start(this._g, true); return; }
      if (this._g > 0) this._start(this._g - 1, true);
    }
    stop() {
      if (!this._ensure() || this._wait('stop') || this._phase !== 'show') return;
      this._halt();
      this._blank(this._seq()[this._g]);
      this._phase = 'done';
      this._i = -1;
    }
    reset() {
      if (!this._ensure() || this._wait('reset')) return;
      this._halt();
      this._blank(null);
      this._phase = 'idle';
      this._g = 0;
      this._i = -1;
      this._groups.forEach(g => { g._usub = null; });
    }

    /* <sub-group> 的方法轉到這裡 */
    _groupDo(g, act) {
      if (!this._ensure()) return;
      if (forTarget(g)) {
        const m = findEl(forTarget(g));
        if (act === 'play' && m instanceof HTMLMediaElement) { const p = m.play(); if (p && p.catch) p.catch(() => {}); }
        if (act === 'stop' || act === 'reset') { g._usub = null; this._blank(g); }
        return;
      }
      const k = this._seq().indexOf(g);
      if (k < 0) return;
      const cur = this._g === k;
      if (act === 'play') { this._start(k); return; }
      if (act === 'next') { if (cur && this._phase === 'show') this.next(); else this._start(k); return; }
      if (act === 'prev') { if (cur && this._phase !== 'idle') this.prev(); return; }
      if (act === 'stop') { if (cur) this.stop(); return; }
      if (act === 'reset' && cur) {
        this._halt();
        this._blank(g);
        this._phase = 'idle';
        this._i = -1;
      }
    }

    /* ---------- 跟著影片或音檔（for） ---------- */
    _onMedia(m) {
      if (!this._ready) return;
      this._groups.forEach(g => {
        if (!mediaMatch(g, m)) return;
        const T = this._times(g);
        if (!T.length) return;
        const t = m.currentTime, last = T[T.length - 1];
        let i = -1;
        for (let k = 0; k < T.length; k++) if (t >= T[k].at) i = k;
        const cur = i >= 0 && t < T[i].end ? i : -1;
        const st = g._usub || (g._usub = { i: -2, ended: false });
        if (cur !== st.i) {
          st.i = cur;
          if (cur >= 0) this._display(g, cur); else this._blank(g);
        }
        if (t < last.at) st.ended = false;
        else if (!st.ended && Number.isFinite(last.end) && t >= last.end) {
          st.ended = true;
          g.dispatchEvent(new CustomEvent('subtitle:end', { bubbles: true, detail: { group: g.id || '' } }));
        }
      });
    }
  }

  /* ---------- <sub-group>、<sub-line> ---------- */
  const owner = el => el.closest('ui-subtitle');
  class SubGroup extends HTMLElement {
    play() { const s = owner(this); if (s && s._groupDo) s._groupDo(this, 'play'); }
    next() { const s = owner(this); if (s && s._groupDo) s._groupDo(this, 'next'); }
    prev() { const s = owner(this); if (s && s._groupDo) s._groupDo(this, 'prev'); }
    stop() { const s = owner(this); if (s && s._groupDo) s._groupDo(this, 'stop'); }
    reset() { const s = owner(this); if (s && s._groupDo) s._groupDo(this, 'reset'); }
  }
  class SubLine extends HTMLElement {}

  customElements.define('sub-line', SubLine);
  customElements.define('sub-group', SubGroup);
  customElements.define('ui-subtitle', UiSubtitle);

  /* 全域：控制最近一次被觸發的字幕條，例如 <button onclick="UiSubtitle.next()"> */
  const pick = () => ACTIVE || INSTANCES[0] || null;
  window.UiSubtitle = {
    next() { const s = pick(); if (s) s.next(); },
    prev() { const s = pick(); if (s) s.prev(); },
    stop() { const s = pick(); if (s) s.stop(); },
    /* 旁白檔呼叫：UiSubtitle.text(function () {/* … *\/})，或 UiSubtitle.text('#sub1', function () {/* … *\/}) */
    text(a, b) {
      if (b !== undefined) {
        const html = contentOf(b);
        let els = [];
        try { els = Array.from(document.querySelectorAll(String(a))); } catch (e) { els = []; }
        els = els.filter(el => el.localName === 'ui-subtitle');
        if (!els.length) { console.warn(`[ui-subtitle] UiSubtitle.text() 找不到字幕條 ${a}。`); return; }
        els.forEach(el => {
          const t = document.createElement('template');
          t.innerHTML = html;
          el.insertBefore(t.content, el._slot && el._slot.parentNode === el ? el._slot : null);
        });
        return;
      }
      const cs = document.currentScript, url = cs && cs.src ? absUrl(cs.src) : '';
      if (!url) { console.warn('[ui-subtitle] UiSubtitle.text() 要放在旁白檔裡，由 src 載入；直接寫在頁面時，第一個參數請寫字幕條，例如 \'#sub1\'。'); return; }
      let r = SRC.get(url);
      if (!r) { r = { state: 'ok', html: null, why: '', subs: new Set() }; SRC.set(url, r); }
      r.html = contentOf(a);
    }
  };
})();

/* ── 色名標籤 <c-blue>、<c-key> 等：所有元件共用同一份，頁面上只注入一次 ── */
(function () {
  'use strict';
  if (typeof document === 'undefined' || document.getElementById('ui-color-tags')) return;
  var COLORS = { shell:'#C6C7BD', vanilla:'#DBEDD8', yellow:'#E3D322', pink:'#FF91D7', red:'#EF6661', green:'#71CD76', blue:'#5DBAE8', brave:'#4F8BFF', violet:'#B484E8', gray:'#86877F', key:'#51DBCF', calm:'#A3C4BC', quiet:'#8EA4DE', sage:'#96AE76', playful:'#FFA987', urgent:'#FF2E63', energetic:'#B6FF00', dreamy:'#C394CD', salmon:'#FFC88A' };
  var css = [];
  Object.keys(COLORS).forEach(function (k) { css.push('c-' + k + '{color:' + COLORS[k] + '}'); });
  var s = document.createElement('style'); s.id = 'ui-color-tags'; s.textContent = css.join('\n');
  (document.head || document.documentElement).appendChild(s);
  if (typeof window !== 'undefined' && !window.UiColorTags) { window.UiColorTags = { colors: COLORS }; }
})();
