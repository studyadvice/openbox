/*!
 * arrow-flow.js  v2.0.0
 * <arrow-flow> custom element — sequential step reveal + branching
 * No Shadow DOM · No external dependencies
 *
 * ─── 基本用法 ────────────────────────────────────────────────────────────────
 *  <arrow-flow theme="blue" gap="72px" arrow-tip="md"
 *              reveal="cumulative" animation="fade"
 *              equal-height on-complete="result-id" current="0"
 *              box-shadow="0 4px 24px rgba(0,0,0,.55)"
 *              border-width="2.5px" border-radius="6px"
 *              header-font-size="1rem" header-letter-spacing="0.04em"
 *              header-gradient="down" header-accent-line="left"
 *              content-font-size="1.125rem" content-line-height="1.5"
 *              arrow-glow arrow-style="solid"
 *              branch-label-theme="green" branch-dim="0.30">
 *    <flow-step title="Step 1">HTML content</flow-step>
 *    <flow-step title="Step 2" header-color="violet" border-color="brave">…</flow-step>
 *    <flow-branch>
 *      <branch-option label="方案 A" theme="green">
 *        <flow-step title="A-1">…</flow-step>
 *        <flow-step title="A-2">…</flow-step>
 *      </branch-option>
 *      <branch-option label="方案 B" theme="playful">
 *        <flow-step title="B-1">…</flow-step>
 *      </branch-option>
 *    </flow-branch>
 *    <flow-step title="共同結尾">…</flow-step>   ← 合流後的主流程步驟
 *  </arrow-flow>
 *
 * ─── 全域設定 ─────────────────────────────────────────────────────────────────
 *  ArrowFlow.config({ theme:'blue', arrowTip:'lg', gap:'80px',
 *                     boxShadow:'…', borderWidth:'2px', borderRadius:'8px',
 *                     headerGradient:'down', headerAccentLine:'left',
 *                     headerFontSize:'1rem', headerLetterSpacing:'0.04em',
 *                     contentFontSize:'1.125rem', contentLineHeight:'1.5',
 *                     arrowGlow: true, branchLabelTheme:'green', branchDim:'0.30' })
 *
 * ─── 樣式屬性速查（arrow-flow 層級）────────────────────────────────────────────
 *  box-shadow          — 盒子陰影，例如 "0 4px 24px rgba(0,0,0,.55),inset 0 1px 0 rgba(255,255,255,.08)"
 *  border-width        — 邊框粗細，預設 "2.5px"
 *  border-radius       — 盒子圓角，預設 "5px"
 *  header-gradient     — header 漸層方向："down"|"up"|"none"，預設 "none"
 *  header-accent-line  — header 強調線位置："left"|"top"|"none"，預設 "none"
 *  header-font-size    — header 字體大小，預設 "1.125rem"
 *  header-letter-spacing — header 字距，預設 "0"
 *  content-font-size   — content 字體大小，預設 "1.125rem"
 *  content-line-height — content 行高，預設 "1.5"
 *  arrow-glow          — 布林屬性，啟用箭頭 SVG drop-shadow
 *  arrow-style         — "solid"|"dashed"，預設 "solid"
 *  branch-label-theme  — 分支選項按鈕顏色，預設 "green"
 *  branch-dim          — 未選中分支的透明度 (0.78~1)，預設 "0.80"
 *
 * ─── flow-step 個別屬性 ────────────────────────────────────────────────────────
 *  title               — 步驟標題
 *  header-color        — 覆寫 header 背景色
 *  border-color        — 覆寫邊框色
 *  width               — 固定欄寬，例如 "220px"
 *
 * ─── branch-option 屬性 ─────────────────────────────────────────────────────────
 *  label               — 分支選擇按鈕文字
 *  theme               — 分支色系（palette key 或 hex）
 *
 * ─── 程式化控制（可搭配 link-when 或自己的腳本）──────────────────────────────────
 *  el.next()          — 前進一步，有前進回傳 true。停在尚未選擇的分支時，需傳入
 *                       el.next(0) 或 el.next('方案 A')（序號從 0 起算，或 label）選路線；
 *                       已選路線但未走完時，推進該路線的下一步
 *  el.reset()         — 回到初始狀態（依 current 屬性），結尾區塊重新隱藏
 *  el.current         — 主流程已揭示的步驟數（從 1 起算，分支內的進度不計入）
 *  el.total           — 主流程步驟總數（不含分支內的步驟）
 *
 * ─── <arrow-pointer> 子元件 ─────────────────────────────────────────────────────
 *  <arrow-pointer target="div_id" text="目標文字" nth="2" color="key"
 *                 size="12px" duration="1500" from="top-left" highlight="underline">
 *  用箭頭指向 #div_id 裡第 2 個「目標文字」並畫上圈選；寫在 <flow-step> 裡時，
 *  等該步驟揭示才畫。完整屬性見檔案後段的 arrow-pointer 區塊與 README。
 *
 * ─── <page-arrow> 整頁大箭頭 ──────────────────────────────────────────────────
 *  <page-arrow target="sec_id" text="立即報名" color="yellow" dim hide-after="3000">
 *  從離目標最遠的畫面角落畫一支大箭頭到目標，dim 讓目標以外的背景變暗。
 *
 * ─── Events (bubble) ─────────────────────────────────────────────────────────
 *  step-change    → e.detail = { index, path, branchId }
 *  branch-select  → e.detail = { branchId, label }
 *  flow-complete  → e.detail = { totalSteps, path }
 */
(function () {
  'use strict';

  /* ── 色板 ─────────────────────────────────────────────────────────────────── */
  const P = {
    bg      : '#0C0D0C', shell   : '#C6C7BD',
    vanilla : '#DBEDD8', yellow  : '#E3D322',
    brave   : '#4F8BFF',
    pink    : '#FF91D7',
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
    'bg-alternative': '#2D2D2D',
  };

  /* ── 箭頭尖端尺寸 ──────────────────────────────────────────────────────────── */
  const TIPS = {
    sm : { hh: 16, hw: 18 },
    md : { hh: 24, hw: 28 },
    lg : { hh: 34, hw: 36 },
    xl : { hh: 40, hw: 44 },
  };

  /* ── 全域預設值 ────────────────────────────────────────────────────────────── */
  const DEF = {
    /* 流程行為 */
    theme             : 'shell',
    headerColor       : null,
    borderColor       : null,
    arrowColor        : null,
    arrowTip          : 'md',
    gap               : '72px',
    equalHeight       : false,
    reveal            : 'cumulative',
    animation         : 'fade',
    current           : 0,
    stepWidth         : null,
    arrowStyle        : 'solid',
    /* 新增：樣式彈性屬性 */
    boxShadow         : 'none',
    borderWidth       : '2.5px',
    borderRadius      : '5px',
    headerGradient    : 'none',      // 'down' | 'up' | 'none'
    headerAccentLine  : 'none',      // 'left' | 'top' | 'none'
    headerFontSize    : '1.125rem',
    headerLetterSpacing: '0',
    contentFontSize   : '1.125rem',
    contentLineHeight : '1.5',
    arrowGlow         : false,
    /* 分支 */
    branchLabelTheme  : 'green',
    branchDim         : '0.80',
  };

  window.ArrowFlow = {
    PALETTE : P,
    config(opts = {}) {
      Object.keys(opts).forEach(k => {
        const ck = k.replace(/-([a-z])/g, (_, c) => c.toUpperCase());
        if (ck in DEF) DEF[ck] = opts[k];
      });
    },
  };

  /* ── 工具函式 ──────────────────────────────────────────────────────────────── */
  const clr  = n => {
    if (!n) return null;
    const k = String(n).trim().toLowerCase();
    return P[n] ?? P[k] ?? (k === 'base' ? '#0C0D0C' : n);
  };
  const toW  = v => (!v ? null : /^\d+$/.test(v) ? v + 'px' : v);

  function ctrst(hex) {
    if (!hex || hex[0] !== '#') return P.shell;
    const r = parseInt(hex.slice(1,3),16);
    const g = parseInt(hex.slice(3,5),16);
    const b = parseInt(hex.slice(5,7),16);
    return (0.299*r + 0.587*g + 0.114*b)/255 > 0.55 ? P.bg : P.shell;
  }

  /* 讓同色略微變暗，用於 header gradient stop */
  function darken(hex, pct = 0.12) {
    if (!hex || hex[0] !== '#') return hex;
    const r = Math.max(0, Math.round(parseInt(hex.slice(1,3),16) * (1-pct)));
    const g = Math.max(0, Math.round(parseInt(hex.slice(3,5),16) * (1-pct)));
    const b = Math.max(0, Math.round(parseInt(hex.slice(5,7),16) * (1-pct)));
    return '#' + [r,g,b].map(v=>v.toString(16).padStart(2,'0')).join('');
  }

  /* ── CSS 注入（僅一次）────────────────────────────────────────────────────── */
  function injectCSS() {
    if (document.getElementById('af-css')) return;
    const s = document.createElement('style');
    s.id = 'af-css';
    s.textContent = `
flow-step, flow-branch, branch-option { display: none; }
arrow-flow { display: block; }

/* ── 主行容器 ── */
.af-w  { display: flex; align-items: stretch; }
.af-sc { flex: 1 1 0; display: flex; flex-direction: column; min-width: 0; }

/* ── 步驟盒子 ── */
.af-bx {
  flex: 1; display: flex; flex-direction: column;
  border-style: solid;
  border-width: var(--af-bw, 2.5px);
  border-color: var(--af-bd);
  border-radius: var(--af-br, 5px);
  overflow: hidden;
  box-shadow: var(--af-bs, none);
  opacity: 0;
}
.af-bx.af-fade  { transition: opacity .38s ease; }
.af-bx.af-slide { transition: opacity .38s ease, transform .38s ease;
                   transform: translateX(-22px); }
.af-bx.af-none  { transition: none; }
.af-bx.af-on                 { opacity: 1; }
.af-bx.af-slide.af-on        { transform: translateX(0); }

/* ── Header ── */
.af-hd {
  padding: 10px 16px;
  font-size: var(--af-hfs, 1.125rem);
  font-weight: 700;
  line-height: 1.4;
  letter-spacing: var(--af-hls, 0);
  flex-shrink: 0;
  background: var(--af-hbg-css);
  color: var(--af-hfg);
  position: relative;
}
/* header accent line — left */
.af-hd.accent-left::before {
  content: '';
  position: absolute;
  left: 0; top: 0; bottom: 0;
  width: 4px;
  background: var(--af-accent-line-clr, rgba(255,255,255,0.30));
  border-radius: 0 2px 2px 0;
}
/* header accent line — top */
.af-hd.accent-top::before {
  content: '';
  position: absolute;
  top: 0; left: 0; right: 0;
  height: 3px;
  background: var(--af-accent-line-clr, rgba(255,255,255,0.30));
}

/* ── Content ── */
.af-ct {
  padding: 16px;
  font-size: var(--af-cfs, 1.125rem);
  line-height: var(--af-clh, 1.5);
  color: rgba(198,199,189,0.92);
  background-color: #0C0D0C;
  flex: 1;
  border-top: 1px solid rgba(198,199,189,0.10);
}

/* ── 箭頭欄 ── */
.af-ar {
  flex-shrink: 0;
  display: flex; flex-direction: column;
  align-items: center; justify-content: center;
  transition: opacity .3s;
  gap: 4px;
}
.af-ar.lk { opacity: .10; cursor: default;  pointer-events: none; }
.af-ar.ac { opacity: 1;   cursor: pointer;  pointer-events: auto; }
.af-ar.ps { opacity: .35; cursor: default;  pointer-events: none; }
.af-ar.ac:hover { opacity: 0.78; }
.af-ar-label {
  font-size: 0.72rem;
  color: rgba(198,199,189,0.55);
  text-align: center;
  max-width: 100%;
  line-height: 1.2;
  padding: 0 4px;
}

/* ── SVG 箭頭 ── */
.af-sv { display: block; width: 86%; height: auto; }

/* ── on-complete 揭露 ── */
.af-reveal { animation: af-reveal-in .5s ease both; }
@keyframes af-reveal-in {
  from { opacity: 0; transform: translateY(12px); }
  to   { opacity: 1; transform: none; }
}

/* ══════════════════════════════════════════════════════════════
   分支區塊
══════════════════════════════════════════════════════════════ */
.af-branch-wrap {
  width: 100%;
  display: flex;
  flex-direction: column;
  margin: 0;
  padding: 0;
}

/* 選擇按鈕列 */
.af-branch-btns {
  display: flex;
  flex-wrap: wrap;
  gap: 10px;
  padding: 14px 0 10px 0;
  align-items: center;
}
.af-branch-btn {
  padding: 7px 18px;
  border: 2px solid var(--af-btn-clr);
  border-radius: 4px;
  background: transparent;
  color: var(--af-btn-clr);
  font-size: 1rem;
  font-weight: 600;
  cursor: pointer;
  transition: background .2s, color .2s;
  line-height: 1.3;
}
.af-branch-btn:hover {
  background: var(--af-btn-clr);
  color: #0C0D0C;
}
.af-branch-btn.selected {
  background: var(--af-btn-clr);
  color: #0C0D0C;
}

/* 主幹垂直線 + 縮排 */
.af-branch-body {
  display: flex;
  flex-direction: column;
  gap: 0;
  border-left: 2px solid rgba(198,199,189,0.20);
  margin-left: 8px;
  padding-left: 18px;
}

/* 單一分支路徑容器 */
.af-branch-path {
  display: flex;
  flex-direction: column;
}
/* 橫向短連接線 */
.af-branch-path::before {
  content: '';
  display: block;
  width: 18px;
  height: 2px;
  background: rgba(198,199,189,0.20);
  margin-left: -18px;
  margin-bottom: 0;
  position: relative;
  top: 20px;
}

/* 分支路徑標題列 */
.af-branch-path-title {
  font-size: 0.85rem;
  font-weight: 700;
  color: var(--af-branch-clr);
  padding: 6px 0 8px 0;
  letter-spacing: 0.03em;
  opacity: 0.92;
}

/* 未啟用的分支路徑 */
.af-branch-path.dimmed {
  opacity: var(--af-branch-dim, 0.80);
  pointer-events: none;
}
/* 已選中的分支路徑：啟用 */
.af-branch-path.active {
  opacity: 1;
  pointer-events: auto;
}
/* 尚未選擇任何分支時，所有路徑都半可見 */
.af-branch-path.pending {
  opacity: 0.82;
  pointer-events: none;
}

/* 分支內的水平步驟列（復用 af-w） */
.af-branch-row {
  display: flex;
  align-items: stretch;
}

/* 分支到主流程之間的合流箭頭區 */
.af-merge-arrow {
  display: flex;
  align-items: center;
  justify-content: center;
  padding: 10px 0;
  opacity: 0;
  transition: opacity .4s ease;
}
.af-merge-arrow.visible { opacity: 0.70; }
.af-merge-arrow svg { display: block; }
`;
    (document.head || document.documentElement).appendChild(s);
  }

  /* ── SVG 箭頭製作 ─────────────────────────────────────────────────────────── */
  let glowSeq = 0;   // 每個發光箭頭使用獨立的濾鏡 id，避免多個箭頭顏色不同時互相覆蓋
  function makeSVG(tipKey, fill, style, glow) {
    const t  = TIPS[tipKey] || TIPS.md;
    const W  = 80;
    const cy = 20;
    const hs = W - t.hw;
    const ns = 'http://www.w3.org/2000/svg';

    const svg = document.createElementNS(ns, 'svg');
    svg.setAttribute('viewBox', `0 0 ${W} 40`);
    svg.setAttribute('preserveAspectRatio', 'xMidYMid meet');
    svg.setAttribute('aria-hidden', 'true');
    svg.classList.add('af-sv');

    if (glow) {
      const defs = document.createElementNS(ns, 'defs');
      const filt = document.createElementNS(ns, 'filter');
      const gid = 'af-glow-' + (++glowSeq);
      filt.setAttribute('id', gid);
      filt.setAttribute('x', '-20%'); filt.setAttribute('y', '-60%');
      filt.setAttribute('width', '140%'); filt.setAttribute('height', '220%');
      const fe = document.createElementNS(ns, 'feDropShadow');
      fe.setAttribute('dx', '0'); fe.setAttribute('dy', '0');
      fe.setAttribute('stdDeviation', '2.5');
      fe.setAttribute('flood-color', fill);
      fe.setAttribute('flood-opacity', '0.85');
      filt.appendChild(fe);
      defs.appendChild(filt);
      svg.appendChild(defs);
      svg.setAttribute('filter', `url(#${gid})`);
    }

    let shaft;
    if (style === 'dashed') {
      shaft = document.createElementNS(ns, 'line');
      shaft.setAttribute('x1', '0');   shaft.setAttribute('y1', String(cy));
      shaft.setAttribute('x2', String(hs+1)); shaft.setAttribute('y2', String(cy));
      shaft.setAttribute('stroke', fill);
      shaft.setAttribute('stroke-width', '5');
      shaft.setAttribute('stroke-dasharray', '8 5');
      shaft.setAttribute('stroke-linecap', 'round');
    } else {
      shaft = document.createElementNS(ns, 'rect');
      shaft.setAttribute('x', '0');      shaft.setAttribute('y', '17');
      shaft.setAttribute('width', String(hs+3));
      shaft.setAttribute('height', '6');
      shaft.setAttribute('fill', fill);
    }

    const head = document.createElementNS(ns, 'polygon');
    head.setAttribute('points',
      `${hs},${cy - t.hh/2} ${W},${cy} ${hs},${cy + t.hh/2}`);
    head.setAttribute('fill', fill);

    svg.appendChild(shaft);
    svg.appendChild(head);
    return svg;
  }

  /* 垂直合流箭頭（向下） */
  function makeMergeSVG(fill) {
    const ns  = 'http://www.w3.org/2000/svg';
    const svg = document.createElementNS(ns, 'svg');
    svg.setAttribute('viewBox', '0 0 24 36');
    svg.setAttribute('width', '24'); svg.setAttribute('height', '36');
    svg.setAttribute('aria-hidden', 'true');

    const line = document.createElementNS(ns, 'line');
    line.setAttribute('x1','12'); line.setAttribute('y1','0');
    line.setAttribute('x2','12'); line.setAttribute('y2','24');
    line.setAttribute('stroke', fill);
    line.setAttribute('stroke-width', '3');
    line.setAttribute('stroke-linecap', 'round');

    const head = document.createElementNS(ns, 'polygon');
    head.setAttribute('points', '4,20 20,20 12,34');
    head.setAttribute('fill', fill);

    svg.appendChild(line);
    svg.appendChild(head);
    return svg;
  }

  /* ── 主元件類別 ───────────────────────────────────────────────────────────── */
  class ArrowFlowEl extends HTMLElement {
    connectedCallback() {
      if (this._up) return;
      this._up = true;
      injectCSS();
      document.readyState === 'loading'
        ? document.addEventListener('DOMContentLoaded', () => this._init())
        : Promise.resolve().then(() => this._init());
    }

    _o(attr, dk, fb = null) {
      const v = this.getAttribute(attr);
      if (v !== null && v !== '') return v;
      const d = DEF[dk];
      return (d !== undefined && d !== null) ? String(d) : fb;
    }

    _bool(attr, dk) {
      return this.hasAttribute(attr) || !!DEF[dk];
    }

    _init() {
      /* ── 讀取全域屬性 ── */
      const theme    = this._o('theme',         'theme',        'shell');
      const hcA      = this._o('header-color',   'headerColor',  null);
      const bcA      = this._o('border-color',   'borderColor',  null);
      const acA      = this._o('arrow-color',    'arrowColor',   null);
      const tip      = this._o('arrow-tip',      'arrowTip',     'md');
      const gap      = (() => { const g = this._o('gap','gap','72px'); return /^\d+$/.test(g)?g+'px':g; })();
      const rev      = this._o('reveal',         'reveal',       'cumulative');
      const anim     = this._o('animation',      'animation',    'fade');
      const eqH      = this._bool('equal-height','equalHeight');
      const start    = Math.min(Math.max(parseInt(this._o('current','current','0'))||0,0),99);
      const arStyle  = this._o('arrow-style',    'arrowStyle',   'solid');
      const arGlow   = this._bool('arrow-glow',  'arrowGlow');
      const globalW  = toW(this._o('step-width', 'stepWidth',    null));

      /* ── 新增樣式屬性 ── */
      const boxShadow   = this._o('box-shadow',           'boxShadow',          'none');
      const borderWidth = this._o('border-width',          'borderWidth',        '2.5px');
      const borderRadius= this._o('border-radius',         'borderRadius',       '5px');
      const hdrGrad     = this._o('header-gradient',       'headerGradient',     'none');
      const hdrAccent   = this._o('header-accent-line',    'headerAccentLine',   'none');
      const hdrFS       = this._o('header-font-size',      'headerFontSize',     '1.125rem');
      const hdrLS       = this._o('header-letter-spacing', 'headerLetterSpacing','0');
      const cntFS       = this._o('content-font-size',     'contentFontSize',    '1.125rem');
      const cntLH       = this._o('content-line-height',   'contentLineHeight',  '1.5');

      /* ── 分支樣式屬性 ── */
      const branchLabelTheme = this._o('branch-label-theme','branchLabelTheme','green');
      const branchDim        = this._o('branch-dim',        'branchDim',       '0.80');

      /* ── 色彩解析 ── */
      const thHex  = clr(theme) || P.shell;
      const baseHB = clr(hcA)   || thHex;
      const baseBD = clr(bcA)   || thHex;
      const arrClr = clr(acA)   || thHex;
      const brBtnClr = clr(branchLabelTheme) || P.green;

      /* ── on-complete ── */
      const ocId = this.getAttribute('on-complete');
      this._oc = ocId ? document.getElementById(ocId) : null;
      if (this._oc) this._oc.style.display = 'none';

      /* ── 狀態 ── */
      this._rev    = rev;
      this._eqH    = eqH;
      this._anim   = anim;
      this._cur    = start;
      this._path   = [];          // 記錄選擇路徑
      this._branchDone = false;   // 目前有無通過一個分支

      /* ── 解析子節點為「段落」清單 ──────────────────────────────────────────
         每個段落是 { type:'step', … } 或 { type:'branch', options:[…] }
      ─────────────────────────────────────────────────────────────────────── */
      const segments = this._parseSegments();
      if (!segments.length) return;

      const animCls = { fade:'af-fade', slide:'af-slide', none:'af-none' }[anim] ?? 'af-fade';

      /* 清空並重建（原始標記存起來，reset() 要用） */
      if (this._src === undefined) this._src = this.innerHTML;
      this.innerHTML = '';

      /* ── 渲染 ── */
      this._bx      = [];   // 所有步驟 box 元素（主流程 + 分支內）
      this._ar      = [];   // 主流程箭頭欄元素
      this._segMeta = [];   // 每個 segment 的附加資訊
      this._branchEls = []; // { wrap, paths: [{btn, pathEl, steps, arrows}] }[]

      const wrap = document.createElement('div');
      wrap.className = 'af-w';
      this._mainWrap = wrap;

      /* 追蹤目前主流程已展示多少步驟（用於 start 支援） */
      let mainStepIdx = 0;

      segments.forEach((seg, si) => {
        if (seg.type === 'step') {
          const shown  = mainStepIdx <= start;
          const col    = this._makeStepCol(seg, {
            baseHB, baseBD, hdrGrad, hdrAccent, hdrFS, hdrLS,
            cntFS, cntLH, boxShadow, borderWidth, borderRadius,
            animCls, globalW, shown,
          });
          wrap.appendChild(col.colEl);
          this._bx.push(col.boxEl);
          this._segMeta.push({ type:'step', mainIdx: mainStepIdx, segIdx: si });

          /* 如果後面還有 segment，加箭頭欄 */
          const hasNext = si < segments.length - 1;
          if (hasNext) {
            const nextIsBranch = segments[si+1]?.type === 'branch';
            const arEl = this._makeArrow({
              tip, arrClr, arStyle, arGlow, gap,
              state: mainStepIdx < start ? 'ps'
                   : mainStepIdx === start ? 'ac'
                   : 'lk',
              onClick: () => this._mainFwd(si),
              label: nextIsBranch ? '選擇路徑' : null,
            });
            wrap.appendChild(arEl);
            this._ar.push({ el: arEl, segIdx: si });
          }

          mainStepIdx++;
        } else if (seg.type === 'branch') {
          /* 分支區塊 */
          const branchWrap = document.createElement('div');
          branchWrap.className = 'af-branch-wrap';

          /* 選擇按鈕列 */
          const btnsDiv = document.createElement('div');
          btnsDiv.className = 'af-branch-btns';

          /* 分支主體 */
          const bodyDiv = document.createElement('div');
          bodyDiv.className = 'af-branch-body';

          const pathsData = [];

          seg.options.forEach((opt, oi) => {
            const optClr = clr(opt.theme) || thHex;
            const optHB  = optClr;
            const optBD  = optClr;

            /* 選擇按鈕 */
            const btn = document.createElement('button');
            btn.className = 'af-branch-btn';
            /* branch-option 自己有 theme 就用它；沒有才用 branch-label-theme */
            btn.style.setProperty('--af-btn-clr', opt.theme ? optClr : brBtnClr);
            btn.textContent = opt.label || `路徑 ${oi+1}`;
            btnsDiv.appendChild(btn);

            /* 路徑容器 */
            const pathEl = document.createElement('div');
            pathEl.className = 'af-branch-path pending';
            pathEl.style.setProperty('--af-branch-clr', optClr);
            pathEl.style.setProperty('--af-branch-dim', branchDim);

            /* 路徑標題 */
            const ptitle = document.createElement('div');
            ptitle.className = 'af-branch-path-title';
            ptitle.textContent = opt.label || `路徑 ${oi+1}`;
            pathEl.appendChild(ptitle);

            /* 路徑內部水平步驟列 */
            const rowEl = document.createElement('div');
            rowEl.className = 'af-branch-row';

            const pathSteps   = [];
            const pathArrows  = [];

            opt.steps.forEach((step, pi) => {
              const col = this._makeStepCol(step, {
                baseHB: optHB, baseBD: optBD,
                hdrGrad, hdrAccent, hdrFS, hdrLS,
                cntFS, cntLH, boxShadow, borderWidth, borderRadius,
                animCls, globalW: step.width ? toW(step.width) : globalW,
                shown: false, /* 分支內步驟一律從隱藏開始 */
              });
              rowEl.appendChild(col.colEl);
              pathSteps.push(col.boxEl);

              if (pi < opt.steps.length - 1) {
                const arEl = this._makeArrow({
                  tip, arrClr: optClr, arStyle, arGlow, gap,
                  state: 'lk',
                  onClick: () => this._branchFwd(pathsData[oi], pi),
                });
                rowEl.appendChild(arEl);
                pathArrows.push({ el: arEl, stepIdx: pi });
              }
            });

            pathEl.appendChild(rowEl);
            bodyDiv.appendChild(pathEl);

            const pData = {
              idx: oi, label: opt.label, optClr,
              btn, pathEl, rowEl,
              steps: pathSteps,
              arrows: pathArrows,
              cur: -1,          // -1 = 尚未啟動
              done: false,
            };
            pathsData.push(pData);

            btn.addEventListener('click', () => this._selectBranch(si, pathsData, pData, segments));
          });

          branchWrap.appendChild(btnsDiv);
          branchWrap.appendChild(bodyDiv);

          /* 合流箭頭（如果後面還有主流程步驟） */
          const hasNextMain = si < segments.length - 1 && segments[si+1]?.type === 'step';
          let mergeArrow = null;
          if (hasNextMain) {
            mergeArrow = document.createElement('div');
            mergeArrow.className = 'af-merge-arrow';
            mergeArrow.appendChild(makeMergeSVG(arrClr));
            branchWrap.appendChild(mergeArrow);
          }

          /* 將分支區塊插入主行（換行方式：用獨立 div 包） */
          const branchCol = document.createElement('div');
          branchCol.style.cssText = 'width:100%;flex:none;display:flex;flex-direction:column;';
          branchCol.appendChild(branchWrap);
          wrap.appendChild(branchCol);

          this._branchEls.push({ si, pathsData, mergeArrow, resolved: false });
          this._segMeta.push({ type:'branch', branchIdx: this._branchEls.length-1, segIdx: si });
        }
      });

      /* 主流程計步（用於 _mainFwd 確定可點選的箭頭） */
      this._mainStepCount = mainStepIdx;

      /* 主流程換行 — af-w 改為 flex-wrap:wrap */
      wrap.style.flexWrap = 'wrap';

      this.appendChild(wrap);

      if (eqH) requestAnimationFrame(() => requestAnimationFrame(() => this._eqHt()));
      if (start >= mainStepIdx - 1 && !this._branchEls.length) this._done();
    }

    /* ── 解析子節點 ─────────────────────────────────────────────────────────── */
    _parseSegments() {
      const segs = [];
      this.querySelectorAll(':scope > flow-step, :scope > flow-branch').forEach(el => {
        if (el.tagName.toLowerCase() === 'flow-step') {
          segs.push({
            type  : 'step',
            title : el.getAttribute('title') || '',
            hc    : el.getAttribute('header-color'),
            bc    : el.getAttribute('border-color'),
            width : el.getAttribute('width'),
            html  : el.innerHTML,
          });
        } else {
          const opts = [];
          el.querySelectorAll(':scope > branch-option').forEach(bo => {
            const steps = [];
            bo.querySelectorAll(':scope > flow-step').forEach(fs => {
              steps.push({
                type  : 'step',
                title : fs.getAttribute('title') || '',
                hc    : fs.getAttribute('header-color'),
                bc    : fs.getAttribute('border-color'),
                width : fs.getAttribute('width'),
                html  : fs.innerHTML,
              });
            });
            opts.push({
              label : bo.getAttribute('label') || '',
              theme : bo.getAttribute('theme'),
              steps,
            });
          });
          segs.push({ type:'branch', options: opts });
        }
      });
      return segs;
    }

    /* ── 建立步驟欄 ─────────────────────────────────────────────────────────── */
    _makeStepCol(step, cfg) {
      const {
        baseHB, baseBD, hdrGrad, hdrAccent,
        hdrFS, hdrLS, cntFS, cntLH,
        boxShadow, borderWidth, borderRadius,
        animCls, globalW, shown,
      } = cfg;

      const hBg  = clr(step.hc) || baseHB;
      const bBd  = clr(step.bc) || baseBD;

      const col  = document.createElement('div');
      col.className = 'af-sc';
      const colW = toW(step.width) || globalW;
      if (colW) { col.style.flex = `0 0 ${colW}`; col.style.width = colW; col.style.maxWidth = colW; }

      const box = document.createElement('div');
      box.className = `af-bx ${animCls}`;
      /* CSS 變數 */
      box.style.setProperty('--af-bd',  bBd);
      box.style.setProperty('--af-bw',  borderWidth);
      box.style.setProperty('--af-br',  borderRadius);
      box.style.setProperty('--af-bs',  boxShadow);
      /* header 漸層 */
      let hBgCSS;
      if (hdrGrad === 'down') {
        hBgCSS = `linear-gradient(to bottom, ${hBg}, ${darken(hBg,0.14)})`;
      } else if (hdrGrad === 'up') {
        hBgCSS = `linear-gradient(to top, ${hBg}, ${darken(hBg,0.14)})`;
      } else {
        hBgCSS = hBg;
      }
      box.style.setProperty('--af-hbg-css', hBgCSS);
      box.style.setProperty('--af-hfg', ctrst(hBg));
      box.style.setProperty('--af-hfs', hdrFS);
      box.style.setProperty('--af-hls', hdrLS);
      box.style.setProperty('--af-cfs', cntFS);
      box.style.setProperty('--af-clh', cntLH);
      /* accent line 顏色：取 header 色的亮色反差 */
      box.style.setProperty('--af-accent-line-clr', `rgba(${ctrst(hBg)==='#0C0D0C'?'0,0,0':'255,255,255'},0.30)`);

      if (shown) {
        box.style.opacity = '1';
        box.style.transform = 'none';
        box.classList.add('af-on');
      }

      const hdr = document.createElement('div');
      hdr.className = 'af-hd';
      if (hdrAccent === 'left')  hdr.classList.add('accent-left');
      if (hdrAccent === 'top')   hdr.classList.add('accent-top');
      hdr.textContent = step.title;

      const cnt = document.createElement('div');
      cnt.className = 'af-ct';
      cnt.innerHTML = step.html;

      box.appendChild(hdr);
      box.appendChild(cnt);
      col.appendChild(box);
      return { colEl: col, boxEl: box };
    }

    /* ── 建立箭頭欄 ─────────────────────────────────────────────────────────── */
    _makeArrow({ tip, arrClr, arStyle, arGlow, gap, state, onClick, label }) {
      const ar = document.createElement('div');
      ar.className = `af-ar ${state}`;
      ar.style.width    = gap;
      ar.style.minWidth = gap;
      ar.setAttribute('title', '點擊繼續');
      ar.appendChild(makeSVG(tip, arrClr, arStyle, arGlow));
      if (label) {
        const lbl = document.createElement('span');
        lbl.className = 'af-ar-label';
        lbl.textContent = label;
        ar.appendChild(lbl);
      }
      ar.addEventListener('click', onClick);
      return ar;
    }

    /* ── 主流程前進 ─────────────────────────────────────────────────────────── */
    _mainFwd(si) {
      /* si = 當前段落索引；找下一個 step 段落 */
      const segs = this._segMeta;
      const cur  = segs.find(m => m.segIdx === si);
      if (!cur) return;

      /* 緊接著的是分支：必須先選路線，箭頭不能跳過分支直接揭示後面的步驟 */
      if (segs.find(m => m.segIdx === si + 1)?.type === 'branch') return;

      /* 找緊接的下一個 step */
      const nextStepMeta = segs.find(m => m.type === 'step' && m.segIdx > si);
      if (!nextStepMeta) return;

      const ni = this._bx.indexOf(
        /* 對應的 box：從 bx 中找 mainIdx 對應的那個 */
        this._bx[nextStepMeta.mainIdx]
      );
      if (ni < 0) return;

      const nb = this._bx[nextStepMeta.mainIdx];
      void nb.offsetWidth;
      nb.classList.add('af-on');

      /* 更新箭頭狀態 */
      const curAr  = this._ar.find(a => a.segIdx === si);
      const nextAr = this._ar.find(a => a.segIdx === nextStepMeta.segIdx);
      if (curAr)  this._setArState(curAr.el, 'ps');
      if (nextAr) this._setArState(nextAr.el, 'ac');

      if (this._rev === 'single') {
        /* 淡出先前已顯示的主流程 step */
        segs.filter(m => m.type === 'step' && m.mainIdx < nextStepMeta.mainIdx).forEach(m => {
          const b = this._bx[m.mainIdx];
          b.style.transition = 'opacity .35s ease';
          b.style.opacity = '0';
        });
      }

      this._cur = nextStepMeta.mainIdx;
      this.dispatchEvent(new CustomEvent('step-change', {
        detail: { index: nextStepMeta.mainIdx, path: [...this._path], branchId: null },
        bubbles: true,
      }));

      if (this._eqH) requestAnimationFrame(() => this._eqHt());

      /* 判斷是否完成：以「剛揭示的這一步」為準，而不是前一步 */
      this._checkDone(nextStepMeta.segIdx);
    }

    /* ── 分支選擇 ────────────────────────────────────────────────────────────── */
    _selectBranch(si, pathsData, chosen, segments) {
      /* 如果已選定過此分支，不允許重選（可視需求開放） */
      const brEl = this._branchEls.find(b => b.si === si);
      if (brEl && brEl.resolved) return;

      this._path.push(chosen.label || chosen.idx);

      this.dispatchEvent(new CustomEvent('branch-select', {
        detail: { branchId: chosen.idx, label: chosen.label },
        bubbles: true,
      }));

      /* 更新所有路徑的 CSS 狀態 */
      pathsData.forEach(p => {
        p.btn.classList.toggle('selected', p === chosen);
        p.pathEl.classList.remove('pending','active','dimmed');
        p.pathEl.classList.add(p === chosen ? 'active' : 'dimmed');
      });

      /* 啟動被選路徑的第一個步驟 */
      chosen.cur = 0;
      if (chosen.steps.length > 0) {
        const first = chosen.steps[0];
        void first.offsetWidth;
        first.classList.add('af-on');

        /* 若路徑只有一步，直接標記完成 */
        if (chosen.steps.length === 1) {
          chosen.done = true;
          this._checkBranchAllDone(si, pathsData, brEl, segments);
        } else {
          /* 啟用第一個箭頭 */
          if (chosen.arrows.length) this._setArState(chosen.arrows[0].el, 'ac');
        }
      } else {
        /* 空路徑，直接完成 */
        chosen.done = true;
        this._checkBranchAllDone(si, pathsData, brEl, segments);
      }

      if (this._eqH) requestAnimationFrame(() => this._eqHt());
    }

    /* ── 分支內步驟前進 ──────────────────────────────────────────────────────── */
    _branchFwd(pData, ai) {
      const ni = ai + 1;
      if (ni >= pData.steps.length) return;

      const nb = pData.steps[ni];
      void nb.offsetWidth;
      nb.classList.add('af-on');

      if (pData.arrows[ai])  this._setArState(pData.arrows[ai].el,  'ps');
      if (pData.arrows[ni])  this._setArState(pData.arrows[ni].el,  'ac');

      pData.cur = ni;

      this.dispatchEvent(new CustomEvent('step-change', {
        detail: { index: ni, path: [...this._path], branchId: pData.idx },
        bubbles: true,
      }));

      if (ni === pData.steps.length - 1) {
        pData.done = true;
        /* 找所屬 branch 的 si */
        const brEl = this._branchEls.find(b =>
          b.pathsData.includes(pData)
        );
        if (brEl) this._checkBranchAllDone(brEl.si, brEl.pathsData, brEl, this._allSegments());
      }

      if (this._eqH) requestAnimationFrame(() => this._eqHt());
    }

    /* segments 快取 */
    _allSegments() {
      return this._segMeta;
    }

    /* ── 判斷「被選分支」是否已走完，進而解鎖後續主流程 ─────────────────────── */
    _checkBranchAllDone(si, pathsData, brEl, segMeta) {
      /* 只要「被選中的那條路徑」done 即可（其他路徑不需完成） */
      const chosen = pathsData.find(p => p.pathEl.classList.contains('active'));
      if (!chosen || !chosen.done) return;
      if (brEl) brEl.resolved = true;

      /* 顯示合流箭頭 */
      if (brEl && brEl.mergeArrow) brEl.mergeArrow.classList.add('visible');

      /* 找緊接在此 branch 之後的下一個主流程 step，並解鎖其箭頭 */
      const nextStepMeta = this._segMeta.find(m => m.type === 'step' && m.segIdx > si);
      if (nextStepMeta) {
        /* 顯示下一個主流程 box */
        const nb = this._bx[nextStepMeta.mainIdx];
        if (nb) {
          void nb.offsetWidth;
          nb.classList.add('af-on');
        }
        /* 啟用緊接的那個箭頭 */
        const nextAr = this._ar.find(a => a.segIdx === nextStepMeta.segIdx);
        if (nextAr) this._setArState(nextAr.el, 'ac');
        /* 分支後面只剩這一步時，揭示它就代表流程結束 */
        this._checkDone(nextStepMeta.segIdx);
      } else {
        /* 沒有後續主流程步驟，整體完成 */
        this._done();
      }
    }

    /* ── 判斷整體是否完成 ────────────────────────────────────────────────────── */
    _checkDone(lastSi) {
      /* 最後一個段落索引 */
      const maxSi = Math.max(...this._segMeta.map(m => m.segIdx));
      if (lastSi >= maxSi) this._done();
    }

    _done() {
      this.dispatchEvent(new CustomEvent('flow-complete', {
        detail: { totalSteps: this._bx.length, path: [...(this._path||[])] },
        bubbles: true,
      }));
      if (this._oc) {
        this._oc.style.display = '';
        this._oc.classList.add('af-reveal');
      }
    }

    /* ── 公開 API ────────────────────────────────────────────────────────────── */

    /* 主流程步驟總數（不含分支內的步驟）；尚未初始化時為 0 */
    get total() { return this._mainStepCount || 0; }

    /* 主流程已揭示的步驟數（從 1 起算）；分支內的進度不計入 */
    get current() {
      return this._bx ? this._bx.filter(b => b.classList.contains('af-on')).length : 0;
    }

    /* 前進一步，有前進回傳 true。
       停在尚未選擇的分支時：next(0) 或 next('方案 A') 依序號或 label 選路線，沒傳參數則不動作。
       已選路線但未走完：推進該路線的下一步。 */
    next(choice) {
      if (!this._bx) return false;
      const r = this.current;
      const last = r > 0 ? this._segMeta.find(m => m.type === 'step' && m.mainIdx === r - 1) : null;
      const nxt  = this._segMeta.find(m => m.segIdx === (last ? last.segIdx + 1 : 0));
      if (!nxt) return false;

      if (nxt.type === 'step') {
        if (!last) return false;
        this._mainFwd(last.segIdx);
        return true;
      }

      const br = this._branchEls[nxt.branchIdx];
      if (!br || br.resolved) return false;
      const chosen = br.pathsData.find(p => p.pathEl.classList.contains('active'));
      if (chosen) {
        if (chosen.done || chosen.cur >= chosen.steps.length - 1) return false;
        this._branchFwd(chosen, chosen.cur);
        return true;
      }
      if (choice === undefined || choice === null) return false;
      const pick = typeof choice === 'number'
        ? br.pathsData[choice]
        : br.pathsData.find(p => p.label === choice);
      if (!pick) return false;
      this._selectBranch(br.si, br.pathsData, pick, this._segMeta);
      return true;
    }

    /* 回到初始狀態（依 current 屬性），on-complete 的結尾區塊重新隱藏 */
    reset() {
      if (this._src === undefined) return;
      if (this._oc) this._oc.classList.remove('af-reveal');
      this.innerHTML = this._src;
      this._init();
    }

    /* ── 工具 ────────────────────────────────────────────────────────────────── */
    _setArState(el, cls) {
      el.classList.remove('lk','ac','ps');
      el.classList.add(cls);
    }

    _eqHt() {
      this._bx.forEach(b => (b.style.minHeight = ''));
      const mx = Math.max(...this._bx.map(b => b.offsetHeight));
      if (mx > 0) this._bx.forEach(b => (b.style.minHeight = `${mx}px`));
    }
  }

  if (!customElements.get('arrow-flow'))
    customElements.define('arrow-flow', ArrowFlowEl);
  if (!customElements.get('flow-step'))
    customElements.define('flow-step', class extends HTMLElement {});
  if (!customElements.get('flow-branch'))
    customElements.define('flow-branch', class extends HTMLElement {});
  if (!customElements.get('branch-option'))
    customElements.define('branch-option', class extends HTMLElement {});

}());
/* ══════════════════════════════════════════════════════════════════════════════
 * <arrow-pointer> 子元件：用箭頭指向頁面上某段文字，並把那段文字圈起來
 *
 *  <arrow-pointer target="div_id" text="目標文字" nth="2" color="key"
 *                 size="12px" duration="1500"></arrow-pointer>
 *
 *  可單獨放在頁面任何地方，也可以寫在 <flow-step> 裡：
 *  寫在步驟裡時，等該步驟被揭示才開始畫，步驟被淡出或 reset() 時一起消失。
 *  箭頭畫在頁面最上層，不會被步驟方塊的邊框裁掉，也不會擋住點擊。
 * ══════════════════════════════════════════════════════════════════════════════ */
(function () {
  'use strict';
  if (typeof window === 'undefined' || !window.customElements || customElements.get('arrow-pointer')) return;   // 同時定義 <arrow-pointer> 與 <page-arrow>

  const NS  = 'http://www.w3.org/2000/svg';
  const PAL = (window.ArrowFlow && window.ArrowFlow.PALETTE) || {};
  const col = n => {
    if (!n) return PAL.key || '#51DBCF';
    const k = String(n).trim().toLowerCase();
    return PAL[k] || PAL[n] || n;
  };
  const num = (v, d) => { const n = parseFloat(v); return isFinite(n) ? n : d; };
  const dur = (v, d) => {
    if (v === null || v === '') return d;
    const n = parseFloat(v);
    if (!isFinite(n)) return d;
    return /^\s*[\d.]+\s*s\s*$/i.test(v) ? n * 1000 : n;   // "1.5s" 視為秒，其餘視為毫秒
  };

  const Q = 0.7071;
  const DIRS = {
    top: [0, -1], bottom: [0, 1], left: [-1, 0], right: [1, 0],
    'top-left': [-Q, -Q], 'top-right': [Q, -Q], 'bottom-left': [-Q, Q], 'bottom-right': [Q, Q],
  };

  function injectCSS() {
    if (document.getElementById('ap-css')) return;
    const s = document.createElement('style');
    s.id = 'ap-css';
    s.textContent =
      'arrow-pointer{display:none!important}' +
      '.ap-svg{position:absolute;left:0;top:0;width:1px;height:1px;overflow:visible;pointer-events:none;z-index:1000}' +
      '.ap-svg.ap-page{position:fixed;width:100vw;height:100vh;z-index:2000}' +
      'page-arrow{display:none!important}' +
      '.ap-svg text{font-family:inherit;font-weight:700}';
    (document.head || document.documentElement).appendChild(s);
  }

  /* ── 全頁共用：一個排程器帶動所有箭頭重新定位 ── */
  const live = new Set();
  let raf = 0, gen = 0, wired = false;
  function schedule() {
    if (raf) return;
    raf = requestAnimationFrame(() => { raf = 0; live.forEach(p => p._update()); });
  }
  const own = n => n && n.nodeType === 1 && n.classList && n.classList.contains('ap-svg');
  function wire() {
    if (wired) return;
    wired = true;
    addEventListener('resize', schedule);
    addEventListener('scroll', schedule, true);
    document.addEventListener('transitionend', schedule, true);
    new MutationObserver(list => {
      for (const m of list) {
        const t = m.target;
        if (t.nodeType === 1 && t.closest && t.closest('.ap-svg')) continue;
        if (m.type === 'childList' &&
            [...m.addedNodes, ...m.removedNodes].every(own)) continue;
        gen++;
        schedule();
        return;
      }
    }).observe(document.documentElement, {
      subtree: true, childList: true, characterData: true,
      attributes: true, attributeFilter: ['class', 'style', 'hidden', 'id'],
    });
    if (window.ResizeObserver) new ResizeObserver(schedule).observe(document.documentElement);
    if (document.fonts && document.fonts.ready) document.fonts.ready.then(schedule);
  }

  /* 同一行的多個矩形合併成一個（文字跨過 <b> 等標籤時，瀏覽器會回傳重疊的矩形） */
  function mergeLines(rects) {
    const out = [];
    rects.filter(r => r.width > 0 && r.height > 0)
      .sort((a, b) => a.top - b.top || a.left - b.left)
      .forEach(r => {
        const last = out[out.length - 1];
        if (last && Math.abs(last.t - r.top) < 3 && Math.abs(last.b - r.bottom) < 6) {
          last.l = Math.min(last.l, r.left); last.r = Math.max(last.r, r.right);
          last.t = Math.min(last.t, r.top);  last.b = Math.max(last.b, r.bottom);
        } else out.push({ l: r.left, r: r.right, t: r.top, b: r.bottom });
      });
    return out;
  }

  function el(tag, attrs, parent) {
    const e = document.createElementNS(NS, tag);
    Object.keys(attrs || {}).forEach(k => e.setAttribute(k, attrs[k]));
    if (parent) parent.appendChild(e);
    return e;
  }

  let seq = 0;

  /* ── 顯示與隱藏（UIWorld 元件共用同一段，各檔內容相同，修改時請一起改）──
     頁面上的區塊可用四種寫法隱藏：class="bp-hidden"、class="d-none"、hidden 屬性、style="display: none;"。
     uivShow：四種全部清掉；仍被其他樣式隱藏時，才補 display:block。
     uivSave、uivRestore：記下與還原顯示狀態，重播時使用。 */
  function uivShow(el) {
    if (!el || !el.style) return;
    if (el.classList) { el.classList.remove('bp-hidden'); el.classList.remove('d-none'); }
    if (el.hasAttribute && el.hasAttribute('hidden')) el.removeAttribute('hidden');
    if (el.style.display === 'none') el.style.removeProperty('display');
    if (el.isConnected && getComputedStyle(el).display === 'none') el.style.display = 'block';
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

  /* 逗號分隔的清單：只寫 id 可以省略 #，也可以寫選擇器 */
  function pick(list, who) {
    return String(list || '').split(',').map(x => x.trim()).filter(Boolean).flatMap(x => {
      const sel = /^[#.\[]/.test(x) || /[\s>:~+]/.test(x) ? x : '#' + x;
      try { return [...document.querySelectorAll(sel)]; }
      catch (e) { if (who) console.warn(`[${who}] 無效的選擇器「${x}」`); return []; }
    });
  }

  class ArrowPointerEl extends HTMLElement {
    static get observedAttributes() {
      return ['target', 'text', 'nth', 'color', 'size', 'duration', 'from', 'length', 'thickness',
              'gap', 'curve', 'line-style', 'highlight', 'highlight-color', 'label', 'label-size',
              'loop', 'ignore-case', 'trigger', 'trigger-by'];
    }

    connectedCallback() {
      /* <flow-step> 裡的原始標記會被 arrow-flow 重新渲染，只有渲染後的那一份才需要畫 */
      if (this.closest('flow-step, flow-branch, branch-option')) return;
      injectCSS();
      wire();
      this._state = 'idle';            // idle | pending | shown
      this._want  = this._trig() === 'auto' || this._trig() === 'view';
      this._ready = false;
      live.add(this);
      const go = () => { this._ready = true; schedule(); };
      if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', go, { once: true });
      else requestAnimationFrame(go);
    }

    disconnectedCallback() {
      live.delete(this);
      this._teardown(false);
      this._unbind();
      this._state = 'idle';
    }

    attributeChangedCallback(name, oldV, newV) {
      if (!live.has(this) || oldV === newV) return;
      if (name === 'trigger') { this._unbind(); this._want = this._trig() === 'auto' || this._trig() === 'view'; }
      this._rangeKey = null;
      if (this._state !== 'idle') { this._teardown(false); this._state = 'idle'; }
      schedule();
    }

    /* ── 公開方法（可搭配 link-when 的 do="play"、do="show"、do="hide"） ── */
    show() { this._want = true; schedule(); }
    hide() { this._want = false; schedule(); }
    play() {
      this._want = true;
      this._undoTargets();
      if (this._state !== 'idle') { this._teardown(false); this._state = 'idle'; }
      schedule();
    }

    /* ── 屬性讀取 ── */
    _a(n, d) { const v = this.getAttribute(n); return v === null || v === '' ? d : v; }
    /* 只寫 trigger-by、沒寫 trigger 時，視為 trigger="click" */
    _trig() { return (this._a('trigger', this._a('trigger-by', '') ? 'click' : 'auto')).trim().toLowerCase(); }

    _targetEl() {
      const id = this._a('target', '');
      if (id) return document.getElementById(id.replace(/^#/, ''));
      return this.parentElement;
    }

    /* ── 找出第 nth 個符合的文字，回傳 Range（沒有 text 屬性時回傳 null，代表指向整個元素） ── */
    _range(t) {
      const text = this._a('text', '');
      if (!text) return null;
      const key = [gen, text, this._a('nth', '1'), this.hasAttribute('ignore-case')].join('|');
      if (this._rangeKey === key && this._rangeEl === t && this._rangeVal &&
          this._rangeVal.startContainer.isConnected) return this._rangeVal;

      const nodes = [];
      let all = '';
      const w = document.createTreeWalker(t, NodeFilter.SHOW_TEXT, {
        acceptNode: n => n.parentElement && n.parentElement.closest('arrow-pointer, script, style, .ap-svg')
          ? NodeFilter.FILTER_REJECT : NodeFilter.FILTER_ACCEPT,
      });
      while (w.nextNode()) { nodes.push({ n: w.currentNode, s: all.length }); all += w.currentNode.nodeValue; }

      const ic  = this.hasAttribute('ignore-case');
      const hay = ic ? all.toLowerCase() : all;
      const ndl = ic ? text.toLowerCase() : text;
      const hits = [];
      for (let i = hay.indexOf(ndl); i >= 0; i = hay.indexOf(ndl, i + ndl.length)) hits.push(i);

      let nth = parseInt(this._a('nth', '1'), 10) || 1;
      const at = nth > 0 ? hits[nth - 1] : hits[hits.length + nth];
      let r = null;
      if (at !== undefined) {
        const find = pos => {
          for (let k = nodes.length - 1; k >= 0; k--) if (nodes[k].s <= pos) return { node: nodes[k].n, off: pos - nodes[k].s };
          return null;
        };
        const a = find(at), b = find(at + ndl.length - 1);
        if (a && b) {
          r = document.createRange();
          r.setStart(a.node, a.off);
          r.setEnd(b.node, b.off + 1);
        }
      }
      this._rangeKey = key; this._rangeEl = t; this._rangeVal = r;
      return r;
    }

    _rects(t) {
      if (this._a('text', '')) {
        const r = this._range(t);
        return r ? mergeLines([...r.getClientRects()]) : [];
      }
      return mergeLines([t.getBoundingClientRect()]);
    }

    /* ── 目前能不能畫：目標存在、看得見；在 arrow-flow 步驟裡時，該步驟要已揭示 ── */
    _visible() {
      if (this.hidden || this.classList.contains('bp-hidden') || this.classList.contains('d-none')) return false;
      const t = this._targetEl();
      if (!t || !t.isConnected || !t.getClientRects().length) return false;
      for (const e of [this, t]) {
        const bx = e.closest('.af-bx');
        if (bx && (!bx.classList.contains('af-on') || bx.style.opacity === '0')) return false;
      }
      if (this._trig() === 'view' && this._state === 'idle') {
        const b = t.getBoundingClientRect();
        if (b.bottom < 0 || b.top > innerHeight) return false;
      }
      return true;
    }

    /* 觸發元素：有 trigger-by 用它，否則 hover、click 綁在目標容器上 */
    _bind() {
      const trig = this._trig();
      const by = this._a('trigger-by', '');
      let els = [];
      if (by) els = pick(by, this.localName);   // auto、view、manual 也能用按鈕重播
      else if (trig === 'hover' || trig === 'click') { const t = this._targetEl(); if (t) els = [t]; }
      const old = this._bt || [];
      if (els.length === old.length && els.every((e, i) => e === old[i])) return;
      this._unbind();
      if (!els.length) return;
      this._bt = els;
      if (trig === 'hover') {
        this._h1 = () => { this._want = true; schedule(); };
        this._h2 = () => { this._want = false; schedule(); };
        els.forEach(e => { e.addEventListener('mouseenter', this._h1); e.addEventListener('mouseleave', this._h2); });
      } else {
        /* trigger-by 的按鈕：每按一次重畫一次；點目標容器：顯示與收起切換 */
        this._h1 = by ? () => this.play() : () => { this._want = !this._want; schedule(); };
        els.forEach(e => e.addEventListener('click', this._h1));
      }
    }
    _unbind() {
      (this._bt || []).forEach(t => {
        if (this._h1) { t.removeEventListener('mouseenter', this._h1); t.removeEventListener('click', this._h1); }
        if (this._h2) t.removeEventListener('mouseleave', this._h2);
      });
      this._bt = null; this._h1 = this._h2 = null;
    }

    /* ── reveal-targets、remove-targets：箭頭畫完時執行一次，play() 重播時先還原 ── */
    _runTargets() {
      if (this._ran) return;
      this._ran = true;
      const shown = [], removed = [];
      pick(this._a('reveal-targets', ''), this.localName).forEach(el => {
        shown.push({ el, vis: uivSave(el) });
        uivShow(el);
        if (el.animate) el.animate([{ opacity: 0, transform: 'translateY(16px)' }, { opacity: 1, transform: 'none' }],
                                   { duration: 520, easing: 'cubic-bezier(.2,.9,.3,1.2)' });
      });
      pick(this._a('remove-targets', ''), this.localName).forEach(el => {
        if (!el.parentNode) return;
        removed.push({ el, parent: el.parentNode, next: el.nextSibling });
        el.remove();
      });
      this._tg = { shown, removed };
    }
    _undoTargets() {
      const d = this._tg;
      this._ran = false;
      this._tg = null;
      if (!d) return;
      d.shown.forEach(x => uivRestore(x.el, x.vis));
      d.removed.slice().reverse().forEach(x => {
        if (!x.el.parentNode) x.parent.insertBefore(x.el, x.next && x.next.parentNode === x.parent ? x.next : null);
      });
    }

    _update() {
      if (!this._ready) return;
      this._bind();
      const ok = this._want && this._visible();
      if (!ok) {
        if (this._state !== 'idle') { this._teardown(this._state === 'shown'); this._state = 'idle'; }
        return;
      }
      if (this._state === 'idle') {
        this._state = 'pending';
        this._timer = setTimeout(() => {
          this._timer = 0;
          if (this._state === 'pending') this._build();
        }, dur(this.getAttribute('delay'), 0));
        return;
      }
      if (this._state === 'shown') this._layout();
    }

    /* ── 建立 SVG 並播放描繪動畫 ── */
    /* ── 預設值與擴充點：<page-arrow> 會覆寫成整頁的大箭頭 ── */
    _defs() { return { size: 12, thickness: 3, gap: 6, length: 60, curve: 0.3, duration: 1500, highlight: 'underline' }; }
    _n(name) {
      const d = this._defs()[name];
      return name === 'duration' ? dur(this.getAttribute(name), d) : num(this._a(name, String(d)), d);
    }
    _svgCls() { return 'ap-svg'; }
    _beforeParts() {}
    _onShown() {}

    /* ── 建立 SVG 並播放描繪動畫 ── */
    _build() {
      const c     = col(this._a('color', 'key'));
      const hc    = this._a('highlight-color', '') ? col(this._a('highlight-color', '')) : c;
      const thick = this._n('thickness');
      const hl    = this._a('highlight', this._defs().highlight).toLowerCase();
      const dashed = this._a('line-style', 'solid').toLowerCase() === 'dashed';

      const svg = el('svg', { class: this._svgCls(), 'aria-hidden': 'true' });
      document.body.appendChild(svg);
      this._svg = svg;
      this._beforeParts(svg);
      const hlG = el('g', { fill: 'none', stroke: hc, 'stroke-width': String(Math.max(1.5, thick * 0.67)),
                            'stroke-linecap': 'round', 'stroke-linejoin': 'round' }, svg);
      const arG = el('g', {}, svg);
      const shaft = el('path', { fill: 'none', stroke: c, 'stroke-width': String(thick),
                                 'stroke-linecap': dashed ? 'butt' : 'round' }, arG);
      if (dashed) shaft.setAttribute('stroke-dasharray', `${thick * 3} ${thick * 2}`);
      const head = el('polygon', { fill: c, stroke: c, 'stroke-width': '1', 'stroke-linejoin': 'round' }, arG);
      let label = null;
      if (this._a('label', '')) {
        label = el('text', { fill: c }, arG);
        label.style.fontSize = this._a('label-size', this._defs().labelSize || '1rem');
        label.textContent = this._a('label', '');
      }

      /* 虛線無法直接用 dashoffset 描繪，改用遮罩描繪 */
      let maskPath = null;
      if (dashed) {
        const id = 'ap-mask-' + (++seq);
        const defs = el('defs', {}, svg);
        const mask = el('mask', { id, maskUnits: 'userSpaceOnUse', x: '-50000', y: '-50000', width: '100000', height: '100000' }, defs);
        maskPath = el('path', { fill: 'none', stroke: '#FFFFFF', 'stroke-width': String(thick + 3), 'stroke-linecap': 'round' }, mask);
        shaft.setAttribute('mask', `url(#${id})`);
      }

      this._parts = { hlG, arG, shaft, head, label, maskPath, hl };
      this._state = 'shown';
      if (!this._layout()) { this._teardown(false); this._state = 'idle'; return; }

      /* 動畫：箭身 0~60%，箭頭 55~70%，圈選 65~100%，標籤一開始就淡入 */
      const D = Math.max(1, this._n('duration'));
      const anims = [];
      const draw = (p, start, len) => {
        const L = p.getTotalLength ? p.getTotalLength() : 0;
        if (!L) return;
        anims.push(p.animate(
          [{ strokeDasharray: `${L} ${L}`, strokeDashoffset: L }, { strokeDasharray: `${L} ${L}`, strokeDashoffset: 0 }],
          { duration: Math.max(1, len), delay: start, fill: 'both', easing: 'ease-in-out' }));
      };
      draw(maskPath || shaft, 0, D * 0.6);
      anims.push(head.animate([{ opacity: 0 }, { opacity: 1 }], { duration: Math.max(1, D * 0.15), delay: D * 0.55, fill: 'both' }));
      if (label) anims.push(label.animate([{ opacity: 0 }, { opacity: 1 }], { duration: Math.max(1, D * 0.3), fill: 'both' }));
      [...hlG.children].forEach(p => draw(p, D * 0.65, D * 0.35));
      this._onShown(D, anims);
      this._anims = anims;

      this._doneTimer = setTimeout(() => {
        this._doneTimer = 0;
        (this._anims || []).forEach(a => a.cancel());
        this._anims = [];
        if (this._parts.maskPath) { shaft.removeAttribute('mask'); }
        if (this.hasAttribute('loop')) {
          const [dx, dy] = this._dir || [0, -1];
          const m = Math.max(6, this._n('size') * 0.3);
          this._loopAnim = arG.animate(
            [{ transform: 'translate(0px,0px)' }, { transform: `translate(${-dx * m}px,${-dy * m}px)` }, { transform: 'translate(0px,0px)' }],
            { duration: 1200, iterations: Infinity, easing: 'ease-in-out' });
        }
        this._runTargets();
        this.dispatchEvent(new CustomEvent('pointer-done', { bubbles: true }));
        const ha = dur(this.getAttribute('hide-after'), 0);
        if (ha > 0) this._hideTimer = setTimeout(() => { this._hideTimer = 0; this.hide(); }, ha);
      }, D);
    }

    /* ── 量出目標文字每一行的位置（換算成 SVG 座標）；找不到時回傳 null ── */
    _measure() {
      const t = this._targetEl();
      if (!t || !this._svg) return null;
      const raw = this._rects(t);
      if (!raw.length) return null;
      const o = this._svg.getBoundingClientRect();
      const lines = raw.map(r => ({ l: r.l - o.left, r: r.r - o.left, t: r.t - o.top, b: r.b - o.top }));
      const U = lines.reduce((u, r) => ({ l: Math.min(u.l, r.l), r: Math.max(u.r, r.r), t: Math.min(u.t, r.t), b: Math.max(u.b, r.b) }),
                             { l: Infinity, r: -Infinity, t: Infinity, b: -Infinity });
      return { raw, lines, U, o };
    }

    /* ── 畫圈選，回傳圈選線向外多佔的寬高 ── */
    _drawHL(lines, U) {
      const { hlG, hl } = this._parts;
      const ul = 3;
      let pads = [0, 0], d = [];
      if (hl === 'box') {
        pads = [3, 2];
        d = lines.map(r => `M${r.l - 3} ${r.t - 2}H${r.r + 3}V${r.b + 2}H${r.l - 3}Z`);
      } else if (hl === 'circle') {
        const cx = (U.l + U.r) / 2, cy = (U.t + U.b) / 2;
        const rx = (U.r - U.l) / 2 * 1.2 + 8, ry = (U.b - U.t) / 2 * 1.2 + 8;   // 讓整段文字完整落在橢圓內
        pads = [rx - (U.r - U.l) / 2, ry - (U.b - U.t) / 2];
        d = [`M${cx - rx} ${cy}A${rx} ${ry} 0 1 0 ${cx + rx} ${cy}A${rx} ${ry} 0 1 0 ${cx - rx} ${cy}`];
      } else if (hl === 'underline') {
        d = lines.map(r => `M${r.l} ${r.b + ul}H${r.r}`);
        pads = [0, ul + 3];
      }
      while (hlG.children.length > d.length) hlG.lastChild.remove();
      d.forEach((s, i) => (hlG.children[i] || el('path', {}, hlG)).setAttribute('d', s));
      return pads;
    }

    /* ── 畫箭身與箭頭：(tx,ty) 箭尾、(hx,hy) 尖端、(cx,cy) 彎曲控制點；lb 是標籤位置 ── */
    _drawArrow(tx, ty, hx, hy, cx, cy, lb) {
      const { shaft, head, label, maskPath } = this._parts;
      const size = this._n('size');
      let ux = hx - cx, uy = hy - cy;
      const ln = Math.hypot(ux, uy) || 1;
      ux /= ln; uy /= ln;
      const nx = -uy, ny = ux;
      const ex = hx - ux * size * 0.6, ey = hy - uy * size * 0.6;
      const bx = hx - ux * size, by = hy - uy * size;
      const wing = size * 0.6;
      const pd = `M${tx} ${ty}Q${cx} ${cy} ${ex} ${ey}`;
      shaft.setAttribute('d', pd);
      if (maskPath) maskPath.setAttribute('d', pd);
      head.setAttribute('points', `${hx},${hy} ${bx + nx * wing},${by + ny * wing} ${bx - nx * wing},${by - ny * wing}`);
      if (label && lb) {
        label.setAttribute('text-anchor', lb.anchor);
        label.setAttribute('dominant-baseline', lb.base);
        label.setAttribute('x', String(lb.x));
        label.setAttribute('y', String(lb.y));
      }
    }

    /* ── 依目前版面計算座標；目標找不到時回傳 false ── */
    _layout() {
      const m = this._measure();
      if (!m) return false;
      const { raw, lines, U } = m;
      const hl = this._parts.hl;
      const pads = this._drawHL(lines, U);

      /* 方向：auto 時上方有空間就從左上方指過來，否則從左下方 */
      let from = this._a('from', 'auto').toLowerCase();
      const size = this._n('size'), gap = this._n('gap'), len = this._n('length'), curve = this._n('curve');
      if (!DIRS[from]) {
        const above = raw[0].t + scrollY;
        from = above > len + gap + size + 30 ? 'top-left' : 'bottom-left';
      }
      const [dx, dy] = DIRS[from];
      this._dir = [dx, dy];

      /* 箭頭落點：上方或左方取第一行，下方或右方取最後一行；圈選時改用圈選外框 */
      let R = (dy < 0 || (dy === 0 && dx < 0)) ? lines[0] : lines[lines.length - 1];
      if (hl === 'circle') R = U;
      const pb = hl === 'underline' ? (dy > 0 ? pads[1] : 0) : pads[1];
      R = { l: R.l - pads[0], r: R.r + pads[0], t: R.t - (hl === 'underline' ? 0 : pads[1]), b: R.b + pb };
      let ax, ay;
      if (dy === 0) { ax = dx < 0 ? R.l : R.r; ay = (R.t + R.b) / 2; }
      else {
        ay = dy < 0 ? R.t : R.b;
        const w = R.r - R.l;
        ax = dx === 0 ? (R.l + R.r) / 2 : dx < 0 ? R.l + w * 0.3 : R.r - w * 0.3;
      }
      const hx = ax + dx * gap, hy = ay + dy * gap;
      const tx = hx + dx * len, ty = hy + dy * len;
      const cx = (hx + tx) / 2 - dy * curve * len, cy = (hy + ty) / 2 + dx * curve * len;
      this._drawArrow(tx, ty, hx, hy, cx, cy, {
        anchor: dx < 0 ? 'end' : dx > 0 ? 'start' : 'middle',
        base: dy < 0 ? 'auto' : dy > 0 ? 'hanging' : 'central',
        x: tx + dx * 6, y: ty + dy * 6,
      });
      return true;
    }

    _teardown(fade) {
      clearTimeout(this._timer); clearTimeout(this._doneTimer); clearTimeout(this._hideTimer);
      this._timer = this._doneTimer = this._hideTimer = 0;
      (this._anims || []).forEach(a => a.cancel());
      this._anims = [];
      if (this._loopAnim) { this._loopAnim.cancel(); this._loopAnim = null; }
      const svg = this._svg;
      this._svg = null;
      if (!svg) return;
      if (fade && svg.animate) svg.animate([{ opacity: 1 }, { opacity: 0 }], { duration: 300 }).onfinish = () => svg.remove();
      else svg.remove();
    }
  }

  customElements.define('arrow-pointer', ArrowPointerEl);

  /* ══════════════════════════════════════════════════════════════════════════
   * <page-arrow> 整頁大箭頭：從離目標最遠的畫面角落畫一支大箭頭到目標，
   * 可讓目標以外的背景變暗。屬性沿用 <arrow-pointer>，另加 dim、dim-opacity、
   * dim-color、spot-padding、margin、close-on-dim、scroll。
   *
   *  <page-arrow target="sec_id" text="報名" color="yellow" dim hide-after="3000"></page-arrow>
   * ══════════════════════════════════════════════════════════════════════════ */
  const CORNERS = { 'top-left': 'tl', 'top-right': 'tr', 'bottom-left': 'bl', 'bottom-right': 'br' };

  class PageArrowEl extends ArrowPointerEl {
    static get observedAttributes() {
      return ArrowPointerEl.observedAttributes.concat(['dim', 'dim-opacity', 'dim-color', 'spot-padding', 'margin']);
    }
    _defs() { return { size: 36, thickness: 8, gap: 12, length: 0, curve: 0.15, duration: 1200, highlight: 'box', labelSize: '1.5rem' }; }
    _svgCls() { return 'ap-svg ap-page'; }

    /* 目標不在畫面內時，先捲過去再畫 */
    _build() {
      const t = this._targetEl();
      if (t && !this._scrolled && this._a('scroll', 'on') !== 'off') {
        const b = t.getBoundingClientRect();
        if (b.top < 0 || b.bottom > innerHeight || b.left < 0 || b.right > innerWidth) {
          this._scrolled = true;
          t.scrollIntoView({ behavior: 'smooth', block: 'center', inline: 'center' });
          this._timer = setTimeout(() => { this._timer = 0; if (this._state === 'pending') this._build(); }, 650);
          return;
        }
      }
      this._scrolled = false;
      super._build();
    }

    _beforeParts(svg) {
      this._esc = e => { if (e.key === 'Escape') this.hide(); };
      document.addEventListener('keydown', this._esc);
      if (!this.hasAttribute('dim')) return;
      const dim = el('path', {
        fill: col(this._a('dim-color', '#000000')), 'fill-rule': 'evenodd',
        'fill-opacity': String(num(this._a('dim-opacity', '0.65'), 0.65)),
      }, svg);
      if (this._a('close-on-dim', 'on') !== 'off') {
        dim.style.pointerEvents = 'auto';
        dim.style.cursor = 'pointer';
        dim.addEventListener('click', () => this.hide());
      }
      this._dim = dim;
    }

    _onShown(D, anims) {
      if (this._dim) anims.push(this._dim.animate([{ opacity: 0 }, { opacity: 1 }],
        { duration: Math.max(1, Math.min(388, D * 0.3)), fill: 'both' }));
    }

    _layout() {
      const m = this._measure();
      if (!m) return false;
      const { lines, U, o } = m;
      const pads = this._drawHL(lines, U);
      const P = { l: U.l - pads[0], r: U.r + pads[0], t: U.t - pads[1], b: U.b + pads[1] };

      /* 畫面四角（SVG 固定在視窗上，座標扣掉 SVG 自己的位移） */
      const W = document.documentElement.clientWidth || innerWidth;
      const H = document.documentElement.clientHeight || innerHeight;
      const mg = num(this._a('margin', '70'), 70);
      const C = {
        tl: [mg - o.left, mg - o.top], tr: [W - mg - o.left, mg - o.top],
        bl: [mg - o.left, H - mg - o.top], br: [W - mg - o.left, H - mg - o.top],
      };
      const mx = (P.l + P.r) / 2, my = (P.t + P.b) / 2;

      /* 起點：from 指定角落，否則取離目標最遠的角落；畫出來後就固定，捲動時不會跳來跳去 */
      let key = CORNERS[this._a('from', '').toLowerCase()];
      if (!key) {
        if (!this._corner) {
          let best = -1;
          Object.keys(C).forEach(k => {
            const dd = Math.hypot(C[k][0] - mx, C[k][1] - my);
            if (dd > best) { best = dd; this._corner = k; }
          });
        }
        key = this._corner;
      }
      const [tx, ty] = C[key];

      /* 尖端：沿著「角落到目標中心」的直線，停在圈選外框外面 gap 的距離 */
      let vx = mx - tx, vy = my - ty;
      const dist = Math.hypot(vx, vy) || 1;
      vx /= dist; vy /= dist;
      const hw = (P.r - P.l) / 2, hh = (P.b - P.t) / 2;
      const s = Math.min(vx ? hw / Math.abs(vx) : Infinity, vy ? hh / Math.abs(vy) : Infinity);
      const gap = this._n('gap');
      const hx = mx - vx * (s + gap), hy = my - vy * (s + gap);
      const L = Math.hypot(hx - tx, hy - ty);
      const curve = this._n('curve');
      const cx = (hx + tx) / 2 - vy * curve * L, cy = (hy + ty) / 2 + vx * curve * L;
      this._dir = [-vx, -vy];

      const left = key[1] === 'l', top = key[0] === 't';
      this._drawArrow(tx, ty, hx, hy, cx, cy, {
        anchor: left ? 'start' : 'end', base: top ? 'auto' : 'hanging',
        x: tx, y: ty + (top ? -12 : 12),
      });

      /* 變暗的背景：整個視窗挖掉目標周圍的圓角方框 */
      if (this._dim) {
        const sp = num(this._a('spot-padding', '10'), 10);
        const x = P.l - sp, y = P.t - sp, w = P.r - P.l + sp * 2, h = P.b - P.t + sp * 2;
        const r = Math.min(10, w / 2, h / 2);
        const ox = -o.left, oy = -o.top;
        this._dim.setAttribute('d',
          `M${ox} ${oy}H${ox + W}V${oy + H}H${ox}Z` +
          `M${x + r} ${y}H${x + w - r}A${r} ${r} 0 0 1 ${x + w} ${y + r}V${y + h - r}A${r} ${r} 0 0 1 ${x + w - r} ${y + h}` +
          `H${x + r}A${r} ${r} 0 0 1 ${x} ${y + h - r}V${y + r}A${r} ${r} 0 0 1 ${x + r} ${y}Z`);
      }
      return true;
    }

    _teardown(fade) {
      super._teardown(fade);
      if (this._esc) { document.removeEventListener('keydown', this._esc); this._esc = null; }
      this._dim = null;
      this._corner = null;
    }
  }

  customElements.define('page-arrow', PageArrowEl);
}());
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
