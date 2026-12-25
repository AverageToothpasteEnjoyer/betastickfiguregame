// What each plane looks like and how it flies, plus how to draw it.
const PlaneModels = (() => {
  const U = 14;   // game units per metre of aircraft

  // length, body = fuselage width, fin = tail height, gear = leg height,
  // engine = engine width (all metres). speed/takeoff/accel are game units a second; speed.js says
  // what those are in mph. `pace` (1 unless set) scales gravity and the crash limits with them, so a
  // quicker plane still handles the same way. The jets are quicker than Story Mode's little props.
  const MODELS = [
    { name: 'Boeing 737-800',   length: 39.5, body: 3.9, fin: 7,   gear: 2.2, engine: 2.0, tip: 'blended',  nose: 'boeing', speed: 1350,  takeoff: 630, accel: 195, seats: 189 },
    { name: 'Boeing 737 MAX 8', length: 39.5, body: 3.9, fin: 7,   gear: 2.4, engine: 2.4, tip: 'split',    nose: 'boeing', speed: 1380,  takeoff: 630, accel: 210, chevrons: true, seats: 178 },
    { name: 'Boeing 757-200',   length: 47.3, body: 3.9, fin: 8,   gear: 3.5, engine: 2.6, tip: 'none',     nose: 'sharp',  speed: 1410,  takeoff: 645, accel: 233, seats: 200 },
    { name: 'Boeing 767-300',   length: 54.9, body: 5.0, fin: 9,   gear: 3.0, engine: 2.8, tip: 'blended',  nose: 'boeing', speed: 1350,  takeoff: 660, accel: 180, bogie: true, seats: 269 },
    { name: 'Airbus A320',      length: 37.6, body: 4.0, fin: 7,   gear: 2.4, engine: 2.2, tip: 'blended',  nose: 'airbus', speed: 1335,  takeoff: 615, accel: 203, seats: 180 },
    { name: 'Airbus A330-300',  length: 63.7, body: 5.6, fin: 10,  gear: 3.2, engine: 3.0, tip: 'short',    nose: 'airbus', speed: 1350,  takeoff: 675, accel: 165, bogie: true, seats: 300 },
    { name: 'Airbus A380',      length: 72.7, body: 7.4, fin: 13,  gear: 4.0, engine: 3.0, tip: 'fence',    nose: 'airbus', speed: 1320,  takeoff: 690, accel: 143,  bogie: true, quad: true, decks: 2, seats: 555 },
    { name: 'Gulfstream G650',  length: 30.4, body: 2.8, fin: 5,   gear: 1.8, engine: 1.8, tip: 'blended',  nose: 'sharp',  speed: 1575, takeoff: 540, accel: 270, rear: true, seats: 16 },
    { name: 'Learjet 75',       length: 17.7, body: 2.2, fin: 3.2, gear: 1.3, engine: 1.2, tip: 'blended',  nose: 'sharp',  speed: 1500, takeoff: 495, accel: 300, rear: true, seats: 9 },
    // Story Mode's own little propeller planes: Sal's old crop duster, and Milo's homemade Tin Goose.
    { name: 'Crop Duster',      length: 10.5, body: 1.9, fin: 2.6, gear: 1.2, engine: 1.0, tip: 'none', nose: 'prop', prop: true, story: true, speed: 760, takeoff: 240, accel: 190, seats: 2, colors: { body: '#f2c12e', tail: '#c0392b', stripe: '#c0392b' } },
    { name: 'Tin Goose',        length: 9.2,  body: 1.8, fin: 2.4, gear: 1.1, engine: 0.9, tip: 'none', nose: 'prop', prop: true, story: true, speed: 700, takeoff: 225, accel: 170, seats: 2, colors: { body: '#b8c0c8', tail: '#2c6fbb', stripe: '#e67e22' }, patches: true },
  ];

  for (const m of MODELS) m.pace = m.story ? 1 : 1.5;

  // Every plane wears the same plain paint.
  const PLAIN = { body: '#f4f4f6', tail: '#7d8590', stripe: '#7d8590' };

  // Measurements in game units. y is negative upward, 0 = bottom of the wheels.
  function size(model) {
    const length = model.length * U;
    const height = model.body * U * 1.35;   // a bit chunkier than life, so it reads well
    const bottom = -model.gear * U;
    return { length, height, bottom, top: bottom - height };
  }

  // Draw facing right, centred on x = 0. `paint` applies the map's lighting.
  function draw(ctx, model, { facing, gearDown, stripped, paint, line }) {
    const { length: L, height: D, bottom, top } = size(model);
    const T = model.fin * U, E = model.engine * U;
    const at = f => f * L;   // position along the plane: -0.5 tail, 0.5 nose

    ctx.save();
    ctx.scale(facing, 1);
    ctx.strokeStyle = line;
    ctx.lineWidth = 2;
    ctx.lineJoin = 'round';

    const fill = color => { ctx.fillStyle = paint(color); ctx.fill(); ctx.stroke(); };
    const PAINT = model.colors || PLAIN;
    const shape = (points, color) => {
      ctx.beginPath();
      for (const [x, y] of points) ctx.lineTo(x, y);
      ctx.closePath();
      fill(color);
    };
    const circle = (x, y, r, color) => {
      ctx.beginPath();
      ctx.arc(x, y, r, 0, Math.PI * 2);
      fill(color);
    };

    if (gearDown) {
      const r = Math.max(5, Math.min(D * 0.13, -bottom * 0.4));
      for (const [x, wheels] of [[at(0.35), 1], [at(-0.06), model.bogie ? 2 : 1]]) {
        ctx.beginPath();
        ctx.moveTo(x, bottom - 4);
        ctx.lineTo(x, -r);
        ctx.stroke();
        for (let i = 0; i < wheels; i++) circle(x + (i - (wheels - 1) / 2) * r * 2.2, -r, r, '#333338');
      }
    }

    // Tail fin.
    const finTop = top - T;
    shape([[at(-0.29), top + 3], [at(-0.45), finTop], [at(-0.52), finTop], [at(-0.47), top + D * 0.2]], PAINT.tail);

    // Fuselage.
    const noseStart = at(0.5) - D * 1.2;
    const bodyPath = () => {
      ctx.beginPath();
      ctx.moveTo(at(-0.5), top + D * 0.18);
      ctx.lineTo(at(-0.31), top);
      ctx.lineTo(noseStart, top);
      if (model.nose === 'airbus') {
        ctx.bezierCurveTo(at(0.5) - D * 0.3, top, at(0.5), top + D * 0.3, at(0.5), top + D * 0.6);
        ctx.bezierCurveTo(at(0.5), top + D * 0.9, at(0.5) - D * 0.4, bottom, noseStart, bottom);
      } else {
        const tip = top + D * (model.nose === 'sharp' ? 0.72 : 0.62);
        ctx.quadraticCurveTo(at(0.5) - D * 0.45, top + D * 0.05, at(0.5), tip);
        ctx.quadraticCurveTo(at(0.5) - D * 0.1, bottom, noseStart, bottom);
      }
      ctx.lineTo(at(-0.22), bottom);
      ctx.lineTo(at(-0.5), top + D * 0.38);
      ctx.closePath();
    };
    bodyPath();
    fill(PAINT.body);

    // Stripe, clipped to the fuselage.
    ctx.save();
    bodyPath();
    ctx.clip();
    ctx.fillStyle = paint(PAINT.stripe);
    ctx.fillRect(at(-0.5), top + D * 0.66, L, D * 0.09);
    ctx.restore();

    // Passenger windows, doors and cockpit.
    const rows = model.prop ? [] : model.decks === 2 ? [0.3, 0.52] : [0.47];
    ctx.fillStyle = paint('#3d4a63');
    const gap = model.rear ? 26 : 13;
    for (const row of rows) {
      for (let x = at(-0.27); x < noseStart - D * 0.2; x += gap) {
        ctx.fillRect(x, top + D * row, model.rear ? 10 : 5, Math.max(5, D * 0.09));
      }
    }
    ctx.lineWidth = 1.5;
    if (!model.prop) for (const x of [at(-0.31), noseStart]) ctx.strokeRect(x, top + D * 0.36, Math.max(8, D * 0.14), D * 0.36);
    ctx.lineWidth = 2;
    shape([[at(0.5) - D * 0.78, top + D * 0.2], [at(0.5) - D * 0.42, top + D * 0.25],
           [at(0.5) - D * 0.23, top + D * 0.42], [at(0.5) - D * 0.8, top + D * 0.42]], '#3d4a63');

    // Tailplane: on top of the fin for private jets, low on the body otherwise.
    if (model.rear) {
      shape([[at(-0.43), finTop], [at(-0.55), finTop - 3], [at(-0.57), finTop + 4], [at(-0.48), finTop + 7]], '#c9ced6');
    } else {
      const y = top + D * 0.3;
      shape([[at(-0.36), y], [at(-0.5), y - D * 0.04], [at(-0.53), y + D * 0.08], [at(-0.45), y + D * 0.12]], '#c9ced6');
    }

    if (stripped) {   // wreckage: wing and engines have come off
      ctx.restore();
      return;
    }

    if (model.prop) {
      if (model.patches) for (const [fx, fy, c] of [[-0.18, 0.3, '#e67e22'], [0.05, 0.55, '#2e8b57'], [0.2, 0.25, '#c0392b']]) { ctx.fillStyle = paint(c); ctx.fillRect(at(fx), top + D * fy, D * 0.4, D * 0.28); ctx.strokeRect(at(fx), top + D * fy, D * 0.4, D * 0.28); }
      shape([[at(0.2), top - 2], [at(-0.12), top - 2], [at(-0.16), top - D * 0.22], [at(0.22), top - D * 0.22]], PAINT.tail);   // the wing, up on top
      ctx.beginPath(); ctx.moveTo(at(0.1), top - 2); ctx.lineTo(at(0.02), top + D * 0.6); ctx.stroke();   // its strut
      const hub = at(0.5) + 3, spin = Math.sin(performance.now() / 18);
      circle(hub, top + D * 0.62, D * 0.12, '#3a3d45');
      ctx.lineWidth = 3; ctx.beginPath(); ctx.moveTo(hub, top + D * 0.62 - D * 0.75 * spin); ctx.lineTo(hub, top + D * 0.62 + D * 0.75 * spin); ctx.stroke();
      ctx.restore();
      return;
    }

    // Wing, with its tip device.
    const rootY = bottom - D * 0.24, tipX = at(-0.15), tipY = bottom + D * 0.02;
    shape([[at(0.11), rootY], [tipX + at(0.045), tipY], [tipX, tipY], [at(-0.05), rootY]], '#c9ced6');
    const h = D * 0.42, w = at(0.025);
    if (model.tip === 'blended' || model.tip === 'split') {
      shape([[tipX, tipY], [tipX - w, tipY - h], [tipX - w + 7, tipY - h], [tipX + w, tipY]], PAINT.tail);
    }
    if (model.tip === 'split') {
      shape([[tipX, tipY], [tipX - w * 0.7, tipY + h * 0.35], [tipX + w, tipY]], PAINT.tail);
    }
    if (model.tip === 'short') {
      shape([[tipX, tipY], [tipX - w * 0.5, tipY - h * 0.5], [tipX + w, tipY]], PAINT.tail);
    }
    if (model.tip === 'fence') {
      shape([[tipX - w * 0.4, tipY - h * 0.35], [tipX + w, tipY], [tipX - w * 0.4, tipY + h * 0.25]], PAINT.tail);
    }

    // Engines.
    const engine = (x, y, d) => {
      const len = d * 1.7;
      ctx.beginPath();
      ctx.moveTo(x - len / 2, y - d * 0.32);
      if (model.chevrons) {
        for (let i = 1; i <= 4; i++) ctx.lineTo(x - len / 2 + (i % 2 ? 6 : 0), y - d * 0.32 + d * 0.16 * i);
      } else {
        ctx.lineTo(x - len / 2, y + d * 0.32);
      }
      ctx.quadraticCurveTo(x, y + d * 0.55, x + len / 2, y + d * 0.45);
      ctx.quadraticCurveTo(x + len / 2 + d * 0.15, y, x + len / 2, y - d * 0.45);
      ctx.quadraticCurveTo(x, y - d * 0.55, x - len / 2, y - d * 0.32);
      fill(model.rear ? PAINT.tail : '#e9ebef');
      ctx.beginPath();
      ctx.ellipse(x + len / 2 - 2, y, d * 0.1, d * 0.38, 0, 0, Math.PI * 2);
      fill('#3a3d45');
    };
    if (model.rear) {
      engine(at(-0.3), top + D * 0.22, E);
    } else {
      if (model.quad) engine(at(-0.06), bottom - D * 0.02, E * 0.9);
      engine(at(0.08), bottom + E * 0.08, E);
    }

    ctx.restore();
  }

  return { MODELS, size, draw };
})();
