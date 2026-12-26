// Stick Jobs: browse listings, interview, get hired. The work itself happens at the building (see work.js).
(() => {
  const h = Phone.h;
  const money = n => '$' + Math.round(n).toLocaleString();
  const JOBS = Work.JOBS;
  const CATS = ['All', 'Food', 'Driving', 'Skilled', 'Entertainment'];

  // Where the job's building is: { place, name, d, side } or null when this map has no room for it.
  const whereIs = job => {
    const place = Work.placeOf(job);
    if (!place) return null;
    const dx = place.x - Work.lastX;
    return { place, name: Work.PLACES[job.place].name, d: Math.round(Math.abs(dx)), side: dx > 0 ? 'east →' : '← west' };
  };

  Phone.register({
    id: 'jobs', name: 'Stick Jobs', icon: '💼', bg: 'linear-gradient(145deg, #0ea5e9, #1e40af)',
    open(screen, P) {
      const body = h('div.jobs');
      screen.append(body);
      let view = 'browse', cat = 'All', query = '', sel = null;

      const way = job => {
        const w = whereIs(job);
        if (!w) { P.say('There is no ' + Work.PLACES[job.place].name + ' on this map'); return; }
        P.setWaypoint(w.place.x, w.name);
        P.say('Arrow set: ' + w.name);
        draw();
      };

      const tabs = () => h('nav.jtabs',
        h('button' + (view === 'browse' || view === 'detail' ? '.on' : ''), { onclick: () => { view = 'browse'; draw(); } }, '🔍 Browse'),
        h('button' + (view === 'mine' ? '.on' : ''), { onclick: () => { view = 'mine'; draw(); } }, '💼 My job'));

      const card = job => {
        const s = Work.state(), mine = s.job === job.id;
        return h('button.listing', { onclick: () => { sel = job; view = 'detail'; draw(); } },
          h('b', job.icon), h('div', h('strong', job.title), h('span', `${Work.PLACES[job.place].name} · ${job.cat}`)),
          h('em', money(job.pay), h('small', mine ? 'hired' : 'per shift')));
      };

      const browse = () => {
        const open = JOBS.filter(j => Work.allowed(j)), list = open.filter(j => (cat === 'All' || j.cat === cat) && (!query || (j.title + ' ' + j.co).toLowerCase().includes(query.toLowerCase())));
        const search = h('input.jsearch', { placeholder: 'Search jobs or companies', value: query, oninput: e => { query = e.target.value; const pos = e.target.selectionStart; draw(); const i = body.querySelector('.jsearch'); i.focus(); i.setSelectionRange(pos, pos); } });
        return [h('header', h('strong', 'Stick Jobs'), h('span', open.length + (open.length === 1 ? ' opening' : ' openings'))), open.length < JOBS.length ? h('p.phint', 'Only Stick Garage is hiring right now.') : null, search,
          h('div.jchips', CATS.map(c => h('button' + (c === cat ? '.on' : ''), { onclick: () => { cat = c; draw(); } }, c))),
          list.length ? list.map(card) : h('p.phint', 'Nothing matches. Try another search.')];
      };

      const detail = () => {
        const s = Work.state(), job = sel, cd = (s.cool[job.id] || 0) - Date.now(), w = whereIs(job);
        let action;
        if (s.job === job.id) action = h('button.jgo.off', 'You work here');
        else if (s.job) action = h('button.jgo.off', 'Quit your current job first');
        else if (!Work.allowed(job)) action = h('button.jgo.off', 'Not hiring right now');
        else if (cd > 0) action = h('button.jgo.off', `Applied recently · try again in ${Math.ceil(cd / 1000)}s`);
        else action = w ? h('button.jgo', { onclick: () => way(job) }, '📍 Show me the way') : h('button.jgo.off', 'No building on this map');
        return [h('header', h('button.back', { onclick: () => { view = 'browse'; draw(); } }, '‹'), h('strong', job.title)),
          h('div.jhero', h('b', job.icon), h('strong', job.title), h('span', job.co)),
          h('div.jstats', h('div', h('b', money(job.pay)), h('span', 'per shift')), h('div', h('b', job.need === 2 ? 'Hard' : job.need ? 'Easy' : 'None'), h('span', 'interview')), h('div', h('b', Work.LENGTH + ' tasks'), h('span', 'a shift'))),
          h('p.jtext', job.blurb),
          h('div.jwhere', h('b', '📍'), h('div', h('strong', w ? w.name : 'No building on this map'), h('span', w ? `${w.d} m away · ${w.side}` : 'Try a bigger map')), w ? h('button', { onclick: () => way(job) }, 'Show me the way') : null),
          h('p.jtext', Device.text(s.job === job.id || s.job ? 'Work at the building: your shift starts when you walk in. Do the tasks that light up. Promoted every 5 shifts with a 20% raise.' : job.need ? `Interviews happen in person. Go to ${w ? w.name : 'the building'}, find the boss and press X to meet them.` : `No interview needed. Go to ${w ? w.name : 'the building'} and press X on the boss to start.`)),
          action];
      };

      const mine = () => {
        const s = Work.state(), job = s.job && Work.byId(s.job);
        if (!job) return [h('header', h('strong', 'My job')), h('div.jhero', h('b', '🪑'), h('strong', 'Unemployed'), h('span', 'Browse the listings, then go to the building for an interview.')), h('button.jgo', { onclick: () => { view = 'browse'; draw(); } }, 'Browse jobs')];
        const wait = Math.max(0, s.last + Work.BREAK_MS - Date.now()), r = Work.rankOf(s), next = 5 - (s.shifts % 5), w = whereIs(job);
        return [h('header', h('strong', 'My job'), h('span', money(s.made) + ' earned here')),
          h('div.jhero', h('b', job.icon), h('strong', Work.titleOf(job, s)), h('span', job.co)),
          h('div.jstats', h('div', h('b', money(Work.payOf(job, s))), h('span', 'per shift')), h('div', h('b', s.shifts), h('span', 'shifts worked')), h('div', h('b', r >= 3 ? 'Top' : next), h('span', r >= 3 ? 'rank' : 'to promotion'))),
          h('div.jwhere', h('b', '📍'), h('div', h('strong', w ? w.name : 'No building on this map'), h('span', w ? `${w.d} m away · ${w.side}` : '')), w ? h('button', { onclick: () => way(job) }, 'Show me the way') : null),
          Work.shift ? h('p.jpromo', 'You are on shift right now. Do the tasks that light up!') : wait ? h('p.phint', `On break · ${Math.ceil(wait / 1000)}s`) : null,
          h('p.phint', `Go to the building. Your shift starts as soon as you walk in: do ${Work.LENGTH} tasks and miss none for a 25% tip.`),
          h('button.jquit', { onclick: () => { if (!confirm('Quit ' + job.title + '?')) return; const t = Work.state(); t.job = null; Work.save(t); Work.reset(); draw(); } }, 'Quit job')];
      };

      const draw = () => {
        const parts = view === 'detail' ? detail() : view === 'mine' ? mine() : browse();
        body.replaceChildren(h('div.jbody', parts), tabs());
      };
      draw();

      let n = 0;
      return { tick() { if ((view === 'mine' || view === 'detail') && ++n % 30 === 0) draw(); } };
    },
  });
})();
