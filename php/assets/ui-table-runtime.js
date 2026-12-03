/* UiTable PHP 版的互動程式：由 UiTable::assets() 內嵌輸出，不需要 tbl/ui-table.js。
   PHP 已經把表格排好，這裡只負責點擊、滑過、動畫與 API。行為與 ui-table.js 相同。 */
(function (global) {
  'use strict';
  if (global.UiTablePhp) { global.UiTablePhp.init(); return; }

  var BRAND = {
    shell: '#C6C7BD', vanilla: '#DBEDD8', yellow: '#E3D322', brave: '#4F8BFF', pink: '#FF91D7',
    red: '#EF6661', green: '#71CD76', blue: '#5DBAE8', violet: '#B484E8', gray: '#86877F',
    key: '#51DBCF', calm: '#A3C4BC', quiet: '#8EA4DE', sage: '#96AE76', playful: '#FFA987', urgent: '#FF2E63',
    energetic: '#B6FF00', dreamy: '#C394CD', salmon: '#FFC88A', 'bg-alternative': '#2D2D2D'
  };
  var BG = '#0C0D0C';
  var CFG = Object.assign({
    iconsListInterval: 500, flashWidth: 3, flashSpeed: 1600, flashLoops: 2, flashLength: 0.22,
    transTheme: 'blue', transHintStyle: 'dashed', transDelay: 60, transWidth: '', transFontSize: ''
  }, global.UiTablePhpConfig || {});
  var SEG_GAP = 3;

  var ICO = {
    'i-expand': icoP('M6 9 12 15 18 9'),
    'i-collapse': icoP('M18 15 12 9 6 15'),
    'i-arrow-down': icoP('M6 9 12 15 18 9'),
    'i-arrow-up': icoP('M18 15 12 9 6 15'),
    'i-arrow-right': icoP('M9 18 15 12 9 6'),
    'i-arrow-left': icoP('M15 18 9 12 15 6'),
    'i-check': icoP('M20 6 9 17 4 12'),
    'i-lock': '<svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round"><rect x="3" y="11" width="18" height="11" rx="2"/><path d="M7 11V7a5 5 0 0 1 10 0v4"/></svg>'
  };
  function icoP(d) {
    return '<svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round"><path d="' + d + '"/></svg>';
  }
  function mk(tag, cls) { var el = document.createElement(tag); if (cls) el.className = cls; return el; }
  function qsa(sel, ctx) { return Array.from((ctx || document).querySelectorAll(sel)); }
  function resolveColor(v) {
    if (!v) return null;
    v = String(v).trim();
    return BRAND[v] || (v === 'background' || v === 'base' ? BG : (/^#|^rgb/.test(v) ? v : null));
  }
  function hexRgba(hex, a) {
    a = Math.max(+a || 0, 0.78);
    var h = hex.replace('#', '');
    return 'rgba(' + parseInt(h.slice(0, 2), 16) + ',' + parseInt(h.slice(2, 4), 16) + ',' + parseInt(h.slice(4, 6), 16) + ',' + a + ')';
  }
  function normSize(v, fb) {
    v = String(v == null ? '' : v).trim();
    if (/^\d*\.?\d+$/.test(v)) return v + 'px';
    if (/^\d*\.?\d+(px|rem|em)$/.test(v)) return v;
    return fb;
  }
  function emit(wrap, name, detail, bubbles) {
    wrap.dispatchEvent(new CustomEvent(name, { bubbles: !!bubbles, detail: detail }));
  }

  /* <template frame>：內容包進 <ui-frame>，外框由 ui-frame.js 繪製 */
  function uifWrap(src, content) {
    if (!src || !src.hasAttribute || !src.hasAttribute('frame')) return content;
    var f = document.createElement('ui-frame');
    for (var i = 0; i < src.attributes.length; i++) {
      var at = src.attributes[i];
      if (at.name === 'frame' || at.name.indexOf('frame-') === 0) f.setAttribute(at.name, at.value);
    }
    if (content) f.appendChild(content);
    return f;
  }
  function srcContent(id) {
    var src = id && document.getElementById(id);
    if (!src) return null;
    var frag = document.createDocumentFragment();
    if (src.tagName === 'TEMPLATE') frag.appendChild(uifWrap(src, src.content.cloneNode(true)));
    else { var t = document.createElement('div'); t.innerHTML = src.innerHTML; while (t.firstChild) frag.appendChild(t.firstChild); }
    return frag;
  }
  function hideSrc(id) {
    var src = id && document.getElementById(id);
    if (src && src.tagName !== 'TEMPLATE') src.style.display = 'none';
  }

  /* ---------- 浮動框定位（extra-info 與 ui-trans 共用） ---------- */
  function placeBox(el, anchor, align, fixedW) {
    var r = anchor.getBoundingClientRect();
    var vw = document.documentElement.clientWidth, vh = document.documentElement.clientHeight;
    if ((!r.width && !r.height) || r.bottom < 0 || r.top > vh || r.right < 0 || r.left > vw) return false;
    var M = 8, GAP = 6;
    el.style.width = fixedW || '';
    el.style.maxHeight = '';
    el.style.left = '0px'; el.style.top = '0px';
    var ow = el.offsetWidth, oh = el.offsetHeight;
    el.style.width = ow + 'px';
    var want = align === 'center' ? (r.left + r.width / 2 - ow / 2) : (r.right - ow);
    var left = Math.max(M, Math.min(want, vw - ow - M));
    var below = vh - r.bottom - GAP - M, above = r.top - GAP - M, top;
    if (oh <= below) top = r.bottom + GAP;
    else if (oh <= above) top = r.top - GAP - oh;
    else if (below >= above) { el.style.maxHeight = Math.max(below, 80) + 'px'; top = r.bottom + GAP; }
    else { el.style.maxHeight = Math.max(above, 80) + 'px'; top = r.top - GAP - el.offsetHeight; }
    el.style.left = left + 'px';
    el.style.top = Math.max(M, top) + 'px';
    return true;
  }

  /* ---------- extra-info 浮動框（全頁一個） ---------- */
  var _pop = null, _popEl = null, _popRaf = 0;
  function popEl() {
    if (_popEl) return _popEl;
    _popEl = mk('div', 'uit-pop');
    _popEl.style.background = hexRgba(BG, 0.97);
    document.body.appendChild(_popEl);
    document.addEventListener('click', function (e) {
      if (!_pop) return;
      if (_pop.el.contains(e.target) || _pop.anchor.contains(e.target)) return;
      if (_tpEl && _tpEl.contains(e.target)) return;
      closePop();
    }, true);
    document.addEventListener('keydown', function (e) { if (e.key === 'Escape') closePop(); });
    window.addEventListener('scroll', function (e) {
      if (_pop && _pop.el.contains(e.target)) return;
      schedulePlace();
    }, true);
    window.addEventListener('resize', schedulePlace);
    return _popEl;
  }
  function closePop() {
    if (!_pop) return;
    if (_tp && _pop.el.contains(_tp.anchor)) closeTrans();
    _pop.el.classList.remove('vis');
    _pop.anchor.classList.remove('open');
    _pop = null;
  }
  function schedulePlace() {
    if (!_pop || _popRaf) return;
    _popRaf = requestAnimationFrame(function () { _popRaf = 0; if (_pop && !placeBox(_pop.el, _pop.anchor, 'right')) closePop(); });
  }
  function openPop(anchor, id, color, fs) {
    if (_pop && _pop.anchor === anchor) { closePop(); return; }
    closePop();
    var src = document.getElementById(id);
    if (!src) { console.error('[ui-table] extra-info 找不到 id="' + id + '" 的元素。'); return; }
    src.style.display = 'none';
    var el = popEl();
    el.innerHTML = src.innerHTML;
    bootTransIn(el);
    el.style.borderColor = color;
    el.style.color = color;
    el.style.fontSize = fs;
    el.classList.add('vis');
    anchor.classList.add('open');
    _pop = { el: el, anchor: anchor };
    if (!placeBox(el, anchor, 'right')) closePop();
  }

  /* ---------- 表格 ---------- */
  function initWrap(wrap) {
    if (wrap._uitp) return;
    wrap._uitp = true;
    var T = {
      wrap: wrap,
      color: wrap.getAttribute('data-uit-color') || BRAND.shell,
      fontColor: wrap.getAttribute('data-uit-font-color') || '',
      fs: wrap.getAttribute('data-uit-fs') || '1rem',
      accordion: wrap.hasAttribute('data-uit-accordion'),
      nodes: []
    };
    wrap._uitT = T;

    /* 來源區塊載入時隱藏 */
    qsa('.uit-xi[data-xi]', wrap).forEach(function (x) {
      var id = x.getAttribute('data-xi'), s = document.getElementById(id);
      if (s) s.style.display = 'none';
      else console.warn('[ui-table] extra-info 找不到 id="' + id + '" 的元素，點擊時會再試一次。');
    });
    qsa('.uit-tgb[data-tg]', wrap).forEach(function (b) {
      var id = b.getAttribute('data-tg');
      if (!document.getElementById(id)) console.warn('[ui-table] toggle 找不到 id="' + id + '" 的元素，點擊時會再試一次。');
      hideSrc(id);
    });
    qsa('.uit-col[data-hs]', wrap).forEach(function (c) { hideSrc(c.getAttribute('data-hs')); });

    /* 群組收合 */
    qsa('.uit-group', wrap).forEach(function (g) {
      var gb = g.querySelector(':scope > .uit-gb');
      qsa(':scope > .uit-gh, :scope > .uit-gv', g).forEach(function (h) {
        h.addEventListener('click', function () {
          var c = g.classList.toggle('collapsed');
          if (gb) gb.classList.toggle('collapsed', c);
        });
      });
    });

    /* show-next：同一層的列依序配對 */
    qsa('.uit-scroll, .uit-gb, .uit-tk-in', wrap).forEach(function (box) {
      var rows = Array.from(box.children).filter(function (x) { return x.classList.contains('uit-row'); });
      if (rows.length) bindSN(rows);
    });

    /* 遮罩 */
    qsa('.uit-mask.unlockable', wrap).forEach(function (m) {
      var t2 = m.getAttribute('data-mask2');
      var lbl = m.querySelector(':scope > span');
      var layer = 1;
      m.addEventListener('click', function () {
        if (t2 && layer === 1) { if (lbl) lbl.textContent = t2; layer = 2; return; }
        m.classList.add('revealed');
      });
    });
    qsa('[data-uit-mscope]', wrap).forEach(function (scope) {
      var masks = qsa('.uit-mask[data-mask-order]', scope).sort(function (a, b) {
        return +a.getAttribute('data-mask-order') - +b.getAttribute('data-mask-order');
      });
      (function unlockAt(idx) {
        if (idx >= masks.length) return;
        var m = masks[idx];
        m.classList.remove('locked');
        m.classList.add('unlockable');
        var lk = m.querySelector('.uit-mlock');
        if (lk) lk.remove();
        m.addEventListener('click', function handler() {
          if (!m.classList.contains('unlockable')) return;
          m.classList.add('revealed');
          unlockAt(idx + 1);
          m.removeEventListener('click', handler);
        });
      })(0);
    });

    /* 展開長文字 */
    qsa('.uit-col.is-exp', wrap).forEach(function (div) {
      var ct = div.querySelector('.uit-ct'), tog = div.querySelector('.uit-etog');
      [ct, tog].forEach(function (t) {
        if (!t) return;
        t.addEventListener('click', function (e) {
          e.stopPropagation();
          var exp = div.classList.toggle('expanded');
          if (tog) tog.innerHTML = exp ? ICO['i-collapse'] : ICO['i-expand'];
        });
      });
    });

    /* extra-info */
    qsa('.uit-xi[data-xi]', wrap).forEach(function (xi) {
      xi.addEventListener('click', function (e) {
        e.stopPropagation();
        openPop(xi, xi.getAttribute('data-xi'), T.color, T.fs);
      });
    });

    qsa('.uit-tgb[data-tg]', wrap).forEach(function (btn) { setupToggle(T, btn); });
    qsa('.uit-col[data-hs]', wrap).forEach(function (div) { setupHover(T, div); });
    qsa('.uit-col[data-car-ms]', wrap).forEach(setupCarousel);
    qsa('.uit-row', wrap).forEach(function (row) { if (row.querySelector(':scope > .uit-arrow')) setupArrows(row); });
    setupTree(T);
    qsa('.uit-eye', wrap).forEach(function (eye) {
      eye.addEventListener('click', function (e) { e.stopPropagation(); hideRow(T, eye.closest('.uit-row')); });
    });
    qsa('.uit-col[data-il]', wrap).forEach(function (cell) { setupIconsList(T, cell); });

    /* 逐列自動顯示 */
    var ms = parseInt(wrap.getAttribute('data-uit-reveal'), 10);
    if (ms > 0) {
      qsa('.uit-row.uit-hidden', wrap).forEach(function (row, i) {
        setTimeout(function () { row.classList.remove('uit-hidden'); }, ms * (i + 1));
      });
    }
    bootTransIn(wrap);
  }

  function bindSN(rows) {
    rows.forEach(function (row, i) {
      var cells = Array.from(row.children).filter(function (c) { return c.classList.contains('uit-col'); });
      var snCols = cells.filter(function (c) { return c.classList.contains('has-sn'); });
      if (!snCols.length) return;
      var nxt = rows[i + 1];
      if (!nxt) { console.warn('[ui-table] show-next 找不到下一列，已略過。'); return; }
      function modeOf(c) {
        var m = c.getAttribute('data-sn-mode');
        if (m === 'col' || m === 'row') return m;
        return snCols.length > 1 ? 'col' : 'row';
      }
      var rowCols = snCols.filter(function (c) { return modeOf(c) === 'row'; });
      var colCols = snCols.filter(function (c) { return modeOf(c) === 'col'; });
      var nxtCells = Array.from(nxt.children).filter(function (c) { return c.classList.contains('uit-col'); });
      rowCols.forEach(function (c) {
        c.classList.toggle('sn-open', !nxt.classList.contains('uit-hidden'));
        c.addEventListener('click', function () {
          var open = !nxt.classList.toggle('uit-hidden');
          rowCols.forEach(function (x) { x.classList.toggle('sn-open', open); });
        });
      });
      if (colCols.length) {
        nxtCells.forEach(function (nc) { nc.classList.add('uit-cell-off'); });
        var syncRow = function () {
          var any = nxtCells.some(function (nc) { return !nc.classList.contains('uit-cell-off'); });
          nxt.classList.toggle('uit-hidden', !any);
        };
        syncRow();
        colCols.forEach(function (c) {
          var target = nxtCells[cells.indexOf(c)];
          if (!target) { console.warn('[ui-table] show-next 在下一列找不到對應欄位，已略過。'); return; }
          c.addEventListener('click', function () {
            var off = target.classList.toggle('uit-cell-off');
            c.classList.toggle('sn-open', !off);
            syncRow();
          });
        });
      }
    });
  }

  function setupToggle(T, btn) {
    var div = btn.closest('.uit-col');
    var id = btn.getAttribute('data-tg');
    var tc = btn.getAttribute('data-tgc') || '';
    function setIcon(b, open) {
      var ic = [b.getAttribute('data-ico'), b.getAttribute('data-ico-open')];
      b.innerHTML = '<i class="bi ' + ic[open ? 1 : 0] + '" aria-hidden="true"></i>';
      b.setAttribute('aria-expanded', open ? 'true' : 'false');
      var cell = b.closest('.uit-col');
      if (cell) cell.classList.toggle('uit-tg-on', open);
    }
    function act(e) {
      e.preventDefault();
      e.stopPropagation();
      var row = div.closest('.uit-row');
      if (!row) return;
      var panel = row._uitTgPanel, opener = row._uitTgBtn;
      if (panel && opener === btn) {
        panel.remove(); row._uitTgPanel = null; row._uitTgBtn = null;
        setIcon(btn, false);
        emit(T.wrap, 'uit-toggle', { source: id, open: false, cell: div }, true);
        return;
      }
      var frag = srcContent(id);
      if (!frag) { console.error('[ui-table] toggle 找不到 id="' + id + '" 的元素。'); return; }
      if (!panel) { panel = mk('div', 'uit-tgp'); row.appendChild(panel); row._uitTgPanel = panel; }
      else if (opener) setIcon(opener, false);
      panel.style.setProperty('--uit-tgc', tc || T.color);
      if (T.fontColor) panel.style.setProperty('--uit-tgt', T.fontColor);
      panel.innerHTML = '';
      panel.appendChild(frag);
      bootMarkIn(panel);
      panel.style.animation = 'none'; void panel.offsetHeight; panel.style.animation = '';
      row._uitTgBtn = btn;
      setIcon(btn, true);
      emit(T.wrap, 'uit-toggle', { source: id, open: true, cell: div }, true);
    }
    btn.addEventListener('click', act);
    btn.addEventListener('keydown', function (e) { if (e.key === 'Enter' || e.key === ' ') act(e); });
  }

  function setupHover(T, div) {
    var sid = div.getAttribute('data-hs'), tid = div.getAttribute('data-ht');
    div.addEventListener('mouseenter', function () {
      if (div.querySelector('.uit-mask:not(.revealed)')) return;
      var tgt = document.getElementById(tid), frag = srcContent(sid);
      if (!tgt) { console.error('[ui-table] hover-target 找不到 id="' + tid + '" 的元素。'); return; }
      if (!frag) { console.error('[ui-table] hover-source 找不到 id="' + sid + '" 的元素。'); return; }
      tgt.innerHTML = '';
      tgt.appendChild(frag);
      bootMarkIn(tgt);
      emit(T.wrap, 'uit-hover', { source: sid, target: tid, cell: div }, true);
    });
  }

  function setupCarousel(colDiv) {
    var tpls = qsa(':scope template.uit-car-src', colDiv);
    var wrap = colDiv.querySelector('.uit-car');
    if (!tpls.length || !wrap) return;
    var ms = parseInt(colDiv.getAttribute('data-car-ms'), 10) || 0;
    var manual = ms === 0, n = tpls.length, idx = 0, animating = false;
    var curEl = wrap.querySelector('.uit-car-item');
    function slideTo(next, done) {
      if (animating || next === idx) return;
      animating = true;
      idx = next;
      wrap.style.height = (wrap.offsetHeight || 24) + 'px';
      var nxt = mk('div', 'uit-car-item' + (tpls[idx].hasAttribute('data-num') ? ' has-num' : ''));
      nxt.appendChild(tpls[idx].content.cloneNode(true));
      bootTransIn(nxt);
      nxt.style.cssText = 'position:absolute;top:0;left:0;width:100%;transform:translateY(100%);transition:transform .4s ease';
      wrap.appendChild(nxt);
      var old = curEl;
      old.style.cssText = 'position:absolute;top:0;left:0;width:100%;transition:transform .4s ease';
      requestAnimationFrame(function () {
        requestAnimationFrame(function () { old.style.transform = 'translateY(-100%)'; nxt.style.transform = 'translateY(0)'; });
      });
      setTimeout(function () {
        old.remove(); nxt.style.cssText = ''; curEl = nxt; wrap.style.height = ''; animating = false;
        if (done) done();
      }, 440);
    }
    if (manual) {
      var bar = colDiv.querySelector(':scope > .uit-pb.is-man');
      if (!bar) return;
      var seg = bar.querySelector('.uit-pf');
      var period = '(100% + ' + SEG_GAP + 'px) / ' + n;
      var paint = function () {
        var k = idx + 1;
        seg.style.clipPath = k >= n ? 'inset(0 0 0 0)' : 'inset(0 calc(100% - ' + k + ' * ' + period + ') 0 0)';
      };
      bar.addEventListener('click', function (e) {
        e.stopPropagation();
        if (n <= 1 || animating) return;
        bar.classList.add('is-busy');
        slideTo((idx + 1) % n, function () { bar.classList.remove('is-busy'); });
        paint();
      });
      return;
    }
    var fill = colDiv.querySelector(':scope > .uit-pb > .uit-pf');
    if (n <= 1) return;
    setInterval(function () {
      slideTo((idx + 1) % n, function () {
        if (!fill) return;
        fill.style.animation = 'none';
        void fill.offsetHeight;
        fill.style.animation = 'uit-prog ' + ms + 'ms linear infinite';
      });
    }, ms);
  }

  function setupArrows(rowDiv) {
    var colDivs = Array.from(rowDiv.children).filter(function (c) { return c.classList.contains('uit-col'); });
    var items = qsa(':scope > .uit-arrow', rowDiv).map(function (el) {
      var it = {
        el: el, left: colDivs[+el.getAttribute('data-l')], right: colDivs[+el.getAttribute('data-r')],
        click: el.classList.contains('is-click'), opened: el.hasAttribute('data-open')
      };
      if (it.click) el.addEventListener('click', function (e) { e.stopPropagation(); it.opened = !it.opened; place(); });
      return it;
    }).filter(function (it) { return it.left && it.right; });
    function place() {
      items.forEach(function (it) {
        var l = it.left, r = it.right;
        var lOk = !l.classList.contains('uit-cell-off') && !l.classList.contains('uit-arrow-off');
        if (it.click) r.classList.toggle('uit-arrow-off', !(it.opened && lOk));
        var sameLine = Math.abs(l.offsetTop - r.offsetTop) < 2 && r.offsetLeft > l.offsetLeft;
        var vis = lOk && !r.classList.contains('uit-cell-off') && sameLine && rowDiv.offsetWidth > 0;
        it.el.classList.toggle('on', vis);
        if (it.click) it.el.classList.toggle('open', it.opened);
        if (vis) it.el.style.left = r.offsetLeft + 'px';
      });
    }
    place();
    if (window.ResizeObserver) { var ro = new ResizeObserver(place); ro.observe(rowDiv); colDivs.forEach(function (c) { ro.observe(c); }); }
    if (window.MutationObserver) { var mo = new MutationObserver(place); colDivs.forEach(function (c) { mo.observe(c, { attributes: true, attributeFilter: ['class'] }); }); }
    window.addEventListener('resize', place);
  }

  function setupTree(T) {
    qsa('.uit-row[data-uit-depth]', T.wrap).forEach(function (row) {
      var tk = row.nextElementSibling;
      if (!tk || !tk.classList.contains('uit-tk')) return;
      var btn = row.querySelector('.uit-tt:not(.is-leaf)');
      var node = { depth: +row.getAttribute('data-uit-depth'), open: tk.classList.contains('open'), row: row, tk: tk, box: row.parentElement };
      node.set = function (open, source) {
        open = !!open;
        if (open === node.open) return;
        node.open = open;
        tk.classList.toggle('open', open);
        if (btn) btn.classList.toggle('open', open);
        if (!open && _pop && tk.contains(_pop.anchor)) closePop();
        if (open && source === 'click' && T.accordion) {
          T.nodes.forEach(function (n) { if (n !== node && n.box === node.box) n.set(false, 'accordion'); });
        }
        emit(T.wrap, 'uit-tree-toggle', { open: open, depth: node.depth, source: source, row: null, rowEl: row });
      };
      if (btn) btn.addEventListener('click', function (e) { e.stopPropagation(); node.set(!node.open, 'click'); });
      T.nodes.push(node);
    });
  }

  function hideRow(T, row) {
    if (!row || row._uitGone) return;
    row._uitGone = true;
    var tk = row.nextElementSibling;
    if (!tk || !tk.classList.contains('uit-tk')) tk = null;
    if (_pop && (row.contains(_pop.anchor) || (tk && tk.contains(_pop.anchor)))) closePop();
    var els = tk ? [row, tk] : [row];
    els.forEach(function (el) { el.style.height = el.offsetHeight + 'px'; el.classList.add('uit-folding'); });
    void row.offsetHeight;
    els.forEach(function (el) { el.style.height = '0px'; el.style.opacity = '0'; });
    setTimeout(function () {
      row.classList.add('uit-gone');
      els.forEach(function (el) { el.classList.remove('uit-folding'); el.style.height = ''; el.style.opacity = ''; });
      emit(T.wrap, 'uit-row-hide', { rowEl: row, hasChildren: !!tk });
    }, 330);
  }

  function showHiddenIn(wrap) {
    var rows = qsa('.uit-row.uit-gone', wrap);
    rows.forEach(function (row) {
      row._uitGone = false;
      row.classList.remove('uit-gone');
      var tk = row.nextElementSibling;
      var els = (tk && tk.classList.contains('uit-tk')) ? [row, tk] : [row];
      els.forEach(function (el) {
        el.classList.remove('uit-unfold'); void el.offsetWidth; el.classList.add('uit-unfold');
        setTimeout(function () { el.classList.remove('uit-unfold'); }, 320);
      });
    });
    return rows.length;
  }

  function mkListIco(name) {
    var sp = mk('span', 'uit-ili');
    if (/^bi-/.test(name)) sp.innerHTML = '<i class="bi ' + name + '" aria-hidden="true"></i>';
    else if (ICO[name]) sp.innerHTML = ICO[name];
    else sp.textContent = name;
    return sp;
  }

  function setupIconsList(T, cell) {
    var names = JSON.parse(cell.getAttribute('data-il') || '[]');
    var ms = parseInt(cell.getAttribute('data-il-ms'), 10) || parseInt(CFG.iconsListInterval, 10) || 500;
    var ci = cell.querySelector(':scope > .uit-ci');
    var strip = ci && ci.querySelector(':scope > .uit-ils');
    if (!strip || !names.length) return;
    var timers = [], checked = false;
    function stop() { timers.forEach(clearTimeout); timers = []; }
    function validate(spans) {
      var bad = [];
      spans.forEach(function (s, i) {
        var ic = s.querySelector('i.bi');
        if (!ic) return;
        var c = getComputedStyle(ic, '::before').content;
        if (!c || c === 'none' || c === 'normal' || c === '""') bad.push(names[i]);
      });
      if (bad.length) console.warn('[ui-table] icons-list 找不到這些 Bootstrap Icons：' + bad.join('、') + '。請確認名稱是否正確，以及頁面是否已載入 bootstrap-icons。');
    }
    function play() {
      stop();
      if (_pop && cell.contains(_pop.anchor)) closePop();
      var tr = ci.querySelector(':scope > .uit-tree');
      strip.style.left = (tr ? tr.offsetWidth + 6 : 0) + 'px';
      var ey = ci.querySelector(':scope > .uit-eye');
      strip.style.right = (ey ? ey.offsetWidth + 6 : 0) + 'px';
      var ct = ci.querySelector(':scope > .uit-ct');
      strip.style.fontSize = ct ? getComputedStyle(ct).fontSize : '';
      strip.style.justifyContent = tr ? 'flex-start' : getComputedStyle(ci).justifyContent;
      strip.innerHTML = '';
      var spans = names.map(function (n) { var s = mkListIco(n); strip.appendChild(s); return s; });
      ci.classList.remove('uit-il-back');
      ci.classList.add('uit-il-on');
      if (!checked) { checked = true; validate(spans); }
      void strip.offsetWidth;
      spans.forEach(function (s, i) { timers.push(setTimeout(function () { s.classList.add('on'); }, i * ms)); });
      timers.push(setTimeout(function () {
        ci.classList.remove('uit-il-on');
        ci.classList.add('uit-il-back');
        timers.push(setTimeout(function () { ci.classList.remove('uit-il-back'); }, 320));
        emit(T.wrap, 'uit-countdown-end', { id: cell.getAttribute('data-uit-id') || '', cell: cell, icons: names.length }, true);
      }, spans.length * ms));
    }
    cell.addEventListener('mouseenter', play);
  }

  /* ---------- 注意力動畫 ---------- */
  var FLASH_COLORS = [BRAND.red, BRAND.playful, BRAND.yellow, BRAND.green, BRAND.blue, BRAND.brave, BRAND.violet, BRAND.pink, BRAND.red];
  function parsePx(v) { var m = String(v == null ? '' : v).trim().match(/^(\d*\.?\d+)(px)?$/); return m ? parseFloat(m[1]) : NaN; }
  function parseMs(v) { var m = String(v == null ? '' : v).trim().match(/^(\d*\.?\d+)(ms|s)?$/); if (!m) return NaN; return m[2] === 's' ? parseFloat(m[1]) * 1000 : parseFloat(m[1]); }
  function findCell(id) {
    var el = document.getElementById(id);
    return el && el.classList && el.classList.contains('uit-col') ? el : null;
  }
  function stopFlash(cell) {
    var f = cell && cell._uitFlash;
    if (!f) return;
    f.anims.forEach(function (a) { try { a.cancel(); } catch (e) { /* 已結束 */ } });
    if (f.svg.parentNode) f.svg.parentNode.removeChild(f.svg);
    cell._uitFlash = null;
  }
  function flashOpt(opts, cell, key, attr, parse, fb, lo, hi) {
    var cands = [opts && opts[key], cell.getAttribute('data-' + attr), CFG[key]];
    for (var i = 0; i < cands.length; i++) {
      if (cands[i] == null || cands[i] === '') continue;
      var v = parse(cands[i]);
      if (!isNaN(v) && v >= lo && v <= hi) return v;
      console.warn('[ui-table] ' + attr + '="' + cands[i] + '" 不是有效的值，已改用下一個設定。');
    }
    return fb;
  }
  function flash(id, opts) {
    id = String(id || '').trim();
    if (!id) { console.error('[ui-table] flash 需要格子的 id。'); return false; }
    var cell = findCell(id);
    if (!cell) { console.error('[ui-table] 找不到 id="' + id + '" 的格子。'); return false; }
    if (!cell.getClientRects().length) { console.warn('[ui-table] id="' + id + '" 的格子目前沒有顯示，動畫已略過。'); return false; }
    if (!Element.prototype.animate) return false;
    var sw = flashOpt(opts, cell, 'flashWidth', 'flash-width', parsePx, 3, 1, 20);
    var speed = flashOpt(opts, cell, 'flashSpeed', 'flash-speed', parseMs, 1600, 200, 20000);
    var loops = flashOpt(opts, cell, 'flashLoops', 'flash-loops', function (v) { return parseInt(v, 10); }, 2, 1, 20);
    var len = flashOpt(opts, cell, 'flashLength', 'flash-length', parseFloat, 0.22, 0.05, 0.9);
    stopFlash(cell);
    var r = cell.getBoundingClientRect();
    if (r.top < 0 || r.bottom > window.innerHeight) cell.scrollIntoView({ behavior: 'smooth', block: 'center' });
    var W = cell.clientWidth, H = cell.clientHeight, NS = 'http://www.w3.org/2000/svg';
    var svg = document.createElementNS(NS, 'svg');
    svg.setAttribute('class', 'uit-flash');
    svg.setAttribute('viewBox', '0 0 ' + W + ' ' + H);
    svg.setAttribute('aria-hidden', 'true');
    var rw = Math.max(W - sw, 1), rh = Math.max(H - sw, 1), P = 2 * (rw + rh), seg = P * len;
    var rect = document.createElementNS(NS, 'rect');
    [['x', sw / 2], ['y', sw / 2], ['width', rw], ['height', rh], ['fill', 'none'], ['stroke', 'currentColor'],
     ['stroke-width', sw], ['stroke-linecap', 'round'], ['stroke-dasharray', seg + ' ' + (P - seg)]].forEach(function (a) { rect.setAttribute(a[0], a[1]); });
    svg.appendChild(rect);
    svg.style.color = FLASH_COLORS[0];
    cell.appendChild(svg);
    var total = speed * loops;
    var anims = [
      rect.animate([{ strokeDashoffset: 0 }, { strokeDashoffset: -P }], { duration: speed, iterations: loops, easing: 'linear' }),
      svg.animate(FLASH_COLORS.map(function (c) { return { color: c }; }), { duration: speed, iterations: loops, easing: 'linear' }),
      svg.animate([{ opacity: 0 }, { opacity: 1, offset: Math.min(0.08, 250 / total) },
                   { opacity: 1, offset: Math.max(0.9, 1 - 350 / total) }, { opacity: 0 }], { duration: total, easing: 'linear', fill: 'forwards' })
    ];
    cell._uitFlash = { svg: svg, anims: anims };
    anims[2].onfinish = function () { if (cell._uitFlash && cell._uitFlash.svg === svg) stopFlash(cell); };
    return true;
  }
  function bootFlashBtn(el) {
    if (el._uitf) return;
    el._uitf = true;
    var b = el.querySelector(':scope > .uit-fb');
    if (!b) {
      var label = el.textContent.trim();
      el.innerHTML = '';
      b = mk('button', 'uit-fb');
      b.type = 'button';
      b.innerHTML = '<i class="bi bi-lightning-charge-fill" aria-hidden="true"></i>';
      if (label) { var sp = mk('span', 'uit-fb-txt'); sp.textContent = label; b.appendChild(sp); }
      var c = resolveColor(el.getAttribute('color'));
      if (c) b.style.setProperty('--uit-fbc', c);
      var ns = normSize(el.getAttribute('size'), '');
      if (ns) b.style.setProperty('--uit-fbs', ns);
      el.appendChild(b);
    }
    var target = (el.getAttribute('target') || '').trim();
    b.title = '播放注意力動畫' + (target ? '：' + target : '');
    b.addEventListener('click', function (e) {
      e.stopPropagation();
      var ok = flash(el.getAttribute('target'), {
        flashWidth: el.getAttribute('flash-width'),
        flashSpeed: el.getAttribute('flash-speed'),
        flashLoops: el.getAttribute('flash-loops')
      });
      var cls = ok ? 'is-play' : 'is-err';
      b.classList.remove('is-play', 'is-err');
      void b.offsetWidth;
      b.classList.add(cls);
      setTimeout(function () { b.classList.remove(cls); }, 650);
    });
  }

  /* ---------- ui-trans 行內翻譯 ---------- */
  var HINT_STYLES = ['dashed', 'pill-fill', 'pill-outline', 'square-fill', 'icon'];
  var _tp = null, _tpEl = null, _tpShowT = 0, _tpHideT = 0, _tpRaf = 0, _tpMissing = {};
  function tpEl() {
    if (_tpEl) return _tpEl;
    _tpEl = mk('div', 'uit-pop uit-tpop');
    _tpEl.style.background = hexRgba(BG, 0.97);
    document.body.appendChild(_tpEl);
    _tpEl.addEventListener('mouseenter', function () { clearTimeout(_tpHideT); });
    _tpEl.addEventListener('mouseleave', hideTransSoon);
    document.addEventListener('click', function (e) {
      if (!_tp) return;
      if (_tp.el.contains(e.target) || _tp.anchor.contains(e.target)) return;
      closeTrans();
    }, true);
    document.addEventListener('keydown', function (e) { if (e.key === 'Escape') closeTrans(); });
    window.addEventListener('scroll', function (e) {
      if (_tp && _tp.el.contains(e.target)) return;
      if (!_tp || _tpRaf) return;
      _tpRaf = requestAnimationFrame(function () { _tpRaf = 0; if (_tp && !placeBox(_tp.el, _tp.anchor, 'center', _tp.w)) closeTrans(); });
    }, true);
    window.addEventListener('resize', function () { if (_tp && !placeBox(_tp.el, _tp.anchor, 'center', _tp.w)) closeTrans(); });
    return _tpEl;
  }
  function closeTrans() {
    clearTimeout(_tpShowT); clearTimeout(_tpHideT);
    if (!_tp) return;
    _tp.el.classList.remove('vis');
    _tp.anchor.classList.remove('open');
    _tp = null;
  }
  function hideTransSoon() { clearTimeout(_tpHideT); _tpHideT = setTimeout(closeTrans, 160); }
  function openTrans(anchor) {
    clearTimeout(_tpHideT);
    if (_tp && _tp.anchor === anchor) return;
    closeTrans();
    var id = (anchor.getAttribute('source') || '').trim();
    var src = id ? document.getElementById(id) : null;
    if (!src) {
      if (!_tpMissing[id]) { _tpMissing[id] = true; console.error('[ui-table] ui-trans 找不到 source="' + id + '" 的來源區塊。'); }
      return;
    }
    var color = anchor._uitTrc || BRAND.blue;
    var el = tpEl();
    el.innerHTML = src.innerHTML;
    bootMarkIn(el);
    el.style.borderColor = color;
    el.style.color = color;
    el.style.fontSize = anchor._uitTfs || getComputedStyle(anchor).fontSize;
    var tw = anchor._uitTw;
    el.style.maxWidth = tw ? 'calc(100vw - 16px)' : '';
    el.classList.remove('vis');
    void el.offsetWidth;
    el.classList.add('vis');
    anchor.classList.add('open');
    _tp = { el: el, anchor: anchor, w: tw };
    if (!placeBox(el, anchor, 'center', tw)) closeTrans();
  }
  function transLen(el, attr, fb, re) {
    var raw = el.getAttribute(attr);
    var v = String(raw != null && raw.trim() !== '' ? raw : (fb || '')).trim();
    if (!v) return '';
    if (/^\d*\.?\d+$/.test(v)) v += 'px';
    return re.test(v) ? v : '';
  }
  function bootTrans(el) {
    if (el._uitt) return;
    el._uitt = true;
    var color = resolveColor(el.getAttribute('theme') || CFG.transTheme || 'blue') || BRAND.blue;
    el._uitTrc = color;
    el._uitTw = transLen(el, 'hint-width', CFG.transWidth, /^\d*\.?\d+(px|rem|em|vw)$/);
    el._uitTfs = transLen(el, 'hint-font-size', CFG.transFontSize, /^\d*\.?\d+(px|rem|em)$/);
    el.style.setProperty('--uit-trc', color);
    if (!el.hasAttribute('data-uit-ready')) {
      el.setAttribute('data-uit-ready', '');
      var hs = String(el.getAttribute('hint-style') || CFG.transHintStyle || 'dashed').trim().toLowerCase();
      if (HINT_STYLES.indexOf(hs) < 0) hs = 'dashed';
      el.classList.add('uit-tr', 'hs-' + hs);
      if (hs === 'icon') {
        var rb = document.createElement('ruby'), base = mk('span', 'uit-tr-base');
        while (el.firstChild) base.appendChild(el.firstChild);
        rb.appendChild(base);
        var rt = document.createElement('rt');
        rt.innerHTML = '<i class="bi bi-translate" aria-hidden="true"></i>';
        rb.appendChild(rt);
        el.appendChild(rb);
      }
    }
    var sid = (el.getAttribute('source') || '').trim();
    var s = sid ? document.getElementById(sid) : null;
    if (s) s.style.display = 'none';
    el.addEventListener('mouseenter', function () {
      clearTimeout(_tpHideT); clearTimeout(_tpShowT);
      var d = parseInt(CFG.transDelay, 10);
      _tpShowT = setTimeout(function () { openTrans(el); }, d >= 0 ? d : 60);
    });
    el.addEventListener('mouseleave', function () { clearTimeout(_tpShowT); if (_tp && _tp.anchor === el) hideTransSoon(); });
    el.addEventListener('click', function (e) { e.stopPropagation(); openTrans(el); });
  }
  function bootTransIn(root) {
    if (!root || !root.querySelectorAll) return;
    bootMarkIn(root);
    root.querySelectorAll('ui-trans').forEach(function (t) { if (!t.closest('ui-table, template')) bootTrans(t); });
  }

  /* ---------- mark-fx 行內標記效果 ---------- */
  var MFX_KINDS = ['highlight', 'underline', 'strike', 'circle', 'double', 'wavy', 'cross', 'arrow', 'box', 'bracket'];
  var MFX_NS = 'http://www.w3.org/2000/svg';
  function mfxNum(v, d) { var n = parseFloat(v); return isNaN(n) ? d : n; }
  function mfxHash(s) { var h = 2166136261; for (var i = 0; i < s.length; i++) { h ^= s.charCodeAt(i); h = Math.imul(h, 16777619); } return h >>> 0; }
  function mfxRng(seed) {
    var a = seed >>> 0;
    return function () {
      a = (a + 0x6D2B79F5) | 0;
      var t = Math.imul(a ^ (a >>> 15), 1 | a);
      t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
      return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    };
  }
  function mfxLine(x1, y1, x2, y2, rough, rnd) {
    var j = function () { return (rnd() - 0.5) * rough * 4; };
    var L = Math.hypot(x2 - x1, y2 - y1) || 1;
    var nx = -(y2 - y1) / L, ny = (x2 - x1) / L;
    var bow = (rnd() - 0.5) * rough * (2 + L * 0.02);
    var mx = (x1 + x2) / 2 + nx * bow, my = (y1 + y2) / 2 + ny * bow;
    return 'M' + (x1 + j()).toFixed(1) + ' ' + (y1 + j()).toFixed(1) + ' Q' + mx.toFixed(1) + ' ' + my.toFixed(1) + ' ' + (x2 + j()).toFixed(1) + ' ' + (y2 + j()).toFixed(1);
  }
  function mfxEllipse(cx, cy, rx, ry, rough, rnd) {
    var a0 = -Math.PI * (0.55 + rnd() * 0.3), over = 0.25 + rough * 0.45, n = 64, total = Math.PI * 2 + over;
    var drift = (rnd() - 0.5) * 0.12 * rough, d = '';
    for (var i = 0; i <= n; i++) {
      var t = i / n, a = a0 + total * t, k = 1 + drift * t + (rnd() - 0.5) * 0.025 * rough;
      d += (i ? 'L' : 'M') + (cx + Math.cos(a) * rx * k).toFixed(1) + ' ' + (cy + Math.sin(a) * ry * k).toFixed(1);
    }
    return d;
  }
  function mfxJagged(rough, rnd) {
    var pts = [], n = 6, i, j = function () { return (rnd() * rough * 14).toFixed(1); };
    for (i = 0; i <= n; i++) pts.push((i / n * 100).toFixed(1) + '% ' + j() + '%');
    for (i = n; i >= 0; i--) pts.push((i / n * 100).toFixed(1) + '% ' + (100 - j()).toFixed(1) + '%');
    return 'polygon(' + pts.join(',') + ')';
  }
  function mfxLines(el, origin) {
    var rects = [];
    var walker = document.createTreeWalker(el, NodeFilter.SHOW_TEXT, {
      acceptNode: function (n) { return n.parentNode.closest('.uit-mfx-layer') ? NodeFilter.FILTER_REJECT : NodeFilter.FILTER_ACCEPT; }
    });
    var node;
    while ((node = walker.nextNode())) {
      var rg = document.createRange();
      rg.selectNodeContents(node);
      var rs = rg.getClientRects();
      for (var i = 0; i < rs.length; i++) if (rs[i].width > 0.5 && rs[i].height > 0.5) rects.push(rs[i]);
    }
    var merged = [];
    rects.forEach(function (r) {
      var m = null;
      for (var i = 0; i < merged.length; i++) if (Math.abs(merged[i].top - r.top) < r.height * 0.5) { m = merged[i]; break; }
      if (m) { m.left = Math.min(m.left, r.left); m.right = Math.max(m.right, r.right); m.top = Math.min(m.top, r.top); m.bottom = Math.max(m.bottom, r.bottom); }
      else merged.push({ left: r.left, right: r.right, top: r.top, bottom: r.bottom });
    });
    return merged.map(function (m) { return { x: m.left - origin.left, y: m.top - origin.top, w: m.right - m.left, h: m.bottom - m.top }; });
  }
  function mfxPaths(kind, lines, o) {
    var pad = o.pad, thick = o.thick, rough = o.rough, rnd = o.rnd, ds = [];
    var u = lines.reduce(function (a, r) {
      return { x1: Math.min(a.x1, r.x), y1: Math.min(a.y1, r.y), x2: Math.max(a.x2, r.x + r.w), y2: Math.max(a.y2, r.y + r.h) };
    }, { x1: Infinity, y1: Infinity, x2: -Infinity, y2: -Infinity });
    var x1, y1, x2, y2;
    if (kind === 'underline') {
      lines.forEach(function (r) { var y = r.y + r.h * 0.92 + pad * 0.5; ds.push(mfxLine(r.x - pad * 0.5, y, r.x + r.w + pad * 0.5, y, rough, rnd)); });
    } else if (kind === 'strike') {
      lines.forEach(function (r) { var y = r.y + r.h * 0.55; ds.push(mfxLine(r.x - pad * 0.5, y, r.x + r.w + pad * 0.5, y, rough, rnd)); });
    } else if (kind === 'circle') {
      ds.push(mfxEllipse((u.x1 + u.x2) / 2, (u.y1 + u.y2) / 2, (u.x2 - u.x1) / 2 + pad * 2.5, (u.y2 - u.y1) / 2 + pad * 1.5, rough, rnd));
    } else if (kind === 'double') {
      lines.forEach(function (r) {
        var y = r.y + r.h * 0.9 + pad * 0.5, a = r.x - pad * 0.5, b = r.x + r.w + pad * 0.5;
        ds.push(mfxLine(a, y, b, y, rough, rnd), mfxLine(a, y + thick * 2.4, b, y + thick * 2.4, rough, rnd));
      });
    } else if (kind === 'wavy') {
      var A = Math.max(1.5, thick * 0.8);
      lines.forEach(function (r) {
        var y = r.y + r.h * 0.92 + pad * 0.5, n = Math.max(2, Math.ceil((r.w + pad) / 6));
        ds.push('M' + (r.x - pad * 0.5).toFixed(1) + ' ' + y.toFixed(1) + ' q3 ' + (-A) + ' 6 0' + ' t6 0'.repeat(n - 1));
      });
    } else if (kind === 'cross') {
      x1 = u.x1 - pad; y1 = u.y1 - pad * 0.5; x2 = u.x2 + pad; y2 = u.y2 + pad * 0.5;
      ds.push(mfxLine(x1, y1, x2, y2, rough, rnd), mfxLine(x1, y2, x2, y1, rough, rnd));
    } else if (kind === 'arrow') {
      var dir = o.direction, L = o.arrowLen, hd = Math.max(8, thick * 3.2);
      var cx = (u.x1 + u.x2) / 2, cy = (u.y1 + u.y2) / 2, gap = pad + 6;
      var V = { left: [1, 0], right: [-1, 0], top: [0, 1], bottom: [0, -1] }[dir] || [1, 0];
      var ex = V[0] === 1 ? u.x1 - gap : V[0] === -1 ? u.x2 + gap : cx;
      var ey = V[1] === 1 ? u.y1 - gap : V[1] === -1 ? u.y2 + gap : cy;
      var sx = ex - V[0] * L, sy = ey - V[1] * L, px = -V[1], py = V[0];
      ds.push(mfxLine(sx, sy, ex, ey, rough * 0.6, rnd),
        'M' + (ex - V[0] * hd + px * hd * 0.55).toFixed(1) + ' ' + (ey - V[1] * hd + py * hd * 0.55).toFixed(1) +
        ' L' + ex.toFixed(1) + ' ' + ey.toFixed(1) +
        ' L' + (ex - V[0] * hd - px * hd * 0.55).toFixed(1) + ' ' + (ey - V[1] * hd - py * hd * 0.55).toFixed(1));
    } else if (kind === 'box') {
      x1 = u.x1 - pad; y1 = u.y1 - pad * 0.5; x2 = u.x2 + pad; y2 = u.y2 + pad * 0.5;
      ds.push(mfxLine(x1, y1, x2, y1, rough, rnd), mfxLine(x2, y1, x2, y2, rough, rnd), mfxLine(x2, y2, x1, y2, rough, rnd), mfxLine(x1, y2, x1, y1, rough, rnd));
    } else if (kind === 'bracket') {
      var bw = Math.min(12, (u.y2 - u.y1) * 0.25);
      x1 = u.x1 - pad; x2 = u.x2 + pad; y1 = u.y1 - pad * 0.5; y2 = u.y2 + pad * 0.5;
      ds.push(mfxLine(x1 + bw, y1, x1, y1, rough, rnd) + mfxLine(x1, y1, x1, y2, rough, rnd).replace(/^M/, 'L') + mfxLine(x1, y2, x1 + bw, y2, rough, rnd).replace(/^M/, 'L'));
      ds.push(mfxLine(x2 - bw, y1, x2, y1, rough, rnd) + mfxLine(x2, y1, x2, y2, rough, rnd).replace(/^M/, 'L') + mfxLine(x2, y2, x2 - bw, y2, rough, rnd).replace(/^M/, 'L'));
    }
    return ds;
  }
  function mfxPlay(node, frames, ms) {
    if (!node.animate) return Promise.resolve();
    var a = node.animate(frames, { duration: Math.max(1, ms), easing: 'ease-in-out', fill: 'forwards' });
    return a.finished.then(function () { return a; }, function () { return a; });
  }
  function mfxHost(el) {
    var p = el.parentElement;
    while (p && p !== document.body && getComputedStyle(p).display.indexOf('inline') === 0) p = p.parentElement;
    return p || document.body;
  }
  function bootMark(el) {
    if (el._uitm) return;
    el._uitm = true;
    var kind = String(el.getAttribute('kind') || 'highlight').trim().toLowerCase();
    if (MFX_KINDS.indexOf(kind) < 0) kind = 'highlight';
    var col = resolveColor(el.getAttribute('color')) || BRAND.yellow;
    var thick = mfxNum(el.getAttribute('thickness'), 3);
    var rough = Math.min(1, Math.max(0, mfxNum(el.getAttribute('rough'), 0.5)));
    var pad = mfxNum(el.getAttribute('padding'), 4);
    var speed = mfxNum(el.getAttribute('speed'), 600);
    var lineStyle = String(el.getAttribute('line-style') || 'solid').trim().toLowerCase();
    var animate = el.getAttribute('animate') !== 'false';
    var seedAttr = el.getAttribute('seed');
    var seed = seedAttr != null && seedAttr !== ''
      ? (/^\d+$/.test(seedAttr) ? parseInt(seedAttr, 10) : mfxHash(seedAttr))
      : mfxHash(kind + '|' + el.textContent);
    var dirAttr = String(el.getAttribute('direction') || 'left').trim().toLowerCase();
    var arrowLen = mfxNum(el.getAttribute('arrow-length'), 48);
    Array.prototype.slice.call(el.children).forEach(function (c) { if (c.classList.contains('uit-mfx-layer')) el.removeChild(c); });
    var layer = mk('span', 'uit-mfx-layer ' + (kind === 'highlight' ? 'uit-mfx-under' : 'uit-mfx-over'));
    layer.setAttribute('aria-hidden', 'true');
    el.appendChild(layer);
    el.classList.add('uit-mfx');
    if (kind === 'highlight') el.style.color = resolveColor(el.getAttribute('text-color')) || '#0C0D0C';
    var tok = 0, started = false;
    function render(anim) {
      var my = ++tok;
      while (layer.firstChild) layer.removeChild(layer.firstChild);
      var lines = mfxLines(el, layer.getBoundingClientRect());
      if (!lines.length) return false;
      var rnd = mfxRng(seed), total, seq = Promise.resolve();
      if (kind === 'highlight') {
        var nodes = lines.map(function (r) {
          var d = mk('div', 'uit-mfx-hl'), ey = r.h * 0.08;
          d.style.left = (r.x - pad) + 'px';
          d.style.top = (r.y - ey) + 'px';
          d.style.width = (r.w + pad * 2) + 'px';
          d.style.height = (r.h + ey * 2) + 'px';
          d.style.background = col;
          d.style.clipPath = rough > 0 ? mfxJagged(rough, rnd) : 'none';
          d.style.borderRadius = rough > 0 ? '0' : '3px';
          if (anim) d.style.transform = 'scaleX(0)';
          layer.appendChild(d);
          return d;
        });
        if (anim) {
          total = nodes.reduce(function (s, n) { return s + n.offsetWidth; }, 0) || 1;
          nodes.forEach(function (n) {
            seq = seq.then(function () {
              if (my !== tok) return;
              return mfxPlay(n, [{ transform: 'scaleX(0)' }, { transform: 'scaleX(1)' }], speed * n.offsetWidth / total)
                .then(function (a) { if (my === tok) { n.style.transform = ''; if (a && a.cancel) a.cancel(); } });
            });
          });
        }
        return true;
      }
      var ds = mfxPaths(kind, lines, { pad: pad, thick: thick, rough: rough, rnd: rnd, direction: dirAttr, arrowLen: arrowLen });
      var svg = document.createElementNS(MFX_NS, 'svg');
      layer.appendChild(svg);
      var dash = lineStyle === 'dashed' ? '10 7' : lineStyle === 'dotted' ? '0.1 ' + (thick * 2.6).toFixed(1) : 'none';
      var paths = ds.map(function (d) {
        var p = document.createElementNS(MFX_NS, 'path');
        p.setAttribute('fill', 'none'); p.setAttribute('stroke', col); p.setAttribute('stroke-width', thick);
        p.setAttribute('stroke-linecap', 'round'); p.setAttribute('stroke-linejoin', 'round'); p.setAttribute('d', d);
        svg.appendChild(p);
        return p;
      });
      if (!anim) { paths.forEach(function (p) { p.style.strokeDasharray = dash; }); return true; }
      var lens = paths.map(function (p) { return p.getTotalLength(); });
      total = lens.reduce(function (a, b) { return a + b; }, 0) || 1;
      paths.forEach(function (p, i) { p.style.strokeDasharray = lens[i]; p.style.strokeDashoffset = lens[i]; });
      paths.forEach(function (p, i) {
        seq = seq.then(function () {
          if (my !== tok) return;
          return mfxPlay(p, [{ strokeDashoffset: lens[i] }, { strokeDashoffset: 0 }], speed * lens[i] / total)
            .then(function (a) { if (my !== tok) return; p.style.strokeDasharray = dash; p.style.strokeDashoffset = '0'; if (a && a.cancel) a.cancel(); });
        });
      });
      return true;
    }
    function watch() {
      var host = mfxHost(el), last = host.getBoundingClientRect(), lw = last.width, lh = last.height, raf = 0;
      var relayout = function () {
        if (!el.isConnected) return;
        var r = host.getBoundingClientRect();
        if (Math.abs(r.width - lw) < 0.5 && Math.abs(r.height - lh) < 0.5) return;
        lw = r.width; lh = r.height;
        cancelAnimationFrame(raf);
        raf = requestAnimationFrame(function () { render(false); });
      };
      if (window.ResizeObserver) new ResizeObserver(relayout).observe(host);
      else window.addEventListener('resize', relayout);
    }
    function start() {
      if (started || !el.isConnected) return false;
      if (render(animate)) { started = true; watch(); return true; }
      return false;
    }
    if (window.IntersectionObserver) {
      var io = new IntersectionObserver(function (entries) {
        if (!el.isConnected) { io.disconnect(); return; }
        if (entries.some(function (e) { return e.isIntersecting; }) && start()) io.disconnect();
      }, { threshold: 0.01 });
      io.observe(el);
    } else requestAnimationFrame(start);
    el._uitmReplay = function () { if (started) render(true); else start(); };
  }
  function bootMarkIn(root) {
    if (!root || !root.querySelectorAll) return;
    root.querySelectorAll('mark-fx').forEach(function (m) {
      /* 其他元件自己處理的 mark-fx 不碰：ui-play 的腳本、ui-post 的效果標籤、ui-cards 與 ui-stream 的內容 */
      if (m.closest('ui-table, script-item, template, ui-post, ui-cards, ui-stream, ui-steps, ui-play')) return;
      bootMark(m);
    });
  }

  /* ---------- 啟動與 API ---------- */
  function boot() {
    qsa('.uit-wrap[data-uitp]').forEach(function (w) {
      try { initWrap(w); } catch (err) { console.error('[ui-table] 初始化失敗：', err); }
    });
    qsa('ui-flash').forEach(bootFlashBtn);
    bootTransIn(document);
  }
  function targets(target) {
    var els = !target ? qsa('.uit-wrap[data-uitp]') : typeof target === 'string' ? qsa(target) : [target];
    return els.map(function (el) { return el && (el._uitT || (el.closest && el.closest('.uit-wrap') && el.closest('.uit-wrap')._uitT)); }).filter(Boolean);
  }
  var API = {
    init: boot, config: CFG, colors: BRAND,
    expandAll: function (target, level) {
      var lv = parseInt(level, 10);
      targets(target).forEach(function (t) { t.nodes.forEach(function (n) { n.set(!lv || n.depth < lv, 'api'); }); });
    },
    collapseAll: function (target) { targets(target).forEach(function (t) { t.nodes.forEach(function (n) { n.set(false, 'api'); }); }); },
    showHidden: function (target) { return targets(target).reduce(function (s, t) { return s + showHiddenIn(t.wrap); }, 0); },
    flash: flash,
    stopFlash: function (id) { var c = findCell(id); if (c) stopFlash(c); },
    replayMark: function (el) { if (el && el._uitmReplay) el._uitmReplay(); }
  };
  global.UiTablePhp = API;
  if (!global.UiTable) global.UiTable = API;

  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', boot);
  else boot();
})(window);
