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

  /* <template frame="…">：內容包進 <ui-frame>，外框由 ui-frame.js 繪製；沒載入 ui-frame.js 時只提示一次 */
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
  if (customElements.get('ui-cards')) return;

  const PALETTE = {
    base: '#0C0D0C', shell: '#C6C7BD',
    vanilla: '#DBEDD8', yellow: '#E3D322',
    brave: '#4F8BFF',
    pink: '#FF91D7',
    /* 新色票 */
    red: '#EF6661',
    green: '#71CD76',
    blue: '#5DBAE8',
    violet: '#B484E8',
    gray: '#86877F',
    /* 新增色 */
    key: '#51DBCF',
    calm: '#A3C4BC',
    quiet: '#8EA4DE',
    sage:  '#96AE76',
    playful: '#FFA987',
    urgent: '#FF2E63',
    energetic: '#B6FF00',
    dreamy: '#C394CD',
    salmon: '#FFC88A',
    'bg-alternative': '#2D2D2D'
  };
  /* 新色票都偏亮，實心底一律用深色字 */
  const LIGHT_TEXT = new Set(['bg-alternative']);

  const SIZE_KEYS = ['label', 'note', 'tag', 'body', 'footer', 'badge', 'vertical'];

  const color = v => {
    if (!v) return '';
    const t = v.trim(), k = t.toLowerCase();
    return PALETTE[t] || PALETTE[k] || (k === 'base' ? '#0C0D0C' : t);
  };
  const num = (v, d) => { const n = parseFloat(v); return Number.isFinite(n) ? n : d; };
  const fs = v => {
    if (v == null) return '';
    const t = String(v).trim();
    if (!t) return '';
    return /^\d*\.?\d+$/.test(t) ? t + 'rem' : t;
  };
  const applySizes = (node, get) => {
    SIZE_KEYS.forEach(k => {
      const v = fs(get(k + '-size'));
      if (v) node.style.setProperty('--uic-fs-' + k, v);
    });
  };
  const textOn = v => {
    const k = (v || '').trim().toLowerCase();
    if (PALETTE[k]) return LIGHT_TEXT.has(k) ? PALETTE.vanilla : PALETTE.base;
    const m = /^#?([0-9a-f]{3}|[0-9a-f]{6})$/i.exec(k);
    if (!m) return PALETTE.base;
    let h = m[1];
    if (h.length === 3) h = [...h].map(x => x + x).join('');
    const [r, g, b] = [0, 2, 4].map(i => parseInt(h.substr(i, 2), 16) / 255);
    return (0.2126 * r + 0.7152 * g + 0.0722 * b) < 0.5 ? PALETTE.vanilla : PALETTE.base;
  };
  /* 標籤樣式：outline 空心 pill（預設）、fill 實心、soft 淡底、square 直角空心、dot 前置圓點、underline 底線 */
  const TAG_STYLES = ['outline', 'fill', 'soft', 'square', 'dot', 'underline'];
  const applyTagColor = (node, v) => {
    if (!v) return;
    node.style.setProperty('--uic-tag-c', color(v));
    node.style.setProperty('--uic-tag-on', textOn(v));
  };
  const applyBadgeColor = (node, v) => {
    if (!v) return;
    node.style.setProperty('--uic-badge-bg', color(v));
    node.style.setProperty('--uic-badge-fg', textOn(v));
  };
  const el = (tag, cls, text) => {
    const n = document.createElement(tag);
    if (cls) n.className = cls;
    if (text != null) n.textContent = text;
    return n;
  };
  /* ---------- 直排標題 ----------
     字數：每個中文字與全形標點算 1 個字；連續 1 到 3 位數字算 1 個字（縮在一格裡橫擺）；空白不算。
     連續 4 位以上數字、連續 3 個以上英文字母都不能直排。 */
  const vScan = text => {
    const t = String(text || '').replace(/\s+/g, '');
    let n = 0, err = '';
    for (const m of t.matchAll(/(\d+)|([A-Za-z]+)|([\s\S])/gu)) {
      if (m[1]) { if (m[1].length > 3) err = err || '連續數字「' + m[1] + '」超過 3 位'; n += 1; }
      else if (m[2]) { if (m[2].length >= 3) err = err || '連續英文字母「' + m[2] + '」有 3 個以上'; n += m[2].length; }
      else n += 1;
    }
    return { n, err };
  };
  /* 直排文字：數字縮在一格裡橫擺，英文字母站直 */
  const vFill = (node, text) => {
    const t = String(text || '').trim();
    let last = 0;
    for (const m of t.matchAll(/(\d{1,3})|([A-Za-z]{1,2})/g)) {
      if (m.index > last) node.append(t.slice(last, m.index));
      node.append(el('span', m[1] ? 'uic-tcy' : 'uic-up', m[0]));
      last = m.index + m[0].length;
    }
    if (last < t.length) node.append(t.slice(last));
    return node;
  };
  const iconEl = name => el('i', 'bi ' + (name.startsWith('bi-') ? name : 'bi-' + name));
  /* 角標：卡片與內容區共用 */
  const badgeEl = (text, icon) => {
    if (!text && !icon) return null;
    const bd = el('span', 'uic-badge');
    if (icon) bd.append(iconEl(icon.trim()));
    if (text) bd.append(el('span', null, text));
    else bd.classList.add('uic-badge-only');
    return bd;
  };
  /* border-width、hover-width 為 px 數字；hover-color 為品牌色名稱或色碼 */
  const applyBorder = (node, get) => {
    const bw = get('border-width'), hw = get('hover-width'), hc = get('hover-color');
    if (bw != null && bw !== '') node.style.setProperty('--uic-bw', num(bw, 1) + 'px');
    if (hw != null && hw !== '') node.style.setProperty('--uic-hw', num(hw, 0) + 'px');
    if (hc) node.style.setProperty('--uic-hc', color(hc));
  };
  const lineStyle = st => (st === 'none' ? 'none' : (['solid', 'dashed', 'dotted'].includes(st) ? st : 'solid'));
  const alertEl = id => el('div', 'alert alert-danger uic-alert', `找不到 id 為「${id}」的內容。`);
  /* 內容區主題關鍵字 → [組別, 值]；預設值（outline、plain、head-line、normal）等於不設定 */
  const THEME_TOKENS = {
    outline: ['frame', ''], 'top-bar': ['frame', 'top-bar'], double: ['frame', 'double'], corner: ['frame', 'corner'],
    plain: ['bg', ''], tint: ['bg', 'tint'], hatch: ['bg', 'hatch'], gold: ['bg', 'gold'],
    'head-line': ['head', ''], 'head-filled': ['head', 'filled'], 'head-tab': ['head', 'tab'], 'head-chip': ['head', 'chip'], 'head-under': ['head', 'under'],
    normal: ['size', ''], compact: ['size', 'compact'],
    electric: ['fx', 'electric'], pulse: ['fx', 'pulse'], 'no-fx': ['fx', '']
  };

  /* 卡片相框 frame：只用在沒有跨欄、跨列的卡片 */
  const FRAMES = ['map', 'hatch', 'cross', 'dots', 'checker', 'icons'];
  const FRAME_JS = new Set(['map', 'icons']);   /* 需要依卡片大小排版的相框 */

  const cloneOf = id => {
    const src = id ? document.getElementById(id) : null;
    if (!src) return null;
    if (src.localName === 'template') return uifWrap(src, src.content.cloneNode(true));
    const node = src.cloneNode(true);
    node.removeAttribute('id');
    uivShow(node);
    return node;
  };

  /* ---------- 樣式 ---------- */
  const variantCSS = Object.entries(PALETTE)
    .filter(([k]) => k !== 'base')
    .map(([k, v]) => `ui-cards .uic-btn.uic-v-${k}{background:${v};color:${LIGHT_TEXT.has(k) ? PALETTE.vanilla : PALETTE.base};}`)
    .join('\n');

  /* 實心外觀：底色取 --uic-fill，文字色取 --uic-on；卡片樣式與選中樣式共用同一組規則 */
  const filledCSS = sel => `
${sel}{background:var(--uic-fill);border-color:var(--uic-fill);color:var(--uic-on);}
${sel} .uic-label,
${sel} .uic-note,
${sel} .uic-foot{color:var(--uic-on);}
${sel} .uic-media{color:var(--uic-icon, var(--uic-on));}
${sel} .uic-tag{--uic-tag-def:var(--uic-on);--uic-tag-on-def:var(--uic-fill);}
${sel} .uic-foot{border-top-color:var(--uic-on);}
${sel} .uic-frame{--uic-fc-def:var(--uic-on);}
${sel} .uic-frame[data-k="map"]{--fc2:var(--uic-fc2, var(--uic-fill));}`;
  const SEL_FILLED = 'ui-cards card-item[data-style="filled"]';
  const SEL_FILLED_LABEL = `${'ui-cards card-item[data-style="filled"]'} .uic-label,${'ui-cards card-item[data-style="filled"]'} .uic-vlabel{color:var(--uic-label-c, var(--uic-on));}
ui-cards[active-style="filled"] card-item[data-active] .uic-vlabel{color:var(--uic-on);}`;
  const SEL_ACTIVE_FILLED = 'ui-cards[active-style="filled"] card-item[data-active]';

  const CSS = `
ui-cards{display:block;color:${PALETTE.shell};font-size:1rem;}
ui-cards:not([data-ready]){visibility:hidden;}
ui-cards .uic-title{font-size:var(--uic-fs-title, 1.2rem);font-weight:700;color:var(--uic-title-c, ${PALETTE.violet});margin:0 0 16px 0;}
ui-cards .uic-wrap{display:grid;gap:var(--uic-gap);align-items:start;box-sizing:border-box;}
ui-cards .uic-wrap.uic-side{grid-template-columns:var(--uic-pcols);}
ui-cards .uic-wrap.uic-side.uic-nopanel{grid-template-columns:minmax(0,1fr);}
ui-cards .uic-nopanel .uic-panel{display:none;}
ui-cards[bordered] .uic-wrap{border:1px solid ${PALETTE.shell};border-radius:8px;padding:16px;}

ui-cards .uic-grid{display:grid;grid-template-columns:repeat(var(--uic-cols),minmax(0,1fr));grid-auto-rows:var(--uic-rowh, auto);gap:var(--uic-gap);min-width:0;}
/* dense：後面的小卡片往前補空格，畫面順序可能和 HTML 順序不同 */
ui-cards[dense] .uic-grid{grid-auto-flow:row dense;}

ui-cards card-detail,ui-cards card-back{display:none;}
ui-cards card-item{position:relative;display:flex;flex-direction:column;min-height:var(--uic-minh);border:var(--uic-bw, 1px) solid var(--uic-c);border-radius:var(--uic-radius);background:${PALETTE.base};color:${PALETTE.shell};box-sizing:border-box;overflow:hidden;text-align:var(--uic-align);}
ui-cards[media-position="left"] card-item[data-media]{display:grid;grid-template-columns:var(--uic-mw) minmax(0,1fr);grid-template-rows:1fr auto;}
ui-cards[media-position="left"] card-item[data-media] .uic-media{grid-row:1 / -1;}
ui-cards[media-position="left"] card-item[data-media] .uic-main,
ui-cards[media-position="left"] card-item[data-media] .uic-foot{grid-column:2;}

ui-cards .uic-media{display:flex;align-items:center;justify-content:var(--uic-jc);color:var(--uic-icon, var(--uic-c));font-size:var(--uic-isize);line-height:1;padding:var(--uic-pad) var(--uic-pad) 0 var(--uic-pad);}
ui-cards[media-position="left"] .uic-media{padding:var(--uic-pad) 0 var(--uic-pad) var(--uic-pad);justify-content:center;}
ui-cards .uic-media.uic-img{padding:0;height:var(--uic-mh);}
ui-cards[media-position="left"] .uic-media.uic-img{height:auto;min-height:100%;}
ui-cards .uic-media img{width:100%;height:100%;object-fit:cover;display:block;}
/* 跨兩列以上、圖片在上方：多出來的高度給圖片，文字區維持內容高度 */
ui-cards:not([media-position="left"]) card-item[data-span-row] > .uic-media.uic-img{flex:1 1 auto;height:auto;min-height:var(--uic-mh);position:relative;}
ui-cards:not([media-position="left"]) card-item[data-span-row] > .uic-media.uic-img img{position:absolute;inset:0;}
ui-cards:not([media-position="left"]) card-item[data-span-row][data-media] > .uic-media.uic-img ~ .uic-main{flex:0 0 auto;}

/* 標題列：media-position="inline" 時圖示與標題同一行；meta 是右側小字；有標題列時角標也排在列內 */
ui-cards .uic-chead{display:flex;align-items:center;gap:10px;min-width:0;}
ui-cards .uic-chead .uic-label{flex:1 1 auto;min-width:0;}
ui-cards .uic-hicon{flex:none;display:inline-flex;align-items:center;justify-content:center;width:2.1em;height:2.1em;border:1px solid #2C2D2B;border-radius:8px;color:var(--uic-icon, var(--uic-c));font-size:var(--uic-fs-label, 1.1rem);line-height:1;overflow:hidden;}
ui-cards .uic-hicon img{width:100%;height:100%;object-fit:cover;display:block;}
ui-cards .uic-meta{flex:none;color:${PALETTE.gray};font-size:0.85rem;white-space:nowrap;}
ui-cards .uic-chead .uic-badge{position:static;flex:none;}
ui-cards .uic-main{flex:1 1 auto;padding:var(--uic-pad);display:flex;flex-direction:column;gap:6px;min-width:0;}
ui-cards .uic-label{font-size:var(--uic-fs-label, 1.1rem);font-weight:700;line-height:1.4;color:var(--uic-label-c, var(--uic-label-g, var(--uic-c)));}
/* 直排標題：卡片側邊的一條直欄（預設在左側，vertical-side="right" 在右側） */
ui-cards card-item[data-vlabel]{display:grid;grid-template-columns:auto minmax(0,1fr);align-content:stretch;}
ui-cards card-item[data-vlabel="right"]{grid-template-columns:minmax(0,1fr) auto;}
ui-cards card-item[data-vlabel] > :not(.uic-vlabel):not(.uic-back){grid-column:2;}
ui-cards card-item[data-vlabel="right"] > :not(.uic-vlabel):not(.uic-back){grid-column:1;}
ui-cards card-item[data-vlabel] > .uic-vlabel{grid-column:1;}
ui-cards card-item[data-vlabel="right"] > .uic-vlabel{grid-column:2;}
ui-cards .uic-vlabel{writing-mode:vertical-rl;text-orientation:mixed;font-size:var(--uic-fs-vertical, 1.6rem);font-weight:700;line-height:1.2;letter-spacing:0.18em;color:var(--uic-label-c, var(--uic-label-g, var(--uic-c)));padding:var(--uic-pad) 0 var(--uic-pad) var(--uic-pad);text-align:start;}
ui-cards card-item[data-vlabel="right"] > .uic-vlabel{padding:var(--uic-pad) var(--uic-pad) var(--uic-pad) 0;}
ui-cards .uic-vlabel .uic-tcy{text-combine-upright:all;}
ui-cards .uic-vlabel .uic-up{text-orientation:upright;}
/* 直排檢查不通過：整組卡片不顯示 */
ui-cards[data-error]{visibility:hidden;}
ui-cards .uic-note{font-size:var(--uic-fs-note, 0.85rem);line-height:1.5;color:${PALETTE.brave};}
ui-cards .uic-tags{display:flex;flex-wrap:wrap;gap:6px;justify-content:var(--uic-jc);}
ui-cards .uic-tag{--tg:var(--uic-tag-c, var(--uic-tag-def, ${PALETTE.blue}));--tg-on:var(--uic-tag-on, var(--uic-tag-on-def, ${PALETTE.base}));font-size:var(--uic-fs-tag, 0.75rem);line-height:1.5;border:1px solid var(--tg);color:var(--tg);border-radius:999px;padding:1px 8px;}
ui-cards .uic-tags[data-tstyle="fill"] .uic-tag{background:var(--tg);color:var(--tg-on);}
ui-cards .uic-tags[data-tstyle="soft"] .uic-tag{background:color-mix(in srgb,var(--tg) 18%,${PALETTE.base});border-color:color-mix(in srgb,var(--tg) 40%,${PALETTE.base});}
ui-cards .uic-tags[data-tstyle="square"] .uic-tag{border-radius:4px;}
ui-cards .uic-tags[data-tstyle="dot"] .uic-tag{display:inline-flex;align-items:center;gap:6px;border-color:transparent;color:inherit;padding:1px 4px;}
ui-cards .uic-tags[data-tstyle="dot"] .uic-tag::before{content:'';flex:none;width:0.55em;height:0.55em;border-radius:50%;background:var(--tg);}
ui-cards .uic-tags[data-tstyle="underline"] .uic-tag{border-width:0 0 2px 0;border-radius:0;padding:0 2px;}
ui-cards .uic-body{font-size:var(--uic-fs-body, 0.95rem);line-height:1.7;}
ui-cards .uic-body > :first-child{margin-top:0;}
ui-cards .uic-body > :last-child{margin-bottom:0;}
ui-cards .uic-foot{border-top:var(--uic-div);padding:10px var(--uic-pad);font-size:var(--uic-fs-footer, 0.85rem);color:${PALETTE.brave};}
ui-cards .uic-badge{position:absolute;top:8px;right:8px;z-index:1;display:inline-flex;align-items:center;gap:4px;background:var(--uic-badge-bg, ${PALETTE.red});color:var(--uic-badge-fg, ${PALETTE.vanilla});font-size:var(--uic-fs-badge, 0.75rem);font-weight:700;line-height:1.5;border-radius:999px;padding:1px 8px;}
/* 角標浮在卡片右上角時，內容區頂端多留一列的高度，避免遮住第一行文字 */
ui-cards card-item.uic-has-badge > .uic-main:first-child{padding-top:max(var(--uic-pad), calc(var(--uic-fs-badge, 0.75rem) * 2 + 16px));}
ui-cards card-item > .uic-back.uic-has-badge,
ui-cards card-item.uic-has-badge > .uic-back{padding-top:max(var(--uic-pad), calc(var(--uic-fs-badge, 0.75rem) * 2 + 16px));}
/* 背面有自己的角標時，翻面後隱藏正面角標 */
ui-cards card-item[data-flipped][data-back-badge] > .uic-badge{display:none;}
ui-cards .uic-badge .bi{line-height:1;}
ui-cards .uic-badge.uic-badge-only{justify-content:center;width:2em;height:2em;padding:0;}

ui-cards card-item[data-click]{cursor:pointer;}
ui-cards card-item[data-click]:hover,
ui-cards[hover-all] card-item:not([disabled]):hover{border-color:var(--uic-hc, ${PALETTE.vanilla});outline:var(--uic-hw, 0px) solid var(--uic-hc, ${PALETTE.vanilla});outline-offset:calc(var(--uic-hw, 0px) * -1);}
ui-cards card-item[data-active]{border-color:var(--uic-accent);box-shadow:0 0 0 2px var(--uic-accent);}
ui-cards card-item[disabled]{border-style:dashed;cursor:not-allowed;filter:grayscale(1);}

/* 翻面：背面平時隱藏；翻面後只留背面、角標與倒數條 */
ui-cards card-item[data-flip]{cursor:pointer;}
ui-cards card-item[data-flip]:focus-visible{outline:2px solid ${PALETTE.vanilla};outline-offset:2px;}
ui-cards card-item > .uic-back{display:none;padding:var(--uic-pad);grid-column:1 / -1;grid-row:1 / -1;}
ui-cards card-item[data-flipped] > :not(.uic-back):not(.uic-badge):not(.uic-flipbar):not(.uic-deck-count):not(.uic-frame){display:none;}
ui-cards card-item[data-flipped] > .uic-back{display:block;}
ui-cards card-item[data-flip-anim="fade"][data-flipped] > .uic-back,
ui-cards card-item[data-flip-anim="fade"].uic-unflip > *{animation:uic-fade .35s ease;}
ui-cards card-item[data-flip-anim="slide"][data-flipped] > .uic-back,
ui-cards card-item[data-flip-anim="slide"].uic-unflip > *{animation:uic-slide .35s ease;}
ui-cards .uic-flip-hint{font-size:0.75rem;color:${PALETTE.brave};margin:10px 0 0 0;}
ui-cards .uic-flipbar{position:absolute;left:0;right:0;bottom:0;height:3px;background:var(--uic-flipbar, var(--uic-c));transform-origin:left center;animation:uic-count linear forwards;}
/* 翻面牌組（flip-deck）：同一格疊放多張卡片，只顯示目前這張；格子高度取最高的一張，換張時版面不跳動 */
ui-cards .uic-deck{display:grid;min-width:0;}
ui-cards .uic-deck > card-item{grid-area:1 / 1;min-width:0;}
ui-cards .uic-deck > card-item:not([data-deck-on]){visibility:hidden;}
ui-cards .uic-deck-count{position:absolute;right:10px;bottom:9px;z-index:1;font-size:0.7rem;line-height:1;color:${PALETTE.gray};pointer-events:none;}
ui-cards card-item[data-style="filled"] .uic-deck-count{color:var(--uic-on);}
@keyframes uic-fade{from{opacity:0}to{opacity:1}}
@keyframes uic-slide{from{opacity:0;transform:translateX(16px)}to{opacity:1;transform:none}}
@keyframes uic-count{from{transform:scaleX(1)}to{transform:scaleX(0)}}

${SEL_FILLED}{--uic-fill:var(--uic-c);--uic-on:var(--uic-c-on, ${PALETTE.base});}
${SEL_ACTIVE_FILLED}{--uic-fill:var(--uic-accent);--uic-on:var(--uic-accent-on, ${PALETTE.base});}
${filledCSS(SEL_FILLED)}
${filledCSS(SEL_ACTIVE_FILLED)}
${SEL_FILLED_LABEL}
ui-cards card-item[data-style="plain"]{border-color:transparent;background:transparent;}
/* 斜線底紋：畫在卡片底色與內容之間，不影響點擊 */
ui-cards card-item[data-stripes]{isolation:isolate;}
ui-cards card-item[data-stripes]::before{content:'';position:absolute;inset:0;z-index:-1;pointer-events:none;border-radius:inherit;opacity:var(--uic-so, 0.12);background:repeating-linear-gradient(var(--uic-sa, 45deg),var(--uic-sc, var(--uic-sc-def, var(--uic-c))) 0 var(--uic-sw, 2px),transparent 0 var(--uic-sp, 12px));}
ui-cards card-item[data-style="filled"][data-stripes]::before{--uic-sc-def:var(--uic-on);}

ui-cards .uic-panel{position:relative;min-width:0;border:1px solid ${PALETTE.shell};border-radius:8px;padding:16px;box-sizing:border-box;}
ui-cards .uic-panel.uic-has-badge .uic-head{padding-right:var(--uic-pbadge-w, 96px);}
ui-cards .uic-panel.uic-has-badge .uic-head:empty + .uic-pbody{padding-right:var(--uic-pbadge-w, 96px);}
ui-cards .uic-side .uic-panel{position:sticky;top:16px;}
ui-cards .uic-head{font-size:var(--uic-fs-head, 1.1rem);font-weight:700;color:var(--uic-head-c, ${PALETTE.violet});margin:0 0 12px 0;padding:0 0 8px 0;border-bottom:1px solid var(--uic-head-line, var(--uic-head-c, ${PALETTE.violet}));}
ui-cards[panel-title-line="none"] .uic-head{border-bottom:none;padding-bottom:0;}
ui-cards .uic-head:empty{display:none;}
ui-cards .uic-pbody{line-height:1.7;}
ui-cards .uic-pbody > :first-child{margin-top:0;}
ui-cards .uic-pbody > :last-child{margin-bottom:0;}
ui-cards .uic-ph{color:${PALETTE.brave};font-size:0.95rem;text-align:center;border:1px dashed ${PALETTE.brave};border-radius:8px;padding:24px 16px;}
/* ══ 內容區主題 theme：外框 frame、底色 bg、標題 head、密度 size、特效 fx，各組各取一個 ══ */
ui-cards .uic-panel{--uic-pac:var(--uic-head-c, ${PALETTE.violet});--uic-pac-on:#0C0D0C;--uic-pad-y:16px;--uic-pad-x:16px;}
ui-cards .uic-panel .uic-head{color:var(--uic-pac);border-bottom-color:var(--uic-head-line, var(--uic-pac));}
ui-cards .uic-panel > .uic-head,ui-cards .uic-panel > .uic-pbody{position:relative;z-index:1;}
ui-cards .uic-panel > .uic-badge{z-index:3;}
/* 外框 */
ui-cards .uic-panel[data-frame="top-bar"]{border:1px solid #3A3B38;border-top:4px solid var(--uic-pac);border-radius:4px 4px 8px 8px;}
ui-cards .uic-panel[data-frame="double"]{border:3px double var(--uic-pac);}
ui-cards .uic-panel[data-frame="corner"]{border-color:transparent;border-radius:0;--uic-pad-y:20px;--uic-pad-x:20px;padding:20px;}
ui-cards .uic-panel[data-frame="corner"]::before{content:'';position:absolute;inset:0;pointer-events:none;z-index:0;background:
  linear-gradient(var(--uic-pac),var(--uic-pac)) top left/40px 3px no-repeat,linear-gradient(var(--uic-pac),var(--uic-pac)) top left/3px 40px no-repeat,
  linear-gradient(var(--uic-pac),var(--uic-pac)) top right/40px 3px no-repeat,linear-gradient(var(--uic-pac),var(--uic-pac)) top right/3px 40px no-repeat,
  linear-gradient(var(--uic-pac),var(--uic-pac)) bottom left/40px 3px no-repeat,linear-gradient(var(--uic-pac),var(--uic-pac)) bottom left/3px 40px no-repeat,
  linear-gradient(var(--uic-pac),var(--uic-pac)) bottom right/40px 3px no-repeat,linear-gradient(var(--uic-pac),var(--uic-pac)) bottom right/3px 40px no-repeat;}
/* 底色（不透明，強調色與底色混合） */
ui-cards .uic-panel[data-bg="tint"]{background:color-mix(in srgb,var(--uic-pac) 13%,#0C0D0C);}
ui-cards .uic-panel[data-bg="hatch"]{background:repeating-linear-gradient(135deg,#0C0D0C 0 10px,color-mix(in srgb,var(--uic-pac) 9%,#0C0D0C) 10px 20px);}
/* 金箔：與 info-region 的 ir-gold 相同，會蓋掉外框與顏色 */
ui-cards .uic-panel[data-bg="gold"]{--uic-pac:#C9973F;--uic-pac-on:#0C0D0C;background:linear-gradient(150deg,#1A1200 0%,#2E2000 40%,#1F1700 70%,#1A1200 100%);border:1px solid rgba(185,140,55,0.82);border-left:4px solid #C9973F;border-radius:6px;color:#EFD9A2;}
ui-cards .uic-panel[data-bg="gold"]::before{content:'';position:absolute;inset:0;border-radius:inherit;pointer-events:none;z-index:0;background:linear-gradient(102deg,#000000 25%,#2B2008 50%,#000000 75%);background-size:200% 100%;mix-blend-mode:screen;animation:uic-gold-shimmer 4s ease-in-out infinite;}
@keyframes uic-gold-shimmer{0%{background-position:-60% center}100%{background-position:160% center}}
ui-cards .uic-panel[data-bg="gold"] .uic-head{color:#E3C27A;border-bottom-color:#C9973F;}
ui-cards .uic-panel[data-bg="gold"] .uic-ph{color:#E3C27A;border-color:#C9973F;}
/* 標題 */
ui-cards .uic-panel[data-head="filled"] .uic-head{background:var(--uic-pac);color:var(--uic-pac-on);border-bottom:0;margin:calc(var(--uic-pad-y) * -1) calc(var(--uic-pad-x) * -1) 14px;padding:10px var(--uic-pad-x);border-radius:7px 7px 0 0;}
ui-cards .uic-panel[data-frame="corner"][data-head="filled"] .uic-head{border-radius:0;}
ui-cards .uic-panel[data-bg="gold"][data-head="filled"] .uic-head{color:#0C0D0C;border-radius:0 5px 0 0;}
ui-cards .uic-panel[data-head="tab"]:has(> .uic-head:not(:empty)){margin-top:18px;}
ui-cards .uic-panel[data-head="tab"] .uic-head{position:absolute;left:12px;top:-15px;margin:0;padding:3px 12px;font-size:0.95rem;line-height:1.4;border:0;border-radius:6px 6px 0 0;background:var(--uic-pac);color:var(--uic-pac-on);}
ui-cards .uic-panel[data-head="tab"] .uic-pbody{padding-top:10px;}
ui-cards .uic-panel[data-head="tab"][style*="max-height"] .uic-head{position:static;display:inline-block;margin:0 0 12px;}
ui-cards .uic-panel[data-head="tab"][style*="max-height"]{margin-top:0;}
ui-cards .uic-panel[data-head="chip"] .uic-head{display:inline-block;border:1.5px solid var(--uic-pac);border-radius:999px;padding:1px 14px;font-size:0.95rem;}
ui-cards .uic-panel[data-head="under"] .uic-head{display:inline-block;border-bottom:3px solid var(--uic-pac);padding:0 0 4px;}
ui-cards .uic-panel[data-head="chip"]:not(.uic-has-badge) .uic-head:empty + .uic-pbody,ui-cards .uic-panel[data-head="under"] .uic-head:empty + .uic-pbody{padding-right:0;}
/* 密度 */
ui-cards .uic-panel[data-size="compact"]{--uic-pad-y:10px;--uic-pad-x:12px;padding:10px 12px;font-size:0.92rem;}
ui-cards .uic-panel[data-size="compact"] .uic-pbody{line-height:1.55;}
ui-cards .uic-panel[data-size="compact"] .uic-head{font-size:1rem;margin-bottom:8px;padding-bottom:6px;}
ui-cards .uic-panel[data-size="compact"][data-head="filled"] .uic-head{padding:7px 12px;margin-bottom:10px;}
ui-cards .uic-panel[data-size="compact"][data-head="chip"] .uic-head,ui-cards .uic-panel[data-size="compact"][data-head="tab"] .uic-head{padding:1px 12px;}
ui-cards .uic-panel[data-size="compact"][data-frame="corner"]{--uic-pad-y:14px;--uic-pad-x:14px;padding:14px;}
/* 特效：electric 電流（與 info-region 相同）、pulse 外圈呼吸光 */
@property --uic-fx-angle{syntax:'<angle>';inherits:false;initial-value:0deg;}
@keyframes uic-fx-spin{to{--uic-fx-angle:360deg;}}
@keyframes uic-fx-glow{0%,100%{box-shadow:0 0 10px var(--uic-fx-dim)}7%{box-shadow:0 0 22px var(--uic-fx-edge)}9%{box-shadow:0 0 6px var(--uic-fx-dim)}12%{box-shadow:0 0 28px var(--uic-fx-core)}16%{box-shadow:0 0 12px var(--uic-fx-edge)}55%{box-shadow:0 0 10px var(--uic-fx-dim)}58%{box-shadow:0 0 20px var(--uic-fx-edge)}60%{box-shadow:0 0 8px var(--uic-fx-dim)}}
@keyframes uic-fx-bolt{0%,100%{background:var(--uic-fx-core)}7%{background:var(--uic-fx-dim)}9%{background:var(--uic-fx-core)}12%{background:var(--uic-fx-edge)}15%{background:var(--uic-fx-core)}56%{background:var(--uic-fx-core)}58%{background:var(--uic-fx-dim)}61%{background:var(--uic-fx-core)}}
ui-cards .uic-panel[data-fx="electric"]{--uic-fx-edge:var(--uic-pac);--uic-fx-dim:color-mix(in srgb,var(--uic-pac) 45%,#000000);--uic-fx-core:#DBEDD8;animation:uic-fx-glow 3.6s linear infinite;}
ui-cards .uic-panel[data-fx="electric"][data-bg="gold"]{--uic-fx-dim:#6B4F12;}
ui-cards .uic-panel[data-fx="electric"]::after{content:'';position:absolute;inset:0;padding:2px;border-radius:inherit;pointer-events:none;z-index:2;background:conic-gradient(from var(--uic-fx-angle,0deg),var(--uic-fx-dim) 0deg,var(--uic-fx-dim) 190deg,var(--uic-fx-edge) 270deg,var(--uic-fx-core) 335deg,var(--uic-fx-dim) 360deg);-webkit-mask:linear-gradient(#000 0 0) content-box,linear-gradient(#000 0 0);-webkit-mask-composite:xor;mask:linear-gradient(#000 0 0) content-box,linear-gradient(#000 0 0);mask-composite:exclude;animation:uic-fx-spin 2.6s linear infinite;}
ui-cards .uic-fx-bolt{position:absolute;top:10px;right:12px;width:11px;height:18px;z-index:3;pointer-events:none;background:var(--uic-fx-core);clip-path:polygon(62% 0,8% 56%,44% 56%,30% 100%,92% 38%,56% 38%);animation:uic-fx-bolt 3.6s linear infinite;}
ui-cards .uic-panel.uic-has-badge .uic-fx-bolt,ui-cards .uic-panel[data-head="filled"] .uic-fx-bolt{top:auto;bottom:10px;}
ui-cards .uic-panel[data-fx="electric"]:not(.uic-has-badge):not([data-head="filled"]) .uic-head{padding-right:28px;}
ui-cards .uic-panel[data-fx="electric"][data-head="chip"]:not(.uic-has-badge) .uic-head,ui-cards .uic-panel[data-fx="electric"][data-head="tab"] .uic-head{padding-right:14px;}
@keyframes uic-fx-pulse{0%,100%{box-shadow:0 0 0 0 color-mix(in srgb,var(--uic-pac) 70%,#0C0D0C)}50%{box-shadow:0 0 0 6px color-mix(in srgb,var(--uic-pac) 25%,#0C0D0C)}}
ui-cards .uic-panel[data-fx="pulse"]{animation:uic-fx-pulse 2.4s ease-in-out infinite;}
/* ══ 卡片相框 frame：卡片內縮一個框寬，相框層鋪在內縮的那一圈；1px 外框線保留在最外面 ══ */
ui-cards card-item[data-frame]{padding:var(--uic-fw, 12px);}
ui-cards .uic-frame{position:absolute;inset:0;z-index:2;pointer-events:none;border-radius:inherit;
  --fc:var(--uic-fc, var(--uic-fc-def, var(--uic-c)));--fc2:var(--uic-fc2, transparent);}
ui-cards card-item[data-frame] .uic-badge:not(.uic-chead .uic-badge){top:calc(var(--uic-fw, 12px) + 8px);right:calc(var(--uic-fw, 12px) + 8px);}
ui-cards card-item[data-frame] > .uic-flipbar{left:var(--uic-fw, 12px);right:var(--uic-fw, 12px);bottom:var(--uic-fw, 12px);}
ui-cards card-item[data-frame] > .uic-deck-count{right:calc(var(--uic-fw, 12px) + 10px);bottom:calc(var(--uic-fw, 12px) + 9px);}
/* 紋理類：整片紋理挖空中間，只留外圈；空隙露出卡片本身的底色，可用 frame-color-2 指定底色 */
ui-cards .uic-frame[data-k="hatch"],ui-cards .uic-frame[data-k="cross"],ui-cards .uic-frame[data-k="dots"],ui-cards .uic-frame[data-k="checker"]{box-sizing:border-box;padding:var(--uic-fw, 12px);
  -webkit-mask:linear-gradient(#000 0 0) content-box,linear-gradient(#000 0 0);-webkit-mask-composite:xor;mask:linear-gradient(#000 0 0) content-box,linear-gradient(#000 0 0);mask-composite:exclude;}
ui-cards .uic-frame[data-k="hatch"]{background:repeating-linear-gradient(45deg,var(--fc) 0 calc(var(--uic-fw, 12px) * 0.25),var(--fc2) 0 calc(var(--uic-fw, 12px) * 0.66));}
ui-cards .uic-frame[data-k="cross"]{background:repeating-linear-gradient(45deg,var(--fc) 0 calc(var(--uic-fw, 12px) * 0.17),transparent 0 calc(var(--uic-fw, 12px) * 0.66)),repeating-linear-gradient(-45deg,var(--fc) 0 calc(var(--uic-fw, 12px) * 0.17),var(--fc2) 0 calc(var(--uic-fw, 12px) * 0.66));}
ui-cards .uic-frame[data-k="dots"]{background:radial-gradient(circle,var(--fc) calc(var(--uic-fw, 12px) * 0.16),var(--fc2) calc(var(--uic-fw, 12px) * 0.16 + 0.5px)) 0 0 / calc(var(--uic-fw, 12px) / 2) calc(var(--uic-fw, 12px) / 2) round;}
ui-cards .uic-frame[data-k="checker"]{background:conic-gradient(var(--fc) 25%,var(--fc2) 0 50%,var(--fc) 0 75%,var(--fc2) 0) 0 0 / calc(var(--uic-fw, 12px) / 2) calc(var(--uic-fw, 12px) / 2) round;}
/* map 地圖框：四角實心方塊，四邊為兩色交替的色段，每段中央一個反色圓點；段數依邊長自動計算 */
ui-cards .uic-frame[data-k="map"]{--fc2:var(--uic-fc2, #2D2D2D);}
ui-cards .uic-fm-c{position:absolute;width:var(--uic-fw, 12px);height:var(--uic-fw, 12px);background:var(--fc);}
ui-cards .uic-fm-tl{top:0;left:0;}
ui-cards .uic-fm-tr{top:0;right:0;}
ui-cards .uic-fm-bl{bottom:0;left:0;}
ui-cards .uic-fm-br{bottom:0;right:0;}
ui-cards .uic-fm-s{position:absolute;display:flex;}
ui-cards .uic-fm-t,ui-cards .uic-fm-b{left:var(--uic-fw, 12px);right:var(--uic-fw, 12px);height:var(--uic-fw, 12px);}
ui-cards .uic-fm-t{top:0;}
ui-cards .uic-fm-b{bottom:0;}
ui-cards .uic-fm-l,ui-cards .uic-fm-r{top:var(--uic-fw, 12px);bottom:var(--uic-fw, 12px);width:var(--uic-fw, 12px);flex-direction:column;}
ui-cards .uic-fm-l{left:0;}
ui-cards .uic-fm-r{right:0;}
ui-cards .uic-fm-s > i{flex:1 1 0;min-width:0;min-height:0;display:flex;align-items:center;justify-content:center;background:var(--fc2);}
ui-cards .uic-fm-s > i:nth-child(even){background:var(--fc);}
ui-cards .uic-fm-s > i::after{content:'';flex:none;width:calc(var(--uic-fw, 12px) * 0.4);height:calc(var(--uic-fw, 12px) * 0.4);border-radius:50%;background:var(--fc);}
ui-cards .uic-fm-s > i:nth-child(even)::after{background:var(--fc2);}
/* icons 圖示框：圖示排在外圈中線上，四角各一個；第二色交替 */
ui-cards .uic-frame[data-k="icons"] > .bi{position:absolute;display:block;font-size:var(--uic-fw, 12px);line-height:1;color:var(--fc);transform:translate(-50%,-50%);}
ui-cards .uic-frame[data-k="icons"] > .bi::before{display:block;vertical-align:0;}
ui-cards .uic-frame[data-k="icons"] > .bi.uic-fi-2{color:var(--uic-fc2, var(--fc));}
ui-cards .uic-alert{background:${PALETTE.base};border:1px solid ${PALETTE.red};color:${PALETTE.red};border-radius:6px;padding:12px 16px;margin:0;font-size:0.95rem;}

ui-cards .uic-btn{display:inline-flex;align-items:center;gap:6px;border:2px solid transparent;border-radius:6px;padding:6px 14px;margin:4px 8px 4px 0;font-size:0.95rem;font-weight:600;line-height:1.4;cursor:pointer;text-decoration:none;}
ui-cards .uic-btn:hover{border-color:${PALETTE.vanilla};}
ui-cards .uic-btn.uic-on{border-color:${PALETTE.vanilla};box-shadow:0 0 0 2px ${PALETTE.vanilla};}
ui-cards .uic-btn[disabled]{cursor:not-allowed;filter:grayscale(1);}
${variantCSS}
`;

  (function injectStyle() {
    if (document.getElementById('ui-cards-style')) return;
    const s = el('style');
    s.id = 'ui-cards-style';
    s.textContent = CSS;
    (document.head || document.documentElement).appendChild(s);
  })();


  /* ══ 蓋章 stamp：只用在一般卡片的正面（翻面卡片、翻面牌組不適用）。
     點擊卡片或呼叫 stamp() 時，章落在卡片正中央；墨跡效果同 ui-play 的 stamp-fx，沒有聲音 ══ */
  const STAMP_CSS = `
ui-cards .uic-stamp{position:absolute;left:50%;top:50%;z-index:4;box-sizing:border-box;padding:3px;border-style:solid;white-space:nowrap;line-height:1.2;font-weight:700;
  pointer-events:none;-webkit-mask-size:100% 100%;mask-size:100% 100%;}
ui-cards .uic-stamp-in{display:flex;align-items:center;justify-content:center;box-sizing:border-box;width:100%;height:100%;}
`;
  const stampStyle = el('style'); stampStyle.textContent = STAMP_CSS; (document.head || document.documentElement).appendChild(stampStyle);

  const stampRng = seed => {
    let a = seed >>> 0;
    return () => { a = (a + 0x6D2B79F5) | 0; let t = Math.imul(a ^ (a >>> 15), 1 | a); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
  };
  const stampHash = s => { let h = 2166136261; for (let i = 0; i < s.length; i++) { h ^= s.charCodeAt(i); h = Math.imul(h, 16777619); } return h >>> 0; };
  const stampNoise = (w, h, cell, rnd) => {
    const gw = Math.ceil(w / cell) + 2, g = new Float32Array(gw * (Math.ceil(h / cell) + 2));
    for (let i = 0; i < g.length; i++) g[i] = rnd();
    const out = new Float32Array(w * h), sm = t => t * t * (3 - 2 * t);
    for (let y = 0; y < h; y++) {
      const gy = y / cell, y0 = Math.floor(gy), fy = sm(gy - y0);
      for (let x = 0; x < w; x++) {
        const gx = x / cell, x0 = Math.floor(gx), fx = sm(gx - x0);
        const a = g[y0 * gw + x0], b = g[y0 * gw + x0 + 1], c = g[(y0 + 1) * gw + x0], d = g[(y0 + 1) * gw + x0 + 1];
        out[y * w + x] = (a + (b - a) * fx) + ((c + (d - c) * fx) - (a + (b - a) * fx)) * fy;
      }
    }
    return out;
  };
  /* 墨跡遮罩：挖空式，不使用半透明 */
  const stampMask = (w, h, seed, round) => {
    const S = 2, W = Math.max(2, Math.round(w * S)), H = Math.max(2, Math.round(h * S));
    const rnd = stampRng(seed), ink = 0.5, edge = 0.4;
    const blot = stampNoise(W, H, 22 * S, rnd), mid = stampNoise(W, H, 7 * S, rnd), grain = stampNoise(W, H, 1.6 * S, rnd), chip = stampNoise(W, H, 5 * S, rnd);
    const side = ['left', 'right', 'top', 'bottom', 'even'][Math.floor(rnd() * 5)];
    const cv = document.createElement('canvas'); cv.width = W; cv.height = H;
    const ctx = cv.getContext('2d'), img = ctx.createImageData(W, H), edgeZone = (4 + edge * 10) * S;
    for (let y = 0; y < H; y++) {
      for (let x = 0; x < W; x++) {
        const i = y * W + x;
        let d;
        if (round) { const nx = (x - W / 2) / (W / 2), ny = (y - H / 2) / (H / 2); d = (1 - Math.sqrt(nx * nx + ny * ny)) * Math.min(W, H) / 2; }
        else d = Math.min(x, W - x, y, H - y);
        const ed = Math.max(0, 1 - d / edgeZone);
        const pr = side === 'left' ? 1 - x / W : side === 'right' ? x / W : side === 'top' ? 1 - y / H : side === 'bottom' ? y / H : 0;
        const score = blot[i] * 0.45 + mid[i] * 0.3 + grain[i] * 0.25;
        const th = ink * 0.34 + pr * pr * 0.3 * (ink + 0.3) + ed * ed * edge * (0.35 + chip[i] * 0.6);
        img.data[i * 4 + 3] = score >= th ? 255 : 0;
      }
    }
    ctx.putImageData(img, 0, 0);
    return cv.toDataURL('image/png');
  };


  /* ══ 依序揭曉 sequence：flip 依序翻面、show 依序顯示 source 的內容、mask 依序揭開遮罩，三種互斥 ══ */
  const SEQ_MODES = ['flip', 'show', 'mask'];
  const SEQ_TRIGGERS = ['click', 'order', 'auto'];
  const SEQ_STARTS = ['load', 'view', 'manual'];
  const SEQ_MASKS = ['solid', 'stripe', 'dots', 'blur', 'gradient', 'fog'];
  const SEQ_CSS = `
ui-cards card-item[data-seq="wait"]{cursor:default;}
ui-cards[data-seq-trigger="click"] card-item[data-seq="wait"],
ui-cards[data-seq-trigger="order"] card-item[data-seq="wait"][data-seq-next]{cursor:pointer;}
/* show 揭曉前：卡片照常排版但看不見，只留佔位框，揭曉時版面不跳動 */
ui-cards card-item[data-seqm="show"][data-seq="wait"]{border-color:transparent !important;background:transparent !important;box-shadow:none !important;outline:none !important;}
ui-cards card-item[data-seqm="show"][data-seq="wait"] > :not(.uic-seq-ph):not(.uic-seq-frame){visibility:hidden;}
ui-cards card-item[data-seqm="show"][data-seq="wait"]::before{display:none;}
ui-cards .uic-seq-ph,ui-cards .uic-seq-mask{position:absolute;inset:0;grid-column:1 / -1 !important;grid-row:1 / -1 !important;display:flex;align-items:center;justify-content:center;border-radius:inherit;box-sizing:border-box;pointer-events:none;}
ui-cards .uic-seq-ph{border:1px dashed ${PALETTE.gray};color:${PALETTE.gray};}
ui-cards card-item:not([data-seq="wait"]) > .uic-seq-ph{display:none;}
ui-cards .uic-seq-no{font-size:var(--uic-fs-seq, 2rem);font-weight:700;line-height:1.3;padding:0 12px;text-align:center;}
ui-cards card-item.uic-seq-in > :not(.uic-seq-frame){animation:uic-fade .38s ease;}
/* mask 遮罩：揭曉時淡出 */
ui-cards .uic-seq-mask{z-index:5;background:var(--uic-mk);color:var(--uic-mk-on);transition:opacity .38s ease,visibility .38s ease;}
ui-cards card-item[data-seq="open"] > .uic-seq-mask{opacity:0;visibility:hidden;}
ui-cards .uic-seq-mask[data-k="stripe"]{background:repeating-linear-gradient(45deg,var(--uic-mk) 0 10px,color-mix(in srgb,var(--uic-mk) 70%,${PALETTE.base}) 10px 20px);}
ui-cards .uic-seq-mask[data-k="dots"]{background-color:var(--uic-mk);background-image:radial-gradient(circle,color-mix(in srgb,var(--uic-mk) 55%,${PALETTE.vanilla}) 2px,transparent 2.5px);background-size:12px 12px;}
ui-cards .uic-seq-mask[data-k="gradient"]{background:linear-gradient(135deg,${PALETTE.base} 0%,color-mix(in srgb,var(--uic-mk) 38%,${PALETTE.base}) 50%,var(--uic-mk) 100%);color:${PALETTE.vanilla};}
ui-cards .uic-seq-mask[data-k="blur"]{background:none;-webkit-backdrop-filter:blur(18px);backdrop-filter:blur(18px);color:${PALETTE.vanilla};}
ui-cards .uic-seq-mask[data-k="blur"] .uic-seq-no{text-shadow:0 0 6px ${PALETTE.base};}
ui-cards .uic-seq-mask[data-k="fog"]{background:
  radial-gradient(circle at 18% 28%,var(--uic-fog) 0 16%,transparent 38%),
  radial-gradient(circle at 72% 22%,var(--uic-fog) 0 12%,transparent 33%),
  radial-gradient(circle at 58% 76%,var(--uic-fog) 0 18%,transparent 39%),
  radial-gradient(circle at 12% 88%,var(--uic-fog) 0 10%,transparent 28%),
  color-mix(in srgb,var(--uic-mk) 72%,${PALETTE.base});--uic-fog:color-mix(in srgb,var(--uic-mk) 55%,${PALETTE.vanilla});}
/* active 外框：參與的卡片都預留框寬，只有目前這張畫出外框；原本的相框暫時藏起來 */
ui-cards card-item[data-seq-frame]{padding:var(--uic-fw, 12px);}
ui-cards card-item[data-seq-frame] .uic-badge:not(.uic-chead .uic-badge){top:calc(var(--uic-fw, 12px) + 8px);right:calc(var(--uic-fw, 12px) + 8px);}
ui-cards card-item > .uic-seq-frame{display:none;z-index:6;grid-column:1 / -1 !important;grid-row:1 / -1 !important;}
ui-cards card-item[data-seq-on] > .uic-seq-frame{display:block;animation:uic-fade .38s ease;}
ui-cards card-item[data-seq-on] > .uic-frame:not(.uic-seq-frame){display:none;}
/* 跨欄、跨列的卡片不加相框，改用 accent 色外框線 */
ui-cards card-item[data-seq-on][data-seq-noframe]{border-color:var(--uic-accent);box-shadow:0 0 0 2px var(--uic-accent);}
`;
  const seqStyle = el('style'); seqStyle.textContent = SEQ_CSS; (document.head || document.documentElement).appendChild(seqStyle);

  customElements.define('card-item', class extends HTMLElement {});

  /* <card-detail>：卡片的細節內容直接寫在卡片裡。轉成網頁上看不見的 <template>，內容區照常用 id 讀取。
     有 source 時改讀該 id 的元素，多張卡片可以共用同一份內容。 */
  let detailSeq = 0;
  const detailIdOf = d => {
    const src = (d.getAttribute('source') || '').trim();
    if (src) return src;
    const t = document.createElement('template');
    for (let i = 0; i < d.attributes.length; i++) {
      const at = d.attributes[i];
      if (at.name !== 'id' && at.name !== 'source') t.setAttribute(at.name, at.value);
    }
    let id = (d.getAttribute('id') || '').trim();
    if (!id || document.getElementById(id) !== d) {
      if (id) console.warn('[ui-cards] <card-detail id="' + id + '"> 與網頁上其他元素重複，已改用自動編號。');
      do { id = 'uic-detail-' + (++detailSeq); } while (document.getElementById(id));
    }
    d.removeAttribute('id');
    t.id = id;
    t.content.append(...d.childNodes);
    (document.body || document.documentElement).append(t);
    return id;
  };
  /* 舊寫法已移除：只提示一次各寫法 */
  const oldWarned = {};
  const warnOld = (name, how, c) => {
    if (oldWarned[name]) return;
    oldWarned[name] = true;
    console.warn('[ui-cards] <card-item ' + name + '> 已不再支援，請改用 ' + how + '。', c);
  };

  class UiCards extends HTMLElement {
    connectedCallback() {
      if (this._built) return;
      this._built = true;
      const go = () => this._build();
      document.readyState === 'loading'
        ? document.addEventListener('DOMContentLoaded', go, { once: true })
        : go();
    }

    _build() {
      const a = n => this.getAttribute(n);
      const has = n => this.hasAttribute(n);

      const o = this._o = {
        trigger: a('trigger') || 'click',
        detailTrigger: a('detail-trigger') || 'click',
        toggle: has('toggle'),
        panel: ['below', 'right', 'none'].includes(a('panel')) ? a('panel') : 'below',
        panelTitle: a('panel-title') || '',
        placeholder: has('placeholder') ? a('placeholder') : '請點選卡片。',
        hideEmpty: has('hide-empty-panel'),
        panelBadge: a('panel-badge') || '',
        panelBadgeIcon: a('panel-badge-icon') || '',
        panelBadgeColor: a('panel-badge-color') || '',
        panelTheme: a('panel-theme') || '',
        panelColor: a('panel-color') || '',
        btnColor: a('button-color') || 'blue',
        cardStyle: a('card-style') || ''
      };
      const heading = a('title');
      if (heading != null) this.removeAttribute('title');

      /* 外觀變數 */
      const s = this.style;
      const center = a('align') === 'center';
      s.setProperty('--uic-cols', Math.max(1, parseInt(a('cols'), 10) || 3));
      s.setProperty('--uic-gap', num(a('gap'), 16) + 'px');
      s.setProperty('--uic-pad', num(a('card-padding'), 16) + 'px');
      s.setProperty('--uic-radius', num(a('card-radius'), 8) + 'px');
      s.setProperty('--uic-minh', has('card-height') ? num(a('card-height'), 0) + 'px' : 'auto');
      /* 每列最小高度；跨列卡片的高度 = 列高 × 列數 + 間距 */
      if (has('row-height')) s.setProperty('--uic-rowh', `minmax(${num(a('row-height'), 0)}px, auto)`);
      s.setProperty('--uic-mh', num(a('media-height'), 140) + 'px');
      s.setProperty('--uic-mw', num(a('media-width'), 120) + 'px');
      s.setProperty('--uic-isize', fs(a('icon-size')) || '2rem');
      s.setProperty('--uic-c', color(a('color')) || PALETTE.shell);
      if (has('label-color')) s.setProperty('--uic-label-g', color(a('label-color')));
      s.setProperty('--uic-accent', color(a('accent')) || PALETTE.blue);
      /* 實心時的文字色：依底色亮度自動選擇 */
      s.setProperty('--uic-c-on', textOn(a('color') || 'shell'));
      s.setProperty('--uic-accent-on', textOn(a('accent') || 'blue'));
      if (has('icon-color')) s.setProperty('--uic-icon', color(a('icon-color')));
      /* 卡片框線與滑過效果 */
      applyBorder(this, a);
      /* 相框寬度與顏色（整組預設） */
      this._frameVars(this, a);
      s.setProperty('--uic-align', center ? 'center' : 'left');
      s.setProperty('--uic-jc', center ? 'center' : 'flex-start');
      s.setProperty('--uic-div', has('divider')
        ? `1px ${lineStyle(a('divider') || 'solid')} ${color(a('divider-color')) || 'var(--uic-c)'}`
        : 'none');
      /* 全體卡片字級與角標底色 */
      applySizes(this, a);
      applyBadgeColor(this, a('badge-color'));
      /* 元件大標題與內容區標題：字級、文字色、底線色 */
      const setVar = (name, v) => { if (v) s.setProperty(name, v); };
      setVar('--uic-fs-title', fs(a('title-size')));
      setVar('--uic-title-c', color(a('title-color')));
      setVar('--uic-fs-head', fs(a('panel-title-size')));
      setVar('--uic-head-c', color(a('panel-title-color')));
      const line = a('panel-title-line');
      if (line && line !== 'none') setVar('--uic-head-line', color(line));

      /* 卡片 */
      const wrap = this._wrap = el('div', 'uic-wrap');
      const grid = el('div', 'uic-grid');
      this._cards = [...this.children].filter(n => n.localName === 'card-item');
      /* 直排檢查：任何一條違反就整組卡片不顯示 */
      const vErrs = this._vcheck(this._cards);
      if (vErrs.length) {
        vErrs.forEach(e => console.error('[ui-cards] 直排錯誤：' + e.msg + '。整組卡片不顯示。', e.el));
        this.setAttribute('data-error', '');
        return;
      }
      this._cards.forEach(c => {
        this._decorate(c);
        grid.append(c);
      });
      wrap.append(grid);
      /* 依序揭曉 sequence 優先；同時寫了 flip-deck 時略過牌組 */
      if (this._seqInit()) {
        const fd = (a('flip-deck') || '').trim().toLowerCase();
        if (fd && fd !== 'false') console.warn('[ui-cards] sequence 與 flip-deck 不能同時使用，已略過 flip-deck');
      } else this._buildDecks();
      this._decorateButtons(grid);

      /* 內容區：有任何 detail 才建立 */
      if (o.panel !== 'none' && grid.querySelector('[detail]')) {
        const col = el('div', 'uic-panel');
        const head = el('div', 'uic-head');
        const body = el('div', 'uic-pbody');
        col.append(head, body);
        if (has('panel-height')) {
          col.style.maxHeight = num(a('panel-height'), 0) + 'px';
          col.style.overflow = 'auto';
        }
        this._panel = { col, head, body };
        wrap.append(col);
        this._setPanelTheme(null);
        if (o.panel === 'right') {
          const c = (a('panel-columns') || '8,4').split(',').map(v => num(v, 1));
          s.setProperty('--uic-pcols', `minmax(0,${c[0]}fr) minmax(0,${c[1] != null ? c[1] : c[0]}fr)`);
          wrap.classList.add('uic-side');
        }
      }

      this.replaceChildren(...(heading ? [el('div', 'uic-title', heading)] : []), wrap);

      /* 事件 */
      wrap.addEventListener('click', e => this._onClick(e));
      wrap.addEventListener('keydown', e => {
        const fc = e.target;
        if ((e.key === 'Enter' || e.key === ' ') && fc.localName === 'card-item' && fc.getAttribute('data-seq') === 'wait') {
          e.preventDefault();
          this._seqClick(fc);
          return;
        }
        if ((e.key === 'Enter' || e.key === ' ') && fc.localName === 'card-item' && fc.hasAttribute('data-flip') && !fc.hasAttribute('disabled')) {
          e.preventDefault();
          this._flip(fc);
        }
      });
      if (o.trigger === 'hover' || o.detailTrigger === 'hover') {
        wrap.addEventListener('mouseover', e => {
          const b = e.target.closest('[detail]');
          if (!b || !wrap.contains(b) || b === this._on) return;
          if (b.closest('card-item[data-seq="wait"]')) return;
          const isCard = b.localName === 'card-item';
          if ((isCard && o.trigger === 'hover') || (!isCard && o.detailTrigger === 'hover')) this._press(b, false);
        });
      }

      /* 初始狀態 */
      if (this._panel) {
        this._clear();
        const ad = a('active-detail');
        if (ad) {
          const all = [...grid.querySelectorAll('[detail]')].filter(x => x.getAttribute('detail') === ad);
          const b = all.find(x => x.localName === 'card-item') || all[0] || null;
          this._open(ad, b);
        }
      }

      if (this._seq) this._seqBoot();
      this.setAttribute('data-ready', '');
    }

    _vcheck(cards) {
      const errs = [];
      const pos = (this.getAttribute('media-position') || '').trim();
      cards.forEach(c => {
        if (!c.hasAttribute('vertical')) return;
        const add = msg => errs.push({ el: c, msg: '<card-item label="' + (c.getAttribute('label') || '') + '"> ' + msg });
        const label = (c.getAttribute('label') || '').trim();
        const raw = (c.getAttribute('vertical') || '').trim();
        if (!label) add('有 vertical 但沒有 label');
        if (raw && !/^[1-9]\d*$/.test(raw)) add('vertical="' + raw + '" 不是正整數');
        if (label) {
          const r = vScan(label);
          if (r.err) add(r.err + '，不能直排');
          if (/^[1-9]\d*$/.test(raw) && r.n > +raw) add('標題有 ' + r.n + ' 個字，超過 vertical="' + raw + '"');
        }
        const side = (c.getAttribute('vertical-side') || this.getAttribute('vertical-side') || 'left').trim().toLowerCase();
        if (side !== 'left' && side !== 'right') add('vertical-side 只能是 left 或 right，目前為「' + side + '」');
        const mp = (c.getAttribute('media-position') || pos).trim();
        if (mp === 'left') add('不能和 media-position="left" 同時使用（兩者都占卡片側邊）');
        if (mp === 'inline') add('不能和 media-position="inline" 同時使用（直排標題沒有標題列）');
        if (c.hasAttribute('meta')) add('不能和 meta 同時使用（meta 需要橫排的標題列）');
      });
      return errs;
    }

    _decorate(c) {
      const ta = n => c.getAttribute(n);
      const vertical = c.hasAttribute('vertical');
      /* 細節與背面：寫在卡片裡的 <card-detail>、<card-back>（舊的 detail、back、back-source 屬性已移除） */
      if (c.hasAttribute('detail')) { warnOld('detail', '卡片裡的 <card-detail>', c); c.removeAttribute('detail'); }
      if (c.hasAttribute('back')) { warnOld('back', '卡片裡的 <card-back>', c); c.removeAttribute('back'); }
      if (c.hasAttribute('back-source')) { warnOld('back-source', '<card-back source="…">', c); c.removeAttribute('back-source'); }
      const dEl = c.querySelector(':scope > card-detail');
      const bEl = c.querySelector(':scope > card-back');
      c.querySelectorAll(':scope > card-detail, :scope > card-back').forEach(n => {
        if (n !== dEl && n !== bEl) console.warn('[ui-cards] 一張卡片只能有一個 <' + n.localName + '>，多的已略過。', c);
      });
      if (dEl) c.setAttribute('detail', detailIdOf(dEl));
      c.querySelectorAll(':scope > card-detail, :scope > card-back').forEach(n => n.remove());
      const kids = [...c.childNodes];
      const parts = [];

      const img = ta('image');
      const icon = ta('icon');
      /* inline：圖示放進標題列，不另佔一塊 */
      const inline = (ta('media-position') || this.getAttribute('media-position') || '').trim() === 'inline';
      const meta = ta('meta');
      const useHead = !vertical && (inline || !!meta);
      if ((img || icon) && !inline) {
        const media = el('div', 'uic-media');
        if (img) {
          const im = el('img');
          im.src = img;
          im.alt = ta('label') || '';
          im.loading = 'lazy';
          media.classList.add('uic-img');
          media.append(im);
        } else {
          media.append(iconEl(icon));
        }
        c.setAttribute('data-media', '');
        parts.push(media);
      }

      const main = el('div', 'uic-main');
      let head = null;
      if (useHead) {
        head = el('div', 'uic-chead');
        if (inline && (img || icon)) {
          const hi = el('span', 'uic-hicon');
          if (img) { const im = el('img'); im.src = img; im.alt = ta('label') || ''; im.loading = 'lazy'; hi.append(im); }
          else hi.append(iconEl(icon));
          head.append(hi);
        }
        head.append(el('div', 'uic-label', ta('label') || ''));
        if (meta) head.append(el('div', 'uic-meta', meta));
        main.append(head);
      } else if (ta('label') && !vertical) main.append(el('div', 'uic-label', ta('label')));
      if (ta('note')) main.append(el('div', 'uic-note', ta('note')));
      const fa = n => (c.hasAttribute(n) ? c.getAttribute(n) : this.getAttribute(n));
      if (ta('tags')) {
        const tg = el('div', 'uic-tags');
        const ts = (fa('tag-style') || 'outline').trim().toLowerCase();
        if (!TAG_STYLES.includes(ts)) console.warn('[ui-cards] tag-style 可用 ' + TAG_STYLES.join('、') + '，目前為「' + ts + '」，改用 outline');
        tg.setAttribute('data-tstyle', TAG_STYLES.includes(ts) ? ts : 'outline');
        applyTagColor(tg, fa('tag-color'));
        /* 每個標籤可用 | 指定自己的顏色，例如 tags="Part 2|pink,口說|green,雅思" */
        ta('tags').split(',').map(t => t.trim()).filter(Boolean).forEach(t => {
          const [txt, col] = t.split('|').map(x => x.trim());
          const tag = el('span', 'uic-tag', txt);
          applyTagColor(tag, col);
          tg.append(tag);
        });
        main.append(tg);
      }

      const body = el('div', 'uic-body');
      body.append(...kids);
      if (ta('source')) body.append(cloneOf(ta('source')) || alertEl(ta('source')));
      if (body.children.length || body.textContent.trim()) main.append(body);
      parts.push(main);

      if (ta('footer')) parts.push(el('div', 'uic-foot', ta('footer')));

      /* 直排標題：放在卡片側邊，橫跨卡片正面的所有區塊 */
      if (vertical) {
        const side = (ta('vertical-side') || this.getAttribute('vertical-side') || 'left').trim().toLowerCase();
        const vl = vFill(el('div', 'uic-vlabel'), ta('label'));
        vl.style.gridRow = '1 / span ' + parts.length;
        c.style.gridTemplateRows = parts.map(p => (p === main ? 'minmax(0,1fr)' : 'auto')).join(' ');
        c.setAttribute('data-vlabel', side);
        parts.unshift(vl);
      }

      /* 翻面：卡片裡的 <card-back>；flip-* 屬性可寫在 ui-cards 上當整組預設 */
      const hasBack = !!bEl;
      if (hasBack) {
        const back = el('div', 'uic-back');
        const bb = el('div', 'uic-body');
        const bsrc = (bEl.getAttribute('source') || '').trim();
        if (bsrc) bb.append(cloneOf(bsrc) || alertEl(bsrc));
        else {
          const frag = document.createDocumentFragment();
          frag.append(...bEl.childNodes);
          bb.append(uifWrap(bEl, frag));
        }
        back.append(bb);
        /* 背面角標：翻面後取代正面角標；沒寫 back-badge 時，正面角標在背面照常顯示 */
        const bbd = badgeEl(ta('back-badge'), ta('back-badge-icon'));
        if (bbd) {
          applyBadgeColor(bbd, ta('back-badge-color'));
          back.append(bbd);
          back.classList.add('uic-has-badge');
          c.setAttribute('data-back-badge', '');
        }
        const tg = fa('flip-toggle');
        c._flipToggle = tg != null && tg !== 'false';
        if (c._flipToggle && fa('flip-hint') !== '') back.append(el('div', 'uic-flip-hint', fa('flip-hint') || '點擊翻回'));
        parts.push(back);
        c._autoFlip = num(fa('auto-flip'), 0);
        c._flipColor = fa('flip-color') || '';
        if (fa('flip-bar-color')) c.style.setProperty('--uic-flipbar', color(fa('flip-bar-color')));
        const an = fa('flip-animation');
        c.setAttribute('data-flip-anim', ['fade', 'slide', 'none'].includes(an) ? an : 'fade');
        c.setAttribute('data-flip', '');
        if (!c.hasAttribute('tabindex')) c.tabIndex = 0;
        c.setAttribute('role', 'button');
        c.setAttribute('aria-pressed', 'false');
      }
      /* 蓋章：只用在一般卡片的正面，與翻面互斥 */
      if (ta('stamp') != null && hasBack) console.warn('[ui-cards] 翻面卡片不能蓋章，已略過 stamp：', ta('label') || ta('stamp'));
      else if (!hasBack && (fa('stamp') || '').trim()) c.setAttribute('data-stamp', '');
      const bd = badgeEl(ta('badge'), ta('badge-icon'));
      if (bd && head) head.append(bd);
      else if (bd) { parts.push(bd); c.classList.add('uic-has-badge'); }
      c.replaceChildren(...parts);
      applyBadgeColor(c, ta('badge-color'));

      if (ta('tooltip')) c.title = ta('tooltip');
      if (ta('color')) {
        c.style.setProperty('--uic-c', color(ta('color')));
        c.style.setProperty('--uic-c-on', textOn(ta('color')));
      }
      /* 卡片外觀：自己的 card-style 優先，其次為 ui-cards 的 card-style */
      const st = (ta('card-style') || this._o.cardStyle).trim();
      if (['filled', 'plain', 'outline'].includes(st)) c.setAttribute('data-style', st);
      if (ta('icon-color')) c.style.setProperty('--uic-icon', color(ta('icon-color')));
      if (ta('label-color')) c.style.setProperty('--uic-label-c', color(ta('label-color')));
      /* 單張卡片的框線與滑過效果（覆寫 ui-cards 的設定） */
      applyBorder(c, ta);
      if (ta('icon-size')) c.style.setProperty('--uic-isize', fs(ta('icon-size')));
      /* 單張卡片字級（覆寫 ui-cards 的設定） */
      applySizes(c, ta);
      /* 跨欄 span-col、跨列 span-row；舊寫法 span 視同 span-col */
      const spanN = v => Math.max(1, parseInt(v, 10) || 1);
      let sc = ta('span-col');
      if (sc == null && ta('span') != null) {
        sc = ta('span');
        console.warn('[ui-cards] span 已改名為 span-col，請改寫：', ta('label') || '');
      }
      if (sc) c.style.gridColumn = `span ${spanN(sc)}`;
      const sr = ta('span-row');
      if (sr) {
        c.style.gridRow = `span ${spanN(sr)}`;
        c.toggleAttribute('data-span-row', spanN(sr) > 1);
      }
      /* 斜線底紋：卡片自己的設定優先，其次為 ui-cards 的設定 */
      this._stripes(c, fa);
      /* 相框：卡片自己的 frame 優先，其次為 ui-cards 的 frame；跨欄、跨列的卡片不加 */
      const fr = (fa('frame') || '').trim().toLowerCase();
      if (fr && fr !== 'none') {
        if (!FRAMES.includes(fr)) console.warn('[ui-cards] frame 可用 ' + FRAMES.join('、') + '，目前為「' + fr + '」，已略過');
        else if ((sc && spanN(sc) > 1) || (sr && spanN(sr) > 1)) console.warn('[ui-cards] 跨欄或跨列的卡片不加相框，已略過 frame：', ta('label') || '');
        else this._addFrame(c, fr, fa);
      }
      if (!c.hasAttribute('disabled') && (ta('detail') || ta('href') || hasBack)) c.setAttribute('data-click', '');
    }

    /* 斜線底紋：stripes 開啟（也可直接寫顏色，例如 stripes="pink"），stripes="false" 關閉。
       stripe-width 線寬、stripe-gap 線距（越小越密）、stripe-opacity 透明度、stripe-color 顏色、stripe-angle 角度 */
    _stripes(c, fa) {
      const v = fa('stripes');
      if (v == null || String(v).trim().toLowerCase() === 'false') return;
      const st = c.style;
      const w = Math.max(0.5, num(fa('stripe-width'), 2));
      const g = Math.max(1, num(fa('stripe-gap'), 10));
      const op = Math.min(1, Math.max(0, num(fa('stripe-opacity'), 0.12)));
      const sv = String(v).trim();
      const sc = fa('stripe-color') || (sv && sv.toLowerCase() !== 'true' ? sv : '');
      st.setProperty('--uic-sw', w + 'px');
      st.setProperty('--uic-sp', (w + g) + 'px');
      st.setProperty('--uic-so', String(op));
      st.setProperty('--uic-sa', num(fa('stripe-angle'), 45) + 'deg');
      if (sc) st.setProperty('--uic-sc', color(sc));
      c.setAttribute('data-stripes', '');
    }

    /* 相框寬度與顏色：寫在哪個元素就設在哪個元素上，卡片的設定蓋過 ui-cards */
    _frameVars(node, get) {
      const w = get('frame-width'), c1 = get('frame-color'), c2 = get('frame-color-2');
      if (w != null && w !== '') node.style.setProperty('--uic-fw', Math.max(2, num(w, 12)) + 'px');
      if (c1) node.style.setProperty('--uic-fc', color(c1));
      if (c2) node.style.setProperty('--uic-fc2', color(c2));
    }

    _addFrame(c, kind, fa) {
      this._frameVars(c, n => c.getAttribute(n));
      c.setAttribute('data-frame', kind);
      this._frameEl(c, kind, fa('frame-icon'), fa('frame-spacing'));
    }

    /* 建立相框層；map 與 icons 需要依卡片大小排版，記在相框元素的 _opt 上 */
    _frameEl(c, kind, icon, spacing, cls) {
      const f = el('div', 'uic-frame' + (cls ? ' ' + cls : ''));
      f.setAttribute('data-k', kind);
      c.append(f);
      if (!FRAME_JS.has(kind)) return f;
      f._opt = {
        kind,
        icons: (icon || 'heart-fill').split(',').map(x => x.trim()).filter(Boolean),
        spacing
      };
      if (!this._frameRO) this._frameRO = new ResizeObserver(es => es.forEach(e => this._layoutFrame(e.target)));
      this._frameRO.observe(c);
      return f;
    }

    _removeFrame(c) {
      c.querySelector(':scope > .uic-frame:not(.uic-seq-frame)')?.remove();
      c.removeAttribute('data-frame');
      if (this._frameRO && !c.querySelector(':scope > .uic-frame')) this._frameRO.unobserve(c);
    }

    /* map 與 icons 依卡片目前的大小排列；卡片大小改變時重排 */
    _layoutFrame(c) {
      c.querySelectorAll(':scope > .uic-frame').forEach(f => { if (f._opt) this._layoutFrameEl(c, f, f._opt); });
    }

    _layoutFrameEl(c, f, o) {
      const w = c.clientWidth, h = c.clientHeight;
      if (!w || !h) return;
      const fw = parseFloat(getComputedStyle(f).getPropertyValue('--uic-fw')) || 12;
      const key = w + 'x' + h + 'x' + fw;
      if (f._key === key) return;
      f._key = key;
      const sp = Math.max(4, num(o.spacing, o.kind === 'map' ? fw * 3 : fw * 1.4));
      const parts = [];
      if (o.kind === 'map') {
        /* 段數取奇數：每一邊緊鄰四角的都是第二色，四邊對稱 */
        const segs = len => {
          const r = len / sp;
          let n = Math.max(1, Math.round(r));
          if (n % 2 === 0) n += r > n ? 1 : -1;
          return Math.max(1, n);
        };
        const strip = (cls, n) => {
          const s = el('div', 'uic-fm-s ' + cls);
          for (let i = 0; i < n; i++) s.append(el('i'));
          return s;
        };
        const nx = segs(w - fw * 2), ny = segs(h - fw * 2);
        ['tl', 'tr', 'bl', 'br'].forEach(k => parts.push(el('div', 'uic-fm-c uic-fm-' + k)));
        parts.push(strip('uic-fm-t', nx), strip('uic-fm-b', nx), strip('uic-fm-l', ny), strip('uic-fm-r', ny));
      } else {
        /* 圖示中心排在外圈中線上，從左上角順時針；總數必為偶數，雙色交替能接得起來 */
        const m = fw / 2, L = w - fw, H = h - fw;
        const nx = Math.max(1, Math.round(L / sp)), ny = Math.max(1, Math.round(H / sp));
        const pts = [];
        for (let i = 0; i < nx; i++) pts.push([m + L * i / nx, m]);
        for (let i = 0; i < ny; i++) pts.push([w - m, m + H * i / ny]);
        for (let i = 0; i < nx; i++) pts.push([w - m - L * i / nx, h - m]);
        for (let i = 0; i < ny; i++) pts.push([m, h - m - H * i / ny]);
        pts.forEach((p, k) => {
          const ic = iconEl(o.icons[k % o.icons.length]);
          ic.style.left = p[0] + 'px';
          ic.style.top = p[1] + 'px';
          if (k % 2) ic.classList.add('uic-fi-2');
          parts.push(ic);
        });
      }
      f.replaceChildren(...parts);
    }

    _onClick(e) {
      const wrap = this._wrap;
      /* 依序揭曉：還沒揭曉的卡片，點擊只交給 sequence 處理，細節、連結、翻面、蓋章都不作用 */
      const wc = e.target.closest('card-item[data-seq="wait"]');
      if (wc && wrap.contains(wc)) {
        e.preventDefault();
        e.stopPropagation();
        this._seqClick(wc);
        return;
      }
      /* 蓋章卡片：點卡片本身就蓋章；點卡片裡的按鈕、連結、輸入框不蓋。detail、href 照常運作 */
      const sc = e.target.closest('card-item[data-stamp]');
      if (sc && wrap.contains(sc) && !sc.hasAttribute('disabled')) {
        const inner = e.target.closest('[detail], [reveal], a[href], button, input, select, textarea, label, summary');
        if (!inner || inner === sc) this._stamp(sc);
      }
      /* 顯示按鈕優先處理，避免被所在卡片的 detail 攔截 */
      const r = e.target.closest('[reveal]');
      if (r && wrap.contains(r)) {
        e.preventDefault();
        e.stopPropagation();
        this._reveal(r);
        return;
      }
      /* 翻面卡片：點卡片本身翻面；卡片內的按鈕、連結、輸入框照常運作 */
      const fc = e.target.closest('card-item[data-flip]');
      if (fc && wrap.contains(fc) && !fc.hasAttribute('disabled')) {
        const inner = e.target.closest('[detail], a[href], button, input, select, textarea, label, summary');
        if (!inner || inner === fc) {
          e.preventDefault();
          this._flip(fc);
          return;
        }
      }
      const b = e.target.closest('[detail]');
      if (b && wrap.contains(b)) {
        const link = e.target.closest('a[href]');
        if (link && link !== b && !link.hasAttribute('detail') && b.contains(link)) return;
        e.preventDefault();
        this._press(b, true);
        return;
      }
      const c = e.target.closest('card-item[href]');
      if (c && wrap.contains(c) && !c.hasAttribute('disabled') && !e.target.closest('a[href], button')) {
        const target = c.getAttribute('target');
        target ? window.open(c.getAttribute('href'), target) : (location.href = c.getAttribute('href'));
      }
    }

    /* 顯示目標區塊；按鈕有 remove-cards 時一併移除整個 ui-cards */
    _reveal(r) {
      if (r.disabled || r.hasAttribute('disabled')) return;
      const id = (r.getAttribute('reveal') || '').trim();
      const target = id ? document.getElementById(id) : null;
      if (!target) {
        const next = r.nextElementSibling;
        if (!(next && next.classList.contains('uic-alert'))) r.after(alertEl(id));
        return;
      }
      uivShow(target);

      const removeCards = r.hasAttribute('remove-cards');
      target.dispatchEvent(new CustomEvent('ui-cards:reveal', {
        bubbles: true,
        detail: { id, removed: removeCards, button: r }
      }));
      if (removeCards) {
        this.remove();
      } else {
        r.classList.add('uic-on');
      }
      if (r.hasAttribute('reveal-scroll')) target.scrollIntoView({ behavior: 'smooth', block: 'start' });
    }

    _press(b, isClick) {
      if (!this._panel) return;
      if (b.disabled || b.hasAttribute('disabled')) return;
      if (b === this._on) {
        if (isClick && (this._o.toggle || b.hasAttribute('toggle'))) this._clear();
        return;
      }
      this._open(b.getAttribute('detail'), b);
    }

    _setOn(b, on) {
      if (!b) return;
      if (b.localName === 'card-item') {
        b.toggleAttribute('data-active', on);
      } else {
        b.classList.toggle('uic-on', on);
        if (b.classList.contains('btn')) b.classList.toggle('active', on);
      }
    }

    _open(id, b) {
      const p = this._panel;
      this._setOn(this._on, false);
      this._on = b;
      this._setOn(b, true);

      const card = b && b.closest('card-item');
      const label = (card && card.getAttribute('label')) || '';
      p.head.textContent = b && b.hasAttribute('detail-title')
        ? b.getAttribute('detail-title')
        : this._o.panelTitle.replace('{label}', label);
      p.body.replaceChildren(cloneOf(id) || alertEl(id));
      this._decorateButtons(p.body);
      this._setPanelBadge(b);
      this._setPanelTheme(b);
      this._wrap.classList.remove('uic-nopanel');
    }

    /* 內容區主題：ui-cards 的 panel-theme → 內容來源元素的 theme → 按鈕的 detail-theme，依序疊加，
       同一組後寫的蓋掉先寫的；顏色同理（panel-color → color → detail-color）。 */
    _setPanelTheme(b) {
      const p = this._panel, o = this._o, col = p.col;
      const src = b && b.getAttribute('detail') ? document.getElementById(b.getAttribute('detail')) : null;
      const tokens = [o.panelTheme, src && src.getAttribute('theme'), b && b.getAttribute('detail-theme')]
        .filter(Boolean).join(' ').split(/[\s,]+/).filter(Boolean);
      const st = { frame: '', bg: '', head: '', size: '', fx: '' };
      tokens.forEach(t => {
        const g = THEME_TOKENS[t];
        if (g) st[g[0]] = g[1];
        else console.warn('[ui-cards] theme="' + t + '" 不是可用的關鍵字，可用：' + Object.keys(THEME_TOKENS).join('、') + '。');
      });
      Object.keys(st).forEach(k => (st[k] ? col.setAttribute('data-' + k, st[k]) : col.removeAttribute('data-' + k)));
      const cName = (b && b.getAttribute('detail-color')) || (src && src.getAttribute('color')) || o.panelColor;
      if (cName && st.bg !== 'gold') {
        col.style.setProperty('--uic-pac', color(cName));
        col.style.setProperty('--uic-pac-on', textOn(cName));
      } else {
        col.style.removeProperty('--uic-pac');
        col.style.removeProperty('--uic-pac-on');
      }
      let bolt = col.querySelector(':scope > .uic-fx-bolt');
      if (st.fx === 'electric') { if (!bolt) col.append(el('span', 'uic-fx-bolt')); }
      else if (bolt) bolt.remove();
    }

    /* 內容區角標：按鈕的 detail-badge* 優先，其次為 ui-cards 的 panel-badge*；清空時移除 */
    _setPanelBadge(b) {
      const p = this._panel;
      if (p.badge) p.badge.remove();
      p.badge = null;
      p.col.classList.remove('uic-has-badge');
      if (!b) return;
      const pick = (own, fallback) => (b.hasAttribute(own) ? b.getAttribute(own) : fallback);
      const text = pick('detail-badge', this._o.panelBadge);
      const icon = pick('detail-badge-icon', this._o.panelBadgeIcon);
      const bd = badgeEl(text, icon);
      if (!bd) return;
      applyBadgeColor(bd, pick('detail-badge-color', this._o.panelBadgeColor));
      p.col.append(bd);
      p.badge = bd;
      p.col.classList.add('uic-has-badge');
      p.col.style.setProperty('--uic-pbadge-w', (bd.offsetWidth + 16) + 'px');
    }

    /* 翻面；want 為 true／false 時強制指定狀態（API 與倒數用），省略時切換。
       stay 為 true 時，牌組裡的卡片翻回後不換下一張（unflipAll、resetDecks 用） */
    _flip(c, want, stay) {
      const on = c.hasAttribute('data-flipped');
      const next = want == null ? !on : !!want;
      if (next === on) return;
      if (!next && want == null && !c._flipToggle) return;
      clearTimeout(c._flipT);
      c.querySelector(':scope > .uic-flipbar')?.remove();
      c.classList.remove('uic-unflip');
      if (next) {
        c.style.minHeight = c.offsetHeight + 'px';   /* 背面較短時維持高度，避免版面跳動 */
        c._prevC = [c.style.getPropertyValue('--uic-c'), c.style.getPropertyValue('--uic-c-on')];
        if (c._flipColor) {
          c.style.setProperty('--uic-c', color(c._flipColor));
          c.style.setProperty('--uic-c-on', textOn(c._flipColor));
        }
        c.setAttribute('data-flipped', '');
        if (c._autoFlip > 0) {
          const bar = el('div', 'uic-flipbar');
          bar.style.animationDuration = c._autoFlip + 'ms';
          c.append(bar);
          c._flipT = setTimeout(() => this._flip(c, false), c._autoFlip);
        }
      } else {
        c.removeAttribute('data-flipped');
        c.style.minHeight = '';
        const pc = c._prevC || ['', ''];
        pc[0] ? c.style.setProperty('--uic-c', pc[0]) : c.style.removeProperty('--uic-c');
        pc[1] ? c.style.setProperty('--uic-c-on', pc[1]) : c.style.removeProperty('--uic-c-on');
        c.classList.add('uic-unflip');
        setTimeout(() => c.classList.remove('uic-unflip'), 400);
      }
      c.setAttribute('aria-pressed', String(next));
      c.dispatchEvent(new CustomEvent('ui-cards:flip', { bubbles: true, detail: { card: c, flipped: next } }));
      if (!next && !stay && c._deck) this._deckNext(c);
    }

    /* ---------- 翻面牌組（flip-deck） ----------
       連續 N 張有 auto-flip 的翻面卡片合成同一格：翻回正面時直接換成下一張的正面。
       flip-deck 不寫或寫 false 時維持原狀，每張各佔一格。 */
    _buildDecks() {
      this._decks = [];
      const mode = (this.getAttribute('flip-deck') || '').trim().toLowerCase();
      if (!mode || mode === 'false') return;
      const size = mode === 'all' ? Infinity : parseInt(mode, 10);
      if (!(size >= 2)) {
        console.warn('[ui-cards] flip-deck 需為 2 以上的整數或 all，目前為「' + mode + '」，已略過');
        return;
      }
      const ok = c => c.hasAttribute('data-flip') && !c.hasAttribute('disabled') && c._autoFlip > 0
        && (c.getAttribute('flip-deck') || '').trim().toLowerCase() !== 'false';
      const groups = [];
      let cur = [];
      const close = () => { if (cur.length > 1) groups.push(cur); cur = []; };
      (this._cards || []).forEach(c => {
        if (!ok(c)) { close(); return; }
        if (cur.length && (cur.length >= size || c.hasAttribute('deck-start'))) close();
        cur.push(c);
      });
      close();
      if (!groups.length) {
        console.warn('[ui-cards] flip-deck 只合併連續、且有 auto-flip 的翻面卡片，目前沒有可合併的卡片');
        return;
      }
      const loop = (this.getAttribute('deck-loop') || '').trim().toLowerCase() !== 'false';
      const counter = (this.getAttribute('deck-counter') || '').trim().toLowerCase() !== 'false';
      groups.forEach(cards => {
        const wrap = el('div', 'uic-deck');
        cards[0].before(wrap);
        /* 組內第一張的跨欄、跨列套用到整格 */
        const spanC = cards[0].style.gridColumn, spanR = cards[0].style.gridRow;
        const tall = cards[0].hasAttribute('data-span-row');
        if (spanC) wrap.style.gridColumn = spanC;
        if (spanR) wrap.style.gridRow = spanR;
        /* 牌組整格有跨欄或跨列時，組內卡片都不加相框 */
        const big = s => (parseInt(String(s).replace('span', ''), 10) || 1) > 1;
        if ((spanC && big(spanC)) || (spanR && big(spanR))) {
          cards.forEach(c => {
            if (!c.hasAttribute('data-frame')) return;
            this._removeFrame(c);
            console.warn('[ui-cards] 牌組跨欄或跨列，組內卡片不加相框，已略過 frame：', c.getAttribute('label') || '');
          });
        }
        const deck = { wrap, cards, i: 0, loop };
        cards.forEach((c, k) => {
          c.style.removeProperty('grid-column');
          c.style.removeProperty('grid-row');
          c.toggleAttribute('data-span-row', tall);
          c._deck = deck;
          c._deckIdx = k;
          if (counter) c.append(el('div', 'uic-deck-count', `${k + 1} / ${cards.length}`));
          wrap.append(c);
        });
        this._decks.push(deck);
        this._deckShow(deck, 0, false);
      });
    }

    _deckShow(deck, i, animate) {
      deck.cards.forEach((c, k) => {
        const on = k === i;
        c.toggleAttribute('data-deck-on', on);
        c.inert = !on;   /* 疊在下面的卡片不能點、也不會被 Tab 選到 */
      });
      deck.i = i;
      if (animate) {
        const c = deck.cards[i];
        c.classList.remove('uic-unflip');
        void c.offsetWidth;
        c.classList.add('uic-unflip');
        setTimeout(() => c.classList.remove('uic-unflip'), 400);
      }
    }

    /* 目前這張翻回正面後換下一張；最後一張依 deck-loop 決定回到第一張或停住 */
    _deckNext(c) {
      const d = c._deck;
      if (!d || d.cards[d.i] !== c) return;
      let n = d.i + 1;
      if (n >= d.cards.length) {
        if (!d.loop) return;
        n = 0;
      }
      const hadFocus = document.activeElement === c;
      this._deckShow(d, n, true);
      const nc = d.cards[n];
      if (hadFocus) nc.focus();
      nc.dispatchEvent(new CustomEvent('ui-cards:deck', {
        bubbles: true,
        detail: { card: nc, index: n, total: d.cards.length, from: c }
      }));
    }

    /* API：flip(卡片元素或索引, true／false／省略)、unflipAll() */
    flip(target, state) {
      const c = typeof target === 'number' ? (this._cards || [])[target] : target;
      if (!c || !c.hasAttribute('data-flip')) return;
      /* 牌組裡沒在顯示的卡片：先換到那一張 */
      const d = c._deck;
      if (d && d.cards[d.i] !== c) {
        const shown = d.cards[d.i];
        if (shown.hasAttribute('data-flipped')) this._flip(shown, false, true);
        this._deckShow(d, c._deckIdx, true);
      }
      this._flip(c, state == null ? !c.hasAttribute('data-flipped') : state);
    }

    /* API：stamp(卡片元素或索引) 蓋章，回傳是否蓋上；unstamp(卡片元素或索引) 移除，省略時移除全部 */
    stamp(target) {
      const c = typeof target === 'number' ? (this._cards || [])[target] : target;
      if (!c || !c.hasAttribute('data-stamp')) { if (c) console.warn('[ui-cards] 這張卡片不能蓋章（沒有 stamp，或是翻面卡片）'); return false; }
      return this._stamp(c);
    }

    unstamp(target) {
      const list = target == null ? (this._cards || []) : [typeof target === 'number' ? (this._cards || [])[target] : target];
      list.forEach(c => { if (c && c._stampEl) { clearTimeout(c._stampT); c._stampEl.remove(); c._stampEl = null; } });
    }

    _stamp(c) {
      if (c._stampEl) return false;
      const fa = n => (c.hasAttribute(n) ? c.getAttribute(n) : this.getAttribute(n));
      const label = (fa('stamp') || '').trim();
      const iconName = (fa('stamp-icon') || '').trim();
      if (!label && !iconName) return false;
      const col = color(fa('stamp-color') || 'red');
      const shape = (fa('stamp-shape') || 'round').toLowerCase();
      const radius = { rect: '2px', round: '10px', circle: '50%', ellipse: '50%' }[shape] || '10px';
      const idx = (this._cards || []).indexOf(c);
      const seed = stampHash(label + '|' + iconName + '|' + idx);
      const rotA = fa('stamp-rotate');
      const rot = rotA === 'random' ? (stampRng(seed)() * 2 - 1) * 12 : num(rotA, -8);
      const ox = num(fa('stamp-offset-x'), 0), oy = num(fa('stamp-offset-y'), 0);
      const stay = Math.max(0, num(fa('stamp-stay'), 0));

      const s = el('div', 'uic-stamp');
      Object.assign(s.style, { color: col, borderColor: col, borderWidth: '3.2px', borderRadius: radius, fontSize: fs(fa('stamp-size')) || '1.4rem', visibility: 'hidden' });
      const inn = el('div', 'uic-stamp-in');
      Object.assign(inn.style, { borderRadius: radius, padding: '6px 16px', gap: '6px', border: '1.5px solid ' + col, textShadow: `0.18px 0 0 ${col},-0.18px 0 0 ${col}` });
      if (iconName) {
        const i = el('i', 'bi ' + (/^bi-/.test(iconName) ? iconName : 'bi-' + iconName));
        Object.assign(i.style, { fontSize: '1.1em', lineHeight: '1', display: 'block' });
        inn.append(i);
      }
      if (label) {
        const tx = el('div');
        Object.assign(tx.style, { display: 'flex', flexDirection: 'column', alignItems: 'center', textAlign: 'center' });
        label.split('|').map(x => x.trim()).filter(Boolean).forEach(line => {
          const ln = el('span', null, line);
          Object.assign(ln.style, { letterSpacing: '6px', marginRight: '-6px', whiteSpace: 'nowrap' });
          tx.append(ln);
        });
        inn.append(tx);
      }
      s.append(inn);
      c.append(s);
      c._stampEl = s;
      const go = () => {
        if (c._stampEl !== s) return;
        if (shape === 'circle') { const m = Math.max(s.offsetWidth, s.offsetHeight); s.style.width = s.style.height = m + 'px'; }
        const url = stampMask(s.offsetWidth, s.offsetHeight, seed, shape === 'circle' || shape === 'ellipse');
        s.style.webkitMaskImage = `url(${url})`; s.style.maskImage = `url(${url})`;
        /* 卡片會裁切超出的部分：章（含旋轉後的外框）比卡片大時，自動縮小到卡片的 92% 以內 */
        const rad = Math.abs(rot) * Math.PI / 180, sw = s.offsetWidth, sh = s.offsetHeight;
        const bw = sw * Math.cos(rad) + sh * Math.sin(rad), bh = sw * Math.sin(rad) + sh * Math.cos(rad);
        const fit = Math.min(1, (c.clientWidth * 0.92) / bw, (c.clientHeight * 0.92) / bh);
        const T = k => `translate(calc(-50% + ${ox}px),calc(-50% + ${oy}px)) rotate(${rot}deg) scale(${k * fit})`;
        s.style.transform = T(1);
        s.style.visibility = '';
        if (s.animate) {
          s.animate([
            { opacity: 0, transform: T(2.6), easing: 'cubic-bezier(.55,0,.9,.4)' },
            { opacity: 1, transform: T(0.964), offset: 0.72, easing: 'ease-out' },
            { opacity: 1, transform: T(1) }
          ], { duration: 380, easing: 'linear' });
          setTimeout(() => {
            if (c._stampEl === s) c.animate([{ transform: 'none' }, { transform: 'translate(2px,1px)' }, { transform: 'translate(-2px,-1px)' }, { transform: 'translate(1px,-1px)' }, { transform: 'none' }], { duration: 180 });
          }, 274);
        }
        if (stay > 0) {
          c._stampT = setTimeout(() => {
            if (c._stampEl !== s) return;
            const end = () => { s.remove(); if (c._stampEl === s) c._stampEl = null; };
            if (s.animate) s.animate([{ opacity: 1 }, { opacity: 0 }], { duration: 400, fill: 'forwards' }).finished.then(end, end);
            else end();
          }, 380 + stay);
        }
        c.dispatchEvent(new CustomEvent('ui-cards:stamp', { bubbles: true, detail: { card: c, index: idx, text: label } }));
      };
      /* 等字型（含圖示字型）載入完成再量尺寸，墨跡遮罩才會吻合 */
      if (document.fonts) {
        const cs = getComputedStyle(s);
        const loads = [document.fonts.load(`700 ${cs.fontSize} ${cs.fontFamily}`, label || 'A')];
        if (iconName) loads.push(document.fonts.load(`${cs.fontSize} bootstrap-icons`));
        Promise.race([Promise.all(loads), new Promise(r => setTimeout(r, 1500))]).then(go, go);
      } else go();
      return true;
    }

    unflipAll() {
      (this._cards || []).forEach(c => { if (c.hasAttribute('data-flipped')) this._flip(c, false, true); });
    }

    /* 翻面牌組：全部回到第一張的正面；decks 取得每組的卡片與目前位置 */
    resetDecks() {
      (this._decks || []).forEach(d => {
        const shown = d.cards[d.i];
        if (shown.hasAttribute('data-flipped')) this._flip(shown, false, true);
        if (d.i !== 0) this._deckShow(d, 0, true);
      });
    }

    get decks() {
      return (this._decks || []).map(d => ({ cards: d.cards.slice(), index: d.i }));
    }

    /* ---------- 依序揭曉 sequence ----------
       卡片依 step 分步，數字相同的同一步揭曉；沒寫 step 的卡片以 HTML 位置（第 1 張為 1）當作步數。
       還沒揭曉的卡片點擊時只交給 sequence 處理。 */
    _seqInit() {
      const a = n => this.getAttribute(n);
      const has = n => this.hasAttribute(n);
      const mode = (a('sequence') || '').trim().toLowerCase();
      if (!mode || mode === 'false') return false;
      if (!SEQ_MODES.includes(mode)) {
        console.warn('[ui-cards] sequence 可用 ' + SEQ_MODES.join('、') + '，目前為「' + mode + '」，已略過');
        return false;
      }
      const all = this._cards || [];
      const cards = all.filter(c => !c.hasAttribute('disabled') && (mode !== 'flip' || c.hasAttribute('data-flip')));
      if (!cards.length) {
        console.warn('[ui-cards] sequence="' + mode + '" 沒有可參與的卡片' + (mode === 'flip' ? '（需要有 <card-back> 的卡片）' : '') + '，已略過');
        return false;
      }
      const keyed = cards.map(c => {
        const v = parseFloat(c.getAttribute('step'));
        return { c, k: Number.isFinite(v) ? v : all.indexOf(c) + 1, i: all.indexOf(c) };
      }).sort((x, y) => x.k - y.k || x.i - y.i);
      const steps = [];
      let last = null;
      keyed.forEach(({ c, k }) => {
        if (k !== last) { steps.push([]); last = k; }
        steps[steps.length - 1].push(c);
      });
      const pick = (name, list, def) => {
        const v = (a(name) || '').trim().toLowerCase();
        if (!v) return def;
        if (list.includes(v)) return v;
        console.warn('[ui-cards] ' + name + ' 可用 ' + list.join('、') + '，目前為「' + v + '」，改用 ' + def);
        return def;
      };
      const q = this._seq = {
        mode, steps, cards, n: 0, timer: 0, running: false,
        trigger: pick('sequence-trigger', SEQ_TRIGGERS, 'click'),
        start: pick('sequence-start', SEQ_STARTS, 'load'),
        interval: Math.max(100, num(a('sequence-interval'), 1500)),
        loop: has('sequence-loop') && (a('sequence-loop') || '').trim().toLowerCase() !== 'false',
        frameOn: pick('sequence-frame-on', ['opened', 'next'], 'opened'),
        frameEnd: pick('sequence-frame-end', ['keep', 'clear'], 'keep'),
        frame: ''
      };
      this.setAttribute('data-seq-trigger', q.trigger);
      const nsz = fs(a('sequence-number-size'));
      if (nsz) this.style.setProperty('--uic-fs-seq', nsz);
      const fk = (a('sequence-frame') || '').trim().toLowerCase();
      if (fk && fk !== 'none') {
        if (FRAMES.includes(fk)) q.frame = fk;
        else console.warn('[ui-cards] sequence-frame 可用 ' + FRAMES.join('、') + '，目前為「' + fk + '」，已略過');
      }
      const sfw = has('sequence-frame-width') ? Math.max(2, num(a('sequence-frame-width'), 12)) + 'px' : '';
      const spanned = v => parseInt(String(v || '').replace('span', ''), 10) > 1;

      steps.forEach((cs, si) => cs.forEach(c => {
        const fa = n => (c.hasAttribute(n) ? c.getAttribute(n) : a(n));
        c._seqStep = si;
        c.setAttribute('data-seqm', mode);
        if (mode === 'flip') {
          /* 由 sequence 決定翻面時機：不自動翻回，也不能點回正面 */
          c._autoFlip = 0;
          c._flipToggle = false;
          c.querySelector(':scope > .uic-back > .uic-flip-hint')?.remove();
        } else if (mode === 'show') {
          const t = fa('sequence-placeholder-text');
          const ph = el('div', 'uic-seq-ph');
          if (t !== '') ph.append(el('span', 'uic-seq-no', t == null ? String(si + 1) : t));
          c.append(ph);
        } else {
          let mk = (fa('sequence-mask') || 'solid').trim().toLowerCase();
          if (!SEQ_MASKS.includes(mk)) {
            console.warn('[ui-cards] sequence-mask 可用 ' + SEQ_MASKS.join('、') + '，目前為「' + mk + '」，改用 solid');
            mk = 'solid';
          }
          const mc = fa('sequence-mask-color') || 'bg-alternative';
          const m = el('div', 'uic-seq-mask');
          m.setAttribute('data-k', mk);
          m.style.setProperty('--uic-mk', color(mc));
          m.style.setProperty('--uic-mk-on', textOn(mc));
          const t = fa('sequence-mask-text');
          if (t !== '') m.append(el('span', 'uic-seq-no', t == null ? String(si + 1) : t));
          c.append(m);
        }
        if (q.frame) {
          if (spanned(c.style.gridColumn) || spanned(c.style.gridRow)) c.setAttribute('data-seq-noframe', '');
          else {
            c.setAttribute('data-seq-frame', '');
            if (sfw) c.style.setProperty('--uic-fw', sfw);
            const f = this._frameEl(c, q.frame, fa('sequence-frame-icon'), fa('sequence-frame-spacing'), 'uic-seq-frame');
            f.style.setProperty('--uic-fc', color(fa('sequence-frame-color')) || 'var(--uic-accent)');
            if (fa('sequence-frame-color-2')) f.style.setProperty('--uic-fc2', color(fa('sequence-frame-color-2')));
          }
        }
        c.setAttribute('data-seq', 'wait');
      }));
      this._seqApply(false);
      return true;
    }

    /* auto：依 sequence-start 開始計時 */
    _seqBoot() {
      const q = this._seq;
      if (q.trigger !== 'auto') return;
      if (q.start === 'load') this.start();
      else if (q.start === 'view') {
        if (!window.IntersectionObserver) { this.start(); return; }
        const io = new IntersectionObserver(es => {
          if (es.some(e => e.isIntersecting)) { io.disconnect(); this.start(); }
        }, { threshold: 0.3 });
        io.observe(this);
      }
    }

    /* 依目前已揭曉的步數 q.n 更新每張卡片的狀態與 active 外框 */
    _seqApply(animate) {
      const q = this._seq, n = q.n, total = q.steps.length;
      q.steps.forEach((cs, si) => cs.forEach(c => {
        const open = si < n;
        const was = c.getAttribute('data-seq') === 'open';
        if (q.mode === 'flip' && open !== c.hasAttribute('data-flipped')) this._flip(c, open, true);
        c.setAttribute('data-seq', open ? 'open' : 'wait');
        c.toggleAttribute('data-seq-next', si === n);
        if (q.mode === 'show' && animate && open && !was) {
          c.classList.add('uic-seq-in');
          setTimeout(() => c.classList.remove('uic-seq-in'), 388);
        }
      }));
      let act;
      if (q.frameOn === 'next') act = n < total ? n : (q.frameEnd === 'keep' ? total - 1 : -1);
      else act = n === 0 || (n === total && q.frameEnd === 'clear') ? -1 : n - 1;
      q.cards.forEach(c => c.toggleAttribute('data-seq-on', c._seqStep === act));
    }

    _seqGo(n, animate = true) {
      const q = this._seq;
      if (!q) return false;
      const total = q.steps.length;
      n = Math.max(0, Math.min(total, n));
      if (n === q.n) return false;
      const forward = n > q.n;
      q.n = n;
      this._seqApply(animate);
      this.dispatchEvent(new CustomEvent('ui-cards:sequence', {
        bubbles: true,
        detail: { index: n, total, forward, cards: n ? q.steps[n - 1].slice() : [] }
      }));
      if (forward && n === total) this.dispatchEvent(new CustomEvent('ui-cards:sequence-end', { bubbles: true, detail: { total } }));
      return true;
    }

    /* 點還沒揭曉的卡片：click 揭開下一步；order 只有輪到的卡片有反應；auto 不反應 */
    _seqClick(c) {
      const q = this._seq;
      if (!q || q.trigger === 'auto') return;
      if (q.trigger === 'order' && c._seqStep !== q.n) return;
      this.next();
    }

    _seqTick() {
      const q = this._seq;
      clearTimeout(q.timer);
      q.timer = setTimeout(() => {
        if (!q.running) return;
        if (q.n < q.steps.length) this.next();
        else if (q.loop) this._seqGo(0);
        else { this.stop(); return; }
        this._seqTick();
      }, q.interval);
    }

    /* API：next() 揭開下一步（全部揭完且有 sequence-loop 時回到開頭）、prev() 退回一步、
       reset() 全部蓋回並停止計時、revealAll() 全部揭開、start()／stop() 開始與停止 auto 計時 */
    next() {
      const q = this._seq;
      if (!q) return false;
      if (q.n >= q.steps.length) return q.loop ? this._seqGo(0) : false;
      return this._seqGo(q.n + 1);
    }

    prev() {
      return this._seq ? this._seqGo(this._seq.n - 1) : false;
    }

    reset() {
      if (!this._seq) return;
      this.stop();
      this._seqGo(0);
    }

    revealAll() {
      if (!this._seq) return;
      this.stop();
      this._seqGo(this._seq.steps.length);
    }

    start() {
      const q = this._seq;
      if (!q || q.running) return;
      q.running = true;
      this._seqTick();
    }

    stop() {
      const q = this._seq;
      if (!q) return;
      q.running = false;
      clearTimeout(q.timer);
    }

    get sequenceIndex() { return this._seq ? this._seq.n : 0; }
    get sequenceTotal() { return this._seq ? this._seq.steps.length : 0; }

    _clear() {
      const p = this._panel;
      this._setOn(this._on, false);
      this._on = null;
      p.head.textContent = this._o.panelTitle.replace('{label}', '').trim();
      p.body.replaceChildren(...(this._o.placeholder ? [el('div', 'uic-ph', this._o.placeholder)] : []));
      this._setPanelBadge(null);
      this._setPanelTheme(null);
      if (this._o.hideEmpty) this._wrap.classList.add('uic-nopanel');
    }

    _decorateButtons(root) {
      root.querySelectorAll('[detail], [reveal]').forEach(b => {
        if (b.localName === 'card-item') return;
        if (b.localName === 'button' && !b.hasAttribute('type')) b.type = 'button';
        if (b.classList.contains('uic-btn')) return;
        if ([...b.classList].some(c => c === 'btn' || c.startsWith('btn-'))) return;
        const v = b.getAttribute('color') || this._o.btnColor;
        b.classList.add('uic-btn');
        const vk = String(v || '').trim().toLowerCase();
        if (PALETTE[vk]) {
          b.classList.add('uic-v-' + vk);
        } else {
          b.style.background = color(v);
          b.style.color = PALETTE.base;
        }
      });
    }
  }

  customElements.define('ui-cards', UiCards);

  /* 外部按鈕控制依序揭曉：<button sequence-next="卡片組id">，另有 sequence-prev、sequence-reset、sequence-start */
  const SEQ_BTNS = { 'sequence-next': 'next', 'sequence-prev': 'prev', 'sequence-reset': 'reset', 'sequence-start': 'start' };
  document.addEventListener('click', e => {
    const b = e.target.closest && e.target.closest('[sequence-next], [sequence-prev], [sequence-reset], [sequence-start]');
    if (!b || b.disabled) return;
    const act = Object.keys(SEQ_BTNS).find(n => b.hasAttribute(n));
    const id = (b.getAttribute(act) || '').trim();
    const host = id ? document.getElementById(id) : null;
    if (!host || host.localName !== 'ui-cards') { console.warn('[ui-cards] ' + act + ' 找不到 id 為「' + id + '」的 ui-cards'); return; }
    e.preventDefault();
    host[SEQ_BTNS[act]]();
  });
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

/* ── mark-fx 行內標記效果：ui-cards 裡的文字可包上 <mark-fx kind="underline" color="red">…</mark-fx> ──
   kind：highlight、underline、strike、circle、double、wavy、cross、arrow、box、bracket；
   其他屬性：color、text-color、thickness、rough、padding、speed、line-style、direction、arrow-length、animate、seed。
   與 ui-play、ui-table、bp-stepper 的 mark-fx 效果相同。文字進入畫面才播放動畫，版面改變時自動重畫；
   內容是之後才動態產生或複製進來的（頁籤、翻面、細節區），也會自動啟動。 */
(function () {
  'use strict';
  if (typeof document === 'undefined') return;
  const COLORS = (window.UiColorTags && window.UiColorTags.colors) || { shell:'#C6C7BD', vanilla:'#DBEDD8', yellow:'#E3D322', pink:'#FF91D7', red:'#EF6661', green:'#71CD76', blue:'#5DBAE8', brave:'#4F8BFF', violet:'#B484E8', gray:'#86877F', key:'#51DBCF', calm:'#A3C4BC', quiet:'#8EA4DE', sage:'#96AE76', playful:'#FFA987', urgent:'#FF2E63', energetic:'#B6FF00', dreamy:'#C394CD', salmon:'#FFC88A' };
  const brandOf = (v) => {
    if (typeof v !== 'string') return v;
    const k = v.trim().toLowerCase();
    return Object.prototype.hasOwnProperty.call(COLORS, k) ? COLORS[k] : v;
  };
  // ─── mark-fx 行內標記效果 ────────────────────────────────────────────────────
  // <mark-fx kind="underline" color="red">文字</mark-fx>
  // 把 ui-play 的 mark-fx 效果用在標題、內文與總標題的文字上：highlight、underline、strike、circle、
  // double、wavy、cross、arrow、box、bracket。文字出現在畫面上時才播放手繪動畫，版面改變時自動重畫。
  const MFX_KINDS = ['highlight', 'underline', 'strike', 'circle', 'double', 'wavy', 'cross', 'arrow', 'box', 'bracket'];
  const MFX_NS = 'http://www.w3.org/2000/svg';

  const mfxNum = (v, d) => { const n = parseFloat(v); return isNaN(n) ? d : n; };
  const mfxHash = (s) => {
    let h = 2166136261;
    for (let i = 0; i < s.length; i++) { h ^= s.charCodeAt(i); h = Math.imul(h, 16777619); }
    return h >>> 0;
  };
  const mfxRng = (seed) => {
    let a = seed >>> 0;
    return () => {
      a = (a + 0x6D2B79F5) | 0;
      let t = Math.imul(a ^ (a >>> 15), 1 | a);
      t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
      return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    };
  };
  const mfxLine = (x1, y1, x2, y2, rough, rnd) => {
    const j = () => (rnd() - 0.5) * rough * 4;
    const L = Math.hypot(x2 - x1, y2 - y1) || 1;
    const nx = -(y2 - y1) / L, ny = (x2 - x1) / L;
    const bow = (rnd() - 0.5) * rough * (2 + L * 0.02);
    const mx = (x1 + x2) / 2 + nx * bow, my = (y1 + y2) / 2 + ny * bow;
    return `M${(x1 + j()).toFixed(1)} ${(y1 + j()).toFixed(1)} Q${mx.toFixed(1)} ${my.toFixed(1)} ${(x2 + j()).toFixed(1)} ${(y2 + j()).toFixed(1)}`;
  };
  const mfxEllipse = (cx, cy, rx, ry, rough, rnd) => {
    const a0 = -Math.PI * (0.55 + rnd() * 0.3);
    const over = 0.25 + rough * 0.45;
    const n = 64, total = Math.PI * 2 + over;
    const drift = (rnd() - 0.5) * 0.12 * rough;
    let d = '';
    for (let i = 0; i <= n; i++) {
      const t = i / n, a = a0 + total * t;
      const k = 1 + drift * t + (rnd() - 0.5) * 0.025 * rough;
      d += (i ? 'L' : 'M') + (cx + Math.cos(a) * rx * k).toFixed(1) + ' ' + (cy + Math.sin(a) * ry * k).toFixed(1);
    }
    return d;
  };
  const mfxJagged = (rough, rnd) => {
    const pts = [], n = 6;
    const j = () => (rnd() * rough * 14).toFixed(1);
    for (let i = 0; i <= n; i++) pts.push(`${(i / n * 100).toFixed(1)}% ${j()}%`);
    for (let i = n; i >= 0; i--) pts.push(`${(i / n * 100).toFixed(1)}% ${(100 - j()).toFixed(1)}%`);
    return `polygon(${pts.join(',')})`;
  };

  /* 文字每一行的矩形（座標相對於 origin 的左上角）。只看文字節點，不含效果圖層本身 */
  function mfxLines(el, origin) {
    const rects = [];
    const walker = document.createTreeWalker(el, NodeFilter.SHOW_TEXT, {
      acceptNode: (n) => n.parentNode.closest('.uic-mfx-layer') ? NodeFilter.FILTER_REJECT : NodeFilter.FILTER_ACCEPT,
    });
    let node;
    while ((node = walker.nextNode())) {
      const rg = document.createRange();
      rg.selectNodeContents(node);
      Array.from(rg.getClientRects()).forEach((r) => { if (r.width > 0.5 && r.height > 0.5) rects.push(r); });
    }
    const merged = [];
    rects.forEach((r) => {
      const m = merged.find((q) => Math.abs(q.top - r.top) < r.height * 0.5);
      if (m) {
        m.left = Math.min(m.left, r.left); m.right = Math.max(m.right, r.right);
        m.top = Math.min(m.top, r.top);    m.bottom = Math.max(m.bottom, r.bottom);
      } else {
        merged.push({ left: r.left, right: r.right, top: r.top, bottom: r.bottom });
      }
    });
    return merged.map((m) => ({ x: m.left - origin.left, y: m.top - origin.top, w: m.right - m.left, h: m.bottom - m.top }));
  }

  /* 線條類效果的 SVG 路徑（highlight 不用路徑） */
  function mfxPaths(kind, lines, o) {
    const { pad, thick, rough, rnd } = o;
    const ds = [];
    const u = lines.reduce((a, r) => ({
      x1: Math.min(a.x1, r.x), y1: Math.min(a.y1, r.y), x2: Math.max(a.x2, r.x + r.w), y2: Math.max(a.y2, r.y + r.h),
    }), { x1: Infinity, y1: Infinity, x2: -Infinity, y2: -Infinity });
    let x1, y1, x2, y2;
    if (kind === 'underline') {
      lines.forEach((r) => { const y = r.y + r.h * 0.92 + pad * 0.5; ds.push(mfxLine(r.x - pad * 0.5, y, r.x + r.w + pad * 0.5, y, rough, rnd)); });
    } else if (kind === 'strike') {
      lines.forEach((r) => { const y = r.y + r.h * 0.55; ds.push(mfxLine(r.x - pad * 0.5, y, r.x + r.w + pad * 0.5, y, rough, rnd)); });
    } else if (kind === 'circle') {
      ds.push(mfxEllipse((u.x1 + u.x2) / 2, (u.y1 + u.y2) / 2, (u.x2 - u.x1) / 2 + pad * 2.5, (u.y2 - u.y1) / 2 + pad * 1.5, rough, rnd));
    } else if (kind === 'double') {
      lines.forEach((r) => {
        const y = r.y + r.h * 0.9 + pad * 0.5, a = r.x - pad * 0.5, b = r.x + r.w + pad * 0.5;
        ds.push(mfxLine(a, y, b, y, rough, rnd), mfxLine(a, y + thick * 2.4, b, y + thick * 2.4, rough, rnd));
      });
    } else if (kind === 'wavy') {
      const A = Math.max(1.5, thick * 0.8);
      lines.forEach((r) => {
        const y = r.y + r.h * 0.92 + pad * 0.5, n = Math.max(2, Math.ceil((r.w + pad) / 6));
        ds.push(`M${(r.x - pad * 0.5).toFixed(1)} ${y.toFixed(1)} q3 ${-A} 6 0` + ' t6 0'.repeat(n - 1));
      });
    } else if (kind === 'cross') {
      x1 = u.x1 - pad; y1 = u.y1 - pad * 0.5; x2 = u.x2 + pad; y2 = u.y2 + pad * 0.5;
      ds.push(mfxLine(x1, y1, x2, y2, rough, rnd), mfxLine(x1, y2, x2, y1, rough, rnd));
    } else if (kind === 'arrow') {
      /* 箭頭從 direction 那一側指向文字：left（預設）、right、top、bottom */
      const L = o.arrowLen, hd = Math.max(8, thick * 3.2);
      const cx = (u.x1 + u.x2) / 2, cy = (u.y1 + u.y2) / 2, gap = pad + 6;
      const V = { left: [1, 0], right: [-1, 0], top: [0, 1], bottom: [0, -1] }[o.direction] || [1, 0];
      const ex = V[0] === 1 ? u.x1 - gap : V[0] === -1 ? u.x2 + gap : cx;
      const ey = V[1] === 1 ? u.y1 - gap : V[1] === -1 ? u.y2 + gap : cy;
      const sx = ex - V[0] * L, sy = ey - V[1] * L, px = -V[1], py = V[0];
      ds.push(mfxLine(sx, sy, ex, ey, rough * 0.6, rnd),
        `M${(ex - V[0] * hd + px * hd * 0.55).toFixed(1)} ${(ey - V[1] * hd + py * hd * 0.55).toFixed(1)} L${ex.toFixed(1)} ${ey.toFixed(1)} L${(ex - V[0] * hd - px * hd * 0.55).toFixed(1)} ${(ey - V[1] * hd - py * hd * 0.55).toFixed(1)}`);
    } else if (kind === 'box') {
      x1 = u.x1 - pad; y1 = u.y1 - pad * 0.5; x2 = u.x2 + pad; y2 = u.y2 + pad * 0.5;
      ds.push(mfxLine(x1, y1, x2, y1, rough, rnd), mfxLine(x2, y1, x2, y2, rough, rnd), mfxLine(x2, y2, x1, y2, rough, rnd), mfxLine(x1, y2, x1, y1, rough, rnd));
    } else if (kind === 'bracket') {
      const bw = Math.min(12, (u.y2 - u.y1) * 0.25);
      x1 = u.x1 - pad; x2 = u.x2 + pad; y1 = u.y1 - pad * 0.5; y2 = u.y2 + pad * 0.5;
      ds.push(mfxLine(x1 + bw, y1, x1, y1, rough, rnd) + mfxLine(x1, y1, x1, y2, rough, rnd).replace(/^M/, 'L') + mfxLine(x1, y2, x1 + bw, y2, rough, rnd).replace(/^M/, 'L'));
      ds.push(mfxLine(x2 - bw, y1, x2, y1, rough, rnd) + mfxLine(x2, y1, x2, y2, rough, rnd).replace(/^M/, 'L') + mfxLine(x2, y2, x2 - bw, y2, rough, rnd).replace(/^M/, 'L'));
    }
    return ds;
  }

  function mfxPlay(node, frames, ms) {
    if (!node.animate) return Promise.resolve();
    const a = node.animate(frames, { duration: Math.max(1, ms), easing: 'ease-in-out', fill: 'forwards' });
    return a.finished.then(() => a, () => a);
  }

  /* 最近的非行內祖先，版面寬度改變時才需要重畫 */
  function mfxHost(el) {
    let p = el.parentElement;
    while (p && p !== document.body && getComputedStyle(p).display.indexOf('inline') === 0) p = p.parentElement;
    return p || document.body;
  }

  function injectMfxCSS() {
    if (document.getElementById('ui-cards-mfx-style')) return;
    const s = document.createElement('style');
    s.id = 'ui-cards-mfx-style';
    s.textContent = [
      'ui-cards mark-fx{display:inline;position:relative;z-index:0;background:transparent;color:inherit}',
      '.uic-mfx-layer{position:absolute;left:0;top:0;width:0;height:0;overflow:visible;pointer-events:none}',
      '.uic-mfx-under{z-index:-1}',
      '.uic-mfx-over{z-index:1}',
      '.uic-mfx-hl{position:absolute;transform-origin:left center}',
      '.uic-mfx-layer svg{position:absolute;left:0;top:0;width:1px;height:1px;overflow:visible}',
    ].join('\n');
    document.head.appendChild(s);
  }

  function bootMark(el) {
    /* _uitm 與 ui-table.js 共用：已被任一元件啟動的標記不重複處理 */
    if (el._uitm) return;
    el._uitm = true;

    let kind = String(el.getAttribute('kind') || 'highlight').trim().toLowerCase();
    if (MFX_KINDS.indexOf(kind) < 0) {
      console.warn(`[ui-cards] mark-fx kind="${kind}" 不是有效的值（${MFX_KINDS.join(' / ')}），已改用 highlight。`);
      kind = 'highlight';
    }
    const colRaw = el.getAttribute('color');
    let col = colRaw ? brandOf(colRaw) : null;
    if (colRaw && col === colRaw && !/^#|^rgb/i.test(colRaw.trim())) {
      console.warn(`[ui-cards] mark-fx color="${colRaw}" 不是有效的色彩，已改用 yellow。`);
      col = null;
    }
    col = col || '#E3D322';

    const thick = mfxNum(el.getAttribute('thickness'), 3);
    const rough = Math.min(1, Math.max(0, mfxNum(el.getAttribute('rough'), 0.5)));
    const pad = mfxNum(el.getAttribute('padding'), 4);
    const speed = mfxNum(el.getAttribute('speed'), 600);
    const lineStyle = String(el.getAttribute('line-style') || 'solid').trim().toLowerCase();
    const animate = el.getAttribute('animate') !== 'false';
    const seedAttr = el.getAttribute('seed');
    const seed = seedAttr != null && seedAttr !== ''
      ? (/^\d+$/.test(seedAttr) ? parseInt(seedAttr, 10) : mfxHash(seedAttr))
      : mfxHash(kind + '|' + el.textContent);
    const opts = {
      pad, thick, rough,
      direction: String(el.getAttribute('direction') || 'left').trim().toLowerCase(),
      arrowLen: mfxNum(el.getAttribute('arrow-length'), 48),
    };

    injectMfxCSS();
    Array.from(el.children).forEach((c) => { if (c.classList.contains('uic-mfx-layer')) el.removeChild(c); });
    const layer = document.createElement('span');
    layer.className = 'uic-mfx-layer ' + (kind === 'highlight' ? 'uic-mfx-under' : 'uic-mfx-over');
    layer.setAttribute('aria-hidden', 'true');
    el.appendChild(layer);
    if (kind === 'highlight') {
      const tc = el.getAttribute('text-color');
      el.style.color = (tc && brandOf(tc)) || '#0C0D0C';
    }

    let tok = 0;
    let started = false;

    function render(anim) {
      const my = ++tok;
      while (layer.firstChild) layer.removeChild(layer.firstChild);
      const lines = mfxLines(el, layer.getBoundingClientRect());
      if (!lines.length) return false;
      const rnd = mfxRng(seed);
      let seq = Promise.resolve();

      if (kind === 'highlight') {
        const nodes = lines.map((r) => {
          const d = document.createElement('div');
          d.className = 'uic-mfx-hl';
          const ey = r.h * 0.08;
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
          const total = nodes.reduce((s, n) => s + n.offsetWidth, 0) || 1;
          nodes.forEach((n) => {
            seq = seq.then(() => {
              if (my !== tok) return;
              return mfxPlay(n, [{ transform: 'scaleX(0)' }, { transform: 'scaleX(1)' }], speed * n.offsetWidth / total)
                .then((a) => { if (my === tok) { n.style.transform = ''; if (a && a.cancel) a.cancel(); } });
            });
          });
        }
        return true;
      }

      const ds = mfxPaths(kind, lines, Object.assign({ rnd }, opts));
      const svg = document.createElementNS(MFX_NS, 'svg');
      layer.appendChild(svg);
      const dash = lineStyle === 'dashed' ? '10 7' : lineStyle === 'dotted' ? '0.1 ' + (thick * 2.6).toFixed(1) : 'none';
      const paths = ds.map((d) => {
        const p = document.createElementNS(MFX_NS, 'path');
        p.setAttribute('fill', 'none');
        p.setAttribute('stroke', col);
        p.setAttribute('stroke-width', thick);
        p.setAttribute('stroke-linecap', 'round');
        p.setAttribute('stroke-linejoin', 'round');
        p.setAttribute('d', d);
        svg.appendChild(p);
        return p;
      });
      if (!anim) { paths.forEach((p) => { p.style.strokeDasharray = dash; }); return true; }
      const lens = paths.map((p) => p.getTotalLength());
      const total = lens.reduce((a, b) => a + b, 0) || 1;
      paths.forEach((p, i) => { p.style.strokeDasharray = lens[i]; p.style.strokeDashoffset = lens[i]; });
      paths.forEach((p, i) => {
        seq = seq.then(() => {
          if (my !== tok) return;
          return mfxPlay(p, [{ strokeDashoffset: lens[i] }, { strokeDashoffset: 0 }], speed * lens[i] / total)
            .then((a) => {
              if (my !== tok) return;
              p.style.strokeDasharray = dash;
              p.style.strokeDashoffset = '0';
              if (a && a.cancel) a.cancel();
            });
        });
      });
      return true;
    }

    /* 版面寬度變動（換行位置改變）時重畫，不再播放動畫 */
    function watch() {
      const host = mfxHost(el);
      const last = host.getBoundingClientRect();
      let lw = last.width, lh = last.height, raf = 0;
      const relayout = () => {
        if (!el.isConnected) return;
        const r = host.getBoundingClientRect();
        if (Math.abs(r.width - lw) < 0.5 && Math.abs(r.height - lh) < 0.5) return;
        lw = r.width; lh = r.height;
        cancelAnimationFrame(raf);
        raf = requestAnimationFrame(() => render(false));
      };
      if (window.ResizeObserver) new ResizeObserver(relayout).observe(host);
      else window.addEventListener('resize', relayout);
    }

    function start() {
      if (started || !el.isConnected) return false;
      if (render(animate)) { started = true; watch(); return true; }
      return false;
    }

    /* 文字進入畫面才開始畫，所以 progress-show 尚未揭示的步驟不會在看不到時就畫完 */
    if (window.IntersectionObserver) {
      const io = new IntersectionObserver((entries) => {
        if (!el.isConnected) { io.disconnect(); return; }
        if (entries.some((e) => e.isIntersecting) && start()) io.disconnect();
      }, { threshold: 0.01 });
      io.observe(el);
    } else {
      requestAnimationFrame(start);
    }

    el._uitmReplay = () => { if (started) render(true); else start(); };
  }

  function initMarks(root) {
    (root || document).querySelectorAll('ui-cards mark-fx').forEach(bootMark);
  }
  const scan = (n) => {
    if (n.nodeType !== 1) return;
    if (n.localName === 'mark-fx' && n.closest('ui-cards')) bootMark(n);
    else if (n.querySelectorAll) n.querySelectorAll('mark-fx').forEach((m) => { if (m.closest('ui-cards')) bootMark(m); });
  };
  const start = () => {
    initMarks();
    new MutationObserver((ms) => ms.forEach((m) => m.addedNodes.forEach(scan))).observe(document.body, { childList: true, subtree: true });
  };
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', start); else start();
})();
