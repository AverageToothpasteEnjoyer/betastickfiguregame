// Keyboard -> a small "intent" object. The player only ever sees this object,
// so later a network packet from another player can drive a stick figure the same way.
const Input = (() => {
  const down = new Set();
  const pressed = new Set();   // keys tapped since the last read
  let active = false;          // off in menus, so Space and arrows work normally there

  const JUMP_KEYS = ['Space', 'KeyW', 'ArrowUp'];
  const GAME_KEYS = [...JUMP_KEYS, 'KeyA', 'KeyD', 'KeyS', 'KeyX', 'KeyF', 'KeyJ', 'KeyK', 'KeyY', 'KeyG', 'KeyE', 'Enter', 'ArrowLeft', 'ArrowRight', 'ArrowDown'];

  addEventListener('keydown', e => {
    if (!active) return;
    if (GAME_KEYS.includes(e.code)) e.preventDefault();
    if (!e.repeat) pressed.add(e.code);
    down.add(e.code);
  });
  addEventListener('keyup', e => down.delete(e.code));
  addEventListener('mousedown', e => {
    if (!active || e.target.tagName !== 'CANVAS') return;
    if (e.button === 0) pressed.add('Click');
    if (e.button === 2) pressed.add('KeyK');
  });
  addEventListener('contextmenu', e => { if (active) e.preventDefault(); });
  // Otherwise keys stay "stuck" if you alt-tab while holding them.
  addEventListener('blur', () => down.clear());

  const held = (...codes) => codes.some(c => down.has(c));

  return {
    setActive(value) {
      active = value;
      down.clear();
      pressed.clear();
    },
    read() {
      const intent = {
        move: (held('KeyD', 'ArrowRight') ? 1 : 0) - (held('KeyA', 'ArrowLeft') ? 1 : 0),
        run: held('ShiftLeft', 'ShiftRight'),
        crouch: held('KeyS', 'ArrowDown'),
        up: held(...JUMP_KEYS),
        jump: JUMP_KEYS.some(c => pressed.has(c)),
        // J is for planes and cars; X punches, and works doors and shop goods.
        hijack: held('KeyJ'),          // held down
        vehicle: pressed.has('KeyJ'),  // fresh press: get in or out
        use: pressed.has('KeyX'),
        useHeld: held('KeyX'),         // unlocking a door
        turn: pressed.has('KeyF'),
        // Flying: Shift / Space throttle, left / right arrow the nose.
        throttle: (held('ShiftLeft', 'ShiftRight') ? 1 : 0) - (held('Space') ? 1 : 0),   // planes: Shift / Space = more / less throttle
        pitch: (held('ArrowLeft') ? 1 : 0) - (held('ArrowRight') ? 1 : 0),   // planes: left / right arrow = nose up / down
        gear: pressed.has('KeyG'),
        talk: pressed.has('KeyE'),
        skip: pressed.has('Enter'),   // tutorial: on to the next step
        punch: pressed.has('KeyX') || pressed.has('Click'),
        kick: pressed.has('KeyK') || pressed.has('KeyY'),
      };
      pressed.clear();
      return intent;
    },
  };
})();
