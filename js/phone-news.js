// Stick News: a news app that reports on what is actually happening in your game (plane crashes,
// manhunts, arrests, prison breaks), with the odd silly story between them.
(() => {
  const NAMES = ['Dana Sketch', 'Lou Doodle', 'Priya Penline', 'Marcus Inkwell', 'Tess Scribble', 'Gus Graphite', 'Wren Eraser', 'Otto Outline'];
  const WORDS = {
    pet: ['goat', 'pigeon', 'parrot', 'llama', 'raccoon', 'hamster', 'tortoise'],
    food: ['pizza', 'burger', 'pancake', 'sandwich', 'taco', 'noodle'],
    thing: ['traffic cone', 'garden gnome', 'shopping cart', 'bouncy castle', 'inflatable giraffe', 'park bench'],
    sport: ['curling', 'pogo-stick racing', 'speed walking', 'competitive napping', 'rooftop badminton'],
  };
  const pick = list => list[Math.floor(Math.random() * list.length)];
  const rnd = (a, b) => a + Math.floor(Math.random() * (b - a + 1));
  const ICONS = { crash: '✈️', crime: '🚔', local: '🏙️', sport: '🏅', weird: '🤪', weather: '⛅', money: '💰', top: '📰' };
  const TINTS = { crash: ['#ef4444', '#7f1d1d'], crime: ['#3b82f6', '#1e3a8a'], local: ['#14b8a6', '#134e4a'], sport: ['#f59e0b', '#78350f'], weird: ['#a855f7', '#4c1d95'], weather: ['#38bdf8', '#1e3a8a'], money: ['#22c55e', '#14532d'], top: ['#64748b', '#0f172a'] };

  let articles = [];
  let nextFiller = 20, lastLevel = 0, wasDead = false, lastCtx = null, nextId = 1;

  const town = () => {
    const type = lastCtx && World.typeAt ? World.typeAt(lastCtx.player.x) : null;
    const label = type && Scenery.DISTRICTS[type] ? Scenery.DISTRICTS[type].label : 'Stick City';
    return label === 'City' ? 'Stick City' : label;
  };

  // In a lobby the host prints the news for everyone, so every player reads the same stories. A guest's
  // own stories (their arrest, their crash) go to the host, who sends them on to all.
  const online = () => typeof Net !== 'undefined' && Net.active;
  const asGuest = () => online() && !Net.isHost;

  let redraw = null;   // the open News app, so new stories appear in it
  function ingest(art, quiet) {
    if (articles.some(a => a.uid === art.uid)) return;
    art.id = nextId++;
    articles.push(art);
    articles.sort((a, b) => b.at - a.at);
    articles.length = Math.min(articles.length, 40);
    Phone.event('headline', art);
    if (redraw) redraw();
    if (quiet) return;
    if (art.breaking) Phone.notify('news', 'BREAKING NEWS', art.head);
    else if (art.ping) Phone.notify('news', 'Stick News', art.head);
  }

  function add(cat, head, body, extra = {}) {
    const art = { uid: Date.now().toString(36) + Math.random().toString(36).slice(2, 8), at: Date.now(), cat, head, body, by: pick(NAMES), ...extra };
    if (asGuest()) { Net.shareNews(art); return art; }   // it appears once the host has published it
    ingest(art);
    if (online()) Net.shareNews(art);
    return art;
  }

  if (typeof Net !== 'undefined') {
    Net.onNews = (art, quiet) => ingest(art, quiet);
    Net.newsSource = () => articles;
  }

  // ---- the silly ones
  const FILLERS = [
    () => ['weird', `${pick(WORDS.pet)} found living in ${town()} bank vault`, [`Staff at a ${town()} bank were surprised on Monday to discover a ${pick(WORDS.pet)} calmly sitting in the vault, "like it owned the place."`, 'Nobody has been able to explain how it got in. The animal has since been given a small account.', '"It did not ask for a loan," said one teller. "That was refreshing."']],
    () => ['local', `Council votes to ban ${pick(WORDS.thing)}s from the high street`, [`${town()} council voted 4 to 3 last night to ban ${pick(WORDS.thing)}s from the high street, ending a bitter two-year row.`, 'Supporters of the ban said the street "has never looked so tidy." Opponents have promised to appeal.']],
    () => ['sport', `${pick(WORDS.sport)} champion retires after ${rnd(3, 30)} unbeaten years`, ['The sport\'s most decorated athlete announced the decision this morning in front of a small crowd and a very large cardboard cheque.', `"I have nothing left to prove," they said. "Also my knees."`]],
    () => ['money', `Price of ${pick(WORDS.food)}s up ${rnd(4, 19)}% as shortage bites`, [`Shoppers in ${town()} are paying more for ${pick(WORDS.food)}s this week, with some shops rationing customers to two each.`, 'Economists blame "a general lack of ingredients."']],
    () => ['weird', `Stickman builds house entirely out of ${pick(WORDS.food)}s`, [`A ${town()} resident has completed a three-bedroom home made entirely of ${pick(WORDS.food)}s, and says it is "mostly waterproof."`, 'Neighbours are divided. Local pigeons are not.']],
    () => ['local', `Roadworks in ${town()} to finish "soon", say officials`, ['Drivers were told yesterday that the roadworks, now in their ninth year, are "nearly there."', 'Asked what "soon" meant, a spokesperson said "a number."']],
    () => ['sport', `Local team wins ${rnd(1, 9)}-${rnd(0, 8)} in ${pick(WORDS.sport)} final`, ['Fans poured onto the pitch after the final whistle, which was a relief to the groundskeeper, who had been trying to leave.', 'The captain dedicated the win "to everyone who doubted us, including me."']],
    () => ['weird', `${pick(WORDS.thing)} elected mayor of tiny village`, ['Voters said the candidate "listened better" than the other options and promised no new taxes.', 'The new mayor has not yet commented.']],
    () => ['local', `New cafe opens in ${town()}, queue stretches round the block`, ['The cafe sells one drink. It is described as "fine."', 'Owners say a second drink may follow "if the first goes well."']],
    () => ['money', 'StickCoin traders brace for "a very exciting afternoon"', ['Analysts say the coin could go up, down, or sideways, and that they will know more once it does.', 'Check the StickCoin app if you feel lucky.']],
    () => ['weather', `Weather: ${World.settings.area === 'frostbite' || World.settings.area === 'frost' ? 'more snow on the way' : 'a bit of everything'} for ${town()}`, ['Forecasters expect "weather" throughout the week.', 'Residents are advised to dress for it.']],
    () => ['crime', `Police warn of stickman "borrowing" cars in ${town()}`, ['Officers urged drivers to lock their cars and "maybe not leave them running outside the shop."', 'Anyone with information is asked to stay out of it.']],
    () => ['weird', `Man claims he can ride a bike with no hands for ${rnd(2, 9)} miles`, ['Witnesses confirm the first mile. After that, accounts differ.', 'A rematch is planned, with a helmet.']],
  ];

  function filler(quiet) {
    const [cat, head, body] = pick(FILLERS)();
    if (quiet) ingest({ uid: 's' + nextId + Math.random().toString(36).slice(2, 6), at: Date.now(), cat, head, body, by: pick(NAMES) }, true);
    else add(cat, head, body, { ping: Math.random() < 0.4 });
  }

  // A few older stories to start with. (A guest gets the host's instead.)
  function seed() {
    for (let i = 0; i < 5; i++) filler(true);
    articles.forEach((a, i) => { a.at -= (i + 1) * 17 * 60000; });
  }

  // ---- real ones
  Phone.on('crash', ({ crash, caught }) => {
    const size = crash.severity < 0.35 ? 'Minor' : crash.severity < 0.7 ? 'Serious' : 'Catastrophic';
    const body = [`A ${crash.name} came down near ${town()} in what officials are calling a "${size.toLowerCase()} incident."`,
      `${crash.survived} people on board survived. ${crash.died} did not.`];
    if (crash.damaged) body.push(`${crash.damaged} building${crash.damaged === 1 ? ' was' : 's were'} damaged on the ground and ${caught} people were hurt. Fire crews and ambulances were sent.`);
    if (crash.by) body.push('Investigators say another pilot was flying.');
    add('crash', `${size} plane crash: ${crash.name} down near ${town()}`, body, { breaking: true });
  });

  Phone.on('text', text => {
    if (/^BUSTED/.test(text)) add('crime', 'Stickman arrested after police chase', [`Officers took a suspect into custody in ${town()} today after a chase that held up traffic for some time.`, text.includes('Life') ? 'The suspect has been given a life sentence, but "has been known to try the door."' : 'The suspect was taken straight to the prison.'], { ping: true });
    else if (/^ESCAPED/.test(text)) add('crime', 'PRISON BREAK: inmate escapes the prison', ['A prisoner has escaped and is believed to be on the run. Police ask residents to "not help."', 'Anyone seeing a stick figure in prison orange should keep their distance and call the police.'], { breaking: true });
    else if (/^Released/.test(text)) add('crime', 'Inmate released after serving sentence', ['A prisoner was freed today. "I have learned my lesson," they said, at a speed that suggested otherwise.'], {});
  });

  Phone.on('second', ctx => {
    lastCtx = ctx;
    const level = Wanted.level;
    if (level > lastLevel && level >= 2) {
      const stars = '★'.repeat(level);
      add('crime', level >= 4 ? `MANHUNT: ${level}-star emergency, armed police on the streets of ${town()}` : `Police chase in ${town()}: suspect wanted at level ${level}`, [
        `Officers are pursuing a suspect through ${town()} (${stars}).`,
        level >= 4 ? 'Residents have been told to stay indoors while armed units close in.' : 'Drivers are asked to give way to police and to stop filming.',
        `${NPCs.dispatchedCount()} units are on the scene.`], { breaking: level >= 3, ping: level < 3 });
    }
    lastLevel = level;
    if (NPCs.dead && !wasDead) add('local', `Person found knocked out in ${town()}`, ['Paramedics said the person was "in a state" and later woke up in their own bed, confused but fine.'], { ping: true });
    wasDead = NPCs.dead;
    if (!articles.length && !asGuest()) seed();
    if (--nextFiller <= 0) {
      nextFiller = rnd(60, 110);
      if (!asGuest()) filler();   // only the host (or you, alone) writes the silly ones
    }
  });

  // Story Mode prints its own headlines.
  Phone.on('story-news', ({ cat = 'local', head, body = [], breaking = false, quiet = false }) => {
    if (!head) return;
    if (quiet) ingest({ uid: 'story' + head, at: Date.now(), cat, head, body, by: pick(NAMES) }, true);
    else add(cat, head, body, { breaking, ping: !breaking });
  });

  Phone.on('reset', () => {
    articles = [];
    nextFiller = 8;
    lastLevel = 0;
    wasDead = false;
    lastCtx = null;
  });

  const ago = at => {
    const s = Math.max(1, Math.round((Date.now() - at) / 1000));
    return s < 60 ? 'just now' : s < 3600 ? Math.round(s / 60) + ' min ago' : Math.round(s / 3600) + ' h ago';
  };

  function thumb(art, big) {
    const [a, b] = TINTS[art.cat] || TINTS.top;
    return Phone.h('div.thumb' + (big ? '.big' : ''), { style: { background: `linear-gradient(135deg, ${a}, ${b})` } }, ICONS[art.cat] || '📰');
  }

  Phone.register({
    id: 'news', name: 'Stick News', icon: '📰', bg: 'linear-gradient(145deg, #ef4444, #991b1b)',
    open(screen, P) {
      const h = P.h;
      let tab = 'All', reading = null;
      if (!articles.length && !asGuest()) seed();
      const CATS = ['All', 'Crash', 'Crime', 'Local', 'Sport', 'Weird', 'Money'];
      const list = h('div.list');
      const render = () => {
        if (reading) return renderArticle();
        const shown = articles.filter(a => tab === 'All' || a.cat === tab.toLowerCase() || (tab === 'Crash' && a.cat === 'crash'));
        const lead = shown[0];
        list.replaceChildren(
          lead ? h('button.plead', { onclick: () => { reading = lead; render(); } }, thumb(lead, true), lead.breaking ? h('em.live', 'BREAKING') : null, h('strong', lead.head), h('span', `${lead.by} · ${ago(lead.at)}`)) : h('p.empty', 'No stories here yet.'),
          shown.slice(1).map(a => h('button.story', { onclick: () => { reading = a; render(); } }, thumb(a), h('div', a.breaking ? h('em.live', 'BREAKING') : null, h('strong', a.head), h('span', `${a.cat.toUpperCase()} · ${ago(a.at)}`)))));
      };
      const renderArticle = () => {
        const a = reading;
        list.replaceChildren(h('article',
          h('button.back', { onclick: () => { reading = null; render(); } }, '‹ News'),
          thumb(a, true),
          h('h2', a.head),
          h('p.by', `By ${a.by} · ${ago(a.at)} · ${a.cat.toUpperCase()}`),
          a.body.map(p => h('p', p)),
          h('div.pactions', h('button', { onclick: () => { P.say('Link copied (not really)'); } }, '↗ Share'), h('button', { onclick: () => { P.open('sticktok'); } }, '🎵 Make a Sticktok about it'))));
        list.scrollTop = 0;
      };
      const ticker = h('div.ticker', h('span', articles.slice(0, 4).map(a => a.head).join('   ●   ')));
      const bar = h('div.cats', CATS.map(c => h('button' + (c === tab ? '.on' : ''), { onclick: e => { tab = c; reading = null; bar.querySelectorAll('button').forEach(b => b.classList.toggle('on', b.textContent === c)); render(); } }, c)));
      screen.append(h('div.news', h('header', h('strong', 'STICK'), h('b', 'NEWS'), h('small', 'all the news that fits')), ticker, bar, list));
      render();
      redraw = () => { if (!reading) render(); };
      return { tick() {}, destroy() { redraw = null; } };
    },
  });
})();
