// Real cars, drawn from the side. Sizes are the real lengths and heights in
// metres; speeds and prices are game numbers (units per second, dollars).
const CarModels = (() => {
  const U = 30;   // game units per metre (people are 60 units, so about 1.8 m)

  // One side view per car, rear (x = 0) to front (x = 1), y = 0 at the ground and
  // y = 1 at the roof. In `top`, [x, y] is a straight line and [cx, cy, x, y] a
  // curve; it runs from the bottom of the rear bumper over to the front one. The
  // underside and wheel arches are added when drawing.
  //   glass  windows (same point format)     doors  door seams (x positions)
  //   seat   where the driver's head is      rim    wheel style
  //   head / tail  lamps [x, y, width, height, round?]
  const BODIES = {
    beetle: {
      sill: .22, rim: 'cap', doors: [.37, .66], seat: [.55, .76], head: [.945, .56, .04, .09, true], tail: [.012, .46, .025, .12],
      top: [[0, .26], [.00, .50, .07, .60], [.12, .97, .43, 1], [.66, 1.01, .73, .68], [.90, .66, .97, .50], [1, .40, 1, .26]],
      glass: [[[.19, .65], [.23, .90, .41, .93], [.41, .65]], [[.45, .65], [.45, .93], [.61, .94, .68, .65]]],
      fenders: true,
    },
    corolla: {
      sill: .21, rim: 'spoke', doors: [.34, .52, .70], seat: [.58, .76], head: [.93, .50, .06, .08], tail: [.005, .55, .05, .09],
      top: [[0, .28], [0, .55], [.02, .66, .10, .66], [.22, .68], [.33, .98, .47, 1], [.60, 1.01, .73, .68], [.93, .61, .98, .50], [1, .42, 1, .26]],
      glass: [[[.27, .68], [.35, .92, .50, .93], [.50, .68]], [[.53, .68], [.53, .93], [.63, .93, .70, .68]]],
    },
    civic: {
      sill: .20, rim: 'spoke', doors: [.33, .51, .69], seat: [.57, .75], head: [.925, .48, .07, .06], tail: [.005, .58, .07, .07],
      top: [[0, .28], [0, .58], [.01, .70, .08, .70], [.16, .71], [.34, 1.02, .50, 1], [.62, .99, .76, .66], [.95, .56, .99, .46], [1, .40, 1, .24]],
      glass: [[[.23, .71], [.36, .94, .50, .93], [.50, .68]], [[.53, .68], [.53, .93], [.63, .91, .72, .66]]],
      crease: [.04, .50, .96, .44],
    },
    mini: {
      sill: .21, rim: 'spoke', doors: [.34, .66], seat: [.56, .76], head: [.94, .54, .035, .11, true], tail: [.008, .50, .035, .16],
      top: [[0, .26], [0, .62], [.04, .66], [.09, 1], [.62, 1], [.66, 1], [.74, .66], [.95, .64, .98, .50], [1, .40, 1, .26]],
      glass: [[[.13, .66], [.15, .88], [.40, .88], [.40, .66]], [[.44, .66], [.44, .88], [.62, .88], [.70, .66]]],
      roof: '#f1f1f1',
    },
    transit: {
      sill: .18, rim: 'steel', doors: [.42, .68, .86], seat: [.76, .74], head: [.955, .43, .035, .09], tail: [.004, .50, .02, .24],
      top: [[0, .22], [0, .92], [0, 1, .07, 1], [.66, 1], [.76, .99, .88, .68], [.97, .59, .99, .48], [1, .22]],
      glass: [[[.69, .62], [.69, .90], [.77, .90], [.86, .66], [.85, .62]]],
      crease: [.02, .45, .97, .45],
    },
    f150: {
      sill: .28, rim: 'steel', doors: [.42, .56, .70], seat: [.63, .78], head: [.955, .50, .04, .09], tail: [.003, .46, .022, .14],
      top: [[0, .32], [0, .65], [.37, .65], [.39, .66], [.41, .96], [.42, 1, .47, 1], [.64, 1], [.69, .99, .77, .70], [.97, .66], [1, .62], [1, .30]],
      glass: [[[.43, .70], [.44, .93], [.55, .93], [.55, .70]], [[.58, .70], [.58, .93], [.66, .93], [.74, .70]]],
      bed: true,
    },
    wrangler: {
      sill: .27, rim: 'chunky', doors: [.36, .60], seat: [.52, .77], head: [.93, .52, .03, .09, true], tail: [.004, .50, .025, .12],
      top: [[0, .30], [0, .96], [.02, 1], [.60, 1], [.62, .98], [.66, .66], [.96, .62], [.98, .54], [1, .30]],
      glass: [[[.05, .70], [.05, .93], [.33, .93], [.33, .70]], [[.38, .68], [.38, .93], [.58, .93], [.62, .68]]],
      spare: true, flares: true, grille: true,
    },
    tahoe: {
      sill: .23, rim: 'chunky', doors: [.34, .52, .70], seat: [.60, .76], head: [.95, .48, .045, .11], tail: [.004, .60, .025, .22],
      top: [[0, .27], [0, .88], [.01, .99, .09, 1], [.62, 1], [.68, .99, .76, .68], [.94, .64], [1, .60, 1, .46], [1, .24]],
      glass: [[[.05, .68], [.07, .92], [.27, .92], [.27, .68]], [[.30, .68], [.30, .92], [.51, .92], [.51, .68]], [[.55, .68], [.55, .92], [.65, .92], [.73, .68]]],
      rails: [.12, .60],
    },
    mustang: {
      sill: .21, rim: 'star', doors: [.40, .66], seat: [.55, .75], head: [.93, .48, .06, .07], tail: [.004, .58, .022, .14],
      top: [[0, .30], [0, .66], [.04, .70], [.15, .67], [.33, .80, .46, .99], [.52, 1.02, .62, .97], [.72, .70], [.90, .66, .98, .56], [1, .44, 1, .24]],
      glass: [[[.34, .73], [.47, .93, .59, .92], [.69, .69], [.66, .69]]],
      crease: [.08, .46, .94, .52],
    },
    model3: {
      sill: .20, rim: 'aero', doors: [.34, .52, .69], seat: [.58, .75], head: [.93, .46, .055, .05], tail: [.006, .57, .055, .06],
      top: [[0, .28], [0, .56], [.01, .68, .12, .69], [.34, 1.05, .52, 1], [.66, .96, .77, .65], [.95, .55, .99, .44], [1, .36, 1, .22]],
      glass: [[[.24, .70], [.38, .97, .52, .93], [.52, .68]], [[.54, .68], [.54, .93], [.65, .91, .74, .65]]],
    },
    modelS: {
      sill: .20, rim: 'aero', doors: [.33, .50, .68], seat: [.57, .75], head: [.93, .46, .055, .05], tail: [.006, .58, .06, .05],
      top: [[0, .28], [0, .58], [.02, .70, .14, .70], [.30, 1.02, .46, 1], [.62, 1, .76, .65], [.95, .55, .99, .44], [1, .36, 1, .22]],
      glass: [[[.22, .71], [.32, .95, .47, .93], [.47, .69]], [[.50, .69], [.50, .93], [.62, .92, .71, .66]]],
    },
    cybertruck: {
      sill: .26, rim: 'aero', doors: [.40, .70], seat: [.56, .76], head: [.95, .52, .045, .04], tail: [.003, .62, .03, .04],
      top: [[0, .30], [0, .66], [.20, .70], [.52, 1], [.60, 1], [1, .56], [1, .30]],
      glass: [[[.44, .75], [.54, .94], [.60, .94], [.78, .75]]],
      crease: [.04, .46, .96, .46],
    },
    camry: {
      sill: .21, rim: 'spoke', doors: [.34, .52, .70], seat: [.58, .76], head: [.93, .50, .06, .07], tail: [.005, .58, .06, .07],
      top: [[0, .28], [0, .58], [.02, .67, .12, .68], [.24, .69], [.35, .99, .50, 1], [.62, 1, .74, .67], [.94, .60, .99, .49], [1, .40, 1, .26]],
      glass: [[[.28, .69], [.36, .93, .50, .93], [.50, .69]], [[.53, .69], [.53, .93], [.64, .92, .71, .67]]],
      crease: [.05, .50, .95, .46],
    },
    prius: {
      sill: .21, rim: 'aero', doors: [.34, .52, .70], seat: [.56, .76], head: [.93, .48, .06, .06], tail: [.004, .62, .03, .12],
      top: [[0, .28], [0, .60], [.03, .80, .14, .90], [.30, 1.03, .46, 1], [.64, .98, .76, .66], [.95, .56, .99, .46], [1, .38, 1, .24]],
      glass: [[[.17, .78], [.25, .94, .42, .93], [.42, .70]], [[.45, .70], [.45, .93], [.58, .92, .69, .66]]],
    },
    rav4: {
      sill: .23, rim: 'spoke', doors: [.33, .58], seat: [.56, .77], head: [.94, .50, .05, .08], tail: [.004, .60, .025, .16],
      top: [[0, .27], [0, .84], [.02, .98, .10, 1], [.58, 1], [.66, .99, .76, .68], [.95, .62, 1, .54], [1, .40], [1, .24]],
      glass: [[[.07, .70], [.09, .92], [.30, .92], [.31, .70]], [[.34, .70], [.34, .92], [.56, .92], [.66, .70]]],
      rails: [.12, .56],
    },
    tacoma: {
      ...{
      sill: .28, rim: 'chunky', doors: [.42, .56, .70], seat: [.63, .78], head: [.955, .50, .04, .09], tail: [.003, .46, .022, .14],
      top: [[0, .32], [0, .65], [.37, .65], [.39, .66], [.41, .96], [.42, 1, .47, 1], [.64, 1], [.69, .99, .77, .70], [.97, .66], [1, .62], [1, .30]],
      glass: [[[.43, .70], [.44, .93], [.55, .93], [.55, .70]], [[.58, .70], [.58, .93], [.66, .93], [.74, .70]]],
      bed: true, grille: true,
      },
    },
    supra: {
      sill: .21, rim: 'star', doors: [.40, .66], seat: [.55, .75], head: [.92, .48, .06, .06], tail: [.004, .60, .05, .05],
      top: [[0, .30], [0, .62], [.04, .70], [.20, .70], [.34, .86, .45, .98], [.55, 1.02, .62, .96], [.76, .68], [.92, .62, .98, .54], [1, .44, 1, .26]],
      glass: [[[.36, .74], [.46, .93, .58, .92], [.70, .69]]],
      crease: [.08, .46, .94, .50],
    },
    camaro: {
      sill: .21, rim: 'star', doors: [.40, .66], seat: [.55, .75], head: [.92, .48, .06, .05], tail: [.004, .58, .04, .06],
      top: [[0, .30], [0, .66], [.05, .72], [.22, .70], [.38, .84, .50, .97], [.58, 1, .66, .93], [.78, .68], [.92, .62, .98, .52], [1, .42, 1, .24]],
      glass: [[[.38, .75], [.49, .92, .60, .90], [.72, .69]]],
      crease: [.08, .46, .94, .50],
    },
    '911': {
      sill: .22, rim: 'star', doors: [.41, .66], seat: [.55, .74], head: [.905, .50, .05, .10, true], tail: [.006, .55, .08, .05],
      top: [[0, .30], [0, .50], [.03, .66], [.20, .70, .38, .94], [.50, 1.04, .62, .96], [.72, .72], [.86, .64, .93, .62], [1, .54, 1, .30]],
      glass: [[[.33, .72], [.45, .93, .58, .93], [.66, .88, .70, .71]]],
      vents: [.07, .60],
    },
    '488': {
      sill: .21, rim: 'star', doors: [.40, .66], seat: [.56, .76], head: [.875, .52, .09, .05], tail: [.004, .58, .03, .09, true],
      top: [[0, .32], [0, .64], [.05, .72], [.26, .72], [.40, .84], [.52, 1.04, .66, .93], [.76, .68], [.92, .58, .99, .44], [1, .26]],
      glass: [[[.45, .74], [.54, .93, .65, .90], [.74, .68]]],
      scoop: [.28, .44], spoiler: false,
    },
    huracan: {
      sill: .21, rim: 'y', doors: [.40, .64], seat: [.57, .74], head: [.89, .42, .08, .05], tail: [.004, .60, .05, .05],
      top: [[0, .34], [0, .66], [.04, .74], [.28, .76], [.47, .99], [.62, 1], [.82, .63], [1, .38], [1, .24]],
      glass: [[[.46, .78], [.52, .92], [.61, .93], [.77, .67]]],
      scoop: [.25, .40], wing: true, crease: [.06, .46, .98, .34],
    },
    jesko: {
      sill: .20, rim: 'y', doors: [.46, .70], seat: [.52, .78], head: [.90, .40, .09, .04], tail: [.004, .50, .05, .04],
      top: [[0, .34], [0, .55], [.08, .62], [.30, .80, .44, .98], [.52, 1.04, .62, .98], [.80, .66], [.96, .56, 1, .40], [1, .24]],
      glass: [[[.37, .81], [.46, .95, .56, .95], [.71, .70]]],
      scoop: [.30, .48], wing: true, crease: [.06, .42, .98, .33],
    },
    bmw330: {
      sill: .21, rim: 'star', doors: [.34, .52, .70], seat: [.58, .76], head: [.93, .50, .06, .06], tail: [.005, .58, .05, .06], kidney: true,
      top: [[0, .28], [0, .60], [.02, .67, .12, .68], [.26, .69], [.37, .98, .50, 1], [.62, 1, .74, .68], [.94, .60, .99, .48], [1, .40, 1, .26]],
      glass: [[[.30, .70], [.38, .93, .50, .93], [.50, .70]], [[.53, .70], [.53, .93], [.64, .92, .71, .68]]],
      crease: [.05, .48, .95, .46],
    },
    m2: {
      sill: .20, rim: 'star', doors: [.40, .66], seat: [.56, .75], head: [.93, .48, .06, .06], tail: [.005, .58, .05, .06], kidney: true, flares: true,
      top: [[0, .29], [0, .64], [.03, .70], [.22, .70], [.36, .96, .48, 1], [.62, 1, .72, .70], [.93, .62, .99, .50], [1, .40, 1, .24]],
      glass: [[[.34, .72], [.44, .93, .56, .93], [.68, .70]]],
      crease: [.06, .46, .95, .48],
    },
    m3: {
      sill: .19, rim: 'star', doors: [.34, .52, .70], seat: [.58, .76], head: [.93, .48, .06, .06], tail: [.005, .58, .05, .06], kidney: true, flares: true,
      top: [[0, .28], [0, .62], [.02, .70, .12, .71], [.26, .71], [.37, .98, .50, 1], [.62, 1, .74, .68], [.94, .60, .99, .47], [1, .38, 1, .24]],
      glass: [[[.30, .71], [.38, .93, .50, .93], [.50, .71]], [[.53, .71], [.53, .93], [.64, .92, .71, .69]]],
      crease: [.05, .46, .95, .44],
    },
    m5: {
      sill: .20, rim: 'star', doors: [.34, .52, .70], seat: [.58, .76], head: [.93, .48, .06, .06], tail: [.004, .58, .06, .06], kidney: true, flares: true,
      top: [[0, .28], [0, .62], [.02, .70, .12, .71], [.27, .71], [.38, .97, .51, 1], [.63, 1, .75, .69], [.94, .61, .99, .48], [1, .39, 1, .24]],
      glass: [[[.31, .71], [.39, .93, .51, .93], [.51, .71]], [[.54, .71], [.54, .93], [.65, .92, .72, .69]]],
      crease: [.04, .47, .96, .44],
    },
    taxi: {
      sill: .21, rim: 'cap', doors: [.34, .52, .70], seat: [.58, .76], head: [.95, .49, .042, .10], tail: [.004, .53, .03, .14],
      top: [[0, .28], [0, .60], [.02, .66], [.21, .67], [.30, .97], [.34, 1, .42, 1], [.60, 1], [.66, 1, .74, .67], [.97, .62], [1, .54], [1, .26]],
      glass: [[[.27, .67], [.33, .92], [.49, .92], [.49, .67]], [[.53, .67], [.53, .92], [.64, .92], [.71, .67]]],
      checker: true,
    },
    bus: {
      sill: .17, rim: 'steel', doors: [], seat: [.885, .72], head: [.975, .32, .018, .06, true], tail: [.003, .34, .012, .08],
      top: [[0, .20], [0, .94], [0, 1, .04, 1], [.84, 1], [.88, 1, .89, .92], [.91, .62], [.98, .58], [1, .52], [1, .18]],
      glass: [],   // the row of windows is drawn in code
    },
  };
  BODIES.police = { ...BODIES.taxi, checker: false, rim: 'steel' };

  // mph = top speed (the shared scale in speed.js turns it into `top`), accel = how hard it pulls, hp = how much it can take,
  // price = what it costs new (0 = never for sale), value = what it fetches when sold.
  const MODELS = [
    { id: 'beetle',   maker: 'Volkswagen', name: 'Beetle',          L: 4.08, H: 1.50, r: .30, wheels: [.19, .78], mph: 80, accel: 190, hp: 90,  price: 200 },
    { id: 'corolla',  maker: 'Toyota',     name: 'Corolla',         L: 4.63, H: 1.43, r: .31, wheels: [.20, .79], mph: 93, accel: 250, hp: 100, price: 300 },
    { id: 'civic',    maker: 'Honda',      name: 'Civic',           L: 4.67, H: 1.41, r: .31, wheels: [.20, .79], mph: 101, accel: 290, hp: 100, price: 350 },
    { id: 'mini',     maker: 'Mini',       name: 'Cooper',          L: 3.86, H: 1.41, r: .29, wheels: [.19, .79], mph: 97, accel: 300, hp: 85,  price: 380 },
    { id: 'transit',  maker: 'Ford',       name: 'Transit',           L: 5.98, H: 2.06, r: .35, wheels: [.18, .80], mph: 80, accel: 200, hp: 130, price: 500 },
    { id: 'f150',     maker: 'Ford',       name: 'F-150',          L: 5.89, H: 1.96, r: .40, wheels: [.19, .80], mph: 97, accel: 260, hp: 140, price: 600 },
    { id: 'wrangler', maker: 'Jeep',       name: 'Wrangler',         L: 4.33, H: 1.84, r: .38, wheels: [.17, .82], mph: 82, accel: 250, hp: 130, price: 650 },
    { id: 'tahoe',    maker: 'Chevrolet',  name: 'Tahoe',             L: 5.18, H: 1.93, r: .39, wheels: [.18, .80], mph: 93, accel: 240, hp: 150, price: 800 },
    { id: 'mustang',  maker: 'Ford',       name: 'Mustang GT',      L: 4.78, H: 1.40, r: .34, wheels: [.19, .80], mph: 134, accel: 400, hp: 110, price: 1400 },
    { id: 'model3',   maker: 'Tesla',      name: 'Model 3',         L: 4.69, H: 1.44, r: .33, wheels: [.20, .79], mph: 121, accel: 420, hp: 110, price: 1800 },
    { id: 'prius',    maker: 'Toyota',     name: 'Prius',           L: 4.60, H: 1.47, r: .31, wheels: [.20, .79], mph: 89, accel: 240, hp: 100, price: 450 },
    { id: 'camry',    maker: 'Toyota',     name: 'Camry',           L: 4.88, H: 1.45, r: .32, wheels: [.20, .79], mph: 101, accel: 270, hp: 105, price: 480 },
    { id: 'tacoma',   maker: 'Toyota',     name: 'Tacoma',          L: 5.39, H: 1.79, r: .38, wheels: [.19, .80], mph: 95, accel: 250, hp: 135, price: 620 },
    { id: 'rav4',     maker: 'Toyota',     name: 'RAV4',            L: 4.60, H: 1.69, r: .35, wheels: [.20, .79], mph: 97, accel: 250, hp: 125, price: 700 },
    { id: 'camaro',   maker: 'Chevrolet',  name: 'Camaro SS',       L: 4.78, H: 1.35, r: .34, wheels: [.19, .80], mph: 136, accel: 410, hp: 115, price: 1500 },
    { id: 'bmw330', maker: 'BMW',        name: '330i',           L: 4.71, H: 1.43, r: .32, wheels: [.20, .79], mph: 119, accel: 360, hp: 105, price: 1700 },
    { id: 'm2',      maker: 'BMW',        name: 'M2',             L: 4.58, H: 1.41, r: .33, wheels: [.19, .80], mph: 142, accel: 450, hp: 108, price: 2500 },
    { id: 'm3',      maker: 'BMW',        name: 'M3',             L: 4.80, H: 1.43, r: .33, wheels: [.19, .80], mph: 149, accel: 480, hp: 108, price: 3200 },
    { id: 'm5',      maker: 'BMW',        name: 'M5',             L: 5.09, H: 1.47, r: .33, wheels: [.19, .80], mph: 157, accel: 500, hp: 118, price: 3800 },
    { id: 'supra',    maker: 'Toyota',     name: 'GR Supra',        L: 4.38, H: 1.29, r: .33, wheels: [.19, .80], mph: 144, accel: 460, hp: 105, price: 2600 },
    { id: 'modelS',   maker: 'Tesla',      name: 'Model S',         L: 4.98, H: 1.44, r: .33, wheels: [.20, .79], mph: 134, accel: 520, hp: 115, price: 2800 },
    { id: 'cybertruck', maker: 'Tesla',    name: 'Cybertruck',      L: 5.68, H: 1.91, r: .40, wheels: [.19, .81], mph: 130, accel: 480, hp: 170, price: 3000 },
    { id: '911',      maker: 'Porsche',    name: '911',            L: 4.52, H: 1.30, r: .33, wheels: [.19, .80], mph: 149, accel: 480, hp: 105, price: 3500 },
    { id: '488',      maker: 'Ferrari',    name: '488 GTB',         L: 4.57, H: 1.21, r: .33, wheels: [.19, .80], mph: 168, accel: 560, hp: 100, price: 6000 },
    { id: 'huracan',  maker: 'Lamborghini', name: 'Huracán',        L: 4.52, H: 1.17, r: .33, wheels: [.19, .80], mph: 175, accel: 580, hp: 100, price: 6500 },
    { id: 'jesko',    maker: 'Koenigsegg', name: 'Jesko',           L: 4.61, H: 1.20, r: .33, wheels: [.18, .80], mph: 186, accel: 640, hp: 95,  price: 9000 },
    ...BikeModels.BIKES,
    // Never for sale, but you will see them around town.
    { id: 'taxi',     maker: 'Ford',       name: 'Crown Victoria taxi', L: 5.38, H: 1.45, r: .33, wheels: [.19, .80], mph: 89, accel: 250, hp: 110, price: 0, value: 90, color: '#f2c12e', roofSign: true },
    { id: 'police',   maker: 'Ford',       name: 'Crown Victoria police car', L: 5.4, H: 1.45, r: .33, wheels: [.19, .80], mph: 119, accel: 430, hp: 170, price: 0, value: 180, color: '#f4f4f6', police: true },
    { id: 'bus',      maker: 'Blue Bird',  name: 'school bus',        L: 12.0, H: 3.20, r: .50, wheels: [.14, .84], mph: 63, accel: 130, hp: 260, price: 0, value: 150, color: '#f2b705' },
  ];
  for (const m of MODELS) {
    m.length = m.L * U;
    m.height = m.H * U;
    m.radius = m.r * U;
    m.title = `${m.maker} ${m.name}`;
    m.top = Math.round(Speed.units(m.mph));
    m.value = m.value ?? Math.round(m.price * 0.4);
    m.body = BODIES[m.id];
  }
  // Four-wheel drive and low-gear grunt: these can pull away on a steep or icy hill, ordinary cars cannot.
  const HILL_CLIMBERS = { wrangler: 1, tacoma: 1, f150: 0.9, tahoe: 0.9, cybertruck: 0.8, rav4: 0.6, modelS: 0.3 };
  for (const [id, crawl] of Object.entries(HILL_CLIMBERS)) Object.assign(MODELS.find(m => m.id === id), { awd: true, crawl });
  const byId = Object.fromEntries(MODELS.map(m => [m.id, m]));

  const COLORS = ['#c0392b', '#2c6fbb', '#e6e6ea', '#26262b', '#2e8b57', '#7f8c8d', '#8e44ad', '#e67e22', '#c9b037'];

  // Common models turn up more often on the road than supercars.
  const COMMON = [['corolla', 6], ['civic', 5], ['beetle', 2], ['mini', 3], ['transit', 2], ['f150', 3], ['wrangler', 2], ['tahoe', 2],
    ['mustang', 1.5], ['model3', 1.5], ['modelS', 0.8], ['cybertruck', 0.4], ['camry', 4], ['prius', 3], ['rav4', 3], ['tacoma', 2], ['camaro', 1], ['supra', 0.6], ['bmw330', 1.2], ['m2', 0.4], ['m3', 0.3], ['m5', 0.25], ['jesko', 0.1], ['taxi', 2], ['911', 0.4], ['488', 0.2], ['huracan', 0.2], ['bus', 0.5],
    ['pedal', 0.6], ['scooter19', 0.5], ['jetson', 0.3], ['ebike30', 0.4], ['moped', 0.8], ['g4', 0.2], ['soleil', 0.2]];

  // Rim styles: [spokes, spoke width, rim size] (both as shares of the wheel radius).
  const RIMS = {
    spoke: [7, .12, .66], star: [5, .17, .70], y: [5, .22, .72], aero: [5, .34, .70],
    cap: [0, 0, .60], steel: [8, .09, .56], chunky: [6, .18, .58],
  };

  function drawWheel(ctx, cx, r, style, angle, paint, line) {
    const circle = (radius, fill) => {
      ctx.beginPath();
      ctx.arc(cx, -r, radius, 0, Math.PI * 2);
      ctx.fillStyle = fill;
      ctx.fill();
    };
    const [spokes, width, size] = RIMS[style];
    const rim = r * size;
    circle(r, '#17171a');
    ctx.strokeStyle = line;
    ctx.lineWidth = 1;
    ctx.stroke();
    circle(r * .84, '#27272c');                        // tyre wall
    circle(rim, paint('#c9ced6'));
    if (spokes) {
      circle(rim * .82, paint('#3a3d44'));
      ctx.strokeStyle = paint('#c9ced6');
      ctx.lineCap = 'round';
      ctx.lineWidth = r * width;
      ctx.beginPath();
      for (let i = 0; i < spokes; i++) {
        const a = angle + (i * Math.PI * 2) / spokes;
        const x = Math.cos(a), y = Math.sin(a);
        ctx.moveTo(cx, -r);
        if (style === 'y') {
          ctx.lineTo(cx + x * rim * .45, -r + y * rim * .45);
          for (const side of [-.32, .32]) {
            ctx.moveTo(cx + x * rim * .45, -r + y * rim * .45);
            ctx.lineTo(cx + Math.cos(a + side) * rim * .84, -r + Math.sin(a + side) * rim * .84);
          }
        } else {
          ctx.lineTo(cx + x * rim * .84, -r + y * rim * .84);
        }
      }
      ctx.stroke();
      ctx.lineCap = 'butt';
    } else {
      circle(rim * .62, paint('#e4e7ec'));             // chrome hubcap
      circle(r * .09, paint('#777c86'));
      ctx.beginPath();                                 // a glint, so you can see it turn
      ctx.arc(cx, -r, rim * .80, angle, angle + 1.1);
      ctx.strokeStyle = paint('#8a9099');
      ctx.lineWidth = 1.4;
      ctx.stroke();
    }
    circle(r * .15, paint('#8a9099'));
  }

  // Draw facing right, centred on x = 0, with the wheels on y = 0. `paint` applies
  // the map's lighting. opts: color, facing, wheel (spin angle), lights, driver
  // (colour or null), siren, paint, line.
  function draw(ctx, model, opts = {}) {
    if (model.bike) return BikeModels.draw(ctx, model, opts);   // bikes and scooters have their own drawing
    const { color = model.color ?? '#2c6fbb', facing = 1, wheel = 0, lights = true, driver = null, paint = c => c, line = '#222' } = opts;
    const L = model.length, H = model.height, r = model.radius;
    const body = model.body;
    const px = nx => nx * L - L / 2, py = ny => -ny * H;

    ctx.save();
    ctx.scale(facing, 1);
    ctx.lineJoin = 'round';
    ctx.strokeStyle = line;

    const trace = (points, start = true) => points.forEach((p, i) => {
      if (p.length === 4) ctx.quadraticCurveTo(px(p[0]), py(p[1]), px(p[2]), py(p[3]));
      else if (i || !start) ctx.lineTo(px(p[0]), py(p[1]));
      else ctx.moveTo(px(p[0]), py(p[1]));
    });
    const box = (x, y, w, h, fill) => {      // x, y = lower left corner, all as shares of the car
      ctx.fillStyle = fill;
      ctx.fillRect(px(x), py(y + h), w * L, h * H);
    };
    const stroke = (width, colour, ...points) => {
      ctx.lineWidth = width;
      ctx.strokeStyle = colour;
      ctx.beginPath();
      points.forEach(([x, y], i) => (i ? ctx.lineTo(px(x), py(y)) : ctx.moveTo(px(x), py(y))));
      ctx.stroke();
    };

    // The body outline: over the top, then back along the underside round both arches.
    const arch = r * 1.17, sillY = py(body.sill);
    const lift = Math.asin(Math.max(-.95, Math.min(.95, (sillY + r) / arch)));
    const outline = () => {
      ctx.beginPath();
      trace(body.top);
      ctx.lineTo(px(.99), sillY);
      for (const w of [model.wheels[1], model.wheels[0]]) ctx.arc(px(w), -r, arch, lift, Math.PI - lift, true);
      ctx.lineTo(px(.01), sillY);
      ctx.closePath();
    };

    // Dark inside the arches, so the wheels sit in wells.
    ctx.fillStyle = paint('#141416');
    for (const w of model.wheels) {
      ctx.beginPath();
      ctx.arc(px(w), -r, arch, Math.PI, 0);
      ctx.fill();
    }
    if (body.spare) {                          // spare wheel on the Jeep's tailgate
      ctx.fillStyle = '#1d1d21';
      ctx.fillRect(px(-.055), py(.80), .07 * L, .36 * H);
    }
    if (body.wing) {
      stroke(2.5, paint('#1d1d20'), [.07, .74], [.08, .86]);
      stroke(3.5, paint('#1d1d20'), [.0, .88], [.15, .86]);
    }

    outline();
    ctx.fillStyle = paint(color);
    ctx.fill();

    // Shading, clipped to the body: a highlight along the shoulder, darker lower down.
    ctx.save();
    ctx.clip();
    box(-.02, .57, 1.04, .09, 'rgba(255,255,255,0.20)');
    box(-.02, body.sill - .05, 1.04, .24, 'rgba(0,0,0,0.16)');
    box(-.02, body.sill - .05, 1.04, .12, 'rgba(0,0,0,0.30)');
    if (body.roof) box(-.02, .90, 1.04, .2, paint(body.roof));
    if (body.bed) box(.015, .61, .355, .04, paint('#1d1d20'));
    if (model.police) box(.30, body.sill + .04, .42, .63 - body.sill, paint('#1b1b20'));
    ctx.restore();

    outline();
    ctx.lineWidth = 1.6;
    ctx.strokeStyle = line;
    ctx.stroke();

    // Windows: tinted, framed, with a reflection across them.
    const windows = model.id === 'bus'
      ? Array.from({ length: 9 }, (_, i) => { const x = .045 + i * .088; return [[x, .62], [x, .88], [x + .068, .88], [x + .068, .62]]; })
      : body.glass;
    for (const g of windows) {
      ctx.beginPath();
      trace(g);
      ctx.closePath();
      ctx.fillStyle = paint('#9cc7e0');
      ctx.fill();
      ctx.save();
      ctx.clip();
      const x = g[0][0];
      stroke(5, 'rgba(255,255,255,0.45)', [x + .03, .55], [x + .12, 1.05]);
      stroke(2, 'rgba(255,255,255,0.35)', [x + .08, .55], [x + .17, 1.05]);
      ctx.restore();
      ctx.beginPath();          // the reflection replaced the path: trace the window again
      trace(g);
      ctx.closePath();
      ctx.lineWidth = 1.8;
      ctx.strokeStyle = paint('#1d1d22');
      ctx.stroke();
    }

    // The driver, seen through the glass.
    if (driver) {
      const [sx, sy] = body.seat;
      ctx.strokeStyle = driver;
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.arc(px(sx), py(sy), Math.min(5.5, H * .11), 0, Math.PI * 2);
      ctx.stroke();
      stroke(2, driver, [sx, sy - .12], [sx + .02, sy - .16], [sx + .09, sy - .14]);
    }

    // Seams, handles, mirror, trim.
    const seam = 'rgba(0,0,0,0.38)';
    for (const x of body.doors) stroke(1, seam, [x, body.sill + .04], [x, .63]);
    for (let i = 1; i < body.doors.length; i++) box(body.doors[i - 1] + .025, .54, .035, .028, paint('#1d1d22'));
    if (body.crease) {
      const [x1, y1, x2, y2] = body.crease;
      stroke(1, seam, [x1, y1], [x2, y2]);
      stroke(1, 'rgba(255,255,255,0.30)', [x1, y1 - .035], [x2, y2 - .035]);
    }
    if (body.scoop) {                          // side air intake
      const [a, b] = body.scoop;
      ctx.beginPath();
      trace([[a, .42], [b, .62], [b - .02, .38]]);
      ctx.closePath();
      ctx.fillStyle = paint('#1d1d20');
      ctx.fill();
    }
    if (body.vents) for (let i = 0; i < 3; i++) stroke(1, seam, [body.vents[0], body.vents[1] + i * .035], [body.vents[0] + .10, body.vents[1] + i * .035]);
    if (model.id === 'bus') {
      for (const y of [.52, .42]) box(0, y, .995, .025, paint('#1d1d20'));
      for (const x of [.845, .875]) stroke(1.2, paint('#1d1d22'), [x, .20], [x, .88]);      // folding door
      ctx.fillStyle = paint('#1d1d20');
      ctx.font = 'bold 11px sans-serif';
      ctx.textAlign = 'center';
      ctx.save();
      ctx.translate(px(.45), py(.93) + 2);
      ctx.scale(facing, 1);
      ctx.fillText('SCHOOL BUS', 0, 0);
      ctx.restore();
    } else {
      const m = body.glass[body.glass.length - 1];
      const tip = m[m.length - 1].slice(-2);
      box(tip[0] - .035, tip[1] - .02, .04, .075, paint(body.roof ?? color));                // wing mirror
    }
    if (body.rails) stroke(2, paint('#2a2a2e'), [body.rails[0], 1.035], [body.rails[1], 1.035]);
    if (body.flares || body.fenders) {
      ctx.strokeStyle = paint(body.flares ? '#232327' : color);
      for (const w of model.wheels) {
        ctx.lineWidth = body.flares ? 4 : 5;
        ctx.beginPath();
        ctx.arc(px(w), -r, arch + 1.5, Math.PI + .15, -.15);
        ctx.stroke();
        if (body.fenders) {
          ctx.lineWidth = 1;
          ctx.strokeStyle = line;
          ctx.beginPath();
          ctx.arc(px(w), -r, arch + 4, Math.PI + .15, -.15);
          ctx.stroke();
          ctx.strokeStyle = paint(color);
        }
      }
    }
    if (body.checker) for (let i = 0; i < 22; i++) box(.30 + i * .019, .50 + (i % 2) * .04, .019, .04, paint('#1d1d20'));
    if (model.police) {
      ctx.fillStyle = '#ffffff';
      ctx.font = 'bold 8px sans-serif';
      ctx.textAlign = 'center';
      ctx.save();
      ctx.translate(px(.51), py(.36));
      ctx.scale(facing, 1);   // keep the lettering the right way round
      ctx.fillText('POLICE', 0, 0);
      ctx.restore();
      box(.995, .24, .022, .26, paint('#2b2c31'));   // push bar
    }

    // Bumpers, grille, lamps and exhaust.
    const bumper = paint(model.id === 'f150' || model.id === 'tacoma' || model.id === 'tahoe' || model.id === 'beetle' ? '#cfd3da' : '#2b2c31');
    box(.965, body.sill + .02, .045, .09, bumper);
    box(-.01, body.sill + .02, .045, .09, bumper);
    if (body.kidney) { box(.955, .42, .03, .09, paint('#17171a')); stroke(1, paint('#8a8d94'), [.97, .425], [.97, .505]); }
    if (body.grille) for (let i = 0; i < 4; i++) stroke(1.2, paint('#1d1d20'), [.945 + i * .014, .40], [.945 + i * .014, .56]);
    else if (['f150', 'tahoe', 'taxi', 'police', 'transit', 'rav4'].includes(model.id)) box(.975, .38, .025, .16, paint('#3a3d44'));
    const lamp = ([x, y, w, h, round], fill) => {
      ctx.beginPath();
      if (round) ctx.ellipse(px(x + w / 2), py(y + h / 2), (w * L) / 2, (h * H) / 2, 0, 0, Math.PI * 2);
      else ctx.rect(px(x), py(y + h), w * L, h * H);
      ctx.fillStyle = fill;
      ctx.fill();
      ctx.lineWidth = .8;
      ctx.strokeStyle = line;
      ctx.stroke();
    };
    lamp(body.head, lights ? '#fff6b0' : paint('#e8ecf0'));
    lamp(body.tail, '#d6322e');
    if (!['model3', 'modelS', 'cybertruck'].includes(model.id)) box(-.018, body.sill - .02, .03, .035, paint('#8a8f98'));

    // Roof furniture.
    if (model.police) {
      const red = opts.siren === 0, blue = opts.siren === 1;
      box(.43, .99, .13, .035, paint('#2b2c31'));
      ctx.fillStyle = red ? '#ff2a2a' : paint('#8a3333');
      ctx.fillRect(px(.435), py(1) - 7, .058 * L, 6);
      ctx.fillStyle = blue ? '#2a6bff' : paint('#33477a');
      ctx.fillRect(px(.497), py(1) - 7, .058 * L, 6);
      if (red || blue) {
        ctx.fillStyle = red ? 'rgba(255, 42, 42, 0.30)' : 'rgba(42, 107, 255, 0.30)';
        ctx.beginPath();
        ctx.arc(px(red ? .465 : .525), py(1) - 4, 18, 0, Math.PI * 2);
        ctx.fill();
      }
    }
    if (model.roofSign) {
      ctx.fillStyle = '#fff';
      ctx.fillRect(px(.45), py(1) - 8, .10 * L, 8);
      ctx.lineWidth = 1;
      ctx.strokeStyle = line;
      ctx.strokeRect(px(.45), py(1) - 8, .10 * L, 8);
      ctx.fillStyle = '#1d1d20';
      ctx.font = 'bold 7px sans-serif';
      ctx.textAlign = 'center';
      ctx.save();
      ctx.translate(px(.50), py(1) - 1.5);
      ctx.scale(facing, 1);
      ctx.fillText('TAXI', 0, 0);
      ctx.restore();
    }

    for (const w of model.wheels) drawWheel(ctx, px(w), r, body.rim, wheel * facing, paint, line);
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
