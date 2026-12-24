// Scrapbook: Story Mode's journal on your phone. What you are doing now, what has happened so far,
// and every memory you have found, so you can read them again.
(() => {
  const h = Phone.h;
  const fill = (text, s) => String(text || '').replace(/\{name\}/g, s ? s.name : 'you');

  Phone.register({
    id: 'scrapbook', name: 'Scrapbook', icon: '📔', bg: 'linear-gradient(145deg, #fde68a, #b45309)',
    open(screen) {
      const body = h('div.scrap');
      screen.append(body);
      let tab = 'now';
      const draw = () => {
        const s = Story.active ? Story.state : null;
        if (!s) {
          body.replaceChildren(h('header', h('strong', 'Scrapbook')),
            h('div.sbempty', h('b', '📔'), h('strong', 'Nothing in here yet'), h('span', 'Play Story Mode (Singleplayer → Story Mode) and this fills up with everything that happens, and every memory you find.')));
          return;
        }
        const chapters = StoryData.chapters;
        const tabs = h('nav.sbtabs', [['now', '📍 Now'], ['story', '📖 So far'], ['found', '✨ Found']].map(([id, label]) =>
          h('button' + (tab === id ? '.on' : ''), { onclick: () => { tab = id; draw(); } }, label)));
        let parts = [];
        if (tab === 'now') {
          const ch = chapters[s.ch];
          const hud = document.getElementById('story-hud');
          const goal = hud ? hud.querySelector('.sh-goal span').textContent : '';
          const hint = hud ? hud.querySelector('.sh-hint').textContent : '';
          parts = [
            h('div.sbcard', h('small', ch ? `CHAPTER ${ch.n} OF ${chapters.length}` : 'THE END'), h('strong', ch ? fill(ch.title, s) : 'The Long Way Home'),
              ch && ch.quote ? h('em', fill(ch.quote, s)) : null),
            goal ? h('div.sbgoal', h('b', '▸'), h('span', goal)) : null,
            hint ? h('p.phint', hint) : null,
            h('div.sbstats', h('div', h('b', String(s.done.length)), h('span', 'chapters done')), h('div', h('b', clock(s.played)), h('span', 'played')),
              h('div', h('b', String(Object.values(s.got || {}).reduce((n, l) => n + l.length, 0))), h('span', 'memories found'))),
            h('p.phint', 'Your progress saves itself every few seconds. Pause (Esc) to save it to a file.'),
          ];
        } else if (tab === 'story') {
          const done = chapters.filter(c => c && s.done.includes(c.n - 1));
          parts = done.length ? done.map(c => h('div.sbch', h('b', String(c.n)), h('div', h('strong', fill(c.title, s)), h('span', fill(c.summary, s)))))
            : [h('p.phint', 'Finish your first chapter and it will be written down here.')];
        } else {
          parts = chapters.filter(c => c && c.collect && (s.got[c.n] || []).length).map(c => {
            const got = s.got[c.n] || [];
            return h('div.sbfound', h('header', h('strong', `${c.collect.icon || '★'} ${fill(c.collect.name, s)}`), h('span', `${got.length}/${c.collect.items.length} · ch ${c.n}`)),
              c.collect.items.map((it, i) => (got.includes(i) ? h('p', fill(it.note || 'Found.', s)) : h('p.miss', '? ? ?'))));
          });
          if (!parts.length) parts = [h('p.phint', 'Sparkling things are hidden all over the valley in every chapter. Walk over one to find it, and it will be kept here.')];
        }
        body.replaceChildren(h('header', h('strong', 'Scrapbook'), h('span', s.name)), h('div.sbbody', parts), tabs);
      };
      draw();
      let n = 0;
      return { tick() { if (++n % 60 === 0 && tab === 'now') draw(); } };
    },
  });

  const clock = sec => { sec = Math.round(sec || 0); const hh = Math.floor(sec / 3600), mm = Math.floor((sec % 3600) / 60); return hh ? `${hh}h ${mm}m` : `${mm}m`; };
})();
