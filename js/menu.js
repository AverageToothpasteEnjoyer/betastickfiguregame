// Title screen, map choice and multiplayer placeholder.
// Calls back into main.js when the game should start or stop.
const Menu = (() => {
  const SAVE_KEY = 'stickstuff.game';
  const $ = id => document.getElementById(id);

  // The three maps. Each one is the same every time you play it.
  const MAPS = [
    {
      id: 'stickland', name: 'Stickland',
      blurb: 'The whole world: a city, suburbs, farms, forest, desert, an airport and a prison. Rolling hills, daytime.',
      settings: { area: 'mixed', size: 'large', terrain: 'hills', theme: 'day', density: 'medium', seed: 1 },
    },
    {
      id: 'peaks', name: 'Midnight Peaks',
      blurb: 'Steep mountains and long empty roads, at night. Everything is here, but spread out and quiet.',
      settings: { area: 'mixed', size: 'medium', terrain: 'mountains', theme: 'night', density: 'low', seed: 7 },
    },
    {
      id: 'strip', name: 'Sunset Strip',
      blurb: 'One huge, packed city at sunset: lots of traffic, tall buildings and police. No airport.',
      settings: { area: 'city', size: 'large', terrain: 'flat', theme: 'sunset', density: 'high', seed: 3 },
    },
  ];

  // Saving can fail (private browsing, blocked storage); the game works anyway.
  function load() {
    const fallback = { map: MAPS[0].id, npcs: true, police: true };
    try {
      const saved = JSON.parse(localStorage.getItem(SAVE_KEY));
      return {
        map: MAPS.some(m => m.id === saved?.map) ? saved.map : fallback.map,
        npcs: saved?.npcs !== false,
        police: saved?.police !== false,
      };
    } catch { return fallback; }
  }
  function save(state) {
    try { localStorage.setItem(SAVE_KEY, JSON.stringify(state)); } catch { /* not saved */ }
  }

  function show(name) {
    for (const screen of document.querySelectorAll('.screen')) screen.hidden = screen.id !== name;
    $('hud').hidden = name !== null;
  }

  function init({ onMapChange, onPlay, onQuit }) {
    let state = load();
    let playing = false;

    function apply(changes) {
      state = { ...state, ...changes };
      save(state);
      const map = MAPS.find(m => m.id === state.map);
      World.configure(map.settings);
      Rules.npcs = state.npcs;
      Rules.police = state.police;
      for (const card of document.querySelectorAll('[data-map]')) {
        card.setAttribute('aria-pressed', card.dataset.map === state.map);
      }
      $('toggle-npcs').textContent = `People: ${state.npcs ? 'On' : 'Off'}`;
      $('toggle-npcs').setAttribute('aria-pressed', state.npcs);
      $('toggle-police').textContent = `Police: ${state.police ? 'On' : 'Off'}`;
      $('toggle-police').setAttribute('aria-pressed', state.police);
      onMapChange();
    }

    // One card per map, with a picture of the whole map on it.
    for (const map of MAPS) {
      const card = document.createElement('button');
      card.className = 'map-card';
      card.dataset.map = map.id;
      card.innerHTML = `<canvas width="460" height="130"></canvas><b>${map.name}</b><span>${map.blurb}</span>`;
      card.onclick = () => apply({ map: map.id });
      $('maps').append(card);
      World.configure(map.settings);
      World.drawPreview(card.querySelector('canvas'));
    }
    $('toggle-npcs').onclick = () => apply({ npcs: !state.npcs });
    $('toggle-police').onclick = () => apply({ police: !state.police });

    function toMainMenu() {
      playing = false;
      show('main-menu');
      onQuit();
    }

    $('singleplayer').onclick = () => show('map-editor');
    $('multiplayer').onclick = () => show('multiplayer-menu');
    $('play').onclick = () => {
      playing = true;
      document.activeElement.blur();   // so Space jumps instead of pressing a button
      show(null);
      onPlay();
    };
    for (const button of document.querySelectorAll('.back')) button.onclick = () => show('main-menu');
    $('quit').onclick = toMainMenu;

    addEventListener('keydown', e => {
      if (e.code !== 'Escape') return;
      if (playing) toMainMenu();
      else show('main-menu');
    });

    apply({});
    show('main-menu');
  }

  return { init, MAPS };
})();
