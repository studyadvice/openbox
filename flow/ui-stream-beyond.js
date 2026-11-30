/* ui-stream-beyond.js
 * ui-stream 的相依增強：不修改 ui-stream.js，另外掛上五項功能。
 * 命名規則：相依增強檔一律叫 {元件名}-beyond.js。
 *
 * 1. avatar-glow（stream-item 屬性）
 *    這一則訊息的頭像出現時加光暈，用來強調。光暈先閃三下，之後維持。
 *    只寫屬性名稱，光暈用該角色的顏色；值可寫色票名稱或任何 CSS 顏色。
 *      <stream-item avatar-glow>重點</stream-item>
 *      <stream-item avatar-glow="yellow">重點</stream-item>
 *    頭像被隱藏時（avatar="false"、avatar-repeat 隱藏同一人連續訊息的頭像）看不到光暈。
 *
 * 2. reveal-pause（stream-item 屬性）
 *    ui-stream 的 pause 是「這則訊息出現後停住，按了才顯示 reveal」。
 *    加上 reveal-pause 後，reveal 顯示完會再停一次，再按一下才出現下一則訊息。
 *    值是按鈕文字；只寫屬性名稱不寫值，沿用 ui-stream 的 pause-text。
 *    需搭配 pause 與 reveal 使用。
 *      <stream-item pause="先想三秒" reveal="a1" reveal-pause="看完了再繼續">…</stream-item>
 *
 * 3. data-style 新增兩個值（stream-item 與 stream-role 都能用）
 *    spot：醒目，粗框加外圈，字加粗放大。
 *    faint：不醒目，灰框灰字縮小，頭像轉灰階。
 *    layout 為 flat 或 tail 時，ui-stream 本來就不套用 data-style，這兩個值也不會生效。
 *      <stream-item data-style="spot">重點</stream-item>
 *      <stream-item data-style="faint">補充說明</stream-item>
 *
 * 4. frame（ui-stream 屬性）：模仿聊天軟體外觀的裝飾外框，預設不顯示
 *    phone 手機、desktop 桌面聊天軟體、widget 網站客服小視窗、meeting 視訊會議聊天面板、terminal 終端機。
 *    phone 加上 frame-members 就變成群組聊天。外框只是裝飾，輸入框不能打字。
 *    frame-theme 是外框底色，預設 bg-alternative（#2D2D2D），文字色依底色亮度自動選深或淺。
 *      <ui-stream frame="phone" frame-title="Nelson" frame-subtitle="上線中">…</ui-stream>
 *    frame 不受載入順序影響。
 *
 * 5. 內建頭像：三男三女的線條頭像（Tom、Jack、David、Emma、Lucy、Sophie），另有 Lucas、Vivian
 *    訊息的 name（沒寫時用角色的 label 或名稱）符合時，頭像自動換成對應的 SVG，不分大小寫。
 *    已指定 image、initials 或 stream-item 的 icon 時不替換；ui-stream 加上 preset-avatar="false" 整個關閉。
 *    frame-avatar 也能寫這些名字。可用 UiStreamBeyond.avatars.名字 = '<svg …>' 自行新增或覆寫。
 *      <stream-item from="teacher" name="Emma">Hello!</stream-item>
 *
 * 載入順序：avatar-glow 與 reveal-pause 要在 ui-stream 清掉原始標記之前讀取，
 * 所以請把本檔放在 ui-stream.js 之前。只用 data-style 的話，順序不拘。
 * 不使用 Shadow DOM，樣式載入後自動注入。
 */
(function () {
  'use strict';
  if (typeof document === 'undefined' || window.UiStreamBeyond) return;

  var DEFAULT_TEXT = '點一下繼續';
  var DEFAULT_ICON = 'hand-index-thumb';
  var GRAY = '#86877F';

  /* ── 樣式：ui-stream 會把 data-style 的值變成 .us-值，所以只要補 CSS 就能新增外觀 ── */
  var CSS = [
    'ui-stream .us-spot .us-bubble{border-width:3px;background:color-mix(in srgb,var(--us-c) 22%,var(--us-bg));color:var(--us-rt,var(--us-text));font-weight:700;font-size:1.1em;outline:2px solid var(--us-c);outline-offset:3px;}',
    'ui-stream .us-spot .us-meta b{font-size:1.05em;}',
    'ui-stream .us-faint .us-bubble{border-color:' + GRAY + ';background:none;color:' + GRAY + ';font-size:0.85em;}',
    'ui-stream .us-faint .us-meta b{color:' + GRAY + ';}',
    'ui-stream .us-faint .us-avatar{filter:grayscale(1);}',
    'ui-stream .us-avatar.usb-glow{box-shadow:0 0 0 3px var(--usb-g),0 0 16px 6px var(--usb-g);animation:usb-glow-in 0.7s ease 3;}',
    '@keyframes usb-glow-in{0%,100%{box-shadow:0 0 0 3px var(--usb-g),0 0 16px 6px var(--usb-g);}50%{box-shadow:0 0 0 5px var(--usb-g),0 0 28px 12px var(--usb-g);}}'
  ].join('\n');
  var style = document.createElement('style');
  style.id = 'ui-stream-beyond-style';
  style.textContent = CSS;
  (document.head || document.documentElement).appendChild(style);

  /* ── 讀取屬性：ui-stream 建好後會清掉原始的 stream-item，所以要在那之前記下來（索引從 0 起，與訊息順序一致） ── */
  function scan(root) {
    var found = 0, ready = 0;
    (root || document).querySelectorAll('ui-stream').forEach(function (el) {
      if (el.__usbHolds) return;
      var items = Array.prototype.filter.call(el.children, function (c) { return c.tagName === 'STREAM-ITEM'; });
      if (!items.length) { if (el.hasAttribute('data-ready')) ready++; return; }
      var holds = new Map(), glows = new Map();
      items.forEach(function (it, i) {
        if (it.hasAttribute('reveal-pause')) holds.set(i, it.getAttribute('reveal-pause'));
        if (it.hasAttribute('avatar-glow')) glows.set(i, it.getAttribute('avatar-glow'));
      });
      el.__usbHolds = holds;
      el.__usbGlows = glows;
      if (holds.size) watchHold(el);
      if (glows.size) watchGlow(el);
      if (holds.size || glows.size) found++;
    });
    if (ready && !found && typeof console !== 'undefined') {
      console.info('[ui-stream-beyond] 已建好的 ui-stream 無法再讀取 avatar-glow 與 reveal-pause。若有使用，請把 ui-stream-beyond.js 放在 ui-stream.js 之前；只用 data-style 則不受影響。');
    }
  }

  /* ── avatar-glow ── */

  function resolveColor(v) {
    var t = String(v).trim();
    var pal = window.UiStream && window.UiStream.colors;
    return (pal && pal[t.toLowerCase()]) || t;
  }

  /* ui-stream 每顯示一則訊息就送出 ui-stream:item，detail.item 是整則訊息的元素，從裡面找頭像加上光暈 */
  function watchGlow(el) {
    el.addEventListener('ui-stream:item', function (e) {
      if (e.target !== el) return;
      var idx = e.detail && e.detail.index;
      if (!el.__usbGlows.has(idx)) return;
      var av = e.detail.item && e.detail.item.querySelector('.us-avatar');
      if (!av) return;
      var v = el.__usbGlows.get(idx);
      av.style.setProperty('--usb-g', v ? resolveColor(v) : 'var(--us-c)');
      av.classList.add('usb-glow');
    });
  }

  /* ── reveal-pause ── */

  function watchHold(el) {
    el.addEventListener('ui-stream:resume', function (e) {
      if (e.target !== el) return;
      var idx = e.detail && e.detail.index;
      if (!el.__usbHolds.has(idx)) return;
      wrapPlay(el);
      var st = el.__usb;
      st.armed = true; st.text = el.__usbHolds.get(idx);
      /* 正常情況下，ui-stream 會在事件送出後立刻呼叫 play()，那一次被攔下來；沒被攔到就解除，避免殘留 */
      setTimeout(function () { st.armed = false; }, 0);
    });
  }

  /* ui-stream 在「按下繼續」時依序做：顯示 reveal、送出 ui-stream:resume、呼叫 this.play()。
     這裡在實例上包一層 play：reveal 後的第一次 play() 改成顯示第二顆按鈕；
     按下按鈕、或使用者按控制列的播放，才真正往下。 */
  function wrapPlay(el) {
    if (el.__usb) return;
    var orig = el.play;
    var st = el.__usb = { armed: false, text: '', btn: null };

    function held() { return st.btn && st.btn.isConnected; }

    function release() {
      if (held()) st.btn.remove();
      st.btn = null;
      orig.call(el);
      /* 最後一則停在這裡：play() 不會再送 done，補一次 next() 讓 ui-stream:done 照常送出 */
      if (el.index >= el.total) el.next();
    }

    function hold() {
      var feed = el.querySelector('.us-feed');
      if (!feed) { orig.call(el); return; }
      var b = document.createElement('button');
      b.className = 'us-pause us-hold';
      var icon = el.getAttribute('pause-icon') || DEFAULT_ICON;
      var text = st.text || el.getAttribute('pause-text') || DEFAULT_TEXT;
      var i = document.createElement('i'); i.className = 'bi bi-' + icon;
      b.appendChild(i); b.appendChild(document.createTextNode(text));
      var gap = parseFloat(el.getAttribute('gap'));
      b.style.setProperty('--us-mt', (isNaN(gap) ? 14 : gap) + 'px');
      b.onclick = release;
      feed.appendChild(b);
      st.btn = b;
      if (typeof el._scroll === 'function') { try { el._scroll(); } catch (err) { /* 捲動只是輔助，失敗不影響流程 */ } }
    }

    el.play = function () {
      if (st.armed) { st.armed = false; hold(); return; }
      if (held()) { release(); return; }
      return orig.apply(el, arguments);
    };
  }


  /* ── 內建頭像：線條風，stroke 用 currentColor，跟著頭像的字色（預設 background）；底色仍是角色色 ── */
  var AV_SVG = '<svg viewBox="7 5 50 50" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">';
  var AV_BODY = '<path d="M10 66C12 52 21 47 32 47S52 52 54 66"/><path d="M27.5 41.5V47M36.5 41.5V47"/>';
  var AV_FACE = '<path d="M21 27C21 37 25.5 43 32 43S43 37 43 27"/>';
  var AV_EYES = '<circle cx="27.3" cy="29" r="1.7" fill="currentColor" stroke="none"/><circle cx="36.7" cy="29" r="1.7" fill="currentColor" stroke="none"/>';
  var AV_SMILE = '<path d="M28.5 35.5Q32 38.2 35.5 35.5"/>';
  var AVATARS = {
    /* 男 */
    tom:  AV_BODY+AV_FACE+'<path d="M21 28C19.5 16 26 12 33 12.5C40 13 45 17 43 28"/><path d="M21.5 22C26 22 30 20 32.5 16.5C34 20 38 22 42.5 22"/>'+AV_EYES+AV_SMILE,
    jack: AV_BODY+'<path d="M21 27C21 32 21.5 35 23 37.5C25 41.5 28.5 44 32 44S39 41.5 41 37.5C42.5 35 43 32 43 27"/><path d="M23 33C25.5 34 27 37 32 37S38.5 34 41 33"/><path d="M21 27C20 18 24 13.5 32 13.5S44 18 43 27"/><path d="M21.5 24C24 19.5 28 18.8 32 20.3C36 18.8 40 19.5 42.5 24"/><path d="M25 25.3L29.3 24.6M34.7 24.6L39 25.3"/>'+AV_EYES+'<path d="M29.5 39.8H34.5"/>',
    david:AV_BODY+AV_FACE+'<path d="M21 27C19.5 17 25 12.5 32 12.5S45 16 43 27"/><path d="M29 13C27.5 18 24.5 21.5 21 23"/><path d="M29 13C34 17 39 19.5 43 21"/><circle cx="27.3" cy="29" r="4.2" stroke-width="2"/><circle cx="36.7" cy="29" r="4.2" stroke-width="2"/><path d="M31.5 29H32.5" stroke-width="2"/>'+AV_EYES+AV_SMILE,
    /* 女 */
    emma: '<path d="M10 66C12 52 21 47 32 47S52 52 54 66"/><path d="M27.5 41.5V47M36.5 41.5V47"/>'+AV_FACE+'<path d="M21 30C20 16 25 12 32 12S44 16 43 30C43.5 38 45 43 47 48"/><path d="M21 30C20.5 38 19 43 17 48"/><path d="M32 12.5C30 18.5 26 22.5 21.2 24.5"/><path d="M32 12.5C34 18.5 38 22.5 42.8 24.5"/>'+AV_EYES+AV_SMILE,
    lucy: AV_BODY+AV_FACE+'<path d="M19.5 37C17 27 19 13 32 13S47 27 44.5 37"/><path d="M19.5 37C21 38.6 23 38.2 23.4 36M44.5 37C43 38.6 41 38.2 40.6 36"/><path d="M21.3 25.5C24 23.3 26 22.8 28 24.3C30 22.3 34 22.3 36 24.3C38 22.8 40 23.3 42.7 25.5"/>'+AV_EYES+AV_SMILE,
    sophie: AV_BODY+AV_FACE+'<circle cx="32" cy="11" r="4"/><path d="M21 28C19.5 18 25 14.5 32 14.5S44.5 18 43 28"/><path d="M22 23C26 19.5 30 18 32 14.8C34 18 38 19.5 42 23"/>'+AV_EYES+AV_SMILE+'<circle cx="20.6" cy="34" r="1.6"/><circle cx="43.4" cy="34" r="1.6"/>',
    lucas: '<path d="M10 66C12 52 21 47 32 47S52 52 54 66"/><path d="M27.5 42.5V47M36.5 42.5V47"/><path d="M27.5 47L32 52.5L36.5 47"/><path d="M32 52.5V60"/><circle cx="32" cy="56" r="0.9" fill="currentColor" stroke="none"/><path d="M19.5 27C19.5 38 24.5 44.5 32 44.5S44.5 38 44.5 27"/><path d="M19.5 27C19 16.5 24.5 13 32 13S45 16.5 44.5 27"/><path d="M20 23.5C21 20.5 23 19.5 25 19.8C28 18.6 36 18.6 39 19.8C41 19.5 43 20.5 44 23.5" stroke-width="1.8"/><g fill="currentColor" stroke="none"><circle cx="25" cy="16.5" r="0.7"/><circle cx="28.5" cy="15.2" r="0.7"/><circle cx="32" cy="14.8" r="0.7"/><circle cx="35.5" cy="15.2" r="0.7"/><circle cx="39" cy="16.5" r="0.7"/><circle cx="23" cy="19" r="0.7"/><circle cx="26.8" cy="17.8" r="0.7"/><circle cx="30.3" cy="17.2" r="0.7"/><circle cx="33.7" cy="17.2" r="0.7"/><circle cx="37.2" cy="17.8" r="0.7"/><circle cx="41" cy="19" r="0.7"/></g><rect x="21.8" y="26" width="8.6" height="6.2" rx="1.6" stroke-width="2"/><rect x="33.6" y="26" width="8.6" height="6.2" rx="1.6" stroke-width="2"/><path d="M30.4 28.3H33.6M21.8 28L19.6 27.4M42.2 28L44.4 27.4" stroke-width="2"/><circle cx="26.1" cy="29.2" r="1.5" fill="currentColor" stroke="none"/><circle cx="37.9" cy="29.2" r="1.5" fill="currentColor" stroke="none"/><path d="M28.3 38.2Q32 39.3 35.7 38" stroke-width="2"/>',
    vivian: '<path d="M10 66C12 52 21 47 32 47S52 52 54 66"/><path d="M27.5 41.5V47M36.5 41.5V47"/><path d="M21.5 28C21.5 37 25.5 43 32 43S42.5 37 42.5 28"/><path d="M20.5 37.5C17.5 29 18.5 13 32.5 13S47 28 44 37.5"/><path d="M20.5 37.5C19 38.8 17.6 38.4 17.2 37.2M44 37.5C45.5 38.8 46.9 38.4 47.3 37.2"/><path d="M40.5 15.5C37 21 29 25.5 21.2 26.5"/><path d="M42.8 25C41.5 21.5 40.8 18.5 40.5 15.5"/><path d="M25.4 30Q27.2 28.3 29 30M35 30Q36.8 28.3 38.6 30"/><path d="M27.8 34.6Q32 40.2 36.2 34.6Z"/><path d="M28.6 35.6H35.4" stroke-width="1.6"/>'
  };
  function presetAvatar(name) {
    var k = String(name || '').trim().toLowerCase();
    var v = k && Object.prototype.hasOwnProperty.call(AVATARS, k) ? AVATARS[k] : '';
    if (!v) return '';
    return /^\s*<svg/i.test(v) ? v : AV_SVG + v + '</svg>';
  }
  style.textContent += '\nui-stream .usb-av-svg svg{display:block;width:100%;height:100%;}';

  /* 每則訊息加進內容流時替換頭像。ui-stream 用 goto、start 或 live 預先顯示的訊息不會送 ui-stream:item，
     所以改看內容流新增的 .us-msg；它在內容流裡的順序就是訊息索引 */
  function presetFor(el, msg) {
    if (el.getAttribute('preset-avatar') === 'false') return;
    var av = msg.querySelector(':scope > .us-avatar');
    var feed = msg.parentNode;
    if (!av || !feed || !el._src) return;
    var idx = Array.prototype.indexOf.call(feed.querySelectorAll(':scope > .us-msg'), msg);
    var src = el._src[idx];
    if (!src) return;
    var role = (el._roles && el._roles[src.from]) || {};
    if (src.image || role.image || src.initials || role.initials || src.icon) return;
    var svg = presetAvatar(src.name) || presetAvatar(role.label) || presetAvatar(src.from);
    if (!svg) return;
    av.innerHTML = svg;
    av.classList.add('usb-av-svg');
  }

  new MutationObserver(function (list) {
    list.forEach(function (m) {
      m.addedNodes.forEach(function (n) {
        if (n.nodeType !== 1 || !n.classList.contains('us-msg')) return;
        var el = n.closest('ui-stream');
        if (el) presetFor(el, n);
      });
    });
  }).observe(document.documentElement, { childList: true, subtree: true });
  /* ui-stream.js 先載入時，已經顯示的訊息也補上 */
  function presetAll(root) {
    (root || document).querySelectorAll('ui-stream .us-feed > .us-msg').forEach(function (n) { presetFor(n.closest('ui-stream'), n); });
  }

  /* ── frame：聊天軟體外觀的裝飾外框 ──
     ui-stream 建好後（data-ready），把 .us-wrap 包進外框，控制列與進度條移到外框外面；
     phone、widget 有 stage 時，畫面區移到外框旁邊；meeting 有 stage 時，畫面區當成會議畫面。 */

  var FRAMES = ['phone', 'desktop', 'widget', 'meeting', 'terminal'];
  var FRAME_ATTRS = ['frame', 'frame-theme', 'frame-title', 'frame-subtitle', 'frame-avatar', 'frame-placeholder', 'frame-members', 'frame-channels', 'frame-width', 'frame-time', 'frame-workspace'];
  var FRAME_DEFAULTS = {
    phone:    { title: '聊天',         sub: '上線中',           width: 390 },
    desktop:  { title: '一般',         sub: '',                 width: 0 },
    widget:   { title: '線上客服',     sub: '通常幾分鐘內回覆', width: 380 },
    meeting:  { title: '會議中的聊天', sub: '所有人',           width: 0 },
    terminal: { title: 'chatroom',     sub: '',                 width: 0 }
  };

  var FCSS = [
    'ui-stream .usb-holder{display:flex;flex-direction:column;gap:12px;}',
    'ui-stream .usb-holder > .us-bar{border:var(--us-wbw,1px) solid var(--us-border);border-radius:10px;background:var(--us-bg);}',
    'ui-stream .usb-holder > .us-prog{border-radius:3px;margin:-8px 0 0 0;}',
    'ui-stream .usb-frame{--usb-line:color-mix(in srgb,var(--usb-fg) 18%,var(--usb-bg));--usb-sub:color-mix(in srgb,var(--usb-fg) 62%,var(--usb-bg));--usb-field:color-mix(in srgb,var(--usb-fg) 9%,var(--usb-bg));background:var(--usb-bg);color:var(--usb-fg);display:flex;flex-direction:column;box-sizing:border-box;width:100%;max-width:100%;overflow:hidden;font-size:0.95rem;}',
    'ui-stream .usb-frame .us-wrap.usb-in{border:0;border-radius:0;flex:1 1 auto;min-height:0;}',
    'ui-stream .usb-frame i.bi{line-height:1;}',
    'ui-stream .usb-row{display:flex;gap:16px;align-items:stretch;}',
    'ui-stream .usb-row.usb-r{flex-direction:row-reverse;}',
    'ui-stream .usb-row > .us-stage{flex:1 1 auto;border:var(--us-wbw,1px) solid var(--us-border);border-radius:10px;background-color:var(--us-bg);}',
    'ui-stream .usb-row > .usb-frame{flex:0 0 auto;}',
    /* 共用：標題列、頭像、輸入框 */
    'ui-stream .usb-head{display:flex;align-items:center;gap:10px;padding:10px 14px;border-bottom:1px solid var(--usb-line);}',
    'ui-stream .usb-head .usb-ttl{flex:1 1 auto;min-width:0;display:flex;flex-direction:column;}',
    'ui-stream .usb-head .usb-ttl b{font-size:1rem;font-weight:700;white-space:nowrap;overflow:hidden;text-overflow:ellipsis;}',
    'ui-stream .usb-head .usb-ttl small{font-size:0.75rem;color:var(--usb-sub);}',
    'ui-stream .usb-head .usb-acts{display:flex;gap:16px;color:var(--usb-sub);font-size:1.05rem;}',
    'ui-stream .usb-av{position:relative;flex:0 0 auto;width:36px;height:36px;border-radius:50%;background:var(--us-accent);color:#0C0D0C;display:flex;align-items:center;justify-content:center;font-weight:700;font-size:0.95rem;}',
    'ui-stream .usb-av img{width:100%;height:100%;border-radius:50%;object-fit:cover;display:block;}',
    'ui-stream .usb-av.usb-on::after{content:"";position:absolute;right:-1px;bottom:-1px;width:11px;height:11px;border-radius:50%;background:#71CD76;border:2px solid var(--usb-dot,var(--usb-bg));}',
    'ui-stream .usb-stack{display:flex;flex:0 0 auto;}',
    'ui-stream .usb-stack span{width:28px;height:28px;border-radius:50%;display:flex;align-items:center;justify-content:center;color:#0C0D0C;font-size:0.8rem;border:2px solid var(--usb-bg);margin:0 0 0 -10px;}',
    'ui-stream .usb-stack span:first-child{margin:0;}',
    'ui-stream .usb-input{display:flex;align-items:center;gap:12px;padding:10px 14px;border-top:1px solid var(--usb-line);color:var(--usb-sub);font-size:1.1rem;}',
    'ui-stream .usb-field{flex:1 1 auto;min-width:0;background:var(--usb-field);border:1px solid var(--usb-line);border-radius:18px;padding:7px 14px;font-size:0.9rem;color:var(--usb-sub);white-space:nowrap;overflow:hidden;text-overflow:ellipsis;}',
    'ui-stream .usb-send{color:var(--us-accent);}',
    /* phone */
    'ui-stream .usb-phone{border:10px solid #0C0D0C;outline:1px solid var(--usb-line);border-radius:44px;}',
    'ui-stream .usb-status{position:relative;display:flex;align-items:center;justify-content:space-between;padding:10px 22px 6px 22px;font-size:0.8rem;font-weight:700;}',
    'ui-stream .usb-status .usb-icons{display:flex;gap:6px;font-size:0.85rem;}',
    'ui-stream .usb-notch{position:absolute;left:50%;top:6px;transform:translateX(-50%);width:96px;height:24px;border-radius:12px;background:#0C0D0C;}',
    'ui-stream .usb-phone .usb-head .bi-chevron-left{color:var(--us-accent);font-size:1.2rem;}',
    'ui-stream .usb-phone .usb-input{border-top:1px solid var(--usb-line);}',
    'ui-stream .usb-homebar{height:22px;display:flex;align-items:center;justify-content:center;}',
    'ui-stream .usb-homebar i{display:block;width:120px;height:5px;border-radius:3px;background:var(--usb-fg);}',
    /* desktop */
    'ui-stream .usb-desktop{border:1px solid var(--usb-line);border-radius:10px;}',
    'ui-stream .usb-tbar{display:flex;align-items:center;gap:8px;padding:8px 14px;border-bottom:1px solid var(--usb-line);font-size:0.8rem;color:var(--usb-sub);}',
    'ui-stream .usb-tbar .usb-dots{display:flex;gap:6px;}',
    'ui-stream .usb-tbar .usb-dots i{display:block;width:12px;height:12px;border-radius:50%;}',
    'ui-stream .usb-tbar .usb-tname{flex:1 1 auto;text-align:center;}',
    'ui-stream .usb-dbody{display:flex;flex:1 1 auto;min-height:0;}',
    'ui-stream .usb-side{flex:0 0 200px;border-right:1px solid var(--usb-line);padding:12px 8px;display:flex;flex-direction:column;gap:2px;font-size:0.88rem;background:color-mix(in srgb,#000 22%,var(--usb-bg));}',
    'ui-stream .usb-side .usb-ws{font-weight:700;padding:4px 10px 10px 10px;font-size:0.95rem;}',
    'ui-stream .usb-side .usb-sec{font-size:0.72rem;color:var(--usb-sub);padding:8px 10px 4px 10px;}',
    'ui-stream .usb-side .usb-ch{display:flex;align-items:center;gap:6px;padding:4px 10px;border-radius:6px;color:var(--usb-sub);white-space:nowrap;overflow:hidden;text-overflow:ellipsis;}',
    'ui-stream .usb-side .usb-ch.usb-cur{background:var(--us-accent);color:#0C0D0C;font-weight:700;}',
    'ui-stream .usb-dmain{flex:1 1 auto;min-width:0;display:flex;flex-direction:column;}',
    'ui-stream .usb-desktop .usb-field{border-radius:8px;}',
    /* widget */
    'ui-stream .usb-widget{border-radius:16px;border:1px solid var(--usb-line);}',
    'ui-stream .usb-widget .usb-head{background:var(--us-accent);color:#0C0D0C;border-bottom:0;padding:14px 16px;--usb-dot:var(--us-accent);}',
    'ui-stream .usb-widget .usb-head .usb-ttl small,ui-stream .usb-widget .usb-head .usb-acts{color:#0C0D0C;}',
    'ui-stream .usb-widget .usb-av{background:#0C0D0C;color:var(--us-accent);}',
    'ui-stream .usb-launch{align-self:flex-end;width:56px;height:56px;border-radius:50%;background:var(--us-accent);color:#0C0D0C;display:flex;align-items:center;justify-content:center;font-size:1.5rem;}',
    'ui-stream .usb-row + .usb-launch{margin:-4px 0 0 0;}',
    /* meeting */
    'ui-stream .usb-meeting{border:1px solid var(--usb-line);border-radius:10px;}',
    'ui-stream .usb-to{display:flex;align-items:center;gap:8px;padding:8px 14px;font-size:0.8rem;color:var(--usb-sub);border-bottom:1px solid var(--usb-line);}',
    'ui-stream .usb-to span{border:1px solid var(--usb-line);background:var(--usb-field);border-radius:6px;padding:2px 10px;color:var(--usb-fg);}',
    'ui-stream .usb-mbody{display:flex;flex:1 1 auto;min-height:0;}',
    'ui-stream .usb-mbody.usb-r{flex-direction:row-reverse;}',
    'ui-stream .usb-video{flex:1 1 auto;min-width:0;display:flex;padding:12px;background:#0C0D0C;}',
    'ui-stream .usb-video > .us-stage{flex:1 1 auto;border:1px solid var(--usb-line);border-radius:8px;background-color:var(--usb-bg);}',
    'ui-stream .usb-panel{flex:0 0 var(--usb-pw,340px);min-width:0;display:flex;flex-direction:column;border-left:1px solid var(--usb-line);}',
    'ui-stream .usb-mbody.usb-r .usb-panel{border-left:0;border-right:1px solid var(--usb-line);}',
    'ui-stream .usb-tools{display:flex;align-items:center;justify-content:center;gap:12px;padding:10px 14px;border-top:1px solid var(--usb-line);}',
    'ui-stream .usb-tools span{width:40px;height:40px;border-radius:50%;background:var(--usb-field);border:1px solid var(--usb-line);display:flex;align-items:center;justify-content:center;font-size:1.05rem;}',
    'ui-stream .usb-tools span.usb-leave{width:auto;border-radius:20px;padding:0 18px;background:#EF6661;border-color:#EF6661;color:#0C0D0C;font-size:0.85rem;font-weight:700;gap:6px;}',
    /* terminal */
    'ui-stream .usb-terminal{border:1px solid var(--usb-line);border-radius:10px;}',
    'ui-stream .usb-terminal .usb-tbar,ui-stream .usb-terminal .usb-input{font-family:ui-monospace,Menlo,Consolas,monospace;}',
    'ui-stream .usb-terminal .usb-input{font-size:0.9rem;gap:8px;color:var(--usb-fg);}',
    'ui-stream .usb-terminal .usb-prompt{color:#71CD76;font-weight:700;}',
    'ui-stream .usb-terminal .usb-ph{color:var(--usb-sub);}',
    'ui-stream .usb-cursor{display:inline-block;width:9px;height:1.1em;background:var(--usb-fg);vertical-align:text-bottom;animation:usb-blink 1s steps(1) infinite;}',
    '@keyframes usb-blink{50%{opacity:0;}}'
  ].join('\n');
  style.textContent += '\n' + FCSS;

  function mk(tag, cls, text) {
    var e = document.createElement(tag);
    if (cls) e.className = cls;
    if (text != null) e.textContent = text;
    return e;
  }
  function icon(name, cls) { return mk('i', 'bi bi-' + name + (cls ? ' ' + cls : '')); }

  /* 依底色亮度選字色：亮底用深字，暗底用淺字 */
  function contrast(c) {
    var m = /^#?([0-9a-f]{3}|[0-9a-f]{6})$/i.exec(String(c).trim());
    if (!m) return '#C6C7BD';
    var h = m[1].length === 3 ? m[1].replace(/./g, '$&$&') : m[1];
    var r = parseInt(h.substr(0, 2), 16), g = parseInt(h.substr(2, 2), 16), b = parseInt(h.substr(4, 2), 16);
    return (0.299 * r + 0.587 * g + 0.114 * b) / 255 > 0.6 ? '#0C0D0C' : '#C6C7BD';
  }

  function avatar(v, title, online) {
    var a = mk('div', 'usb-av' + (online ? ' usb-on' : ''));
    var pre = presetAvatar(v);
    if (pre) { a.innerHTML = pre; a.classList.add('usb-av-svg'); return a; }
    if (v && /[\/.]/.test(v)) { var img = mk('img'); img.src = v; img.alt = ''; a.appendChild(img); }
    else if (v && /^bi-/.test(v)) a.appendChild(icon(v.slice(3)));
    else a.textContent = (v || title || '?').trim().charAt(0).toUpperCase();
    return a;
  }

  function head(o, opts) {
    var h = mk('div', 'usb-head');
    if (opts.back) h.appendChild(icon('chevron-left'));
    if (o.members) {
      var st = mk('div', 'usb-stack');
      ['#FF91D7', '#5DBAE8', '#71CD76'].forEach(function (c) { var sp = mk('span'); sp.style.background = c; sp.appendChild(icon('person-fill')); st.appendChild(sp); });
      h.appendChild(st);
    } else if (opts.avatar) h.appendChild(avatar(o.avatar, o.title, opts.online));
    var t = mk('div', 'usb-ttl');
    t.appendChild(mk('b', null, o.title + (o.members ? ' (' + o.members + ')' : '')));
    if (o.sub) t.appendChild(mk('small', null, o.sub));
    h.appendChild(t);
    if (opts.acts) { var a = mk('div', 'usb-acts'); opts.acts.forEach(function (n) { a.appendChild(icon(n)); }); h.appendChild(a); }
    return h;
  }

  function input(o, left, right) {
    var b = mk('div', 'usb-input');
    (left || []).forEach(function (n) { b.appendChild(icon(n)); });
    b.appendChild(mk('div', 'usb-field', o.placeholder));
    (right || []).forEach(function (n, i) { b.appendChild(icon(n, i === right.length - 1 ? 'usb-send' : '')); });
    return b;
  }

  function dots() {
    var d = mk('div', 'usb-dots');
    ['#EF6661', '#E3D322', '#71CD76'].forEach(function (c) { var i = mk('i'); i.style.background = c; d.appendChild(i); });
    return d;
  }

  function readFrame(el, type) {
    var D = FRAME_DEFAULTS[type], g = function (k) { return el.getAttribute(k); };
    var members = parseInt(g('frame-members'), 10);
    var o = {
      title: g('frame-title') || D.title,
      sub: g('frame-subtitle'),
      avatar: g('frame-avatar'),
      placeholder: g('frame-placeholder'),
      members: isNaN(members) ? 0 : members,
      time: g('frame-time') || '9:41',
      width: g('frame-width'),
      channels: g('frame-channels')
    };
    if (o.sub == null) o.sub = (type === 'phone' && o.members) ? o.members + ' 位成員' : D.sub;
    if (o.placeholder == null) o.placeholder = type === 'terminal' ? '' : '輸入訊息…';
    if (type !== 'phone' && type !== 'desktop') o.members = 0;
    var w = o.width != null ? o.width : D.width;
    o.width = w && /^\d+(\.\d+)?$/.test(String(w)) ? w + 'px' : (w || '');
    return o;
  }

  /* 把先前包好的外框拆掉，元件回到 ui-stream 原本的結構 */
  function unframe(el) {
    var st = el.__usbFrame;
    if (!st) return;
    el.__usbFrame = null;
    if (!st.holder.isConnected || st.holder.parentNode !== el) return;
    var wrap = st.wrap;
    wrap.classList.remove('usb-in');
    if (st.prog) wrap.insertBefore(st.prog, wrap.firstChild);
    if (st.bar) wrap.insertBefore(st.bar, wrap.firstChild);
    if (st.stage && st.main) st.main.insertBefore(st.stage, st.main.firstChild);
    el.replaceChild(wrap, st.holder);
  }

  function applyFrame(el) {
    var type = String(el.getAttribute('frame') || '').trim().toLowerCase();
    unframe(el);
    if (FRAMES.indexOf(type) < 0) return;
    var wrap = el.querySelector(':scope > .us-wrap');
    if (!wrap) return;

    var o = readFrame(el, type);
    var bar = wrap.querySelector(':scope > .us-bar'), prog = wrap.querySelector(':scope > .us-prog');
    var main = wrap.querySelector(':scope > .us-main'), stage = main && main.querySelector(':scope > .us-stage');
    var stageRight = !!(main && main.classList.contains('us-stage-r'));
    var bottom = wrap.classList.contains('us-cbottom');

    var holder = mk('div', 'usb-holder');
    var f = mk('div', 'usb-frame usb-' + type);
    var bg = el.getAttribute('frame-theme') ? resolveColor(el.getAttribute('frame-theme')) : '#2D2D2D';
    f.style.setProperty('--usb-bg', bg);
    f.style.setProperty('--usb-fg', contrast(bg));
    if (o.width) f.style.width = o.width;

    el.replaceChild(holder, wrap);
    wrap.classList.add('usb-in');
    var moveStage = stage && (type === 'phone' || type === 'widget' || type === 'meeting');

    if (type === 'phone') {
      var s = mk('div', 'usb-status');
      s.appendChild(mk('span', null, o.time));
      s.appendChild(mk('i', 'usb-notch'));
      var ic = mk('span', 'usb-icons'); ['reception-4', 'wifi', 'battery-full'].forEach(function (n) { ic.appendChild(icon(n)); }); s.appendChild(ic);
      f.appendChild(s);
      f.appendChild(head(o, { back: true, avatar: true, online: !o.members, acts: ['telephone', 'camera-video'] }));
      f.appendChild(wrap);
      f.appendChild(input(o, ['plus-circle'], ['emoji-smile', 'send-fill']));
      var hb = mk('div', 'usb-homebar'); hb.appendChild(mk('i')); f.appendChild(hb);
    } else if (type === 'desktop') {
      var tb = mk('div', 'usb-tbar'); tb.appendChild(dots()); tb.appendChild(mk('span', 'usb-tname', o.title)); tb.appendChild(mk('span', null, ''));
      f.appendChild(tb);
      var body = mk('div', 'usb-dbody'), side = mk('div', 'usb-side'), dm = mk('div', 'usb-dmain');
      side.appendChild(mk('div', 'usb-ws', el.getAttribute('frame-workspace') || '工作區'));
      side.appendChild(mk('div', 'usb-sec', '頻道'));
      var chs = o.channels ? o.channels.split(',').map(function (x) { return x.trim(); }).filter(Boolean) : [o.title, '公告', '閒聊'];
      if (chs.indexOf(o.title) < 0) chs.unshift(o.title);
      chs.forEach(function (c) { var d = mk('div', 'usb-ch' + (c === o.title ? ' usb-cur' : '')); d.appendChild(icon('hash')); d.appendChild(document.createTextNode(c)); side.appendChild(d); });
      var dh = mk('div', 'usb-head'), dt = mk('div', 'usb-ttl');
      var b = mk('b'); b.appendChild(document.createTextNode('# ' + o.title)); dt.appendChild(b);
      if (o.sub) dt.appendChild(mk('small', null, o.sub));
      dh.appendChild(dt);
      if (o.members) { var mc = mk('div', 'usb-acts'); mc.appendChild(icon('people')); mc.appendChild(mk('span', null, String(o.members))); mc.style.gap = '6px'; mc.style.fontSize = '0.85rem'; dh.appendChild(mc); }
      dm.appendChild(dh); dm.appendChild(wrap);
      dm.appendChild(input({ placeholder: o.placeholder === '輸入訊息…' ? '傳訊息到 #' + o.title : o.placeholder }, ['plus-lg'], ['type-bold', 'at', 'send-fill']));
      body.appendChild(side); body.appendChild(dm); f.appendChild(body);
    } else if (type === 'widget') {
      f.appendChild(head(o, { avatar: true, online: true, acts: ['dash-lg', 'x-lg'] }));
      f.appendChild(wrap);
      f.appendChild(input(o, ['paperclip'], ['send-fill']));
    } else if (type === 'meeting') {
      var panel = stage ? mk('div', 'usb-panel') : f;
      var mh = mk('div', 'usb-head'), mt = mk('div', 'usb-ttl'); mt.appendChild(mk('b', null, o.title)); mh.appendChild(mt);
      var ma = mk('div', 'usb-acts'); ma.appendChild(icon('x-lg')); mh.appendChild(ma);
      panel.appendChild(mh);
      var to = mk('div', 'usb-to'); to.appendChild(document.createTextNode('傳送給：')); var sp = mk('span', null, o.sub || '所有人'); sp.appendChild(document.createTextNode(' ')); sp.appendChild(icon('chevron-down')); to.appendChild(sp);
      panel.appendChild(to);
      panel.appendChild(wrap);
      panel.appendChild(input(o, [], ['emoji-smile', 'send-fill']));
      if (stage) {
        var mb = mk('div', 'usb-mbody' + (stageRight ? ' usb-r' : '')), vid = mk('div', 'usb-video');
        vid.appendChild(stage); mb.appendChild(vid); mb.appendChild(panel);
        if (o.width) { panel.style.setProperty('--usb-pw', o.width); f.style.width = ''; }
        f.appendChild(mb);
        var tl = mk('div', 'usb-tools');
        ['mic-fill', 'camera-video-fill', 'display', 'emoji-smile', 'chat-dots-fill'].forEach(function (n) { var t = mk('span'); t.appendChild(icon(n)); tl.appendChild(t); });
        var lv = mk('span', 'usb-leave'); lv.appendChild(icon('telephone-x-fill')); lv.appendChild(document.createTextNode('離開')); tl.appendChild(lv);
        f.appendChild(tl);
      }
    } else if (type === 'terminal') {
      var tt = mk('div', 'usb-tbar'); tt.appendChild(dots()); tt.appendChild(mk('span', 'usb-tname', o.title)); tt.appendChild(mk('span', null, ''));
      f.appendChild(tt);
      f.appendChild(wrap);
      var ti = mk('div', 'usb-input');
      ti.appendChild(mk('span', 'usb-prompt', '>'));
      var tx = mk('span', 'usb-ph', o.placeholder); ti.appendChild(tx); ti.appendChild(mk('span', 'usb-cursor'));
      f.appendChild(ti);
    }

    if (bar && !bottom) holder.appendChild(bar);
    if (prog && !bottom) holder.appendChild(prog);
    if (moveStage && type !== 'meeting') {
      var row = mk('div', 'usb-row' + (stageRight ? ' usb-r' : ''));
      row.appendChild(stage); row.appendChild(f); holder.appendChild(row);
    } else holder.appendChild(f);
    /* phone、widget 沒有 stage 時，控制列和外框同寬 */
    if (!moveStage && o.width && (type === 'phone' || type === 'widget')) holder.style.maxWidth = o.width;
    if (type === 'widget') { var ln = mk('div', 'usb-launch'); ln.appendChild(icon('chat-dots-fill')); holder.appendChild(ln); }
    if (bottom) { if (prog) holder.appendChild(prog); if (bar) holder.appendChild(bar); }

    el.__usbFrame = { holder: holder, wrap: wrap, bar: bar, prog: prog, stage: moveStage ? stage : null, main: main };
  }

  function watchFrame(el) {
    if (el.__usbFrameWatch) return;
    /* ui-stream 若重建內容（innerHTML 清空後重畫），.us-wrap 會重新出現在第一層，再包一次 */
    el.__usbFrameWatch = new MutationObserver(function () {
      if (el.querySelector(':scope > .us-wrap')) { el.__usbFrame = null; applyFrame(el); }
    });
    el.__usbFrameWatch.observe(el, { childList: true });
  }

  function frameAll(root) {
    (root || document).querySelectorAll('ui-stream[frame][data-ready]').forEach(function (el) { applyFrame(el); watchFrame(el); });
  }

  new MutationObserver(function (list) {
    list.forEach(function (m) {
      var el = m.target;
      if (el.tagName !== 'UI-STREAM' || !el.hasAttribute('data-ready')) return;
      if (m.attributeName !== 'data-ready' && !el.hasAttribute('frame') && !el.__usbFrame) return;
      applyFrame(el); watchFrame(el);
    });
  }).observe(document.documentElement, { attributes: true, subtree: true, attributeFilter: ['data-ready'].concat(FRAME_ATTRS) });

  window.UiStreamBeyond = { scan: scan, frame: frameAll, avatars: AVATARS, applyAvatars: presetAll };
  scan(document);
  frameAll(document);
  presetAll(document);
})();
