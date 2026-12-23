// Wanted level. Crimes add "heat"; the level is how much heat you have.
// Police only care about what they (or a witness who reports it) actually see.
const Wanted = (() => {
  const LEVELS = [0, 8, 25, 55, 95, 150];   // heat needed for wanted level 0..5
  const MAX_HEAT = 220;
  const COP_SIGHT = 700;      // police this close see a crime for themselves
  const WITNESS_SIGHT = 350;  // ordinary people this close can report it
  const REPORT_DELAY = 2.5;   // seconds before a witness gets the call through
  const LOSE_COPS_AFTER = 10; // seconds out of sight before the heat dies down
  const COOL_RATE = 4;        // heat lost per second once they have lost you

  let heat = 0;
  let unseen = 0;
  let reports = [];           // crimes waiting on a witness to call them in
  let cleared = false;        // set for one step when the level drops to nothing

  const levelOf = amount => LEVELS.reduce((level, need, i) => (amount >= need ? i : level), 0);

  function reset() {
    heat = 0;
    unseen = 0;
    reports = [];
    cleared = false;
  }

  // Something illegal happened at x. `loud` crimes (explosions) are always noticed;
  // quiet ones need someone nearby to see them.
  function crime(amount, x, { loud = false, victim = null, what = null } = {}) {
    if (Prison.serving || !Rules.police) return false;   // already doing time, or no police to care
    const near = (n, range) => n.mood !== 'out' && Math.abs(World.dx(x, n.body.x)) < range;
    const people = NPCs.people;
    if (loud || people.some(n => n.police && near(n, COP_SIGHT))) {
      heat = Math.min(MAX_HEAT, heat + amount);
      unseen = 0;
      return true;
    }
    // The person being attacked is too busy to call it in.
    const witnesses = people.filter(n => !n.police && n !== victim && near(n, WITNESS_SIGHT));
    if (witnesses.length) reports.push({ amount, witnesses, timer: REPORT_DELAY });
    return witnesses.length > 0;   // true if somebody saw it
  }

  // seen = a police officer can currently see you.
  function update(dt, seen) {
    for (const report of reports) {
      report.timer -= dt;
      // Silence the witnesses before they call it in and nothing happens.
      if (report.timer <= 0 && report.witnesses.some(n => n.mood !== 'out')) {
        heat = Math.min(MAX_HEAT, heat + report.amount);
        unseen = 0;
      }
    }
    reports = reports.filter(report => report.timer > 0);

    const before = levelOf(heat);
    if (seen) unseen = 0;
    else unseen += dt;
    if (unseen > LOSE_COPS_AFTER && heat > 0) {
      heat = Math.max(0, heat - COOL_RATE * dt);
      if (heat < LEVELS[1] * 0.5) heat = 0;
    }
    cleared = before > 0 && levelOf(heat) === 0;
  }

  // Something this serious that there is no hiding from it: five stars, right now.
  function maximum() {
    if (Prison.serving || !Rules.police) return;
    heat = Math.max(heat, LEVELS[LEVELS.length - 1]);
    unseen = 0;
  }

  // Set the stars directly (god mode).
  function set(level) {
    if (level <= 0) { clear(); return; }
    heat = LEVELS[Math.min(level, LEVELS.length - 1)];
    unseen = 0;
  }

  // Busted: the slate is wiped.
  function clear() {
    heat = 0;
    unseen = 0;
    reports = [];
  }

  return {
    reset, crime, update, clear, maximum, set,
    get level() { return levelOf(heat); },
    get heat() { return heat; },
    get cleared() { return cleared; },
  };
})();
