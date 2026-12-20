// Multiplayer connections. The server (see kravix-server) handles accounts, the lobby
// list and introductions; game data then goes over WebRTC, with the host in the middle:
// every guest talks only to the host, and the host passes each player on to the others.
const Net = (() => {
  const TOKEN_KEY = 'kravix.login';
  const JOIN_TIMEOUT = 15000;
  const HANDOVER_TIMEOUT = 40000;   // the server can take this long to notice a host has vanished

  let account = null;      // { token, username }
  try { account = JSON.parse(sessionStorage.getItem(TOKEN_KEY)); } catch { /* log in again */ }

  let session = null;      // the lobby you are in, or are joining
  let onClosed = () => {};
  let onChat = () => {};
  let myId = 0;            // your number in the lobby: the host is 0
  const players = new Map();   // id -> { name, state, at, velocity }: everyone but you

  function remember(value) {
    account = value;
    try {
      if (value) sessionStorage.setItem(TOKEN_KEY, JSON.stringify(value));
      else sessionStorage.removeItem(TOKEN_KEY);
    } catch { /* not remembered */ }
  }

  // Round trip to the server, for the connection estimate in the lobby list.
  async function serverPing() {
    const start = performance.now();
    await request('/');
    return performance.now() - start;
  }

  async function request(path, body) {
    let response;
    try {
      response = await fetch(CONFIG.server + path, body
        ? { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(body) }
        : undefined);
    } catch {
      throw new Error('Cannot reach the server. It may still be waking up: try again.');
    }
    const data = await response.json().catch(() => ({}));
    if (!response.ok) throw new Error(data.error || 'The server said no (' + response.status + ')');
    return data;
  }

  const signIn = path => async (username, password) => remember(await request(path, { username, password }));
  async function lobbies() {
    const list = (await request('/api/lobbies')).lobbies;
    const mine = list.length ? await serverPing() : 0;
    // Before joining, the best guess is your trip to the server plus the host's.
    return list.map(l => ({ ...l, estimate: Number.isFinite(l.ping) ? l.ping + mine : null }));
  }

  // ---- chat and ping, over the reliable channel

  const clip = text => String(text).replace(/\s+/g, ' ').trim().slice(0, 120);

  function show(id, name, text) {
    const p = players.get(id);
    if (p) p.said = { text, at: performance.now() };
    onChat(name, text);
  }

  // Host: pass a line on to everyone.
  function broadcast(id, name, text) {
    for (const guest of session.guests.values()) post(guest.control, { chat: { id, name, text } });
    show(id, name, text);
  }

  function say(text) {
    text = clip(text);
    if (!text || !session?.playing) return;
    if (session.isHost) broadcast(0, account.username, text);
    else post(session.control, { chat: text });
  }

  function ping() {
    const s = session;
    if (!s?.playing) return;
    const message = { ping: performance.now() };
    if (s.isHost) for (const guest of s.guests.values()) post(guest.control, message);
    else post(s.control, message);
  }
  setInterval(ping, 2000);

  const connections = () => {
    if (!session?.playing) return [];
    if (!session.isHost) return [{ name: 'You to the host', ms: session.ms ?? null }];
    return [...session.guests.values()].map(g => ({ name: g.name, ms: g.ms ?? null }));
  };

  function logout() {
    if (account) {
      fetch(CONFIG.server + '/api/logout', { method: 'POST', headers: { Authorization: account.token } }).catch(() => {});
    }
    leave();
    remember(null);
  }

  // ---------------------------------------------------------------- players

  // `state` has already been checked by Others.clean.
  function hear(id, name, state) {
    const before = players.get(id);
    const now = performance.now();
    let velocity = { x: 0, y: 0 };
    if (before && before.state) {
      const dt = (now - before.at) / 1000;
      if (dt > 0.01 && dt < 0.5) velocity = { x: World.dx(before.state.x, state.x) / dt, y: (state.y - before.state.y) / dt };
      else velocity = before.velocity;
    }
    players.set(id, { ...before, name, state, at: now, velocity });
  }

  function read(data, limit = 4000) {
    if (typeof data !== 'string' || data.length > limit) return null;
    try { return JSON.parse(data); } catch { return null; }
  }

  function post(channel, message) {
    // Skip a send rather than let a slow connection build up a backlog.
    if (channel && channel.readyState === 'open' && channel.bufferedAmount < 64000) channel.send(JSON.stringify(message));
  }

  // ---------------------------------------------------------------- connections

  // Each connection carries two channels: "state" drops old positions rather than
  // resending them, "control" is reliable.
  function connect(s, signal) {
    const pc = new RTCPeerConnection({ iceServers: CONFIG.iceServers });
    pc.onicecandidate = e => { if (e.candidate) signal({ candidate: e.candidate }); };
    return pc;
  }

  // Signals are applied one at a time, in the order they arrive.
  function applier(pc, reply) {
    let chain = Promise.resolve();
    return data => {
      chain = chain.then(async () => {
        if (data.description) {
          await pc.setRemoteDescription(data.description);
          if (data.description.type === 'offer') {
            await pc.setLocalDescription(await pc.createAnswer());
            reply({ description: pc.localDescription });
          }
        } else if (data.candidate) {
          await pc.addIceCandidate(data.candidate);
        }
      }).catch(error => console.warn('Connection setup:', error));
    };
  }

  // ---- host

  function addGuest(s, id, name) {
    const signal = data => s.socket.send(JSON.stringify({ type: 'signal', to: id, data }));
    const pc = connect(s, signal);
    const guest = { id, name, pc, state: null, control: null };
    guest.apply = applier(pc, signal);
    s.guests.set(id, guest);
    pc.ondatachannel = ({ channel }) => {
      if (channel.label === 'state') {
        guest.state = channel;
        // Relayed as it arrives, so it keeps working while the host's tab is in the background.
        channel.onmessage = e => {
          const state = Others.clean(read(e.data));
          if (!state || s !== session) return;
          hear(id, name, state);
          for (const other of s.guests.values()) if (other !== guest) post(other.state, { id, name, state });
        };
      } else if (channel.label === 'control') {
        guest.control = channel;
        channel.onmessage = e => {
          const message = read(e.data);
          if (!message || s !== session) return;
          if (Number.isFinite(message.ping)) { post(channel, { pong: message.ping }); return; }
          if (Number.isFinite(message.pong)) { guest.ms = performance.now() - message.pong; return; }
          if (typeof message.chat === 'string') {
            const now = performance.now();
            const text = clip(message.chat);
            if (text && now - (guest.spoke || 0) > 500) { guest.spoke = now; broadcast(id, name, text); }
            return;
          }
          const p = players.get(id);
          if (p) NPCs.fromGuest(Others.proxy(id, p), message);
        };
        channel.onopen = () => {
          // Tell the newcomer where everyone already is.
          if (s.mine) post(channel, { id: 0, name: account.username, state: s.mine });
          for (const [other, p] of players) if (other !== id) post(channel, { id: other, name: p.name, state: p.state });
        };
        channel.onclose = () => dropGuest(s, id);
      }
    };
    pc.onconnectionstatechange = () => { if (['failed', 'closed'].includes(pc.connectionState)) dropGuest(s, id); };
  }

  function dropGuest(s, id) {
    const guest = s.guests.get(id);
    if (!guest) return;
    s.guests.delete(id);
    guest.pc.close();
    if (s !== session) return;
    players.delete(id);
    for (const other of s.guests.values()) post(other.control, { gone: id });
  }

  // ---- guest

  function joinHost(s, hostName) {
    const signal = data => s.socket.send(JSON.stringify({ type: 'signal', data }));
    const pc = s.pc = connect(s, signal);
    s.apply = applier(pc, signal);
    s.state = pc.createDataChannel('state', { ordered: false, maxRetransmits: 0 });
    s.control = pc.createDataChannel('control');
    const receive = e => {
      const message = read(e.data, 64000);
      if (!message || s !== session) return;
      if (Number.isFinite(message.ping)) { post(s.control, { pong: message.ping }); return; }
      if (Number.isFinite(message.pong)) { s.ms = performance.now() - message.pong; return; }
      if (message.chat) { show(message.chat.id, clip(message.chat.name), clip(message.chat.text)); return; }
      if ('people' in message) {
        NPCs.sync(message.people);
        NPCs.syncDarts(message.darts);
        Cars.sync(message.cars);
        Police.sync(message.helicopters);
        Planes.sync(message.planes);
        return;
      }
      if ('event' in message) {
        NPCs.fromHost(message.event || {});
        Cars.fromHost(message.event || {});
        Planes.fromHost(message.event || {});
        return;
      }
      if ('gone' in message) { players.delete(message.gone); return; }
      const state = Others.clean(message.state);
      if (state && Number.isInteger(message.id)) hear(message.id, String(message.name).slice(0, 20), state);
    };
    s.state.onmessage = receive;
    s.control.onmessage = receive;
    s.control.onopen = () => s.ready();
    s.control.onclose = () => hostLost(s, `${hostName} left, so the game is over.`);
    pc.onconnectionstatechange = () => { if (pc.connectionState === 'failed') hostLost(s, 'Lost the connection to the host.'); };
    pc.createOffer()
      .then(offer => pc.setLocalDescription(offer))
      .then(() => signal({ description: pc.localDescription }))
      .catch(() => end(s, 'Could not start the connection.'));
  }

  // ---- when the host goes

  // Give the server a while to name a new host before giving up.
  function hostLost(s, reason) {
    if (s !== session) return;
    if (!s.playing || s.socket.readyState !== 1) { end(s, reason); return; }
    clearTimeout(s.waiting);
    s.waiting = setTimeout(() => end(s, reason), HANDOVER_TIMEOUT);
  }

  // Let go of the old host without that counting as losing it.
  function dropHost(s) {
    clearTimeout(s.waiting);
    if (s.control) s.control.onclose = s.control.onmessage = null;
    if (s.state) s.state.onmessage = null;
    if (s.pc) { s.pc.onconnectionstatechange = null; s.pc.close(); }
    s.pc = s.apply = s.state = s.control = null;
    s.ms = undefined;
    players.clear();
  }

  // Keep the lobby list's connection estimate fresh.
  function startProbe(s) {
    const probe = () => { if (s.socket.readyState === 1) s.socket.send(JSON.stringify({ type: 'ping', t: performance.now() })); };
    probe();
    s.probe = setInterval(probe, 5000);
  }

  // The server has made you the host: run the world from what you can already see.
  function promote(s, guests) {
    const oldId = myId;
    dropHost(s);
    s.isHost = true;
    s.mine = null;
    myId = 0;
    NPCs.adopt();
    Cars.adopt(oldId);
    Planes.adopt();
    Police.adopt();
    for (const guest of guests) addGuest(s, guest.id, guest.name);
    startProbe(s);
    onChat('Game', 'You are the host now.');
  }

  // Someone else is the host: connect to them instead.
  function rehost(s, hostName) {
    dropHost(s);
    s.ready = () => { clearTimeout(s.waiting); onChat('Game', `${hostName} is the host now.`); };
    s.waiting = setTimeout(() => end(s, 'Could not connect to the new host.'), JOIN_TIMEOUT);
    joinHost(s, hostName);
  }

  // ---------------------------------------------------------------- lobbies

  // Opens the server socket and resolves once you are in the lobby.
  function open(isHost, first) {
    leave();
    return new Promise((resolve, reject) => {
      const s = session = { isHost, guests: new Map(), playing: false, mine: null };
      const timer = setTimeout(() => end(s, isHost
        ? 'The server did not answer. Try again.'
        : 'Could not connect to the host. One of your networks may block direct connections.'), JOIN_TIMEOUT);
      s.fail = reason => { clearTimeout(timer); reject(new Error(reason)); };
      const ready = lobby => {
        clearTimeout(timer);
        s.playing = true;
        if (isHost) {
          myId = 0;
          startProbe(s);
        }
        resolve(lobby);
      };

      try {
        s.socket = new WebSocket(CONFIG.server.replace(/^http/, 'ws') + '/ws');
      } catch {
        end(s, 'The server address in js/config.js is not valid.');
        return;
      }
      s.socket.onopen = () => s.socket.send(JSON.stringify({ token: account && account.token }));
      s.socket.onmessage = e => {
        if (s !== session) return;
        const m = JSON.parse(e.data);
        if (m.type === 'ready') s.socket.send(JSON.stringify(first));
        else if (m.type === 'hosting') ready(m);
        else if (m.type === 'joined') {
          myId = m.you;
          s.ready = () => ready(m);
          joinHost(s, m.host);
        }
        else if (m.type === 'pong') s.socket.send(JSON.stringify({ type: 'latency', ms: Math.round(performance.now() - m.t) }));
        else if (m.type === 'peer' && s.isHost) addGuest(s, m.id, m.name);
        else if (m.type === 'left' && s.isHost) dropGuest(s, m.id);
        // Still connecting when the host went: give up, and the next in line gets it.
        else if ((m.type === 'promote' || m.type === 'rehost') && !s.playing) end(s, 'The host left while you were joining. Try again.');
        else if (m.type === 'promote') promote(s, m.guests);
        else if (m.type === 'rehost') rehost(s, m.host);
        else if (m.type === 'signal') {
          if (!s.isHost) s.apply?.(m.data || {});
          else s.guests.get(m.from)?.apply(m.data || {});
        }
        else if (m.type === 'error') {
          if (m.message === 'Please log in again') remember(null);
          end(s, m.message);
        }
      };
      // Once you are playing, the direct connections carry on without the server.
      s.socket.onclose = () => { if (!s.playing) end(s, 'Lost the connection to the server.'); };
    });
  }

  function close(s) {
    clearInterval(s.probe);
    clearTimeout(s.waiting);
    if (s.control) s.control.onclose = null;
    if (s.socket) { s.socket.onclose = null; s.socket.close(); }
    for (const guest of s.guests.values()) guest.pc.close();
    s.guests.clear();
    s.pc?.close();
  }

  // Something ended the session that you did not ask for.
  function end(s, reason) {
    if (s !== session) return;
    session = null;
    players.clear();
    close(s);
    if (s.playing) onClosed(reason);
    else s.fail(reason);
  }

  function leave() {
    const s = session;
    if (!s) return;
    session = null;
    players.clear();
    close(s);
    if (!s.playing) s.fail('Cancelled');
  }

  // Your own position, several times a second.
  function send(state) {
    const s = session;
    if (!s || !s.playing) return;
    s.mine = state;
    if (!s.isHost) post(s.state, state);
    else for (const guest of s.guests.values()) post(guest.state, { id: 0, name: account.username, state });
  }

  // Between the host and one guest, about the shared people.
  const toHost = message => { if (session && !session.isHost) post(session.control, message); };
  const toGuest = (id, event) => post(session?.guests.get(id)?.control, { event });
  function sharePeople() {
    if (!session?.isHost) return;
    for (const guest of session.guests.values()) {
      const p = players.get(guest.id);
      if (p) {
        post(guest.state, {
          people: NPCs.snapshot(p.state.x, guest.id), darts: NPCs.dartSnapshot(),
          cars: Cars.snapshot(p.state.x, guest.id), helicopters: Police.snapshot(),
          planes: Planes.snapshot(p.state.x, guest.id),
        });
      }
    }
  }

  return {
    toHost, toGuest, sharePeople, say, connections,
    set onChat(handler) { onChat = handler; },
    get id() { return myId; },
    get isHost() { return Boolean(session?.isHost); },
    register: signIn('/api/register'),
    login: signIn('/api/login'),
    logout, lobbies, leave, send, players,
    host: (name, map, rules) => open(true, { type: 'host', name, map, rules }),
    join: id => open(false, { type: 'join', id }),
    set onClosed(handler) { onClosed = handler; },
    get username() { return account?.username ?? null; },
    get active() { return Boolean(session?.playing); },
  };
})();
