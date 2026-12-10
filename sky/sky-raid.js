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

  if (customElements.get('sky-raid')) return;

  /* ── 色票 ── */
  const COL = {
    bg: '#0C0D0C', alt: '#2D2D2D', shell: '#C6C7BD', vanilla: '#DBEDD8', yellow: '#E3D322',
    pink: '#FF91D7', red: '#EF6661', green: '#71CD76', blue: '#5DBAE8', brave: '#4F8BFF',
    violet: '#B484E8', key: '#51DBCF', calm: '#A3C4BC', quiet: '#8EA4DE', sage: '#96AE76',
    playful: '#FFA987', urgent: '#FF2E63', energetic: '#B6FF00', dreamy: '#C394CD', salmon: '#FFC88A',
    deep: '#151615', dim: '#86877F'
  };

  /* ── 常數 ── */
  const W = 520, H = 780;
  const SCROLL = 70;
  const TERRAINS = { sea: '外海', isle: '群島', canyon: '峽谷', space: '太空' };
  const BOSSES = { ship: '巨型戰艦', carrier: '航空母艦', bomber: '巨型轟炸機', mother: '隕石母艦' };
  const LENS = [10, 15, 20, 25, 30, 35, 50, 60];
  const DENS = [[0.6, '稀少'], [0.8, '少'], [1, '標準'], [1.3, '多'], [1.6, '很多']];
  const DRAINS = [[0.3, '慢'], [0.5, '標準'], [0.8, '快']];
  const POWERS = [[0.7, '弱'], [1, '標準'], [1.3, '強']];
  const ISLE_OPT = [['few', '少'], ['normal', '標準'], ['many', '多']];
  const NARROW_OPT = [['wide', '寬'], ['mid', '中'], ['narrow', '窄']];
  const ROCK_SIZE = [['s', '小'], ['m', '中'], ['l', '大'], ['mix', '混合']];
  const ROCK_SPEED = [['slow', '慢'], ['mid', '中'], ['fast', '快']];
  const WEAPON_NAME = { N: '標準', S: '散彈', L: '雷射', A: '連射' };
  const HIT_R = 5, GRAZE_R = 26;
  const INV_TIME = 1.5;

  /* ── 內建關卡 ── */
  const DEFAULT_LEVELS = [
    {
      name: '第一關：外海突破', seed: 1987, boss: 'ship', power: 1, drain: 0.5,
      segs: [
        { terrain: 'sea', len: 20, dens: 0.8 },
        { terrain: 'isle', len: 25, dens: 1, isle: 'normal' },
        { terrain: 'sea', len: 15, dens: 1.3 }
      ]
    },
    {
      name: '第二關：群島航母', seed: 1943, boss: 'carrier', power: 1, drain: 0.5,
      segs: [
        { terrain: 'isle', len: 20, dens: 1, isle: 'many' },
        { terrain: 'sea', len: 15, dens: 1 },
        { terrain: 'isle', len: 20, dens: 1.3, isle: 'normal' }
      ]
    },
    {
      name: '第三關：峽谷追擊', seed: 2718, boss: 'bomber', power: 1, drain: 0.5,
      segs: [
        { terrain: 'sea', len: 15, dens: 1 },
        { terrain: 'canyon', len: 25, dens: 1, narrow: 'mid' },
        { terrain: 'canyon', len: 20, dens: 1.3, narrow: 'narrow' }
      ]
    },
    {
      name: '第四關：隕石星海', seed: 3141, boss: 'mother', power: 1, drain: 0.5,
      segs: [
        { terrain: 'space', len: 20, dens: 0.8, rock: 'm', speed: 'slow' },
        { terrain: 'space', len: 25, dens: 1, rock: 'mix', speed: 'mid' },
        { terrain: 'space', len: 15, dens: 1.3, rock: 's', speed: 'fast' }
      ]
    }
  ];

  /* ── CSS ── */
  const STYLE_ID = 'sky-raid-style';
  const CSS = `
sky-raid{display:block;color:#DBEDD8;font-family:"Segoe UI","Noto Sans TC","Microsoft JhengHei",system-ui,sans-serif;font-size:1rem}
sky-raid *{box-sizing:border-box}
sky-raid .sr-shell{background:#0C0D0C;border:2px solid #2D2D2D;border-radius:16px;padding:16px}
sky-raid .sr-top{display:flex;align-items:center;gap:10px;flex-wrap:wrap;margin:0 0 12px}
sky-raid .sr-title{font-size:1.25rem;font-weight:800;color:#E3D322;margin:0 12px 0 0;white-space:nowrap}
sky-raid .sr-sep{width:2px;height:28px;background:#2D2D2D;margin:0 2px}
sky-raid .sr-btn{font:inherit;font-size:.9375rem;font-weight:700;line-height:1.2;color:#DBEDD8;background:#2D2D2D;border:2px solid #2D2D2D;border-radius:10px;padding:7px 15px;cursor:pointer;white-space:nowrap}
sky-raid .sr-btn:hover{border-color:#51DBCF;color:#51DBCF}
sky-raid .sr-btn.sr-go{background:#71CD76;border-color:#71CD76;color:#0C0D0C}
sky-raid .sr-btn.sr-go:hover{background:#B6FF00;border-color:#B6FF00;color:#0C0D0C}
sky-raid .sr-btn.sr-warn{border-color:#EF6661;color:#EF6661}
sky-raid .sr-btn.sr-sm{font-size:.8125rem;padding:5px 11px;border-radius:8px}
sky-raid .sr-btn.sr-xs{font-size:.75rem;padding:3px 9px;border-radius:7px}
sky-raid .sr-body{display:flex;gap:16px;align-items:flex-start}
sky-raid .sr-route{flex:0 0 390px;display:flex;flex-direction:column;gap:10px}
sky-raid .sr-stage{flex:1 1 auto;min-width:0;display:flex;flex-direction:column;align-items:center;position:relative}
sky-raid .sr-side{flex:0 0 290px;display:flex;flex-direction:column;gap:12px}
sky-raid .sr-card{background:#151615;border:2px solid #2D2D2D;border-radius:12px;padding:12px 15px}
sky-raid .sr-card h5{font-size:.875rem;font-weight:800;color:#51DBCF;margin:0 0 8px}
sky-raid .sr-segs{display:flex;flex-direction:column;gap:8px;max-height:560px;overflow:auto;padding:0 2px 0 0}
sky-raid .sr-seg{background:#151615;border:2px solid #2D2D2D;border-radius:12px;padding:10px 12px;cursor:pointer}
sky-raid .sr-seg.sr-sel{border-color:#E3D322}
sky-raid .sr-seg-head{display:flex;align-items:center;gap:8px;margin:0 0 8px}
sky-raid .sr-seg-head b{font-size:.875rem;color:#E3D322;flex:0 0 auto}
sky-raid .sr-seg-head .sr-chip{font-size:.75rem;font-weight:800;color:#0C0D0C;border-radius:999px;padding:2px 10px}
sky-raid .sr-seg-head .sr-tools{margin-left:auto;display:flex;gap:5px}
sky-raid .sr-grid{display:grid;grid-template-columns:1fr 1fr;gap:6px 10px}
sky-raid .sr-field{display:flex;align-items:center;gap:6px;font-size:.8125rem;color:#C6C7BD;margin:0}
sky-raid .sr-field > span{flex:0 0 auto;min-width:36px}
sky-raid .sr-field input,sky-raid .sr-field select{flex:1 1 auto;min-width:0;font:inherit;font-size:.8125rem;color:#DBEDD8;background:#0C0D0C;border:2px solid #2D2D2D;border-radius:8px;padding:5px 6px}
sky-raid .sr-field input:focus,sky-raid .sr-field select:focus{outline:none;border-color:#51DBCF}
sky-raid .sr-wide .sr-field{margin:0 0 8px}
sky-raid .sr-wide .sr-field > span{min-width:72px}
sky-raid .sr-boss{border-color:#EF6661}
sky-raid .sr-boss.sr-sel{border-color:#E3D322}
sky-raid .sr-boss .sr-seg-head b{color:#EF6661}
sky-raid .sr-levels{display:flex;flex-direction:column;gap:5px;max-height:210px;overflow:auto;margin:0 0 8px}
sky-raid .sr-lv{font:inherit;font-size:.875rem;text-align:left;color:#DBEDD8;background:#0C0D0C;border:2px solid #2D2D2D;border-radius:8px;padding:6px 10px;cursor:pointer}
sky-raid .sr-lv:hover{border-color:#8EA4DE}
sky-raid .sr-lv.sr-sel{border-color:#E3D322;color:#E3D322}
sky-raid .sr-row{display:flex;gap:6px;flex-wrap:wrap;align-items:center}
sky-raid canvas.sr-canvas{display:block;border:2px solid #2D2D2D;border-radius:8px;background:#0C0D0C;outline:none}
sky-raid .sr-playing canvas.sr-canvas{border-color:#51DBCF}
sky-raid .sr-under{font-size:.8125rem;color:#86877F;margin:8px 0 0;text-align:center}
sky-raid .sr-keys{font-size:.8125rem;color:#C6C7BD;margin:0;padding:0;list-style:none}
sky-raid .sr-keys li{padding:2px 0}
sky-raid kbd{display:inline-block;background:#C6C7BD;color:#0C0D0C;font-size:.75rem;font-weight:800;border-radius:5px;padding:1px 6px;margin:0 2px;font-family:inherit}
sky-raid .sr-legend{display:grid;grid-template-columns:auto 1fr;gap:5px 10px;font-size:.8125rem;color:#C6C7BD;align-items:center}
sky-raid .sr-legend i{display:inline-block;width:22px;height:22px;border-radius:50%;font-style:normal;font-weight:800;font-size:.75rem;color:#0C0D0C;text-align:center;line-height:22px}
sky-raid .sr-msgs{position:absolute;right:12px;top:0;width:300px;z-index:5;display:flex;flex-direction:column;gap:8px;pointer-events:none}
sky-raid .sr-msgs .alert{margin:0;font-size:.875rem;padding:10px 15px;border-radius:10px;background:#2D2D2D;color:#DBEDD8;border:2px solid #51DBCF}
sky-raid .sr-msgs .alert-warning{border-color:#E3D322}
sky-raid .sr-msgs .alert-danger{border-color:#EF6661}
sky-raid .sr-msgs .alert-success{border-color:#71CD76}
sky-raid .sr-playing .sr-route,sky-raid .sr-playing .sr-edit-only{display:none}
sky-raid .sr-play-only{display:none}
sky-raid .sr-playing .sr-play-only{display:block}
sky-raid .sr-playing .sr-top .sr-play-only{display:inline-block}
sky-raid input[type=file]{display:none}
`;
  function injectCss() {
    if (document.getElementById(STYLE_ID)) return;
    const s = document.createElement('style');
    s.id = STYLE_ID;
    s.textContent = CSS;
    document.head.appendChild(s);
  }

  /* ── 小工具 ── */
  function mulberry(seed) {
    let a = seed >>> 0;
    return function () {
      a |= 0; a = a + 0x6D2B79F5 | 0;
      let t = Math.imul(a ^ a >>> 15, 1 | a);
      t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t;
      return ((t ^ t >>> 14) >>> 0) / 4294967296;
    };
  }
  function clamp(v, a, b) { return v < a ? a : v > b ? b : v; }
  function uid() { return 'K' + Date.now().toString(36) + Math.floor(Math.random() * 1e6).toString(36); }
  function pickW(r, list) {
    let sum = 0;
    for (const it of list) sum += it[1];
    let v = r() * sum;
    for (const it of list) { v -= it[1]; if (v <= 0) return it[0]; }
    return list[0][0];
  }
  function rr(r, a, b) { return a + (b - a) * r(); }
  function ri(r, a, b) { return Math.floor(a + (b - a + 1) * r()); }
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
  function inList(list, v, def) { return list.some(x => (Array.isArray(x) ? x[0] : x) === v) ? v : def; }
  function normSeg(s) {
    s = s || {};
    return {
      terrain: TERRAINS[s.terrain] ? s.terrain : 'sea',
      len: inList(LENS, +s.len, 20),
      dens: inList(DENS, +s.dens, 1),
      isle: inList(ISLE_OPT, s.isle, 'normal'),
      narrow: inList(NARROW_OPT, s.narrow, 'mid'),
      rock: inList(ROCK_SIZE, s.rock, 'mix'),
      speed: inList(ROCK_SPEED, s.speed, 'mid')
    };
  }
  function normLevel(o) {
    o = o || {};
    const segs = Array.isArray(o.segs) && o.segs.length ? o.segs.map(normSeg) : [normSeg({})];
    return {
      id: o.id || uid(),
      name: String(o.name || '未命名關卡').slice(0, 30),
      seed: (parseInt(o.seed, 10) >>> 0) % 1000000 || 1,
      boss: BOSSES[o.boss] ? o.boss : 'ship',
      power: inList(POWERS, +o.power, 1),
      drain: inList(DRAINS, +o.drain, 0.5),
      segs: segs.slice(0, 20)
    };
  }

  /* ══════════════ 繪圖 ══════════════ */
  function poly(ctx, pts, x, y, rot) {
    const c = Math.cos(rot || 0), s = Math.sin(rot || 0);
    ctx.beginPath();
    for (let i = 0; i < pts.length; i += 2) {
      const px = x + pts[i] * c - pts[i + 1] * s, py = y + pts[i] * s + pts[i + 1] * c;
      if (i === 0) ctx.moveTo(px, py); else ctx.lineTo(px, py);
    }
    ctx.closePath();
  }
  function drawPlayer(ctx, x, y, t, inv, shield, charging) {
    if (inv > 0 && Math.floor(t * 14) % 2 === 0) {
      ctx.strokeStyle = COL.key;
      ctx.lineWidth = 2;
      ctx.setLineDash([5, 6]);
      ctx.beginPath(); ctx.arc(x, y, 30, 0, Math.PI * 2); ctx.stroke();
      ctx.setLineDash([]);
      return;
    }
    ctx.fillStyle = COL.key;
    ctx.fillRect(x - 29, y - 3, 58, 9);
    ctx.fillRect(x - 15, y - 16, 7, 36);
    ctx.fillRect(x + 8, y - 16, 7, 36);
    ctx.fillRect(x - 16, y + 18, 32, 5);
    ctx.beginPath();
    ctx.ellipse(x, y - 3, 6, 15, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = COL.vanilla;
    ctx.beginPath(); ctx.ellipse(x, y - 8, 3, 6, 0, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = COL.yellow;
    const fl = 3 + Math.sin(t * 50) * 2;
    ctx.fillRect(x - 13, y + 20, 3, fl);
    ctx.fillRect(x + 10, y + 20, 3, fl);
    if (inv > 0) {
      ctx.strokeStyle = COL.key;
      ctx.lineWidth = 2;
      ctx.setLineDash([5, 6]);
      ctx.beginPath(); ctx.arc(x, y, 30, 0, Math.PI * 2); ctx.stroke();
      ctx.setLineDash([]);
    }
    if (shield > 0) {
      ctx.strokeStyle = COL.blue;
      ctx.lineWidth = 2 + shield;
      ctx.beginPath(); ctx.arc(x, y, 35, 0, Math.PI * 2); ctx.stroke();
    }
    if (charging) {
      ctx.fillStyle = COL.energetic;
      const r = 3 + charging * 0.08 + Math.sin(t * 30);
      ctx.beginPath(); ctx.arc(x, y - 24, r, 0, Math.PI * 2); ctx.fill();
    }
  }
  function drawFighter(ctx, x, y, color, ang, big) {
    const k = big ? 1.9 : 1;
    ctx.save();
    ctx.translate(x, y);
    ctx.rotate(ang || 0);
    ctx.scale(k, k);
    ctx.fillStyle = color;
    ctx.beginPath();
    ctx.moveTo(0, 13);
    ctx.lineTo(5, 3); ctx.lineTo(15, 0); ctx.lineTo(15, -5); ctx.lineTo(5, -5);
    ctx.lineTo(3, -12); ctx.lineTo(8, -15); ctx.lineTo(-8, -15); ctx.lineTo(-3, -12);
    ctx.lineTo(-5, -5); ctx.lineTo(-15, -5); ctx.lineTo(-15, 0); ctx.lineTo(-5, 3);
    ctx.closePath();
    ctx.fill();
    ctx.fillStyle = COL.bg;
    ctx.fillRect(-2, 0, 4, 5);
    ctx.restore();
  }
  function drawBoat(ctx, x, y, t) {
    ctx.strokeStyle = COL.alt;
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.moveTo(x - 6, y - 20); ctx.lineTo(x - 14, y - 38);
    ctx.moveTo(x + 6, y - 20); ctx.lineTo(x + 14, y - 38);
    ctx.stroke();
    ctx.fillStyle = COL.calm;
    poly(ctx, [0, 24, 10, 12, 10, -18, 0, -24, -10, -18, -10, 12], x, y, 0);
    ctx.fill();
    ctx.fillStyle = COL.alt;
    ctx.fillRect(x - 5, y - 8, 10, 12);
    ctx.fillStyle = COL.bg;
    ctx.beginPath(); ctx.arc(x, y + 10, 4, 0, Math.PI * 2); ctx.fill();
  }
  function drawTurret(ctx, x, y, ang, color) {
    ctx.fillStyle = color || COL.shell;
    ctx.beginPath(); ctx.arc(x, y, 12, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = COL.alt;
    ctx.beginPath(); ctx.arc(x, y, 7, 0, Math.PI * 2); ctx.fill();
    ctx.strokeStyle = COL.alt;
    ctx.lineWidth = 5;
    ctx.beginPath(); ctx.moveTo(x, y); ctx.lineTo(x + Math.cos(ang) * 18, y + Math.sin(ang) * 18); ctx.stroke();
  }
  function rockShape(r, rnd) {
    const n = 9, pts = [];
    for (let i = 0; i < n; i++) {
      const a = i / n * Math.PI * 2, rad = r * (0.78 + rnd() * 0.3);
      pts.push(Math.cos(a) * rad, Math.sin(a) * rad);
    }
    return pts;
  }
  function drawRock(ctx, e, outline) {
    ctx.fillStyle = e.flash > 0 ? COL.vanilla : COL.shell;
    poly(ctx, e.shape, e.x, e.y, e.rot);
    ctx.fill();
    if (outline) { ctx.strokeStyle = outline; ctx.lineWidth = 3; ctx.stroke(); }
    ctx.fillStyle = COL.dim;
    const c = Math.cos(e.rot), s = Math.sin(e.rot), r = e.r;
    ctx.beginPath(); ctx.arc(e.x + (r * 0.3) * c, e.y + (r * 0.3) * s, r * 0.22, 0, Math.PI * 2); ctx.fill();
    ctx.beginPath(); ctx.arc(e.x - (r * 0.35) * s, e.y + (r * 0.35) * c, r * 0.15, 0, Math.PI * 2); ctx.fill();
  }

  /* ══════════════ 遊戲引擎 ══════════════ */
  class Game {
    constructor(level, opt) {
      opt = opt || {};
      this.level = level;
      this.preview = !!opt.preview;
      this.previewBoss = !!opt.previewBoss;
      this.autoFire = opt.autoFire !== false;
      this.startSeg = clamp(opt.startSeg || 0, 0, level.segs.length - 1);
      this.build();
    }
    build() {
      const L = this.level;
      this.segs = [];
      let d = 0;
      L.segs.forEach((s, i) => {
        const len = s.len * SCROLL;
        this.segs.push(Object.assign({}, s, { i: i, d0: d, d1: d + len }));
        d += len;
      });
      this.total = d;
      this.dist = this.segs[this.startSeg].d0;
      this.t = 0;
      this.state = this.previewBoss ? 'boss' : 'play';
      this.player = { x: W / 2, y: H - 110, energy: 100, inv: 0, shield: 0, weapon: 'N', lv: 1, fireCd: 0, rage: 0, charging: false, holdT: 0, wallCd: 0, specCd: 0 };
      this.enemies = []; this.eb = []; this.pb = []; this.items = []; this.fx = []; this.pending = [];
      this.islands = []; this.waves = {};
      this.score = 0; this.graze = 0; this.kills = 0;
      this.keys = {};
      this.boss = null;
      this.bossT = 0;
      this.banner = null;
      this.flash = 0;
      this.endT = 0;
      this.drain = L.drain || 0.5;
      this.segRng = this.segs.map((s, i) => mulberry((L.seed * 7919 + i * 104729) >>> 0));
      this.waveCd = this.segs.map(() => 1.2);
      this.rockCd = this.segs.map(() => 0.5);
      this.genIslands();
      this.stars = [];
      const sr = mulberry(L.seed + 17);
      for (let i = 0; i < 90; i++) this.stars.push({ x: sr() * W, y: sr() * H, z: 1 + Math.floor(sr() * 3) });
      this.curSeg = -1;
      if (this.previewBoss) { this.dist = this.total; this.spawnBoss(true); }
    }
    get lastSeg() { return this.segs[this.segs.length - 1]; }
    segAt(d) {
      for (const s of this.segs) if (d >= s.d0 && d < s.d1) return s;
      return d >= this.total ? this.lastSeg : this.segs[0];
    }
    /* 地形：群島 */
    genIslands() {
      for (const s of this.segs) {
        if (s.terrain !== 'isle') continue;
        const r = mulberry((this.level.seed * 31 + s.i * 977) >>> 0);
        const gap = { few: [420, 560], normal: [300, 420], many: [220, 320] }[s.isle];
        const tc = { few: [1, 1], normal: [1, 2], many: [2, 3] }[s.isle];
        let d = s.d0 + 260;
        while (d < s.d1 - 120) {
          const rx = rr(r, 55, 110), ry = rr(r, 45, 80);
          const x = rr(r, rx * 0.6, W - rx * 0.6);
          const pts = [];
          const n = 12;
          for (let i = 0; i < n; i++) {
            const a = i / n * Math.PI * 2, k = 0.75 + r() * 0.3;
            pts.push(Math.cos(a) * rx * k, Math.sin(a) * ry * k);
          }
          const tur = [];
          const cnt = ri(r, tc[0], tc[1]);
          for (let j = 0; j < cnt; j++) tur.push({ ox: rr(r, -rx * 0.45, rx * 0.45), oy: rr(r, -ry * 0.35, ry * 0.35) });
          const palms = [];
          for (let j = 0; j < 3; j++) palms.push({ ox: rr(r, -rx * 0.5, rx * 0.5), oy: rr(r, -ry * 0.5, ry * 0.5), s: rr(r, 6, 11) });
          this.islands.push({ wd: d, x: x, rx: rx, ry: ry, pts: pts, tur: tur, palms: palms, on: false });
          d += rr(r, gap[0], gap[1]);
        }
      }
    }
    sy(wd) { return H - (wd - this.dist); }
    /* 地形：峽谷 */
    canyonAt(wd) {
      let s = null;
      for (const g of this.segs) if (wd >= g.d0 && wd < g.d1) { s = g; break; }
      if (!s && wd >= this.total && this.lastSeg.terrain === 'canyon') s = this.lastSeg;
      if (!s || s.terrain !== 'canyon') return null;
      const minH = { wide: 190, mid: 150, narrow: 115 }[s.narrow];
      const maxH = 225;
      let prog = clamp((wd - s.d0) / (s.d1 - s.d0), 0, 1);
      let h = maxH + (minH - maxH) * prog;
      if (wd >= this.total) h = maxH;
      const ph = this.level.seed % 97;
      h *= 1 + 0.1 * Math.sin(wd * 0.011 + ph);
      const c = W / 2 + (W / 2 - h - 12) * 0.55 * Math.sin(wd * 0.0035 + ph * 0.3);
      let edge = 1;
      const prev = this.segs[s.i - 1], next = this.segs[s.i + 1];
      if (!(prev && prev.terrain === 'canyon')) edge = Math.min(edge, (wd - s.d0) / 260);
      if (!(next && next.terrain === 'canyon') && wd < this.total) edge = Math.min(edge, (s.d1 - wd) / 260);
      edge = clamp(edge, 0, 1);
      const hh = h + (W - h) * (1 - edge);
      return { l: c - hh, r: c + hh };
    }
    corridor(y) {
      const c = this.canyonAt(this.dist + (H - y));
      if (!c) return [30, W - 30];
      return [Math.max(30, c.l + 28), Math.min(W - 30, c.r - 28)];
    }

    /* ── 主迴圈 ── */
    update(dt) {
      if (this.state === 'win' || this.state === 'over') return;
      this.t += dt;
      if (this.flash > 0) this.flash -= dt;
      if (this.banner) { this.banner.t -= dt; if (this.banner.t <= 0) this.banner = null; }
      const bossMode = this.state === 'boss' || this.state === 'dying';
      this.dist += SCROLL * dt;
      if (this.preview && !this.previewBoss) {
        const s = this.segs[this.startSeg];
        if (this.dist > s.d1) {
          this.dist = s.d0; this.enemies = []; this.islands.forEach(i => { i.on = false; });
          this.rockCd[s.i] = 0.3;
        }
      }
      const seg = this.segAt(this.dist + H * 0.5);
      if (seg.i !== this.curSeg && !bossMode) {
        this.curSeg = seg.i;
        if (!this.preview) this.banner = { text: '第 ' + (seg.i + 1) + ' 段　' + TERRAINS[seg.terrain], t: 2 };
      }
      this.updateIslands();
      if (!this.preview) this.updatePlayer(dt);
      for (let i = this.pending.length - 1; i >= 0; i--) {
        const p = this.pending[i];
        p.t -= dt;
        if (p.t <= 0) { this.pending.splice(i, 1); p.fn(); }
      }
      if (!bossMode) this.spawner(dt);
      if (this.state === 'play' && !this.preview && this.dist >= this.total) {
        this.state = 'boss';
        this.bossT = 0;
        this.banner = { text: '警告　' + BOSSES[this.level.boss] + '接近中', t: 2.5, warn: true };
      }
      if (this.state === 'boss' && !this.boss) {
        this.bossT += dt;
        if (this.bossT > 2.2) this.spawnBoss(false);
      }
      if (this.boss) this.updateBoss(dt);
      this.updateEnemies(dt);
      this.updateBullets(dt);
      this.updateItems(dt);
      for (let i = this.fx.length - 1; i >= 0; i--) { const f = this.fx[i]; f.t += dt; if (f.t >= f.life) this.fx.splice(i, 1); }
      if (this.state === 'dying') {
        this.endT += dt;
        if (Math.random() < 0.25 && this.boss) {
          this.boom(this.boss.x + rr(Math.random, -120, 120), this.boss.y + rr(Math.random, -120, 120), 40, COL.playful);
        }
        if (this.endT > 2) { this.state = 'win'; this.boss = null; }
      }
    }

    /* ── 主角 ── */
    keyDown(k) { this.keys[k] = true; }
    keyUp(k) { if (k !== 'special') this.keys[k] = false; }
    updatePlayer(dt) {
      const p = this.player, k = this.keys;
      if (this.state === 'win' || this.state === 'over') return;
      p.energy -= this.drain * dt;
      if (p.inv > 0) p.inv -= dt;
      if (p.wallCd > 0) p.wallCd -= dt;
      if (p.specCd > 0) p.specCd -= dt;
      let mx = (k.right ? 1 : 0) - (k.left ? 1 : 0), my = (k.down ? 1 : 0) - (k.up ? 1 : 0);
      if (mx && my) { mx *= 0.7071; my *= 0.7071; }
      const sp = k.slow ? 150 : 290;
      p.x = clamp(p.x + mx * sp * dt, 26, W - 26);
      p.y = clamp(p.y + my * sp * dt, 70, H - 30);
      const cy = this.canyonAt(this.dist + (H - p.y));
      if (cy) {
        let hit = false;
        if (p.x - 22 < cy.l) { p.x = cy.l + 22; hit = true; }
        if (p.x + 22 > cy.r) { p.x = cy.r - 22; hit = true; }
        if (hit && p.wallCd <= 0) { p.energy -= 6; p.wallCd = 0.5; this.spark(p.x, p.y, COL.playful); }
      }
      /* 射擊與蓄力 */
      if (k.fire) {
        p.holdT += dt;
        const charge = this.autoFire || p.holdT > 0.3;
        if (charge) {
          p.charging = true;
          p.rage = Math.min(100, p.rage + 32 * dt);
        } else this.tryFire(dt);
      } else {
        if (p.charging) this.releaseCharge();
        p.charging = false;
        p.holdT = 0;
        if (this.autoFire) this.tryFire(dt);
        else p.fireCd = Math.max(0, p.fireCd - dt);
      }
      if (k.special) { k.special = false; this.special(); }
      if (p.energy <= 0) {
        p.energy = 0;
        this.boom(p.x, p.y, 60, COL.key);
        this.state = 'over';
      }
    }
    tryFire(dt) {
      const p = this.player;
      p.fireCd -= dt;
      if (p.fireCd > 0) return;
      const x = p.x, y = p.y - 20, lv = p.lv;
      const add = (ox, ang, spd, o) => {
        this.pb.push(Object.assign({ x: x + ox, y: y, vx: Math.sin(ang) * spd, vy: -Math.cos(ang) * spd, dmg: 1, r: 4, kind: 'b', life: 1.6 }, o || {}));
      };
      switch (p.weapon) {
        case 'S': {
          const n = [3, 5, 7][lv - 1], sp = [0.5, 0.7, 0.9][lv - 1];
          for (let i = 0; i < n; i++) add(0, -sp / 2 + sp * i / (n - 1), 560, { life: 0.8 });
          p.fireCd = 0.17; break;
        }
        case 'L': {
          const xs = [[0], [-8, 8], [-14, 0, 14]][lv - 1];
          for (const ox of xs) add(ox, 0, 900, { kind: 'laser', dmg: 0.75, pierce: true, hit: [] });
          p.fireCd = 0.08; break;
        }
        case 'A': {
          add(-5, 0, 700, { dmg: 0.75 }); add(5, 0, 700, { dmg: 0.75 });
          if (lv >= 3) { add(-12, -0.05, 700, { dmg: 0.75 }); add(12, 0.05, 700, { dmg: 0.75 }); }
          p.fireCd = [0.07, 0.055, 0.05][lv - 1]; break;
        }
        default: {
          if (lv === 1) { add(-6, 0, 640); add(6, 0, 640); }
          else { add(-10, 0, 640); add(0, 0, 640); add(10, 0, 640); }
          if (lv >= 3) { add(-12, -0.18, 640); add(12, 0.18, 640); }
          p.fireCd = 0.11;
        }
      }
    }
    releaseCharge() {
      const p = this.player;
      if (p.rage >= 12) {
        const k = p.rage;
        this.pb.push({ x: p.x, y: p.y - 26, vx: 0, vy: -420, kind: 'shell', r: 9 + k * 0.12, blast: 45 + k * 1.3, dmg: 15 + k * 1.2, life: 3 });
      }
      p.rage = 0;
    }
    special() {
      const p = this.player;
      if (p.specCd > 0 || p.energy <= 25 || this.state === 'win' || this.state === 'over') return;
      p.energy -= 20;
      p.specCd = 1.5;
      this.flash = 0.5;
      for (const b of this.eb) { this.score += 5; this.spark(b.x, b.y, COL.yellow); }
      this.eb = [];
      for (const e of this.enemies.slice()) if (e.y > -20 && e.y < H + 20) this.hurt(e, 25);
      if (this.boss && this.boss.state === 'fight') for (const pt of this.boss.parts) if (pt.alive) this.hurtPart(pt, 8, true);
    }
    hitPlayer(dmg, src) {
      const p = this.player;
      if (p.shield > 0) { p.shield--; this.spark(p.x, p.y - 20, COL.blue); return 'shield'; }
      p.energy -= dmg;
      p.inv = INV_TIME;
      this.boom(p.x, p.y, 26, COL.red);
      return 'hit';
    }

    /* ── 敵人生成 ── */
    spawner(dt) {
      if (this.state !== 'play') return;
      const s = this.segAt(this.dist + H * 0.5);
      if (this.preview && s.i !== this.startSeg) return;
      const prog = clamp((this.dist - s.d0) / (s.d1 - s.d0), 0, 1);
      const f = prog < 0.12 ? 0.55 : prog > 0.88 ? 0.3 : 0.8 + 0.55 * (prog - 0.12) / 0.76;
      if (s.terrain === 'space') {
        this.rockCd[s.i] -= dt;
        if (this.rockCd[s.i] <= 0) {
          this.spawnRock(s, this.segRng[s.i]);
          this.rockCd[s.i] = rr(this.segRng[s.i], 0.6, 1.3) / (s.dens * f);
        }
      }
      if (this.preview) return;
      this.waveCd[s.i] -= dt;
      const cap = 9 + 6 * s.dens;
      if (this.waveCd[s.i] <= 0 && this.enemies.length < cap) {
        this.spawnWave(s, this.segRng[s.i]);
        this.waveCd[s.i] = rr(this.segRng[s.i], 2.2, 3.5) / (s.dens * f);
      }
    }
    later(t, fn) { this.pending.push({ t: t, fn: fn }); }
    mk(kind, x, y, o) {
      const base = {
        fighter: { hp: 1.5, r: 13, score: 100, color: COL.quiet },
        red: { hp: 1.5, r: 13, score: 150, color: COL.red },
        heavy: { hp: 16, r: 26, score: 600, color: COL.violet },
        boat: { hp: 7, r: 17, score: 300, color: COL.calm },
        turret: { hp: 5, r: 13, score: 250, color: COL.shell },
        rock: { hp: 3, r: 20, score: 120, color: COL.shell },
        guard: { hp: 9, r: 15, score: 500, color: COL.energetic }
      }[kind];
      const e = Object.assign({ kind: kind, x: x, y: y, vx: 0, vy: 0, t: 0, flash: 0, ang: Math.PI / 2, fireCd: rr(Math.random, 0.8, 2.2), seen: false }, base, o || {});
      e.max = e.hp;
      this.enemies.push(e);
      return e;
    }
    spawnWave(s, r) {
      const pools = {
        sea: [['dive', 3], ['sine', 2], ['swoop', 3], ['cross', 2], ['loop', 2], ['hover', 2], ['turn', 2], ['rise', 1], ['boats', 2]],
        isle: [['dive', 3], ['sine', 2], ['swoop', 2], ['cross', 1], ['loop', 1], ['hover', 1], ['turn', 2], ['boats', 2]],
        canyon: [['dive', 3], ['sine', 2], ['turn', 2], ['hover', 2], ['rise', 1]],
        space: [['dive', 2], ['swoop', 2], ['sine', 1], ['hover', 1], ['turn', 1]]
      };
      const tp = pickW(r, pools[s.terrain]);
      const red = r() < 0.25;
      const wid = 'w' + Math.floor(this.t * 1000) + '_' + Math.floor(r() * 1e5);
      const kind = red ? 'red' : 'fighter';
      const cor = this.corridor(-20);
      const span = cor[1] - cor[0];
      const reg = (n) => { if (red) this.waves[wid] = { left: n, fail: false }; };
      const o = (extra) => Object.assign({ wave: red ? wid : null }, extra);
      switch (tp) {
        case 'dive': {
          const n = ri(r, 3, 6), x0 = cor[0] + span * rr(r, 0.2, 0.8), sp = rr(r, 150, 210), mid = (n - 1) / 2;
          reg(n);
          for (let i = 0; i < n; i++) {
            const x = clamp(x0 + (i - mid) * 34, cor[0], cor[1]);
            this.later(Math.abs(i - mid) * 0.16, () => this.mk(kind, x, -20, o({ beh: 'dive', vy: sp })));
          }
          break;
        }
        case 'sine': {
          const n = ri(r, 3, 5), x0 = cor[0] + span * rr(r, 0.3, 0.7), A = Math.min(rr(r, 60, 110), span * 0.4), w = rr(r, 2, 3), sp = rr(r, 130, 170);
          reg(n);
          for (let i = 0; i < n; i++) this.later(i * 0.35, () => this.mk(kind, x0, -20, o({ beh: 'sine', x0: x0, A: A, w: w, vy: sp })));
          break;
        }
        case 'swoop': {
          const n = ri(r, 4, 6), side = r() < 0.5 ? -1 : 1, dur = rr(r, 3.2, 4.2);
          const p0 = { x: side < 0 ? -30 : W + 30, y: rr(r, -20, 120) };
          const p1 = { x: W / 2 + rr(r, -60, 60), y: rr(r, H * 0.55, H * 0.72) };
          const p2 = { x: side < 0 ? W + 40 : -40, y: rr(r, -40, 60) };
          reg(n);
          for (let i = 0; i < n; i++) this.later(i * 0.25, () => this.mk(kind, p0.x, p0.y, o({ beh: 'bez', p0: p0, p1: p1, p2: p2, dur: dur })));
          break;
        }
        case 'cross': {
          const n = ri(r, 4, 6), side = r() < 0.5 ? -1 : 1, y0 = rr(r, 90, 260);
          reg(n);
          for (let i = 0; i < n; i++) this.later(i * 0.3, () => this.mk(kind, side < 0 ? -25 : W + 25, y0, o({ beh: 'cross', y0: y0, vx: -side * 170 })));
          break;
        }
        case 'loop': {
          const n = ri(r, 3, 5), x0 = cor[0] + span * rr(r, 0.3, 0.7), y0 = rr(r, 220, 330), dir = r() < 0.5 ? -1 : 1;
          reg(n);
          for (let i = 0; i < n; i++) this.later(i * 0.35, () => this.mk(kind, x0, -20, o({ beh: 'loop', x0: x0, y0: y0, dir: dir, vy: 200, ph: 0 })));
          break;
        }
        case 'hover': {
          const n = r() < 0.6 ? 1 : 2;
          for (let i = 0; i < n; i++) {
            const x = cor[0] + span * (n === 1 ? rr(r, 0.3, 0.7) : (i === 0 ? 0.28 : 0.72));
            this.later(i * 0.6, () => this.mk('heavy', x, -40, { beh: 'hover', y0: rr(r, 110, 210), stay: rr(r, 3.2, 3.8), fireCd: 1 }));
          }
          break;
        }
        case 'turn': {
          const n = ri(r, 2, 3);
          reg(n);
          for (let i = 0; i < n; i++) {
            const x = cor[0] + span * (i + 0.5) / n;
            this.later(i * 0.2, () => this.mk(kind, x, -20, o({ beh: 'turn', y0: rr(r, 150, 260), vy: 190 })));
          }
          break;
        }
        case 'rise': {
          const n = ri(r, 2, 3), p = this.player;
          for (let i = 0; i < n; i++) {
            const x = clamp(p.x + (i - (n - 1) / 2) * 70 + rr(r, -40, 40), cor[0] + 10, cor[1] - 10);
            this.fx.push({ kind: 'warn', x: x, y: H - 20, t: 0, life: 0.9 });
            this.later(0.9 + i * 0.1, () => this.mk('fighter', x, H + 20, { beh: 'rise', vy: -260, noFire: true, ang: -Math.PI / 2 }));
          }
          break;
        }
        case 'boats': {
          const n = ri(r, 1, 3);
          for (let i = 0; i < n; i++) {
            const x = cor[0] + span * rr(r, 0.1, 0.9);
            this.later(i * 0.8, () => this.mk('boat', x, -30, { beh: 'boat', vy: SCROLL + 15, vx: rr(Math.random, -12, 12), fireCd: 1.6 }));
          }
          break;
        }
      }
    }
    spawnRock(s, r) {
      const sz = s.rock === 'mix' ? pickW(r, [['s', 3], ['m', 2], ['l', 1]]) : s.rock;
      const rad = { s: rr(r, 13, 19), m: rr(r, 26, 36), l: rr(r, 50, 66) }[sz];
      const sp = { slow: 40, mid: 95, fast: 165 }[s.speed] * rr(r, 0.8, 1.2);
      const x = rr(r, rad, W - rad);
      this.mk('rock', x, -rad - 10, {
        beh: 'rock', r: rad, hp: rad / 5, score: Math.round(rad * 6),
        vx: rr(r, -30, 30), vy: SCROLL * 0.5 + sp, rot: r() * 6, spin: rr(r, -1.5, 1.5),
        shape: rockShape(rad, r), noFire: true, size: sz
      }).max = rad / 5;
    }
    updateIslands() {
      for (const isl of this.islands) {
        const y = this.sy(isl.wd);
        if (!isl.on && y > -isl.ry - 30 && y < H + isl.ry) {
          isl.on = true;
          for (const tu of isl.tur) {
            this.mk('turret', isl.x + tu.ox, y + tu.oy, { beh: 'turret', isl: isl, ox: tu.ox, oy: tu.oy, fireCd: rr(Math.random, 1.2, 2.2), noFire: this.preview });
          }
        }
      }
    }

    /* ── 敵人行為 ── */
    updateEnemies(dt) {
      const p = this.player;
      for (let i = this.enemies.length - 1; i >= 0; i--) {
        const e = this.enemies[i];
        e.t += dt;
        if (e.flash > 0) e.flash -= dt;
        const ox = e.x, oy = e.y;
        switch (e.beh) {
          case 'dive': e.y += e.vy * dt; break;
          case 'sine': e.y += e.vy * dt; e.x = e.x0 + e.A * Math.sin(e.t * e.w); break;
          case 'bez': {
            const u = e.t / e.dur, a = (1 - u) * (1 - u), b = 2 * (1 - u) * u, c = u * u;
            e.x = a * e.p0.x + b * e.p1.x + c * e.p2.x;
            e.y = a * e.p0.y + b * e.p1.y + c * e.p2.y;
            if (u >= 1) e.gone = true;
            break;
          }
          case 'cross': e.x += e.vx * dt; e.y = e.y0 + 26 * Math.sin(e.t * 2.5); break;
          case 'loop': {
            if (!e.looping) {
              e.y += e.vy * dt;
              if (e.y >= e.y0) { e.looping = true; e.lt = 0; e.cx = e.x + e.dir * 60; e.cy = e.y; }
            } else if (e.lt < Math.PI * 2) {
              e.lt += dt * 3;
              const a = (e.dir > 0 ? Math.PI : 0) - e.dir * e.lt;
              e.x = e.cx + Math.cos(a) * 60;
              e.y = e.cy + Math.sin(a) * 60;
            } else e.y += e.vy * dt;
            break;
          }
          case 'hover': {
            if (!e.left) {
              e.y += (e.y0 - e.y) * Math.min(1, dt * 1.8);
              if (Math.abs(e.y - e.y0) < 4) { e.stay -= dt; if (e.stay <= 0) e.left = true; }
            } else e.y -= 120 * dt;
            break;
          }
          case 'turn': {
            if (!e.dash) {
              e.y += e.vy * dt;
              if (e.y >= e.y0) {
                e.dash = true;
                const a = Math.atan2(p.y - e.y, p.x - e.x);
                e.vx = Math.cos(a) * 300; e.vy = Math.sin(a) * 300; e.ang = a;
              }
            } else { e.x += e.vx * dt; e.y += e.vy * dt; }
            break;
          }
          case 'rise': e.y += e.vy * dt; break;
          case 'boat': e.y += e.vy * dt; e.x += e.vx * dt; break;
          case 'rock': e.x += e.vx * dt; e.y += e.vy * dt; e.rot += e.spin * dt; break;
          case 'crash': {
            const b = this.boss;
            if (!b) { e.gone = true; break; }
            const a = Math.atan2(b.y - e.y, b.x - e.x);
            e.x += Math.cos(a) * 260 * dt; e.y += Math.sin(a) * 260 * dt; e.rot += 3 * dt;
            if (Math.hypot(b.x - e.x, b.y - e.y) < 70) {
              e.gone = true;
              this.boom(e.x, e.y, 40, COL.energetic);
              const core = b.parts.find(q => q.kind === 'core');
              if (core && core.alive) this.hurtPart(core, core.max * 0.08, true, true);
            }
            break;
          }
          case 'turret': {
            const y = this.sy(e.isl.wd);
            e.x = e.isl.x + e.ox; e.y = y + e.oy;
            e.ang = Math.atan2(p.y - e.y, p.x - e.x);
            break;
          }
          case 'guard': {
            const b = this.boss;
            if (!b) { e.gone = true; break; }
            if (e.t < 1) { e.y += 160 * dt; }
            else {
              e.oa += dt * 1.3;
              const tx = b.x + Math.cos(e.oa) * 175, ty = b.y + 40 + Math.sin(e.oa) * 120;
              e.x += (tx - e.x) * Math.min(1, dt * 2.5);
              e.y += (ty - e.y) * Math.min(1, dt * 2.5);
            }
            break;
          }
        }
        if (e.beh !== 'turret' && e.beh !== 'rock' && e.beh !== 'boat' && e.beh !== 'crash') {
          const dx = e.x - ox, dy = e.y - oy;
          if (Math.abs(dx) + Math.abs(dy) > 0.01) e.ang = Math.atan2(dy, dx);
        }
        if (e.y > -10 && e.y < H) e.seen = true;
        if (!this.preview) this.enemyFire(e, dt);
        /* 撞主角 */
        if (!this.preview && this.state !== 'over' && this.state !== 'win' && e.kind !== 'turret' && e.kind !== 'boat' && e.kind !== 'crash') {
          if (Math.hypot(e.x - p.x, e.y - p.y) < e.r + 12 && p.inv <= 0) {
            const res = this.hitPlayer(e.kind === 'rock' ? 15 : 18);
            this.hurt(e, res === 'shield' ? 5 : 8);
          }
        }
        const out = e.y > H + 80 || (e.seen && e.y < -80 && e.beh !== 'guard') || e.x < -90 || e.x > W + 90 || e.gone;
        const islGone = e.beh === 'turret' && this.sy(e.isl.wd) - e.isl.ry > H + 20;
        if ((out && e.beh !== 'turret') || islGone) {
          this.enemies.splice(i, 1);
          if (e.wave && this.waves[e.wave]) this.waves[e.wave].fail = true;
        }
      }
    }
    enemyFire(e, dt) {
      if (e.noFire || this.state === 'win' || this.state === 'over') return;
      e.fireCd -= dt;
      if (e.fireCd > 0) return;
      const p = this.player;
      const far = Math.hypot(p.x - e.x, p.y - e.y) > 110;
      const onScreen = e.y > 30 && e.y < H * 0.68 && e.x > 10 && e.x < W - 10;
      const d = this.level.segs[Math.max(0, this.curSeg)] ? this.level.segs[Math.max(0, this.curSeg)].dens : 1;
      switch (e.kind) {
        case 'fighter': case 'red':
          if (onScreen && far && Math.random() < 0.45 + d * 0.1) this.aim(e.x, e.y, 200, 1, 0);
          e.fireCd = rr(Math.random, 1.6, 3); break;
        case 'heavy':
          if (onScreen && far) {
            if (e.alt) this.ring(e.x, e.y, 12, 150, e.t); else this.aim(e.x, e.y, 190, 5, 0.18);
            e.alt = !e.alt;
          }
          e.fireCd = 1.1; break;
        case 'boat':
          if (onScreen && far) this.aim(e.x, e.y, 170, 1, 0);
          e.fireCd = rr(Math.random, 1.8, 2.6); break;
        case 'turret':
          if (onScreen && far) this.aim(e.x, e.y, 180, Math.random() < 0.3 ? 3 : 1, 0.22);
          e.fireCd = rr(Math.random, 1.6, 2.6); break;
        case 'guard':
          if (far) this.aim(e.x, e.y, 200, 1, 0);
          e.fireCd = 1.8; break;
        default: e.fireCd = 9;
      }
    }
    aim(x, y, spd, n, gap, o) {
      const p = this.player;
      const a0 = Math.atan2(p.y - y, p.x - x);
      for (let i = 0; i < n; i++) {
        const a = a0 + (i - (n - 1) / 2) * gap;
        this.eb.push(Object.assign({ x: x, y: y, vx: Math.cos(a) * spd, vy: Math.sin(a) * spd, r: 5 }, o || {}));
      }
    }
    ring(x, y, n, spd, ph, o) {
      for (let i = 0; i < n; i++) {
        const a = ph + i / n * Math.PI * 2;
        this.eb.push(Object.assign({ x: x, y: y, vx: Math.cos(a) * spd, vy: Math.sin(a) * spd, r: 5 }, o || {}));
      }
    }

    /* ── 子彈 ── */
    updateBullets(dt) {
      const p = this.player;
      for (let i = this.eb.length - 1; i >= 0; i--) {
        const b = this.eb[i];
        b.x += b.vx * dt; b.y += b.vy * dt;
        if (b.bomb) {
          b.t = (b.t || 0) + dt;
          if (b.t > 1.2) { this.eb.splice(i, 1); this.ring(b.x, b.y, 10, 150, Math.random()); this.boom(b.x, b.y, 22, COL.urgent); continue; }
        }
        if (b.x < -20 || b.x > W + 20 || b.y < -20 || b.y > H + 20) { this.eb.splice(i, 1); continue; }
        if (this.state === 'over' || this.state === 'win') continue;
        const d = Math.hypot(b.x - p.x, b.y - p.y);
        if (d < HIT_R + b.r) {
          if (p.inv > 0) {
            this.eb.splice(i, 1);
            const sp = Math.max(260, Math.hypot(b.vx, b.vy) * 1.6);
            const a = Math.atan2(-b.vy, -b.vx);
            const ay = Math.sin(a) > -0.3 ? -Math.PI / 2 + (Math.cos(a) > 0 ? 0.3 : -0.3) : a;
            this.pb.push({ x: b.x, y: b.y, vx: Math.cos(ay) * sp, vy: Math.sin(ay) * sp, dmg: 2, r: 5, kind: 'ref', life: 2 });
            continue;
          }
          this.eb.splice(i, 1);
          this.hitPlayer(12);
          continue;
        }
        if (!b.grazed && d < GRAZE_R) {
          b.grazed = true;
          this.graze++;
          this.score += 10;
          if (p.charging) p.rage = Math.min(100, p.rage + 10);
          this.fx.push({ kind: 'graze', x: (b.x + p.x) / 2, y: (b.y + p.y) / 2, t: 0, life: 0.25 });
        }
      }
      for (let i = this.pb.length - 1; i >= 0; i--) {
        const b = this.pb[i];
        b.x += b.vx * dt; b.y += b.vy * dt; b.life -= dt;
        if (b.life <= 0 || b.y < -30 || b.x < -30 || b.x > W + 30 || b.y > H + 30) {
          if (b.kind === 'shell' && b.y >= -30) this.explodeShell(b);
          this.pb.splice(i, 1); continue;
        }
        if (b.kind === 'shell' && b.y < 50) { this.explodeShell(b); this.pb.splice(i, 1); continue; }
        let used = false;
        for (const it of this.items) {
          if (it.type !== 'POW' && it.type !== 'SH' && it.cd <= 0 && Math.hypot(it.x - b.x, it.y - b.y) < 18) {
            it.type = { S: 'L', L: 'A', A: 'S' }[it.type]; it.cd = 0.3; used = b.kind !== 'laser'; break;
          }
        }
        if (!used) used = this.bulletHits(b);
        if (used) {
          if (b.kind === 'shell') this.explodeShell(b);
          this.pb.splice(i, 1);
        }
      }
    }
    bulletHits(b) {
      for (const e of this.enemies) {
        if (e.kind === 'crash') continue;
        if (b.pierce && b.hit.indexOf(e) >= 0) continue;
        if (Math.hypot(e.x - b.x, e.y - b.y) < e.r + b.r) {
          if (b.kind === 'shell') return true;
          if (e.shielded) { this.spark(b.x, b.y, COL.energetic); return true; }
          this.hurt(e, b.dmg);
          if (b.pierce) { b.hit.push(e); return false; }
          return true;
        }
      }
      const bs = this.boss;
      if (bs && bs.state === 'fight') {
        for (const o of bs.orbits || []) {
          if (o.alive && Math.hypot(o.x - b.x, o.y - b.y) < o.r + b.r) {
            if (b.kind === 'shell') return true;
            o.hp -= b.dmg; this.spark(b.x, b.y, COL.shell);
            if (o.hp <= 0) { o.alive = false; o.respawn = 5; this.boom(o.x, o.y, 24, COL.shell); }
            return !b.pierce;
          }
        }
        for (const pt of bs.parts) {
          if (!pt.alive) continue;
          if (b.pierce && b.hit.indexOf(pt) >= 0) continue;
          const px = bs.x + pt.ox, py = bs.y + pt.oy;
          if (Math.hypot(px - b.x, py - b.y) < pt.r + b.r) {
            if (b.kind === 'shell') return true;
            this.hurtPart(pt, b.dmg);
            if (b.pierce) { b.hit.push(pt); return false; }
            return true;
          }
        }
      }
      return false;
    }
    explodeShell(b) {
      if (b.done) return;
      b.done = true;
      const R = b.blast;
      this.fx.push({ kind: 'blast', x: b.x, y: b.y, r: R, t: 0, life: 0.45 });
      for (const e of this.enemies.slice()) {
        if (e.kind === 'crash') continue;
        if (Math.hypot(e.x - b.x, e.y - b.y) < R + e.r) { if (e.shielded) continue; this.hurt(e, b.dmg); }
      }
      this.eb = this.eb.filter(q => Math.hypot(q.x - b.x, q.y - b.y) > R);
      const bs = this.boss;
      if (bs && bs.state === 'fight') {
        for (const o of bs.orbits || []) {
          if (o.alive && Math.hypot(o.x - b.x, o.y - b.y) < R + o.r) { o.alive = false; o.respawn = 5; this.boom(o.x, o.y, 24, COL.shell); }
        }
        for (const pt of bs.parts) {
          if (pt.alive && Math.hypot(bs.x + pt.ox - b.x, bs.y + pt.oy - b.y) < R + pt.r) this.hurtPart(pt, b.dmg);
        }
      }
    }
    hurt(e, dmg) {
      if (e.dead) return;
      e.hp -= dmg;
      e.flash = 0.06;
      if (e.hp > 0) return;
      e.dead = true;
      const i = this.enemies.indexOf(e);
      if (i >= 0) this.enemies.splice(i, 1);
      this.score += e.score;
      this.kills++;
      this.boom(e.x, e.y, e.r * 1.8, e.kind === 'rock' ? COL.shell : COL.playful);
      if (e.kind === 'rock' && e.size === 'l') {
        for (let k = 0; k < 3; k++) {
          const a = Math.random() * 6.28, rad = 15;
          this.mk('rock', e.x, e.y, { beh: 'rock', r: rad, hp: 3, score: 90, vx: Math.cos(a) * 90, vy: Math.abs(Math.sin(a)) * 60 + 50, rot: a, spin: 2, shape: rockShape(rad, Math.random), noFire: true, size: 's', seen: true });
        }
      }
      if (e.kind === 'guard' && this.boss) { this.boss.guard = null; this.boss.launchCd = this.boss.interval(); }
      if (e.wave && this.waves[e.wave]) {
        const w = this.waves[e.wave];
        w.left--;
        if (w.left <= 0 && !w.fail) this.drop(e.x, e.y, pickW(Math.random, [['W', 45], ['POW', 40], ['SH', 15]]));
      } else if (e.kind === 'boat' && Math.random() < 0.15) this.drop(e.x, e.y, 'POW');
      else if (e.kind === 'turret' && Math.random() < 0.12) this.drop(e.x, e.y, 'POW');
      else if (e.kind === 'heavy' && Math.random() < 0.5) this.drop(e.x, e.y, Math.random() < 0.5 ? 'W' : 'POW');
      else if (e.kind === 'rock' && e.size === 'l' && Math.random() < 0.1) this.drop(e.x, e.y, 'POW');
    }
    drop(x, y, type) {
      if (type === 'W') type = ['S', 'L', 'A'][Math.floor(Math.random() * 3)];
      this.items.push({ type: type, x: x, y: y, t: 0, cd: 0 });
    }
    updateItems(dt) {
      const p = this.player;
      for (let i = this.items.length - 1; i >= 0; i--) {
        const it = this.items[i];
        it.t += dt; it.cd -= dt;
        it.y += 55 * dt;
        it.x += Math.sin(it.t * 2) * 30 * dt;
        if (it.y > H + 30) { this.items.splice(i, 1); continue; }
        if (!this.preview && this.state !== 'over' && Math.hypot(it.x - p.x, it.y - p.y) < 30) {
          this.items.splice(i, 1);
          this.score += 200;
          if (it.type === 'POW') { p.energy = Math.min(100, p.energy + 25); this.popText(p.x, p.y - 40, '能量 +25', COL.green); }
          else if (it.type === 'SH') { p.shield = 3; this.popText(p.x, p.y - 40, '防護罩', COL.blue); }
          else {
            if (p.weapon === it.type) p.lv = Math.min(3, p.lv + 1);
            else { p.weapon = it.type; p.lv = Math.max(1, p.lv - 1) || 1; if (p.lv < 1) p.lv = 1; }
            this.popText(p.x, p.y - 40, WEAPON_NAME[p.weapon] + ' ' + p.lv, COL.yellow);
          }
        }
      }
    }
    boom(x, y, r, color) { this.fx.push({ kind: 'boom', x: x, y: y, r: r, color: color, t: 0, life: 0.45 }); }
    spark(x, y, color) { this.fx.push({ kind: 'spark', x: x, y: y, color: color, t: 0, life: 0.18 }); }
    popText(x, y, text, color) { this.fx.push({ kind: 'text', x: x, y: y, text: text, color: color, t: 0, life: 0.9 }); }

    /* ══════════════ 頭目 ══════════════ */
    spawnBoss(preview) {
      const r = mulberry((this.level.seed * 13 + 7) >>> 0);
      const k = this.level.power || 1;
      const type = this.level.boss;
      const b = { type: type, x: W / 2, y: -260, t: 0, state: preview ? 'fight' : 'enter', parts: [], shield: false, guard: null, launchCd: 0.5, orbits: [], throwCd: 3, crashCd: 2.6, bombCd: 3.5 };
      const pats = ['aim', 'fan3', 'ring', 'stream', 'spiral'];
      const part = (kind, ox, oy, r0, hp, pat) => ({ kind: kind, ox: ox, oy: oy, r: r0, hp: hp * k, max: hp * k, alive: true, pat: pat, cd: rr(Math.random, 0.5, 1.6), ang: 0, sweep: 0 });
      const ntur = Math.round({ 0.7: 6, 1: 8, 1.3: 10 }[k] || 8);
      if (type === 'ship') {
        b.ty = 255;
        const slots = [];
        for (let row = 0; row < 7; row++) for (const sx of [-38, 38]) slots.push([sx, -150 + row * 50]);
        slots.push([0, 175], [0, -185]);
        shuffle(slots, r);
        for (let i = 0; i < ntur; i++) {
          if (slots[i][1] > -10 && slots[i][1] < 70 && Math.abs(slots[i][0]) < 10) continue;
          b.parts.push(part('turret', slots[i][0], slots[i][1], 15, 26, pats[Math.floor(r() * 4)]));
        }
        b.parts.push(part('core', 0, 30, 24, 130, 'core'));
      } else if (type === 'carrier') {
        b.ty = 250;
        b.parts.push(part('catapult', -42, 150, 16, 30, 'none'));
        b.parts.push(part('catapult', 42, 150, 16, 30, 'none'));
        const slots = [[-78, -140], [-78, -60], [-78, 20], [-78, 100], [78, -160], [78, 100], [0, -175]];
        shuffle(slots, r);
        const n = Math.max(3, ntur - 3);
        for (let i = 0; i < Math.min(n, slots.length); i++) b.parts.push(part('turret', slots[i][0], slots[i][1], 14, 24, pats[Math.floor(r() * 4)]));
        b.parts.push(part('core', 70, -40, 24, 110, 'core'));
      } else if (type === 'bomber') {
        b.ty = 180;
        for (const ex of [-170, -90, 90, 170]) b.parts.push(part('engine', ex, 6, 17, 28, pats[Math.floor(r() * 3)]));
        const extra = [[-130, 46, 'stream'], [130, 46, 'stream'], [0, -96, 'ring'], [-50, -30, 'fan3'], [50, -30, 'fan3']];
        shuffle(extra, r);
        for (let i = 0; i < Math.max(1, ntur - 5); i++) b.parts.push(part('turret', extra[i][0], extra[i][1], 13, 22, extra[i][2]));
        b.parts.push(part('core', 0, 64, 22, 120, 'core'));
      } else {
        b.ty = 235;
        for (let i = 0; i < 3; i++) {
          const a = -Math.PI / 2 + i * Math.PI * 2 / 3 + Math.PI;
          const pt = part('attractor', Math.cos(a) * 118, Math.sin(a) * 100, 17, 34, 'aim');
          b.parts.push(pt);
          const no = r() < 0.5 ? 1 : 2;
          for (let j = 0; j < no; j++) b.orbits.push({ att: pt, ang: j * Math.PI, r: 15, hp: 5, alive: true, respawn: 0, x: 0, y: 0, shape: rockShape(15, r), rot: 0 });
        }
        const slots = [[-60, 60], [60, 60], [0, -95], [-95, -10], [95, -10]];
        shuffle(slots, r);
        for (let i = 0; i < Math.max(0, ntur - 7); i++) b.parts.push(part('turret', slots[i][0], slots[i][1], 13, 22, pats[Math.floor(r() * 4)]));
        b.parts.push(part('core', 0, 0, 34, 130, 'core'));
      }
      b.interval = () => {
        const alive = b.parts.filter(q => q.kind === 'catapult' && q.alive).length;
        return alive === 2 ? 6 : alive === 1 ? 9 : 13;
      };
      if (preview) { b.y = b.ty; }
      this.boss = b;
    }
    coreOpen(b) {
      if (b.type === 'ship') return !b.parts.some(q => q.kind === 'turret' && q.alive);
      if (b.type === 'bomber') return !b.parts.some(q => q.kind === 'engine' && q.alive);
      if (b.type === 'mother') return !b.parts.some(q => q.kind === 'attractor' && q.alive);
      return true;
    }
    hurtPart(pt, dmg, quiet, force) {
      const b = this.boss;
      if (!b || b.state !== 'fight' || !pt.alive) return;
      if (!force && b.shield) { if (!quiet) this.spark(b.x + pt.ox, b.y + pt.oy, COL.energetic); return; }
      if (!force && pt.kind === 'core' && !this.coreOpen(b)) { if (!quiet) this.spark(b.x + pt.ox, b.y + pt.oy, COL.dim); return; }
      pt.hp -= dmg;
      pt.flash = 0.06;
      if (pt.hp > 0) return;
      pt.alive = false;
      this.boom(b.x + pt.ox, b.y + pt.oy, pt.r * 2.6, COL.playful);
      if (pt.kind === 'core') {
        this.score += 5000;
        b.state = 'dying';
        this.state = 'dying';
        this.endT = 0;
        this.eb = [];
        for (const q of b.parts) if (q.alive) { q.alive = false; this.boom(b.x + q.ox, b.y + q.oy, 40, COL.playful); }
        for (const e of this.enemies.slice()) if (e.kind === 'guard' || e.beh === 'crash') this.hurt(e, 99);
        return;
      }
      this.score += 800;
      if (pt.kind === 'attractor') {
        for (const o of b.orbits) {
          if (o.att === pt && o.alive) {
            o.alive = false; o.dead = true;
            this.mk('rock', o.x, o.y, { beh: 'crash', kind: 'crash', r: 15, hp: 99, shape: o.shape, rot: 0, noFire: true, score: 0 });
          }
        }
      }
      if (Math.random() < 0.35) this.drop(b.x + pt.ox, b.y + pt.oy, Math.random() < 0.6 ? 'POW' : 'W');
    }
    updateBoss(dt) {
      const b = this.boss;
      b.t += dt;
      const p = this.player;
      if (b.state === 'enter') {
        b.y += (b.ty - b.y) * Math.min(1, dt * 0.9) + 25 * dt;
        if (b.y >= b.ty - 2) { b.y = b.ty; b.state = 'fight'; }
      }
      const sway = { ship: [60, 0.35], carrier: [50, 0.3], bomber: [110, 0.5], mother: [80, 0.4] }[b.type];
      if (b.state === 'fight') {
        b.x = W / 2 + sway[0] * Math.sin(b.t * sway[1]);
        if (b.type === 'mother') b.y = b.ty + 18 * Math.sin(b.t * 0.7);
      }
      for (const pt of b.parts) {
        if (pt.flash > 0) pt.flash -= dt;
        pt.ang = Math.atan2(p.y - (b.y + pt.oy), p.x - (b.x + pt.ox));
      }
      if (this.preview || b.state !== 'fight' || this.state === 'over') return;
      const core = b.parts.find(q => q.kind === 'core');
      const phase = core.hp / core.max > 0.66 ? 1 : core.hp / core.max > 0.33 ? 2 : 3;
      /* 砲台開火 */
      for (const pt of b.parts) {
        if (!pt.alive || pt.pat === 'none') continue;
        pt.cd -= dt;
        if (pt.cd > 0) continue;
        const x = b.x + pt.ox, y = b.y + pt.oy;
        switch (pt.pat) {
          case 'aim': this.aim(x, y, 190, 1, 0); pt.cd = rr(Math.random, 1.3, 1.9); break;
          case 'fan3': this.aim(x, y, 180, 3, 0.25); pt.cd = rr(Math.random, 1.8, 2.5); break;
          case 'ring': this.ring(x, y, 10, 140, b.t); pt.cd = rr(Math.random, 2.3, 3); break;
          case 'stream':
            for (let i = 0; i < 3; i++) this.later(i * 0.12, () => { if (pt.alive && this.boss) this.aim(b.x + pt.ox, b.y + pt.oy, 230, 1, 0); });
            pt.cd = rr(Math.random, 2, 2.6); break;
          case 'spiral': this.ring(x, y, 3, 160, b.t * 2.5); pt.cd = 0.35; break;
          case 'core': {
            const open = this.coreOpen(b) && !b.shield;
            if (phase === 1) { this.aim(x, y, 180, 5, 0.2); pt.cd = open ? 1.5 : 2.2; }
            else if (phase === 2) { this.ring(x, y, 15, 150, b.t); this.aim(x, y, 210, 1, 0); pt.cd = 1.5; }
            else { this.ring(x, y, 5, 170, b.t * 1.9); pt.cd = 0.3; }
            break;
          }
        }
      }
      /* 各頭目專屬 */
      if (b.type === 'carrier') {
        b.shield = !!b.guard;
        if (!b.guard) {
          b.launchCd -= dt;
          if (b.launchCd <= 0) {
            const cats = b.parts.filter(q => q.kind === 'catapult' && q.alive);
            const c = cats.length ? cats[Math.floor(Math.random() * cats.length)] : { ox: 0, oy: 150 };
            b.guard = this.mk('guard', b.x + c.ox, b.y + c.oy, { beh: 'guard', oa: Math.PI / 2, fireCd: 1.5 });
            this.popText(b.x, b.y + 200, '護衛機起飛', COL.energetic);
          }
        }
      } else if (b.type === 'bomber') {
        b.bombCd -= dt;
        if (b.bombCd <= 0) {
          this.eb.push({ x: b.x, y: b.y + 40, vx: (p.x - b.x) * 0.3, vy: 120, r: 10, bomb: true });
          b.bombCd = phase === 3 ? 2.2 : 3.5;
        }
      } else if (b.type === 'mother') {
        for (const o of b.orbits) {
          if (o.dead) continue;
          if (!o.alive) {
            if (o.att.alive) { o.respawn -= dt; if (o.respawn <= 0) { o.alive = true; o.hp = 5; } }
            continue;
          }
          o.ang += dt * 2.2;
          o.rot += dt * 2;
          o.x = b.x + o.att.ox + Math.cos(o.ang) * 36;
          o.y = b.y + o.att.oy + Math.sin(o.ang) * 36;
          if (Math.hypot(o.x - p.x, o.y - p.y) < o.r + 12 && p.inv <= 0) { this.hitPlayer(15); o.alive = false; o.respawn = 5; }
        }
        if (b.parts.some(q => q.kind === 'attractor' && q.alive)) {
          b.throwCd -= dt;
          if (b.throwCd <= 0) {
            const cand = b.orbits.filter(o => o.alive && o.att.alive);
            if (cand.length) {
              const o = cand[Math.floor(Math.random() * cand.length)];
              o.alive = false; o.respawn = 4;
              const a = Math.atan2(p.y - o.y, p.x - o.x);
              this.mk('rock', o.x, o.y, { beh: 'rock', r: 15, hp: 3, score: 80, vx: Math.cos(a) * 210, vy: Math.sin(a) * 210, rot: 0, spin: 3, shape: o.shape, noFire: true, size: 's', seen: true });
            }
            b.throwCd = phase === 3 ? 2 : 3.2;
          }
        } else {
          b.crashCd -= dt;
          if (b.crashCd <= 0) {
            const side = Math.random() < 0.5 ? -30 : W + 30;
            this.mk('rock', side, rr(Math.random, 60, 300), { beh: 'crash', kind: 'crash', r: 17, hp: 99, shape: rockShape(17, Math.random), rot: 0, noFire: true, score: 0, seen: true });
            b.crashCd = 2.6;
          }
        }
      }
    }
    drawBoss(ctx, t) {
      const b = this.boss;
      if (!b) return;
      const x = b.x, y = b.y;
      ctx.save();
      if (b.type === 'ship') {
        ctx.fillStyle = COL.quiet;
        poly(ctx, [0, 220, 62, 150, 72, -150, 40, -205, -40, -205, -72, -150, -62, 150], x, y, 0);
        ctx.fill();
        ctx.fillStyle = COL.alt;
        poly(ctx, [0, 196, 48, 140, 56, -140, 30, -188, -30, -188, -56, -140, -48, 140], x, y, 0);
        ctx.fill();
        ctx.strokeStyle = COL.bg; ctx.lineWidth = 2;
        ctx.beginPath();
        for (let i = -160; i <= 160; i += 40) { ctx.moveTo(x - 50, y + i); ctx.lineTo(x + 50, y + i); }
        ctx.stroke();
        ctx.fillStyle = COL.calm;
        ctx.fillRect(x - 30, y - 10, 60, 80);
      } else if (b.type === 'carrier') {
        ctx.fillStyle = COL.calm;
        ctx.fillRect(x - 95, y - 200, 190, 390);
        ctx.fillStyle = COL.alt;
        ctx.fillRect(x - 85, y - 190, 170, 370);
        ctx.strokeStyle = COL.vanilla; ctx.lineWidth = 2;
        ctx.setLineDash([16, 12]);
        ctx.beginPath(); ctx.moveTo(x - 20, y - 180); ctx.lineTo(x - 20, y + 175); ctx.stroke();
        ctx.setLineDash([]);
        ctx.fillStyle = COL.quiet;
        ctx.fillRect(x + 52, y - 85, 36, 90);
        for (const c of b.parts.filter(q => q.kind === 'catapult')) {
          ctx.fillStyle = c.alive ? (c.flash > 0 ? COL.vanilla : COL.yellow) : COL.dim;
          ctx.fillRect(x + c.ox - 8, y + c.oy - 40, 16, 56);
        }
        if (b.shield) {
          ctx.strokeStyle = COL.energetic; ctx.lineWidth = 3;
          ctx.setLineDash([10, 8]);
          ctx.lineDashOffset = -t * 40;
          ctx.strokeRect(x - 108, y - 213, 216, 416);
          ctx.setLineDash([]);
          ctx.lineDashOffset = 0;
        }
      } else if (b.type === 'bomber') {
        ctx.fillStyle = COL.violet;
        poly(ctx, [-230, 0, -40, -20, -30, -110, 30, -110, 40, -20, 230, 0, 230, 26, 40, 32, 30, 110, -30, 110, -40, 32, -230, 26], x, y, 0);
        ctx.fill();
        ctx.fillStyle = COL.dreamy;
        ctx.fillRect(x - 90, y - 130, 180, 20);
        ctx.fillStyle = COL.alt;
        ctx.fillRect(x - 24, y - 60, 48, 120);
      } else {
        ctx.fillStyle = COL.alt;
        ctx.beginPath(); ctx.arc(x, y, 105, 0, Math.PI * 2); ctx.fill();
        ctx.strokeStyle = COL.dreamy; ctx.lineWidth = 8;
        ctx.beginPath(); ctx.arc(x, y, 105, 0, Math.PI * 2); ctx.stroke();
        ctx.strokeStyle = COL.violet; ctx.lineWidth = 3;
        ctx.setLineDash([12, 10]); ctx.lineDashOffset = t * 30;
        ctx.beginPath(); ctx.arc(x, y, 70, 0, Math.PI * 2); ctx.stroke();
        ctx.setLineDash([]); ctx.lineDashOffset = 0;
        for (const o of b.orbits) if (o.alive) drawRock(ctx, { x: o.x, y: o.y, r: o.r, shape: o.shape, rot: o.rot, flash: 0 });
      }
      const open = this.coreOpen(b) && !b.shield;
      for (const pt of b.parts) {
        const px = x + pt.ox, py = y + pt.oy;
        if (!pt.alive) {
          ctx.fillStyle = COL.bg;
          ctx.beginPath(); ctx.arc(px, py, pt.r * 0.8, 0, Math.PI * 2); ctx.fill();
          continue;
        }
        if (pt.kind === 'turret' || pt.kind === 'engine') {
          drawTurret(ctx, px, py, pt.ang, pt.flash > 0 ? COL.vanilla : (pt.kind === 'engine' ? COL.salmon : COL.shell));
        } else if (pt.kind === 'attractor') {
          ctx.fillStyle = pt.flash > 0 ? COL.vanilla : COL.pink;
          ctx.beginPath(); ctx.arc(px, py, pt.r, 0, Math.PI * 2); ctx.fill();
          ctx.strokeStyle = COL.pink; ctx.lineWidth = 2;
          ctx.beginPath(); ctx.arc(px, py, pt.r + 8 + Math.sin(t * 6) * 3, 0, Math.PI * 2); ctx.stroke();
        } else if (pt.kind === 'core') {
          ctx.fillStyle = pt.flash > 0 ? COL.vanilla : (open ? COL.urgent : COL.dim);
          ctx.beginPath(); ctx.arc(px, py, pt.r, 0, Math.PI * 2); ctx.fill();
          ctx.fillStyle = open ? COL.yellow : COL.alt;
          ctx.beginPath(); ctx.arc(px, py, pt.r * 0.45 + (open ? Math.sin(t * 8) * 2 : 0), 0, Math.PI * 2); ctx.fill();
        }
      }
      ctx.restore();
    }

    /* ══════════════ 繪製 ══════════════ */
    render(ctx, t) {
      const segNow = this.segAt(this.dist);
      const bY = this.segBoundaryY();
      this.drawBg(ctx, segNow, bY ? bY.y : -1, H, t);
      if (bY) this.drawBg(ctx, bY.next, 0, bY.y, t);
      this.drawIslands(ctx);
      this.drawCanyon(ctx);
      for (const e of this.enemies) if (e.kind === 'boat' || e.kind === 'turret') this.drawEnemy(ctx, e, t);
      this.drawBoss(ctx, t);
      for (const it of this.items) this.drawItem(ctx, it, t);
      for (const e of this.enemies) if (e.kind !== 'boat' && e.kind !== 'turret') this.drawEnemy(ctx, e, t);
      for (const b of this.pb) {
        if (b.kind === 'laser') { ctx.fillStyle = COL.key; ctx.fillRect(b.x - 2, b.y - 14, 4, 28); }
        else if (b.kind === 'ref') { ctx.fillStyle = COL.key; ctx.beginPath(); ctx.arc(b.x, b.y, 6, 0, Math.PI * 2); ctx.fill(); ctx.fillStyle = COL.bg; ctx.beginPath(); ctx.arc(b.x, b.y, 2, 0, Math.PI * 2); ctx.fill(); }
        else if (b.kind === 'shell') {
          ctx.fillStyle = COL.energetic; ctx.beginPath(); ctx.arc(b.x, b.y, b.r, 0, Math.PI * 2); ctx.fill();
          ctx.strokeStyle = COL.yellow; ctx.lineWidth = 3; ctx.beginPath(); ctx.arc(b.x, b.y, b.r + 5, 0, Math.PI * 2); ctx.stroke();
        } else { ctx.fillStyle = COL.yellow; ctx.fillRect(b.x - 2, b.y - 7, 4, 14); }
      }
      if (!this.preview && this.state !== 'over') {
        const p = this.player;
        drawPlayer(ctx, p.x, p.y, t, p.inv, p.shield, p.charging ? p.rage : 0);
      }
      for (const b of this.eb) {
        if (b.bomb) {
          ctx.fillStyle = COL.urgent; ctx.beginPath(); ctx.arc(b.x, b.y, b.r, 0, Math.PI * 2); ctx.fill();
          ctx.strokeStyle = COL.yellow; ctx.lineWidth = 2; ctx.beginPath(); ctx.arc(b.x, b.y, b.r + 3 + Math.sin(t * 20) * 2, 0, Math.PI * 2); ctx.stroke();
        } else {
          ctx.fillStyle = COL.pink; ctx.beginPath(); ctx.arc(b.x, b.y, b.r, 0, Math.PI * 2); ctx.fill();
          ctx.fillStyle = COL.vanilla; ctx.beginPath(); ctx.arc(b.x, b.y, 2, 0, Math.PI * 2); ctx.fill();
        }
      }
      this.drawFx(ctx);
      if (this.flash > 0) {
        ctx.strokeStyle = COL.yellow; ctx.lineWidth = 3;
        for (let i = 0; i < 6; i++) {
          let x = (i + 0.5) * W / 6 + Math.sin(t * 50 + i) * 20, y = 0;
          ctx.beginPath(); ctx.moveTo(x, y);
          while (y < H) { y += 40; x += (Math.random() - 0.5) * 50; ctx.lineTo(x, y); }
          ctx.stroke();
        }
      }
      if (!this.preview) this.drawHud(ctx, t);
    }
    segBoundaryY() {
      for (const s of this.segs) {
        if (s.d0 > this.dist && s.d0 < this.dist + H) return { y: this.sy(s.d0), next: s };
      }
      return null;
    }
    drawBg(ctx, s, y0, y1, t) {
      if (y1 <= y0) return;
      const top = Math.max(0, y0);
      ctx.save();
      ctx.beginPath(); ctx.rect(0, top, W, y1 - top); ctx.clip();
      ctx.fillStyle = s.terrain === 'space' ? COL.bg : COL.deep;
      ctx.fillRect(0, top, W, y1 - top);
      if (s.terrain === 'space') {
        for (const st of this.stars) {
          const yy = (st.y + this.dist * 0.2 * st.z) % H;
          ctx.fillStyle = st.z === 3 ? COL.vanilla : st.z === 2 ? COL.shell : COL.dim;
          ctx.fillRect(st.x, yy, st.z, st.z);
        }
      } else {
        const step = 64;
        const off = this.dist % step;
        ctx.strokeStyle = COL.alt;
        ctx.lineWidth = 2;
        for (let y = -step; y < H + step; y += step) {
          const yy = y + off;
          const row = Math.floor((this.dist - y) / step);
          for (let i = 0; i < 6; i++) {
            const h = ((row * 73856093) ^ (i * 19349663)) >>> 0;
            const x = (h % 1000) / 1000 * W;
            const len = 18 + (h % 26);
            ctx.beginPath();
            ctx.moveTo(x, yy + (h % 50));
            ctx.quadraticCurveTo(x + len / 2, yy + (h % 50) - 5, x + len, yy + (h % 50));
            ctx.stroke();
          }
        }
      }
      ctx.restore();
    }
    drawIslands(ctx) {
      for (const isl of this.islands) {
        const y = this.sy(isl.wd);
        if (y < -isl.ry - 20 || y > H + isl.ry + 20) continue;
        ctx.fillStyle = COL.salmon;
        poly(ctx, isl.pts.map((v, i) => v * (i % 2 ? 1.12 : 1.1)), isl.x, y, 0);
        ctx.fill();
        ctx.fillStyle = COL.sage;
        poly(ctx, isl.pts, isl.x, y, 0);
        ctx.fill();
        ctx.fillStyle = COL.green;
        for (const pm of isl.palms) {
          ctx.beginPath(); ctx.arc(isl.x + pm.ox, y + pm.oy, pm.s, 0, Math.PI * 2); ctx.fill();
        }
      }
    }
    drawCanyon(ctx) {
      const step = 12;
      let any = false;
      const L = [], R = [];
      for (let y = -step; y <= H + step; y += step) {
        const c = this.canyonAt(this.dist + (H - y));
        if (c) any = true;
        L.push([y, c ? c.l : -60]); R.push([y, c ? c.r : W + 60]);
      }
      if (!any) return;
      for (const side of [L, R]) {
        const isL = side === L;
        ctx.fillStyle = COL.alt;
        ctx.beginPath();
        ctx.moveTo(isL ? -10 : W + 10, side[0][0]);
        for (const [y, x] of side) ctx.lineTo(x, y);
        ctx.lineTo(isL ? -10 : W + 10, side[side.length - 1][0]);
        ctx.closePath();
        ctx.fill();
        ctx.strokeStyle = COL.playful;
        ctx.lineWidth = 6;
        ctx.beginPath();
        side.forEach(([y, x], i) => { if (i === 0) ctx.moveTo(x, y); else ctx.lineTo(x, y); });
        ctx.stroke();
        ctx.strokeStyle = COL.salmon;
        ctx.lineWidth = 2;
        ctx.beginPath();
        side.forEach(([y, x], i) => { const xx = x + (isL ? -18 : 18); if (i === 0) ctx.moveTo(xx, y); else ctx.lineTo(xx, y); });
        ctx.stroke();
      }
    }
    drawEnemy(ctx, e, t) {
      const fl = e.flash > 0;
      switch (e.kind) {
        case 'fighter': case 'red': case 'guard':
          drawFighter(ctx, e.x, e.y, fl ? COL.vanilla : e.color, e.ang - Math.PI / 2, false); break;
        case 'heavy': drawFighter(ctx, e.x, e.y, fl ? COL.vanilla : e.color, e.ang - Math.PI / 2, true); break;
        case 'boat': drawBoat(ctx, e.x, e.y, t); if (fl) { ctx.fillStyle = COL.vanilla; ctx.beginPath(); ctx.arc(e.x, e.y, 8, 0, 7); ctx.fill(); } break;
        case 'turret': drawTurret(ctx, e.x, e.y, e.ang, fl ? COL.vanilla : COL.shell); break;
        case 'rock': drawRock(ctx, e, null); break;
        case 'crash': drawRock(ctx, e, COL.energetic); break;
      }
    }
    drawItem(ctx, it, t) {
      const col = it.type === 'POW' ? COL.green : it.type === 'SH' ? COL.blue : COL.yellow;
      const label = { POW: '能', SH: '盾', S: '散', L: '雷', A: '連' }[it.type];
      ctx.fillStyle = col;
      ctx.beginPath(); ctx.arc(it.x, it.y, 15, 0, Math.PI * 2); ctx.fill();
      ctx.strokeStyle = COL.vanilla; ctx.lineWidth = 2;
      ctx.beginPath(); ctx.arc(it.x, it.y, 18 + Math.sin(t * 6) * 2, 0, Math.PI * 2); ctx.stroke();
      ctx.fillStyle = COL.bg;
      ctx.font = '800 15px "Noto Sans TC","Microsoft JhengHei",sans-serif';
      ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
      ctx.fillText(label, it.x, it.y + 1);
    }
    drawFx(ctx) {
      for (const f of this.fx) {
        const k = f.t / f.life;
        if (f.kind === 'boom') {
          ctx.strokeStyle = f.color; ctx.lineWidth = Math.max(1, 6 * (1 - k));
          ctx.beginPath(); ctx.arc(f.x, f.y, f.r * (0.3 + k * 0.7), 0, Math.PI * 2); ctx.stroke();
          ctx.fillStyle = COL.yellow;
          for (let i = 0; i < 6; i++) {
            const a = i * 1.047 + f.x;
            const d = f.r * k * 1.1;
            ctx.fillRect(f.x + Math.cos(a) * d - 2, f.y + Math.sin(a) * d - 2, 4, 4);
          }
        } else if (f.kind === 'blast') {
          ctx.fillStyle = k < 0.3 ? COL.yellow : COL.energetic;
          ctx.beginPath(); ctx.arc(f.x, f.y, f.r * Math.min(1, k * 2.5), 0, Math.PI * 2);
          if (k < 0.5) ctx.fill();
          ctx.strokeStyle = COL.energetic; ctx.lineWidth = 3;
          ctx.beginPath(); ctx.arc(f.x, f.y, f.r * Math.min(1.1, k * 2.5), 0, Math.PI * 2); ctx.stroke();
        } else if (f.kind === 'spark') {
          ctx.strokeStyle = f.color; ctx.lineWidth = 2;
          const d = 4 + k * 8;
          ctx.beginPath(); ctx.moveTo(f.x - d, f.y); ctx.lineTo(f.x + d, f.y); ctx.moveTo(f.x, f.y - d); ctx.lineTo(f.x, f.y + d); ctx.stroke();
        } else if (f.kind === 'graze') {
          ctx.fillStyle = COL.vanilla;
          ctx.fillRect(f.x - 2, f.y - 2 - k * 10, 3, 3);
        } else if (f.kind === 'text') {
          ctx.fillStyle = f.color;
          ctx.font = '800 16px "Noto Sans TC","Microsoft JhengHei",sans-serif';
          ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
          ctx.fillText(f.text, f.x, f.y - k * 30);
        } else if (f.kind === 'warn') {
          if (Math.floor(f.t * 10) % 2 === 0) {
            ctx.fillStyle = COL.urgent;
            ctx.beginPath(); ctx.moveTo(f.x, f.y - 22); ctx.lineTo(f.x + 13, f.y); ctx.lineTo(f.x - 13, f.y); ctx.closePath(); ctx.fill();
          }
        }
      }
    }
    drawHud(ctx, t) {
      const p = this.player;
      const font = (s) => '800 ' + s + 'px "Noto Sans TC","Microsoft JhengHei",sans-serif';
      ctx.fillStyle = COL.bg;
      ctx.fillRect(0, 0, W, 50);
      ctx.fillStyle = COL.alt;
      ctx.fillRect(0, 50, W, 2);
      ctx.textBaseline = 'middle'; ctx.textAlign = 'left';
      ctx.font = font(12);
      ctx.fillStyle = COL.shell;
      ctx.fillText('能量', 12, 16);
      ctx.fillText('憤怒', 12, 36);
      ctx.fillStyle = COL.alt;
      ctx.fillRect(50, 10, 170, 12);
      ctx.fillRect(50, 30, 170, 10);
      ctx.fillStyle = p.energy > 50 ? COL.green : p.energy > 25 ? COL.yellow : (Math.floor(t * 6) % 2 ? COL.red : COL.urgent);
      ctx.fillRect(50, 10, 170 * p.energy / 100, 12);
      ctx.fillStyle = p.rage >= 100 ? (Math.floor(t * 10) % 2 ? COL.energetic : COL.yellow) : COL.energetic;
      ctx.fillRect(50, 30, 170 * p.rage / 100, 10);
      ctx.fillStyle = COL.vanilla;
      ctx.font = font(12);
      ctx.fillText(Math.ceil(p.energy) + '', 226, 16);
      for (let i = 0; i < 3; i++) {
        ctx.strokeStyle = COL.blue; ctx.lineWidth = 2;
        ctx.beginPath(); ctx.arc(262 + i * 18, 16, 6, 0, Math.PI * 2);
        if (i < p.shield) { ctx.fillStyle = COL.blue; ctx.fill(); }
        ctx.stroke();
      }
      ctx.fillStyle = COL.yellow;
      ctx.fillText(WEAPON_NAME[p.weapon] + ' ' + p.lv, 256, 36);
      ctx.textAlign = 'right';
      ctx.fillStyle = COL.vanilla;
      ctx.font = font(18);
      ctx.fillText(String(this.score).padStart(7, '0'), W - 12, 17);
      ctx.font = font(12);
      ctx.fillStyle = COL.shell;
      ctx.fillText('擦彈 ' + this.graze, W - 12, 38);
      /* 航線進度 */
      const prog = clamp(this.dist / this.total, 0, 1);
      ctx.fillStyle = COL.alt;
      ctx.fillRect(W - 8, 60, 4, H - 80);
      for (const s of this.segs) {
        ctx.fillStyle = { sea: COL.brave, isle: COL.sage, canyon: COL.playful, space: COL.violet }[s.terrain];
        const a = s.d0 / this.total, b = s.d1 / this.total;
        ctx.fillRect(W - 8, 60 + (H - 80) * (1 - b), 4, (H - 80) * (b - a) - 1);
      }
      ctx.fillStyle = COL.vanilla;
      ctx.fillRect(W - 12, 60 + (H - 80) * (1 - prog) - 2, 12, 4);
      /* 頭目血條 */
      const b = this.boss;
      if (b && b.state !== 'enter') {
        const core = b.parts.find(q => q.kind === 'core');
        const tot = b.parts.reduce((s, q) => s + q.max, 0), left = b.parts.reduce((s, q) => s + (q.alive ? Math.max(0, q.hp) : 0), 0);
        ctx.fillStyle = COL.alt; ctx.fillRect(60, 60, W - 130, 8);
        ctx.fillStyle = COL.urgent; ctx.fillRect(60, 60, (W - 130) * left / tot, 8);
        ctx.textAlign = 'left'; ctx.fillStyle = COL.red; ctx.font = font(11);
        ctx.fillText(BOSSES[b.type], 12, 64);
        if (core && b.state === 'fight') {
          ctx.fillStyle = b.shield ? COL.energetic : this.coreOpen(b) ? COL.yellow : COL.dim;
          const tip = b.shield ? '護盾展開中，先打掉護衛機' : this.coreOpen(b) ? '弱點露出了' :
            b.type === 'ship' ? '先拆光砲台' : b.type === 'bomber' ? '先打掉四具引擎' : b.type === 'mother' ? '先打掉吸引裝置' : '';
          ctx.textAlign = 'center';
          const tw = ctx.measureText(tip).width + 20;
          const col = ctx.fillStyle;
          ctx.fillStyle = COL.bg; ctx.fillRect(W / 2 - tw / 2, 72, tw, 20);
          ctx.fillStyle = col;
          ctx.fillText(tip, W / 2, 82);
        }
      }
      if (this.banner) {
        ctx.textAlign = 'center';
        ctx.font = font(24);
        ctx.fillStyle = this.banner.warn ? (Math.floor(t * 6) % 2 ? COL.urgent : COL.yellow) : COL.vanilla;
        ctx.fillText(this.banner.text, W / 2, H * 0.36);
      }
    }
  }
  function shuffle(a, r) {
    for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(r() * (i + 1)); const t = a[i]; a[i] = a[j]; a[j] = t; }
    return a;
  }

  /* ══════════════ 元件 ══════════════ */
  const KEYMAP = {
    ArrowLeft: 'left', ArrowRight: 'right', ArrowUp: 'up', ArrowDown: 'down',
    a: 'left', d: 'right', w: 'up', s: 'down', A: 'left', D: 'right', W: 'up', S: 'down',
    z: 'fire', Z: 'fire', j: 'fire', J: 'fire', x: 'special', X: 'special', k: 'special', K: 'special',
    Shift: 'slow'
  };
  let activePlayer = null;

  class SkyRaid extends HTMLElement {
    connectedCallback() {
      if (this._ready) return;
      this._ready = true;
      injectCss();
      this.saveKey = this.getAttribute('save-key') || 'sky-raid-levels';
      this.viewMax = clamp(parseInt(this.getAttribute('view-max'), 10) || 780, 300, 1600);
      this.selSeg = 0;
      this.playing = false;
      this.loadData();
      this.build();
      this.selectLevel(this.data.current);
      this._onKey = (ev) => this.onKey(ev, true);
      this._onKeyUp = (ev) => this.onKey(ev, false);
      this._onResize = () => this.fit();
      window.addEventListener('keydown', this._onKey);
      window.addEventListener('keyup', this._onKeyUp);
      window.addEventListener('resize', this._onResize);
      this._ro = new ResizeObserver(() => this.fit());
      this._ro.observe(this.stageEl);
      this.loop();
    }
    disconnectedCallback() {
      window.removeEventListener('keydown', this._onKey);
      window.removeEventListener('keyup', this._onKeyUp);
      window.removeEventListener('resize', this._onResize);
      if (this._ro) this._ro.disconnect();
      cancelAnimationFrame(this._raf);
      if (activePlayer === this) activePlayer = null;
      this._ready = false;
      this.innerHTML = '';
    }
    loadData() {
      const d = store(this.saveKey);
      if (d && Array.isArray(d.levels) && d.levels.length) {
        this.data = { levels: d.levels.map(normLevel), current: d.current, autoFire: d.autoFire !== false };
      } else {
        this.data = { levels: DEFAULT_LEVELS.map(normLevel), current: null, autoFire: true };
      }
      if (!this.data.levels.some(l => l.id === this.data.current)) this.data.current = this.data.levels[0].id;
    }
    save() {
      clearTimeout(this._saveT);
      this._saveT = setTimeout(() => store(this.saveKey, this.data), 250);
    }
    get lv() { return this.data.levels.find(l => l.id === this.data.current); }

    build() {
      this.innerHTML = '';
      const sh = document.createElement('div');
      sh.className = 'sr-shell';
      const opts = (arr, fmt) => arr.map(v => Array.isArray(v) ? '<option value="' + v[0] + '">' + v[1] + '</option>' : '<option value="' + v + '">' + (fmt ? fmt(v) : v) + '</option>').join('');
      sh.innerHTML = `
<div class="sr-top">
  <div class="sr-title">烈空突擊關卡編輯器</div>
  <button class="sr-btn sr-go sr-edit-only" data-act="play">從頭試玩</button>
  <button class="sr-btn sr-edit-only" data-act="playSeg">從選取段落試玩</button>
  <button class="sr-btn sr-play-only" data-act="restart">重來</button>
  <button class="sr-btn sr-play-only" data-act="stop">回編輯器</button>
  <span class="sr-sep sr-edit-only"></span>
  <button class="sr-btn sr-edit-only" data-act="exportOne">匯出此關</button>
  <button class="sr-btn sr-edit-only" data-act="exportAll">匯出全部</button>
  <button class="sr-btn sr-edit-only" data-act="import">匯入</button>
  <input type="file" accept=".json,application/json">
</div>
<div class="sr-body">
  <div class="sr-route">
    <div class="sr-card sr-wide">
      <h5>航線</h5>
      <div class="sr-segs"></div>
      <div class="sr-row" style="margin-top:8px"><button class="sr-btn sr-sm" data-act="addSeg">新增段落</button><span class="sr-total" style="font-size:.8125rem;color:#86877F;margin-left:auto"></span></div>
    </div>
  </div>
  <div class="sr-stage">
    <canvas class="sr-canvas" tabindex="0"></canvas>
    <p class="sr-under"></p>
    <div class="sr-msgs"></div>
  </div>
  <div class="sr-side">
    <div class="sr-card sr-edit-only">
      <h5>關卡清單</h5>
      <div class="sr-levels"></div>
      <div class="sr-row">
        <button class="sr-btn sr-sm" data-act="newLv">新增</button>
        <button class="sr-btn sr-sm" data-act="dupLv">複製</button>
        <button class="sr-btn sr-sm" data-act="upLv">上移</button>
        <button class="sr-btn sr-sm sr-warn" data-act="delLv">刪除</button>
      </div>
    </div>
    <div class="sr-card sr-wide sr-edit-only">
      <h5>關卡設定</h5>
      <label class="sr-field"><span>名稱</span><input data-set="name" maxlength="30"></label>
      <label class="sr-field"><span>亂數種子</span><input data-set="seed" inputmode="numeric"><button class="sr-btn sr-xs" data-act="dice" type="button">換一個</button></label>
      <label class="sr-field"><span>能量消耗</span><select data-set="drain">${opts(DRAINS)}</select></label>
      <label class="sr-field"><span>射擊方式</span><select data-set="autoFire"><option value="1">自動射擊</option><option value="0">按鍵射擊</option></select></label>
    </div>
    <div class="sr-card">
      <h5>操作方式</h5>
      <ul class="sr-keys">
        <li><kbd>←</kbd><kbd>→</kbd><kbd>↑</kbd><kbd>↓</kbd> 或 <kbd>W</kbd><kbd>A</kbd><kbd>S</kbd><kbd>D</kbd> 移動</li>
        <li>按住 <kbd>Shift</kbd> 慢速移動，方便擦彈</li>
        <li class="sr-af-on">自動射擊；按住 <kbd>Z</kbd> 停火並累積憤怒值，放開發射大砲彈</li>
        <li class="sr-af-off">點按 <kbd>Z</kbd> 射擊；按住超過半秒改為累積憤怒值，放開發射大砲彈</li>
        <li><kbd>X</kbd> 特殊攻擊：消耗 20 能量清除全畫面子彈</li>
        <li class="sr-play-only"><kbd>空白鍵</kbd> 暫停，<kbd>R</kbd> 重來，<kbd>Esc</kbd> 回編輯器</li>
      </ul>
    </div>
    <div class="sr-card">
      <h5>道具</h5>
      <div class="sr-legend">
        <i style="background:#71CD76">能</i><span>補充能量</span>
        <i style="background:#5DBAE8">盾</i><span>防護罩，可擋三發子彈</span>
        <i style="background:#E3D322">散</i><span>武器道具，射它可以切換散彈、雷射、連射</span>
      </div>
      <p style="font-size:.8125rem;color:#86877F;margin:8px 0 0">被打中後短暫無敵，這段時間碰到的子彈會反彈回去。</p>
    </div>
  </div>
</div>`;
      this.appendChild(sh);
      this.shell = sh;
      this.segsEl = sh.querySelector('.sr-segs');
      this.stageEl = sh.querySelector('.sr-stage');
      this.canvas = sh.querySelector('canvas.sr-canvas');
      this.ctx = this.canvas.getContext('2d');
      this.underEl = sh.querySelector('.sr-under');
      this.msgsEl = sh.querySelector('.sr-msgs');
      this.levelsEl = sh.querySelector('.sr-levels');
      this.fileEl = sh.querySelector('input[type=file]');
      this.totalEl = sh.querySelector('.sr-total');
      this._opts = opts;
      sh.addEventListener('click', (ev) => {
        const b = ev.target.closest('[data-act]');
        if (b && sh.contains(b)) { ev.stopPropagation(); this.act(b.getAttribute('data-act'), b); }
      });
      sh.querySelectorAll('[data-set]').forEach(el => {
        el.addEventListener(el.tagName === 'INPUT' ? 'input' : 'change', () => this.setField(el.getAttribute('data-set'), el.value));
      });
      this.fileEl.addEventListener('change', () => this.importFile());
    }
    setField(f, v) {
      const L = this.lv;
      if (f === 'name') { L.name = v.trim() || '未命名關卡'; this.renderList(); }
      else if (f === 'seed') { const n = parseInt(v, 10); if (n >= 0) { L.seed = n % 1000000; this.rebuildPreview(); } }
      else if (f === 'drain') L.drain = +v;
      else if (f === 'autoFire') { this.data.autoFire = v === '1'; this.syncAuto(); }
      this.save();
    }
    syncAuto() {
      const on = this.data.autoFire;
      this.shell.querySelectorAll('.sr-af-on').forEach(e => { e.style.display = on ? '' : 'none'; });
      this.shell.querySelectorAll('.sr-af-off').forEach(e => { e.style.display = on ? 'none' : ''; });
    }
    syncSettings() {
      const L = this.lv;
      this.shell.querySelector('[data-set="name"]').value = L.name;
      this.shell.querySelector('[data-set="seed"]').value = L.seed;
      this.shell.querySelector('[data-set="drain"]').value = String(L.drain);
      this.shell.querySelector('[data-set="autoFire"]').value = this.data.autoFire ? '1' : '0';
      this.syncAuto();
    }
    renderList() {
      this.levelsEl.innerHTML = '';
      this.data.levels.forEach((l, i) => {
        const b = document.createElement('button');
        b.type = 'button';
        b.className = 'sr-lv' + (l.id === this.data.current ? ' sr-sel' : '');
        b.textContent = (i + 1) + '. ' + l.name;
        b.addEventListener('click', () => this.selectLevel(l.id));
        this.levelsEl.appendChild(b);
      });
    }
    renderSegs() {
      const L = this.lv, o = this._opts;
      const chip = { sea: COL.brave, isle: COL.sage, canyon: COL.playful, space: COL.violet };
      let html = '';
      L.segs.forEach((s, i) => {
        let extra = '';
        if (s.terrain === 'isle') extra = '<label class="sr-field"><span>島嶼</span><select data-seg="isle">' + o(ISLE_OPT) + '</select></label>';
        else if (s.terrain === 'canyon') extra = '<label class="sr-field"><span>最窄</span><select data-seg="narrow">' + o(NARROW_OPT) + '</select></label>';
        else if (s.terrain === 'space') extra = '<label class="sr-field"><span>隕石</span><select data-seg="rock">' + o(ROCK_SIZE) + '</select></label><label class="sr-field"><span>速度</span><select data-seg="speed">' + o(ROCK_SPEED) + '</select></label>';
        html += '<div class="sr-seg' + (i === this.selSeg ? ' sr-sel' : '') + '" data-i="' + i + '">' +
          '<div class="sr-seg-head"><b>第 ' + (i + 1) + ' 段</b><span class="sr-chip" style="background:' + chip[s.terrain] + '">' + TERRAINS[s.terrain] + '</span>' +
          '<span class="sr-tools"><button class="sr-btn sr-xs" data-act="segUp" data-i="' + i + '">上移</button><button class="sr-btn sr-xs" data-act="segDown" data-i="' + i + '">下移</button><button class="sr-btn sr-xs sr-warn" data-act="segDel" data-i="' + i + '">刪除</button></span></div>' +
          '<div class="sr-grid">' +
          '<label class="sr-field"><span>地形</span><select data-seg="terrain">' + o(Object.keys(TERRAINS).map(k => [k, TERRAINS[k]])) + '</select></label>' +
          '<label class="sr-field"><span>長度</span><select data-seg="len">' + o(LENS, v => v + ' 秒') + '</select></label>' +
          '<label class="sr-field"><span>敵人</span><select data-seg="dens">' + o(DENS) + '</select></label>' +
          extra + '</div></div>';
      });
      html += '<div class="sr-seg sr-boss' + (this.selSeg === -1 ? ' sr-sel' : '') + '" data-i="-1">' +
        '<div class="sr-seg-head"><b>頭目</b></div><div class="sr-grid">' +
        '<label class="sr-field"><span>種類</span><select data-boss="boss">' + o(Object.keys(BOSSES).map(k => [k, BOSSES[k]])) + '</select></label>' +
        '<label class="sr-field"><span>強度</span><select data-boss="power">' + o(POWERS) + '</select></label>' +
        '</div></div>';
      this.segsEl.innerHTML = html;
      this.segsEl.querySelectorAll('.sr-seg').forEach(card => {
        const i = +card.getAttribute('data-i');
        card.addEventListener('click', (ev) => {
          if (ev.target.closest('select,button')) return;
          this.selSeg = i; this.markSel(); this.rebuildPreview();
        });
        card.querySelectorAll('[data-seg]').forEach(sel => {
          const f = sel.getAttribute('data-seg');
          sel.value = String(L.segs[i][f]);
          sel.addEventListener('focus', () => { if (this.selSeg !== i) { this.selSeg = i; this.markSel(); this.rebuildPreview(); } });
          sel.addEventListener('change', () => {
            const v = sel.value;
            L.segs[i][f] = (f === 'len' || f === 'dens') ? +v : v;
            this.selSeg = i;
            this.save();
            if (f === 'terrain') this.renderSegs(); else this.markSel();
            this.rebuildPreview();
            this.renderTotal();
          });
        });
        card.querySelectorAll('[data-boss]').forEach(sel => {
          const f = sel.getAttribute('data-boss');
          sel.value = String(L[f]);
          sel.addEventListener('change', () => {
            L[f] = f === 'power' ? +sel.value : sel.value;
            this.selSeg = -1; this.markSel(); this.save(); this.rebuildPreview();
          });
        });
      });
      this.renderTotal();
    }
    markSel() { this.segsEl.querySelectorAll('.sr-seg').forEach(c => c.classList.toggle('sr-sel', +c.getAttribute('data-i') === this.selSeg)); }
    renderTotal() {
      const sec = this.lv.segs.reduce((s, g) => s + g.len, 0);
      this.totalEl.textContent = '共 ' + this.lv.segs.length + ' 段，約 ' + sec + ' 秒，再加頭目戰';
    }
    selectLevel(id) {
      if (this.playing) this.stopPlay();
      this.data.current = id;
      this.selSeg = 0;
      this.delArm = false;
      this.renderList();
      this.renderSegs();
      this.syncSettings();
      this.rebuildPreview();
      this.save();
    }
    rebuildPreview() {
      if (this.playing) return;
      const L = this.lv;
      if (this.selSeg >= L.segs.length) this.selSeg = L.segs.length - 1;
      this.game = this.selSeg === -1 ? new Game(L, { preview: true, previewBoss: true }) : new Game(L, { preview: true, startSeg: this.selSeg });
      this.underEl.textContent = this.selSeg === -1 ? '預覽：' + BOSSES[L.boss] + '（砲台配置依種子組合）' : '預覽：第 ' + (this.selSeg + 1) + ' 段　' + TERRAINS[L.segs[this.selSeg].terrain];
    }
    fit() {
      const availW = Math.max(240, this.stageEl.clientWidth - 6);
      const availH = Math.max(320, Math.min(this.viewMax, window.innerHeight - 120));
      let h = Math.min(availH, availW * H / W);
      const w = Math.floor(h * W / H);
      h = Math.floor(w * H / W);
      const dpr = window.devicePixelRatio || 1;
      this.canvas.style.width = w + 'px';
      this.canvas.style.height = h + 'px';
      this.canvas.width = Math.round(w * dpr);
      this.canvas.height = Math.round(h * dpr);
      this.scale = w / W * dpr;
    }
    loop() {
      let last = performance.now();
      const step = (now) => {
        if (!this._ready) return;
        const dt = Math.min(0.05, (now - last) / 1000);
        last = now;
        const g = this.game;
        if (g) {
          const before = g.state;
          if (!this.paused) g.update(dt);
          if (this.playing && before !== g.state && (g.state === 'win' || g.state === 'over')) this.endT = 0;
          const ctx = this.ctx;
          ctx.setTransform(this.scale, 0, 0, this.scale, 0, 0);
          g.render(ctx, now / 1000);
          if (this.playing) this.drawOverlay(ctx, g);
        }
        this._raf = requestAnimationFrame(step);
      };
      this.fit();
      this._raf = requestAnimationFrame(step);
    }
    drawOverlay(ctx, g) {
      let title = null, color = COL.yellow, lines = [];
      if (this.paused) { title = '暫停中'; lines = ['空白鍵繼續，Esc 回編輯器']; }
      else if (g.state === 'win') {
        title = '任務完成！'; color = COL.green;
        lines = ['分數 ' + g.score, '擦彈 ' + g.graze + ' 次　擊落 ' + g.kills + ' 架', '剩餘能量 ' + Math.ceil(g.player.energy) + '　用時 ' + g.t.toFixed(1) + ' 秒', 'Enter 再玩一次，Esc 回編輯器'];
      } else if (g.state === 'over') {
        title = '能量耗盡'; color = COL.red;
        lines = ['分數 ' + g.score + '　擦彈 ' + g.graze + ' 次', 'Enter 或 R 重來，Esc 回編輯器'];
      }
      if (!title) return;
      const bw = 380, bh = 90 + lines.length * 28, bx = (W - bw) / 2, by = (H - bh) / 2;
      ctx.fillStyle = COL.alt; ctx.fillRect(bx, by, bw, bh);
      ctx.strokeStyle = color; ctx.lineWidth = 3; ctx.strokeRect(bx, by, bw, bh);
      ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
      ctx.fillStyle = color; ctx.font = '800 28px "Noto Sans TC","Microsoft JhengHei",sans-serif';
      ctx.fillText(title, W / 2, by + 42);
      ctx.fillStyle = COL.vanilla; ctx.font = '700 16px "Noto Sans TC","Microsoft JhengHei",sans-serif';
      lines.forEach((l, i) => ctx.fillText(l, W / 2, by + 86 + i * 28));
    }
    act(a, btn) {
      const L = this.lv;
      if (a !== 'delLv') this.disarm();
      const i = btn && btn.hasAttribute('data-i') ? +btn.getAttribute('data-i') : -1;
      switch (a) {
        case 'play': this.startPlay(0); break;
        case 'playSeg': this.startPlay(this.selSeg < 0 ? L.segs.length - 1 : this.selSeg, this.selSeg < 0); break;
        case 'restart': this.startPlay(this._lastStart || 0, this._lastBoss); break;
        case 'stop': this.stopPlay(); break;
        case 'dice': L.seed = Math.floor(Math.random() * 999999) + 1; this.syncSettings(); this.save(); this.rebuildPreview(); break;
        case 'addSeg': {
          if (L.segs.length >= 20) { this.msg('最多二十段。', 'warning'); break; }
          const last = L.segs[L.segs.length - 1];
          L.segs.push(normSeg({ terrain: last ? last.terrain : 'sea', len: 20, dens: 1 }));
          this.selSeg = L.segs.length - 1;
          this.renderSegs(); this.save(); this.rebuildPreview();
          break;
        }
        case 'segUp': case 'segDown': {
          const j = a === 'segUp' ? i - 1 : i + 1;
          if (j < 0 || j >= L.segs.length) break;
          const t = L.segs[i]; L.segs[i] = L.segs[j]; L.segs[j] = t;
          this.selSeg = j; this.renderSegs(); this.save(); this.rebuildPreview();
          break;
        }
        case 'segDel':
          if (L.segs.length <= 1) { this.msg('至少要保留一段航線。', 'warning'); break; }
          L.segs.splice(i, 1);
          this.selSeg = Math.min(i, L.segs.length - 1);
          this.renderSegs(); this.save(); this.rebuildPreview();
          break;
        case 'exportOne': download(safeName(L.name) + '.json', JSON.stringify({ format: 'sky-raid', levels: [this.pack(L)] }, null, 1)); break;
        case 'exportAll': download('sky-raid-levels.json', JSON.stringify({ format: 'sky-raid', levels: this.data.levels.map(l => this.pack(l)) }, null, 1)); break;
        case 'import': this.fileEl.value = ''; this.fileEl.click(); break;
        case 'newLv': {
          const n = normLevel({ name: '新關卡 ' + (this.data.levels.length + 1), seed: Math.floor(Math.random() * 999999) + 1, segs: [{ terrain: 'sea', len: 20, dens: 1 }] });
          this.data.levels.push(n); this.selectLevel(n.id); break;
        }
        case 'dupLv': {
          const n = normLevel(Object.assign({}, this.pack(L), { id: null, name: L.name + ' 複本' }));
          this.data.levels.splice(this.data.levels.indexOf(L) + 1, 0, n); this.selectLevel(n.id); break;
        }
        case 'upLv': {
          const k = this.data.levels.indexOf(L);
          if (k > 0) { this.data.levels.splice(k, 1); this.data.levels.splice(k - 1, 0, L); this.renderList(); this.save(); }
          break;
        }
        case 'delLv':
          if (this.data.levels.length <= 1) { this.msg('至少要保留一個關卡。', 'warning'); break; }
          if (!this.delArm) {
            this.delArm = true; btn.textContent = '再按一次刪除';
            clearTimeout(this._delT); this._delT = setTimeout(() => this.disarm(), 2500);
            break;
          }
          {
            const k = this.data.levels.indexOf(L);
            this.data.levels.splice(k, 1); this.disarm();
            this.selectLevel(this.data.levels[Math.max(0, k - 1)].id);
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
    pack(l) { return { name: l.name, seed: l.seed, boss: l.boss, power: l.power, drain: l.drain, segs: l.segs.map(s => Object.assign({}, s)) }; }
    importFile() {
      const f = this.fileEl.files && this.fileEl.files[0];
      if (!f) return;
      const rd = new FileReader();
      rd.onload = () => {
        let list = [];
        try {
          const j = JSON.parse(rd.result);
          list = Array.isArray(j) ? j : Array.isArray(j.levels) ? j.levels : j.segs ? [j] : [];
        } catch (e) { list = []; }
        if (!list.length) { this.msg('這個檔案裡找不到關卡。', 'danger'); return; }
        let last = null;
        for (const o of list) { const n = normLevel(Object.assign({}, o, { id: null })); this.data.levels.push(n); last = n; }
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
    startPlay(seg, boss) {
      if (activePlayer && activePlayer !== this) activePlayer.stopPlay();
      activePlayer = this;
      this._lastStart = seg; this._lastBoss = !!boss;
      this.playing = true;
      this.paused = false;
      this.shell.classList.add('sr-playing');
      const L = this.lv;
      this.game = new Game(L, { startSeg: seg, autoFire: this.data.autoFire });
      if (boss) { this.game.dist = this.game.total; this.game.state = 'boss'; this.game.bossT = 1.5; }
      this.underEl.textContent = L.name;
      this.fit();
      this.canvas.focus({ preventScroll: true });
    }
    stopPlay() {
      this.playing = false;
      this.paused = false;
      if (activePlayer === this) activePlayer = null;
      this.shell.classList.remove('sr-playing');
      this.fit();
      this.rebuildPreview();
    }
    onKey(ev, down) {
      const tag = (ev.target && ev.target.tagName) || '';
      if (tag === 'INPUT' || tag === 'SELECT' || tag === 'TEXTAREA') return;
      if (!this.playing || activePlayer !== this) return;
      const g = this.game;
      if (down && ev.key === 'Escape') { ev.preventDefault(); this.stopPlay(); return; }
      if (down && (ev.key === 'r' || ev.key === 'R')) { ev.preventDefault(); this.startPlay(this._lastStart, this._lastBoss); return; }
      if (down && ev.key === 'Enter' && (g.state === 'win' || g.state === 'over')) { ev.preventDefault(); this.startPlay(this._lastStart, this._lastBoss); return; }
      if (down && ev.key === ' ') { ev.preventDefault(); if (g.state !== 'win' && g.state !== 'over') this.paused = !this.paused; return; }
      const k = KEYMAP[ev.key];
      if (!k) return;
      ev.preventDefault();
      if (down) { if (!ev.repeat) g.keyDown(k); } else g.keyUp(k);
    }
  }

  SkyRaid.Game = Game;
  customElements.define('sky-raid', SkyRaid);
  global.SkyRaid = SkyRaid;
})(window);
