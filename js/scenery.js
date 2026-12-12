// Every object you can find on a map, and which district it belongs to.
// Scenery is background only for now: you walk in front of it.
//
// Each draw function gets a "brush" and draws with its bottom centre at (0, 0).
//   w, h = size of this object, r = a repeatable random number in [0, 1).
const Scenery = (() => {
  const TYPES = {
    building: {
      solid: true,   // planes crash into it
      w: [120, 210], h: [200, 420],
      draw(b, w, h, r) {
        const colors = ['#c9856b', '#9fb4c7', '#d8c9a3', '#a8a8b8', '#8fae9b'];
        b.rect(-w / 2, -h, w, h, colors[Math.floor(r * colors.length)]);
        b.rect(-w / 2 - 4, -h - 8, w + 8, 8, '#777777');
        const cols = Math.floor((w - 16) / 34);
        const left = -(cols * 34 - 14) / 2;
        for (let row = 0, y = -h + 18; y < -105; row++, y += 40) {
          for (let col = 0; col < cols; col++) {
            b.window(left + col * 34, y, 20, 24, (row * 7 + col * 3 + Math.floor(r * 10)) % 5 < 2);
          }
        }
        b.rect(-22, -74, 44, 74, '#5b4636');
      },
    },
    // Placed by hand next to your house, never scattered at random.
    dealership: {
      special: true, solid: true,
      w: [300, 300], h: [150, 150],
      draw(b, w, h) {
        b.rect(-w / 2, -h, w, h, '#d9dde3');
        b.rect(-w / 2 - 5, -h - 10, w + 10, 10, '#4b5563');
        b.rect(-w / 2 + 16, -102, w - 32, 102, '#9fb0bf');
        b.car('911', -w * 0.24, '#c0392b', 0.78);
        b.car('mustang', w * 0.20, '#2c6fbb', 0.78);
        b.glass(-w / 2 + 16, -102, w - 32, 102);
        b.rect(-24, -78, 48, 78, '#5b4636');
        b.rect(-w / 2 + 26, -h + 12, w - 52, 28, '#1f3a5f');
        b.text('CAR DEALERSHIP', 0, -h + 32, 17, '#ffffff');
      },
    },
    store: {
      special: true, solid: true,
      w: [180, 180], h: [112, 112],
      draw(b, w, h) {
        b.rect(-w / 2, -h, w, h, '#f1e6c7');
        b.rect(-w / 2 - 4, -h - 9, w + 8, 9, '#2f6f4e');
        b.window(-w / 2 + 14, -62, 46, 40, false);
        b.window(w / 2 - 60, -62, 46, 40, false);
        b.rect(-19, -66, 38, 66, '#7a5232');
        b.shape([[-w / 2 - 8, -76], [w / 2 + 8, -76], [w / 2 + 18, -56], [-w / 2 - 18, -56]], '#c0392b');
        b.text('SHOP', 0, -h + 14, 20, '#1d3d2c');
      },
    },
    lamp: {
      w: [30, 30], h: [135, 135],
      draw(b, w, h) {
        b.line(0, 0, 0, -h);
        b.line(0, -h, 14, -h);
        b.window(8, -h, 12, 8, true);
      },
    },
    house: {
      solid: true,   // planes crash into it
      w: [130, 180], h: [100, 120],
      draw(b, w, h, r) {
        const walls = ['#f2e2b6', '#bcd7e8', '#e8b9b0', '#cfe3bd'];
        b.rect(w / 4, -h - 42, 16, 34, '#8a6a58');
        b.rect(-w / 2, -h, w, h, walls[Math.floor(r * walls.length)]);
        b.shape([[-w / 2 - 10, -h], [0, -h - 50], [w / 2 + 10, -h]], '#b0503f');
        b.rect(-19, -70, 38, 70, '#7a5232');
        b.window(-w / 2 + 14, -h + 22, 26, 26, r > 0.5);
        b.window(w / 2 - 40, -h + 22, 26, 26, r < 0.7);
      },
    },
    fence: {
      leans: true,   // follows the slope of the ground
      w: [90, 150], h: [30, 30],
      draw(b, w, h) {
        for (let x = -w / 2; x <= w / 2; x += 15) b.line(x, 0, x, -h);
        b.line(-w / 2, -h * 0.75, w / 2, -h * 0.75);
        b.line(-w / 2, -h * 0.35, w / 2, -h * 0.35);
      },
    },
    mailbox: {
      w: [24, 24], h: [34, 34],
      draw(b, w, h) {
        b.line(0, 0, 0, -h + 12);
        b.rect(-11, -h, 22, 13, '#4a74c9');
      },
    },
    tree: {
      w: [50, 90], h: [100, 170],
      draw(b, w, h) {
        b.line(0, 0, 0, -h + w / 2);
        b.circle(0, -h + w / 2, w / 2, '#5fae52');
      },
    },
    pine: {
      w: [50, 90], h: [110, 220],
      draw(b, w, h) {
        b.line(0, 0, 0, -h * 0.2);
        for (let i = 0; i < 3; i++) {
          const base = -h * (0.18 + i * 0.22), half = (w / 2) * (1 - i * 0.2);
          b.shape([[-half, base], [0, base - h * 0.38], [half, base]], '#3d7f4e');
        }
      },
    },
    bush: {
      leans: true,
      w: [36, 60], h: [20, 30],
      draw(b, w, h) {
        b.dome(0, 0, w / 2, h, '#6bb357');
      },
    },
    rock: {
      leans: true,
      w: [30, 70], h: [16, 36],
      draw(b, w, h) {
        b.shape([[-w / 2, 0], [-w / 4, -h], [w / 5, -h * 0.8], [w / 2, 0]], '#9a9ca4');
      },
    },
    barn: {
      solid: true,   // planes crash into it
      w: [170, 210], h: [100, 120],
      draw(b, w, h) {
        b.shape([[-w / 2, 0], [-w / 2, -h], [-w / 4, -h - 45], [w / 4, -h - 45], [w / 2, -h], [w / 2, 0]], '#b8463c');
        b.rect(-32, -70, 64, 70, '#e9ddc7');
        b.line(-32, -70, 32, 0);
        b.line(32, -70, -32, 0);
        b.window(-14, -h - 20, 28, 24, false);
      },
    },
    silo: {
      solid: true,   // planes crash into it
      w: [56, 70], h: [150, 200],
      draw(b, w, h) {
        b.rect(-w / 2, -h, w, h, '#b9bec6');
        b.dome(0, -h, w / 2, w / 2, '#8f96a3');
        for (let y = -30; y > -h; y -= 30) b.line(-w / 2, y, w / 2, y);
      },
    },
    hay: {
      w: [40, 52], h: [40, 52],
      draw(b, w) {
        b.circle(0, -w / 2, w / 2, '#e3c25a');
        b.circle(0, -w / 2, w / 4, '#e3c25a');
      },
    },
    cactus: {
      w: [50, 60], h: [60, 130],
      draw(b, w, h) {
        b.rect(-8, -h, 16, h, '#4f9a58');
        b.rect(-w / 2, -h * 0.72, 10, h * 0.28, '#4f9a58');
        b.rect(-w / 2, -h * 0.5, w / 2 - 8, 10, '#4f9a58');
        b.rect(w / 2 - 10, -h * 0.85, 10, h * 0.3, '#4f9a58');
        b.rect(8, -h * 0.6, w / 2 - 8, 10, '#4f9a58');
      },
    },
    hangar: {
      w: [260, 320], h: [120, 150],
      draw(b, w, h) {
        b.dome(0, 0, w / 2, h, '#aab4bd');
        b.rect(-w * 0.32, -h * 0.62, w * 0.64, h * 0.62, '#59636e');
      },
    },
    tower: {
      w: [80, 80], h: [260, 300],
      draw(b, w, h) {
        b.rect(-16, -h + 50, 32, h - 50, '#d5d5da');
        b.shape([[-28, -h + 50], [-40, -h + 10], [40, -h + 10], [28, -h + 50]], '#7fb6d6');
        b.rect(-42, -h, 84, 10, '#777777');
        b.line(0, -h, 0, -h - 30);
      },
    },
  };

  // items: [type, how often]. gap: space between objects. flat: no hills here.
  const DISTRICTS = {
    city:    { label: 'City',    flat: true,  road: true,  gap: 30,  ground: '#b3b3b3', items: [['building', 6], ['lamp', 2], ['tree', 1]] },
    suburbs: { label: 'Suburbs', flat: true,  road: true,  gap: 55,  ground: '#9ccf7c', items: [['house', 5], ['tree', 2], ['fence', 2], ['mailbox', 1], ['lamp', 1]] },
    forest:  { label: 'Forest',  flat: false, road: false, gap: 25,  ground: '#74b05a', items: [['pine', 5], ['tree', 4], ['bush', 2], ['rock', 1]] },
    farm:    { label: 'Farm',    flat: true,  road: false, gap: 110, ground: '#b9c96a', items: [['barn', 2], ['silo', 2], ['hay', 3], ['fence', 3], ['tree', 1]] },
    desert:  { label: 'Desert',  flat: false, road: false, gap: 170, ground: '#e8cf8b', items: [['cactus', 5], ['rock', 3]] },
    prison:  { label: 'Prison',  flat: true,  road: false, gap: 999, ground: '#a3a3a8', items: [] },
    airport: { label: 'Airport', flat: true,  road: true,  gap: 500, ground: '#a9b3a0', items: [['hangar', 2], ['tower', 1]] },
  };

  return { TYPES, DISTRICTS };
})();
