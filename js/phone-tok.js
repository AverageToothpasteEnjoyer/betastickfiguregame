// Sticktok: an endless feed of little stick-figure videos made by made-up people. Swipe or scroll,
// double click to like, follow people, read the comments, and post your own clip: if it catches
// on you get likes, followers and notifications.
(() => {
  const W = 270, H = 360, GROUND = 285;

  // ---------------------------------------------------------------- randomness
  function rng(seed) {
    let a = seed >>> 0;
    return () => {
      a = (a + 0x6D2B79F5) >>> 0;
      let t = a;
      t = Math.imul(t ^ (t >>> 15), t | 1);
      t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
      return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    };
  }
  const pickFrom = (r, list) => list[Math.floor(r() * list.length)];
  const fmt = n => (n >= 1e6 ? (n / 1e6).toFixed(1) + 'M' : n >= 1e4 ? Math.round(n / 1e3) + 'K' : n >= 1e3 ? (n / 1e3).toFixed(1) + 'K' : String(Math.floor(n)));

  // ---------------------------------------------------------------- the people
  const PRE = ['stick', 'doodle', 'pencil', 'scribble', 'line', 'noodle', 'ink', 'sketchy', 'pogo', 'wobbly', 'zigzag', 'crayon', 'cardboard', 'toast', 'pixel', 'turbo'];
  const SUF = ['sam', 'kid', 'queen', 'dad', 'lord', 'bro', 'official', 'tv', 'fan', 'irl', 'mom', 'wizard', 'guy', 'club', 'gal', 'dude'];
  const FACES = ['😎', '🤠', '🥳', '🧢', '👻', '🐸', '🦊', '🐼', '🤖', '👽', '🎃', '🦄', '🐙', '🍕', '🌵', '🦆'];
  const HUES = [350, 20, 45, 90, 150, 190, 220, 260, 290, 320];
  function userAt(n) {
    const r = rng(n * 7919 + 13);
    return { handle: pickFrom(r, PRE) + pickFrom(r, SUF) + (r() < 0.4 ? Math.floor(r() * 99) : ''), face: pickFrom(r, FACES), hue: pickFrom(r, HUES), followers: Math.floor(Math.pow(10, 2 + r() * 4.2)) };
  }
  const USERS = Array.from({ length: 60 }, (_, i) => userAt(i + 1));

  // ---------------------------------------------------------------- stick figures: the game's own figure, posed by hand
  let actor = null;
  const POSES = ['thigh1', 'knee1', 'thigh2', 'knee2', 'arm1', 'elbow1', 'arm2', 'elbow2', 'lean', 'air'];
  function figure(c, x, y, pose, { face = 1, color = '#15151a', scale = 1.7, spin = 0, hat = null } = {}) {
    if (!actor) { actor = Player.create(0); actor.size = 1; }
    for (const k of POSES) actor.pose[k] = pose[k] ?? (k === 'arm1' ? 0.16 : k === 'arm2' ? -0.16 : k.startsWith('elbow') ? 0.15 : 0);
    Object.assign(actor, { x: 0, y: 0, facing: face, grounded: !pose.air, spin, hat, parachute: false, tased: 0, gun: null, bruises: [], attack: null, hurt: 0 });
    actor.look.color = color;
    actor.look.thickness = 3;
    c.save();
    c.translate(x, y);
    c.scale(scale, scale);
    Player.draw(c, actor);
    c.restore();
  }

  // ---------------------------------------------------------------- the scenes
  const sky = (c, hue, t, floor = true) => {
    const g = c.createLinearGradient(0, 0, 0, H);
    g.addColorStop(0, `hsl(${hue}, 75%, 62%)`);
    g.addColorStop(1, `hsl(${(hue + 50) % 360}, 70%, 32%)`);
    c.fillStyle = g;
    c.fillRect(0, 0, W, H);
    if (floor) {
      c.fillStyle = 'rgba(0,0,0,.28)';
      c.fillRect(0, GROUND, W, H - GROUND);
      c.fillStyle = 'rgba(255,255,255,.35)';
      c.fillRect(0, GROUND, W, 2);
    }
  };
  const S = Math.sin, C = Math.cos;
  const WHITE = '#ffffff';

  const SCENES = {
    dance: {
      name: 'Dance', icon: '💃', tags: ['dance', 'fyp', 'vibes'],
      caps: ['they said I could not dance', 'no thoughts just vibes', 'learned this in 5 minutes', 'tag your dance partner'],
      draw(c, t, hue) {
        sky(c, hue, t);
        for (let i = 0; i < 5; i++) {
          c.fillStyle = `hsla(${(hue + i * 60 + t * 90) % 360}, 90%, 70%, .22)`;
          c.beginPath(); c.moveTo(40 + i * 45, 0); c.lineTo(10 + i * 45 + S(t * 2 + i) * 60, GROUND); c.lineTo(70 + i * 45 + S(t * 2 + i) * 60, GROUND); c.fill();
        }
        const b = t * 8;
        figure(c, 135, GROUND, { arm1: 2.5 + S(b) * 0.7, elbow1: 0.4, arm2: 2.5 + C(b) * 0.7, elbow2: 0.4, thigh1: 0.35 * S(b), knee1: 0.5 + 0.4 * S(b + 1), thigh2: -0.35 * S(b), knee2: 0.5 + 0.4 * C(b), lean: S(b / 2) * 0.22, air: Math.abs(S(b)) * 9 }, { color: WHITE });
      },
    },
    flip: {
      name: 'Parkour', icon: '🤸', tags: ['parkour', 'flip', 'nofear'],
      caps: ['do not try this at home', 'landed it (eventually)', 'my knees hate me', 'one take, no cuts'],
      draw(c, t, hue) {
        sky(c, hue, t);
        const cycle = (t % 2.2) / 2.2;
        const boxX = 270 - cycle * 340;
        c.fillStyle = '#7c4a21'; c.fillRect(boxX, GROUND - 42, 46, 42); c.strokeStyle = '#2b1a0c'; c.lineWidth = 2; c.strokeRect(boxX, GROUND - 42, 46, 42);
        const jump = cycle > 0.42 && cycle < 0.75 ? (cycle - 0.42) / 0.33 : null;
        const lift = jump === null ? 0 : S(jump * Math.PI) * 70;
        const run = t * 14;
        figure(c, 100, GROUND, jump === null
          ? { thigh1: S(run) * 0.9, knee1: 0.6 + Math.max(0, S(run)) * 0.8, thigh2: -S(run) * 0.9, knee2: 0.6 + Math.max(0, -S(run)) * 0.8, arm1: -S(run) * 0.9, elbow1: 1.2, arm2: S(run) * 0.9, elbow2: 1.2, lean: 0.4 }
          : { thigh1: 1.4, knee1: 2, thigh2: 1.2, knee2: 2, arm1: 2.4, elbow1: 0.3, arm2: 2.4, elbow2: 0.3, lean: 0.2, air: lift }, { color: WHITE, spin: jump === null ? 0 : -jump * Math.PI * 2 });
      },
    },
    cook: {
      name: 'Cooking', icon: '🍳', tags: ['cooking', 'chef', 'fail'],
      caps: ['it is fine. everything is fine.', 'gordon would be proud (he would not)', 'recipe in comments (there is no recipe)', 'smoke alarm said hi'],
      draw(c, t, hue) {
        sky(c, hue, t);
        c.fillStyle = '#6b7280'; c.fillRect(150, GROUND - 40, 110, 40);
        c.fillStyle = '#111'; c.fillRect(165, GROUND - 48, 60, 8);
        const flame = 0.4 + (t % 6) / 6;
        for (let i = 0; i < 6; i++) {
          c.fillStyle = i % 2 ? '#fde047' : '#fb923c';
          const fx = 170 + i * 10, fh = (14 + S(t * 12 + i * 2) * 6) * flame * 2;
          c.beginPath(); c.moveTo(fx - 5, GROUND - 48); c.quadraticCurveTo(fx, GROUND - 48 - fh, fx + 5, GROUND - 48); c.fill();
        }
        const fl = (t * 2) % 1;
        c.fillStyle = '#facc15'; c.beginPath(); c.arc(195, GROUND - 60 - S(fl * Math.PI) * 60, 8, 0, 7); c.fill();
        c.fillStyle = 'rgba(30,30,30,' + Math.min(0.6, flame * 0.35) + ')';
        for (let i = 0; i < 5; i++) { c.beginPath(); c.arc(190 + S(t * 3 + i) * 20, 120 - i * 18 - (t * 30 % 20), 18 + i * 4, 0, 7); c.fill(); }
        figure(c, 90, GROUND, { arm1: 1.3 + S(t * 6) * 0.3, elbow1: 0.5, arm2: 1.1, elbow2: 0.8, lean: 0.1 + S(t * 6) * 0.05 }, { color: WHITE, hat: '#f8fafc' });
        if (flame > 0.9) { c.fillStyle = WHITE; c.font = 'bold 22px sans-serif'; c.fillText('🚨', 30, 80 + S(t * 20) * 3); }
      },
    },
    wheelie: {
      name: 'Wheelie', icon: '🚲', tags: ['wheelie', 'bike', 'send'],
      caps: ['front wheel is a suggestion', 'ride or ride', 'no hands (one hand)', 'this is why I have a helmet'],
      draw(c, t, hue) {
        sky(c, hue, t);
        c.strokeStyle = 'rgba(255,255,255,.5)'; c.lineWidth = 3;
        for (let i = 0; i < 6; i++) { const x = ((i * 70 - t * 160) % 420 + 420) % 420 - 50; c.beginPath(); c.moveTo(x, GROUND + 22); c.lineTo(x + 26, GROUND + 22); c.stroke(); }
        const up = Math.max(0, S(t * 1.7)) * 0.55;
        c.save();
        c.translate(95, GROUND);
        c.rotate(-up);
        c.strokeStyle = WHITE; c.lineWidth = 4; c.lineCap = 'round';
        const wheel = (x) => { c.beginPath(); c.arc(x, -18, 18, 0, 7); c.stroke(); c.beginPath(); for (let k = 0; k < 4; k++) { const a = t * 14 + k * Math.PI / 2; c.moveTo(x, -18); c.lineTo(x + C(a) * 18, -18 + S(a) * 18); } c.lineWidth = 1.5; c.stroke(); c.lineWidth = 4; };
        wheel(0); wheel(64);
        c.beginPath(); c.moveTo(0, -18); c.lineTo(26, -42); c.lineTo(64, -18); c.moveTo(26, -42); c.lineTo(52, -50); c.lineTo(64, -18); c.stroke();
        figure(c, 24, -26, { thigh1: 1.5, knee1: 1.4, thigh2: 1.2, knee2: 1.7, arm1: 1.7, elbow1: 0.1, arm2: 1.6, elbow2: 0.1, lean: 0.25 - up * 0.4 }, { color: WHITE, scale: 1.3 });
        c.restore();
      },
    },
    slip: {
      name: 'Fail', icon: '🍌', tags: ['fail', 'oops', 'funny'],
      caps: ['wait for it', 'the ground came out of nowhere', 'I meant to do that', 'ow (but make it art)'],
      draw(c, t, hue) {
        sky(c, hue, t);
        const k = (t % 3.4) / 3.4;
        const x = 30 + k * 150;
        c.fillStyle = '#fde047'; c.beginPath(); c.ellipse(145, GROUND + 3, 14, 5, 0, 0, 7); c.fill();
        const down = k > 0.58;
        const f = down ? Math.min(1, (k - 0.58) / 0.12) : 0;
        const bounce = k > 0.7 ? Math.max(0, S((k - 0.7) * 30) * (1 - (k - 0.7) * 3.3)) * 14 : 0;
        const walk = t * 9;
        figure(c, down ? 150 + (k - 0.58) * 70 : x, GROUND - (down ? 0 : 0) + 4 - bounce, down
          ? { arm1: 2.8, elbow1: 0.4, arm2: 2.6, elbow2: 0.4, thigh1: 1.6, knee1: 0.3, thigh2: 1.9, knee2: 0.3, lean: 0.4, air: 0 }
          : { thigh1: S(walk) * 0.7, knee1: 0.3 + Math.max(0, S(walk)) * 0.6, thigh2: -S(walk) * 0.7, knee2: 0.3 + Math.max(0, -S(walk)) * 0.6, arm1: -S(walk) * 0.6, elbow1: 0.3, arm2: S(walk) * 0.6, elbow2: 0.3, lean: 0.12 },
        { color: WHITE, spin: down ? (Math.PI / 2) * f * 1.0 : 0 });
        if (k > 0.72) { c.fillStyle = '#fff'; c.font = 'bold 20px sans-serif'; c.fillText(['ow', 'oof', '...'][Math.floor(t * 3) % 3], 180, 120 + S(t * 10) * 3); }
      },
    },
    jacks: {
      name: 'Workout', icon: '🏋️', tags: ['workout', 'gym', 'grind'],
      caps: ['day 1 of 365', 'no pain no... ok some pain', 'the pump is real', 'rep ' + 'count in the comments'],
      draw(c, t, hue) {
        sky(c, hue, t);
        const b = (S(t * 7) + 1) / 2;
        figure(c, 135, GROUND, { arm1: 0.3 + b * 2.4, elbow1: 0.1, arm2: -0.3 - b * 2.4, elbow2: 0.1, thigh1: b * 0.5, knee1: 0.05, thigh2: -b * 0.5, knee2: 0.05, air: (1 - Math.abs(b - 0.5) * 2) * 10 }, { color: WHITE });
        c.fillStyle = WHITE; c.font = 'bold 26px sans-serif'; c.textAlign = 'center'; c.fillText(String(1 + Math.floor(t * 3.5) % 99), 135, 60); c.textAlign = 'start';
      },
    },
    magic: {
      name: 'Magic', icon: '🎩', tags: ['magic', 'trick', 'wow'],
      caps: ['pick a card (not that one)', 'a magician never reveals... because he forgot', 'how did I do that', 'watch closely'],
      draw(c, t, hue) {
        sky(c, hue + 60, t);
        for (let i = 0; i < 6; i++) {
          const k = (t * 0.9 + i / 6) % 1;
          c.save(); c.translate(135 + S(k * 6.28 + i) * 80, GROUND - 40 - S(k * Math.PI) * 150); c.rotate(k * 12);
          c.fillStyle = '#fff'; c.fillRect(-9, -13, 18, 26); c.fillStyle = i % 2 ? '#dc2626' : '#111'; c.font = '14px sans-serif'; c.fillText(i % 2 ? '♥' : '♠', -5, 5);
          c.restore();
        }
        figure(c, 135, GROUND, { arm1: 1.2 + S(t * 3) * 0.4, elbow1: 0.8, arm2: -0.4, elbow2: 0.2, lean: 0.05 }, { color: WHITE, hat: '#111827' });
        for (let i = 0; i < 8; i++) { c.fillStyle = `hsl(${(i * 45 + t * 200) % 360}, 90%, 70%)`; c.fillRect(100 + (i * 37 + t * 70) % 70, 90 + (i * 53 + t * 40) % 80, 3, 3); }
      },
    },
    plane: {
      name: 'Planes', icon: '✈️', tags: ['planespotting', 'aviation', 'wave'],
      caps: ['he waved back!!', 'low pass (very low)', 'I live under the flight path', 'tower, we have a problem'],
      draw(c, t, hue) {
        sky(c, hue + 130, t);
        for (let i = 0; i < 3; i++) { c.fillStyle = 'rgba(255,255,255,.7)'; const x = ((i * 130 - t * 14) % 330 + 330) % 330 - 30; c.beginPath(); c.ellipse(x, 70 + i * 40, 40, 12, 0, 0, 7); c.fill(); }
        const px = ((t * 120) % 420) - 80;
        c.save(); c.translate(px, 100 + S(t * 2) * 6); c.rotate(-0.04);
        c.fillStyle = '#f1f5f9'; c.strokeStyle = '#0f172a'; c.lineWidth = 2;
        c.beginPath(); c.moveTo(-50, -7); c.quadraticCurveTo(0, -16, 50, -2); c.lineTo(50, 6); c.lineTo(-50, 8); c.closePath(); c.fill(); c.stroke();
        c.beginPath(); c.moveTo(-6, 4); c.lineTo(-24, 28); c.lineTo(8, 28); c.lineTo(14, 4); c.fill(); c.stroke();
        c.beginPath(); c.moveTo(-50, -7); c.lineTo(-58, -26); c.lineTo(-40, -8); c.fill(); c.stroke();
        c.restore();
        figure(c, 135, GROUND, { arm1: 2.7 + S(t * 9) * 0.4, elbow1: 0.2, arm2: -0.1, elbow2: 0.2 }, { color: WHITE });
      },
    },
    cat: {
      name: 'Zoomies', icon: '🐱', tags: ['cat', 'zoomies', 'pets'],
      caps: ['3am energy', 'he saw something (nothing)', 'zoomies activated', 'my landlord does not know about him'],
      draw(c, t, hue) {
        sky(c, hue + 200, t);
        const dir = S(t * 1.6) > 0 ? 1 : -1;
        const x = 135 + S(t * 1.6) * 100, y = GROUND - 22 - Math.abs(S(t * 9)) * 26;
        c.save(); c.translate(x, y); c.scale(dir, 1);
        c.strokeStyle = WHITE; c.lineWidth = 4; c.lineCap = 'round';
        c.beginPath(); c.ellipse(0, 0, 22, 11, 0, 0, 7); c.stroke();
        c.beginPath(); c.arc(24, -8, 10, 0, 7); c.stroke();
        c.beginPath(); c.moveTo(18, -16); c.lineTo(19, -25); c.lineTo(25, -17); c.moveTo(28, -17); c.lineTo(32, -24); c.lineTo(33, -14); c.stroke();
        c.beginPath(); c.moveTo(-22, -3); c.quadraticCurveTo(-42, -30 + S(t * 12) * 10, -30, -40); c.stroke();
        for (const lx of [-14, -4, 10, 18]) { c.beginPath(); c.moveTo(lx, 8); c.lineTo(lx + S(t * 18 + lx) * 9, 24); c.stroke(); }
        c.restore();
      },
    },
    band: {
      name: 'Band', icon: '🎸', tags: ['guitar', 'live', 'music'],
      caps: ['wrote this in my kitchen', 'it is a love song for pizza', 'open mic night', 'play it again?'],
      draw(c, t, hue) {
        sky(c, hue + 280, t);
        c.fillStyle = '#111'; c.fillRect(20, GROUND - 70, 40, 70); c.fillRect(210, GROUND - 70, 40, 70);
        c.strokeStyle = '#999'; for (const sx of [40, 230]) { c.beginPath(); c.arc(sx, GROUND - 48, 10 + (S(t * 12) + 1) * 2, 0, 7); c.stroke(); c.beginPath(); c.arc(sx, GROUND - 22, 6, 0, 7); c.stroke(); }
        const b = t * 7;
        figure(c, 135, GROUND, { arm1: 1.1, elbow1: 0.5 + S(b * 2) * 0.35, arm2: 1.0, elbow2: 0.6, thigh1: 0.2 + S(b) * 0.1, knee1: 0.2, thigh2: -0.25, knee2: 0.3, lean: S(b) * 0.1, air: Math.max(0, S(b * 2)) * 2 }, { color: WHITE });
        c.save(); c.translate(135, GROUND - 52); c.rotate(-0.25); c.strokeStyle = '#f59e0b'; c.lineWidth = 5; c.lineCap = 'round';
        c.beginPath(); c.ellipse(4, 6, 15, 11, 0, 0, 7); c.stroke(); c.lineWidth = 3; c.beginPath(); c.moveTo(14, 2); c.lineTo(56, -20); c.stroke(); c.restore();
        for (let i = 0; i < 3; i++) { c.fillStyle = 'rgba(255,255,255,.8)'; c.font = '16px sans-serif'; c.fillText('♪', 160 + i * 22, 130 - ((t * 40 + i * 30) % 90)); }
      },
    },
  };
  const SCENE_IDS = Object.keys(SCENES);

  const SONGS = ['original sound', 'Stick Beat (Remix)', 'Doodle Dreams', 'Pencil Funk', 'Eraser Blues', 'Line Dance 2000', 'Crayon Heart', 'Zigzag Anthem', 'Slow Scribble'];
  const COMMENTS = [
    'first', 'I have watched this 40 times', 'the way I screamed', 'my cat did this', '10/10', 'who is here from the news', 'this is why I have trust issues',
    'POV: you are the pigeon', 'not me crying at 3am', 'underrated', 'I am telling my mom', 'bro really said "hold my juice"', 'the algorithm knows me',
    'send this to your ex', 'can confirm, am also a stick', 'tutorial please', 'who is cutting onions', 'real ones remember Stick City', 'I could do that (I could not)',
    'the audio though', 'new phone who dis', 'clean', 'literally me', 'why is this so accurate', 'ok but the ending', 'sorry what', 'this deserves an award',
  ];
  const DOOM = ['who is here after the plane crash', 'stay safe out there everyone', 'saw this right before the sirens', 'the police are looking for this guy'];

  // ---------------------------------------------------------------- state
  const save = {};   // the bits that are kept: followers, following, likes, your posts
  const load = () => {
    const s = Phone.store.get('tok', null) || {};
    return { handle: s.handle || null, bio: s.bio || 'just a stick, doing stick things', following: s.following || [], liked: s.liked || [], posts: s.posts || [], followers: s.followers || 0, comments: s.comments || {} };
  };
  let me = load();
  const persist = () => Phone.store.set('tok', me);

  const myHandle = () => {
    if (!me.handle) { me.handle = (typeof Net !== 'undefined' && Net.username ? Net.username : 'stick' + Math.floor(Math.random() * 9000 + 100)).toLowerCase(); persist(); }
    return me.handle;
  };

  const cache = new Map();
  const mine_ = {};
  function videoAt(tab, i) {
    const key = tab + ':' + i;
    if (cache.has(key)) return cache.get(key);
    const mine = tab === 'fy' ? me.posts : me.posts.filter(() => false);
    let v;
    if (i < mine.length && tab === 'fy') {
      const p = mine[mine.length - 1 - i];
      // Your own videos keep one object (so the comments drawer stays attached) with fresh numbers each time.
      v = mine_[p.id] || (mine_[p.id] = { id: p.id, mine: true, user: { handle: myHandle(), face: '🧑', hue: 200, followers: me.followers }, scene: p.scene, hue: p.hue, caption: p.caption, tags: p.tags, song: p.song, post: p });
      Object.assign(v, { likes: p.likes, comments: p.commentCount, shares: p.shares, views: p.views });
    } else {
      const k = i - (tab === 'fy' ? mine.length : 0);
      const r = rng(k * 131 + (tab === 'fy' ? 7 : 99991));
      let user = USERS[Math.floor(r() * USERS.length)];
      if (tab === 'fo') {
        const pool = me.following.map(h => USERS.find(u => u.handle === h)).filter(Boolean);
        if (!pool.length) return null;
        user = pool[Math.floor(r() * pool.length)];
      }
      const scene = pickFrom(r, SCENE_IDS);
      const sc = SCENES[scene];
      const tags = [pickFrom(r, sc.tags), pickFrom(r, ['fyp', 'foryou', 'viral', 'stickcity', 'trending', 'xyzbca'])];
      v = { id: tab + k, user, scene, hue: Math.floor(r() * 360), caption: pickFrom(r, sc.caps), tags, song: r() < 0.4 ? 'original sound - ' + user.handle : pickFrom(r, SONGS), likes: Math.floor(Math.pow(10, 1.2 + r() * 4.6)), comments: Math.floor(Math.pow(10, 0.5 + r() * 3)), shares: Math.floor(Math.pow(10, 0.3 + r() * 3)), views: 0 };
    }
    if (!v.mine) cache.set(key, v);
    return v;
  }

  function commentsFor(v) {
    const base = [];
    const r = rng(v.id.split('').reduce((a, ch) => a * 31 + ch.charCodeAt(0), 7));
    const n = Math.min(12, 4 + Math.floor(r() * 6));
    for (let i = 0; i < n; i++) {
      const u = USERS[Math.floor(r() * USERS.length)];
      let text = pickFrom(r, COMMENTS);
      if (r() < 0.12 && lastCrash) text = pickFrom(r, DOOM);
      base.push({ user: u.handle, face: u.face, text, likes: Math.floor(Math.pow(10, r() * 3.4)) });
    }
    return base.concat(me.comments[v.id] || []);
  }
  let lastCrash = false;
  Phone.on('crash', () => { lastCrash = true; });

  // ---------------------------------------------------------------- growth of your posts
  let trending = null, trendEnds = 0;
  function trend() {
    if (!trending || Date.now() > trendEnds) {
      const sc = SCENE_IDS[Math.floor(Math.random() * SCENE_IDS.length)];
      trending = { scene: sc, tag: SCENES[sc].tags[0] };
      trendEnds = Date.now() + 180000;
    }
    return trending;
  }

  Phone.on('second', () => {
    trend();
    for (const p of me.posts) {
      const age = (Date.now() - p.at) / 1000;
      if (age > 900) continue;
      const boost = (p.trend ? 3 : 1) * (p.viral ? 4 : 1);
      if (!p.viral && Math.random() < 0.002 * (p.trend ? 3 : 1)) { p.viral = true; Phone.notify('sticktok', 'You are going viral 🔥', `"${p.caption}" is blowing up`); }
      const rate = boost * (4 + Math.random() * 6) * Math.exp(-age / 260);
      const dv = Math.round(rate * 3), dl = Math.round(rate * 0.25), dc = Math.random() < rate * 0.04 ? 1 : 0;
      p.views += dv; p.shares += Math.random() < rate * 0.02 ? 1 : 0; p.commentCount += dc;
      const before = p.likes;
      p.likes += dl;
      for (const m of [10, 100, 1000, 10000, 100000]) if (before < m && p.likes >= m) Phone.notify('sticktok', `${fmt(m)} likes!`, `"${p.caption}" hit ${fmt(m)} likes`);
      if (dl > 0 && Math.random() < 0.3) {
        me.followers += Math.max(0, Math.round(dl * 0.06) + (Math.random() < 0.2 ? 1 : 0));
      }
      if (dc && Math.random() < 0.5) Phone.notify('sticktok', USERS[Math.floor(Math.random() * USERS.length)].handle + ' commented', `"${pickFrom(Math.random, COMMENTS)}"`);
    }
    if (me.posts.length && Math.random() < 0.2) persist();
  });

  // ---------------------------------------------------------------- the app
  Phone.register({
    id: 'sticktok', name: 'Sticktok', icon: '♪', bg: 'linear-gradient(145deg, #111, #3b0a2e)',
    open(screen, P) {
      const h = P.h;
      let tab = 'fy', index = 0, page = 'home', drawerFor = null, paused = false, raf = 0, t0 = performance.now(), filterTag = null, lastTap = 0, slide = '';
      const likedSet = new Set(me.liked);
      const canvas = h('canvas', { width: W * 2, height: H * 2 });
      const g = canvas.getContext('2d');
      g.scale(2, 2);
      const stage = h('div.stage', canvas);
      const rail = h('div.rail');
      const info = h('div.info');
      const drawer = h('div.drawer', { hidden: true });
      const tabs = h('div.ttabs', ['Following', 'For You'].map((n, i) => h('button' + ((i ? 'fy' : 'fo') === tab ? '.on' : ''), { onclick: () => { tab = i ? 'fy' : 'fo'; index = 0; slide = 'down'; page = 'home'; render(); } }, n)));
      const body = h('div.tokbody');
      const nav = h('nav.tnav', [['home', '⌂', 'Home'], ['discover', '🔍', 'Discover'], ['create', '+', ''], ['inbox', '💬', 'Inbox'], ['me', '👤', 'Me']].map(([id, ic, label]) =>
        h('button' + (id === 'create' ? '.plus' : '') + (id === page ? '.on' : ''), { 'data-p': id, onclick: () => { page = id; drawerFor = null; render(); } }, h('b', ic), label ? h('span', label) : null)));
      screen.append(h('div.tok', body, nav));

      const likeIt = (v, force) => {
        const was = likedSet.has(v.id);
        if (force && was) return;
        if (was) { likedSet.delete(v.id); v.likes--; } else { likedSet.add(v.id); v.likes++; }
        if (v.mine) v.post.likes = v.likes;
        me.liked = [...likedSet];
        persist();
        render(true);
      };

      function burst(x, y) {
        const heart = h('div.heart', { style: { left: x + 'px', top: y + 'px' } }, '♥');
        stage.append(heart);
        setTimeout(() => heart.remove(), 700);
      }

      function feedItem() {
        const v = filterTag ? findTagged(filterTag, index) : videoAt(tab, index);
        return v;
      }
      const tagged = new Map();
      function findTagged(tag, i) {
        const key = tag + i;
        if (!tagged.has(key)) tagged.set(key, scanTagged(tag, i));
        return tagged.get(key);
      }
      function scanTagged(tag, i) {
        // The feed for a hashtag: videos of scenes that carry it.
        let found = -1;
        for (let k = 0; k < 400; k++) {
          const v = videoAt('fy', k);
          if (v && (v.tags.includes(tag) || SCENES[v.scene].tags.includes(tag))) { found++; if (found === i) return v; }
        }
        return videoAt('fy', i);
      }

      function renderHome(quiet) {
        const v = feedItem();
        body.replaceChildren(tabs, stage, rail, info, drawer);
        tabs.querySelectorAll('button').forEach((b, i) => b.classList.toggle('on', (i ? 'fy' : 'fo') === tab && !filterTag));
        stage.classList.remove('up', 'down');
        if (!quiet && slide) { void stage.offsetWidth; stage.classList.add(slide === 'up' ? 'up' : 'down'); }
        slide = '';
        if (!v) {
          rail.replaceChildren(); info.replaceChildren(h('div.nofollow', h('b', '👀'), h('strong', 'Nobody here yet'), h('span', 'Follow some creators on For You and their videos show up here.')));
          cancelAnimationFrame(raf); g.clearRect(0, 0, W, H); g.fillStyle = '#111'; g.fillRect(0, 0, W, H);
          return;
        }
        const liked = likedSet.has(v.id);
        const following = me.following.includes(v.user.handle);
        rail.replaceChildren(
          h('div.av', { style: { background: `hsl(${v.user.hue}, 70%, 55%)` }, onclick: () => { if (!v.mine) { page = 'user'; viewing = v.user; render(); } else { page = 'me'; render(); } } }, v.user.face,
            v.mine || following ? null : h('i', { onclick: e => { e.stopPropagation(); me.following.push(v.user.handle); persist(); P.say('Following @' + v.user.handle); render(true); } }, '+')),
          h('button' + (liked ? '.liked' : ''), { onclick: () => likeIt(v) }, h('b', '♥'), h('span', fmt(v.likes))),
          h('button', { onclick: () => { drawerFor = v; render(true); } }, h('b', '💬'), h('span', fmt(v.comments))),
          h('button', { onclick: () => { v.shares++; P.say('Shared with your 0 friends'); render(true); } }, h('b', '↗'), h('span', fmt(v.shares))),
          h('div.disc', { style: { animationPlayState: paused ? 'paused' : 'running' } }, '♪'));
        info.replaceChildren(
          h('strong', '@' + v.user.handle + (v.user.followers > 8000 ? ' ✔' : '')),
          h('p', v.caption),
          h('p.tags', v.tags.map(t => h('a', { onclick: () => { filterTag = t; index = 0; slide = 'up'; render(); } }, '#' + t + ' '))),
          h('div.song', h('span', '♪ ' + v.song + '   ♪ ' + v.song + '   ')));
        if (drawerFor === v) {
          drawer.hidden = false;
          const list = commentsFor(v);
          const input = h('input', { placeholder: 'Add a comment…', maxlength: 80 });
          const send = () => {
            const text = input.value.trim();
            if (!text) return;
            (me.comments[v.id] = me.comments[v.id] || []).push({ user: myHandle(), face: '🧑', text: text.slice(0, 80), likes: 0 });
            v.comments++;
            if (v.mine) v.post.commentCount = v.comments;
            persist();
            input.value = '';
            render(true);
          };
          input.onkeydown = e => { e.stopPropagation(); if (e.key === 'Enter') send(); };
          drawer.replaceChildren(h('header', h('strong', fmt(v.comments) + ' comments'), h('button', { onclick: () => { drawerFor = null; render(true); } }, '✕')),
            h('div.cl', list.map(cm => h('div.cm', h('i', cm.face), h('div', h('b', '@' + cm.user), h('p', cm.text)), h('em', '♥ ' + fmt(cm.likes))))),
            h('div.cin', input, h('button', { onclick: send }, 'Post')));
        } else drawer.hidden = true;
        if (filterTag) info.prepend(h('button.chip', { onclick: () => { filterTag = null; index = 0; render(); } }, '#' + filterTag + '  ✕'));
      }

      let viewing = null;
      function renderUser() {
        const u = viewing;
        const following = me.following.includes(u.handle);
        body.replaceChildren(h('div.profile', h('button.back', { onclick: () => { page = 'home'; render(); } }, '‹'),
          h('div.big', { style: { background: `hsl(${u.hue}, 70%, 55%)` } }, u.face), h('h3', '@' + u.handle),
          h('div.stats', h('div', h('b', fmt(u.followers + (following ? 1 : 0))), h('span', 'Followers')), h('div', h('b', Math.floor(u.followers % 190 + 12)), h('span', 'Following')), h('div', h('b', fmt(u.followers * 7)), h('span', 'Likes'))),
          h('button.follow' + (following ? '.on' : ''), { onclick: () => { if (following) me.following = me.following.filter(x => x !== u.handle); else me.following.push(u.handle); persist(); render(); } }, following ? 'Following' : 'Follow'),
          h('div.grid', Array.from({ length: 6 }, (_, i) => { const r = rng(u.handle.length * 77 + i); const sc = pickFrom(r, SCENE_IDS); return h('div.cell', { style: { background: `hsl(${Math.floor(r() * 360)}, 60%, 45%)` } }, SCENES[sc].icon, h('em', '▶ ' + fmt(Math.pow(10, 2 + r() * 4)))); }))));
      }

      function renderDiscover() {
        const tr = trend();
        const tags = new Map();
        for (const id of SCENE_IDS) for (const t of SCENES[id].tags) tags.set(t, SCENES[id]);
        const rows = [...tags.keys()].map((t, i) => ({ t, n: Math.floor(Math.pow(10, 4 + ((i * 37) % 17) / 6)) }));
        body.replaceChildren(h('div.disco',
          h('h3', 'Discover'),
          h('div.trendcard', h('b', '🔥 Trending now'), h('strong', '#' + tr.tag), h('span', `Post a ${SCENES[tr.scene].name} video for triple growth`), h('button', { onclick: () => { createScene = tr.scene; page = 'create'; render(); } }, 'Make one')),
          rows.map(r => h('button.tagrow', { onclick: () => { filterTag = r.t; index = 0; page = 'home'; slide = 'up'; render(); } }, h('b', '#' + r.t), h('span', fmt(r.n) + ' videos'))),
          h('p.phint', 'Tap a hashtag to browse it.')));
      }

      let createScene = 'dance', createDraft = '';
      function renderCreate() {
        const input = h('input', { placeholder: 'Write a caption…', maxlength: 60, value: createDraft });
        input.onkeydown = e => e.stopPropagation();
        input.oninput = () => { createDraft = input.value; };
        const prev = h('canvas', { width: W, height: H });
        const pg = prev.getContext('2d');
        previewDraw = t => SCENES[createScene].draw(pg, t, 200);
        const chips = h('div.scenes', SCENE_IDS.map(id => h('button' + (id === createScene ? '.on' : ''), { onclick: () => { createScene = id; render(); } }, h('b', SCENES[id].icon), SCENES[id].name)));
        const tr = trend();
        const post = () => {
          const sc = SCENES[createScene];
          const p = { id: 'me' + Date.now(), scene: createScene, hue: Math.floor(Math.random() * 360), caption: (input.value.trim() || pickFrom(Math.random, sc.caps)), tags: [sc.tags[0], 'fyp'], song: 'original sound - ' + myHandle(), likes: 0, views: 0, shares: 0, commentCount: 0, at: Date.now(), trend: tr.scene === createScene };
          me.posts.push(p);
          cache.clear();
          createDraft = '';
          persist();
          Phone.notify('sticktok', 'Posted!', p.trend ? 'You are on trend. Hold on to your hat.' : 'Your video is live.');
          page = 'home'; tab = 'fy'; index = 0; filterTag = null; render();
          P.say('Posted to For You');
        };
        body.replaceChildren(h('div.create', h('h3', 'New video'), h('div.prev', prev, tr.scene === createScene ? h('em', '🔥 trending') : null), chips, input, h('button.post', { onclick: post }, 'Post')));
      }

      function renderInbox() {
        const fake = [['likes', '❤️', 'Your videos have'], ['follow', '👤', 'New followers']];
        const items = me.posts.slice(-6).reverse().map(p => h('div.prow', h('b', SCENES[p.scene].icon), h('div', h('strong', p.caption), h('span', `${fmt(p.views)} views · ${fmt(p.likes)} likes · ${fmt(p.commentCount)} comments`))));
        body.replaceChildren(h('div.inbox', h('h3', 'Inbox'),
          h('div.prow', h('b', '🔔'), h('div', h('strong', 'Activity'), h('span', me.posts.length ? `${fmt(me.followers)} followers, ${fmt(me.posts.reduce((a, p) => a + p.likes, 0))} likes in total` : 'Post a video and the likes roll in here.'))),
          items, !me.posts.length ? h('p.phint', 'Nothing yet. Tap the + button to post your first clip.') : null,
          h('div.prow', h('b', '📣'), h('div', h('strong', 'Sticktok'), h('span', 'Welcome! Be kind, be weird, be a stick.')))));
      }

      function renderMe() {
        const likes = me.posts.reduce((a, p) => a + p.likes, 0);
        const bio = h('input', { value: me.bio, maxlength: 50 });
        bio.onkeydown = e => e.stopPropagation();
        bio.onchange = () => { me.bio = bio.value.slice(0, 50); persist(); };
        body.replaceChildren(h('div.profile', h('div.big', { style: { background: 'hsl(200, 70%, 55%)' } }, '🧑'), h('h3', '@' + myHandle() + (me.followers >= 10000 ? ' ✔' : '')),
          h('div.stats', h('div', h('b', fmt(me.followers)), h('span', 'Followers')), h('div', h('b', me.following.length), h('span', 'Following')), h('div', h('b', fmt(likes)), h('span', 'Likes'))),
          bio,
          h('div.grid', me.posts.length ? me.posts.slice().reverse().map(p => h('div.cell', { style: { background: `hsl(${p.hue}, 60%, 45%)` }, onclick: () => { tab = 'fy'; index = me.posts.length - 1 - me.posts.indexOf(p); filterTag = null; page = 'home'; render(); } }, SCENES[p.scene].icon, h('em', '▶ ' + fmt(p.views)))) : h('p.phint', 'Your videos show up here.'))));
      }

      let previewDraw = null;
      function render(quiet) {
        nav.querySelectorAll('button').forEach(b => b.classList.toggle('on', b.dataset.p === page || (page === 'user' && b.dataset.p === 'home')));
        screen.firstChild.classList.toggle('dark', page === 'home');
        previewDraw = null;
        if (page === 'home') renderHome(quiet);
        else if (page === 'user') renderUser();
        else if (page === 'discover') renderDiscover();
        else if (page === 'create') renderCreate();
        else if (page === 'inbox') renderInbox();
        else renderMe();
      }

      // the film loop
      function frame(now) {
        raf = requestAnimationFrame(frame);
        const t = (now - t0) / 1000;
        if (previewDraw) { previewDraw(t); return; }
        if (page !== 'home' || paused) return;
        const v = feedItem();
        if (v) SCENES[v.scene].draw(g, t, v.hue);
      }
      raf = requestAnimationFrame(frame);

      // going up and down the feed
      const go = dir => {
        if (page !== 'home' || drawerFor) return;
        if (dir < 0 && index === 0) return;
        index += dir; slide = dir > 0 ? 'up' : 'down';
        drawerFor = null;
        render();
      };
      const keys = e => {
        if (!P.isOpen || /INPUT|TEXTAREA/.test((e.target || {}).tagName || '')) return;
        // The arrow keys and WASD walk your figure, so the feed uses the wheel, swipes and double clicks.
        if (e.code === 'KeyL') { const v = feedItem(); if (v) likeIt(v); }
      };
      addEventListener('keydown', keys);
      let wheelLock = 0;
      stage.addEventListener('wheel', e => { e.preventDefault(); const n = performance.now(); if (n - wheelLock < 450) return; wheelLock = n; go(e.deltaY > 0 ? 1 : -1); }, { passive: false });
      let sy = null;
      stage.addEventListener('pointerdown', e => { sy = e.clientY; });
      stage.addEventListener('pointerup', e => {
        if (sy === null) return;
        const dy = e.clientY - sy; sy = null;
        if (Math.abs(dy) > 40) { go(dy < 0 ? 1 : -1); return; }
        const v = feedItem();
        const now = performance.now();
        const rect = stage.getBoundingClientRect();
        if (now - lastTap < 320 && v) { likeIt(v, true); burst(e.clientX - rect.left, e.clientY - rect.top); lastTap = 0; }
        else { lastTap = now; setTimeout(() => { if (lastTap && performance.now() - lastTap >= 300) { paused = !paused; stage.classList.toggle('paused', paused); lastTap = 0; } }, 320); }
      });
      render();
      return { destroy() { cancelAnimationFrame(raf); removeEventListener('keydown', keys); persist(); } };
    },
  });

  Phone.on('reset', () => { lastCrash = false; });
})();
