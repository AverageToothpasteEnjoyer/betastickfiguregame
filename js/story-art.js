// Story Mode drawings: what the people in the story wear, their faces in the conversation box,
// the insides of the story's buildings, and the markers that show you where to go.
const StoryArt = (() => {
  const P = c => World.paint(c);

  // ------------------------------------------------------------------ accessories
  // Each is drawn in the figure's own coordinates, around its head (radius 11), facing f.
  const R = 11;
  const ACC = {
    bun(g, h, f) {        // Nana: grey hair with a bun, and round glasses
      g.fillStyle = '#c9c9cf';
      g.beginPath(); g.arc(h.x, h.y - 2, R + 1.5, Math.PI * 1.05, Math.PI * 1.95); g.closePath(); g.fill(); g.stroke();
      g.beginPath(); g.arc(h.x - f * 7, h.y - R - 2, 5.5, 0, Math.PI * 2); g.fill(); g.stroke();
      glasses(g, h, f, true);
    },
    beard(g, h, f) {      // Sal: a white beard and an old flying cap with goggles
      g.fillStyle = '#f1f1f1';
      g.beginPath(); g.moveTo(h.x - 8, h.y + 3); g.quadraticCurveTo(h.x + f * 2, h.y + R + 9, h.x + f * 9, h.y + 3); g.closePath(); g.fill(); g.stroke();
      g.fillStyle = '#7a5232';
      g.beginPath(); g.arc(h.x, h.y - 1, R + 1.5, Math.PI * 1.0, Math.PI * 2.0); g.closePath(); g.fill(); g.stroke();
      g.fillStyle = '#9fd8f5';
      for (const dx of [-2, 5]) { g.beginPath(); g.arc(h.x + f * dx, h.y - 7, 3.2, 0, Math.PI * 2); g.fill(); g.stroke(); }
    },
    tophat(g, h, f) {     // Victor Vane: a top hat, a monocle
      g.fillStyle = '#15151a';
      g.fillRect(h.x - 13, h.y - R - 3, 26, 4);
      g.fillRect(h.x - 8, h.y - R - 20, 16, 18);
      g.fillStyle = '#7c3aed';
      g.fillRect(h.x - 8, h.y - R - 7, 16, 3);
      g.strokeStyle = '#d4a42a';
      g.lineWidth *= 0.7;
      g.beginPath(); g.arc(h.x + f * 5, h.y - 2, 3.4, 0, Math.PI * 2); g.stroke();
      g.beginPath(); g.moveTo(h.x + f * 5, h.y + 1.4); g.lineTo(h.x + f * 3, h.y + 9); g.stroke();
    },
    beret(g, h, f) {      // Juno: a red beret, and a pencil
      g.fillStyle = '#c0392b';
      g.beginPath(); g.ellipse(h.x - f * 2, h.y - R + 1, R + 3, 5, -f * 0.25, 0, Math.PI * 2); g.fill(); g.stroke();
      g.strokeStyle = '#e1b12c';
      g.lineWidth *= 1.2;
      g.beginPath(); g.moveTo(h.x - f * 9, h.y - 6); g.lineTo(h.x - f * 15, h.y + 3); g.stroke();
    },
    glasses(g, h, f) { glasses(g, h, f, false); },
    beanie(g, h, f) {     // Pip: a striped beanie with a propeller on top
      g.fillStyle = '#ef4444';
      g.beginPath(); g.arc(h.x, h.y - 1, R + 1.5, Math.PI, Math.PI * 2); g.closePath(); g.fill(); g.stroke();
      g.fillStyle = '#facc15';
      g.fillRect(h.x - R, h.y - 6, R * 2, 3);
      g.beginPath(); g.moveTo(h.x, h.y - R - 2); g.lineTo(h.x, h.y - R - 7); g.stroke();
      const spin = Math.sin(performance.now() / 60) * 7;
      g.beginPath(); g.moveTo(h.x - spin, h.y - R - 8); g.lineTo(h.x + spin, h.y - R - 6); g.stroke();
    },
    scar(g, h, f) {       // Bruno: heavy brows, a scar
      g.lineWidth *= 1.6;
      g.beginPath(); g.moveTo(h.x + f * 1, h.y - 5); g.lineTo(h.x + f * 8, h.y - 6); g.stroke();
      g.strokeStyle = '#b3202a';
      g.lineWidth *= 0.5;
      g.beginPath(); g.moveTo(h.x + f * 3, h.y - 9); g.lineTo(h.x + f * 8, h.y + 4); g.stroke();
    },
    mustache(g, h, f) {   // Chief Stroud: a big mustache
      g.fillStyle = '#3f3f46';
      g.beginPath(); g.ellipse(h.x + f * 6, h.y + 3, 5.5, 2.4, 0, 0, Math.PI * 2); g.fill();
    },
    pearls(g, h, f) {     // Mayor Whitlock: a bob haircut and pearls
      g.fillStyle = '#7a4b2a';
      g.beginPath(); g.arc(h.x, h.y - 1, R + 2, Math.PI * 0.85, Math.PI * 2.15); g.closePath(); g.fill(); g.stroke();
      g.fillStyle = '#ffffff';
      for (let i = -2; i <= 2; i++) { g.beginPath(); g.arc(h.x + i * 3, h.y + R + 4 + Math.abs(i) * -0.6, 1.7, 0, Math.PI * 2); g.fill(); g.stroke(); }
    },
    bandana(g, h, f) {    // Knox: a dark red bandana
      g.fillStyle = '#7f1d1d';
      g.beginPath(); g.arc(h.x, h.y - 1, R + 1.2, Math.PI * 1.02, Math.PI * 1.98); g.closePath(); g.fill(); g.stroke();
      g.beginPath(); g.moveTo(h.x - f * 9, h.y - 5); g.lineTo(h.x - f * 17, h.y - 1); g.lineTo(h.x - f * 15, h.y + 3); g.closePath(); g.fill(); g.stroke();
    },
    curls(g, h, f) {      // Rosa: curls
      g.fillStyle = '#3b2a1f';
      for (const [dx, dy] of [[-9, -5], [-5, -10], [1, -12], [7, -9], [10, -3], [-11, 1]]) { g.beginPath(); g.arc(h.x + dx, h.y + dy, 4, 0, Math.PI * 2); g.fill(); }
    },
    scrubs(g, h, f) {     // a hospital cap (a disguise)
      g.fillStyle = '#7dd3fc';
      g.beginPath(); g.arc(h.x, h.y - 1, R + 1.5, Math.PI * 1.02, Math.PI * 1.98); g.closePath(); g.fill(); g.stroke();
    },
    hood(g, h, f) {       // a hood up (on the run)
      g.fillStyle = '#374151';
      g.beginPath(); g.arc(h.x - f * 1.5, h.y, R + 3.5, Math.PI * 0.62 * (f > 0 ? 1 : 1), Math.PI * 2.38); g.closePath(); g.fill(); g.stroke();
      g.fillStyle = '#ffffff';
      g.beginPath(); g.arc(h.x + f * 2, h.y + 1, R - 2.5, 0, Math.PI * 2); g.fill();
    },
    cap(g, h, f) {        // a mechanic's cap, on backwards (the peak behind)
      g.fillStyle = '#e67e22';
      g.beginPath(); g.arc(h.x, h.y - 1, R + 1.2, Math.PI * 1.02, Math.PI * 1.98); g.closePath(); g.fill(); g.stroke();
      g.fillRect(h.x - f * (R + 7), h.y - 4, R, 3);
    },
    flower(g, h, f) {     // a flower behind the ear
      g.fillStyle = '#f9a8d4';
      for (let i = 0; i < 5; i++) { const a = i * 1.256; g.beginPath(); g.arc(h.x - f * 8 + Math.cos(a) * 3, h.y - 8 + Math.sin(a) * 3, 2.2, 0, Math.PI * 2); g.fill(); }
      g.fillStyle = '#facc15';
      g.beginPath(); g.arc(h.x - f * 8, h.y - 8, 1.6, 0, Math.PI * 2); g.fill();
    },
  };
  function glasses(g, h, f, round) {
    g.lineWidth *= 0.75;
    for (const dx of [2, 8]) {
      g.beginPath();
      if (round) g.arc(h.x + f * dx, h.y - 1, 3, 0, Math.PI * 2);
      else g.rect(h.x + f * dx - 3, h.y - 3.5, 6, 4.5);
      g.stroke();
    }
    g.beginPath(); g.moveTo(h.x + f * 5, h.y - 1.5); g.lineTo(h.x + f * 5, h.y - 1.5); g.stroke();
  }

  const accessory = (kind, def) => {
    const list = [].concat(kind || []).map(k => ACC[k]).filter(Boolean);
    if (!list.length) return null;
    return (g, h, f, scale) => { for (const fn of list) { g.save(); fn(g, h, f, scale); g.restore(); } };
  };

  // ------------------------------------------------------------------ faces in the conversation box
  function portrait(canvas, def) {
    const g = canvas.getContext('2d');
    const w = canvas.width, h = canvas.height;
    g.clearRect(0, 0, w, h);
    g.save();
    g.lineCap = 'round';
    g.lineJoin = 'round';
    const x = w / 2, y = h * 0.46, r = w * 0.27, k = r / R;
    g.strokeStyle = def.color || '#15151a';
    g.lineWidth = 8;
    g.beginPath(); g.moveTo(x, y + r); g.lineTo(x, h - 4); g.stroke();
    g.beginPath(); g.moveTo(x - r * 1.1, h - 4); g.quadraticCurveTo(x, h - 26, x + r * 1.1, h - 4); g.stroke();
    g.fillStyle = '#f7f5ee';
    g.beginPath(); g.arc(x, y, r, 0, Math.PI * 2); g.fill(); g.stroke();
    g.translate(x, y);
    g.scale(k, k);
    g.lineWidth = 2.6 / k;
    g.strokeStyle = def.color || '#15151a';
    const fn = accessory(def.acc, def);
    if (fn) fn(g, { x: 0, y: 0 }, 1, 1);
    if (def.hat) {
      g.fillStyle = def.hat;
      g.strokeStyle = '#111';
      g.beginPath(); g.arc(0, 0, R + 1.2, Math.PI * 1.02, Math.PI * 1.98); g.closePath(); g.fill(); g.stroke();
      g.fillRect(-R - 1 + 2, -2.5, R * 1.5, 3);
    }
    g.restore();
  }

  // ------------------------------------------------------------------ the insides of the story's buildings
  const PLANS = {
    diner: { half: 290, floors: 1, sign: "JUNE'S DINER" },
    lighthouse: { half: 130, floors: 4, sign: 'GULL POINT LIGHTHOUSE' },
    vanetower: { half: 250, floors: 8, sign: 'VANE HOLDINGS' },
    policehq: { half: 260, floors: 2, sign: 'KRAVIX POLICE DEPARTMENT' },
    newsoffice: { half: 230, floors: 3, sign: 'STICK NEWS' },
    observatory: { half: 200, floors: 1, sign: 'SUMMIT OBSERVATORY' },
    chopshop: { half: 270, floors: 1, sign: 'KNOX AUTO' },
    warehouse13: { half: 290, floors: 1, sign: 'WAREHOUSE 13' },
    salhangar: { half: 270, floors: 1, sign: "SAL'S FLYING CIRCUS" },
    // Ordinary buildings the story needs room in (their usual furniture is drawn).
    hospital: { half: 240, floors: 2, sign: 'ST. AGNES HOSPITAL' },
    bank: { half: 240, floors: 2, sign: 'KRAVIX SAVINGS BANK' },
    townhall: { half: 240, floors: 2, sign: 'KRAVIX TOWN HALL' },
    school: { half: 240, floors: 1, sign: 'KRAVIX SCHOOL' },
  };
  const roomPlan = thing => (PLANS[thing.type] ? { ...PLANS[thing.type] } : null);

  // Where the diner's work stations and tables are, from the middle of the room (the door).
  const DINER = { grill: -235, stove: -175, coffee: -118, pie: -64, tables: [92, 170, 246] };

  function box(g, x, y, w, h, fill) { g.fillStyle = P(fill); g.fillRect(x, y, w, h); g.strokeRect(x, y, w, h); }
  function disc(g, x, y, r, fill) { g.fillStyle = P(fill); g.beginPath(); g.arc(x, y, r, 0, Math.PI * 2); g.fill(); g.stroke(); }
  function words(g, text, x, y, size, fill) { g.fillStyle = fill; g.font = `bold ${size}px sans-serif`; g.textAlign = 'center'; g.fillText(text, x, y); }

  function desk(g, x, y, screen = true) {
    box(g, x - 34, y - 30, 68, 6, '#8a6a4a');
    box(g, x - 30, y - 24, 5, 24, '#6b5a4a');
    box(g, x + 25, y - 24, 5, 24, '#6b5a4a');
    if (screen) { box(g, x - 12, y - 52, 24, 18, '#1f2937'); box(g, x - 9, y - 49, 18, 12, '#38bdf8'); box(g, x - 2, y - 34, 4, 4, '#1f2937'); }
  }
  function plant(g, x, y) { box(g, x - 8, y - 16, 16, 16, '#9a6b45'); g.fillStyle = P('#4f9e48'); for (const [dx, dy, r] of [[-6, -24, 7], [5, -27, 8], [0, -34, 7]]) { g.beginPath(); g.arc(x + dx, y + dy, r, 0, Math.PI * 2); g.fill(); g.stroke(); } }
  function frame(g, x, y, w, h, fill) { box(g, x - w / 2, y - h, w, h, '#8a5a3a'); box(g, x - w / 2 + 3, y - h + 3, w - 6, h - 6, fill); }

  const ROOMS = {
    diner(g, b, floor, y) {
      const x = b.x;
      // checkered floor and a long counter with stools
      for (let i = 0; i < (b.half * 2) / 14; i++) { g.fillStyle = P(i % 2 ? '#f5f5f0' : '#2f3640'); g.fillRect(x - b.half + i * 14, y - 3, 14, 3); }
      box(g, x - 268, y - 38, 236, 10, '#c0392b');
      box(g, x - 268, y - 28, 236, 28, '#e8e2d0');
      // stations: grill, stove, coffee, the pie case
      box(g, x + DINER.grill - 26, y - 54, 52, 16, '#4b5563'); g.fillStyle = '#d99a4e'; for (const d of [-12, 0, 12]) { g.beginPath(); g.ellipse(x + DINER.grill + d, y - 56, 6, 2.5, 0, 0, Math.PI * 2); g.fill(); }
      box(g, x + DINER.stove - 22, y - 52, 44, 14, '#6b7280'); disc(g, x + DINER.stove - 9, y - 54, 5, '#f8fafc'); disc(g, x + DINER.stove + 9, y - 54, 5, '#facc15');
      box(g, x + DINER.coffee - 14, y - 70, 28, 32, '#1f2937'); box(g, x + DINER.coffee - 8, y - 50, 16, 10, '#7a4b2a'); disc(g, x + DINER.coffee + 18, y - 42, 4, '#f5f5f0');
      box(g, x + DINER.pie - 22, y - 66, 44, 28, '#dbeafe'); g.fillStyle = P('#d99a4e'); g.beginPath(); g.arc(x + DINER.pie, y - 44, 10, Math.PI, 0); g.fill(); g.stroke();
      // the back wall: menu board, photos, a clock
      box(g, x - 240, y - 96, 120, 34, '#2f3640');
      words(g, 'THUNDER PANCAKES', x - 180, y - 82, 9, '#fde68a');
      words(g, '$4.50  ·  PIE OF THE DAY', x - 180, y - 70, 8, '#f5f5f0');
      for (const [dx, c] of [[-96, '#fde68a'], [-74, '#bfdbfe'], [-52, '#fbcfe8']]) frame(g, x + dx, y - 64, 18, 22, c);
      disc(g, x + 50, y - 82, 9, '#ffffff'); g.beginPath(); g.moveTo(x + 50, y - 82); g.lineTo(x + 50, y - 88); g.moveTo(x + 50, y - 82); g.lineTo(x + 54, y - 80); g.stroke();
      // booths and tables
      for (const [i, tx] of DINER.tables.entries()) {
        box(g, tx + x - 34, y - 46, 8, 46, '#2bb3a3');
        box(g, tx + x + 26, y - 46, 8, 46, '#2bb3a3');
        box(g, tx + x - 22, y - 30, 44, 6, '#e8e2d0');
        box(g, tx + x - 3, y - 24, 6, 24, '#9aa3ad');
        words(g, String(i + 1), tx + x, y - 50, 10, '#7a1f1f');
      }
      // the jukebox
      box(g, x + b.half - 26, y - 58, 22, 58, '#c0392b'); box(g, x + b.half - 22, y - 50, 14, 14, '#fde68a');
      if (Story.flag('nanaPhoto')) { frame(g, x + 4, y - 60, 26, 30, '#fde68a'); words(g, '♥', x + 4, y - 40, 12, '#c0392b'); }
      return true;
    },
    lighthouse(g, b, floor, y) {
      const x = b.x;
      for (const dx of [-60, 60]) { disc(g, x + dx, y - 62, 11, '#bfe6ff'); }
      if (floor === b.floors - 1) {
        box(g, x - 28, y - 56, 56, 56, '#4b5563');   // low enough that the floor's name stays readable
        g.fillStyle = 'rgba(255, 230, 130, 0.85)'; g.beginPath(); g.arc(x, y - 72, 19, 0, Math.PI * 2); g.fill(); g.stroke();
        words(g, 'THE LAMP', x, y - 30, 9, '#f5f5f0');
      } else {
        box(g, x - 90, y - 40, 34, 40, '#8a6a4a');
        box(g, x + 70, y - 22, 30, 22, '#9a6b45');
        if (floor === 0) { box(g, x + 40, y - 70, 40, 30, '#e8dcc0'); words(g, 'KEEPER\'S LOG', x + 60, y - 52, 6, '#3b2a1f'); }
      }
      return true;
    },
    vanetower(g, b, floor, y) {
      const x = b.x;
      if (floor === 0) {
        box(g, x - 200, y - 34, 110, 34, '#2c2f47');
        words(g, 'RECEPTION', x - 145, y - 18, 9, '#c4b5fd');
        box(g, x + 110, y - 34, 80, 34, '#1f2937');
        words(g, 'SECURITY', x + 150, y - 18, 8, '#fca5a5');
        box(g, x - 60, y - 90, 120, 26, '#14142a'); words(g, 'VANE', x, y - 70, 18, '#c4b5fd');
        plant(g, x - 230, y); plant(g, x + 230, y);
      } else if (floor < b.floors - 1) {
        for (const dx of [-150, -40, 70, 170]) desk(g, x + dx, y, (dx + floor * 13) % 3 !== 0);
        box(g, x - 230, y - 60, 24, 60, '#9ca3af');
        box(g, x + 214, y - 44, 16, 44, '#bfdbfe');
        words(g, `FLOOR ${floor + 1}`, x, y - 82, 9, '#6b7280');
      } else {
        // the penthouse: his desk, his safe, his portrait of himself
        box(g, x - 70, y - 34, 140, 10, '#3b2a1f'); box(g, x - 64, y - 24, 10, 24, '#3b2a1f'); box(g, x + 54, y - 24, 10, 24, '#3b2a1f');
        box(g, x - 40, y - 46, 28, 12, '#c4b5fd');
        frame(g, x - 160, y - 46, 46, 50, '#a78bfa'); g.fillStyle = '#15151a'; g.beginPath(); g.arc(x - 160, y - 76, 8, 0, Math.PI * 2); g.fill();
        box(g, x + 170, y - 56, 46, 56, '#374151'); disc(g, x + 193, y - 30, 9, '#9ca3af'); words(g, 'SAFE', x + 193, y - 46, 7, '#e5e7eb');
        box(g, x + 96, y - 40, 22, 40, '#d4a42a');
        words(g, 'PENTHOUSE', x, y - 82, 9, '#a78bfa');
      }
      return true;
    },
    policehq(g, b, floor, y) {
      const x = b.x;
      if (floor === 0) {
        box(g, x - 200, y - 36, 120, 36, '#1e3a8a'); words(g, 'FRONT DESK', x - 140, y - 20, 9, '#fff');
        for (const dx of [80, 130, 180]) { box(g, x + dx - 16, y - 80, 32, 40, '#fff7e6'); words(g, 'WANTED', x + dx, y - 70, 6, '#7a1f1f'); g.beginPath(); g.arc(x + dx, y - 56, 6, 0, Math.PI * 2); g.stroke(); }
        box(g, x + 70, y - 18, 120, 6, '#8a6a4a');
      } else {
        desk(g, x - 120, y);
        box(g, x - 210, y - 62, 36, 62, '#6b7280');
        for (let i = 0; i < 9; i++) g.strokeRect(x + 90 + i * 14, y - 92, 1, 92);
        box(g, x + 90, y - 92, 126, 4, '#4b5563');
        words(g, 'HOLDING', x + 152, y - 98, 8, '#374151');
        frame(g, x - 30, y - 50, 40, 30, '#fde68a');
      }
      return true;
    },
    newsoffice(g, b, floor, y) {
      const x = b.x;
      if (floor === 0) {
        box(g, x - 190, y - 64, 120, 64, '#4b5563'); for (let i = 0; i < 4; i++) disc(g, x - 170 + i * 28, y - 40, 10, '#9ca3af');
        words(g, 'PRESS', x - 130, y - 70, 9, '#1f2937');
        for (let i = 0; i < 5; i++) box(g, x + 80 + i * 22, y - 18 - (i % 2) * 6, 20, 18 + (i % 2) * 6, '#f5f5f0');
      } else {
        for (const dx of [-140, -20, 100]) desk(g, x + dx, y);
        if (floor === b.floors - 1) {
          box(g, x + 150, y - 90, 60, 50, '#c69c6d');
          g.strokeStyle = '#c0392b'; g.beginPath(); g.moveTo(x + 156, y - 84); g.lineTo(x + 190, y - 60); g.lineTo(x + 170, y - 48); g.lineTo(x + 204, y - 80); g.stroke();
          g.strokeStyle = World.lineColor;
          words(g, 'JUNO REED', x + 180, y - 96, 7, '#374151');
        }
      }
      return true;
    },
    observatory(g, b, floor, y) {
      const x = b.x;
      box(g, x - 16, y - 40, 32, 40, '#4b5563');
      g.save(); g.translate(x, y - 46); g.rotate(-0.7); box(g, -8, -90, 16, 100, '#9ca3af'); g.restore();
      for (let i = 0; i < 12; i++) { g.fillStyle = '#fde68a'; g.fillRect(x - 170 + (i * 37) % 120, y - 90 + (i * 23) % 40, 2, 2); }
      box(g, x - 180, y - 96, 120, 50, '#1e3a8a');
      words(g, 'STAR CHART', x - 120, y - 52, 7, '#bfdbfe');
      return true;
    },
    chopshop(g, b, floor, y) {
      const x = b.x;
      box(g, x - 200, y - 70, 8, 70, '#6b7280'); box(g, x - 90, y - 70, 8, 70, '#6b7280'); box(g, x - 200, y - 44, 118, 6, '#f59e0b');
      g.save(); g.translate(x - 144, y - 44); CarModels.draw(g, CarModels.byId.mustang, { color: '#6b7280', lights: false, paint: World.paint, line: World.lineColor, driver: null }); g.restore();
      box(g, x + 90, y - 80, 130, 50, '#4b5563');
      for (let i = 0; i < 6; i++) box(g, x + 96 + i * 20, y - 74, 6, 26, '#9ca3af');
      for (const [dx, dy] of [[150, 30], [176, 30], [163, 56]]) box(g, x + dx - 13, y - dy, 26, 26, '#b88a52');
      return true;
    },
    warehouse13(g, b, floor, y) {
      const x = b.x;
      for (const [dx, dy] of [[-230, 30], [-200, 30], [-215, 60], [-150, 30], [160, 30], [190, 30], [175, 60], [220, 30]]) { box(g, x + dx - 15, y - dy, 30, 30, '#b88a52'); g.beginPath(); g.moveTo(x + dx - 15, y - dy); g.lineTo(x + dx + 15, y - dy + 30); g.stroke(); }
      box(g, x - 100, y - 70, 60, 70, '#9ca3af'); words(g, 'OFFICE', x - 70, y - 56, 8, '#1f2937');
      box(g, x + 50, y - 46, 60, 34, '#f59e0b'); disc(g, x + 60, y - 10, 8, '#1f2937'); disc(g, x + 100, y - 10, 8, '#1f2937');
      return true;
    },
    salhangar(g, b, floor, y) {
      const x = b.x;
      box(g, x - 220, y - 30, 100, 8, '#8a6a4a'); box(g, x - 214, y - 22, 6, 22, '#6b5a4a'); box(g, x - 132, y - 22, 6, 22, '#6b5a4a');
      g.save(); g.translate(x + 150, y - 70); g.rotate(performance.now() / 4000 % (Math.PI * 2) * 0); box(g, -50, -4, 100, 8, '#8a5a3a'); g.restore();
      disc(g, x + 150, y - 70, 6, '#4b5563');
      for (const [dx, c] of [[-60, '#fde68a'], [-30, '#fbcfe8']]) frame(g, x + dx, y - 56, 22, 26, c);
      words(g, 'JUNE & SAL · 1969', x - 45, y - 86, 7, '#3b2a1f');
      box(g, x + 40, y - 16, 70, 16, '#c0392b');
      return true;
    },
  };
  const room = (g, b, floor, y) => (ROOMS[b.type] ? ROOMS[b.type](g, b, floor, y) : false);

  // ------------------------------------------------------------------ markers
  // When the story last showed an "E: ..." prompt: the game keeps its own prompts (steal this car) out of the way.
  let lastPrompt = -1e9;
  function nameTag(g, body, name, quest, canTalk) {
    const top = body.y - 70 * (body.size || 1) - 18;
    g.save();
    g.font = 'bold 12px sans-serif';
    g.textAlign = 'center';
    const w = (g.measureText(name).width || 60) + 12;
    g.fillStyle = 'rgba(21, 21, 26, 0.72)';
    g.fillRect(body.x - w / 2, top - 13, w, 17);
    g.fillStyle = '#ffffff';
    g.fillText(name, body.x, top);
    if (quest && !canTalk) {   // right next to them, the talk prompt says it already
      const bob = Math.sin(performance.now() / 180) * 3;
      g.fillStyle = '#ffd93b';
      g.strokeStyle = '#15151a';
      g.lineWidth = 2;
      g.beginPath(); g.arc(body.x, top - 30 + bob, 11, 0, Math.PI * 2); g.fill(); g.stroke();
      g.fillStyle = '#15151a';
      g.font = 'bold 16px sans-serif';
      g.fillText('!', body.x, top - 24 + bob);
    }
    if (canTalk) {
      g.font = 'bold 13px sans-serif';
      const label = 'Press E: talk';
      const lw = g.measureText(label).width + 14;
      const y = top - 38;
      lastPrompt = performance.now();
      g.fillStyle = 'rgba(0, 0, 0, 0.78)';
      g.fillRect(body.x - lw / 2, y, lw, 21);
      g.fillStyle = '#ffd93b';
      g.fillText(label, body.x, y + 15);
    }
    g.restore();
  }

  function foeTag(g, npc) {
    const b = npc.body;
    g.save();
    g.font = 'bold 11px sans-serif';
    g.textAlign = 'center';
    g.fillStyle = '#b91c1c';
    g.strokeStyle = 'rgba(255, 255, 255, 0.85)';
    g.lineWidth = 3;
    const y = b.y - 70 * (b.size || 1) - 18;
    g.strokeText(npc.storyName, b.x, y);
    g.fillText(npc.storyName, b.x, y);
    g.restore();
  }

  function sparkle(g, x, y, icon, t) {
    g.save();
    g.fillStyle = `rgba(255, 217, 59, ${0.25 + 0.12 * Math.sin(t * 4)})`;
    g.beginPath(); g.arc(x, y, 20, 0, Math.PI * 2); g.fill();
    g.strokeStyle = 'rgba(255, 255, 255, 0.9)';
    g.lineWidth = 1.5;
    for (let i = 0; i < 4; i++) {
      const a = t * 1.5 + i * Math.PI / 2;
      g.beginPath(); g.moveTo(x + Math.cos(a) * 22, y + Math.sin(a) * 22); g.lineTo(x + Math.cos(a) * 28, y + Math.sin(a) * 28); g.stroke();
    }
    g.font = '20px sans-serif';
    g.textAlign = 'center';
    g.textBaseline = 'middle';
    g.fillText(icon, x, y + 1);
    g.restore();
  }

  function icon(g, text, x, y, size = 20) {
    g.save();
    g.font = size + 'px sans-serif';
    g.textAlign = 'center';
    g.textBaseline = 'middle';
    g.fillText(text, x, y);
    g.restore();
  }

  // A soft column of light where you are meant to go.
  function beacon(g, x, gy) {
    const t = performance.now() / 1000;
    g.save();
    const grad = g.createLinearGradient(0, gy - 260, 0, gy);
    grad.addColorStop(0, 'rgba(255, 217, 59, 0)');
    grad.addColorStop(1, 'rgba(255, 217, 59, 0.28)');
    g.fillStyle = grad;
    g.fillRect(x - 22, gy - 260, 44, 260);
    g.strokeStyle = 'rgba(255, 200, 40, 0.8)';
    g.lineWidth = 2;
    g.beginPath(); g.ellipse(x, gy - 2, 26 + Math.sin(t * 4) * 3, 6, 0, 0, Math.PI * 2); g.stroke();
    g.restore();
  }

  // A bouncing arrow over the place, or an arrow at the edge of the screen pointing the way to it.
  function arrow(g, view, cam, x, y, label, fromX) {
    const t = performance.now() / 1000, sx = x - cam.x, onscreen = sx > 60 && sx < view.w - 60;
    g.save();
    g.lineWidth = 3; g.strokeStyle = '#15151a'; g.fillStyle = '#ffd93b'; g.textAlign = 'center'; g.font = 'bold 14px sans-serif';
    if (onscreen) {
      const sy = Math.max(40, Math.min(view.h - 60, y - cam.y)) + Math.sin(t * 5) * 6;
      g.beginPath(); g.moveTo(sx, sy); g.lineTo(sx - 16, sy - 28); g.lineTo(sx - 6, sy - 28); g.lineTo(sx - 6, sy - 50); g.lineTo(sx + 6, sy - 50); g.lineTo(sx + 6, sy - 28); g.lineTo(sx + 16, sy - 28); g.closePath();
      g.stroke(); g.fill();
      if (label) { g.strokeText(label, sx, sy - 58); g.fillStyle = '#fff'; g.fillText(label, sx, sy - 58); }
    } else {
      const right = sx > view.w / 2, ex = right ? view.w - 46 : 46, ey = view.h * (right ? 0.46 : 0.6) + Math.sin(t * 5) * 4, d = right ? 1 : -1;   // on the left, below the objective box
      g.beginPath(); g.moveTo(ex + 30 * d, ey); g.lineTo(ex + 8 * d, ey - 20); g.lineTo(ex + 8 * d, ey - 8); g.lineTo(ex - 26 * d, ey - 8); g.lineTo(ex - 26 * d, ey + 8); g.lineTo(ex + 8 * d, ey + 8); g.lineTo(ex + 8 * d, ey + 20); g.closePath();
      g.stroke(); g.fill();
      const dist = Math.round(Math.abs(x - fromX));
      const text = `${label ? label + ' · ' : ''}${dist >= 1000 ? (dist / 1000).toFixed(1) + 'k' : dist}`;
      g.textAlign = right ? 'right' : 'left';
      const tx = right ? view.w - 12 : 12;
      g.strokeText(text, tx, ey + 42); g.fillStyle = '#fff'; g.fillText(text, tx, ey + 42);
    }
    g.restore();
  }

  // A chicken (for catching), drawn standing at its feet.
  function chicken(g, c) {
    const f = c.dir, t = c.t * 18;
    g.save();
    g.translate(c.x, c.y);
    g.lineWidth = 1.6;
    g.strokeStyle = '#15151a';
    g.beginPath(); g.moveTo(-3, -6); g.lineTo(-3 + Math.sin(t) * 3, 0); g.moveTo(3, -6); g.lineTo(3 - Math.sin(t) * 3, 0); g.stroke();
    g.fillStyle = c.color || '#ffffff';
    g.beginPath(); g.ellipse(0, -13, 11, 8, 0, 0, Math.PI * 2); g.fill(); g.stroke();
    g.beginPath(); g.ellipse(-f * 9, -17, 4, 6, -f * 0.6, 0, Math.PI * 2); g.fill(); g.stroke();
    g.beginPath(); g.arc(f * 9, -23, 5, 0, Math.PI * 2); g.fill(); g.stroke();
    g.fillStyle = '#e74c3c'; g.beginPath(); g.arc(f * 9, -29, 2.5, 0, Math.PI * 2); g.fill();
    g.fillStyle = '#f59e0b'; g.beginPath(); g.moveTo(f * 13, -24); g.lineTo(f * 18, -22); g.lineTo(f * 13, -20); g.fill();
    g.fillStyle = '#15151a'; g.beginPath(); g.arc(f * 10, -24, 1, 0, Math.PI * 2); g.fill();
    g.restore();
  }

  // A race checkpoint: two posts and a chequered banner.
  function gate(g, x, gy, label, lit) {
    g.save();
    g.lineWidth = 3;
    g.strokeStyle = '#15151a';
    for (const dx of [-70, 70]) { g.beginPath(); g.moveTo(x + dx, gy); g.lineTo(x + dx, gy - 130); g.stroke(); }
    for (let i = 0; i < 14; i++) for (let j = 0; j < 2; j++) { g.fillStyle = (i + j) % 2 ? '#15151a' : (lit ? '#ffd93b' : '#ffffff'); g.fillRect(x - 70 + i * 10, gy - 142 + j * 10, 10, 10); }
    g.strokeRect(x - 70, gy - 142, 140, 20);
    if (label) { g.font = 'bold 13px sans-serif'; g.textAlign = 'center'; g.fillStyle = '#15151a'; g.fillText(label, x, gy - 148); }
    g.restore();
  }

  // What a guard can see: a pale wedge, red when they have spotted you.
  function cone(g, x, y, dir, len, alarm) {
    g.save();
    g.fillStyle = alarm > 0.01 ? `rgba(239, 68, 68, ${0.18 + alarm * 0.3})` : 'rgba(255, 236, 150, 0.22)';
    g.beginPath(); g.moveTo(x, y - 40); g.lineTo(x + dir * len, y - 80); g.lineTo(x + dir * len, y + 2); g.closePath(); g.fill();
    if (alarm > 0.01) {
      g.font = 'bold 18px sans-serif'; g.textAlign = 'center'; g.fillStyle = alarm >= 1 ? '#ef4444' : '#f59e0b';
      g.fillText(alarm >= 1 ? '!' : '?', x, y - 84);
    }
    g.restore();
  }

  // A little speech bubble over someone's head.
  function bubble(g, x, y, text) {
    text = Device.text(text);
    lastPrompt = performance.now();
    g.save();
    g.font = '18px sans-serif';
    g.textAlign = 'center';
    const w = Math.max(30, g.measureText(text).width + 14);
    g.fillStyle = '#ffffff';
    g.strokeStyle = '#15151a';
    g.lineWidth = 2;
    g.beginPath();
    g.roundRect ? g.roundRect(x - w / 2, y - 28, w, 26, 8) : g.rect(x - w / 2, y - 28, w, 26);
    g.fill(); g.stroke();
    g.beginPath(); g.moveTo(x - 5, y - 2); g.lineTo(x, y + 6); g.lineTo(x + 5, y - 2); g.fill();
    g.fillStyle = '#15151a';
    g.fillText(text, x, y - 9);
    g.restore();
  }

  function bar(g, x, y, w, frac, color = '#22c55e') {
    g.save();
    g.fillStyle = 'rgba(0, 0, 0, 0.6)';
    g.fillRect(x - w / 2 - 1, y - 1, w + 2, 7);
    g.fillStyle = color;
    g.fillRect(x - w / 2, y, w * Math.max(0, Math.min(1, frac)), 5);
    g.restore();
  }

  return { get prompting() { return performance.now() - lastPrompt < 120; }, accessory, portrait, roomPlan, room, DINER, nameTag, foeTag, sparkle, icon, beacon, arrow, chicken, gate, cone, bubble, bar };
})();
