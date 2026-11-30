/**
 * ui-storyboard.js：分鏡控制台。用一份分鏡表集中寫好每一步要做的事，按一次「下一步」就同時指揮頁面上好幾個元件。
 *
 *   <ui-storyboard controls="always">
 *     <story-step label="開場" target="#title" do="play"></story-step>
 *     <story-step label="揭曉答案">
 *       <story-do target="#card-b" do="show" enter="pop"></story-do>
 *       <story-do target="#lines" do="next" delay="600"></story-do>
 *     </story-step>
 *   </ui-storyboard>
 *
 * link-when 處理「A 做完，B 自動接著做」的連鎖；分鏡控制台處理「你手動推進」的節奏。兩者可以並用。
 * 屬性命名沿用既有元件：target、do、call、call-arg、delay、enter、enter-speed、exit-speed、source、event、detail-match 同 link-when；
 * current 同 arrow-flow；loop 同 ui-guide；play-interval、play()、pause() 同 ui-steps；controls、controls-position 同 ui-play；
 * persist、hotkeys 同 ui-teaching-guide；label 同 ui-cards；stay 同 text-fx；按鍵寫法同 ui-teaching-guide、lens-read、ui-connect。
 *
 * <ui-storyboard> 屬性
 *   current            載入時直接執行到第幾步（0 是什麼都還沒做），預設 0
 *   loop               布林：最後一步之後再按下一步，回到開頭
 *   play-interval      設了就自動播放，每一步停留這麼多 ms；單一步驟可用 stay 覆寫
 *   back               退回一步的方式：replay（預設）、undo、none
 *   controls           控制列：none（預設）、hover（滑鼠移到畫面邊緣才出現）、always
 *   controls-position  bottom（預設）、top
 *   persist            布林：重新整理後停在原本那一步
 *   key-next           下一步，預設 ctrl+f20
 *   key-prev           上一步，預設 ctrl+f21
 *   key-reset          回到開頭，預設 ctrl+f22
 *   hotkeys            off：關閉所有快捷鍵
 *   按鍵寫法：單鍵（f20）、輔助鍵組合（ctrl+shift+f20）、非輔助鍵組合（ctrl+alt+y+f6），用 | 寫多組；off 停用
 *
 * <story-step> 屬性
 *   label              這一步的名稱，顯示在控制列上
 *   target、do 等      只有一個動作時直接寫在這裡；和 <story-do> 子元素不能同時使用
 *   stay               自動播放時，這一步停留多久（ms），覆寫 play-interval
 *   source、event      動作做完後，等 source 發出 event 就自動前進；event 預設 done（使用 link-when 的完成事件對照表）
 *   detail-match       搭配 source：事件內容符合條件才前進，格式同 link-when
 *   key                直接跳到這一步的按鍵
 *   scroll             布林：執行這一步時，把第一個 target 捲到畫面中央
 *
 * <story-do> 屬性（也可以直接寫在 <story-step> 上）
 *   target             要指揮的元素（CSS 選擇器），必填
 *   do                 play（預設）、next、reset、show、hide、scroll，或目標身上任何方法名稱
 *   call、call-arg     改為呼叫全域函式，目標當第一個參數，call-arg 當第二個參數（同 link-when）
 *   delay              這一步開始後等多久才執行（ms），預設 0
 *   enter、enter-speed do="show" 的進場效果：fade（預設）、slide-up、slide-down、zoom、pop、none；時間預設 500
 *   exit、exit-speed   do="hide" 的退場效果：none（預設，直接隱藏）、fade、collapse；時間預設 400
 *   undo               back="undo" 時退回要執行的動作；預設 show 對 hide、hide 對 show、next 對 prev、play 對 reset
 *   wait-done          布林：等同一步裡上一個動作的目標發出完成事件，才開始這個動作
 *
 * 方法：next()、prev()、goto(n)、reset()、play()、pause()
 * 事件：storyboard:step（detail：index、label、direction：next、prev 或 reset）、storyboard:end（detail：total）
 *
 * 違反下列任何一條，整個分鏡控制台不運作、控制列不顯示，主控台印出紅字錯誤：
 *   沒有 <story-step>、某一步沒有動作、step 上直接寫 target 又有 <story-do>、target 或 source 找不到或選擇器錯誤、
 *   do 是方法但目標沒有這個方法、do="feed"、call 找不到全域函式、列舉屬性的值不在清單裡、數字屬性不是數字、
 *   current 超過步驟數、back="replay" 時方法動作的目標沒有 reset()、back="undo" 時動作沒有反向動作、
 *   按鍵重複、某一步的第一個動作就寫了 wait-done、source 的元件沒有對應的完成事件。
 * 不使用 Shadow DOM。
 */
(() => {
  'use strict';
  /* ── 顯示與隱藏（UIWorld 元件共用同一段，各檔內容相同，修改時請一起改）──
     頁面上的區塊可用四種寫法隱藏：class="bp-hidden"、class="d-none"、hidden 屬性、style="display: none;"。
     uivShow：四種全部清掉；仍被其他樣式隱藏時，才補 display:block。
     uivHide：加上 bp-hidden；仍看得見時（例如 Bootstrap 的 d-flex、行內 display:flex，或頁面沒載入 bp-styles.css），才補行內 display:none !important。
     uivHidden：目前是否隱藏。uivSave、uivRestore：記下與還原顯示狀態，重播或退回時使用。 */
  function uivShow(el) {
    if (!el || !el.style) return;
    if (el.classList) { el.classList.remove('bp-hidden'); el.classList.remove('d-none'); }
    if (el.hasAttribute && el.hasAttribute('hidden')) el.removeAttribute('hidden');
    if (el.style.display === 'none') el.style.removeProperty('display');
    if (el.isConnected && getComputedStyle(el).display === 'none') el.style.display = 'block';
  }
  function uivHide(el) {
    if (!el || !el.style) return;
    if (el.classList) el.classList.add('bp-hidden');
    if (!el.isConnected || getComputedStyle(el).display !== 'none') el.style.setProperty('display', 'none', 'important');
  }
  function uivHidden(el) {
    if (!el || !el.style) return true;
    if (el.isConnected) return getComputedStyle(el).display === 'none';
    return el.hidden || el.style.display === 'none' ||
      !!(el.classList && (el.classList.contains('bp-hidden') || el.classList.contains('d-none')));
  }
  function uivSave(el) {
    return {
      hidden: el.hasAttribute('hidden'), display: el.style.display,
      bp: el.classList.contains('bp-hidden'), dn: el.classList.contains('d-none')
    };
  }
  function uivRestore(el, s) {
    if (!el || !s) return;
    if (s.hidden) el.setAttribute('hidden', ''); else el.removeAttribute('hidden');
    el.style.display = s.display;
    el.classList.toggle('bp-hidden', s.bp);
    el.classList.toggle('d-none', s.dn);
  }

  if (customElements.get('ui-storyboard')) return;

  /* ---------- 快捷鍵（與 ui-teaching-guide、lens-read、ui-connect 相同） ---------- */
  const MODS = { ctrl: 'ctrl', control: 'ctrl', shift: 'shift', alt: 'alt', option: 'alt', meta: 'meta', cmd: 'meta', command: 'meta', win: 'meta' };
  const ALIAS = { esc: 'escape', del: 'delete', space: ' ', spacebar: ' ', return: 'enter', left: 'arrowleft', right: 'arrowright', up: 'arrowup', down: 'arrowdown' };
  const parseKeys = spec => {
    const s = String(spec == null ? '' : spec).trim();
    if (!s || s.toLowerCase() === 'off') return [];
    return s.split('|').map(b => {
      const m = { ctrl: false, shift: false, alt: false, meta: false }, keys = [];
      b.trim().split('+').map(t => t.trim().toLowerCase()).filter(Boolean).forEach(t => { if (MODS[t]) m[MODS[t]] = true; else keys.push(ALIAS[t] || t); });
      return keys.length ? { m, keys } : null;
    }).filter(Boolean);
  };
  const keySig = b => ['ctrl', 'alt', 'shift', 'meta'].filter(m => b.m[m]).concat(b.keys.slice().sort()).join('+');
  const keyNames = e => {
    const n = [String(e.key || '').toLowerCase()], c = e.code || '';
    const x = /^Key([A-Z])$/.exec(c) || /^Digit(\d)$/.exec(c) || /^Numpad(\d)$/.exec(c);
    if (x) n.push(x[1].toLowerCase()); else if (/^F\d+$/.test(c)) n.push(c.toLowerCase());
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
  const showKeys = binds => {
    const b = binds[0];
    if (!b) return '';
    const cap = k => k === ' ' ? 'Space' : k.length === 1 ? k.toUpperCase() : k.charAt(0).toUpperCase() + k.slice(1);
    return ['ctrl', 'alt', 'shift', 'meta'].filter(m => b.m[m]).map(m => ({ ctrl: 'Ctrl', alt: 'Alt', shift: 'Shift', meta: 'Win' })[m]).concat(b.keys.map(cap)).join('+');
  };

  /* ---------- 完成事件對照表（與 link-when 相同） ---------- */
  const DONE_EVENTS = {
    'ui-play': 'play-end', 'ui-stream': 'ui-stream:done', 'ui-detail-ladder': 'ladder-end', 'bp-stepper': 'bps:complete',
    'arrow-flow': 'flow-complete', 'slider-show': 'finished', 'ui-layer-diff': 'layerend', 'dino-deck': 'dino:done',
    'ui-drag-ans': 'drag-ans:complete', 'ui-post': 'post-end', 'ui-screen': 'ui-screen:end', 'maze-quiz': 'maze-solved',
    'tetris-quiz': 'tetris-cleared', 'md-editor': 'md-submit', 'ui-check': 'ui-check-done', 'ui-fillin': 'fillin-submit',
    'ui-mask': 'mask-reveal', 'sentence-build': 'sb:complete', 'ui-steps': 'steps:end', 'chunk-demo': 'chunk-end',
    'ui-timeline': 'timeline-end', 'route-map': 'route-map:train-end', 'ui-shelf': 'ui-shelf:end',
    'ui-connect': 'ui-connect:end', 'ui-repeat': 'repeat:done', 'text-fx': 'text-fx:end', 'ui-storyboard': 'storyboard:end',
    'rect-weave': 'rect-weave:end', 'ui-subtitle': 'subtitle:finish', 'sub-group': 'subtitle:end'
  };
  const DONE_DETAIL = { 'route-map': { completed: 'true' } };
  const doneEventOf = el => {
    const tag = el.localName;
    if (tag === 'ui-blank') return el.getAttribute('mode') === 'cli' ? 'cli-end' : 'blank-submit';
    if (tag === 'maze-quiz') return el.hasAttribute('show-template') ? 'template-shown' : 'maze-solved';
    if (tag === 'tetris-quiz') return el.hasAttribute('show-template') ? 'template-shown' : 'tetris-cleared';
    return DONE_EVENTS[tag] || null;
  };

  /* ---------- 進場與退場（與 link-when 相同的關鍵影格） ---------- */
  const frames = effect => {
    switch (effect) {
      case 'slide-up': return [{ opacity: 0, transform: 'translateY(28px)' }, { opacity: 1, transform: 'none' }];
      case 'slide-down': return [{ opacity: 0, transform: 'translateY(-28px)' }, { opacity: 1, transform: 'none' }];
      case 'zoom': return [{ opacity: 0, transform: 'scale(.6)' }, { opacity: 1, transform: 'none' }];
      case 'pop': return [
        { opacity: 0, transform: 'scale(.3)', easing: 'cubic-bezier(.2,.8,.3,1)' },
        { opacity: 1, transform: 'scale(1.12)', offset: 0.55 },
        { opacity: 1, transform: 'none' }
      ];
      default: return [
        { opacity: 0, transform: 'translateY(10px)', filter: 'blur(6px)' },
        { opacity: 1, transform: 'none', filter: 'blur(0px)' }
      ];
    }
  };
  const animate = (el, kf, ms) => {
    if (!el.animate || ms <= 0) return Promise.resolve();
    const own = kf.some(k => k.easing);
    return el.animate(kf, { duration: ms, easing: own ? 'linear' : 'ease-out' }).finished.catch(() => {});
  };
  const wait = ms => new Promise(r => setTimeout(r, Math.max(0, ms)));
  const isHidden = el => uivHidden(el);

  /* 頁面上還沒展開完的 ui-repeat：等它們結束再找目標 */
  const waitRepeats = () => {
    const pending = [...document.querySelectorAll('ui-repeat')].filter(r => !r.hasAttribute('data-done') && !r.hasAttribute('data-error'));
    if (!pending.length) return Promise.resolve();
    return Promise.all(pending.map(r => new Promise(res => {
      r.addEventListener('repeat:done', () => res(), { once: true });
      r.addEventListener('repeat:error', () => res(), { once: true });
    })));
  };

  const ENTERS = ['fade', 'slide-up', 'slide-down', 'zoom', 'pop', 'none'];
  const EXITS = ['none', 'fade', 'collapse'];
  const BACKS = ['replay', 'undo', 'none'];
  const CONTROLS = ['none', 'hover', 'always'];
  const POSITIONS = ['bottom', 'top'];
  const BUILTIN = ['show', 'hide', 'scroll'];
  const INVERSE = { show: 'hide', hide: 'show', next: 'prev', play: 'reset' };
  const ACTION_ATTRS = ['target', 'do', 'call', 'call-arg', 'delay', 'enter', 'enter-speed', 'exit', 'exit-speed', 'undo', 'wait-done'];

  const STYLE = `
ui-storyboard,story-step,story-do{display:none;}
.usb-bar{position:fixed;left:50%;z-index:1085;display:flex;align-items:center;gap:10px;padding:8px 12px;background:#2D2D2D;color:#DBEDD8;
  border:1px solid #51DBCF;border-radius:10px;font-family:system-ui,"Noto Sans TC",sans-serif;font-size:0.9rem;line-height:1.5;
  transition:transform 288ms ease;max-width:calc(100vw - 38px);}
.usb-bar.usb-bottom{bottom:16px;transform:translateX(-50%);}
.usb-bar.usb-top{top:16px;transform:translateX(-50%);}
.usb-bar.usb-bottom.usb-away{transform:translate(-50%, calc(100% + 28px));}
.usb-bar.usb-top.usb-away{transform:translate(-50%, calc(-100% - 28px));}
.usb-bar button{background:#0C0D0C;color:#DBEDD8;border:1px solid #86877F;border-radius:6px;padding:3px 12px;font:inherit;cursor:pointer;line-height:1.5;}
.usb-bar button:hover:not(:disabled){border-color:#51DBCF;color:#51DBCF;}
.usb-bar button:disabled{color:#5F6059;border-color:#2D2D2D;cursor:default;}
.usb-bar .usb-count{color:#E3D322;font-variant-numeric:tabular-nums;min-width:56px;text-align:center;}
.usb-bar .usb-label{color:#C6C7BD;max-width:320px;white-space:nowrap;overflow:hidden;text-overflow:ellipsis;}
.usb-bar .usb-keys{color:#86877F;font-size:0.75rem;white-space:nowrap;}
`;
  const injectStyle = () => {
    if (document.querySelector('style[data-ui-storyboard]')) return;
    const s = document.createElement('style');
    s.setAttribute('data-ui-storyboard', '');
    s.textContent = STYLE;
    document.head.appendChild(s);
  };

  class UiStoryboard extends HTMLElement {
    connectedCallback() {
      if (this._started) return;
      this._started = true;
      injectStyle();
      this._cur = 0;
      this._run = 0;
      const go = () => waitRepeats().then(() => requestAnimationFrame(() => this._build()));
      if (document.readyState === 'complete') go();
      else window.addEventListener('load', go, { once: true });
    }

    disconnectedCallback() {
      if (this._bar) this._bar.remove();
      if (this._onKey) document.removeEventListener('keydown', this._onKey, true);
      if (this._onMove) document.removeEventListener('mousemove', this._onMove);
      this._stopAuto();
    }

    /* ---------- 讀取與檢查 ---------- */
    async _build() {
      const errs = [];
      const add = (el, msg) => errs.push({ el, msg });
      const a = n => this.getAttribute(n), has = n => this.hasAttribute(n);
      const isNum = v => /^\d*\.?\d+$/.test(String(v).trim());
      const enumOk = (el, name, v, list) => { if (v != null && !list.includes(String(v).trim().toLowerCase())) add(el, name + '="' + v + '" 不是可用的值（' + list.join('、') + '）'); };
      const q = (el, sel, what) => {
        if (!sel) return null;
        try { const n = document.querySelector(sel); if (!n) add(el, what + '="' + sel + '" 找不到元素'); return n; }
        catch (e) { add(el, what + '="' + sel + '" 不是正確的選擇器'); return null; }
      };

      const o = this._o = {
        back: (a('back') || 'replay').trim().toLowerCase(),
        controls: (a('controls') || 'none').trim().toLowerCase(),
        pos: (a('controls-position') || 'bottom').trim().toLowerCase(),
        loop: has('loop'), persist: has('persist'),
        interval: has('play-interval') ? parseFloat(a('play-interval')) : 0,
        hotkeys: (a('hotkeys') || '').trim().toLowerCase() !== 'off'
      };
      enumOk(this, 'back', a('back'), BACKS);
      enumOk(this, 'controls', a('controls'), CONTROLS);
      enumOk(this, 'controls-position', a('controls-position'), POSITIONS);
      if (has('play-interval') && !isNum(a('play-interval'))) add(this, 'play-interval="' + a('play-interval') + '" 不是數字');

      const stepEls = [...this.querySelectorAll(':scope > story-step')];
      if (!stepEls.length) add(this, '沒有任何 <story-step>');
      if (has('current') && !/^\d+$/.test(String(a('current')).trim())) add(this, 'current="' + a('current') + '" 不是 0 以上的整數');
      else if (has('current') && +a('current') > stepEls.length) add(this, 'current="' + a('current') + '" 超過步驟數（' + stepEls.length + '）');

      const readAction = (el, name) => {
        const g = n => el.getAttribute(n);
        const act = {
          el, name,
          sel: (g('target') || '').trim(),
          do: (g('do') || 'play').trim(),
          call: (g('call') || '').trim(), callArg: g('call-arg'),
          delay: el.hasAttribute('delay') ? parseFloat(g('delay')) : 0,
          enter: (g('enter') || 'fade').trim().toLowerCase(), enterSpeed: el.hasAttribute('enter-speed') ? parseFloat(g('enter-speed')) : 500,
          exit: (g('exit') || 'none').trim().toLowerCase(), exitSpeed: el.hasAttribute('exit-speed') ? parseFloat(g('exit-speed')) : 400,
          undo: el.hasAttribute('undo') ? String(g('undo')).trim() : '',
          waitDone: el.hasAttribute('wait-done')
        };
        if (!act.sel) add(el, name + '沒有 target');
        act.target = q(el, act.sel, name + '的 target');
        ['delay', 'enter-speed', 'exit-speed'].forEach(n => { if (el.hasAttribute(n) && !isNum(g(n))) add(el, name + '的 ' + n + '="' + g(n) + '" 不是數字'); });
        enumOk(el, name + '的 enter', g('enter'), ENTERS);
        enumOk(el, name + '的 exit', g('exit'), EXITS);
        if (act.do === 'feed') add(el, name + '的 do="feed" 分鏡控制台不支援，請用 link-when');
        if (act.call) {
          const fn = act.call.split('.').reduce((x, k) => (x == null ? x : x[k]), window);
          if (typeof fn !== 'function') add(el, name + '找不到全域函式 call="' + act.call + '"');
        }
        return act;
      };

      const keyOwners = new Map();
      const claimKeys = (binds, owner, el) => binds.forEach(b => {
        const sig = keySig(b);
        if (keyOwners.has(sig)) add(el, '按鍵「' + showKeys([b]) + '」同時用在「' + keyOwners.get(sig) + '」與「' + owner + '」');
        else keyOwners.set(sig, owner);
      });
      const kv = (n, d) => has(n) ? a(n) : d;
      this._keys = {
        next: o.hotkeys ? parseKeys(kv('key-next', 'ctrl+f20')) : [],
        prev: o.hotkeys ? parseKeys(kv('key-prev', 'ctrl+f21')) : [],
        reset: o.hotkeys ? parseKeys(kv('key-reset', 'ctrl+f22')) : []
      };
      claimKeys(this._keys.next, 'key-next', this);
      claimKeys(this._keys.prev, 'key-prev', this);
      claimKeys(this._keys.reset, 'key-reset', this);

      this._steps = stepEls.map((st, i) => {
        const sname = '第 ' + (i + 1) + ' 步';
        const kids = [...st.querySelectorAll(':scope > story-do')];
        const direct = ACTION_ATTRS.some(n => st.hasAttribute(n));
        if (direct && kids.length) add(st, sname + '直接寫了 ' + ACTION_ATTRS.filter(n => st.hasAttribute(n)).join('、') + '，又有 <story-do>，只能用一種寫法');
        const actions = kids.length ? kids.map((d, k) => readAction(d, sname + '第 ' + (k + 1) + ' 個動作')) : (direct ? [readAction(st, sname)] : []);
        if (!actions.length) add(st, sname + '沒有任何動作');
        if (actions[0] && actions[0].waitDone) add(actions[0].el, sname + '的第一個動作寫了 wait-done，前面沒有動作可以等');
        if (st.hasAttribute('stay') && !isNum(st.getAttribute('stay'))) add(st, sname + '的 stay="' + st.getAttribute('stay') + '" 不是數字');
        const step = {
          el: st, actions, label: st.getAttribute('label') || '',
          stay: st.hasAttribute('stay') ? parseFloat(st.getAttribute('stay')) : 0,
          scroll: st.hasAttribute('scroll'),
          source: null, event: '', conds: [], key: []
        };
        if (st.hasAttribute('source')) {
          step.source = q(st, (st.getAttribute('source') || '').trim(), sname + '的 source');
          let ev = (st.getAttribute('event') || 'done').trim();
          if (ev === 'done' && step.source) {
            ev = doneEventOf(step.source);
            if (!ev) add(st, sname + '的 source <' + step.source.localName + '> 沒有對應的完成事件，請在 event 寫出事件名稱');
            else if (DONE_DETAIL[step.source.localName]) Object.keys(DONE_DETAIL[step.source.localName]).forEach(k => step.conds.push([k, DONE_DETAIL[step.source.localName][k]]));
          }
          step.event = ev;
          (st.getAttribute('detail-match') || '').split(',').map(x => x.trim()).filter(Boolean).forEach(x => {
            const j = x.indexOf(':');
            if (j > 0) step.conds.push([x.slice(0, j).trim(), x.slice(j + 1).trim()]);
          });
        }
        if (st.hasAttribute('key')) {
          step.key = o.hotkeys ? parseKeys(st.getAttribute('key')) : [];
          claimKeys(step.key, sname + '的 key', st);
        }
          return step;
      });

      /* 方法類的動作：等目標元件定義好，再檢查方法存在 */
      const all = this._steps.flatMap(s => s.actions);
      await Promise.all(all.filter(x => x.target && x.target.localName.includes('-') && !customElements.get(x.target.localName))
        .map(x => Promise.race([customElements.whenDefined(x.target.localName), wait(3000)])));
      const hasFn = (el, n) => el && typeof el[n] === 'function';
      all.forEach(x => {
        if (!x.target || x.call) return;
        const m = x.do;
        if (!BUILTIN.includes(m) && m !== 'feed' && !hasFn(x.target, m)) add(x.el, x.name + '的目標 <' + x.target.localName + '> 沒有 ' + m + '() 方法');
        if (o.back === 'replay' && !BUILTIN.includes(m) && m !== 'feed' && hasFn(x.target, m) && !hasFn(x.target, 'reset')) {
          add(x.el, x.name + '的目標 <' + x.target.localName + '> 沒有 reset()，back="replay" 無法還原；請改用 back="undo" 並寫 undo，或 back="none"');
        }
        if (o.back === 'undo' && m !== 'scroll') {
          const inv = x.undo || INVERSE[m];
          if (!inv) add(x.el, x.name + '的 do="' + m + '" 沒有預設的反向動作，back="undo" 時要寫 undo');
          else if (!BUILTIN.includes(inv) && !hasFn(x.target, inv)) add(x.el, x.name + '的 undo="' + inv + '"，但目標 <' + x.target.localName + '> 沒有 ' + inv + '() 方法');
        }
      });

      if (errs.length) {
        errs.forEach(e => console.error('[ui-storyboard] 錯誤：' + e.msg + '。分鏡控制台不運作。', e.el));
        this.setAttribute('data-error', '');
        return;
      }

      /* 記下每個目標原本的顯示狀態，退回時還原；寫了 hidden 的目標補上 display:none（同 link-when） */
      this._snap = new Map();
      all.forEach(x => {
        const t = x.target;
        if (!t || this._snap.has(t)) return;
        if (t.hasAttribute('hidden')) t.style.display = 'none';
        this._snap.set(t, uivSave(t));
      });

      this._ready = true;
      this._buildBar();
      if (o.hotkeys) {
        trackHeld();
        this._onKey = e => {
          if (e.isComposing || e.repeat) return;
          const t = e.target;
          if (t && (t.isContentEditable || /^(INPUT|TEXTAREA|SELECT)$/.test(t.tagName))) return;
          let act = null;
          if (matchKeys(this._keys.next, e)) act = () => this.next();
          else if (matchKeys(this._keys.prev, e)) act = () => this.prev();
          else if (matchKeys(this._keys.reset, e)) act = () => this.reset();
          else {
            const i = this._steps.findIndex(s => s.key.length && matchKeys(s.key, e));
            if (i >= 0) act = () => this.goto(i + 1);
          }
          if (!act) return;
          e.preventDefault();
          act();
        };
        document.addEventListener('keydown', this._onKey, true);
      }
      this.setAttribute('data-ready', '');

      /* 起始位置：persist 的紀錄優先，其次 current */
      let start = has('current') ? +a('current') : 0;
      if (o.persist) {
        try { const v = parseInt(localStorage.getItem(this._storeKey()), 10); if (v >= 0 && v <= this._steps.length) start = v; } catch (e) { /* 略過 */ }
      }
      if (start > 0) await this._jumpForward(start);
      this._playing = o.interval > 0;
      this._paint();
      this._armAuto();
      (this._pending || []).splice(0).forEach(([n, arg]) => this[n](arg));
    }

    _storeKey() { return 'ui-storyboard:' + location.pathname + ':' + (this.id || ''); }

    /* ---------- 控制列 ---------- */
    _buildBar() {
      const o = this._o;
      if (o.controls === 'none') return;
      const bar = this._bar = document.createElement('div');
      bar.className = 'usb-bar usb-' + o.pos;
      const btn = (txt, title, fn) => { const b = document.createElement('button'); b.type = 'button'; b.textContent = txt; b.title = title; b.addEventListener('click', fn); bar.appendChild(b); return b; };
      this._bReset = btn('⏮', '回到開頭', () => this.reset());
      this._bPrev = btn('◀', '上一步', () => this.prev());
      this._count = document.createElement('span'); this._count.className = 'usb-count'; bar.appendChild(this._count);
      this._bNext = btn('▶', '下一步', () => this.next());
      if (o.interval > 0) this._bPlay = btn('⏸', '暫停自動播放', () => (this._playing ? this.pause() : this.play()));
      this._lab = document.createElement('span'); this._lab.className = 'usb-label'; bar.appendChild(this._lab);
      const k = [['下一步', this._keys.next], ['上一步', this._keys.prev], ['開頭', this._keys.reset]].map(([t, b]) => (showKeys(b) ? t + ' ' + showKeys(b) : '')).filter(Boolean).join('　');
      if (k) { const ks = document.createElement('span'); ks.className = 'usb-keys'; ks.textContent = k; bar.appendChild(ks); }
      document.body.appendChild(bar);
      if (o.controls === 'hover') {
        bar.classList.add('usb-away');
        let timer = 0;
        const near = y => (o.pos === 'bottom' ? window.innerHeight - y < 58 : y < 58);
        this._onMove = e => {
          if (near(e.clientY) || bar.matches(':hover')) { clearTimeout(timer); bar.classList.remove('usb-away'); }
          else { clearTimeout(timer); timer = setTimeout(() => { if (!bar.matches(':hover')) bar.classList.add('usb-away'); }, 1200); }
        };
        document.addEventListener('mousemove', this._onMove);
      }
    }

    _paint() {
      if (!this._bar) return;
      const n = this._steps.length, c = this._cur;
      this._count.textContent = c + ' / ' + n;
      this._lab.textContent = c > 0 ? (this._steps[c - 1].label || '第 ' + c + ' 步') : '尚未開始';
      this._bPrev.disabled = c === 0 || this._o.back === 'none';
      this._bNext.disabled = c >= n && !this._o.loop;
      this._bReset.disabled = c === 0;
      if (this._bPlay) { this._bPlay.textContent = this._playing ? '⏸' : '⏵'; this._bPlay.title = this._playing ? '暫停自動播放' : '自動播放'; }
    }

    /* ---------- 動作 ---------- */
    async _show(b, fx, ms) {
      if (!isHidden(b)) return;
      uivShow(b);
      if (fx !== 'none') await animate(b, frames(fx), ms);
    }

    async _hide(b, fx, ms) {
      if (isHidden(b)) return;
      if (fx === 'fade') await animate(b, [{ opacity: 1 }, { opacity: 0 }], ms);
      else if (fx === 'collapse') {
        const h = b.offsetHeight;
        b.style.overflow = 'hidden';
        await animate(b, [{ height: h + 'px', opacity: 1 }, { height: '0px', opacity: 0 }], ms);
        b.style.overflow = '';
      }
      uivHide(b);
    }

    async _do(act, name, instant) {
      const b = act.target;
      if (act.call) {
        await this._show(b, 'none', 0);
        const fn = act.call.split('.').reduce((x, k) => (x == null ? x : x[k]), window);
        const ctx = act.call.indexOf('.') === -1 ? window : act.call.split('.').slice(0, -1).reduce((x, k) => x[k], window);
        const t = act.callArg == null ? null : String(act.callArg).trim();
        let arg;
        if (t === 'true') arg = true; else if (t === 'false') arg = false;
        else if (t !== null && t !== '' && Number.isFinite(Number(t))) arg = Number(t);
        else if (t !== null && t !== '') arg = t;
        fn.call(ctx, b, arg);
        return;
      }
      /* ui-connect 的線畫在頁面上層，show、hide 呼叫它自己的方法（同 link-when） */
      if ((name === 'show' || name === 'hide') && b.localName === 'ui-connect') { b[name](); return; }
      if (name === 'show') return this._show(b, instant ? 'none' : act.enter, act.enterSpeed);
      if (name === 'hide') return this._hide(b, instant ? 'none' : act.exit, act.exitSpeed);
      if (name === 'scroll') { b.scrollIntoView({ behavior: instant ? 'auto' : 'smooth', block: 'center' }); return; }
      if (typeof b[name] === 'function') {
        b[name]();
        /* 快速重跑時，有 finish() 的元件（例如 text-fx）直接跳到播完 */
        if (instant && name === 'play' && typeof b.finish === 'function') b.finish();
      }
    }

    async _runStep(i, instant) {
      const st = this._steps[i], run = this._run;
      if (st.scroll && !instant && st.actions[0].target) st.actions[0].target.scrollIntoView({ behavior: 'smooth', block: 'center' });
      let prevDone = null;
      const jobs = st.actions.map((act, k) => {
        const next = st.actions[k + 1];
        /* 下一個動作要等這個動作的目標完成：先掛好監聽 */
        let done = null;
        if (next && next.waitDone && !instant) {
          const ev = doneEventOf(act.target);
          done = ev ? new Promise(res => act.target.addEventListener(ev, res, { once: true })) : Promise.resolve();
          if (!ev) console.warn('[ui-storyboard] <' + act.target.localName + '> 沒有對應的完成事件，wait-done 不會等待。', act.el);
        }
        const before = act.waitDone && !instant ? prevDone : null;
        prevDone = done;
        return (async () => {
          if (before) await before;
          if (act.delay && !instant) await wait(act.delay);
          if (run !== this._run) return;
          await this._do(act, act.do, instant);
        })();
      });
      if (instant) await Promise.all(jobs);
    }

    async _undoStep(i) {
      const st = this._steps[i];
      for (const act of st.actions.slice().reverse()) {
        if (act.call || act.do === 'scroll') continue;
        const inv = act.undo || INVERSE[act.do];
        /* 退回時：被隱藏的淡入回來，被顯示的直接收起 */
        await this._do(Object.assign({}, act, { enter: 'fade', enterSpeed: 288, exit: 'none' }), inv, false);
      }
    }

    /* 把所有目標還原到載入時的樣子 */
    _restoreAll() {
      /* 有方法動作的目標（以及 ui-connect）要呼叫 reset() */
      const needReset = new Set();
      this._steps.forEach(s => s.actions.forEach(x => {
        if (x.target && !x.call && (x.target.localName === 'ui-connect' || !BUILTIN.includes(x.do))) needReset.add(x.target);
      }));
      this._snap.forEach((sn, t) => {
        if (t.getAnimations) t.getAnimations().forEach(an => an.cancel());
        uivRestore(t, sn);
        if (needReset.has(t) && typeof t.reset === 'function') t.reset();
      });
    }

    async _jumpForward(n) {
      for (let i = this._cur; i < n; i++) await this._runStep(i, true);
      this._cur = n;
    }

    /* ---------- 自動前進 ---------- */
    _stopAuto() {
      clearTimeout(this._autoTimer);
      if (this._autoOff) { this._autoOff(); this._autoOff = null; }
    }

    _armAuto() {
      this._stopAuto();
      const c = this._cur, st = c > 0 ? this._steps[c - 1] : null;
      if (c >= this._steps.length && !this._o.loop) return;
      /* 這一步寫了 source：等事件 */
      if (st && st.source && st.event) {
        const src = st.source, ev = st.event;
        const h = e => {
          if (st.conds.length) {
            const d = (e && e.detail) || {};
            if (!st.conds.every(([k, v]) => d[k] !== undefined && String(d[k]) === v)) return;
          }
          this._stopAuto();
          this.next();
        };
        src.addEventListener(ev, h);
        this._autoOff = () => src.removeEventListener(ev, h);
        return;
      }
      if (this._playing && this._o.interval > 0) {
        const ms = st && st.stay ? st.stay : this._o.interval;
        this._autoTimer = setTimeout(() => this.next(), ms);
      }
    }

    /* ---------- 公開方法 ---------- */
    _queue(n, arg) { if (this.hasAttribute('data-error')) return; (this._pending = this._pending || []).push([n, arg]); }

    _changed(direction) {
      const c = this._cur, st = c > 0 ? this._steps[c - 1] : null;
      if (this._o.persist) { try { localStorage.setItem(this._storeKey(), String(c)); } catch (e) { /* 略過 */ } }
      this._paint();
      this.dispatchEvent(new CustomEvent('storyboard:step', { bubbles: true, detail: { index: c, label: st ? st.label : '', direction } }));
      if (c === this._steps.length && direction === 'next') this.dispatchEvent(new CustomEvent('storyboard:end', { bubbles: true, detail: { total: c } }));
      this._armAuto();
    }

    next() {
      if (!this._ready) { this._queue('next'); return; }
      if (this._busy) return;
      if (this._cur >= this._steps.length) {
        if (this._o.loop) this.reset();
        return;
      }
      this._run++;
      this._cur++;
      this._runStep(this._cur - 1, false);
      this._changed('next');
    }

    async prev() {
      if (!this._ready) { this._queue('prev'); return; }
      if (this._busy || this._cur === 0 || this._o.back === 'none') return;
      this._busy = true;
      this._run++;
      this._stopAuto();
      if (this._o.back === 'undo') {
        await this._undoStep(this._cur - 1);
        this._cur--;
      } else {
        const to = this._cur - 1;
        this._restoreAll();
        this._cur = 0;
        await this._jumpForward(to);
      }
      this._busy = false;
      this._changed('prev');
    }

    async goto(n) {
      if (!this._ready) { this._queue('goto', n); return; }
      n = parseInt(n, 10);
      if (!(n >= 0 && n <= this._steps.length) || n === this._cur || this._busy) return;
      this._busy = true;
      this._run++;
      this._stopAuto();
      const dir = n > this._cur ? 'next' : 'prev';
      if (n > this._cur) {
        /* 中間的步驟快速執行，目標那一步照常播放 */
        await this._jumpForward(n - 1);
        this._cur = n;
        this._run++;
        this._runStep(n - 1, false);
      } else if (this._o.back === 'undo') {
        while (this._cur > n) { await this._undoStep(this._cur - 1); this._cur--; }
      } else if (this._o.back === 'replay') {
        this._restoreAll();
        this._cur = 0;
        await this._jumpForward(n);
      } else { this._busy = false; return; }
      this._busy = false;
      this._changed(dir);
    }

    reset() {
      if (!this._ready) { this._queue('reset'); return; }
      this._run++;
      this._stopAuto();
      this._restoreAll();
      this._cur = 0;
      this._changed('reset');
    }

    play() {
      if (!this._ready) { this._queue('play'); return; }
      if (!(this._o.interval > 0)) return;
      this._playing = true;
      this._paint();
      this._armAuto();
    }

    pause() {
      if (!this._ready) { this._queue('pause'); return; }
      this._playing = false;
      this._paint();
      this._armAuto();
    }

    get current() { return this._cur; }
    get total() { return this._steps ? this._steps.length : 0; }
  }

  customElements.define('ui-storyboard', UiStoryboard);
  customElements.define('story-step', class extends HTMLElement {});
  customElements.define('story-do', class extends HTMLElement {});
  window.UiStoryboard = UiStoryboard;
})();
