// Extra action for Story Mode: two side jobs in every chapter from 3 to 23, made from four kinds of
// mission (a hideout raid, grabbing a stash and getting away, chasing a bagman's car, a street race),
// placed somewhere different around the valley each time. They turn up as tips on your phone.
(() => {
  const LOC = [
    { x: -15300, label: 'the scrapyard at The Works' }, { x: -16900, label: 'the container stacks at the docks' },
    { x: -13400, label: 'the back streets of Vane Strip' }, { x: -10650, label: 'a Midtown car park' },
    { x: -8350, label: 'the far end of Maple Row' }, { x: -6750, label: 'behind the ferris wheel' },
    { x: -3700, label: 'an empty lot in Old Town' }, { x: 2650, label: 'the east end of Old Town' },
    { x: 12950, label: "Harmon's back field" }, { x: 15250, label: 'a clearing in Pinewood' },
    { x: 20350, label: 'the old drive-in lot' }, { x: 22300, label: 'Red Canyon' },
    { x: 24300, label: 'the Frost Pines road' }, { x: 27300, label: 'Frost Peak village' },
  ];
  const clampX = x => Math.max(-20200, Math.min(29800, x));
  const giverFor = n => (n >= 12 && n <= 18 ? ['juno', 'bruno', 'sal'] : ['milo', 'reyes', 'rosa', 'juno'])[n % (n >= 12 && n <= 18 ? 3 : 4)];
  const grunt = n => ({ kind: 'tough', name: 'Grey Coat', hp: 60 + n * 3, power: 7 + Math.floor(n / 5), hat: '#4b5563', cash: 20 + n });
  const thug = n => ({ kind: 'civilian', name: 'Grey Coat', hp: 50 + n * 3, power: 7, hat: '#4b5563', cash: 15 + n });

  const TEMPLATES = [
    // 1. a hideout full of Grey Coats
    (n, loc, giver) => ({
      title: 'Raid: ' + loc.label, icon: '👊',
      steps: [
        { type: 'goto', at: loc, text: `Hit the Grey Coat hideout at ${loc.label}`, radius: 300,
          sms: { from: giver, text: `Tip: a bunch of Grey Coats are holed up at ${loc.label}. They've been shaking down half the valley. Go and spoil their afternoon.` } },
        { type: 'fight', at: loc, text: 'Clear out the hideout', trigger: 500,
          waves: [[grunt(n), thug(n), grunt(n)], [thug(n), grunt(n), { kind: n >= 10 ? 'brute' : 'tough', name: 'Grey Coat lieutenant', hp: 150 + n * 6, power: 11 + Math.floor(n / 4), hat: '#1f2937', cash: 80 + n * 4 }]],
          shouts: [[['courier', 'Who let THEM in here?']], [['courier', 'Get the lieutenant! GET THE LIEUTENANT!']]],
          after: [['*', 'The last of them scrambles off over a fence. Somewhere a radio crackles: "...the hideout\'s gone, boss..."']] },
      ],
      reward: { money: 150 + n * 12 },
    }),
    // 2. a stash of shakedown money, and every cop in the valley on your tail
    (n, loc, giver) => ({
      title: 'Stash: ' + loc.label, icon: '💰',
      steps: [
        { type: 'goto', at: loc, text: `Find Vane's shakedown stash at ${loc.label}`, radius: 220,
          sms: { from: giver, text: `Vane's collectors stash the money they squeeze out of Old Town at ${loc.label}. Take it back. It isn't theirs. Expect company.` } },
        { type: 'interact', at: loc, verb: 'Grab the stash', icon: '💰', radius: 110, text: 'Grab the stash',
          lines: [['*', 'A sports bag, stuffed with envelopes. Every envelope has a name on it. Rosa\'s. Tony\'s. Mrs. Abernathy\'s.'], ['*', 'Sirens. Somebody on Vane\'s payroll called it in.']] },
        { type: 'escape', stars: n >= 14 ? 4 : n >= 8 ? 3 : 2, text: 'Get away with the stash: lose the police' },
      ],
      reward: { money: 200 + n * 12 },
    }),
    // 3. a bagman's car to run down
    (n, loc, giver) => {
      const dir = loc.x > 20000 ? -1 : 1;
      const path = [loc.x, loc.x + dir * 1400, loc.x + dir * 2800, loc.x + dir * 4000].map(clampX);
      return {
        title: 'Bagman: ' + loc.label, icon: '🚗',
        steps: [
          { type: 'goto', at: { x: loc.x - dir * 500, label: loc.label }, text: `Get to ${loc.label} (in a car if you can)`, radius: 300,
            sms: { from: giver, text: `One of Vane's bagmen does a run past ${loc.label}. Car full of cash. If you're quick, he won't be.` } },
          { type: 'chase', target: { name: "Vane's bagman", car: ['m3', 'camaro', 'supra', 'mustang'][n % 4], color: '#1f2937' }, path, speed: 480 + n * 6, escape: 2100, wake: 800,
            text: "Run down the bagman's car (ram it or box it in)", fightText: 'His bodyguards want a word',
            enemies: [grunt(n), thug(n)], caught: [['*', 'The car slews to a stop. The doors fly open.']] },
        ],
        reward: { money: 180 + n * 12 },
      };
    },
    // 4. a street race: against Knox's crew while you and Knox are only rivals (chapters 6-10), otherwise
    //    against whichever street racers Marty has heard about
    (n, loc, giver) => {
      const crew = n >= 6 && n <= 10;
      const dir = loc.x > 20000 ? -1 : 1;
      const cps = [loc.x + dir * 1800, loc.x + dir * 3600, loc.x + dir * 5200].map(clampX);
      const dist = Math.abs(cps[2] - loc.x);
      return {
        title: 'Street race: ' + loc.label, icon: '🏁',
        steps: [
          { type: 'goto', at: loc, text: crew ? `Meet Knox's crew for a race at ${loc.label}` : `Meet the street racers at ${loc.label}`, radius: 260,
            sms: crew ? { from: 'knox', text: `Heard you think you can drive. Meet us at ${loc.label}. Bring a car. Bring money. Leave your pride at home.` }
              : { from: 'marty', text: `Some kids race for money at ${loc.label}. I said I knew a driver. I may have said "the best in the valley". Don't make me a liar!` } },
          { type: 'race', start: loc, checkpoints: cps, by: 'car', limit: Math.round(dist / 330 + 14), name: crew ? "Race Knox's crew" : 'Race the street racers',
            rival: { car: ['supra', 'm2', 'camaro', '911'][n % 4], color: '#7f1d1d', name: crew ? "Knox's driver" : 'Street racer', time: Math.round(dist / (420 + n * 6)) },
            text: `Line up in a car at ${loc.label}`, hint: 'Any car will do. Borrowed, bought or "borrowed".' },
        ],
        reward: { money: 220 + n * 12 },
      };
    },
  ];

  for (let n = 3; n <= 23; n++) {
    const ch = StoryData.chapters[n - 1];
    if (!ch) continue;
    ch.sides = ch.sides || [];
    for (const [k, unlock] of [[0, 1], [1, 5]]) {
      const t = TEMPLATES[(n + k * 2) % TEMPLATES.length];
      const loc = LOC[(n * 3 + k * 7) % LOC.length];
      const side = t(n, loc, giverFor(n + k));
      ch.sides.push({ id: `act${n}${'ab'[k]}`, unlock: Math.min(unlock, ch.steps.length - 1), ...side });
    }
  }
})();
