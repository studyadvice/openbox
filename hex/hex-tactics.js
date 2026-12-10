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

  if (customElements.get('hex-tactics')) return;

  /* ── 色票 ── */
  const COL = {
    bg: '#0C0D0C', alt: '#2D2D2D', shell: '#C6C7BD', vanilla: '#DBEDD8', yellow: '#E3D322',
    pink: '#FF91D7', red: '#EF6661', green: '#71CD76', blue: '#5DBAE8', brave: '#4F8BFF',
    violet: '#B484E8', key: '#51DBCF', calm: '#A3C4BC', quiet: '#8EA4DE', sage: '#96AE76',
    playful: '#FFA987', urgent: '#FF2E63', energetic: '#B6FF00', dreamy: '#C394CD', salmon: '#FFC88A',
    deep: '#151615', line: '#1C1D1C', dim: '#86877F'
  };
  const SQ3 = Math.sqrt(3);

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
  function uid(p) { return (p || 'h') + Date.now().toString(36) + Math.floor(Math.random() * 1e6).toString(36); }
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
  function safeName(s) { return String(s).replace(/[^\w一-鿿\- ]+/g, '').trim() || 'map'; }
  function esc(s) { return String(s).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c]); }

  /* ══════════════ 六角格（尖頂、奇數列右移） ══════════════ */
  const CUBE_DIRS = [[1, -1, 0], [1, 0, -1], [0, 1, -1], [-1, 1, 0], [-1, 0, 1], [0, -1, 1]];
  const DIR_NAME = ['東', '東北', '西北', '西', '西南', '東南'];
  function toCube(c, r) { const x = c - (r - (r & 1)) / 2; return [x, -x - r, r]; }
  function toOff(x, y, z) { return [x + (z - (z & 1)) / 2, z]; }
  function hexDist(a, b) {
    const A = toCube(a[0], a[1]), B = toCube(b[0], b[1]);
    return Math.max(Math.abs(A[0] - B[0]), Math.abs(A[1] - B[1]), Math.abs(A[2] - B[2]));
  }
  function neighbor(c, r, d) { const [x, y, z] = toCube(c, r), v = CUBE_DIRS[d]; return toOff(x + v[0], y + v[1], z + v[2]); }
  function hexPx(c, r) { return [SQ3 * (c + 0.5 * (r & 1)), 1.5 * r]; }
  function dirTo(a, b) {
    const [ax, ay] = hexPx(a[0], a[1]), [bx, by] = hexPx(b[0], b[1]);
    const ang = Math.atan2(by - ay, bx - ax) * 180 / Math.PI;
    return ((-Math.round(ang / 60)) % 6 + 6) % 6;
  }
  function cubeRound(x, y, z) {
    let rx = Math.round(x), ry = Math.round(y), rz = Math.round(z);
    const dx = Math.abs(rx - x), dy = Math.abs(ry - y), dz = Math.abs(rz - z);
    if (dx > dy && dx > dz) rx = -ry - rz; else if (dy > dz) ry = -rx - rz; else rz = -rx - ry;
    return [rx, ry, rz];
  }
  function hexLine(a, b) {
    const A = toCube(a[0], a[1]), B = toCube(b[0], b[1]);
    const n = Math.max(Math.abs(A[0] - B[0]), Math.abs(A[1] - B[1]), Math.abs(A[2] - B[2]));
    const out = [];
    for (let i = 0; i <= n; i++) {
      const t = n === 0 ? 0 : i / n;
      const p = cubeRound(A[0] + (B[0] - A[0]) * t + 1e-6, A[1] + (B[1] - A[1]) * t + 2e-6, A[2] + (B[2] - A[2]) * t - 3e-6);
      out.push(toOff(p[0], p[1], p[2]));
    }
    return out;
  }
  function sameAxis(a, b) {
    const A = toCube(a[0], a[1]), B = toCube(b[0], b[1]);
    return A[0] === B[0] || A[1] === B[1] || A[2] === B[2];
  }

  /* ══════════════ 資料：地形、元素、狀態 ══════════════ */
  const ELEMS = { fire: '火', ice: '冰', thunder: '雷', light: '光', dark: '暗' };
  const ELEM_KEYS = Object.keys(ELEMS);
  const ELEM_COL = { fire: COL.playful, ice: COL.blue, thunder: COL.yellow, light: COL.vanilla, dark: COL.violet, none: COL.shell };
  const TERRAIN = {
    '.': { name: '草地', col: COL.deep },
    '#': { name: '牆壁', col: COL.alt, block: true, los: true },
    'w': { name: '水面', col: COL.bg, block: true },
    'L': { name: '熔岩', col: COL.urgent, desc: '停在上面或在上面開始回合，受到火屬性傷害' },
    'I': { name: '冰面', col: COL.blue, desc: '移動停在冰面上會再往前滑一格' },
    'P': { name: '毒沼', col: COL.sage, desc: '停在上面或在上面開始回合，會中毒' },
    'H': { name: '聖地', col: COL.yellow, desc: '在上面開始回合，恢復一成生命' },
    'D': { name: '暗影地', col: COL.violet, desc: '閃避提高，但受到光屬性攻擊更痛' },
    'A': { name: '部署區', col: COL.deep },
    'G': { name: '目標格', col: COL.deep }
  };
  const STATUS = {
    burn: { name: '燃燒', col: COL.playful, bad: true },
    poison: { name: '中毒', col: COL.sage, bad: true },
    slow: { name: '減速', col: COL.blue, bad: true },
    stun: { name: '暈眩', col: COL.yellow, bad: true },
    taunt: { name: '被嘲諷', col: COL.red, bad: true },
    weak: { name: '弱化', col: COL.dreamy, bad: true },
    wall: { name: '盾牆', col: COL.calm },
    barrier: { name: '護盾', col: COL.key },
    undying: { name: '不倒', col: COL.energetic },
    evade: { name: '靈巧', col: COL.green },
    rage: { name: '狂怒', col: COL.urgent },
    defend: { name: '防禦', col: COL.shell }
  };

  /* ══════════════ 資料：職業與技能 ══════════════ */
  const CLASSES = {
    warrior: { name: '戰士', short: '戰', col: COL.salmon, base: { hp: 120, mp: 20, atk: 18, def: 14, mag: 4, res: 8, spd: 8, mov: 4, range: 1, hit: 90, eva: 5, crit: 5 }, grow: { hp: 14, mp: 2, atk: 3, def: 2.5, mag: 0.5, res: 1.2, spd: 0.6 }, atkKind: 'phys' },
    archer: { name: '弓兵', short: '弓', col: COL.green, base: { hp: 85, mp: 25, atk: 16, def: 8, mag: 6, res: 8, spd: 13, mov: 5, range: 3, hit: 95, eva: 12, crit: 10 }, grow: { hp: 9, mp: 2, atk: 2.8, def: 1.2, mag: 0.6, res: 1, spd: 1 }, atkKind: 'phys' },
    mage: { name: '咒師', short: '咒', col: COL.violet, base: { hp: 70, mp: 50, atk: 6, def: 6, mag: 20, res: 14, spd: 10, mov: 4, range: 2, hit: 90, eva: 8, crit: 5 }, grow: { hp: 7, mp: 5, atk: 0.6, def: 0.8, mag: 3.2, res: 1.6, spd: 0.7 }, atkKind: 'mag' },
    priest: { name: '僧侶', short: '僧', col: COL.yellow, base: { hp: 80, mp: 45, atk: 8, def: 8, mag: 15, res: 16, spd: 9, mov: 4, range: 1, hit: 90, eva: 8, crit: 3 }, grow: { hp: 8, mp: 4.5, atk: 1, def: 1.2, mag: 2.4, res: 1.8, spd: 0.6 }, atkKind: 'phys' }
  };
  const CLASS_KEYS = Object.keys(CLASSES);
  /* target：enemy 敵方單體、ally 我方單體（含自己）、self 自己、cell 地格、line 直線、down 瀕死隊友
     area：single、ring 目標與周圍一圈、around 自己周圍、chain 跳躍 */
  const SKILLS = {
    w_slash: { name: '重斬', cls: 'warrior', lv: 1, mp: 6, cd: 0, rng: [1, 1], target: 'enemy', kind: 'phys', pow: 1.6, desc: '單體強力攻擊。' },
    w_taunt: { name: '嘲諷', cls: 'warrior', lv: 3, mp: 8, cd: 3, rng: [0, 0], target: 'self', area: 'around', radius: 2, desc: '周圍兩格內的敵人，下次行動必須攻擊自己。' },
    w_wall: { name: '盾牆', cls: 'warrior', lv: 5, mp: 8, cd: 4, rng: [0, 0], target: 'self', desc: '兩回合內，正面與斜前方受到的傷害減半。' },
    w_charge: { name: '衝鋒', cls: 'warrior', lv: 6, mp: 10, cd: 3, rng: [2, 3], target: 'enemy', axis: true, kind: 'phys', pow: 1.4, desc: '沿直線衝到敵人面前攻擊，並把它擊退一格。' },
    w_whirl: { name: '旋風斬', cls: 'warrior', lv: 8, mp: 14, cd: 3, rng: [0, 0], target: 'self', area: 'around', radius: 1, kind: 'phys', pow: 1.2, desc: '攻擊周圍六格的所有敵人。' },
    w_undying: { name: '不屈', cls: 'warrior', lv: 10, passive: true, desc: '被動：每場戰鬥一次，致命傷時保留一點生命。' },
    a_aim: { name: '瞄準射擊', cls: 'archer', lv: 1, mp: 5, cd: 0, rng: [1, 4], target: 'enemy', kind: 'phys', pow: 1.2, hit: 40, los: true, desc: '命中大幅提高，射程四格。' },
    a_double: { name: '連射', cls: 'archer', lv: 3, mp: 8, cd: 2, rng: [1, 3], target: 'enemy', kind: 'phys', pow: 0.8, times: 2, los: true, desc: '對同一目標射兩箭。' },
    a_pierce: { name: '穿透箭', cls: 'archer', lv: 5, mp: 10, cd: 3, rng: [1, 5], target: 'line', kind: 'phys', pow: 1.3, desc: '沿直線貫穿五格，打中路線上所有敵人。' },
    a_back: { name: '後撤步', cls: 'archer', lv: 6, mp: 6, cd: 3, rng: [1, 3], target: 'enemy', kind: 'phys', pow: 1, los: true, desc: '射擊後往遠離目標的方向跳兩格，兩回合內閃避提高。' },
    a_rain: { name: '箭雨', cls: 'archer', lv: 8, mp: 14, cd: 3, rng: [2, 5], target: 'cell', area: 'ring', kind: 'phys', pow: 1, los: true, desc: '指定一格，打中它與周圍一圈的敵人。' },
    a_hawk: { name: '鷹眼', cls: 'archer', lv: 10, passive: true, desc: '被動：射程加一，背刺時暴擊率大幅提高。' },
    m_fire: { name: '火球', cls: 'mage', lv: 1, mp: 8, cd: 0, rng: [1, 3], target: 'enemy', kind: 'mag', pow: 1.5, el: 'fire', los: true, fx: { burn: 0.5 }, desc: '火屬性單體，有機會燃燒。' },
    m_ice: { name: '冰錐', cls: 'mage', lv: 3, mp: 8, cd: 1, rng: [1, 3], target: 'enemy', kind: 'mag', pow: 1.3, el: 'ice', los: true, fx: { slow: 1 }, desc: '冰屬性單體，附帶減速。' },
    m_chain: { name: '連鎖閃電', cls: 'mage', lv: 5, mp: 14, cd: 2, rng: [1, 3], target: 'enemy', area: 'chain', kind: 'mag', pow: 1.2, el: 'thunder', los: true, desc: '雷屬性，在最多三個敵人之間跳躍。' },
    m_curse: { name: '弱化詛咒', cls: 'mage', lv: 6, mp: 10, cd: 3, rng: [1, 3], target: 'enemy', los: true, fx: { weak: 1 }, desc: '三回合內降低目標防禦、魔防與元素抗性。' },
    m_meteor: { name: '隕石', cls: 'mage', lv: 8, mp: 22, cd: 4, rng: [2, 4], target: 'cell', area: 'ring', kind: 'mag', pow: 1.6, el: 'fire', los: true, fx: { burn: 0.6 }, desc: '火屬性範圍，打中一格與周圍一圈。' },
    m_reson: { name: '元素共鳴', cls: 'mage', lv: 10, passive: true, desc: '被動：打中弱點時，所有技能冷卻減一。' },
    p_heal: { name: '治療', cls: 'priest', lv: 1, mp: 8, cd: 0, rng: [0, 3], target: 'ally', kind: 'heal', pow: 1.8, flat: 10, los: true, desc: '恢復單體生命。' },
    p_light: { name: '聖光', cls: 'priest', lv: 3, mp: 8, cd: 1, rng: [1, 3], target: 'enemy', kind: 'mag', pow: 1.4, el: 'light', los: true, desc: '光屬性攻擊。' },
    p_purify: { name: '淨化', cls: 'priest', lv: 5, mp: 8, cd: 2, rng: [0, 3], target: 'ally', los: true, fx: { purify: 1 }, desc: '解除隊友所有負面狀態。' },
    p_guard: { name: '守護', cls: 'priest', lv: 6, mp: 10, cd: 3, rng: [0, 3], target: 'ally', los: true, fx: { barrier: 1 }, desc: '給隊友一層護盾，三回合內吸收傷害。' },
    p_mass: { name: '群體治療', cls: 'priest', lv: 8, mp: 18, cd: 3, rng: [0, 0], target: 'self', area: 'around', radius: 2, kind: 'heal', pow: 1.2, flat: 8, desc: '恢復自己與周圍兩格內的隊友。' },
    p_revive: { name: '復甦', cls: 'priest', lv: 10, mp: 20, cd: 5, rng: [0, 2], target: 'revive', desc: '休閒模式：救起瀕死隊友。經典模式：給隊友「不倒」狀態。' },
    e_bite: { name: '撕咬', mp: 0, cd: 0, rng: [1, 1], target: 'enemy', kind: 'phys', pow: 1.3, desc: '近戰強力攻擊。' },
    e_venom: { name: '毒牙', mp: 0, cd: 2, rng: [1, 1], target: 'enemy', kind: 'phys', pow: 1, fx: { poison: 1 }, desc: '近戰攻擊並使目標中毒。' },
    e_firebreath: { name: '火焰吐息', mp: 0, cd: 2, rng: [1, 2], target: 'cell', area: 'ring', kind: 'mag', pow: 1.3, el: 'fire', fx: { burn: 0.5 }, desc: '火屬性範圍攻擊。' },
    e_frost: { name: '冰霜吐息', mp: 0, cd: 2, rng: [1, 2], target: 'cell', area: 'ring', kind: 'mag', pow: 1.2, el: 'ice', fx: { slow: 1 }, desc: '冰屬性範圍攻擊並減速。' },
    e_thunder: { name: '雷擊', mp: 0, cd: 1, rng: [1, 4], target: 'enemy', kind: 'mag', pow: 1.5, el: 'thunder', los: true, desc: '雷屬性遠程攻擊。' },
    e_shadow: { name: '暗影箭', mp: 0, cd: 1, rng: [1, 3], target: 'enemy', kind: 'mag', pow: 1.4, el: 'dark', los: true, desc: '暗屬性遠程攻擊。' },
    e_heal: { name: '治療同伴', mp: 0, cd: 2, rng: [0, 3], target: 'ally', kind: 'heal', pow: 1.5, flat: 10, desc: '恢復一名同伴的生命。' },
    e_roar: { name: '戰吼', mp: 0, cd: 4, rng: [0, 0], target: 'self', area: 'around', radius: 2, fx: { rage: 1 }, desc: '周圍兩格內的同伴攻擊力提高。' },
    e_quake: { name: '震地', mp: 0, cd: 3, rng: [0, 0], target: 'self', area: 'around', radius: 1, kind: 'phys', pow: 1, fx: { stun: 0.35 }, desc: '震擊周圍六格，有機會暈眩。' }
  };
  const SKILL_KEYS = Object.keys(SKILLS);
  function classSkills(cls, lv) { return SKILL_KEYS.filter(k => SKILLS[k].cls === cls && SKILLS[k].lv <= lv); }

  /* ══════════════ 資料：裝備 ══════════════ */
  const RARITY = { common: ['普通', COL.shell], rare: ['稀有', COL.blue], epic: ['史詩', COL.violet], legend: ['傳說', COL.yellow] };
  const SLOTS = { weapon: '武器', armor: '防具', acc: '飾品' };
  const ITEM_FX = {
    burn: '命中時有機會燃燒', poison: '命中時有機會中毒', slow: '命中時有機會減速',
    lifesteal: '吸取傷害的一成五回血', counter: '被近戰攻擊時反擊', regen: '每回合恢復百分之六生命',
    mpregen: '每回合多恢復魔力', pierce: '無視三成防禦', thorns: '被近戰攻擊時反彈兩成傷害'
  };
  const STAT_NAMES = { hp: '生命', mp: '魔力', atk: '攻擊', def: '防禦', mag: '魔攻', res: '魔防', spd: '速度', mov: '移動', range: '射程', hit: '命中', eva: '閃避', crit: '暴擊' };
  const DEFAULT_ITEMS = [
    { id: 'i_sword', name: '鐵劍', slot: 'weapon', rarity: 'common', cls: ['warrior'], stats: { atk: 4 } },
    { id: 'i_flame', name: '火焰長劍', slot: 'weapon', rarity: 'rare', cls: ['warrior'], stats: { atk: 6 }, el: 'fire', fx: ['burn'] },
    { id: 'i_axe', name: '巨人戰斧', slot: 'weapon', rarity: 'epic', cls: ['warrior'], stats: { atk: 12, spd: -2, crit: 10 } },
    { id: 'i_bow', name: '獵弓', slot: 'weapon', rarity: 'common', cls: ['archer'], stats: { atk: 4 } },
    { id: 'i_long', name: '長弓', slot: 'weapon', rarity: 'rare', cls: ['archer'], stats: { atk: 6, range: 1 } },
    { id: 'i_sting', name: '毒刺弓', slot: 'weapon', rarity: 'rare', cls: ['archer'], stats: { atk: 5, crit: 5 }, fx: ['poison'] },
    { id: 'i_wand', name: '學徒法杖', slot: 'weapon', rarity: 'common', cls: ['mage'], stats: { mag: 4 } },
    { id: 'i_storm', name: '雷霆法杖', slot: 'weapon', rarity: 'rare', cls: ['mage'], stats: { mag: 7, crit: 5 }, el: 'thunder' },
    { id: 'i_tome', name: '吸魂法典', slot: 'weapon', rarity: 'epic', cls: ['mage'], stats: { mag: 10 }, fx: ['lifesteal'] },
    { id: 'i_staff', name: '橡木手杖', slot: 'weapon', rarity: 'common', cls: ['priest'], stats: { mag: 3, res: 2 } },
    { id: 'i_scepter', name: '聖光權杖', slot: 'weapon', rarity: 'rare', cls: ['priest'], stats: { mag: 6, atk: 3 }, el: 'light' },
    { id: 'i_leather', name: '皮甲', slot: 'armor', rarity: 'common', cls: [], stats: { def: 3, eva: 3 } },
    { id: 'i_chain', name: '鎖子甲', slot: 'armor', rarity: 'common', cls: ['warrior', 'priest'], stats: { def: 6, spd: -1 } },
    { id: 'i_plate', name: '騎士重鎧', slot: 'armor', rarity: 'rare', cls: ['warrior'], stats: { def: 12, res: 3, spd: -2 }, fx: ['counter'] },
    { id: 'i_robe', name: '法袍', slot: 'armor', rarity: 'common', cls: ['mage', 'priest'], stats: { res: 6, mp: 10 } },
    { id: 'i_cloak', name: '暗影斗篷', slot: 'armor', rarity: 'rare', cls: ['archer', 'mage'], stats: { eva: 10 }, resist: { dark: 0.5 } },
    { id: 'i_ring', name: '力量戒指', slot: 'acc', rarity: 'common', cls: [], stats: { atk: 3, mag: 3 } },
    { id: 'i_boots', name: '疾風靴', slot: 'acc', rarity: 'rare', cls: [], stats: { mov: 1, spd: 2 } },
    { id: 'i_fireamu', name: '火焰護符', slot: 'acc', rarity: 'rare', cls: [], stats: {}, resist: { fire: 0.5 } },
    { id: 'i_iceamu', name: '霜之護符', slot: 'acc', rarity: 'rare', cls: [], stats: {}, resist: { ice: 0.5 } },
    { id: 'i_regen', name: '再生項鍊', slot: 'acc', rarity: 'epic', cls: [], stats: { hp: 20 }, fx: ['regen'] },
    { id: 'i_crystal', name: '魔力水晶', slot: 'acc', rarity: 'rare', cls: [], stats: { mp: 15 }, fx: ['mpregen'] },
    { id: 'i_eye', name: '暴擊之眼', slot: 'acc', rarity: 'rare', cls: [], stats: { crit: 12, hit: 5 } },
    { id: 'i_thorn', name: '荊棘紋章', slot: 'acc', rarity: 'epic', cls: [], stats: { def: 3 }, fx: ['thorns'] }
  ];

  /* ══════════════ 資料：敵人 ══════════════ */
  const SHAPES = { circle: '圓', tri: '三角', square: '方', diamond: '菱', hex: '六角' };
  const AIS = { aggressive: '衝鋒', ranged: '遠程保持距離', defensive: '守株待兔', support: '支援補血', boss: '頭目' };
  const MECHS = { phase: '多階段：生命剩一半時狂怒並回復一次', summon: '召喚：每三次行動召喚兩隻手下', shift: '元素轉換：進入第二階段時弱點與抗性互換', counter: '反擊：被近戰攻擊時反擊' };
  const DEFAULT_ENEMIES = [
    { id: 'goblin', name: '哥布林', color: COL.playful, shape: 'tri', hp: 70, mp: 0, atk: 15, def: 6, mag: 2, res: 4, spd: 12, mov: 5, range: 1, hit: 90, eva: 12, crit: 8, el: 'none', resist: {}, skills: [], ai: 'aggressive' },
    { id: 'skeleton', name: '骷髏兵', color: COL.shell, shape: 'square', hp: 90, mp: 0, atk: 16, def: 10, mag: 2, res: 6, spd: 8, mov: 4, range: 1, hit: 88, eva: 5, crit: 5, el: 'none', resist: { light: -0.5, dark: 0.5, ice: 0.25 }, skills: [], ai: 'aggressive' },
    { id: 'skelarcher', name: '骷髏弓手', color: COL.calm, shape: 'diamond', hp: 65, mp: 0, atk: 15, def: 6, mag: 2, res: 6, spd: 10, mov: 4, range: 3, hit: 90, eva: 8, crit: 8, el: 'none', resist: { light: -0.5, dark: 0.5 }, skills: ['a_aim'], ai: 'ranged' },
    { id: 'fireelem', name: '火元素', color: COL.playful, shape: 'hex', hp: 90, mp: 0, atk: 8, def: 8, mag: 18, res: 12, spd: 10, mov: 4, range: 2, hit: 90, eva: 8, crit: 5, el: 'fire', resist: { fire: 1, thunder: -0.5 }, skills: ['m_fire', 'e_firebreath'], ai: 'ranged' },
    { id: 'iceelem', name: '冰元素', color: COL.blue, shape: 'hex', hp: 95, mp: 0, atk: 8, def: 10, mag: 16, res: 12, spd: 9, mov: 4, range: 2, hit: 90, eva: 6, crit: 5, el: 'ice', resist: { ice: 1, fire: -0.5 }, skills: ['m_ice', 'e_frost'], ai: 'ranged' },
    { id: 'stormbird', name: '雷鳥', color: COL.yellow, shape: 'tri', hp: 75, mp: 0, atk: 12, def: 6, mag: 16, res: 10, spd: 15, mov: 6, range: 3, hit: 92, eva: 18, crit: 8, el: 'thunder', resist: { thunder: 1, ice: -0.5 }, skills: ['e_thunder'], ai: 'ranged' },
    { id: 'spider', name: '毒蜘蛛', color: COL.sage, shape: 'circle', hp: 60, mp: 0, atk: 13, def: 6, mag: 2, res: 6, spd: 13, mov: 5, range: 1, hit: 92, eva: 14, crit: 6, el: 'none', resist: { fire: -0.25 }, skills: ['e_venom'], ai: 'aggressive' },
    { id: 'orc', name: '獸人戰士', color: COL.red, shape: 'square', hp: 150, mp: 0, atk: 22, def: 16, mag: 2, res: 5, spd: 7, mov: 4, range: 1, hit: 85, eva: 3, crit: 8, el: 'none', resist: { fire: 0.25 }, skills: ['w_slash'], ai: 'aggressive' },
    { id: 'shaman', name: '薩滿', color: COL.green, shape: 'circle', hp: 80, mp: 0, atk: 8, def: 8, mag: 15, res: 14, spd: 9, mov: 4, range: 2, hit: 88, eva: 8, crit: 3, el: 'none', resist: {}, skills: ['e_heal', 'e_roar'], ai: 'support' },
    { id: 'shadowmage', name: '暗影法師', color: COL.violet, shape: 'diamond', hp: 70, mp: 0, atk: 6, def: 6, mag: 19, res: 14, spd: 11, mov: 4, range: 3, hit: 90, eva: 10, crit: 6, el: 'dark', resist: { dark: 0.5, light: -0.5 }, skills: ['e_shadow', 'm_curse'], ai: 'ranged' },
    { id: 'lich', name: '骷髏王', color: COL.dreamy, shape: 'hex', boss: true, mechs: ['phase', 'summon'], summon: 'skeleton', hp: 420, mp: 0, atk: 22, def: 14, mag: 20, res: 14, spd: 10, mov: 4, range: 1, hit: 92, eva: 6, crit: 8, el: 'dark', resist: { light: -0.5, fire: -0.25, dark: 1 }, skills: ['e_shadow', 'e_quake'], ai: 'boss' },
    { id: 'dragon', name: '炎龍', color: COL.urgent, shape: 'hex', boss: true, mechs: ['phase', 'shift'], hp: 520, mp: 0, atk: 26, def: 16, mag: 22, res: 16, spd: 9, mov: 3, range: 1, hit: 92, eva: 5, crit: 8, el: 'fire', resist: { fire: 1, ice: -0.5 }, skills: ['e_firebreath', 'e_roar'], ai: 'boss' }
  ];
  function normEnemy(e) {
    e = e || {};
    const n = (v, d, a, b) => clamp(isFinite(+v) && v !== '' && v !== null ? +v : d, a, b);
    const r = {};
    for (const k of ELEM_KEYS) { const v = e.resist ? +e.resist[k] : 0; if (v) r[k] = clamp(v, -1, 1); }
    return {
      id: String(e.id || uid('e')), name: String(e.name || '新敵人').slice(0, 20), color: e.color || COL.red,
      shape: SHAPES[e.shape] ? e.shape : 'circle', boss: !!e.boss,
      mechs: Array.isArray(e.mechs) ? e.mechs.filter(m => MECHS[m]) : [], summon: e.summon || '',
      hp: n(e.hp, 80, 1, 9999), mp: n(e.mp, 0, 0, 999), atk: n(e.atk, 12, 0, 999), def: n(e.def, 6, 0, 999), mag: n(e.mag, 6, 0, 999), res: n(e.res, 6, 0, 999),
      spd: n(e.spd, 10, 1, 60), mov: n(e.mov, 4, 0, 10), range: n(e.range, 1, 1, 8), hit: n(e.hit, 90, 0, 200), eva: n(e.eva, 6, 0, 90), crit: n(e.crit, 5, 0, 100),
      el: ELEMS[e.el] ? e.el : 'none', resist: r,
      skills: Array.isArray(e.skills) ? e.skills.filter(s => SKILLS[s] && !SKILLS[s].passive) : [],
      ai: AIS[e.ai] ? e.ai : 'aggressive'
    };
  }
  function normItem(it) {
    it = it || {};
    const st = {};
    for (const k of Object.keys(STAT_NAMES)) { const v = it.stats ? +it.stats[k] : 0; if (v) st[k] = clamp(v, -99, 999); }
    const r = {};
    for (const k of ELEM_KEYS) { const v = it.resist ? +it.resist[k] : 0; if (v) r[k] = clamp(v, -1, 1); }
    return {
      id: String(it.id || uid('i')), name: String(it.name || '新裝備').slice(0, 20),
      slot: SLOTS[it.slot] ? it.slot : 'weapon', rarity: RARITY[it.rarity] ? it.rarity : 'common',
      cls: Array.isArray(it.cls) ? it.cls.filter(c => CLASSES[c]) : [], stats: st,
      el: ELEMS[it.el] ? it.el : '', resist: r,
      fx: Array.isArray(it.fx) ? it.fx.filter(f => ITEM_FX[f]) : []
    };
  }

  /* ══════════════ 資料：地圖 ══════════════ */
  const WIN = { all: '擊倒所有敵人', boss: '擊倒頭目', survive: '撐過指定回合', goal: '任一隊員抵達目標格' };
  function mkMap(w, h, paint) {
    const g = [];
    for (let r = 0; r < h; r++) g.push(new Array(w).fill('.'));
    paint(g);
    return g.map(r => r.join(''));
  }
  const DEFAULT_MAPS = [
    {
      name: '古堡前庭', win: 'all', turns: 0, power: 1, rec: 3,
      rows: mkMap(16, 11, g => {
        for (let r = 3; r <= 7; r++) for (let c = 0; c <= 1; c++) g[r][c] = 'A';
        for (const [c, r] of [[6, 2], [6, 3], [6, 7], [6, 8], [10, 1], [10, 9], [9, 5]]) g[r][c] = '#';
        for (const [c, r] of [[3, 5], [4, 5]]) g[r][c] = 'H';
        for (const [c, r] of [[12, 4], [12, 5], [13, 5]]) g[r][c] = 'D';
        for (const [c, r] of [[8, 0], [8, 10], [9, 10]]) g[r][c] = 'w';
      }),
      foes: [{ id: 'skeleton', c: 9, r: 3, f: 3 }, { id: 'skeleton', c: 9, r: 7, f: 3 }, { id: 'skelarcher', c: 13, r: 3, f: 3 }, { id: 'goblin', c: 11, r: 5, f: 3 }, { id: 'goblin', c: 12, r: 7, f: 3 }, { id: 'shadowmage', c: 14, r: 6, f: 3 }]
    },
    {
      name: '骷髏王的墓穴', win: 'boss', turns: 0, power: 1, rec: 6,
      rows: mkMap(16, 11, g => {
        for (let r = 7; r <= 10; r++) for (let c = 0; c <= 2; c++) g[r][c] = 'A';
        for (let c = 4; c <= 11; c++) { if (c !== 7 && c !== 8) g[4][c] = '#'; }
        for (const [c, r] of [[13, 1], [12, 1], [13, 2], [11, 0]]) g[r][c] = 'D';
        for (const [c, r] of [[5, 7], [6, 7], [5, 8], [9, 8], [10, 8]]) g[r][c] = 'P';
        for (const [c, r] of [[1, 5], [2, 5]]) g[r][c] = 'H';
      }),
      foes: [{ id: 'lich', c: 13, r: 2, f: 4 }, { id: 'skeleton', c: 7, r: 3, f: 4 }, { id: 'skeleton', c: 9, r: 3, f: 4 }, { id: 'skelarcher', c: 11, r: 2, f: 4 }, { id: 'spider', c: 10, r: 7, f: 3 }, { id: 'shaman', c: 14, r: 1, f: 4 }]
    },
    {
      name: '熔岩巢穴', win: 'boss', turns: 0, power: 1, rec: 6,
      rows: mkMap(16, 11, g => {
        for (let r = 3; r <= 7; r++) g[r][0] = 'A';
        for (let r = 2; r <= 8; r++) g[r][1] = r % 2 ? 'A' : '.';
        for (const [c, r] of [[5, 2], [6, 2], [5, 8], [6, 8], [9, 4], [9, 6], [10, 5], [11, 1], [11, 9]]) g[r][c] = 'L';
        for (const [c, r] of [[3, 4], [3, 5], [3, 6], [4, 5]]) g[r][c] = 'I';
        for (const [c, r] of [[8, 1], [8, 9], [7, 5]]) g[r][c] = '#';
      }),
      foes: [{ id: 'dragon', c: 13, r: 5, f: 3 }, { id: 'fireelem', c: 10, r: 2, f: 3 }, { id: 'fireelem', c: 10, r: 8, f: 3 }, { id: 'iceelem', c: 12, r: 3, f: 3 }, { id: 'stormbird', c: 12, r: 7, f: 3 }]
    }
  ];
  function normMap(m) {
    m = m || {};
    let rows = Array.isArray(m.rows) && m.rows.length ? m.rows.map(String) : DEFAULT_MAPS[0].rows;
    const h = clamp(rows.length, 6, 30), w = clamp(Math.max.apply(null, rows.map(r => r.length)), 6, 40);
    const src = rows; rows = [];
    for (let r = 0; r < h; r++) { const s = src[r] || ''; let o = ''; for (let c = 0; c < w; c++) { const ch = s[c] || '.'; o += TERRAIN[ch] ? ch : '.'; } rows.push(o); }
    const foes = (Array.isArray(m.foes) ? m.foes : []).filter(f => f && f.c >= 0 && f.r >= 0 && f.c < w && f.r < h).map(f => ({ id: String(f.id), c: +f.c, r: +f.r, f: ((+f.f || 0) % 6 + 6) % 6 }));
    return {
      id: m.id || uid('m'), name: String(m.name || '未命名戰場').slice(0, 30), w: w, h: h, rows: rows, foes: foes,
      win: WIN[m.win] ? m.win : 'all', turns: clamp(parseInt(m.turns, 10) || 0, 0, 60),
      power: [0.8, 1, 1.2, 1.5].indexOf(+m.power) >= 0 ? +m.power : 1,
      rec: clamp(parseInt(m.rec, 10) || 5, 1, 10),
      seed: (parseInt(m.seed, 10) >>> 0) || Math.floor(Math.random() * 999999) + 1
    };
  }
  function defaultParty() {
    return [
      { cls: 'warrior', lv: 5, weapon: 'i_sword', armor: 'i_chain', acc: 'i_ring' },
      { cls: 'archer', lv: 5, weapon: 'i_bow', armor: 'i_leather', acc: 'i_eye' },
      { cls: 'mage', lv: 5, weapon: 'i_wand', armor: 'i_robe', acc: 'i_crystal' },
      { cls: 'priest', lv: 5, weapon: 'i_staff', armor: 'i_robe', acc: 'i_ring' }
    ];
  }

  /* ══════════════ 戰鬥引擎 ══════════════ */
  const FACE_MOD = [
    { name: '正面', dmg: 1, hit: 0, crit: 0 },
    { name: '斜前方', dmg: 1.1, hit: 5, crit: 0 },
    { name: '側後方', dmg: 1.25, hit: 15, crit: 5 },
    { name: '背後', dmg: 1.5, hit: 30, crit: 15 }
  ];
  function relFace(rel) { return rel === 0 ? 0 : rel === 1 || rel === 5 ? 1 : rel === 2 || rel === 4 ? 2 : 3; }
  const BASIC = 'attack';

  class Battle {
    constructor(map, opt) {
      this.map = map;
      this.w = map.w; this.h = map.h;
      this.terr = map.rows.join('').split('');
      this.mode = opt.mode === 'classic' ? 'classic' : 'casual';
      this.edefs = {}; for (const e of opt.enemies) this.edefs[e.id] = e;
      this.items = {}; for (const it of opt.items) this.items[it.id] = it;
      this.rng = mulberry(map.seed || 1);
      this.units = [];
      this.log = [];
      this.fx = [];
      this.clock = 0;
      this.result = null;
      this.nid = 1;
      for (const p of opt.party) if (p.c !== undefined) this.units.push(this.mkAlly(p));
      for (const f of map.foes) { const d = this.edefs[f.id]; if (d) this.units.push(this.mkEnemy(d, f.c, f.r, f.f)); }
      for (const u of this.units) u.ct = this.rng() * 30;
      this.say('戰鬥開始：' + WIN[map.win] + (map.win === 'survive' ? '（' + map.turns + ' 回合）' : ''), COL.yellow);
    }
    get round() { return 1 + Math.floor(this.clock / 10); }
    idx(c, r) { return r * this.w + c; }
    inb(c, r) { return c >= 0 && r >= 0 && c < this.w && r < this.h; }
    tAt(c, r) { return this.inb(c, r) ? this.terr[this.idx(c, r)] : '#'; }
    unitAt(c, r) { return this.units.find(u => u.alive && u.c === c && u.r === r); }
    say(text, col) { this.log.push({ text: text, col: col || COL.shell }); if (this.log.length > 120) this.log.shift(); }
    pop(u, text, col) { this.fx.push({ kind: 'num', text: text, col: col, c: u.c, r: u.r, t: 0, life: 1.1 }); }

    /* ── 建立單位 ── */
    mkAlly(p) {
      const C = CLASSES[p.cls] || CLASSES.warrior, lv = clamp(p.lv || 1, 1, 10);
      const b = Object.assign({}, C.base);
      for (const k in C.grow) b[k] = Math.round(b[k] + C.grow[k] * (lv - 1));
      const resist = {}, fx = [];
      let el = 'none';
      for (const s of ['weapon', 'armor', 'acc']) {
        const it = this.items[p[s]];
        if (!it) continue;
        for (const k in it.stats) b[k] = (b[k] || 0) + it.stats[k];
        for (const k in it.resist) resist[k] = (resist[k] || 0) + it.resist[k];
        if (it.el && s === 'weapon') el = it.el;
        fx.push(...it.fx);
      }
      const skills = classSkills(p.cls, lv);
      if (skills.indexOf('a_hawk') >= 0) b.range += 1;
      b.mov = clamp(b.mov, 1, 9); b.spd = Math.max(1, b.spd);
      return this.mkUnit({ side: 'ally', name: C.name, cls: p.cls, lv: lv, base: b, resist: resist, el: el, fx: fx, skills: skills, c: p.c, r: p.r, face: 0, color: C.col, short: C.short, atkKind: C.atkKind });
    }
    mkEnemy(d, c, r, f) {
      const pw = this.map.power || 1;
      /* 敵人資料是「基準值」，實戰時血量乘 1.8、攻擊與魔攻乘 1.3，再乘戰場強度 */
      const b = { hp: Math.round(d.hp * 1.8 * pw), mp: d.mp, atk: Math.round(d.atk * 1.3 * pw), def: Math.round(d.def * pw), mag: Math.round(d.mag * 1.3 * pw), res: Math.round(d.res * pw), spd: d.spd, mov: d.mov, range: d.range, hit: d.hit, eva: d.eva, crit: d.crit };
      const fx = (d.mechs || []).indexOf('counter') >= 0 ? ['counter'] : [];
      return this.mkUnit({ side: 'enemy', name: d.name, eid: d.id, base: b, resist: Object.assign({}, d.resist), el: d.el, fx: fx, skills: d.skills.slice(), c: c, r: r, face: f || 3, color: d.color, shape: d.shape, boss: d.boss, mechs: d.mechs || [], summon: d.summon, ai: d.ai, atkKind: d.mag > d.atk && d.el !== 'none' ? 'mag' : (d.mag > d.atk * 1.3 ? 'mag' : 'phys') });
    }
    mkUnit(o) {
      return Object.assign({ id: this.nid++, alive: true, down: 0, hp: o.base.hp, mp: o.base.mp, ct: 0, st: {}, cd: {}, moved: false, acted: false, undyingUsed: false, phase: 1, turns: 0, path: null }, o);
    }

    /* ── 屬性 ── */
    stat(u, k) {
      let v = u.base[k] || 0;
      const s = u.st;
      if (k === 'spd' && s.slow) v *= 0.7;
      if ((k === 'def' || k === 'res') && s.weak) v *= 0.7;
      if ((k === 'atk' || k === 'mag') && s.rage) v *= 1.3;
      if (k === 'eva') { if (s.evade) v += 25; if (this.tAt(u.c, u.r) === 'D') v += 15; }
      return v;
    }
    resist(u, el) {
      if (!el || el === 'none') return 0;
      let r = u.resist[el] || 0;
      if (u.st.weak) r -= 0.25;
      return clamp(r, -1, 1);
    }
    opp(a, b) { return a.side !== b.side; }
    live(u) { return u.alive && !u.down; }

    /* ── 移動 ── */
    moves(u) {
      const res = new Map(), start = this.idx(u.c, u.r);
      res.set(start, { c: u.c, r: u.r, cost: 0, prev: -1 });
      const q = [start], mov = this.stat(u, 'mov');
      for (let i = 0; i < q.length; i++) {
        const k = q[i], cur = res.get(k);
        if (cur.cost >= mov) continue;
        for (let d = 0; d < 6; d++) {
          const [nc, nr] = neighbor(cur.c, cur.r, d);
          if (!this.inb(nc, nr)) continue;
          const t = TERRAIN[this.tAt(nc, nr)];
          if (t.block) continue;
          const o = this.unitAt(nc, nr);
          if (o && this.opp(o, u)) continue;
          const nk = this.idx(nc, nr);
          if (res.has(nk)) continue;
          res.set(nk, { c: nc, r: nr, cost: cur.cost + 1, prev: k, pass: !!o });
          q.push(nk);
        }
      }
      for (const [k, v] of res) if (v.pass) { v.noStop = true; }
      return res;
    }
    pathTo(mv, k) { const p = []; while (k >= 0) { const v = mv.get(k); p.unshift([v.c, v.r]); k = v.prev; } return p; }
    move(u, c, r) {
      const mv = this.moves(u), k = this.idx(c, r), dest = mv.get(k);
      if (!dest || dest.noStop || u.moved) return false;
      const path = this.pathTo(mv, k);
      if (path.length > 1) u.face = dirTo(path[path.length - 2], path[path.length - 1]);
      u.c = c; u.r = r;
      if (this.tAt(c, r) === 'I' && path.length > 1) {
        const [sc, sr] = neighbor(c, r, u.face);
        if (this.inb(sc, sr) && !TERRAIN[this.tAt(sc, sr)].block && !this.unitAt(sc, sr)) { u.c = sc; u.r = sr; path.push([sc, sr]); this.pop(u, '滑行', COL.blue); }
      }
      u.path = path;
      u.moved = true;
      this.terrainEnter(u);
      this.checkEnd();
      return true;
    }
    terrainEnter(u) {
      const t = this.tAt(u.c, u.r);
      if (t === 'L') this.envHurt(u, Math.round(u.base.hp * 0.1 * (1 - this.resist(u, 'fire'))), '熔岩');
      if (t === 'P' && this.resist(u, 'dark') < 1) { u.st.poison = 3; this.pop(u, '中毒', COL.sage); }
    }
    envHurt(u, n, why) {
      if (n <= 0 || !this.live(u)) return;
      this.hurt(null, u, n, { noCrit: true });
      this.say(u.name + ' 受到' + why + '傷害 ' + n, COL.playful);
    }

    /* ── 行動順序 ── */
    next() {
      const live = this.units.filter(u => u.alive);
      if (!live.length) return null;
      let ready = live.filter(u => u.ct >= 100);
      if (!ready.length) {
        let k = Infinity;
        for (const u of live) k = Math.min(k, Math.ceil((100 - u.ct) / this.stat(u, 'spd')));
        for (const u of live) u.ct += this.stat(u, 'spd') * k;
        this.clock += k;
        ready = live.filter(u => u.ct >= 100);
      }
      ready.sort((a, b) => b.ct - a.ct || (a.side === 'ally' ? -1 : 1) || this.stat(b, 'spd') - this.stat(a, 'spd'));
      return ready[0];
    }
    timeline(n) {
      const sim = this.units.filter(u => u.alive).map(u => ({ u: u, ct: u.ct, spd: this.stat(u, 'spd') }));
      const out = [];
      for (let i = 0; i < n && sim.length; i++) {
        let ready = sim.filter(s => s.ct >= 100);
        if (!ready.length) {
          let k = Infinity;
          for (const s of sim) k = Math.min(k, Math.ceil((100 - s.ct) / s.spd));
          for (const s of sim) s.ct += s.spd * k;
          ready = sim.filter(s => s.ct >= 100);
        }
        ready.sort((a, b) => b.ct - a.ct || (a.u.side === 'ally' ? -1 : 1));
        out.push(ready[0].u);
        ready[0].ct -= 100;
      }
      return out;
    }
    /* 回合開始：狀態、地形、冷卻。回傳 false 表示這次跳過 */
    begin(u) {
      this.cur = u;
      u.moved = false; u.acted = false; u.turns++;
      delete u.st.defend;
      if (u.down) {
        u.down--;
        if (u.down <= 0) { this.kill(u); this.say(u.name + ' 傷重倒下了', COL.red); this.checkEnd(); }
        else this.say(u.name + ' 瀕死中，還剩 ' + u.down + ' 次機會被救起', COL.red);
        return false;
      }
      const t = this.tAt(u.c, u.r);
      if (t === 'H') this.healUnit(u, Math.round(u.base.hp * 0.1), '聖地');
      if (t === 'L') this.envHurt(u, Math.round(u.base.hp * 0.1 * (1 - this.resist(u, 'fire'))), '熔岩');
      if (t === 'P') u.st.poison = Math.max(u.st.poison || 0, 2);
      if (u.st.burn) this.envHurt(u, Math.round(u.base.hp * 0.06), '燃燒');
      if (u.st.poison && this.live(u)) this.envHurt(u, Math.round(u.base.hp * 0.05), '中毒');
      if (u.fx.indexOf('regen') >= 0 && this.live(u)) this.healUnit(u, Math.round(u.base.hp * 0.06), '再生');
      u.mp = Math.min(u.base.mp, u.mp + 3 + (u.fx.indexOf('mpregen') >= 0 ? 5 : 0));
      for (const k in u.cd) if (u.cd[k] > 0) u.cd[k]--;
      const stunned = u.st.stun > 0;
      for (const k of ['burn', 'poison', 'slow', 'stun', 'weak', 'wall', 'evade', 'rage', 'undying']) {
        if (u.st[k] > 0) { u.st[k]--; if (!u.st[k]) delete u.st[k]; }
      }
      if (u.st.barrier) { u.st.barrier.n--; if (u.st.barrier.n <= 0) delete u.st.barrier; }
      if (!this.live(u)) { this.checkEnd(); return false; }
      if (stunned) { this.pop(u, '暈眩', COL.yellow); this.say(u.name + ' 暈眩中，跳過這次行動', COL.yellow); return false; }
      if (u.boss) this.bossTick(u);
      this.checkEnd();
      return true;
    }
    end(u, face) {
      if (face !== undefined && face !== null) u.face = face;
      u.ct -= u.acted ? 100 : u.moved ? 80 : 60;
      delete u.st.taunt;
      u.moved = false; u.acted = false;
      this.cur = null;
      this.checkEnd();
    }

    /* ── 技能與目標 ── */
    skillOf(u, id) {
      if (id === BASIC) {
        const mag = u.atkKind === 'mag';
        return { name: '攻擊', basic: true, mp: 0, cd: 0, rng: [1, u.base.range], target: 'enemy', kind: mag ? 'mag' : 'phys', pow: u.cls === 'mage' ? 0.8 : 1, los: u.base.range > 1, el: u.el !== 'none' ? u.el : null };
      }
      return SKILLS[id];
    }
    usable(u, id) {
      if (id === BASIC) return true;
      const s = SKILLS[id];
      if (!s || s.passive) return false;
      if ((u.cd[id] || 0) > 0) return false;
      if (u.mp < s.mp) return false;
      return true;
    }
    los(a, b) {
      const line = hexLine(a, b);
      for (let i = 1; i < line.length - 1; i++) if (TERRAIN[this.tAt(line[i][0], line[i][1])].los) return false;
      return true;
    }
    inRange(u, s, c, r, from) {
      const p = from || [u.c, u.r];
      const d = hexDist(p, [c, r]);
      if (d < s.rng[0] || d > s.rng[1]) return false;
      if (s.los && d > 1 && !this.los(p, [c, r])) return false;
      if (s.axis && !sameAxis(p, [c, r])) return false;
      return true;
    }
    /* 傳回可選的目標：{c, r, unit} */
    targets(u, id, from) {
      const s = this.skillOf(u, id), p = from || [u.c, u.r];
      const out = [];
      if (s.target === 'self') return [{ c: p[0], r: p[1], unit: u }];
      if (s.target === 'enemy') {
        let list = this.units.filter(o => this.live(o) && this.opp(o, u) && this.inRange(u, s, o.c, o.r, p));
        if (id === 'w_charge') list = list.filter(o => this.chargeCell(u, o, p));
        if (u.st.taunt) { const by = list.find(o => o.id === u.st.taunt.by); if (by) list = [by]; }
        for (const o of list) out.push({ c: o.c, r: o.r, unit: o });
      } else if (s.target === 'ally') {
        for (const o of this.units) if (this.live(o) && !this.opp(o, u)) {
          const same = o === u;
          if (same ? s.rng[0] === 0 : this.inRange(u, s, o.c, o.r, p)) out.push({ c: o.c, r: o.r, unit: o });
        }
      } else if (s.target === 'revive') {
        for (const o of this.units) {
          if (o.side !== u.side || o === u || !o.alive) continue;
          if (hexDist(p, [o.c, o.r]) > s.rng[1]) continue;
          if (this.mode === 'casual' ? o.down > 0 : !o.down && !o.st.undying) out.push({ c: o.c, r: o.r, unit: o });
        }
      } else if (s.target === 'cell') {
        for (let r = 0; r < this.h; r++) for (let c = 0; c < this.w; c++) {
          if (TERRAIN[this.tAt(c, r)].block && this.tAt(c, r) === '#') continue;
          if (this.inRange(u, s, c, r, p)) out.push({ c: c, r: r, unit: this.unitAt(c, r) || null });
        }
      } else if (s.target === 'line') {
        for (let d = 0; d < 6; d++) {
          let [c, r] = p;
          for (let i = 0; i < s.rng[1]; i++) { [c, r] = neighbor(c, r, d); if (!this.inb(c, r) || TERRAIN[this.tAt(c, r)].los) break; out.push({ c: c, r: r, unit: this.unitAt(c, r) || null, dir: d }); }
        }
      }
      return out;
    }
    chargeCell(u, o, from) {
      const p = from || [u.c, u.r];
      const d = dirTo(p, [o.c, o.r]);
      let [c, r] = p, last = null;
      const n = hexDist(p, [o.c, o.r]);
      for (let i = 1; i < n; i++) {
        [c, r] = neighbor(c, r, d);
        if (!this.inb(c, r) || TERRAIN[this.tAt(c, r)].block) return null;
        const x = this.unitAt(c, r);
        if (x && x !== u) return null;
        last = [c, r];
      }
      return last;
    }
    /* 範圍內受影響的單位 */
    affected(u, id, tc, tr, from) {
      const s = this.skillOf(u, id), p = from || [u.c, u.r];
      const friendly = s.kind === 'heal' || s.target === 'ally' || (s.fx && s.fx.rage);
      const pickSide = o => this.live(o) && (friendly ? !this.opp(o, u) : this.opp(o, u));
      if (s.target === 'revive') { const o = this.unitAt(tc, tr); return o ? [o] : []; }
      if (s.area === 'around') return this.units.filter(o => pickSide(o) && hexDist(p, [o.c, o.r]) <= s.radius && (o !== u || friendly));
      if (s.area === 'ring') return this.units.filter(o => pickSide(o) && hexDist([tc, tr], [o.c, o.r]) <= 1);
      if (s.target === 'line') {
        const d = dirTo(p, [tc, tr]);
        const out = [];
        let [c, r] = p;
        for (let i = 0; i < s.rng[1]; i++) {
          [c, r] = neighbor(c, r, d);
          if (!this.inb(c, r) || TERRAIN[this.tAt(c, r)].los) break;
          const o = this.unitAt(c, r);
          if (o && pickSide(o)) out.push(o);
        }
        return out;
      }
      if (s.area === 'chain') {
        const first = this.unitAt(tc, tr);
        if (!first) return [];
        const out = [first];
        let last = first;
        for (let i = 0; i < 2; i++) {
          const nx = this.units.filter(o => pickSide(o) && out.indexOf(o) < 0 && hexDist([last.c, last.r], [o.c, o.r]) <= 2)
            .sort((a, b) => hexDist([last.c, last.r], [a.c, a.r]) - hexDist([last.c, last.r], [b.c, b.r]))[0];
          if (!nx) break;
          out.push(nx); last = nx;
        }
        return out;
      }
      const o = this.unitAt(tc, tr);
      return o && (s.target === 'self' || pickSide(o) || s.target === 'ally') ? [o] : [];
    }
    /* 預測：不改變狀態 */
    forecast(u, id, def, opt) {
      opt = opt || {};
      const s = this.skillOf(u, id);
      const p = opt.from || [u.c, u.r];
      if (s.kind === 'heal') {
        const amt = Math.round(this.stat(u, 'mag') * s.pow + (s.flat || 0));
        return { heal: Math.min(amt, def.base.hp - def.hp), amt: amt };
      }
      if (!s.kind) return { buff: true };
      const phys = s.kind === 'phys';
      const A = this.stat(u, phys ? 'atk' : 'mag') * s.pow * (opt.powMul || 1);
      let D = this.stat(def, phys ? 'def' : 'res');
      if (phys && u.fx.indexOf('pierce') >= 0) D *= 0.7;
      let dmg = A * 50 / (50 + D);
      const el = s.el || (s.basic && u.el !== 'none' ? u.el : null);
      const rs = this.resist(def, el);
      dmg *= 1 - rs;
      const rel = relFace((dirTo([def.c, def.r], p) - def.face + 6) % 6);
      const fm = FACE_MOD[rel];
      dmg *= fm.dmg;
      if (def.st.wall && rel <= 1) dmg *= 0.5;
      if (def.st.defend) dmg *= 0.7;
      if (el === 'light' && this.tAt(def.c, def.r) === 'D') dmg *= 1.3;
      dmg = rs >= 1 ? 0 : Math.max(1, Math.round(dmg));
      const hit = clamp(Math.round(this.stat(u, 'hit') + (s.hit || 0) + fm.hit + (phys ? 0 : 10) - this.stat(def, 'eva')), 5, 99);
      let crit = this.stat(u, 'crit') + fm.crit;
      if (rel === 3 && u.skills.indexOf('a_hawk') >= 0) crit += 30;
      crit = clamp(Math.round(crit), 0, 90);
      return { dmg: dmg, hit: hit, crit: crit, rel: rel, el: el, weak: rs < 0, immune: rs >= 1, times: s.times || 1 };
    }

    /* ── 傷害與狀態 ── */
    hurt(att, def, n, opt) {
      opt = opt || {};
      if (!this.live(def) || n <= 0) return 0;
      if (def.st.barrier) {
        const ab = Math.min(def.st.barrier.amt, n);
        def.st.barrier.amt -= ab; n -= ab;
        if (def.st.barrier.amt <= 0) delete def.st.barrier;
        if (ab) this.pop(def, '護盾 ' + ab, COL.key);
        if (n <= 0) return 0;
      }
      def.hp -= n;
      this.pop(def, String(n) + (opt.crit ? '！' : ''), opt.crit ? COL.yellow : def.side === 'ally' ? COL.red : COL.vanilla);
      if (def.hp <= 0) {
        if (def.st.undying) { def.hp = 1; delete def.st.undying; this.pop(def, '不倒', COL.energetic); this.say(def.name + ' 撐住了致命一擊', COL.energetic); }
        else if (def.skills.indexOf('w_undying') >= 0 && !def.undyingUsed) { def.hp = 1; def.undyingUsed = true; this.pop(def, '不屈', COL.energetic); this.say(def.name + ' 發動不屈，保留一點生命', COL.energetic); }
        else if (def.side === 'ally' && this.mode === 'casual') { def.hp = 0; def.down = 3; def.st = {}; this.pop(def, '瀕死', COL.red); this.say(def.name + ' 倒下了，三次行動內可以被救起', COL.red); }
        else { this.kill(def); this.say(def.name + (def.side === 'ally' ? ' 陣亡了' : ' 被擊倒'), def.side === 'ally' ? COL.red : COL.green); }
      }
      return n;
    }
    kill(u) { u.alive = false; u.hp = 0; u.down = 0; this.fx.push({ kind: 'die', c: u.c, r: u.r, col: u.color, t: 0, life: 0.6 }); }
    healUnit(u, n, why) {
      if (!this.live(u) || n <= 0) return 0;
      const real = Math.min(n, u.base.hp - u.hp);
      u.hp += real;
      if (real) this.pop(u, '+' + real, COL.green);
      if (why && real) this.say(u.name + ' 因' + why + '恢復 ' + real, COL.green);
      return real;
    }
    addSt(u, k, n, src) {
      if (!this.live(u)) return;
      if (k === 'stun' && u.boss) { this.pop(u, '抵抗', COL.dim); return; }
      u.st[k] = Math.max(u.st[k] || 0, n);
      this.pop(u, STATUS[k].name, STATUS[k].col);
      void src;
    }
    /* 一次攻擊判定（含命中、暴擊、效果） */
    strike(u, id, def, opt) {
      opt = opt || {};
      const s = this.skillOf(u, id);
      const f = this.forecast(u, id, def, opt);
      let total = 0, anyHit = false;
      for (let i = 0; i < f.times; i++) {
        if (!this.live(def)) break;
        if (this.rng() * 100 >= f.hit) { this.pop(def, '未命中', COL.dim); this.say(u.name + ' 的' + s.name + '沒有命中 ' + def.name, COL.dim); continue; }
        anyHit = true;
        const crit = this.rng() * 100 < f.crit;
        const dmg = Math.round(f.dmg * (crit ? 1.5 : 1));
        if (f.immune) { this.pop(def, '免疫', COL.dim); continue; }
        const real = this.hurt(u, def, dmg, { crit: crit });
        total += real;
        this.say(u.name + ' 以' + s.name + '對 ' + def.name + ' 造成 ' + real + (crit ? '（暴擊）' : '') + (f.weak ? '（弱點）' : '') + (f.rel >= 2 ? '（' + FACE_MOD[f.rel].name + '）' : ''), u.side === 'ally' ? COL.key : COL.salmon);
        if (f.weak) { this.pop(def, '弱點', COL.yellow); if (u.skills.indexOf('m_reson') >= 0) { for (const k in u.cd) if (u.cd[k] > 0) u.cd[k]--; } }
        if (u.fx.indexOf('lifesteal') >= 0 && real) this.healUnit(u, Math.round(real * 0.15));
        if (s.basic || opt.onhit) {
          for (const k of ['burn', 'poison', 'slow']) if (u.fx.indexOf(k) >= 0 && this.rng() < 0.3) this.addSt(def, k, k === 'poison' ? 3 : 2, u);
        }
      }
      if (anyHit && s.fx) {
        if (s.fx.burn && this.rng() < s.fx.burn) this.addSt(def, 'burn', 2, u);
        if (s.fx.slow) this.addSt(def, 'slow', 2, u);
        if (s.fx.poison) this.addSt(def, 'poison', 3, u);
        if (s.fx.stun && this.rng() < s.fx.stun) this.addSt(def, 'stun', 1, u);
      }
      /* 荊棘與反擊 */
      const melee = hexDist([u.c, u.r], [def.c, def.r]) === 1;
      if (melee && anyHit && this.live(def) && this.live(u) && !opt.noCounter) {
        if (def.fx.indexOf('thorns') >= 0 && total) { const th = Math.max(1, Math.round(total * 0.2)); this.hurt(def, u, th); this.say(def.name + ' 的荊棘反彈 ' + th, COL.salmon); }
        if (def.fx.indexOf('counter') >= 0 && this.live(u) && s.kind === 'phys') { this.say(def.name + ' 反擊！', COL.salmon); this.strike(def, BASIC, u, { noCounter: true, noCombo: true }); }
      }
      /* 合擊 */
      if (!opt.noCombo && this.live(def) && (s.basic || (s.kind === 'phys' && !s.area && s.target === 'enemy'))) {
        for (const m of this.units) {
          if (m === u || !this.live(m) || this.opp(m, u) || m.st.stun || !this.live(def)) continue;
          if (hexDist([m.c, m.r], [def.c, def.r]) !== 1) continue;
          const chance = 0.35 + (f.rel === 3 ? 0.15 : 0);
          if (this.rng() < chance) {
            this.pop(m, '合擊', COL.energetic);
            this.say(m.name + ' 合擊！', COL.energetic);
            this.strike(m, BASIC, def, { noCombo: true, noCounter: true, powMul: 0.5 });
          }
        }
      }
      return total;
    }
    act(u, id, tc, tr) {
      if (u.acted || !this.usable(u, id)) return false;
      const s = this.skillOf(u, id);
      const ok = this.targets(u, id).some(t => t.c === tc && t.r === tr);
      if (!ok) return false;
      u.acted = true;
      if (!s.basic) { u.mp -= s.mp; if (s.cd) u.cd[id] = s.cd + 1; }
      const tgt = this.unitAt(tc, tr);
      if (tc !== u.c || tr !== u.r) u.face = dirTo([u.c, u.r], [tc, tr]);
      if (id !== BASIC) this.fx.push({ kind: 'cast', c: tc, r: tr, col: s.el ? ELEM_COL[s.el] : u.side === 'ally' ? COL.key : COL.red, area: s.area === 'ring' ? 1 : 0, t: 0, life: 0.5 });
      if (id === 'w_charge') {
        const cell = this.chargeCell(u, tgt);
        if (cell) { u.path = [[u.c, u.r], cell]; u.c = cell[0]; u.r = cell[1]; }
        this.strike(u, id, tgt);
        if (this.live(tgt)) {
          const d = dirTo([u.c, u.r], [tgt.c, tgt.r]);
          const [kc, kr] = neighbor(tgt.c, tgt.r, d);
          if (this.inb(kc, kr) && !TERRAIN[this.tAt(kc, kr)].block && !this.unitAt(kc, kr)) { tgt.path = [[tgt.c, tgt.r], [kc, kr]]; tgt.c = kc; tgt.r = kr; this.pop(tgt, '擊退', COL.shell); this.terrainEnter(tgt); }
          else { const extra = Math.max(1, Math.round(tgt.base.hp * 0.05)); this.hurt(u, tgt, extra); this.say(tgt.name + ' 撞上障礙，多受 ' + extra + ' 傷害', COL.salmon); }
        }
      } else if (id === 'a_back') {
        this.strike(u, id, tgt);
        const d = dirTo([tgt.c, tgt.r], [u.c, u.r]);
        const path = [[u.c, u.r]];
        for (let i = 0; i < 2; i++) {
          const [nc, nr] = neighbor(u.c, u.r, d);
          if (!this.inb(nc, nr) || TERRAIN[this.tAt(nc, nr)].block || this.unitAt(nc, nr)) break;
          u.c = nc; u.r = nr; path.push([nc, nr]);
        }
        if (path.length > 1) { u.path = path; this.terrainEnter(u); }
        this.addSt(u, 'evade', 2, u);
      } else if (id === 'w_taunt') {
        for (const o of this.affected(u, id, tc, tr)) { o.st.taunt = { by: u.id }; this.pop(o, '被嘲諷', COL.red); }
        this.say(u.name + ' 嘲諷周圍的敵人', COL.key);
      } else if (id === 'w_wall') { this.addSt(u, 'wall', 2, u); this.say(u.name + ' 架起盾牆', COL.key); }
      else if (id === 'p_revive') {
        if (tgt && tgt.down) { tgt.down = 0; tgt.hp = Math.round(tgt.base.hp * 0.3); this.pop(tgt, '復甦', COL.energetic); this.say(u.name + ' 救起了 ' + tgt.name, COL.green); }
        else if (tgt) { this.addSt(tgt, 'undying', 3, u); this.say(tgt.name + ' 獲得不倒狀態', COL.green); }
      } else {
        const list = this.affected(u, id, tc, tr);
        if (!list.length && s.target !== 'cell' && s.target !== 'line') this.say(u.name + ' 使用' + s.name, COL.shell);
        for (const o of list) {
          if (s.kind === 'heal') { const f = this.forecast(u, id, o); this.healUnit(o, f.amt); this.say(u.name + ' 以' + s.name + '為 ' + o.name + ' 恢復 ' + f.amt, COL.green); }
          else if (s.kind) this.strike(u, id, o, { onhit: false, noCombo: s.area === 'ring' || s.area === 'around' || s.area === 'chain' || s.target === 'line' });
          else if (s.fx) {
            if (s.fx.weak) { this.addSt(o, 'weak', 3, u); this.say(o.name + ' 被弱化', COL.dreamy); }
            if (s.fx.purify) { let n = 0; for (const k in o.st) if (STATUS[k] && STATUS[k].bad) { delete o.st[k]; n++; } this.pop(o, '淨化', COL.vanilla); this.say(u.name + ' 為 ' + o.name + ' 解除 ' + n + ' 個負面狀態', COL.green); }
            if (s.fx.barrier) { o.st.barrier = { n: 3, amt: Math.round(this.stat(u, 'mag') * 1.5 + 15) }; this.pop(o, '護盾', COL.key); this.say(o.name + ' 獲得護盾 ' + o.st.barrier.amt, COL.key); }
            if (s.fx.rage) this.addSt(o, 'rage', 2, u);
          }
        }
      }
      this.checkEnd();
      return true;
    }
    defend(u) { if (u.acted) return; u.acted = true; u.st.defend = 1; this.pop(u, '防禦', COL.shell); this.say(u.name + ' 採取防禦姿勢', COL.shell); }

    /* ── 頭目機制 ── */
    bossTick(u) {
      const m = u.mechs || [];
      if (m.indexOf('phase') >= 0 && u.phase === 1 && u.hp <= u.base.hp / 2) {
        u.phase = 2;
        u.st.rage = 99;
        this.healUnit(u, Math.round(u.base.hp * 0.2));
        this.say(u.name + ' 進入第二階段，狂怒了！', COL.urgent);
        this.pop(u, '狂怒', COL.urgent);
        if (m.indexOf('shift') >= 0) {
          let pos = null, neg = null;
          for (const k of ELEM_KEYS) { const v = u.resist[k] || 0; if (v > 0 && (!pos || v > u.resist[pos])) pos = k; if (v < 0 && (!neg || v < u.resist[neg])) neg = k; }
          if (pos && neg) {
            const a = u.resist[pos], b = u.resist[neg];
            u.resist[pos] = b; u.resist[neg] = a;
            if (u.el === pos) u.el = neg;
            this.say(u.name + ' 的元素轉為' + ELEMS[neg] + '，弱點變成' + ELEMS[pos], COL.yellow);
          }
        }
      }
      if (m.indexOf('summon') >= 0 && u.summon && this.edefs[u.summon] && u.turns % 3 === 0) {
        const alive = this.units.filter(o => o.alive && o.summoned === u.id).length;
        let n = Math.min(2, 4 - alive);
        for (let d = 0; d < 6 && n > 0; d++) {
          const [c, r] = neighbor(u.c, u.r, d);
          if (!this.inb(c, r) || TERRAIN[this.tAt(c, r)].block || this.unitAt(c, r)) continue;
          const s = this.mkEnemy(this.edefs[u.summon], c, r, u.face);
          s.summoned = u.id; s.ct = 0;
          this.units.push(s);
          this.fx.push({ kind: 'cast', c: c, r: r, col: COL.dreamy, area: 0, t: 0, life: 0.6 });
          n--;
        }
        this.say(u.name + ' 召喚了手下', COL.dreamy);
      }
    }

    /* ── 勝負 ── */
    checkEnd() {
      if (this.result) return;
      const allies = this.units.filter(u => u.side === 'ally');
      if (!allies.some(u => this.live(u))) { this.result = 'lose'; this.say('全員倒下，戰鬥失敗', COL.red); return; }
      const foes = this.units.filter(u => u.side === 'enemy' && u.alive);
      const win = this.map.win;
      let ok = false;
      if (win === 'all') ok = !foes.length;
      else if (win === 'boss') { const bosses = this.units.filter(u => u.side === 'enemy' && u.boss); ok = bosses.length ? !bosses.some(b => b.alive) : !foes.length; }
      else if (win === 'survive') ok = this.round > this.map.turns || !foes.length;
      else if (win === 'goal') ok = allies.some(u => this.live(u) && this.tAt(u.c, u.r) === 'G') || !foes.length;
      if (ok) { this.result = 'win'; this.say('勝利！', COL.green); }
    }

    /* ══ AI ══ */
    nearestFoeDist(u, c, r) {
      let m = 99;
      for (const o of this.units) if (this.live(o) && this.opp(o, u)) m = Math.min(m, hexDist([c, r], [o.c, o.r]));
      return m;
    }
    plan(u) {
      const mv = this.moves(u);
      const cells = [...mv.values()].filter(v => !v.noStop && !(this.unitAt(v.c, v.r) && this.unitAt(v.c, v.r) !== u));
      const ai = u.ai || (u.cls === 'priest' ? 'support' : u.cls === 'warrior' ? 'aggressive' : 'ranged');
      if (ai === 'defensive' && this.nearestFoeDist(u, u.c, u.r) > 6) return { move: null, act: null };
      const acts = [BASIC].concat(u.skills.filter(id => this.usable(u, id)));
      let best = { score: -1e9, move: null, act: null };
      const ox = u.c, oy = u.r;
      for (const cell of cells) {
        const from = [cell.c, cell.r];
        let pos = 0;
        const nd = this.nearestFoeDist(u, cell.c, cell.r);
        if (ai === 'ranged') pos += nd <= 1 ? -25 : nd === 2 ? 0 : -nd * 1.5;
        else if (ai === 'support') pos += nd <= 1 ? -20 : -Math.abs(nd - 3) * 2;
        else pos += -nd * 2;
        const t = this.tAt(cell.c, cell.r);
        if (t === 'L') pos -= 30; if (t === 'P') pos -= 12; if (t === 'H') pos += 6;
        u.c = cell.c; u.r = cell.r;
        if (pos > best.score) best = { score: pos, move: cell, act: null };
        for (const id of acts) {
          const s = this.skillOf(u, id);
          for (const tg of this.targets(u, id, from)) {
            const aff = this.affected(u, id, tg.c, tg.r, from);
            if (!aff.length) continue;
            let val = 0;
            for (const o of aff) {
              if (s.kind === 'heal') { const f = this.forecast(u, id, o, { from: from }); const ratio = o.hp / o.base.hp; val += f.heal * (ratio < 0.6 ? 1.6 : 0.6); }
              else if (s.kind) {
                const f = this.forecast(u, id, o, { from: from });
                let ev = f.hit / 100 * f.dmg * (1 + f.crit / 200) * f.times;
                if (ev >= o.hp) ev += 40;
                val += ev;
                if (s.fx && s.fx.slow) val += 4;
                if (s.fx && s.fx.burn) val += 5;
              } else if (s.fx && s.fx.weak) val += o.hp / o.base.hp > 0.5 && !o.st.weak ? 18 : 0;
              else if (s.fx && s.fx.rage) val += o.st.rage ? 0 : 12;
              else if (s.fx && s.fx.barrier) val += o.st.barrier ? 0 : (o.hp / o.base.hp < 0.7 ? 20 : 6);
              else if (s.fx && s.fx.purify) val += Object.keys(o.st).filter(k => STATUS[k] && STATUS[k].bad).length * 10;
            }
            if (id === 'w_taunt') val = aff.length * 10;
            if (id === 'w_wall') val = nd <= 2 ? 15 : 0;
            if (id === 'p_revive') val = 60;
            if (!s.basic) val -= s.mp * 0.3;
            const score = val + pos;
            if (score > best.score) best = { score: score, move: cell, act: id, tc: tg.c, tr: tg.r };
          }
        }
      }
      u.c = ox; u.r = oy;
      if (!best.act) {
        /* 打不到人：往最近的對手靠近（遠程與支援保持兩到三格） */
        let tgt = null, bd = 99;
        for (const o of this.units) if (this.live(o) && this.opp(o, u)) { const d = hexDist([u.c, u.r], [o.c, o.r]); if (d < bd) { bd = d; tgt = o; } }
        if (tgt && ai !== 'defensive') {
          let mc = null, md = 1e9;
          for (const cell of cells) {
            const d = hexDist([cell.c, cell.r], [tgt.c, tgt.r]);
            const want = ai === 'ranged' || ai === 'support' ? Math.abs(d - 2) : d;
            const pen = this.tAt(cell.c, cell.r) === 'L' ? 10 : 0;
            if (want + pen < md) { md = want + pen; mc = cell; }
          }
          best = { move: mc, act: null };
        }
      }
      return best;
    }
    faceNearest(u) {
      let tgt = null, bd = 99;
      for (const o of this.units) if (this.live(o) && this.opp(o, u)) { const d = hexDist([u.c, u.r], [o.c, o.r]); if (d < bd) { bd = d; tgt = o; } }
      return tgt ? dirTo([u.c, u.r], [tgt.c, tgt.r]) : u.face;
    }
    auto(u) {
      const p = this.plan(u);
      if (p.move && (p.move.c !== u.c || p.move.r !== u.r)) this.move(u, p.move.c, p.move.r);
      if (p.act && this.live(u) && !this.result) {
        const tg = this.targets(u, p.act).find(t => t.c === p.tc && t.r === p.tr);
        if (tg) this.act(u, p.act, p.tc, p.tr);
      }
      if (!u.acted && this.live(u) && this.nearestFoeDist(u, u.c, u.r) <= 1) this.defend(u);
      return p;
    }
  }

  /* ══════════════ CSS ══════════════ */
  const STYLE_ID = 'hex-tactics-style';
  const CSS = `
hex-tactics{display:block;color:#DBEDD8;font-family:"Segoe UI","Noto Sans TC","Microsoft JhengHei",system-ui,sans-serif;font-size:1rem}
hex-tactics *{box-sizing:border-box}
hex-tactics .hx-shell{background:#0C0D0C;border:2px solid #2D2D2D;border-radius:16px;padding:16px}
hex-tactics .hx-shell:fullscreen{border:0;border-radius:0;overflow:auto}
hex-tactics .hx-top{display:flex;align-items:center;gap:10px;flex-wrap:wrap;margin:0 0 12px}
hex-tactics .hx-title{font-size:1.25rem;font-weight:800;color:#E3D322;margin:0 12px 0 0;white-space:nowrap}
hex-tactics .hx-sep{width:2px;height:28px;background:#2D2D2D;margin:0 2px}
hex-tactics .hx-btn{font:inherit;font-size:.9375rem;font-weight:700;line-height:1.2;color:#DBEDD8;background:#2D2D2D;border:2px solid #2D2D2D;border-radius:10px;padding:7px 15px;cursor:pointer;white-space:nowrap}
hex-tactics .hx-btn:hover{border-color:#51DBCF;color:#51DBCF}
hex-tactics .hx-btn:disabled{color:#86877F;border-color:#2D2D2D;cursor:default}
hex-tactics .hx-btn.hx-go{background:#71CD76;border-color:#71CD76;color:#0C0D0C}
hex-tactics .hx-btn.hx-go:hover{background:#B6FF00;border-color:#B6FF00}
hex-tactics .hx-btn.hx-go:disabled{background:#2D2D2D;border-color:#2D2D2D;color:#86877F}
hex-tactics .hx-btn.hx-on{background:#51DBCF;border-color:#51DBCF;color:#0C0D0C}
hex-tactics .hx-btn.hx-warn{border-color:#EF6661;color:#EF6661}
hex-tactics .hx-btn.hx-sm{font-size:.8125rem;padding:5px 11px;border-radius:8px}
hex-tactics .hx-btn.hx-xs{font-size:.75rem;padding:3px 9px;border-radius:7px}
hex-tactics .hx-body{display:flex;gap:16px;align-items:flex-start}
hex-tactics .hx-left{flex:0 0 360px;display:flex;flex-direction:column;gap:12px}
hex-tactics .hx-stage{flex:1 1 auto;min-width:0;position:relative;display:flex;flex-direction:column;align-items:center}
hex-tactics .hx-right{flex:0 0 300px;display:flex;flex-direction:column;gap:12px}
hex-tactics .hx-card{background:#151615;border:2px solid #2D2D2D;border-radius:12px;padding:12px 15px}
hex-tactics .hx-card h5{font-size:.875rem;font-weight:800;color:#51DBCF;margin:0 0 8px}
hex-tactics .hx-row{display:flex;gap:6px;flex-wrap:wrap;align-items:center}
hex-tactics .hx-note{font-size:.8125rem;color:#86877F;margin:6px 0 0}
hex-tactics .hx-note b{color:#E3D322}
hex-tactics .hx-tabs{display:flex;gap:6px;margin:0 0 0}
hex-tactics .hx-field{display:flex;align-items:center;gap:8px;margin:0 0 7px;font-size:.8125rem;color:#C6C7BD}
hex-tactics .hx-field > span{flex:0 0 66px}
hex-tactics .hx-field input,hex-tactics .hx-field select,hex-tactics .hx-grid select,hex-tactics .hx-grid input,hex-tactics .hx-pt select{flex:1 1 auto;min-width:0;width:100%;font:inherit;font-size:.8125rem;color:#DBEDD8;background:#0C0D0C;border:2px solid #2D2D2D;border-radius:8px;padding:5px 7px}
hex-tactics input:focus,hex-tactics select:focus{outline:none;border-color:#51DBCF}
hex-tactics .hx-grid{display:grid;grid-template-columns:repeat(3,1fr);gap:6px 8px;margin:0 0 8px}
hex-tactics .hx-grid label{display:flex;flex-direction:column;gap:2px;font-size:.75rem;color:#86877F}
hex-tactics .hx-checks{display:flex;flex-wrap:wrap;gap:5px 12px;font-size:.8125rem;color:#C6C7BD;margin:0 0 8px}
hex-tactics .hx-checks label{display:flex;align-items:center;gap:5px;cursor:pointer}
hex-tactics .hx-list{display:flex;flex-direction:column;gap:5px;max-height:220px;overflow:auto;margin:0 0 8px}
hex-tactics .hx-li{display:flex;align-items:center;gap:8px;font:inherit;font-size:.8125rem;text-align:left;color:#DBEDD8;background:#0C0D0C;border:2px solid #2D2D2D;border-radius:8px;padding:5px 9px;cursor:pointer}
hex-tactics .hx-li i{display:inline-block;width:12px;height:12px;border-radius:50%;flex:0 0 auto}
hex-tactics .hx-li.hx-sel{border-color:#E3D322;color:#E3D322}
hex-tactics .hx-tools{display:grid;grid-template-columns:1fr 1fr 1fr;gap:5px}
hex-tactics .hx-tool{display:flex;align-items:center;gap:6px;font:inherit;font-size:.75rem;color:#DBEDD8;background:#0C0D0C;border:2px solid #2D2D2D;border-radius:8px;padding:5px 6px;cursor:pointer;text-align:left}
hex-tactics .hx-tool i{display:inline-block;width:15px;height:15px;border-radius:3px;flex:0 0 auto}
hex-tactics .hx-tool.hx-sel{border-color:#E3D322}
hex-tactics .hx-checklist{list-style:none;margin:0;padding:0;font-size:.8125rem}
hex-tactics .hx-checklist li{padding:3px 0 3px 18px;position:relative;color:#C6C7BD}
hex-tactics .hx-checklist li::before{content:"";position:absolute;left:2px;top:9px;width:9px;height:9px;border-radius:50%;background:#71CD76}
hex-tactics .hx-checklist li.hx-e::before{background:#EF6661}
hex-tactics .hx-checklist li.hx-w::before{background:#E3D322}
hex-tactics canvas.hx-canvas{display:block;border:2px solid #2D2D2D;border-radius:8px;background:#0C0D0C;outline:none;touch-action:none}
hex-tactics .hx-playing canvas.hx-canvas{border-color:#51DBCF}
hex-tactics .hx-tip{font-size:.8125rem;color:#86877F;margin:8px 0 0;min-height:20px;text-align:center}
hex-tactics .hx-tip b{color:#E3D322}
hex-tactics .hx-time{display:flex;gap:5px;align-items:center;margin:0 0 10px;flex-wrap:nowrap;overflow:hidden;max-width:100%}
hex-tactics .hx-time span{flex:0 0 auto;font-size:.75rem;color:#86877F;margin:0 6px 0 0}
hex-tactics .hx-chip{flex:0 0 auto;min-width:36px;height:36px;border-radius:50%;display:flex;align-items:center;justify-content:center;font-size:.8125rem;font-weight:800;color:#0C0D0C;border:3px solid #0C0D0C}
hex-tactics .hx-chip.hx-ally{border-color:#51DBCF}
hex-tactics .hx-chip.hx-foe{border-color:#EF6661}
hex-tactics .hx-chip.hx-now{width:50px;height:50px;min-width:50px;border-color:#E3D322}
hex-tactics .hx-unit h6{font-size:1rem;font-weight:800;margin:0 0 6px;color:#DBEDD8}
hex-tactics .hx-bars{display:grid;grid-template-columns:auto 1fr auto;gap:5px 8px;align-items:center;font-size:.75rem;color:#C6C7BD;margin:0 0 8px}
hex-tactics .hx-bar{height:8px;background:#2D2D2D;border-radius:5px;overflow:hidden}
hex-tactics .hx-bar i{display:block;height:100%}
hex-tactics .hx-stats{display:grid;grid-template-columns:repeat(3,1fr);gap:3px 10px;font-size:.75rem;color:#86877F;margin:0 0 8px}
hex-tactics .hx-stats b{color:#DBEDD8;font-weight:700;margin-left:3.5px}
hex-tactics .hx-tags{display:flex;flex-wrap:wrap;gap:5px;margin:0 0 6px}
hex-tactics .hx-tag{font-size:.75rem;font-weight:700;color:#0C0D0C;border-radius:999px;padding:1px 9px}
hex-tactics .hx-acts{display:flex;flex-direction:column;gap:5px}
hex-tactics .hx-act{display:flex;justify-content:space-between;align-items:center;gap:8px;font:inherit;font-size:.8125rem;color:#DBEDD8;background:#0C0D0C;border:2px solid #2D2D2D;border-radius:8px;padding:6px 10px;cursor:pointer;text-align:left}
hex-tactics .hx-act:hover{border-color:#51DBCF}
hex-tactics .hx-act.hx-sel{border-color:#E3D322;color:#E3D322}
hex-tactics .hx-act:disabled{color:#86877F;cursor:default;border-color:#2D2D2D}
hex-tactics .hx-act small{font-size:.75rem;color:#86877F;white-space:nowrap}
hex-tactics .hx-fc{font-size:.8125rem;color:#C6C7BD;margin:8px 0 0;padding:8px 10px;background:#0C0D0C;border:2px solid #2D2D2D;border-radius:8px}
hex-tactics .hx-fc b{color:#E3D322}
hex-tactics .hx-fc em{font-style:normal;color:#FF91D7}
hex-tactics .hx-log{max-height:399px;overflow:auto;font-size:.8125rem;display:flex;flex-direction:column;gap:3px}
hex-tactics .hx-over{position:absolute;left:50%;top:50%;transform:translate(-50%,-50%);width:860px;max-width:98%;background:#2D2D2D;border:3px solid #E3D322;border-radius:16px;padding:20px 25px;z-index:6;max-height:96%;overflow:auto}
hex-tactics .hx-over h3{font-size:1.375rem;font-weight:800;color:#E3D322;margin:0 0 6px;text-align:center}
hex-tactics .hx-over p{font-size:.9375rem;color:#DBEDD8;margin:0 0 12px;text-align:center}
hex-tactics .hx-over.hx-good{border-color:#71CD76}
hex-tactics .hx-over.hx-good h3{color:#71CD76}
hex-tactics .hx-over.hx-bad{border-color:#EF6661}
hex-tactics .hx-over.hx-bad h3{color:#EF6661}
hex-tactics .hx-pt{display:grid;grid-template-columns:28px 1fr .7fr 1.2fr 1.2fr 1.2fr 1.6fr;gap:6px;align-items:center;font-size:.8125rem;margin:0 0 6px}
hex-tactics .hx-pt-head{color:#86877F;font-size:.75rem}
hex-tactics .hx-pt small{color:#C6C7BD;font-size:.75rem;line-height:1.3}
hex-tactics .hx-msgs{position:absolute;right:12px;top:60px;width:300px;z-index:7;display:flex;flex-direction:column;gap:8px;pointer-events:none}
hex-tactics .hx-msgs .alert{margin:0;font-size:.875rem;padding:10px 15px;border-radius:10px;background:#2D2D2D;color:#DBEDD8;border:2px solid #51DBCF}
hex-tactics .hx-msgs .alert-warning{border-color:#E3D322}
hex-tactics .hx-msgs .alert-danger{border-color:#EF6661}
hex-tactics .hx-msgs .alert-success{border-color:#71CD76}
hex-tactics .hx-playing .hx-edit-only{display:none !important}
hex-tactics .hx-playing .hx-right{display:none}
hex-tactics .hx-playing .hx-left{flex-basis:300px}
hex-tactics .hx-playing .hx-log{max-height:220px}
hex-tactics .hx-shell:not(.hx-playing) .hx-play-only{display:none !important}
hex-tactics input[type=file]{display:none}
`;
  function injectCss() {
    if (document.getElementById(STYLE_ID)) return;
    const s = document.createElement('style');
    s.id = STYLE_ID; s.textContent = CSS;
    document.head.appendChild(s);
  }
  const FONT = (px, w) => (w || 800) + ' ' + px + 'px "Noto Sans TC","Microsoft JhengHei",sans-serif';
  const PALETTE_OPTS = [['#EF6661', '紅'], ['#FF2E63', '緋紅'], ['#FFA987', '橘'], ['#FFC88A', '鮭魚'], ['#E3D322', '黃'], ['#B6FF00', '螢光綠'], ['#71CD76', '綠'], ['#96AE76', '鼠尾草'], ['#51DBCF', '青'], ['#5DBAE8', '藍'], ['#4F8BFF', '寶藍'], ['#8EA4DE', '灰藍'], ['#B484E8', '紫'], ['#C394CD', '夢幻紫'], ['#FF91D7', '粉'], ['#C6C7BD', '灰白'], ['#A3C4BC', '淺青']];
  const RES_OPTS = [[-0.5, '弱點'], [-0.25, '微弱'], [0, '無'], [0.25, '微抗'], [0.5, '抗性'], [1, '免疫']];
  const MAP_SIZES = [[12, 9], [16, 11], [20, 13]];
  const POWER_OPTS = [[0.8, '簡單'], [1, '標準'], [1.2, '困難'], [1.5, '地獄']];
  let activePlayer = null;

  class HexTactics extends HTMLElement {
    connectedCallback() {
      if (this._ready) return;
      this._ready = true;
      injectCss();
      this.saveKey = this.getAttribute('save-key') || 'hex-tactics-data';
      this.hexMax = clamp(parseInt(this.getAttribute('hex-max'), 10) || 60, 15, 90);
      this.tab = 'map';
      this.tool = '.'; this.foeTool = null; this.foeFace = 3;
      this.selEnemy = null; this.selItem = null;
      this.playing = false;
      this.fast = false;
      this.loadData();
      this.build();
      this.selectMap(this.data.current);
      this._onKey = ev => this.onKey(ev);
      this._onResize = () => this.fit();
      this._onFull = () => setTimeout(() => this.fit(), 60);
      window.addEventListener('keydown', this._onKey);
      window.addEventListener('resize', this._onResize);
      document.addEventListener('fullscreenchange', this._onFull);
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
      if (d && Array.isArray(d.maps) && d.maps.length) {
        this.data = {
          maps: d.maps.map(normMap), current: d.current,
          enemies: (Array.isArray(d.enemies) && d.enemies.length ? d.enemies : DEFAULT_ENEMIES).map(normEnemy),
          items: (Array.isArray(d.items) && d.items.length ? d.items : DEFAULT_ITEMS).map(normItem),
          party: Array.isArray(d.party) && d.party.length ? d.party : defaultParty(),
          size: clamp(+d.size || 4, 3, 5), mode: d.mode === 'classic' ? 'classic' : 'casual'
        };
      } else {
        this.data = { maps: DEFAULT_MAPS.map(normMap), current: null, enemies: DEFAULT_ENEMIES.map(normEnemy), items: DEFAULT_ITEMS.map(normItem), party: defaultParty(), size: 4, mode: 'casual' };
      }
      while (this.data.party.length < 5) this.data.party.push({ cls: 'warrior', lv: 5, weapon: '', armor: '', acc: '' });
      if (!this.data.maps.some(m => m.id === this.data.current)) this.data.current = this.data.maps[0].id;
    }
    save() { clearTimeout(this._saveT); this._saveT = setTimeout(() => store(this.saveKey, this.data), 250); }
    get map() { return this.data.maps.find(m => m.id === this.data.current); }
    edef(id) { return this.data.enemies.find(e => e.id === id); }
    item(id) { return this.data.items.find(i => i.id === id); }

    /* ══ 版面 ══ */
    build() {
      this.innerHTML = '';
      const sh = document.createElement('div');
      sh.className = 'hx-shell';
      const o = (arr) => arr.map(v => '<option value="' + v[0] + '">' + v[1] + '</option>').join('');
      sh.innerHTML = `
<div class="hx-top">
  <div class="hx-title">六角戰記</div>
  <button class="hx-btn hx-go hx-edit-only" data-act="play">開始戰鬥</button>
  <span class="hx-sep hx-edit-only"></span>
  <button class="hx-btn hx-edit-only" data-act="exportOne">匯出此戰場</button>
  <button class="hx-btn hx-edit-only" data-act="exportAll">匯出全部資料</button>
  <button class="hx-btn hx-edit-only" data-act="import">匯入</button>
  <button class="hx-btn hx-play-only" data-act="stop">回編輯器</button>
  <button class="hx-btn hx-play-only" data-act="again">重新組隊</button>
  <button class="hx-btn hx-play-only" data-act="full">全螢幕</button>
  <span class="hx-sep hx-play-only"></span>
  <button class="hx-btn hx-play-only" data-act="fast">敵方動作：一般</button>
  <input type="file" accept=".json,application/json">
</div>
<div class="hx-body">
  <div class="hx-left">
    <div class="hx-tabs hx-edit-only">
      <button class="hx-btn hx-sm hx-on" data-tab="map">地圖</button>
      <button class="hx-btn hx-sm" data-tab="enemy">敵人資料</button>
      <button class="hx-btn hx-sm" data-tab="item">裝備資料</button>
    </div>
    <div class="hx-card hx-edit-only" data-pane="map">
      <h5>地形</h5>
      <div class="hx-tools hx-terr"></div>
      <h5 style="margin-top:12px">放置敵人</h5>
      <div class="hx-list hx-foetools" style="max-height:200px"></div>
      <div class="hx-row"><button class="hx-btn hx-xs" data-act="faceL">面向左轉</button><button class="hx-btn hx-xs" data-act="faceR">面向右轉</button><span class="hx-note hx-facenow" style="margin:0"></span></div>
      <p class="hx-note">左鍵畫地形或放敵人，右鍵擦除。用放敵人工具點既有的敵人會換成目前的面向。</p>
      <label class="hx-field" style="margin-top:8px"><span>地圖大小</span><select data-set="size">${MAP_SIZES.map(s => '<option value="' + s[0] + 'x' + s[1] + '">' + s[0] + ' × ' + s[1] + '</option>').join('')}</select></label>
    </div>
    <div class="hx-card hx-edit-only" data-pane="enemy" hidden>
      <h5>敵人清單</h5>
      <div class="hx-list hx-elist"></div>
      <div class="hx-row" style="margin-bottom:10px"><button class="hx-btn hx-xs" data-act="eNew">新增</button><button class="hx-btn hx-xs" data-act="eDup">複製</button><button class="hx-btn hx-xs hx-warn" data-act="eDel">刪除</button></div>
      <div class="hx-eform"></div>
    </div>
    <div class="hx-card hx-edit-only" data-pane="item" hidden>
      <h5>裝備清單</h5>
      <div class="hx-list hx-ilist"></div>
      <div class="hx-row" style="margin-bottom:10px"><button class="hx-btn hx-xs" data-act="iNew">新增</button><button class="hx-btn hx-xs" data-act="iDup">複製</button><button class="hx-btn hx-xs hx-warn" data-act="iDel">刪除</button></div>
      <div class="hx-iform"></div>
    </div>
    <div class="hx-card hx-play-only hx-unit"></div>
    <div class="hx-card hx-play-only">
      <h5>行動</h5>
      <div class="hx-acts"></div>
      <div class="hx-fcbox"></div>
    </div>
    <div class="hx-card hx-play-only">
      <h5>滑鼠指向</h5>
      <div class="hx-hover hx-unit"><p class="hx-note" style="margin:0">把滑鼠移到任一單位上，可以看它的屬性、抗性與狀態。</p></div>
    </div>
    <div class="hx-card hx-play-only">
      <h5>戰鬥紀錄</h5>
      <div class="hx-log"></div>
    </div>
  </div>
  <div class="hx-stage">
    <div class="hx-time hx-play-only"></div>
    <canvas class="hx-canvas" tabindex="0"></canvas>
    <p class="hx-tip"></p>
    <div class="hx-over" hidden></div>
    <div class="hx-msgs"></div>
  </div>
  <div class="hx-right">
    <div class="hx-card hx-edit-only">
      <h5>戰場清單</h5>
      <div class="hx-list hx-maps"></div>
      <div class="hx-row"><button class="hx-btn hx-sm" data-act="mNew">新增</button><button class="hx-btn hx-sm" data-act="mDup">複製</button><button class="hx-btn hx-sm" data-act="mUp">上移</button><button class="hx-btn hx-sm hx-warn" data-act="mDel">刪除</button></div>
    </div>
    <div class="hx-card hx-edit-only">
      <h5>戰場設定</h5>
      <label class="hx-field"><span>名稱</span><input data-set="name" maxlength="30"></label>
      <label class="hx-field"><span>勝利條件</span><select data-set="win">${o(Object.keys(WIN).map(k => [k, WIN[k]]))}</select></label>
      <label class="hx-field"><span>回合數</span><select data-set="turns">${[0, 5, 6, 8, 10, 12, 15, 20].map(v => '<option value="' + v + '">' + (v ? v + ' 回合' : '不限') + '</option>').join('')}</select></label>
      <label class="hx-field"><span>敵人強度</span><select data-set="power">${o(POWER_OPTS)}</select></label>
      <label class="hx-field"><span>建議等級</span><select data-set="rec">${Array.from({ length: 10 }, (_, i) => '<option value="' + (i + 1) + '">' + (i + 1) + ' 級</option>').join('')}</select></label>
      <p class="hx-note">「撐過指定回合」才會用到回合數。</p>
    </div>
    <div class="hx-card hx-edit-only">
      <h5>檢查結果</h5>
      <ul class="hx-checklist"></ul>
    </div>
  </div>
</div>`;
      this.appendChild(sh);
      this.shell = sh;
      const q = s => sh.querySelector(s);
      this.stageEl = q('.hx-stage');
      this.canvas = q('canvas.hx-canvas');
      this.ctx = this.canvas.getContext('2d');
      this.tipEl = q('.hx-tip');
      this.overEl = q('.hx-over');
      this.msgsEl = q('.hx-msgs');
      this.fileEl = q('input[type=file]');
      this.timeEl = q('.hx-time');
      this.unitEl = q('.hx-left .hx-unit');
      this.actsEl = q('.hx-acts');
      this.fcEl = q('.hx-fcbox');
      this.hoverEl = q('.hx-hover');
      this.logEl = q('.hx-log');
      uivHide(this.overEl);
      const terr = q('.hx-terr');
      terr.innerHTML = Object.keys(TERRAIN).map(k => '<button class="hx-tool' + (k === this.tool ? ' hx-sel' : '') + '" data-terr="' + k + '"><i style="background:' + this.terrSwatch(k) + '"></i>' + TERRAIN[k].name + '</button>').join('');
      terr.addEventListener('click', ev => {
        const b = ev.target.closest('[data-terr]');
        if (!b) return;
        this.tool = b.getAttribute('data-terr'); this.foeTool = null;
        this.refreshTools();
      });
      sh.addEventListener('click', ev => {
        const b = ev.target.closest('[data-act]');
        if (b && sh.contains(b)) this.cmd(b.getAttribute('data-act'), b);
        const t = ev.target.closest('[data-tab]');
        if (t) { this.tab = t.getAttribute('data-tab'); this.renderTab(); }
      });
      sh.querySelectorAll('[data-set]').forEach(el => el.addEventListener(el.tagName === 'INPUT' ? 'input' : 'change', () => this.setField(el.getAttribute('data-set'), el.value)));
      this.fileEl.addEventListener('change', () => this.importFile());
      const cv = this.canvas;
      cv.addEventListener('contextmenu', ev => ev.preventDefault());
      cv.addEventListener('pointerdown', ev => this.onDown(ev));
      cv.addEventListener('pointermove', ev => this.onMove(ev));
      cv.addEventListener('pointerup', () => { this.drag = null; if (!this.playing) { this.save(); this.check(); } });
      cv.addEventListener('pointerleave', () => { this.hover = null; this.drag = null; });
    }
    terrSwatch(k) { return k === 'A' ? COL.green : k === 'G' ? COL.energetic : k === '.' ? COL.deep : k === 'w' ? COL.brave : k === '#' ? COL.calm : TERRAIN[k].col; }
    refreshTools() {
      this.shell.querySelectorAll('[data-terr]').forEach(b => b.classList.toggle('hx-sel', !this.foeTool && b.getAttribute('data-terr') === this.tool));
      const box = this.shell.querySelector('.hx-foetools');
      box.innerHTML = this.data.enemies.map(e => '<button class="hx-li' + (this.foeTool === e.id ? ' hx-sel' : '') + '" data-foe="' + esc(e.id) + '"><i style="background:' + e.color + '"></i>' + esc(e.name) + (e.boss ? '（頭目）' : '') + '</button>').join('');
      box.querySelectorAll('[data-foe]').forEach(b => b.addEventListener('click', () => { this.foeTool = b.getAttribute('data-foe'); this.refreshTools(); }));
      this.shell.querySelector('.hx-facenow').textContent = '目前面向：' + DIR_NAME[this.foeFace];
    }
    renderTab() {
      this.shell.querySelectorAll('[data-tab]').forEach(b => b.classList.toggle('hx-on', b.getAttribute('data-tab') === this.tab));
      this.shell.querySelectorAll('[data-pane]').forEach(p => { if (p.getAttribute('data-pane') === this.tab) uivShow(p); else uivHide(p); });
      if (this.tab === 'map') this.refreshTools();
      if (this.tab === 'enemy') this.renderEnemyEditor();
      if (this.tab === 'item') this.renderItemEditor();
    }

    /* ══ 戰場設定 ══ */
    setField(f, v) {
      const M = this.map;
      if (f === 'name') { M.name = v.trim() || '未命名戰場'; this.renderMaps(); }
      else if (f === 'win') M.win = v;
      else if (f === 'turns' || f === 'power' || f === 'rec') M[f] = +v;
      else if (f === 'size') {
        const [w, h] = v.split('x').map(Number);
        const rows = [];
        for (let r = 0; r < h; r++) { let s = ''; for (let c = 0; c < w; c++) s += (M.rows[r] && M.rows[r][c]) || '.'; rows.push(s); }
        M.w = w; M.h = h; M.rows = rows; M.foes = M.foes.filter(x => x.c < w && x.r < h);
        this.fit();
      }
      this.save(); this.check();
    }
    syncSettings() {
      const M = this.map, sh = this.shell;
      sh.querySelector('[data-set="name"]').value = M.name;
      sh.querySelector('[data-set="win"]').value = M.win;
      sh.querySelector('[data-set="turns"]').value = String(M.turns);
      sh.querySelector('[data-set="power"]').value = String(M.power);
      sh.querySelector('[data-set="rec"]').value = String(M.rec);
      const sz = sh.querySelector('[data-set="size"]'), key = M.w + 'x' + M.h;
      if (![].some.call(sz.options, x => x.value === key)) { const op = document.createElement('option'); op.value = key; op.textContent = M.w + ' × ' + M.h; sz.appendChild(op); }
      sz.value = key;
    }
    renderMaps() {
      const box = this.shell.querySelector('.hx-maps');
      box.innerHTML = this.data.maps.map((m, i) => '<button class="hx-li' + (m.id === this.data.current ? ' hx-sel' : '') + '" data-map="' + m.id + '">' + (i + 1) + '. ' + esc(m.name) + '</button>').join('');
      box.querySelectorAll('[data-map]').forEach(b => b.addEventListener('click', () => this.selectMap(b.getAttribute('data-map'))));
    }
    selectMap(id) {
      if (this.playing) this.stopPlay();
      this.data.current = id;
      this.renderMaps(); this.syncSettings(); this.renderTab(); this.fit(); this.check(); this.save();
      this.tipEl.innerHTML = '編輯戰場：選左邊的地形或敵人，在六角格上點擊。按「開始戰鬥」組隊試打。';
    }
    check() {
      const M = this.map, out = [];
      const dep = M.rows.join('').split('').filter(c => c === 'A').length;
      const foes = M.foes.filter(f => this.edef(f.id));
      if (dep < 3) out.push(['e', '部署區只有 ' + dep + ' 格，至少要三格。']);
      else out.push(['o', '部署區 ' + dep + ' 格，最多可帶 ' + Math.min(5, dep) + ' 人。']);
      if (!foes.length) out.push(['e', '還沒有放敵人。']);
      else out.push(['o', '敵人 ' + foes.length + ' 隻' + (foes.some(f => this.edef(f.id).boss) ? '，含頭目' : '') + '。']);
      if (M.win === 'boss' && !foes.some(f => this.edef(f.id).boss)) out.push(['w', '勝利條件是擊倒頭目，但地圖上沒有頭目；會改成擊倒所有敵人。']);
      if (M.win === 'goal' && M.rows.join('').indexOf('G') < 0) out.push(['e', '勝利條件是抵達目標格，但地圖上沒有目標格。']);
      if (M.win === 'survive' && !M.turns) out.push(['e', '勝利條件是撐過指定回合，請設定回合數。']);
      if (M.foes.length !== foes.length) out.push(['w', '有 ' + (M.foes.length - foes.length) + ' 隻敵人的資料已被刪除，戰鬥時會略過。']);
      this.canPlay = dep >= 3 && foes.length > 0 && !(M.win === 'goal' && M.rows.join('').indexOf('G') < 0) && !(M.win === 'survive' && !M.turns);
      this.shell.querySelector('.hx-checklist').innerHTML = out.map(x => '<li class="hx-' + x[0] + '">' + x[1] + '</li>').join('');
      this.shell.querySelector('[data-act="play"]').disabled = !this.canPlay;
    }

    /* ══ 敵人資料編輯 ══ */
    renderEnemyEditor() {
      const list = this.shell.querySelector('.hx-elist');
      if (!this.selEnemy || !this.edef(this.selEnemy)) this.selEnemy = this.data.enemies[0] && this.data.enemies[0].id;
      list.innerHTML = this.data.enemies.map(e => '<button class="hx-li' + (e.id === this.selEnemy ? ' hx-sel' : '') + '" data-eid="' + esc(e.id) + '"><i style="background:' + e.color + '"></i>' + esc(e.name) + (e.boss ? '（頭目）' : '') + '</button>').join('');
      list.querySelectorAll('[data-eid]').forEach(b => b.addEventListener('click', () => { this.selEnemy = b.getAttribute('data-eid'); this.renderEnemyEditor(); }));
      const e = this.edef(this.selEnemy), f = this.shell.querySelector('.hx-eform');
      if (!e) { f.innerHTML = ''; return; }
      const sel = (arr, cur) => arr.map(v => '<option value="' + v[0] + '"' + (String(v[0]) === String(cur) ? ' selected' : '') + '>' + v[1] + '</option>').join('');
      const num = (k, lab) => '<label>' + lab + '<input type="number" data-e="' + k + '" value="' + e[k] + '"></label>';
      const skillBoxes = SKILL_KEYS.filter(k => !SKILLS[k].passive).map(k => '<label title="' + esc(SKILLS[k].desc) + '"><input type="checkbox" data-esk="' + k + '"' + (e.skills.indexOf(k) >= 0 ? ' checked' : '') + '>' + SKILLS[k].name + '</label>').join('');
      f.innerHTML =
        '<label class="hx-field"><span>名稱</span><input data-e="name" value="' + esc(e.name) + '" maxlength="20"></label>' +
        '<div class="hx-grid"><label>顏色<select data-e="color">' + sel(PALETTE_OPTS, e.color) + '</select></label><label>外形<select data-e="shape">' + sel(Object.keys(SHAPES).map(k => [k, SHAPES[k]]), e.shape) + '</select></label><label>行為<select data-e="ai">' + sel(Object.keys(AIS).map(k => [k, AIS[k]]), e.ai) + '</select></label></div>' +
        '<div class="hx-grid">' + num('hp', '生命') + num('atk', '攻擊') + num('def', '防禦') + num('mag', '魔攻') + num('res', '魔防') + num('spd', '速度') + num('mov', '移動') + num('range', '射程') + num('hit', '命中') + num('eva', '閃避') + num('crit', '暴擊') + '<label>攻擊屬性<select data-e="el">' + sel([['none', '無']].concat(ELEM_KEYS.map(k => [k, ELEMS[k]])), e.el) + '</select></label></div>' +
        '<h5>元素抗性</h5><div class="hx-grid">' + ELEM_KEYS.map(k => '<label>' + ELEMS[k] + '<select data-res="' + k + '">' + sel(RES_OPTS, e.resist[k] || 0) + '</select></label>').join('') + '</div>' +
        '<h5>技能（攻擊之外，可多選）</h5><div class="hx-checks">' + skillBoxes + '</div>' +
        '<h5>頭目</h5><div class="hx-checks"><label><input type="checkbox" data-e="boss"' + (e.boss ? ' checked' : '') + '>這是頭目</label>' + Object.keys(MECHS).map(k => '<label title="' + MECHS[k] + '"><input type="checkbox" data-mech="' + k + '"' + (e.mechs.indexOf(k) >= 0 ? ' checked' : '') + '>' + MECHS[k].split('：')[0] + '</label>').join('') + '</div>' +
        '<label class="hx-field"><span>召喚對象</span><select data-e="summon">' + sel([['', '無']].concat(this.data.enemies.filter(x => x.id !== e.id && !x.boss).map(x => [x.id, x.name])), e.summon) + '</select></label>' +
        '<p class="hx-note">數值是基準值，實戰時生命乘 1.8、攻擊與魔攻乘 1.3，再乘戰場的敵人強度。</p>';
      const upd = () => { const i = this.data.enemies.indexOf(e); this.data.enemies[i] = normEnemy(e); this.save(); this.check(); };
      f.querySelectorAll('[data-e]').forEach(el => el.addEventListener('change', () => {
        const k = el.getAttribute('data-e');
        if (el.type === 'checkbox') e[k] = el.checked; else if (el.type === 'number') e[k] = +el.value; else e[k] = el.value;
        upd();
        if (k === 'name' || k === 'color' || k === 'boss') this.renderEnemyEditor();
      }));
      f.querySelectorAll('[data-res]').forEach(el => el.addEventListener('change', () => { const k = el.getAttribute('data-res'); const v = +el.value; if (v) e.resist[k] = v; else delete e.resist[k]; upd(); }));
      f.querySelectorAll('[data-esk]').forEach(el => el.addEventListener('change', () => { const k = el.getAttribute('data-esk'); e.skills = e.skills.filter(x => x !== k); if (el.checked) e.skills.push(k); upd(); }));
      f.querySelectorAll('[data-mech]').forEach(el => el.addEventListener('change', () => { const k = el.getAttribute('data-mech'); e.mechs = e.mechs.filter(x => x !== k); if (el.checked) e.mechs.push(k); upd(); }));
    }
    /* ══ 裝備資料編輯 ══ */
    renderItemEditor() {
      const list = this.shell.querySelector('.hx-ilist');
      if (!this.selItem || !this.item(this.selItem)) this.selItem = this.data.items[0] && this.data.items[0].id;
      const order = ['weapon', 'armor', 'acc'];
      const items = this.data.items.slice().sort((a, b) => order.indexOf(a.slot) - order.indexOf(b.slot));
      list.innerHTML = items.map(it => '<button class="hx-li' + (it.id === this.selItem ? ' hx-sel' : '') + '" data-iid="' + esc(it.id) + '"><i style="background:' + RARITY[it.rarity][1] + '"></i>' + SLOTS[it.slot] + '　' + esc(it.name) + '</button>').join('');
      list.querySelectorAll('[data-iid]').forEach(b => b.addEventListener('click', () => { this.selItem = b.getAttribute('data-iid'); this.renderItemEditor(); }));
      const it = this.item(this.selItem), f = this.shell.querySelector('.hx-iform');
      if (!it) { f.innerHTML = ''; return; }
      const sel = (arr, cur) => arr.map(v => '<option value="' + v[0] + '"' + (String(v[0]) === String(cur) ? ' selected' : '') + '>' + v[1] + '</option>').join('');
      f.innerHTML =
        '<label class="hx-field"><span>名稱</span><input data-i="name" value="' + esc(it.name) + '" maxlength="20"></label>' +
        '<div class="hx-grid"><label>部位<select data-i="slot">' + sel(Object.keys(SLOTS).map(k => [k, SLOTS[k]]), it.slot) + '</select></label><label>稀有度<select data-i="rarity">' + sel(Object.keys(RARITY).map(k => [k, RARITY[k][0]]), it.rarity) + '</select></label><label>武器屬性<select data-i="el">' + sel([['', '無']].concat(ELEM_KEYS.map(k => [k, ELEMS[k]])), it.el) + '</select></label></div>' +
        '<h5>可裝備的職業（都不勾代表全部）</h5><div class="hx-checks">' + CLASS_KEYS.map(k => '<label><input type="checkbox" data-icls="' + k + '"' + (it.cls.indexOf(k) >= 0 ? ' checked' : '') + '>' + CLASSES[k].name + '</label>').join('') + '</div>' +
        '<h5>屬性加成</h5><div class="hx-grid">' + Object.keys(STAT_NAMES).map(k => '<label>' + STAT_NAMES[k] + '<input type="number" data-ist="' + k + '" value="' + (it.stats[k] || 0) + '"></label>').join('') + '</div>' +
        '<h5>元素抗性</h5><div class="hx-grid">' + ELEM_KEYS.map(k => '<label>' + ELEMS[k] + '<select data-ires="' + k + '">' + sel(RES_OPTS, it.resist[k] || 0) + '</select></label>').join('') + '</div>' +
        '<h5>特殊效果</h5><div class="hx-checks">' + Object.keys(ITEM_FX).map(k => '<label title="' + ITEM_FX[k] + '"><input type="checkbox" data-ifx="' + k + '"' + (it.fx.indexOf(k) >= 0 ? ' checked' : '') + '>' + ITEM_FX[k] + '</label>').join('') + '</div>';
      const upd = () => { const i = this.data.items.indexOf(it); this.data.items[i] = normItem(it); this.save(); };
      f.querySelectorAll('[data-i]').forEach(el => el.addEventListener('change', () => { it[el.getAttribute('data-i')] = el.value; upd(); this.renderItemEditor(); }));
      f.querySelectorAll('[data-icls]').forEach(el => el.addEventListener('change', () => { const k = el.getAttribute('data-icls'); it.cls = it.cls.filter(x => x !== k); if (el.checked) it.cls.push(k); upd(); }));
      f.querySelectorAll('[data-ist]').forEach(el => el.addEventListener('change', () => { const k = el.getAttribute('data-ist'); const v = +el.value; if (v) it.stats[k] = v; else delete it.stats[k]; upd(); }));
      f.querySelectorAll('[data-ires]').forEach(el => el.addEventListener('change', () => { const k = el.getAttribute('data-ires'); const v = +el.value; if (v) it.resist[k] = v; else delete it.resist[k]; upd(); }));
      f.querySelectorAll('[data-ifx]').forEach(el => el.addEventListener('change', () => { const k = el.getAttribute('data-ifx'); it.fx = it.fx.filter(x => x !== k); if (el.checked) it.fx.push(k); upd(); }));
    }

    /* ══ 指令 ══ */
    cmd(a, btn) {
      const M = this.map;
      switch (a) {
        case 'play': if (this.canPlay) this.startPlay(); break;
        case 'stop': if (document.fullscreenElement) document.exitFullscreen(); this.stopPlay(); break;
        case 'again': this.startPlay(); break;
        case 'full':
          if (document.fullscreenElement) document.exitFullscreen();
          else if (this.shell.requestFullscreen) this.shell.requestFullscreen().catch(() => this.msg('這個瀏覽器不允許全螢幕。', 'warning'));
          break;
        case 'fast': this.fast = !this.fast; btn.textContent = '敵方動作：' + (this.fast ? '快速' : '一般'); break;
        case 'faceL': this.foeFace = (this.foeFace + 1) % 6; this.refreshTools(); break;
        case 'faceR': this.foeFace = (this.foeFace + 5) % 6; this.refreshTools(); break;
        case 'exportOne': download(safeName(M.name) + '.json', JSON.stringify({ format: 'hex-tactics', maps: [this.packMap(M)], enemies: this.data.enemies, items: this.data.items }, null, 1)); break;
        case 'exportAll': download('hex-tactics-data.json', JSON.stringify({ format: 'hex-tactics', maps: this.data.maps.map(m => this.packMap(m)), enemies: this.data.enemies, items: this.data.items, party: this.data.party }, null, 1)); break;
        case 'import': this.fileEl.value = ''; this.fileEl.click(); break;
        case 'mNew': { const n = normMap({ name: '新戰場 ' + (this.data.maps.length + 1), rows: mkMap(16, 11, g => { for (let r = 3; r <= 7; r++) g[r][0] = 'A'; }), foes: [] }); this.data.maps.push(n); this.selectMap(n.id); break; }
        case 'mDup': { const n = normMap(Object.assign({}, this.packMap(M), { name: M.name + ' 複本' })); this.data.maps.splice(this.data.maps.indexOf(M) + 1, 0, n); this.selectMap(n.id); break; }
        case 'mUp': { const k = this.data.maps.indexOf(M); if (k > 0) { this.data.maps.splice(k, 1); this.data.maps.splice(k - 1, 0, M); this.renderMaps(); this.save(); } break; }
        case 'mDel':
          if (this.data.maps.length <= 1) { this.msg('至少要保留一個戰場。', 'warning'); break; }
          if (!this.delArm) { this.delArm = true; btn.textContent = '再按一次刪除'; setTimeout(() => { this.delArm = false; btn.textContent = '刪除'; }, 2500); break; }
          { const k = this.data.maps.indexOf(M); this.data.maps.splice(k, 1); this.delArm = false; btn.textContent = '刪除'; this.selectMap(this.data.maps[Math.max(0, k - 1)].id); }
          break;
        case 'eNew': { const e = normEnemy({ name: '新敵人' }); this.data.enemies.push(e); this.selEnemy = e.id; this.save(); this.renderEnemyEditor(); break; }
        case 'eDup': { const s = this.edef(this.selEnemy); if (!s) break; const e = normEnemy(Object.assign(JSON.parse(JSON.stringify(s)), { id: null, name: s.name + ' 複本' })); this.data.enemies.push(e); this.selEnemy = e.id; this.save(); this.renderEnemyEditor(); break; }
        case 'eDel': {
          if (this.data.enemies.length <= 1) break;
          const i = this.data.enemies.findIndex(e => e.id === this.selEnemy);
          if (i < 0) break;
          if (this._eDelArm !== this.selEnemy) { this._eDelArm = this.selEnemy; btn.textContent = '再按一次刪除'; setTimeout(() => { this._eDelArm = null; btn.textContent = '刪除'; }, 2500); break; }
          this.data.enemies.splice(i, 1); this._eDelArm = null; btn.textContent = '刪除'; this.selEnemy = null; this.save(); this.renderEnemyEditor(); this.check();
          break;
        }
        case 'iNew': { const it = normItem({ name: '新裝備' }); this.data.items.push(it); this.selItem = it.id; this.save(); this.renderItemEditor(); break; }
        case 'iDup': { const s = this.item(this.selItem); if (!s) break; const it = normItem(Object.assign(JSON.parse(JSON.stringify(s)), { id: null, name: s.name + ' 複本' })); this.data.items.push(it); this.selItem = it.id; this.save(); this.renderItemEditor(); break; }
        case 'iDel': {
          const i = this.data.items.findIndex(x => x.id === this.selItem);
          if (i < 0) break;
          if (this._iDelArm !== this.selItem) { this._iDelArm = this.selItem; btn.textContent = '再按一次刪除'; setTimeout(() => { this._iDelArm = null; btn.textContent = '刪除'; }, 2500); break; }
          this.data.items.splice(i, 1); this._iDelArm = null; btn.textContent = '刪除'; this.selItem = null; this.save(); this.renderItemEditor();
          break;
        }
      }
    }
    packMap(m) { return { name: m.name, w: m.w, h: m.h, rows: m.rows.slice(), foes: m.foes.map(f => Object.assign({}, f)), win: m.win, turns: m.turns, power: m.power, rec: m.rec, seed: m.seed }; }
    importFile() {
      const f = this.fileEl.files && this.fileEl.files[0];
      if (!f) return;
      const rd = new FileReader();
      rd.onload = () => {
        let j = null;
        try { j = JSON.parse(rd.result); } catch (e) { j = null; }
        if (!j) { this.msg('檔案格式不對。', 'danger'); return; }
        let nm = 0, ne = 0, ni = 0;
        for (const e of j.enemies || []) { const n = normEnemy(e); const i = this.data.enemies.findIndex(x => x.id === n.id); if (i >= 0) this.data.enemies[i] = n; else this.data.enemies.push(n); ne++; }
        for (const it of j.items || []) { const n = normItem(it); const i = this.data.items.findIndex(x => x.id === n.id); if (i >= 0) this.data.items[i] = n; else this.data.items.push(n); ni++; }
        let last = null;
        for (const m of j.maps || (j.rows ? [j] : [])) { const n = normMap(Object.assign({}, m, { id: null })); this.data.maps.push(n); last = n; nm++; }
        if (last) this.selectMap(last.id); else { this.save(); this.renderTab(); }
        this.msg('已匯入戰場 ' + nm + ' 個、敵人 ' + ne + ' 種、裝備 ' + ni + ' 件。', 'success');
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

    /* ══ 地圖編輯 ══ */
    hexAt(ev) {
      const r = this.canvas.getBoundingClientRect();
      const s = this.hs, ox = this.ox, oy = this.oy;
      const x = (ev.clientX - r.left - ox) / s, y = (ev.clientY - r.top - oy) / s;
      const q = (SQ3 / 3 * x - y / 3), rr = 2 / 3 * y;
      const cube = cubeRound(q, -q - rr, rr);
      const [c, row] = toOff(cube[0], cube[1], cube[2]);
      const W = this.playing ? this.battle.w : this.map.w, H = this.playing ? this.battle.h : this.map.h;
      if (c < 0 || row < 0 || c >= W || row >= H) return null;
      return { c: c, r: row };
    }
    paintAt(h, right) {
      const M = this.map;
      if (this.foeTool && !right) {
        const ex = M.foes.find(f => f.c === h.c && f.r === h.r);
        if (ex) { ex.f = this.foeFace; ex.id = this.foeTool; return; }
        if (TERRAIN[M.rows[h.r][h.c]].block) return;
        M.foes.push({ id: this.foeTool, c: h.c, r: h.r, f: this.foeFace });
        return;
      }
      if (right) {
        const i = M.foes.findIndex(f => f.c === h.c && f.r === h.r);
        if (i >= 0) { M.foes.splice(i, 1); return; }
      }
      const ch = right ? '.' : this.tool;
      const row = M.rows[h.r];
      M.rows[h.r] = row.slice(0, h.c) + ch + row.slice(h.c + 1);
      if (TERRAIN[ch].block) M.foes = M.foes.filter(f => !(f.c === h.c && f.r === h.r));
    }
    onDown(ev) {
      const h = this.hexAt(ev);
      if (!h) return;
      ev.preventDefault();
      if (this.playing) { this.playClick(h, ev.button === 2); return; }
      this.canvas.setPointerCapture(ev.pointerId);
      this.drag = { right: ev.button === 2, last: h.c + ',' + h.r };
      this.paintAt(h, ev.button === 2);
    }
    onMove(ev) {
      const h = this.hexAt(ev);
      this.hover = h;
      if (this.playing) { this.renderHover(); return; }
      if (!this.drag || !h || this.foeTool) return;
      const k = h.c + ',' + h.r;
      if (k === this.drag.last) return;
      this.drag.last = k;
      this.paintAt(h, this.drag.right);
    }

    /* ══ 組隊 ══ */
    deployCells() {
      const M = this.map, out = [];
      for (let r = 0; r < M.h; r++) for (let c = 0; c < M.w; c++) if (M.rows[r][c] === 'A') out.push([c, r]);
      return out;
    }
    startPlay() {
      if (activePlayer && activePlayer !== this) activePlayer.stopPlay();
      activePlayer = this;
      this.playing = true;
      this.stage = 'party';
      this.battle = null;
      this.shell.classList.add('hx-playing');
      this.fit();
      this.renderParty();
    }
    stopPlay() {
      this.playing = false;
      this.battle = null;
      this.stage = null;
      clearTimeout(this._aiT);
      if (activePlayer === this) activePlayer = null;
      this.shell.classList.remove('hx-playing');
      uivHide(this.overEl);
      this.fit();
      this.tipEl.innerHTML = '編輯戰場：選左邊的地形或敵人，在六角格上點擊。按「開始戰鬥」組隊試打。';
    }
    itemOpts(cls, slot, cur) {
      const list = this.data.items.filter(it => it.slot === slot && (!it.cls.length || it.cls.indexOf(cls) >= 0));
      return '<option value="">（無）</option>' + list.map(it => '<option value="' + esc(it.id) + '"' + (it.id === cur ? ' selected' : '') + '>' + RARITY[it.rarity][0] + '　' + esc(it.name) + '</option>').join('');
    }
    renderParty() {
      const D = this.data, o = this.overEl, maxN = Math.min(5, this.deployCells().length);
      D.size = clamp(D.size, 3, maxN);
      const M = this.map;
      const rows = D.party.slice(0, 5).map((p, i) => {
        const tmp = new Battle({ w: 1, h: 1, rows: ['.'], foes: [], win: 'all', seed: 1 }, { enemies: [], items: D.items, party: [Object.assign({}, p, { c: 0, r: 0 })], mode: 'casual' });
        const u = tmp.units[0];
        const on = i < D.size;
        return '<div class="hx-pt" data-p="' + i + '" style="' + (on ? '' : 'opacity:1;color:#86877F') + '"><b style="color:' + (on ? COL.key : COL.dim) + '">' + (i + 1) + '</b>' +
          '<select data-pf="cls"' + (on ? '' : ' disabled') + '>' + CLASS_KEYS.map(k => '<option value="' + k + '"' + (k === p.cls ? ' selected' : '') + '>' + CLASSES[k].name + '</option>').join('') + '</select>' +
          '<select data-pf="lv"' + (on ? '' : ' disabled') + '>' + Array.from({ length: 10 }, (_, k) => '<option value="' + (k + 1) + '"' + (k + 1 === p.lv ? ' selected' : '') + '>' + (k + 1) + ' 級</option>').join('') + '</select>' +
          '<select data-pf="weapon"' + (on ? '' : ' disabled') + '>' + this.itemOpts(p.cls, 'weapon', p.weapon) + '</select>' +
          '<select data-pf="armor"' + (on ? '' : ' disabled') + '>' + this.itemOpts(p.cls, 'armor', p.armor) + '</select>' +
          '<select data-pf="acc"' + (on ? '' : ' disabled') + '>' + this.itemOpts(p.cls, 'acc', p.acc) + '</select>' +
          '<small>生命 ' + u.base.hp + '　攻 ' + u.base.atk + '　魔 ' + u.base.mag + '<br>防 ' + u.base.def + '　速 ' + u.base.spd + '　移 ' + u.base.mov + '　技能 ' + u.skills.length + '</small></div>';
      }).join('');
      o.className = 'hx-over';
      o.innerHTML = '<h3>組隊：' + esc(M.name) + '</h3><p>勝利條件：' + WIN[M.win] + (M.win === 'survive' ? '（' + M.turns + ' 回合）' : '') + '。建議等級 ' + M.rec + ' 級。技能會隨等級自動解鎖。</p>' +
        '<div class="hx-row" style="justify-content:center;margin:0 0 12px"><span class="hx-note" style="margin:0">隊伍人數</span>' + [3, 4, 5].filter(n => n <= maxN).map(n => '<button class="hx-btn hx-sm' + (n === D.size ? ' hx-on' : '') + '" data-size="' + n + '">' + n + ' 人</button>').join('') +
        '<span class="hx-sep"></span><button class="hx-btn hx-sm' + (D.mode === 'casual' ? ' hx-on' : '') + '" data-mode="casual">休閒模式</button><button class="hx-btn hx-sm' + (D.mode === 'classic' ? ' hx-on' : '') + '" data-mode="classic">經典模式</button></div>' +
        '<p class="hx-note" style="text-align:center;margin:-6px 0 12px">' + (D.mode === 'casual' ? '休閒模式：隊員倒下後進入瀕死，三次行動內可以被僧侶救起。' : '經典模式：隊員倒下就退出這場戰鬥。') + '</p>' +
        '<div class="hx-pt hx-pt-head"><span></span><span>職業</span><span>等級</span><span>武器</span><span>防具</span><span>飾品</span><span>能力</span></div>' + rows +
        '<div class="hx-row" style="justify-content:center;margin-top:12px"><button class="hx-btn hx-go" data-go="deploy">開始部署</button><button class="hx-btn" data-go="back">回編輯器</button></div>';
      uivShow(o);
      o.querySelectorAll('[data-size]').forEach(b => b.addEventListener('click', () => { D.size = +b.getAttribute('data-size'); this.save(); this.renderParty(); }));
      o.querySelectorAll('[data-mode]').forEach(b => b.addEventListener('click', () => { D.mode = b.getAttribute('data-mode'); this.save(); this.renderParty(); }));
      o.querySelectorAll('.hx-pt[data-p]').forEach(row => {
        const p = D.party[+row.getAttribute('data-p')];
        row.querySelectorAll('[data-pf]').forEach(s => s.addEventListener('change', () => {
          const f = s.getAttribute('data-pf');
          p[f] = f === 'lv' ? +s.value : s.value;
          if (f === 'cls') for (const sl of ['weapon', 'armor', 'acc']) { const it = this.item(p[sl]); if (it && it.cls.length && it.cls.indexOf(p.cls) < 0) p[sl] = ''; }
          this.save(); this.renderParty();
        }));
      });
      o.querySelector('[data-go="deploy"]').addEventListener('click', () => this.startDeploy());
      o.querySelector('[data-go="back"]').addEventListener('click', () => this.stopPlay());
      this.renderPanels();
    }
    startDeploy() {
      const D = this.data, cells = this.deployCells();
      const party = D.party.slice(0, D.size).map((p, i) => Object.assign({}, p, { c: cells[i][0], r: cells[i][1] }));
      const M = Object.assign({}, this.map, { seed: Math.floor(Math.random() * 1e9) + 1 });
      this.battle = new Battle(M, { enemies: D.enemies, items: D.items, party: party, mode: D.mode });
      this.stage = 'deploy';
      this.deploySel = null;
      uivHide(this.overEl);
      this.tipEl.innerHTML = '部署：點一名隊員，再點另一格部署區（綠框）移動或交換位置。準備好就按左邊的<b>開戰</b>。';
      this.renderPanels();
    }
    beginBattle() {
      this.stage = 'battle';
      for (const u of this.battle.units) if (u.side === 'ally') u.face = this.battle.faceNearest(u);
      this.advance();
    }
    /* ══ 戰鬥流程 ══ */
    busy() { return this.battle && this.battle.units.some(u => u.path); }
    advance() {
      const b = this.battle;
      if (!b || this.stage !== 'battle') return;
      if (b.result) { this.showEnd(); return; }
      if (this.busy()) { this._aiT = setTimeout(() => this.advance(), 60); return; }
      const u = b.next();
      if (!u) return;
      const ok = b.begin(u);
      this.turnU = u;
      this.mode = 'move'; this.skill = null;
      this.renderPanels();
      if (b.result) { this.showEnd(); return; }
      if (!ok) { b.end(u); this._aiT = setTimeout(() => this.advance(), this.fast ? 250 : 700); return; }
      if (u.side === 'ally') {
        this.tipEl.innerHTML = '輪到 <b>' + u.name + '</b>：藍框可以移動，左邊選行動。移動和行動的順序可以對調，最後選面向結束。';
        return;
      }
      this.tipEl.innerHTML = '敵方行動：<b>' + u.name + '</b>';
      const p = b.plan(u);
      const wait = this.fast ? 200 : 550;
      this._aiT = setTimeout(() => {
        if (!this.battle || this.battle !== b) return;
        if (p.move && (p.move.c !== u.c || p.move.r !== u.r)) b.move(u, p.move.c, p.move.r);
        const step2 = () => {
          if (this.busy()) { this._aiT = setTimeout(step2, 60); return; }
          if (p.act && b.live(u) && !b.result && b.targets(u, p.act).some(t => t.c === p.tc && t.r === p.tr)) b.act(u, p.act, p.tc, p.tr);
          else if (b.live(u) && b.nearestFoeDist(u, u.c, u.r) <= 1) b.defend(u);
          this.renderPanels();
          this._aiT = setTimeout(() => {
            if (this.battle !== b) return;
            if (b.cur === u) b.end(u, b.faceNearest(u));
            this.advance();
          }, wait);
        };
        this._aiT = setTimeout(step2, 80);
      }, wait);
    }
    playerUnit() { const u = this.turnU; return this.stage === 'battle' && u && u.side === 'ally' && this.battle.cur === u && !this.busy() ? u : null; }
    playClick(h, right) {
      const b = this.battle;
      if (!b) return;
      if (this.stage === 'deploy') {
        const u = b.unitAt(h.c, h.r);
        if (u && u.side === 'ally') { this.deploySel = this.deploySel === u ? null : u; return; }
        if (this.deploySel && this.map.rows[h.r][h.c] === 'A') {
          const o = b.unitAt(h.c, h.r);
          if (o && o.side === 'ally') { o.c = this.deploySel.c; o.r = this.deploySel.r; }
          if (!o || o.side === 'ally') { this.deploySel.c = h.c; this.deploySel.r = h.r; }
          this.deploySel = null;
        }
        return;
      }
      const u = this.playerUnit();
      if (!u) return;
      if (right) { this.mode = 'move'; this.skill = null; this.renderPanels(); return; }
      if (this.mode === 'face') {
        for (let d = 0; d < 6; d++) {
          const [c, r] = neighbor(u.c, u.r, d);
          if (c === h.c && r === h.r) { this.finishTurn(d); return; }
        }
        if (h.c === u.c && h.r === u.r) this.finishTurn(u.face);
        return;
      }
      if (this.mode === 'target') {
        const ok = b.targets(u, this.skill).some(t => t.c === h.c && t.r === h.r);
        if (!ok) { this.msg('這裡不是有效的目標。', 'warning'); return; }
        b.act(u, this.skill, h.c, h.r);
        this.skill = null;
        this.mode = u.moved ? 'face' : 'move';
        this.renderPanels();
        if (b.result) setTimeout(() => this.showEnd(), 600);
        return;
      }
      if (!u.moved) {
        const mv = b.moves(u), k = b.idx(h.c, h.r), d = mv.get(k);
        if (d && !d.noStop && !(h.c === u.c && h.r === u.r) && !b.unitAt(h.c, h.r)) {
          b.move(u, h.c, h.r);
          if (u.acted) this.mode = 'face';
          this.renderPanels();
          if (b.result) setTimeout(() => this.showEnd(), 600);
          if (!b.live(u)) { b.end(u); this.advance(); }
        }
      }
    }
    finishTurn(face) {
      const u = this.playerUnit();
      if (!u) return;
      this.battle.end(u, face);
      this.mode = 'move'; this.skill = null;
      this.advance();
    }
    pickAct(id) {
      const u = this.playerUnit();
      if (!u) return;
      if (id === 'defend') { this.battle.defend(u); this.mode = u.moved ? 'face' : 'move'; this.renderPanels(); return; }
      if (id === 'end') { this.mode = 'face'; this.renderPanels(); return; }
      if (u.acted || !this.battle.usable(u, id)) return;
      if (this.mode === 'target' && this.skill === id) { this.mode = 'move'; this.skill = null; }
      else { this.mode = 'target'; this.skill = id; }
      this.renderPanels();
    }
    showEnd() {
      const b = this.battle;
      if (!b || this.stage === 'end') return;
      this.stage = 'end';
      this.tipEl.innerHTML = '戰鬥結束。';
      const o = this.overEl, win = b.result === 'win';
      const al = b.units.filter(u => u.side === 'ally');
      o.className = 'hx-over ' + (win ? 'hx-good' : 'hx-bad');
      o.innerHTML = '<h3>' + (win ? '勝利！' : '戰鬥失敗') + '</h3><p>第 ' + b.round + ' 回合結束。' + al.map(u => u.name + (u.alive ? (u.down ? '（瀕死）' : '（生命 ' + u.hp + '）') : '（陣亡）')).join('、') + '</p>' +
        '<div class="hx-row" style="justify-content:center"><button class="hx-btn hx-go" data-go="again">重新組隊再打一次</button><button class="hx-btn" data-go="back">回編輯器</button></div>';
      uivShow(o);
      o.querySelector('[data-go="again"]').addEventListener('click', () => this.startPlay());
      o.querySelector('[data-go="back"]').addEventListener('click', () => this.stopPlay());
    }
    onKey(ev) {
      if (!this.playing || activePlayer !== this) return;
      const tag = (ev.target && ev.target.tagName) || '';
      if (tag === 'INPUT' || tag === 'SELECT' || tag === 'TEXTAREA') return;
      if (ev.key === 'Escape') { ev.preventDefault(); this.mode = 'move'; this.skill = null; this.renderPanels(); }
      else if (ev.key === 'Enter') {
        ev.preventDefault();
        const u = this.playerUnit();
        if (u) { if (this.mode === 'face') this.finishTurn(u.face); else { this.mode = 'face'; this.renderPanels(); } }
      }
    }

    /* ══ 面板 ══ */
    unitCard(u, full) {
      const b = this.battle;
      const bar = (v, m, col) => '<span class="hx-bar"><i style="width:' + Math.max(0, v / m * 100) + '%;background:' + col + '"></i></span>';
      let h = '<h6 style="color:' + (u.side === 'ally' ? COL.key : COL.red) + '">' + esc(u.name) + (u.lv ? '　' + u.lv + ' 級' : '') + (u.boss ? '　頭目' : '') + '</h6>';
      h += '<div class="hx-bars"><span>生命</span>' + bar(u.hp, u.base.hp, u.hp / u.base.hp > 0.5 ? COL.green : u.hp / u.base.hp > 0.25 ? COL.yellow : COL.red) + '<span>' + u.hp + ' / ' + u.base.hp + '</span>' +
        (u.base.mp ? '<span>魔力</span>' + bar(u.mp, u.base.mp, COL.blue) + '<span>' + u.mp + ' / ' + u.base.mp + '</span>' : '') + '</div>';
      const st = k => Math.round(b.stat(u, k));
      h += '<div class="hx-stats"><span>攻擊<b>' + st('atk') + '</b></span><span>防禦<b>' + st('def') + '</b></span><span>速度<b>' + st('spd') + '</b></span><span>魔攻<b>' + st('mag') + '</b></span><span>魔防<b>' + st('res') + '</b></span><span>移動<b>' + st('mov') + '</b></span><span>命中<b>' + st('hit') + '</b></span><span>閃避<b>' + st('eva') + '</b></span><span>射程<b>' + u.base.range + '</b></span></div>';
      const tags = [];
      if (u.el && u.el !== 'none') tags.push(['攻擊屬性 ' + ELEMS[u.el], ELEM_COL[u.el]]);
      for (const k of ELEM_KEYS) { const v = b.resist(u, k); if (v) tags.push([ELEMS[k] + (v >= 1 ? '免疫' : v > 0 ? '抗性' : '弱點'), v > 0 ? COL.calm : COL.yellow]); }
      for (const k in u.st) if (STATUS[k]) tags.push([STATUS[k].name + (typeof u.st[k] === 'number' && u.st[k] < 50 ? ' ' + u.st[k] : u.st[k] && u.st[k].n ? ' ' + u.st[k].n : ''), STATUS[k].col]);
      if (u.down) tags.push(['瀕死 ' + u.down, COL.red]);
      if (tags.length) h += '<div class="hx-tags">' + tags.map(t => '<span class="hx-tag" style="background:' + t[1] + '">' + t[0] + '</span>').join('') + '</div>';
      if (full !== false) {
        const sk = u.skills.map(id => SKILLS[id]).filter(Boolean);
        if (sk.length) h += '<p class="hx-note" style="margin:0">技能：' + sk.map(s => s.name + (s.passive ? '（被動）' : '')).join('、') + '</p>';
        if (u.fx && u.fx.length) h += '<p class="hx-note" style="margin:3px 0 0">特殊：' + [...new Set(u.fx)].map(f => ITEM_FX[f]).join('、') + '</p>';
      }
      return h;
    }
    renderPanels() {
      const b = this.battle;
      if (!b) { this.unitEl.innerHTML = '<p class="hx-note" style="margin:0">組好隊伍後開始部署。</p>'; this.actsEl.innerHTML = ''; this.fcEl.innerHTML = ''; this.timeEl.innerHTML = ''; this.logEl.innerHTML = ''; return; }
      if (this.stage === 'deploy') {
        this.unitEl.innerHTML = '<h6>部署階段</h6><p class="hx-note">點隊員再點綠框交換位置。開戰後依速度決定行動順序。</p>';
        this.actsEl.innerHTML = '<button class="hx-btn hx-go" data-deploy="go">開戰</button>';
        this.actsEl.querySelector('[data-deploy]').addEventListener('click', () => this.beginBattle());
        this.fcEl.innerHTML = '';
      } else {
        const u = this.turnU;
        this.unitEl.innerHTML = u ? this.unitCard(u) : '';
        const pu = this.playerUnit();
        if (pu) {
          const ids = [BASIC].concat(pu.skills.filter(id => !SKILLS[id].passive));
          let h = ids.map(id => {
            const s = b.skillOf(pu, id);
            const cd = pu.cd[id] || 0;
            const why = pu.acted ? '已行動' : cd > 0 ? '冷卻 ' + cd : pu.mp < (s.mp || 0) ? '魔力不足' : !b.targets(pu, id).length ? '沒有目標' : '';
            return '<button class="hx-act' + (this.skill === id ? ' hx-sel' : '') + '" data-act-id="' + id + '" title="' + esc(s.desc || '一般攻擊') + '"' + (why && why !== '沒有目標' ? ' disabled' : '') + '><span>' + s.name + (s.el ? '（' + ELEMS[s.el] + '）' : '') + '</span><small>' + (why || (s.mp ? '魔力 ' + s.mp : '') + (s.cd ? '　冷卻 ' + s.cd : '')) + '</small></button>';
          }).join('');
          h += '<button class="hx-act" data-act-id="defend"' + (pu.acted ? ' disabled' : '') + '><span>防禦</span><small>受到傷害減少三成</small></button>';
          h += '<button class="hx-act' + (this.mode === 'face' ? ' hx-sel' : '') + '" data-act-id="end"><span>結束行動，選面向</span><small>Enter</small></button>';
          this.actsEl.innerHTML = h;
          this.actsEl.querySelectorAll('[data-act-id]').forEach(btn => btn.addEventListener('click', () => this.pickAct(btn.getAttribute('data-act-id'))));
          if (this.mode === 'face') this.tipEl.innerHTML = '選面向：點周圍六格之一決定面朝的方向，<b>背後受到的攻擊最痛</b>。點自己保持目前方向。';
          else if (this.mode === 'target') this.tipEl.innerHTML = '選目標：紅框是可以選的目標，滑鼠指上去會顯示命中、傷害與暴擊。右鍵或 Esc 取消。';
        } else this.actsEl.innerHTML = '<p class="hx-note" style="margin:0">' + (this.stage === 'battle' ? '等待中……' : '') + '</p>';
      }
      const tl = b.timeline(12);
      this.timeEl.innerHTML = '<span>第 ' + b.round + ' 回合</span>' + tl.map((x, i) => '<div class="hx-chip ' + (x.side === 'ally' ? 'hx-ally' : 'hx-foe') + (i === 0 && this.stage === 'battle' && x === this.turnU ? ' hx-now' : '') + '" style="background:' + x.color + '" title="' + esc(x.name) + '">' + (x.short || x.name[0]) + '</div>').join('');
      this.renderLog();
      this.renderForecast();
    }
    renderLog() {
      const b = this.battle;
      if (!b) return;
      if (this._logN === b.log.length && this._logB === b) return;
      this._logN = b.log.length; this._logB = b;
      this.logEl.innerHTML = b.log.slice(-60).map(l => '<div style="color:' + l.col + '">' + esc(l.text) + '</div>').join('');
      this.logEl.scrollTop = this.logEl.scrollHeight;
    }
    renderHover() {
      const b = this.battle;
      if (!b || !this.hover) return;
      const u = b.units.find(x => (x.alive || x.down) && x.c === this.hover.c && x.r === this.hover.r);
      const key = u ? u.id + ':' + u.hp + ':' + JSON.stringify(u.st) : 't' + this.hover.c + ',' + this.hover.r;
      if (key !== this._hovKey) {
        this._hovKey = key;
        if (u) this.hoverEl.innerHTML = this.unitCard(u);
        else { const t = TERRAIN[b.tAt(this.hover.c, this.hover.r)]; this.hoverEl.innerHTML = '<h6>' + t.name + '</h6><p class="hx-note" style="margin:0">' + (t.desc || (t.block ? '無法通行' + (t.los ? '，也會擋住弓箭與法術' : '') : '一般地形')) + '</p>'; }
      }
      this.renderForecast();
    }
    renderForecast() {
      const b = this.battle, u = this.playerUnit();
      if (!u || this.mode !== 'target' || !this.hover) { if (this.fcEl.innerHTML) this.fcEl.innerHTML = ''; return; }
      const h = this.hover;
      const ok = b.targets(u, this.skill).some(t => t.c === h.c && t.r === h.r);
      const key = this.skill + h.c + ',' + h.r + ok;
      if (key === this._fcKey) return;
      this._fcKey = key;
      if (!ok) { this.fcEl.innerHTML = '<div class="hx-fc">這格不能當目標。</div>'; return; }
      const s = b.skillOf(u, this.skill);
      const aff = b.affected(u, this.skill, h.c, h.r);
      if (!aff.length) { this.fcEl.innerHTML = '<div class="hx-fc">範圍內沒有可以影響的單位。</div>'; return; }
      this.fcEl.innerHTML = '<div class="hx-fc">' + aff.map(o => {
        if (s.kind === 'heal') return '<div>' + esc(o.name) + '：恢復 <b>' + b.forecast(u, this.skill, o).amt + '</b></div>';
        if (!s.kind) return '<div>' + esc(o.name) + '：' + (s.desc || '') + '</div>';
        const f = b.forecast(u, this.skill, o);
        const tags = [FACE_MOD[f.rel].name];
        if (f.weak) tags.push('弱點');
        if (f.immune) tags.push('免疫');
        if (f.el) tags.push(ELEMS[f.el] + '屬性');
        return '<div>' + esc(o.name) + '：命中 <b>' + f.hit + '%</b>，傷害 <b>' + f.dmg + (f.times > 1 ? ' × ' + f.times : '') + '</b>，暴擊 <b>' + f.crit + '%</b>　<em>' + tags.join('、') + '</em></div>';
      }).join('') + '</div>';
    }

    /* ══ 尺寸與迴圈 ══ */
    fit() {
      const W = this.playing && this.battle ? this.battle.w : this.map.w, H = this.playing && this.battle ? this.battle.h : this.map.h;
      const availW = Math.max(300, this.stageEl.clientWidth - 6);
      const availH = Math.max(300, window.innerHeight - (this.playing ? (document.fullscreenElement ? 150 : 215) : 170));
      const s = clamp(Math.floor(Math.min(availW / (SQ3 * (W + 0.5) + 0.3), availH / (1.5 * H + 0.6))), 10, this.hexMax);
      this.hs = s;
      this.ox = s * SQ3 / 2 + 3; this.oy = s + 3;
      const cw = Math.ceil(SQ3 * s * (W + 0.5) + 6), ch = Math.ceil(s * (1.5 * (H - 1) + 2) + 6);
      const dpr = window.devicePixelRatio || 1;
      this.canvas.style.width = cw + 'px'; this.canvas.style.height = ch + 'px';
      this.canvas.width = Math.round(cw * dpr); this.canvas.height = Math.round(ch * dpr);
      this.dpr = dpr; this.cw = cw; this.ch = ch;
      this.timeEl.style.maxWidth = cw + 'px';
    }
    loop() {
      let last = performance.now(), uiT = 0;
      const step = (now) => {
        if (!this._ready) return;
        const dt = Math.min(0.05, (now - last) / 1000);
        last = now;
        if (this.battle) {
          for (let i = this.battle.fx.length - 1; i >= 0; i--) { const f = this.battle.fx[i]; f.t += dt; if (f.t >= f.life) this.battle.fx.splice(i, 1); }
          uiT += dt;
          if (uiT > 0.25) { uiT = 0; this.renderLog(); }
          const busy = this.busy();
          if (this._wasBusy && !busy) this.renderPanels();
          this._wasBusy = busy;
          if (!busy && this.stage === 'battle' && this.battle && this.battle.result) this.showEnd();
        }
        this.draw(now / 1000);
        this._raf = requestAnimationFrame(step);
      };
      this.fit();
      this._raf = requestAnimationFrame(step);
    }

    /* ══ 繪製 ══ */
    cxy(c, r) { const s = this.hs; return [this.ox + s * SQ3 * (c + 0.5 * (r & 1)), this.oy + s * 1.5 * r]; }
    hexPath(ctx, x, y, s) {
      ctx.beginPath();
      for (let i = 0; i < 6; i++) { const a = Math.PI / 180 * (60 * i - 30); const px = x + s * Math.cos(a), py = y + s * Math.sin(a); if (i) ctx.lineTo(px, py); else ctx.moveTo(px, py); }
      ctx.closePath();
    }
    drawTerr(ctx, ch, x, y, s, t) {
      this.hexPath(ctx, x, y, s - 1);
      ctx.fillStyle = ch === '#' ? COL.alt : ch === 'w' ? COL.bg : COL.deep;
      ctx.fill();
      if (ch === '#') { this.hexPath(ctx, x, y, s * 0.6); ctx.fillStyle = COL.calm; ctx.fill(); this.hexPath(ctx, x, y, s * 0.36); ctx.fillStyle = COL.alt; ctx.fill(); }
      else if (ch === 'w') {
        ctx.strokeStyle = COL.brave; ctx.lineWidth = 2;
        for (const dy of [-s * 0.25, s * 0.2]) { ctx.beginPath(); ctx.moveTo(x - s * 0.5, y + dy); ctx.quadraticCurveTo(x - s * 0.25, y + dy - s * 0.15, x, y + dy); ctx.quadraticCurveTo(x + s * 0.25, y + dy + s * 0.15, x + s * 0.5, y + dy); ctx.stroke(); }
      } else if ('LIPHD'.indexOf(ch) >= 0) {
        this.hexPath(ctx, x, y, s * 0.78); ctx.fillStyle = TERRAIN[ch].col; ctx.fill();
        ctx.fillStyle = COL.bg;
        if (ch === 'L') { for (let i = 0; i < 3; i++) { const a = t * 1.5 + i * 2.1; ctx.beginPath(); ctx.arc(x + Math.cos(a) * s * 0.35, y + Math.sin(a) * s * 0.35, s * 0.08, 0, Math.PI * 2); ctx.fillStyle = COL.yellow; ctx.fill(); } }
        else if (ch === 'I') { ctx.strokeStyle = COL.vanilla; ctx.lineWidth = 2; ctx.beginPath(); ctx.moveTo(x - s * 0.3, y + s * 0.15); ctx.lineTo(x, y - s * 0.15); ctx.moveTo(x, y + s * 0.3); ctx.lineTo(x + s * 0.3, y); ctx.stroke(); }
        else if (ch === 'P') { for (const [dx, dy] of [[-0.25, -0.1], [0.2, 0.15], [0.05, -0.3]]) { ctx.beginPath(); ctx.arc(x + dx * s, y + dy * s, s * 0.09, 0, Math.PI * 2); ctx.fill(); } }
        else if (ch === 'H') { ctx.fillRect(x - s * 0.07, y - s * 0.35, s * 0.14, s * 0.7); ctx.fillRect(x - s * 0.3, y - s * 0.12, s * 0.6, s * 0.14); }
        else if (ch === 'D') { ctx.beginPath(); ctx.arc(x, y, s * 0.3, 0.6, Math.PI * 2 - 0.6); ctx.fill(); }
      } else if (ch === 'A') { this.hexPath(ctx, x, y, s * 0.82); ctx.strokeStyle = COL.green; ctx.lineWidth = 2; ctx.stroke(); }
      else if (ch === 'G') {
        ctx.fillStyle = COL.energetic; ctx.beginPath();
        for (let i = 0; i < 10; i++) { const a = -Math.PI / 2 + i * Math.PI / 5, rr = i % 2 ? s * 0.18 : s * 0.42; if (i) ctx.lineTo(x + Math.cos(a) * rr, y + Math.sin(a) * rr); else ctx.moveTo(x + Math.cos(a) * rr, y + Math.sin(a) * rr); }
        ctx.closePath(); ctx.fill();
      }
      this.hexPath(ctx, x, y, s - 1); ctx.strokeStyle = COL.line; ctx.lineWidth = 1; ctx.stroke();
    }
    drawUnit(ctx, o, x, y, s, t) {
      const R = s * (o.boss ? 0.72 : 0.6);
      const col = o.down ? COL.dim : o.color;
      ctx.fillStyle = col;
      ctx.beginPath();
      const sh = o.side === 'ally' ? 'circle' : (o.shape || 'circle');
      if (sh === 'tri') { ctx.moveTo(x, y - R); ctx.lineTo(x + R * 0.95, y + R * 0.75); ctx.lineTo(x - R * 0.95, y + R * 0.75); }
      else if (sh === 'square') ctx.rect(x - R * 0.82, y - R * 0.82, R * 1.64, R * 1.64);
      else if (sh === 'diamond') { ctx.moveTo(x, y - R); ctx.lineTo(x + R, y); ctx.lineTo(x, y + R); ctx.lineTo(x - R, y); }
      else if (sh === 'hex') { for (let i = 0; i < 6; i++) { const a = i * Math.PI / 3; if (i) ctx.lineTo(x + Math.cos(a) * R, y + Math.sin(a) * R); else ctx.moveTo(x + R, y); } }
      else ctx.arc(x, y, R, 0, Math.PI * 2);
      ctx.closePath(); ctx.fill();
      ctx.strokeStyle = o.side === 'ally' ? COL.key : COL.red; ctx.lineWidth = Math.max(2, s * 0.09); ctx.stroke();
      /* 面向 */
      const fa = -o.face * Math.PI / 3;
      ctx.fillStyle = COL.vanilla;
      ctx.beginPath();
      ctx.moveTo(x + Math.cos(fa) * (R + s * 0.28), y + Math.sin(fa) * (R + s * 0.28));
      ctx.lineTo(x + Math.cos(fa + 0.45) * (R + 1), y + Math.sin(fa + 0.45) * (R + 1));
      ctx.lineTo(x + Math.cos(fa - 0.45) * (R + 1), y + Math.sin(fa - 0.45) * (R + 1));
      ctx.closePath(); ctx.fill();
      ctx.fillStyle = COL.bg; ctx.font = FONT(Math.round(s * 0.56)); ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
      ctx.fillText(o.down ? '瀕' : (o.short || o.name[0]), x, y + 1);
      if (o.boss) { ctx.fillStyle = COL.yellow; for (const dx of [-0.3, 0, 0.3]) { ctx.beginPath(); ctx.moveTo(x + dx * s - s * 0.1, y - R - 2); ctx.lineTo(x + dx * s, y - R - s * 0.28); ctx.lineTo(x + dx * s + s * 0.1, y - R - 2); ctx.closePath(); ctx.fill(); } }
      if (o.hp !== undefined && o.base) {
        const bw = s * 1.2;
        ctx.fillStyle = COL.bg; ctx.fillRect(x - bw / 2, y + R + 3, bw, 5);
        ctx.fillStyle = o.side === 'ally' ? COL.green : COL.red; ctx.fillRect(x - bw / 2, y + R + 3, bw * Math.max(0, o.hp / o.base.hp), 5);
        const ks = Object.keys(o.st || {}).filter(k => STATUS[k]);
        ks.slice(0, 5).forEach((k, i) => { ctx.fillStyle = STATUS[k].col; ctx.fillRect(x - bw / 2 + i * 7, y - R - 8, 5, 5); });
      }
      void t;
    }
    draw(t) {
      const ctx = this.ctx, s = this.hs;
      if (!ctx || !s) return;
      ctx.setTransform(this.dpr, 0, 0, this.dpr, 0, 0);
      ctx.fillStyle = COL.bg; ctx.fillRect(0, 0, this.cw, this.ch);
      const b = this.playing ? this.battle : null;
      const M = this.map;
      const W = b ? b.w : M.w, H = b ? b.h : M.h;
      for (let r = 0; r < H; r++) for (let c = 0; c < W; c++) {
        const [x, y] = this.cxy(c, r);
        this.drawTerr(ctx, b ? b.tAt(c, r) : M.rows[r][c], x, y, s, t);
      }
      if (!b) {
        for (const f of M.foes) { const d = this.edef(f.id); if (!d) continue; const [x, y] = this.cxy(f.c, f.r); this.drawUnit(ctx, { side: 'enemy', name: d.name, color: d.color, shape: d.shape, boss: d.boss, face: f.f }, x, y, s, t); }
        if (this.hover) { const [x, y] = this.cxy(this.hover.c, this.hover.r); this.hexPath(ctx, x, y, s - 2); ctx.strokeStyle = COL.yellow; ctx.lineWidth = 2; ctx.stroke(); }
        return;
      }
      if (this.playing && !b) return;
      /* 部署 */
      if (this.stage === 'deploy') {
        for (const [c, r] of this.deployCells()) { const [x, y] = this.cxy(c, r); this.hexPath(ctx, x, y, s * 0.86); ctx.strokeStyle = COL.green; ctx.lineWidth = 3; ctx.stroke(); }
        if (this.deploySel) { const [x, y] = this.cxy(this.deploySel.c, this.deploySel.r); this.hexPath(ctx, x, y, s - 2); ctx.strokeStyle = COL.yellow; ctx.lineWidth = 3; ctx.stroke(); }
      }
      /* 玩家回合提示 */
      const pu = this.playerUnit();
      if (pu) {
        if (this.mode === 'move' && !pu.moved) {
          const mv = b.moves(pu);
          for (const v of mv.values()) {
            if (v.noStop || (v.c === pu.c && v.r === pu.r)) continue;
            const [x, y] = this.cxy(v.c, v.r);
            this.hexPath(ctx, x, y, s * 0.84); ctx.strokeStyle = COL.brave; ctx.lineWidth = 3; ctx.stroke();
          }
          if (this.hover) {
            const k = b.idx(this.hover.c, this.hover.r), d = mv.get(k);
            if (d && !d.noStop) {
              const path = b.pathTo(mv, k);
              ctx.strokeStyle = COL.vanilla; ctx.lineWidth = 3; ctx.setLineDash([6, 5]);
              ctx.beginPath(); path.forEach(([c, r], i) => { const [x, y] = this.cxy(c, r); if (i) ctx.lineTo(x, y); else ctx.moveTo(x, y); }); ctx.stroke(); ctx.setLineDash([]);
            }
          }
        }
        if (this.mode === 'target' && this.skill) {
          const tg = b.targets(pu, this.skill);
          for (const x0 of tg) { const [x, y] = this.cxy(x0.c, x0.r); this.hexPath(ctx, x, y, s * 0.86); ctx.strokeStyle = x0.unit && b.opp(x0.unit, pu) ? COL.red : COL.salmon; ctx.lineWidth = 3; ctx.stroke(); }
          if (this.hover && tg.some(x0 => x0.c === this.hover.c && x0.r === this.hover.r)) {
            const sk = b.skillOf(pu, this.skill);
            let cells = [[this.hover.c, this.hover.r]];
            if (sk.area === 'ring') { cells = []; for (let r = 0; r < b.h; r++) for (let c = 0; c < b.w; c++) if (hexDist([c, r], [this.hover.c, this.hover.r]) <= 1) cells.push([c, r]); }
            else if (sk.area === 'around') { cells = []; for (let r = 0; r < b.h; r++) for (let c = 0; c < b.w; c++) if (hexDist([c, r], [pu.c, pu.r]) <= sk.radius) cells.push([c, r]); }
            else if (sk.target === 'line') cells = b.affected(pu, this.skill, this.hover.c, this.hover.r).map(o => [o.c, o.r]);
            else if (sk.area === 'chain') cells = b.affected(pu, this.skill, this.hover.c, this.hover.r).map(o => [o.c, o.r]);
            for (const [c, r] of cells) { const [x, y] = this.cxy(c, r); this.hexPath(ctx, x, y, s * 0.5); ctx.fillStyle = COL.yellow; ctx.fill(); }
          }
        }
        if (this.mode === 'face') {
          for (let d = 0; d < 6; d++) {
            const [c, r] = neighbor(pu.c, pu.r, d);
            if (!b.inb(c, r)) continue;
            const [x, y] = this.cxy(c, r);
            const a = -d * Math.PI / 3;
            ctx.fillStyle = d === pu.face ? COL.yellow : COL.key;
            ctx.beginPath();
            ctx.moveTo(x + Math.cos(a) * s * 0.4, y + Math.sin(a) * s * 0.4);
            ctx.lineTo(x + Math.cos(a + 2.3) * s * 0.35, y + Math.sin(a + 2.3) * s * 0.35);
            ctx.lineTo(x + Math.cos(a - 2.3) * s * 0.35, y + Math.sin(a - 2.3) * s * 0.35);
            ctx.closePath(); ctx.fill();
          }
        }
      }
      /* 單位 */
      const now = t;
      const list = b.units.filter(u => u.alive || u.down).sort((a, c) => a.r - c.r);
      for (const u of list) {
        let [x, y] = this.cxy(u.c, u.r);
        if (u.path && u.path.length > 1) {
          if (u.animStart === undefined) u.animStart = now;
          const dur = 0.11 * (u.path.length - 1);
          const k = (now - u.animStart) / dur;
          if (k >= 1) { u.path = null; u.animStart = undefined; }
          else {
            const seg = k * (u.path.length - 1), i = Math.floor(seg), f = seg - i;
            const [x1, y1] = this.cxy(u.path[i][0], u.path[i][1]), [x2, y2] = this.cxy(u.path[i + 1][0], u.path[i + 1][1]);
            x = x1 + (x2 - x1) * f; y = y1 + (y2 - y1) * f;
          }
        } else if (u.path) u.path = null;
        if (u === this.turnU && this.stage === 'battle') { this.hexPath(ctx, x, y, s - 2); ctx.strokeStyle = COL.yellow; ctx.lineWidth = 2 + Math.sin(t * 6); ctx.stroke(); }
        this.drawUnit(ctx, u, x, y, s, t);
      }
      /* 特效 */
      for (const f of b.fx) {
        const [x, y] = this.cxy(f.c, f.r), k = f.t / f.life;
        if (f.kind === 'num') {
          ctx.font = FONT(Math.round(s * 0.5)); ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
          const yy = y - s * 0.7 - k * s * 0.8;
          ctx.fillStyle = COL.bg; ctx.fillText(f.text, x + 1, yy + 1);
          ctx.fillStyle = f.col; ctx.fillText(f.text, x, yy);
        } else if (f.kind === 'cast') {
          ctx.strokeStyle = f.col; ctx.lineWidth = 3;
          ctx.beginPath(); ctx.arc(x, y, s * (0.3 + k * (f.area ? 1.8 : 0.9)), 0, Math.PI * 2); ctx.stroke();
        } else if (f.kind === 'die') {
          ctx.strokeStyle = f.col; ctx.lineWidth = 3;
          ctx.beginPath(); ctx.arc(x, y, s * (0.5 + k * 0.6), 0, Math.PI * 2); ctx.stroke();
        }
      }
      if (this.hover) { const [x, y] = this.cxy(this.hover.c, this.hover.r); this.hexPath(ctx, x, y, s - 3); ctx.strokeStyle = COL.vanilla; ctx.lineWidth = 1; ctx.stroke(); }
      if (pu && (this._panelTick || 0) < t) { this._panelTick = t + 0.3; this.renderForecast(); }
    }
  }

  HexTactics.Battle = Battle;
  HexTactics.data = { DEFAULT_MAPS, DEFAULT_ENEMIES, DEFAULT_ITEMS, normMap, normEnemy, normItem, defaultParty, SKILLS, CLASSES };
  customElements.define('hex-tactics', HexTactics);
  global.HexTactics = HexTactics;
})(window);
