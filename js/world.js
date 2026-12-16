// The map. It is built entirely from a small settings object and is
// deterministic (no Math.random), so sharing those settings in multiplayer
// gives every player the exact same map.
const World = (() => {
  const { TYPES, DISTRICTS } = Scenery;

  // Everything the map editor offers. The menu builds its buttons from this.
  const OPTIONS = {
    area: {
      label: 'Area',
      choices: { mixed: 'Mixed', frostbite: 'Frostbite', harbor: 'Port Stick', ...Object.fromEntries(Object.entries(DISTRICTS).map(([k, d]) => [k, d.label])) },
    },
    size:    { label: 'Size',    choices: { small: 'Small', medium: 'Medium', large: 'Large' } },
    terrain: { label: 'Terrain', choices: { flat: 'Flat', hills: 'Hills', mountains: 'Mountains' } },
    theme:   { label: 'Theme',   choices: { paper: 'Paper', day: 'Day', sunset: 'Sunset', night: 'Night', frost: 'Frost', haze: 'Haze' } },
    density: { label: 'Density', choices: { low: 'Low', medium: 'Medium', high: 'High' } },
  };
  const DEFAULTS = { area: 'mixed', size: 'medium', terrain: 'hills', theme: 'day', density: 'medium', seed: 1 };

  const WIDTHS = { small: 6000, medium: 12000, large: 24000 };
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
  };
  const CLASSIC = Object.keys(DISTRICTS).filter(k => !DISTRICTS[k].world);
  const BASE_Y = 500;
  const AIRPORT_LENGTH = 8200;   // room for every plane model, plus runway
  const PRISON_LENGTH = 2300;    // room for the compound and its surroundings
  const FENCE_INSET = 300;       // airport fences sit this far inside the district
  const FENCE_HEIGHT = 48;       // low enough to jump over
  const smooth = t => t * t * (3 - 2 * t);

  // Cheap repeatable "random" number in [0, 1).
  const hash = n => {
    const s = Math.sin(n * 127.1 + 311.7) * 43758.5453;
    return s - Math.floor(s);
  };

  let settings, width, theme, districts, items, airports, fences, spawnX, prisonZone, houseX = null;
  let shops = [];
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

  // Split the map into districts, left to right.
  function planDistricts() {
    const world = WORLDS[settings.area];
    if (settings.area !== 'mixed' && !world) {
      if (settings.area === 'airport') width = Math.max(width, AIRPORT_LENGTH);
      if (settings.area === 'prison') return [{ type: 'prison', from: 0, to: width }];
      // Every map has a prison, tacked onto the end (and the map loops round to it).
      const main = { type: settings.area, from: 0, to: width };
      width += PRISON_LENGTH;
      return [main, { type: 'prison', from: main.to, to: width }];
    }

    const types = world ? world.types : CLASSIC;
    const home = world ? world.spawn : 'city';
    const count = Math.max(types.length, Math.round(width / 2000));
    const order = [...types];
    for (let i = order.length - 1; i > 0; i--) {
      const j = Math.floor(hash(settings.seed + i * 17) * (i + 1));
      [order[i], order[j]] = [order[j], order[i]];
    }
    const plan = Array.from({ length: count }, (_, i) => order[i % order.length]);
    // You spawn in the middle of the map, so put your home district there.
    const middle = Math.floor(count / 2);
    const homeAt = plan.indexOf(home);
    [plan[middle], plan[homeAt]] = [plan[homeAt], plan[middle]];

    // The first airport goes right next to the city you start in.
    const airport = plan.indexOf('airport');
    [plan[middle + 1], plan[airport]] = [plan[airport], plan[middle + 1]];

    const length = width / count;
    let from = 0;
    const result = plan.map(type => {
      const d = { type, from, to: from + (type === 'airport' ? AIRPORT_LENGTH : type === 'prison' ? PRISON_LENGTH : length) };
      from = d.to;
      return d;
    });
    width = from;
    return result;
  }

  function pick(weighted, r) {
    let left = r * weighted.reduce((sum, [, weight]) => sum + weight, 0);
    for (const [name, weight] of weighted) {
      left -= weight;
      if (left < 0) return name;
    }
    return weighted[0][0];
  }

  function fillDistricts() {
    const result = [];
    let n = settings.seed * 7;
    const between = ([min, max]) => min + hash(n++) * (max - min);
    for (const d of districts) {
      const rules = DISTRICTS[d.type];
      if (!rules.items.length) continue;   // nothing scattered about (the prison draws itself)
      let x = d.from + 40;
      while (true) {
        const type = pick(rules.items, hash(n++));
        const w = between(TYPES[type].w), h = between(TYPES[type].h);
        if (x + w > d.to - 20) break;
        result.push({ type, x: x + w / 2, w, h, r: hash(n++) });
        x += w + rules.gap * GAP_SCALE[settings.density] * (0.4 + hash(n++) * 1.2);
      }
    }
    return result;
  }

  function configure(input) {
    settings = clean(input);
    width = WIDTHS[settings.size];
    theme = THEMES[settings.theme];
    districts = planDistricts();
    items = fillDistricts();
    scorches = [];

    airports = districts
      .filter(d => d.type === 'airport')
      .map(d => ({ from: d.from + FENCE_INSET, to: d.to - FENCE_INSET }));
    fences = [];   // airports are open: a sign at each end is all that says keep out
    const allFences = fences;
    restoreFences = () => { fences = allFences; };

    const jail = districts.find(d => d.type === 'prison');
    prisonZone = jail && { from: jail.from, to: jail.to, x0: jail.from + 400 };

    // Start in the city, or just outside the fence on an airport-only map.
    const homeType = WORLDS[settings.area] ? WORLDS[settings.area].spawn : 'city';
    const homeDistrict = districts.find(d => d.type === homeType);
    if (settings.area === 'airport') spawnX = airports[0].from - 140;
    else if (settings.area === 'prison') spawnX = prisonZone.x0 - 270;
    else spawnX = settings.area === 'mixed' || WORLDS[settings.area] ? (homeDistrict.from + homeDistrict.to) / 2 : width / 2;

    houseX = spawnX;
    placeShops();
    items = items.filter(item => Math.abs(dx(houseX, item.x)) > item.w / 2 + 175
      && shops.every(s => Math.abs(dx(s.x, item.x)) > item.w / 2 + s.w / 2 + 40));
    for (const shop of shops) items.push({ type: shop.type, x: shop.x, w: shop.w, h: TYPES[shop.type].h[0], r: 0.5 });
  }

  const ENTERABLE = ['building', 'skyscraper', 'house', 'cabin', 'lodge', 'warehouse', 'factory', 'barn', 'hangar', 'tower'];
  // The building whose door you are standing at, if any (wrecks have no inside).
  const buildingNear = x => items.find(i => ENTERABLE.includes(i.type) && !(i.keep < 1) && Math.abs(dx(i.x, x)) < 32) || null;

  // A car dealership and a shop, either side of your house.
  function placeShops() {
    shops = [];
    const roomFor = (x, w) => {
      const half = w / 2;
      if (Math.abs(dx(houseX, x)) < 130 + half + 50) return false;
      if (airports.some(a => Math.abs(dx((a.from + a.to) / 2, x)) < (a.to - a.from) / 2 + 300 + half)) return false;
      if (prisonZone && Math.abs(dx(prisonZone.x0 + 750, x)) < 750 + 150 + half) return false;
      return shops.every(s => Math.abs(dx(s.x, x)) > (s.w + w) / 2 + 60);
    };
    for (const type of ['dealership', 'store']) {
      const w = TYPES[type].w[0];
      const spot = [-470, 450, -830, 830, -1190, 1190].map(offset => wrap(houseX + offset)).find(x => roomFor(x, w));
      if (spot !== undefined) shops.push({ type, x: spot, w });
    }
  }

  // The map loops: going past one end brings you to the other.
  const wrap = x => ((x % width) + width) % width;
  // Shortest signed distance from one x to another, going either way round.
  const dx = (from, to) => wrap(to - from + width / 2) - width / 2;

  // Height of the ground at x.
  function groundY(x) {
    x = wrap(x);
    const a = hash(settings.seed) * 100;
    const b = hash(settings.seed + 500) * 100;
    // Round each wave to a whole number of cycles, so the two ends meet.
    const wave = frequency => (Math.round((frequency * width) / (Math.PI * 2)) * Math.PI * 2) / width;
    let hills = (Math.sin(x * wave(0.0021) + a) * 60 + Math.sin(x * wave(0.0057) + b) * 28) * ROUGHNESS[settings.terrain];
    // The ground is level around your house (room for the shops too), with a ramp into the hills.
    if (houseX !== null) {
      const gap = Math.max(0, Math.abs(dx(houseX, x)) - 900);
      if (gap < 300) hills *= 1 - smooth(1 - gap / 300);
    }
    // Built-up districts are level, with a smooth ramp into the hills around them.
    for (const d of districts) {
      if (!DISTRICTS[d.type].flat) continue;
      const blend = Math.min(500, (d.to - d.from) * 0.5);
      const gap = at => Math.max(d.from - at, at - d.to, 0);
      const dist = Math.min(gap(x), gap(x - width), gap(x + width));
      if (dist < blend) hills *= 1 - smooth(1 - dist / blend);
    }
    return BASE_Y + hills;
  }

  // Wreck everything near an impact at (x, y). Returns how many things were hit.
  function damage(x, y, radius) {
    let count = 0;
    for (const item of items) {
      const dist = Math.max(0, Math.abs(dx(x, item.x)) - item.w / 2);
      // Only if the impact was low enough to reach it.
      if (dist > radius || y < groundY(item.x) - item.h - radius * 0.5) continue;
      const keep = dist < radius * 0.4 ? 0.22 : 0.62;     // flattened or torn open
      if (keep < (item.keep ?? 1)) {
        item.keep = keep;
        count++;
      }
    }
    if (y > groundY(x) - radius) {
      fences = fences.filter(f => Math.abs(dx(x, f.x)) > radius);
      scorches.push({ x: wrap(x), radius: radius * 0.6 });
    }
    return count;
  }

  // Put everything back, for a new game.
  function repair() {
    for (const item of items) delete item.keep;
    scorches = [];
    restoreFences();
  }

  // Which kind of area is at x?
  const typeAt = x => (districts.find(d => wrap(x) < d.to) || districts[districts.length - 1]).type;
  // Is this x inside the airport fence?
  const insideAirport = x => airports.some(a => wrap(x) > a.from && wrap(x) < a.to);

  // Is this x on airport ground, runway included?
  // Off limits to ordinary people: airports and the prison grounds.
  const onRunway = x => airports.some(a => wrap(x) > a.from - FENCE_INSET && wrap(x) < a.to + FENCE_INSET)
    || (Boolean(prisonZone) && wrap(x) > prisonZone.from && wrap(x) < prisonZone.to);

  // Is this point inside something a plane can crash into?
  function hitsSolid(x, y) {
    return items.some(item => {
      if (!TYPES[item.type].solid || Math.abs(dx(item.x, x)) > item.w / 2) return false;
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
      dome(x, y, rx, ry, color) {
        ctx.beginPath();
        ctx.ellipse(x, y, rx, ry, 0, Math.PI, Math.PI * 2);
        ctx.closePath();
        finish(paint(color));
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
        CarModels.draw(ctx, CarModels.byId[id], { color, lights: false, paint, line: theme.edge });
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

  function drawBackground(ctx, view) {
    ctx.fillStyle = theme.sky;
    ctx.fillRect(0, 0, view.w, view.h);
  }

  // Clouds high up, so you can tell you are moving when flying.
  function drawClouds(ctx, cam, view) {
    ctx.fillStyle = theme.paper ? '#eeeeee' : paint('#ffffff');
    // The same clouds repeat each time round the map.
    const count = Math.round(width / 600), spacing = width / count;
    for (let i = Math.floor(cam.x / spacing) - 1; i * spacing < cam.x + view.w + 300; i++) {
      for (let row = 0; row < 4; row++) {
        const n = (((i % count) + count) % count) * 13 + row * 101;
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
    for (const x of airports.flatMap(airport => [airport.from, airport.to])) {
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
    ctx.fillStyle = paint('#4f86b3');
    ctx.fillRect(from, top, to - from, 110);
    ctx.strokeStyle = theme.paper ? '#bbbbbb' : 'rgba(255, 255, 255, 0.5)';
    ctx.lineWidth = 2;
    ctx.beginPath();
    for (let x = Math.floor(from / 46) * 46; x < to; x += 46) {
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
        ctx.fillStyle = paint(colors[(i + k) % 4]);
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

  // Falling snow, drawn over the whole view (not part of the map).
  function drawWeather(ctx, view, time) {
    if (!WORLDS[settings.area] || WORLDS[settings.area].weather !== 'snow') return;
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
    const left = cam.x - 10;
    const right = cam.x + view.w + 10;
    const bottom = cam.y + view.h + 20;

    for (const d of districts) if (DISTRICTS[d.type].sea) drawSea(ctx, d, left, right);

    // Scenery first, so the ground hides anything that sinks into a slope.
    ctx.strokeStyle = theme.edge;
    ctx.lineWidth = 2;
    ctx.lineJoin = 'round';
    const brush = makeBrush(ctx);
    for (const item of items) {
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

    for (const d of districts) {
      const from = Math.max(d.from, left), to = Math.min(d.to, right);
      if (from >= to) continue;
      const rules = DISTRICTS[d.type];

      ctx.fillStyle = theme.paper ? theme.ground : paint(groundOf(d.type));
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

  // The whole map squeezed into a small canvas, for the map editor.
  function drawPreview(canvas) {
    const ctx = canvas.getContext('2d');
    const { width: w, height: h } = canvas;
    const sx = x => (x / width) * w;
    const sy = y => h * 0.6 + (y - BASE_Y) * (h / 800);

    ctx.fillStyle = theme.sky;
    ctx.fillRect(0, 0, w, h);

    // Objects as tiny blocks, drawn to a shared scale so cities look tall.
    ctx.fillStyle = theme.edge;
    for (const item of items) {
      const iw = Math.max(1, sx(item.w) * 0.8), ih = item.h * 0.1;
      ctx.fillRect(sx(item.x) - iw / 2, sy(groundY(item.x)) - ih, iw, ih + 1);
    }

    for (const d of districts) {
      ctx.fillStyle = theme.paper ? theme.ground : paint(groundOf(d.type));
      ctx.beginPath();
      ctx.moveTo(sx(d.from), h);
      for (let x = d.from; x < d.to; x += width / w) ctx.lineTo(sx(x), sy(groundY(x)));
      ctx.lineTo(sx(d.to), sy(groundY(d.to)));
      ctx.lineTo(sx(d.to), h);
      ctx.fill();
    }

    ctx.strokeStyle = theme.line;
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    for (let px = 0; px <= w; px += 2) ctx.lineTo(px, sy(groundY((px / w) * width)));
    ctx.stroke();

    // District names, only where there is room for them.
    ctx.font = '11px sans-serif';
    ctx.textAlign = 'center';
    ctx.fillStyle = theme.line;
    for (const d of districts) {
      const label = DISTRICTS[d.type].label;
      if (ctx.measureText(label).width + 4 <= sx(d.to - d.from)) ctx.fillText(label, sx((d.from + d.to) / 2), 13);
    }
  }

  configure(DEFAULTS);

  return {
    OPTIONS, clean, configure, buildingNear, wrap, dx, typeAt, insideAirport, groundY, hitsSolid, damage, repair, onRunway, paint, drawBackground, drawClouds, drawGround, drawFences, drawPreview,
    // True for areas that are always level, where the terrain setting does nothing.
    isAlwaysFlat: area => Boolean(DISTRICTS[area]?.flat),
    get WIDTH() { return width; },
    get airports() { return airports; },
    get fences() { return fences; },
    get prison() { return prisonZone; },
    get house() { return houseX; },
    drawWeather,
    get grip() { return WORLDS[settings.area] ? WORLDS[settings.area].grip : 1; },
    get crowd() { return WORLDS[settings.area] ? WORLDS[settings.area].crowd : 1; },
    get traffic() { return WORLDS[settings.area] ? WORLDS[settings.area].traffic : 1; },
    isTown: x => Boolean(DISTRICTS[(districts.find(d => wrap(x) < d.to) || districts[districts.length - 1]).type].town),
    get shops() { return shops; },
    // Which kinds of scenery are standing on this map.
    sceneryTypes: () => [...new Set(items.map(i => i.type))],
    get dark() { return Boolean(theme.lit); },
    // The shop whose door you are standing at, if any.
    shopNear: x => shops.find(s => Math.abs(dx(s.x, x)) < 70) || null,
    // Stretches of town road, where cars are parked and drive about.
    roadSpans: () => districts.filter(d => DISTRICTS[d.type].road && d.type !== 'airport').map(d => ({ from: d.from, to: d.to })),
    offLimits: x => onRunway(x),
    setCharred(value) { charred = value; },
    get spawnX() { return spawnX; },
    get settings() { return { ...settings }; },
    get lineColor() { return theme.line; },
  };
})();
