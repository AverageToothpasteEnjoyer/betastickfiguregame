// Sound effects, all made on the spot with the Web Audio API (there are no audio
// files, so the single-file build has them too). Rather than every part of the
// game calling in here, this watches the game each step and plays a noise when
// something changes.
const Sound = (() => {
  const KEY = 'kravix.sound';
  let audio = null, master = null, hiss = null;
  let muted = false, quiet = true;
  let loops = null;          // engines, sirens and rotors: always running, usually silent
  let before = null;         // what things were like last step
  let stride = 0;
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
    loops = { car: loop('sawtooth', 500), plane: loop('sawtooth', 900), wind: loop('noise', 700), siren: loop('square', 1600), chopper: loop('noise', 320), jet: loop('noise', 650) };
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
    return { source, gain };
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
    swing: () => noise(0.12, 1800, 0.16, 400),
    hit: () => { noise(0.1, 900, 0.55, 200); tone(160, 60, 0.1, 0.3, 'sine'); },
    hurt: () => { noise(0.16, 600, 0.5, 100); tone(220, 90, 0.18, 0.2, 'sawtooth'); },
    step: () => noise(0.05, 500, 0.12, 150),
    jump: () => tone(240, 480, 0.12, 0.12, 'sine'),
    land: () => noise(0.09, 350, 0.3, 90),
    coin: () => { tone(990, 990, 0.08, 0.14); tone(1320, 1320, 0.18, 0.14, 'square', 0.08); },
    spend: () => { tone(700, 700, 0.07, 0.12); tone(520, 520, 0.14, 0.12, 'square', 0.07); },
    star: () => { for (let i = 0; i < 3; i++) tone(620, 880, 0.14, 0.16, 'square', i * 0.16); },
    door: () => { noise(0.14, 700, 0.3, 150); tone(130, 90, 0.16, 0.18, 'triangle', 0.02); },
    stairs: () => { for (let i = 0; i < 3; i++) noise(0.07, 450, 0.22, 120, i * 0.11); },
    carDoor: () => { noise(0.09, 1200, 0.4, 200); noise(0.07, 800, 0.3, 150, 0.11); },
    horn: volume => { tone(392, 392, 0.35, 0.14 * volume); tone(494, 494, 0.35, 0.12 * volume); },
    boom: strength => { noise(0.5 + strength, 1400, 0.8 * strength + 0.2, 50); tone(90, 30, 0.6 + strength * 0.4, 0.5 * strength, 'sine'); },
    gun: () => { noise(0.22, 3200, 0.6, 120); tone(180, 50, 0.16, 0.3, 'square'); },
    zap: () => { for (let i = 0; i < 9; i++) tone(1500 + Math.random() * 1500, 200, 0.04, 0.12, 'sawtooth', i * 0.045); },
    yell: () => { tone(300, 420, 0.09, 0.14, 'sawtooth'); tone(380, 240, 0.16, 0.14, 'sawtooth', 0.1); },
    blip: pitch => tone(pitch, pitch * 0.9, 0.035, 0.07, 'square'),
    done: () => { [523, 659, 784].forEach((note, i) => tone(note, note, 0.22, 0.16, 'triangle', i * 0.09)); },
    click: () => tone(660, 520, 0.05, 0.12, 'triangle'),
  };

  function play(name, arg) {
    if (audio && !muted && !quiet) EFFECTS[name](arg);
  }

  function reset() {
    before = null;
    if (loops) for (const name in loops) set(name, 0);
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
      floor: player.floor, car: Cars.driving, plane, hp, yells,
      sinceHit: NPCs.sinceHit, money: NPCs.money, stars: Wanted.level, shots: NPCs.shots, shake: Crash.shake,
      honks: new Set(Cars.cars.filter(c => c.honk > 3.4)),
      line: Talk.current ? Talk.current.index + ':' + Math.floor(Talk.current.shown / 3) : null,
    };
  }

  // Engines, sirens and rotor blades, by what is near you.
  function ambience(player, plane) {
    const car = Cars.driving;
    set('car', car ? 0.07 + Math.min(0.08, Math.abs(car.vx) / 6000) : 0, car ? 45 + (Math.abs(car.vx) % 190) * 0.45 + Math.abs(car.vx) * 0.08 : 45);
    set('plane', plane ? 0.04 + plane.throttle * 0.1 : 0, plane ? 55 + plane.throttle * 70 : 55);
    set('wind', plane ? Math.min(0.14, plane.speed / 4000) : player.parachute ? 0.08 : 0);

    let siren = 0;
    for (const c of Cars.cars) {
      if (c.mode === 'police' && c.driver === 'npc' && !c.wreck) siren = Math.max(siren, near(World.dx(player.x, c.x), 900));
    }
    const wail = Math.sin(audio.currentTime * 4.5);
    set('siren', siren * 0.06, 760 + wail * 170);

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
    if (now.car !== was.car || (now.plane && !was.plane)) play('carDoor');
    if (now.shake > was.shake + 3) play('boom', Math.min(1, now.shake / 24));
    for (const car of now.honks) if (!was.honks.has(car)) play('horn', near(World.dx(player.x, car.x), 900));
    for (const yell of now.yells) if (!was.yells.has(yell)) { play('yell'); break; }
    if (now.line && now.line !== was.line) play('blip', Talk.current.speaker.police ? 260 : 440);
  }

  if (typeof addEventListener === 'function') {
    addEventListener('keydown', e => {
      wake();
      if (e.code === 'KeyM' && !e.repeat) setMuted(!muted);
    });
    addEventListener('mousedown', wake);
    addEventListener('click', e => {
      if (!e.target.closest || !e.target.closest('button')) return;
      wake();
      if (e.target.id === 'toggle-sound') setMuted(!muted);
      // Menu buttons tick even though the game itself is hushed.
      if (audio && !muted) tone(660, 520, 0.05, 0.12, 'triangle', 0, audio.destination);
    });
    setMuted(muted);
  }

  return { play, update, reset, hush, setMuted, get muted() { return muted; } };
})();
