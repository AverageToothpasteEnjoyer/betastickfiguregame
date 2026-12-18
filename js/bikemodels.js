// Bikes and scooters. The pictures are the reference art, cut out and drawn as
// they are (see bikeart.js). `mph` and `nm` are the real figures from the makers
// and reviews; `top` and `accel` are the game numbers: top = mph x 13.4 units a
// second (the same scale as people: 30 units to a metre), accel follows the torque.
const BikeModels = (() => {
  const U = 30;
  const MPH = 13.4;
  const SCALE = 0.36;   // game units per pixel of the art

  const BIKES = [
    { id: 'pedal',     maker: 'Generic', name: 'pedal bike',     mph: 20, accel: 100, hp: 30, price: 15,  spec: '20 mph · pedal power' },
    { id: 'scooter19', maker: 'Generic', name: 'e-scooter',      mph: 19, accel: 150, hp: 25, price: 20,  spec: '19 mph' },
    { id: 'razor',     maker: 'Razor',   name: 'MX650 (modded)', mph: 35, accel: 260, hp: 35, price: 30,  spec: '35 mph · modded' },
    { id: 'ebike30',   maker: 'Generic', name: '30 mph e-bike',  mph: 30, accel: 220, hp: 35, price: 45,  spec: '30 mph' },
    { id: 'g4',        maker: 'Kukirin', name: 'G4',             mph: 43, accel: 380, hp: 30, price: 60,  spec: '43 mph · 2000 W' },
    { id: 'moped',     maker: 'Vespa',   name: 'Primavera 50',   mph: 30, accel: 170, hp: 45, price: 70,  spec: '30 mph · 3.1 N·m' },
    { id: 'soleil',    maker: 'Tuttio',  name: 'Soleil 01',      mph: 37, accel: 450, hp: 40, price: 75,  spec: '37 mph · 200 N·m' },
    { id: 'yozma',     maker: 'Yozma',   name: 'IN 10',          mph: 40, accel: 480, hp: 40, price: 85,  spec: '40 mph · 146 N·m' },
    { id: 'crf110',    maker: 'Honda',   name: 'CRF110F',        mph: 47, accel: 330, hp: 45, price: 120, spec: '47 mph · 8.9 N·m' },
    { id: 'surron',    maker: 'Sur-Ron', name: 'Light Bee X',    mph: 46, accel: 560, hp: 45, price: 130, spec: '46 mph · 266 N·m' },
  ];
  // Where the wheels are in each picture, in pixels: [centre x, centre y, radius] for the rear and front.
  const WHEELS = {"scooter19":[[11.2,153.8,12],[94.9,153.8,12]],"ebike30":[[41.2,124.3,42],[170.9,123.3,41]],"razor":[[26.8,128.3,28],[137.1,127.3,28]],"crf110":[[28.8,126.6,28],[146,126.6,28]],"g4":[[14.8,147,13],[108.3,146,14]],"moped":[[23.6,129.8,21],[138.1,125.8,21]],"pedal":[[41.6,143.3,41],[168.6,143.3,41]],"surron":[[37.8,158.3,38],[208.4,159.3,38]],"soleil":[[32.2,138.2,32],[150.1,137.2,32]],"yozma":[[29.6,135.1,31],[162.4,134.1,31]]};
  // where the hands go when the photo rider's hands were not on the bars (art pixels)
  const GRIPS = { scooter19: [82, 69], g4: [88, 63], surron: [155, 72] };
  // The parts the rider hid in the photo, drawn again (art pixels).
  // ['l', colour, width, x1, y1, x2, y2] is a tube; ['p', colour, x1, y1, x2, y2, ...] a filled shape.
  const PATCH = {
    ebike30: [['p', '#2e2e30', 62, 71, 84, 70, 86, 78, 66, 79], ['l', '#2e2e30', 4, 76, 79, 80, 87], ['l', '#2b2b2d', 4.5, 80, 87, 97, 129], ['l', '#2b2b2d', 4, 80, 87, 113, 80], ['l', '#2b2b2d', 5, 113, 106, 97, 129], ['l', '#222', 3, 91, 132, 106, 132]],
    razor: [['p', '#232022', 34, 86, 90, 88, 90, 96, 62, 99, 34, 98], ['l', '#3b3b3d', 4, 95, 99, 70, 124], ['l', '#3b3b3d', 3, 62, 98, 66, 122]],
    crf110: [['p', '#1c1c1c', 58, 88, 84, 85, 84, 99, 62, 100], ['l', '#8a8a8a', 4, 70, 100, 70, 118]],
    moped: [['p', '#7a1f1f', 76, 110, 92, 117, 93, 131, 76, 132], ['p', '#2b2b2b', 76, 128, 96, 128, 96, 135, 76, 136]],
    soleil: [['p', '#232323', 60, 78, 100, 73, 104, 84, 60, 87], ['l', '#0d0d0d', 6, 84, 86, 98, 92]],
    surron: [['p', '#121212', 62, 90, 120, 94, 120, 103, 100, 103, 62, 98], ['l', '#58a65c', 4, 96, 104, 72, 148]],
    yozma: [['p', '#222', 72, 78, 112, 76, 112, 87, 80, 93], ['l', '#2b2b2b', 5, 90, 95, 76, 118]],
    pedal: [['l', '#e4e4e4', 5, 78, 100, 86, 146], ['l', '#e4e4e4', 5, 84, 104, 98, 108], ['l', '#e4e4e4', 5, 82, 148, 100, 139], ['l', '#222', 3, 78, 156, 92, 154]],
    scooter19: [],
    g4: [['l', '#444', 3, 94, 110, 98, 126]],
  };
  const images = {};
  for (const m of BIKES) {
    const art = BikeArt[m.id];
    m.top = Math.round(m.mph * MPH);
    m.L = (art.w * SCALE) / U;
    m.H = (art.h * SCALE) / U;
    const wr = (WHEELS[m.id][0][2] + WHEELS[m.id][1][2]) / 2;
    m.r = (wr * SCALE) / U;                                  // so the wheels turn at the right rate for the speed
    m.wheels = [WHEELS[m.id][0][0] / art.w, WHEELS[m.id][1][0] / art.w];
    m.bike = { art: m.id };
    m.color = '#888';
    if (typeof Image !== 'undefined') {
      images[m.id] = new Image();
      images[m.id].src = art.bare;
    }
  }

  // Two-bone limb from a to c, the joint bending to one side; len1/len2 are the bone lengths.
  function limb(a, c, l1, l2, side) {
    let dx = c[0] - a[0], dy = c[1] - a[1], d = Math.hypot(dx, dy) || 1;
    d = Math.min(d, l1 + l2 - 0.01);
    const k = (l1 * l1 - l2 * l2 + d * d) / (2 * d), hgt = Math.sqrt(Math.max(0, l1 * l1 - k * k));
    const ux = dx / Math.hypot(dx, dy || 1e-9), uy = dy / Math.hypot(dx, dy || 1e-9);
    return [a[0] + ux * k - uy * hgt * side, a[1] + uy * k + ux * hgt * side];
  }

  // Facing right when facing = 1, centred on x = 0, the wheels on y = 0, like the cars.
  // The bike is the picture; with a driver set, the stick figure sits on it.
  function draw(ctx, model, opts = {}) {
    const { facing = 1, driver = null, paint = c => c } = opts;
    const art = BikeArt[model.bike.art], img = images[model.bike.art];
    if (!img || !img.complete || !img.naturalWidth) return;
    const w = art.w * SCALE, h = art.h * SCALE;
    ctx.save();
    ctx.scale(facing, 1);
    // the map's lighting (night, ash, scorched) darkens the picture as it does everything else
    const lit = paint('#ffffff');
    const v = lit[0] === '#' ? [1, 3, 5].map(i => parseInt(lit.slice(i, i + 2), 16)) : (lit.match(/\d+/g) || [255, 255, 255]).map(Number);
    const level = (v[0] + v[1] + v[2]) / 765;
    if (level < 0.99 && ctx.filter !== undefined) ctx.filter = `brightness(${level.toFixed(2)})`;
    ctx.drawImage(img, -w / 2, -h, w, h);
    const px = (x, y) => [-w / 2 + x * SCALE, -h + y * SCALE];
    ctx.lineCap = 'round'; ctx.lineJoin = 'round';
    for (const p of PATCH[model.bike.art] || []) {
      ctx.beginPath();
      if (p[0] === 'l') { ctx.strokeStyle = p[1]; ctx.lineWidth = p[2] * SCALE; ctx.moveTo(...px(p[3], p[4])); ctx.lineTo(...px(p[5], p[6])); ctx.stroke(); }
      else { ctx.fillStyle = ctx.strokeStyle = p[1]; ctx.lineWidth = 2 * SCALE; for (let i = 2; i < p.length; i += 2) ctx[i === 2 ? 'moveTo' : 'lineTo'](...px(p[i], p[i + 1])); ctx.closePath(); ctx.fill(); ctx.stroke(); }
    }
    ctx.restore();
    if (!driver) return;
    // the stick figure, placed where the photo's rider used to sit
    const P = Object.assign({}, art.pose, GRIPS[model.bike.art] ? { hand: GRIPS[model.bike.art] } : {}), at = p => [(-art.w / 2 + p[0]) * SCALE * facing, (-art.h + p[1]) * SCALE];
    const head = at(P.head), hip = at(P.hip), foot = at(P.foot), hand = at(P.hand);
    const neckDX = hip[0] - head[0], neckDY = hip[1] - head[1], nl = Math.hypot(neckDX, neckDY) || 1;
    const hr = 3.6, neck = [head[0] + neckDX / nl * hr, head[1] + neckDY / nl * hr];
    const sh = [neck[0] + (hip[0] - neck[0]) * 0.12, neck[1] + (hip[1] - neck[1]) * 0.12];
    const knee = limb(hip, foot, 9, 9, facing);
    const elbow = limb(sh, hand, 6.5, 6.5, -facing);
    ctx.save();
    ctx.lineCap = 'round'; ctx.lineJoin = 'round';
    const stroke = (pts, col, wd) => { ctx.strokeStyle = col; ctx.lineWidth = wd; ctx.beginPath(); ctx.moveTo(pts[0][0], pts[0][1]); for (let i = 1; i < pts.length; i++) ctx.lineTo(pts[i][0], pts[i][1]); ctx.stroke(); };
    const parts = [[[neck, hip], 0], [[hip, knee, foot], 0], [[sh, elbow, hand], 0]];
    for (const [pts] of parts) stroke(pts, 'rgba(255,255,255,0.55)', 4.2);
    ctx.fillStyle = 'rgba(255,255,255,0.55)'; ctx.beginPath(); ctx.arc(head[0], head[1], hr + 1, 0, Math.PI * 2); ctx.fill();
    for (const [pts] of parts) stroke(pts, driver, 2.2);
    ctx.fillStyle = driver; ctx.beginPath(); ctx.arc(head[0], head[1], hr, 0, Math.PI * 2); ctx.fill();
    ctx.restore();
  }

  return { BIKES, draw, MPH };
})();
