/**
 * text-fx.js：控制「虛擬段落」出現時機的元件。
 *
 *   <text-fx>
 *     <span autoplay="false">I enjoy traveling</span>
 *     <span delay="600">, which is why</span>
 *     <span typing="1200">I save up for a <c-key>luxury trip</c-key> abroad ...</span>
 *     <p delay="400">這一段自成一行。</p>
 *   </text-fx>
 *
 * 直接子元素（p、span、div 等）是一個「虛擬段落」，依序出現。p、div、li、h1 到 h6 等區塊標籤自成一行；
 * span、b 等行內標籤接在上一段後面。p 要接在上一段後面就寫 inline，span 要自成一行就寫 block；
 * 容器寫了 inline（放進句子裡）時，p 也接在一起。段落之間的空白由元件處理：下一段以標點開頭、或前後是中日韓文字時不加空白，
 * 其他情況補一個空白。段落內可以放 <c-key>、<c-pink> 等色名標籤、<b>、<u>，打字時會保留。
 * 載入本檔也會注入色名標籤的樣式（整頁共用，只注入一次）。
 *
 * 自動播放：寫在「第一個」虛擬段落上。
 *   autoplay          預設。元件進入畫面時自動開始。
 *   autoplay="false"  不自動開始，畫面上出現 ▶，點 ▶ 或點區域才開始。
 *
 * 容器 <text-fx> 屬性（段落上同名屬性會蓋過容器）
 *   effect      出現效果：fade（預設，由模糊、發亮轉為清晰）、slide-up、slide-down、slide-left、slide-right、zoom、pop、wipe、
 *               words（逐詞浮現）、scramble（亂碼解碼）、drop（逐字落下）、dissolve（由碎片聚合）、none
 *   speed       效果時間（ms），預設 400（fade 900、pop 550；words、drop 是每個單位的時間，scramble、dissolve 是總時間）
 *   stagger     words、drop 每個單位之間的間隔（ms），預設 words 80、drop 40
 *   scramble-color  scramble 尚未解出的亂碼顏色，預設 key
 *   distance    滑入距離，預設 24px
 *   delay       每一段開始前的等待（ms），預設 0
 *   end-delay   全部播完後等多久才發出 text-fx:end（有 loop 時也延後重播），預設 0
 *   out         消失效果，名稱同 effect（scramble 除外），預設 fade
 *   collapse    布林：還沒出現與消失後的段落不保留空間（預設保留，版面不跳動）
 *   cursor      off：打字時不顯示游標
 *   type-speed  打字沒給總時間時，每字所需 ms，預設 50
 *   step        布林：每一段都等點擊才出現
 *   replay      show：每次離開畫面再回來都重播
 *   loop        布林：播完後淡出並重新播放；loop-delay 是等待時間（ms），預設 1800
 *   inline      布林：容器改成 inline，可放進句子裡
 *   motion      always：系統設定為「減少動態」時仍播放動畫
 *
 * 虛擬段落屬性
 *   delay         這一段開始前等多久（ms，也可寫 1.2s）
 *   together      和上一段同時開始（delay 從上一段開始時算起）
 *   effect、speed、stagger、distance、out、collapse  同容器，只管這一段
 *   typing        打字效果，值是總時間（ms）；不寫值就用 type-speed 計算
 *   stay          出現完成後停留幾 ms 再消失（只寫屬性名稱為 1500）
 *   wait-fx       布林：這一段的 mark-fx、note-fx 播完，下一段才開始（預設不等）
 *   block         自成一行（span 等行內標籤用）
 *   inline        接在上一段後面（p、div 等區塊標籤用）
 *   space、no-space  強制或取消與上一段之間的空白
 *
 * 段落內的效果標籤（寫法同 ui-play、ui-post）：段落出現後，依書寫順序執行
 *   <mark-fx kind="strike" text="very"></mark-fx>        標記段落內的文字（text、nth、target 指定位置）
 *   <mark-fx kind="underline" color="red">題目</mark-fx>  把文字包起來標記
 *   <note-fx text="very">very 不能修飾動詞</note-fx>      註解泡泡，內容寫在標籤內
 *   <zoom-fx scale="1.15" stay="600"></zoom-fx>           放大一下再恢復（text、nth、target 指定放大哪段文字，省略就放大整個段落）
 *   <swap-fx text="good" to="beneficial"></swap-fx>       把文字換成新文字，mode：flip（預設）、roll、retype
 *   <insert-fx before="novels">the</insert-fx>            在 before 或 after 指定的文字旁插入漏掉的字，下方出現 ^
 *   <shake-fx text="very" color="red"></shake-fx>         左右抖動，抖動時可暫時換色
 *   <glow-fx text="key phrase" color="key"></glow-fx>     發光脈動（實色 text-shadow 加模糊，不用透明色）
 *   <dissolve-fx text="very"></dissolve-fx>               文字溶解成碎片，停留後聚合恢復原狀
 *   共用：delay（ms）、start="together"（和前一個效果同時）、stay、fade-out
 *   swap-fx：to、mode、color（新文字顏色，預設 green，inherit 不換色）、speed、type-speed、stay（停留後換回原文字）
 *   insert-fx：before 或 after、nth、color（預設 green）、mark-color（^ 的顏色，預設 red）、mark（off 不顯示 ^）、
 *              space（none 不自動補空白）、speed、stay（停留後移除）
 *   shake-fx：distance（預設 5px）、times（預設 3）、speed（預設 500）、color
 *   glow-fx：color（預設 key）、size（預設 10px）、times（預設 2，infinite 一直發光）、speed（每次脈動，預設 900）、text-color
 *   dissolve-fx：speed（溶解與聚合各自的時間，預設 900）、stay（散開後停留，預設 500）、color（碎片顏色）、spread（散開距離，預設 1em）
 *   mark-fx：kind（highlight、underline、circle、box、strike、bracket、wavy、double、cross、arrow、color）、color、
 *            thickness、rough、padding、speed、line-style、direction、arrow-length、text-color、seed
 *   zoom-fx：scale（預設 1.15）、speed（放大與縮回各自的時間，預設 300）、stay（放大後停留，預設 600）
 *   note-fx：position、offset-x、offset-y、color、bg-color、border-color、font-size、max-width、pointer、
 *            variant、icon、icon-color、rotate、shadow、shadow-color、radius、border-width、speed
 *
 * 位移類效果（slide、zoom、pop、wipe）會讓段落變成 inline-block，長句會整塊換行；
 * 長句建議用 fade、typing、words、scramble、drop、dissolve，這些效果逐詞或逐字處理，長句照常換行。
 *
 * 方法（可由 link-when 的 do 呼叫）：play()、replay()、reset()、finish()、next()
 * 播完時發出會冒泡的 text-fx:end。不使用 Shadow DOM；屬性只在載入時讀取一次。
 */
(function () {
  'use strict';
  if (typeof window === 'undefined' || customElements.get('text-fx')) return;

  /* ── 色名標籤 <c-blue>、<c-key> 等：所有元件共用同一份，頁面上只注入一次 ── */
  var TAG_COLORS = { shell:'#C6C7BD', vanilla:'#DBEDD8', yellow:'#E3D322', pink:'#FF91D7', red:'#EF6661', green:'#71CD76', blue:'#5DBAE8', brave:'#4F8BFF', violet:'#B484E8', gray:'#86877F', key:'#51DBCF', calm:'#A3C4BC', quiet:'#8EA4DE', sage:'#96AE76', playful:'#FFA987', urgent:'#FF2E63', energetic:'#B6FF00', dreamy:'#C394CD', salmon:'#FFC88A' };
  if (!document.getElementById('ui-color-tags')) {
    var tagCss = Object.keys(TAG_COLORS).map(function (k) { return 'c-' + k + '{color:' + TAG_COLORS[k] + '}'; });
    var ts = document.createElement('style'); ts.id = 'ui-color-tags'; ts.textContent = tagCss.join('\n');
    (document.head || document.documentElement).appendChild(ts);
    if (!window.UiColorTags) window.UiColorTags = { colors: TAG_COLORS };
  }

  var COLORS = Object.assign({ base: '#0C0D0C', background: '#0C0D0C', 'bg-alternative': '#2D2D2D' }, TAG_COLORS);

  /* ---------- 小工具 ---------- */
  function color(v) {
    if (v == null || v === '') return null;
    var k = String(v).trim();
    return COLORS[k.toLowerCase()] || k;
  }
  function len(v) {
    if (v == null || v === '') return null;
    var s = String(v).trim();
    return /^-?\d+(\.\d+)?$/.test(s) ? s + 'px' : s;
  }
  function num(v, d) { var n = parseFloat(v); return isNaN(n) ? d : n; }
  function esc(s) { return String(s).replace(/[&<>"]/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]; }); }
  /* 接受 600、"600"、"600ms"、"1.2s"，也容忍 *600* 這種夾雜符號的寫法 */
  function ms(v, d) {
    if (v == null) return d;
    var s = String(v), m = s.match(/-?\d+(?:\.\d+)?/);
    if (!m) return d;
    var n = parseFloat(m[0]);
    if (/\d\s*s\s*$/i.test(s) && !/ms\s*$/i.test(s)) n *= 1000;
    return n;
  }
  function hashStr(s) { var h = 2166136261; for (var i = 0; i < s.length; i++) { h ^= s.charCodeAt(i); h = Math.imul(h, 16777619); } return h >>> 0; }
  function makeRng(seed) {
    var a = seed >>> 0;
    return function () { a = (a + 0x6D2B79F5) | 0; var t = Math.imul(a ^ (a >>> 15), 1 | a); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
  }
  function seedOf(v, fallback) { if (v != null && v !== '') return /^\d+$/.test(v) ? parseInt(v, 10) : hashStr(String(v)); return hashStr(fallback); }
  var SEGMENTER = (typeof Intl !== 'undefined' && Intl.Segmenter) ? new Intl.Segmenter(undefined, { granularity: 'grapheme' }) : null;
  function split(s) { return SEGMENTER ? Array.from(SEGMENTER.segment(s), function (x) { return x.segment; }) : Array.from(s); }

  /* ---------- 手繪線條（與 ui-play 同一套） ---------- */
  function roughLine(x1, y1, x2, y2, rough, rnd) {
    var j = function () { return (rnd() - 0.5) * rough * 4; };
    var L = Math.hypot(x2 - x1, y2 - y1) || 1;
    var nx = -(y2 - y1) / L, ny = (x2 - x1) / L;
    var bow = (rnd() - 0.5) * rough * (2 + L * 0.02);
    var mx = (x1 + x2) / 2 + nx * bow, my = (y1 + y2) / 2 + ny * bow;
    return 'M' + (x1 + j()).toFixed(1) + ' ' + (y1 + j()).toFixed(1) + ' Q' + mx.toFixed(1) + ' ' + my.toFixed(1) + ' ' + (x2 + j()).toFixed(1) + ' ' + (y2 + j()).toFixed(1);
  }
  function roughEllipse(cx, cy, rx, ry, rough, rnd) {
    var a0 = -Math.PI * (0.55 + rnd() * 0.3), over = 0.25 + rough * 0.45, n = 64, total = Math.PI * 2 + over;
    var drift = (rnd() - 0.5) * 0.12 * rough, d = '';
    for (var i = 0; i <= n; i++) {
      var t = i / n, a = a0 + total * t, k = 1 + drift * t + (rnd() - 0.5) * 0.025 * rough;
      d += (i ? 'L' : 'M') + (cx + Math.cos(a) * rx * k).toFixed(1) + ' ' + (cy + Math.sin(a) * ry * k).toFixed(1);
    }
    return d;
  }
  function jaggedPolygon(rough, rnd) {
    var pts = [], j = function () { return (rnd() * rough * 14).toFixed(1); }, n = 6, i;
    for (i = 0; i <= n; i++) pts.push((i / n * 100).toFixed(1) + '% ' + j() + '%');
    for (i = n; i >= 0; i--) pts.push((i / n * 100).toFixed(1) + '% ' + (100 - j()).toFixed(1) + '%');
    return 'polygon(' + pts.join(',') + ')';
  }

  /* ---------- 出現效果（名稱與 ui-play 的 show-fx 一致） ---------- */
  function frames(effect, d) {
    switch (effect) {
      case 'slide-up': return [{ opacity: 0, transform: 'translateY(' + d + ')' }, { opacity: 1, transform: 'none' }];
      case 'slide-down': return [{ opacity: 0, transform: 'translateY(-' + d + ')' }, { opacity: 1, transform: 'none' }];
      case 'slide-left': return [{ opacity: 0, transform: 'translateX(' + d + ')' }, { opacity: 1, transform: 'none' }];
      case 'slide-right': return [{ opacity: 0, transform: 'translateX(-' + d + ')' }, { opacity: 1, transform: 'none' }];
      case 'zoom': return [{ opacity: 0, transform: 'scale(.6)' }, { opacity: 1, transform: 'none' }];
      case 'pop': return [
        { opacity: 0, transform: 'scale(.3)', easing: 'cubic-bezier(.2,.8,.3,1)' },
        { opacity: 1, transform: 'scale(1.18)', offset: 0.55, easing: 'ease-in-out' },
        { opacity: 1, transform: 'scale(.94)', offset: 0.78, easing: 'ease-out' },
        { opacity: 1, transform: 'none' }
      ];
      case 'wipe': return [{ clipPath: 'inset(0 100% 0 0)' }, { clipPath: 'inset(0 0 0 0)' }];
      /* fade：大幅模糊並發亮，前半段慢慢收斂，後半段才完全清晰 */
      default: return [
        { opacity: 0, filter: 'blur(16px) brightness(2.2)', easing: 'ease-in' },
        { opacity: 0.8, filter: 'blur(6px) brightness(1.6)', offset: 0.5, easing: 'ease-out' },
        { opacity: 1, filter: 'blur(0px) brightness(1)' }
      ];
    }
  }

  /* 逐詞、逐字效果：每個單位的關鍵影格（rnd、spread 給 dissolve 決定碎片飛散的方向與距離） */
  function unitFrames(effect, rnd, spread) {
    switch (effect) {
      case 'words': return [
        { opacity: 0, transform: 'translateY(0.5em)', filter: 'blur(5px)' },
        { opacity: 1, transform: 'none', filter: 'blur(0px)' }
      ];
      case 'drop': return [
        { opacity: 0, transform: 'translateY(-1.2em)', easing: 'cubic-bezier(.55,0,.85,.4)' },
        { opacity: 1, transform: 'translateY(0.1em)', offset: 0.6, easing: 'ease-out' },
        { opacity: 1, transform: 'translateY(-0.15em)', offset: 0.8, easing: 'ease-in-out' },
        { opacity: 1, transform: 'none' }
      ];
      default: {
        var sp = spread || 1;
        var dx = ((rnd() - 0.5) * 1.6 * sp).toFixed(2), dy = (-(0.2 + rnd() * 0.9) * sp).toFixed(2), rot = ((rnd() - 0.5) * 90).toFixed(0);
        return [
          { opacity: 0, transform: 'translate(' + dx + 'em,' + dy + 'em) rotate(' + rot + 'deg) scale(.3)', filter: 'blur(6px)' },
          { opacity: 1, transform: 'none', filter: 'blur(0px)' }
        ];
      }
    }
  }
  function reverseFrames(f) {
    return f.slice().reverse().map(function (k) { var c = Object.assign({}, k); if (c.offset != null) c.offset = 1 - c.offset; return c; });
  }
  var UNIT_FX = { words: 1, drop: 1, dissolve: 1 };
  var EFFECTS = { fade: 1, 'slide-up': 1, 'slide-down': 1, 'slide-left': 1, 'slide-right': 1, zoom: 1, pop: 1, wipe: 1, none: 1, words: 1, drop: 1, dissolve: 1, scramble: 1 };
  var EFFECT_SPEED = { fade: 900, pop: 550, words: 500, drop: 550, dissolve: 1000, scramble: 1200 };
  var STAGGER = { words: 80, drop: 40 };
  var needsBox = function (e) { return e !== 'fade' && e !== 'none' && e !== 'typing' && e !== 'scramble' && !UNIT_FX[e]; };
  var BLOCK_TAGS = { P:1, DIV:1, UL:1, OL:1, LI:1, TABLE:1, H1:1, H2:1, H3:1, H4:1, H5:1, H6:1, BLOCKQUOTE:1, PRE:1, SECTION:1, FIGURE:1, HR:1 };
  var FX_TAGS = ['mark-fx', 'note-fx', 'zoom-fx', 'swap-fx', 'insert-fx', 'shake-fx', 'glow-fx', 'dissolve-fx'];
  var FX_SEL = FX_TAGS.join(', ');
  var PASS_TAGS = { BR:1, TEMPLATE:1, SCRIPT:1, STYLE:1 };
  FX_TAGS.forEach(function (t) { PASS_TAGS[t.toUpperCase()] = 1; });
  /* 一定是指令形式（內容不是要標記的文字）的標籤 */
  var INSTR_ONLY = { 'NOTE-FX': 1, 'INSERT-FX': 1 };

  var CJK = /[⺀-鿿가-힯豈-﫿＀-￯]/;
  var NO_SPACE_BEFORE = /^[,.;:!?)\]}%…]/;
  var NO_SPACE_AFTER = /[(\[{“‘]$/;

  var CSS = [
    'text-fx{display:block;position:relative;isolation:isolate}',
    'text-fx[inline]{display:inline}',
    'text-fx[step]{cursor:pointer}',
    'text-fx.tfx-wait{cursor:pointer}',
    'text-fx>.tfx-seg{display:inline}',
    'text-fx>.tfx-seg:not(.tfx-block){margin:0 !important}',
    'text-fx>.tfx-seg.tfx-box{display:inline-block;vertical-align:baseline}',
    'text-fx>.tfx-seg.tfx-block{display:block}',
    'text-fx>.tfx-pending,text-fx>.tfx-gone{visibility:hidden}',
    'text-fx>.tfx-pending.tfx-collapse,text-fx>.tfx-gone.tfx-collapse{display:none !important}',
    'text-fx note-fx,text-fx insert-fx,text-fx .tfx-fx,' + FX_TAGS.filter(function (t) { return !INSTR_ONLY[t.toUpperCase()]; }).map(function (t) {
      return 'text-fx ' + t + '[text],text-fx ' + t + '[target],text-fx ' + t + ':empty';
    }).join(',') + '{display:none !important}',
    'text-fx .tfx-u{display:inline-block;white-space:pre}',
    'text-fx .tfx-w{white-space:nowrap}',
    'text-fx .tfx-scr{white-space:pre-wrap}',
    'text-fx .tfx-sw-o{display:inline-block;white-space:nowrap}',
    'text-fx .tfx-sw-new{position:absolute;left:0;top:0;white-space:nowrap}',
    'text-fx .tfx-ins{display:inline-block;position:relative;vertical-align:baseline}',
    'text-fx .tfx-ins-in{display:inline-block;vertical-align:baseline;white-space:pre;overflow:visible}',
    'text-fx .tfx-ins-mark{position:absolute;left:50%;top:100%;transform:translate(-50%,-45%);font-style:normal;font-weight:700;line-height:1;pointer-events:none}',
    'text-fx .tfx-ghost{visibility:hidden}',
    'text-fx .tfx-collapse .tfx-ghost{display:none}',
    'text-fx .tfx-caret{display:inline-block;width:0;height:1.1em;border-left:2px solid currentColor;margin:0 -2px 0 0;vertical-align:text-bottom;animation:tfx-blink 1s steps(1) infinite}',
    '@keyframes tfx-blink{50%{opacity:0}}',
    'text-fx>.tfx-under{position:absolute;left:0;top:0;width:100%;height:0;z-index:-1;pointer-events:none}',
    'text-fx>.tfx-over{position:absolute;left:0;top:0;width:100%;height:0;z-index:5;pointer-events:none}',
    'text-fx .tfx-hl{position:absolute;transform-origin:left center}',
    'text-fx .tfx-over svg{position:absolute;left:0;top:0;width:1px;height:1px;overflow:visible}',
    'text-fx .tfx-note{position:absolute;padding:8px 12px;border:1px solid;border-radius:8px;line-height:1.5;text-align:left;font-family:system-ui,"Microsoft JhengHei",sans-serif;font-size:1rem}',
    'text-fx .tfx-tip{position:absolute;width:10px;height:10px;border:1px solid;transform:rotate(45deg)}',
    'text-fx>.tfx-play{display:none;position:absolute;left:50%;top:50%;transform:translate(-50%,-50%);z-index:6;align-items:center;justify-content:center;width:44px;height:44px;border-radius:50%;border:1px solid #51DBCF;background:#0C0D0C;color:#51DBCF;font:inherit;font-size:1rem;line-height:1;padding:0;cursor:pointer}',
    'text-fx>.tfx-play:hover{background:#51DBCF;color:#0C0D0C}',
    'text-fx.tfx-wait>.tfx-play{display:flex}',
    'text-fx[inline]>.tfx-play{display:none !important}'
  ].join('\n');

  if (!document.getElementById('text-fx-style')) {
    var st = document.createElement('style');
    st.id = 'text-fx-style';
    st.textContent = CSS;
    (document.head || document.documentElement).appendChild(st);
  }

  /* ---------- 一次播放的取消管理 ---------- */
  function Run(instant) { this.dead = false; this.instant = !!instant; this.fns = new Set(); }
  Run.prototype.add = function (fn) { this.fns.add(fn); return fn; };
  Run.prototype.del = function (fn) { this.fns.delete(fn); };
  Run.prototype.kill = function () {
    this.dead = true;
    var list = Array.from(this.fns);
    this.fns.clear();
    list.forEach(function (f) { f(); });
  };

  function sleep(t, run) {
    return new Promise(function (res) {
      if (run.dead) { res(false); return; }
      if (run.instant || !(t > 0)) { res(true); return; }
      var id = setTimeout(function () { run.del(cancel); res(true); }, t);
      var cancel = function () { clearTimeout(id); res(false); };
      run.add(cancel);
    });
  }

  /* o：reverse、easing、fill、keep（結束後不取消動畫）、onEnd、delay、iterations */
  function animate(el, kf, dur, run, o) {
    o = o || {};
    return new Promise(function (res) {
      if (run.dead) { res(false); return; }
      if (run.instant) { if (o.onEnd) o.onEnd(); res(true); return; }
      var a = el.animate(kf, { duration: Math.max(1, dur), delay: o.delay || 0, iterations: o.iterations || 1, easing: o.easing || 'ease-out', fill: o.fill || 'both', direction: o.reverse ? 'reverse' : 'normal' });
      var cancel = function () { a.cancel(); res(false); };
      run.add(cancel);
      a.onfinish = function () {
        run.del(cancel);
        if (o.onEnd) o.onEnd();
        if (!o.keep) a.cancel();
        res(true);
      };
    });
  }

  class TextFx extends HTMLElement {
    connectedCallback() {
      if (this._ready) { this._arm(); return; }
      var self = this;
      var go = function () {
        if (!self.isConnected || self._ready) return;
        self._init();
        if (self._wantPlay) { self._wantPlay = false; self.play(); } else { self._arm(); }
      };
      if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', go, { once: true });
      else go();
    }

    disconnectedCallback() {
      if (!this._ready) return;
      this._disarm();
      if (this._ro) this._ro.disconnect();
      if (this._state === 'playing') this.reset();
    }

    /* ---------- 初始化：整理段落、設定、空白 ---------- */
    _init() {
      var self = this;
      this._ready = true;
      this._state = 'idle';
      this._waiters = [];
      this._run = null;
      this._segs = [];
      this._cfg = new Map();
      this._live = [];
      this._undo = [];
      this._subs = new WeakMap();
      this._step = this.hasAttribute('step');
      this._replay = (this.getAttribute('replay') || '').toLowerCase();
      this._cursor = (this.getAttribute('cursor') || 'on').toLowerCase();

      /* 被複製或重新放進來時，先清掉上次留下的疊加層與打字殘餘 */
      Array.from(this.querySelectorAll(':scope > .tfx-under, :scope > .tfx-over, :scope > .tfx-play')).forEach(function (n) { n.remove(); });
      this._cleanDom(this);

      Array.from(this.childNodes).forEach(function (n) {
        if (n.nodeType !== 3) return;
        if (!/\S/.test(n.data)) { n.remove(); return; }
        var sp = document.createElement('span');
        n.replaceWith(sp);
        sp.appendChild(n);
      });
      Array.from(this.children).forEach(function (el) {
        if (PASS_TAGS[el.tagName]) return;
        self._segs.push(el);
      });

      this._segs.forEach(function (seg) {
        seg.classList.remove('tfx-pending', 'tfx-gone');
        seg.classList.add('tfx-seg');
        /* 效果標籤：寫了 text、target，或是空標籤，就是「指令形式」；包著文字的 mark-fx 是「包覆形式」 */
        Array.from(seg.querySelectorAll(FX_SEL)).forEach(function (f) {
          var instr = !!INSTR_ONLY[f.tagName] || f.hasAttribute('text') || f.hasAttribute('target') || !/\S/.test(f.textContent);
          f.classList.toggle('tfx-fx', instr);
        });
        var c = self._cfgOf(seg);
        self._cfg.set(seg, c);
        seg.classList.toggle('tfx-block', c.block);
        seg.classList.toggle('tfx-collapse', c.collapse);
        seg.classList.toggle('tfx-box', !c.block && (needsBox(c.effect) || (c.stay != null && needsBox(c.out))));
      });

      /* 第一個虛擬段落的 autoplay：預設自動，autoplay="false" 改為手動 */
      var first = this._segs[0];
      var ap = first && first.hasAttribute('autoplay') ? (first.getAttribute('autoplay') || 'true').trim().toLowerCase() : 'true';
      this._auto = ap !== 'false' && ap !== 'off' && ap !== '0';

      /* 段落之間的空白 */
      this._segs.forEach(function (seg, i) {
        if (i === 0) return;
        var prev = self._segs[i - 1];
        if (prev.nextSibling !== seg) return;
        var c = self._cfg.get(seg), p = self._cfg.get(prev);
        if (c.block || p.block) return;
        var need;
        if (seg.hasAttribute('space')) need = true;
        else if (seg.hasAttribute('no-space')) need = false;
        else {
          var a = self._plain(prev).trim(), b = self._plain(seg).trim();
          need = !!(a && b) && !NO_SPACE_BEFORE.test(b) && !NO_SPACE_AFTER.test(a) && !CJK.test(a.slice(-1)) && !CJK.test(b.charAt(0));
        }
        if (need) self.insertBefore(document.createTextNode(' '), seg);
      });

      /* 疊加層與 ▶ 按鈕 */
      this._under = document.createElement('div');
      this._under.className = 'tfx-under';
      this._over = document.createElement('div');
      this._over.className = 'tfx-over';
      this._playBtn = document.createElement('button');
      this._playBtn.type = 'button';
      this._playBtn.className = 'tfx-play';
      this._playBtn.textContent = '▶';
      this.appendChild(this._under);
      this.appendChild(this._over);
      this.appendChild(this._playBtn);

      this._playBtn.addEventListener('click', function (e) { e.stopPropagation(); if (self._state === 'idle') self.play(); });
      this.addEventListener('click', function (e) {
        if (e.target.closest && e.target.closest('a,button,input,select,textarea')) return;
        if (self._step) { self.next(); return; }
        if (!self._auto && self._state === 'idle') self.play();
      });

      /* 版面寬度改變造成換行位置變動時，標記與註解重新對位 */
      if ('ResizeObserver' in window) {
        this._ro = new ResizeObserver(function () {
          if (self._rl) return;
          self._rl = requestAnimationFrame(function () { self._rl = 0; self._live.forEach(function (it) { if (it.place) it.place(); }); });
        });
        this._ro.observe(this);
      }

      this._setPending();
    }

    /* 段落可見文字（不含指令形式的效果標籤） */
    _plain(seg) {
      var s = '';
      var w = document.createTreeWalker(seg, NodeFilter.SHOW_TEXT);
      while (w.nextNode()) { if (!w.currentNode.parentElement.closest('.tfx-fx')) s += w.currentNode.data; }
      return s;
    }

    _cfgOf(seg) {
      var C = this;
      var a = function (n) { return seg.hasAttribute(n) ? seg.getAttribute(n) : null; };
      var ca = function (n) { return C.hasAttribute(n) ? C.getAttribute(n) : null; };
      var effect = (a('effect') || ca('effect') || 'fade').trim().toLowerCase();
      var typing = a('typing') != null || effect === 'typing';
      if (!typing && !EFFECTS[effect]) effect = 'fade';
      if (typing) effect = 'typing';
      var out = (a('out') || ca('out') || 'fade').trim().toLowerCase();
      if (!EFFECTS[out] || out === 'scramble') out = 'fade';
      var speed = ms(a('speed'), ms(ca('speed'), EFFECT_SPEED[effect] || 400));
      var total = typing ? ms(a('typing'), null) : null;
      return {
        effect: effect,
        out: out,
        speed: speed,
        stagger: ms(a('stagger'), ms(ca('stagger'), STAGGER[effect] != null ? STAGGER[effect] : 60)),
        outStagger: ms(a('stagger'), ms(ca('stagger'), STAGGER[out] != null ? STAGGER[out] : 60)),
        scrambleColor: color(a('scramble-color') || ca('scramble-color')) || '#51DBCF',
        outSpeed: ms(a('out-speed'), ms(ca('out-speed'), EFFECT_SPEED[out] || 400)),
        distance: len(a('distance')) || len(ca('distance')) || '24px',
        delay: ms(a('delay'), ms(ca('delay'), 0)),
        together: seg.hasAttribute('together'),
        typingTotal: total > 0 ? total : null,
        typeSpeed: ms(a('type-speed'), ms(ca('type-speed'), 50)),
        stay: a('stay') != null ? ms(a('stay'), 1500) : null,
        collapse: seg.hasAttribute('collapse') || C.hasAttribute('collapse'),
        /* p、div 等區塊標籤預設自成一行；段落寫 inline、或容器是 inline 時接在上一段後面；block 一律自成一行 */
        block: seg.hasAttribute('block') || (!!BLOCK_TAGS[seg.tagName] && !seg.hasAttribute('inline') && !C.hasAttribute('inline')),
        waitFx: seg.hasAttribute('wait-fx'),
        hasFx: !!seg.querySelector(FX_SEL)
      };
    }

    /* ---------- 觸發 ---------- */
    _arm() {
      this._disarm();
      var self = this;
      if (this._step) { if (this._state === 'idle') this.play(); return; }
      if (!this._auto) { this._syncWait(); return; }
      if (!('IntersectionObserver' in window)) { if (this._state === 'idle') this.play(); return; }
      this._io = new IntersectionObserver(function (entries) {
        entries.forEach(function (en) {
          var big = en.rootBounds && en.intersectionRect.height >= en.rootBounds.height * 0.6;
          if (en.isIntersecting && (en.intersectionRatio >= 0.6 || big)) { if (self._state === 'idle') self.play(); }
          else if (!en.isIntersecting && self._replay === 'show' && self._state !== 'idle') self.reset();
        });
      }, { threshold: [0, 0.2, 0.4, 0.6, 0.8, 1] });
      this._io.observe(this);
    }

    _disarm() {
      if (this._io) { this._io.disconnect(); this._io = null; }
    }

    _syncWait() {
      this.classList.toggle('tfx-wait', !this._auto && !this._step && this._state === 'idle');
    }

    /* ---------- 公開方法 ---------- */
    play() { this._start(false); }
    replay() { this._start(false); }

    _start(instant) {
      if (!this._ready) { this._wantPlay = true; return; }
      if (this._run) this._run.kill();
      this._clearFx();
      this._setPending();
      if (this._replay !== 'show') this._disarm();
      this._state = 'playing';
      this._syncWait();
      this._emit('text-fx:start');
      var inst = instant || this._noMotion();
      var run = this._run = new Run(inst);
      var self = this;
      this._runAll(run).then(async function () {
        if (run.dead) return;
        /* end-delay：全部播完後先等一下，再發出 text-fx:end 與安排重播 */
        if (!(await sleep(ms(self.getAttribute('end-delay'), 0), run))) return;
        self._state = 'done';
        self._emit('text-fx:end');
        if (!inst) self._scheduleLoop(run);
      });
    }

    reset() {
      if (!this._ready) return;
      if (this._run) { this._run.kill(); this._run = null; }
      this._clearFx();
      this._setPending();
      this._state = 'idle';
      this._syncWait();
    }

    /* 直接跳到播完後的樣子 */
    finish() { this._start(true); }

    /* step 模式：出現下一段 */
    next() {
      var w = this._waiters.shift();
      if (w) w();
    }

    /* ---------- 播放流程 ---------- */
    async _runAll(run) {
      var self = this;
      var prevStarted = Promise.resolve(), prevEntered = Promise.resolve();
      var jobs = [];
      this._segs.forEach(function (seg, i) {
        var c = self._cfg.get(seg);
        var gate = c.together ? prevStarted : prevEntered;
        var markStarted, markEntered;
        var started = new Promise(function (r) { markStarted = r; });
        var entered = new Promise(function (r) { markEntered = r; });
        jobs.push((async function () {
          try {
            await gate;
            if (run.dead) return;
            if (self._step && !c.together && !run.instant) { await self._waitNext(run); if (run.dead) return; }
            if (c.delay > 0) { await sleep(c.delay, run); if (run.dead) return; }
            markStarted();
            self._emit('text-fx:seg', { index: i, el: seg });
            await self._enter(seg, c, run, i);
            if (run.dead) return;
            var fxP = c.hasFx ? self._runFx(seg, run) : null;
            if (fxP && c.waitFx) { await fxP; if (run.dead) return; }
            markEntered();
            if (fxP) { await fxP; if (run.dead) return; }
            if (c.stay != null) {
              await sleep(c.stay, run);
              if (run.dead) return;
              await self._exit(seg, c, run);
            }
          } finally {
            markStarted();
            markEntered();
          }
        })());
        prevStarted = started;
        prevEntered = entered;
      });
      await Promise.all(jobs);
    }

    _waitNext(run) {
      var self = this;
      return new Promise(function (res) {
        var w = function () { res(true); };
        self._waiters.push(w);
        run.add(function () {
          var k = self._waiters.indexOf(w);
          if (k >= 0) self._waiters.splice(k, 1);
          res(false);
        });
      });
    }

    async _enter(seg, c, run) {
      if (c.effect === 'typing') { await this._type(seg, c, run); return; }
      if (c.effect === 'scramble') { await this._scramble(seg, c, run); return; }
      if (UNIT_FX[c.effect]) { await this._unitsIn(seg, c.effect, c.speed, c.stagger, run, false); return; }
      seg.classList.remove('tfx-pending', 'tfx-gone');
      if (c.effect === 'none') return;
      if (c.effect === 'pop' || c.effect === 'zoom') this._origin(seg);
      await animate(seg, frames(c.effect, c.distance), c.speed, run, { fill: 'backwards' });
    }

    async _exit(seg, c, run) {
      var self = this;
      this._live.filter(function (it) { return it.seg === seg; }).forEach(function (it) { it.remove(300); });
      if (c.out === 'none') { this._gone(seg); return; }
      if (UNIT_FX[c.out]) { await this._unitsIn(seg, c.out, c.outSpeed, c.outStagger, run, true); return; }
      if (c.out === 'pop' || c.out === 'zoom') this._origin(seg);
      await animate(seg, reverseFrames(frames(c.out, c.distance)), c.outSpeed, run, { fill: 'forwards', easing: 'ease-in', keep: true, onEnd: function () { self._gone(seg); } });
      seg.getAnimations().forEach(function (a) { a.cancel(); });
    }

    _gone(seg) { seg.classList.add('tfx-gone'); }

    /* pop、zoom 以實際內容的中心縮放 */
    _origin(seg) {
      var rg = document.createRange();
      rg.selectNodeContents(seg);
      var cr = rg.getBoundingClientRect(), er = seg.getBoundingClientRect();
      if (cr.width > 0) seg.style.transformOrigin = (cr.left - er.left + cr.width / 2) + 'px ' + (cr.top - er.top + cr.height / 2) + 'px';
    }

    /* ---------- 打字 ---------- */
    _type(seg, c, run) {
      var self = this;
      return new Promise(function (res) {
        if (run.instant) { seg.classList.remove('tfx-pending', 'tfx-gone'); res(true); return; }
        var units = [];
        var walker = document.createTreeWalker(seg, NodeFilter.SHOW_TEXT);
        var n;
        while ((n = walker.nextNode())) {
          if (!/\S/.test(n.data)) continue;
          if (n.parentElement.closest('.tfx-fx, .tfx-ghost')) continue;
          var chars = split(n.data);
          var ghost = document.createElement('span');
          ghost.className = 'tfx-ghost';
          n.after(ghost);
          units.push({ node: n, chars: chars, ghost: ghost, k: -1 });
        }
        var total = units.reduce(function (s, u) { return s + u.chars.length; }, 0);
        if (!total) { seg.classList.remove('tfx-pending', 'tfx-gone'); res(true); return; }
        var caret = null;
        if (self._cursor !== 'off') { caret = document.createElement('i'); caret.className = 'tfx-caret'; }
        var apply = function (count) {
          var rest = count, active = 0;
          units.forEach(function (u, i) {
            var k = Math.max(0, Math.min(u.chars.length, rest));
            rest -= u.chars.length;
            if (k > 0) active = i;
            if (k !== u.k) {
              u.k = k;
              u.node.data = u.chars.slice(0, k).join('');
              u.ghost.textContent = u.chars.slice(k).join('');
            }
          });
          if (caret && caret.previousSibling !== units[active].node) units[active].node.after(caret);
        };
        var dur = c.typingTotal != null ? c.typingTotal : total * c.typeSpeed;
        apply(0);
        seg.classList.remove('tfx-pending', 'tfx-gone');
        var t0 = performance.now(), id = 0;
        var cancel = function () { cancelAnimationFrame(id); res(false); };
        run.add(cancel);
        var step = function (now) {
          var p = dur > 0 ? Math.min(1, (now - t0) / dur) : 1;
          apply(Math.round(p * total));
          if (p < 1) { id = requestAnimationFrame(step); return; }
          run.del(cancel);
          units.forEach(function (u) { u.node.data = u.chars.join(''); u.ghost.remove(); });
          if (caret) caret.remove();
          res(true);
        };
        id = requestAnimationFrame(step);
      });
    }

    /* ---------- 逐詞、逐字：把文字拆成可以各自動畫的 span ---------- */
    /* mode：word（每個英文詞、每個中日韓字一個單位）、char（每個字一個單位，同一個詞用 nowrap 包住，不會從字中間換行） */
    _splitUnits(root, mode) {
      var units = [], nodes = [];
      var w = document.createTreeWalker(root, NodeFilter.SHOW_TEXT);
      while (w.nextNode()) {
        var tn = w.currentNode;
        if (!/\S/.test(tn.data)) continue;
        if (tn.parentElement.closest('.tfx-fx, .tfx-ghost, .tfx-ins-mark, .tfx-caret')) continue;
        nodes.push(tn);
      }
      var mk = function (cls, txt) { var s = document.createElement('span'); s.className = cls; if (txt != null) s.textContent = txt; return s; };
      nodes.forEach(function (tn) {
        var frag = document.createDocumentFragment(), word = [], space = '';
        var flush = function () {
          if (!word.length) return;
          if (mode === 'word') { var u = mk('tfx-u', word.join('')); frag.appendChild(u); units.push(u); }
          else {
            var ws = mk('tfx-w');
            word.forEach(function (ch) { var u = mk('tfx-u', ch); ws.appendChild(u); units.push(u); });
            frag.appendChild(ws);
          }
          word = [];
        };
        split(tn.data).forEach(function (ch) {
          if (/\s/.test(ch)) { flush(); space += ch; return; }
          if (space) { frag.appendChild(document.createTextNode(space)); space = ''; }
          if (CJK.test(ch)) { flush(); word = [ch]; flush(); return; }
          word.push(ch);
        });
        flush();
        if (space) frag.appendChild(document.createTextNode(space));
        tn.replaceWith(frag);
      });
      return units;
    }

    _unsplit(root) {
      var self = this;
      Array.from(root.querySelectorAll('.tfx-u, .tfx-w')).forEach(function (s) {
        s.getAnimations().forEach(function (a) { a.cancel(); });
        self._unwrap(s);
      });
      root.normalize();
    }

    /* words、drop、dissolve 的出現（out=true 時是消失） */
    async _unitsIn(seg, effect, speed, stagger, run, out) {
      if (run.instant) {
        if (out) this._gone(seg); else seg.classList.remove('tfx-pending', 'tfx-gone');
        return;
      }
      var units = this._splitUnits(seg, effect === 'words' ? 'word' : 'char');
      var rnd = makeRng(hashStr(this._plain(seg)));
      var plan = units.map(function (u, i) {
        if (effect === 'dissolve') { var d = speed * 0.55; return { u: u, kf: unitFrames(effect, rnd), dur: d, delay: rnd() * (speed - d) }; }
        return { u: u, kf: unitFrames(effect), dur: speed, delay: i * stagger };
      });
      if (!out) seg.classList.remove('tfx-pending', 'tfx-gone');
      var easing = effect === 'drop' ? 'linear' : (out ? 'ease-in' : 'ease-out');
      await Promise.all(plan.map(function (p) {
        return animate(p.u, out ? reverseFrames(p.kf) : p.kf, p.dur, run, { delay: p.delay, fill: out ? 'forwards' : 'backwards', keep: out, easing: easing });
      }));
      if (run.dead) return;
      if (out) this._gone(seg);
      this._unsplit(seg);
    }

    /* ---------- scramble：亂碼逐步解成正確文字 ---------- */
    _scramble(seg, c, run) {
      return new Promise(function (res) {
        if (run.instant) { seg.classList.remove('tfx-pending', 'tfx-gone'); res(true); return; }
        var units = [], han = [];
        var walker = document.createTreeWalker(seg, NodeFilter.SHOW_TEXT), n;
        while ((n = walker.nextNode())) {
          if (!/\S/.test(n.data)) continue;
          if (n.parentElement.closest('.tfx-fx, .tfx-ghost, .tfx-scr')) continue;
          var chars = split(n.data);
          chars.forEach(function (ch) { if (/[㐀-鿿]/.test(ch)) han.push(ch); });
          var sp = document.createElement('span');
          sp.className = 'tfx-scr';
          sp.style.color = c.scrambleColor;
          n.after(sp);
          units.push({ node: n, chars: chars, span: sp, k: -1 });
        }
        var total = units.reduce(function (s, u) { return s + u.chars.length; }, 0);
        if (!total) { seg.classList.remove('tfx-pending', 'tfx-gone'); res(true); return; }
        var LOW = 'abcdefghijklmnopqrstuvwxyz', UP = LOW.toUpperCase(), DIG = '0123456789';
        var pick = function (s) { return s.charAt(Math.floor(Math.random() * s.length)); };
        var noise = function (ch) {
          if (/[a-z]/.test(ch)) return pick(LOW);
          if (/[A-Z]/.test(ch)) return pick(UP);
          if (/[0-9]/.test(ch)) return pick(DIG);
          if (han.length && /[㐀-鿿]/.test(ch)) return han[Math.floor(Math.random() * han.length)];
          return ch;
        };
        var apply = function (count, reroll) {
          var rest = count;
          units.forEach(function (u) {
            var k = Math.max(0, Math.min(u.chars.length, rest));
            rest -= u.chars.length;
            var changed = k !== u.k;
            if (changed) {
              u.k = k;
              u.node.data = u.chars.slice(0, k).join('');
              u.span.dataset.rest = u.chars.slice(k).join('');
            }
            if (changed || reroll) u.span.textContent = u.chars.slice(k).map(noise).join('');
          });
        };
        var dur = c.speed, hold = 0.2, last = 0;
        apply(0, true);
        seg.classList.remove('tfx-pending', 'tfx-gone');
        var t0 = performance.now(), id = 0;
        var cancel = function () { cancelAnimationFrame(id); res(false); };
        run.add(cancel);
        var step = function (now) {
          var p = dur > 0 ? Math.min(1, (now - t0) / dur) : 1;
          var reroll = now - last > 45;
          if (reroll) last = now;
          apply(Math.round(Math.max(0, (p - hold) / (1 - hold)) * total), reroll);
          if (p < 1) { id = requestAnimationFrame(step); return; }
          run.del(cancel);
          units.forEach(function (u) { u.node.data = u.chars.join(''); u.span.remove(); });
          res(true);
        };
        id = requestAnimationFrame(step);
      });
    }

    /* ---------- 效果標籤 ---------- */
    async _runFx(seg, run) {
      var self = this;
      var els = Array.from(seg.querySelectorAll(FX_SEL)).filter(function (e) { return e.closest('text-fx') === self; });
      var groups = [];
      els.forEach(function (el) {
        var s = (el.getAttribute('start') || 'after').toLowerCase();
        if (s === 'together' && groups.length) groups[groups.length - 1].push(el); else groups.push([el]);
      });
      for (var gi = 0; gi < groups.length; gi++) {
        await Promise.all(groups[gi].map(async function (el) {
          if (!(await sleep(num(el.getAttribute('delay'), 0), run))) return;
          switch (el.tagName) {
            case 'MARK-FX': await self._fxMark(el, seg, run); break;
            case 'ZOOM-FX': await self._fxZoom(el, seg, run); break;
            case 'SWAP-FX': await self._fxSwap(el, seg, run); break;
            case 'INSERT-FX': await self._fxInsert(el, seg, run); break;
            case 'SHAKE-FX': await self._fxShake(el, seg, run); break;
            case 'GLOW-FX': await self._fxGlow(el, seg, run); break;
            case 'DISSOLVE-FX': await self._fxDissolve(el, seg, run); break;
            default: await self._fxNote(el, seg, run);
          }
        }));
        if (run.dead) return;
      }
    }

    _sub(root, text, nth) {
      var cache = this._subs.get(root);
      if (!cache) { cache = new Map(); this._subs.set(root, cache); }
      var key = text + '\u0000' + nth;
      if (cache.has(key) && cache.get(key).isConnected) return cache.get(key);
      var found = this._findRange(root, text, nth);
      if (!found) return null;
      var range = found.range;
      var span = document.createElement('span');
      span.className = 'tfx-sub';
      span.appendChild(range.extractContents());
      range.insertNode(span);
      cache.set(key, span);
      return span;
    }

    /* 在 root 的可見文字裡找第 nth 個 text，回傳 Range 與前後文字 */
    _findRange(root, text, nth) {
      var nodes = [], full = '';
      var w = document.createTreeWalker(root, NodeFilter.SHOW_TEXT);
      while (w.nextNode()) {
        var tn = w.currentNode;
        if (tn.parentElement.closest('.tfx-fx, .tfx-ghost, .tfx-ins-mark, .tfx-caret')) continue;
        nodes.push({ node: tn, start: full.length });
        full += tn.data;
      }
      if (!nodes.length || !text) return null;
      var idx = -1, from = 0;
      for (var i = 0; i < nth; i++) {
        idx = full.indexOf(text, from);
        if (idx === -1) return null;
        from = idx + text.length;
      }
      var end = idx + text.length;
      var locate = function (pos, isEnd) {
        for (var j = 0; j < nodes.length; j++) {
          var n = nodes[j], L = n.node.data.length;
          if (pos < n.start + L || (isEnd && pos === n.start + L)) return { node: n.node, off: pos - n.start };
        }
        var last = nodes[nodes.length - 1];
        return { node: last.node, off: last.node.data.length };
      };
      var a = locate(idx, false), b = locate(end, true);
      var range = document.createRange();
      range.setStart(a.node, a.off);
      range.setEnd(b.node, b.off);
      return { range: range, full: full, start: idx, end: end };
    }

    _targets(el, seg) {
      if (!el.classList.contains('tfx-fx')) return [el];
      var sel = el.getAttribute('target'), list = [seg];
      if (sel) {
        try {
          list = Array.from(seg.querySelectorAll(sel));
          if (!list.length) list = Array.from(this.querySelectorAll(sel));
          if (!list.length) list = Array.from(document.querySelectorAll(sel));
        } catch (e) { return []; }
      }
      var text = el.getAttribute('text');
      if (text != null && text !== '') {
        var nth = parseInt(el.getAttribute('nth'), 10) || 1, self = this;
        return list.map(function (n) { return self._sub(n, text, nth); }).filter(Boolean);
      }
      return list;
    }

    /* 文字實際所在的行框（相對容器）：區塊元素量內文，圈選與底線才會貼著文字 */
    _lines(el) {
      var c = this.getBoundingClientRect();
      var rects = Array.from(el.getClientRects());
      if (getComputedStyle(el).display !== 'inline') {
        var rg = document.createRange();
        rg.selectNodeContents(el);
        var inner = Array.from(rg.getClientRects()).filter(function (r) { return r.width > 0.5 && r.height > 0.5; });
        if (inner.length) {
          var merged = [];
          inner.forEach(function (r) {
            var m = merged.find(function (q) { return Math.abs(q.top - r.top) < r.height * 0.5; });
            if (m) { m.left = Math.min(m.left, r.left); m.right = Math.max(m.right, r.right); m.top = Math.min(m.top, r.top); m.bottom = Math.max(m.bottom, r.bottom); }
            else merged.push({ left: r.left, right: r.right, top: r.top, bottom: r.bottom });
          });
          rects = merged.map(function (m) { return { left: m.left, top: m.top, width: m.right - m.left, height: m.bottom - m.top }; });
        }
      }
      return rects.filter(function (r) { return r.width > 0.5; })
        .map(function (r) { return { x: r.left - c.left, y: r.top - c.top, w: r.width, h: r.height }; });
    }

    _rel(el) {
      var ls = this._lines(el);
      if (ls.length) {
        var x1 = Math.min.apply(null, ls.map(function (r) { return r.x; })), y1 = Math.min.apply(null, ls.map(function (r) { return r.y; }));
        var x2 = Math.max.apply(null, ls.map(function (r) { return r.x + r.w; })), y2 = Math.max.apply(null, ls.map(function (r) { return r.y + r.h; }));
        return { x: x1, y: y1, w: x2 - x1, h: y2 - y1 };
      }
      var c = this.getBoundingClientRect(), r = el.getBoundingClientRect();
      return { x: r.left - c.left, y: r.top - c.top, w: r.width, h: r.height };
    }

    _register(seg, item) {
      item.seg = seg;
      this._live.push(item);
      return item;
    }

    _stay(run, el, item, def) {
      var self = this;
      var stay = el.getAttribute('stay') || 'forever';
      if (stay === 'forever') return;
      sleep(num(stay, 2000), run).then(function (ok) {
        if (ok && !run.dead) item.remove(num(el.getAttribute('fade-out'), def));
      });
    }

    async _fxMark(el, seg, run) {
      var self = this;
      var kind = (el.getAttribute('kind') || 'highlight').toLowerCase();
      var targets = this._targets(el, seg);
      if (!targets.length) return;
      var speed = num(el.getAttribute('speed'), kind === 'color' ? 300 : 600);

      if (kind === 'color') {
        var cc = color(el.getAttribute('color')) || '#51DBCF';
        var olds = targets.map(function (t) { return t.style.color; });
        targets.forEach(function (t) { t.style.transition = run.instant ? '' : 'color ' + speed + 'ms'; t.style.color = cc; });
        var restore = function () { targets.forEach(function (t, i) { t.style.color = olds[i]; }); };
        this._undo.push(restore);
        var item0 = this._register(seg, { remove: async function () { restore(); } });
        await sleep(speed, run);
        this._stay(run, el, item0, 0);
        return;
      }

      var col = color(el.getAttribute('color')) || '#E3D322';
      var thick = num(el.getAttribute('thickness'), 3);
      var rough = Math.min(1, Math.max(0, num(el.getAttribute('rough'), 0.5)));
      var pad = num(el.getAttribute('padding'), 4);
      var lineStyle = (el.getAttribute('line-style') || 'solid').toLowerCase();

      await Promise.all(targets.map(async function (t, ti) {
        var seed = seedOf(el.getAttribute('seed'), kind + '|' + (el.getAttribute('target') || '') + '|' + (el.getAttribute('text') || '') + '|' + ti);
        var item;
        if (kind === 'highlight') {
          var txtCol = color(el.getAttribute('text-color')) || '#0C0D0C';
          var oldColor = t.style.color;
          var nodes = [];
          var place = function (build) {
            var rnd = makeRng(seed);
            var lines = self._lines(t);
            if (build) lines.forEach(function () { var d = document.createElement('div'); d.className = 'tfx-hl'; self._under.appendChild(d); nodes.push(d); });
            lines.forEach(function (r, i) {
              var d = nodes[i];
              if (!d) return;
              var extraY = r.h * 0.08;
              d.style.left = (r.x - pad) + 'px';
              d.style.top = (r.y - extraY) + 'px';
              d.style.width = (r.w + pad * 2) + 'px';
              d.style.height = (r.h + extraY * 2) + 'px';
              d.style.background = col;
              d.style.clipPath = rough > 0 ? jaggedPolygon(rough, rnd) : 'none';
              d.style.borderRadius = rough > 0 ? '0' : '3px';
            });
          };
          place(true);
          t.style.transition = run.instant ? '' : 'color .2s';
          t.style.color = txtCol;
          var restoreC = function () { t.style.color = oldColor; };
          self._undo.push(restoreC);
          item = self._register(seg, {
            nodes: nodes, place: function () { place(false); },
            remove: async function (msec) {
              await Promise.all(nodes.map(function (nd) { return animate(nd, [{ opacity: 1 }, { opacity: 0 }], msec, new Run(false), { keep: true }); }));
              nodes.forEach(function (nd) { nd.remove(); });
              restoreC();
            }
          });
          var total = nodes.reduce(function (s, nd) { return s + nd.offsetWidth; }, 0) || 1;
          for (var i = 0; i < nodes.length; i++) {
            var ok = await animate(nodes[i], [{ transform: 'scaleX(0)' }, { transform: 'scaleX(1)' }], speed * nodes[i].offsetWidth / total, run, { easing: 'ease-in-out' });
            if (!ok) return;
          }
          self._stay(run, el, item, 300);
          return;
        }

        var svg = document.createElementNS('http://www.w3.org/2000/svg', 'svg');
        self._over.appendChild(svg);
        var geom = function () {
          var rnd = makeRng(seed);
          var lines = self._lines(t);
          if (!lines.length) return [];
          var u = lines.reduce(function (a, r) { return { x1: Math.min(a.x1, r.x), y1: Math.min(a.y1, r.y), x2: Math.max(a.x2, r.x + r.w), y2: Math.max(a.y2, r.y + r.h) }; },
            { x1: Infinity, y1: Infinity, x2: -Infinity, y2: -Infinity });
          var ds = [];
          if (kind === 'underline') lines.forEach(function (r) { var y = r.y + r.h * 0.92 + pad * 0.5; ds.push(roughLine(r.x - pad * 0.5, y, r.x + r.w + pad * 0.5, y, rough, rnd)); });
          else if (kind === 'strike') lines.forEach(function (r) { var y = r.y + r.h * 0.55; ds.push(roughLine(r.x - pad * 0.5, y, r.x + r.w + pad * 0.5, y, rough, rnd)); });
          else if (kind === 'circle') {
            ds.push(roughEllipse((u.x1 + u.x2) / 2, (u.y1 + u.y2) / 2, (u.x2 - u.x1) / 2 + pad * 2.5, (u.y2 - u.y1) / 2 + pad * 1.5, rough, rnd));
          } else if (kind === 'double') {
            lines.forEach(function (r) { var y = r.y + r.h * 0.9 + pad * 0.5, x1 = r.x - pad * 0.5, x2 = r.x + r.w + pad * 0.5; ds.push(roughLine(x1, y, x2, y, rough, rnd), roughLine(x1, y + thick * 2.4, x2, y + thick * 2.4, rough, rnd)); });
          } else if (kind === 'wavy') {
            var A = Math.max(1.5, thick * 0.8);
            lines.forEach(function (r) { var y = r.y + r.h * 0.92 + pad * 0.5, k = Math.max(2, Math.ceil((r.w + pad) / 6)); ds.push('M' + (r.x - pad * 0.5).toFixed(1) + ' ' + y.toFixed(1) + ' q3 ' + (-A) + ' 6 0' + ' t6 0'.repeat(k - 1)); });
          } else if (kind === 'cross') {
            var cx1 = u.x1 - pad, cy1 = u.y1 - pad * 0.5, cx2 = u.x2 + pad, cy2 = u.y2 + pad * 0.5;
            ds.push(roughLine(cx1, cy1, cx2, cy2, rough, rnd), roughLine(cx1, cy2, cx2, cy1, rough, rnd));
          } else if (kind === 'arrow') {
            var dir = (el.getAttribute('direction') || 'left').toLowerCase(), L = num(el.getAttribute('arrow-length'), 48), hd = Math.max(8, thick * 3.2);
            var mx = (u.x1 + u.x2) / 2, my = (u.y1 + u.y2) / 2, gap = pad + 6;
            var V = { left: [1, 0], right: [-1, 0], top: [0, 1], bottom: [0, -1] }[dir] || [1, 0];
            var ex = V[0] === 1 ? u.x1 - gap : V[0] === -1 ? u.x2 + gap : mx, ey = V[1] === 1 ? u.y1 - gap : V[1] === -1 ? u.y2 + gap : my;
            var sx = ex - V[0] * L, sy = ey - V[1] * L, px = -V[1], py = V[0];
            ds.push(roughLine(sx, sy, ex, ey, rough * 0.6, rnd),
              'M' + (ex - V[0] * hd + px * hd * 0.55).toFixed(1) + ' ' + (ey - V[1] * hd + py * hd * 0.55).toFixed(1) + ' L' + ex.toFixed(1) + ' ' + ey.toFixed(1) + ' L' + (ex - V[0] * hd - px * hd * 0.55).toFixed(1) + ' ' + (ey - V[1] * hd - py * hd * 0.55).toFixed(1));
          } else if (kind === 'box') {
            var bx1 = u.x1 - pad, by1 = u.y1 - pad * 0.5, bx2 = u.x2 + pad, by2 = u.y2 + pad * 0.5;
            ds.push(roughLine(bx1, by1, bx2, by1, rough, rnd), roughLine(bx2, by1, bx2, by2, rough, rnd), roughLine(bx2, by2, bx1, by2, rough, rnd), roughLine(bx1, by2, bx1, by1, rough, rnd));
          } else if (kind === 'bracket') {
            var bw = Math.min(12, (u.y2 - u.y1) * 0.25), x1 = u.x1 - pad, x2 = u.x2 + pad, y1 = u.y1 - pad * 0.5, y2 = u.y2 + pad * 0.5;
            ds.push(roughLine(x1 + bw, y1, x1, y1, rough, rnd) + roughLine(x1, y1, x1, y2, rough, rnd).replace(/^M/, 'L') + roughLine(x1, y2, x1 + bw, y2, rough, rnd).replace(/^M/, 'L'));
            ds.push(roughLine(x2 - bw, y1, x2, y1, rough, rnd) + roughLine(x2, y1, x2, y2, rough, rnd).replace(/^M/, 'L') + roughLine(x2, y2, x2 - bw, y2, rough, rnd).replace(/^M/, 'L'));
          }
          return ds;
        };
        var paths = [];
        var draw = function (build) {
          var ds = geom();
          if (build) ds.forEach(function () {
            var p = document.createElementNS('http://www.w3.org/2000/svg', 'path');
            p.setAttribute('fill', 'none'); p.setAttribute('stroke', col); p.setAttribute('stroke-width', thick);
            p.setAttribute('stroke-linecap', 'round'); p.setAttribute('stroke-linejoin', 'round');
            svg.appendChild(p); paths.push(p);
          });
          ds.forEach(function (d, i) { if (paths[i]) paths[i].setAttribute('d', d); });
        };
        draw(true);
        item = self._register(seg, {
          nodes: [svg], place: function () { draw(false); },
          remove: async function (msec) { await animate(svg, [{ opacity: 1 }, { opacity: 0 }], msec, new Run(false), { keep: true }); svg.remove(); }
        });
        var lens = paths.map(function (p) { return p.getTotalLength(); });
        var tot = lens.reduce(function (a, b) { return a + b; }, 0) || 1;
        paths.forEach(function (p, i) { p.style.strokeDasharray = lens[i]; p.style.strokeDashoffset = lens[i]; });
        for (var k = 0; k < paths.length; k++) {
          var done = await animate(paths[k], [{ strokeDashoffset: lens[k] }, { strokeDashoffset: 0 }], speed * lens[k] / tot, run, { easing: 'ease-in-out' });
          if (!done) return;
          /* line-style：畫完後換成對應的線型 */
          paths[k].style.strokeDasharray = lineStyle === 'dashed' ? '10 7' : lineStyle === 'dotted' ? '0.1 ' + (thick * 2.6).toFixed(1) : 'none';
          paths[k].style.strokeDashoffset = '0';
        }
        self._stay(run, el, item, 300);
      }));
    }

    /* zoom-fx：放大一下再恢復。用 transform 放大，不推擠旁邊的文字；inline 目標放大期間暫時變成 inline-block */
    async _fxZoom(el, seg, run) {
      var self = this;
      var targets = this._targets(el, seg);
      if (!targets.length) return;
      var scale = num(el.getAttribute('scale'), 1.15);
      var speed = num(el.getAttribute('speed'), 300);
      var stay = num(el.getAttribute('stay'), 600);
      await Promise.all(targets.map(async function (t) {
        var oldDisplay = t.style.display, oldOrigin = t.style.transformOrigin;
        var inline = getComputedStyle(t).display === 'inline';
        var undo = function () { t.style.display = oldDisplay; t.style.transformOrigin = oldOrigin; };
        self._undo.push(undo);
        if (inline) t.style.display = 'inline-block';
        self._origin(t);
        var total = speed * 2 + stay;
        var big = 'scale(' + scale + ')';
        await animate(t, [
          { transform: 'none', easing: 'ease-out' },
          { transform: big, offset: speed / total },
          { transform: big, offset: (speed + stay) / total, easing: 'ease-in-out' },
          { transform: 'none' }
        ], total, run, { easing: 'linear' });
        undo();
      }));
    }

    /* inline 目標在動畫期間暫時變成 inline-block，回傳還原函式 */
    _boxify(t) {
      var old = t.style.display;
      if (getComputedStyle(t).display === 'inline') t.style.display = 'inline-block';
      return function () { t.style.display = old; };
    }

    /* swap-fx：把文字換成 to。目標是整個段落時不處理，避免把段落裡的效果標籤一起換掉 */
    async _fxSwap(el, seg, run) {
      var self = this;
      var targets = this._targets(el, seg).filter(function (t) { return t !== seg; });
      if (!targets.length) return;
      var mode = (el.getAttribute('mode') || 'flip').toLowerCase();
      var ca = el.getAttribute('color');
      var col = ca == null ? '#71CD76' : (/^(inherit|none)$/i.test(ca) ? '' : color(ca));
      var o = {
        mode: mode,
        speed: num(el.getAttribute('speed'), mode === 'roll' ? 500 : 450),
        typeSpeed: num(el.getAttribute('type-speed'), 70)
      };
      var toHTML = esc(el.getAttribute('to') || '');
      await Promise.all(targets.map(async function (t) {
        var oldHTML = t.innerHTML, oldColor = t.style.color;
        var STY = ['display', 'position', 'clipPath', 'width', 'whiteSpace', 'verticalAlign', 'transformOrigin'];
        var oldSty = STY.map(function (k) { return t.style[k]; });
        t.setAttribute('data-tfx-old', oldHTML);
        /* 同步還原：reset() 回傳時 DOM 就已經是原本的樣子 */
        var restore = function () {
          t.getAnimations().forEach(function (a) { a.cancel(); });
          if (t.hasAttribute('data-tfx-old')) { t.innerHTML = t.getAttribute('data-tfx-old'); t.removeAttribute('data-tfx-old'); }
          t.style.color = oldColor;
          STY.forEach(function (k, i) { t.style[k] = oldSty[i]; });
        };
        self._undo.push(restore);
        var ok = await self._swapAnim(t, toHTML, col || oldColor, o, run);
        if (!ok) return;
        var item = self._register(seg, {
          remove: async function () {
            await self._swapAnim(t, oldHTML, oldColor, o, new Run(false));
            restore();
          }
        });
        self._stay(run, el, item, 0);
      }));
    }

    _swapAnim(t, toHTML, toColor, o, run) {
      var self = this;
      if (run.instant) { t.innerHTML = toHTML; t.style.color = toColor; return Promise.resolve(true); }
      if (o.mode === 'retype') return this._retype(t, toHTML, toColor, o, run);
      var keep = { display: t.style.display, position: t.style.position, clipPath: t.style.clipPath, width: t.style.width, whiteSpace: t.style.whiteSpace, verticalAlign: t.style.verticalAlign, transformOrigin: t.style.transformOrigin };
      var back = function () { Object.keys(keep).forEach(function (k) { t.style[k] = keep[k]; }); };
      if (o.mode === 'roll') {
        var w0 = t.getBoundingClientRect().width;
        t.style.display = 'inline-block';
        t.style.position = 'relative';
        t.style.whiteSpace = 'nowrap';
        t.style.verticalAlign = 'bottom';
        t.style.clipPath = 'inset(0 -3px)';
        var fromHTML = t.innerHTML;
        t.innerHTML = '<span class="tfx-sw-o">' + fromHTML + '</span><span class="tfx-sw-new">' + toHTML + '</span>';
        var a = t.firstChild, b = t.lastChild;
        b.style.color = toColor;
        var w1 = b.getBoundingClientRect().width;
        return Promise.all([
          animate(t, [{ width: w0 + 'px' }, { width: w1 + 'px' }], o.speed, run, { easing: 'ease-in-out' }),
          animate(a, [{ transform: 'none', opacity: 1 }, { transform: 'translateY(-100%)', opacity: 0 }], o.speed, run, { easing: 'ease-in' }),
          animate(b, [{ transform: 'translateY(100%)', opacity: 0 }, { transform: 'none', opacity: 1 }], o.speed, run, { easing: 'ease-out' })
        ]).then(function (r) {
          if (run.dead) return false;
          back();
          t.innerHTML = toHTML;
          t.style.color = toColor;
          return r.every(Boolean);
        });
      }
      /* flip：翻到一半換字 */
      var unbox = this._boxify(t);
      t.style.transformOrigin = '50% 55%';
      return animate(t, [{ transform: 'perspective(400px) rotateX(0deg)' }, { transform: 'perspective(400px) rotateX(90deg)' }], o.speed / 2, run, { easing: 'ease-in', fill: 'forwards', keep: true })
        .then(function (ok) {
          t.getAnimations().forEach(function (x) { x.cancel(); });
          if (!ok) { unbox(); back(); return false; }
          t.innerHTML = toHTML;
          t.style.color = toColor;
          return animate(t, [{ transform: 'perspective(400px) rotateX(-90deg)' }, { transform: 'perspective(400px) rotateX(0deg)' }], o.speed / 2, run, { easing: 'ease-out' });
        })
        .then(function (ok) { unbox(); back(); return ok; });
    }

    /* retype：倒退鍵刪掉舊字，再打出新字 */
    _retype(t, toHTML, toColor, o, run) {
      var self = this;
      return new Promise(function (res) {
        var from = split(t.textContent), tmp = document.createElement('span');
        tmp.innerHTML = toHTML;
        var to = split(tmp.textContent);
        var del = o.typeSpeed * 0.6, gap = 160;
        var t1 = from.length * del, t2 = t1 + gap, t3 = t2 + to.length * o.typeSpeed;
        var tn = document.createTextNode(from.join(''));
        t.textContent = '';
        t.appendChild(tn);
        var caret = null;
        if (self._cursor !== 'off') { caret = document.createElement('i'); caret.className = 'tfx-caret'; t.appendChild(caret); }
        var t0 = performance.now(), id = 0, typed = false;
        var cancel = function () { cancelAnimationFrame(id); if (caret) caret.remove(); res(false); };
        run.add(cancel);
        var step = function (now) {
          var e = now - t0;
          if (e < t1) tn.data = from.slice(0, from.length - Math.floor(e / del)).join('');
          else if (e < t2) tn.data = '';
          else {
            if (!typed) { typed = true; t.style.color = toColor; }
            tn.data = to.slice(0, Math.min(to.length, Math.floor((e - t2) / o.typeSpeed) + 1)).join('');
          }
          if (e < t3) { id = requestAnimationFrame(step); return; }
          run.del(cancel);
          t.innerHTML = toHTML;
          t.style.color = toColor;
          res(true);
        };
        id = requestAnimationFrame(step);
      });
    }

    /* insert-fx：在 before 或 after 指定的文字旁插入內容，下方出現 ^ */
    async _fxInsert(el, seg, run) {
      var b = el.getAttribute('before'), a = el.getAttribute('after');
      var isBefore = b != null && b !== '';
      var anchor = isBefore ? b : a;
      if (!anchor) return;
      var found = this._findRange(seg, anchor, parseInt(el.getAttribute('nth'), 10) || 1);
      if (!found) return;
      var txt = el.textContent.trim();
      if (!txt) return;
      var pos = isBefore ? found.start : found.end;
      var prev = found.full.charAt(pos - 1), next = found.full.charAt(pos);
      var lead = '', trail = '';
      if ((el.getAttribute('space') || '').toLowerCase() !== 'none' && !CJK.test(txt)) {
        if (prev && !/\s/.test(prev) && !CJK.test(prev) && !NO_SPACE_AFTER.test(prev)) lead = ' ';
        if (next && !/\s/.test(next) && !CJK.test(next) && !NO_SPACE_BEFORE.test(next)) trail = ' ';
      }
      var rg = found.range;
      rg.collapse(isBefore);

      var box = document.createElement('span');
      box.className = 'tfx-ins';
      var inner = document.createElement('span');
      inner.className = 'tfx-ins-in';
      inner.textContent = lead + txt + trail;
      inner.style.color = color(el.getAttribute('color')) || '#71CD76';
      box.appendChild(inner);
      var mark = null;
      if ((el.getAttribute('mark') || '').toLowerCase() !== 'off') {
        mark = document.createElement('i');
        mark.className = 'tfx-ins-mark';
        mark.textContent = '^';
        mark.style.color = color(el.getAttribute('mark-color')) || '#EF6661';
        box.appendChild(mark);
      }
      rg.insertNode(box);
      this._undo.push(function () { box.remove(); });

      var speed = num(el.getAttribute('speed'), 500);
      var W = inner.getBoundingClientRect().width;
      var grow = [
        { width: '0px', opacity: 0, transform: 'translateY(-0.7em)' },
        { width: W + 'px', opacity: 0, transform: 'translateY(-0.7em)', offset: 0.45 },
        { width: W + 'px', opacity: 1, transform: 'none' }
      ];
      var markIn = [
        { opacity: 0, transform: 'translate(-50%,10%) scale(.3)' },
        { opacity: 1, transform: 'translate(-50%,-45%) scale(1)' }
      ];
      var markDur = mark ? 260 : 0;
      var jobs = [animate(inner, grow, speed, run, { delay: markDur, easing: 'ease-out' })];
      if (mark) jobs.push(animate(mark, markIn, markDur, run, { easing: 'cubic-bezier(.2,.8,.3,1.4)' }));
      var ok = (await Promise.all(jobs)).every(Boolean);
      if (!ok) return;
      var item = this._register(this._segOf(box), {
        nodes: [],
        remove: async function () {
          var r = new Run(false);
          await animate(inner, grow.slice().reverse().map(function (k) { var c = Object.assign({}, k); if (c.offset != null) c.offset = 1 - c.offset; return c; }), speed, r, { fill: 'forwards', keep: true, easing: 'ease-in' });
          box.remove();
        }
      });
      this._stay(run, el, item, 0);
    }

    _segOf(node) {
      return this._segs.find(function (s) { return s.contains(node); }) || null;
    }

    /* shake-fx：左右抖動，幅度逐漸變小 */
    async _fxShake(el, seg, run) {
      var self = this;
      var targets = this._targets(el, seg);
      if (!targets.length) return;
      var d = num(el.getAttribute('distance'), 5);
      var times = Math.max(1, Math.round(num(el.getAttribute('times'), 3)));
      var speed = num(el.getAttribute('speed'), 500);
      var col = color(el.getAttribute('color'));
      var keepColor = el.hasAttribute('keep-color');
      var kf = [{ transform: 'none' }];
      for (var i = 0; i < times; i++) {
        var amp = d * (1 - i / (times + 1));
        kf.push({ transform: 'translateX(' + (-amp).toFixed(1) + 'px)' }, { transform: 'translateX(' + amp.toFixed(1) + 'px)' });
      }
      kf.push({ transform: 'none' });
      await Promise.all(targets.map(async function (t) {
        var oldColor = t.style.color, oldTr = t.style.transition;
        var unbox = self._boxify(t);
        var undo = function () { unbox(); t.style.color = oldColor; t.style.transition = oldTr; };
        self._undo.push(undo);
        if (col) { t.style.transition = run.instant ? '' : 'color .15s'; t.style.color = col; }
        await animate(t, kf, speed, run, { easing: 'ease-in-out' });
        unbox();
        if (!keepColor) t.style.color = oldColor;
      }));
    }

    /* glow-fx：實色 text-shadow 加模糊做出光暈，不使用透明色 */
    async _fxGlow(el, seg, run) {
      var self = this;
      var targets = this._targets(el, seg);
      if (!targets.length) return;
      var col = color(el.getAttribute('color')) || '#51DBCF';
      var size = num(el.getAttribute('size'), 10);
      var tAttr = (el.getAttribute('times') || '2').toLowerCase();
      var infinite = tAttr === 'infinite';
      var times = infinite ? Infinity : Math.max(1, num(tAttr, 2));
      var speed = num(el.getAttribute('speed'), 900);
      var textCol = color(el.getAttribute('text-color'));
      var off = '0 0 0px ' + col + ', 0 0 0px ' + col;
      var on = '0 0 ' + size + 'px ' + col + ', 0 0 ' + (size * 2) + 'px ' + col;
      var kf = [{ textShadow: off }, { textShadow: on, offset: 0.5 }, { textShadow: off }];
      await Promise.all(targets.map(async function (t) {
        var oldColor = t.style.color, oldTr = t.style.transition;
        var undo = function () { t.getAnimations().forEach(function (a) { if (a.id === 'tfx-glow') a.cancel(); }); t.style.color = oldColor; t.style.transition = oldTr; };
        self._undo.push(undo);
        if (textCol) { t.style.transition = run.instant ? '' : 'color .3s'; t.style.color = textCol; }
        if (run.instant && !infinite) { undo(); return; }
        if (infinite) {
          var a = t.animate(kf, { duration: speed, iterations: Infinity, easing: 'ease-in-out' });
          a.id = 'tfx-glow';
          var item = self._register(seg, { remove: async function () { undo(); } });
          self._stay(run, el, item, 0);
          return;
        }
        await animate(t, kf, speed, run, { iterations: times, easing: 'ease-in-out' });
        if (!el.hasAttribute('keep-color')) { t.style.color = oldColor; }
      }));
    }

    /* dissolve-fx：逐字溶解成碎片，停留後聚合，最後恢復原本的文字結構 */
    async _fxDissolve(el, seg, run) {
      var self = this;
      var targets = this._targets(el, seg);
      if (!targets.length || run.instant) return;
      var speed = num(el.getAttribute('speed'), 900);
      var stay = num(el.getAttribute('stay'), 500);
      var spread = num(el.getAttribute('spread'), 1);
      var col = color(el.getAttribute('color'));
      await Promise.all(targets.map(async function (t, ti) {
        var units = self._splitUnits(t, 'char');
        if (!units.length) return;
        self._undo.push(function () { self._unsplit(t); });
        var rnd = makeRng(seedOf(el.getAttribute('seed'), t.textContent + '|' + ti));
        var d = speed * 0.6;
        var plan = units.map(function (u) {
          var kf = unitFrames('dissolve', rnd, spread);
          if (col) { kf[0].color = col; kf[1].color = getComputedStyle(u).color; }
          return { u: u, kf: kf, delay: rnd() * (speed - d), back: rnd() * (speed - d) };
        });
        var ok = (await Promise.all(plan.map(function (p) {
          return animate(p.u, reverseFrames(p.kf), d, run, { delay: p.delay, fill: 'forwards', keep: true, easing: 'ease-in' });
        }))).every(Boolean);
        if (!ok || !(await sleep(stay, run))) return;
        /* 先取消散開的狀態，同一個時間點建立聚合動畫（fill backwards 接手），畫面不會閃 */
        units.forEach(function (u) { u.getAnimations().forEach(function (a) { a.cancel(); }); });
        ok = (await Promise.all(plan.map(function (p) {
          return animate(p.u, p.kf, d, run, { delay: p.back, fill: 'backwards', easing: 'ease-out' });
        }))).every(Boolean);
        if (ok) self._unsplit(t);
      }));
    }

    async _fxNote(el, seg, run) {
      var self = this;
      var t = this._targets(el, seg)[0];
      if (!t) return;
      var pos = (el.getAttribute('position') || 'auto').toLowerCase();
      var ox = num(el.getAttribute('offset-x'), 0), oy = num(el.getAttribute('offset-y'), 0);
      var variant = (el.getAttribute('variant') || 'bubble').toLowerCase(), sticky = variant === 'sticky';
      var fg = color(el.getAttribute('color')) || (sticky ? '#0C0D0C' : '#DBEDD8');
      var bg = color(el.getAttribute('bg-color')) || (sticky ? '#E3D322' : '#2D2D2D');
      var bc = color(el.getAttribute('border-color')) || (sticky ? bg : '#51DBCF');
      var speed = num(el.getAttribute('speed'), 300);
      var iconName = (el.getAttribute('icon') || '').trim().replace(/^bi\s+/, '').replace(/^bi-/, '');

      var note = document.createElement('div');
      note.className = 'tfx-note';
      note.innerHTML = (iconName ? '<i class="bi bi-' + iconName + '" style="color:' + (color(el.getAttribute('icon-color')) || (sticky ? fg : bc)) + ';margin:0 6px 0 0"></i>' : '') + el.innerHTML;
      note.style.color = fg;
      note.style.background = bg;
      note.style.borderColor = bc;
      if (variant === 'dashed') note.style.borderStyle = 'dashed';
      if (variant === 'plain' || sticky) note.style.borderWidth = '0';
      if (sticky) note.style.borderRadius = '2px';
      if (el.hasAttribute('radius')) note.style.borderRadius = len(el.getAttribute('radius'));
      if (el.hasAttribute('border-width')) note.style.borderWidth = len(el.getAttribute('border-width'));
      var rot = el.hasAttribute('rotate') ? num(el.getAttribute('rotate'), 0) : (sticky ? -2 : 0);
      if (rot) note.style.rotate = rot + 'deg';
      if (el.hasAttribute('shadow') && el.getAttribute('shadow') !== 'false') note.style.boxShadow = '4px 4px 0 ' + (color(el.getAttribute('shadow-color')) || '#86877F');
      if (el.hasAttribute('font-size')) note.style.fontSize = len(el.getAttribute('font-size'));
      note.style.maxWidth = len(el.getAttribute('max-width')) || '320px';
      var tip = document.createElement('div');
      tip.className = 'tfx-tip';
      tip.style.background = bg;
      tip.style.borderColor = bc;
      var wantTip = el.hasAttribute('pointer') ? el.getAttribute('pointer') !== 'false' : !(sticky || variant === 'plain');
      if (wantTip) note.appendChild(tip);
      note.style.visibility = 'hidden';
      this._over.appendChild(note);

      var side = pos;
      var place = function () {
        var r = self._rel(t);
        var cr = self.getBoundingClientRect(), vr = t.getBoundingClientRect();
        var w = note.offsetWidth, h = note.offsetHeight, gap = 12;
        if (pos === 'auto') side = vr.top - h - gap >= 0 ? 'top' : 'bottom';
        var x, y;
        if (side === 'top' || side === 'bottom') {
          var xmin = 4 - cr.left, xmax = Math.max(xmin, document.documentElement.clientWidth - cr.left - w - 4);
          x = Math.max(xmin, Math.min(xmax, r.x + r.w / 2 - w / 2));
          y = side === 'top' ? r.y - h - gap : r.y + r.h + gap;
        } else {
          y = r.y + r.h / 2 - h / 2;
          x = side === 'left' ? r.x - w - gap : r.x + r.w + gap;
        }
        x += ox; y += oy;
        note.style.left = x + 'px';
        note.style.top = y + 'px';
        tip.style.borderWidth = '0';
        tip.style.borderStyle = 'solid';
        tip.style.left = tip.style.top = tip.style.right = tip.style.bottom = '';
        if (side === 'top' || side === 'bottom') {
          tip.style.left = Math.max(10, Math.min(w - 20, r.x + r.w / 2 - x - 5)) + 'px';
          if (side === 'top') { tip.style.bottom = '-6px'; tip.style.borderRightWidth = tip.style.borderBottomWidth = '1px'; }
          else { tip.style.top = '-6px'; tip.style.borderLeftWidth = tip.style.borderTopWidth = '1px'; }
        } else {
          tip.style.top = (h / 2 - 5) + 'px';
          if (side === 'left') { tip.style.right = '-6px'; tip.style.borderRightWidth = tip.style.borderTopWidth = '1px'; }
          else { tip.style.left = '-6px'; tip.style.borderLeftWidth = tip.style.borderBottomWidth = '1px'; }
        }
      };
      place();
      note.style.visibility = '';
      var item = this._register(seg, {
        nodes: [note], place: place,
        remove: async function (msec) {
          await animate(note, [{ opacity: 1 }, { opacity: 0 }], msec, new Run(false), { keep: true });
          note.remove();
          var k = self._live.indexOf(item);
          if (k >= 0) self._live.splice(k, 1);
        }
      });
      var dy = side === 'bottom' ? '-6px' : '6px';
      await animate(note, [{ opacity: 0, transform: 'translateY(' + dy + ')' }, { opacity: 1, transform: 'none' }], speed, run);
      this._stay(run, el, item, 300);
    }

    _clearFx() {
      this._live.forEach(function (it) { (it.nodes || []).forEach(function (n) { n.remove(); }); });
      this._live = [];
      this._undo.forEach(function (f) { f(); });
      this._undo = [];
      if (this._under) this._under.textContent = '';
      if (this._over) this._over.textContent = '';
    }

    /* ---------- 狀態還原 ---------- */
    _mergeGhost(g) {
      var prev = g.previousSibling;
      if (prev && prev.nodeType === 3) prev.data += g.textContent;
      else g.before(document.createTextNode(g.textContent));
      g.remove();
    }

    _unwrap(span) {
      var p = span.parentNode;
      if (!p) return;
      while (span.firstChild) p.insertBefore(span.firstChild, span);
      span.remove();
    }

    /* 清掉播放留下的暫時結構：游標、打字與亂碼的殘餘、插入的字、替換過的字、拆開的單位 */
    _cleanDom(root) {
      var self = this;
      var q = function (sel) { return Array.from(root.querySelectorAll(sel)); };
      q('.tfx-caret').forEach(function (n) { n.remove(); });
      q('.tfx-ghost').forEach(function (g) { self._mergeGhost(g); });
      q('.tfx-scr').forEach(function (s) { s.replaceWith(document.createTextNode(s.dataset.rest || '')); });
      q('.tfx-ins').forEach(function (n) { n.remove(); });
      q('[data-tfx-old]').forEach(function (n) { n.innerHTML = n.getAttribute('data-tfx-old'); n.removeAttribute('data-tfx-old'); });
      q('.tfx-u, .tfx-w').forEach(function (s) { s.getAnimations().forEach(function (a) { a.cancel(); }); self._unwrap(s); });
      q('.tfx-sub').forEach(function (s) { self._unwrap(s); });
      q('[style=""]').forEach(function (n) { n.removeAttribute('style'); });
    }

    _normalize(seg) {
      this._cleanDom(seg);
      this._subs = new WeakMap();
      seg.getAnimations().forEach(function (a) { a.cancel(); });
      seg.style.transformOrigin = '';
      seg.normalize();
    }

    _setPending() {
      var self = this;
      this._segs.forEach(function (seg) {
        self._normalize(seg);
        seg.classList.remove('tfx-gone');
        seg.classList.add('tfx-pending');
      });
    }

    _scheduleLoop(run) {
      var self = this;
      if (!this.hasAttribute('loop')) return;
      var gap = ms(this.getAttribute('loop-delay'), 1800);
      var id = setTimeout(function () {
        if (run.dead) return;
        var a = self.animate([{ opacity: 1 }, { opacity: 0 }], { duration: 350, fill: 'forwards' });
        a.onfinish = function () {
          a.cancel();
          if (!run.dead && self.isConnected) self.play();
        };
      }, gap);
      run.add(function () { clearTimeout(id); });
    }

    _noMotion() {
      if ((this.getAttribute('motion') || '').toLowerCase() === 'always') return false;
      return !!(window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches);
    }

    _emit(name, detail) {
      this.dispatchEvent(new CustomEvent(name, { bubbles: true, detail: detail || {} }));
    }
  }

  customElements.define('text-fx', TextFx);
  window.TextFx = TextFx;
})();
