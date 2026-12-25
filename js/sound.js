// Sound effects: real recordings (sfxdata.js, all CC0 from OpenGameArt.org) where we
// have them, and Web Audio noises made on the spot for the rest. Rather than every
// part of the game calling in here, this watches the game each step and plays a
// noise when something changes.
const Sound = (() => {
  const KEY = 'kravix.sound';
  let audio = null, master = null, hiss = null;
  let muted = false, quiet = true;
  let loops = null;          // engines, sirens and rotors: always running, usually silent
  let before = null;         // what things were like last step
  let stride = 0;
  const samples = {};        // name -> decoded recordings
  let engine = null;         // the engine recordings, three layers crossfaded by revs
  let tailpipe = null;       // the filter and the beat those play through
  let clatter = null;        // the shake a chain gives an electric motor
  try { muted = localStorage.getItem(KEY) === 'off'; } catch { /* sound on */ }

  // Browsers only allow sound after a click or key press.
  function wake() {
    const Context = window.AudioContext || window.webkitAudioContext;
    if (!Context) return;
    if (audio) { if (audio.state === 'suspended') audio.resume(); return; }
    audio = new Context();
    master = audio.createGain();
    master.gain.value = muted || quiet ? 0 : 0.6;
    master.connect(audio.destination);
    hiss = audio.createBuffer(1, audio.sampleRate, audio.sampleRate);
    const data = hiss.getChannelData(0);
    for (let i = 0; i < data.length; i++) data[i] = Math.random() * 2 - 1;
    loadSamples();
    loops = { car: loop('sawtooth', 500), plane: loop('sawtooth', 900), wind: loop('noise', 700), siren: loop('square', 1600), chopper: loop('noise', 320), jet: loop('noise', 650), note: loop('sine', 500), over: loop('sine', 500) };
    clatter = shaker(loops.note.gain.gain);
  }

  // A saw wave that shakes a volume knob: the bang of a cylinder, the rattle of a chain.
  function shaker(knob) {
    const wave = audio.createOscillator(), depth = audio.createGain();
    wave.type = 'sawtooth';
    depth.gain.value = 0;
    wave.connect(depth);
    depth.connect(knob);
    wave.start();
    return { rate: wave.frequency, depth: depth.gain };
  }

  // Decode the recordings. Until they are ready (or if one will not decode) the made-up noises are used.
  function loadSamples() {
    if (typeof SfxData === 'undefined') return;
    const bytes = uri => { const raw = atob(uri.slice(uri.indexOf(',') + 1)); const out = new Uint8Array(raw.length); for (let i = 0; i < raw.length; i++) out[i] = raw.charCodeAt(i); return out.buffer; };
    for (const name in SfxData) {
      Promise.all(SfxData[name].map(uri => new Promise(resolve => {
        try { const p = audio.decodeAudioData(bytes(uri), resolve, () => resolve(null)); if (p && p.catch) p.catch(() => resolve(null)); } catch { resolve(null); }
      }))).then(list => {
        samples[name] = list.filter(Boolean);
        if (name === 'engine' && samples.engine.length === 3) startEngine();
      });
    }
  }

  // One of the recordings of `name`, a little different each time.
  function sample(name, volume = 1, rate = 1, jitter = 0.07, delay = 0) {
    const list = samples[name];
    if (!audio || !list || !list.length) return false;
    const at = audio.currentTime + delay;
    const source = audio.createBufferSource(), gain = audio.createGain();
    source.buffer = list[Math.floor(Math.random() * list.length)];
    source.playbackRate.value = rate * (1 + (Math.random() * 2 - 1) * jitter);
    gain.gain.value = volume;
    source.connect(gain);
    gain.connect(master);
    source.start(at);
    return true;
  }

  // The engine: low, middle and high recordings looped, with the revs choosing the mix and the pitch.
  function startEngine() {
    const pipe = audio.createBiquadFilter(), shake = audio.createGain();
    pipe.type = 'lowpass';
    pipe.frequency.value = 20000;   // wide open
    pipe.connect(shake);
    shake.connect(master);
    tailpipe = { cutoff: pipe.frequency, ...shaker(shake.gain) };
    engine = samples.engine.map(buffer => {
      const source = audio.createBufferSource(), gain = audio.createGain();
      source.buffer = buffer; source.loop = true;
      gain.gain.value = 0;
      source.connect(gain); gain.connect(pipe);
      source.start();
      return { source, gain };
    });
  }
  // `voice` is how one engine differs from the next (see ENGINES). Cars take the recordings as they are.
  function revs(volume, rpm, voice = {}) {
    if (!engine) return;
    const t = audio.currentTime, r = Math.max(0, Math.min(1, rpm));
    const mix = [Math.max(0, 1 - r * 2), 1 - Math.abs(r - 0.5) * 2, Math.max(0, r * 2 - 1)];
    engine.forEach((layer, i) => {
      layer.gain.gain.setTargetAtTime(volume * mix[i], t, 0.07);
      layer.source.playbackRate.setTargetAtTime((0.8 + r * 0.7) * (voice.pitch || 1), t, 0.08);
    });
    tailpipe.cutoff.setTargetAtTime(voice.cutoff || 20000, t, 0.05);
    tailpipe.rate.setTargetAtTime(voice.beat ? voice.beat(r) : 10, t, 0.05);
    tailpipe.depth.setTargetAtTime(-(voice.putt || 0), t, 0.05);   // below zero: a sharp bang that dies away
  }

  const level = () => (muted || quiet ? 0 : 0.6);
  function settle() {
    if (master) master.gain.setTargetAtTime(level(), audio.currentTime, 0.03);
  }

  function setMuted(value) {
    muted = value;
    try { localStorage.setItem(KEY, muted ? 'off' : 'on'); } catch { /* not saved */ }
    const button = document.getElementById('toggle-sound');
    if (button) button.textContent = `Sound: ${muted ? 'Off' : 'On'}`;
    settle();
  }

  // Silent while paused and in the menus (button clicks still tick).
  function hush(value) {
    if (value === quiet) return;
    quiet = value;
    settle();
  }

  // A source that goes on for ever, with its own volume.
  function loop(type, cutoff) {
    const gain = audio.createGain(), filter = audio.createBiquadFilter();
    filter.type = 'lowpass';
    filter.frequency.value = cutoff;
    gain.gain.value = 0;
    let source;
    if (type === 'noise') {
      source = audio.createBufferSource();
      source.buffer = hiss;
      source.loop = true;
    } else {
      source = audio.createOscillator();
      source.type = type;
    }
    source.connect(filter);
    filter.connect(gain);
    gain.connect(master);
    source.start();
    return { source, gain, filter };
  }

  function set(name, volume, pitch) {
    const l = loops[name];
    l.gain.gain.setTargetAtTime(volume, audio.currentTime, 0.06);
    if (pitch && l.source.frequency) l.source.frequency.setTargetAtTime(pitch, audio.currentTime, 0.04);
  }

  // A note that slides from one pitch to another and dies away.
  function tone(from, to, time, volume = 0.3, type = 'square', delay = 0, out = master) {
    const at = audio.currentTime + delay;
    const osc = audio.createOscillator(), gain = audio.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(from, at);
    osc.frequency.exponentialRampToValueAtTime(Math.max(20, to), at + time);
    gain.gain.setValueAtTime(volume, at);
    gain.gain.exponentialRampToValueAtTime(0.001, at + time);
    osc.connect(gain);
    gain.connect(out);
    osc.start(at);
    osc.stop(at + time + 0.02);
  }

  // A burst of noise through a filter: thumps, whooshes, crashes.
  function noise(time, cutoff, volume = 0.4, end = cutoff, delay = 0) {
    const at = audio.currentTime + delay;
    const source = audio.createBufferSource(), filter = audio.createBiquadFilter(), gain = audio.createGain();
    source.buffer = hiss;
    source.loop = true;
    filter.type = 'lowpass';
    filter.frequency.setValueAtTime(cutoff, at);
    filter.frequency.exponentialRampToValueAtTime(Math.max(40, end), at + time);
    gain.gain.setValueAtTime(volume, at);
    gain.gain.exponentialRampToValueAtTime(0.001, at + time);
    source.connect(filter);
    filter.connect(gain);
    gain.connect(master);
    source.start(at, Math.random() * 0.5);
    source.stop(at + time + 0.02);
  }

  const EFFECTS = {
    swing: () => noise(0.12, 1800, 0.12, 400),
    hit: () => sample('hit', 0.85, 1, 0.1) || (noise(0.1, 900, 0.55, 200), tone(160, 60, 0.1, 0.3, 'sine')),
    hurt: () => { if (!sample('hit', 1, 0.7, 0.06)) { noise(0.16, 600, 0.5, 100); tone(220, 90, 0.18, 0.2, 'sawtooth'); } },
    step: () => sample('step', 0.4, 1, 0.12) || noise(0.05, 500, 0.12, 150),
    jump: () => tone(240, 480, 0.09, 0.05, 'sine'),
    land: () => sample('land', 0.7, 0.85, 0.08) || noise(0.09, 350, 0.3, 90),
    coin: () => sample('coin', 0.5, 1, 0.04) || (tone(990, 990, 0.08, 0.14), tone(1320, 1320, 0.18, 0.14, 'square', 0.08)),
    spend: () => sample('spend', 0.6, 1, 0.05) || (tone(700, 700, 0.07, 0.12), tone(520, 520, 0.14, 0.12, 'square', 0.07)),
    star: () => sample('star', 0.7, 1, 0.02) || [0, 1, 2].forEach(i => tone(620, 880, 0.14, 0.16, 'square', i * 0.16)),
    door: () => sample('door', 0.8, 1, 0.05) || (noise(0.14, 700, 0.3, 150), tone(130, 90, 0.16, 0.18, 'triangle', 0.02)),
    stairs: () => { for (let i = 0; i < 3; i++) if (!sample('step', 0.45, 1.05, 0.1, i * 0.12)) noise(0.07, 450, 0.22, 120, i * 0.11); },
    carDoor: () => sample('carDoor', 0.8, 1, 0.06) || (noise(0.09, 1200, 0.4, 200), noise(0.07, 800, 0.3, 150, 0.11)),
    horn: volume => {
      // two notes through a filter, so it honks instead of beeping
      const out = audio.createBiquadFilter(); out.type = 'lowpass'; out.frequency.value = 1400; out.connect(master);
      tone(349, 349, 0.4, 0.12 * volume, 'sawtooth', 0, out); tone(440, 440, 0.4, 0.1 * volume, 'sawtooth', 0, out);
    },
    boom: strength => {
      if (!sample('boom', 0.5 + 0.5 * strength, 1.05 - 0.3 * strength, 0.05)) noise(0.5 + strength, 1400, 0.8 * strength + 0.2, 50);
      tone(80, 28, 0.6 + strength * 0.4, 0.35 * strength, 'sine');
    },
    gun: () => sample('gun', 0.8, 1, 0.04) || (noise(0.22, 3200, 0.6, 120), tone(180, 50, 0.16, 0.3, 'square')),
    grind: () => sample('grind', 0.6, 0.8, 0.05) || noise(0.2, 2500, 0.3, 300),
    scrape: () => noise(0.14, 3200, 0.14, 1800),   // a tail dragging on the road
    zap: () => { for (let i = 0; i < 9; i++) tone(1500 + Math.random() * 1500, 200, 0.04, 0.12, 'sawtooth', i * 0.045); },
    yell: () => {},
    blip: pitch => tone(pitch, pitch * 0.9, 0.035, 0.07, 'square'),
    done: () => { [523, 659, 784].forEach((note, i) => tone(note, note, 0.22, 0.16, 'triangle', i * 0.09)); },
    click: () => sample('click', 0.5, 1, 0.04) || tone(660, 520, 0.05, 0.12, 'triangle'),
  };

  function play(name, arg) {
    if (audio && !muted && !quiet) EFFECTS[name](arg);
  }

  function reset() {
    before = null;
    if (loops) { for (const name in loops) set(name, 0); sing(); }
    revs(0, 0);
  }

  // How loud something `gap` units away is.
  const near = (gap, reach) => Math.max(0, 1 - Math.abs(gap) / reach);

  function snapshot(player, plane) {
    const gapTo = x => World.dx(player.x, x);
    let yells = new Set(), hp = new Map();
    for (const npc of NPCs.people) {
      if (Math.abs(gapTo(npc.body.x)) > 700) continue;
      hp.set(npc, npc.hp);
      if (npc.yell) yells.add(npc.yell);
    }
    return {
      attack: player.attack, grounded: player.grounded, fall: player.vy, tased: player.tased > 0,
      place: player.inHome ? 'home' : player.inShop ? 'in' : player.inPrison ? 'prison' : 'out',
      floor: player.floor, car: Cars.driving, grind: Cars.driving ? Cars.driving.grind || 0 : 0, air: Boolean(Cars.driving && Cars.driving.air), plane, hp, yells,
      sinceHit: NPCs.sinceHit, money: NPCs.money, stars: Wanted.level, shots: NPCs.shots, shake: Crash.shake,
      honks: new Set(Cars.cars.filter(c => c.honk > 3.4)),
      line: Talk.current ? Talk.current.index + ':' + Math.floor(Talk.current.shown / 3) : null,
    };
  }

  // Everything electric has a note of its own: the wave, its pitch at a crawl and how far that climbs with
  // speed, where the filter cuts it off and how loud it is (at a crawl, flat out). Some have a second note
  // above the first [times the pitch, wave, loudness beside it], or a chain that rattles.
  const MOTORS = {
    scooter19:  { wave: 'square',   from: 170, climb: 1.1,  cutoff: 900,  quiet: 0.02,  loud: 0.045 },
    jetson:     { wave: 'sine',     from: 260, climb: 1.4,  cutoff: 2000, quiet: 0.025, loud: 0.05 },
    ebike30:    { wave: 'triangle', from: 110, climb: 0.75, cutoff: 1500, quiet: 0.05,  loud: 0.08,  over: [1.5, 'sine', 0.5] },
    g4:         { wave: 'triangle', from: 500, climb: 1.6,  cutoff: 3000, quiet: 0.02,  loud: 0.045 },
    soleil:     { wave: 'sawtooth', from: 100, climb: 0.9,  cutoff: 1100, quiet: 0.035, loud: 0.065, chain: 0.6 },
    yozma:      { wave: 'square',   from: 85,  climb: 0.45, cutoff: 800,  quiet: 0.02,  loud: 0.04,  over: [2.02, 'square', 0.5] },
    surron:     { wave: 'sawtooth', from: 200, climb: 1.5,  cutoff: 2600, quiet: 0.03,  loud: 0.06,  over: [1.5, 'sawtooth', 0.4] },
    varg:       { wave: 'sawtooth', from: 90,  climb: 0.8,  cutoff: 2200, quiet: 0.045, loud: 0.085, over: [3, 'triangle', 0.35] },
    model3:     { wave: 'triangle', from: 190, climb: 0.9,  cutoff: 1800, quiet: 0.04,  loud: 0.07,  over: [2.5, 'sine', 0.25] },
    modelS:     { wave: 'sine',     from: 320, climb: 1.3,  cutoff: 4000, quiet: 0.025, loud: 0.045, over: [1.5, 'sine', 0.5] },
    cybertruck: { wave: 'sawtooth', from: 70,  climb: 0.45, cutoff: 800,  quiet: 0.06,  loud: 0.1,   over: [2, 'square', 0.3] },
  };
  // No petrol engine to hear: those, and the pedal bike.
  const ELECTRIC = [...Object.keys(MOTORS), 'pedal'];

  // The petrol bikes share the engine recordings, but not the way they play them.
  // `rpm` takes the share of top speed (0 to 1) and the speed.
  const ENGINES = {
    // A 50 cc scooter: high and buzzy, and with no gears its revs jump up and hang there.
    moped: { volume: 0.45, pitch: 1.45, cutoff: 1800, putt: 0.2, beat: r => 20 + r * 45,
      rpm: (share, speed) => 0.12 + Math.min(1, speed / 60) * (0.4 + share * 0.25) },
    // A 110 cc single with four gears: deep and thumping, and you hear every change.
    crf110: { volume: 0.65, pitch: 0.8, cutoff: 3500, putt: 0.6, beat: r => 10 + r * 30,
      rpm: share => { const g = Math.min(3.999, share * 4), up = g % 1; return g < 1 ? 0.12 + up * 0.8 : 0.35 + up * 0.55; } },
  };
  // The petrol cars share them too, each with an exhaust note of its own on top. Its cylinders and the top
  // of its rev counter set the pitch of that note; `note`, `wave` and `tone` how loud it is, its shape and
  // where it is muffled. The four in between shape the recording underneath. A second note [times the first,
  // wave, loudness beside it, muffled at] is low for the burble of a V8 and high for a turbo or a scream.
  const CARS = {
    //        [cylinders, redline, pitch, muffle, volume, burble, note, wave, tone, second]
    beetle:   [4,  4800, 1.25, 1800, 0.6,  0.4,  0.062, 'square',   900,  [6, 'sine', 0.3, 5000]],   // its cooling fan whistles
    corolla:  [4,  6300, 1.15, 1500, 0.5,  0,    0.105, 'triangle', 1200],
    civic:    [4,  7000, 1.3,  3500, 0.6,  0,    0.085, 'sawtooth', 1800],
    mini:     [3,  6500, 1.4,  2800, 0.6,  0.2,  0.075, 'square',   1400, [9, 'sine', 0.12, 6000]],
    transit:  [4,  4000, 0.9,  2500, 0.7,  0.5,  0.07,  'square',   500],   // a diesel clatter
    f150:     [8,  6000, 0.8,  1800, 0.8,  0.3,  0.056, 'sawtooth', 700,  [0.5, 'square', 0.6]],
    wrangler: [6,  6400, 1.0,  2600, 0.7,  0.2,  0.066, 'sawtooth', 900,  [0.5, 'triangle', 0.5]],
    tahoe:    [8,  5800, 0.72, 1000, 0.75, 0.2,  0.055, 'triangle', 600,  [0.5, 'triangle', 0.7]],
    mustang:  [8,  7500, 0.95, 5000, 0.85, 0.45, 0.072, 'sawtooth', 1800, [0.5, 'sawtooth', 0.6]],
    camry:    [4,  6200, 0.95, 900,  0.45, 0,    0.07,  'sine',     800],
    tacoma:   [6,  6000, 0.88, 2200, 0.7,  0.25, 0.048, 'square',   600],
    rav4:     [4,  6600, 1.05, 1200, 0.55, 0.1,  0.062, 'sawtooth', 700],
    camaro:   [8,  6500, 0.82, 4500, 0.85, 0.55, 0.068, 'sawtooth', 1300, [0.5, 'square', 0.5]],
    bmw330:   [4,  7000, 1.2,  4000, 0.6,  0,    0.068, 'sawtooth', 1500, [10, 'sine', 0.2, 6000]],
    m2:       [6,  7500, 1.2,  5000, 0.7,  0.1,  0.062, 'sawtooth', 2200, [2, 'square', 0.3]],
    m3:       [6,  7200, 1.05, 6000, 0.75, 0.2,  0.068, 'sawtooth', 2600, [1.5, 'sawtooth', 0.4]],
    m5:       [8,  7200, 1.0,  3000, 0.8,  0.3,  0.064, 'sawtooth', 1500, [6, 'sine', 0.2, 6000]],
    supra:    [6,  6500, 1.15, 3000, 0.65, 0,    0.052, 'square',   1300, [7, 'sine', 0.25, 6000]],
    '911':    [6,  7400, 1.35, 7000, 0.65, 0.2,  0.067, 'square',   2800],
    '488':    [8,  8000, 1.45, 8000, 0.65, 0,    0.085, 'sawtooth', 4000, [2, 'sawtooth', 0.35]],
    huracan:  [10, 8500, 1.4,  8000, 0.7,  0,    0.078, 'sawtooth', 3500, [1.5, 'square', 0.35]],
    jesko:    [8,  8500, 1.6,  9000, 0.75, 0.1,  0.066, 'square',   4500, [3, 'sine', 0.5, 8000]],
    taxi:     [8,  5700, 0.9,  1400, 0.6,  0.35, 0.058, 'triangle', 700,  [0.5, 'sine', 0.5]],
    police:   [8,  6200, 0.98, 3500, 0.75, 0.4,  0.06,  'sawtooth', 1300, [0.5, 'sawtooth', 0.4]],
    bus:      [6,  2800, 0.62, 1200, 0.9,  0.55, 0.09,  'square',   350],
    prius:    [4,  5200, 1.0,  900,  0.4,  0],   // no note: see HYBRID
  };
  // How often the burble comes round [at idle, and more at full revs], where it is not the usual.
  const BEATS = { beetle: [14, 40], transit: [22, 30], bus: [16, 20], camaro: [7, 16], '911': [30, 40] };
  for (const [id, [cyl, red, pitch, cutoff, volume, putt, level, wave, tone, over]] of Object.entries(CARS)) {
    const [from, climb] = BEATS[id] || [9, 22];
    ENGINES[id] = { volume, pitch, cutoff, putt, beat: r => from + r * climb, exhaust: level && { cyl, red, level, wave, cutoff: tone, over } };
  }
  const HYBRID = { wave: 'sine', cutoff: 3000 };   // the Prius's electric motor

  // The two oscillators: a note, and a second one riding on it. No tune, no sound.
  function sing(tune, pitch = 0, volume = 0, speed = 0) {
    const t = audio.currentTime;
    const [times, wave, share, bright] = (tune && tune.over) || [1, 'sine', 0];
    if (tune) {
      for (const [l, type, cutoff] of [[loops.note, tune.wave, tune.cutoff], [loops.over, wave, bright || tune.cutoff]]) {
        if (l.source.type !== type) l.source.type = type;   // only on a change: setting it can drop a moment of sound
        l.filter.frequency.setTargetAtTime(cutoff, t, 0.02);
      }
    }
    set('note', volume, pitch);
    set('over', volume * share, pitch * times);
    clatter.rate.setTargetAtTime(8 + speed * 0.06, t, 0.05);
    clatter.depth.setTargetAtTime(tune && tune.chain ? volume * tune.chain : 0, t, 0.05);
  }

  // Engines, sirens and rotor blades, by what is near you.
  function ambience(player, plane) {
    const car = Cars.driving;
    const id = car && car.model.id;
    const electric = car && ELECTRIC.includes(id);
    const hybrid = id === 'prius';
    const moving = car ? Math.abs(car.vx) : 0;
    // The bikes' notes are tuned by their speedometers (13.4 to the mph), not by how fast that is on screen.
    const speed = car && car.model.bike ? moving * car.model.mph * 13.4 / car.model.top : moving;
    // Electric motors make no noise standing still, and nor does the Prius (a hybrid stops its engine).
    const turning = electric || hybrid ? Math.min(1, speed / 60) : 1;
    let tune = MOTORS[id], pitch = 0, volume = 0;   // what the oscillators are to sing
    if (tune) {
      pitch = tune.from + speed * tune.climb;
      volume = (tune.quiet + (tune.loud - tune.quiet) * Math.min(1, speed / 500)) * turning;
    }
    if (car && engine && !electric && !car.stalled) {
      const voice = ENGINES[id] || { volume: car.model.bike ? 0.55 : 0.7 };
      const rpm = voice.rpm ? voice.rpm(moving / car.model.top, speed)
        : car.model.bike ? Math.min(1, 0.15 + moving / car.model.top) : (car.rpm || 0.15);
      // The Prius creeps off on its electric motor, and the engine only joins in at speed.
      const joined = hybrid ? Math.max(0, Math.min(1, (speed - 100) / 80)) : 1;
      revs(voice.volume * turning * joined, rpm, voice);
      if (hybrid) {
        tune = HYBRID; pitch = 180 + speed * 1.2; volume = 0.025 * turning;
      } else if (voice.exhaust) {
        tune = voice.exhaust;
        pitch = Math.max(700, rpm * tune.red) * tune.cyl / 120;   // how often a cylinder fires
        volume = tune.level * (0.6 + 0.4 * rpm);
      }
    } else revs(0, 0);
    sing(tune, pitch, volume, speed);
    // The plain whine stands in for petrol engines if the recordings will not play.
    const whine = car && !electric && !engine;
    set('car', whine ? (0.04 + Math.min(0.05, speed / 8000)) * turning : 0, whine ? 70 + speed * 0.5 : 45);
    set('plane', plane ? 0.04 + plane.throttle * 0.1 : 0, plane ? 55 + plane.throttle * 70 : 55);
    set('wind', plane ? Math.min(0.14, plane.speed / 4000) : player.parachute ? 0.08 : 0);

    let siren = 0;
    for (const c of Cars.cars) {
      if (c.mode === 'police' && c.driver === 'npc' && !c.wreck) siren = Math.max(siren, near(World.dx(player.x, c.x), 900));
    }
    const wail = Math.sin(audio.currentTime * 4.5);
    set('siren', siren * 0.05, 780 + wail * 240);

    let chopper = 0;
    for (const h of Police.helicopters) chopper = Math.max(chopper, near(World.dx(player.x, h.x), 1400));
    const beat = 0.5 + 0.5 * Math.sign(Math.sin(audio.currentTime * 70));
    set('chopper', chopper * 0.35 * beat);

    let jet = 0;   // aircraft taking off, landing and passing over
    for (const f of Planes.flights) jet = Math.max(jet, near(World.dx(player.x, f.x), 3500) * Math.min(1, f.speed / 250) * (f.phase === 'over' ? 0.5 : 1));
    set('jet', jet * 0.22);
  }

  function update(dt, player, plane, playing) {
    if (!audio || !playing) { before = null; return; }
    const now = snapshot(player, plane);
    const was = before;
    before = now;
    ambience(player, plane);
    if (!was) return;

    if (now.attack && now.attack !== was.attack) play('swing');
    for (const [npc, hp] of now.hp) if (was.hp.has(npc) && hp < was.hp.get(npc)) { play('hit'); break; }
    if (now.sinceHit < was.sinceHit) play('hurt');
    if (now.tased && !was.tased) play('zap');

    const onFoot = !plane && !now.car;
    if (onFoot && was.grounded && !now.grounded && now.fall < -200) play('jump');
    if (onFoot && !was.grounded && now.grounded && was.fall > 250) play('land');
    if (onFoot && now.grounded && Math.abs(player.vx) > 40) {
      stride += Math.abs(player.vx) * dt;
      if (stride > 46) { stride = 0; play('step'); }
    }

    if (now.money > was.money) play('coin');
    if (now.money < was.money) play('spend');
    if (now.stars > was.stars) play('star');
    if (now.shots > was.shots) play('gun');
    if (now.place !== was.place) play('door');
    else if (now.floor !== was.floor) play('stairs');
    // A car or a plane has a door to slam. A bike or a scooter has none.
    const door = c => c && !c.model.bike;
    if ((now.car !== was.car && (door(now.car) || door(was.car))) || (now.plane && !was.plane)) play('carDoor');
    if (now.car && now.car === was.car) {
      if (now.grind > 0.7 && was.grind <= 0.7) play('grind');
      if (was.air && !now.air) play('land');
    }
    if (now.shake > was.shake + 3) play('boom', Math.min(1, now.shake / 24));
    for (const car of now.honks) if (!was.honks.has(car)) play('horn', near(World.dx(player.x, car.x), 900));
    for (const yell of now.yells) if (!was.yells.has(yell)) { play('yell'); break; }
    if (now.line && now.line !== was.line) play('blip', Talk.current.speaker.police ? 260 : 440);
  }

  if (typeof addEventListener === 'function') {
    addEventListener('keydown', e => {
      wake();
      if (e.target && ['INPUT', 'SELECT'].includes(e.target.tagName)) return;   // typing a name, not muting
      if (e.code === 'KeyM' && !e.repeat) setMuted(!muted);
    });
    addEventListener('mousedown', wake);
    addEventListener('click', e => {
      if (!e.target.closest || !e.target.closest('button')) return;
      wake();
      if (e.target.id === 'toggle-sound') setMuted(!muted);
      // Menu buttons tick even though the game itself is hushed.
      if (audio && !muted && !sample('click', 0.5, 1, 0.04)) tone(660, 520, 0.05, 0.12, 'triangle', 0, audio.destination);
    });
    setMuted(muted);
  }

  return { play, update, reset, hush, setMuted, get muted() { return muted; } };
})();
