// Title screen, map choice and multiplayer placeholder.
// Calls back into main.js when the game should start or stop.
const Menu = (() => {
  const SAVE_KEY = 'kravix.game';
  const $ = id => document.getElementById(id);
  let paused = false;

  // The three maps. Each one is the same every time you play it.
  const MAPS = [
    {
      id: 'stickland', name: 'Stickland',
      blurb: 'Green and sunny, with a bit of everything: a city, suburbs, farms, forest, desert, an airport and a prison. Rolling hills.',
      settings: { area: 'mixed', size: 'large', terrain: 'hills', theme: 'day', density: 'medium', seed: 1 },
    },
    {
      id: 'frostbite', name: 'Frostbite',
      blurb: 'A snowy mountain resort: cabins, a ski lodge, ski lifts and frozen forest. It is icy, so everything slides, and it is quiet.',
      settings: { area: 'frostbite', size: 'large', terrain: 'mountains', theme: 'frost', density: 'medium', seed: 2 },
    },
    {
      id: 'harbor', name: 'Port Stick',
      blurb: 'A busy industrial harbor: skyscrapers, shipping containers, cranes, factories and ships on the water. Packed with traffic.',
      settings: { area: 'harbor', size: 'medium', terrain: 'flat', theme: 'haze', density: 'high', seed: 3 },
    },
  ];

  // Saving can fail (private browsing, blocked storage); the game works anyway.
  function load() {
    const fallback = { map: MAPS[0].id, npcs: true, police: true, difficulty: 'easy' };
    try {
      const saved = JSON.parse(localStorage.getItem(SAVE_KEY));
      return {
        map: MAPS.some(m => m.id === saved?.map) ? saved.map : fallback.map,
        npcs: saved?.npcs !== false,
        police: saved?.police !== false,
        difficulty: ['veryeasy', 'easy', 'medium', 'hard', 'impossible'].includes(saved?.difficulty) ? saved.difficulty : fallback.difficulty,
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

  function init({ onMapChange, onPlay, onTutorial, onQuit }) {
    let state = load();
    let playing = false;
    let inTutorial = false;

    function apply(changes) {
      state = { ...state, ...changes };
      save(state);
      const map = MAPS.find(m => m.id === state.map);
      World.configure(map.settings);
      Rules.npcs = state.npcs;
      Rules.police = state.police;
      Rules.difficulty = state.difficulty;
      $('difficulty').hidden = !state.police;
      for (const button of document.querySelectorAll('[data-difficulty]')) {
        button.setAttribute('aria-pressed', button.dataset.difficulty === state.difficulty);
      }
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
    for (const button of document.querySelectorAll('[data-difficulty]')) {
      button.onclick = () => apply({ difficulty: button.dataset.difficulty });
    }

    function setPaused(value) {
      paused = value;
      $('pause').hidden = !value;
      Input.setActive(!value);
    }
    $('resume').onclick = () => setPaused(false);
    $('pause-quit').onclick = () => toMainMenu();

    function toMainMenu() {
      playing = false;
      paused = false;
      $('pause').hidden = true;
      show('main-menu');
      if (inTutorial) { inTutorial = false; apply({}); }   // back to your chosen map
      onQuit();
    }

    $('singleplayer').onclick = () => show('map-editor');
    // The tutorial has its own small map, and doesn't change your saved choice.
    $('tutorial').onclick = () => {
      inTutorial = true;
      Rules.npcs = true;
      Rules.police = false;
      World.configure({ area: 'mixed', size: 'small', terrain: 'flat', theme: 'day', density: 'low', seed: 1 });
      playing = true;
      paused = false;
      document.activeElement.blur();
      show(null);
      onTutorial();
    };
    $('multiplayer').onclick = () => show('multiplayer-menu');
    $('play').onclick = () => {
      playing = true;
      paused = false;
      document.activeElement.blur();   // so Space jumps instead of pressing a button
      show(null);
      onPlay();
    };
    for (const button of document.querySelectorAll('.back')) button.onclick = () => show('main-menu');
    $('quit').onclick = () => {
      $('quit').blur();   // so Space doesn't press it again
      setPaused(!paused);
    };

    addEventListener('keydown', e => {
      if (e.code !== 'Escape') return;
      if (playing) setPaused(!paused);
      else show('main-menu');
    });

    apply({});
    show('main-menu');
  }

  return { init, MAPS, get paused() { return paused; } };
})();
