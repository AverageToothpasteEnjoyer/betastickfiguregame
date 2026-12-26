// The guns you can buy at the gun store. Put one on your hotbar, pick its slot and click
// to shoot (hold the button for the SMG). They never run out of bullets. Shooting is loud
// and counts as a crime, so the police will want a word.
const Guns = (() => {
  const SPECS = {
    pistol:  { name: 'Pistol',  note: 'click to shoot',                       price: 200, damage: 24, push: 150, wait: 0.35,  range: 700,  pierce: 1, len: 9 },
    shotgun: { name: 'Shotgun', note: 'huge up close, hits two people',       price: 450, damage: 60, push: 420, wait: 0.95,  range: 380,  pierce: 2, len: 22, falloff: true },
    smg:     { name: 'SMG',     note: 'hold the button to spray',             price: 600, damage: 11, push: 60,  wait: 0.085, range: 600,  pierce: 1, len: 14, auto: true },
    rifle:   { name: 'Rifle',   note: 'long range, goes through two people',  price: 850, damage: 55, push: 300, wait: 0.7,   range: 1500, pierce: 2, len: 26 },
  };
  const NOISE_WAIT = 4;      // one loud crime per burst of shooting, not one per bullet

  let cool = 0, noise = 0, mouse = false;
  addEventListener('mousedown', e => { if (e.button === 0 && e.target.tagName === 'CANVAS') mouse = true; });
  addEventListener('mouseup', e => { if (e.button === 0) mouse = false; });
  addEventListener('blur', () => { mouse = false; });

  const canShoot = player => !player.inShop && !player.inHome && !player.inPrison && !player.parachute
    && !(player.stun > 0) && !(player.hurt > 0) && !(player.tased > 0) && !NPCs.dead && !Prison.serving;

  // Called every step, on foot. Takes the click away from the punch when it fires.
  function update(player, intent, dt) {
    cool = Math.max(0, cool - dt);
    noise = Math.max(0, noise - dt);
    const id = Inventory.heldGun();
    player.gun = id;
    if (!id) return;
    intent.aim = true;                        // arms out, holding it
    const spec = SPECS[id];
    if (cool > 0 || !canShoot(player) || Rules.frozen) return;
    if (!(intent.punch || (spec.auto && (mouse || (Device.touch && intent.useHeld)))) || intent.crouch) return;
    intent.punch = false;
    cool = spec.wait;
    if (noise <= 0) {
      noise = NOISE_WAIT;
      Wanted.crime(10, player.x, { loud: true, what: 'gunfire' });
    }
    NPCs.shoot(player, id);
  }

  return { SPECS, update, get cooling() { return cool > 0; } };
})();
