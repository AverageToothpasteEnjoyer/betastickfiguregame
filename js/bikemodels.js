// Bikes and scooters, drawn in code. `mph` and `nm` are the real figures from the makers
// and reviews; `top` and `accel` are the game numbers: top = mph x 13.4 units a
// second (the same scale as people: 30 units to a metre), accel follows the torque.
const BikeModels = (() => {
  const U = 30;
  const MPH = 13.4;
  const INK = '#1a1a1e';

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

  // Sizes in game units: wb = wheelbase, r = wheel radius, h = height without the rider.
  const SPEC = {
    pedal:     { kind: 'bicycle', wb: 37, r: 11.5, frame: '#e8e8ee' },
    ebike30:   { kind: 'bicycle', wb: 38, r: 12, frame: '#2d2d33', ebike: true },
    scooter19: { kind: 'scooter', wb: 30, r: 4.6, h: 38, deck: '#54555c', accent: '#ff8a1f' },
    g4:        { kind: 'scooter', wb: 34, r: 5.2, h: 39, deck: '#3d3e44', accent: '#ff8a1f', big: true },
    razor:     { kind: 'moto', accent: '#e0c040', wb: 34, r: 9, body: '#2a2a30', frame: '#55555c', seat: '#17171a', fork: '#a3a3ab' },
    crf110:    { kind: 'moto', accent: '#2d5fd6', wb: 38, r: 9.5, body: '#d3161c', frame: '#9a9aa3', seat: '#1b1b1d', fork: '#cfcfd6' },
    yozma:     { kind: 'moto', accent: '#ffffff', wb: 42, r: 10.5, body: '#d8202a', frame: '#2c2c32', seat: '#1b1b1e', fork: '#44444a' },
    soleil:    { kind: 'moto', accent: '#ff7a1f', wb: 40, r: 10.5, body: '#1d1d21', frame: '#101013', seat: '#232326', fork: '#ff7a1f' },
    surron:    { kind: 'moto', accent: '#ffffff', wb: 44, r: 10.8, body: '#16161b', frame: '#4fae5a', seat: '#16161b', fork: '#c9a36a', battery: true },
    moped:     { kind: 'moped', wb: 41, r: 7.6 },
  };

  // How far each end of the bike gives, in game units, when the suspension is fully squashed: [front, rear].
  const TRAVEL = { pedal: [0.8, 0.8], scooter19: [0.8, 0.8], g4: [2.6, 2.6], ebike30: [2.4, 1], moped: [3.2, 3], razor: [5, 5], crf110: [5.5, 5.5], yozma: [6, 6], soleil: [6, 6], surron: [6.5, 6.5] };
  const BIG = 1.15;   // the bikes are drawn a little larger than life so they read next to the people
  for (const k in SPEC) { SPEC[k].wb *= BIG; SPEC[k].r *= BIG; if (SPEC[k].h) SPEC[k].h *= BIG; }
  for (const m of BIKES) {
    const s = SPEC[m.id];
    const W = s.kind === 'moped' ? 58 * BIG : s.wb + s.r * 2 + 8;
    const H = s.kind === 'bicycle' ? s.r * 2.45 : s.kind === 'moto' ? s.r * 3.5 : s.kind === 'moped' ? 54 * BIG : s.h;
    m.top = Math.round(m.mph * MPH);
    m.L = W / U;
    m.H = H / U;
    m.r = s.r / U;
    m.wheels = [(W / 2 - s.wb / 2) / W, (W / 2 + s.wb / 2) / W];
    m.bike = { art: m.id };
    m.color = '#888';
  }

  // Two-bone limb from a to c, the joint bending to one side.
  function limb(a, c, l1, l2, side) {
    const dx = c[0] - a[0], dy = c[1] - a[1], len = Math.hypot(dx, dy) || 1e-6;
    const d = Math.min(len, l1 + l2 - 0.01);
    const k = (l1 * l1 - l2 * l2 + d * d) / (2 * d), hgt = Math.sqrt(Math.max(0, l1 * l1 - k * k));
    const ux = dx / len, uy = dy / len;
    return [a[0] + ux * k - uy * hgt * side, a[1] + uy * k + ux * hgt * side];
  }

  // ---------------------------------------------------------------- colour and path helpers
  const hex = c => { c = c.replace('#', ''); if (c.length === 3) c = c.replace(/./g, m => m + m); return [0, 2, 4].map(i => parseInt(c.slice(i, i + 2), 16)); };
  const toHex = v => '#' + v.map(n => Math.max(0, Math.min(255, Math.round(n))).toString(16).padStart(2, '0')).join('');
  const mix = (a, b, t) => { const A = hex(a), B = hex(b); return toHex(A.map((n, i) => n + (B[i] - n) * t)); };

  function draw(ctx, model, opts = {}) {
    const { facing = 1, driver = null, paint = c => c } = opts;
    const id = model.bike.art, s = SPEC[id];
    const P = c => (c[0] === '#' ? paint(c) : c);
    ctx.save();
    ctx.scale(facing, 1);
    ctx.lineCap = 'round'; ctx.lineJoin = 'round';

    // A path from [['M', x, y], ['L', x, y], ['Q', cx, cy, x, y], ['C', ...], ['Z']].
    const trace = cmds => {
      ctx.beginPath();
      let lo = Infinity, hi = -Infinity;
      for (const c of cmds) {
        for (let i = 2; i < c.length; i += 2) { lo = Math.min(lo, c[i]); hi = Math.max(hi, c[i]); }
        if (c[0] === 'M') ctx.moveTo(c[1], c[2]);
        else if (c[0] === 'L') ctx.lineTo(c[1], c[2]);
        else if (c[0] === 'Q') ctx.quadraticCurveTo(c[1], c[2], c[3], c[4]);
        else if (c[0] === 'C') ctx.bezierCurveTo(c[1], c[2], c[3], c[4], c[5], c[6]);
        else ctx.closePath();
      }
      return [lo, hi];
    };
    // Painted body panel: light on top, dark underneath, a thin dark edge.
    const body = (cmds, col, edge = true) => {
      const [lo, hi] = trace(cmds);
      const g = ctx.createLinearGradient(0, lo, 0, hi === lo ? lo + 1 : hi);
      g.addColorStop(0, P(mix(col, '#ffffff', 0.32))); g.addColorStop(0.45, P(col)); g.addColorStop(1, P(mix(col, '#000000', 0.38)));
      ctx.fillStyle = g; ctx.fill();
      if (edge) { ctx.strokeStyle = P(mix(col, '#000000', 0.68)); ctx.lineWidth = 0.8; ctx.stroke(); }
    };
    const strokePath = (cmds, w, col, edge = true) => {
      trace(cmds);
      if (edge) { ctx.strokeStyle = P(INK); ctx.lineWidth = w + 1.2; ctx.stroke(); trace(cmds); }
      ctx.strokeStyle = P(col); ctx.lineWidth = w; ctx.stroke();
    };
    // A round tube with a highlight along the top.
    const tube = (a, b, w, col, edge = true) => {
      ctx.lineCap = 'round';
      if (edge) { ctx.beginPath(); ctx.moveTo(a[0], a[1]); ctx.lineTo(b[0], b[1]); ctx.strokeStyle = P(INK); ctx.lineWidth = w + 1.2; ctx.stroke(); }
      ctx.beginPath(); ctx.moveTo(a[0], a[1]); ctx.lineTo(b[0], b[1]); ctx.strokeStyle = P(mix(col, '#000000', 0.18)); ctx.lineWidth = w; ctx.stroke();
      ctx.beginPath(); ctx.moveTo(a[0], a[1] - w * 0.14); ctx.lineTo(b[0], b[1] - w * 0.14); ctx.strokeStyle = P(mix(col, '#ffffff', 0.4)); ctx.lineWidth = Math.max(0.4, w * 0.34); ctx.stroke();
    };
    const disc = (c, r, col, edge = true) => {
      ctx.beginPath(); ctx.arc(c[0], c[1], r, 0, Math.PI * 2);
      const g = ctx.createRadialGradient(c[0] - r * 0.3, c[1] - r * 0.35, r * 0.1, c[0], c[1], r);
      g.addColorStop(0, P(mix(col, '#ffffff', 0.45))); g.addColorStop(1, P(mix(col, '#000000', 0.3)));
      ctx.fillStyle = g; ctx.fill();
      if (edge) { ctx.strokeStyle = P(INK); ctx.lineWidth = 0.7; ctx.stroke(); }
    };
    const rrect = (x, y, w, h, r, col) => body([['M', x + r, y], ['L', x + w - r, y], ['Q', x + w, y, x + w, y + r], ['L', x + w, y + h - r], ['Q', x + w, y + h, x + w - r, y + h], ['L', x + r, y + h], ['Q', x, y + h, x, y + h - r], ['L', x, y + r], ['Q', x, y, x + r, y], ['Z']], col);
    const ring = (c, r, w, col) => { ctx.beginPath(); ctx.arc(c[0], c[1], r, 0, Math.PI * 2); ctx.strokeStyle = P(col); ctx.lineWidth = w; ctx.stroke(); };
    const spring = (a, b, w, col, turns = 7) => {
      const dx = b[0] - a[0], dy = b[1] - a[1], len = Math.hypot(dx, dy) || 1, nx = -dy / len, ny = dx / len;
      ctx.beginPath(); ctx.moveTo(a[0], a[1]);
      for (let i = 1; i <= turns * 2; i++) { const t = i / (turns * 2), k = (i % 2 ? 1 : -1) * w; ctx.lineTo(a[0] + dx * t + nx * k, a[1] + dy * t + ny * k); }
      ctx.strokeStyle = P(col); ctx.lineWidth = Math.max(0.7, w * 0.55); ctx.stroke();
    };
    const wheel = (c, r, kind, ang = 0) => {
      const t = Math.max(2, r * (kind === 'moto' ? 0.27 : kind === 'fat' ? 0.32 : 0.2));
      // tyre
      ctx.beginPath(); ctx.arc(c[0], c[1], r, 0, Math.PI * 2);
      const tg = ctx.createRadialGradient(c[0], c[1], r - t, c[0], c[1], r);
      tg.addColorStop(0, P('#34343a')); tg.addColorStop(0.6, P('#1d1d21')); tg.addColorStop(1, P('#0f0f12'));
      ctx.fillStyle = tg; ctx.fill();
      if (kind === 'moto') {   // knobs, just a hint
        ctx.strokeStyle = P('#0b0b0d'); ctx.lineWidth = r * 0.07;
        for (let i = 0; i < 30; i++) { const a = (i / 30) * Math.PI * 2 + ang; ctx.beginPath(); ctx.arc(c[0], c[1], r - r * 0.05, a, a + 0.06); ctx.stroke(); }
      }
      ring(c, r - t * 0.45, 0.5, '#4a4a52');   // sidewall line
      // rim
      ctx.beginPath(); ctx.arc(c[0], c[1], r - t, 0, Math.PI * 2);
      const rg = ctx.createLinearGradient(c[0], c[1] - r, c[0], c[1] + r);
      rg.addColorStop(0, P('#f4f5f8')); rg.addColorStop(1, P('#8f95a3'));
      ctx.fillStyle = rg; ctx.fill();
      ring(c, r - t, Math.max(0.7, r * 0.06), '#cfd3dc');
      // spokes: thin and crossed
      ctx.strokeStyle = P('#7d828d'); ctx.lineWidth = Math.max(0.3, r * 0.022);
      const n = r > 8 ? 18 : 10, hubR = Math.max(1.4, r * 0.12);
      for (let i = 0; i < n; i++) {
        const a = (i / n) * Math.PI * 2 + ang, b = a + (i % 2 ? 0.55 : -0.55);
        ctx.beginPath(); ctx.moveTo(c[0] + Math.cos(b) * hubR, c[1] + Math.sin(b) * hubR); ctx.lineTo(c[0] + Math.cos(a) * (r - t - 0.4), c[1] + Math.sin(a) * (r - t - 0.4)); ctx.stroke();
      }
      if (r > 8) { ring(c, (r - t) * 0.5, Math.max(0.6, r * 0.05), '#767b86'); ring(c, (r - t) * 0.43, Math.max(0.5, r * 0.035), '#a6abb6'); }   // brake disc
      disc(c, hubR, '#9ea3ae');
      // a bright valve and a reflector on the rim, so you can see it turn
      disc([c[0] + Math.cos(ang + 2.2) * (r - t - 1), c[1] + Math.sin(ang + 2.2) * (r - t - 1)], Math.max(0.6, r * 0.05), '#e8e8f0', false);
      if (r < 13) disc([c[0] + Math.cos(ang - 0.6) * (r - t - 0.8), c[1] + Math.sin(ang - 0.6) * (r - t - 0.8)], Math.max(0.6, r * 0.05), '#ffb300', false);
      ctx.beginPath(); ctx.arc(c[0], c[1], r, 0, Math.PI * 2); ctx.strokeStyle = P(INK); ctx.lineWidth = 0.8; ctx.stroke();
    };

    let hip, foot, foot2 = null, hand, lean = 0.3, hr = 6.3;
    const A = [-s.wb / 2, -s.r], F = [s.wb / 2, -s.r];
    const spin = (opts.wheel || 0) * facing;
    const tr = TRAVEL[id] || [0, 0];
    const cf = Math.max(-0.6, Math.min(1.1, opts.susF || 0)) * tr[0], cr = Math.max(-0.6, Math.min(1.1, opts.susR || 0)) * tr[1];
    let Ab = A, Fb = F;      // the axles, as the body sees them
    // Everything drawn after this sits on the springs: it drops and tips with the squash.
    const mount = () => {
      const d = (cf + cr) / 2, th = (cf - cr) / s.wb, C = [0, -s.r * 1.6];
      ctx.translate(0, d); ctx.translate(C[0], C[1]); ctx.rotate(th); ctx.translate(-C[0], -C[1]);
      const inv = w => { const x = w[0] - C[0], y = w[1] - d - C[1], c = Math.cos(-th), n = Math.sin(-th); return [C[0] + x * c - y * n, C[1] + x * n + y * c]; };
      Ab = inv(A); Fb = inv(F);
    };

    if (s.kind === 'bicycle') {
      const R = s.r, e = !!s.ebike, fc = s.frame;
      const lerp = (a, b, t) => [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t];
      const BB = [-s.wb * 0.06, -R * 0.8];
      const S = [BB[0] - R * 0.42, -R * 2.0], Sp = [S[0] - R * 0.1, -R * 2.22];
      const H1 = [F[0] - R * 0.5, -R * 2.12], Hb = lerp(F, H1, 0.8), Ht = lerp(F, H1, 0.96);
      wheel(A, R, e ? 'fat' : 'thin', spin); wheel(F, R, e ? 'fat' : 'thin', spin); mount();
      // fenders
      const fen = (c, a0, a1) => strokePath([['M', c[0] + Math.cos(a0) * R * 1.07, c[1] + Math.sin(a0) * R * 1.07], ['Q', c[0] + Math.cos((a0 + a1) / 2) * R * 1.2, c[1] + Math.sin((a0 + a1) / 2) * R * 1.2, c[0] + Math.cos(a1) * R * 1.07, c[1] + Math.sin(a1) * R * 1.07]], 1.6, e ? '#2b2b31' : '#c5c9d2');
      fen(Ab, -2.9, -0.55); fen(Fb, -2.55, -0.25);
      // drivetrain
      ctx.strokeStyle = P('#2a2a2e'); ctx.lineWidth = 0.9;
      ctx.beginPath(); ctx.moveTo(BB[0], BB[1] - R * 0.17); ctx.lineTo(A[0], A[1] - R * 0.09); ctx.moveTo(BB[0], BB[1] + R * 0.17); ctx.lineTo(A[0], A[1] + R * 0.09); ctx.stroke();
      // frame
      tube(Ab, BB, 2.6, fc); tube(Ab, S, 2.1, fc);
      tube(BB, S, 3, fc);
      tube([S[0] + R * 0.05, -R * 1.93], Hb, 3, fc);
      if (e) { ctx.save(); const a = Math.atan2(Hb[1] - BB[1], Hb[0] - BB[0]); ctx.translate(BB[0], BB[1]); ctx.rotate(a); rrect(R * 0.25, -R * 0.2, Math.hypot(Hb[0] - BB[0], Hb[1] - BB[1]) - R * 0.55, R * 0.4, R * 0.15, '#17171c'); ctx.restore(); }
      else tube(BB, Hb, 3, fc);
      strokePath([['M', Fb[0], Fb[1]], ['Q', lerp(Fb, H1, 0.5)[0] + R * 0.05, lerp(Fb, H1, 0.5)[1], H1[0], H1[1]]], 2.4, e ? '#4a4a52' : '#b3b7c1');   // fork
      tube(S, Sp, 1.8, '#9a9ca6');
      // saddle
      body([['M', Sp[0] - R * 0.36, Sp[1] - 0.4], ['Q', Sp[0] - R * 0.3, Sp[1] - 2.2, Sp[0] - R * 0.05, Sp[1] - 2.0], ['Q', Sp[0] + R * 0.2, Sp[1] - 1.8, Sp[0] + R * 0.34, Sp[1] - 0.6], ['Q', Sp[0] + R * 0.2, Sp[1] + 0.9, Sp[0] - R * 0.1, Sp[1] + 0.9], ['Z']], '#26262b');
      // handlebar (swept back) and grip
      const Hs = [H1[0] - R * 0.08, H1[1] - R * 0.3];
      tube(H1, Hs, 2, '#33333a');
      const G = [Hs[0] - R * 0.32, Hs[1] + R * 0.1];
      strokePath([['M', Hs[0], Hs[1]], ['Q', Hs[0] - R * 0.05, Hs[1] - R * 0.28, Hs[0] - R * 0.26, Hs[1] - R * 0.12], ['L', G[0], G[1]]], 1.7, '#2b2b31');
      disc([G[0] - 0.2, G[1]], 1.9, '#18181c');
      tube(G, [G[0] + 3.2, G[1] - 1.8], 0.9, '#222', false);
      // crank, chainring, pedal
      const pd = [BB[0] + R * 0.34, BB[1] + R * 0.24];
      disc(BB, R * 0.2, '#b9bcc6');
      tube(BB, pd, 1.6, '#3a3a41', false);
      body([['M', pd[0] - R * 0.2, pd[1] - 0.6], ['L', pd[0] + R * 0.2, pd[1] - 0.6], ['L', pd[0] + R * 0.2, pd[1] + 0.8], ['L', pd[0] - R * 0.2, pd[1] + 0.8], ['Z']], '#2b2b31', false);
      // rear cog and derailleur
      disc(Ab, R * 0.12, '#b9bcc6'); tube([Ab[0] + 1, Ab[1] + R * 0.1], [Ab[0] + R * 0.22, Ab[1] + R * 0.36], 1.3, '#3a3a41', false); disc([Ab[0] + R * 0.24, Ab[1] + R * 0.4], 1.2, '#555');
      // lamps and lights
      disc([Hb[0] + R * 0.18, Hb[1] - R * 0.06], 2.1, '#fff0b8');
      disc([A[0] - R * 0.18, A[1] - R * 0.9], 1.4, '#e03030');
      if (e) { disc(Ab, R * 0.34, '#2a2a31'); disc([Hs[0] - 0.5, Hs[1] - 2.4], 1.6, '#111'); rrect(A[0] - R * 0.2, S[1] + R * 0.18, R * 0.7, R * 0.12, 1, '#2b2b31'); tube([BB[0] + R * 0.18, BB[1] - R * 0.42], [Hb[0] - R * 0.3, Hb[1] + R * 0.02], 0.9, '#43e07a', false); }
      else { rrect(A[0] - R * 0.3, S[1] + R * 0.2, R * 0.62, R * 0.1, 1, '#4b4e57'); disc([G[0] + 2, G[1] - 3.4], 1.2, '#d7b030'); }
      hip = [Sp[0] - R * 0.03, Sp[1] - 2.3]; foot = [pd[0], pd[1] - 1.8]; hand = G; lean = 0.62;
    } else if (s.kind === 'moto') {
      const r = s.r, wb = s.wb;
      const q = (x, y) => [-wb / 2 + x * r, -y * r];
      const Qm = (cx, cy, x, y) => ['Q', ...q(cx, cy), ...q(x, y)];
      const Cm = (a, b, c, d, e, f) => ['C', ...q(a, b), ...q(c, d), ...q(e, f)];
      const Mm = (x, y) => ['M', ...q(x, y)], Lm = (x, y) => ['L', ...q(x, y)];
      const wr = wb / r;
      const Ax = q(0, 1), Fx = q(wr, 1), Pv = q(1.5, 1.45);
      const Hd = q(wr - 0.78, 2.85), Bars = q(wr - 0.52, 3.45);
      const along = t => [Fx[0] + (Bars[0] - Fx[0]) * t, Fx[1] + (Bars[1] - Fx[1]) * t];
      const dir = (() => { const dx = Bars[0] - Fx[0], dy = Bars[1] - Fx[1], l = Math.hypot(dx, dy); return [dx / l, dy / l]; })();
      const nrm = [-dir[1], dir[0]];            // points forward
      const accent = s.accent || '#ffffff';
      wheel(Ax, r, 'moto', spin); wheel(Fx, r, 'moto', spin); mount();
      const Axb = Ab;
      const fdir = (() => { const dx = Bars[0] - Fx[0], dy = Bars[1] - Fx[1], l = Math.hypot(dx, dy); return [dx / l, dy / l]; })();
      const slide = (Fb[0] - Fx[0]) * fdir[0] + (Fb[1] - Fx[1]) * fdir[1];                 // how far the fork has gone in
      const Fxb = [Fx[0] + fdir[0] * slide, Fx[1] + fdir[1] * slide];
      // exhaust first so everything sits over it
      if (id === 'crf110') {
        strokePath([Mm(2.45, 1.0), Cm(2.9, 0.7, 1.3, 0.5, 0.75, 1.3), Lm(0.35, 1.95)], r * 0.2, '#b4b8c2');
        body([Mm(0.15, 2.1), Lm(0.55, 1.7), Lm(0.78, 1.9), Lm(0.35, 2.3), ['Z']], '#9a9ea9');
      }
      // swingarm (tapered) and chain
      { const top = [Axb[0], Axb[1] - r * 0.13], bot = [Axb[0], Axb[1] + r * 0.13], pt = q(1.5, 1.62), pb = q(1.55, 1.3);
        body([['M', ...top], ['Q', (top[0] + pt[0]) / 2, (top[1] + pt[1]) / 2 - r * 0.08, ...pt], ['L', ...pb], ['Q', (bot[0] + pb[0]) / 2, (bot[1] + pb[1]) / 2 + r * 0.08, ...bot], ['Z']], s.frame === '#101013' ? '#2a2a2f' : s.frame); }
      ctx.strokeStyle = P('#26262a'); ctx.lineWidth = r * 0.07; ctx.beginPath(); ctx.moveTo(Axb[0], Axb[1] - r * 0.14); ctx.lineTo(...q(1.7, 1.2)); ctx.stroke();
      // rear shock with a coil
      { const low = [Axb[0] + (q(1.5, 1.45)[0] - Axb[0]) * 0.78, Axb[1] + (q(1.5, 1.45)[1] - Axb[1]) * 0.78 - r * 0.1];
        tube(low, q(0.95, 2.2), r * 0.16, '#2b2b30', false);
        spring(low, q(1.0, 2.1), r * 0.11, '#ffb300', 6); }
      // frame
      tube(Hd, q(1.5, 1.5), r * 0.22, s.frame);
      tube(q(1.05, 2.15), q(1.5, 1.5), r * 0.18, s.frame);
      // engine / battery
      if (s.battery) {
        body([Mm(1.5, 2.5), Qm(2.0, 2.62, 2.8, 2.55), Qm(2.95, 2.5, 2.9, 2.35), Lm(2.8, 1.0), Qm(2.78, 0.85, 2.6, 0.85), Lm(1.9, 0.85), Qm(1.62, 0.9, 1.55, 1.2), ['Z']], s.body);
        strokePath([Mm(1.5, 2.5), Qm(2.0, 2.62, 2.8, 2.55), Qm(2.95, 2.5, 2.9, 2.35), Lm(2.8, 1.0)], r * 0.1, s.frame, false);
        disc(q(1.7, 1.1), r * 0.24, '#6d727d');
        tube(q(2.9, 2.45), Hd, r * 0.24, s.frame);
      } else {
        body([Mm(1.65, 1.65), Qm(2.0, 1.78, 2.5, 1.7), Qm(2.62, 1.2, 2.55, 0.9), Qm(2.0, 0.7, 1.7, 0.85), Qm(1.55, 1.2, 1.65, 1.65), ['Z']], '#4d4e57');
        body([Mm(1.9, 1.7), Lm(2.4, 1.76), Lm(2.4, 2.25), Lm(1.9, 2.15), ['Z']], '#383941');   // cylinder
        disc(q(1.8, 1.05), r * 0.2, '#9aa0ab');
        tube(q(2.5, 0.72), q(1.55, 0.7), r * 0.12, '#7a7e89', false);                           // skid plate
      }
      // rear mudguard / tail
      body([Mm(0.12, 2.35), Cm(0.5, 2.38, 1.0, 2.25, 1.3, 2.0), Lm(1.32, 1.78), Cm(0.9, 1.88, 0.6, 1.9, 0.38, 2.0), Qm(0.18, 2.1, 0.12, 2.35), ['Z']], s.body);
      // tank and shrouds
      body([Mm(1.85, 2.15), Cm(2.2, 2.55, 2.8, 2.78, 3.25, 2.68), Cm(3.45, 2.55, 3.4, 2.15, 3.1, 1.85), Cm(2.8, 1.6, 2.3, 1.55, 2.0, 1.7), Qm(1.8, 1.9, 1.85, 2.15), ['Z']], s.battery ? s.frame : s.body);
      strokePath([Mm(1.95, 2.25), Cm(2.4, 2.55, 2.85, 2.65, 3.2, 2.58)], r * 0.07, accent, false);
      strokePath([Mm(2.0, 1.95), Cm(2.4, 2.1, 2.9, 2.12, 3.15, 2.0)], r * 0.05, accent, false);
      // seat
      body([Mm(0.5, 2.12), Cm(1.0, 2.2, 1.7, 2.27, 2.4, 2.34), Qm(2.52, 2.2, 2.4, 2.02), Cm(1.7, 1.9, 1.0, 1.82, 0.62, 1.8), Qm(0.42, 1.9, 0.5, 2.12), ['Z']], s.seat);
      // front end: forks, fender, plate, light, bars
      tube(along(0.4), along(0.94), r * 0.2, '#d4d7de');                                              // the stanchions stay up
      tube(Fxb, [along(0.52)[0] + fdir[0] * slide, along(0.52)[1] + fdir[1] * slide], r * 0.3, s.fork);   // the lower legs slide over them
      tube(along(0.88), along(0.99), r * 0.34, '#2b2b30', false);
      { const a = along(0.64), b = along(0.9), o = r * 0.42; body([['M', a[0], a[1]], ['Q', a[0] + nrm[0] * o * 1.1, a[1] + nrm[1] * o * 1.1, b[0] + nrm[0] * o, b[1] + nrm[1] * o], ['L', b[0], b[1]], ['Z']], s.body);
        disc([along(0.78)[0] + nrm[0] * o * 0.55, along(0.78)[1] + nrm[1] * o * 0.55], r * 0.11, '#ffffff', false); }
      strokePath([['M', Fxb[0] + Math.cos(-2.25) * r * 1.2, Fxb[1] + Math.sin(-2.25) * r * 1.2], ['Q', Fxb[0] + Math.cos(-1.62) * r * 1.38, Fxb[1] + Math.sin(-1.62) * r * 1.38, Fxb[0] + Math.cos(-0.95) * r * 1.2, Fxb[1] + Math.sin(-0.95) * r * 1.2]], r * 0.17, s.body);
      strokePath([['M', Bars[0], Bars[1]], ['Q', Bars[0] - r * 0.18, Bars[1] - r * 0.08, Bars[0] - r * 0.5, Bars[1] + r * 0.06]], r * 0.11, '#2a2a2e');
      disc([Bars[0] - r * 0.5, Bars[1] + r * 0.06], r * 0.1, '#111');
      tube(Bars, [Bars[0] - r * 0.4, Bars[1] + r * 0.3], r * 0.05, '#333', false);
      disc([Fxb[0] - r * 0.18, Fxb[1] - r * 0.47], r * 0.12, '#e03030');         // brake caliper
      disc(q(0.1, 2.12), r * 0.07, '#ff3030', false);        // tail light
      tube(q(2.05, 0.82), q(2.4, 0.82), r * 0.12, '#55555d', false);   // footpeg
      hip = [q(1.55, 2.4)[0], q(1.55, 2.4)[1] - 1.2]; foot = [q(2.2, 0.82)[0], q(2.2, 0.82)[1] - 1.2]; hand = [Bars[0] - r * 0.42, Bars[1]]; lean = 0.3;
    } else if (s.kind === 'moped') {
      const a = (x, y) => [(x - 80) * 0.36 * BIG, (y - 151) * 0.36 * BIG];
      const Ar = a(24, 130), Fr = a(138, 126);
      const shell = '#8c1f22', dark = '#2a2a30';
      const pa = (arr) => arr.map(p => p.length === 2 ? ['L', ...a(...p)] : p.length === 4 ? ['Q', ...a(p[0], p[1]), ...a(p[2], p[3])] : ['C', ...a(p[0], p[1]), ...a(p[2], p[3]), ...a(p[4], p[5])]);
      wheel(Ar, s.r, 'thin', spin); wheel(Fr, s.r, 'thin', spin); mount();
      tube(Ab, a(54, 128), 3.2, '#2b2b30');                                           // engine
      // rear body: one smooth shell
      body([['M', ...a(6, 108)], ...pa([[14, 96, 30, 90], [50, 82, 76, 88], [82, 98, 84, 112], [88, 128, 80, 134], [60, 140, 38, 136], [24, 134, 18, 126], [10, 120, 6, 108]]), ['Z']], shell);
      strokePath([['M', ...a(14, 106)], ['Q', ...a(48, 96), ...a(80, 112)]], 0.7, '#c97a7a', false);
      // floor and leg shield / steering column
      body([['M', ...a(80, 120)], ['L', ...a(106, 122)], ['L', ...a(108, 136)], ['Q', ...a(90, 140), ...a(80, 136)], ['Z']], shell);
      body([['M', ...a(96, 128)], ['C', ...a(94, 108), ...a(100, 92), ...a(106, 78)], ['L', ...a(104, 62)], ['L', ...a(120, 64)], ['C', ...a(128, 84), ...a(130, 110), ...a(122, 130)], ['Q', ...a(110, 136), ...a(96, 128)], ['Z']], shell);
      strokePath([['M', ...a(100, 112)], ['Q', ...a(108, 86), ...a(110, 70)]], 1, '#d9dae0', false);
      body([['M', ...a(30, 80)], ['Q', ...a(54, 76), ...a(77, 80)], ['Q', ...a(82, 86), ...a(80, 90)], ['L', ...a(30, 92)], ['Q', ...a(26, 86), ...a(30, 80)], ['Z']], '#2c2c33');   // seat
      tube(Fb, a(118, 66), 2.4, '#55565f');
      body([['M', ...a(100, 56)], ['Q', ...a(116, 48), ...a(132, 58)], ['L', ...a(131, 70)], ['Q', ...a(116, 74), ...a(104, 68)], ['Z']], dark);   // headset
      disc(a(129, 62), 2.8, '#fff3c4');
      strokePath([['M', ...a(110, 54)], ['Q', ...a(102, 50), ...a(96, 52)]], 1.8, '#26262b');
      tube(a(108, 55), a(100, 38), 0.9, '#2a2a2e', false); disc(a(98, 36), 2.5, '#c8ccd5');   // mirror
      strokePath([['M', Fb[0] + Math.cos(-2.8) * s.r * 1.12, Fb[1] + Math.sin(-2.8) * s.r * 1.12], ['Q', Fb[0] + Math.cos(-1.9) * s.r * 1.4, Fb[1] + Math.sin(-1.9) * s.r * 1.4, Fb[0] + Math.cos(-0.7) * s.r * 1.12, Fb[1] + Math.sin(-0.7) * s.r * 1.12]], 2.2, shell);
      body([['M', ...a(2, 96)], ['L', ...a(24, 86)], ['L', ...a(26, 90)], ['L', ...a(6, 100)], ['Z']], '#2b2b30');   // rack
      disc(a(8, 106), 1.6, '#ff3a3a', false); disc(a(130, 92), 1.6, '#ffb300', false);
      tube(a(32, 139), a(60, 141), 2.2, '#b5b9c3');                                   // exhaust
      hip = a(50, 80); foot = a(92, 122); hand = a(98, 52); lean = 0.12;
    } else {            // kick scooters
      const r = s.r, wb = s.wb;
      const deckY = -(r + 3.6);
      const Dn = [F[0] - r * 2.3, deckY], Sb = [F[0] - r * 0.7, -r * 1.6], T = [Sb[0] - 3.2, -s.h];
      wheel(A, r, s.big ? 'fat' : 'thin', spin); wheel(F, r, s.big ? 'fat' : 'thin', spin); mount();
      strokePath([['M', Ab[0] + Math.cos(-2.95) * r * 1.2, Ab[1] + Math.sin(-2.95) * r * 1.2], ['Q', Ab[0] + Math.cos(-1.9) * r * 1.5, Ab[1] + Math.sin(-1.9) * r * 1.5, Ab[0] + Math.cos(-0.5) * r * 1.2, Ab[1] + Math.sin(-0.5) * r * 1.2]], 1.7, '#34343a');   // rear fender
      // deck
      body([['M', A[0] + r * 0.4, deckY - 2.3], ['L', Dn[0], deckY - 2.3], ['Q', Dn[0] + 2.4, deckY - 2.2, Dn[0] + 3.4, deckY - 0.4], ['L', Dn[0] + 3, deckY + 1.8], ['L', A[0] + r * 0.4, deckY + 2.2], ['Q', A[0] - 0.5, deckY, A[0] + r * 0.4, deckY - 2.3], ['Z']], s.deck);
      strokePath([['M', A[0] + r * 1.4, deckY - 1.2], ['L', Dn[0] - 1.5, deckY - 1.2]], 0.9, '#1c1c20', false);    // grip tape
      strokePath([['M', A[0] + r * 0.6, deckY + 1.2], ['L', Dn[0] + 1, deckY + 1.2]], 0.8, s.accent, false);
      tube(Dn, Sb, 3, s.deck);
      tube(Fb, Sb, 2.3, '#7a7b84');                                                  // fork
      strokePath([['M', Sb[0], Sb[1]], ['L', T[0], T[1]]], 2.4, '#4c4d56');          // stem
      body([['M', Sb[0] - 3.4, Sb[1] - 10], ['L', Sb[0] + 1.4, Sb[1] - 10], ['L', Sb[0] + 1.4, Sb[1] - 4.5], ['L', Sb[0] - 3.4, Sb[1] - 4.5], ['Z']], '#26262c');   // folding clamp
      strokePath([['M', T[0] - 1, T[1]], ['L', T[0] + 3.4, T[1]]], 2.4, '#222227');   // bar seen from the side
      disc([T[0] + 3.6, T[1]], 1.9, s.accent);
      body([['M', T[0] - 2, T[1] + 1.6], ['L', T[0] + 2, T[1] + 1.6], ['L', T[0] + 2, T[1] + 4.6], ['L', T[0] - 2, T[1] + 4.6], ['Z']], '#15151a');   // display
      disc([F[0] - 1.2, Sb[1] - 3.4], 1.6, '#fff3c4'); disc([A[0] - r * 1.25, deckY + 1.4], 1.3, '#e03030', false);
      if (s.big) { spring([Ab[0] + 0.8, Ab[1] - 1.5], [Ab[0] + 0.8, deckY + 2], 1.8, s.accent, 5); spring([Fb[0] - 0.8, Fb[1] - 1.5], [Fb[0] - 0.8, Sb[1] + 3], 1.8, s.accent, 5); }
      foot = [Dn[0] - r * 1.0, deckY - 3.2]; foot2 = [A[0] + r * 3.1, deckY - 3.2];
      hip = [(foot[0] + foot2[0]) / 2 + 1, deckY - 25]; hand = [T[0] + 2, T[1]]; lean = 0.05;
    }

    // -- the stick figure
    if (driver) {
      // the same proportions as the player's figure, drawn the same way (hollow head, thin line)
      const torso = 15.5, upper = 8.6, fore = 8.6, thigh = 11.5, shin = 11.5;
      // lean forward until the hand can reach the bars
      let neck = null, sh = null;
      for (let l = lean; l < 1.3; l += 0.04) {
        neck = [hip[0] + Math.sin(l) * torso, hip[1] - Math.cos(l) * torso];
        sh = [neck[0] - Math.sin(l) * 2.6, neck[1] + Math.cos(l) * 2.6];
        if (Math.hypot(hand[0] - sh[0], hand[1] - sh[1]) <= upper + fore - 0.5) break;
      }
      const head = [neck[0] + (neck[0] - hip[0]) / torso * (hr + 0.65), neck[1] + (neck[1] - hip[1]) / torso * (hr + 0.65)];
      const knee = limb(hip, foot, thigh, shin, -1), elbow = limb(sh, hand, upper, fore, 1);
      const parts = [[neck, hip], [hip, knee, foot], [sh, elbow, hand]];
      if (foot2) parts.unshift([hip, limb(hip, foot2, thigh, shin, -1), foot2]);
      const stroke = (pts, col, wd) => { ctx.strokeStyle = col; ctx.lineWidth = wd; ctx.beginPath(); ctx.moveTo(pts[0][0], pts[0][1]); for (let i = 1; i < pts.length; i++) ctx.lineTo(pts[i][0], pts[i][1]); ctx.stroke(); };
      for (const pts of parts) stroke(pts, driver, 2.6);
      ctx.strokeStyle = driver; ctx.lineWidth = 2.6; ctx.beginPath(); ctx.arc(head[0], head[1], hr, 0, Math.PI * 2); ctx.stroke();
    }
    ctx.restore();
  }

  return { BIKES, draw, MPH };
})();
