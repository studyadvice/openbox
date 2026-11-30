/* =========================================================================
 * lesson-unit.js  用語意標籤宣告教材單元，自動產生 ui-list 導覽與 sticky-head 吸頂標題列
 *
 * <lesson-nav mode="fab" position="left" theme-color="calm"
 *             home-href="lesson1-sec01.html" home-label="首頁"></lesson-nav>
 *
 * <lesson-unit id="strategy-1" nav-label="策略" class="bp-hidden"
 *              sh-heading="先學習、再練習" sh-top-btn="回本節">
 *   ……單元內容……
 * </lesson-unit>
 *
 * <lesson-unit>
 *   nav-label   寫了才會出現在 <lesson-nav> 產生的導覽裡，值是按鈕文字。
 *   nav-icon    導覽按鈕的 Bootstrap Icons 圖示；省略時依順序用 1-circle、2-circle……（9 以後用 circle）。
 *   sh-heading  寫了才會在單元最上方插入 <sticky-head>，值是標題文字。
 *   sh-*        其他 sh- 開頭的屬性去掉 sh- 後交給 <sticky-head>，例如 sh-top-btn → top-btn、
 *               sh-accent → accent、sh-label → label。
 *               scope 自動指向這個單元；opacity 預設 1（不透明）；label 省略時沿用 nav-label。
 *   沒有 id 時自動編號 lesson-unit-1、lesson-unit-2……
 *
 * <lesson-nav>
 *   home-href、home-label、home-icon  第一顆「首頁」按鈕；寫了 home-href 才產生。
 *                                    home-label 預設「首頁」，home-icon 預設 house-fill。
 *   其他屬性原封不動交給產生的 <ui-list>，例如 mode、position、bottom、offset、gap、theme-color。
 *   mode 省略時為 fab。
 *   方法 refresh()：單元有增減或改了 nav-label 後重新產生導覽。
 *
 * 需要：numeric-list.js（ui-list）、sticky-head.js（有寫 sh-heading 時）。載入順序不拘。
 * 屬性命名：一律加前綴（nav-、sh-、home-），不與 HTML 標籤或全域屬性同名。
 * 不使用 Shadow DOM。
 * ========================================================================= */
(function () {
  'use strict';
  if (window.LessonUnit) return;

  var STYLE_ID = 'lesson-unit-style';
  function injectStyle() {
    if (document.getElementById(STYLE_ID)) return;
    var s = document.createElement('style');
    s.id = STYLE_ID;
    s.textContent =
      'lesson-unit{display:block;}' +
      'lesson-unit[hidden]{display:none;}' +
      'lesson-nav{display:block;}' +
      'lesson-nav[hidden]{display:none;}' +
      '.lesson-unit-alert{margin:8px 0;}';
    (document.head || document.documentElement).appendChild(s);
  }

  function alertBox(msg) {
    var d = document.createElement('div');
    d.className = 'alert alert-danger lesson-unit-alert';
    d.textContent = '[lesson-nav] ' + msg;
    return d;
  }

  var seq = 0;
  function ensureId(el) {
    if (el.id) return el.id;
    do { seq += 1; } while (document.getElementById('lesson-unit-' + seq));
    el.id = 'lesson-unit-' + seq;
    return el.id;
  }

  /* ── <lesson-unit> ─────────────────────────────────────────────── */
  class LessonUnit extends HTMLElement {
    connectedCallback() {
      injectStyle();
      ensureId(this);
      this._buildHead();
    }

    _buildHead() {
      if (!this.hasAttribute('sh-heading')) return;
      var old = this.querySelector(':scope > sticky-head[data-lesson-unit]');
      if (old) return;
      var head = document.createElement('sticky-head');
      head.setAttribute('data-lesson-unit', '');
      head.setAttribute('scope', '#' + CSS.escape(this.id));
      head.setAttribute('opacity', '1');
      var nav = this.getAttribute('nav-label');
      if (nav) head.setAttribute('label', nav);
      for (var i = 0; i < this.attributes.length; i++) {
        var a = this.attributes[i];
        if (a.name.indexOf('sh-') !== 0 || a.name === 'sh-heading') continue;
        head.setAttribute(a.name.slice(3), a.value);
      }
      var h = document.createElement('h2');
      h.textContent = this.getAttribute('sh-heading');
      head.appendChild(h);
      this.insertBefore(head, this.firstChild);
    }
  }

  /* ── <lesson-nav> ──────────────────────────────────────────────── */
  var OWN = { 'home-href': 1, 'home-label': 1, 'home-icon': 1, id: 1, class: 1, style: 1, hidden: 1 };

  function addItem(list, icon, href, text) {
    var li = document.createElement('list-item');
    li.setAttribute('icon', icon);
    li.setAttribute('href', href);
    li.textContent = text;
    list.appendChild(li);
  }

  class LessonNav extends HTMLElement {
    connectedCallback() {
      injectStyle();
      var self = this;
      if (document.readyState === 'loading') {
        document.addEventListener('DOMContentLoaded', function () { self.refresh(); }, { once: true });
      } else {
        this.refresh();
      }
    }

    refresh() {
      Array.prototype.forEach.call(this.querySelectorAll(':scope > ui-list[data-lesson-nav], :scope > .lesson-unit-alert'),
        function (n) { n.remove(); });

      var units = Array.prototype.filter.call(document.querySelectorAll('lesson-unit'),
        function (u) { return (u.getAttribute('nav-label') || '').trim() !== ''; });
      if (!units.length) {
        this.appendChild(alertBox('頁面上沒有寫 nav-label 的 <lesson-unit>，導覽沒有內容。'));
        return;
      }

      var list = document.createElement('ui-list');
      list.setAttribute('data-lesson-nav', '');
      for (var i = 0; i < this.attributes.length; i++) {
        var a = this.attributes[i];
        if (!OWN[a.name]) list.setAttribute(a.name, a.value);
      }
      if (!list.hasAttribute('mode')) list.setAttribute('mode', 'fab');

      var home = this.getAttribute('home-href');
      if (home) addItem(list, this.getAttribute('home-icon') || 'house-fill', home, this.getAttribute('home-label') || '首頁');

      units.forEach(function (u, k) {
        var n = k + 1;
        var icon = u.getAttribute('nav-icon') || (n <= 9 ? n + '-circle' : 'circle');
        addItem(list, icon, '#' + ensureId(u), u.getAttribute('nav-label').trim());
      });

      this.appendChild(list);
      /* numeric-list.js 已載入就直接繪製；還沒載入時，它載入後會自己掃描到這個 ui-list */
      if (window.NumericList && typeof window.NumericList.render === 'function') window.NumericList.render(list);
      this.dispatchEvent(new CustomEvent('lesson-nav:ready', { bubbles: true, detail: { count: units.length } }));
    }
  }

  customElements.define('lesson-unit', LessonUnit);
  customElements.define('lesson-nav', LessonNav);
  /* 所有 <lesson-nav> 一起重新產生導覽 */
  window.LessonUnit = {
    refresh: function () {
      Array.prototype.forEach.call(document.querySelectorAll('lesson-nav'), function (n) { n.refresh(); });
    }
  };
})();
