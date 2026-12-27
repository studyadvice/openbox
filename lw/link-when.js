/* =========================================================================
 * <link-when> 元件串接：A 播完（或發生某事件）時，對 B 執行動作
 *
 * <link-when source="#a" event="done" target="#b" do="play" detail-match="index:3"
 *            exit="fade" exit-speed="400" exit-delay="0" in-place></link-when>
 *
 * 流程：A 觸發事件 → delay → A 退場（exit）→ exit-delay → B 移到 A 的位置（in-place）
 *       → B 顯示（enter）→ 對 B 執行 do
 * do="feed"：把 A 事件 detail 裡的輸入內容（md-editor 的 md-submit、ui-blank 的 blank-submit 等）
 *   送進 B：B 是 ui-post(live) 或 ui-stream 就呼叫 add()；寫了 template="#id" 就把內容代入該 template，填進 B 容器。
 *   事件 detail.data 是選擇器時（ui-stream 的 badge 點擊），複製它指向的 template 或元素填進 B。
 * do="goto"：搭配 href 跳頁，不需要 target；delay、countdown、exit 照常先跑完才跳。
 *   <link-when source="#a" event="done" do="goto" href="lesson-2.html" delay="800"></link-when>
 * page-countdown="3"：整頁圓圈數字倒數，背景淡化，過程不可取消、沒有音效。寫了屬性沒給值就是 3 秒。
 *   預設在 A 退場（exit-speed）與 exit-delay 之後、B 開始之前；用 page-countdown-at 改時機：
 *   before-exit（A 退場前）、after-exit（預設）、after-enter（B 顯示後、執行 do 之前）
 *   圓圈直徑 page-countdown-size（px），背景淡化程度 page-countdown-dim（0 到 1，1 為完全蓋住）
 * 本身不顯示任何畫面。不支援 ui-table 與 info-region。
 * ========================================================================= */
(function () {
  'use strict';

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

  function uifWrap(src, content) {
    if (!src || !src.hasAttribute || !src.hasAttribute('frame')) return content;
    var f = document.createElement('ui-frame');
    for (var i = 0; i < src.attributes.length; i++) {
      var at = src.attributes[i];
      if (at.name === 'frame' || at.name.indexOf('frame-') === 0) f.setAttribute(at.name, at.value);
    }
    if (content) f.appendChild(content);
    if (!uifWrap.warned) {
      uifWrap.warned = true;
      setTimeout(function () {
        if (!customElements.get('ui-frame')) console.warn('<template frame> 需要載入 ui-frame.js 才會顯示外框。');
      }, 0);
    }
    return f;
  }
  function uifWrapHTML(src, html) {
    if (!src || !src.hasAttribute || !src.hasAttribute('frame')) return html;
    var f = uifWrap(src, null);
    f.innerHTML = html;
    return f.outerHTML;
  }
  if (customElements.get('link-when')) return;

  /* event="done" 對照表：標籤名稱 → 該元件的「完成」事件 */
  const DONE_EVENTS = {
    'ui-play': 'play-end',
    'ui-stream': 'ui-stream:done',
    'ui-detail-ladder': 'ladder-end',
    'bp-stepper': 'bps:complete',
    'arrow-flow': 'flow-complete',
    'arrow-pointer': 'pointer-done',
    'page-arrow': 'pointer-done',
    'slider-show': 'finished',
    'ui-layer-diff': 'layerend',
    'dino-deck': 'dino:done',
    'ui-drag-ans': 'drag-ans:complete',
    'ui-post': 'post-end',
    'ui-screen': 'ui-screen:end',
    'maze-quiz': 'maze-solved',
    'tetris-quiz': 'tetris-cleared',
    'md-editor': 'md-submit',
    'ui-check': 'ui-check-done',
    'ui-fillin': 'fillin-submit',
    'ui-mask': 'mask-reveal',
    'sentence-build': 'sb:complete',
    'ui-steps': 'steps:end',
    'chunk-demo': 'chunk-end',
    'ui-timeline': 'timeline-end',
    'route-map': 'route-map:train-end',
    'ui-shelf': 'ui-shelf:end',
    'ui-connect': 'ui-connect:end',
    'ui-repeat': 'repeat:done',
    'ui-storyboard': 'storyboard:end',
    'ui-subtitle': 'subtitle:finish',
    'sub-group': 'subtitle:end'
  };
  /* event="done" 的附加條件：route-map 的 train-end 在火車被 stop() 中斷時也會發出，所以只有 completed 為 true（跑完）才算 done */
  const DONE_DETAIL = { 'route-map': { completed: 'true' } };
  const doneEventOf = (el) => {
    const tag = el.localName;
    if (tag === 'ui-blank') return el.getAttribute('mode') === 'cli' ? 'cli-end' : 'blank-submit';
    /* maze-quiz 有 show-template 時，done 等 template 內容顯示後（template-shown）才算，否則是路徑抵達出口（maze-solved） */
    if (tag === 'maze-quiz') return el.hasAttribute('show-template') ? 'template-shown' : 'maze-solved';
    /* tetris-quiz 同理：有 show-template 時等 template 內容顯示後（template-shown），否則是棋盤完全消除（tetris-cleared） */
    if (tag === 'tetris-quiz') return el.hasAttribute('show-template') ? 'template-shown' : 'tetris-cleared';
    return DONE_EVENTS[tag] || null;
  };

  const STYLE_ID = 'link-when-style';
  if (!document.getElementById(STYLE_ID) && document.head) {
    const st = document.createElement('style');
    st.id = STYLE_ID;
    st.textContent = 'link-when{display:none !important}' +
      'dialog.lw-page{position:fixed;inset:0;width:100vw;height:100vh;max-width:none;max-height:none;margin:0;padding:0;border:0;' +
      'background:transparent;overflow:hidden;outline:none;cursor:default;user-select:none}' +
      'dialog.lw-page[open]{display:flex;align-items:center;justify-content:center}' +
      'dialog.lw-page::backdrop{display:none}' +
      '.lw-page-dim{position:absolute;inset:0}' +
      '.lw-page-ring{position:relative;box-sizing:border-box;display:flex;align-items:center;justify-content:center;border-radius:50%;' +
      'border-style:solid;font-weight:800;line-height:1;font-family:"Segoe UI","Noto Sans TC",system-ui,sans-serif;font-variant-numeric:tabular-nums}';
    document.head.appendChild(st);
  }

  const num = (v, d) => { const n = parseFloat(v); return Number.isFinite(n) ? n : d; };
  const wait = (ms) => new Promise((r) => setTimeout(r, Math.max(0, ms)));

  const isHidden = (el) => uivHidden(el);

  /* 進場與退場的關鍵影格，與 ui-play 的 show-fx 一致 */
  function frames(effect) {
    switch (effect) {
      case 'slide-up': return [{ opacity: 0, transform: 'translateY(24px)' }, { opacity: 1, transform: 'none' }];
      case 'slide-down': return [{ opacity: 0, transform: 'translateY(-24px)' }, { opacity: 1, transform: 'none' }];
      case 'zoom': return [{ opacity: 0, transform: 'scale(.6)' }, { opacity: 1, transform: 'none' }];
      case 'swap-zoom': return [{ transform: 'scale(0)' }, { transform: 'scale(1)' }];
      case 'swap-flip': return [
        { transform: 'perspective(900px) rotateY(-90deg)' },
        { transform: 'perspective(900px) rotateY(0deg)' }
      ];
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
  }

  function animate(el, kf, ms, opts) {
    if (!el.animate || ms <= 0) return Promise.resolve();
    const own = kf.some((k) => k.easing);
    const a = el.animate(kf, Object.assign({ duration: ms, easing: own ? 'linear' : 'ease-out', fill: 'none' }, opts || {}));
    return a.finished.catch(() => {});
  }

  /* ---------- 倒數覆蓋層 ---------- */
  const PALETTE = {
    background: '#0C0D0C', 'bg-alternative': '#2D2D2D', shell: '#C6C7BD', vanilla: '#DBEDD8', yellow: '#E3D322',
    pink: '#FF91D7', red: '#EF6661', green: '#71CD76', blue: '#5DBAE8', brave: '#4F8BFF', violet: '#B484E8',
    gray: '#86877F', key: '#51DBCF', calm: '#A3C4BC', quiet: '#8EA4DE', sage: '#96AE76', playful: '#FFA987', urgent: '#FF2E63',
    energetic: '#B6FF00', dreamy: '#C394CD', salmon: '#FFC88A'
  };
  const color = (v, d) => {
    const t = (v || '').trim();
    if (!t) return d;
    return PALETTE[t.toLowerCase()] || t;
  };

  /* 覆蓋層：固定在 A 的範圍上（每格更新位置，A 捲動或縮放都跟得上），中央是圓圈包著的數字 */
  async function countdown(host, a, n, o) {
    const el = document.createElement('div');
    el.className = 'lw-countdown';
    el.style.cssText = `position:absolute;z-index:9000;display:flex;align-items:center;justify-content:center;pointer-events:none;background:${o.cover}`;
    const ring = document.createElement('div');
    ring.style.cssText = `box-sizing:border-box;display:flex;align-items:center;justify-content:center;border-radius:50%;` +
      `border:${o.width}px solid ${o.color};background:${o.bg};color:${o.color};font-weight:800;line-height:1;` +
      `font-family:"Segoe UI","Noto Sans TC",system-ui,sans-serif;font-variant-numeric:tabular-nums`;
    el.appendChild(ring);
    document.body.appendChild(el);
    let raf = 0, frozen = false;
    const place = () => {
      const r = a.getBoundingClientRect();
      el.style.left = (r.left + window.scrollX) + 'px';
      el.style.top = (r.top + window.scrollY) + 'px';
      el.style.width = r.width + 'px';
      el.style.height = r.height + 'px';
      const size = Math.max(40, Math.min(o.size, Math.min(r.width, r.height) - 16));
      ring.style.width = ring.style.height = size + 'px';
      ring.style.fontSize = (o.fontSize || (size * 0.5) / 16) + 'rem';
    };
    const loop = () => { if (frozen || !el.isConnected) return; place(); raf = requestAnimationFrame(loop); };
    loop();
    const cd = {
      el,
      freeze() { frozen = true; cancelAnimationFrame(raf); },
      remove() { cd.freeze(); el.remove(); }
    };
    host._cover = cd;
    for (let i = n; i >= 1; i--) {
      ring.textContent = String(i);
      ring.animate([{ transform: 'scale(1.35)' }, { transform: 'scale(1)' }],
        { duration: Math.min(350, o.interval), easing: 'cubic-bezier(.2,.8,.3,1)' });
      host.dispatchEvent(new CustomEvent('link-when:countdown', { bubbles: true, detail: { value: i, source: a } }));
      await wait(o.interval);
    }
    return cd;
  }

  /* ---------- 整頁倒數 ---------- */
  /* 秒數：沒寫屬性或 "false" 不啟用；沒給值或不是數字用 3；小數進位成整數 */
  function pageSeconds(v) {
    if (v === null || v.trim().toLowerCase() === 'false') return 0;
    return Math.max(0, Math.ceil(num(v, 3)));
  }

  /* 用 dialog 放在最上層，全螢幕時也看得到，底下的頁面同時不能點選。
     倒數期間擋下鍵盤與捲動，不能取消；瀏覽器自己的快速鍵（重新整理、切換分頁等）不受影響 */
  async function pageCountdown(host, a, n, o) {
    const el = document.createElement('dialog');
    el.className = 'lw-page';
    el.setAttribute('closedby', 'none');
    const dim = document.createElement('div');
    dim.className = 'lw-page-dim';
    dim.style.background = o.cover;
    dim.style.opacity = o.dim;
    const ring = document.createElement('div');
    ring.className = 'lw-page-ring';
    ring.style.borderWidth = o.width + 'px';
    ring.style.borderColor = ring.style.color = o.color;
    ring.style.background = o.bg;
    el.append(dim, ring);

    const fit = () => {
      const size = Math.max(50, Math.min(o.size, Math.min(window.innerWidth, window.innerHeight) - 32));
      ring.style.width = ring.style.height = size + 'px';
      ring.style.fontSize = o.fontSize ? o.fontSize + 'rem' : size * 0.5 + 'px';
    };
    let active = true;
    const onKey = (e) => {
      e.stopImmediatePropagation();
      if (!e.ctrlKey && !e.metaKey && !e.altKey && !/^F\d+$/.test(e.key)) e.preventDefault();
    };
    const onMove = (e) => { if (!e.ctrlKey) e.preventDefault(); };
    const keys = ['keydown', 'keypress', 'keyup'];
    const moves = ['wheel', 'touchmove'];
    el.addEventListener('cancel', (e) => e.preventDefault());
    el.addEventListener('close', () => { if (active && el.isConnected) el.showModal(); });
    keys.forEach((t) => window.addEventListener(t, onKey, true));
    moves.forEach((t) => window.addEventListener(t, onMove, { capture: true, passive: false }));
    window.addEventListener('resize', fit);
    const page = {
      remove() {
        if (!active) return;
        active = false;
        keys.forEach((t) => window.removeEventListener(t, onKey, true));
        moves.forEach((t) => window.removeEventListener(t, onMove, { capture: true }));
        window.removeEventListener('resize', fit);
        if (el.open) el.close();
        el.remove();
      }
    };
    host._page = page;
    fit();
    document.body.appendChild(el);
    el.showModal();
    animate(el, [{ opacity: 0 }, { opacity: 1 }], 250);
    for (let i = n; i >= 1 && active; i--) {
      ring.textContent = String(i);
      ring.animate([{ transform: 'scale(1.35)' }, { transform: 'scale(1)' }], { duration: 350, easing: 'cubic-bezier(.2,.8,.3,1)' });
      host.dispatchEvent(new CustomEvent('link-when:countdown', { bubbles: true, detail: { value: i, source: a, page: true } }));
      await wait(1000);
    }
    if (active) await animate(el, [{ opacity: 1 }, { opacity: 0 }], 250, { fill: 'forwards' });
    page.remove();
    if (host._page === page) host._page = null;
  }

  /* ---------- A 退場 ---------- */
  async function exitSource(a, mode, ms, cover) {
    if (mode === 'none' || !a.isConnected) { if (cover) cover.remove(); return; }
    if (mode === 'fade') {
      if (cover) cover.freeze();
      const kf = [{ opacity: 1 }, { opacity: 0 }];
      await Promise.all([animate(a, kf, ms, { fill: 'forwards' }), cover ? animate(cover.el, kf, ms, { fill: 'forwards' }) : null]);
      uivHide(a);
      a.getAnimations().forEach((x) => x.cancel());
      if (cover) cover.remove();
      return;
    }
    if (mode === 'collapse') {
      if (cover) cover.freeze();
      const h = a.offsetHeight;
      a.style.overflow = 'hidden';
      const kf = [{ height: h + 'px', opacity: 1 }, { height: '0px', opacity: 0 }];
      if (cover) cover.el.style.overflow = 'hidden';
      await Promise.all([animate(a, kf, ms, { fill: 'forwards' }), cover ? animate(cover.el, kf, ms, { fill: 'forwards' }) : null]);
      uivHide(a);
      a.style.overflow = '';
      a.getAnimations().forEach((x) => x.cancel());
      if (cover) cover.remove();
      return;
    }
    if (cover) cover.remove();
    if (mode === 'hide') { uivHide(a); return; }
    if (mode === 'remove') a.remove();
  }

  /* ---------- swap：A 縮小或翻走並刪除，B 在原位登場 ---------- */
  // 量 B 顯示時的高度（B 先藏著，暫時放到畫面外量完再還原）。
  function measureHeight(b, width) {
    const saved = b.getAttribute('style');
    const vis = uivSave(b);
    uivShow(b);
    b.style.cssText = (saved ? saved + ';' : '') + `display:block;position:absolute;visibility:hidden;left:-99999px;top:0;width:${width}px`;
    const h = b.getBoundingClientRect().height;
    if (saved === null) b.removeAttribute('style'); else b.setAttribute('style', saved);
    uivRestore(b, vis);
    return h;
  }

  // A（和倒數覆蓋層）同時縮小或翻走，高度也一路變成 B 的高度，結束後 A 被刪除、B 接手，版面不會跳動。
  async function swapOut(a, b, cover, effect, ms) {
    if (getComputedStyle(a).display === 'inline') a.style.display = 'block';
    const r = a.getBoundingClientRect();
    const hB = b ? measureHeight(b, r.width) : r.height;
    a.style.boxSizing = 'border-box';
    a.style.overflow = 'hidden';
    if (cover) { cover.freeze(); cover.el.style.boxSizing = 'border-box'; cover.el.style.overflow = 'hidden'; }
    const kf = effect === 'flip'
      ? [{ transform: 'perspective(900px) rotateY(0deg)', height: r.height + 'px' }, { transform: 'perspective(900px) rotateY(90deg)', height: hB + 'px' }]
      : [{ transform: 'scale(1)', height: r.height + 'px' }, { transform: 'scale(0)', height: hB + 'px' }];
    const opts = { duration: ms, easing: 'ease-in', fill: 'forwards' };
    const list = [a.animate(kf, opts)];
    if (cover) list.push(cover.el.animate(kf, opts));
    await Promise.all(list.map((x) => x.finished.catch(() => {})));
  }

  /* ---------- B 顯示 ---------- */
  async function showTarget(b, effect, ms) {
    if (!isHidden(b)) return;
    uivShow(b);
    if (effect !== 'none') await animate(b, frames(effect), ms);
  }

  /* ---------- feed：把輸入內容送進 B ---------- */
  const esc = (s) => String(s == null ? '' : s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;').replace(/'/g, '&#39;');

  // 事件 detail 轉成統一的四個欄位。md-editor 給 markdown/html/text/name；ui-blank、ui-otp 只有 value，html 由純文字跳脫產生。
  function feedParts(d) {
    d = d || {};
    const markdown = String(d.markdown != null ? d.markdown : d.value != null ? d.value : d.text != null ? d.text : '');
    const text = String(d.text != null ? d.text : markdown);
    const html = d.html != null ? String(d.html) : esc(text).replace(/\n/g, '<br>');
    return { markdown, text, html, name: d.name != null ? String(d.name) : '' };
  }

  // 手動 fire() 沒有事件時，直接向 A 取目前的內容
  function sourceDetail(a) {
    if (!a) return {};
    const value = a.value != null ? a.value : '';
    return { value, markdown: value, html: a.html, text: a.text, name: a.getAttribute ? a.getAttribute('name') || '' : '' };
  }

  function feed(b, lw, detail) {
    const p = feedParts(detail);
    const sel = (lw.getAttribute('template') || '').trim();
    /* 沒寫 template 時，事件 detail.data 若是選擇器（例如 ui-stream 的 data-chart），就複製它指向的 template 或元素 */
    const dsel = !sel && detail && typeof detail.data === 'string' ? detail.data.trim() : '';
    if (sel || dsel) {
      let t = null;
      try { t = document.querySelector(sel || dsel); } catch (e) { /* 選擇器錯誤 */ }
      if (!t || (sel && t.localName !== 'template')) { console.warn(`[link-when] ${sel ? 'template' : 'data'}「${sel || dsel}」找不到${sel ? '，或不是 <template>' : ''}。`); return; }
      let raw;
      if (t.localName === 'template') raw = uifWrapHTML(t, t.innerHTML);
      else { const c = t.cloneNode(true); c.removeAttribute('id'); uivShow(c); raw = c.outerHTML; }
      // {html} 是轉好的 HTML，其餘一律跳脫成純文字，所以可以放在屬性裡（例如 text="{text}"）
      const src = raw.replace(/\{(html|text|markdown|value|name)\}/g, (m, k) =>
        k === 'html' ? p.html : esc(k === 'text' ? p.text : k === 'name' ? p.name : p.markdown));
      const holder = document.createElement('template');
      holder.innerHTML = src;
      if ((lw.getAttribute('feed-mode') || 'replace').trim().toLowerCase() !== 'append') b.replaceChildren();
      b.appendChild(holder.content);
      return;
    }
    if (typeof b.add !== 'function') {
      console.warn(`[link-when] ${b.localName}${b.id ? '#' + b.id : ''} 沒有 add() 方法，要填進容器請加 template="#id"。`);
      return;
    }
    if (b.localName === 'ui-post' && b.live === false) {
      console.warn('[link-when] ui-post 需要 mode="live" 才能即時加入留言。');
    }
    let extra = {};
    const raw = lw.getAttribute('item');
    if (raw) { try { extra = JSON.parse(raw); } catch (e) { console.warn('[link-when] item 不是合法的 JSON，已忽略。'); } }
    const as = (lw.getAttribute('feed-as') || 'html').trim().toLowerCase();
    const body = as === 'text' ? { text: p.text } : as === 'markdown' ? { text: p.markdown } : { html: p.html };
    let item;
    if (b.localName === 'ui-post') item = Object.assign({ author: p.name || '我' }, body, extra);
    else if (b.localName === 'ui-stream') item = Object.assign({ from: 'student' }, p.name ? { name: p.name } : {}, body, extra);
    else item = Object.assign({}, body, extra);
    b.add(item);
  }

  /* ---------- 對 B 執行動作 ---------- */
  async function runAction(b, action, ctx) {
    /* ui-connect 的線畫在頁面上層，show、hide 要呼叫它自己的方法才會畫出或收回 */
    if ((action === 'show' || action === 'hide') && b.localName === 'ui-connect') {
      if (!customElements.get('ui-connect')) await Promise.race([customElements.whenDefined('ui-connect'), wait(3000)]);
      if (typeof b[action] === 'function') b[action]();
      return;
    }
    if (!action || action === 'show') return;
    if (action === 'hide') { uivHide(b); return; }
    if (action === 'scroll') { b.scrollIntoView({ behavior: 'smooth', block: 'center' }); return; }
    if (b.localName.indexOf('-') !== -1 && !customElements.get(b.localName)) {
      await Promise.race([customElements.whenDefined(b.localName), wait(3000)]);
    }
    if (action === 'feed') { feed(b, ctx.lw, ctx.detail); return; }
    const fn = b[action];
    if (typeof fn === 'function') {
      fn.call(b);
    } else {
      console.warn(`[link-when] ${b.localName}${b.id ? '#' + b.id : ''} 沒有 ${action}() 方法。`);
    }
  }

  /* call="BpPopnote.fold" call-arg="true"：呼叫全域函式，B 當第一個參數，call-arg 為第二個參數 */
  function runCall(b, path, rawArg) {
    const fn = path.split('.').reduce((o, k) => (o == null ? o : o[k]), window);
    if (typeof fn !== 'function') { console.warn(`[link-when] 找不到全域函式 ${path}。`); return; }
    const t = rawArg == null ? null : String(rawArg).trim();
    let arg;
    if (t === 'true') arg = true;
    else if (t === 'false') arg = false;
    else if (t !== null && t !== '' && Number.isFinite(Number(t))) arg = Number(t);
    else if (t !== null && t !== '') arg = t;
    const ctx = path.indexOf('.') === -1 ? window : path.split('.').slice(0, -1).reduce((o, k) => o[k], window);
    fn.call(ctx, b, arg);
  }

  class LinkWhen extends HTMLElement {
    connectedCallback() {
      if (this._bound) return;
      const go = () => this._bind();
      document.readyState === 'loading'
        ? document.addEventListener('DOMContentLoaded', go, { once: true })
        : setTimeout(go, 0);
    }

    disconnectedCallback() {
      this._unbind();
      if (this._cover) { this._cover.remove(); this._cover = null; }
      if (this._page) { this._page.remove(); this._page = null; }
    }

    _find(attr) {
      const sel = (this.getAttribute(attr) || '').trim();
      if (!sel) return null;
      try { return document.querySelector(sel); } catch (e) { return null; }
    }

    _bind() {
      if (this._bound || !this.isConnected) return;
      const a = this._find('source');
      if (!a) { console.warn(`[link-when] 找不到 source「${this.getAttribute('source')}」。`); return; }
      let ev = (this.getAttribute('event') || 'done').trim();
      const viaDone = ev === 'done';
      if (viaDone) {
        ev = doneEventOf(a);
        if (!ev) { console.warn(`[link-when] ${a.localName} 沒有對應的完成事件，請在 event 寫出事件名稱。`); return; }
      }
      /* 有些元件的樣式會蓋過 hidden 屬性，這裡補上 display:none，確保 B 真的先藏起來 */
      const b = this._find('target');
      if (b && b.hasAttribute('hidden')) b.style.display = 'none';
      this._a = a;
      this._ev = ev;
      /* detail-match="index:3, role:system"：事件的 detail 符合全部條件才觸發 */
      const conds = (this.getAttribute('detail-match') || '').split(',').map((x) => x.trim()).filter(Boolean).map((x) => {
        const i = x.indexOf(':');
        return i < 0 ? null : [x.slice(0, i).trim(), x.slice(i + 1).trim()];
      }).filter(Boolean);
      if (viaDone && DONE_DETAIL[a.localName]) Object.keys(DONE_DETAIL[a.localName]).forEach((k) => conds.push([k, DONE_DETAIL[a.localName][k]]));
      this._handler = (e) => {
        if (conds.length) {
          const d = (e && e.detail) || {};
          if (!conds.every(([k, v]) => d[k] !== undefined && String(d[k]) === v)) return;
        }
        this._fire(e);
      };
      a.addEventListener(ev, this._handler);
      this._bound = true;
      /* ui-repeat 通常在 link-when 綁定前就展開完成，綁定時如果已經完成，補觸發一次 */
      if (viaDone && a.localName === 'ui-repeat' && a.hasAttribute('data-done')) {
        this._handler(new CustomEvent('repeat:done', { detail: { count: a.repeatCount || 0 } }));
      }
    }

    _unbind() {
      if (this._a && this._handler) this._a.removeEventListener(this._ev, this._handler);
      this._bound = false;
      this._a = null;
    }

    /* 手動觸發，與事件發生時相同 */
    fire() { return this._fire(); }

    _fire(ev) {
      const call = (this.getAttribute('call') || '').trim();
      const action = call ? 'show' : (this.getAttribute('do') || 'play').trim();
      if (action !== 'feed') return this._go(ev, call, action);
      /* feed 每次送出都要處理（once 預設 false）；連續送出時排隊，依送出順序一個一個填，後送出的不會被先送出的蓋掉 */
      this._chain = (this._chain || Promise.resolve()).catch(() => {}).then(() => this._go(ev, call, action));
      return this._chain;
    }

    async _go(ev, call, action) {
      const isFeed = action === 'feed';
      if (this._running && !isFeed) return;
      const once = (this.getAttribute('once') || (isFeed ? 'false' : 'true')).trim().toLowerCase() !== 'false';
      if (once && this._fired) return;
      this._fired = true;
      if (!isFeed) this._running = true;

      const a = this._a;
      const b = this._find('target');
      const detail = isFeed ? ((ev && ev.detail && typeof ev.detail === 'object') ? ev.detail : sourceDetail(a)) : null;
      const exit = (this.getAttribute('exit') || 'none').trim().toLowerCase();
      const exitMs = num(this.getAttribute('exit-speed'), 400);
      const enter = (this.getAttribute('enter') || 'fade').trim().toLowerCase();
      const enterMs = num(this.getAttribute('enter-speed'), 500);
      const swapRaw = this.getAttribute('swap');
      let swap = swapRaw === null ? '' : (swapRaw.trim().toLowerCase() || 'zoom');
      if (swap && swap !== 'zoom' && swap !== 'flip') {
        console.warn(`[link-when] swap="${swapRaw}" 只支援 zoom、flip，已改用 zoom。`);
        swap = 'zoom';
      }
      const swapMs = num(this.getAttribute('swap-speed'), 800);
      /* swap 一律讓 B 回到 A 原本的位置；in-place="false" 可關閉 */
      const inPlace = swap
        ? this.getAttribute('in-place') !== 'false'
        : this.hasAttribute('in-place') && this.getAttribute('in-place') !== 'false';
      const cdN = parseInt(this.getAttribute('countdown'), 10);

      /* 整頁倒數的時機；goto 沒有 B，after-enter 視為 after-exit */
      const pageN = pageSeconds(this.getAttribute('page-countdown'));
      let pageAt = (this.getAttribute('page-countdown-at') || 'after-exit').trim().toLowerCase();
      if (['before-exit', 'after-exit', 'after-enter'].indexOf(pageAt) === -1) {
        console.warn(`[link-when] page-countdown-at="${pageAt}" 只支援 before-exit、after-exit、after-enter，已改用 after-exit。`);
        pageAt = 'after-exit';
      }
      if (pageAt === 'after-enter' && action === 'goto' && !call) pageAt = 'after-exit';
      const pageCount = async (at) => {
        if (!pageN || at !== pageAt) return;
        await pageCountdown(this, a, pageN, {
          size: num(this.getAttribute('page-countdown-size'), 260),
          width: num(this.getAttribute('page-countdown-width'), 10),
          color: color(this.getAttribute('page-countdown-color'), PALETTE.key),
          bg: color(this.getAttribute('page-countdown-bg'), PALETTE.background),
          cover: color(this.getAttribute('page-countdown-cover'), PALETTE.background),
          dim: Math.min(1, Math.max(0, num(this.getAttribute('page-countdown-dim'), 0.85))),
          fontSize: num(this.getAttribute('page-countdown-font-size'), 0)
        });
      };

      /* 記住 A 的位置，A 被刪除後 B 仍能放回原處 */
      const anchorParent = a && a.parentNode;
      const anchorNext = a && a.nextSibling;

      this.dispatchEvent(new CustomEvent('link-when:start', { bubbles: true, detail: { source: a, target: b } }));
      await wait(num(this.getAttribute('delay'), 0));

      /* 倒數：圓圈數字蓋住整個 A，數完才退場 */
      let cover = null;
      if (a && a.isConnected && cdN > 0) {
        cover = await countdown(this, a, cdN, {
          interval: num(this.getAttribute('countdown-interval'), 1000),
          size: num(this.getAttribute('countdown-size'), 120),
          width: num(this.getAttribute('countdown-width'), 6),
          color: color(this.getAttribute('countdown-color'), PALETTE.key),
          bg: color(this.getAttribute('countdown-bg'), PALETTE.background),
          cover: color(this.getAttribute('countdown-cover'), PALETTE.background),
          fontSize: num(this.getAttribute('countdown-font-size'), 0)
        });
      }

      await pageCount('before-exit');

      const place = () => {
        if (inPlace && anchorParent) {
          if (a && a.isConnected && a.parentNode === anchorParent) anchorParent.insertBefore(b, a);
          else if (anchorNext && anchorNext.parentNode === anchorParent) anchorParent.insertBefore(b, anchorNext);
          else anchorParent.appendChild(b);
        }
      };

      if (swap && a && a.isConnected) {
        await swapOut(a, b, cover, swap, swapMs / 2);
        await pageCount('after-exit');
        /* 同一格內換手：B 先就位，再刪除 A 與覆蓋層，最後 B 登場 */
        if (b) place();
        a.remove();
        if (cover) cover.remove();
        this._cover = null;
        if (b && action !== 'hide') await showTarget(b, 'swap-' + swap, swapMs / 2);
      } else {
        if (a) await exitSource(a, exit, exitMs, cover);
        this._cover = null;
        await wait(num(this.getAttribute('exit-delay'), 0));
        await pageCount('after-exit');
      }

      /* do="goto"：不需要 target，A 退場完就依 href 跳頁（跳頁放在 link-when:done 之後，事件才送得出去） */
      let url = null;
      if (action === 'goto' && !call) {
        url = this._resolveHref();
      } else if (b) {
        if (!swap) place();
        if (!swap && action !== 'hide') await showTarget(b, enter, enterMs);
        await pageCount('after-enter');
        if (call) runCall(b, call, this.getAttribute('call-arg'));
        else await runAction(b, action, { lw: this, detail });
      } else {
        console.warn(`[link-when] 找不到 target「${this.getAttribute('target')}」。`);
      }

      if (!isFeed) this._running = false;
      this.dispatchEvent(new CustomEvent('link-when:done', { bubbles: true, detail: { source: a, target: b } }));
      if (!once) this._fired = false;
      if (url) location.assign(url);
    }

    /* 讀 href 並轉成完整網址；沒寫、或是 javascript: 這類不安全的協定就不跳 */
    _resolveHref() {
      const raw = (this.getAttribute('href') || '').trim();
      if (!raw) { console.warn('[link-when] do="goto" 需要 href。'); return null; }
      let u;
      try { u = new URL(raw, document.baseURI); } catch (e) { console.warn(`[link-when] href「${raw}」不是合法的網址。`); return null; }
      if (u.protocol !== 'http:' && u.protocol !== 'https:' && u.protocol !== 'file:') {
        console.warn(`[link-when] href「${raw}」的協定不支援，只能跳 http、https 或相對路徑。`);
        return null;
      }
      return u.href;
    }
  }

  customElements.define('link-when', LinkWhen);
  window.LinkWhen = { doneEvents: DONE_EVENTS, doneDetail: DONE_DETAIL };
})();
