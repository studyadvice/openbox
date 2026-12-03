/**
 * v-title.js：直排標題標籤，用在字數不多、要吸引注意的標題。
 *
 *   <v-title max="5" color="yellow">重點提醒</v-title>
 *
 * 可以放在任何地方：卡片內文、表格儲存格、投影片或一般段落。只負責把文字轉成直排，不調整外層版面。
 *
 * 屬性
 *   max       最多幾個字（正整數）；省略時不限字數
 *   size      字級，純數字視為 rem，預設 1.6rem
 *   color     文字顏色，可寫色票名稱或色碼，預設跟著外層文字色
 *   spacing   字距，純數字視為 em，預設 0.18em
 *   weight    字重，預設 700
 *
 * 字數：每個中文字與全形標點算 1 個字；連續 1 到 3 位數字算 1 個字（縮在一格裡橫擺）；空白不算。
 * 違反下列任何一條，這個標題不顯示，並在主控台印出錯誤：
 *   max 不是正整數、字數超過 max、連續 4 位以上數字、連續 3 個以上英文字母、沒有文字、
 *   裡面放了 <mark-fx>、<ui-trans>、<ui-flash> 等元件。
 * 不使用 Shadow DOM。
 */
(() => {
  'use strict';
  if (customElements.get('v-title')) return;

  const PALETTE = { base:'#0C0D0C', shell:'#C6C7BD', vanilla:'#DBEDD8', yellow:'#E3D322', pink:'#FF91D7', red:'#EF6661', green:'#71CD76', blue:'#5DBAE8', brave:'#4F8BFF', violet:'#B484E8', gray:'#86877F', key:'#51DBCF', calm:'#A3C4BC', quiet:'#8EA4DE', sage:'#96AE76', playful:'#FFA987', urgent:'#FF2E63', energetic:'#B6FF00', dreamy:'#C394CD', salmon:'#FFC88A', 'bg-alternative':'#2D2D2D' };
  const color = v => { if (!v) return ''; const t = String(v).trim(); return PALETTE[t.toLowerCase()] || t; };
  const unit = (v, u) => { const t = String(v == null ? '' : v).trim(); if (!t) return ''; return /^\d*\.?\d+$/.test(t) ? t + u : t; };

  /* 不能放進直排標題的元件 */
  const BLOCKED = ['mark-fx', 'note-fx', 'ui-trans', 'ui-flash', 'lens-word', 'text-fx'];

  const vScan = text => {
    const t = String(text || '').replace(/\s+/g, '');
    let n = 0, err = '';
    for (const m of t.matchAll(/(\d+)|([A-Za-z]+)|([\s\S])/gu)) {
      if (m[1]) { if (m[1].length > 3 && !err) err = '連續數字「' + m[1] + '」超過 3 位'; n += 1; }
      else if (m[2]) { if (m[2].length >= 3 && !err) err = '連續英文字母「' + m[2] + '」有 3 個以上'; n += m[2].length; }
      else n += 1;
    }
    return { n, err };
  };

  const vFill = root => {
    const w = document.createTreeWalker(root, NodeFilter.SHOW_TEXT), list = [];
    while (w.nextNode()) list.push(w.currentNode);
    list.forEach(tn => {
      const t = tn.data, frag = document.createDocumentFragment();
      let last = 0, hit = false;
      for (const m of t.matchAll(/(\d{1,3})|([A-Za-z]{1,2})/g)) {
        hit = true;
        if (m.index > last) frag.append(t.slice(last, m.index));
        const sp = document.createElement('span');
        sp.className = m[1] ? 'vt-tcy' : 'vt-up';
        sp.textContent = m[0];
        frag.append(sp);
        last = m.index + m[0].length;
      }
      if (!hit) return;
      if (last < t.length) frag.append(t.slice(last));
      tn.replaceWith(frag);
    });
  };

  const STYLE = `
v-title{display:inline-block;writing-mode:vertical-rl;text-orientation:mixed;vertical-align:top;line-height:1.2;
  font-size:var(--vt-fs,1.6rem);font-weight:var(--vt-fw,700);letter-spacing:var(--vt-ls,0.18em);color:var(--vt-c,inherit);}
v-title:not([data-ready]){visibility:hidden;}
v-title[data-error]{visibility:hidden;}
v-title .vt-tcy{text-combine-upright:all;}
v-title .vt-up{text-orientation:upright;}
`;
  const injectStyle = () => {
    if (document.querySelector('style[data-v-title]')) return;
    const s = document.createElement('style');
    s.setAttribute('data-v-title', '');
    s.textContent = STYLE;
    document.head.appendChild(s);
  };

  class VTitle extends HTMLElement {
    connectedCallback() {
      if (this._done) return;
      injectStyle();
      const go = () => { if (!this._done && this.isConnected) this._build(); };
      if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', go, { once: true });
      else go();
    }

    _build() {
      this._done = true;
      const a = n => this.getAttribute(n);
      const errs = [];
      const raw = (a('max') || '').trim();
      if (this.hasAttribute('max') && !/^[1-9]\d*$/.test(raw)) errs.push('max="' + raw + '" 不是正整數');
      const r = vScan(this.textContent);
      if (!r.n) errs.push('沒有文字');
      if (r.err) errs.push(r.err + '，不能直排');
      if (/^[1-9]\d*$/.test(raw) && r.n > +raw) errs.push('有 ' + r.n + ' 個字，超過 max="' + raw + '"');
      BLOCKED.forEach(t => { if (this.querySelector(t)) errs.push('裡面不能放 <' + t + '>'); });
      if (errs.length) {
        errs.forEach(m => console.error('[v-title] 直排錯誤：「' + this.textContent.trim().slice(0, 12) + '」' + m + '。這個標題不顯示。', this));
        this.setAttribute('data-error', '');
        return;
      }
      const s = this.style;
      if (a('size')) s.setProperty('--vt-fs', unit(a('size'), 'rem'));
      if (a('color')) s.setProperty('--vt-c', color(a('color')));
      if (a('spacing')) s.setProperty('--vt-ls', unit(a('spacing'), 'em'));
      if (a('weight')) s.setProperty('--vt-fw', a('weight'));
      /* 頭尾的空白不要佔位置 */
      const first = this.firstChild, lastN = this.lastChild;
      if (first && first.nodeType === 3) first.data = first.data.replace(/^\s+/, '');
      if (lastN && lastN.nodeType === 3) lastN.data = lastN.data.replace(/\s+$/, '');
      vFill(this);
      this.setAttribute('data-ready', '');
    }
  }

  customElements.define('v-title', VTitle);
  window.VTitle = VTitle;
})();
