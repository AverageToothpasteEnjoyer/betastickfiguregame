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

    // ---------------------------------------------------------- Story Mode: the valley of Kravix
    // Landmarks are placed by hand (see STORY in world.js). Some change as the story goes on:
    // they ask Story for its flags while they are drawn.
    diner: {
      special: true, solid: true, w: [300, 300], h: [124, 124],
      draw(b, w, h) {
        const flag = storyFlag;
        const burnt = flag('dinerBurnt') && !flag('dinerRebuilt');
        // the big sign on two poles
        b.line(-62, -h - 8, -62, -h - 40); b.line(62, -h - 8, 62, -h - 40);
        b.rect(-104, -h - 92, 208, 54, burnt ? '#5b4a44' : '#c0392b');
        b.rect(-98, -h - 86, 196, 42, burnt ? '#3f3430' : '#e74c3c');
        b.text("JUNE'S", 0, -h - 52, 32, burnt ? '#8a7f78' : '#fff7d6');
        for (let i = 0; i < 11; i++) b.circle(-96 + i * 19.2, -h - 92, 3, burnt ? '#555' : (Math.floor(Date.now() / 400) + i) % 2 ? '#ffe27a' : '#fff');
        if (flag('dinerMourning')) { b.rect(78, -h - 92, 14, 54, '#15151a'); b.rect(-92, -h - 92, 14, 54, '#15151a'); }
        // chrome roof and the long body
        b.rect(-w / 2 - 5, -h - 9, w + 10, 9, '#aeb6bf');
        b.rect(-w / 2, -h, w, h, burnt ? '#7d746c' : '#f6ecd6');
        b.rect(-w / 2, -h + 6, w, 9, burnt ? '#4a4440' : '#2bb3a3');
        b.rect(-w / 2, -26, w, 8, burnt ? '#4a4440' : '#2bb3a3');
        // windows with booths behind them
        for (const side of [-1, 1]) {
          for (let i = 0; i < 3; i++) {
            const x = side < 0 ? -w / 2 + 14 + i * 38 : w / 2 - 46 - i * 38;
            b.window(x, -92, 32, 40, !burnt);
            if (flag('dinerBoarded') && !flag('dinerRebuilt')) {
              b.rect(x - 3, -84, 38, 7, '#9a6b45'); b.rect(x - 3, -66, 38, 7, '#8a5d3b');
            } else if (!burnt) {
              b.circle(x + 16, -60, 5, '#c0392b');
            }
          }
        }
        // the door, in the middle, under a striped awning
        b.rect(-21, -76, 42, 76, burnt ? '#3a3430' : '#2bb3a3');
        b.glass(-15, -70, 30, 32);
        for (let i = 0; i < 6; i++) b.rect(-36 + i * 12, -96, 12, 14, burnt ? '#555' : i % 2 ? '#fff' : '#c0392b');
        b.text(burnt ? 'CLOSED' : flag('dinerNewSign') ? 'SINCE 1974' : 'OPEN 6AM', 0, -h + 34, 11, burnt ? '#e5e7eb' : '#7a1f1f');
        if (flag('dinerReopened')) {
          for (let i = 0; i < 14; i++) b.shape([[-w / 2 + i * (w / 14), -h - 12], [-w / 2 + (i + 1) * (w / 14), -h - 12], [-w / 2 + (i + 0.5) * (w / 14), -h + 2]], ['#e74c3c', '#f1c40f', '#3498db', '#2ecc71'][i % 4]);
        }
        if (flag('dinerMourning')) for (const fx of [-36, -28, 28, 36]) { b.line(fx, 0, fx, -14); b.circle(fx, -16, 4, fx < 0 ? '#f9a8d4' : '#fde68a'); }
        if (burnt) for (let i = 0; i < 3; i++) b.smoke(-80 + i * 70, -h - 10);
      },
    },
    lighthouse: {
      solid: true, w: [96, 96], h: [380, 380],
      draw(b, w, h) {
        const top = -h + 70;
        for (let i = 0; i < 6; i++) {
          const y0 = -(h - 70) * (i / 6), y1 = -(h - 70) * ((i + 1) / 6);
          const half = y => w / 2 - (-y / (h - 70)) * w * 0.18;
          b.shape([[-half(y0), y0], [half(y0), y0], [half(y1), y1], [-half(y1), y1]], i % 2 ? '#c0392b' : '#f5f5f0');
        }
        b.rect(-w * 0.38, top - 6, w * 0.76, 8, '#2f3640');
        for (let x = -w * 0.34; x <= w * 0.34; x += 8) b.line(x, top - 6, x, top - 20);
        b.line(-w * 0.36, top - 20, w * 0.36, top - 20);
        b.rect(-w * 0.24, top - 52, w * 0.48, 34, '#2f3640');
        b.glass(-w * 0.2, top - 49, w * 0.4, 28);
        b.circle(0, top - 35, 9, '#ffe27a');
        b.dome(0, top - 52, w * 0.28, 22, '#c0392b');
        b.line(0, top - 74, 0, top - 92);
        b.rect(-14, -50, 28, 50, '#2f3640');
        for (const y of [-h * 0.35, -h * 0.6]) b.window(-6, y, 12, 16, true);
        // a sweeping beam, brightest at night
        const a = Date.now() / 1400, reach = 520, spread = 0.07;
        const dir = Math.cos(a);
        b.glow([[0, top - 35], [dir * reach, top - 35 - reach * spread], [dir * reach, top - 35 + reach * spread]], storyDark() ? 'rgba(255, 236, 150, 0.32)' : 'rgba(255, 245, 190, 0.12)');
      },
    },
    vanetower: {
      special: true, solid: true, w: [210, 210], h: [880, 880],
      draw(b, w, h) {
        b.rect(-w / 2, -h, w, h, '#3b3f5c');
        b.rect(-w / 2, -h, 14, h, '#2c2f47');
        b.rect(w / 2 - 14, -h, 14, h, '#2c2f47');
        const cols = 7, left = -(cols * 24 - 8) / 2;
        for (let y = -h + 40, row = 0; y < -90; y += 26, row++) {
          for (let c = 0; c < cols; c++) b.window(left + c * 24, y, 16, 16, (row * 3 + c * 7) % 5 < 3);
        }
        // the crown and the name
        b.shape([[-w / 2, -h], [-w / 2 + 30, -h - 60], [w / 2 - 30, -h - 60], [w / 2, -h]], '#2c2f47');
        b.rect(-70, -h - 52, 140, 38, '#14142a');
        b.text('VANE', 0, -h - 22, 30, storyFlag('vaneFallen') ? '#6b6b7a' : '#c4b5fd');
        b.line(0, -h - 60, 0, -h - 150);
        b.window(-4, -h - 154, 8, 8, Math.floor(Date.now() / 600) % 2 === 0);
        // a revolving door and a canopy
        b.rect(-60, -102, 120, 14, '#14142a');
        b.text('VANE HOLDINGS', 0, -92, 10, '#c4b5fd');
        b.rect(-30, -84, 60, 84, '#1e2036');
        b.glass(-26, -80, 52, 76);
        b.line(0, -80, 0, -4);
      },
    },
    policehq: {
      special: true, solid: true, w: [250, 250], h: [160, 160],
      draw(b, w, h) {
        b.rect(-w / 2, -h, w, h, '#c9d3df');
        b.rect(-w / 2 - 5, -h - 10, w + 10, 10, '#1e3a8a');
        b.rect(-w / 2 + 20, -h + 14, w - 40, 30, '#1e3a8a');
        b.text('POLICE', 0, -h + 37, 22, '#ffffff');
        for (let x = -w / 2 + 20; x < w / 2 - 30; x += 46) if (Math.abs(x + 15) > 40) b.window(x, -h + 62, 30, 30, true);
        b.rect(-26, -78, 52, 78, '#1e2a44');
        b.glass(-22, -74, 44, 40);
        b.rect(-40, -10, 80, 10, '#9aa6b5');
        b.rect(-12, -h - 26, 24, 16, '#1e3a8a');
        b.circle(0, -h - 30, 7, Math.floor(Date.now() / 500) % 2 ? '#3b82f6' : '#ef4444');
        b.line(w / 2 + 16, 0, w / 2 + 16, -h - 40);
        b.rect(w / 2 + 16, -h - 40, 30, 18, '#1d4ed8');
      },
    },
    newsoffice: {
      special: true, solid: true, w: [220, 220], h: [220, 220],
      draw(b, w, h) {
        b.rect(-w / 2, -h, w, h, '#a5523d');
        for (let y = -h + 12; y < -8; y += 12) b.line(-w / 2, y, w / 2, y);
        b.rect(-w / 2 + 14, -h + 16, w - 28, 34, '#111827');
        b.text('STICK NEWS', 0, -h + 41, 22, '#ef4444');
        for (let y = -h + 70; y < -96; y += 46) for (let x = -w / 2 + 18; x < w / 2 - 20; x += 44) b.window(x, y, 28, 30, (x + y) % 3 !== 0);
        b.rect(-22, -74, 44, 74, '#3b2a1f');
        b.dome(w / 2 - 40, -h, 26, 14, '#d1d5db');
        b.line(w / 2 - 40, -h - 14, w / 2 - 22, -h - 34);
        b.line(-w / 2 + 34, -h, -w / 2 + 34, -h - 70);
        b.line(-w / 2 + 22, -h - 50, -w / 2 + 46, -h - 50);
      },
    },
    ferriswheel: {
      w: [270, 270], h: [300, 300],
      draw(b, w, h) {
        const cx = 0, cy = -h + 130, r = 118, t = Date.now() / 9000;
        b.shape([[-70, 0], [-8, cy + 4], [8, cy + 4], [70, 0], [56, 0], [0, cy + 22], [-56, 0]], '#7f8c8d');
        b.ring(cx, cy, r);
        b.ring(cx, cy, r - 8);
        for (let i = 0; i < 12; i++) {
          const a = t * Math.PI * 2 + (i / 12) * Math.PI * 2;
          b.line(cx, cy, cx + Math.cos(a) * r, cy + Math.sin(a) * r);
        }
        b.circle(cx, cy, 10, '#f1c40f');
        for (let i = 0; i < 12; i++) {
          const a = t * Math.PI * 2 + (i / 12) * Math.PI * 2, px = cx + Math.cos(a) * r, py = cy + Math.sin(a) * r;
          b.line(px, py, px, py + 10);
          b.rect(px - 11, py + 10, 22, 16, ['#e74c3c', '#3498db', '#f1c40f', '#2ecc71', '#9b59b6', '#e67e22'][i % 6]);
        }
      },
    },
    fountain: {
      w: [110, 110], h: [70, 70],
      draw(b, w) {
        const t = Date.now() / 300;
        b.rect(-w / 2, -22, w, 22, '#b8c0c8');
        b.rect(-w / 2 + 6, -18, w - 12, 8, '#7fc4e8');
        b.rect(-8, -56, 16, 36, '#b8c0c8');
        b.dome(0, -56, 22, 8, '#b8c0c8');
        for (let i = 0; i < 5; i++) {
          const dx = (i - 2) * 9 + Math.sin(t + i) * 2;
          b.glow([[0, -62], [dx * 2.4, -30], [dx * 2.4 + 2, -30]], 'rgba(150, 210, 255, 0.85)');
        }
      },
    },
    bench: {
      leans: true, w: [54, 54], h: [24, 24],
      draw(b, w, h) {
        b.rect(-w / 2, -h, w, 5, '#9a6b45');
        b.rect(-w / 2, -h - 12, w, 5, '#9a6b45');
        b.line(-w / 2 + 6, 0, -w / 2 + 6, -h); b.line(w / 2 - 6, 0, w / 2 - 6, -h);
        b.line(-w / 2 + 4, -h, -w / 2 + 4, -h - 12); b.line(w / 2 - 4, -h, w / 2 - 4, -h - 12);
      },
    },
    bandstand: {
      solid: true, w: [210, 210], h: [130, 130],
      draw(b, w, h) {
        b.rect(-w / 2, -18, w, 18, '#e8e2d0');
        for (const x of [-w / 2 + 10, -w / 6, w / 6, w / 2 - 10]) b.rect(x - 4, -h + 30, 8, h - 48, '#f5f5f0');
        b.shape([[-w / 2 - 12, -h + 30], [0, -h - 34], [w / 2 + 12, -h + 30]], '#2e7d5b');
        b.line(0, -h - 34, 0, -h - 56);
        b.shape([[0, -h - 56], [18, -h - 50], [0, -h - 44]], '#e74c3c');
        for (let i = 0; i < 10; i++) b.shape([[-w / 2 + i * (w / 10), -h + 30], [-w / 2 + (i + 1) * (w / 10), -h + 30], [-w / 2 + (i + 0.5) * (w / 10), -h + 44]], ['#e74c3c', '#f1c40f', '#3498db'][i % 3]);
      },
    },
    cemetery: {
      w: [380, 380], h: [70, 70],
      draw(b, w) {
        const flag = storyFlag;
        // iron railings and a gate arch
        for (let x = -w / 2; x <= w / 2; x += 12) { if (Math.abs(x) > 34) b.line(x, 0, x, -38); }
        b.line(-w / 2, -30, -36, -30); b.line(36, -30, w / 2, -30);
        b.line(-34, 0, -34, -86); b.line(34, 0, 34, -86);
        b.shape([[-40, -86], [0, -108], [40, -86], [34, -80], [0, -98], [-34, -80]], '#3f3f46');
        b.text('REST', 0, -88, 9, '#e5e7eb');
        // headstones behind the railings
        const stones = [[-160, 26], [-118, 30], [-74, 24], [70, 28], [112, 22], [150, 30]];
        for (const [x, s] of stones) { b.rect(x - s / 2, -s - 8, s, s + 8, '#9ca3af'); b.dome(x, -s - 8, s / 2, s / 3, '#9ca3af'); }
        // Grandpa Walter, under the old tree, with a bench
        b.rect(-190, -40, 8, 40, '#6b5a4a'); b.cloud([[-196, -64, 18], [-178, -70, 20], [-186, -84, 16]], '#4f9e48', '#6db862');
        b.rect(-150, -46, 34, 46, '#c7c9cc'); b.dome(-133, -46, 17, 10, '#c7c9cc'); b.text('WALTER', -133, -24, 7, '#374151');
        if (flag('nanaGrave')) {
          b.rect(-108, -48, 34, 48, '#e5e7eb'); b.dome(-91, -48, 17, 10, '#e5e7eb'); b.text('JUNE', -91, -26, 8, '#374151');
          for (const fx of [-104, -96, -88, -80]) { b.line(fx, 0, fx, -10); b.circle(fx, -12, 3.5, ['#f9a8d4', '#fde68a', '#c4b5fd', '#fca5a5'][(fx + 104) / 8]); }
        }
      },
    },
    memorial: {
      w: [96, 96], h: [170, 170],
      draw(b, w, h) {
        if (!storyFlag('memorial')) return;
        b.rect(-38, -54, 76, 54, '#c7c9cc');
        b.rect(-44, -60, 88, 8, '#aeb2b8');
        b.text('JUNE', 0, -30, 13, '#374151');
        b.text('1948 - 2026', 0, -14, 8, '#4b5563');
        // a bronze Nana with her spatula held high
        const c = '#b08d57';
        b.circle(0, -h + 18, 12, c); b.circle(0, -h + 4, 7, c);
        b.shape([[-14, -60], [-10, -h + 32], [10, -h + 32], [14, -60]], c);
        b.limb(8, -h + 40, 26, -h + 8, 5); b.limb(26, -h + 8, 30, -h - 6, 3);
        b.rect(24, -h - 14, 16, 8, c);
        for (const fx of [-30, -22, 22, 30]) { b.line(fx, -60, fx, -70); b.circle(fx, -72, 4, fx < 0 ? '#f9a8d4' : '#fde68a'); }
      },
    },
    busstop: {
      w: [90, 90], h: [100, 100],
      draw(b, w, h) {
        b.rect(-40, -h + 20, 80, 8, '#4b5563');
        b.line(-36, 0, -36, -h + 20); b.line(36, 0, 36, -h + 20);
        b.glass(-34, -h + 28, 68, 54);
        b.rect(-28, -26, 56, 6, '#9a6b45');
        b.line(52, 0, 52, -h - 10);
        b.circle(52, -h - 18, 14, '#2563eb');
        b.text('BUS', 52, -h - 14, 10, '#ffffff');
      },
    },
    salhangar: {
      special: true, w: [290, 290], h: [140, 140],   // not solid: planes take off past it from the strip
      draw(b, w, h) {
        b.dome(0, 0, w / 2, h, '#b8bfc6');
        for (let x = -w / 2 + 30; x < w / 2 - 20; x += 30) b.line(x, -Math.sqrt(Math.max(0, 1 - (x / (w / 2)) ** 2)) * h + 4, x, -4);
        b.rect(-w * 0.3, -h * 0.6, w * 0.6, h * 0.6, '#5b6570');
        b.rect(-w * 0.36, -h - 6, w * 0.72, 28, '#c0392b');
        b.text("SAL'S FLYING CIRCUS", 0, -h + 13, 14, '#fff7d6');
        b.rect(-20, -60, 40, 60, '#7a5232');
      },
    },
    windsock: {
      w: [50, 50], h: [120, 120],
      draw(b, w, h) {
        const flap = Math.sin(Date.now() / 260) * 4;
        b.line(0, 0, 0, -h);
        b.shape([[0, -h], [36, -h + 4 + flap], [34, -h + 14 + flap], [0, -h + 20]], '#f97316');
        b.shape([[12, -h + 1 + flap / 3], [22, -h + 2 + flap / 2], [22, -h + 17 + flap / 2], [12, -h + 18]], '#ffffff');
      },
    },
    treehouse: {
      w: [200, 200], h: [320, 320],
      draw(b, w, h) {
        b.shape([[-22, 0], [-14, -h * 0.5], [-10, -h * 0.85], [10, -h * 0.85], [14, -h * 0.5], [22, 0]], '#7a5a3a');
        b.cloud([[-60, -h + 70, 48], [50, -h + 64, 52], [0, -h + 40, 56], [-30, -h + 100, 40], [40, -h + 104, 40]], '#4f9e48', '#6db862');
        // the house in the branches, with a ladder and a hand-painted sign
        b.rect(-58, -h * 0.55 - 10, 116, 12, '#8a5d3b');
        b.rect(-48, -h * 0.55 - 70, 96, 60, '#b07a4a');
        b.shape([[-56, -h * 0.55 - 70], [0, -h * 0.55 - 104], [56, -h * 0.55 - 70]], '#8a3b2e');
        b.window(-34, -h * 0.55 - 58, 24, 22, true);
        b.rect(8, -h * 0.55 - 52, 26, 42, '#6b4423');
        for (let y = -h * 0.55 + 2; y < 0; y += 16) b.line(-74, y, -60, y);
        b.line(-74, 0, -74, -h * 0.55 + 2); b.line(-60, 0, -60, -h * 0.55 + 2);
        b.rect(-30, -h * 0.55 - 132, 60, 18, '#f2e2b6');
        b.text('NO GROWNUPS', 0, -h * 0.55 - 119, 9, '#7a1f1f');
        b.line(0, -h * 0.55 - 114, 0, -h * 0.55 - 104);
      },
    },
    radiotower: {
      solid: true, w: [90, 90], h: [440, 440],
      draw(b, w, h) {
        b.line(-w / 2, 0, -4, -h); b.line(w / 2, 0, 4, -h);
        for (let i = 1; i < 12; i++) {
          const y = -h * (i / 12), half = (w / 2) * (1 - i / 12) + 4;
          b.line(-half, y, half, y);
          b.line(-half, y, half * 0.9, y + h / 12);
        }
        b.circle(0, -h - 4, 6, Math.floor(Date.now() / 700) % 2 ? '#ef4444' : '#7f1d1d');
        b.rect(-40, -36, 80, 36, '#c9b48a');
        b.rect(-10, -30, 20, 30, '#6b4423');
        b.text('KRVX', 0, -40, 11, '#7a1f1f');
      },
    },
    drivein: {
      w: [320, 320], h: [200, 200],
      draw(b, w, h) {
        b.line(-w / 2 + 20, 0, -w / 2 + 20, -h + 60); b.line(w / 2 - 20, 0, w / 2 - 20, -h + 60);
        b.rect(-w / 2, -h, w, 140, '#f5f5f0');
        b.rect(-w / 2 + 8, -h + 8, w - 16, 124, storyDark() ? '#9fb6d6' : '#e5e7eb');
        b.text('SUNDOWN DRIVE-IN', 0, -h + 74, 18, '#7a1f1f');
        for (let x = -w / 2 + 40; x < w / 2 - 30; x += 60) { b.line(x, 0, x, -26); b.rect(x - 6, -36, 12, 10, '#4b5563'); }
      },
    },
    observatory: {
      special: true, solid: true, w: [210, 210], h: [150, 150],
      draw(b, w, h) {
        b.rect(-w / 2, -h + 50, w, h - 50, '#e8ecf0');
        b.dome(0, -h + 50, w * 0.42, 90, '#d6dce2');
        b.shape([[-10, -h + 50], [-10, -h - 38], [10, -h - 38], [10, -h + 50]], '#2c3440');
        b.shape([[4, -h - 10], [70, -h - 64], [78, -h - 54], [12, -h + 2]], '#4b5563');
        b.window(-w / 2 + 16, -h + 70, 28, 26, true);
        b.window(w / 2 - 44, -h + 70, 28, 26, true);
        b.rect(-20, -66, 40, 66, '#3b4a5a');
        b.text('OBSERVATORY', 0, -h + 64, 10, '#374151');
      },
    },
    chopshop: {
      special: true, solid: true, w: [270, 270], h: [130, 130],
      draw(b, w, h) {
        b.rect(-w / 2, -h, w, h, '#6b6f75');
        for (let x = -w / 2 + 10; x < w / 2; x += 14) b.line(x, -h + 4, x, -4);
        b.rect(-w / 2 - 4, -h - 8, w + 8, 8, '#3f3f46');
        b.rect(-w / 2 + 16, -90, 96, 90, '#8b8f96');
        for (let y = -82; y < 0; y += 11) b.line(-w / 2 + 16, y, -w / 2 + 112, y);
        b.rect(-20, -72, 40, 72, '#2f3136');
        b.rect(-w / 2 + 20, -h + 10, w - 40, 26, '#1f2937');
        b.text('KNOX AUTO', 0, -h + 29, 17, '#f59e0b');
        b.text('NO QUESTIONS', w / 2 - 60, -40, 9, '#d1d5db');
      },
    },
    warehouse13: {
      special: true, solid: true, w: [290, 290], h: [140, 140],
      draw(b, w, h) {
        b.rect(-w / 2, -h, w, h, '#8796a5');
        for (let x = -w / 2 + 10; x < w / 2; x += 12) b.line(x, -h + 4, x, -6);
        b.shape([[-w / 2 - 6, -h], [w / 2 + 6, -h], [w / 2, -h - 20], [-w / 2, -h - 20]], '#4b5563');
        b.rect(-w / 2 + 18, -h + 14, 70, 56, '#f5f5f0');
        b.text('13', -w / 2 + 53, -h + 58, 40, '#111827');
        b.rect(w / 2 - 96, -h + 18, 78, 22, '#2c2f47');
        b.text('VANE', w / 2 - 57, -h + 35, 15, '#c4b5fd');
        b.rect(-30, -84, 60, 84, '#5f6b76');
        b.line(0, -84, 0, 0);
      },
    },
    palm: {
      w: [60, 90], h: [150, 230],
      draw(b, w, h, r) {
        const lean = (r - 0.5) * 40;
        for (let i = 0; i < 8; i++) {
          const t0 = i / 8, t1 = (i + 1) / 8;
          const x0 = lean * t0 * t0, x1 = lean * t1 * t1, half0 = 7 - t0 * 3, half1 = 7 - t1 * 3;
          b.shape([[x0 - half0, -h * t0], [x0 + half0, -h * t0], [x1 + half1, -h * t1], [x1 - half1, -h * t1]], i % 2 ? '#9a7b55' : '#8a6b45');
        }
        const tx = lean, ty = -h;
        for (let i = 0; i < 6; i++) {
          const a = -Math.PI + (i / 5) * Math.PI, len = w * 0.85;
          const ex = tx + Math.cos(a) * len, ey = ty + Math.sin(a) * len * 0.35 + len * 0.3;
          b.shape([[tx, ty], [(tx + ex) / 2, Math.min(ty, ey) - 14], [ex, ey], [(tx + ex) / 2, Math.min(ty, ey) - 4]], i % 2 ? '#3f9a4f' : '#4fae5c');
        }
        b.circle(tx - 5, ty + 6, 5, '#7a5a3a'); b.circle(tx + 5, ty + 7, 5, '#7a5a3a');
      },
    },
    beachhut: {
      w: [72, 92], h: [84, 96],
      draw(b, w, h, r) {
        const c = ['#e74c3c', '#3498db', '#f1c40f', '#2ecc71', '#9b59b6'][Math.floor(r * 5)];
        b.rect(-w / 2, -h + 24, w, h - 24, '#fff7e6');
        for (let x = -w / 2 + 8; x < w / 2; x += 16) b.rect(x, -h + 24, 8, h - 24, c);
        b.shape([[-w / 2 - 6, -h + 24], [0, -h], [w / 2 + 6, -h + 24]], c);
        b.rect(-12, -44, 24, 44, '#7a5232');
      },
    },
    umbrella: {
      w: [64, 64], h: [74, 74],
      draw(b, w, h, r) {
        b.line(0, 0, 0, -h + 10);
        const c = ['#e74c3c', '#f1c40f', '#3498db'][Math.floor(r * 3)];
        b.dome(0, -h + 14, w / 2, 18, c);
        b.rect(-26, -8, 52, 6, '#fff');
      },
    },
    edgepier: {
      w: [80, 80], h: [100, 100],
      draw(b, w, h) {
        b.rect(-40, -36, 80, 8, '#9a6b45');
        for (const x of [-36, -12, 12, 36]) b.line(x, 0, x, -36);
        b.line(0, -36, 0, -h);
        b.rect(-38, -h - 10, 76, 30, '#fff7e6');
        b.text('END OF', 0, -h + 2, 9, '#7a1f1f');
        b.text('THE LINE', 0, -h + 14, 9, '#7a1f1f');
      },
    },
    roadblock: {
      w: [130, 130], h: [90, 90],
      draw(b, w, h) {
        for (const x of [-50, 50]) b.line(x, 0, x, -42);
        for (let i = 0; i < 7; i++) b.rect(-60 + i * 17, -46, 17, 12, i % 2 ? '#fff' : '#e74c3c');
        b.rect(-58, -h - 12, 116, 36, '#fde047');
        b.text('ROAD CLOSED', 0, -h + 4, 11, '#111827');
        b.text('avalanche zone', 0, -h + 16, 8, '#111827');
      },
    },
    // Sal's grass airstrip: a hand-painted sign, landing cones, a fuel pump.
    stripsign: {
      w: [90, 90], h: [70, 70],
      draw(b, w, h) {
        b.line(-30, 0, -30, -40); b.line(30, 0, 30, -40);
        b.rect(-44, -h, 88, 32, '#fff7e6');
        b.text('SAL\'S STRIP', 0, -h + 14, 10, '#7a1f1f');
        b.text('RWY 09 · GRASS', 0, -h + 26, 8, '#374151');
      },
    },
    cone: {
      w: [20, 20], h: [22, 22],
      draw(b) {
        b.shape([[-9, 0], [-2, -22], [2, -22], [9, 0]], '#f97316');
        b.rect(-6, -12, 12, 4, '#ffffff');
      },
    },
    fuelpump: {
      w: [40, 40], h: [70, 70],
      draw(b, w, h) {
        b.rect(-14, -h, 28, h, '#c0392b');
        b.rect(-10, -h + 8, 20, 14, '#f5f5f0');
        b.text('AV', 0, -h + 19, 8, '#111827');
        b.line(14, -h + 30, 24, -h + 30); b.line(24, -h + 30, 24, -20);
        b.rect(20, -22, 8, 10, '#374151');
      },
    },
    mesa: {
      leans: true, w: [180, 320], h: [110, 220],
      draw(b, w, h, r) {
        b.shape([[-w / 2, 0], [-w * 0.38, -h * 0.9], [-w * 0.3, -h], [w * 0.28, -h], [w * 0.4, -h * 0.85], [w / 2, 0]], '#c26a3d');
        b.poly([[-w * 0.3, -h], [w * 0.28, -h], [w * 0.31, -h * 0.94], [-w * 0.33, -h * 0.94]], '#e0915c');
        for (let i = 1; i < 4; i++) b.line(-w * 0.38 + i * 6, -h * (0.25 * i), w * 0.4 - i * 6, -h * (0.25 * i));
        if (r > 0.5) b.poly([[w * 0.1, -h], [w * 0.2, -h * 0.6], [w * 0.28, -h]], '#a8562f');
      },
    },
  };

  // Story flags (who runs the diner, what has burnt down...) are only known once Story has loaded.
  function storyFlag(name) { return typeof Story !== 'undefined' && Story.active && Story.flag(name); }
  function storyDark() { return typeof World !== 'undefined' && World.dark; }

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

    // Story Mode: the valley of Kravix, laid out by hand in world.js. (world: 'story' keeps them off the other maps.)
    gullpoint:  { label: 'Gull Point',    world: 'story', flat: false, road: false, sea: true, gap: 95, ground: '#ecd9a0', items: [['palm', 4], ['beachhut', 2], ['umbrella', 2], ['rock', 1], ['bench', 1]] },
    kdocks:     { label: 'Kravix Docks',  world: 'story', flat: true, road: true, sea: true, gap: 36, ground: '#8d98a3', items: [['container', 9], ['crane', 1], ['warehouse', 3], ['lamp', 1]] },
    works:      { label: 'The Works',     world: 'story', flat: true, road: true, gap: 50, ground: '#9b958c', items: [['factory', 3], ['tank', 3], ['smokestack', 2], ['warehouse', 1], ['lamp', 1]] },
    vanestrip:  { label: 'Vane Strip',    world: 'story', town: true, flat: true, road: true, gap: 16, ground: '#aab1ba', items: [['skyscraper', 8], ['building', 1], ['lamp', 2], ['hotel', 1], ['cafe', 0.5], ['cinema', 0.5]] },
    midtown:    { label: 'Midtown',       world: 'story', town: true, flat: true, road: true, gap: 30, ground: '#b3b3b3', items: [['building', 6], ['lamp', 2], ['tree', 1], ['shop', 1], ['hotel', 0.6], ['cafe', 0.8], ['cinema', 0.4], ['church', 0.3]] },
    maplerow:   { label: 'Maple Row',     world: 'story', town: true, flat: true, road: true, gap: 55, ground: '#9ccf7c', items: [['house', 5], ['tree', 2], ['fence', 2], ['mailbox', 1], ['lamp', 1], ['cafe', 0.4]] },
    harborpark: { label: 'Harbor Park',   world: 'story', town: true, flat: true, road: true, gap: 60, ground: '#8fcf6f', items: [['tree', 5], ['bench', 2], ['bush', 2], ['lamp', 2]] },
    oldtown:    { label: 'Old Town',      world: 'story', town: true, flat: true, road: true, gap: 45, ground: '#b9b39f', items: [['house', 4], ['building', 2], ['tree', 2], ['lamp', 2], ['cafe', 0.5], ['mailbox', 1], ['church', 0.3]] },
    kfields:    { label: 'Kravix Fields', world: 'story', flat: true, road: true, gap: 140, ground: '#a8c873', items: [['tree', 3], ['bush', 3], ['fence', 3], ['hay', 2], ['rock', 1], ['lamp', 1]] },
    harmon:     { label: 'Harmon Farms',  world: 'story', flat: true, road: false, gap: 110, ground: '#b9c96a', items: [['barn', 2], ['silo', 2], ['hay', 3], ['fence', 3], ['tree', 1]] },
    pinewood:   { label: 'Pinewood',      world: 'story', flat: false, road: false, gap: 25, ground: '#74b05a', items: [['pine', 5], ['tree', 4], ['bush', 2], ['rock', 1]] },
    sundown:    { label: 'Sundown Flats', world: 'story', flat: false, road: false, gap: 150, ground: '#e8cf8b', items: [['cactus', 5], ['rock', 3]] },
    canyon:     { label: 'Red Canyon',    world: 'story', flat: false, road: false, gap: 120, ground: '#d9a066', items: [['mesa', 3], ['cactus', 2], ['rock', 3]] },
    frostpines: { label: 'Frost Pines',   world: 'story', snow: true, flat: false, road: false, gap: 28, ground: '#e3ebf3', items: [['snowpine', 8], ['snowrock', 2], ['deadtree', 2]] },
    frostpeak:  { label: 'Frost Peak',    world: 'story', snow: true, town: true, flat: true, road: true, gap: 70, ground: '#edf2f7', items: [['cabin', 6], ['lodge', 1], ['cafe', 0.6], ['snowman', 2], ['snowpine', 3], ['lamp', 2], ['fence', 1], ['shop', 1]] },
    summit:     { label: 'The Summit',    world: 'story', snow: true, flat: false, road: false, gap: 80, ground: '#f6f9fc', items: [['snowpine', 4], ['snowrock', 1]] },
  };

  return { TYPES, DISTRICTS };
})();
