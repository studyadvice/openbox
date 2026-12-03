/* ui-frame.js
 * 共用外框元件 <ui-frame>：把裡面的內容框起來，外框樣式與 ui-cards 的卡片相框相同。
 *   map      地圖框：四角實心方塊，四邊兩色交替的色段，每段中央一個反色圓點
 *   hatch    45 度斜線
 *   cross    交叉斜線
 *   dots     圓點
 *   checker  棋盤格
 *   icons    Bootstrap Icons 圖示圍成一圈（需載入 Bootstrap Icons）
 *
 * 兩種用法：
 *   1. 直接寫在頁面上：<ui-frame frame="map">……</ui-frame>
 *   2. 在支援的元件裡，於 <template> 寫上 frame 等屬性：<template id="x" frame="hatch">……</template>
 *      元件複製 template 內容時會自動包進 <ui-frame>。
 */
(() => {
  'use strict';
  if (customElements.get('ui-frame')) return;

  const PALETTE = {
    base: '#0C0D0C', shell: '#C6C7BD', vanilla: '#DBEDD8', yellow: '#E3D322',
    brave: '#4F8BFF', pink: '#FF91D7', red: '#EF6661', green: '#71CD76',
    blue: '#5DBAE8', violet: '#B484E8', gray: '#86877F', key: '#51DBCF',
    calm: '#A3C4BC', quiet: '#8EA4DE', sage: '#96AE76', playful: '#FFA987', urgent: '#FF2E63',
    energetic: '#B6FF00', dreamy: '#C394CD', salmon: '#FFC88A', 'bg-alternative': '#2D2D2D'
  };
  const FRAMES = ['map', 'hatch', 'cross', 'dots', 'checker', 'icons'];
  const ATTRS = ['frame', 'frame-color', 'frame-color-2', 'frame-width', 'frame-icon', 'frame-spacing', 'frame-padding', 'frame-radius'];

  const color = v => {
    const t = String(v || '').trim(), k = t.toLowerCase();
    return PALETTE[k] || t;
  };
  /* 數字補上 px，其餘長度原樣使用 */
  const len = v => {
    const t = String(v).trim();
    return /^\d*\.?\d+$/.test(t) ? t + 'px' : t;
  };
  const mk = (tag, cls) => {
    const n = document.createElement(tag);
    if (cls) n.className = cls;
    return n;
  };

  const CSS = `
ui-frame{display:block;position:relative;box-sizing:border-box;border-radius:var(--uif-r, 8px);}
ui-frame[data-uif]{padding:calc(var(--uif-fw, 12px) + var(--uif-fp, 12px));}
ui-frame > .uif-layer + *{margin-top:0;}
ui-frame > :last-child{margin-bottom:0;}
ui-frame > .uif-layer{position:absolute;inset:0;z-index:0;pointer-events:none;box-sizing:border-box;padding:var(--uif-fw, 12px);border-radius:inherit;
  --fc:var(--uif-fc, currentColor);--fc2:var(--uif-fc2, transparent);}
/* 紋理類：整片紋理挖空中間，只留外圈；空隙露出所在位置的底色 */
ui-frame > .uif-layer[data-k="hatch"],ui-frame > .uif-layer[data-k="cross"],ui-frame > .uif-layer[data-k="dots"],ui-frame > .uif-layer[data-k="checker"]{
  -webkit-mask:linear-gradient(#000 0 0) content-box,linear-gradient(#000 0 0);-webkit-mask-composite:xor;
  mask:linear-gradient(#000 0 0) content-box,linear-gradient(#000 0 0);mask-composite:exclude;}
ui-frame > .uif-layer[data-k="hatch"]{background:repeating-linear-gradient(45deg,var(--fc) 0 calc(var(--uif-fw, 12px) * 0.25),var(--fc2) 0 calc(var(--uif-fw, 12px) * 0.66));}
ui-frame > .uif-layer[data-k="cross"]{background:repeating-linear-gradient(45deg,var(--fc) 0 calc(var(--uif-fw, 12px) * 0.17),transparent 0 calc(var(--uif-fw, 12px) * 0.66)),repeating-linear-gradient(-45deg,var(--fc) 0 calc(var(--uif-fw, 12px) * 0.17),var(--fc2) 0 calc(var(--uif-fw, 12px) * 0.66));}
ui-frame > .uif-layer[data-k="dots"]{background:radial-gradient(circle,var(--fc) calc(var(--uif-fw, 12px) * 0.16),var(--fc2) calc(var(--uif-fw, 12px) * 0.16 + 0.5px)) 0 0 / calc(var(--uif-fw, 12px) / 2) calc(var(--uif-fw, 12px) / 2) round;}
ui-frame > .uif-layer[data-k="checker"]{background:conic-gradient(var(--fc) 25%,var(--fc2) 0 50%,var(--fc) 0 75%,var(--fc2) 0) 0 0 / calc(var(--uif-fw, 12px) / 2) calc(var(--uif-fw, 12px) / 2) round;}
/* map 地圖框 */
ui-frame > .uif-layer[data-k="map"]{--fc2:var(--uif-fc2, #2D2D2D);}
ui-frame .uif-fm-c{position:absolute;width:var(--uif-fw, 12px);height:var(--uif-fw, 12px);background:var(--fc);}
ui-frame .uif-fm-tl{top:0;left:0;}
ui-frame .uif-fm-tr{top:0;right:0;}
ui-frame .uif-fm-bl{bottom:0;left:0;}
ui-frame .uif-fm-br{bottom:0;right:0;}
ui-frame .uif-fm-s{position:absolute;display:flex;}
ui-frame .uif-fm-t,ui-frame .uif-fm-b{left:var(--uif-fw, 12px);right:var(--uif-fw, 12px);height:var(--uif-fw, 12px);}
ui-frame .uif-fm-t{top:0;}
ui-frame .uif-fm-b{bottom:0;}
ui-frame .uif-fm-l,ui-frame .uif-fm-r{top:var(--uif-fw, 12px);bottom:var(--uif-fw, 12px);width:var(--uif-fw, 12px);flex-direction:column;}
ui-frame .uif-fm-l{left:0;}
ui-frame .uif-fm-r{right:0;}
ui-frame .uif-fm-s > i{flex:1 1 0;min-width:0;min-height:0;display:flex;align-items:center;justify-content:center;background:var(--fc2);}
ui-frame .uif-fm-s > i:nth-child(even){background:var(--fc);}
ui-frame .uif-fm-s > i::after{content:'';flex:none;width:calc(var(--uif-fw, 12px) * 0.4);height:calc(var(--uif-fw, 12px) * 0.4);border-radius:50%;background:var(--fc);}
ui-frame .uif-fm-s > i:nth-child(even)::after{background:var(--fc2);}
/* icons 圖示框：圖示排在外圈中線上，四角各一個，第二色交替 */
ui-frame > .uif-layer[data-k="icons"] > .bi{position:absolute;display:block;font-size:var(--uif-fw, 12px);line-height:1;color:var(--fc);transform:translate(-50%,-50%);}
ui-frame > .uif-layer[data-k="icons"] > .bi::before{display:block;vertical-align:0;}
ui-frame > .uif-layer[data-k="icons"] > .bi.uif-fi-2{color:var(--uif-fc2, var(--fc));}
`;

  (function injectStyle() {
    if (document.getElementById('ui-frame-style')) return;
    const s = mk('style');
    s.id = 'ui-frame-style';
    s.textContent = CSS;
    (document.head || document.documentElement).appendChild(s);
  })();

  let ro = null;
  const observeSize = (f, on) => {
    if (!ro) ro = new ResizeObserver(es => es.forEach(e => e.target._layout && e.target._layout()));
    on ? ro.observe(f) : ro.unobserve(f);
  };

  class UiFrame extends HTMLElement {
    static get observedAttributes() { return ATTRS; }

    connectedCallback() {
      this._render();
      /* 內容被整個換掉時，把外框層補回來 */
      if (!this._mo) {
        this._mo = new MutationObserver(() => {
          if (this.hasAttribute('data-uif') && !this.querySelector(':scope > .uif-layer')) this._render();
        });
        this._mo.observe(this, { childList: true });
      }
    }

    disconnectedCallback() { observeSize(this, false); }

    attributeChangedCallback() { if (this.isConnected) this._render(); }

    _render() {
      const a = n => this.getAttribute(n);
      const s = this.style;
      const setVar = (name, v) => (v != null && String(v).trim() !== '' ? s.setProperty(name, v) : s.removeProperty(name));
      setVar('--uif-fw', a('frame-width') != null ? len(a('frame-width')) : null);
      setVar('--uif-fp', a('frame-padding') != null ? len(a('frame-padding')) : null);
      setVar('--uif-r', a('frame-radius') != null ? len(a('frame-radius')) : null);
      setVar('--uif-fc', a('frame-color') ? color(a('frame-color')) : null);
      setVar('--uif-fc2', a('frame-color-2') ? color(a('frame-color-2')) : null);

      const kind = String(a('frame') || '').trim().toLowerCase();
      let layer = this.querySelector(':scope > .uif-layer');
      if (!FRAMES.includes(kind)) {
        if (kind && kind !== 'none') console.warn('[ui-frame] frame 可用 ' + FRAMES.join('、') + '，目前為「' + kind + '」，已略過');
        if (layer) layer.remove();
        this.removeAttribute('data-uif');
        this._opt = null;
        observeSize(this, false);
        return;
      }
      this.setAttribute('data-uif', kind);
      if (!layer) {
        layer = mk('span', 'uif-layer');
        layer.setAttribute('aria-hidden', 'true');
        this.prepend(layer);
      }
      layer.setAttribute('data-k', kind);
      layer._key = '';
      if (kind === 'map' || kind === 'icons') {
        this._opt = {
          kind,
          icons: String(a('frame-icon') || 'heart-fill').split(',').map(x => x.trim()).filter(Boolean),
          spacing: a('frame-spacing')
        };
        observeSize(this, true);
        this._layout();
      } else {
        this._opt = null;
        layer.replaceChildren();
        observeSize(this, false);
      }
    }

    /* map 與 icons 依目前的大小排列；大小改變時重排 */
    _layout() {
      const o = this._opt, layer = this.querySelector(':scope > .uif-layer');
      if (!o || !layer) return;
      const w = this.clientWidth, h = this.clientHeight;
      if (!w || !h) return;
      const key = w + 'x' + h + '|' + o.kind;
      if (layer._key === key) return;
      layer._key = key;
      const fw = parseFloat(getComputedStyle(layer).paddingTop) || 12;
      const sp0 = parseFloat(o.spacing);
      const sp = Math.max(4, Number.isFinite(sp0) ? sp0 : (o.kind === 'map' ? fw * 3 : fw * 1.4));
      const parts = [];
      if (o.kind === 'map') {
        /* 段數取奇數：緊鄰四角的都是第二色，四邊對稱 */
        const segs = L => {
          const r = L / sp;
          let n = Math.max(1, Math.round(r));
          if (n % 2 === 0) n += r > n ? 1 : -1;
          return Math.max(1, n);
        };
        const strip = (cls, n) => {
          const st = mk('div', 'uif-fm-s ' + cls);
          for (let i = 0; i < n; i++) st.append(mk('i'));
          return st;
        };
        const nx = segs(w - fw * 2), ny = segs(h - fw * 2);
        ['tl', 'tr', 'bl', 'br'].forEach(k => parts.push(mk('div', 'uif-fm-c uif-fm-' + k)));
        parts.push(strip('uif-fm-t', nx), strip('uif-fm-b', nx), strip('uif-fm-l', ny), strip('uif-fm-r', ny));
      } else {
        /* 圖示中心在外圈中線上，從左上角順時針；總數必為偶數，雙色交替接得起來 */
        const m = fw / 2, L = w - fw, H = h - fw;
        const nx = Math.max(1, Math.round(L / sp)), ny = Math.max(1, Math.round(H / sp));
        const pts = [];
        for (let i = 0; i < nx; i++) pts.push([m + L * i / nx, m]);
        for (let i = 0; i < ny; i++) pts.push([w - m, m + H * i / ny]);
        for (let i = 0; i < nx; i++) pts.push([w - m - L * i / nx, h - m]);
        for (let i = 0; i < ny; i++) pts.push([m, h - m - H * i / ny]);
        pts.forEach((p, k) => {
          const name = o.icons[k % o.icons.length];
          const ic = mk('i', 'bi ' + (name.startsWith('bi-') ? name : 'bi-' + name));
          ic.style.left = p[0] + 'px';
          ic.style.top = p[1] + 'px';
          if (k % 2) ic.classList.add('uif-fi-2');
          parts.push(ic);
        });
      }
      layer.replaceChildren(...parts);
    }
  }

  customElements.define('ui-frame', UiFrame);

  /* 給元件使用：source 有 frame 屬性時，把內容包進 <ui-frame>；沒有時原樣回傳 */
  const wrap = (src, content) => {
    if (!src || !src.hasAttribute || !src.hasAttribute('frame')) return content;
    const f = document.createElement('ui-frame');
    [...src.attributes].forEach(at => { if (at.name === 'frame' || at.name.startsWith('frame-')) f.setAttribute(at.name, at.value); });
    if (content) f.append(content);
    return f;
  };
  const wrapHTML = (src, html) => {
    const f = wrap(src, null);
    if (f === null || f.localName !== 'ui-frame') return html;
    f.innerHTML = html;
    return f.outerHTML;
  };

  window.UiFrame = { FRAMES, wrap, wrapHTML };
})();
