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

  if (customElements.get('block-td')) return;

  /* ── 色票 ── */
  const COL = {
    bg: '#0C0D0C', alt: '#2D2D2D', shell: '#C6C7BD', vanilla: '#DBEDD8', yellow: '#E3D322',
    pink: '#FF91D7', red: '#EF6661', green: '#71CD76', blue: '#5DBAE8', brave: '#4F8BFF',
    violet: '#B484E8', key: '#51DBCF', calm: '#A3C4BC', quiet: '#8EA4DE', sage: '#96AE76',
    playful: '#FFA987', urgent: '#FF2E63', energetic: '#B6FF00', dreamy: '#C394CD', salmon: '#FFC88A',
    deep: '#151615', line: '#1C1D1C', dim: '#86877F'
  };
  const INF = 1e9;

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
  function rr(r, a, b) { return a + (b - a) * r(); }
  function ri(r, a, b) { return Math.floor(a + (b - a + 1) * r()); }
  function pick(r, arr) { return arr[Math.floor(r() * arr.length)]; }
  function uid() { return 'B' + Date.now().toString(36) + Math.floor(Math.random() * 1e6).toString(36); }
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

  /* ── 方塊 ── */
  const SHAPES = {
    I: { cells: [[0, 0], [1, 0], [2, 0], [3, 0]], color: COL.key },
    O: { cells: [[0, 0], [1, 0], [0, 1], [1, 1]], color: COL.yellow },
    T: { cells: [[0, 0], [1, 0], [2, 0], [1, 1]], color: COL.violet },
    S: { cells: [[1, 0], [2, 0], [0, 1], [1, 1]], color: COL.green },
    Z: { cells: [[0, 0], [1, 0], [1, 1], [2, 1]], color: COL.red },
    J: { cells: [[0, 0], [0, 1], [1, 1], [2, 1]], color: COL.brave },
    L: { cells: [[2, 0], [0, 1], [1, 1], [2, 1]], color: COL.playful }
  };
  const SHAPE_KEYS = Object.keys(SHAPES);
  function shapeCells(key, rot) {
    let c = SHAPES[key].cells.map(p => p.slice());
    for (let i = 0; i < (rot & 3); i++) c = c.map(([x, y]) => [-y, x]);
    const mx = Math.min(...c.map(p => p[0])), my = Math.min(...c.map(p => p[1]));
    return c.map(([x, y]) => [x - mx, y - my]);
  }

  /* ── 砲塔 ── */
  const TOWERS = {
    mg: { name: '機關槍', cost: 50, color: COL.vanilla, air: true, range: [3.5, 3.6, 3.8], dmg: [7, 9, 11], rate: [6, 9, 13], desc: '射速快、傷害低，怕護甲；打得到飛行敵人。' },
    cannon: { name: '砲塔', cost: 80, color: COL.salmon, air: false, range: [3.2, 3.3, 3.5], dmg: [36, 62, 100], rate: [0.8, 0.9, 1.05], desc: '傷害高、射速慢，剋護甲；打不到飛行敵人。' },
    bolt: { name: '落雷區', cost: 100, color: COL.yellow, air: true, range: [3, 3.2, 3.5], dmg: [30, 38, 50], rate: [1 / 2.6, 1 / 2.3, 1 / 2], bolts: [3, 5, 7], desc: '範圍攻擊，一次劈下多道雷；打得到飛行敵人。' },
    frost: { name: '冰霜區', cost: 70, color: COL.blue, air: false, range: [2.5, 2.7, 3], slow: [0.3, 0.45, 0.6], desc: '範圍減速，滿級時會把敵人凍住幾秒。' },
    curse: { name: '詛咒區', cost: 60, color: COL.dreamy, air: false, range: [2.5, 2.7, 3], curse: [0.3, 0.5, 0.7], desc: '削弱破牆者敲牆的速度，是堵死時的保險。' },
    support: { name: '輔助塔', cost: 90, color: COL.green, air: false, range: [1.6, 2.2, 2.8], buffDmg: [0.15, 0.25, 0.35], buffRate: [0.1, 0.15, 0.2], desc: '不攻擊，加強光環內其他砲塔的傷害與射速。' }
  };
  const TOWER_KEYS = Object.keys(TOWERS);
  function upCost(type, lv) { const c = TOWERS[type].cost; return lv === 1 ? Math.round(c * 0.9) : Math.round(c * 1.5); }

  /* ── 零件 ── */
  const RARITY = ['普通', '稀有', '傳說'];
  const RARITY_COL = [COL.shell, COL.blue, COL.yellow];
  const PARTS = {
    dmg: { name: '傷害', v: [0.12, 0.25, 0.5], fmt: v => '傷害 +' + Math.round(v * 100) + '%' },
    rate: { name: '射速', v: [0.1, 0.2, 0.35], fmt: v => '射速 +' + Math.round(v * 100) + '%' },
    range: { name: '射程', v: [0.1, 0.2, 0.35], fmt: v => '射程 +' + Math.round(v * 100) + '%' },
    pierce: { name: '破甲', v: [3, 6, 12], fmt: v => '無視護甲 ' + v + ' 點' },
    slayer: { name: '屠戮', v: [0.25, 0.5, 1], fmt: v => '對破牆者與頭目傷害 +' + Math.round(v * 100) + '%' },
    chill: { name: '寒意', v: [0.1, 0.15, 0.25], fmt: v => '命中時減速 ' + Math.round(v * 100) + '%' },
    fort: { name: '加固', v: [0.5, 1, 2], fmt: v => '所在平台耐久 +' + Math.round(v * 100) + '%' },
    medic: { name: '獵醫', v: [1, 1, 1], fmt: () => '優先攻擊治療兵' }
  };
  const PART_KEYS = Object.keys(PARTS);
  const DIMINISH = [1, 0.6, 0.3, 0.2];

  /* ── 敵人 ── */
  const ENEMIES = {
    inf: { name: '步兵', hp: 60, spd: 1.6, armor: 0, lives: 1, gold: 6, r: 0.28, color: COL.shell },
    run: { name: '疾行者', hp: 35, spd: 2.6, armor: 0, lives: 1, gold: 5, r: 0.25, color: COL.yellow },
    heavy: { name: '重甲兵', hp: 120, spd: 1.1, armor: 6, lives: 2, gold: 12, r: 0.33, color: COL.calm },
    split: { name: '分裂者', hp: 90, spd: 1.5, armor: 0, lives: 1, gold: 8, r: 0.3, color: COL.sage },
    mini: { name: '分裂體', hp: 25, spd: 2, armor: 0, lives: 1, gold: 2, r: 0.18, color: COL.sage },
    heal: { name: '治療兵', hp: 80, spd: 1.5, armor: 0, lives: 1, gold: 10, r: 0.28, color: COL.green },
    dig: { name: '掘洞者', hp: 90, spd: 1.6, armor: 2, lives: 1, gold: 10, r: 0.3, color: COL.salmon },
    swarm: { name: '蜂群', hp: 20, spd: 2, armor: 0, lives: 1, gold: 3, r: 0.2, color: COL.pink, air: true },
    ship: { name: '重甲飛艇', hp: 220, spd: 0.9, armor: 8, lives: 2, gold: 18, r: 0.38, color: COL.violet, air: true },
    breaker: { name: '破牆者', hp: 600, spd: 0.9, armor: 5, lives: 5, gold: 60, r: 0.42, color: COL.red },
    guard: { name: '盾衛兵', hp: 75, spd: 1.3, armor: 0, lives: 1, gold: 10, r: 0.3, color: COL.brave },
    drum: { name: '戰鼓手', hp: 90, spd: 1.5, armor: 0, lives: 1, gold: 10, r: 0.28, color: COL.playful },
    lurk: { name: '潛伏者', hp: 70, spd: 1.8, armor: 0, lives: 1, gold: 9, r: 0.28, color: COL.quiet },
    larva: { name: '幼蟲', hp: 30, spd: 1.8, armor: 0, lives: 1, gold: 1, r: 0.18, color: COL.pink },
    boss: { name: '鑽地巨獸', hp: 3000, spd: 0.6, armor: 6, lives: 0, gold: 300, r: 0.6, color: COL.urgent, wall: 120 },
    queen: { name: '蟲后', hp: 2600, spd: 0.65, armor: 3, lives: 0, gold: 300, r: 0.6, color: COL.pink, wall: 100 },
    golem: { name: '雷霆巨像', hp: 3200, spd: 0.5, armor: 9, lives: 0, gold: 300, r: 0.6, color: COL.yellow, wall: 150 },
    warden: { name: '晶盾守衛', hp: 2300, spd: 0.6, armor: 5, lives: 0, gold: 300, r: 0.6, color: COL.key, wall: 100 },
    dragon: { name: '風暴飛龍', hp: 1700, spd: 0.7, armor: 3, lives: 0, gold: 300, r: 0.6, color: COL.violet, air: true }
  };
  const WAVE_TYPES = ['inf', 'run', 'heavy', 'split', 'heal', 'dig', 'guard', 'drum', 'lurk', 'swarm', 'ship'];
  const BOSS_TYPES = ['boss', 'queen', 'golem', 'warden', 'dragon'];
  const isBoss = type => BOSS_TYPES.indexOf(type) >= 0;
  /* 會打牆的敵人：破牆者與走地面的首領 */
  const hitsWall = type => type === 'breaker' || (isBoss(type) && !ENEMIES[type].air);

  /* ── 首領能力的數值 ──
     first：第一次施放前的秒數；every：之後的間隔；cast：停下來準備的秒數（飛龍不會停）。 */
  const SKILL = {
    queen: { first: 5, every: 8, cast: 1.5, eggs: 3, rageEggs: 5, cap: 25 },
    golem: { first: 6, every: 10, cast: 1.5, radius: 3.2, rageRadius: 5, stun: 3 },
    warden: { first: 3, every: 13, cast: 1, radius: 3.5, self: 30, ally: 5, last: 8 },
    dragon: { first: 5, every: 6, cast: 0, drop: 2, dash: 2, dashMul: 2.6 }
  };
  const GUARD_HITS = 8;
  const DRUM = { radius: 2.5, haste: 0.35 };
  /* 潛伏者：出現前倒數 wait 秒，出現的格子離每個出口都超過 away 格 */
  const LURK = { wait: 3, away: 10 };

  /* ── 全局優勢 ── */
  const ADVS = [
    { id: 'gold', cat: 'econ', name: '軍費充足', desc: '起始金幣 +150', fn: (m, g) => { g.gold += 150; } },
    { id: 'interest', cat: 'econ', name: '利息', desc: '每波結束時，存款有 8% 利息（最多 60）', fn: m => { m.interest = 0.08; } },
    { id: 'bounty', cat: 'econ', name: '懸賞', desc: '擊殺金幣 +30%', fn: m => { m.bounty *= 1.3; } },
    { id: 'free', cat: 'build', name: '物資補給', desc: '每波多送一塊平台', fn: m => { m.free += 1; } },
    { id: 'hp', cat: 'build', name: '強化建材', desc: '平台耐久 +50%', fn: m => { m.platHp *= 1.5; } },
    { id: 'offer', cat: 'build', name: '多一點選擇', desc: '平台多一個選項', fn: m => { m.offer += 1; } },
    { id: 'skip', cat: 'build', name: '免費換貨', desc: '每波第一次跳過免費', fn: m => { m.freeSkip = true; } },
    { id: 'mg2', cat: 'tower', name: '速射工法', desc: '機關槍一蓋就是二級', fn: m => { m.lv2.mg = true; } },
    { id: 'can2', cat: 'tower', name: '重砲工法', desc: '砲塔一蓋就是二級', fn: m => { m.lv2.cannon = true; } },
    { id: 'rare', cat: 'tower', name: '神秘零件', desc: '開局送一個稀有零件', fn: (m, g) => { g.addPart(g.rollPart(1)); } },
    { id: 'slot', cat: 'tower', name: '擴充插槽', desc: '每座砲塔多一個插槽', fn: m => { m.slot += 1; } },
    { id: 'aura', cat: 'tower', name: '廣域光環', desc: '輔助塔光環範圍 +1 格', fn: m => { m.aura += 1; } },
    { id: 'mark', cat: 'tower', name: '祝福平台', desc: '每塊平台隨機出現一個標示，蓋在上面的砲塔直接升一級，或範圍直接增加一格', fn: (m, g) => { m.marks = true; g.offers.forEach(o => g.markOffer(o)); } },
    { id: 'loot', cat: 'gamble', name: '賭徒', desc: '破牆者多掉一個零件', fn: m => { m.lootPlus += 1; } },
    { id: 'slowbreak', cat: 'gamble', name: '堅固地基', desc: '破牆者敲牆速度 -25%', fn: m => { m.wallDps *= 0.75; } },
    { id: 'slow', cat: 'control', name: '泥濘', desc: '所有敵人速度 -10%', fn: m => { m.enemySpd *= 0.9; } },
    { id: 'life', cat: 'control', name: '城牆', desc: '基地生命 +5', fn: (m, g) => { g.lives += 5; g.maxLives += 5; } },
    { id: 'c_gold', cat: 'cost', name: '戰爭債券', desc: '起始金幣加倍', cost: '基地生命減半', fn: (m, g) => { g.gold *= 2; g.lives = Math.max(1, Math.ceil(g.lives / 2)); g.maxLives = Math.max(1, Math.ceil(g.maxLives / 2)); } },
    { id: 'c_loot', cat: 'cost', name: '亡命之徒', desc: '破牆者掉寶翻倍', cost: '每次堵死多出一隻破牆者', fn: m => { m.lootMul = 2; m.breakerPlus = 1; } },
    { id: 'c_plat', cat: 'cost', name: '廉價建材', desc: '每波多送兩塊平台', cost: '平台耐久 -30%', fn: m => { m.free += 2; m.platHp *= 0.7; } },
    { id: 'c_cheap', cat: 'cost', name: '偷工減料', desc: '砲塔造價 -30%', cost: '敵人血量 +15%', fn: m => { m.towerCost *= 0.7; m.enemyHp *= 1.15; } },
    { id: 'c_life', cat: 'cost', name: '堅守', desc: '基地生命 +10', cost: '起始金幣 -50%', fn: (m, g) => { g.lives += 10; g.maxLives += 10; g.gold = Math.round(g.gold / 2); } }
  ];
  const ADV_CATS = ['econ', 'build', 'tower', 'gamble', 'control'];

  /* ── 地圖預設 ── */
  function blankMap(w, h) {
    const rows = [];
    for (let y = 0; y < h; y++) {
      let r = '';
      for (let x = 0; x < w; x++) {
        if (x === 0 && y === Math.floor(h / 2)) r += 'S';
        else if (x === w - 1 && y === Math.floor(h / 2)) r += 'E';
        else r += '.';
      }
      rows.push(r);
    }
    return rows;
  }
  function mapPlains() {
    const w = 36, h = 20, g = [];
    for (let y = 0; y < h; y++) g.push(new Array(w).fill('.'));
    g[10][0] = 'S'; g[9][35] = 'E';
    const rocks = [[6, 3], [6, 4], [7, 3], [13, 15], [14, 15], [14, 16], [20, 2], [21, 2], [21, 3], [27, 13], [27, 14], [28, 14], [31, 5], [32, 5]];
    for (const [x, y] of rocks) g[y][x] = '#';
    for (let x = 0; x < 3; x++) for (const y of [9, 11]) g[y][x] = 'x';
    for (let y = 7; y <= 12; y++) for (let x = 33; x < 36; x++) if (g[y][x] === '.') g[y][x] = 'x';
    return g.map(r => r.join(''));
  }
  function mapTwin() {
    const w = 36, h = 20, g = [];
    for (let y = 0; y < h; y++) g.push(new Array(w).fill('.'));
    g[3][0] = 'S'; g[16][0] = 'S'; g[10][35] = 'E';
    for (let y = 8; y <= 11; y++) for (let x = 15; x <= 17; x++) g[y][x] = '#';
    for (const [x, y] of [[8, 1], [8, 18], [24, 5], [24, 14], [29, 9]]) g[y][x] = '#';
    for (let y = 8; y <= 12; y++) for (let x = 32; x < 36; x++) if (g[y][x] === '.') g[y][x] = 'x';
    return g.map(r => r.join(''));
  }
  /* ── 波次自動產生 ── */
  function autoWaves(seed) {
    const r = mulberry((seed * 2654435761) >>> 0);
    const v = (a, b) => ri(r, a, b);
    return [
      [{ type: 'inf', n: v(8, 10), gap: 1, gate: -1, at: 0 }],
      [{ type: 'inf', n: v(8, 10), gap: 0.8, gate: -1, at: 0 }, { type: 'run', n: v(5, 7), gap: 0.5, gate: -1, at: 6 }],
      [{ type: 'heavy', n: v(3, 5), gap: 1.5, gate: -1, at: 0 }, { type: 'inf', n: v(6, 8), gap: 0.8, gate: -1, at: 2 }, { type: 'swarm', n: v(6, 8), gap: 0.3, gate: -1, at: 10 }, { type: 'guard', n: 2, gap: 2, gate: -1, at: 5 }],
      [{ type: 'split', n: v(3, 5), gap: 1.5, gate: -1, at: 0 }, { type: 'heal', n: 2, gap: 2, gate: -1, at: 2 }, { type: 'run', n: v(6, 8), gap: 0.5, gate: -1, at: 8 }, { type: 'dig', n: 2, gap: 3, gate: -1, at: 5 }, { type: 'lurk', n: 2, gap: 5, gate: -1, at: 6 }],
      [{ type: 'heavy', n: v(3, 5), gap: 1.5, gate: -1, at: 0 }, { type: 'heal', n: 2, gap: 2, gate: -1, at: 3 }, { type: 'dig', n: 3, gap: 2, gate: -1, at: 6 }, { type: 'ship', n: 2, gap: 3, gate: -1, at: 10 }, { type: 'swarm', n: v(8, 10), gap: 0.3, gate: -1, at: 15 }, { type: 'drum', n: 1, gap: 2, gate: -1, at: 2 }, { type: 'lurk', n: 3, gap: 3, gate: -1, at: 8 }],
      [{ type: 'inf', n: v(6, 8), gap: 0.8, gate: -1, at: 0 }, { type: 'run', n: v(5, 7), gap: 0.5, gate: -1, at: 8 }, { type: 'heal', n: 2, gap: 2, gate: -1, at: 10 }, { type: 'guard', n: 3, gap: 1.5, gate: -1, at: 5 }, { type: 'lurk', n: 3, gap: 5, gate: -1, at: 12 }]
    ];
  }
  function normGroup(g) {
    g = g || {};
    return {
      type: WAVE_TYPES.indexOf(g.type) >= 0 || isBoss(g.type) ? g.type : 'inf',
      n: clamp(parseInt(g.n, 10) || 5, 1, 60),
      gap: clamp(+g.gap || 1, 0.1, 10),
      gate: parseInt(g.gate, 10) >= 0 ? parseInt(g.gate, 10) : -1,
      at: clamp(+g.at || 0, 0, 120)
    };
  }
  function normLevel(o) {
    o = o || {};
    let rows = Array.isArray(o.rows) && o.rows.length ? o.rows.map(String) : mapPlains();
    const h = clamp(rows.length, 8, 60), w = clamp(Math.max.apply(null, rows.map(r => r.length)), 8, 80);
    const src = rows;
    rows = [];
    for (let y = 0; y < h; y++) { const r = src[y] || ''; let s = ''; for (let x = 0; x < w; x++) { const c = r[x] || '.'; s += '.#xSE'.indexOf(c) >= 0 ? c : '.'; } rows.push(s); }
    const seed = (parseInt(o.seed, 10) >>> 0) % 1000000 || 1;
    let waves = Array.isArray(o.waves) && o.waves.length === 6 ? o.waves.map(wv => (Array.isArray(wv) ? wv : []).map(normGroup)) : autoWaves(seed);
    return {
      id: o.id || uid(),
      name: String(o.name || '未命名地圖').slice(0, 30),
      seed: seed, w: w, h: h, rows: rows,
      lives: [10, 15, 20, 25, 30].indexOf(+o.lives) >= 0 ? +o.lives : 20,
      gold: [200, 300, 500, 800].indexOf(+o.gold) >= 0 ? +o.gold : 300,
      free: [2, 3, 5].indexOf(+o.free) >= 0 ? +o.free : 3,
      dig: ['s', 'm', 'l'].indexOf(o.dig) >= 0 ? o.dig : 'm',
      boss: isBoss(o.boss) ? o.boss : 'auto',
      waves: waves
    };
  }
  const DEFAULT_LEVELS = [
    { name: '平原', seed: 1210, rows: mapPlains() },
    { name: '雙入口', seed: 2718, rows: mapTwin(), lives: 25 }
  ];

  /* ── 二元堆積（Dijkstra 用） ── */
  class Heap {
    constructor() { this.a = []; }
    push(k, p) {
      const a = this.a; a.push([p, k]);
      let i = a.length - 1;
      while (i > 0) { const j = (i - 1) >> 1; if (a[j][0] <= a[i][0]) break; const t = a[i]; a[i] = a[j]; a[j] = t; i = j; }
    }
    pop() {
      const a = this.a, top = a[0], last = a.pop();
      if (a.length) {
        a[0] = last;
        let i = 0;
        for (;;) {
          const l = i * 2 + 1, r = l + 1;
          let m = i;
          if (l < a.length && a[l][0] < a[m][0]) m = l;
          if (r < a.length && a[r][0] < a[m][0]) m = r;
          if (m === i) break;
          const t = a[i]; a[i] = a[m]; a[m] = t; i = m;
        }
      }
      return top;
    }
    get size() { return this.a.length; }
  }

  /* ══════════════ 遊戲引擎 ══════════════ */
  class TD {
    constructor(level) {
      this.L = level;
      this.w = level.w; this.h = level.h;
      const N = this.w * this.h;
      this.terr = [];
      this.gates = []; this.exits = [];
      for (let y = 0; y < this.h; y++) for (let x = 0; x < this.w; x++) {
        const c = level.rows[y][x] || '.';
        this.terr.push(c);
        if (c === 'S') this.gates.push(y * this.w + x);
        if (c === 'E') this.exits.push(y * this.w + x);
      }
      this.plat = new Array(N).fill(null);
      this.towers = [];
      this.enemies = [];
      this.shots = [];
      this.fx = [];
      this.marks = [];
      this.lurks = [];
      this.parts = [];
      this.advs = [];
      this.rng = mulberry(level.seed * 7 + 3);
      this.rngPiece = mulberry(level.seed * 13 + 5);
      this.rngAdv = mulberry(level.seed * 17 + 11);
      this.rngLoot = mulberry(level.seed * 19 + 23);
      this.mod = { interest: 0, bounty: 1, free: level.free, platHp: 1, offer: 3, freeSkip: false, lv2: {}, slot: 0, aura: 0, lootPlus: 0, lootMul: 1, breakerPlus: 0, wallDps: 1, enemySpd: 1, towerCost: 1, enemyHp: 1 };
      this.lives = level.lives; this.maxLives = level.lives;
      this.gold = level.gold;
      this.wave = 0;
      this.phase = 'pick';
      this.time = 0;
      this.kills = 0;
      this.gamble = 0; this.calm = 0;
      this.advRerolls = 0;
      this.pieceUsed = 0; this.pieceBought = 0; this.skipCount = 0;
      this.buildT = 30;
      this.endlessAck = false;
      this.dirty = true;
      this.recompute();
      this.rollAdvOffer();
      this.rollPieces();
    }
    idx(x, y) { return y * this.w + x; }
    xy(k) { return [k % this.w, Math.floor(k / this.w)]; }
    inb(x, y) { return x >= 0 && y >= 0 && x < this.w && y < this.h; }
    passable(k) { return this.terr[k] !== '#' && !this.plat[k]; }

    /* ── 找路 ── */
    bfs(extraWalls) {
      const N = this.w * this.h, d = new Int32Array(N).fill(INF), q = [];
      for (const e of this.exits) { d[e] = 0; q.push(e); }
      for (let i = 0; i < q.length; i++) {
        const k = q[i], x = k % this.w, y = (k - x) / this.w;
        const nb = [[x + 1, y], [x - 1, y], [x, y + 1], [x, y - 1]];
        for (const [nx, ny] of nb) {
          if (!this.inb(nx, ny)) continue;
          const n = this.idx(nx, ny);
          if (d[n] !== INF || this.terr[n] === '#' || this.plat[n] || (extraWalls && extraWalls.has(n))) continue;
          d[n] = d[k] + 1; q.push(n);
        }
      }
      return d;
    }
    dijkstra(penalty) {
      const N = this.w * this.h, d = new Float64Array(N).fill(INF), hp = new Heap();
      for (const e of this.exits) { d[e] = 0; hp.push(e, 0); }
      while (hp.size) {
        const [dk, k] = hp.pop();
        if (dk > d[k]) continue;
        const x = k % this.w, y = (k - x) / this.w;
        const c = this.cellCost(k) + (penalty && penalty.has(k) ? 30 : 0);
        for (const [nx, ny] of [[x + 1, y], [x - 1, y], [x, y + 1], [x, y - 1]]) {
          if (!this.inb(nx, ny)) continue;
          const n = this.idx(nx, ny);
          if (this.terr[n] === '#') continue;
          const nc = dk + this.cellCost(n) + (penalty && penalty.has(n) ? 30 : 0);
          void c;
          if (nc < d[n]) { d[n] = nc; hp.push(n, nc); }
        }
      }
      return d;
    }
    cellCost(k) { const p = this.plat[k]; return p ? 12 + p.hp / 8 : 1; }
    recompute() {
      this.open = this.bfs(null);
      this.wd = this.dijkstra(null);
      this.blocked = this.gates.some(g => this.open[g] >= INF);
      for (const e of this.enemies) if (e.field) e.fieldDirty = true;
      this.assignBreakerFields();
    }
    assignBreakerFields() {
      const claim = new Set();
      for (const e of this.enemies) {
        if (!hitsWall(e.type)) continue;
        e.field = this.dijkstra(claim);
        let k = this.idx(Math.floor(e.x), Math.floor(e.y));
        for (let i = 0; i < 400 && this.terr[k] !== 'E'; i++) {
          const n = this.stepField(k, e.field);
          if (n < 0) break;
          if (this.plat[n]) claim.add(n);
          k = n;
        }
      }
    }
    stepField(k, f) {
      const x = k % this.w, y = (k - x) / this.w;
      let best = -1, bv = f[k];
      for (const [nx, ny] of [[x + 1, y], [x - 1, y], [x, y + 1], [x, y - 1]]) {
        if (!this.inb(nx, ny)) continue;
        const n = this.idx(nx, ny);
        if (this.terr[n] === '#') continue;
        if (f[n] < bv) { bv = f[n]; best = n; }
      }
      return best;
    }
    nextCell(k, e) {
      if (this.open[k] < INF) return this.stepField(k, this.open);
      return this.stepField(k, e && e.field ? e.field : this.wd);
    }
    distOf(e) {
      if (e.air) { let m = INF; for (const x of this.exits) { const [ex, ey] = this.xy(x); m = Math.min(m, Math.hypot(ex + 0.5 - e.x, ey + 0.5 - e.y)); } return m; }
      const k = this.idx(clamp(Math.floor(e.x), 0, this.w - 1), clamp(Math.floor(e.y), 0, this.h - 1));
      return this.open[k] < INF ? this.open[k] : 500 + this.wd[k];
    }
    routeFrom(k, n, e) {
      let lastOpen = k, cur = k;
      for (let i = 0; i < n; i++) {
        const nx = this.nextCell(cur, e);
        if (nx < 0) break;
        cur = nx;
        if (!this.plat[cur]) lastOpen = cur;
        if (this.terr[cur] === 'E') break;
      }
      return lastOpen;
    }
    pathPreview(extra) {
      const d = this.bfs(extra);
      const paths = [];
      let blocked = false, len = 0;
      for (const g of this.gates) {
        if (d[g] >= INF) { blocked = true; continue; }
        const pts = [g];
        let k = g;
        for (let i = 0; i < 3000 && d[k] > 0; i++) {
          const x = k % this.w, y = (k - x) / this.w;
          let nb = -1;
          for (const [nx, ny] of [[x + 1, y], [x - 1, y], [x, y + 1], [x, y - 1]]) {
            if (!this.inb(nx, ny)) continue;
            const n = this.idx(nx, ny);
            if (d[n] === d[k] - 1) { nb = n; break; }
          }
          if (nb < 0) break;
          k = nb; pts.push(k);
        }
        len = Math.max(len, d[g]);
        paths.push(pts);
      }
      return { paths: paths, blocked: blocked, len: len };
    }

    /* ── 開局優勢 ── */
    rollAdvOffer() {
      const r = this.rngAdv;
      const cats = ADV_CATS.slice();
      const c1 = cats.splice(Math.floor(r() * cats.length), 1)[0];
      const c2 = cats.splice(Math.floor(r() * cats.length), 1)[0];
      const taken = new Set(this.advs.map(a => a.id));
      const from = (cat) => { const l = ADVS.filter(a => a.cat === cat && !taken.has(a.id)); return l.length ? pick(r, l) : pick(r, ADVS.filter(a => a.cat !== 'cost')); };
      const a = from(c1);
      let b = r() < 0.25 ? from('cost') : from(c2);
      if (b === a) b = from(c2);
      this.advOffer = [a, b];
    }
    advRerollCost() { return [30, 60, 100, 150, 200][Math.min(this.advRerolls, 4)]; }
    rerollAdv() {
      const c = this.advRerollCost();
      if (this.gold < c) return false;
      this.gold -= c; this.advRerolls++;
      this.rollAdvOffer();
      return true;
    }
    chooseAdv(i) {
      const a = this.advOffer[i];
      if (!a) return;
      this.advs.push(a);
      a.fn(this.mod, this);
      this.advOffer = null;
      this.advRerolls = 0;
      if (this.wave === 0) { this.phase = 'build'; this.buildT = 30; this.pieceUsed = 0; this.pieceBought = 0; this.rollPieces(); }
      else this.phase = 'build';
    }

    /* ── 方塊供應 ── */
    rollPieces() {
      const n = this.mod.offer;
      this.offers = [];
      for (let i = 0; i < n; i++) this.offers.push(this.newOffer());
    }
    newOffer() {
      const o = { key: SHAPE_KEYS[Math.floor(this.rngPiece() * 7)], rot: 0 };
      if (this.mod.marks) this.markOffer(o);
      return o;
    }
    markOffer(o) {
      if (o.mark) return;
      o.mark = { i: Math.floor(this.rngPiece() * 4), type: this.rngPiece() < 0.5 ? 'lv' : 'rng' };
    }
    freeLeft() { return Math.max(0, this.mod.free - this.pieceUsed); }
    piecePrice() { return this.freeLeft() > 0 ? 0 : 30 + 15 * this.pieceBought; }
    skipPrice() { if (this.mod.freeSkip && this.skipCount === 0) return 0; return [20, 35, 60, 100, 150][Math.min(this.skipCount - (this.mod.freeSkip ? 1 : 0), 4)]; }
    skipPieces() {
      if (this.phase !== 'build') return false;
      const c = this.skipPrice();
      if (this.gold < c) return false;
      this.gold -= c; this.skipCount++;
      this.rollPieces();
      return true;
    }
    pieceCells(i, ax, ay, rot) {
      const o = this.offers[i];
      if (!o) return null;
      return shapeCells(o.key, rot === undefined ? o.rot : rot).map(([x, y]) => [ax + x, ay + y]);
    }
    canPlace(cells) {
      if (!cells) return false;
      for (const [x, y] of cells) {
        if (!this.inb(x, y)) return false;
        const k = this.idx(x, y), t = this.terr[k];
        if (t !== '.' || this.plat[k]) return false;
      }
      return true;
    }
    placePiece(i, ax, ay) {
      if (this.phase !== 'build') return false;
      const o = this.offers[i];
      const cells = this.pieceCells(i, ax, ay);
      if (!this.canPlace(cells)) return false;
      const price = this.piecePrice();
      if (this.gold < price) return false;
      this.gold -= price;
      if (price > 0) this.pieceBought++;
      this.pieceUsed++;
      const max = Math.round(100 * this.mod.platHp);
      const pid = uid();
      cells.forEach(([x, y], ci) => {
        this.plat[this.idx(x, y)] = { hp: max, max: max, base: max, color: SHAPES[o.key].color, pid: pid, tower: null, reinf: 0, mark: o.mark && o.mark.i === ci ? o.mark.type : null };
      });
      this.offers.splice(i, 1, this.newOffer());
      this.recompute();
      return true;
    }
    reinforceCost() { return 25; }
    reinforce(k) {
      const p = this.plat[k];
      if (!p || p.reinf >= 3 || this.gold < 25) return false;
      this.gold -= 25; p.reinf++;
      p.base += 60; p.max += 60; p.hp = Math.min(p.max, p.hp + 60);
      this.recompute();
      return true;
    }

    /* ── 砲塔 ── */
    towerPrice(type) { return Math.round(TOWERS[type].cost * this.mod.towerCost); }
    buildTower(type, k) {
      const p = this.plat[k];
      if (!p || p.tower) return false;
      const c = this.towerPrice(type);
      if (this.gold < c) return false;
      this.gold -= c;
      let lv = this.mod.lv2[type] ? 2 : 1;
      const t = { type: type, k: k, lv: lv, slots: [], cd: 0.2, inv: c, ang: -Math.PI / 2, pulse: 0, rangeBonus: 0, bless: null };
      if (p.mark === 'lv') { t.lv = Math.min(3, lv + 1); t.bless = 'lv'; }
      else if (p.mark === 'rng') { t.rangeBonus = 1; t.bless = 'rng'; }
      p.mark = null;
      t.slots = new Array(this.slotCount(t)).fill(null);
      p.tower = t;
      this.towers.push(t);
      return t;
    }
    slotCount(t) { return t.lv + this.mod.slot; }
    upgradeTower(t) {
      if (t.lv >= 3) return false;
      const c = Math.round(upCost(t.type, t.lv) * this.mod.towerCost);
      if (this.gold < c) return false;
      this.gold -= c; t.inv += c; t.lv++;
      while (t.slots.length < this.slotCount(t)) t.slots.push(null);
      return true;
    }
    sellTower(t) {
      const p = this.plat[t.k];
      for (const s of t.slots) if (s) this.unequipFort(t, s), this.parts.push(s);
      this.gold += Math.round(t.inv * 0.6);
      if (p) p.tower = null;
      this.towers.splice(this.towers.indexOf(t), 1);
    }
    equip(t, slot, part) {
      if (t.slots[slot]) this.unequip(t, slot);
      const i = this.parts.indexOf(part);
      if (i < 0) return false;
      this.parts.splice(i, 1);
      t.slots[slot] = part;
      if (part.kind === 'fort') this.refreshFort(t);
      return true;
    }
    unequip(t, slot) {
      const s = t.slots[slot];
      if (!s) return;
      t.slots[slot] = null;
      this.parts.push(s);
      if (s.kind === 'fort') this.refreshFort(t);
    }
    unequipFort(t, s) { void t; void s; }
    refreshFort(t) {
      const p = this.plat[t.k];
      if (!p) return;
      const add = this.partSum(t, 'fort');
      const newMax = Math.round(p.base * (1 + add));
      const ratio = p.hp / p.max;
      p.max = newMax; p.hp = Math.max(1, Math.round(newMax * ratio));
    }
    partSum(t, kind) {
      const vals = t.slots.filter(s => s && s.kind === kind).map(s => PARTS[kind].v[s.r]).sort((a, b) => b - a);
      let sum = 0;
      vals.forEach((v, i) => { sum += v * (DIMINISH[i] || 0.2); });
      return sum;
    }
    hasPart(t, kind) { return t.slots.some(s => s && s.kind === kind); }
    rollPart(rarity) {
      return { id: uid(), kind: pick(this.rngLoot, PART_KEYS), r: rarity };
    }
    addPart(p) { this.parts.push(p); }
    towerXY(t) { const [x, y] = this.xy(t.k); return [x + 0.5, y + 0.5]; }
    supportBuff(t) {
      let d = 0, r = 0;
      const [tx, ty] = this.towerXY(t);
      for (const s of this.towers) {
        if (s.type !== 'support' || s === t || s.stun > 0) continue;
        const [sx, sy] = this.towerXY(s);
        const rad = TOWERS.support.range[s.lv - 1] + this.mod.aura;
        if (Math.hypot(sx - tx, sy - ty) <= rad + 0.01) {
          d = Math.max(d, TOWERS.support.buffDmg[s.lv - 1]);
          r = Math.max(r, TOWERS.support.buffRate[s.lv - 1]);
        }
      }
      return { dmg: d, rate: r };
    }
    stats(t) {
      const T = TOWERS[t.type], i = t.lv - 1;
      const sb = t.type === 'support' ? { dmg: 0, rate: 0 } : this.supportBuff(t);
      const st = {
        range: (T.range[i] + (t.type === 'support' ? this.mod.aura : 0) + (t.rangeBonus || 0)) * (1 + this.partSum(t, 'range')),
        dmg: (T.dmg ? T.dmg[i] : 0) * (1 + this.partSum(t, 'dmg') + sb.dmg),
        rate: (T.rate ? T.rate[i] : 0) * (1 + this.partSum(t, 'rate') + sb.rate),
        pierce: this.partSum(t, 'pierce'),
        slayer: this.partSum(t, 'slayer'),
        chill: this.partSum(t, 'chill'),
        bolts: T.bolts ? T.bolts[i] : 0,
        slow: T.slow ? T.slow[i] : 0,
        curse: T.curse ? T.curse[i] : 0,
        medic: this.hasPart(t, 'medic')
      };
      return st;
    }

    /* ── 波次 ── */
    waveMult(w) { return w <= 6 ? 1 + 0.15 * (w - 1) : 1.75 * Math.pow(1.15, w - 6); }
    endlessGroups(w) {
      const r = mulberry((this.L.seed * 31 + w * 977) >>> 0);
      const n = 2 + Math.min(3, Math.floor((w - 6) / 3));
      const g = [];
      for (let i = 0; i < n; i++) {
        const type = pick(r, WAVE_TYPES);
        const base = { inf: 10, run: 8, heavy: 5, split: 4, heal: 2, dig: 2, swarm: 10, ship: 2, guard: 5, drum: 2, lurk: 3 }[type];
        g.push({ type: type, n: Math.round(base * (1 + (w - 6) * 0.12)), gap: type === 'swarm' ? 0.3 : 0.8, gate: -1, at: i * 4 });
      }
      return g;
    }
    /* 第 w 波的首領：第六波依地圖設定，無盡模式輪流出場，五種都出過才會重複 */
    bossFor(w) {
      const r = mulberry((this.L.seed * 37 + 29) >>> 0), list = BOSS_TYPES.slice();
      for (let i = list.length - 1; i > 0; i--) { const j = Math.floor(r() * (i + 1)), x = list[i]; list[i] = list[j]; list[j] = x; }
      if (isBoss(this.L.boss)) { list.splice(list.indexOf(this.L.boss), 1); list.unshift(this.L.boss); }
      return list[Math.max(0, Math.floor((w - 6) / 6)) % list.length];
    }
    startWave() {
      if (this.phase !== 'build') return false;
      const bonus = Math.max(0, Math.round(this.buildT));
      this.gold += bonus;
      this.lastBonus = bonus;
      this.wave++;
      this.phase = 'wave';
      const w = this.wave;
      const groups = w <= 6 ? this.L.waves[w - 1] : this.endlessGroups(w);
      this.spawnList = [];
      for (const g of groups) {
        for (let i = 0; i < g.n; i++) {
          const gate = g.gate >= 0 ? this.gates[g.gate % this.gates.length] : this.gates[i % this.gates.length];
          this.spawnList.push({ t: g.at + i * g.gap, type: g.type, gate: gate });
        }
      }
      const superW = w === 6 || (w > 6 && (w - 6) % 6 === 0);
      const bossType = superW ? this.bossFor(w) : '';
      if (superW) { this.lastBoss = bossType; this.spawnList.push({ t: 2, type: bossType, gate: this.gates[0] }); }
      if (this.blocked) {
        this.gamble++;
        this.calm = 0;
        const cnt = Math.min(3, 1 + Math.floor((this.gamble - 1) / 2) + this.mod.breakerPlus);
        for (let i = 0; i < cnt; i++) this.spawnList.push({ t: 0.5 + i * 1.2, type: 'breaker', gate: this.gates[i % this.gates.length] });
        this.marks.push({ kind: 'banner', text: '迷宮堵死了！破牆者 ' + cnt + ' 隻出動', t: 0, life: 2.5, color: COL.red });
      } else {
        this.calm++;
        if (this.calm >= 2 && this.gamble > 0) { this.gamble--; this.calm = 0; }
      }
      if (superW) this.marks.push({ kind: 'banner', text: ENEMIES[bossType].name + '來襲', t: 0, life: 3, color: COL.urgent });
      this.spawnList.sort((a, b) => a.t - b.t);
      this.holes = [];
      this.lurks = [];
      this.waveT = 0;
      return true;
    }
    spawn(type, gate, opt) {
      const D = ENEMIES[type];
      const [gx, gy] = this.xy(gate);
      const w = this.wave;
      let hp = D.hp * this.waveMult(w) * this.mod.enemyHp;
      const e = { type: type, x: gx + 0.5, y: gy + 0.5, hp: 0, max: 0, armor: D.armor, spd: D.spd * this.mod.enemySpd, air: !!D.air, r: D.r, walked: 0, tk: -1, slow: 0, slowT: 0, freeze: 0, immune: 0, curse: 0, under: 0, flash: 0, sh: 0, shT: 0, haste: 0, id: Math.random() };
      if (type === 'breaker') {
        const g = this.gamble;
        hp = D.hp * (1 + 0.4 * (g - 1)) * (1 + 0.12 * (w - 1)) * this.mod.enemyHp;
        e.wallDps = 35 * (1 + 0.2 * (g - 1));
        e.tier = g;
      }
      if (isBoss(type)) {
        const rep = w <= 6 ? 0 : (w - 6) / 6;
        hp = D.hp * Math.pow(1.6, rep) * this.mod.enemyHp;
        e.wallDps = D.wall || 0;
        e.burrowAt = 8;
        if (SKILL[type]) e.abT = SKILL[type].first;
      }
      if (type === 'guard') { e.sh = GUARD_HITS; e.shT = INF; }
      if (type === 'dig') {
        const rg = { s: [0.29, 0.37], m: [0.25, 0.39], l: [0.2, 0.5] }[this.L.dig];
        const k0 = gate;
        const len = this.open[k0] < INF ? this.open[k0] : 30;
        e.digAt = Math.max(3, Math.round(len * rr(this.rng, rg[0], rg[1])));
      }
      e.hp = e.max = hp;
      if (opt) Object.assign(e, opt);
      this.enemies.push(e);
      if (hitsWall(type)) this.assignBreakerFields();
      return e;
    }

    /* ── 主迴圈 ── */
    update(dt) {
      if (this.phase === 'over' || this.phase === 'pick' || this.phase === 'endless?') return;
      this.time += dt;
      for (let i = this.marks.length - 1; i >= 0; i--) { const m = this.marks[i]; m.t += dt; if (m.t >= m.life) this.marks.splice(i, 1); }
      for (let i = this.fx.length - 1; i >= 0; i--) { const f = this.fx[i]; f.t += dt; if (f.t >= f.life) this.fx.splice(i, 1); }
      if (this.phase === 'build') { this.buildT = Math.max(0, this.buildT - dt); this.updateTowers(dt); return; }
      this.waveT += dt;
      while (this.spawnList.length && this.spawnList[0].t <= this.waveT) {
        const s = this.spawnList.shift();
        if (s.type === 'lurk') this.startLurk(s.gate);
        else this.spawn(s.type, s.gate);
      }
      this.updateLurks(dt);
      if (this.holes) {
        for (const h of this.holes) h.t -= dt;
        this.holes = this.holes.filter(h => h.t > 0 && h.left > 0);
      }
      this.updateEnemies(dt);
      this.updateTowers(dt);
      this.updateShots(dt);
      if (this.lives <= 0) { this.lives = 0; this.phase = 'over'; return; }
      if (!this.spawnList.length && !this.enemies.length && !this.lurks.length) this.endWave();
    }
    endWave() {
      const w = this.wave;
      const clear = 50 + 15 * w;
      this.gold += clear;
      if (this.mod.interest) this.gold += Math.min(60, Math.round(this.gold * this.mod.interest));
      this.phase = 'build';
      this.buildT = 30;
      this.pieceUsed = 0; this.pieceBought = 0; this.skipCount = 0;
      this.rollPieces();
      for (const p of this.plat) if (p && p.hp < p.max) p.hp = p.max;
      this.marks.push({ kind: 'banner', text: '第 ' + w + ' 波結束，獎勵 ' + clear + ' 金', t: 0, life: 2, color: COL.green });
      if (w === 6) { this.phase = 'endless?'; return; }
      if (w > 6 && (w - 6) % 3 === 0) { this.phase = 'pick'; this.rollAdvOffer(); }
    }
    enterEndless() { this.phase = 'build'; this.endlessAck = true; this.rollAdvOffer(); this.phase = 'pick'; }

    /* ── 潛伏者：先在隨機格子倒數，數完才現身 ── */
    lurkCells() {
      const out = [];
      for (let k = 0; k < this.terr.length; k++) {
        const c = this.terr[k];
        if ((c !== '.' && c !== 'x') || this.plat[k] || this.open[k] >= INF) continue;
        const [x, y] = this.xy(k);
        if (this.exits.some(o => { const [ex, ey] = this.xy(o); return Math.hypot(ex - x, ey - y) <= LURK.away; })) continue;
        if (this.lurks.some(l => l.k === k)) continue;
        out.push(k);
      }
      return out;
    }
    startLurk(gate) {
      /* 沒有合適的格子時（例如地圖太小），改從入口倒數後出現 */
      const cells = this.lurkCells();
      this.lurks.push({ k: cells.length ? pick(Math.random, cells) : gate, t: LURK.wait });
    }
    updateLurks(dt) {
      for (let i = this.lurks.length - 1; i >= 0; i--) {
        const l = this.lurks[i];
        l.t -= dt;
        if (l.t > 0) continue;
        this.lurks.splice(i, 1);
        const e = this.spawn('lurk', l.k);
        this.fx.push({ kind: 'pop', x: e.x, y: e.y, t: 0, life: 0.5 });
      }
    }

    /* ── 首領能力 ── */
    /* 回傳 true 代表正在準備施放，這段時間停在原地 */
    bossSkill(e, dt) {
      const S = SKILL[e.type];
      if (!S) return false;
      if (e.castT > 0) {
        e.castT -= dt;
        if (e.castT > 0) return true;
        this.castSkill(e, S);
        return false;
      }
      if (e.type === 'dragon') {
        if (e.dashT > 0) e.dashT -= dt;
        const lost = e.hp / e.max <= 1 / 3 ? 2 : e.hp / e.max <= 2 / 3 ? 1 : 0;
        if (lost > (e.dashes || 0)) {
          e.dashes = lost; e.dashT = S.dash;
          this.marks.push({ kind: 'float', text: '衝刺', x: e.x, y: e.y - 0.8, t: 0, life: 1.2, color: COL.violet });
        }
      }
      e.abT -= dt;
      if (e.abT > 0) return false;
      e.abT = S.every;
      /* 準備開始時就決定強化與否，畫面上的預告範圍和實際範圍才會一致 */
      e.rage = e.hp / e.max < 0.5;
      if (S.cast) { e.castT = e.castMax = S.cast; return true; }
      this.castSkill(e, S);
      return false;
    }
    castSkill(e, S) {
      const rage = e.rage;
      const say = (text, color) => this.marks.push({ kind: 'float', text: text, x: e.x, y: e.y - 0.8, t: 0, life: 1.5, color: color });
      if (e.type === 'queen') {
        const have = this.enemies.filter(o => o.type === 'larva').length;
        const n = Math.min(rage ? S.rageEggs : S.eggs, S.cap - have);
        const k = this.idx(Math.floor(e.x), Math.floor(e.y));
        for (let i = 0; i < n; i++) {
          const a = i / n * Math.PI * 2;
          this.spawn('larva', k, { x: e.x + Math.cos(a) * 0.25, y: e.y + Math.sin(a) * 0.25 });
        }
        if (n > 0) say('產下 ' + n + ' 隻幼蟲', COL.pink);
      } else if (e.type === 'golem') {
        const rad = rage ? S.rageRadius : S.radius;
        let n = 0;
        for (const t of this.towers) {
          const [tx, ty] = this.towerXY(t);
          if (Math.hypot(tx - e.x, ty - e.y) > rad) continue;
          t.stun = Math.max(t.stun || 0, S.stun); n++;
        }
        this.fx.push({ kind: 'quake', x: e.x, y: e.y, r: rad, t: 0, life: 0.5 });
        say(n ? '震波癱瘓 ' + n + ' 座砲塔' : '震波落空', COL.yellow);
      } else if (e.type === 'warden') {
        e.sh = e.shMax = S.self; e.shT = S.last;
        for (const o of this.enemies) {
          if (o === e || o.under > 0 || isBoss(o.type) || Math.hypot(o.x - e.x, o.y - e.y) > S.radius) continue;
          if (o.sh < S.ally) { o.sh = S.ally; o.shT = S.last; }
        }
        this.fx.push({ kind: 'shield', x: e.x, y: e.y, r: S.radius, t: 0, life: 0.5 });
        say('展開晶盾', COL.key);
      } else if (e.type === 'dragon') {
        const k = this.landingNear(e);
        if (k < 0) return;
        const [x, y] = this.xy(k);
        for (let i = 0; i < S.drop; i++) this.spawn('inf', k, { x: x + 0.35 + i * 0.3 });
        this.fx.push({ kind: 'pop', x: x + 0.5, y: y + 0.5, t: 0, life: 0.5 });
        say('空投步兵', COL.violet);
      }
    }
    /* 飛龍附近三格內，最近一格走得到出口的空地；沒有就不空投 */
    landingNear(e) {
      const cx = Math.floor(e.x), cy = Math.floor(e.y);
      let best = -1, bd = INF;
      for (let y = cy - 3; y <= cy + 3; y++) for (let x = cx - 3; x <= cx + 3; x++) {
        if (!this.inb(x, y)) continue;
        const k = this.idx(x, y), d = Math.hypot(x + 0.5 - e.x, y + 0.5 - e.y);
        if (d < bd && this.passable(k) && this.terr[k] !== 'E' && this.open[k] < INF) { bd = d; best = k; }
      }
      return best;
    }

    /* ── 敵人 ── */
    updateEnemies(dt) {
      for (const e of this.enemies) { e.slowAura = 0; e.curse = 0; e.haste = 0; }
      for (const d of this.enemies) {
        if (d.type !== 'drum' || d.under > 0 || d.freeze > 0) continue;
        for (const e of this.enemies) if (e !== d && !isBoss(e.type) && Math.hypot(e.x - d.x, e.y - d.y) <= DRUM.radius) e.haste = DRUM.haste;
      }
      for (const t of this.towers) {
        if ((t.type !== 'frost' && t.type !== 'curse') || t.stun > 0) continue;
        const st = this.stats(t), [tx, ty] = this.towerXY(t);
        for (const e of this.enemies) {
          if (e.air || e.under) continue;
          if (Math.hypot(e.x - tx, e.y - ty) > st.range) continue;
          if (t.type === 'frost') e.slowAura = Math.max(e.slowAura, st.slow);
          else if (hitsWall(e.type)) e.curse = Math.max(e.curse, st.curse);
        }
      }
      for (let i = this.enemies.length - 1; i >= 0; i--) {
        const e = this.enemies[i];
        if (e.flash > 0) e.flash -= dt;
        if (e.sh > 0) { e.shT -= dt; if (e.shT <= 0) e.sh = 0; }
        if (e.freeze > 0) { e.freeze -= dt; if (e.freeze <= 0) e.immune = 3; continue; }
        if (e.immune > 0) e.immune -= dt;
        if (e.slowT > 0) e.slowT -= dt;
        if (e.type === 'heal') this.healAround(e, dt);
        const slow = Math.max(e.slowAura || 0, e.slowT > 0 ? e.slow : 0);
        let spd = e.spd * (1 - slow) * (1 + e.haste);
        if (e.under > 0) {
          e.under -= dt;
          if (e.under <= 0) {
            const [ux, uy] = this.xy(e.uk);
            e.x = ux + 0.5; e.y = uy + 0.5; e.tk = -1; e.under = 0;
            this.fx.push({ kind: 'pop', x: e.x, y: e.y, t: 0, life: 0.4 });
          }
          continue;
        }
        if (e.digT > 0) {
          e.digT -= dt;
          if (e.digT <= 0) this.openHole(e);
          continue;
        }
        if (isBoss(e.type) && this.bossSkill(e, dt)) continue;
        if (e.dashT > 0) spd *= SKILL.dragon.dashMul;
        if (e.air) {
          let best = null, bd = INF;
          for (const x of this.exits) { const [ex, ey] = this.xy(x); const d = Math.hypot(ex + 0.5 - e.x, ey + 0.5 - e.y); if (d < bd) { bd = d; best = [ex + 0.5, ey + 0.5]; } }
          if (bd < 0.3) { this.leak(e, i); continue; }
          const a = Math.atan2(best[1] - e.y, best[0] - e.x);
          e.x += Math.cos(a) * spd * dt; e.y += Math.sin(a) * spd * dt;
          continue;
        }
        const ck = this.idx(clamp(Math.floor(e.x), 0, this.w - 1), clamp(Math.floor(e.y), 0, this.h - 1));
        if (this.terr[ck] === 'E') { this.leak(e, i); continue; }
        if (this.holes && this.holes.length && !isBoss(e.type) && e.type !== 'breaker') {
          const h = this.holes.find(o => o.left > 0 && Math.hypot(o.x - e.x, o.y - e.y) < 0.4);
          if (h) {
            h.left--;
            e.under = 1.6; e.uk = h.exitK; e.freeze = 0;
            if (h.left <= 0) { h.t = 0; h.fxIn.life = h.fxIn.t + 0.2; h.fxOut.life = h.fxOut.t + 1.8; }
            continue;
          }
        }
        if (e.tk < 0 || e.tk === ck && e.x === ck % this.w + 0.5 && e.y === Math.floor(ck / this.w) + 0.5) {
          e.tk = this.nextCell(ck, e);
          if (e.tk < 0) continue;
        }
        if (this.plat[e.tk]) {
          if (hitsWall(e.type)) {
            const p = this.plat[e.tk];
            const dps = e.wallDps * this.mod.wallDps * (1 - (e.curse || 0));
            p.hp -= dps * dt;
            e.hitting = e.tk;
            if (Math.random() < dt * 6) this.fx.push({ kind: 'chip', x: e.tk % this.w + 0.5, y: Math.floor(e.tk / this.w) + 0.5, t: 0, life: 0.3 });
            if (p.hp <= 0) this.breakCell(e.tk);
          } else {
            const re = this.nextCell(ck, e);
            if (re !== e.tk) e.tk = re;
          }
          continue;
        }
        e.hitting = -1;
        const tx = e.tk % this.w + 0.5, ty = Math.floor(e.tk / this.w) + 0.5;
        const dx = tx - e.x, dy = ty - e.y, d = Math.hypot(dx, dy);
        const step = spd * dt;
        if (d <= step) {
          e.x = tx; e.y = ty;
          e.walked++;
          const nk = e.tk;
          e.tk = this.nextCell(nk, e);
          if (e.type === 'dig' && !e.dug && e.walked >= e.digAt) { e.dug = true; e.digT = 2; }
          if (e.type === 'boss' && e.walked >= e.burrowAt) this.bossBurrow(e);
        } else { e.x += dx / d * step; e.y += dy / d * step; }
      }
    }
    healAround(h, dt) {
      for (const e of this.enemies) {
        if (e === h || e.under || isBoss(e.type) || e.hp >= e.max) continue;
        if (Math.hypot(e.x - h.x, e.y - h.y) <= 2.5) e.hp = Math.min(e.max, e.hp + 15 * dt);
      }
      h.healFx = (h.healFx || 0) + dt;
    }
    openHole(e) {
      const ck = this.idx(Math.floor(e.x), Math.floor(e.y));
      const jump = 8 + ri(this.rng, 0, 3);
      const exitK = this.routeFrom(ck, jump, e);
      if (exitK === ck) return;
      e.under = 1.6; e.uk = exitK; e.digT = 0;
      const [hx, hy] = this.xy(ck), [ex, ey] = this.xy(exitK);
      /* 蟲洞維持幾秒，接下來最先走到洞口的三隻敵人會鑽進去 */
      const hole = { k: ck, x: hx + 0.5, y: hy + 0.5, exitK: exitK, left: 3, t: 6 };
      this.holes = this.holes || [];
      this.holes.push(hole);
      hole.fxIn = { kind: 'hole', x: hole.x, y: hole.y, t: 0, life: 6 };
      hole.fxOut = { kind: 'exit', x: ex + 0.5, y: ey + 0.5, t: 0, life: 7.6 };
      this.fx.push(hole.fxIn, hole.fxOut);
    }
    bossBurrow(e) {
      const ratio = e.hp / e.max;
      const every = ratio > 0.66 ? 8 : ratio > 0.33 ? 7 : 6;
      const jump = ratio > 0.66 ? 8 : ratio > 0.33 ? 10 : 12;
      e.burrowAt = e.walked + every;
      const ck = this.idx(Math.floor(e.x), Math.floor(e.y));
      const exitK = this.routeFrom(ck, jump, e);
      if (exitK === ck) return;
      e.under = 3; e.uk = exitK;
      const [ex, ey] = this.xy(exitK);
      this.fx.push({ kind: 'hole', x: e.x, y: e.y, t: 0, life: 1.2, big: true });
      this.fx.push({ kind: 'exit', x: ex + 0.5, y: ey + 0.5, t: 0, life: 3.1, big: true });
    }
    breakCell(k) {
      const p = this.plat[k];
      if (!p) return;
      if (p.tower) { this.towers.splice(this.towers.indexOf(p.tower), 1); }
      this.plat[k] = null;
      const [x, y] = this.xy(k);
      this.fx.push({ kind: 'crash', x: x + 0.5, y: y + 0.5, t: 0, life: 0.6 });
      this.marks.push({ kind: 'float', text: p.tower ? '平台被打穿，砲塔與零件全毀' : '平台被打穿', x: x + 0.5, y: y + 0.5, t: 0, life: 1.6, color: COL.red });
      this.recompute();
    }
    leak(e, i) {
      this.enemies.splice(i, 1);
      const loss = isBoss(e.type) ? Math.ceil(this.maxLives / 2) : ENEMIES[e.type].lives;
      this.lives -= loss;
      this.marks.push({ kind: 'banner', text: ENEMIES[e.type].name + '突破防線，生命 -' + loss, t: 0, life: 1.6, color: COL.red });
    }
    hit(e, dmg, st) {
      if (!e || e.under || e.dead) return;
      /* 護盾只算命中次數，不看傷害高低 */
      if (e.sh > 0) {
        e.sh--;
        if (e.sh <= 0) this.fx.push({ kind: 'pop', x: e.x, y: e.y, t: 0, life: 0.3 });
        return;
      }
      let d = dmg;
      if (st && st.slayer && (e.type === 'breaker' || isBoss(e.type))) d *= 1 + st.slayer;
      const armor = Math.max(0, e.armor - (st ? st.pierce : 0));
      d = Math.max(d * 0.15, d - armor);
      e.hp -= d;
      e.flash = 0.06;
      if (st && st.chill && !isBoss(e.type)) { e.slow = Math.max(e.slowT > 0 ? e.slow : 0, st.chill); e.slowT = 1; }
      if (e.hp <= 0) this.kill(e);
    }
    kill(e) {
      e.dead = true;
      const i = this.enemies.indexOf(e);
      if (i >= 0) this.enemies.splice(i, 1);
      this.kills++;
      const g = Math.round(ENEMIES[e.type].gold * this.mod.bounty);
      this.gold += g;
      this.fx.push({ kind: 'die', x: e.x, y: e.y, r: e.r, color: ENEMIES[e.type].color, t: 0, life: 0.4 });
      if (e.type === 'split') {
        for (let k = 0; k < 3; k++) {
          const m = this.spawn('mini', this.idx(Math.floor(e.x), Math.floor(e.y)));
          m.x = e.x + (k - 1) * 0.2; m.y = e.y; m.walked = e.walked; m.tk = -1;
          m.hp = m.max = ENEMIES.mini.hp * this.waveMult(this.wave) * this.mod.enemyHp;
        }
      }
      if (e.type === 'breaker') {
        const n = (1 + this.mod.lootPlus) * this.mod.lootMul;
        const got = [];
        for (let k = 0; k < n; k++) {
          const t = e.tier || 1, r = this.rngLoot();
          const wl = Math.min(25, 5 + 4 * t), wr = Math.min(50, 25 + 6 * t);
          const rar = r * 100 < wl ? 2 : r * 100 < wl + wr ? 1 : 0;
          const p = this.rollPart(rar);
          this.addPart(p); got.push(p);
        }
        this.marks.push({ kind: 'float', text: '掉寶：' + got.map(p => RARITY[p.r] + PARTS[p.kind].name).join('、'), x: e.x, y: e.y - 0.6, t: 0, life: 2.5, color: COL.yellow });
      }
      if (isBoss(e.type)) this.marks.push({ kind: 'banner', text: '擊倒' + ENEMIES[e.type].name + '！', t: 0, life: 2.5, color: COL.green });
    }

    /* ── 砲塔運作 ── */
    targets(t, st, air) {
      const [tx, ty] = this.towerXY(t);
      const out = [];
      for (const e of this.enemies) {
        if (e.under || e.dead) continue;
        if (e.air && !air) continue;
        if (Math.hypot(e.x - tx, e.y - ty) <= st.range) out.push(e);
      }
      return out;
    }
    pickTarget(list, st) {
      if (!list.length) return null;
      if (st.medic) { const h = list.find(e => e.type === 'heal'); if (h) return h; }
      let best = null, bd = INF;
      for (const e of list) { const d = this.distOf(e); if (d < bd) { bd = d; best = e; } }
      return best;
    }
    updateTowers(dt) {
      for (const t of this.towers) {
        if (t.stun > 0) { t.stun -= dt; continue; }
        if (t.type === 'support' || t.type === 'curse') continue;
        const T = TOWERS[t.type], st = this.stats(t);
        t.cd -= dt;
        if (t.type === 'frost') {
          if (t.lv >= 3) {
            t.pulse += dt;
            if (t.pulse >= 3.5) {
              t.pulse = 0;
              const [tx, ty] = this.towerXY(t);
              this.fx.push({ kind: 'frost', x: tx, y: ty, r: st.range, t: 0, life: 0.5 });
              for (const e of this.targets(t, st, false)) {
                if (isBoss(e.type) || e.type === 'breaker' || e.immune > 0 || e.freeze > 0) continue;
                e.freeze = 1.6;
              }
            }
          }
          continue;
        }
        if (this.phase !== 'wave') continue;
        const list = this.targets(t, st, T.air);
        if (!list.length) continue;
        const tg = this.pickTarget(list, st);
        const [tx, ty] = this.towerXY(t);
        t.ang = Math.atan2(tg.y - ty, tg.x - tx);
        if (t.cd > 0) continue;
        t.cd = 1 / st.rate;
        if (t.type === 'mg') {
          this.hit(tg, st.dmg, st);
          this.fx.push({ kind: 'tracer', x: tx, y: ty, x2: tg.x, y2: tg.y, t: 0, life: 0.06 });
        } else if (t.type === 'cannon') {
          this.shots.push({ x: tx, y: ty, tg: tg, spd: 9, dmg: st.dmg, st: st });
        } else if (t.type === 'bolt') {
          const pool = list.slice();
          for (let b = 0; b < st.bolts; b++) {
            let px, py;
            if (pool.length) { const e = pool.splice(Math.floor(this.rng() * pool.length), 1)[0]; px = e.x; py = e.y; }
            else if (list.length) { const e = pick(this.rng, list); px = e.x + rr(this.rng, -0.3, 0.3); py = e.y + rr(this.rng, -0.3, 0.3); }
            else break;
            for (const e of this.enemies) if (!e.under && Math.hypot(e.x - px, e.y - py) <= 0.7) this.hit(e, st.dmg, st);
            this.fx.push({ kind: 'bolt', x: px, y: py, t: 0, life: 0.25, seed: this.rng() });
          }
        }
      }
    }
    updateShots(dt) {
      for (let i = this.shots.length - 1; i >= 0; i--) {
        const s = this.shots[i];
        const e = s.tg;
        if (!e || e.dead || e.under) { this.shots.splice(i, 1); continue; }
        const dx = e.x - s.x, dy = e.y - s.y, d = Math.hypot(dx, dy);
        const step = s.spd * dt;
        if (d <= step + e.r) {
          this.hit(e, s.dmg, s.st);
          this.fx.push({ kind: 'boom', x: e.x, y: e.y, t: 0, life: 0.25 });
          this.shots.splice(i, 1);
        } else { s.x += dx / d * step; s.y += dy / d * step; }
      }
    }
  }

  /* ── 引擎補充：破牆預測、賣塔時還原平台耐久 ── */
  TD.prototype.predictBreach = function () {
    const out = new Set();
    if (!this.blocked || !this.gates.length) return out;
    const g = this.gamble + 1;
    const cnt = Math.min(3, 1 + Math.floor((g - 1) / 2) + this.mod.breakerPlus);
    const claim = new Set();
    for (let i = 0; i < cnt; i++) {
      const f = this.dijkstra(claim);
      let k = this.gates[i % this.gates.length];
      for (let s = 0; s < 600 && this.terr[k] !== 'E'; s++) {
        const n = this.stepField(k, f);
        if (n < 0) break;
        if (this.plat[n]) { claim.add(n); out.add(n); }
        k = n;
      }
    }
    return out;
  };
  const _sell = TD.prototype.sellTower;
  TD.prototype.sellTower = function (t) {
    const p = this.plat[t.k];
    _sell.call(this, t);
    if (p) { p.max = p.base; p.hp = Math.min(p.hp, p.max); }
  };

  /* ── CSS ── */
  const STYLE_ID = 'block-td-style';
  const CSS = `
block-td{display:block;color:#DBEDD8;font-family:"Segoe UI","Noto Sans TC","Microsoft JhengHei",system-ui,sans-serif;font-size:1rem}
block-td *{box-sizing:border-box}
block-td .bt-shell{background:#0C0D0C;border:2px solid #2D2D2D;border-radius:16px;padding:16px}
block-td .bt-top{display:flex;align-items:center;gap:10px;flex-wrap:wrap;margin:0 0 12px}
block-td .bt-title{font-size:1.25rem;font-weight:800;color:#E3D322;margin:0 12px 0 0;white-space:nowrap}
block-td .bt-sep{width:2px;height:28px;background:#2D2D2D;margin:0 2px}
block-td .bt-btn{font:inherit;font-size:.9375rem;font-weight:700;line-height:1.2;color:#DBEDD8;background:#2D2D2D;border:2px solid #2D2D2D;border-radius:10px;padding:7px 15px;cursor:pointer;white-space:nowrap}
block-td .bt-btn:hover{border-color:#51DBCF;color:#51DBCF}
block-td .bt-btn:disabled{color:#86877F;border-color:#2D2D2D;cursor:default}
block-td .bt-btn.bt-go{background:#71CD76;border-color:#71CD76;color:#0C0D0C}
block-td .bt-btn.bt-go:hover{background:#B6FF00;border-color:#B6FF00;color:#0C0D0C}
block-td .bt-btn.bt-go:disabled{background:#2D2D2D;border-color:#2D2D2D;color:#86877F}
block-td .bt-btn.bt-on{background:#51DBCF;border-color:#51DBCF;color:#0C0D0C}
block-td .bt-btn.bt-warn{border-color:#EF6661;color:#EF6661}
block-td .bt-btn.bt-sm{font-size:.8125rem;padding:5px 11px;border-radius:8px}
block-td .bt-btn.bt-xs{font-size:.75rem;padding:3px 9px;border-radius:7px}
block-td .bt-body{display:flex;gap:16px;align-items:flex-start}
block-td .bt-left{flex:0 0 330px;display:flex;flex-direction:column;gap:12px}
block-td .bt-stage{flex:1 1 auto;min-width:0;position:relative;display:flex;flex-direction:column;align-items:center}
block-td .bt-right{flex:0 0 290px;display:flex;flex-direction:column;gap:12px}
block-td .bt-card{background:#151615;border:2px solid #2D2D2D;border-radius:12px;padding:12px 15px}
block-td .bt-card h5{font-size:.875rem;font-weight:800;color:#51DBCF;margin:0 0 8px}
block-td .bt-row{display:flex;gap:6px;flex-wrap:wrap;align-items:center}
block-td .bt-note{font-size:.8125rem;color:#86877F;margin:6px 0 0}
block-td .bt-note b{color:#E3D322}
block-td .bt-field{display:flex;align-items:center;gap:8px;margin:0 0 8px;font-size:.875rem;color:#C6C7BD}
block-td .bt-field > span{flex:0 0 72px}
block-td .bt-field input,block-td .bt-field select,block-td .bt-grp select{flex:1 1 auto;min-width:0;font:inherit;font-size:.8125rem;color:#DBEDD8;background:#0C0D0C;border:2px solid #2D2D2D;border-radius:8px;padding:5px 7px}
block-td .bt-field input:focus,block-td .bt-field select:focus,block-td .bt-grp select:focus{outline:none;border-color:#51DBCF}
block-td canvas.bt-canvas{display:block;border:2px solid #2D2D2D;border-radius:8px;background:#0C0D0C;outline:none;touch-action:none}
block-td .bt-playing canvas.bt-canvas{border-color:#51DBCF}
block-td .bt-tip{font-size:.8125rem;color:#86877F;margin:8px 0 0;min-height:20px;text-align:center}
block-td .bt-tip b{color:#E3D322}
block-td .bt-tools{display:grid;grid-template-columns:1fr 1fr;gap:6px}
block-td .bt-tool{display:flex;align-items:center;gap:8px;font:inherit;font-size:.8125rem;color:#DBEDD8;background:#0C0D0C;border:2px solid #2D2D2D;border-radius:8px;padding:5px 8px;cursor:pointer;text-align:left}
block-td .bt-tool i{display:inline-block;width:18px;height:18px;border-radius:5px;flex:0 0 auto}
block-td .bt-tool.bt-sel{border-color:#E3D322}
block-td .bt-tabs{display:flex;gap:5px;flex-wrap:wrap;margin:0 0 8px}
block-td .bt-grps{display:flex;flex-direction:column;gap:6px;max-height:330px;overflow:auto}
block-td .bt-grp{display:grid;grid-template-columns:1fr 1fr 1fr;gap:5px;align-items:center;padding:0 0 6px;border-bottom:1px solid #2D2D2D}
block-td .bt-levels{display:flex;flex-direction:column;gap:5px;max-height:200px;overflow:auto;margin:0 0 8px}
block-td .bt-lv{font:inherit;font-size:.875rem;text-align:left;color:#DBEDD8;background:#0C0D0C;border:2px solid #2D2D2D;border-radius:8px;padding:6px 10px;cursor:pointer}
block-td .bt-lv:hover{border-color:#8EA4DE}
block-td .bt-lv.bt-sel{border-color:#E3D322;color:#E3D322}
block-td .bt-checks{list-style:none;margin:0;padding:0;font-size:.8125rem}
block-td .bt-checks li{padding:3px 0 3px 18px;position:relative;color:#C6C7BD}
block-td .bt-checks li::before{content:"";position:absolute;left:2px;top:9px;width:9px;height:9px;border-radius:50%;background:#71CD76}
block-td .bt-checks li.bt-e::before{background:#EF6661}
block-td .bt-checks li.bt-w::before{background:#E3D322}
block-td .bt-offers{display:flex;gap:8px}
block-td .bt-offer{flex:1 1 0;min-width:0;display:flex;flex-direction:column;align-items:center;gap:3px;font:inherit;font-size:.75rem;color:#C6C7BD;background:#0C0D0C;border:2px solid #2D2D2D;border-radius:10px;padding:6px 3px;cursor:pointer}
block-td .bt-offer canvas{width:72px;height:52px}
block-td .bt-offer.bt-sel{border-color:#E3D322}
block-td .bt-shop{display:grid;grid-template-columns:1fr 1fr;gap:6px}
block-td .bt-twr{display:flex;flex-direction:column;align-items:flex-start;font:inherit;color:#DBEDD8;background:#0C0D0C;border:2px solid #2D2D2D;border-radius:10px;padding:6px 10px;cursor:pointer;text-align:left}
block-td .bt-twr b{font-size:.875rem}
block-td .bt-twr span{font-size:.75rem;color:#E3D322}
block-td .bt-twr.bt-sel{border-color:#E3D322}
block-td .bt-twr:disabled{opacity:1;color:#86877F;cursor:default}
block-td .bt-twr:disabled span{color:#86877F}
block-td .bt-info{font-size:.8125rem;color:#C6C7BD}
block-td .bt-info h6{font-size:.9375rem;font-weight:800;color:#DBEDD8;margin:0 0 6px}
block-td .bt-info p{margin:0 0 6px}
block-td .bt-slots{display:flex;flex-direction:column;gap:5px;margin:8px 0}
block-td .bt-slot{font:inherit;font-size:.8125rem;text-align:left;color:#DBEDD8;background:#0C0D0C;border:2px dashed #2D2D2D;border-radius:8px;padding:5px 9px;cursor:pointer}
block-td .bt-slot.bt-full{border-style:solid}
block-td .bt-slot.bt-sel{border-color:#E3D322}
block-td .bt-stat{display:grid;grid-template-columns:auto 1fr;gap:5px 12px;font-size:.875rem;color:#C6C7BD}
block-td .bt-stat b{color:#E3D322;font-weight:800}
block-td .bt-life{height:10px;background:#2D2D2D;border-radius:5px;overflow:hidden;margin:2px 0 8px}
block-td .bt-life i{display:block;height:100%;background:#71CD76}
block-td .bt-advs{list-style:none;margin:0;padding:0;font-size:.8125rem;color:#C6C7BD}
block-td .bt-advs:empty{display:none}
block-td .bt-advs li{padding:3px 0}
block-td .bt-advs li b{color:#DBEDD8}
block-td .bt-advs li em{font-style:normal;color:#EF6661}
block-td .bt-parts{display:flex;flex-direction:column;gap:5px;max-height:220px;overflow:auto}
block-td .bt-part{font:inherit;font-size:.8125rem;text-align:left;color:#DBEDD8;background:#0C0D0C;border:2px solid #2D2D2D;border-radius:8px;padding:5px 8px;cursor:pointer}
block-td .bt-part:hover{border-color:#51DBCF}
block-td .bt-over{position:absolute;left:50%;top:50%;transform:translate(-50%,-50%);width:620px;max-width:96%;background:#2D2D2D;border:3px solid #E3D322;border-radius:16px;padding:22px 26px;text-align:center;z-index:6}
block-td .bt-over h3{font-size:1.5rem;font-weight:800;color:#E3D322;margin:0 0 6px}
block-td .bt-over p{font-size:.9375rem;color:#DBEDD8;margin:0 0 12px}
block-td .bt-over.bt-bad{border-color:#EF6661}
block-td .bt-over.bt-bad h3{color:#EF6661}
block-td .bt-over.bt-good{border-color:#71CD76}
block-td .bt-over.bt-good h3{color:#71CD76}
block-td .bt-cards{display:flex;gap:16px;margin:0 0 15px}
block-td .bt-adv{flex:1 1 0;font:inherit;color:#DBEDD8;background:#151615;border:3px solid #51DBCF;border-radius:15px;padding:16px;cursor:pointer;text-align:left}
block-td .bt-adv:hover{background:#0C0D0C}
block-td .bt-adv b{display:block;font-size:1.125rem;margin:0 0 6px;color:#51DBCF}
block-td .bt-adv span{display:block;font-size:.875rem}
block-td .bt-adv em{display:block;font-style:normal;font-size:.875rem;color:#EF6661;margin:6px 0 0}
block-td .bt-adv small{display:block;font-size:.75rem;color:#86877F;margin:8px 0 0}
block-td .bt-adv.bt-cost{border-color:#EF6661}
block-td .bt-adv.bt-cost b{color:#EF6661}
block-td .bt-msgs{position:absolute;right:20px;top:80px;width:300px;z-index:7;display:flex;flex-direction:column;gap:8px;pointer-events:none}
block-td .bt-msgs .alert{margin:0;font-size:.875rem;padding:10px 15px;border-radius:10px;background:#2D2D2D;color:#DBEDD8;border:2px solid #51DBCF}
block-td .bt-msgs .alert-warning{border-color:#E3D322}
block-td .bt-msgs .alert-danger{border-color:#EF6661}
block-td .bt-msgs .alert-success{border-color:#71CD76}
block-td .bt-playing .bt-edit-only{display:none !important}
block-td .bt-playing .bt-right{display:none}
block-td .bt-hud{display:flex;align-items:center;gap:16px;background:#151615;border:2px solid #2D2D2D;border-radius:12px;padding:8px 15px;margin:0 0 10px;max-width:100%}
block-td .bt-hud .bt-status{flex:1 1 auto;display:flex;flex-wrap:wrap;align-items:center;gap:6px 20px;font-size:.9375rem;color:#C6C7BD}
block-td .bt-hud .bt-status b{color:#E3D322;font-weight:800;margin-left:6px}
block-td .bt-hud .bt-life{display:inline-block;width:110px;height:10px;margin:0 0 0 8px;vertical-align:middle}
block-td .bt-hud .bt-btn{flex:0 0 auto}
block-td ul.bt-advs{display:flex;flex-wrap:wrap;justify-content:center;gap:5px 20px;margin:0;max-width:100%}
block-td .bt-shell:fullscreen{border:0;border-radius:0;overflow:auto;padding:16px 20px}
block-td .bt-shell:not(.bt-playing) .bt-play-only{display:none !important}
block-td input[type=file]{display:none}
`;
  function injectCss() {
    if (document.getElementById(STYLE_ID)) return;
    const s = document.createElement('style');
    s.id = STYLE_ID;
    s.textContent = CSS;
    document.head.appendChild(s);
  }
  const FONT = (px, w) => (w || 800) + ' ' + px + 'px "Noto Sans TC","Microsoft JhengHei",sans-serif';
  const TOOLS = [['#', '岩石', COL.calm], ['x', '禁建地', COL.alt], ['S', '入口', COL.green], ['E', '出口', COL.urgent], ['.', '橡皮擦', COL.deep]];
  const OPT = {
    n: [1, 2, 3, 5, 6, 8, 10, 12, 15, 20, 25, 30],
    gap: [0.3, 0.5, 0.8, 1, 1.5, 2, 3],
    at: [0, 2, 3, 5, 6, 8, 10, 12, 15, 20, 25, 30]
  };
  let activePlayer = null;
  const KEY_TOWER = { 1: 'mg', 2: 'cannon', 3: 'bolt', 5: 'frost', 6: 'curse', 7: 'support' };

  class BlockTD extends HTMLElement {
    connectedCallback() {
      if (this._ready) return;
      this._ready = true;
      injectCss();
      this.saveKey = this.getAttribute('save-key') || 'block-td-levels';
      this.cellMax = clamp(parseInt(this.getAttribute('cell-max'), 10) || 60, 12, 90);
      this.tool = '#'; this.rectMode = false;
      this.waveTab = 0;
      this.playing = false;
      this.speed = 1;
      this.sel = null;
      this.loadData();
      this.build();
      this.selectLevel(this.data.current);
      this._onKey = (ev) => this.onKey(ev);
      this._onResize = () => this.fit();
      this._onFull = () => {
        const b = this.shell.querySelector('[data-act="full"]');
        if (b) b.textContent = document.fullscreenElement === this.shell ? '離開全螢幕' : '全螢幕';
        setTimeout(() => this.fit(), 60);
      };
      document.addEventListener('fullscreenchange', this._onFull);
      window.addEventListener('keydown', this._onKey);
      window.addEventListener('resize', this._onResize);
      this._ro = new ResizeObserver(() => this.fit());
      this._ro.observe(this.stageEl);
      this.loop();
    }
    disconnectedCallback() {
      window.removeEventListener('keydown', this._onKey);
      window.removeEventListener('resize', this._onResize);
      document.removeEventListener('fullscreenchange', this._onFull);
      if (this._ro) this._ro.disconnect();
      cancelAnimationFrame(this._raf);
      if (activePlayer === this) activePlayer = null;
      this._ready = false;
      this.innerHTML = '';
    }
    loadData() {
      const d = store(this.saveKey);
      if (d && Array.isArray(d.levels) && d.levels.length) this.data = { levels: d.levels.map(normLevel), current: d.current };
      else this.data = { levels: DEFAULT_LEVELS.map(normLevel), current: null };
      if (!this.data.levels.some(l => l.id === this.data.current)) this.data.current = this.data.levels[0].id;
    }
    save() { clearTimeout(this._saveT); this._saveT = setTimeout(() => store(this.saveKey, this.data), 250); }
    get lv() { return this.data.levels.find(l => l.id === this.data.current); }

    /* ══ 版面 ══ */
    build() {
      this.innerHTML = '';
      const sh = document.createElement('div');
      sh.className = 'bt-shell';
      const sel = (arr, fmt) => arr.map(v => '<option value="' + v + '">' + fmt(v) + '</option>').join('');
      sh.innerHTML = `
<div class="bt-top">
  <div class="bt-title">方塊塔防</div>
  <button class="bt-btn bt-go bt-edit-only" data-act="play">開始遊戲</button>
  <span class="bt-sep bt-edit-only"></span>
  <button class="bt-btn bt-edit-only" data-act="exportOne">匯出此關</button>
  <button class="bt-btn bt-edit-only" data-act="exportAll">匯出全部</button>
  <button class="bt-btn bt-edit-only" data-act="import">匯入</button>
  <button class="bt-btn bt-play-only" data-act="stop">回編輯器</button>
  <button class="bt-btn bt-play-only" data-act="restart">重新開始</button>
  <button class="bt-btn bt-play-only" data-act="full">全螢幕</button>
  <span class="bt-sep bt-play-only"></span>
  <button class="bt-btn bt-play-only bt-on" data-act="spd" data-v="1">一倍速</button>
  <button class="bt-btn bt-play-only" data-act="spd" data-v="2">二倍速</button>
  <button class="bt-btn bt-play-only" data-act="spd" data-v="3">三倍速</button>
  <input type="file" accept=".json,application/json">
</div>
<div class="bt-body">
  <div class="bt-left">
    <div class="bt-card bt-edit-only">
      <h5>地圖工具</h5>
      <div class="bt-tools"></div>
      <div class="bt-row" style="margin-top:8px">
        <button class="bt-btn bt-sm" data-act="rect">方框填滿</button>
        <label class="bt-field" style="margin:0;flex:1 1 auto"><span style="flex:0 0 auto">大小</span><select data-set="size"><option value="30x18">30 × 18</option><option value="36x20">36 × 20</option><option value="50x28">50 × 28</option></select></label>
      </div>
      <p class="bt-note">左鍵畫，右鍵擦。入口與出口可以放好幾個。</p>
    </div>
    <div class="bt-card bt-edit-only">
      <h5>波次</h5>
      <div class="bt-tabs"></div>
      <div class="bt-grps"></div>
      <div class="bt-row" style="margin-top:8px">
        <button class="bt-btn bt-sm" data-act="addGrp">新增一組敵人</button>
        <button class="bt-btn bt-sm" data-act="autoWaves">依種子自動排波次</button>
      </div>
      <p class="bt-note bt-w6"></p>
    </div>
    <div class="bt-card bt-play-only">
      <h5>平台（每次選一塊放）</h5>
      <div class="bt-offers"></div>
      <p class="bt-note bt-pinfo"></p>
      <div class="bt-row" style="margin-top:8px"><button class="bt-btn bt-sm" data-act="skip"></button><span class="bt-note" style="margin:0">按 <b>R</b> 或右鍵旋轉</span></div>
    </div>
    <div class="bt-card bt-play-only">
      <h5>砲塔（蓋在平台上）</h5>
      <div class="bt-shop"></div>
    </div>
    <div class="bt-card bt-play-only">
      <h5>選取</h5>
      <div class="bt-info"></div>
    </div>
    <div class="bt-card bt-play-only">
      <h5>零件倉庫</h5>
      <div class="bt-parts"></div>
      <p class="bt-note">選取砲塔後點空插槽，再點這裡的零件就能裝上。平台被打穿時，上面的零件會一起消失。</p>
    </div>
  </div>
  <div class="bt-stage">
    <div class="bt-hud bt-play-only">
      <div class="bt-status"></div>
      <button class="bt-btn bt-go" data-act="wave"></button>
    </div>
    <canvas class="bt-canvas" tabindex="0"></canvas>
    <p class="bt-tip"></p>
    <ul class="bt-advs bt-play-only"></ul>
    <div class="bt-over" hidden></div>
    <div class="bt-msgs"></div>
  </div>
  <div class="bt-right">
    <div class="bt-card bt-edit-only">
      <h5>地圖清單</h5>
      <div class="bt-levels"></div>
      <div class="bt-row">
        <button class="bt-btn bt-sm" data-act="newLv">新增</button>
        <button class="bt-btn bt-sm" data-act="dupLv">複製</button>
        <button class="bt-btn bt-sm" data-act="upLv">上移</button>
        <button class="bt-btn bt-sm bt-warn" data-act="delLv">刪除</button>
      </div>
    </div>
    <div class="bt-card bt-edit-only">
      <h5>地圖設定</h5>
      <label class="bt-field"><span>名稱</span><input data-set="name" maxlength="30"></label>
      <label class="bt-field"><span>亂數種子</span><input data-set="seed" inputmode="numeric"><button class="bt-btn bt-xs" type="button" data-act="dice">換一個</button></label>
      <label class="bt-field"><span>基地生命</span><select data-set="lives">${sel([10, 15, 20, 25, 30], v => v + ' 條')}</select></label>
      <label class="bt-field"><span>起始金幣</span><select data-set="gold">${sel([200, 300, 500, 800], v => v + ' 金')}</select></label>
      <label class="bt-field"><span>每波送平台</span><select data-set="free">${sel([2, 3, 5], v => v + ' 塊')}</select></label>
      <label class="bt-field"><span>掘洞浮動</span><select data-set="dig"><option value="s">小</option><option value="m">中</option><option value="l">大</option></select></label>
      <label class="bt-field"><span>第六波首領</span><select data-set="boss"><option value="auto">依種子決定</option>${sel(BOSS_TYPES, v => ENEMIES[v].name)}</select></label>
    </div>
    <div class="bt-card bt-edit-only">
      <h5>檢查結果</h5>
      <ul class="bt-checks"></ul>
    </div>
  </div>
</div>`;
      this.appendChild(sh);
      this.shell = sh;
      const q = (s) => sh.querySelector(s);
      this.stageEl = q('.bt-stage');
      this.canvas = q('canvas.bt-canvas');
      this.ctx = this.canvas.getContext('2d');
      this.tipEl = q('.bt-tip');
      this.overEl = q('.bt-over');
      this.msgsEl = q('.bt-msgs');
      this.fileEl = q('input[type=file]');
      this.levelsEl = q('.bt-levels');
      this.checksEl = q('.bt-checks');
      this.tabsEl = q('.bt-tabs');
      this.grpsEl = q('.bt-grps');
      this.w6El = q('.bt-w6');
      this.offersEl = q('.bt-offers');
      this.pinfoEl = q('.bt-pinfo');
      this.shopEl = q('.bt-shop');
      this.infoEl = q('.bt-info');
      this.statusEl = q('.bt-status');
      this.advsEl = q('.bt-advs');
      this.partsEl = q('.bt-parts');
      const tools = q('.bt-tools');
      tools.innerHTML = TOOLS.map(t => '<button class="bt-tool' + (t[0] === this.tool ? ' bt-sel' : '') + '" data-tool="' + t[0] + '"><i style="background:' + t[2] + ';border:2px solid ' + (t[0] === '.' ? COL.alt : t[2]) + '"></i>' + t[1] + '</button>').join('');
      tools.addEventListener('click', ev => {
        const b = ev.target.closest('[data-tool]');
        if (!b) return;
        this.tool = b.getAttribute('data-tool');
        tools.querySelectorAll('.bt-tool').forEach(x => x.classList.toggle('bt-sel', x === b));
      });
      this.shopEl.innerHTML = TOWER_KEYS.map((k, i) => '<button class="bt-twr" data-twr="' + k + '" title="' + TOWERS[k].desc + '"><b>' + (i < 3 ? i + 1 : i + 2) + '. ' + TOWERS[k].name + '</b><span></span></button>').join('');
      this.shopEl.addEventListener('click', ev => {
        const b = ev.target.closest('[data-twr]');
        if (!b || b.disabled) return;
        const k = b.getAttribute('data-twr');
        this.sel = this.sel && this.sel.kind === 'tower' && this.sel.type === k ? null : { kind: 'tower', type: k };
        this.refreshPlay();
      });
      sh.addEventListener('click', ev => {
        const b = ev.target.closest('[data-act]');
        if (b && sh.contains(b)) this.act(b.getAttribute('data-act'), b);
      });
      sh.querySelectorAll('[data-set]').forEach(el => el.addEventListener(el.tagName === 'INPUT' ? 'input' : 'change', () => this.setField(el.getAttribute('data-set'), el.value)));
      this.fileEl.addEventListener('change', () => this.importFile());
      const cv = this.canvas;
      cv.addEventListener('contextmenu', ev => ev.preventDefault());
      cv.addEventListener('pointerdown', ev => this.onDown(ev));
      cv.addEventListener('pointermove', ev => this.onMove(ev));
      cv.addEventListener('pointerup', () => this.onUp());
      cv.addEventListener('pointerleave', () => { this.hover = null; });
      cv.addEventListener('wheel', ev => {
        if (this.playing && this.sel && this.sel.kind === 'piece') { ev.preventDefault(); this.rotate(); }
      }, { passive: false });
    }

    /* ══ 編輯 ══ */
    setField(f, v) {
      const L = this.lv;
      if (f === 'name') { L.name = v.trim() || '未命名地圖'; this.renderList(); }
      else if (f === 'seed') { const n = parseInt(v, 10); if (n >= 0) L.seed = n % 1000000; this.renderWaves(); this.check(); }
      else if (f === 'lives' || f === 'gold' || f === 'free') L[f] = +v;
      else if (f === 'dig') L.dig = v;
      else if (f === 'boss') { L.boss = v; this.renderWaves(); this.check(); }
      else if (f === 'size') {
        const [w, h] = v.split('x').map(Number);
        const rows = [];
        for (let y = 0; y < h; y++) { let r = ''; for (let x = 0; x < w; x++) r += (L.rows[y] && L.rows[y][x]) || '.'; rows.push(r); }
        L.w = w; L.h = h; L.rows = rows;
        this.fit(); this.check();
      }
      this.save();
    }
    syncSettings() {
      const L = this.lv, sh = this.shell;
      sh.querySelector('[data-set="name"]').value = L.name;
      sh.querySelector('[data-set="seed"]').value = L.seed;
      sh.querySelector('[data-set="lives"]').value = String(L.lives);
      sh.querySelector('[data-set="gold"]').value = String(L.gold);
      sh.querySelector('[data-set="free"]').value = String(L.free);
      sh.querySelector('[data-set="dig"]').value = L.dig;
      sh.querySelector('[data-set="boss"]').value = L.boss;
      const sz = sh.querySelector('[data-set="size"]'), key = L.w + 'x' + L.h;
      if (![].some.call(sz.options, o => o.value === key)) { const o = document.createElement('option'); o.value = key; o.textContent = L.w + ' × ' + L.h; sz.appendChild(o); }
      sz.value = key;
    }
    renderList() {
      this.levelsEl.innerHTML = '';
      this.data.levels.forEach((l, i) => {
        const b = document.createElement('button');
        b.type = 'button';
        b.className = 'bt-lv' + (l.id === this.data.current ? ' bt-sel' : '');
        b.textContent = (i + 1) + '. ' + l.name;
        b.addEventListener('click', () => this.selectLevel(l.id));
        this.levelsEl.appendChild(b);
      });
    }
    selectLevel(id) {
      if (this.playing) this.stopPlay();
      this.data.current = id;
      this.delArm = false;
      this.renderList(); this.syncSettings(); this.renderWaves(); this.fit(); this.check(); this.save();
      this.tipEl.innerHTML = '編輯地圖：選左邊的工具在格子上畫。按「開始遊戲」立刻試玩。';
    }
    renderWaves() {
      const L = this.lv;
      this.tabsEl.innerHTML = L.waves.map((w, i) => '<button class="bt-btn bt-xs' + (i === this.waveTab ? ' bt-on' : '') + '" data-tab="' + i + '">第 ' + (i + 1) + ' 波</button>').join('');
      this.tabsEl.querySelectorAll('[data-tab]').forEach(b => b.addEventListener('click', () => { this.waveTab = +b.getAttribute('data-tab'); this.renderWaves(); }));
      const gates = L.rows.join('').split('').filter(c => c === 'S').length;
      const wv = L.waves[this.waveTab];
      const o = (arr, cur, fmt) => arr.map(v => '<option value="' + v + '"' + (String(v) === String(cur) ? ' selected' : '') + '>' + fmt(v) + '</option>').join('');
      let html = '';
      wv.forEach((g, i) => {
        const gateOpts = [-1].concat(Array.from({ length: Math.max(1, gates) }, (_, k) => k));
        html += '<div class="bt-grp" data-g="' + i + '">' +
          '<select data-f="type"><optgroup label="一般敵人">' + o(WAVE_TYPES, g.type, v => ENEMIES[v].name) + '</optgroup><optgroup label="首領">' + o(BOSS_TYPES, g.type, v => ENEMIES[v].name) + '</optgroup></select>' +
          '<select data-f="n">' + o(OPT.n.indexOf(g.n) >= 0 ? OPT.n : OPT.n.concat([g.n]), g.n, v => v + ' 隻') + '</select>' +
          '<select data-f="gap">' + o(OPT.gap.indexOf(g.gap) >= 0 ? OPT.gap : OPT.gap.concat([g.gap]), g.gap, v => '每 ' + v + ' 秒') + '</select>' +
          '<select data-f="at">' + o(OPT.at.indexOf(g.at) >= 0 ? OPT.at : OPT.at.concat([g.at]), g.at, v => '第 ' + v + ' 秒') + '</select>' +
          (g.type === 'lurk' ? '<select disabled><option>隨機格子</option></select>' : '<select data-f="gate">' + o(gateOpts, g.gate, v => v < 0 ? '輪流' : '入口 ' + (v + 1)) + '</select>') +
          '<button class="bt-btn bt-xs bt-warn" data-del="' + i + '">刪除這組</button></div>';
      });
      this.grpsEl.innerHTML = html;
      this.grpsEl.querySelectorAll('.bt-grp[data-g]').forEach(row => {
        const i = +row.getAttribute('data-g');
        row.querySelectorAll('select').forEach(s => s.addEventListener('change', () => {
          const f = s.getAttribute('data-f');
          wv[i][f] = f === 'type' ? s.value : +s.value;
          if (f === 'type') { if (isBoss(s.value)) wv[i].n = 1; this.renderWaves(); }
          this.save();
        }));
      });
      this.grpsEl.querySelectorAll('[data-del]').forEach(b => b.addEventListener('click', () => { wv.splice(+b.getAttribute('data-del'), 1); this.renderWaves(); this.save(); }));
      this.w6El.innerHTML = this.waveTab === 5 ? '這一波會出現首領<b>' + ENEMIES[new TD(L).bossFor(6)].name + '</b>（在地圖設定更換），上面設定的是陪它一起來的敵人。' : '每一波結束都會進入建造階段。堵死迷宮時，開波會額外派出破牆者。';
    }
    check() {
      const L = this.lv;
      const out = [];
      const g = new TD(L);
      if (!g.gates.length) out.push(['e', '還沒放入口。']);
      if (!g.exits.length) out.push(['e', '還沒放出口。']);
      if (g.gates.length && g.exits.length) {
        const bad = g.gates.filter(k => g.open[k] >= INF).length;
        if (bad) out.push(['e', '有 ' + bad + ' 個入口走不到出口。']);
        else out.push(['o', '入口 ' + g.gates.length + ' 個、出口 ' + g.exits.length + ' 個，路線暢通。']);
        let build = 0;
        for (const c of g.terr) if (c === '.') build++;
        out.push(['o', '可建造的格子 ' + build + ' 格。']);
      }
      const total = L.waves.reduce((s, w) => s + w.reduce((a, gg) => a + gg.n, 0), 0);
      out.push(['o', '六波共 ' + total + ' 隻敵人，第六波加上首領' + ENEMIES[g.bossFor(6)].name + '。']);
      this.canPlay = !!(g.gates.length && g.exits.length && !g.gates.some(k => g.open[k] >= INF));
      this.checksEl.innerHTML = out.map(o => '<li class="bt-' + o[0] + '">' + o[1] + '</li>').join('');
      const pb = this.shell.querySelector('[data-act="play"]');
      pb.disabled = !this.canPlay;
    }
    cellOf(ev) {
      const r = this.canvas.getBoundingClientRect();
      const W = this.playing ? this.game.w : this.lv.w, H = this.playing ? this.game.h : this.lv.h;
      const x = Math.floor((ev.clientX - r.left) / (r.width / W)), y = Math.floor((ev.clientY - r.top) / (r.height / H));
      if (x < 0 || y < 0 || x >= W || y >= H) return null;
      return { x: x, y: y };
    }
    paint(x, y, ch) {
      const L = this.lv, r = L.rows[y];
      L.rows[y] = r.slice(0, x) + ch + r.slice(x + 1);
    }
    onDown(ev) {
      const c = this.cellOf(ev);
      if (!c) return;
      ev.preventDefault();
      if (this.playing) { this.playClick(c, ev.button); return; }
      this.canvas.setPointerCapture(ev.pointerId);
      const ch = ev.button === 2 ? '.' : this.tool;
      this.drag = { ch: ch, sx: c.x, sy: c.y, x: c.x, y: c.y, rect: this.rectMode };
      if (!this.rectMode) this.paint(c.x, c.y, ch);
    }
    onMove(ev) {
      const c = this.cellOf(ev);
      this.hover = c;
      if (this.playing || !this.drag || !c) return;
      const d = this.drag;
      if (d.rect) { d.x = c.x; d.y = c.y; return; }
      const n = Math.max(Math.abs(c.x - d.x), Math.abs(c.y - d.y));
      for (let i = 1; i <= n; i++) this.paint(Math.round(d.x + (c.x - d.x) * i / n), Math.round(d.y + (c.y - d.y) * i / n), d.ch);
      d.x = c.x; d.y = c.y;
    }
    onUp() {
      const d = this.drag;
      if (!d) return;
      this.drag = null;
      if (d.rect) for (let y = Math.min(d.sy, d.y); y <= Math.max(d.sy, d.y); y++) for (let x = Math.min(d.sx, d.x); x <= Math.max(d.sx, d.x); x++) this.paint(x, y, d.ch);
      this.save(); this.check(); this.renderWaves();
    }

    /* ══ 按鈕 ══ */
    act(a, btn) {
      const L = this.lv, g = this.game;
      if (a !== 'delLv') this.disarm();
      switch (a) {
        case 'play': if (this.canPlay) this.startPlay(); break;
        case 'stop': if (document.fullscreenElement) document.exitFullscreen(); this.stopPlay(); break;
        case 'full':
          if (document.fullscreenElement) document.exitFullscreen();
          else if (this.shell.requestFullscreen) this.shell.requestFullscreen().catch(() => this.msg('這個瀏覽器不允許全螢幕。', 'warning'));
          break;
        case 'restart': this.startPlay(); break;
        case 'spd':
          this.speed = +btn.getAttribute('data-v');
          this.shell.querySelectorAll('[data-act="spd"]').forEach(b => b.classList.toggle('bt-on', b === btn));
          break;
        case 'rect': this.rectMode = !this.rectMode; btn.classList.toggle('bt-on', this.rectMode); break;
        case 'dice': L.seed = Math.floor(Math.random() * 999999) + 1; this.syncSettings(); this.save(); break;
        case 'addGrp': L.waves[this.waveTab].push(normGroup({ type: 'inf', n: 5, gap: 1, gate: -1, at: 0 })); this.renderWaves(); this.save(); break;
        case 'autoWaves': L.waves = autoWaves(L.seed); this.renderWaves(); this.save(); this.msg('已依種子重新排好六波。', 'success'); break;
        case 'exportOne': download(safeName(L.name) + '.json', JSON.stringify({ format: 'block-td', levels: [this.pack(L)] }, null, 1)); break;
        case 'exportAll': download('block-td-levels.json', JSON.stringify({ format: 'block-td', levels: this.data.levels.map(l => this.pack(l)) }, null, 1)); break;
        case 'import': this.fileEl.value = ''; this.fileEl.click(); break;
        case 'newLv': { const n = normLevel({ name: '新地圖 ' + (this.data.levels.length + 1), rows: blankMap(36, 20), seed: Math.floor(Math.random() * 999999) + 1 }); this.data.levels.push(n); this.selectLevel(n.id); break; }
        case 'dupLv': { const n = normLevel(Object.assign({}, this.pack(L), { name: L.name + ' 複本' })); this.data.levels.splice(this.data.levels.indexOf(L) + 1, 0, n); this.selectLevel(n.id); break; }
        case 'upLv': { const k = this.data.levels.indexOf(L); if (k > 0) { this.data.levels.splice(k, 1); this.data.levels.splice(k - 1, 0, L); this.renderList(); this.save(); } break; }
        case 'delLv':
          if (this.data.levels.length <= 1) { this.msg('至少要保留一張地圖。', 'warning'); break; }
          if (!this.delArm) { this.delArm = true; btn.textContent = '再按一次刪除'; clearTimeout(this._delT); this._delT = setTimeout(() => this.disarm(), 2500); break; }
          { const k = this.data.levels.indexOf(L); this.data.levels.splice(k, 1); this.disarm(); this.selectLevel(this.data.levels[Math.max(0, k - 1)].id); }
          break;
        case 'skip': if (g && g.skipPieces()) { this.sel = null; this.refreshPlay(); } break;
        case 'wave': if (g && g.phase === 'build') { g.startWave(); this.sel = this.sel && this.sel.kind === 'piece' ? null : this.sel; if (g.lastBonus) this.msg('提早開波，獎勵 ' + g.lastBonus + ' 金。', 'success'); this.refreshPlay(); } break;
      }
    }
    disarm() { this.delArm = false; const b = this.shell && this.shell.querySelector('[data-act="delLv"]'); if (b) b.textContent = '刪除'; }
    pack(l) { return { name: l.name, seed: l.seed, w: l.w, h: l.h, rows: l.rows.slice(), lives: l.lives, gold: l.gold, free: l.free, dig: l.dig, boss: l.boss, waves: l.waves.map(w => w.map(g => Object.assign({}, g))) }; }
    importFile() {
      const f = this.fileEl.files && this.fileEl.files[0];
      if (!f) return;
      const rd = new FileReader();
      rd.onload = () => {
        let list = [];
        try { const j = JSON.parse(rd.result); list = Array.isArray(j) ? j : Array.isArray(j.levels) ? j.levels : j.rows ? [j] : []; } catch (e) { list = []; }
        if (!list.length) { this.msg('這個檔案裡找不到地圖。', 'danger'); return; }
        let last = null;
        for (const o of list) { const n = normLevel(Object.assign({}, o, { id: null })); this.data.levels.push(n); last = n; }
        this.selectLevel(last.id);
        this.msg('已匯入 ' + list.length + ' 張地圖。', 'success');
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

    /* ══ 遊戲 ══ */
    startPlay() {
      if (activePlayer && activePlayer !== this) activePlayer.stopPlay();
      activePlayer = this;
      this.playing = true;
      this.sel = null; this.slotPick = -1;
      this.game = new TD(this.lv);
      this.shell.classList.add('bt-playing');
      this._ui = '';
      this.fit();
      this.refreshPlay();
      this.canvas.focus({ preventScroll: true });
    }
    stopPlay() {
      this.playing = false;
      this.game = null;
      if (activePlayer === this) activePlayer = null;
      this.shell.classList.remove('bt-playing');
      uivHide(this.overEl);
      this.fit();
      this.tipEl.innerHTML = '編輯地圖：選左邊的工具在格子上畫。按「開始遊戲」立刻試玩。';
    }
    rotate() {
      const g = this.game;
      if (!g || !this.sel || this.sel.kind !== 'piece') return;
      const o = g.offers[this.sel.i];
      if (o) { o.rot = (o.rot + 1) & 3; this._ghostKey = ''; this.refreshOffers(); }
    }
    anchorFor(c) {
      const g = this.game, o = g.offers[this.sel.i];
      const cells = shapeCells(o.key, o.rot);
      const bw = Math.max(...cells.map(p => p[0])) + 1, bh = Math.max(...cells.map(p => p[1])) + 1;
      return [c.x - Math.floor((bw - 1) / 2), c.y - Math.floor((bh - 1) / 2)];
    }
    playClick(c, button) {
      const g = this.game;
      if (!g || g.phase === 'pick' || g.phase === 'over' || g.phase === 'endless?') return;
      if (button === 2) { if (this.sel && this.sel.kind === 'piece') this.rotate(); else { this.sel = null; this.refreshPlay(); } return; }
      const k = g.idx(c.x, c.y);
      if (this.sel && this.sel.kind === 'piece') {
        if (g.phase !== 'build') { this.msg('平台只能在波與波之間蓋。', 'warning'); return; }
        const [ax, ay] = this.anchorFor(c);
        const cells = g.pieceCells(this.sel.i, ax, ay);
        if (!g.canPlace(cells)) { this.msg('這裡放不下。', 'warning'); return; }
        if (g.gold < g.piecePrice()) { this.msg('金幣不夠買這塊平台。', 'warning'); return; }
        g.placePiece(this.sel.i, ax, ay);
        if (g.blocked) this.msg('迷宮已堵死，開波時會派出破牆者。', 'danger');
        this.sel = null; this._ghostKey = '';
        this.refreshPlay();
        return;
      }
      if (this.sel && this.sel.kind === 'tower') {
        const p = g.plat[k];
        if (!p) { this.msg('砲塔要蓋在平台上。', 'warning'); return; }
        if (p.tower) { this.sel = { kind: 'cell', k: k }; this.refreshPlay(); return; }
        const t = g.buildTower(this.sel.type, k);
        if (!t) { this.msg('金幣不夠。', 'warning'); return; }
        this.sel = { kind: 'cell', k: k };
        this.refreshPlay();
        return;
      }
      if (g.plat[k]) { this.sel = { kind: 'cell', k: k }; this.slotPick = -1; }
      else this.sel = null;
      this.refreshPlay();
    }
    onKey(ev) {
      if (!this.playing || activePlayer !== this) return;
      const tag = (ev.target && ev.target.tagName) || '';
      if (tag === 'INPUT' || tag === 'SELECT' || tag === 'TEXTAREA') return;
      const g = this.game;
      if (ev.key === 'r' || ev.key === 'R') { ev.preventDefault(); this.rotate(); }
      else if (ev.key === 'Escape') { ev.preventDefault(); this.sel = null; this.refreshPlay(); }
      else if (ev.key === 'Enter') { ev.preventDefault(); this.act('wave'); }
      else if (KEY_TOWER[ev.key]) { ev.preventDefault(); this.sel = { kind: 'tower', type: KEY_TOWER[ev.key] }; this.refreshPlay(); }
      void g;
    }

    /* ══ 遊戲面板 ══ */
    refreshPlay() {
      const g = this.game;
      if (!g) return;
      this.refreshOffers();
      this.shopEl.querySelectorAll('[data-twr]').forEach(b => {
        const k = b.getAttribute('data-twr'), price = g.towerPrice(k);
        b.querySelector('span').textContent = price + ' 金' + (g.mod.lv2[k] ? '（直接二級）' : '');
        b.disabled = g.gold < price;
        b.classList.toggle('bt-sel', !!(this.sel && this.sel.kind === 'tower' && this.sel.type === k));
      });
      this.renderInfo();
      this.renderStatus();
      this.renderOver();
    }
    refreshOffers() {
      const g = this.game;
      if (!g) return;
      const key = JSON.stringify([g.offers, this.sel, g.phase, g.gold, g.pieceUsed, g.skipCount]);
      if (key === this._offKey) return;
      this._offKey = key;
      this.offersEl.innerHTML = '';
      const dpr = window.devicePixelRatio || 1;
      g.offers.forEach((o, i) => {
        const b = document.createElement('button');
        b.type = 'button';
        b.className = 'bt-offer' + (this.sel && this.sel.kind === 'piece' && this.sel.i === i ? ' bt-sel' : '');
        const cv = document.createElement('canvas');
        cv.width = Math.round(72 * dpr); cv.height = Math.round(52 * dpr);
        const c = cv.getContext('2d');
        c.scale(dpr, dpr);
        const cells = shapeCells(o.key, o.rot);
        const bw = Math.max(...cells.map(p => p[0])) + 1, bh = Math.max(...cells.map(p => p[1])) + 1;
        const s = Math.min(15, Math.floor(64 / bw), Math.floor(46 / bh));
        const ox = (72 - bw * s) / 2, oy = (52 - bh * s) / 2;
        c.fillStyle = SHAPES[o.key].color;
        for (const [x, y] of cells) c.fillRect(ox + x * s + 1, oy + y * s + 1, s - 2, s - 2);
        if (o.mark) {
          const [mx, my] = cells[o.mark.i];
          c.fillStyle = COL.bg; c.beginPath(); c.arc(ox + (mx + 0.5) * s, oy + (my + 0.5) * s, s * 0.32, 0, Math.PI * 2); c.fill();
          c.fillStyle = o.mark.type === 'lv' ? COL.yellow : COL.key; c.beginPath(); c.arc(ox + (mx + 0.5) * s, oy + (my + 0.5) * s, s * 0.18, 0, Math.PI * 2); c.fill();
        }
        b.appendChild(cv);
        const sp = document.createElement('span');
        sp.textContent = { I: '長條', O: '方塊', T: 'T 形', S: 'S 形', Z: 'Z 形', J: 'J 形', L: 'L 形' }[o.key] + (o.mark ? (o.mark.type === 'lv' ? '・升' : '・遠') : '');
        b.appendChild(sp);
        b.disabled = g.phase !== 'build';
        b.addEventListener('click', () => {
          this.sel = this.sel && this.sel.kind === 'piece' && this.sel.i === i ? null : { kind: 'piece', i: i };
          this._ghostKey = '';
          this.refreshPlay();
        });
        this.offersEl.appendChild(b);
      });
      const fl = g.freeLeft();
      this.pinfoEl.innerHTML = g.phase === 'build'
        ? (fl > 0 ? '本波免費平台還剩 <b>' + fl + '</b> 塊。' : '免費平台用完了，下一塊 <b>' + g.piecePrice() + '</b> 金。') + '放下就不能拆。'
        : '戰鬥中不能蓋平台，砲塔可以照常蓋。';
      const sk = this.shell.querySelector('[data-act="skip"]');
      const sp = g.skipPrice();
      sk.textContent = '換一組' + (sp ? '（' + sp + ' 金）' : '（免費）');
      sk.disabled = g.phase !== 'build' || g.gold < sp;
    }
    renderInfo() {
      const g = this.game, s = this.sel;
      let html = '';
      if (!s) html = '<p>點平台或砲塔查看資訊。選好砲塔再點平台空格就能蓋。</p><p>數字鍵 1、2、3、5、6、7 可以快速選砲塔。</p>';
      else if (s.kind === 'piece') html = '<p>移到地圖上會顯示平台預覽和新的敵人路線。按 <b>R</b>、滑鼠滾輪或右鍵旋轉。</p>';
      else if (s.kind === 'tower') html = '<h6>' + TOWERS[s.type].name + '</h6><p>' + TOWERS[s.type].desc + '</p><p>點一格空的平台就能蓋。</p>';
      else if (s.kind === 'cell') {
        const p = g.plat[s.k];
        if (!p) { this.sel = null; html = '<p>這格平台已經被打穿了。</p>'; }
        else {
          html += '<p>平台耐久 <b style="color:#E3D322">' + Math.ceil(p.hp) + ' / ' + p.max + '</b>，補強 ' + p.reinf + ' / 3</p>';
          if (p.mark && !p.tower) html += '<p>這格有<b style="color:' + (p.mark === 'lv' ? COL.yellow : COL.key) + '">' + (p.mark === 'lv' ? '升級標示：蓋在這裡的砲塔直接升一級' : '範圍標示：蓋在這裡的砲塔範圍加一格') + '</b>。</p>';
          html += '<div class="bt-row"><button class="bt-btn bt-xs" data-i="reinf"' + (p.reinf >= 3 || g.gold < 25 ? ' disabled' : '') + '>補強平台（25 金）</button></div>';
          const t = p.tower;
          if (t) {
            const T = TOWERS[t.type], st = g.stats(t);
            html += '<h6 style="margin-top:10px">' + T.name + '　' + t.lv + ' 級</h6>';
            const line = [];
            if (T.dmg) line.push('傷害 ' + st.dmg.toFixed(1));
            if (T.rate) line.push('每秒 ' + st.rate.toFixed(2) + ' 次');
            if (T.bolts) line.push(st.bolts + ' 道雷');
            if (T.slow) line.push('減速 ' + Math.round(st.slow * 100) + '%' + (t.lv >= 3 ? '，會凍住' : ''));
            if (T.curse) line.push('敲牆速度 -' + Math.round(st.curse * 100) + '%');
            if (t.type === 'support') line.push('傷害 +' + Math.round(T.buffDmg[t.lv - 1] * 100) + '%，射速 +' + Math.round(T.buffRate[t.lv - 1] * 100) + '%');
            line.push('範圍 ' + st.range.toFixed(1) + ' 格');
            html += '<p>' + line.join('，') + '</p>';
            if (t.stun > 0) html += '<p style="color:' + COL.yellow + '">被震波癱瘓，暫時停擺</p>';
            if (t.bless) html += '<p style="color:' + (t.bless === 'lv' ? COL.yellow : COL.key) + '">祝福平台：' + (t.bless === 'lv' ? '蓋好時直接升了一級' : '範圍永久加一格') + '</p>';
            const uc = Math.round(upCost(t.type, t.lv) * g.mod.towerCost);
            html += '<div class="bt-row">' + (t.lv < 3 ? '<button class="bt-btn bt-xs" data-i="up"' + (g.gold < uc ? ' disabled' : '') + '>升到 ' + (t.lv + 1) + ' 級（' + uc + ' 金）</button>' : '<span class="bt-note" style="margin:0">已滿級</span>') +
              '<button class="bt-btn bt-xs bt-warn" data-i="sell">賣掉（退 ' + Math.round(t.inv * 0.6) + ' 金）</button></div>';
            html += '<div class="bt-slots">' + t.slots.map((sl, i) => sl
              ? '<button class="bt-slot bt-full" data-slot="' + i + '" style="border-color:' + RARITY_COL[sl.r] + '">' + RARITY[sl.r] + '　' + PARTS[sl.kind].fmt(PARTS[sl.kind].v[sl.r]) + '　（點擊拔下）</button>'
              : '<button class="bt-slot' + (this.slotPick === i ? ' bt-sel' : '') + '" data-slot="' + i + '">空插槽' + (this.slotPick === i ? '：請點右邊零件倉庫的零件' : '') + '</button>').join('') + '</div>';
          }
        }
      }
      const key = html + g.gold;
      if (key === this._infoKey) return;
      this._infoKey = key;
      this.infoEl.innerHTML = html;
      this.infoEl.querySelectorAll('[data-i]').forEach(b => b.addEventListener('click', () => {
        const p = g.plat[this.sel.k], t = p && p.tower;
        const a = b.getAttribute('data-i');
        if (a === 'reinf') g.reinforce(this.sel.k);
        else if (a === 'up' && t) g.upgradeTower(t);
        else if (a === 'sell' && t) { g.sellTower(t); this.slotPick = -1; }
        this.refreshPlay();
      }));
      this.infoEl.querySelectorAll('[data-slot]').forEach(b => b.addEventListener('click', () => {
        const t = g.plat[this.sel.k].tower, i = +b.getAttribute('data-slot');
        if (t.slots[i]) { g.unequip(t, i); this.slotPick = -1; }
        else this.slotPick = this.slotPick === i ? -1 : i;
        this.refreshPlay();
      }));
    }
    renderStatus() {
      const g = this.game;
      const remain = g.phase === 'wave' ? g.enemies.length + g.spawnList.length + g.lurks.length : 0;
      const wtxt = g.wave === 0 ? '尚未開始' : g.wave <= 6 ? '第 ' + g.wave + ' / 6 波' : '無盡模式第 ' + g.wave + ' 波';
      const html = '<span>生命<b>' + g.lives + ' / ' + g.maxLives + '</b><span class="bt-life"><i style="width:' + Math.max(0, g.lives / g.maxLives * 100) + '%;background:' + (g.lives / g.maxLives > 0.5 ? COL.green : g.lives / g.maxLives > 0.25 ? COL.yellow : COL.red) + '"></i></span></span>' +
        '<span>金幣<b>' + g.gold + '</b></span><span>波次<b>' + wtxt + '</b></span>' +
        (g.phase === 'wave' ? '<span>剩餘敵人<b>' + remain + '</b></span>' : '') +
        '<span>擊殺<b>' + g.kills + '</b></span><span>賭局等級<b>' + g.gamble + '</b></span>' +
        '<span>迷宮<b style="color:' + (g.blocked ? COL.red : COL.green) + '">' + (g.blocked ? '已堵死' : '暢通') + '</b></span>';
      if (html !== this._stKey) { this._stKey = html; this.statusEl.innerHTML = html; }
      const wb = this.shell.querySelector('[data-act="wave"]');
      const nb = g.phase === 'build' ? '開始第 ' + (g.wave + 1) + ' 波' + (Math.round(g.buildT) > 0 ? '（提早 +' + Math.round(g.buildT) + ' 金）' : '') : g.phase === 'wave' ? '戰鬥中' : '等待中';
      if (wb.textContent !== nb) wb.textContent = nb;
      wb.disabled = g.phase !== 'build';
      const ah = g.advs.length ? '<li>全局優勢</li>' + g.advs.map(a => '<li><b>' + a.name + '</b>：' + a.desc + (a.cost ? '<em>，代價：' + a.cost + '</em>' : '') + '</li>').join('') : '';
      if (ah !== this._advKey) { this._advKey = ah; this.advsEl.innerHTML = ah; }
      const ph = g.parts.length ? g.parts.slice().sort((a, b) => b.r - a.r).map(p => '<button class="bt-part" data-pid="' + p.id + '" style="border-color:' + RARITY_COL[p.r] + '">' + RARITY[p.r] + '　' + PARTS[p.kind].fmt(PARTS[p.kind].v[p.r]) + '</button>').join('') : '<span class="bt-note" style="margin:0">空的。打倒破牆者會掉零件。</span>';
      if (ph + this.slotPick !== this._ptKey) {
        this._ptKey = ph + this.slotPick;
        this.partsEl.innerHTML = ph;
        this.partsEl.querySelectorAll('[data-pid]').forEach(b => b.addEventListener('click', () => {
          const part = g.parts.find(p => p.id === b.getAttribute('data-pid'));
          const p = this.sel && this.sel.kind === 'cell' ? g.plat[this.sel.k] : null;
          if (!p || !p.tower) { this.msg('先選一座砲塔，再點它的空插槽。', 'warning'); return; }
          let slot = this.slotPick;
          if (slot < 0) slot = p.tower.slots.indexOf(null);
          if (slot < 0) { this.msg('這座砲塔的插槽滿了。', 'warning'); return; }
          g.equip(p.tower, slot, part);
          this.slotPick = -1;
          this.refreshPlay();
        }));
      }
    }
    renderOver() {
      const g = this.game, o = this.overEl;
      const key = g.phase + (g.advOffer ? g.advOffer.map(a => a.id).join() : '') + g.gold + g.advRerolls;
      if (key === this._overKey) return;
      this._overKey = key;
      if (g.phase === 'pick' && g.advOffer) {
        o.className = 'bt-over';
        const rc = g.advRerollCost();
        o.innerHTML = '<h3>' + (g.wave === 0 ? '選一張全局優勢' : '無盡模式：再選一張全局優勢') + '</h3><p>兩張選一張，整場有效。紅框是附帶代價的牌。</p><div class="bt-cards">' +
          g.advOffer.map((a, i) => '<button class="bt-adv' + (a.cost ? ' bt-cost' : '') + '" data-adv="' + i + '"><b>' + a.name + '</b><span>' + a.desc + '</span>' + (a.cost ? '<em>代價：' + a.cost + '</em>' : '') + '<small>' + { econ: '經濟', build: '建造', tower: '砲塔', gamble: '賭局', control: '控場', cost: '代價牌' }[a.cat] + '</small></button>').join('') +
          '</div><div class="bt-row" style="justify-content:center"><button class="bt-btn" data-rr="1"' + (g.gold < rc ? ' disabled' : '') + '>重抽（' + rc + ' 金，目前 ' + g.gold + ' 金）</button></div>';
        o.querySelectorAll('[data-adv]').forEach(b => b.addEventListener('click', () => { g.chooseAdv(+b.getAttribute('data-adv')); this._offKey = ''; this.refreshPlay(); }));
        o.querySelector('[data-rr]').addEventListener('click', () => { g.rerollAdv(); this.refreshPlay(); });
        uivShow(o);
      } else if (g.phase === 'endless?') {
        o.className = 'bt-over bt-good';
        o.innerHTML = '<h3>挺過' + ENEMIES[g.lastBoss || 'boss'].name + '！</h3><p>六波全部守住，剩餘生命 ' + g.lives + ' / ' + g.maxLives + '，擊殺 ' + g.kills + '。</p><p>要以現在的地圖和資源進入無盡模式嗎？無盡模式每三波可以再選一張全局優勢，每六波會有一隻首領，五種輪流出場。</p><div class="bt-row" style="justify-content:center"><button class="bt-btn bt-go" data-end="go">進入無盡模式</button><button class="bt-btn" data-end="stop">回編輯器</button></div>';
        o.querySelector('[data-end="go"]').addEventListener('click', () => { g.enterEndless(); this.refreshPlay(); });
        o.querySelector('[data-end="stop"]').addEventListener('click', () => this.stopPlay());
        uivShow(o);
      } else if (g.phase === 'over') {
        o.className = 'bt-over bt-bad';
        o.innerHTML = '<h3>基地失守</h3><p>' + (g.wave > 6 ? '無盡模式撐到第 ' + g.wave + ' 波。' : '撐到第 ' + g.wave + ' 波。') + '擊殺 ' + g.kills + '。</p><div class="bt-row" style="justify-content:center"><button class="bt-btn bt-go" data-end="again">重新開始</button><button class="bt-btn" data-end="stop">回編輯器</button></div>';
        o.querySelector('[data-end="again"]').addEventListener('click', () => this.startPlay());
        o.querySelector('[data-end="stop"]').addEventListener('click', () => this.stopPlay());
        uivShow(o);
      } else uivHide(o);
    }

    /* ══ 尺寸與迴圈 ══ */
    fit() {
      const W = this.playing && this.game ? this.game.w : this.lv.w, H = this.playing && this.game ? this.game.h : this.lv.h;
      const availW = Math.max(300, this.stageEl.clientWidth - 6);
      const availH = Math.max(300, window.innerHeight - (this.playing ? 230 : 170));
      const cs = clamp(Math.floor(Math.min(availW / W, availH / H)), 10, this.cellMax);
      this.cs = cs;
      const dpr = window.devicePixelRatio || 1;
      this.canvas.style.width = (cs * W) + 'px';
      this.canvas.style.height = (cs * H) + 'px';
      this.canvas.width = Math.round(cs * W * dpr);
      this.canvas.height = Math.round(cs * H * dpr);
      this.dpr = dpr;
      const hud = this.shell.querySelector('.bt-hud'), adv = this.shell.querySelector('ul.bt-advs');
      if (hud) hud.style.width = (cs * W + 4) + 'px';
      if (adv) adv.style.width = (cs * W) + 'px';
    }
    loop() {
      let last = performance.now(), uiT = 0;
      const step = (now) => {
        if (!this._ready) return;
        const dt = Math.min(0.05, (now - last) / 1000);
        last = now;
        if (this.playing && this.game) {
          let left = dt * this.speed;
          while (left > 0) { const s = Math.min(0.05, left); this.game.update(s); left -= s; }
          uiT += dt;
          if (uiT > 0.15) { uiT = 0; this.refreshPlay(); }
        }
        this.draw(now / 1000);
        this._raf = requestAnimationFrame(step);
      };
      this.fit();
      this._raf = requestAnimationFrame(step);
    }

    /* ══ 繪製 ══ */
    draw(t) {
      const ctx = this.ctx, cs = this.cs;
      if (!ctx || !cs) return;
      ctx.setTransform(this.dpr, 0, 0, this.dpr, 0, 0);
      const g = this.playing ? this.game : null;
      const W = g ? g.w : this.lv.w, H = g ? g.h : this.lv.h;
      const terr = g ? g.terr : this.lv.rows.join('').split('');
      ctx.fillStyle = COL.bg;
      ctx.fillRect(0, 0, W * cs, H * cs);
      for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) this.drawTerr(ctx, terr[y * W + x], x * cs, y * cs, cs, t);
      ctx.strokeStyle = COL.line; ctx.lineWidth = 1;
      ctx.beginPath();
      for (let x = 1; x < W; x++) { ctx.moveTo(x * cs + 0.5, 0); ctx.lineTo(x * cs + 0.5, H * cs); }
      for (let y = 1; y < H; y++) { ctx.moveTo(0, y * cs + 0.5); ctx.lineTo(W * cs, y * cs + 0.5); }
      ctx.stroke();
      if (!g) {
        const d = this.drag;
        if (d && d.rect) {
          ctx.strokeStyle = d.ch === '.' ? COL.red : COL.yellow; ctx.lineWidth = 2; ctx.setLineDash([6, 5]);
          ctx.strokeRect(Math.min(d.sx, d.x) * cs + 1, Math.min(d.sy, d.y) * cs + 1, (Math.abs(d.x - d.sx) + 1) * cs - 2, (Math.abs(d.y - d.sy) + 1) * cs - 2);
          ctx.setLineDash([]);
        } else if (this.hover) { ctx.strokeStyle = COL.yellow; ctx.lineWidth = 2; ctx.strokeRect(this.hover.x * cs + 1, this.hover.y * cs + 1, cs - 2, cs - 2); }
        return;
      }
      this.drawGame(ctx, g, cs, t);
    }
    drawTerr(ctx, c, x, y, s, t) {
      if (c === '#') {
        ctx.fillStyle = COL.alt; ctx.fillRect(x, y, s, s);
        ctx.fillStyle = COL.calm; ctx.fillRect(x + s * 0.18, y + s * 0.18, s * 0.64, s * 0.64);
        ctx.fillStyle = COL.alt; ctx.fillRect(x + s * 0.32, y + s * 0.32, s * 0.36, s * 0.36);
      } else if (c === 'x') {
        ctx.fillStyle = COL.deep; ctx.fillRect(x, y, s, s);
        ctx.strokeStyle = COL.alt; ctx.lineWidth = 2;
        ctx.beginPath(); ctx.moveTo(x, y + s); ctx.lineTo(x + s, y); ctx.moveTo(x, y + s / 2); ctx.lineTo(x + s / 2, y); ctx.moveTo(x + s / 2, y + s); ctx.lineTo(x + s, y + s / 2); ctx.stroke();
      } else if (c === 'S' || c === 'E') {
        const col = c === 'S' ? COL.green : COL.urgent;
        ctx.fillStyle = col; ctx.fillRect(x + 1, y + 1, s - 2, s - 2);
        ctx.fillStyle = COL.bg;
        ctx.font = FONT(Math.round(s * 0.55));
        ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
        ctx.fillText(c === 'S' ? '入' : '出', x + s / 2, y + s / 2 + 1);
      } else {
        ctx.fillStyle = COL.deep; ctx.fillRect(x, y, s, s);
      }
      void t;
    }
    drawGame(ctx, g, cs, t) {
      const W = g.w;
      const cx = (k) => (k % W + 0.5) * cs, cy = (k) => (Math.floor(k / W) + 0.5) * cs;
      /* 平台 */
      for (let k = 0; k < g.plat.length; k++) {
        const p = g.plat[k];
        if (!p) continue;
        const x = (k % W) * cs, y = Math.floor(k / W) * cs;
        ctx.fillStyle = p.color; ctx.fillRect(x + 1, y + 1, cs - 2, cs - 2);
        ctx.fillStyle = COL.bg;
        for (let i = 0; i < p.reinf; i++) ctx.fillRect(x + 3 + i * 6, y + 3, 4, 4);
        if (p.mark && !p.tower) this.drawMark(ctx, p.mark, x + cs / 2, y + cs / 2, cs * 0.3);
        if (p.hp < p.max) {
          ctx.fillStyle = COL.bg; ctx.fillRect(x + 3, y + cs - 7, cs - 6, 4);
          ctx.fillStyle = p.hp / p.max > 0.5 ? COL.green : p.hp / p.max > 0.25 ? COL.yellow : COL.red;
          ctx.fillRect(x + 3, y + cs - 7, (cs - 6) * Math.max(0, p.hp / p.max), 4);
        }
      }
      /* 建造階段：路線、預覽與破牆預測 */
      if (g.phase === 'build' || g.phase === 'pick') {
        let extra = null, ghost = null, ok = false;
        if (this.sel && this.sel.kind === 'piece' && this.hover && g.offers[this.sel.i]) {
          const [ax, ay] = this.anchorFor(this.hover);
          ghost = g.pieceCells(this.sel.i, ax, ay);
          ok = g.canPlace(ghost);
          if (ok) extra = new Set(ghost.map(([x, y]) => g.idx(x, y)));
        }
        const gk = JSON.stringify([ghost, g.plat.map(p => p ? 1 : 0).join('')]);
        if (gk !== this._ghostKey) {
          this._ghostKey = gk;
          this._prev = g.pathPreview(extra);
          this._breach = extra ? null : g.predictBreach();
        }
        const pv = this._prev;
        ctx.strokeStyle = extra ? COL.energetic : COL.vanilla;
        ctx.lineWidth = 2; ctx.setLineDash([5, 6]); ctx.lineDashOffset = -t * 20;
        for (const path of pv.paths) {
          ctx.beginPath();
          path.forEach((k, i) => { if (i) ctx.lineTo(cx(k), cy(k)); else ctx.moveTo(cx(k), cy(k)); });
          ctx.stroke();
        }
        ctx.setLineDash([]); ctx.lineDashOffset = 0;
        if (this._breach) for (const k of this._breach) {
          const x = (k % W) * cs, y = Math.floor(k / W) * cs;
          ctx.strokeStyle = COL.urgent; ctx.lineWidth = 3;
          ctx.beginPath(); ctx.moveTo(x + 5, y + 5); ctx.lineTo(x + cs - 5, y + cs - 5); ctx.moveTo(x + cs - 5, y + 5); ctx.lineTo(x + 5, y + cs - 5); ctx.stroke();
        }
        if (ghost) {
          for (const [x, y] of ghost) {
            if (!g.inb(x, y)) continue;
            ctx.strokeStyle = ok ? (pv.blocked ? COL.red : COL.yellow) : COL.red; ctx.lineWidth = 3;
            ctx.strokeRect(x * cs + 2, y * cs + 2, cs - 4, cs - 4);
            if (ok) { ctx.fillStyle = SHAPES[g.offers[this.sel.i].key].color; ctx.fillRect(x * cs + 6, y * cs + 6, cs - 12, cs - 12); }
          }
          const om = g.offers[this.sel.i].mark;
          if (om && ghost[om.i] && g.inb(ghost[om.i][0], ghost[om.i][1])) this.drawMark(ctx, om.type, (ghost[om.i][0] + 0.5) * cs, (ghost[om.i][1] + 0.5) * cs, cs * 0.3);
        }
        let tip = '建造階段：選左邊的平台放到地圖上，再把砲塔蓋在平台上。準備好就按「開始」或 <b>Enter</b>。';
        if (ghost && ok) tip = pv.blocked ? '<b style="color:#EF6661">放下這塊會把路堵死</b>，開波時會派出破牆者。賭不賭由你決定。' : '放下後最長路線 <b>' + pv.len + '</b> 格（原本 ' + (this._baseLen || pv.len) + ' 格）。';
        else if (g.blocked) tip = '<b style="color:#EF6661">迷宮已堵死</b>：紅色叉叉是破牆者預計會打的牆。';
        else if (!ghost) this._baseLen = pv.len;
        if (this.tipEl.innerHTML !== tip) this.tipEl.innerHTML = tip;
      } else if (g.phase === 'wave') {
        const tip = '戰鬥中：可以蓋砲塔、升級、換零件，但不能放平台。';
        if (this.tipEl.innerHTML !== tip) this.tipEl.innerHTML = tip;
      }
      /* 選取範圍 */
      const showRange = (tw) => {
        const st = g.stats(tw);
        ctx.strokeStyle = TOWERS[tw.type].color; ctx.lineWidth = 2; ctx.setLineDash([6, 5]);
        ctx.beginPath(); ctx.arc(cx(tw.k), cy(tw.k), st.range * cs, 0, Math.PI * 2); ctx.stroke();
        ctx.setLineDash([]);
      };
      if (this.sel && this.sel.kind === 'cell' && g.plat[this.sel.k]) {
        const k = this.sel.k;
        ctx.strokeStyle = COL.yellow; ctx.lineWidth = 3;
        ctx.strokeRect((k % W) * cs + 1, Math.floor(k / W) * cs + 1, cs - 2, cs - 2);
        if (g.plat[k].tower) showRange(g.plat[k].tower);
      }
      if (this.sel && this.sel.kind === 'tower' && this.hover) {
        const k = g.idx(this.hover.x, this.hover.y), p = g.plat[k];
        ctx.strokeStyle = p && !p.tower ? COL.green : COL.red; ctx.lineWidth = 3;
        ctx.strokeRect(this.hover.x * cs + 1, this.hover.y * cs + 1, cs - 2, cs - 2);
        if (p && !p.tower) {
          ctx.strokeStyle = TOWERS[this.sel.type].color; ctx.lineWidth = 2; ctx.setLineDash([6, 5]);
          ctx.beginPath(); ctx.arc(cx(k), cy(k), TOWERS[this.sel.type].range[0] * cs, 0, Math.PI * 2); ctx.stroke(); ctx.setLineDash([]);
        }
      }
      /* 砲塔 */
      for (const tw of g.towers) this.drawTower(ctx, tw, cx(tw.k), cy(tw.k), cs, t);
      /* 特效：底層 */
      for (const f of g.fx) if (f.kind === 'hole' || f.kind === 'exit' || f.kind === 'frost') this.drawFx(ctx, f, cs, t);
      /* 潛伏者倒數 */
      for (const l of g.lurks) {
        const x = cx(l.k), y = cy(l.k), n = Math.max(1, Math.ceil(l.t));
        ctx.fillStyle = COL.bg; ctx.beginPath(); ctx.arc(x, y, cs * 0.45, 0, Math.PI * 2); ctx.fill();
        ctx.strokeStyle = COL.alt; ctx.lineWidth = 3; ctx.beginPath(); ctx.arc(x, y, cs * 0.45, 0, Math.PI * 2); ctx.stroke();
        ctx.strokeStyle = COL.quiet; ctx.beginPath(); ctx.arc(x, y, cs * 0.45, -Math.PI / 2, -Math.PI / 2 + Math.PI * 2 * Math.max(0, l.t / LURK.wait)); ctx.stroke();
        ctx.fillStyle = COL.vanilla; ctx.font = FONT(Math.max(12, Math.round(cs * 0.55)));
        ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
        ctx.fillText(String(n), x, y + 1);
        ctx.fillStyle = COL.quiet; ctx.font = FONT(11);
        ctx.fillText('潛伏者', x, y - cs * 0.75);
      }
      /* 敵人 */
      for (const e of g.enemies) if (!e.air) this.drawEnemy(ctx, e, cs, t);
      for (const e of g.enemies) if (e.air) this.drawEnemy(ctx, e, cs, t);
      for (const s of g.shots) { ctx.fillStyle = COL.salmon; ctx.beginPath(); ctx.arc(s.x * cs, s.y * cs, Math.max(3, cs * 0.12), 0, Math.PI * 2); ctx.fill(); }
      for (const f of g.fx) if (!(f.kind === 'hole' || f.kind === 'exit' || f.kind === 'frost')) this.drawFx(ctx, f, cs, t);
      /* 文字 */
      let by = 0;
      for (const m of g.marks) {
        const k = m.t / m.life;
        ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
        if (m.kind === 'banner') {
          ctx.font = FONT(20);
          const tw = ctx.measureText(m.text).width + 30;
          const yy = 30 + by * 36;
          ctx.fillStyle = COL.bg; ctx.fillRect(W * cs / 2 - tw / 2, yy - 15, tw, 30);
          ctx.strokeStyle = m.color; ctx.lineWidth = 2; ctx.strokeRect(W * cs / 2 - tw / 2, yy - 15, tw, 30);
          ctx.fillStyle = m.color; ctx.fillText(m.text, W * cs / 2, yy + 1);
          by++;
        } else {
          ctx.font = FONT(13);
          const tw = ctx.measureText(m.text).width + 12;
          const xx = clamp(m.x * cs, tw / 2, W * cs - tw / 2), yy = m.y * cs - k * 20;
          ctx.fillStyle = COL.bg; ctx.fillRect(xx - tw / 2, yy - 10, tw, 20);
          ctx.fillStyle = m.color; ctx.fillText(m.text, xx, yy + 1);
        }
      }
    }
    drawMark(ctx, type, x, y, r) {
      ctx.fillStyle = COL.bg;
      ctx.beginPath(); ctx.arc(x, y, r, 0, Math.PI * 2); ctx.fill();
      ctx.strokeStyle = type === 'lv' ? COL.yellow : COL.key; ctx.lineWidth = 2;
      ctx.beginPath(); ctx.arc(x, y, r, 0, Math.PI * 2); ctx.stroke();
      ctx.fillStyle = type === 'lv' ? COL.yellow : COL.key;
      ctx.font = FONT(Math.max(9, Math.round(r * 1.2)));
      ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
      ctx.fillText(type === 'lv' ? '升' : '遠', x, y + 1);
    }
    drawTower(ctx, tw, x, y, cs, t) {
      const T = TOWERS[tw.type], r = cs * 0.38;
      ctx.fillStyle = COL.bg;
      ctx.beginPath(); ctx.arc(x, y, r, 0, Math.PI * 2); ctx.fill();
      ctx.strokeStyle = T.color; ctx.fillStyle = T.color; ctx.lineWidth = Math.max(2, cs * 0.08); ctx.lineCap = 'round';
      const a = tw.ang;
      if (tw.type === 'mg') {
        for (const o of [-0.12, 0.12]) { ctx.beginPath(); ctx.moveTo(x + Math.cos(a + Math.PI / 2) * o * cs, y + Math.sin(a + Math.PI / 2) * o * cs); ctx.lineTo(x + Math.cos(a) * r * 1.1 + Math.cos(a + Math.PI / 2) * o * cs, y + Math.sin(a) * r * 1.1 + Math.sin(a + Math.PI / 2) * o * cs); ctx.stroke(); }
        ctx.beginPath(); ctx.arc(x, y, r * 0.35, 0, Math.PI * 2); ctx.fill();
      } else if (tw.type === 'cannon') {
        ctx.lineWidth = Math.max(3, cs * 0.18);
        ctx.beginPath(); ctx.moveTo(x, y); ctx.lineTo(x + Math.cos(a) * r * 1.2, y + Math.sin(a) * r * 1.2); ctx.stroke();
        ctx.beginPath(); ctx.arc(x, y, r * 0.5, 0, Math.PI * 2); ctx.fill();
      } else if (tw.type === 'bolt') {
        ctx.beginPath(); ctx.moveTo(x + r * 0.15, y - r * 0.75); ctx.lineTo(x - r * 0.35, y + r * 0.05); ctx.lineTo(x + r * 0.05, y + r * 0.05); ctx.lineTo(x - r * 0.15, y + r * 0.75); ctx.lineTo(x + r * 0.4, y - r * 0.1); ctx.lineTo(x, y - r * 0.1); ctx.closePath(); ctx.fill();
      } else if (tw.type === 'frost') {
        for (let i = 0; i < 3; i++) { const b = i * Math.PI / 3; ctx.beginPath(); ctx.moveTo(x - Math.cos(b) * r * 0.7, y - Math.sin(b) * r * 0.7); ctx.lineTo(x + Math.cos(b) * r * 0.7, y + Math.sin(b) * r * 0.7); ctx.stroke(); }
      } else if (tw.type === 'curse') {
        ctx.beginPath(); ctx.ellipse(x, y, r * 0.7, r * 0.42, 0, 0, Math.PI * 2); ctx.stroke();
        ctx.beginPath(); ctx.arc(x, y, r * 0.2 + Math.sin(t * 4) * r * 0.05, 0, Math.PI * 2); ctx.fill();
      } else {
        ctx.fillRect(x - r * 0.15, y - r * 0.6, r * 0.3, r * 1.2); ctx.fillRect(x - r * 0.6, y - r * 0.15, r * 1.2, r * 0.3);
      }
      ctx.fillStyle = T.color;
      for (let i = 0; i < tw.lv; i++) ctx.fillRect(x - cs * 0.3 + i * cs * 0.22, y + cs * 0.32, cs * 0.15, cs * 0.1);
      if (tw.bless) { ctx.fillStyle = tw.bless === 'lv' ? COL.yellow : COL.key; ctx.beginPath(); ctx.arc(x - cs * 0.36, y - cs * 0.36, Math.max(2, cs * 0.08), 0, Math.PI * 2); ctx.fill(); }
      if (tw.stun > 0) {
        ctx.strokeStyle = COL.yellow; ctx.lineWidth = 3;
        ctx.beginPath(); ctx.arc(x, y, r * 1.1, 0, Math.PI * 2); ctx.stroke();
        ctx.beginPath(); ctx.moveTo(x - r * 0.75, y - r * 0.75); ctx.lineTo(x + r * 0.75, y + r * 0.75); ctx.stroke();
      }
      const filled = tw.slots.filter(Boolean);
      filled.forEach((s, i) => { ctx.fillStyle = RARITY_COL[s.r]; ctx.fillRect(x + cs * 0.3, y - cs * 0.42 + i * cs * 0.16, cs * 0.12, cs * 0.12); });
    }
    drawEnemy(ctx, e, cs, t) {
      if (e.under > 0) return;
      const D = ENEMIES[e.type], x = e.x * cs, y = e.y * cs, r = D.r * cs;
      const col = e.flash > 0 ? COL.vanilla : e.freeze > 0 ? COL.blue : D.color;
      ctx.fillStyle = col; ctx.strokeStyle = COL.bg; ctx.lineWidth = 2;
      ctx.beginPath();
      switch (e.type) {
        case 'run': ctx.moveTo(x + r, y); ctx.lineTo(x - r * 0.8, y - r * 0.8); ctx.lineTo(x - r * 0.8, y + r * 0.8); ctx.closePath(); break;
        case 'heavy': ctx.rect(x - r, y - r, r * 2, r * 2); break;
        case 'split': case 'mini': for (let i = 0; i < 6; i++) { const a = i * Math.PI / 3; if (i) ctx.lineTo(x + Math.cos(a) * r, y + Math.sin(a) * r); else ctx.moveTo(x + r, y); } ctx.closePath(); break;
        case 'swarm': ctx.moveTo(x, y - r); ctx.lineTo(x + r, y + r * 0.8); ctx.lineTo(x - r, y + r * 0.8); ctx.closePath(); break;
        case 'ship': ctx.ellipse(x, y, r * 1.3, r * 0.8, 0, 0, Math.PI * 2); break;
        case 'breaker': case 'boss': for (let i = 0; i < 8; i++) { const a = i * Math.PI / 4 + Math.PI / 8; if (i) ctx.lineTo(x + Math.cos(a) * r, y + Math.sin(a) * r); else ctx.moveTo(x + Math.cos(a) * r, y + Math.sin(a) * r); } ctx.closePath(); break;
        case 'lurk': ctx.moveTo(x, y - r * 1.1); ctx.lineTo(x + r, y); ctx.lineTo(x, y + r * 1.1); ctx.lineTo(x - r, y); ctx.closePath(); break;
        case 'queen': for (let i = 0; i <= 60; i++) { const a = i / 60 * Math.PI * 2, q = r * (0.88 + 0.16 * Math.cos(a * 6 + t * 2)); if (i) ctx.lineTo(x + Math.cos(a) * q, y + Math.sin(a) * q); else ctx.moveTo(x + q, y); } ctx.closePath(); break;
        case 'golem': ctx.moveTo(x - r * 0.6, y - r); ctx.lineTo(x + r * 0.6, y - r); ctx.lineTo(x + r, y - r * 0.2); ctx.lineTo(x + r * 0.8, y + r); ctx.lineTo(x - r * 0.8, y + r); ctx.lineTo(x - r, y - r * 0.2); ctx.closePath(); break;
        case 'warden': for (let i = 0; i < 6; i++) { const a = i * Math.PI / 3 + Math.PI / 6; if (i) ctx.lineTo(x + Math.cos(a) * r, y + Math.sin(a) * r); else ctx.moveTo(x + Math.cos(a) * r, y + Math.sin(a) * r); } ctx.closePath(); break;
        case 'dragon': { const f = Math.sin(t * 6) * r * 0.25; ctx.moveTo(x, y - r * 0.6); ctx.lineTo(x + r * 1.6, y - r * 0.7 + f); ctx.lineTo(x + r * 0.9, y + r * 0.35); ctx.lineTo(x + r * 0.3, y + r * 0.25); ctx.lineTo(x, y + r); ctx.lineTo(x - r * 0.3, y + r * 0.25); ctx.lineTo(x - r * 0.9, y + r * 0.35); ctx.lineTo(x - r * 1.6, y - r * 0.7 + f); ctx.closePath(); break; }
        default: ctx.arc(x, y, r, 0, Math.PI * 2);
      }
      ctx.fill(); ctx.stroke();
      ctx.fillStyle = COL.bg;
      if (e.type === 'lurk' || e.type === 'dragon') { const ey = e.type === 'lurk' ? 0 : -r * 0.15; for (const s of [-1, 1]) { ctx.beginPath(); ctx.arc(x + s * r * 0.3, y + ey, r * 0.15, 0, Math.PI * 2); ctx.fill(); } }
      if (e.type === 'guard') { ctx.beginPath(); ctx.moveTo(x - r * 0.5, y - r * 0.5); ctx.lineTo(x + r * 0.5, y - r * 0.5); ctx.lineTo(x + r * 0.5, y + r * 0.1); ctx.lineTo(x, y + r * 0.65); ctx.lineTo(x - r * 0.5, y + r * 0.1); ctx.closePath(); ctx.fill(); }
      if (e.type === 'drum') {
        ctx.fillRect(x - r * 0.55, y - r * 0.35, r * 1.1, r * 0.2); ctx.fillRect(x - r * 0.55, y + r * 0.15, r * 1.1, r * 0.2);
        ctx.strokeStyle = COL.playful; ctx.lineWidth = 1; ctx.setLineDash([3, 6]); ctx.beginPath(); ctx.arc(x, y, DRUM.radius * cs, 0, Math.PI * 2); ctx.stroke(); ctx.setLineDash([]);
      }
      if (e.type === 'queen') for (let i = 0; i < 3; i++) { const a = t + i * Math.PI * 2 / 3; ctx.beginPath(); ctx.arc(x + Math.cos(a) * r * 0.35, y + Math.sin(a) * r * 0.35, r * 0.18, 0, Math.PI * 2); ctx.fill(); }
      if (e.type === 'golem') { ctx.beginPath(); ctx.moveTo(x + r * 0.15, y - r * 0.7); ctx.lineTo(x - r * 0.35, y + r * 0.1); ctx.lineTo(x, y + r * 0.1); ctx.lineTo(x - r * 0.15, y + r * 0.75); ctx.lineTo(x + r * 0.4, y - r * 0.1); ctx.lineTo(x + r * 0.05, y - r * 0.1); ctx.closePath(); ctx.fill(); }
      if (e.type === 'warden') { ctx.beginPath(); ctx.moveTo(x, y - r * 0.55); ctx.lineTo(x + r * 0.38, y); ctx.lineTo(x, y + r * 0.55); ctx.lineTo(x - r * 0.38, y); ctx.closePath(); ctx.fill(); }
      if (e.sh > 0) {
        /* 護盾圈：缺口越大，剩下的次數越少 */
        const full = e.type === 'guard' ? GUARD_HITS : e.type === 'warden' ? SKILL.warden.self : SKILL.warden.ally;
        ctx.strokeStyle = COL.key; ctx.lineWidth = isBoss(e.type) ? 5 : 3;
        ctx.beginPath(); ctx.arc(x, y, r + 5, -Math.PI / 2, -Math.PI / 2 + Math.PI * 2 * Math.min(1, e.sh / full)); ctx.stroke();
      }
      if (e.castT > 0) {
        const S = SKILL[e.type], done = 1 - e.castT / e.castMax;
        ctx.strokeStyle = COL.energetic; ctx.lineWidth = 3;
        ctx.beginPath(); ctx.arc(x, y, r + 10, -Math.PI / 2, -Math.PI / 2 + Math.PI * 2 * done); ctx.stroke();
        if (S.radius) {
          ctx.strokeStyle = D.color; ctx.lineWidth = 2; ctx.setLineDash([6, 5]);
          ctx.beginPath(); ctx.arc(x, y, (S.rageRadius && e.rage ? S.rageRadius : S.radius) * cs, 0, Math.PI * 2); ctx.stroke(); ctx.setLineDash([]);
        }
      }
      if (e.type === 'heal') { ctx.fillRect(x - r * 0.15, y - r * 0.55, r * 0.3, r * 1.1); ctx.fillRect(x - r * 0.55, y - r * 0.15, r * 1.1, r * 0.3); }
      if (e.type === 'dig') { ctx.beginPath(); ctx.moveTo(x - r * 0.5, y - r * 0.3); ctx.lineTo(x + r * 0.5, y); ctx.lineTo(x - r * 0.5, y + r * 0.3); ctx.closePath(); ctx.fill(); }
      if (e.type === 'breaker' || e.type === 'boss') { ctx.fillRect(x - r * 0.45, y - r * 0.12, r * 0.9, r * 0.24); ctx.fillRect(x - r * 0.12, y - r * 0.45, r * 0.24, r * 0.9); }
      if (e.air) { ctx.strokeStyle = D.color; ctx.lineWidth = 1; ctx.beginPath(); ctx.ellipse(x, y + r * 1.3, r * 0.8, r * 0.25, 0, 0, Math.PI * 2); ctx.stroke(); }
      if (e.digT > 0) {
        ctx.strokeStyle = COL.energetic; ctx.lineWidth = 3;
        ctx.beginPath(); ctx.arc(x, y, r + 6, -Math.PI / 2, -Math.PI / 2 + Math.PI * 2 * (1 - e.digT / (e.type === 'boss' ? 1 : 2))); ctx.stroke();
      }
      if (e.curse > 0) { ctx.strokeStyle = COL.dreamy; ctx.lineWidth = 2; ctx.beginPath(); ctx.arc(x, y, r + 3, 0, Math.PI * 2); ctx.stroke(); }
      if (e.hp < e.max) {
        const bw = Math.max(cs * 0.7, r * 2.2);
        ctx.fillStyle = COL.bg; ctx.fillRect(x - bw / 2, y - r - 8, bw, 5);
        ctx.fillStyle = isBoss(e.type) || e.type === 'breaker' ? COL.urgent : COL.green;
        ctx.fillRect(x - bw / 2, y - r - 8, bw * Math.max(0, e.hp / e.max), 5);
      }
      void t;
    }
    drawFx(ctx, f, cs, t) {
      const k = f.t / f.life, x = f.x * cs, y = f.y * cs;
      switch (f.kind) {
        case 'tracer': ctx.strokeStyle = COL.vanilla; ctx.lineWidth = 2; ctx.beginPath(); ctx.moveTo(x, y); ctx.lineTo(f.x2 * cs, f.y2 * cs); ctx.stroke(); break;
        case 'boom': ctx.strokeStyle = COL.salmon; ctx.lineWidth = 3 * (1 - k) + 1; ctx.beginPath(); ctx.arc(x, y, cs * 0.5 * (0.3 + k), 0, Math.PI * 2); ctx.stroke(); break;
        case 'bolt': {
          const r = mulberry(Math.floor(f.seed * 1e6));
          ctx.strokeStyle = COL.yellow; ctx.lineWidth = 3;
          ctx.beginPath(); let px = x, py = y - cs * 2.2; ctx.moveTo(px, py);
          for (let i = 0; i < 5; i++) { px = x + (r() - 0.5) * cs * 0.6; py += cs * 0.44; ctx.lineTo(px, py); }
          ctx.lineTo(x, y); ctx.stroke();
          ctx.strokeStyle = COL.yellow; ctx.lineWidth = 2; ctx.beginPath(); ctx.arc(x, y, cs * 0.7 * (0.5 + k * 0.5), 0, Math.PI * 2); ctx.stroke();
          break;
        }
        case 'frost': ctx.strokeStyle = COL.blue; ctx.lineWidth = 3; ctx.beginPath(); ctx.arc(x, y, f.r * cs * k, 0, Math.PI * 2); ctx.stroke(); break;
        case 'quake': case 'shield': ctx.strokeStyle = f.kind === 'quake' ? COL.yellow : COL.key; ctx.lineWidth = 5; ctx.beginPath(); ctx.arc(x, y, f.r * cs * k, 0, Math.PI * 2); ctx.stroke(); break;
        case 'hole': ctx.strokeStyle = COL.salmon; ctx.lineWidth = 3; ctx.setLineDash([6, 5]); ctx.lineDashOffset = t * 30; ctx.beginPath(); ctx.arc(x, y, cs * (f.big ? 0.7 : 0.45), 0, Math.PI * 2); ctx.stroke(); ctx.setLineDash([]); ctx.lineDashOffset = 0; break;
        case 'exit': {
          const big = f.big ? 1.5 : 1;
          ctx.strokeStyle = COL.energetic; ctx.lineWidth = 3;
          ctx.beginPath(); ctx.arc(x, y, cs * 0.45 * big * (0.7 + 0.3 * Math.sin(t * 10)), 0, Math.PI * 2); ctx.stroke();
          ctx.fillStyle = COL.energetic;
          for (let i = 0; i < 3; i++) { const a = t * 3 + i * 2.1; ctx.fillRect(x + Math.cos(a) * cs * 0.3 * big - 2, y + Math.sin(a) * cs * 0.3 * big - 2, 4, 4); }
          ctx.font = FONT(11); ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
          ctx.fillText('出洞', x, y - cs * 0.75 * big);
          break;
        }
        case 'crash': ctx.fillStyle = COL.playful; for (let i = 0; i < 6; i++) { const a = i * 1.05; ctx.fillRect(x + Math.cos(a) * cs * 0.6 * k - 3, y + Math.sin(a) * cs * 0.6 * k - 3, 6, 6); } break;
        case 'chip': ctx.fillStyle = COL.vanilla; ctx.fillRect(x + (Math.random() - 0.5) * cs * 0.6, y + (Math.random() - 0.5) * cs * 0.6, 3, 3); break;
        case 'die': ctx.strokeStyle = f.color; ctx.lineWidth = 2; ctx.beginPath(); ctx.arc(x, y, (f.r * cs) * (1 + k), 0, Math.PI * 2); ctx.stroke(); break;
        case 'pop': ctx.strokeStyle = COL.energetic; ctx.lineWidth = 3; ctx.beginPath(); ctx.arc(x, y, cs * 0.6 * k, 0, Math.PI * 2); ctx.stroke(); break;
      }
    }
  }

  BlockTD.TD = TD;
  BlockTD.normLevel = normLevel;
  BlockTD.DEFAULTS = DEFAULT_LEVELS;
  customElements.define('block-td', BlockTD);
  global.BlockTD = BlockTD;
})(window);
