/* md-editor-beyond.js
 * md-editor 的相依增強：不修改 md-editor.js，讓 md-editor 把留言送到後端（php-integrated/md-editor/receive.php）存進資料庫，
 * 並可加上暱稱、「需要回覆」勾選框與回覆用電郵欄位。
 * 命名規則：相依增強檔一律叫 {元件名}-beyond.js。載入順序不拘。
 *
 *   <md-editor topic="lesson3" send-url="/php-integrated/md-editor/receive.php" reply></md-editor>
 *
 * 寫了 send-url（或全域設定 window.MdEditorBeyondConfig.sendUrl）的 md-editor 才會送到後端；其他 md-editor 照舊。
 *
 * 送出
 *   send-url              接收端網址；省略時用 window.MdEditorBeyondConfig.sendUrl
 *   topic                 留言屬於哪一課、哪一段（送到後端時必填，最長 100 個字）
 *   draft                 草稿自動保存，預設開；draft="false" 關閉
 *   label-sending         送出中按鈕文字，預設「送出中…」
 *   label-success         成功訊息，預設「已送出，謝謝你的留言。」
 *   label-fail            失敗訊息開頭，預設「送出失敗：」
 *   送出流程：照常發出 md-submit；接著送到後端，伺服器確認成功才清空輸入框；失敗時內容留著並顯示錯誤。
 *   原本的 clear 屬性仍有效：clear="false" 時成功後也不清空。
 *
 * 回覆欄位（寫了 reply 才出現）
 *   reply                 布林：顯示暱稱欄位與「需要回覆」勾選框；勾選後才出現電郵欄位，而且電郵必填
 *   nickname-required     布林：暱稱必填（預設選填）
 *   label-nickname        預設「暱稱」
 *   label-reply           勾選框文字，預設「需要回覆」
 *   label-email           預設「回覆用電郵」
 *   placeholder-nickname、placeholder-email  欄位提示文字
 *   reply-note            電郵欄位下方的小字，預設「只用來回覆你，不會公開。」；空字串隱藏
 *   remember              記住暱稱與電郵，下次自動填好，預設開；remember="false" 關閉
 *   暱稱欄位預設帶入 md-editor 的 name 屬性；使用者改過就以使用者填的為準。
 *
 * 回覆欄位外觀（沒寫時沿用 md-editor 的 font-size、border-color、accent、bg、text-color、muted-color、error-color）
 *   reply-font-size       欄位字級，純數字視為 rem
 *   reply-border          欄位框線，寫法如 2 solid key（粗細、樣式、顏色）
 *   reply-accent          欄位的主題色：點選時的外框、勾選框
 *   reply-bg              欄位底色
 *   reply-padding         欄位內距（px），一個或兩個數字（上下、左右），預設 8 12
 *   reply-gap             欄位之間、欄位與編輯器之間的距離（px），預設 12
 *   reply-radius          欄位圓角（px），預設 6
 *   reply-layout          row（預設，並排）、stack（上下排列）
 *   reply-position        top（預設，編輯器上方）、bottom（送出按鈕之前）
 *   總寬度沿用 md-editor 的 width。
 *
 * 事件：md-sent（detail：ok、status、id、error）
 *
 * 違反下列任何一條，整個 md-editor 不顯示，並在主控台印出紅字錯誤：
 *   送到後端時沒有 topic 或超過 100 個字、寫了 reply 或 reply-* 屬性卻沒有 send-url、
 *   reply-layout、reply-position 的值不在清單裡、reply-padding、reply-gap、reply-radius 不是數字、reply-border 寫法看不懂、
 *   reply-font-size 不是數字或長度。
 * 不使用 Shadow DOM。
 */
(function () {
  'use strict';
  if (window.MdEditorBeyond) return;

  var PALETTE = { background: '#0C0D0C', base: '#0C0D0C', shell: '#C6C7BD', vanilla: '#DBEDD8', yellow: '#E3D322', pink: '#FF91D7', red: '#EF6661', green: '#71CD76', blue: '#5DBAE8', brave: '#4F8BFF', violet: '#B484E8', gray: '#86877F', key: '#51DBCF', calm: '#A3C4BC', quiet: '#8EA4DE', sage: '#96AE76', playful: '#FFA987', urgent: '#FF2E63', energetic: '#B6FF00', dreamy: '#C394CD', salmon: '#FFC88A', 'bg-alternative': '#2D2D2D' };
  function color(v) { var t = String(v || '').trim(); return PALETTE[t.toLowerCase()] || t; }
  var isNum = function (v) { return /^\d*\.?\d+$/.test(String(v).trim()); };
  var MAX_CHARS = 20000;
  var VISITOR_KEY = 'ui-reaction:visitor';   /* 和 ui-reaction 共用同一個匿名訪客代號 */
  var CONTACT_KEY = 'md-editor-beyond:contact';

  var CSS = [
    'md-editor[data-mdeb-error]{visibility:hidden;}',
    'md-editor .mdeb-reply{display:flex;flex-wrap:wrap;align-items:flex-end;gap:var(--mdeb-gap,12px);padding:16px 16px 0 16px;font-size:var(--mdeb-fs,inherit);}',
    'md-editor .mdeb-reply.mdeb-bottom{padding:0 16px 16px 16px;}',
    'md-editor .mdeb-reply.mdeb-stack{flex-direction:column;align-items:stretch;}',
    'md-editor .mdeb-reply.mdeb-stack .mdeb-field{flex:0 0 auto;}',
    'md-editor .mdeb-field{display:flex;flex-direction:column;gap:5px;flex:1 1 220px;min-width:0;}',
    'md-editor .mdeb-field[hidden]{display:none;}',
    'md-editor .mdeb-lab{color:var(--mde-muted);font-size:0.85em;}',
    'md-editor .mdeb-lab b{color:var(--mde-err);font-weight:700;margin-left:3px;}',
    'md-editor .mdeb-in{background:var(--mdeb-bg,var(--mde-bg));border:var(--mdeb-border,1px solid var(--mde-border));border-radius:var(--mdeb-radius,6px);color:var(--mde-text);font:inherit;outline:0;padding:var(--mdeb-pad,8px 12px);width:100%;}',
    'md-editor .mdeb-in::placeholder{color:var(--mde-muted);}',
    'md-editor .mdeb-in:focus{border-color:var(--mdeb-accent,var(--mde-accent));box-shadow:0 0 0 1px var(--mdeb-accent,var(--mde-accent));}',
    'md-editor .mdeb-in.mdeb-bad{border-color:var(--mde-err);box-shadow:0 0 0 1px var(--mde-err);}',
    'md-editor .mdeb-check{display:inline-flex;align-items:center;gap:8px;color:var(--mde-text);cursor:pointer;padding:var(--mdeb-pad,8px 12px);padding-left:0;padding-right:0;white-space:nowrap;user-select:none;}',
    'md-editor .mdeb-check input{accent-color:var(--mdeb-accent,var(--mde-accent));width:1.1em;height:1.1em;margin:0;cursor:pointer;}',
    'md-editor .mdeb-note{color:var(--mde-muted);font-size:0.8em;}',
    'md-editor .mdeb-trap{position:absolute;left:-9999px;top:auto;width:1px;height:1px;overflow:hidden;}',
    'md-editor .mdeb-msg{margin:0 16px 16px 16px;padding:10px 16px;border-radius:6px;border:1px solid;font-size:0.95rem;}',
    'md-editor .mdeb-msg.alert-success{background:#1F2E20;border-color:#71CD76;color:#DBEDD8;}',
    'md-editor .mdeb-msg.alert-danger{background:#3A1D1C;border-color:#EF6661;color:#DBEDD8;}',
    'md-editor.mdeb-sending .mde-ta{color:var(--mde-muted);}'
  ].join('\n');
  function injectStyle() {
    if (document.getElementById('md-editor-beyond-style')) return;
    var s = document.createElement('style');
    s.id = 'md-editor-beyond-style';
    s.textContent = CSS;
    document.head.appendChild(s);
  }

  /* ---------- 匿名訪客代號 ---------- */
  function uuid() {
    if (window.crypto && crypto.randomUUID) return crypto.randomUUID();
    var b = new Uint8Array(16), i;
    if (window.crypto && crypto.getRandomValues) crypto.getRandomValues(b); else for (i = 0; i < 16; i++) b[i] = Math.floor(Math.random() * 256);
    b[6] = (b[6] & 15) | 64; b[8] = (b[8] & 63) | 128;
    var h = Array.prototype.map.call(b, function (x) { return ('0' + x.toString(16)).slice(-2); }).join('');
    return h.slice(0, 8) + '-' + h.slice(8, 12) + '-' + h.slice(12, 16) + '-' + h.slice(16, 20) + '-' + h.slice(20);
  }
  function visitorId() {
    var v = null;
    try { v = localStorage.getItem(VISITOR_KEY); } catch (e) { v = null; }
    if (!v || !/^[0-9a-f-]{36}$/.test(v)) { v = uuid(); try { localStorage.setItem(VISITOR_KEY, v); } catch (e) { /* 略過 */ } }
    return v;
  }
  function store(key, val) { try { if (val == null) localStorage.removeItem(key); else localStorage.setItem(key, JSON.stringify(val)); } catch (e) { /* 略過 */ } }
  function load(key) { try { return JSON.parse(localStorage.getItem(key) || 'null'); } catch (e) { return null; } }
  function bool(v, d) { if (v === null || v === undefined) return d; var t = String(v).trim().toLowerCase(); return !(t === 'false' || t === 'off' || t === '0'); }

  /* reply-border：2 solid key → 2px solid #51DBCF；none 表示無框 */
  function parseBorder(v) {
    var t = String(v || '').trim();
    if (!t) return null;
    if (t === 'none' || t === '0') return 'none';
    var parts = t.split(/\s+/), w = null, st = null, c = null;
    for (var i = 0; i < parts.length; i++) {
      var p = parts[i];
      if (/^\d*\.?\d+(px)?$/.test(p) && w === null) w = /px$/.test(p) ? p : p + 'px';
      else if (/^(solid|dashed|dotted|double)$/.test(p) && st === null) st = p;
      else if (c === null) c = color(p);
      else return false;
    }
    return (w || '1px') + ' ' + (st || 'solid') + ' ' + (c || 'var(--mde-border)');
  }

  var REPLY_ATTRS = ['reply', 'nickname-required', 'label-nickname', 'label-reply', 'label-email', 'placeholder-nickname', 'placeholder-email',
    'reply-note', 'remember', 'reply-font-size', 'reply-border', 'reply-accent', 'reply-bg', 'reply-padding', 'reply-gap', 'reply-radius', 'reply-layout', 'reply-position'];

  function fail(ed, msgs) {
    msgs.forEach(function (m) { console.error('[md-editor-beyond] 錯誤：' + m + '。整個 md-editor 不顯示。', ed); });
    ed.setAttribute('data-mdeb-error', '');
  }

  /* ---------- 建立完 md-editor 之後：檢查並加上回覆欄位 ---------- */
  function setup(ed) {
    var cfg = window.MdEditorBeyondConfig || {};
    var a = function (n) { return ed.getAttribute(n); }, has = function (n) { return ed.hasAttribute(n); };
    var url = (a('send-url') || cfg.sendUrl || '').trim();
    var usesReply = REPLY_ATTRS.some(has);
    if (!url) {
      if (usesReply) fail(ed, ['寫了 ' + REPLY_ATTRS.filter(has).join('、') + '，但沒有 send-url，也沒有 window.MdEditorBeyondConfig.sendUrl']);
      return;
    }
    var errs = [];
    var topic = (a('topic') || '').trim();
    if (!topic) errs.push('送到後端時要寫 topic');
    else if (Array.from(topic).length > 100) errs.push('topic 超過 100 個字');
    var layout = (a('reply-layout') || 'row').trim().toLowerCase();
    if (['row', 'stack'].indexOf(layout) < 0) errs.push('reply-layout="' + a('reply-layout') + '" 不是可用的值（row、stack）');
    var pos = (a('reply-position') || 'top').trim().toLowerCase();
    if (['top', 'bottom'].indexOf(pos) < 0) errs.push('reply-position="' + a('reply-position') + '" 不是可用的值（top、bottom）');
    ['reply-gap', 'reply-radius'].forEach(function (n) { if (has(n) && !isNum(a(n))) errs.push(n + '="' + a(n) + '" 不是數字'); });
    var pad = has('reply-padding') ? String(a('reply-padding')).trim().split(/\s+/) : null;
    if (pad && (pad.length > 2 || !pad.every(isNum))) errs.push('reply-padding="' + a('reply-padding') + '" 要寫一個或兩個數字');
    var border = has('reply-border') ? parseBorder(a('reply-border')) : null;
    if (border === false) errs.push('reply-border="' + a('reply-border') + '" 寫法看不懂，例如 2 solid key');
    var rfs = (a('reply-font-size') || '').trim();
    if (rfs && !isNum(rfs) && !/^\d*\.?\d+(px|rem|em)$/.test(rfs)) errs.push('reply-font-size="' + rfs + '" 不是數字或長度');
    if (errs.length) { fail(ed, errs); return; }

    injectStyle();
    var st = ed._mdeb = {
      url: new URL(url, location.href).href, topic: topic, reply: has('reply'),
      draftKey: 'md-editor-beyond:draft:' + location.pathname + ':' + topic,
      draft: bool(a('draft'), true), remember: bool(a('remember'), true),
      nickReq: has('nickname-required'),
      labels: {
        sending: a('label-sending') || '送出中…',
        success: a('label-success') || '已送出，謝謝你的留言。',
        fail: a('label-fail') || '送出失敗：'
      }
    };
    var s = ed.style;
    if (rfs) s.setProperty('--mdeb-fs', isNum(rfs) ? rfs + 'rem' : rfs);
    if (border) s.setProperty('--mdeb-border', border);
    if (has('reply-accent')) s.setProperty('--mdeb-accent', color(a('reply-accent')));
    if (has('reply-bg')) s.setProperty('--mdeb-bg', color(a('reply-bg')));
    if (pad) s.setProperty('--mdeb-pad', pad.map(function (x) { return x + 'px'; }).join(' '));
    if (has('reply-gap')) s.setProperty('--mdeb-gap', a('reply-gap') + 'px');
    if (has('reply-radius')) s.setProperty('--mdeb-radius', a('reply-radius') + 'px');

    var box = ed.querySelector('.mde-box');
    /* 擋機器人：使用者看不到的欄位，真人不會填 */
    var trap = document.createElement('input');
    trap.type = 'text'; trap.name = 'website'; trap.tabIndex = -1; trap.autocomplete = 'off'; trap.className = 'mdeb-trap';
    box.appendChild(trap);
    st.trap = trap;

    if (st.reply) {
      var saved = st.remember ? (load(CONTACT_KEY) || {}) : {};
      var wrap = document.createElement('div');
      wrap.className = 'mdeb-reply' + (layout === 'stack' ? ' mdeb-stack' : '') + (pos === 'bottom' ? ' mdeb-bottom' : '');
      var field = function (label, req, input) {
        var f = document.createElement('label');
        f.className = 'mdeb-field';
        var l = document.createElement('span');
        l.className = 'mdeb-lab';
        l.textContent = label;
        if (req) { var b = document.createElement('b'); b.textContent = '*'; l.appendChild(b); }
        f.appendChild(l);
        f.appendChild(input);
        return f;
      };
      var nick = document.createElement('input');
      nick.type = 'text'; nick.className = 'mdeb-in'; nick.maxLength = 60;
      nick.placeholder = a('placeholder-nickname') || '';
      nick.value = saved.nickname || a('name') || '';
      wrap.appendChild(field(a('label-nickname') || '暱稱', st.nickReq, nick));

      var chk = document.createElement('label');
      chk.className = 'mdeb-check';
      var cb = document.createElement('input');
      cb.type = 'checkbox';
      chk.appendChild(cb);
      chk.appendChild(document.createTextNode(a('label-reply') || '需要回覆'));
      wrap.appendChild(chk);

      var email = document.createElement('input');
      email.type = 'email'; email.className = 'mdeb-in'; email.maxLength = 254;
      email.placeholder = a('placeholder-email') || '';
      email.value = saved.email || '';
      var ef = field(a('label-email') || '回覆用電郵', true, email);
      var noteText = has('reply-note') ? a('reply-note') : '只用來回覆你，不會公開。';
      if (noteText) { var nt = document.createElement('span'); nt.className = 'mdeb-note'; nt.textContent = noteText; ef.appendChild(nt); }
      ef.hidden = true;
      wrap.appendChild(ef);
      cb.addEventListener('change', function () { ef.hidden = !cb.checked; email.classList.remove('mdeb-bad'); if (cb.checked) email.focus(); });
      [nick, email].forEach(function (i) { i.addEventListener('input', function () { i.classList.remove('mdeb-bad'); }); });

      if (pos === 'bottom') box.insertBefore(wrap, box.querySelector('.mde-foot'));
      else box.insertBefore(wrap, box.firstChild);
      st.nick = nick; st.cb = cb; st.email = email; st.emailField = ef;
    }

    /* 草稿：輸入內容改變時保存，載入時如果輸入框是空的就還原 */
    if (st.draft) {
      var d = load(st.draftKey);
      if (d && d.markdown && !ed.value) ed.value = d.markdown;
      var timer = 0;
      ed.addEventListener('md-change', function (e) {
        clearTimeout(timer);
        timer = setTimeout(function () { store(st.draftKey, e.detail.markdown ? { markdown: e.detail.markdown } : null); }, 388);
      });
    }
  }

  function showMsg(ed, kind, text) {
    var box = ed.querySelector('.mde-box');
    var m = box.querySelector('.mdeb-msg');
    if (!m) { m = document.createElement('div'); box.appendChild(m); }
    m.className = 'mdeb-msg alert alert-' + kind;
    m.setAttribute('role', 'alert');
    m.textContent = text;
    clearTimeout(ed._mdebMsgT);
    if (kind === 'success') ed._mdebMsgT = setTimeout(function () { m.remove(); }, 3888);
  }

  /* ---------- 送出：先檢查回覆欄位，照常發出 md-submit，再送到後端 ---------- */
  function send(ed, orig, args) {
    var st = ed._mdeb;
    if (ed.hasAttribute('data-mdeb-error')) return false;
    if (st.sending) return false;
    var md = ed.value;
    if (Array.from(md).length > MAX_CHARS) { showMsg(ed, 'danger', st.labels.fail + '留言最多 ' + MAX_CHARS + ' 個字'); return false; }
    var bad = [];
    if (st.reply) {
      if (st.nickReq && !st.nick.value.trim()) bad.push(st.nick);
      if (st.cb.checked) {
        var em = st.email.value.trim();
        if (!em || em.length > 254 || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(em)) bad.push(st.email);
      }
    }
    if (bad.length) { bad.forEach(function (i) { i.classList.add('mdeb-bad'); }); bad[0].focus(); return false; }

    /* 原本的 submit 會依 clear 屬性清空；改成伺服器確認成功才清空 */
    var keepClear = ed._clear;
    ed._clear = false;
    var ok = orig.apply(ed, args);
    ed._clear = keepClear;
    if (!ok) return ok;

    var body = {
      topic: st.topic, markdown: md,
      text: window.MdEditor && window.MdEditor.toText && window.MdEditor.render ? window.MdEditor.toText(window.MdEditor.render(md)) : md,
      nickname: st.reply ? st.nick.value.trim() : (ed.getAttribute('name') || ''),
      wants_reply: !!(st.reply && st.cb.checked),
      email: st.reply && st.cb.checked ? st.email.value.trim() : '',
      page_url: location.href, visitor_id: visitorId(), client_time: new Date().toISOString(),
      website: st.trap.value
    };

    st.sending = true;
    ed.classList.add('mdeb-sending');
    var btn = ed._sendBtn, btnText = btn ? btn.textContent : '';
    if (btn) { btn.textContent = st.labels.sending; btn.disabled = true; }
    var done = function (res) {
      st.sending = false;
      ed.classList.remove('mdeb-sending');
      if (btn) { btn.textContent = btnText; }
      if (ed._sync) ed._sync();
      var j = res.json || {};
      var good = res.status === 200 && j.ok === true;
      if (good) {
        showMsg(ed, 'success', st.labels.success);
        if (keepClear) ed.clear();
        if (st.draft) store(st.draftKey, null);
        if (st.reply && st.remember) store(CONTACT_KEY, { nickname: body.nickname, email: st.email.value.trim() });
      } else {
        showMsg(ed, 'danger', st.labels.fail + (j.error || (res.status ? 'HTTP ' + res.status : '連不到伺服器，內容還在，請再送一次')));
      }
      ed.dispatchEvent(new CustomEvent('md-sent', { bubbles: true, detail: { ok: good, status: res.status, id: j.id || null, error: good ? '' : (j.error || '') } }));
    };
    fetch(st.url, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(body), credentials: 'same-origin' })
      .then(function (r) { return r.json().catch(function () { return {}; }).then(function (j) { return { status: r.status, json: j }; }); })
      .then(done, function () { done({ status: 0, json: null }); });
    return true;
  }

  /* ---------- 掛到 md-editor 上 ---------- */
  function patch(C) {
    var P = C.prototype;
    if (P.__mdeb) return;
    P.__mdeb = true;
    var origBuild = P._build, origSubmit = P.submit;
    P._build = function () {
      var r = origBuild.apply(this, arguments);
      setup(this);
      return r;
    };
    P.submit = function () {
      if (!this._mdeb) return this.hasAttribute('data-mdeb-error') ? false : origSubmit.apply(this, arguments);
      return send(this, origSubmit, arguments);
    };
    /* 本檔比 md-editor.js 晚載入時，已經建立好的 md-editor 補做一次 */
    document.querySelectorAll('md-editor').forEach(function (ed) { if (ed._ta && !ed._mdeb && !ed.hasAttribute('data-mdeb-error')) setup(ed); });
  }

  customElements.whenDefined('md-editor').then(function () { patch(customElements.get('md-editor')); });
  window.MdEditorBeyond = {};
})();
