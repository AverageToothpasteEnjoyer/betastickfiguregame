// The map. It is built entirely from a small settings object and is
// deterministic (no Math.random), so sharing those settings in multiplayer
// gives every player the exact same map.
const World = (() => {
  const { TYPES, DISTRICTS } = Scenery;

  // Everything the map editor offers. The menu builds its buttons from this.
  const OPTIONS = {
    area: {
      label: 'Area',
      choices: { mixed: 'Mixed', frostbite: 'Frostbite', harbor: 'Port Stick', story: 'Kravix Valley', ...Object.fromEntries(Object.entries(DISTRICTS).map(([k, d]) => [k, d.label])) },
    },
    size:    { label: 'Size',    choices: { small: 'Small', medium: 'Medium', large: 'Large' } },
    terrain: { label: 'Terrain', choices: { flat: 'Flat', hills: 'Hills', mountains: 'Mountains' } },
    theme:   { label: 'Theme',   choices: { paper: 'Paper', day: 'Day', sunset: 'Sunset', night: 'Night', frost: 'Frost', haze: 'Haze' } },
    density: { label: 'Density', choices: { low: 'Low', medium: 'Medium', high: 'High' } },
  };
  const DEFAULTS = { area: 'mixed', size: 'medium', terrain: 'hills', theme: 'day', density: 'medium', seed: 1 };

  const ROUGHNESS = { flat: 0, hills: 1, mountains: 2.6 };
  const GAP_SCALE = { low: 2.5, medium: 1, high: 0.3 };

  // tint = [color, amount] washed over every scenery color. Paper ignores color.
  const THEMES = {
    paper:  { sky: '#ffffff', ground: '#dddddd', line: '#222222', edge: '#999999', paper: true },
    day:    { sky: '#bfe3f7', line: '#1c1c22', edge: '#4a4a55' },
    sunset: { sky: '#ffc590', line: '#2b1a1a', edge: '#5a3a35', tint: ['#c4553a', 0.3] },
    night:  { sky: '#141a2e', line: '#f0f3ff', edge: '#8089ad', tint: ['#141a2e', 0.65], lit: true },
    frost:  { sky: '#d8e8f5', line: '#1c2733', edge: '#4a5a6c' },
    haze:   { sky: '#c3cdd7', line: '#1c2128', edge: '#4b535c' },
  };

  // Whole worlds with their own areas and rules. (Everything else is "mixed" or one area.)
  //   grip: how slippery the ground is (1 = normal)   crowd / traffic: how busy it is
  const WORLDS = {
    frostbite: {
      types: ['village', 'snowforest', 'slopes', 'airport', 'prison'], spawn: 'village',
      grip: 0.4, weather: 'snow', crowd: 0.55, traffic: 0.6,
      ground: { airport: '#dfe7ee', prison: '#cfd6dc' },
    },
    harbor: {
      types: ['downtown', 'docks', 'factory', 'airport', 'prison'], spawn: 'downtown',
      grip: 1, weather: null, crowd: 1.35, traffic: 1.8,
      ground: { airport: '#a3adb7', prison: '#9aa3ab' },
    },
    // Story Mode's valley: one fixed map, laid out district by district (see STORY below).
    story: {
      types: ['oldtown', 'prison'], spawn: 'oldtown',
      grip: 1, weather: null, crowd: 1, traffic: 1,
      ground: { airport: '#a9b3a0', prison: '#a3a3a8' },
    },
  };

  // The valley of Kravix, west to east. District 0 holds Nana's house (x = 0) and June's Diner.
  // Beyond the two ends there is only more beach and more mountain, behind a barrier.
  const STORY = {
    layout: {
      [-9]: { type: 'gullpoint', len: 2400 }, [-8]: { type: 'kdocks', len: 2400 }, [-7]: { type: 'works', len: 2000 },
      [-6]: { type: 'vanestrip', len: 2600 }, [-5]: { type: 'midtown', len: 2400 }, [-4]: { type: 'maplerow', len: 2000 },
      [-3]: { type: 'harborpark', len: 2000 }, [-2]: { type: 'oldtown' }, [-1]: { type: 'oldtown' }, 0: { type: 'oldtown' }, 1: { type: 'oldtown' },
      2: { type: 'kfields', len: 8200 }, 3: { type: 'harmon', len: 2400 }, 4: { type: 'pinewood', len: 2600 }, 5: { type: 'prison', len: 2800 },
      6: { type: 'sundown', len: 2400 }, 7: { type: 'canyon', len: 2000 }, 8: { type: 'frostpines', len: 2800 }, 9: { type: 'frostpeak', len: 2400 },
      10: { type: 'summit', len: 2000 },
    },
    leftFill: { type: 'gullpoint', len: 2400 }, rightFill: { type: 'summit', len: 2000 },
    landmarks: [
      { id: 'edgeWest', type: 'edgepier', x: -20640 },
      { id: 'lighthouse', type: 'lighthouse', x: -20330 },
      { id: 'warehouse13', type: 'warehouse13', x: -17300 },
      { id: 'chopshop', type: 'chopshop', x: -15000 },
      { id: 'vanetower', type: 'vanetower', x: -12800 },
      { id: 'newsoffice', type: 'newsoffice', x: -11950 },
      { id: 'bank', type: 'bank', x: -10950 },
      { id: 'policehq', type: 'policehq', x: -10380 },
      { id: 'hospital', type: 'hospital', x: -9760 },
      { id: 'townhall', type: 'townhall', x: -9230 },
      { id: 'school', type: 'school', x: -8560 },
      { id: 'pipshouse', type: 'house', x: -8000, w: 150, h: 110 },
      { id: 'cemetery', type: 'cemetery', x: -7380 },
      { id: 'ferriswheel', type: 'ferriswheel', x: -6500 },
      { id: 'fountain', type: 'fountain', x: -6010 },
      { id: 'memorial', type: 'memorial', x: -5820 },
      { id: 'bandstand', type: 'bandstand', x: -5420 },
      { id: 'busstop', type: 'busstop', x: -2700 },
      { id: 'diner', type: 'diner', x: 380 },
      { id: 'vanehangar', type: 'hangar', x: 7600, w: 300, h: 140 },
      { id: 'salhangar', type: 'salhangar', x: 11640 },
      { id: 'fuelpump', type: 'fuelpump', x: 11850 },
      { id: 'stripsign', type: 'stripsign', x: 11960 },
      { id: 'cone1', type: 'cone', x: 12350 }, { id: 'cone2', type: 'cone', x: 12750 }, { id: 'cone3', type: 'cone', x: 13100 },
      { id: 'harmonbarn', type: 'barn', x: 13560, w: 190, h: 110 },
      { id: 'windsock', type: 'windsock', x: 13300 },
      { id: 'treehouse', type: 'treehouse', x: 14700 },
      { id: 'sugarshack', type: 'cabin', x: 15720, w: 150, h: 96 },
      { id: 'radiotower', type: 'radiotower', x: 19900 },
      { id: 'drivein', type: 'drivein', x: 20700 },
      { id: 'salcabin', type: 'cabin', x: 25200, w: 160, h: 100 },
      { id: 'lodge', type: 'lodge', x: 27400 },
      { id: 'observatory', type: 'observatory', x: 30060 },
      { id: 'edgeEast', type: 'roadblock', x: 30420 },
    ],
    // Nothing is scattered here: Sal's grass airstrip, and the open desert where a plane comes down.
    clear: [[11150, 13250], [21900, 22900]],
    edges: [-20760, 30500],
  };
  const storyRamp = x => {
    // The mountains at the east end climb in two steps, with Frost Peak village level between them.
    const up = (a, b, rise) => (x <= a ? 0 : x >= b ? rise : rise * smooth((x - a) / (b - a)));
    return -(up(23400, 26200, 300) + up(28600, 30600, 300));
  };
  const CLASSIC = Object.keys(DISTRICTS).filter(k => !DISTRICTS[k].world);
  const BASE_Y = 500;
  const AIRPORT_LENGTH = 8200;   // room for every plane model, plus runway
  const PRISON_LENGTH = 2800;    // room for the compound and its surroundings
  const FENCE_INSET = 300;       // airport fences sit this far inside the district
  const smooth = t => t * t * (3 - 2 * t);

  // Cheap repeatable "random" number in [0, 1).
  const hash = n => {
    const s = Math.sin(n * 127.1 + 311.7) * 43758.5453;
    return s - Math.floor(s);
  };

  // The map has no edges. Districts are made as you get to them, going out either
  // way from where you start, and each one is always the same for a given seed.
  // x = 0 is your house. District 0 is the one you start in; positive numbers go
  // right, negative go left. Only the places you have been near are ever built.
  const LENGTH = 2000;           // an ordinary district
  const PRISON_AT = -4;          // the one prison, four districts to the left
  const PRISON_ODDS = 0.2;       // chance that any other district is a prison too, so there is always one to be taken to
  const AIRPORT_ODDS = 0.12;     // chance that a district is an airport (the first is always next door)

  let settings, theme, fences = [], prisonZone = null, houseX = 0, spawnX = 0;
  let right = [], left = [];     // districts: right[0] is the home district, then left[0] is number -1...
  let pool = [], others = [], homeType = 'city', canAirport = false, hasPrison = true;
  let phaseA = 0, phaseB = 0;    // where the hills start
  let shops = [];
  let storyMap = false;     // the Story Mode valley, laid out by hand
  let landmarks = [];       // its hand-placed buildings: { id, type, x, w, h }
  let weatherOverride = null;   // Story: 'rain', 'snow', or null for whatever the place has
  let viewX = 0;            // the middle of the screen, last time the ground was drawn
  let scorches = [];        // burn marks left by crashes
  let charred = false;      // set while drawing something damaged
  let restoreFences = () => {};

  // Replace anything missing or unrecognised with the default.
  function clean(input = {}) {
    const result = {};
    for (const key in OPTIONS) {
      result[key] = Object.hasOwn(OPTIONS[key].choices, input[key]) ? input[key] : DEFAULTS[key];
    }
    result.seed = Number.isInteger(input.seed) ? input.seed : DEFAULTS.seed;
    return result;
  }

  // District number i, next to prev (the one closer to the start).
  function make(i, prev, dir) {
    if (storyMap) {
      const entry = STORY.layout[i] || (i < 0 ? STORY.leftFill : STORY.rightFill);
      const size = entry.len || LENGTH;
      if (i === 0) return { i, type: entry.type, from: -size / 2, to: size / 2 };
      return dir > 0 ? { i, type: entry.type, from: prev.to, to: prev.to + size } : { i, type: entry.type, from: prev.from - size, to: prev.from };
    }
    let type;
    if (i === 0) type = homeType;
    else if (i === PRISON_AT && hasPrison) type = 'prison';
    else if (i === 1 && canAirport) type = 'airport';
    else if (canAirport && prev.type !== 'airport' && (i > 0 || i < PRISON_AT) && hash(settings.seed * 31 + i * 17.3) < AIRPORT_ODDS) type = 'airport';
    else if (hasPrison && (i > 1 || i < -1) && prev.type !== 'prison' && prev.type !== 'airport' && hash(settings.seed * 47 + i * 23.7) < PRISON_ODDS) type = 'prison';
    else {
      let pick = Math.floor(hash(settings.seed * 13 + i * 7.7) * others.length);
      if (others[pick] === prev.type && others.length > 1) pick = (pick + 1) % others.length;
      type = others[pick];
    }
    const len = type === 'airport' ? AIRPORT_LENGTH : type === 'prison' ? PRISON_LENGTH : LENGTH;
    if (i === 0) return { i, type, from: -len / 2, to: len / 2 };
    return dir > 0 ? { i, type, from: prev.to, to: prev.to + len } : { i, type, from: prev.from - len, to: prev.from };
  }

  function extend(dir) {
    if (dir > 0) {
      const prev = right[right.length - 1];
      right.push(make(prev.i + 1, prev, 1));
    } else {
      const prev = left.length ? left[left.length - 1] : right[0];
      left.push(make(prev.i - 1, prev, -1));
    }
  }

  // Nothing is ever built beyond this, whatever a stray number says.
  const LIMIT = 5e6;
  const clampX = x => (x > LIMIT ? LIMIT : x < -LIMIT ? -LIMIT : x || 0);

  // Build outwards until x is covered.
  function ensure(x) {
    x = clampX(x);
    while (x >= right[right.length - 1].to) extend(1);
    while (x < (left.length ? left[left.length - 1] : right[0]).from) extend(-1);
  }

  function at(i) {
    if (i >= 0) { while (right.length <= i) extend(1); return right[i]; }
    while (left.length < -i) extend(-1);
    return left[-i - 1];
  }

  function districtAt(x) {
    x = clampX(x);
    ensure(x);
    const list = x >= right[0].from ? right : left;
    let lo = 0, hi = list.length - 1;
    if (list === right) {
      while (lo < hi) { const m = (lo + hi + 1) >> 1; if (list[m].from <= x) lo = m; else hi = m - 1; }
    } else {
      while (lo < hi) { const m = (lo + hi) >> 1; if (list[m].from <= x) hi = m; else lo = m + 1; }
    }
    return list[lo];
  }

  // Every district touching x0..x1, left to right.
  function districtsIn(x0, x1) {
    x0 = clampX(x0);
    x1 = Math.max(x0, clampX(x1));
    let d = districtAt(x0);
    const out = [d];
    while (d.to <= x1) out.push(d = at(d.i + 1));
    return out;
  }

  // The scenery of one district, made the first time it is needed.
  function itemsOf(d) {
    if (d.items) return d.items;
    d.items = [];
    const rules = DISTRICTS[d.type];
    let n = settings.seed * 7 + (d.i + 600) * 1013;
    const between = ([min, max]) => min + hash(n++) * (max - min);
    let x = d.from + 40;
    while (rules.items.length) {
      const type = pick(rules.items, hash(n++));
      const w = between(TYPES[type].w), h = between(TYPES[type].h);
      if (x + w > d.to - 20) break;
      const item = { type, x: x + w / 2, w, h, r: hash(n++) };
      x += w + rules.gap * GAP_SCALE[settings.density] * (0.4 + hash(n++) * 1.2);
      if (type === 'shop' && Math.abs(item.x - houseX) < 2500) continue;   // near your house there is just the one shop
      // Story: the landmarks and the open spaces stay clear too.
      if (storyMap && (landmarks.some(l => Math.abs(l.x - item.x) < item.w / 2 + l.w / 2 + 40) || STORY.clear.some(([a, b]) => item.x + item.w / 2 > a && item.x - item.w / 2 < b))) continue;
      // Keep clear of your house and the shops.
      if (Math.abs(item.x - houseX) > item.w / 2 + 175 && shops.every(s => Math.abs(s.x - item.x) > item.w / 2 + s.w / 2 + 40)) d.items.push(item);
    }
    for (const shop of shops) {
      if (shop.x >= d.from && shop.x < d.to) d.items.push({ type: shop.type, x: shop.x, w: shop.w, h: TYPES[shop.type].h[0], r: 0.5 });
    }
    for (const l of landmarks) {
      if (l.x >= d.from && l.x < d.to) d.items.push({ type: l.type, x: l.x, w: l.w, h: l.h, r: 0.5, landmark: l.id });
    }
    return d.items;
  }

  function pick(weighted, r) {
    let left = r * weighted.reduce((sum, [, weight]) => sum + weight, 0);
    for (const [name, weight] of weighted) {
      left -= weight;
      if (left < 0) return name;
    }
    return weighted[0][0];
  }

  function configure(input) {
    settings = clean(input);
    theme = THEMES[settings.theme];
    const world = WORLDS[settings.area];
    storyMap = settings.area === 'story';
    weatherOverride = null;
    landmarks = storyMap ? STORY.landmarks.map(l => ({ ...l, w: l.w || TYPES[l.type].w[0], h: l.h || TYPES[l.type].h[0] })) : [];
    pool = world ? world.types : settings.area === 'mixed' ? CLASSIC : [settings.area];
    others = pool.filter(t => t !== 'airport' && t !== 'prison');
    if (!others.length) others = [settings.area];
    canAirport = pool.includes('airport') && settings.area !== 'airport';
    hasPrison = true;
    homeType = world ? world.spawn : settings.area === 'mixed' ? 'city' : settings.area;
    phaseA = hash(settings.seed) * 100;
    phaseB = hash(settings.seed + 500) * 100;
    scorches = [];
    // Airports are open: a sign at each end is all that says keep out. The story valley has two ends you cannot pass.
    fences = storyMap ? STORY.edges.map(x => ({ x, height: 9999, edge: true })) : [];
    const allFences = fences;
    restoreFences = () => { fences = allFences; };
    shops = [];
    houseX = spawnX = 0;
    right = []; left = [];
    right.push(make(0, null, 1));
    const jail = storyMap ? at(5) : hasPrison ? at(PRISON_AT) : null;
    prisonZone = jail && { from: jail.from, to: jail.to, x0: jail.from + 400 };
    placeShops();
  }

  const ENTERABLE = ['shop', 'building', 'skyscraper', 'house', 'cabin', 'lodge', 'warehouse', 'factory', 'barn', 'hangar', 'church', 'school', 'hospital', 'bank', 'hotel', 'firestation', 'cafe', 'cinema', 'townhall',
    'diner', 'lighthouse', 'vanetower', 'policehq', 'newsoffice', 'salhangar', 'observatory', 'chopshop', 'warehouse13'];   // control towers stay locked
  // The building whose door you are standing at, if any (wrecks have no inside).
  const buildingNear = x => itemsOf(districtAt(x)).find(i => ENTERABLE.includes(i.type) && !(i.keep < 1) && Math.abs(i.x - x) < 32) || null;

  // A car dealership and a shop, either side of your house.
  function placeShops() {
    shops = [];
    const airports = districtsIn(-4000, 4000).filter(d => d.type === 'airport');
    const prisons = prisonsIn(-4000, 4000);
    const roomFor = (x, w) => {
      const half = w / 2;
      if (Math.abs(houseX - x) < 130 + half + 50) return false;
      if (airports.some(d => x > d.from - half && x < d.to + half)) return false;
      if (prisons.some(p => Math.abs(p.x0 + 950 - x) < 950 + 150 + half)) return false;
      if (landmarks.some(l => Math.abs(l.x - x) < (l.w + w) / 2 + 60)) return false;
      return shops.every(s => Math.abs(s.x - x) > (s.w + w) / 2 + 60);
    };
    const OUT = [1550, -1550, 1910, -1910, 2270, -2270, 2630, -2630, 2990, -2990, 3350, -3350];
    for (const type of ['dealership', 'store', 'ebikes', 'gunstore', 'burgerjoint', 'pizzeria', 'garage', 'secoffice', 'eatsdepot', 'musichall']) {
      const w = TYPES[type].w[0];
      const spot = (TYPES[type].work ? OUT : type === 'ebikes' ? [830, -830, 1190, -1190] : type === 'gunstore' ? [-1190, 1190, -830, 830, -470, 450] : [-470, 450, -830, 830, -1190, 1190]).map(offset => houseX + offset).find(x => roomFor(x, w));
      if (spot !== undefined) shops.push({ type, x: spot, w });
    }
  }

  // The map never loops, so a position is just a number and a distance is a subtraction.
  const wrap = x => x;
  const dx = (from, to) => to - from;

  // Height of the ground at x.
  function groundY(x) {
    const rough = ROUGHNESS[settings.terrain] * (storyMap ? 0.75 : 1);
    if (!rough || !(Math.abs(x) < LIMIT)) return BASE_Y;
    let hills = (Math.sin(x * 0.0021 + phaseA) * 60 + Math.sin(x * 0.0057 + phaseB) * 28) * rough;
    // The ground is level around your house (room for the shops too), with a ramp into the hills.
    const gap = Math.max(0, Math.abs(x - houseX) - 900);
    if (gap < 300) hills *= 1 - smooth(1 - gap / 300);
    // The shops and workplaces stand on level ground too, so they do not sink into a slope or hang over it.
    for (const shop of shops) {
      const dist = Math.max(0, Math.abs(x - shop.x) - shop.w / 2 - 30);
      if (dist < 300) hills *= 1 - smooth(1 - dist / 300);
    }
    // Built-up districts are level, with a smooth ramp into the hills around them.
    let d = districtAt(x - 500);
    while (true) {
      if (DISTRICTS[d.type].flat) {
        const blend = Math.min(500, (d.to - d.from) * 0.5);
        const dist = Math.max(d.from - x, x - d.to, 0);
        if (dist < blend) hills *= 1 - smooth(1 - dist / blend);
      }
      if (d.to > x + 500) break;
      d = at(d.i + 1);
    }
    // Story: the landmarks stand on level ground, like the shops (the mountain's climb levels off under them too).
    if (storyMap) {
      let ramp = storyRamp(x);
      for (const l of landmarks) {
        const dist = Math.max(0, Math.abs(x - l.x) - l.w / 2 - 30);
        if (dist >= 300) continue;
        const k = smooth(1 - dist / 300);
        hills *= 1 - k;
        ramp += (storyRamp(l.x) - ramp) * k;
      }
      return BASE_Y + hills + ramp;
    }
    return BASE_Y + hills;
  }

  // Wreck everything near an impact at (x, y). Returns how many things were hit.
  let lastHits = [];   // the buildings the latest impact hit
  // How many people are in a building when it is hit: [fewest, most].
  const INSIDE = {
    house: [1, 3], cabin: [1, 2], lodge: [2, 3], shop: [2, 4], cafe: [3, 5], cinema: [5, 8], school: [6, 9], hospital: [5, 8],
    bank: [3, 5], hotel: [4, 7], church: [4, 7], townhall: [3, 5], firestation: [2, 3], building: [3, 6], skyscraper: [5, 8],
    warehouse: [1, 3], factory: [2, 4], barn: [0, 1], hangar: [1, 3],
  };
  // Where the people inside a hit building end up, as x positions.
  function occupants(hit) {
    const [lo, hi] = INSIDE[hit.type] || [0, 1];
    const n = lo + Math.floor(Math.random() * (hi - lo + 1));
    return Array.from({ length: n }, () => hit.x + (Math.random() - 0.5) * hit.w * 0.8);
  }

  function damage(x, y, radius) {
    let count = 0;
    lastHits = [];
    for (const d of districtsIn(x - radius - 400, x + radius + 400)) {
      for (const item of itemsOf(d)) {
        const dist = Math.max(0, Math.abs(item.x - x) - item.w / 2);
        // Only if the impact was low enough to reach it.
        if (dist > radius || y < groundY(item.x) - item.h - radius * 0.5) continue;
        const keep = dist < radius * 0.4 ? 0.22 : 0.62;     // flattened or torn open
        if (keep < (item.keep ?? 1)) {
          item.keep = keep;
          count++;
          if (TYPES[item.type].solid) lastHits.push({ type: item.type, x: item.x, w: item.w, h: item.h, keep });
        }
      }
    }
    if (y > groundY(x) - radius) {
      fences = fences.filter(f => f.edge || Math.abs(x - f.x) > radius);
      scorches.push({ x, radius: radius * 0.6 });
    }
    return count;
  }

  // Put everything back, for a new game.
  function repair() {
    for (const d of [...left, ...right]) for (const item of d.items || []) delete item.keep;
    scorches = [];
    restoreFences();
  }

  // Which kind of area is at x?
  const typeAt = x => districtAt(x).type;
  // Is this x inside the airport's no trespassing signs?
  const insideAirport = x => { const d = districtAt(x); return d.type === 'airport' && x > d.from + FENCE_INSET && x < d.to - FENCE_INSET; };

  // Off limits to ordinary people: airports and the prison grounds.
  const onRunway = x => { const t = districtAt(x).type; return t === 'airport' || t === 'prison'; };

  // The airports between x0 and x1: { i, from, to } between the two signs.
  // The prisons between x0 and x1: { i, from, to, x0 }, x0 being the left edge of the compound.
  const prisonsIn = (x0, x1) => districtsIn(x0, x1).filter(d => d.type === 'prison').map(d => ({ i: d.i, from: d.from, to: d.to, x0: d.from + 400 }));
  const airportsIn = (x0, x1) => districtsIn(x0, x1).filter(d => d.type === 'airport').map(d => ({ i: d.i, from: d.from + FENCE_INSET, to: d.to - FENCE_INSET }));

  // Is this point inside something a plane can crash into?
  function hitsSolid(x, y) {
    return itemsOf(districtAt(x)).some(item => {
      if (!TYPES[item.type].solid || Math.abs(item.x - x) > item.w / 2) return false;
      const base = groundY(item.x);
      const keep = item.keep ?? 1;
      return keep > 0.3 && y > base - item.h * keep && y < base;
    });
  }

  // Apply the theme's lighting to a color.
  function paint(color) {
    if (theme.paper) return charred ? '#bbbbbb' : '#ffffff';
    const channel = (hex, i) => parseInt(hex.slice(1 + i * 2, 3 + i * 2), 16);
    let rgb = [0, 1, 2].map(i => channel(color, i));
    const mix = ([other, amount]) => { rgb = rgb.map((v, i) => v * (1 - amount) + channel(other, i) * amount); };
    if (charred) mix(['#1c1714', 0.55]);
    if (theme.tint) mix(theme.tint);
    return `rgb(${rgb.map(Math.round).join(', ')})`;
  }

  // The few drawing operations scenery is made of.
  function makeBrush(ctx) {
    const finish = color => {
      ctx.fillStyle = color;
      ctx.fill();
      ctx.stroke();
    };
    const shape = (points, color) => {
      ctx.beginPath();
      points.forEach(([x, y]) => ctx.lineTo(x, y));
      ctx.closePath();
      finish(paint(color));
    };
    return {
      shape,
      rect(x, y, w, h, color) {
        shape([[x, y], [x + w, y], [x + w, y + h], [x, y + h]], color);
      },
      window(x, y, w, h, on) {
        ctx.beginPath();
        ctx.rect(x, y, w, h);
        finish(theme.lit && on ? '#ffd97a' : paint('#d6efff'));
      },
      circle(x, y, r, color) {
        ctx.beginPath();
        ctx.arc(x, y, r, 0, Math.PI * 2);
        finish(paint(color));
      },
      // An outline only (a wheel rim, a ferris wheel).
      ring(x, y, r) {
        ctx.beginPath();
        ctx.arc(x, y, r, 0, Math.PI * 2);
        ctx.stroke();
      },
      // Light: a see-through fill in exactly this colour, untouched by the theme (beams, water jets).
      glow(points, color) {
        ctx.beginPath();
        points.forEach(([x, y]) => ctx.lineTo(x, y));
        ctx.closePath();
        ctx.fillStyle = color;
        ctx.fill();
      },
      dome(x, y, rx, ry, color) {
        ctx.beginPath();
        ctx.ellipse(x, y, rx, ry, 0, Math.PI, Math.PI * 2);
        ctx.closePath();
        finish(paint(color));
      },
      // Overlapping round blobs drawn as one outline (leaves, bushes): [x, y, r] each. `light` is a
      // highlight on the top left of every blob, which leaves the underside and the right in shade.
      cloud(blobs, color, light) {
        ctx.lineJoin = 'round';
        const width = ctx.lineWidth;
        ctx.lineWidth = width * 2;
        for (const [x, y, r] of blobs) { ctx.beginPath(); ctx.arc(x, y, r, 0, Math.PI * 2); ctx.stroke(); }
        ctx.lineWidth = width;
        ctx.fillStyle = paint(color);
        for (const [x, y, r] of blobs) { ctx.beginPath(); ctx.arc(x, y, r, 0, Math.PI * 2); ctx.fill(); }
        if (light) {
          ctx.fillStyle = paint(light);
          for (const [x, y, r] of blobs) { ctx.beginPath(); ctx.arc(x - r * 0.18, y - r * 0.22, r * 0.72, 0, Math.PI * 2); ctx.fill(); }
        }
      },
      // A filled shape with no outline, for shading inside something already drawn.
      poly(points, color) {
        ctx.beginPath();
        points.forEach(([x, y]) => ctx.lineTo(x, y));
        ctx.closePath();
        ctx.fillStyle = paint(color);
        ctx.fill();
      },
      // A branch: a line with its own thickness.
      limb(x1, y1, x2, y2, thickness) {
        const width = ctx.lineWidth;
        ctx.lineWidth = thickness;
        ctx.lineCap = 'round';
        ctx.beginPath();
        ctx.moveTo(x1, y1);
        ctx.lineTo(x2, y2);
        ctx.stroke();
        ctx.lineWidth = width;
        ctx.lineCap = 'butt';
      },
      // Chimney smoke: a few puffs that drift up and fade.
      smoke(x, y) {
        const t = Date.now() / 2600;
        for (let i = 0; i < 4; i++) {
          const k = (t + i / 4) % 1;
          ctx.fillStyle = `rgba(150, 150, 158, ${0.5 * (1 - k)})`;
          ctx.beginPath();
          ctx.arc(x + k * 26 + Math.sin(k * 6 + i) * 3, y - k * 70, 5 + k * 12, 0, Math.PI * 2);
          ctx.fill();
        }
      },
      glass(x, y, w, h) {
        ctx.fillStyle = 'rgba(207, 233, 247, 0.38)';
        ctx.fillRect(x, y, w, h);
        ctx.strokeRect(x, y, w, h);
      },
      text(str, x, y, size, color) {
        ctx.fillStyle = paint(color);
        ctx.font = `bold ${size}px sans-serif`;
        ctx.textAlign = 'center';
        ctx.fillText(str, x, y);
      },
      // A car on display, standing on the ground at x.
      car(id, x, color, scale = 1) {
        ctx.save();
        ctx.translate(x, 0);
        ctx.scale(scale, scale);
        CarModels.draw(ctx, CarModels.byId[id], { color, lights: false, paint, line: theme.edge, driver: null });
        ctx.restore();
      },
      line(x1, y1, x2, y2) {
        ctx.beginPath();
        ctx.moveTo(x1, y1);
        ctx.lineTo(x2, y2);
        ctx.stroke();
      },
    };
  }

  // Outer space: from about Y 2400 the sky darkens, by Y 6000 it is black with stars and a moon, and
  // much higher still the curve of the earth rises into view below you.
  const SPACE_FROM = 2400, SPACE_FULL = 6000, EARTH_FROM = 8500;
  const hexOf = c => [1, 3, 5].map(i => parseInt(c.slice(i, i + 2), 16));
  const mixHex = (a, b, t) => { const A = hexOf(a), B = hexOf(b); return 'rgb(' + A.map((n, i) => Math.round(n + (B[i] - n) * t)).join(',') + ')'; };
  const smooth01 = v => { v = Math.max(0, Math.min(1, v)); return v * v * (3 - 2 * v); };

  function drawBackground(ctx, view, cam) {
    const alt = cam ? BASE_Y - (cam.y + view.h * 0.6) : 0;
    const space = smooth01((alt - SPACE_FROM) / (SPACE_FULL - SPACE_FROM));
    ctx.fillStyle = space > 0 ? mixHex(theme.paper ? '#ffffff' : theme.sky, theme.paper ? '#161616' : '#02030a', space) : theme.sky;
    ctx.fillRect(0, 0, view.w, view.h);
    if (space <= 0.12) return;
    const stars = smooth01((space - 0.12) / 0.6), now = performance.now() / 1000;
    const ink = theme.paper ? '255, 255, 255' : '235, 240, 255';
    // Stars, drifting a little against the camera so you can tell you are moving.
    for (let i = 0; i < 160; i++) {
      const x = ((hash(i * 3 + 1) * view.w * 1.4 - (cam.x || 0) * 0.04) % view.w + view.w) % view.w;
      const y = ((hash(i * 3 + 2) * view.h * 1.4 - (cam.y || 0) * 0.04) % view.h + view.h) % view.h;
      const size = 0.7 + hash(i * 3 + 3) * 1.7, twinkle = 0.65 + 0.35 * Math.sin(now * (1 + hash(i) * 2) + i);
      ctx.fillStyle = 'rgba(' + ink + ', ' + (stars * twinkle * (0.5 + hash(i * 7) * 0.5)).toFixed(3) + ')';
      ctx.fillRect(x, y, size, size);
    }
    if (stars > 0.4) {   // the moon
      const mx = view.w * 0.78 - ((cam.x || 0) * 0.01) % 60, my = view.h * 0.2 - ((cam.y || 0) * 0.01) % 40, mr = Math.min(view.w, view.h) * 0.09;
      ctx.globalAlpha = Math.min(1, (stars - 0.4) / 0.4);
      ctx.fillStyle = theme.paper ? '#e4e4e4' : '#e9e6da';
      ctx.beginPath(); ctx.arc(mx, my, mr, 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = theme.paper ? '#cfcfcf' : '#c9c5b6';
      for (const [dx, dy, r] of [[-0.35, -0.2, 0.2], [0.25, 0.1, 0.28], [-0.1, 0.45, 0.15], [0.4, -0.4, 0.12]]) { ctx.beginPath(); ctx.arc(mx + dx * mr, my + dy * mr, r * mr, 0, Math.PI * 2); ctx.fill(); }
      ctx.globalAlpha = 1;
    }
    // The earth, a huge curve rising from the bottom of the screen.
    const rise = smooth01((alt - EARTH_FROM) / 7000);
    if (rise > 0) {
      const R = view.w * 3.2, top = view.h - rise * view.h * 0.3;
      ctx.fillStyle = theme.paper ? '#bdbdbd' : '#2c6aa8';
      ctx.beginPath(); ctx.arc(view.w / 2, top + R, R, 0, Math.PI * 2); ctx.fill();
      ctx.strokeStyle = theme.paper ? '#ffffff' : 'rgba(140, 200, 255, 0.85)';
      ctx.lineWidth = 5;
      ctx.beginPath(); ctx.arc(view.w / 2, top + R, R, 0, Math.PI * 2); ctx.stroke();
      ctx.fillStyle = theme.paper ? '#d9d9d9' : 'rgba(255, 255, 255, 0.35)';   // clouds over it
      for (let i = 0; i < 9; i++) { ctx.beginPath(); ctx.ellipse(view.w * (0.1 + hash(i + 40) * 0.8), top + 30 + hash(i + 50) * 70, 40 + hash(i + 60) * 80, 5 + hash(i + 70) * 7, 0, 0, Math.PI * 2); ctx.fill(); }
    }
  }

  // Clouds high up, so you can tell you are moving when flying.
  function drawClouds(ctx, cam, view) {
    ctx.fillStyle = theme.paper ? '#eeeeee' : paint('#ffffff');
    const spacing = 600;
    for (let i = Math.floor(cam.x / spacing) - 1; i * spacing < cam.x + view.w + 300; i++) {
      for (let row = 0; row < 4; row++) {
        const n = i * 13 + row * 101;
        const x = i * spacing + hash(n) * 500, y = -150 - row * 650 - hash(n + 1) * 450;
        const s = 0.8 + hash(n + 2) * 1.4;
        if (y < cam.y - 100 || y > cam.y + view.h + 100) continue;
        ctx.beginPath();
        for (const [dx, dy, r] of [[0, 0, 24], [30, -10, 32], [64, 0, 22]]) {
          ctx.moveTo(x + (dx + r) * s, y + dy * s);
          ctx.arc(x + dx * s, y + dy * s, r * s, 0, Math.PI * 2);
        }
        ctx.fill();
      }
    }
  }

  // A "no trespassing" sign at each way into an airport.
  function drawFences(ctx, cam, view) {
    for (const x of airportsIn(cam.x - 100, cam.x + view.w + 100).flatMap(airport => [airport.from, airport.to])) {
      if (x < cam.x - 80 || x > cam.x + view.w + 80) continue;
      const y = groundY(x);
      ctx.strokeStyle = theme.line;
      ctx.lineWidth = 4;
      ctx.beginPath();
      ctx.moveTo(x, y); ctx.lineTo(x, y - 46);
      ctx.stroke();
      ctx.fillStyle = paint('#ffffff');
      ctx.fillRect(x - 46, y - 82, 92, 38);
      ctx.strokeStyle = '#c0262d';
      ctx.strokeRect(x - 44, y - 80, 88, 34);
      ctx.fillStyle = '#c0262d';
      ctx.font = 'bold 11px sans-serif';
      ctx.textAlign = 'center';
      ctx.fillText('NO', x, y - 66);
      ctx.fillText('TRESPASSING', x, y - 53);
    }
  }

  // Follow the ground from one x to another with the current path.
  function traceSurface(ctx, from, to, lift = 0) {
    for (let x = from; x < to; x += 8) ctx.lineTo(x, groundY(x) + lift);
    ctx.lineTo(to, groundY(to) + lift);
  }

  // A damaged object: broken off with a jagged edge, blackened, rubble at its feet.
  function drawWreckage(ctx, brush, item) {
    const { type, w, h, r, keep } = item;
    const cut = -h * keep;
    charred = true;
    ctx.save();
    ctx.beginPath();
    ctx.moveTo(-w, 20);
    for (let i = 0; i <= 8; i++) {
      ctx.lineTo(-w / 2 - 15 + ((w + 30) * i) / 8, cut + (hash(r * 100 + i) - 0.5) * h * 0.22);
    }
    ctx.lineTo(w, 20);
    ctx.clip();
    TYPES[type].draw(brush, w, h, r);
    ctx.restore();
    for (let i = 0; i < 7; i++) {
      const x = (hash(r * 50 + i) - 0.5) * w * 1.3, s = 5 + hash(r * 70 + i) * Math.min(18, w * 0.12);
      brush.shape([[x - s, 0], [x - s * 0.4, -s * 0.9], [x + s * 0.7, -s * 0.5], [x + s, 0]], '#8d8780');
    }
    charred = false;
  }

  // Called with the camera transform already applied (world coordinates).
  const groundOf = type => (WORLDS[settings.area] && WORLDS[settings.area].ground && WORLDS[settings.area].ground[type]) || DISTRICTS[type].ground;

  // The harbour behind the quays: water, waves and a few ships.
  function drawSea(ctx, d, left, right) {
    const from = Math.max(d.from, left - 60), to = Math.min(d.to, right + 60);
    if (from >= to) return;
    const top = BASE_Y - 84, now = Date.now() / 1000;
    ctx.save();
    // The water fades out at the ends of the district, instead of stopping in a hard blue wall.
    const water = paint('#4f86b3'), clear = water.replace('rgb(', 'rgba(').replace(')', ', 0)');
    const sea = ctx.createLinearGradient(d.from, 0, d.to, 0), edge = Math.min(0.45, 240 / Math.max(1, d.to - d.from));
    if (theme.paper) ctx.fillStyle = water;
    else { sea.addColorStop(0, clear); sea.addColorStop(edge, water); sea.addColorStop(1 - edge, water); sea.addColorStop(1, clear); ctx.fillStyle = sea; }
    ctx.fillRect(from, top, to - from, 110);
    ctx.strokeStyle = theme.paper ? '#bbbbbb' : 'rgba(255, 255, 255, 0.5)';
    ctx.lineWidth = 2;
    ctx.beginPath();
    for (let x = Math.floor(from / 46) * 46; x < to; x += 46) {
      if (x < d.from + 160 || x > d.to - 200) continue;
      const y = top + 14 + (Math.floor(x / 46) % 3) * 16 + Math.sin(now * 1.4 + x * 0.02) * 2;
      ctx.moveTo(x, y);
      ctx.quadraticCurveTo(x + 11, y - 5, x + 22, y);
      ctx.quadraticCurveTo(x + 33, y + 5, x + 44, y);
    }
    ctx.stroke();
    // Ships.
    ctx.strokeStyle = theme.edge;
    for (let i = Math.floor(from / 900) - 1; i <= Math.floor(to / 900) + 1; i++) {
      const x = i * 900 + 200 + hash(i * 3 + settings.seed) * 420;
      if (x < d.from + 120 || x > d.to - 120 || x < from - 200 || x > to + 200) continue;
      const bob = Math.sin(now * 0.9 + i) * 2, y = top + 40 + bob;
      ctx.fillStyle = paint(i % 2 ? '#2f4858' : '#8a2f2f');
      ctx.beginPath();
      ctx.moveTo(x - 120, y - 14); ctx.lineTo(x + 130, y - 14); ctx.lineTo(x + 100, y + 10); ctx.lineTo(x - 96, y + 10);
      ctx.closePath();
      ctx.fill(); ctx.stroke();
      const colors = ['#c0392b', '#2c6fbb', '#e67e22', '#2e8b57'];
      for (let k = 0; k < 4; k++) {
        ctx.fillStyle = paint(colors[(((i + k) % 4) + 4) % 4]);
        ctx.fillRect(x - 100 + k * 34, y - 36, 32, 22);
        ctx.strokeRect(x - 100 + k * 34, y - 36, 32, 22);
      }
      ctx.fillStyle = paint('#e8e8e8');
      ctx.fillRect(x + 40, y - 50, 40, 36);
      ctx.strokeRect(x + 40, y - 50, 40, 36);
      ctx.fillStyle = paint('#c0392b');
      ctx.fillRect(x + 54, y - 64, 12, 16);
    }
    ctx.restore();
  }

  // What is falling where you are looking: the map's weather, Story's override, or snow on the story mountains.
  const weatherNow = () => {
    if (weatherOverride) return weatherOverride;
    if (storyMap) return DISTRICTS[districtAt(viewX).type].snow ? 'snow' : null;
    return WORLDS[settings.area] ? WORLDS[settings.area].weather : null;
  };

  // Falling snow (or rain), drawn over the whole view (not part of the map).
  function drawWeather(ctx, view, time) {
    const weather = weatherNow();
    if (weather === 'rain') {
      ctx.fillStyle = 'rgba(30, 40, 60, 0.16)';
      ctx.fillRect(0, 0, view.w, view.h);
      ctx.strokeStyle = theme.paper ? 'rgba(120, 120, 120, 0.6)' : 'rgba(190, 210, 235, 0.55)';
      ctx.lineWidth = 1.4;
      ctx.beginPath();
      for (let i = 0; i < 220; i++) {
        const speed = 700 + hash(i + 9) * 400;
        const x = (((hash(i) * view.w * 1.2 - time * 90) % view.w) + view.w) % view.w;
        const y = (hash(i + 2) * view.h + time * speed) % (view.h + 40) - 20;
        ctx.moveTo(x, y);
        ctx.lineTo(x - 5, y + 16);
      }
      ctx.stroke();
      return;
    }
    if (weather !== 'snow') return;
    ctx.fillStyle = theme.paper ? '#b8b8b8' : 'rgba(255, 255, 255, 0.92)';
    for (let i = 0; i < 170; i++) {
      const fall = 28 + hash(i + 3) * 55;
      const x = (((hash(i) * view.w + Math.sin(time * 0.8 + i) * 16 + time * (6 + hash(i + 1) * 12)) % view.w) + view.w) % view.w;
      const y = (hash(i + 2) * view.h + time * fall) % view.h;
      ctx.beginPath();
      ctx.arc(x, y, 1.2 + hash(i + 4) * 2.2, 0, Math.PI * 2);
      ctx.fill();
    }
  }

  function drawGround(ctx, cam, view) {
    viewX = cam.x + view.w / 2;
    const left = cam.x - 10;
    const right = cam.x + view.w + 10;
    const bottom = cam.y + view.h + 20;

    const seen = districtsIn(left, right);
    for (const d of seen) if (DISTRICTS[d.type].sea) drawSea(ctx, d, left, right);

    // Scenery first, so the ground hides anything that sinks into a slope.
    ctx.strokeStyle = theme.edge;
    ctx.lineWidth = 2;
    ctx.lineJoin = 'round';
    const brush = makeBrush(ctx);
    for (const item of seen.flatMap(itemsOf)) {
      const half = item.w / 2;
      if (item.x + half + 20 < left || item.x - half - 20 > right) continue;
      ctx.save();
      if (TYPES[item.type].leans) {
        const from = groundY(item.x - half), to = groundY(item.x + half);
        // Shear rather than rotate, so fence posts stay upright.
        ctx.translate(item.x, (from + to) / 2);
        ctx.transform(1, (to - from) / item.w, 0, 1, 0, 0);
      } else {
        ctx.translate(item.x, groundY(item.x) + 3);
      }
      if (item.keep) drawWreckage(ctx, brush, item);
      else TYPES[item.type].draw(brush, item.w, item.h, item.r);
      ctx.restore();
    }

    for (const d of seen) {
      const from = Math.max(d.from, left), to = Math.min(d.to, right);
      if (from >= to) continue;
      const rules = DISTRICTS[d.type];

      ctx.fillStyle = theme.paper ? theme.ground : paint(groundOf(d.type));
      // Fade in from the district on the left, so grass meets grass without a hard line.
      const before = !theme.paper && d.from > left - 260 && districtAt(d.from - 1);
      if (before && before !== d && groundOf(before.type) !== groundOf(d.type)) {
        const fade = ctx.createLinearGradient(d.from, 0, d.from + 260, 0);
        fade.addColorStop(0, paint(groundOf(before.type)));
        fade.addColorStop(1, paint(groundOf(d.type)));
        ctx.fillStyle = fade;
      }
      ctx.beginPath();
      ctx.moveTo(from, bottom);
      traceSurface(ctx, from, to);
      ctx.lineTo(to, bottom);
      ctx.fill();

      if (rules.road) {
        ctx.strokeStyle = theme.paper ? '#bbbbbb' : paint('#55555c');
        ctx.lineWidth = 18;
        ctx.beginPath();
        traceSurface(ctx, from, to, 10);
        ctx.stroke();
        ctx.fillStyle = theme.paper ? '#ffffff' : paint('#f3e9a8');
        for (let x = Math.ceil(from / 70) * 70; x + 30 < to; x += 70) ctx.fillRect(x, groundY(x) + 9, 30, 3);
      }
    }

    ctx.strokeStyle = theme.line;
    ctx.lineWidth = 3;
    ctx.beginPath();
    traceSurface(ctx, left, right);
    ctx.stroke();

    ctx.fillStyle = 'rgba(25, 18, 12, 0.6)';
    for (const s of scorches) {
      if (s.x + s.radius < left || s.x - s.radius > right) continue;
      ctx.beginPath();
      ctx.ellipse(s.x, groundY(s.x) + 7, s.radius, 10, 0, 0, Math.PI * 2);
      ctx.fill();
    }
  }

  // The stretch of map around the start, squeezed into a small canvas, for the map editor.
  const PREVIEW = 12000;   // how far either way it shows
  function drawPreview(canvas) {
    const ctx = canvas.getContext('2d');
    const { width: w, height: h } = canvas;
    // The story valley is shown whole, end to end.
    const lo = storyMap ? STORY.edges[0] - 200 : -PREVIEW, hi = storyMap ? STORY.edges[1] + 200 : PREVIEW;
    const sx = x => ((x - lo) / (hi - lo)) * w;
    const sy = y => h * 0.6 + (y - BASE_Y) * (h / 800);
    const seen = districtsIn(lo, hi);

    ctx.fillStyle = theme.sky;
    ctx.fillRect(0, 0, w, h);

    // Objects as tiny blocks, drawn to a shared scale so cities look tall.
    ctx.fillStyle = theme.edge;
    for (const item of seen.flatMap(itemsOf)) {
      const iw = Math.max(1, sx(item.w) - sx(0)) * 0.8, ih = item.h * 0.1;
      ctx.fillRect(sx(item.x) - iw / 2, sy(groundY(item.x)) - ih, iw, ih + 1);
    }

    for (const d of seen) {
      const from = Math.max(d.from, lo), to = Math.min(d.to, hi);
      ctx.fillStyle = theme.paper ? theme.ground : paint(groundOf(d.type));
      ctx.beginPath();
      ctx.moveTo(sx(from), h);
      for (let x = from; x < to; x += (hi - lo) / w) ctx.lineTo(sx(x), sy(groundY(x)));
      ctx.lineTo(sx(to), sy(groundY(to)));
      ctx.lineTo(sx(to), h);
      ctx.fill();
    }

    ctx.strokeStyle = theme.line;
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    for (let px = 0; px <= w; px += 2) ctx.lineTo(px, sy(groundY(lo + (px / w) * (hi - lo))));
    ctx.stroke();

    // Where you start.
    ctx.beginPath();
    ctx.moveTo(sx(0), sy(BASE_Y) - 26); ctx.lineTo(sx(0), sy(BASE_Y));
    ctx.stroke();

    // District names, only where there is room for them.
    ctx.font = '11px sans-serif';
    ctx.textAlign = 'center';
    ctx.fillStyle = theme.line;
    for (const d of seen) {
      const label = DISTRICTS[d.type].label;
      if (ctx.measureText(label).width + 4 <= sx(d.to) - sx(d.from)) ctx.fillText(label, sx((d.from + d.to) / 2), 13);
    }
  }

  configure(DEFAULTS);

  return {
    OPTIONS, clean, configure, buildingNear, wrap, dx, typeAt, insideAirport, groundY, hitsSolid, damage, occupants, lastHits: () => lastHits.slice(), repair, onRunway, paint, drawBackground, drawClouds, drawGround, drawFences, drawPreview,
    // True for areas that are always level, where the terrain setting does nothing.
    isAlwaysFlat: area => Boolean(DISTRICTS[area]?.flat),
    BASE_Y, airportsIn, prisonsIn, districtsIn,
    get fences() { return fences; },
    get prison() { return prisonZone; },
    get house() { return houseX; },
    drawWeather,
    get grip() { return WORLDS[settings.area] ? WORLDS[settings.area].grip : 1; },
    get crowd() { return WORLDS[settings.area] ? WORLDS[settings.area].crowd : 1; },
    get traffic() { return WORLDS[settings.area] ? WORLDS[settings.area].traffic : 1; },
    isTown: x => Boolean(DISTRICTS[districtAt(x).type].town),
    get shops() { return shops; },
    // Which kinds of scenery are standing on this map.
    get dark() { return Boolean(theme.lit); },
    // The shop whose door you are standing at, if any.
    shopNear: x => shops.find(s => Math.abs(s.x - x) < 70) || null,
    // Stretches of town road, where cars are parked and drive about.
    roadSpansIn: (x0, x1) => districtsIn(x0, x1).filter(d => DISTRICTS[d.type].road && d.type !== 'airport').map(d => ({ from: d.from, to: d.to })),
    offLimits: x => onRunway(x),
    setCharred(value) { charred = value; },
    get spawnX() { return spawnX; },
    get settings() { return { ...settings }; },
    get lineColor() { return theme.line; },
    // ---- Story Mode
    get isStory() { return storyMap; },
    STORY,
    // A hand-placed building of the story valley, by its id: { id, type, x, w, h }.
    landmark: id => landmarks.find(l => l.id === id) || null,
    get landmarks() { return landmarks; },
    // The building item at exactly this spot (to walk someone into it).
    itemAt: x => itemsOf(districtAt(x)).find(i => Math.abs(i.x - x) < 1) || null,
    // Change the time of day without rebuilding the map.
    setTheme(name) { if (THEMES[name]) { settings.theme = name; theme = THEMES[name]; } },
    setWeather(kind) { weatherOverride = kind === 'rain' || kind === 'snow' ? kind : null; },
    get weather() { return weatherNow(); },
    // The name of the place at x, as the story calls it.
    areaName: x => DISTRICTS[districtAt(x).type].label,
    // Is this part of the snowy mountains at the east end of the valley?
    isSnowy: x => Boolean(DISTRICTS[districtAt(x).type].snow),
  };
})();
