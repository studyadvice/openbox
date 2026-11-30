/* =========================================================================
 * badge-targets.js  ui-stream、ui-post、ui-guide 的角標增強，不修改這三支元件
 *
 * 點擊角標後，一次顯示多個區塊、移除多個區塊，寫法與 card-badge 的
 * reveal-targets、remove-targets 相同。
 *
 *   <stream-item badge="看延伸" badge-click
 *                badge-reveal-targets="a, b" badge-remove-targets="c, d">
 *   <post-item   badge="語塊"
 *                badge-reveal-targets="a, b" badge-remove-targets="c, d">
 *   <guide-mark  badge="看解析"
 *                badge-reveal-targets="a, b" badge-remove-targets="c, d">
 *
 *   badge-reveal-targets  點擊後顯示的元素 id，可多個，#可省略。
 *                         目標是 <template> 時，內容渲染到緊接其後的 div 並顯示。
 *   badge-remove-targets  點擊後淡出並從頁面移除的元素 id，可多個。
 *   badge-wait-end        只用於 post-item：整串貼文播完後角標才可點。
 *
 * 目標被移除時，框住它的指引框、連線與說明卡會跟著消失。
 *
 * 載入順序：請放在 ui-stream.js 之前，stream-item 的屬性才讀得到。
 *           只用在 ui-post 或 ui-guide 時，順序不拘。
 * ========================================================================= */
(function () {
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

  if (window.BadgeTargets) return;

  const FADE = 320;

  const css = `
ui-post .upo-pill.btg-click{cursor:pointer;}
ui-post .upo-pill.btg-click:hover{box-shadow:0 0 0 2px var(--upo-badge,#C6C7BD);}
ui-post .upo-pill.btg-wait{cursor:not-allowed;filter:grayscale(1);}
.ug-badge.btg-click{cursor:pointer;}
.ug-badge.btg-click:hover{box-shadow:0 0 0 2px var(--ug-badge-bg,#EF6661);}
ui-stream .us-badge-click.btg-done,ui-post .upo-pill.btg-done,.ug-badge.btg-done{filter:grayscale(1);cursor:default;pointer-events:none;box-shadow:none;}
`;
  function injectStyle() {
    if (document.getElementById('btg-style')) return;
    const s = document.createElement('style');
    s.id = 'btg-style';
    s.textContent = css;
    document.head.appendChild(s);
  }

  /* ---------- 解析設定 ---------- */
  function parseIds(v) {
    return String(v || '').split(/[\s,]+/).map((s) => s.replace(/^#/, '').trim()).filter(Boolean);
  }
  function fromEl(el) {
    if (!el || typeof el.getAttribute !== 'function') return null;
    const r = parseIds(el.getAttribute('badge-reveal-targets'));
    const m = parseIds(el.getAttribute('badge-remove-targets'));
    return r.length || m.length ? { reveal: r, remove: m } : null;
  }
  function fromObj(o) {
    if (!o) return null;
    const r = parseIds(o.badgeRevealTargets);
    const m = parseIds(o.badgeRemoveTargets);
    return r.length || m.length ? { reveal: r, remove: m } : null;
  }

  /* ---------- 顯示與移除 ---------- */
  function outOf(tpl) {
    const n = tpl.nextElementSibling;
    return n && n.classList.contains('btg-out') && n.dataset.btgFrom === tpl.id ? n : null;
  }

  function reveal(el) {
    let box = el;
    if (el.localName === 'template') {
      box = outOf(el);
      if (!box) {
        box = document.createElement('div');
        box.className = 'btg-out ' + el.className;
        box.dataset.btgFrom = el.id;
        const st = el.getAttribute('style');
        if (st) box.setAttribute('style', st);
        box.appendChild(el.content.cloneNode(true));
        el.after(box);
        if (box.animate) box.animate([{ opacity: 0 }, { opacity: 1 }], { duration: FADE, easing: 'ease' });
        return;
      }
    }
    const wasHidden = uivHidden(box);
    uivShow(box);
    if (wasHidden && box.animate) box.animate([{ opacity: 0 }, { opacity: 1 }], { duration: FADE, easing: 'ease' });
  }

  function fadeRemove(el) {
    return new Promise((resolve) => {
      let done = false;
      const end = () => { if (done) return; done = true; el.remove(); resolve(); };
      if (el.animate) {
        const a = el.animate([{ opacity: 1 }, { opacity: 0 }], { duration: FADE, easing: 'ease', fill: 'forwards' });
        a.onfinish = end;
        setTimeout(end, FADE + 60);
      } else end();
    });
  }

  function remove(el) {
    if (el.localName === 'template') {
      const box = outOf(el);
      el.remove();
      return box ? fadeRemove(box) : Promise.resolve();
    }
    return fadeRemove(el);
  }

  /* ---------- 執行一次點擊 ---------- */
  const fired = new WeakMap();

  function run(host, source, index, cfg, badge) {
    let set = fired.get(host);
    if (!set) { set = new Set(); fired.set(host, set); }
    if (set.has(index)) return Promise.resolve();
    set.add(index);
    if (badge) { badge.classList.add('btg-done'); badge.setAttribute('aria-disabled', 'true'); }

    const revealed = [], removed = [], missing = [], jobs = [];
    cfg.reveal.forEach((id) => {
      const el = document.getElementById(id);
      if (el) { reveal(el); revealed.push(id); } else missing.push(id);
    });
    cfg.remove.forEach((id) => {
      const el = document.getElementById(id);
      if (el) { jobs.push(remove(el)); removed.push(id); } else missing.push(id);
    });
    if (missing.length) console.warn('[badge-targets] 找不到元素：#' + missing.join('、#'));
    return Promise.all(jobs).then(() => {
      host.dispatchEvent(new CustomEvent('badge-targets', {
        bubbles: true,
        detail: { source, index, revealed, removed, missing }
      }));
    });
  }

  /* ---------- ui-stream ---------- */
  const streamCfg = new WeakMap();

  /* ui-stream 建好後會清掉 stream-item，所以要在它建好之前把屬性讀走 */
  function scan(root) {
    (root || document).querySelectorAll('ui-stream').forEach((host) => {
      if (streamCfg.has(host)) return;
      const items = host.querySelectorAll(':scope > stream-item');
      if (!items.length) return;
      streamCfg.set(host, Array.from(items).map(fromEl));
    });
  }

  document.addEventListener('ui-stream:badge', (e) => {
    const host = e.target;
    if (!host || host.localName !== 'ui-stream') return;
    const i = e.detail && e.detail.index;
    const list = streamCfg.get(host);
    const cfg = (list && list[i]) || fromObj(host._src && host._src[i]);
    if (!cfg) return;
    injectStyle();
    const item = e.detail.item;
    const badge = item ? item.querySelector('.us-badge-click') : null;
    run(host, 'ui-stream', i, cfg, badge);
  });

  /* ---------- ui-post ---------- */
  const seen = new WeakSet();
  const waiting = new WeakMap();

  document.addEventListener('post-item-show', (e) => {
    const host = e.target;
    if (!host || host.localName !== 'ui-post') return;
    const i = e.detail && e.detail.index;
    const src = (host._items && host._items[i]) || host.querySelectorAll(':scope > post-item')[i];
    const cfg = fromEl(src);
    const fresh = [];
    host.querySelectorAll('.upo-item').forEach((el) => { if (!seen.has(el)) { seen.add(el); fresh.push(el); } });
    if (!cfg) return;
    injectStyle();
    const wait = src.hasAttribute('badge-wait-end');
    fresh.forEach((item) => {
      const pill = item.querySelector('.upo-pill.is-custom');
      if (!pill) { console.warn('[badge-targets] post-item 需要 badge 文字，才有角標可以點。'); return; }
      pill.classList.add('btg-click');
      pill.setAttribute('role', 'button');
      if (!pill.hasAttribute('tabindex')) pill.setAttribute('tabindex', '0');
      const done = fired.get(host);
      if (done && done.has(i)) { pill.classList.add('btg-done'); return; }
      if (wait) {
        pill.classList.add('btg-wait');
        pill.setAttribute('aria-disabled', 'true');
        let list = waiting.get(host);
        if (!list) { list = []; waiting.set(host, list); }
        list.push(pill);
      }
      const go = () => {
        if (pill.classList.contains('btg-wait')) return;
        run(host, 'ui-post', i, cfg, pill);
      };
      pill.addEventListener('click', go);
      pill.addEventListener('keydown', (ev) => {
        if (ev.key === 'Enter' || ev.key === ' ') { ev.preventDefault(); go(); }
      });
    });
  });

  document.addEventListener('post-end', (e) => {
    const host = e.target;
    const list = host && waiting.get(host);
    if (!list) return;
    list.forEach((p) => { p.classList.remove('btg-wait'); p.removeAttribute('aria-disabled'); });
    waiting.delete(host);
  });

  /* ---------- ui-guide ---------- */
  /* 角標在說明卡裡，說明卡由 ui-guide 畫在頁面的浮動層上，所以用整頁的事件代理，再回頭找是哪一個 guide-mark */
  function guideFind(node) {
    const badge = node.closest && node.closest('.ug-badge');
    if (!badge) return null;
    const hosts = document.querySelectorAll('ui-guide');
    for (const host of hosts) {
      const items = host._items || [];
      for (let i = 0; i < items.length; i++) {
        if (items[i].card && items[i].card.contains(badge)) return { host, item: items[i], index: i, badge };
      }
    }
    return null;
  }

  function guideRun(f) {
    const cfg = fromEl(f.item.m);
    if (!cfg) return;
    const p = run(f.host, 'ui-guide', f.index, cfg, f.badge);
    /* 顯示、移除之後立刻重算位置，框、線與說明卡才會即時跟著出現或消失 */
    if (typeof f.host.refresh === 'function') {
      f.host.refresh();
      p.then(() => f.host.refresh());
    }
  }

  function guideScan() {
    document.querySelectorAll('ui-guide').forEach((host) => {
      (host._items || []).forEach((item) => {
        if (!item.card || !item.m || !fromEl(item.m)) return;
        const b = item.card.querySelector('.ug-badge');
        if (!b || b.classList.contains('btg-click')) return;
        injectStyle();
        b.classList.add('btg-click');
        b.setAttribute('role', 'button');
        b.setAttribute('tabindex', '0');
      });
    });
  }

  document.addEventListener('click', (e) => {
    const f = guideFind(e.target);
    if (f) guideRun(f);
  });
  document.addEventListener('keydown', (e) => {
    if (e.key !== 'Enter' && e.key !== ' ') return;
    const f = guideFind(e.target);
    if (!f) return;
    e.preventDefault();
    guideRun(f);
  });

  let guideRaf = 0;
  function guideWatch() {
    if (!document.querySelector('ui-guide')) return;
    guideScan();
    new MutationObserver(() => {
      cancelAnimationFrame(guideRaf);
      guideRaf = requestAnimationFrame(guideScan);
    }).observe(document.documentElement, { childList: true, subtree: true });
  }

  /* ---------- 啟動 ---------- */
  /* 放在 body 結尾時，ui-stream.js 緊接著就會建好畫面，所以要立刻掃一次；放在 head 時等 DOMContentLoaded 再掃 */
  scan();
  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', () => { scan(); guideWatch(); });
  } else guideWatch();

  window.BadgeTargets = { scan };
})();
