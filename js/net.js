// Multiplayer connections. The server (see kravix-server) handles accounts, the lobby
// list and introductions; game data then goes over WebRTC, with the host in the middle:
// every guest talks only to the host, and the host passes each player on to the others.
const Net = (() => {
  const TOKEN_KEY = 'kravix.login';
  const JOIN_TIMEOUT = 15000;
  const HANDOVER_TIMEOUT = 40000;   // the server can take this long to notice a host has vanished
  const DIRECT_TIMEOUT = 7000;      // no direct connection by now: use the server's relay
  const WS_TIMEOUT = 4000;          // no word from the websocket by now: use plain HTTP requests
  const SEND_BATCH = 100;           // over HTTP, game frames wait this long so they share a request
  const RELAY_STATE_GAP = 80;       // relayed positions go at most ~10 times a second...
  const RELAY_PEOPLE_GAP = 150;     // ...and the shared world ~5 times a second, to save the server's data

  let account = null;      // { token, username }
  try { account = JSON.parse(sessionStorage.getItem(TOKEN_KEY)); } catch { /* log in again */ }

  let session = null;      // the lobby you are in, or are joining
  let onClosed = () => {};
  let onChat = () => {};
  let onNotice = () => {};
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

  // How many people are playing right now, or null if the server cannot be reached.
  async function online() {
    const stop = new AbortController();
    const timer = setTimeout(() => stop.abort(), 8000);
    try {
      const data = await (await fetch(CONFIG.server + '/', { signal: stop.signal })).json();
      return Number.isInteger(data.players) ? data.players : null;   // an older server does not say
    } catch {
      return null;
    } finally {
      clearTimeout(timer);
    }
  }

  // The usernames of everyone playing right now (and their lobby), or null if the server cannot be reached.
  async function whoIsOnline() {
    const stop = new AbortController();
    const timer = setTimeout(() => stop.abort(), 8000);
    try {
      const data = await (await fetch(CONFIG.server + '/api/online', { signal: stop.signal })).json();
      return Array.isArray(data.players) ? data.players.filter(p => p && typeof p.name === 'string') : null;
    } catch {
      return null;
    } finally {
      clearTimeout(timer);
    }
  }

  async function request(path, body) {
    let response;
    try {
      const headers = account ? { Authorization: account.token } : {};
      response = await fetch(CONFIG.server + path, body
        ? { method: 'POST', headers: { ...headers, 'Content-Type': 'application/json' }, body: JSON.stringify(body) }
        : { headers });
    } catch {
      throw new Error('Cannot reach the server. It may still be waking up: try again.');
    }
    const data = await response.json().catch(() => ({}));
    if (!response.ok) {
      if (response.status === 401 && path === '/api/friends') remember(null);   // the login has run out
      throw new Error(data.error || 'The server said no (' + response.status + ')');
    }
    return data;
  }

  // Friends live on the server with your account.
  const friends = () => request('/api/friends');
  const friendAct = (action, name) => request('/api/friends', { action, name });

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

  // ---- the news, the same for everybody: the host publishes it
  let onNews = () => {}, newsSource = () => [];
  const NEWS_CATS = ['crash', 'crime', 'local', 'sport', 'weird', 'weather', 'money', 'top'];
  const text = (v, n) => String(v ?? '').slice(0, n);
  function cleanNews(a) {
    if (!a || typeof a !== 'object' || !NEWS_CATS.includes(a.cat) || !Array.isArray(a.body)) return null;
    return {
      uid: text(a.uid, 24), at: Number.isFinite(a.at) ? a.at : Date.now(), cat: a.cat, head: text(a.head, 160),
      body: a.body.slice(0, 6).map(p => text(p, 360)), by: text(a.by, 30), breaking: Boolean(a.breaking), ping: Boolean(a.ping),
    };
  }
  // Host: send a story to every guest (and read it yourself). Guest: send it to the host, who does the same.
  function shareNews(art) {
    const s = session;
    if (!s?.playing) return;
    if (s.isHost) {
      for (const guest of s.guests.values()) post(guest.control, { news: art });
      onNews(art);
    } else post(s.control, { news: art });
  }

  function ping() {
    const s = session;
    if (!s?.playing) return;
    const message = { ping: performance.now() };
    if (s.isHost) for (const guest of s.guests.values()) post(guest.control, message);
    else post(s.control, message);
  }
  setInterval(ping, 2000);

  // How long a message takes to get to the host and back: yours as a guest, the average of your guests' as the host.
  // null until the first measurement comes in.
  const latency = () => {
    if (!session?.playing) return null;
    if (!session.isHost) return { ms: Number.isFinite(session.ms) ? Math.round(session.ms) : null, host: false };
    const list = [...session.guests.values()].map(g => g.ms).filter(Number.isFinite);
    return { ms: list.length ? Math.round(list.reduce((a, b) => a + b, 0) / list.length) : null, host: true, guests: session.guests.size };
  };

  const connections = () => {
    if (!session?.playing) return [];
    if (!session.isHost) return [{ name: 'You to the host' + (session.relay ? ' (relay)' : ''), ms: session.ms ?? null }];
    return [...session.guests.values()].map(g => ({ name: g.name + (g.relay ? ' (relay)' : ''), ms: g.ms ?? null }));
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

  // A stand-in for a data channel that goes through the server. Only the newest position
  // matters, so older ones are skipped: that is most of the data.
  function relayChannel(s, kind, to = '') {
    const last = new Map();
    const prefix = '~' + kind + (to === '' ? '' : to + '|');
    return {
      readyState: 'open', onmessage: null,
      get bufferedAmount() { return s.socket.bufferedAmount; },
      send(data) {
        if (s.socket.readyState !== 1) return;
        if (kind === 's') {
          const key = data.startsWith('{"people"') ? 'people' : data.startsWith('{"id"') ? data.slice(0, data.indexOf(',')) : 'own';
          const now = performance.now();
          if (now - (last.get(key) || 0) < (key === 'people' ? RELAY_PEOPLE_GAP : RELAY_STATE_GAP)) return;
          last.set(key, now);
        }
        s.socket.send(prefix + data);
      },
    };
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

  // Everyone is told when somebody joins or leaves (the one it is about is not told about themselves).
  function announce(s, kind, name, exceptId) {
    onNotice(kind, name);
    for (const [other, g] of s.guests) if (other !== exceptId && g.linked) post(g.control, { notice: { [kind]: name } });
  }

  function addGuest(s, id, name) {
    const signal = data => s.socket.send(JSON.stringify({ type: 'signal', to: id, data }));
    const pc = connect(s, signal);
    const guest = { id, name, pc, state: null, control: null, linked: false, relay: false };
    guest.apply = applier(pc, signal);
    s.guests.set(id, guest);

    // The two channels work the same whether they are direct or go through the server.
    const hookState = channel => {
      guest.state = channel;
      // Relayed as it arrives, so it keeps working while the host's tab is in the background.
      channel.onmessage = e => {
        const state = Others.clean(read(e.data));
        if (!state || s !== session) return;
        hear(id, name, state);
        for (const other of s.guests.values()) if (other !== guest) post(other.state, { id, name, state });
      };
    };
    const hookControl = channel => {
      guest.control = channel;
      channel.onmessage = e => {
        const message = read(e.data);
        if (!message || s !== session) return;
        if (Number.isFinite(message.ping)) { post(channel, { pong: message.ping }); return; }
        if (Number.isFinite(message.pong)) { guest.ms = performance.now() - message.pong; return; }
        if (message.news) {
          const now = performance.now(), art = cleanNews(message.news);
          if (art && art.uid && now - (guest.newsAt || 0) > 800) { guest.newsAt = now; shareNews(art); }
          return;
        }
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
        guest.linked = true;
        if (s === session) announce(s, 'join', clip(name), id);
        // Tell the newcomer where everyone already is.
        if (s.mine) post(channel, { id: 0, name: account.username, state: s.mine });
        // The news so far. Sent again a little later too, in case the newcomer's game was still starting up.
        for (const delay of [0, 3000, 8000]) setTimeout(() => { if (s === session && guest.linked) post(channel, { newsBacklog: newsSource().slice(0, 8) }); }, delay);
        for (const [other, p] of players) if (other !== id) post(channel, { id: other, name: p.name, state: p.state });
      };
      channel.onclose = () => dropGuest(s, id);
    };

    pc.ondatachannel = ({ channel }) => {
      if (channel.label === 'state') hookState(channel);
      else if (channel.label === 'control') hookControl(channel);
    };
    // Until the connection is up the guest may yet be about to use the relay, so wait for the server's word.
    pc.onconnectionstatechange = () => {
      if (['failed', 'closed'].includes(pc.connectionState) && guest.linked && !guest.relay) dropGuest(s, id);
    };
    // This guest's network does not allow a direct connection: talk through the server instead.
    guest.useRelay = () => {
      if (guest.relay) return;
      guest.relay = true;
      pc.onconnectionstatechange = pc.ondatachannel = null;
      pc.close();
      hookState(relayChannel(s, 's', id));
      hookControl(relayChannel(s, 'c', id));
      guest.control.onopen();
    };
  }

  function dropGuest(s, id) {
    const guest = s.guests.get(id);
    if (!guest) return;
    s.guests.delete(id);
    guest.pc.close();
    if (s !== session) return;
    players.delete(id);
    if (guest.linked) announce(s, 'left', clip(guest.name), id);
    for (const other of s.guests.values()) post(other.control, { gone: id });
  }

  // ---- guest

  function joinHost(s, hostName) {
    const signal = data => s.socket.send(JSON.stringify({ type: 'signal', data }));
    const receive = e => {
      const message = read(e.data, 64000);
      if (!message || s !== session) return;
      if (Number.isFinite(message.ping)) { post(s.control, { pong: message.ping }); return; }
      if (Number.isFinite(message.pong)) { s.ms = performance.now() - message.pong; return; }
      if (message.notice) {
        const kind = message.notice.join ? 'join' : message.notice.left ? 'left' : null;
        if (kind) onNotice(kind, clip(message.notice.join || message.notice.left));
        return;
      }
      if (message.chat) { show(message.chat.id, clip(message.chat.name), clip(message.chat.text)); return; }
      if (message.news) { const art = cleanNews(message.news); if (art && art.uid) onNews(art); return; }
      if (Array.isArray(message.newsBacklog)) { for (const a of message.newsBacklog.slice(0, 8)) { const art = cleanNews(a); if (art && art.uid) onNews(art, true); } return; }
      if ('people' in message) {
        NPCs.sync(message.people);
        NPCs.syncDarts(message.darts);
        Cars.sync(message.cars);
        Cars.syncTilt(message.tilts, message.tricks);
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
    s.receive = receive;
    s.linked = s.relay = false;
    // Everyone tries a direct connection first. Only a player whose network blocks it
    // (or whose browser has no WebRTC) goes through the server, so it carries as little as possible.
    if (typeof RTCPeerConnection === 'undefined') { useRelay(s); return; }
    const pc = s.pc = connect(s, signal);
    s.apply = applier(pc, signal);
    s.state = pc.createDataChannel('state', { ordered: false, maxRetransmits: 0 });
    s.control = pc.createDataChannel('control');
    s.state.onmessage = receive;
    s.control.onmessage = receive;
    s.control.onopen = () => { s.linked = true; clearTimeout(s.direct); s.ready(); };
    s.control.onclose = () => (s.linked ? hostLost(s, `${hostName} left, so the game is over.`) : useRelay(s));
    pc.onconnectionstatechange = () => {
      if (pc.connectionState === 'failed') { if (s.linked) hostLost(s, 'Lost the connection to the host.'); else useRelay(s); }
    };
    s.direct = setTimeout(() => useRelay(s), CONFIG.forceRelay ? 0 : s.socket.http ? DIRECT_TIMEOUT / 2 : DIRECT_TIMEOUT);
    pc.createOffer()
      .then(offer => pc.setLocalDescription(offer))
      .then(() => signal({ description: pc.localDescription }))
      .catch(() => useRelay(s));
  }

  // The direct connection did not come up: carry the game through the server.
  function useRelay(s) {
    if (s !== session || s.relay || s.linked) return;
    clearTimeout(s.direct);
    if (s.pc) {
      s.pc.onconnectionstatechange = null;
      if (s.control) s.control.onclose = s.control.onmessage = null;
      if (s.state) s.state.onmessage = null;
      s.pc.close();
    }
    s.pc = s.apply = null;
    s.relay = true;
    s.state = relayChannel(s, 's');
    s.control = relayChannel(s, 'c');
    s.state.onmessage = s.control.onmessage = s.receive;
    s.ready();
  }

  // A frame from the server that is really game data.
  function hearRelay(s, text) {
    const channel = text[1] === 's' ? 'state' : 'control';
    if (s.isHost) {
      const cut = text.indexOf('|');
      const guest = cut > 2 ? s.guests.get(Number(text.slice(2, cut))) : null;
      if (!guest) return;
      if (!guest.relay) guest.useRelay();
      guest[channel]?.onmessage?.({ data: text.slice(cut + 1) });
    } else if (s.relay) {
      s[channel]?.onmessage?.({ data: text.slice(2) });
    }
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
    clearTimeout(s.direct);
    if (s.control) s.control.onclose = s.control.onmessage = null;
    if (s.state) s.state.onmessage = null;
    if (s.pc) { s.pc.onconnectionstatechange = null; s.pc.close(); }
    s.pc = s.apply = s.state = s.control = null;
    s.relay = s.linked = false;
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

      // A websocket first. Some networks (schools) block them but allow ordinary web
      // requests, so if it does not come up, the same messages go in HTTP requests instead.
      const attach = sock => {
        s.socket = sock;
        sock.onopen = () => sock.send(JSON.stringify({ token: account && account.token }));
        sock.onmessage = onMessage;
        sock.onclose = () => {
          if (s !== session || sock !== s.socket) return;
          if (!s.heard && !sock.http) { useHttp(); return; }
          // Once you are playing, the direct connections carry on without the server.
          if (!s.playing || s.relay) end(s, 'Lost the connection to the server.');
        };
      };
      const useHttp = () => {
        if (s !== session || (s.socket && s.socket.http)) return;
        clearTimeout(s.wsTimer);
        const old = s.socket;
        if (old) { old.onopen = old.onmessage = old.onclose = old.onerror = null; try { old.close(); } catch { /* gone */ } }
        attach(httpSocket(() => s === session));
      };
      if (CONFIG.forceHttp || httpPreferred()) {
        attach(httpSocket(() => s === session));
      } else {
        try {
          attach(new WebSocket(CONFIG.server.replace(/^http/, 'ws') + '/ws'));
          s.socket.onerror = () => { if (!s.heard) useHttp(); };
          s.wsTimer = setTimeout(() => { if (!s.heard) useHttp(); }, WS_TIMEOUT);
        } catch {
          useHttp();
        }
      }
      function onMessage(e) {
        if (s !== session) return;
        if (!s.heard) {
          s.heard = true;
          clearTimeout(s.wsTimer);
          if (s.socket.http) httpPreferred(true);   // remember that this network needs it
        }
        if (e.data[0] === '~') { hearRelay(s, e.data); return; }
        const m = JSON.parse(e.data);
        if (m.type === 'ready') s.socket.send(JSON.stringify(first));
        else if (m.type === 'hosting') ready(m);
        else if (m.type === 'joined') {
          myId = m.you;
          s.ready = () => ready(m);
          joinHost(s, m.host);
        }
        else if (m.type === 'relay_full') {
          // The free allowance for relayed data has run out for now.
          if (s.relay) end(s, 'The server relay is used up for now. Try a different network, or try again later.');
          else onChat('Game', 'The server relay is used up: players who cannot connect directly will be cut off.');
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
      }
    });
  }

  // ---- the server over plain HTTP requests, for networks that block websockets

  const HTTP_KEY = 'kravix.http';
  function httpPreferred(set) {
    try {
      if (set) sessionStorage.setItem(HTTP_KEY, '1');
      return sessionStorage.getItem(HTTP_KEY) === '1';
    } catch { return false; }
  }

  // Looks like a WebSocket (send, close, readyState, onopen/onmessage/onclose). What you
  // send is queued and posted in batches, one at a time and in order. What the server has
  // for you is fetched with a long poll that waits until there is news, then asks for the
  // next frames by number, so an answer that goes missing is simply asked for again.
  // Messages do not contain line breaks, so one line is one message.
  function httpSocket(alive) {
    const base = CONFIG.server + '/api/tunnel';
    const stop = new AbortController();
    const sock = {
      http: true, readyState: 0, onopen: null, onmessage: null, onclose: null,
      get bufferedAmount() { return size; },
      send(text) {
        if (sock.readyState > 1) return;
        if (text.includes('\n')) text = text.replace(/\n/g, ' ');
        queue.push(text);
        size += text.length;
        // Setup messages go at once; game frames wait a moment so several share a request.
        schedule(text[0] === '~' ? SEND_BATCH : 15);
      },
      close() {
        if (sock.readyState > 1) return;
        sock.readyState = 3;
        clearTimeout(timer);
        stop.abort();
        if (sid) fetch(`${base}/close?s=${sid}`, { method: 'POST', keepalive: true }).catch(() => {});
      },
    };
    let sid = null, seq = 0, queue = [], size = 0, sending = false, timer = 0, due = 0;

    function die() {
      if (sock.readyState > 1) return;
      sock.readyState = 3;
      clearTimeout(timer);
      stop.abort();
      if (alive()) sock.onclose?.();
    }

    function schedule(ms) {
      if (sending || sock.readyState !== 1) return;
      const at = performance.now() + ms;
      if (timer && due <= at) return;
      clearTimeout(timer);
      due = at;
      timer = setTimeout(flush, ms);
    }

    async function flush() {
      timer = 0;
      if (sending || !queue.length || sock.readyState !== 1) return;
      // Up to about 100 KB at a time; the rest goes in the next request.
      let count = 0, bytes = 0;
      while (count < queue.length && (count === 0 || bytes + queue[count].length < 100000)) bytes += queue[count++].length + 1;
      const batch = queue.splice(0, count);
      size -= batch.reduce((n, t) => n + t.length, 0);
      const number = ++seq;
      sending = true;
      for (let attempt = 0; sock.readyState === 1; attempt++) {
        try {
          const r = await fetch(`${base}/send?s=${sid}&q=${number}`, {
            method: 'POST', headers: { 'Content-Type': 'text/plain' }, body: batch.join('\n'), signal: stop.signal,
          });
          if (r.status === 410) { die(); return; }
          if (r.ok) break;
        } catch { /* try again */ }
        if (attempt >= 3) { die(); return; }
        await new Promise(done => setTimeout(done, 300 * (attempt + 1)));
      }
      sending = false;
      if (queue.length) schedule(SEND_BATCH);
    }

    async function poll() {
      let from = 0, fails = 0;
      while (sock.readyState === 1) {
        try {
          const r = await fetch(`${base}/poll?s=${sid}&f=${from}&r=${Math.random().toString(36).slice(2, 7)}`, { cache: 'no-store', signal: stop.signal });
          if (r.status === 410) { die(); return; }
          if (!r.ok) throw new Error('poll');
          const text = await r.text();
          fails = 0;
          const cut = text.indexOf('\n');
          const next = Number(cut < 0 ? text : text.slice(0, cut));
          if (Number.isFinite(next) && next >= from) from = next;
          if (cut >= 0 && cut < text.length - 1) {
            for (const frame of text.slice(cut + 1).split('\n')) {
              if (frame && sock.readyState === 1 && alive()) sock.onmessage?.({ data: frame });
            }
          }
        } catch {
          if (sock.readyState !== 1) return;
          if (++fails > 4) { die(); return; }
          await new Promise(done => setTimeout(done, 400 * fails));
        }
      }
    }

    (async () => {
      try {
        const r = await fetch(`${base}/open`, { method: 'POST', signal: stop.signal });
        if (!r.ok) throw new Error('open');
        sid = (await r.json()).s;
      } catch { die(); return; }
      if (sock.readyState !== 0) return;
      sock.readyState = 1;
      sock.onopen?.();
      poll();
    })();
    return sock;
  }

  function close(s) {
    clearInterval(s.probe);
    clearTimeout(s.waiting);
    clearTimeout(s.direct);
    clearTimeout(s.wsTimer);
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
          cars: Cars.snapshot(p.state.x, guest.id), tilts: Cars.snapshotTilts(p.state.x, guest.id), tricks: Cars.snapshotTricks(p.state.x, guest.id), helicopters: Police.snapshot(),
          planes: Planes.snapshot(p.state.x, guest.id),
        });
      }
    }
  }

  return {
    toHost, toGuest, sharePeople, say, connections, shareNews, latency,
    set onNews(handler) { onNews = handler; },
    set newsSource(fn) { newsSource = fn; },
    set onChat(handler) { onChat = handler; },
    set onNotice(handler) { onNotice = handler; },
    get id() { return myId; },
    get isHost() { return Boolean(session?.isHost); },
    online, whoIsOnline, friends, friendAct,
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
