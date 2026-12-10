(function (global) {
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

  if (customElements.get('lode-maker')) return;

  /* ── 色票 ── */
  const COL = {
    bg: '#0C0D0C', alt: '#2D2D2D', shell: '#C6C7BD', vanilla: '#DBEDD8', yellow: '#E3D322',
    pink: '#FF91D7', red: '#EF6661', green: '#71CD76', blue: '#5DBAE8', brave: '#4F8BFF',
    violet: '#B484E8', key: '#51DBCF', calm: '#A3C4BC', quiet: '#8EA4DE', sage: '#96AE76',
    playful: '#FFA987', urgent: '#FF2E63', energetic: '#B6FF00', dreamy: '#C394CD', salmon: '#FFC88A',
    line: '#1C1D1C', dim: '#86877F'
  };

  /* ── 圖塊定義 ── */
  const TILES = {
    '.': { name: '橡皮擦', group: 'base', tip: '清除格子，也可以按右鍵擦掉。' },
    '#': { name: '磚塊', group: 'base', tip: '可以挖洞，一段時間後會補回。' },
    '=': { name: '石塊', group: 'base', tip: '挖不動。' },
    'H': { name: '梯子', group: 'base', tip: '上下攀爬。' },
    '-': { name: '橫桿', group: 'base', tip: '吊著左右移動，按下鍵放手。' },
    'S': { name: '逃生梯', group: 'base', tip: '金塊全部撿完才出現。' },
    '$': { name: '金塊', group: 'item', tip: '全部撿完就會出現逃生梯。' },
    'P': { name: '主角起點', group: 'item', tip: '每關只有一個。' },
    'E': { name: '追蹤鬼', group: 'enemy', tip: '經典敵人，會繞路追你。' },
    'F': { name: '快腿鬼', group: 'enemy', tip: '跑得比一般的鬼快很多。' },
    'R': { name: '補洞鬼', group: 'enemy', tip: '經過洞口旁會立刻把洞補回去。' },
    'J': { name: '掙脫鬼', group: 'enemy', tip: '掉進洞裡很快就爬出來。' },
    '~': { name: '崩塌磚', group: 'trap', tip: '有人站上去就會崩掉，不會補回。' },
    'I': { name: '冰面', group: 'trap', tip: '主角站上去會一路滑，按反方向才停。' },
    'L': { name: '岩漿磚', group: 'trap', tip: '落在上面就死，鬼也一樣。' },
    'M': { name: '移動橋', group: 'trap', tip: '同一列相連的橋格是一座橋，會左右來回移動。' },
    '<': { name: '單向門往左', group: 'trap', tip: '只能往左穿過。' },
    '>': { name: '單向門往右', group: 'trap', tip: '只能往右穿過。' },
    'a': { name: '傳送門甲', group: 'trap', tip: '同名的兩個一組。' },
    'b': { name: '傳送門乙', group: 'trap', tip: '同名的兩個一組。' },
    'c': { name: '傳送門丙', group: 'trap', tip: '同名的兩個一組。' }
  };
  const GROUPS = [
    { id: 'base', name: '地形' }, { id: 'item', name: '物件' },
    { id: 'enemy', name: '敵人' }, { id: 'trap', name: '機關' }
  ];
  const VALID = Object.keys(TILES).join('');
  const TELE_COL = { a: COL.key, b: COL.pink, c: COL.salmon };
  const GUARD = {
    E: { speed: 3.6, trap: 2.8, color: COL.red },
    F: { speed: 5.2, trap: 2.5, color: COL.pink },
    R: { speed: 3.3, trap: 2.8, color: COL.violet },
    J: { speed: 3.6, trap: 0.9, color: COL.energetic }
  };
  const PLAYER_SPEED = 6;
  const FALL_SPEED = 8;
  const DIG_TIME = 0.3;
  const FILL_TIME = 0.6;
  const BRIDGE_STEP = 0.6;
  const CRUMBLE_TIME = 0.6;
  const CARRY_TIME = 0.18;
  const SIZE_W = [20, 28, 32, 36];
  const SIZE_H = [12, 16, 18, 20];
  const HOLE_TIMES = [3, 5, 6, 8, 10];
  const GUARD_SPEEDS = [0.7, 0.85, 1, 1.2, 1.5];

  /* ── 內建範例關卡 ── */
  const DEFAULT_LEVELS = [
    {
      name: '第一關：老朋友', holeTime: 6, guardSpeed: 1,
      rows: [
        '..........................S.',
        '..........................S.',
        '..$.......$...........$...S.',
        '####H#######################',
        '....H.......................',
        '....H.......................',
        '..$.H.....-------.......$...',
        '##########.......H#####H####',
        '.................H.....H....',
        '.................H.....H....',
        '..$...E......$...H.....H..$.',
        '###########H################',
        '...........H................',
        '...........H......-----.....',
        'P....$.....H.....E.......$..',
        '============================'
      ]
    },
    {
      name: '第二關：新機關', holeTime: 6, guardSpeed: 1,
      rows: [
        '====.........S..............',
        '...=.........S..............',
        '$a$=.......F.S..........$...',
        '====H#######################',
        '....H.......................',
        '....H.......................',
        '..$.H......$.......R........',
        '####H#######~~~~##########H#',
        '...$......................H.',
        '..........................H.',
        '......$...$....>..J.....$.H.',
        '##H#IIIIIII###########..##H#',
        '..H.......................H.',
        'P.H.$..............E.....aH.',
        '=========MMM.......=========',
        '=========LLLLLLLLLL========='
      ]
    }
  ];

  /* ── CSS ── */
  const STYLE_ID = 'lode-maker-style';
  const CSS = `
lode-maker{display:block;color:#DBEDD8;font-family:"Segoe UI","Noto Sans TC","Microsoft JhengHei",system-ui,sans-serif;font-size:1rem}
lode-maker *{box-sizing:border-box}
lode-maker .lm-shell{background:#0C0D0C;border:2px solid #2D2D2D;border-radius:16px;padding:16px}
lode-maker .lm-top{display:flex;align-items:center;gap:10px;flex-wrap:wrap;margin:0 0 12px}
lode-maker .lm-title{font-size:1.25rem;font-weight:800;color:#E3D322;margin:0 12px 0 0;white-space:nowrap}
lode-maker .lm-sep{width:2px;height:28px;background:#2D2D2D;margin:0 2px}
lode-maker .lm-btn{font:inherit;font-size:.9375rem;font-weight:700;line-height:1.2;color:#DBEDD8;background:#2D2D2D;border:2px solid #2D2D2D;border-radius:10px;padding:7px 15px;cursor:pointer;white-space:nowrap}
lode-maker .lm-btn:hover{border-color:#51DBCF;color:#51DBCF}
lode-maker .lm-btn:disabled{color:#86877F;border-color:#2D2D2D;cursor:default}
lode-maker .lm-btn.lm-go{background:#71CD76;border-color:#71CD76;color:#0C0D0C}
lode-maker .lm-btn.lm-go:hover{background:#B6FF00;border-color:#B6FF00;color:#0C0D0C}
lode-maker .lm-btn.lm-on{background:#51DBCF;border-color:#51DBCF;color:#0C0D0C}
lode-maker .lm-btn.lm-warn{border-color:#EF6661;color:#EF6661}
lode-maker .lm-btn.lm-sm{font-size:.8125rem;padding:5px 11px;border-radius:8px}
lode-maker .lm-body{display:flex;gap:16px;align-items:flex-start}
lode-maker .lm-tools{flex:0 0 210px;display:flex;flex-direction:column;gap:12px}
lode-maker .lm-group h5{font-size:.8125rem;font-weight:800;color:#A3C4BC;margin:0 0 6px;letter-spacing:.05em}
lode-maker .lm-pal{display:grid;grid-template-columns:1fr 1fr;gap:6px}
lode-maker .lm-tile{display:flex;align-items:center;gap:8px;font:inherit;font-size:.8125rem;color:#DBEDD8;background:#1C1D1C;border:2px solid #2D2D2D;border-radius:8px;padding:3px 6px 3px 3px;cursor:pointer;text-align:left;line-height:1.15}
lode-maker .lm-tile:hover{border-color:#8EA4DE}
lode-maker .lm-tile.lm-sel{border-color:#E3D322;background:#2D2D2D}
lode-maker .lm-tile canvas{flex:0 0 auto;width:26px;height:26px;border-radius:5px;background:#0C0D0C}
lode-maker .lm-stage{flex:1 1 auto;min-width:0;position:relative}
lode-maker .lm-hud{display:flex;gap:18px;align-items:center;flex-wrap:wrap;font-size:.9375rem;color:#C6C7BD;background:#1C1D1C;border:2px solid #2D2D2D;border-radius:10px;padding:8px 16px;margin:0 0 10px;min-height:50px}
lode-maker .lm-hud b{color:#E3D322;font-weight:800}
lode-maker .lm-hud .lm-hint{margin-left:auto;color:#86877F;font-size:.8125rem}
lode-maker .lm-canvas-wrap{position:relative;display:flex;justify-content:center}
lode-maker canvas.lm-canvas{display:block;border:2px solid #2D2D2D;border-radius:6px;background:#0C0D0C;outline:none;touch-action:none;cursor:crosshair}
lode-maker .lm-playing canvas.lm-canvas{cursor:default;border-color:#51DBCF}
lode-maker .lm-over{position:absolute;left:50%;top:50%;transform:translate(-50%,-50%);min-width:360px;max-width:80%;text-align:center;background:#2D2D2D;border:3px solid #E3D322;border-radius:16px;padding:22px 30px}
lode-maker .lm-over h3{font-size:1.625rem;font-weight:800;margin:0 0 8px;color:#E3D322}
lode-maker .lm-over p{font-size:1rem;color:#DBEDD8;margin:0 0 6px}
lode-maker .lm-over.lm-bad{border-color:#EF6661}
lode-maker .lm-over.lm-bad h3{color:#EF6661}
lode-maker .lm-over.lm-good{border-color:#71CD76}
lode-maker .lm-over.lm-good h3{color:#71CD76}
lode-maker .lm-side{flex:0 0 290px;display:flex;flex-direction:column;gap:12px}
lode-maker .lm-card{background:#1C1D1C;border:2px solid #2D2D2D;border-radius:12px;padding:12px 15px}
lode-maker .lm-card h5{font-size:.875rem;font-weight:800;color:#51DBCF;margin:0 0 8px}
lode-maker .lm-levels{display:flex;flex-direction:column;gap:5px;max-height:230px;overflow:auto;margin:0 0 8px}
lode-maker .lm-lv{font:inherit;font-size:.875rem;text-align:left;color:#DBEDD8;background:#0C0D0C;border:2px solid #2D2D2D;border-radius:8px;padding:6px 10px;cursor:pointer}
lode-maker .lm-lv:hover{border-color:#8EA4DE}
lode-maker .lm-lv.lm-sel{border-color:#E3D322;color:#E3D322}
lode-maker .lm-row{display:flex;gap:6px;flex-wrap:wrap;align-items:center}
lode-maker .lm-field{display:flex;align-items:center;gap:8px;margin:0 0 8px;font-size:.875rem;color:#C6C7BD}
lode-maker .lm-field > span{flex:0 0 78px}
lode-maker .lm-field input,lode-maker .lm-field select{flex:1 1 auto;min-width:0;font:inherit;font-size:.875rem;color:#DBEDD8;background:#0C0D0C;border:2px solid #2D2D2D;border-radius:8px;padding:5px 8px}
lode-maker .lm-field input:focus,lode-maker .lm-field select:focus{outline:none;border-color:#51DBCF}
lode-maker .lm-checks{list-style:none;margin:0;padding:0;font-size:.8125rem}
lode-maker .lm-checks li{padding:3px 0 3px 18px;position:relative;color:#C6C7BD}
lode-maker .lm-checks li::before{content:"";position:absolute;left:2px;top:9px;width:9px;height:9px;border-radius:50%;background:#71CD76}
lode-maker .lm-checks li.lm-e::before{background:#EF6661}
lode-maker .lm-checks li.lm-w::before{background:#E3D322}
lode-maker .lm-checks li.lm-i::before{background:#5DBAE8}
lode-maker .lm-keys{font-size:.8125rem;color:#C6C7BD;margin:0;padding:0;list-style:none}
lode-maker .lm-keys li{padding:2px 0}
lode-maker kbd{display:inline-block;background:#C6C7BD;color:#0C0D0C;font-size:.75rem;font-weight:800;border-radius:5px;padding:1px 6px;margin:0 2px;font-family:inherit}
lode-maker .lm-tipline{font-size:.8125rem;color:#86877F;min-height:20px;margin:0}
lode-maker .lm-tipline b{color:#E3D322}
lode-maker .lm-msgs{position:absolute;right:12px;top:12px;width:320px;z-index:5;display:flex;flex-direction:column;gap:8px;pointer-events:none}
lode-maker .lm-msgs .alert{margin:0;font-size:.875rem;padding:10px 15px;border-radius:10px;background:#2D2D2D;color:#DBEDD8;border:2px solid #51DBCF}
lode-maker .lm-msgs .alert-warning{border-color:#E3D322}
lode-maker .lm-msgs .alert-danger{border-color:#EF6661}
lode-maker .lm-msgs .alert-success{border-color:#71CD76}
lode-maker .lm-playing .lm-tools,lode-maker .lm-playing .lm-edit-only{display:none}
lode-maker .lm-play-only{display:none}
lode-maker .lm-playing .lm-play-only{display:block}
lode-maker input[type=file]{display:none}
`;
  function injectCss() {
    if (document.getElementById(STYLE_ID)) return;
    const s = document.createElement('style');
    s.id = STYLE_ID;
    s.textContent = CSS;
    document.head.appendChild(s);
  }

  /* ── 小工具 ── */
  function uid() { return 'L' + Date.now().toString(36) + Math.floor(Math.random() * 1e6).toString(36); }
  function clamp(v, a, b) { return v < a ? a : v > b ? b : v; }
  function blankRows(w, h) {
    const r = [];
    for (let y = 0; y < h; y++) r.push((y === h - 1 ? '=' : '.').repeat(w));
    return r;
  }
  function normLevel(o, w, h) {
    o = o || {};
    const rows = Array.isArray(o.rows) ? o.rows : blankRows(w, h);
    const H = clamp(parseInt(o.h, 10) || rows.length || h, 6, 60);
    const W = clamp(parseInt(o.w, 10) || (rows[0] ? rows[0].length : w), 8, 80);
    const out = [];
    for (let y = 0; y < H; y++) {
      const src = String(rows[y] || '');
      let line = '';
      for (let x = 0; x < W; x++) {
        const c = src[x] || '.';
        line += VALID.indexOf(c) >= 0 ? c : '.';
      }
      out.push(line);
    }
    return {
      id: o.id || uid(),
      name: String(o.name || '未命名關卡').slice(0, 30),
      w: W, h: H, rows: out,
      holeTime: HOLE_TIMES.indexOf(+o.holeTime) >= 0 ? +o.holeTime : 6,
      guardSpeed: GUARD_SPEEDS.indexOf(+o.guardSpeed) >= 0 ? +o.guardSpeed : 1
    };
  }
  function store(key, val) {
    try {
      if (val === undefined) return JSON.parse(localStorage.getItem(key) || 'null');
      localStorage.setItem(key, JSON.stringify(val));
    } catch (e) { return null; }
    return null;
  }
  function download(name, text) {
    const blob = new Blob([text], { type: 'application/json' });
    const a = document.createElement('a');
    a.href = URL.createObjectURL(blob);
    a.download = name;
    document.body.appendChild(a);
    a.click();
    setTimeout(() => { URL.revokeObjectURL(a.href); a.remove(); }, 300);
  }
  function safeName(s) { return String(s).replace(/[^\w一-鿿\- ]+/g, '').trim() || 'level'; }

  /* ══════════════ 繪圖 ══════════════ */
  function rr(ctx, x, y, w, h, r) {
    ctx.beginPath();
    ctx.moveTo(x + r, y);
    ctx.arcTo(x + w, y, x + w, y + h, r);
    ctx.arcTo(x + w, y + h, x, y + h, r);
    ctx.arcTo(x, y + h, x, y, r);
    ctx.arcTo(x, y, x + w, y, r);
    ctx.closePath();
  }
  function drawBrick(ctx, x, y, s, fill, crack) {
    const g = Math.max(1, Math.round(s / 16));
    ctx.fillStyle = fill;
    ctx.fillRect(x, y, s, s);
    ctx.fillStyle = COL.bg;
    ctx.fillRect(x, y + s / 2 - g / 2, s, g);
    ctx.fillRect(x, y + s - g, s, g);
    ctx.fillRect(x + s / 2 - g / 2, y, g, s / 2);
    ctx.fillRect(x + s / 6, y + s / 2, g, s / 2);
    ctx.fillRect(x + s * 5 / 6, y + s / 2, g, s / 2);
    if (crack) {
      ctx.strokeStyle = COL.bg;
      ctx.lineWidth = Math.max(1, s / 12);
      ctx.beginPath();
      ctx.moveTo(x + s * 0.2, y + s * 0.1);
      ctx.lineTo(x + s * 0.38, y + s * 0.38);
      ctx.lineTo(x + s * 0.3, y + s * 0.62);
      ctx.lineTo(x + s * 0.52, y + s * 0.9);
      ctx.moveTo(x + s * 0.38, y + s * 0.38);
      ctx.lineTo(x + s * 0.7, y + s * 0.3);
      ctx.lineTo(x + s * 0.85, y + s * 0.6);
      ctx.stroke();
    }
  }
  function drawLadder(ctx, x, y, s, color, dashed) {
    const lw = Math.max(2, s / 9);
    ctx.strokeStyle = color;
    ctx.lineWidth = lw;
    if (dashed) ctx.setLineDash([s / 6, s / 8]);
    ctx.beginPath();
    ctx.moveTo(x + s * 0.2, y); ctx.lineTo(x + s * 0.2, y + s);
    ctx.moveTo(x + s * 0.8, y); ctx.lineTo(x + s * 0.8, y + s);
    ctx.stroke();
    ctx.setLineDash([]);
    ctx.beginPath();
    for (let i = 0; i < 3; i++) {
      const yy = y + s * (0.18 + i * 0.32);
      ctx.moveTo(x + s * 0.2, yy); ctx.lineTo(x + s * 0.8, yy);
    }
    ctx.stroke();
  }
  function drawGold(ctx, x, y, s, t) {
    const w = s * 0.62, h = s * 0.32;
    const gx = x + (s - w) / 2, gy = y + s - h - s * 0.08;
    ctx.fillStyle = COL.yellow;
    ctx.beginPath();
    ctx.moveTo(gx + w * 0.18, gy);
    ctx.lineTo(gx + w * 0.82, gy);
    ctx.lineTo(gx + w, gy + h);
    ctx.lineTo(gx, gy + h);
    ctx.closePath();
    ctx.fill();
    ctx.fillStyle = COL.salmon;
    ctx.fillRect(gx + w * 0.26, gy + h * 0.2, w * 0.3, Math.max(1, h * 0.18));
    if (t !== undefined) {
      const k = (Math.sin(t * 3 + x * 0.1) + 1) / 2;
      if (k > 0.85) {
        ctx.fillStyle = COL.vanilla;
        ctx.fillRect(gx + w * 0.72, gy - s * 0.12, Math.max(2, s / 12), Math.max(2, s / 12));
      }
    }
  }
  function drawTile(ctx, c, x, y, s, t, mode, extra) {
    extra = extra || {};
    switch (c) {
      case '#': {
        const h = extra.hole;
        if (!h) { drawBrick(ctx, x, y, s, COL.playful); break; }
        let k = 0;
        if (h.phase === 'dig') k = 1 - h.t / DIG_TIME;
        else if (h.phase === 'fill') k = h.t / FILL_TIME;
        if (k > 0) {
          ctx.save();
          ctx.beginPath();
          ctx.rect(x, y + s * (1 - k), s, s * k);
          ctx.clip();
          drawBrick(ctx, x, y, s, COL.playful);
          ctx.restore();
        }
        ctx.strokeStyle = COL.alt;
        ctx.lineWidth = 1;
        ctx.strokeRect(x + 0.5, y + 0.5, s - 1, s - 1);
        break;
      }
      case '=': {
        ctx.fillStyle = COL.calm;
        ctx.fillRect(x, y, s, s);
        ctx.fillStyle = COL.quiet;
        ctx.fillRect(x + s * 0.12, y + s * 0.12, s * 0.76, s * 0.76);
        ctx.fillStyle = COL.calm;
        ctx.fillRect(x + s * 0.26, y + s * 0.26, s * 0.48, s * 0.48);
        break;
      }
      case 'H': drawLadder(ctx, x, y, s, COL.vanilla); break;
      case 'S':
        if (mode === 'play') { if (extra.revealed) drawLadder(ctx, x, y, s, COL.key); }
        else drawLadder(ctx, x, y, s, COL.key, true);
        break;
      case '-': {
        ctx.fillStyle = COL.shell;
        ctx.fillRect(x, y + s * 0.12, s, Math.max(2, s / 10));
        break;
      }
      case '$': drawGold(ctx, x, y, s, t); break;
      case '~': {
        let ox = 0;
        if (extra.crumble) ox = Math.sin(extra.crumble.t * 70) * s * 0.06;
        drawBrick(ctx, x + ox, y, s, COL.sage, true);
        break;
      }
      case 'I': {
        ctx.fillStyle = COL.blue;
        ctx.fillRect(x, y, s, s);
        ctx.fillStyle = COL.vanilla;
        ctx.fillRect(x, y, s, Math.max(2, s / 9));
        ctx.strokeStyle = COL.vanilla;
        ctx.lineWidth = Math.max(1, s / 16);
        ctx.beginPath();
        ctx.moveTo(x + s * 0.2, y + s * 0.62); ctx.lineTo(x + s * 0.5, y + s * 0.32);
        ctx.moveTo(x + s * 0.5, y + s * 0.82); ctx.lineTo(x + s * 0.82, y + s * 0.5);
        ctx.stroke();
        break;
      }
      case 'L': {
        ctx.fillStyle = COL.urgent;
        ctx.fillRect(x, y, s, s);
        ctx.fillStyle = COL.playful;
        const ph = (t || 0) * 3;
        ctx.beginPath();
        ctx.moveTo(x, y + s);
        for (let i = 0; i <= 8; i++) {
          const xx = x + s * i / 8;
          const yy = y + s * 0.35 + Math.sin(ph + (x + xx) * 0.35) * s * 0.08;
          ctx.lineTo(xx, yy);
        }
        ctx.lineTo(x + s, y + s);
        ctx.closePath();
        ctx.fill();
        ctx.fillStyle = COL.yellow;
        const bx = x + s * (0.3 + 0.3 * Math.sin(ph * 0.7 + x));
        ctx.fillRect(bx, y + s * 0.62, Math.max(2, s / 9), Math.max(2, s / 9));
        break;
      }
      case 'M': drawBridge(ctx, x, y, s); break;
      case '<': case '>': {
        const d = c === '>' ? 1 : -1;
        ctx.strokeStyle = COL.dreamy;
        ctx.lineWidth = Math.max(2, s / 9);
        ctx.lineJoin = 'round';
        ctx.lineCap = 'round';
        for (let i = 0; i < 2; i++) {
          const cx = x + s * (0.5 + d * (i * 0.26 - 0.13));
          ctx.beginPath();
          ctx.moveTo(cx - d * s * 0.12, y + s * 0.28);
          ctx.lineTo(cx + d * s * 0.12, y + s * 0.5);
          ctx.lineTo(cx - d * s * 0.12, y + s * 0.72);
          ctx.stroke();
        }
        ctx.fillStyle = COL.dreamy;
        ctx.fillRect(x + (d > 0 ? 0 : s - Math.max(2, s / 9)), y, Math.max(2, s / 9), s);
        break;
      }
      case 'a': case 'b': case 'c': {
        const col = TELE_COL[c];
        const cx = x + s / 2, cy = y + s / 2, r = s * 0.36;
        ctx.strokeStyle = col;
        ctx.lineWidth = Math.max(2, s / 9);
        ctx.setLineDash([s * 0.22, s * 0.12]);
        ctx.lineDashOffset = -(t || 0) * s * 0.8;
        ctx.beginPath(); ctx.arc(cx, cy, r, 0, Math.PI * 2); ctx.stroke();
        ctx.setLineDash([]);
        ctx.lineDashOffset = 0;
        ctx.fillStyle = col;
        ctx.font = '800 ' + Math.round(s * 0.36) + 'px "Noto Sans TC","Microsoft JhengHei",sans-serif';
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        ctx.fillText({ a: '甲', b: '乙', c: '丙' }[c], cx, cy + s * 0.02);
        break;
      }
      case 'P': drawRunner(ctx, x, y, s, COL.key, 1, 0, 'stand'); break;
      case 'E': case 'F': case 'R': case 'J':
        drawGhost(ctx, x, y, s, c, 1, t || 0, false, false); break;
      case '.':
        if (mode === 'icon') {
          ctx.strokeStyle = COL.red;
          ctx.lineWidth = Math.max(2, s / 9);
          ctx.beginPath();
          ctx.moveTo(x + s * 0.25, y + s * 0.25); ctx.lineTo(x + s * 0.75, y + s * 0.75);
          ctx.moveTo(x + s * 0.75, y + s * 0.25); ctx.lineTo(x + s * 0.25, y + s * 0.75);
          ctx.stroke();
        }
        break;
    }
  }
  function drawBridge(ctx, x, y, s) {
    ctx.fillStyle = COL.brave;
    ctx.fillRect(x, y, s, s * 0.36);
    ctx.fillStyle = COL.quiet;
    ctx.fillRect(x, y + s * 0.36, s, s * 0.12);
    ctx.fillStyle = COL.bg;
    const r = Math.max(1, s / 14);
    ctx.fillRect(x + s * 0.18, y + s * 0.13, r * 2, r * 2);
    ctx.fillRect(x + s * 0.72, y + s * 0.13, r * 2, r * 2);
    ctx.strokeStyle = COL.brave;
    ctx.lineWidth = Math.max(1, s / 16);
    ctx.beginPath();
    ctx.moveTo(x + s * 0.5, y + s * 0.48); ctx.lineTo(x + s * 0.5, y + s * 0.62);
    ctx.stroke();
  }
  function drawRunner(ctx, x, y, s, color, face, anim, pose) {
    const cx = x + s / 2;
    const lw = Math.max(2, s / 7.5);
    ctx.strokeStyle = color;
    ctx.fillStyle = color;
    ctx.lineWidth = lw;
    ctx.lineCap = 'round';
    ctx.lineJoin = 'round';
    const headY = y + s * 0.2, neck = y + s * 0.32, hip = y + s * 0.62, foot = y + s * 0.95;
    ctx.beginPath(); ctx.arc(cx, headY, s * 0.15, 0, Math.PI * 2); ctx.fill();
    ctx.beginPath(); ctx.moveTo(cx, neck); ctx.lineTo(cx, hip); ctx.stroke();
    const sw = Math.sin(anim * Math.PI * 2);
    ctx.beginPath();
    if (pose === 'climb') {
      ctx.moveTo(cx, neck + s * 0.04); ctx.lineTo(cx - s * 0.28, neck - s * 0.08 + sw * s * 0.1);
      ctx.moveTo(cx, neck + s * 0.04); ctx.lineTo(cx + s * 0.28, neck - s * 0.08 - sw * s * 0.1);
      ctx.moveTo(cx, hip); ctx.lineTo(cx - s * 0.2, foot - s * 0.05 - sw * s * 0.1);
      ctx.moveTo(cx, hip); ctx.lineTo(cx + s * 0.2, foot - s * 0.05 + sw * s * 0.1);
    } else if (pose === 'hang') {
      ctx.moveTo(cx, neck); ctx.lineTo(cx - s * 0.18, y + s * 0.1);
      ctx.moveTo(cx, neck); ctx.lineTo(cx + s * 0.18, y + s * 0.1);
      ctx.moveTo(cx, hip); ctx.lineTo(cx - s * 0.1 + sw * s * 0.08, foot);
      ctx.moveTo(cx, hip); ctx.lineTo(cx + s * 0.1 - sw * s * 0.08, foot);
    } else if (pose === 'fall') {
      ctx.moveTo(cx, neck); ctx.lineTo(cx - s * 0.3, y + s * 0.12);
      ctx.moveTo(cx, neck); ctx.lineTo(cx + s * 0.3, y + s * 0.12);
      ctx.moveTo(cx, hip); ctx.lineTo(cx - s * 0.22, foot - s * 0.1);
      ctx.moveTo(cx, hip); ctx.lineTo(cx + s * 0.22, foot - s * 0.1);
    } else if (pose === 'dig') {
      ctx.moveTo(cx, neck + s * 0.05); ctx.lineTo(cx + face * s * 0.36, hip + s * 0.12);
      ctx.moveTo(cx, neck + s * 0.05); ctx.lineTo(cx + face * s * 0.2, hip);
      ctx.moveTo(cx, hip); ctx.lineTo(cx - s * 0.15, foot);
      ctx.moveTo(cx, hip); ctx.lineTo(cx + s * 0.15, foot);
    } else {
      const k = pose === 'run' ? sw : 0;
      ctx.moveTo(cx, neck + s * 0.05); ctx.lineTo(cx + face * s * 0.08 - k * s * 0.2, hip - s * 0.02);
      ctx.moveTo(cx, neck + s * 0.05); ctx.lineTo(cx + face * s * 0.08 + k * s * 0.2, hip - s * 0.02);
      ctx.moveTo(cx, hip); ctx.lineTo(cx + k * s * 0.24, foot);
      ctx.moveTo(cx, hip); ctx.lineTo(cx - k * s * 0.24, foot);
    }
    ctx.stroke();
  }
  function drawGhost(ctx, x, y, s, type, face, t, trapped, carry) {
    const g = GUARD[type] || GUARD.E;
    const cx = x + s / 2, r = s * 0.38;
    const top = y + s * 0.1 + r, bottom = y + s * 0.94;
    ctx.fillStyle = g.color;
    ctx.beginPath();
    ctx.moveTo(cx - r, bottom);
    ctx.lineTo(cx - r, top);
    ctx.arc(cx, top, r, Math.PI, 0);
    ctx.lineTo(cx + r, bottom);
    const n = 3, wv = (2 * r) / n, ph = Math.sin(t * 10) * s * 0.03;
    for (let i = 0; i < n; i++) {
      const x1 = cx + r - wv * i;
      ctx.quadraticCurveTo(x1 - wv / 2, bottom - s * 0.12 + ph, x1 - wv, bottom);
    }
    ctx.closePath();
    ctx.fill();
    const ey = top - s * 0.02, dx = face * s * 0.05;
    ctx.fillStyle = COL.vanilla;
    ctx.beginPath(); ctx.ellipse(cx - s * 0.13, ey, s * 0.09, s * 0.11, 0, 0, Math.PI * 2); ctx.fill();
    ctx.beginPath(); ctx.ellipse(cx + s * 0.13, ey, s * 0.09, s * 0.11, 0, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = COL.bg;
    ctx.beginPath(); ctx.arc(cx - s * 0.13 + dx, ey + (trapped ? -s * 0.03 : s * 0.02), s * 0.05, 0, Math.PI * 2); ctx.fill();
    ctx.beginPath(); ctx.arc(cx + s * 0.13 + dx, ey + (trapped ? -s * 0.03 : s * 0.02), s * 0.05, 0, Math.PI * 2); ctx.fill();
    if (type === 'F') {
      ctx.strokeStyle = COL.bg;
      ctx.lineWidth = Math.max(1, s / 16);
      ctx.beginPath();
      ctx.moveTo(cx - s * 0.22, ey - s * 0.16); ctx.lineTo(cx - s * 0.06, ey - s * 0.11);
      ctx.moveTo(cx + s * 0.22, ey - s * 0.16); ctx.lineTo(cx + s * 0.06, ey - s * 0.11);
      ctx.stroke();
    } else if (type === 'R') {
      ctx.fillStyle = COL.bg;
      ctx.fillRect(cx - s * 0.12, ey + s * 0.16, s * 0.26, Math.max(2, s / 12));
    } else if (type === 'J') {
      ctx.strokeStyle = COL.bg;
      ctx.lineWidth = Math.max(1, s / 16);
      ctx.beginPath();
      ctx.moveTo(cx - s * 0.06, y + s * 0.13); ctx.lineTo(cx + s * 0.02, y + s * 0.22); ctx.lineTo(cx - s * 0.02, y + s * 0.22); ctx.lineTo(cx + s * 0.06, y + s * 0.31);
      ctx.stroke();
    }
    if (carry) {
      ctx.fillStyle = COL.yellow;
      ctx.fillRect(cx - s * 0.12, y - s * 0.06, s * 0.26, s * 0.12);
    }
  }

  /* ══════════════ 遊戲引擎 ══════════════ */
  class Game {
    constructor(level) {
      this.level = level;
      this.reset();
    }
    reset() {
      const L = this.level;
      this.w = L.w; this.h = L.h;
      this.holeTime = L.holeTime || 6;
      this.mult = L.guardSpeed || 1;
      this.base = []; this.gold = []; this.guards = []; this.bridges = []; this.tele = { a: [], b: [], c: [] };
      this.player = null;
      this.goldLeft = 0; this.goldTotal = 0;
      for (let y = 0; y < this.h; y++) {
        const row = [], grow = [];
        for (let x = 0; x < this.w; x++) {
          const c = L.rows[y][x] || '.';
          let b = c;
          grow.push(false);
          if (c === '$') { grow[x] = true; b = '.'; this.goldTotal++; }
          else if (c === 'P') { if (!this.player) this.player = this.mkEnt('P', x, y); b = '.'; }
          else if (GUARD[c]) { this.guards.push(this.mkEnt(c, x, y)); b = '.'; }
          else if (c === 'M') b = '.';
          if (this.tele[c]) this.tele[c].push({ x: x, y: y });
          row.push(b);
        }
        this.base.push(row); this.gold.push(grow);
      }
      for (let y = 0; y < this.h; y++) {
        let x = 0;
        while (x < this.w) {
          if (L.rows[y][x] === 'M') {
            const x0 = x;
            while (x < this.w && L.rows[y][x] === 'M') x++;
            this.bridges.push({ y: y, x0: x0, len: x - x0, dir: 1, t: 0, off: 0 });
          } else x++;
        }
      }
      if (!this.player) this.player = this.mkEnt('P', 0, 0);
      this.goldLeft = this.goldTotal;
      this.holes = new Map();
      this.crumbles = new Map();
      this.revealed = this.goldLeft === 0;
      this.time = 0;
      this.state = 'play';
      this.held = [];
      this.digReq = null;
      this.flash = 0;
      this.deadCause = '';
    }
    mkEnt(kind, x, y) {
      return {
        kind: kind, x: x, y: y, tx: x, ty: y, p: 0, moving: false, fall: false,
        face: 1, anim: 0, carry: 0, state: 'free', timer: 0, gold: false, slide: 0,
        tpLock: null, sx: x, sy: y, wait: 0, digT: 0, steps: 0, dropAt: 0
      };
    }
    k(x, y) { return y * this.w + x; }
    inb(x, y) { return x >= 0 && y >= 0 && x < this.w && y < this.h; }
    hole(x, y) { return this.holes.get(this.k(x, y)); }
    solid(x, y) {
      if (!this.inb(x, y)) return true;
      const c = this.base[y][x];
      if (c === '#') { const h = this.hole(x, y); return !h || h.phase === 'dig'; }
      return c === '=' || c === '~' || c === 'I' || c === 'L';
    }
    ladder(x, y) {
      if (!this.inb(x, y)) return false;
      const c = this.base[y][x];
      return c === 'H' || (c === 'S' && this.revealed);
    }
    rope(x, y) { return this.inb(x, y) && this.base[y][x] === '-'; }
    bridgeAt(x, y) {
      for (const b of this.bridges) if (b.y === y && x >= b.x0 && x < b.x0 + b.len) return b;
      return null;
    }
    trappedAt(x, y) {
      for (const g of this.guards) if (g.state === 'trapped' && g.x === x && g.y === y) return g;
      return null;
    }
    open(x, y, dx) {
      if (!this.inb(x, y)) return false;
      if (this.solid(x, y)) return false;
      if (this.bridgeAt(x, y)) return false;
      if (this.trappedAt(x, y)) return false;
      const c = this.base[y][x];
      if (c === '<' && dx > 0) return false;
      if (c === '>' && dx < 0) return false;
      return true;
    }
    below(x, y, e) {
      if (y >= this.h - 1) return 'edge';
      const by = y + 1;
      if (this.solid(x, by)) return this.base[by][x];
      if (this.ladder(x, by)) return 'H';
      if (this.bridgeAt(x, by)) return 'M';
      if (this.trappedAt(x, by)) return 'G';
      if (e && e.kind !== 'P') {
        for (const g of this.guards) {
          if (g !== e && g.state === 'free' && !g.moving && g.x === x && g.y === by) return 'G';
        }
      }
      return null;
    }
    pos(e) {
      return { x: e.x + (e.tx - e.x) * e.p + e.carry, y: e.y + (e.ty - e.y) * e.p };
    }
    occupied(x, y, except) {
      const all = [this.player].concat(this.guards);
      for (const e of all) {
        if (e === except || e.state === 'dead') continue;
        if ((e.x === x && e.y === y) || (e.moving && e.tx === x && e.ty === y)) return true;
      }
      return false;
    }
    startMove(e, dx, dy, fall) {
      e.tx = e.x + dx; e.ty = e.y + dy; e.p = 0; e.moving = true; e.fall = !!fall;
      if (dx) e.face = dx;
    }
    speedOf(e) {
      if (e.fall) return FALL_SPEED;
      if (e.kind === 'P') return PLAYER_SPEED;
      return (GUARD[e.kind].speed) * this.mult;
    }
    /* 輸入 */
    keyDown(dir) {
      if (dir === 'digL' || dir === 'digR') { this.digReq = { dir: dir === 'digL' ? -1 : 1, t: this.time }; return; }
      const i = this.held.indexOf(dir);
      if (i >= 0) this.held.splice(i, 1);
      this.held.push(dir);
    }
    keyUp(dir) {
      const i = this.held.indexOf(dir);
      if (i >= 0) this.held.splice(i, 1);
    }
    curDir() { return this.held.length ? this.held[this.held.length - 1] : null; }

    update(dt) {
      if (this.state !== 'play') return;
      this.time += dt;
      if (this.flash > 0) this.flash = Math.max(0, this.flash - dt);
      this.updateHoles(dt);
      this.updateCrumbles(dt);
      this.updateBridges(dt);
      if (this.state !== 'play') return;
      this.stepEnt(this.player, dt);
      for (const g of this.guards) {
        if (this.state !== 'play') break;
        this.stepGuard(g, dt);
      }
      if (this.state === 'play') this.collide();
    }
    stepEnt(e, dt) {
      if (e.carry) e.carry = e.carry > 0 ? Math.max(0, e.carry - dt / CARRY_TIME) : Math.min(0, e.carry + dt / CARRY_TIME);
      if (e.kind === 'P' && e.digT > 0) { e.digT -= dt; if (e.digT > 0) return; dt = -e.digT; e.digT = 0; }
      let budget = dt, loops = 0;
      while (budget > 0 && loops < 3 && this.state === 'play' && e.state !== 'dead' && e.state !== 'trapped') {
        loops++;
        if (!e.moving) {
          if (e.kind === 'P') this.decidePlayer(e); else this.decideGuard(e);
          if (!e.moving) break;
        }
        const sp = this.speedOf(e);
        const need = (1 - e.p) / sp;
        if (budget >= need) {
          budget -= need;
          e.anim += (1 - e.p) * 0.5;
          e.x = e.tx; e.y = e.ty; e.p = 0; e.moving = false;
          if (e.kind === 'P') this.arrivePlayer(e); else this.arriveGuard(e);
        } else {
          e.p += budget * sp;
          e.anim += budget * sp * 0.5;
          budget = 0;
        }
      }
    }
    die(cause) {
      if (this.state !== 'play') return;
      this.state = 'dead';
      this.deadCause = cause;
    }
    decidePlayer(e) {
      const x = e.x, y = e.y;
      const onLad = this.ladder(x, y), onRope = this.rope(x, y);
      const sup = this.below(x, y, e);
      const hang = onLad || onRope;
      if (!hang && !sup) { if (this.open(x, y + 1, 0)) this.startMove(e, 0, 1, true); return; }
      if (!hang && sup === 'L') { this.die('掉進岩漿了'); return; }
      if (!hang && sup === '~') this.crumble(x, y + 1);
      const dir = this.curDir();
      if (this.digReq) {
        const r = this.digReq; this.digReq = null;
        if (this.time - r.t < 0.35 && this.tryDig(x, y, r.dir)) { e.digT = DIG_TIME; e.face = r.dir; e.slide = 0; return; }
      }
      if (!hang && sup === 'I' && e.slide) {
        if ((dir === 'left' && e.slide > 0) || (dir === 'right' && e.slide < 0)) { e.slide = 0; return; }
        if (this.open(x + e.slide, y, e.slide)) { this.startMove(e, e.slide, 0); return; }
        e.slide = 0;
      } else if (hang || sup !== 'I') e.slide = 0;
      if (!dir) return;
      if (dir === 'up') {
        if (this.goldLeft === 0 && this.revealed && y === 0) { this.win(); return; }
        if (onLad && this.open(x, y - 1, 0)) this.startMove(e, 0, -1);
      } else if (dir === 'down') {
        if (this.open(x, y + 1, 0) && (onLad || onRope || this.ladder(x, y + 1))) {
          this.startMove(e, 0, 1, !onLad && !this.ladder(x, y + 1));
        }
      } else {
        const dx = dir === 'left' ? -1 : 1;
        e.face = dx;
        if (this.open(x + dx, y, dx)) {
          this.startMove(e, dx, 0);
          if (!hang && sup === 'I') e.slide = dx;
        }
      }
    }
    arrivePlayer(e) {
      const x = e.x, y = e.y;
      if (this.gold[y][x]) {
        this.gold[y][x] = false;
        this.goldLeft--;
        if (this.goldLeft === 0 && !this.revealed) { this.revealed = true; this.flash = 1.2; }
      }
      const c = this.base[y][x];
      if (this.tele[c]) {
        const key = this.k(x, y);
        if (e.tpLock !== key) {
          const other = this.tele[c].find(p => p.x !== x || p.y !== y);
          if (other && !this.solid(other.x, other.y) && !this.bridgeAt(other.x, other.y)) {
            e.x = e.tx = other.x; e.y = e.ty = other.y;
            e.tpLock = this.k(other.x, other.y);
            e.slide = 0;
            this.arrivePlayer(e);
            return;
          }
        }
      } else e.tpLock = null;
      if (this.goldLeft === 0 && this.revealed && y === 0 && this.curDir() === 'up' && this.ladder(x, y)) this.win();
    }
    win() {
      if (this.state !== 'play') return;
      this.state = 'win';
    }
    tryDig(x, y, dx) {
      const tx = x + dx, ty = y + 1;
      if (!this.inb(tx, ty)) return false;
      if (this.base[ty][tx] !== '#' || this.holes.has(this.k(tx, ty))) return false;
      if (this.solid(tx, y) || this.ladder(tx, y) || this.rope(tx, y) || this.bridgeAt(tx, y)) return false;
      for (const g of this.guards) {
        if (g.state === 'dead') continue;
        if ((g.x === tx && g.y === y) || (g.moving && g.tx === tx && g.ty === y)) return false;
      }
      this.holes.set(this.k(tx, ty), { x: tx, y: ty, phase: 'dig', t: 0 });
      return true;
    }
    updateHoles(dt) {
      for (const [key, h] of this.holes) {
        h.t += dt;
        if (h.phase === 'dig' && h.t >= DIG_TIME) { h.phase = 'open'; h.t = 0; }
        else if (h.phase === 'open' && h.t >= this.holeTime) { h.phase = 'fill'; h.t = 0; }
        else if (h.phase === 'fill' && h.t >= FILL_TIME) {
          this.holes.delete(key);
          const p = this.player, pp = this.pos(p);
          if (Math.round(pp.x) === h.x && Math.round(pp.y) === h.y) { this.die('被補回的磚塊埋住了'); return; }
          for (const g of this.guards) {
            if (g.state === 'dead') continue;
            const gp = this.pos(g);
            if (Math.round(gp.x) === h.x && Math.round(gp.y) === h.y) this.killGuard(g);
          }
        }
      }
    }
    crumble(x, y) {
      const key = this.k(x, y);
      if (!this.crumbles.has(key)) this.crumbles.set(key, { x: x, y: y, t: 0 });
    }
    updateCrumbles(dt) {
      for (const [key, c] of this.crumbles) {
        c.t += dt;
        if (c.t >= CRUMBLE_TIME) { this.crumbles.delete(key); this.base[c.y][c.x] = '.'; }
      }
    }
    canBridgeInto(x, y) {
      if (!this.inb(x, y)) return false;
      if (this.base[y][x] !== '.' || this.gold[y][x]) return false;
      if (this.bridgeAt(x, y)) return false;
      if (this.occupied(x, y, null)) return false;
      return true;
    }
    updateBridges(dt) {
      for (const b of this.bridges) {
        if (b.off) b.off = b.off > 0 ? Math.max(0, b.off - dt / CARRY_TIME) : Math.min(0, b.off + dt / CARRY_TIME);
        b.t += dt;
        if (b.t < BRIDGE_STEP) continue;
        b.t -= BRIDGE_STEP;
        let ahead = b.dir > 0 ? b.x0 + b.len : b.x0 - 1;
        if (!this.canBridgeInto(ahead, b.y)) {
          b.dir = -b.dir;
          ahead = b.dir > 0 ? b.x0 + b.len : b.x0 - 1;
          if (!this.canBridgeInto(ahead, b.y)) continue;
        }
        const riders = [];
        const all = [this.player].concat(this.guards);
        for (const e of all) {
          if (e.state === 'dead' || e.state === 'trapped') continue;
          if (e.y !== b.y - 1) continue;
          if (e.moving && e.ty !== e.y) continue;
          if (e.x < b.x0 || e.x >= b.x0 + b.len) continue;
          if (this.ladder(e.x, e.y) || this.rope(e.x, e.y)) continue;
          riders.push(e);
        }
        b.x0 += b.dir;
        b.off = -b.dir;
        const d = b.dir;
        for (const e of riders) {
          if (!e.moving) {
            if (this.open(e.x + d, e.y, 0) && !this.occupied(e.x + d, e.y, e)) { e.x += d; e.tx = e.x; e.ty = e.y; e.carry = -d; }
          } else if (this.open(e.x + d, e.y, 0) && this.open(e.tx + d, e.ty, 0)) {
            e.x += d; e.tx += d; e.carry = -d;
          }
        }
      }
    }
    /* 鬼 */
    stepGuard(g, dt) {
      if (g.state === 'dead') {
        g.timer -= dt;
        if (g.timer <= 0) this.respawn(g);
        return;
      }
      if (g.state === 'trapped') {
        g.timer -= dt;
        if (g.timer <= 0) {
          if (this.open(g.x, g.y - 1, 0) && !this.occupied(g.x, g.y - 1, g)) {
            g.state = 'climb';
            this.startMove(g, 0, -1);
          } else g.timer = 0.3;
        }
        return;
      }
      if (g.wait > 0) { g.wait -= dt; if (g.wait > 0) return; }
      this.stepEnt(g, dt);
    }
    decideGuard(g) {
      const x = g.x, y = g.y;
      if (g.state === 'climb') {
        g.state = 'free';
        const pd = this.player.x < x ? -1 : 1;
        for (const d of [pd, -pd]) {
          if (this.open(x + d, y, d) && !this.occupied(x + d, y, g)) { this.startMove(g, d, 0); return; }
        }
      }
      const onLad = this.ladder(x, y), onRope = this.rope(x, y);
      const sup = this.below(x, y, g);
      const hang = onLad || onRope;
      if (!hang && !sup) {
        if (this.open(x, y + 1, 0)) this.startMove(g, 0, 1, true);
        else g.wait = 0.2;
        return;
      }
      if (!hang && sup === 'L') { this.killGuard(g); return; }
      if (!hang && sup === '~') this.crumble(x, y + 1);
      if (g.kind === 'R' && !hang) {
        for (const d of [-1, 1]) {
          const h = this.hole(x + d, y + 1);
          if (h && h.phase === 'open' && !this.trappedAt(x + d, y + 1)) { h.phase = 'fill'; h.t = 0; }
        }
      }
      if (g.gold && g.steps >= g.dropAt && !hang && sup && sup !== 'G' && this.base[y][x] === '.' && !this.gold[y][x]) {
        this.gold[y][x] = true; g.gold = false;
      }
      const step = this.aiStep(g);
      if (step) { g.steps++; this.startMove(g, step.dx, step.dy, step.dy > 0 && !this.ladder(x, y + 1) && !hang); }
      else g.wait = 0.25;
    }
    arriveGuard(g) {
      const x = g.x, y = g.y;
      const h = this.hole(x, y);
      if (h && (h.phase === 'open' || h.phase === 'fill') && this.base[y][x] === '#') {
        g.state = 'trapped';
        g.timer = GUARD[g.kind].trap;
        g.moving = false;
        if (g.gold) {
          if (this.inb(x, y - 1) && this.base[y - 1][x] === '.' && !this.gold[y - 1][x]) this.gold[y - 1][x] = true;
          else this.goldLeftFix(g);
          g.gold = false;
        }
        return;
      }
      if (this.gold[y][x] && !g.gold && Math.random() < 0.35) {
        this.gold[y][x] = false; g.gold = true; g.steps = 0; g.dropAt = 8 + Math.floor(Math.random() * 16);
      }
    }
    goldLeftFix(g) {
      /* 金塊無處可放時，放回該鬼的出生點附近 */
      for (let r = 0; r < this.h; r++) {
        const yy = (g.sy - r + this.h) % this.h;
        if (this.base[yy][g.sx] === '.' && !this.gold[yy][g.sx]) { this.gold[yy][g.sx] = true; return; }
      }
    }
    killGuard(g) {
      if (g.gold) { this.goldLeftFix(g); g.gold = false; }
      g.state = 'dead';
      g.moving = false;
      g.timer = 1.6;
    }
    respawn(g) {
      const cand = [];
      for (let y = 0; y < this.h && !cand.length; y++) {
        for (let x = 0; x < this.w; x++) {
          if (this.open(x, y, 0) && !this.occupied(x, y, g) && Math.abs(x - this.player.x) + Math.abs(y - this.player.y) > 3) cand.push({ x: x, y: y });
        }
      }
      if (!cand.length) { g.timer = 0.5; return; }
      const c = cand[Math.floor(Math.random() * cand.length)];
      g.x = g.tx = c.x; g.y = g.ty = c.y; g.p = 0; g.moving = false; g.state = 'free'; g.wait = 0.3; g.carry = 0;
    }
    neighbors(x, y, out) {
      out.length = 0;
      const onLad = this.ladder(x, y), onRope = this.rope(x, y);
      const sup = this.below(x, y, null);
      if (!onLad && !onRope && !sup) {
        if (this.open(x, y + 1, 0)) out.push(x, y + 1);
        return;
      }
      const push = (nx, ny, dx) => {
        if (!this.open(nx, ny, dx)) return;
        if (!this.ladder(nx, ny) && !this.rope(nx, ny) && this.below(nx, ny, null) === 'L') return;
        out.push(nx, ny);
      };
      push(x - 1, y, -1);
      push(x + 1, y, 1);
      if (onLad) push(x, y - 1, 0);
      if (onLad || onRope || this.ladder(x, y + 1)) push(x, y + 1, 0);
    }
    aiStep(g) {
      const p = this.player;
      const tx = p.moving && p.p > 0.5 ? p.tx : p.x;
      const ty = p.moving && p.p > 0.5 ? p.ty : p.y;
      const W = this.w, N = W * this.h;
      const nb = [];
      if (g.kind === 'E' && Math.random() < 0.06) {
        this.neighbors(g.x, g.y, nb);
        const opts = [];
        for (let i = 0; i < nb.length; i += 2) if (!this.occupied(nb[i], nb[i + 1], g)) opts.push(i);
        if (opts.length) { const i = opts[Math.floor(Math.random() * opts.length)]; return { dx: nb[i] - g.x, dy: nb[i + 1] - g.y }; }
      }
      const prev = new Int32Array(N).fill(-2);
      const depth = new Int32Array(N);
      const s = g.y * W + g.x;
      prev[s] = -1;
      const q = [s];
      let best = s, bestScore = Math.abs(g.x - tx) + Math.abs(g.y - ty) * 1.5, bestDepth = 0;
      for (let qi = 0; qi < q.length; qi++) {
        const cur = q[qi], cx = cur % W, cy = (cur - cx) / W;
        if (cx === tx && cy === ty) { best = cur; break; }
        this.neighbors(cx, cy, nb);
        for (let i = 0; i < nb.length; i += 2) {
          const nx = nb[i], ny = nb[i + 1], ni = ny * W + nx;
          if (prev[ni] !== -2) continue;
          if (cur === s && this.occupied(nx, ny, g)) continue;
          prev[ni] = cur;
          depth[ni] = depth[cur] + 1;
          q.push(ni);
          const sc = Math.abs(nx - tx) + Math.abs(ny - ty) * 1.5;
          if (sc < bestScore || (sc === bestScore && depth[ni] < bestDepth)) { bestScore = sc; best = ni; bestDepth = depth[ni]; }
        }
      }
      if (best === s) return null;
      let n = best;
      while (prev[n] !== s) n = prev[n];
      const nx = n % W, ny = (n - nx) / W;
      return { dx: nx - g.x, dy: ny - g.y };
    }
    collide() {
      const pp = this.pos(this.player);
      for (const g of this.guards) {
        if (g.state === 'dead') continue;
        const gp = this.pos(g);
        if (Math.abs(gp.x - pp.x) < 0.7 && Math.abs(gp.y - pp.y) < 0.7) { this.die('被鬼抓到了'); return; }
      }
    }
    /* 靜態可達性：給編輯器檢查用，假設逃生梯已出現 */
    reachable() {
      const saveRev = this.revealed;
      this.revealed = true;
      const W = this.w, N = W * this.h, seen = new Uint8Array(N), nb = [];
      const q = [this.player.y * W + this.player.x];
      seen[q[0]] = 1;
      for (let qi = 0; qi < q.length; qi++) {
        const cur = q[qi], cx = cur % W, cy = (cur - cx) / W;
        this.neighbors(cx, cy, nb);
        const c = this.base[cy][cx];
        if (this.tele[c]) {
          const o = this.tele[c].find(t => t.x !== cx || t.y !== cy);
          if (o) nb.push(o.x, o.y);
        }
        for (let i = 0; i < nb.length; i += 2) {
          const ni = nb[i + 1] * W + nb[i];
          if (!seen[ni]) { seen[ni] = 1; q.push(ni); }
        }
      }
      this.revealed = saveRev;
      return seen;
    }

    render(ctx, s, t) {
      ctx.fillStyle = COL.bg;
      ctx.fillRect(0, 0, this.w * s, this.h * s);
      for (let y = 0; y < this.h; y++) {
        for (let x = 0; x < this.w; x++) {
          const c = this.base[y][x];
          if (c !== '.') {
            drawTile(ctx, c, x * s, y * s, s, t, 'play', {
              hole: c === '#' ? this.hole(x, y) : null,
              crumble: c === '~' ? this.crumbles.get(this.k(x, y)) : null,
              revealed: this.revealed
            });
          }
          if (this.gold[y][x]) drawGold(ctx, x * s, y * s, s, t);
        }
      }
      if (this.flash > 0) {
        ctx.strokeStyle = COL.key;
        ctx.lineWidth = 3;
        for (let y = 0; y < this.h; y++) for (let x = 0; x < this.w; x++) {
          if (this.base[y][x] === 'S' && Math.floor(this.flash * 8) % 2 === 0) ctx.strokeRect(x * s + 2, y * s + 2, s - 3, s - 3);
        }
      }
      for (const b of this.bridges) for (let i = 0; i < b.len; i++) drawBridge(ctx, (b.x0 + i + b.off) * s, b.y * s, s);
      for (const g of this.guards) {
        if (g.state === 'dead') continue;
        const p = this.pos(g);
        drawGhost(ctx, p.x * s, p.y * s, s, g.kind, g.face, t + g.sx, g.state === 'trapped', g.gold);
      }
      const e = this.player, p = this.pos(e);
      let pose = 'stand';
      if (e.digT > 0) pose = 'dig';
      else if (e.fall) pose = 'fall';
      else if (this.ladder(e.x, e.y) || (e.moving && e.ty !== e.y)) pose = 'climb';
      else if (this.rope(e.x, e.y) || (e.moving && this.rope(e.tx, e.ty))) pose = 'hang';
      else if (e.moving) pose = 'run';
      drawRunner(ctx, p.x * s, p.y * s, s, this.state === 'dead' ? COL.red : COL.key, e.face, e.anim, pose);
    }
  }

  /* ══════════════ 元件 ══════════════ */
  const KEYMAP = {
    ArrowLeft: 'left', ArrowRight: 'right', ArrowUp: 'up', ArrowDown: 'down',
    a: 'left', d: 'right', w: 'up', s: 'down', A: 'left', D: 'right', W: 'up', S: 'down',
    z: 'digL', Z: 'digL', x: 'digR', X: 'digR', q: 'digL', Q: 'digL', e: 'digR', E: 'digR'
  };
  let activePlayer = null;

  class LodeMaker extends HTMLElement {
    connectedCallback() {
      if (this._ready) return;
      this._ready = true;
      injectCss();
      this.gw = clamp(parseInt(this.getAttribute('grid-w'), 10) || 28, 8, 80);
      this.gh = clamp(parseInt(this.getAttribute('grid-h'), 10) || 16, 6, 60);
      this.tileMax = clamp(parseInt(this.getAttribute('tile-max'), 10) || 36, 12, 96);
      this.saveKey = this.getAttribute('save-key') || 'lode-maker-levels';
      this.sel = '#';
      this.tool = 'pen';
      this.undo = []; this.redo = [];
      this.hover = null;
      this.drag = null;
      this.playing = false;
      this.game = null;
      this.loadData();
      this.build();
      this.selectLevel(this.data.current);
      this._onKey = (ev) => this.onKey(ev, true);
      this._onKeyUp = (ev) => this.onKey(ev, false);
      window.addEventListener('keydown', this._onKey);
      window.addEventListener('keyup', this._onKeyUp);
      this._ro = new ResizeObserver(() => this.fit());
      this._ro.observe(this.stageEl);
    }
    disconnectedCallback() {
      window.removeEventListener('keydown', this._onKey);
      window.removeEventListener('keyup', this._onKeyUp);
      if (this._ro) this._ro.disconnect();
      cancelAnimationFrame(this._raf);
      if (activePlayer === this) activePlayer = null;
      this._ready = false;
      this.innerHTML = '';
    }

    /* 資料 */
    loadData() {
      const d = store(this.saveKey);
      if (d && Array.isArray(d.levels) && d.levels.length) {
        this.data = { levels: d.levels.map(l => normLevel(l, this.gw, this.gh)), current: d.current };
      } else {
        this.data = { levels: DEFAULT_LEVELS.map(l => normLevel(l, this.gw, this.gh)), current: null };
      }
      if (!this.data.levels.some(l => l.id === this.data.current)) this.data.current = this.data.levels[0].id;
    }
    save() {
      clearTimeout(this._saveT);
      this._saveT = setTimeout(() => store(this.saveKey, this.data), 250);
    }
    get lv() { return this.data.levels.find(l => l.id === this.data.current); }

    /* 版面 */
    build() {
      this.innerHTML = '';
      const sh = document.createElement('div');
      sh.className = 'lm-shell';
      sh.innerHTML = `
<div class="lm-top">
  <div class="lm-title">淘金者關卡編輯器</div>
  <button class="lm-btn lm-go" data-act="play">試玩</button>
  <button class="lm-btn lm-play-only" data-act="restart">重來</button>
  <button class="lm-btn lm-play-only" data-act="stop">回編輯器</button>
  <span class="lm-sep lm-edit-only"></span>
  <button class="lm-btn lm-edit-only" data-act="undo">復原</button>
  <button class="lm-btn lm-edit-only" data-act="redo">重做</button>
  <button class="lm-btn lm-edit-only lm-on" data-act="pen">畫筆</button>
  <button class="lm-btn lm-edit-only" data-act="rect">方框填滿</button>
  <button class="lm-btn lm-edit-only lm-warn" data-act="clear">清空</button>
  <span class="lm-sep lm-edit-only"></span>
  <button class="lm-btn lm-edit-only" data-act="exportOne">匯出此關</button>
  <button class="lm-btn lm-edit-only" data-act="exportAll">匯出全部</button>
  <button class="lm-btn lm-edit-only" data-act="import">匯入</button>
  <input type="file" accept=".json,application/json">
</div>
<div class="lm-body">
  <aside class="lm-tools"></aside>
  <div class="lm-stage">
    <div class="lm-hud"></div>
    <div class="lm-canvas-wrap"><canvas class="lm-canvas" tabindex="0"></canvas><div class="lm-over" hidden></div></div>
    <p class="lm-tipline lm-edit-only"></p>
    <div class="lm-msgs"></div>
  </div>
  <aside class="lm-side">
    <div class="lm-card lm-edit-only">
      <h5>關卡清單</h5>
      <div class="lm-levels"></div>
      <div class="lm-row">
        <button class="lm-btn lm-sm" data-act="newLv">新增</button>
        <button class="lm-btn lm-sm" data-act="dupLv">複製</button>
        <button class="lm-btn lm-sm" data-act="upLv">上移</button>
        <button class="lm-btn lm-sm lm-warn" data-act="delLv">刪除</button>
      </div>
    </div>
    <div class="lm-card lm-edit-only">
      <h5>關卡設定</h5>
      <label class="lm-field"><span>名稱</span><input data-set="name" maxlength="30"></label>
      <label class="lm-field"><span>寬度</span><select data-set="w"></select></label>
      <label class="lm-field"><span>高度</span><select data-set="h"></select></label>
      <label class="lm-field"><span>洞口維持</span><select data-set="holeTime"></select></label>
      <label class="lm-field"><span>鬼的速度</span><select data-set="guardSpeed"></select></label>
    </div>
    <div class="lm-card lm-edit-only">
      <h5>檢查結果</h5>
      <ul class="lm-checks"></ul>
    </div>
    <div class="lm-card">
      <h5>操作方式</h5>
      <ul class="lm-keys">
        <li class="lm-edit-only">左鍵畫，右鍵擦，可以拖曳連續畫</li>
        <li class="lm-edit-only"><kbd>Ctrl</kbd>+<kbd>Z</kbd> 復原，<kbd>Ctrl</kbd>+<kbd>Y</kbd> 重做</li>
        <li class="lm-edit-only"><kbd>Enter</kbd> 開始試玩</li>
        <li><kbd>←</kbd><kbd>→</kbd><kbd>↑</kbd><kbd>↓</kbd> 或 <kbd>W</kbd><kbd>A</kbd><kbd>S</kbd><kbd>D</kbd> 移動</li>
        <li><kbd>Z</kbd> 或 <kbd>Q</kbd> 往左下挖洞</li>
        <li><kbd>X</kbd> 或 <kbd>E</kbd> 往右下挖洞</li>
        <li class="lm-play-only"><kbd>R</kbd> 重來，<kbd>空白鍵</kbd> 暫停，<kbd>Esc</kbd> 回編輯器</li>
        <li class="lm-play-only">金塊撿完後，爬到最上排再按上就過關</li>
      </ul>
    </div>
  </aside>
</div>`;
      this.appendChild(sh);
      this.shell = sh;
      this.toolsEl = sh.querySelector('.lm-tools');
      this.stageEl = sh.querySelector('.lm-stage');
      this.hudEl = sh.querySelector('.lm-hud');
      this.canvas = sh.querySelector('canvas.lm-canvas');
      this.ctx = this.canvas.getContext('2d');
      this.overEl = sh.querySelector('.lm-over');
      this.tipEl = sh.querySelector('.lm-tipline');
      this.msgsEl = sh.querySelector('.lm-msgs');
      this.levelsEl = sh.querySelector('.lm-levels');
      this.checksEl = sh.querySelector('.lm-checks');
      this.fileEl = sh.querySelector('input[type=file]');
      this.buildPalette();
      this.buildSettings();
      sh.addEventListener('click', (ev) => {
        const b = ev.target.closest('[data-act]');
        if (b && sh.contains(b)) this.act(b.getAttribute('data-act'), b);
      });
      this.fileEl.addEventListener('change', () => this.importFile());
      const cv = this.canvas;
      cv.addEventListener('contextmenu', (ev) => ev.preventDefault());
      cv.addEventListener('pointerdown', (ev) => this.onDown(ev));
      cv.addEventListener('pointermove', (ev) => this.onMove(ev));
      cv.addEventListener('pointerup', (ev) => this.onUp(ev));
      cv.addEventListener('pointercancel', (ev) => this.onUp(ev));
      cv.addEventListener('pointerleave', () => { if (!this.drag) { this.hover = null; this.draw(); } });
    }
    buildPalette() {
      const dpr = window.devicePixelRatio || 1;
      for (const g of GROUPS) {
        const box = document.createElement('div');
        box.className = 'lm-group';
        box.innerHTML = '<h5>' + g.name + '</h5><div class="lm-pal"></div>';
        const pal = box.querySelector('.lm-pal');
        for (const ch of Object.keys(TILES)) {
          if (TILES[ch].group !== g.id) continue;
          const b = document.createElement('button');
          b.type = 'button';
          b.className = 'lm-tile' + (ch === this.sel ? ' lm-sel' : '');
          b.setAttribute('data-tile', ch);
          b.title = TILES[ch].tip || TILES[ch].name;
          const c = document.createElement('canvas');
          c.width = c.height = Math.round(26 * dpr);
          const cx = c.getContext('2d');
          cx.scale(dpr, dpr);
          cx.fillStyle = COL.bg;
          cx.fillRect(0, 0, 26, 26);
          drawTile(cx, ch, 1, 1, 24, 0, 'icon', {});
          b.appendChild(c);
          const sp = document.createElement('span');
          sp.textContent = TILES[ch].name;
          b.appendChild(sp);
          b.addEventListener('click', () => this.pick(ch));
          pal.appendChild(b);
        }
        this.toolsEl.appendChild(box);
      }
    }
    pick(ch) {
      this.sel = ch;
      this.toolsEl.querySelectorAll('.lm-tile').forEach(b => b.classList.toggle('lm-sel', b.getAttribute('data-tile') === ch));
      this.showTip(ch);
    }
    showTip(ch) {
      const t = TILES[ch];
      this.tipEl.innerHTML = '目前圖塊：<b>' + t.name + '</b>　' + (t.tip || '');
    }
    buildSettings() {
      const fill = (sel, arr, fmt) => {
        const el = this.shell.querySelector('[data-set="' + sel + '"]');
        el.innerHTML = arr.map(v => '<option value="' + v + '">' + fmt(v) + '</option>').join('');
        return el;
      };
      fill('w', SIZE_W, v => v + ' 格');
      fill('h', SIZE_H, v => v + ' 格');
      fill('holeTime', HOLE_TIMES, v => v + ' 秒');
      fill('guardSpeed', GUARD_SPEEDS, v => ({ 0.7: '很慢', 0.85: '慢', 1: '標準', 1.2: '快', 1.5: '很快' })[v]);
      this.shell.querySelectorAll('[data-set]').forEach(el => {
        el.addEventListener(el.tagName === 'INPUT' ? 'input' : 'change', () => this.setField(el.getAttribute('data-set'), el.value));
      });
    }
    setField(f, v) {
      const L = this.lv;
      if (f === 'name') { L.name = v.trim() || '未命名關卡'; this.renderList(); }
      else if (f === 'holeTime' || f === 'guardSpeed') L[f] = +v;
      else if (f === 'w' || f === 'h') {
        this.pushUndo();
        const W = f === 'w' ? +v : L.w, Hh = f === 'h' ? +v : L.h;
        const rows = [];
        for (let y = 0; y < Hh; y++) {
          let line = '';
          for (let x = 0; x < W; x++) line += (L.rows[y] && L.rows[y][x]) || (y === Hh - 1 ? '=' : '.');
          rows.push(line);
        }
        L.w = W; L.h = Hh; L.rows = rows;
        this.fit();
        this.check();
      }
      this.save();
    }
    syncSettings() {
      const L = this.lv;
      this.shell.querySelectorAll('[data-set]').forEach(el => {
        const f = el.getAttribute('data-set');
        if (f === 'w' || f === 'h') {
          const v = String(L[f]);
          if (![].some.call(el.options, o => o.value === v)) {
            const o = document.createElement('option'); o.value = v; o.textContent = v + ' 格'; el.appendChild(o);
          }
        }
        el.value = String(L[f]);
      });
    }
    renderList() {
      this.levelsEl.innerHTML = '';
      this.data.levels.forEach((l, i) => {
        const b = document.createElement('button');
        b.type = 'button';
        b.className = 'lm-lv' + (l.id === this.data.current ? ' lm-sel' : '');
        b.textContent = (i + 1) + '. ' + l.name;
        b.addEventListener('click', () => this.selectLevel(l.id));
        this.levelsEl.appendChild(b);
      });
    }
    selectLevel(id) {
      if (this.playing) this.stopPlay();
      this.data.current = id;
      this.undo = []; this.redo = [];
      this.delArm = false;
      this.renderList();
      this.syncSettings();
      this.fit();
      this.check();
      this.renderHud();
      this.save();
      this.showTip(this.sel);
    }

    /* 尺寸 */
    fit() {
      const L = this.playing && this.game ? this.game : this.lv;
      if (!L) return;
      const avail = Math.max(200, this.stageEl.clientWidth - 6);
      const s = clamp(Math.floor(avail / L.w), 10, this.tileMax);
      this.ts = s;
      const dpr = window.devicePixelRatio || 1;
      this.canvas.style.width = (s * L.w) + 'px';
      this.canvas.style.height = (s * L.h) + 'px';
      this.canvas.width = Math.round(s * L.w * dpr);
      this.canvas.height = Math.round(s * L.h * dpr);
      this.ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      this.draw();
    }

    /* 編輯 */
    cellOf(ev) {
      const r = this.canvas.getBoundingClientRect();
      const L = this.lv;
      const x = Math.floor((ev.clientX - r.left) / (r.width / L.w));
      const y = Math.floor((ev.clientY - r.top) / (r.height / L.h));
      if (x < 0 || y < 0 || x >= L.w || y >= L.h) return null;
      return { x: x, y: y };
    }
    onDown(ev) {
      if (this.playing) return;
      const c = this.cellOf(ev);
      if (!c) return;
      ev.preventDefault();
      this.canvas.setPointerCapture(ev.pointerId);
      const ch = ev.button === 2 ? '.' : this.sel;
      this.pushUndo();
      this.drag = { ch: ch, sx: c.x, sy: c.y, x: c.x, y: c.y, rect: this.tool === 'rect' };
      if (!this.drag.rect) this.paint(c.x, c.y, ch);
      this.draw();
    }
    onMove(ev) {
      if (this.playing) return;
      const c = this.cellOf(ev);
      this.hover = c;
      if (this.drag && c) {
        if (this.drag.rect) { this.drag.x = c.x; this.drag.y = c.y; }
        else if (c.x !== this.drag.x || c.y !== this.drag.y) {
          this.line(this.drag.x, this.drag.y, c.x, c.y, this.drag.ch);
          this.drag.x = c.x; this.drag.y = c.y;
        }
      }
      this.draw();
    }
    onUp() {
      if (!this.drag) return;
      const d = this.drag;
      this.drag = null;
      if (d.rect) {
        const x0 = Math.min(d.sx, d.x), x1 = Math.max(d.sx, d.x), y0 = Math.min(d.sy, d.y), y1 = Math.max(d.sy, d.y);
        for (let y = y0; y <= y1; y++) for (let x = x0; x <= x1; x++) this.paint(x, y, d.ch, true);
      }
      this.save();
      this.check();
      this.draw();
    }
    line(x0, y0, x1, y1, ch) {
      const n = Math.max(Math.abs(x1 - x0), Math.abs(y1 - y0));
      for (let i = 1; i <= n; i++) this.paint(Math.round(x0 + (x1 - x0) * i / n), Math.round(y0 + (y1 - y0) * i / n), ch);
    }
    setCh(x, y, ch) {
      const L = this.lv;
      const r = L.rows[y];
      L.rows[y] = r.slice(0, x) + ch + r.slice(x + 1);
    }
    paint(x, y, ch, bulk) {
      const L = this.lv;
      if (ch === 'P' && bulk) return;
      if (ch === 'P') {
        for (let yy = 0; yy < L.h; yy++) {
          const i = L.rows[yy].indexOf('P');
          if (i >= 0) this.setCh(i, yy, '.');
        }
      }
      if (TELE_COL[ch]) {
        const found = [];
        for (let yy = 0; yy < L.h; yy++) for (let xx = 0; xx < L.w; xx++) {
          if (L.rows[yy][xx] === ch && (xx !== x || yy !== y)) found.push({ x: xx, y: yy });
        }
        if (found.length >= 2) {
          this.setCh(found[0].x, found[0].y, '.');
          this.msg('傳送門每組只能放兩個，已移除最早放的那一個。', 'warning');
        }
      }
      this.setCh(x, y, ch);
    }
    pushUndo() {
      this.undo.push(JSON.stringify({ rows: this.lv.rows, w: this.lv.w, h: this.lv.h }));
      if (this.undo.length > 120) this.undo.shift();
      this.redo = [];
    }
    doUndo(from, to) {
      if (!from.length) return;
      const L = this.lv;
      to.push(JSON.stringify({ rows: L.rows, w: L.w, h: L.h }));
      const s = JSON.parse(from.pop());
      L.rows = s.rows; L.w = s.w; L.h = s.h;
      this.syncSettings();
      this.fit();
      this.check();
      this.save();
    }

    /* 檢查 */
    check() {
      const L = this.lv;
      const out = [];
      let P = 0, gold = 0, S = 0, guards = 0;
      const tele = { a: 0, b: 0, c: 0 };
      for (const r of L.rows) for (const c of r) {
        if (c === 'P') P++;
        else if (c === '$') gold++;
        else if (c === 'S') S++;
        else if (GUARD[c]) guards++;
        if (tele[c] !== undefined) tele[c]++;
      }
      this.canPlay = P === 1;
      if (!P) out.push(['e', '還沒放主角起點，放好才能試玩。']);
      else out.push(['o', '主角起點已設定。']);
      out.push([gold ? 'o' : 'i', gold ? '金塊 ' + gold + ' 塊，敵人 ' + guards + ' 隻。' : '沒有金塊，試玩時逃生梯會直接出現。']);
      for (const k in tele) if (tele[k] === 1) out.push(['w', TILES[k].name + '只有一個，要兩個才會傳送。']);
      if (P) {
        const g = new Game(L);
        const seen = g.reachable();
        let miss = 0, top = false;
        for (let y = 0; y < L.h; y++) for (let x = 0; x < L.w; x++) {
          if (!seen[y * L.w + x]) continue;
          if (y === 0) top = true;
        }
        for (let y = 0; y < L.h; y++) for (let x = 0; x < L.w; x++) if (g.gold[y][x] && !seen[y * L.w + x]) miss++;
        if (miss) out.push(['i', '有 ' + miss + ' 塊金塊不挖洞走不到，請確認能挖洞抵達。']);
        if (!top) out.push(['w', '不挖洞時到不了最上排，可能無法過關。']);
        else if (!S) out.push(['o', '可以走到最上排。']);
        else out.push(['o', '逃生梯共 ' + S + ' 格，可以走到最上排。']);
      }
      this.checksEl.innerHTML = out.map(o => '<li class="lm-' + o[0] + '">' + o[1] + '</li>').join('');
      const pb = this.shell.querySelector('[data-act="play"]');
      pb.disabled = !this.canPlay;
    }

    /* 按鈕 */
    act(a, btn) {
      const L = this.lv;
      if (a !== 'delLv') this.disarm();
      switch (a) {
        case 'play': this.startPlay(); break;
        case 'restart': if (this.playing) this.startPlay(); break;
        case 'stop': this.stopPlay(); break;
        case 'undo': this.doUndo(this.undo, this.redo); break;
        case 'redo': this.doUndo(this.redo, this.undo); break;
        case 'pen': case 'rect':
          this.tool = a;
          this.shell.querySelector('[data-act="pen"]').classList.toggle('lm-on', a === 'pen');
          this.shell.querySelector('[data-act="rect"]').classList.toggle('lm-on', a === 'rect');
          break;
        case 'clear':
          this.pushUndo();
          L.rows = blankRows(L.w, L.h);
          this.save(); this.check(); this.draw();
          this.msg('已清空，可以按復原找回。', 'info');
          break;
        case 'exportOne':
          download(safeName(L.name) + '.json', JSON.stringify({ format: 'lode-maker', levels: [this.pack(L)] }, null, 1));
          break;
        case 'exportAll':
          download('lode-levels.json', JSON.stringify({ format: 'lode-maker', levels: this.data.levels.map(l => this.pack(l)) }, null, 1));
          break;
        case 'import': this.fileEl.value = ''; this.fileEl.click(); break;
        case 'newLv': {
          const n = normLevel({ name: '新關卡 ' + (this.data.levels.length + 1), rows: blankRows(this.gw, this.gh) }, this.gw, this.gh);
          this.data.levels.push(n);
          this.selectLevel(n.id);
          break;
        }
        case 'dupLv': {
          const n = normLevel(Object.assign({}, this.pack(L), { id: null, name: L.name + ' 複本' }), this.gw, this.gh);
          const i = this.data.levels.indexOf(L);
          this.data.levels.splice(i + 1, 0, n);
          this.selectLevel(n.id);
          break;
        }
        case 'upLv': {
          const i = this.data.levels.indexOf(L);
          if (i > 0) { this.data.levels.splice(i, 1); this.data.levels.splice(i - 1, 0, L); this.renderList(); this.save(); }
          break;
        }
        case 'delLv':
          if (this.data.levels.length <= 1) { this.msg('至少要保留一個關卡。', 'warning'); break; }
          if (!this.delArm) {
            this.delArm = true;
            btn.textContent = '再按一次刪除';
            clearTimeout(this._delT);
            this._delT = setTimeout(() => this.disarm(), 2500);
            break;
          }
          {
            const i = this.data.levels.indexOf(L);
            this.data.levels.splice(i, 1);
            this.disarm();
            this.selectLevel(this.data.levels[Math.max(0, i - 1)].id);
            this.msg('已刪除「' + L.name + '」。', 'info');
          }
          break;
      }
    }
    disarm() {
      this.delArm = false;
      const b = this.shell && this.shell.querySelector('[data-act="delLv"]');
      if (b) b.textContent = '刪除';
    }
    pack(l) { return { name: l.name, w: l.w, h: l.h, holeTime: l.holeTime, guardSpeed: l.guardSpeed, rows: l.rows.slice() }; }
    importFile() {
      const f = this.fileEl.files && this.fileEl.files[0];
      if (!f) return;
      const rd = new FileReader();
      rd.onload = () => {
        let list = [];
        try {
          const j = JSON.parse(rd.result);
          list = Array.isArray(j) ? j : Array.isArray(j.levels) ? j.levels : j.rows ? [j] : [];
        } catch (e) { list = []; }
        if (!list.length) { this.msg('這個檔案裡找不到關卡。', 'danger'); return; }
        let last = null;
        for (const o of list) {
          const n = normLevel(Object.assign({}, o, { id: null }), this.gw, this.gh);
          this.data.levels.push(n);
          last = n;
        }
        this.selectLevel(last.id);
        this.msg('已匯入 ' + list.length + ' 個關卡。', 'success');
      };
      rd.readAsText(f);
    }
    msg(text, type) {
      const d = document.createElement('div');
      d.className = 'alert alert-' + (type || 'info');
      d.setAttribute('role', 'alert');
      d.textContent = text;
      this.msgsEl.appendChild(d);
      setTimeout(() => d.remove(), 3200);
    }

    /* 試玩 */
    startPlay() {
      if (!this.canPlay) { this.msg('請先放主角起點。', 'warning'); return; }
      if (activePlayer && activePlayer !== this) activePlayer.stopPlay();
      activePlayer = this;
      this.playing = true;
      this.paused = false;
      this.shell.classList.add('lm-playing');
      this.game = new Game(this.lv);
      this.overEl.hidden = true;
      this.fit();
      this.canvas.focus({ preventScroll: true });
      this.lastT = performance.now();
      cancelAnimationFrame(this._raf);
      const loop = (now) => {
        if (!this.playing) return;
        const dt = Math.min(0.05, (now - this.lastT) / 1000);
        this.lastT = now;
        if (!this.paused) {
          const before = this.game.state;
          this.game.update(dt);
          if (before === 'play' && this.game.state !== 'play') this.showEnd();
        }
        this.draw(now / 1000);
        this.renderHud();
        this._raf = requestAnimationFrame(loop);
      };
      this._raf = requestAnimationFrame(loop);
      this.renderHud();
    }
    stopPlay() {
      this.playing = false;
      cancelAnimationFrame(this._raf);
      if (activePlayer === this) activePlayer = null;
      this.shell.classList.remove('lm-playing');
      this.overEl.hidden = true;
      this.game = null;
      this.fit();
      this.renderHud();
    }
    showEnd() {
      const g = this.game;
      const o = this.overEl;
      if (g.state === 'win') {
        o.className = 'lm-over lm-good';
        o.innerHTML = '<h3>過關！</h3><p>用時 ' + g.time.toFixed(1) + ' 秒。</p><p><kbd>Enter</kbd> 再玩一次，<kbd>Esc</kbd> 回編輯器</p>';
      } else {
        o.className = 'lm-over lm-bad';
        o.innerHTML = '<h3>' + g.deadCause + '</h3><p><kbd>Enter</kbd> 或 <kbd>R</kbd> 重來，<kbd>Esc</kbd> 回編輯器</p>';
      }
      o.hidden = false;
    }
    renderHud() {
      if (this.playing && this.game) {
        const g = this.game;
        const t = Math.floor(g.time);
        const mm = String(Math.floor(t / 60)).padStart(2, '0'), ss = String(t % 60).padStart(2, '0');
        const html = '<span>關卡 <b>' + this.esc(this.lv.name) + '</b></span>' +
          '<span>金塊 <b>' + (g.goldTotal - g.goldLeft) + ' / ' + g.goldTotal + '</b></span>' +
          '<span>時間 <b>' + mm + ':' + ss + '</b></span>' +
          (g.revealed ? '<span><b>逃生梯出現了，爬到最上排！</b></span>' : '') +
          (this.paused ? '<span><b>暫停中</b></span>' : '') +
          '<span class="lm-hint">Z 左挖　X 右挖　Esc 回編輯器</span>';
        if (html !== this._hud) { this.hudEl.innerHTML = html; this._hud = html; }
      } else {
        const L = this.lv;
        const html = '<span>編輯中 <b>' + this.esc(L.name) + '</b></span><span>大小 <b>' + L.w + ' × ' + L.h + '</b></span>' +
          (this.hover ? '<span>位置 <b>' + this.hover.x + ', ' + this.hover.y + '</b></span>' : '') +
          '<span class="lm-hint">按 Enter 或「試玩」立刻測試</span>';
        if (html !== this._hud) { this.hudEl.innerHTML = html; this._hud = html; }
      }
    }
    esc(s) { return String(s).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c]); }
    onKey(ev, down) {
      const tag = (ev.target && ev.target.tagName) || '';
      if (tag === 'INPUT' || tag === 'SELECT' || tag === 'TEXTAREA') return;
      if (this.playing) {
        if (activePlayer !== this) return;
        const g = this.game;
        if (down && ev.key === 'Escape') { ev.preventDefault(); this.stopPlay(); return; }
        if (down && (ev.key === 'r' || ev.key === 'R')) { ev.preventDefault(); this.startPlay(); return; }
        if (down && ev.key === 'Enter' && g.state !== 'play') { ev.preventDefault(); this.startPlay(); return; }
        if (down && ev.key === ' ') { ev.preventDefault(); if (g.state === 'play') this.paused = !this.paused; return; }
        const k = KEYMAP[ev.key];
        if (!k) return;
        ev.preventDefault();
        if (down) { if (!ev.repeat) g.keyDown(k); } else g.keyUp(k);
        return;
      }
      if (!down || !this.isConnected) return;
      if (!this.contains(document.activeElement) && document.activeElement !== document.body) return;
      if (!this.matches(':hover') && !this.contains(document.activeElement)) return;
      if ((ev.ctrlKey || ev.metaKey) && (ev.key === 'z' || ev.key === 'Z')) { ev.preventDefault(); if (ev.shiftKey) this.doUndo(this.redo, this.undo); else this.doUndo(this.undo, this.redo); }
      else if ((ev.ctrlKey || ev.metaKey) && (ev.key === 'y' || ev.key === 'Y')) { ev.preventDefault(); this.doUndo(this.redo, this.undo); }
      else if (ev.key === 'Enter') { ev.preventDefault(); this.startPlay(); }
    }

    /* 繪製 */
    draw(t) {
      const ctx = this.ctx, s = this.ts;
      if (!ctx || !s) return;
      if (this.playing && this.game) { this.game.render(ctx, s, t || 0); return; }
      const L = this.lv;
      ctx.fillStyle = COL.bg;
      ctx.fillRect(0, 0, L.w * s, L.h * s);
      ctx.strokeStyle = COL.line;
      ctx.lineWidth = 1;
      ctx.beginPath();
      for (let x = 1; x < L.w; x++) { ctx.moveTo(x * s + 0.5, 0); ctx.lineTo(x * s + 0.5, L.h * s); }
      for (let y = 1; y < L.h; y++) { ctx.moveTo(0, y * s + 0.5); ctx.lineTo(L.w * s, y * s + 0.5); }
      ctx.stroke();
      for (let y = 0; y < L.h; y++) for (let x = 0; x < L.w; x++) {
        const c = L.rows[y][x];
        if (c !== '.') drawTile(ctx, c, x * s, y * s, s, 0, 'edit', {});
      }
      const d = this.drag;
      if (d && d.rect) {
        const x0 = Math.min(d.sx, d.x), x1 = Math.max(d.sx, d.x), y0 = Math.min(d.sy, d.y), y1 = Math.max(d.sy, d.y);
        ctx.strokeStyle = d.ch === '.' ? COL.red : COL.yellow;
        ctx.lineWidth = 2;
        ctx.setLineDash([6, 5]);
        ctx.strokeRect(x0 * s + 1, y0 * s + 1, (x1 - x0 + 1) * s - 2, (y1 - y0 + 1) * s - 2);
        ctx.setLineDash([]);
      } else if (this.hover) {
        ctx.strokeStyle = COL.yellow;
        ctx.lineWidth = 2;
        ctx.strokeRect(this.hover.x * s + 1, this.hover.y * s + 1, s - 2, s - 2);
      }
      this.renderHud();
    }
  }

  LodeMaker.Game = Game;
  customElements.define('lode-maker', LodeMaker);
  global.LodeMaker = LodeMaker;
})(window);
