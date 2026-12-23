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
    // ---------------------------------------------------------- More buildings (you can go inside most of them)
    church: {
      solid: true, w: [170, 210], h: [110, 130],
      draw(b, w, h, r) {
        b.rect(-w / 2, -h, w, h, r < 0.5 ? '#e9e2d0' : '#d9c7b0');
        b.shape([[-w / 2 - 8, -h], [0, -h - 46], [w / 2 + 8, -h]], '#6b4a3a');
        b.rect(-26, -h - 150, 52, 150, r < 0.5 ? '#e9e2d0' : '#d9c7b0');
        b.shape([[-32, -h - 150], [0, -h - 215], [32, -h - 150]], '#4b5563');
        b.line(0, -h - 215, 0, -h - 252);
        b.line(-12, -h - 238, 12, -h - 238);
        b.circle(0, -h - 120, 11, '#fff7d6');
        b.window(-w / 2 + 18, -h + 30, 16, 40, true);
        b.window(w / 2 - 34, -h + 30, 16, 40, true);
        b.window(-w / 2 + 52, -h + 30, 16, 40, true);
        b.window(w / 2 - 68, -h + 30, 16, 40, true);
        b.rect(-18, -66, 36, 66, '#5b3a24');
        b.dome(0, -66, 18, 14, '#5b3a24');
      },
    },
    school: {
      solid: true, w: [260, 320], h: [130, 160],
      draw(b, w, h) {
        b.rect(-w / 2, -h, w, h, '#c4785a');
        b.rect(-w / 2 - 5, -h - 9, w + 10, 9, '#6b4a3a');
        b.shape([[-46, -h - 9], [0, -h - 52], [46, -h - 9]], '#b8c0c8');
        b.circle(0, -h - 24, 11, '#fff');
        b.line(0, -h - 24, 0, -h - 31); b.line(0, -h - 24, 5, -h - 22);
        for (let x = -w / 2 + 16; x < w / 2 - 20; x += 44) {
          if (Math.abs(x + 11) < 34) continue;
          b.window(x, -h + 22, 26, 30, true);
          b.window(x, -h + 66 > -70 ? -h + 66 : -h + 66, 26, 26, x % 3 === 0);
        }
        b.rect(-24, -70, 48, 70, '#4b5563');
        b.text('SCHOOL', 0, -h + 18, 14, '#fff7e6');
        b.line(w / 2 + 14, 0, w / 2 + 14, -h - 30);
        b.shape([[w / 2 + 14, -h - 30], [w / 2 + 40, -h - 22], [w / 2 + 14, -h - 14]], '#c0392b');
      },
    },
    hospital: {
      solid: true, w: [210, 270], h: [230, 320],
      draw(b, w, h) {
        b.rect(-w / 2, -h, w, h, '#eef1f4');
        b.rect(-w / 2 - 5, -h - 8, w + 10, 8, '#8b95a1');
        b.rect(-w * 0.26, -h - 36, w * 0.52, 28, '#d9dee4');
        b.rect(-5, -h - 30, 10, 18, '#d92d2d'); b.rect(-9, -h - 26, 18, 10, '#d92d2d');
        const cols = Math.max(3, Math.floor((w - 30) / 36)), left = -(cols * 36 - 12) / 2;
        for (let y = -h + 70, row = 0; y < -100; y += 46, row++) for (let c = 0; c < cols; c++) b.window(left + c * 36, y, 22, 26, (row + c) % 3 !== 0);
        b.rect(-w * 0.26 + 14, -h + 20, w * 0.52 - 28, 34, '#fff');
        b.text('HOSPITAL', 0, -h + 44, 18, '#d92d2d');
        b.rect(-30, -66, 60, 66, '#9fc6dd');
        b.glass(-30, -66, 60, 66);
      },
    },
    bank: {
      solid: true, w: [190, 230], h: [120, 150],
      draw(b, w, h) {
        b.rect(-w / 2, -h, w, h, '#d9d3c4');
        b.shape([[-w / 2 - 10, -h], [0, -h - 44], [w / 2 + 10, -h]], '#bfb8a6');
        b.text('BANK', 0, -h - 8, 20, '#4a4637');
        for (let x = -w / 2 + 16; x < w / 2; x += (w - 32) / 5) b.rect(x - 6, -h + 28, 12, h - 28, '#f2eee2');
        b.rect(-w / 2 - 6, -12, w + 12, 12, '#a39c88');
        b.rect(-22, -72, 44, 72, '#3b4a3f');
        b.circle(0, -h + 14, 9, '#d4a42a');
      },
    },
    hotel: {
      solid: true, w: [170, 230], h: [300, 480],
      draw(b, w, h, r) {
        const colors = ['#b9a0c9', '#c9a98b', '#8fb0c4', '#c98b8b'];
        b.rect(-w / 2, -h, w, h, colors[Math.floor(r * colors.length)]);
        b.rect(-w / 2 - 4, -h - 10, w + 8, 10, '#5b5560');
        const cols = Math.max(3, Math.floor((w - 20) / 30)), left = -(cols * 30 - 10) / 2;
        for (let y = -h + 24, row = 0; y < -110; y += 34, row++) for (let c = 0; c < cols; c++) { b.window(left + c * 30, y, 18, 20, (row * 3 + c * 5 + Math.floor(r * 17)) % 3 !== 0); }
        b.rect(-w / 2 + 14, -h + 4, w - 28, 0.1, '#000');
        b.shape([[-50, -92], [50, -92], [58, -70], [-58, -70]], '#7a1f2b');
        b.rect(-26, -68, 52, 68, '#2b3a47');
        b.rect(-40, -122, 80, 28, '#3b2230');
        b.text('HOTEL', 0, -101, 20, '#ffd97a');
      },
    },
    firestation: {
      solid: true, w: [220, 270], h: [120, 150],
      draw(b, w, h) {
        b.rect(-w / 2, -h, w, h, '#b83a32');
        b.rect(-w / 2 - 4, -h - 8, w + 8, 8, '#6b2420');
        b.rect(w / 2 - 54, -h - 70, 44, 70, '#a1322b');
        b.rect(w / 2 - 58, -h - 80, 52, 10, '#6b2420');
        b.circle(w / 2 - 32, -h - 40, 10, '#fff');
        for (const cx of [-w / 4, w / 12]) {
          b.rect(cx - 36, -86, 72, 86, '#e8e8ec');
          for (let y = -78; y < -4; y += 12) b.line(cx - 36, y, cx + 36, y);
        }
        b.text('FIRE DEPT', -w / 8, -h + 18, 15, '#ffe9a8');
        b.rect(w / 2 - 44, -56, 30, 56, '#5b3a24');
      },
    },
    cafe: {
      solid: true, w: [110, 150], h: [84, 100],
      draw(b, w, h) {
        b.rect(-w / 2, -h, w, h, '#e8d7c0');
        b.rect(-w / 2 - 4, -h - 8, w + 8, 8, '#5b3a24');
        for (let i = 0; i < 8; i++) b.rect(-w / 2 - 8 + i * ((w + 16) / 8), -66, (w + 16) / 8, 20, i % 2 ? '#fff' : '#c0392b');
        b.window(-w / 2 + 12, -h + 24, w * 0.4, 36, true);
        b.rect(w / 2 - 36, -48, 24, 48, '#5b3a24');
        b.text('CAFE', 0, -h + 17, 14, '#3b2a1a');
        b.circle(w / 2 + 22, -20, 9, '#e8e8ec'); b.rect(w / 2 + 20, -20, 4, 20, '#444');
      },
    },
    cinema: {
      solid: true, w: [200, 240], h: [130, 160],
      draw(b, w, h) {
        b.rect(-w / 2, -h, w, h, '#37303f');
        b.rect(-w / 2 - 4, -h - 8, w + 8, 8, '#1f1a25');
        b.rect(-w * 0.36, -h + 14, w * 0.72, 40, '#ffe27a');
        b.text('CINEMA', 0, -h + 42, 24, '#b3202a');
        for (let i = 0; i < 9; i++) b.circle(-w * 0.36 + 6 + i * (w * 0.72 - 12) / 8, -h + 8, 3, '#ffd23f');
        b.rect(-w * 0.28, -h + 66, 34, 44, '#7a5ca0'); b.rect(-w * 0.28 + 44, -h + 66, 34, 44, '#c0504d');
        b.rect(-24, -70, 48, 70, '#1f1a25');
        b.shape([[-30, -70], [30, -70], [36, -56], [-36, -56]], '#b3202a');
      },
    },
    townhall: {
      solid: true, w: [220, 280], h: [150, 190],
      draw(b, w, h) {
        b.rect(-w / 2, -h, w, h, '#d7cdb6');
        b.rect(-w / 2 - 6, -h - 10, w + 12, 10, '#8b7e63');
        b.rect(-30, -h - 120, 60, 120, '#d7cdb6');
        b.shape([[-36, -h - 120], [0, -h - 170], [36, -h - 120]], '#5f6b76');
        b.circle(0, -h - 88, 20, '#fff'); b.line(0, -h - 88, 0, -h - 102); b.line(0, -h - 88, 11, -h - 84);
        for (let x = -w / 2 + 18; x < w / 2 - 20; x += 40) if (Math.abs(x + 10) > 38) b.window(x, -h + 30, 22, 40, true);
        for (const x of [-34, -12, 12, 34]) b.rect(x - 4, -86, 8, 86, '#f1ecdf');
        b.rect(-50, -92, 100, 8, '#a89a7b');
        b.rect(-18, -68, 36, 68, '#5b3a24');
        b.line(w / 2 + 20, 0, w / 2 + 20, -h - 40);
      },
    },
    // ---------------------------------------------------------- Frostbite
    cabin: {
      solid: true, w: [130, 180], h: [88, 108],
      draw(b, w, h) {
        b.rect(-w / 2, -h, w, h, '#a9744a');
        for (let y = -h + 14; y < -6; y += 14) b.line(-w / 2, y, w / 2, y);
        b.rect(w / 4 - 7, -h - 58, 15, 36, '#7a5a48');
        b.smoke(w / 4, -h - 64);
        b.shape([[-w / 2 - 12, -h], [0, -h - 54], [w / 2 + 12, -h]], '#6f4a30');
        b.shape([[-w / 2 - 12, -h], [0, -h - 54], [w / 2 + 12, -h], [w / 2 + 3, -h - 9], [0, -h - 41], [-w / 2 - 3, -h - 9]], '#f7fafc');
        b.rect(-17, -58, 34, 58, '#5b3a24');
        b.window(-w / 2 + 14, -68, 32, 28, true);
        b.window(w / 2 - 46, -68, 32, 28, true);
        b.dome(0, 0, w * 0.62, 11, '#ffffff');
      },
    },
    lodge: {
      solid: true, w: [300, 300], h: [150, 150],
      draw(b, w, h) {
        b.shape([[-w / 2, 0], [-w / 2, -h * 0.4], [0, -h - 40], [w / 2, -h * 0.4], [w / 2, 0]], '#8a5a3a');
        b.shape([[-w / 2, -h * 0.4], [0, -h - 40], [w / 2, -h * 0.4], [w / 2 - 22, -h * 0.4], [0, -h - 14], [-w / 2 + 22, -h * 0.4]], '#f7fafc');
        b.shape([[-76, 0], [-76, -h * 0.62], [0, -h + 6], [76, -h * 0.62], [76, 0]], '#9fc6dd');
        b.glass(-76, -h * 0.62, 152, h * 0.62);
        b.rect(-20, -66, 40, 66, '#5b3a24');
        b.text('SKI LODGE', 0, -h - 46, 18, '#3b2a1a');
        b.rect(w / 2 - 52, -h - 20, 16, 40, '#7a5a48');
        b.smoke(w / 2 - 44, -h - 24);
        b.dome(0, 0, w * 0.6, 12, '#ffffff');
      },
    },
    snowpine: {
      w: [50, 90], h: [110, 220],
      draw(b, w, h) {
        const tw = Math.max(3, w * 0.05);
        b.shape([[-tw * 1.5, 0], [-tw * 0.7, -h * 0.25], [tw * 0.7, -h * 0.25], [tw * 1.5, 0]], '#6b4a30');
        for (let i = 0; i < 4; i++) {
          const base = -h * (0.14 + i * 0.2), half = (w / 2) * (1 - i * 0.17), tip = base - h * (i === 3 ? 0.3 : 0.36);
          const lower = [[-half, base], [-half * 0.62, base - 5], [-half * 0.32, base + 1], [0, base - 5], [half * 0.32, base + 1], [half * 0.62, base - 5], [half, base]];
          b.shape([...lower, [0, tip]], '#3d7f4e');
          b.poly([[0, tip], [half, base], [half * 0.62, base - 5], [half * 0.32, base + 1], [0, base - 5]], '#2f6a40');
          // Snow along the top of the tier, hanging in lumps over the boughs.
          const cut = h * 0.36 * 0.5;
          b.shape([[-half * 0.5, base - cut], [0, tip], [half * 0.5, base - cut], [half * 0.34, base - cut + 5], [half * 0.16, base - cut - 1], [0, base - cut + 6], [-half * 0.16, base - cut - 1], [-half * 0.34, base - cut + 5]], '#f7fafc');
          b.circle(-half * 0.78, base - 3, 3.5, '#f7fafc');
          b.circle(half * 0.7, base - 3, 3, '#f7fafc');
        }
      },
    },
    snowrock: {
      leans: true, w: [34, 80], h: [20, 44],
      draw(b, w, h) {
        b.shape([[-w / 2, 0], [-w / 4, -h], [w / 5, -h * 0.85], [w / 2, 0]], '#8f95a0');
        b.shape([[-w / 4.4, -h * 0.82], [-w / 4, -h], [w / 5, -h * 0.85], [w / 3.5, -h * 0.6], [0, -h * 0.7]], '#f7fafc');
      },
    },
    snowman: {
      w: [34, 34], h: [66, 66],
      draw(b) {
        b.circle(0, -14, 14, '#ffffff');
        b.circle(0, -38, 11, '#ffffff');
        b.circle(0, -56, 8, '#ffffff');
        b.shape([[0, -57], [11, -54], [0, -52]], '#e67e22');
        b.rect(-8, -68, 16, 9, '#222222');
        b.line(-11, -40, -27, -50);
        b.line(11, -40, 27, -50);
      },
    },
    deadtree: {
      w: [40, 60], h: [90, 150],
      draw(b, w, h, r) {
        // A twisted trunk that forks again and again, thinner each time.
        const bend = (r - 0.5) * w * 0.3;
        b.shape([[-6, 0], [-3, -h * 0.4], [-1.6, -h * 0.9], [1.6, -h * 0.9], [3, -h * 0.4], [6, 0]], '#6d5b4b');
        const twig = (x, y, length, angle, width, depth) => {
          const nx = x + Math.sin(angle) * length, ny = y - Math.cos(angle) * length;
          b.limb(x, y, nx, ny, width);
          if (depth <= 0) return;
          twig(nx, ny, length * 0.72, angle - 0.55 - (r * depth * 7 % 1) * 0.3, width * 0.7, depth - 1);
          twig(nx, ny, length * 0.66, angle + 0.5 + (r * depth * 11 % 1) * 0.3, width * 0.65, depth - 1);
        };
        twig(0, -h * 0.9, h * 0.16, bend / h, 2.4, 2);
        twig(0, -h * 0.55, h * 0.26, -1.0, 2.6, 2);
        twig(0, -h * 0.38, h * 0.22, 0.95, 2.4, 2);
        twig(0, -h * 0.72, h * 0.2, 0.55, 2, 2);
      },
    },

    // ---------------------------------------------------------- Port Stick
    skyscraper: {
      solid: true, w: [90, 150], h: [360, 720],
      draw(b, w, h, r) {
        const colors = ['#7d8fa3', '#5f7388', '#8795a6', '#4f6379', '#6f7f8f'];
        b.rect(-w / 2, -h, w, h, colors[Math.floor(r * colors.length)]);
        b.rect(-w * 0.32, -h - 20, w * 0.64, 20, '#69798a');
        b.line(0, -h - 20, 0, -h - 74);
        b.window(-3, -h - 76, 6, 6, Math.floor(Date.now() / 700) % 2 === 0);
        const cols = Math.max(2, Math.floor((w - 14) / 22));
        const left = -(cols * 22 - 8) / 2;
        for (let y = -h + 20, row = 0; y < -60; y += 26, row++) {
          for (let c = 0; c < cols; c++) b.window(left + c * 22, y, 14, 16, (row * 5 + c * 3 + Math.floor(r * 20)) % 4 < 2);
        }
        b.rect(-18, -48, 36, 48, '#2b3a47');
      },
    },
    container: {
      solid: true, w: [84, 84], h: [30, 90],
      draw(b, w, h, r) {
        const colors = ['#c0392b', '#2c6fbb', '#e67e22', '#2e8b57', '#7f8c8d', '#d4ac0d'];
        const stack = Math.max(1, Math.round(h / 30));
        for (let i = 0; i < stack; i++) {
          const y = -(i + 1) * 30;
          b.rect(-w / 2, y, w, 30, colors[Math.floor((r * 977 + i * 1.7) % colors.length)]);
          for (let x = -w / 2 + 8; x < w / 2; x += 9) b.line(x, y + 3, x, y + 27);
        }
      },
    },
    crane: {
      solid: true, w: [260, 260], h: [290, 290],
      draw(b, w, h) {
        b.rect(-w / 2 + 14, -h, 14, h, '#d8a31a');
        b.rect(w / 2 - 80, -h, 14, h, '#d8a31a');
        b.rect(-w / 2, -h - 4, w, 14, '#d8a31a');
        b.shape([[-w / 2 + 14, -60], [-w / 2 + 28, -60], [w / 2 - 66, -h], [w / 2 - 80, -h]], '#c4900f');
        b.line(-24, -h + 10, -24, -h + 130);
        b.rect(-52, -h + 130, 56, 28, '#c0392b');
        b.rect(w / 2 - 98, -h - 32, 36, 28, '#555a60');
      },
    },
    warehouse: {
      solid: true, w: [200, 260], h: [100, 130],
      draw(b, w, h) {
        b.rect(-w / 2, -h, w, h, '#9aa7b3');
        for (let x = -w / 2 + 10; x < w / 2; x += 12) b.line(x, -h + 4, x, -6);
        b.shape([[-w / 2 - 6, -h], [w / 2 + 6, -h], [w / 2, -h - 18], [-w / 2, -h - 18]], '#5f6b76');
        b.rect(-38, -74, 76, 74, '#6b7782');
        b.line(0, -74, 0, 0);
      },
    },
    factory: {
      solid: true, w: [240, 300], h: [110, 130],
      draw(b, w, h) {
        b.rect(-w / 2, -h, w, h, '#a8a39a');
        for (let i = 0; i < 4; i++) {
          const x = -w / 2 + (w / 4) * i;
          b.shape([[x, -h], [x + w / 4, -h], [x + w / 4, -h - 26]], '#6f6a62');
        }
        for (const cx of [-w / 4, w / 6]) {
          b.rect(cx - 14, -h - 120, 28, 120, '#8c4a3a');
          b.smoke(cx, -h - 124);
        }
        for (let x = -w / 2 + 16; x < w / 2 - 40; x += 40) b.window(x, -h + 24, 24, 22, Math.floor(x) % 3 === 0);
        b.rect(w / 2 - 54, -64, 38, 64, '#5b6570');
      },
    },
    tank: {
      solid: true, w: [90, 100], h: [110, 130],
      draw(b, w, h) {
        b.rect(-w / 2, -h, w, h, '#c8ccd2');
        b.dome(0, -h, w / 2, 20, '#c8ccd2');
        b.rect(-w / 2, -h * 0.55, w, 10, '#c0392b');
        b.line(w / 2 - 8, 0, w / 2 - 8, -h);
        for (let y = -10; y > -h; y -= 14) b.line(w / 2 - 12, y, w / 2 - 4, y);
      },
    },
    smokestack: {
      solid: true, w: [44, 44], h: [250, 320],
      draw(b, w, h) {
        const bands = 5;
        for (let i = 0; i < bands; i++) {
          const y0 = -(h / bands) * i, y1 = -(h / bands) * (i + 1);
          const wide = k => (w / 2) * (1 - 0.3 * (-k / h));
          b.shape([[-wide(y0), y0], [wide(y0), y0], [wide(y1), y1], [-wide(y1), y1]], i % 2 ? '#c0392b' : '#e2e2e2');
        }
        b.smoke(0, -h - 4);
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
        b.text('THE CONVENIENTLY PLACED', 0, -h + 16, 10, '#1d3d2c');
        b.text('CONVENIENCE STORE', 0, -h + 31, 12, '#1d3d2c');
      },
    },
    // The gun store, on the other side of the street from the dealership.
    gunstore: {
      special: true, solid: true,
      w: [190, 190], h: [118, 118],
      draw(b, w, h) {
        b.rect(-w / 2, -h, w, h, '#5b4a3f');
        b.rect(-w / 2 - 4, -h - 9, w + 8, 9, '#2a2a2e');
        b.window(-w / 2 + 14, -62, 46, 40, false);
        b.window(w / 2 - 60, -62, 46, 40, false);
        b.rect(-w / 2 + 12, -64, 50, 4, '#2a2a2e');
        b.rect(w / 2 - 62, -64, 50, 4, '#2a2a2e');
        b.rect(-19, -66, 38, 66, '#2d2420');
        b.shape([[-w / 2 - 8, -78], [w / 2 + 8, -78], [w / 2 + 16, -60], [-w / 2 - 16, -60]], '#7f1d1d');
        b.text('GUN STORE', 0, -h + 20, 17, '#f4e9d8');
        b.text('FIREARMS · OPEN', 0, -h + 34, 9, '#d9c7a8');
      },
    },
    // The e-bike dealership, a little way along from the convenience store.
    ebikes: {
      special: true, solid: true,
      w: [240, 240], h: [128, 128],
      draw(b, w, h) {
        b.rect(-w / 2, -h, w, h, '#dcebf2');
        b.rect(-w / 2 - 5, -h - 9, w + 10, 9, '#0e7490');
        b.rect(-w / 2 + 14, -80, w - 28, 80, '#a9c9d8');
        b.car('surron', -w * 0.27, '#fff', 0.8);
        b.car('crf110', w * 0.24, '#fff', 0.8);
        b.glass(-w / 2 + 14, -80, w - 28, 80);
        b.rect(-19, -66, 38, 66, '#5b4636');
        b.shape([[-w / 2 - 6, -86], [w / 2 + 6, -86], [w / 2 + 14, -70], [-w / 2 - 14, -70]], '#0e7490');
        b.text('VOLT CYCLES', 0, -h + 20, 18, '#0e3a4a');
        b.text('E-BIKES & SCOOTERS', 0, -h + 36, 10, '#0e3a4a');
      },
    },
    // Places to work. Placed by hand along the street, like the shops. Stick Jobs sends you to them.
    burgerjoint: {
      special: true, solid: true, work: true,
      w: [230, 230], h: [124, 124],
      draw(b, w, h) {
        b.rect(-w / 2, -h, w, h, '#fde7b0');
        b.rect(-w / 2 - 5, -h - 9, w + 10, 9, '#c0392b');
        b.window(-w / 2 + 14, -62, 56, 40, true);
        b.window(w / 2 - 70, -62, 56, 40, true);
        b.rect(-19, -66, 38, 66, '#7a5232');
        b.shape([[-w / 2 - 8, -76], [w / 2 + 8, -76], [w / 2 + 18, -56], [-w / 2 - 18, -56]], '#e1b12c');
        b.rect(-w / 2 + 20, -h + 8, w - 40, 30, '#c0392b');
        b.text('STICK BURGER CO', 0, -h + 29, 16, '#fff3c4');
        b.dome(w / 2 - 28, -h - 9, 22, 16, '#d99a4e');
        b.rect(w / 2 - 50, -h - 9, 44, 5, '#4caf50');
        b.rect(w / 2 - 50, -h - 4, 44, 4, '#6b3a1f');
      },
    },
    pizzeria: {
      special: true, solid: true, work: true,
      w: [220, 220], h: [118, 118],
      draw(b, w, h) {
        b.rect(-w / 2, -h, w, h, '#f4ead0');
        b.rect(-w / 2 - 5, -h - 9, w + 10, 9, '#2e8b57');
        b.window(-w / 2 + 14, -62, 52, 40, true);
        b.window(w / 2 - 66, -62, 52, 40, true);
        b.rect(-19, -66, 38, 66, '#6b4423');
        for (let i = 0; i < 8; i++) b.shape([[-w / 2 - 8 + i * ((w + 16) / 8), -78], [-w / 2 - 8 + (i + 1) * ((w + 16) / 8), -78], [-w / 2 - 14 + (i + 1) * ((w + 28) / 8), -58], [-w / 2 - 14 + i * ((w + 28) / 8), -58]], i % 2 ? '#ffffff' : '#c0392b');
        b.text('SLICE SLICE BABY', 0, -h + 22, 15, '#1d4d33');
        b.text('PIZZERIA', 0, -h + 36, 10, '#8a2f24');
        b.circle(w / 2 - 22, -h + 22, 12, '#f2b84b');
        b.circle(w / 2 - 25, -h + 19, 2.5, '#c0392b');
        b.circle(w / 2 - 18, -h + 25, 2.5, '#c0392b');
      },
    },
    garage: {
      special: true, solid: true, work: true,
      w: [250, 250], h: [118, 118],
      draw(b, w, h) {
        b.rect(-w / 2, -h, w, h, '#c9ced6');
        b.rect(-w / 2 - 5, -h - 9, w + 10, 9, '#374151');
        b.rect(-w / 2 + 20, -86, 118, 86, '#8b95a3');
        for (let y = -78; y < 0; y += 12) b.line(-w / 2 + 20, y, -w / 2 + 138, y);
        b.rect(w / 2 - 70, -66, 38, 66, '#374151');
        b.window(w / 2 - 120, -62, 40, 32, false);
        b.rect(-w / 2 + 14, -h + 10, w - 28, 26, '#f59e0b');
        b.text('STICK GARAGE', 0, -h + 29, 17, '#1f2937');
        b.circle(w / 2 - 22, -22, 10, '#1f2937');
        b.circle(w / 2 - 22, -22, 4, '#9ca3af');
      },
    },
    secoffice: {
      special: true, solid: true, work: true,
      w: [210, 210], h: [128, 128],
      draw(b, w, h) {
        b.rect(-w / 2, -h, w, h, '#4b5d78');
        b.rect(-w / 2 - 5, -h - 10, w + 10, 10, '#1f2937');
        b.window(-w / 2 + 16, -86, 40, 30, true);
        b.window(w / 2 - 56, -86, 40, 30, true);
        b.window(-w / 2 + 16, -46, 40, 30, false);
        b.window(w / 2 - 56, -46, 40, 30, false);
        b.rect(-19, -62, 38, 62, '#1f2937');
        b.shape([[-14, -h + 12], [14, -h + 12], [14, -h + 34], [0, -h + 46], [-14, -h + 34]], '#e1b12c');
        b.text('STICK SHIELD', 0, -h + 62, 13, '#f1f5f9');
        b.text('SECURITY', 0, -h + 76, 10, '#cbd5e1');
      },
    },
    eatsdepot: {
      special: true, solid: true, work: true,
      w: [230, 230], h: [112, 112],
      draw(b, w, h) {
        b.rect(-w / 2, -h, w, h, '#ffe2c4');
        b.rect(-w / 2 - 5, -h - 9, w + 10, 9, '#c2410c');
        b.rect(-w / 2 + 16, -70, 96, 70, '#7c2d12');
        b.circle(-w / 2 + 44, -14, 12, '#1f2937');
        b.circle(-w / 2 + 88, -14, 12, '#1f2937');
        b.rect(-w / 2 + 50, -44, 34, 26, '#f97316');
        b.window(w / 2 - 80, -60, 54, 38, true);
        b.rect(w / 2 - 110, -62, 26, 62, '#7a5232');
        b.rect(-w / 2 + 12, -h + 8, w - 24, 26, '#f97316');
        b.text('STICK EATS DEPOT', 0, -h + 27, 15, '#ffffff');
      },
    },
    musichall: {
      special: true, solid: true, work: true,
      w: [240, 240], h: [134, 134],
      draw(b, w, h) {
        b.rect(-w / 2, -h, w, h, '#4c3a6e');
        b.rect(-w / 2 - 5, -h - 10, w + 10, 10, '#2e1f4a');
        b.rect(-w / 2 + 16, -h + 12, w - 32, 38, '#1f1535');
        b.text('STICK STAGE', 0, -h + 38, 20, '#fbbf24');
        for (let i = 0; i < 9; i++) b.circle(-w / 2 + 24 + i * ((w - 48) / 8), -h + 56, 3, i % 2 ? '#fde68a' : '#f472b6');
        b.window(-w / 2 + 16, -64, 46, 36, true);
        b.window(w / 2 - 62, -64, 46, 36, true);
        b.rect(-19, -66, 38, 66, '#2e1f4a');
      },
    },
    // The ordinary shops, out in the towns.
    shop: {
      special: true, solid: true,
      w: [180, 180], h: [112, 112],
      draw(b, w, h, r) {
        b.rect(-w / 2, -h, w, h, '#efe3c2');
        b.rect(-w / 2 - 4, -h - 9, w + 8, 9, '#44546a');
        b.window(-w / 2 + 14, -62, 46, 40, false);
        b.window(w / 2 - 60, -62, 46, 40, false);
        b.rect(-19, -66, 38, 66, '#7a5232');
        b.shape([[-w / 2 - 8, -76], [w / 2 + 8, -76], [w / 2 + 18, -56], [-w / 2 - 18, -56]], ['#2c6fbb', '#e67e22', '#2e8b57', '#8e44ad'][Math.floor(r * 4)]);
        b.text('SHOP', 0, -h + 22, 22, '#243447');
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
    // Three shapes of leafy tree (round, tall and thin, birch) and a few leaf colours, all picked by r.
    tree: {
      w: [50, 90], h: [100, 170],
      draw(b, w, h, r) {
        const part = k => (r * k) % 1;
        const kind = r < 0.5 ? 'oak' : r < 0.8 ? 'tall' : 'birch';
        const leaves = kind === 'birch' && part(11) > 0.72
          ? (part(5) > 0.5 ? ['#e3a22f', '#f3c35a'] : ['#d9692a', '#ee9a52'])      // autumn
          : [['#5fae52', '#7cc46a'], ['#4f9e48', '#6db862'], ['#68b45a', '#88cd72'], ['#58a34f', '#76bb67']][Math.floor(part(7) * 4)];
        if (kind === 'birch') leaves[0] = leaves[0] === '#5fae52' ? '#7bbf54' : leaves[0];
        const R = Math.min(w * (kind === 'tall' ? 0.4 : 0.5), h * (kind === 'tall' ? 0.22 : 0.3));
        const th = h * (kind === 'tall' ? 0.42 : 0.52), tw = Math.max(3.5, w * 0.06);
        // The trunk, thick at the foot; birch is white with dark bands.
        const bark = kind === 'birch' ? '#efece4' : '#7a5a3a';
        b.shape([[-tw * 1.7, 0], [-tw * 0.9, -th * 0.25], [-tw * 0.65, -th * 1.05], [tw * 0.65, -th * 1.05], [tw * 0.9, -th * 0.25], [tw * 1.7, 0]], bark);
        if (kind === 'birch') for (let i = 0; i < 4; i++) b.limb(-tw * 0.7, -th * (0.2 + i * 0.22), tw * (0.1 + part(3 + i) * 0.5), -th * (0.2 + i * 0.22) - 1, 2);
        else b.poly([[tw * 0.1, 0], [tw * 1.7, 0], [tw * 0.9, -th * 0.25], [tw * 0.65, -th * 1.05], [tw * 0.1, -th * 1.05]], '#634730');
        // The crown.
        let blobs;
        if (kind === 'tall') {
          const cy = -h + R * 1.9;
          blobs = [[0, cy + R * 0.1, R * 0.95], [-R * 0.12, cy - R * 0.85, R * 0.82], [R * 0.1, cy + R * 0.95, R * 0.85], [0, cy - R * 1.55, R * 0.58], [-R * 0.05, cy + R * 1.65, R * 0.62]];
          b.limb(0, -th, -R * 0.2, cy + R * 0.6, tw * 0.6);
        } else {
          const cy = -h + R * 1.15, s = kind === 'birch' ? 0.9 : 1;
          blobs = [[-0.55, 0.28, 0.55], [0.55, 0.26, 0.56], [0, 0.4, 0.62], [-0.36, -0.22, 0.58], [0.4, -0.2, 0.55], [0.02, -0.5, 0.56]]
            .map(([x, y, q]) => [x * R * s, cy + y * R * s, q * R * s]);
          b.limb(0, -th * 0.9, -R * 0.4, cy + R * 0.3, tw * 0.55);
          b.limb(0, -th * 0.95, R * 0.4, cy + R * 0.2, tw * 0.55);
        }
        b.cloud(blobs, leaves[0], leaves[1]);
        // A few leaf marks in the darker part.
        for (let i = 0; i < 6; i++) {
          const [bx, by, br] = blobs[Math.floor(part(13 + i) * blobs.length)];
          const x = bx + (part(17 + i * 3) - 0.3) * br * 0.9, y = by + (part(19 + i * 5) - 0.2) * br * 0.9;
          b.limb(x, y, x + 4, y - 3, 1.2);
        }
      },
    },
    pine: {
      w: [50, 90], h: [110, 220],
      draw(b, w, h, r) {
        const tiers = 4, tw = Math.max(3, w * 0.05);
        b.shape([[-tw * 1.5, 0], [-tw * 0.7, -h * 0.25], [tw * 0.7, -h * 0.25], [tw * 1.5, 0]], '#6b4a30');
        const green = r > 0.6 ? ['#3d7f4e', '#2f6a40'] : ['#3f8750', '#2f6e43'];
        for (let i = 0; i < tiers; i++) {
          const base = -h * (0.14 + i * 0.2), half = (w / 2) * (1 - i * 0.17), tip = base - h * (i === tiers - 1 ? 0.3 : 0.36);
          // Ragged boughs along the bottom of each tier.
          const lower = [[-half, base], [-half * 0.62, base - 5], [-half * 0.32, base + 1], [0, base - 5], [half * 0.32, base + 1], [half * 0.62, base - 5], [half, base]];
          b.shape([...lower, [0, tip]], green[0]);
          b.poly([[0, tip], [half, base], [half * 0.62, base - 5], [half * 0.32, base + 1], [0, base - 5]], green[1]);
          b.limb(-half * 0.45, base - h * 0.09, -half * 0.12, base - h * 0.13, 1.2);
          b.limb(half * 0.3, base - h * 0.1, half * 0.55, base - h * 0.06, 1.2);
        }
      },
    },
    bush: {
      leans: true,
      w: [36, 60], h: [20, 30],
      draw(b, w, h, r) {
        const g = r > 0.5 ? ['#6bb357', '#86c86e'] : ['#5aa64e', '#78bd64'];
        b.cloud([[-w * 0.26, -h * 0.4, h * 0.5], [w * 0.22, -h * 0.42, h * 0.55], [0, -h * 0.62, h * 0.55]], g[0], g[1]);
        if (r > 0.7) for (const [x, y] of [[-w * 0.2, -h * 0.35], [w * 0.1, -h * 0.55], [w * 0.28, -h * 0.3]]) b.circle(x, y, 1.8, '#d6453d');   // berries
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
    city:    { label: 'City', town: true,    flat: true,  road: true,  gap: 30,  ground: '#b3b3b3', items: [['building', 6], ['lamp', 2], ['tree', 1], ['shop', 1], ['bank', 0.8], ['hotel', 0.8], ['cafe', 0.8], ['hospital', 0.5], ['school', 0.5], ['cinema', 0.5], ['firestation', 0.4], ['church', 0.4], ['townhall', 0.3]] },
    suburbs: { label: 'Suburbs', town: true, flat: true,  road: true,  gap: 55,  ground: '#9ccf7c', items: [['house', 5], ['tree', 2], ['fence', 2], ['mailbox', 1], ['lamp', 1], ['shop', 1], ['church', 0.5], ['school', 0.5], ['cafe', 0.5], ['firestation', 0.3]] },
    forest:  { label: 'Forest',  flat: false, road: false, gap: 25,  ground: '#74b05a', items: [['pine', 5], ['tree', 4], ['bush', 2], ['rock', 1]] },
    farm:    { label: 'Farm',    flat: true,  road: false, gap: 110, ground: '#b9c96a', items: [['barn', 2], ['silo', 2], ['hay', 3], ['fence', 3], ['tree', 1]] },
    desert:  { label: 'Desert',  flat: false, road: false, gap: 170, ground: '#e8cf8b', items: [['cactus', 5], ['rock', 3]] },
    prison:  { label: 'Prison',  flat: true,  road: false, gap: 999, ground: '#a3a3a8', items: [] },
    village:    { label: 'Ski village', world: 'frost', town: true, flat: true,  road: true,  gap: 70, ground: '#edf2f7', items: [['cabin', 6], ['lodge', 1], ['church', 0.5], ['cafe', 0.6], ['firestation', 0.25], ['snowman', 2], ['snowpine', 3], ['lamp', 2], ['fence', 1], ['shop', 1]] },
    snowforest: { label: 'Snow forest', world: 'frost', flat: false, road: false, gap: 28, ground: '#e3ebf3', items: [['snowpine', 8], ['snowrock', 2], ['deadtree', 2]] },
    slopes:     { label: 'Ski slopes',  world: 'frost', flat: false, road: false, gap: 80, ground: '#f6f9fc', items: [['snowpine', 4], ['snowrock', 1]] },
    downtown:   { label: 'Downtown',    world: 'harbor', town: true, flat: true, road: true,  gap: 14, ground: '#aab1ba', items: [['skyscraper', 8], ['building', 1], ['lamp', 2], ['shop', 1], ['hotel', 1], ['bank', 1], ['hospital', 0.6], ['cinema', 0.5], ['cafe', 0.7], ['townhall', 0.3]] },
    docks:      { label: 'Docks',       world: 'harbor', flat: true, road: true, sea: true, gap: 36, ground: '#8d98a3', items: [['container', 9], ['crane', 1], ['warehouse', 3], ['lamp', 1]] },
    factory:    { label: 'Industrial',  world: 'harbor', flat: true, road: true, gap: 50, ground: '#9b958c', items: [['factory', 3], ['tank', 3], ['smokestack', 2], ['warehouse', 1]] },
    airport: { label: 'Airport', flat: true,  road: true,  gap: 500, ground: '#a9b3a0', items: [['hangar', 2], ['tower', 1]] },
  };

  return { TYPES, DISTRICTS };
})();
