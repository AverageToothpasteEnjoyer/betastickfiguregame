// Title screen, map choice and multiplayer lobbies.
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
      blurb: 'A snowy mountain resort: cabins, a ski lodge and frozen forest. It is icy, so everything slides, and it is quiet.',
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
    const fallback = { map: MAPS[0].id, npcs: true, police: true, god: false, difficulty: 'easy' };
    try {
      const saved = JSON.parse(localStorage.getItem(SAVE_KEY));
      return {
        map: MAPS.some(m => m.id === saved?.map) ? saved.map : fallback.map,
        npcs: saved?.npcs !== false,
        police: saved?.police !== false,
        god: saved?.god === true,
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

  // On the title screen, Enter starts a game and up and down move between the big buttons.
  document.addEventListener('keydown', e => {
    const menu = $('main-menu');
    if (menu.hidden) return;
    if (e.key === 'Enter' && (!document.activeElement || document.activeElement === document.body)) { $('singleplayer').click(); return; }
    if (e.key !== 'ArrowDown' && e.key !== 'ArrowUp') return;
    const buttons = [...menu.querySelectorAll('button.big')];
    const at = buttons.indexOf(document.activeElement);
    buttons[(at + (e.key === 'ArrowDown' ? 1 : buttons.length - 1)) % buttons.length].focus();
    e.preventDefault();
  });

  function init({ onMapChange, onPlay, onQuit }) {
    let state = load();
    let playing = false;
    let online = false;   // playing in a lobby, on its map and rules

    function apply(changes) {
      state = { ...state, ...changes };
      save(state);
      const map = MAPS.find(m => m.id === state.map);
      World.configure(map.settings);
      Rules.npcs = state.npcs;
      Rules.police = state.police;
      Rules.god = state.god;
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
      $('toggle-god').textContent = `God mode: ${state.god ? 'On' : 'Off'}`;
      $('toggle-god').setAttribute('aria-pressed', state.god);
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
    $('toggle-god').onclick = () => apply({ god: !state.god });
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
      const wasOnline = online;
      online = false;
      Net.leave();
      playing = false;
      paused = false;
      $('pause').hidden = true;
      $('pause-title').textContent = 'Paused';
      show('main-menu');
      onQuit();
      if (wasOnline) apply({});   // back to your own map and settings
    }

    function start() {
      playing = true;
      paused = false;
      document.activeElement.blur();   // so Space jumps instead of pressing a button
      show(null);
      onPlay();
    }

    // ---- how many people are playing, shown on the title screen and the multiplayer screen

    // Under each counter: a button that lists who they are.
    const whoLists = [];
    for (const pill of document.querySelectorAll('.online')) {
      const button = document.createElement('button');
      button.type = 'button';
      button.className = 'who';
      button.textContent = "Who's online";
      button.setAttribute('aria-expanded', 'false');
      const list = document.createElement('ul');
      list.className = 'who-list';
      list.hidden = true;
      pill.after(button, list);
      pill.who = { button, list };
      whoLists.push(pill.who);
      button.addEventListener('click', () => {
        list.hidden = !list.hidden;
        button.setAttribute('aria-expanded', String(!list.hidden));
        if (!list.hidden) showWho();
      });
    }

    async function showWho() {
      const open = whoLists.filter(w => !w.list.hidden);
      if (!open.length) return;
      const people = await Net.whoIsOnline();
      for (const { list } of open) {
        list.replaceChildren();
        if (people === null) { list.append(Object.assign(document.createElement('li'), { textContent: 'Cannot reach the server', className: 'none' })); continue; }
        if (!people.length) { list.append(Object.assign(document.createElement('li'), { textContent: 'No one is playing right now', className: 'none' })); continue; }
        for (const p of people) {
          const item = document.createElement('li');
          const name = document.createElement('b');
          name.textContent = String(p.name).slice(0, 20);   // text, never markup
          const where = document.createElement('small');
          where.textContent = (p.host ? 'hosting ' : 'in ') + String(p.lobby || 'a game').slice(0, 40);
          item.append(name, where);
          list.append(item);
        }
      }
    }

    async function showOnline() {
      if ($('main-menu').hidden && $('multiplayer-menu').hidden) return;   // nobody is looking
      const count = await Net.online();
      for (const pill of document.querySelectorAll('.online')) {
        pill.hidden = count === null && !pill.dataset.seen;
        pill.classList.toggle('off', count === null);
        pill.textContent = count === null ? 'Server waking up…' : count === 0 ? 'No one playing yet' : `${count} playing now`;
        if (count !== null) pill.dataset.seen = '1';
        if (pill.who) pill.who.button.hidden = pill.hidden || count === null;
        if (pill.who && pill.who.button.hidden) pill.who.list.hidden = true;
      }
      showWho();
    }
    setInterval(showOnline, 15000);
    showOnline();

    // ---- multiplayer

    let busy = false;
    // `bad` marks a problem, which is shown in red.
    const status = (text, bad = false) => {
      // The message goes on whichever screen you are looking at.
      const line = $('friends-menu').hidden ? $('mp-status') : $('friend-status');
      line.textContent = text;
      line.classList.toggle('bad', bad && Boolean(text));
    };

    // One server request at a time, with any problem shown under the form.
    async function attempt(message, work) {
      if (busy) return;
      busy = true;
      status(message);
      try {
        await work();
      } catch (error) {
        if (error.message !== 'Cancelled') status(error.message, true);
        showAccount();
        if (!Net.username && !$('friends-menu').hidden) show('multiplayer-menu');   // the login ran out
      }
      busy = false;
    }

    function showAccount() {
      $('mp-login').hidden = Boolean(Net.username);
      $('mp-lobbies').hidden = !Net.username;
      $('mp-name').textContent = Net.username ?? '';
    }

    async function refresh() {
      const lobbies = await Net.lobbies();
      $('mp-list').replaceChildren(...lobbies.map(lobby => {
        const button = document.createElement('button');
        const map = MAPS.find(m => m.id === lobby.map);
        // textContent: lobby names are written by other people.
        for (const text of [lobby.name, `${map?.name ?? lobby.map} · ${lobby.players}/${lobby.max}`]) {
          button.append(Object.assign(document.createElement('span'), { textContent: text }));
        }
        button.append(Chat.bars(lobby.estimate, ' (estimate)'));
        button.disabled = !map || lobby.players >= lobby.max;
        button.onclick = () => attempt('Joining…', async () => enter(await Net.join(lobby.id)));
        return button;
      }));
      status(lobbies.length ? '' : 'No open lobbies yet. Host one!');
      refreshFriends(false);   // for the number on the Friends button
    }

    // ---- friends

    function friendRow(text, ...buttons) {
      const row = document.createElement('div');
      row.className = 'friend';
      row.append(Object.assign(document.createElement('span'), { textContent: text }), ...buttons);
      return row;
    }
    function friendButton(label, work, { primary = false, disabled = false } = {}) {
      const button = Object.assign(document.createElement('button'), { textContent: label, disabled });
      button.className = 'small' + (primary ? ' primary' : '');
      button.onclick = work;
      return button;
    }
    // A list fetched before you pressed a button must not overwrite what the button just did.
    let friendGen = 0;
    const friendDo = (action, name) => attempt('Working…', async () => { const data = await Net.friendAct(action, name); friendGen++; renderFriends(data); status(''); });

    function renderFriends(data) {
      const waiting = data.incoming.length;
      $('friend-badge').hidden = !waiting;
      $('friend-badge').textContent = waiting;
      if ($('friends-menu').hidden) return;
      $('friend-requests').hidden = !waiting;
      $('friend-requests').querySelector('.friends').replaceChildren(...data.incoming.map(name => friendRow(name,
        friendButton('Accept', () => friendDo('accept', name), { primary: true }), friendButton('Decline', () => friendDo('decline', name)))));
      $('friend-list').replaceChildren(...(data.friends.length ? data.friends.map(friend => {
        const lobby = friend.lobby, map = MAPS.find(m => m.id === lobby?.map);
        const where = lobby ? `In a game: ${lobby.name} (${lobby.players}/${lobby.max})` : 'Not in a game';
        const row = friendRow(friend.name,
          ...(lobby ? [friendButton('Join', () => attempt('Joining…', async () => enter(await Net.join(lobby.id))), { primary: true, disabled: !map || lobby.players >= lobby.max })] : []),
          friendButton('Remove', () => friendDo('remove', friend.name)));
        const line = Object.assign(document.createElement('small'), { textContent: where });
        row.firstChild.append(line);
        row.classList.toggle('playing', Boolean(lobby));
        return row;
      }) : [Object.assign(document.createElement('p'), { className: 'hint', textContent: 'No friends yet. Add one by their username above.' })]));
      $('friend-sent').hidden = !data.outgoing.length;
      $('friend-sent').querySelector('.friends').replaceChildren(...data.outgoing.map(name => friendRow(name, friendButton('Cancel', () => friendDo('remove', name)))));
    }

    // `show`: also put the numbers on screen (otherwise only the badge on the Friends button).
    async function refreshFriends(show = true) {
      if (!Net.username) return;
      try {
        const gen = ++friendGen;
        const data = await Net.friends();
        if (gen === friendGen) renderFriends(data);
      } catch (error) {
        if (show) status(error.message, true);
        showAccount();
      }
    }
    setInterval(() => { if (!$('friends-menu').hidden && !busy) refreshFriends(); }, 10000);
    $('mp-friends').onclick = () => { show('friends-menu'); status(''); refreshFriends(); };
    $('friends-back').onclick = () => { show('multiplayer-menu'); status(''); showAccount(); if (Net.username) attempt('Loading…', refresh); };
    $('friend-add').onsubmit = e => {
      e.preventDefault();
      const name = $('friend-name').value.trim();
      attempt('Sending…', async () => {
        const before = await Net.friendAct('add', name);
        friendGen++;
        $('friend-name').value = '';
        renderFriends(before);
        const nowFriends = before.friends.some(f => f.name.toLowerCase() === name.toLowerCase());
        status(nowFriends ? `You and ${name} are friends now!` : `Asked ${name}. They need to say yes.`);
      });
    };

    // Everyone in a lobby plays its map with its rules; your saved choices are left alone.
    function enter(lobby) {
      online = true;
      World.configure(MAPS.find(m => m.id === lobby.map).settings);
      Object.assign(Rules, lobby.rules);
      status('');
      $('pause-title').textContent = 'Menu (the game keeps running)';
      start();
    }

    for (const map of MAPS) $('mp-map').add(new Option(map.name, map.id));

    // Logging in and making an account are two tabs, so it is clear which one you are doing.
    let isNew = false;
    function setMode(makeNew) {
      isNew = makeNew;
      $('mp-tab-login').setAttribute('aria-selected', !isNew);
      $('mp-tab-register').setAttribute('aria-selected', isNew);
      $('mp-pass2-row').hidden = $('mp-hint').hidden = !isNew;
      $('mp-pass2').required = isNew;
      $('mp-pass').autocomplete = isNew ? 'new-password' : 'current-password';
      $('mp-lead').textContent = isNew ? 'Make an account. It is free, and takes a few seconds.' : 'Welcome back! Log in to see the open games.';
      $('mp-submit').textContent = isNew ? 'Create my account' : 'Log in';
      status('');
    }
    $('mp-tab-login').onclick = () => setMode(false);
    $('mp-tab-register').onclick = () => setMode(true);
    $('mp-show').onchange = () => {
      for (const id of ['mp-pass', 'mp-pass2']) $(id).type = $('mp-show').checked ? 'text' : 'password';
    };
    // Remember (on this device) that you have an account: the login tab opens with your name filled in.
    // Only the name is kept, never the password.
    const known = () => { try { return localStorage.getItem('kravix.account') || ''; } catch { return ''; } };
    function openForm() {
      const name = known();
      setMode(!name);
      if (name && !$('mp-user').value) $('mp-user').value = name;
    }
    openForm();

    $('mp-form').onsubmit = e => {
      e.preventDefault();
      const name = $('mp-user').value.trim(), password = $('mp-pass').value;
      if (isNew) {
        // Checked here first, with plain words, before bothering the server.
        if (!/^\w{3,20}$/.test(name)) return status('Usernames are 3 to 20 letters, numbers or _ (no spaces).', true);
        if (password.length < 8) return status('Passwords need at least 8 characters.', true);
        if (password !== $('mp-pass2').value) return status('The two passwords are not the same.', true);
      }
      attempt(isNew ? 'Creating your account…' : 'Logging in…', async () => {
        try {
          await (isNew ? Net.register : Net.login)(name, password);
        } catch (error) {
          if (isNew && error.message === 'That username is taken') throw new Error('That username is taken. Try another one.');
          if (!isNew && error.message === 'Wrong username or password') throw new Error('Wrong username or password. New here? Pick "I\'m new" above.');
          throw error;
        }
        $('mp-pass').value = $('mp-pass2').value = '';
        try { localStorage.setItem('kravix.account', Net.username || name); } catch { /* not saved */ }
        showAccount();
        await refresh();
      });
    };
    $('mp-create').onsubmit = e => {
      e.preventDefault();
      attempt('Creating the lobby…', async () => {
        const rules = { npcs: state.npcs, police: state.police, difficulty: state.difficulty };
        enter(await Net.host($('mp-title').value, $('mp-map').value, rules));
      });
    };
    $('mp-refresh').onclick = () => attempt('Loading…', refresh);
    $('mp-logout').onclick = () => { Net.logout(); status(''); showAccount(); };
    Net.onClosed = reason => {
      toMainMenu();
      show('multiplayer-menu');
      status(reason, true);
    };

    // Leaving the multiplayer screen gives up on a join that is still connecting.
    function back() {
      Net.leave();
      show('main-menu');
    }

    $('singleplayer').onclick = () => show('map-editor');
    $('multiplayer').onclick = () => {
      show('multiplayer-menu');
      showOnline();
      showAccount();
      status('');
      if (!Net.username) openForm();
      if (Net.username) attempt('Loading…', refresh);
    };
    $('play').onclick = start;
    for (const button of document.querySelectorAll('.back')) button.onclick = back;
    document.querySelectorAll('.back').forEach(button => button.addEventListener('click', showOnline));
    $('quit').onclick = () => {
      $('quit').blur();   // so Space doesn't press it again
      setPaused(!paused);
    };

    addEventListener('keydown', e => {
      if (e.code !== 'Escape') return;
      if (playing) setPaused(!paused);
      else if (!$('friends-menu').hidden) $('friends-back').click();
      else back();
    });

    apply({});
    show('main-menu');
  }

  return { init, MAPS, get paused() { return paused; } };
})();
