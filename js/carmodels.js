// Real cars, drawn from the side. Sizes are the real lengths and heights in
// metres; speeds and prices are game numbers (units per second, dollars).
const CarModels = (() => {
  const U = 30;   // game units per metre (people are 60 units, so about 1.8 m)

  // Silhouettes, each from the rear (x = 0) to the front (x = 1), y = 0 at the
  // ground and y = 1 at the roof. `glass` are the windows.
  const SHAPES = {
    sedan: {
      body: [[0, .26], [0, .52], [.06, .58], [.26, .62], [.36, 1], [.64, 1], [.80, .64], [.95, .57], [1, .46], [1, .26]],
      glass: [[[.30, .64], [.38, .94], [.49, .94], [.49, .64]], [[.52, .64], [.52, .94], [.62, .94], [.72, .64]]],
    },
    hatch: {
      body: [[0, .26], [0, .62], [.05, .80], [.18, .98], [.62, 1], [.78, .70], [.95, .60], [1, .46], [1, .26]],
      glass: [[[.12, .68], [.20, .92], [.44, .92], [.44, .68]], [[.47, .68], [.47, .92], [.62, .92], [.74, .68]]],
    },
    coupe: {
      body: [[0, .26], [0, .58], [.10, .64], [.34, .68], [.48, 1], [.68, .98], [.84, .66], [.97, .60], [1, .46], [1, .26]],
      glass: [[[.40, .70], [.50, .94], [.64, .93], [.76, .68]]],
    },
    sports: {
      body: [[0, .28], [0, .56], [.10, .72], [.30, .96], [.55, 1], [.78, .70], [.96, .60], [1, .46], [1, .28]],
      glass: [[[.30, .76], [.38, .92], [.56, .94], [.72, .72]]],
    },
    wedge: {
      body: [[0, .30], [0, .58], [.18, .70], [.42, .98], [.60, 1], [.86, .62], [1, .50], [1, .30]],
      glass: [[[.44, .72], [.50, .92], [.60, .94], [.78, .66]]],
    },
    suv: {
      body: [[0, .24], [0, .90], [.04, 1], [.66, 1], [.80, .64], [.96, .58], [1, .44], [1, .24]],
      glass: [[[.08, .66], [.08, .92], [.30, .92], [.30, .66]], [[.33, .66], [.33, .92], [.55, .92], [.55, .66]], [[.58, .66], [.60, .92], [.64, .92], [.74, .66]]],
    },
    jeep: {
      body: [[0, .22], [0, 1], [.62, 1], [.70, .66], [.98, .62], [1, .50], [1, .22]],
      glass: [[[.06, .68], [.06, .94], [.30, .94], [.30, .68]], [[.34, .68], [.34, .94], [.56, .94], [.62, .68]]],
    },
    pickup: {
      body: [[0, .30], [0, .62], [.40, .62], [.40, .98], [.66, .98], [.80, .66], [.96, .62], [1, .46], [1, .30]],
      glass: [[[.43, .68], [.43, .92], [.58, .92], [.69, .68]]],
    },
    van: {
      body: [[0, .24], [0, 1], [.74, 1], [.90, .72], [1, .60], [1, .24]],
      glass: [[[.50, .72], [.50, .92], [.68, .92], [.68, .72]], [[.72, .70], [.74, .94], [.82, .94], [.90, .70]]],
    },
    bus: {
      body: [[0, .18], [0, 1], [.97, 1], [1, .94], [1, .18]],
      glass: [],   // a row of windows is drawn in code
    },
  };

  // top = top speed, accel = how hard it pulls, hp = how much it can take,
  // price = what it costs new (0 = never for sale), value = what it fetches when sold.
  const MODELS = [
    { id: 'beetle',   maker: 'Volkswagen', name: 'Beetle',         shape: 'hatch',  L: 4.08, H: 1.50, r: .30, wheels: [.19, .78], top: 430, accel: 190, hp: 90,  price: 200 },
    { id: 'corolla',  maker: 'Toyota',     name: 'Corolla',        shape: 'sedan',  L: 4.63, H: 1.43, r: .31, wheels: [.20, .79], top: 500, accel: 250, hp: 100, price: 300 },
    { id: 'civic',    maker: 'Honda',      name: 'Civic',          shape: 'sedan',  L: 4.67, H: 1.41, r: .31, wheels: [.20, .79], top: 540, accel: 290, hp: 100, price: 350 },
    { id: 'mini',     maker: 'Mini',       name: 'Cooper',         shape: 'hatch',  L: 3.86, H: 1.41, r: .29, wheels: [.19, .79], top: 520, accel: 300, hp: 85,  price: 380 },
    { id: 'transit',  maker: 'Ford',       name: 'Transit',        shape: 'van',    L: 5.98, H: 2.06, r: .35, wheels: [.18, .80], top: 430, accel: 200, hp: 130, price: 500 },
    { id: 'f150',     maker: 'Ford',       name: 'F-150',          shape: 'pickup', L: 5.89, H: 1.96, r: .40, wheels: [.19, .80], top: 520, accel: 260, hp: 140, price: 600 },
    { id: 'wrangler', maker: 'Jeep',       name: 'Wrangler',       shape: 'jeep',   L: 4.33, H: 1.84, r: .38, wheels: [.17, .82], top: 440, accel: 250, hp: 130, price: 650 },
    { id: 'tahoe',    maker: 'Chevrolet',  name: 'Tahoe',          shape: 'suv',    L: 5.18, H: 1.93, r: .39, wheels: [.18, .80], top: 500, accel: 240, hp: 150, price: 800 },
    { id: 'mustang',  maker: 'Ford',       name: 'Mustang GT',     shape: 'coupe',  L: 4.78, H: 1.40, r: .34, wheels: [.19, .80], top: 720, accel: 400, hp: 110, price: 1400 },
    { id: 'model3',   maker: 'Tesla',      name: 'Model 3',        shape: 'sedan',  L: 4.69, H: 1.44, r: .33, wheels: [.20, .79], top: 650, accel: 420, hp: 110, price: 1800 },
    { id: '911',      maker: 'Porsche',    name: '911',            shape: 'sports', L: 4.52, H: 1.30, r: .33, wheels: [.19, .80], top: 800, accel: 480, hp: 105, price: 3500 },
    { id: '488',      maker: 'Ferrari',    name: '488 GTB',        shape: 'wedge',  L: 4.57, H: 1.21, r: .33, wheels: [.19, .80], top: 900, accel: 560, hp: 100, price: 6000 },
    { id: 'huracan',  maker: 'Lamborghini', name: 'Huracán',       shape: 'wedge',  L: 4.52, H: 1.17, r: .33, wheels: [.19, .80], top: 940, accel: 580, hp: 100, price: 6500 },
    // Never for sale, but you will see them around town.
    { id: 'taxi',     maker: 'Ford',       name: 'Crown Victoria taxi', shape: 'sedan', L: 5.38, H: 1.45, r: .33, wheels: [.19, .80], top: 480, accel: 250, hp: 110, price: 0, value: 90, color: '#f2c12e', roofSign: true },
    { id: 'police',   maker: 'Ford',       name: 'Crown Victoria police car', shape: 'sedan', L: 5.4, H: 1.45, r: .33, wheels: [.19, .80], top: 640, accel: 430, hp: 170, price: 0, value: 180, color: '#f4f4f6', police: true },
    { id: 'bus',      maker: 'Blue Bird',  name: 'school bus',     shape: 'bus',    L: 12.0, H: 3.20, r: .50, wheels: [.14, .84], top: 340, accel: 130, hp: 260, price: 0, value: 150, color: '#f2b705' },
  ];
  for (const m of MODELS) {
    m.length = m.L * U;
    m.height = m.H * U;
    m.radius = m.r * U;
    m.title = `${m.maker} ${m.name}`;
    m.value = m.value ?? Math.round(m.price * 0.4);
  }
  const byId = Object.fromEntries(MODELS.map(m => [m.id, m]));

  const COLORS = ['#c0392b', '#2c6fbb', '#e6e6ea', '#26262b', '#2e8b57', '#7f8c8d', '#8e44ad', '#e67e22', '#c9b037'];

  // Common models turn up more often on the road than supercars.
  const COMMON = [['corolla', 6], ['civic', 5], ['beetle', 2], ['mini', 3], ['transit', 2], ['f150', 3], ['wrangler', 2], ['tahoe', 2],
    ['mustang', 1.5], ['model3', 1.5], ['taxi', 2], ['911', 0.4], ['488', 0.2], ['huracan', 0.2], ['bus', 0.5]];

  // Draw facing right with its rear wheel's ground point at x = -L/2 and the
  // wheels on y = 0. `paint` applies the map's lighting.
  // opts: color, facing, wheel (spin angle), lights, driver (colour or null), paint, line, charred.
  function draw(ctx, model, opts = {}) {
    const { color = model.color ?? '#2c6fbb', facing = 1, wheel = 0, lights = true, driver = null, paint = c => c, line = '#222' } = opts;
    const L = model.length, H = model.height, r = model.radius;
    const shape = SHAPES[model.shape];
    const px = nx => nx * L - L / 2, py = ny => -ny * H;

    ctx.save();
    ctx.scale(facing, 1);
    ctx.lineJoin = 'round';
    ctx.strokeStyle = line;
    ctx.lineWidth = 2;

    const poly = (points, fill) => {
      ctx.beginPath();
      points.forEach(([nx, ny], i) => (i ? ctx.lineTo(px(nx), py(ny)) : ctx.moveTo(px(nx), py(ny))));
      ctx.closePath();
      ctx.fillStyle = fill;
      ctx.fill();
      ctx.stroke();
    };

    // Wheel arches, then the body.
    ctx.fillStyle = paint('#1d1d20');
    for (const w of model.wheels) {
      ctx.beginPath();
      ctx.arc(px(w), -r, r * 1.18, Math.PI, 0);
      ctx.fill();
    }
    poly(shape.body, paint(color));

    // Police livery: black doors, and a light bar on the roof that flashes red and blue.
    if (model.police) {
      ctx.fillStyle = paint('#1b1b20');
      ctx.beginPath();
      ctx.moveTo(px(0.27), py(0.30)); ctx.lineTo(px(0.75), py(0.30)); ctx.lineTo(px(0.75), py(0.47)); ctx.lineTo(px(0.27), py(0.47));
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
      ctx.fillStyle = '#ffffff';
      ctx.font = 'bold 7px sans-serif';
      ctx.textAlign = 'center';
      ctx.save();
      ctx.translate(px(0.51), py(0.34));
      ctx.scale(facing, 1);   // keep the lettering the right way round
      ctx.fillText('POLICE', 0, 0);
      ctx.restore();
    }

    // Windows, or a row of them on a bus.
    const glass = paint('#cfe9f7');
    if (model.shape === 'bus') {
      for (let nx = 0.06; nx < 0.92; nx += 0.085) {
        ctx.fillStyle = glass;
        ctx.fillRect(px(nx), py(0.90), 0.062 * L, 0.26 * H);
        ctx.strokeRect(px(nx), py(0.90), 0.062 * L, 0.26 * H);
      }
      ctx.fillStyle = paint('#26262b');
      ctx.fillRect(px(0.895), py(0.18) - 2, 0.04 * L, 0.0 * H);
    } else {
      for (const g of shape.glass) poly(g, glass);
    }
    if (model.shape === 'pickup') {
      ctx.fillStyle = paint('#222');
      ctx.fillRect(px(0.02), py(0.64), 0.36 * L, 0.04 * H);          // the open bed
    }
    // Door lines and handle.
    ctx.lineWidth = 1.2;
    ctx.beginPath();
    for (const nx of model.shape === 'bus' ? [0.88] : [0.52]) { ctx.moveTo(px(nx), py(0.62)); ctx.lineTo(px(nx), py(0.30)); }
    ctx.stroke();
    ctx.lineWidth = 2;

    // Bumpers, lights.
    ctx.fillStyle = paint('#33343a');
    ctx.fillRect(px(0.985), py(0.34), 0.03 * L, 0.10 * H);
    ctx.fillRect(px(-0.015), py(0.34), 0.03 * L, 0.10 * H);
    ctx.fillStyle = lights ? '#fff6b0' : paint('#d8d8d0');
    ctx.fillRect(px(0.945), py(0.50), 0.055 * L, 0.07 * H);
    ctx.fillStyle = '#d6322e';
    ctx.fillRect(px(0), py(0.52), 0.04 * L, 0.07 * H);
    if (model.police) {
      const red = opts.siren === 0, blue = opts.siren === 1;
      ctx.fillStyle = red ? '#ff2a2a' : paint('#5a2a2a');
      ctx.fillRect(px(0.45), py(1) - 7, 0.045 * L, 7);
      ctx.fillStyle = blue ? '#2a6bff' : paint('#2a3a5a');
      ctx.fillRect(px(0.495), py(1) - 7, 0.045 * L, 7);
      if (red || blue) {
        ctx.fillStyle = red ? 'rgba(255, 42, 42, 0.30)' : 'rgba(42, 107, 255, 0.30)';
        ctx.beginPath();
        ctx.arc(px(red ? 0.47 : 0.52), py(1) - 4, 16, 0, Math.PI * 2);
        ctx.fill();
      }
    }
    if (model.roofSign) {
      ctx.fillStyle = '#fff';
      ctx.fillRect(px(0.46), py(1) - 7, 0.08 * L, 7);
      ctx.strokeRect(px(0.46), py(1) - 7, 0.08 * L, 7);
    }

    // The driver: a head and an arm on the wheel.
    if (driver) {
      const hx = px(model.shape === 'bus' ? 0.88 : model.shape === 'van' ? 0.62 : 0.50), hy = py(model.shape === 'bus' ? 0.74 : 0.80);
      ctx.strokeStyle = driver;
      ctx.fillStyle = paint(color);
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.arc(hx, hy, 5.5, 0, Math.PI * 2);
      ctx.stroke();
      ctx.beginPath();
      ctx.moveTo(hx, hy + 6); ctx.lineTo(hx + 7, hy + 14);
      ctx.stroke();
      ctx.strokeStyle = line;
    }

    // Wheels, spinning.
    for (const w of model.wheels) {
      const cx = px(w), cy = -r;
      ctx.fillStyle = '#18181b';
      ctx.beginPath();
      ctx.arc(cx, cy, r, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
      ctx.fillStyle = paint('#c4c8cf');
      ctx.beginPath();
      ctx.arc(cx, cy, r * 0.58, 0, Math.PI * 2);
      ctx.fill();
      ctx.lineWidth = 1.2;
      ctx.beginPath();
      for (let i = 0; i < 5; i++) {
        const a = wheel * facing + (i * Math.PI * 2) / 5;
        ctx.moveTo(cx, cy);
        ctx.lineTo(cx + Math.cos(a) * r * 0.56, cy + Math.sin(a) * r * 0.56);
      }
      ctx.stroke();
      ctx.lineWidth = 2;
    }
    ctx.restore();
  }

  // A little picture of a car for the dealership list.
  function thumbnail(canvas, model, color) {
    const ctx = canvas.getContext('2d');
    ctx.clearRect(0, 0, canvas.width, canvas.height);
    const scale = Math.min((canvas.width - 14) / model.length, (canvas.height - 10) / model.height);
    ctx.save();
    ctx.translate(canvas.width / 2, canvas.height - 6);
    ctx.scale(scale, scale);
    draw(ctx, model, { color, lights: false });
    ctx.restore();
  }

  return { U, MODELS, byId, COLORS, COMMON, draw, thumbnail };
})();
