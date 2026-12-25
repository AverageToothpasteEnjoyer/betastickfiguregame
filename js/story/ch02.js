// Chapter 2: Old Friends. Milo, a job at the garage, the treehouse, the Tin Goose, a race home,
// and your first run-in with the Grey Coats (and with Officer Reyes).
StoryData.add({
  n: 2, id: 'friends', title: 'Old Friends',
  quote: '"One day we\'re going to fly right out of this town." — you and Milo, aged ten, in a treehouse',
  time: 'day',
  start: 'home',
  startFade: 'The next morning…',
  summary: 'Milo forgave you before you even asked. The Tin Goose has most of its parts. And now the Grey Coats know your face.',
  people: {
    volt: { name: 'Volt', color: '#0e7490', hat: '#0ea5e9', voice: 380, face: '⚡' },
  },
  cast: {
    nana: 'dinerCounter',
    milo: 'garage',
    gus: 'garageBoss',
    rosa: 'store',
  },
  intro: [
    ['*', 'Morning. Nana is already at the diner. She left a note on the kitchen table: EAT SOMETHING. — N.'],
    ['*', 'Underneath, smaller: "Milo works at Stick Garage now. Go and see him before he explodes."'],
  ],
  steps: [
    {
      type: 'talk', who: 'nana',
      text: 'Say good morning to Nana at the diner',
      lines: [
        ['nana', 'There you are. Did you eat something?'],
        ['you', 'I had a cracker.'],
        ['nana', 'A cracker is not something. A cracker is a rumour of something.'],
        { choice: ['Nana... who was on the phone last night?', 'Say nothing about the call.'],
          flags: ['askedCall', null],
          replies: [
            [['nana', '...'], ['nana', 'Grown-up business. It is handled.'], ['you', 'I\'m a grown-up.'], ['nana', 'Then be a grown-up and eat these eggs.']],
            [['*', 'You open your mouth, and close it again. She looks tired. Not today.']],
          ] },
        ['nana', 'Now go. Milo has called here every day this week asking if you were "back yet, like, properly back".'],
        ['nana', 'Stick Garage, east end of the street. Take him a muffin. That boy runs on muffins.'],
      ],
    },
    {
      type: 'deliver', from: { who: 'nana' }, to: { who: 'milo' }, item: 'a blueberry muffin', icon: '🧁',
      text: 'Get a muffin from Nana for Milo', text2: 'Take the muffin to Milo at Stick Garage (east end of the street)',
      pickup: [['nana', 'Here. Double blueberry. Do not eat it on the way. I will know. I always know.']],
      dropoff: [
        ['milo', 'No. No way. NO WAY.'],
        ['milo', '{name}! You absolute— get over here!'],
        { choice: ['Bring it in. (Hug.)', 'Fist bump. We\'re adults now.'],
          replies: [
            [['*', 'Milo hugs you so hard your back makes a noise.'], ['milo', 'That was your spine. You\'re welcome.']],
            [['*', 'You fist bump. Milo holds the fist bump for a very long time.'], ['milo', 'This counts as a hug. Legally.']],
          ] },
        ['milo', 'Six YEARS. You missed so much. I grew a moustache. It didn\'t work. I shaved it off. There was a small funeral.'],
        ['milo', 'Also I\'m basically the best mechanic in Kravix now. Gus says "adequate". That\'s Gus for "genius".'],
        ['you', 'I need work, Milo. Real work.'],
        ['milo', 'Say no more. Gus! GUS! My best friend needs a job, and has never once broken a car on purpose!'],
        ['milo', 'Also is that a muffin? Is that a June muffin? Give. Give it. Morale is very low.'],
      ],
    },
    {
      type: 'talk', who: 'gus',
      lines: [
        ['gus', 'Hmph.'],
        ['gus', 'You the one who brought the apple pie?'],
        ['you', 'That was me.'],
        ['gus', 'You\'re hired. Two shifts. Fix what lights up. Don\'t touch my radio.'],
        ['milo', 'He likes you. That was practically a speech.'],
      ],
    },
    {
      type: 'shift', job: 'mechanic', count: 2, hire: true,
      text: 'Work two shifts at Stick Garage',
      hint: 'Each job needs the right tool: press X at the tool cabinet, pick it, then press X at the car that lights up. Miss nothing and Gus tips.',
      after: [
        ['gus', 'Adequate.'],
        ['milo', 'ADEQUATE! Do you hear that? It took me two years to get an adequate!'],
      ],
    },
    {
      type: 'talk', who: 'milo',
      lines: [
        ['milo', 'Okay. Okay okay okay. You have to see something. But not here. Gus has ears like a bat.'],
        ['gus', 'I heard that.'],
        ['milo', 'Remember the treehouse? Out in Pinewood, past the fields and Old Harmon\'s farm?'],
        ['you', 'The NO GROWNUPS treehouse?'],
        ['milo', 'We\'re grownups now, so technically we\'re breaking our own rule. Worth it.'],
        ['milo', 'It\'s a long way on foot. Take my old e-bike, it\'s parked out front. Ride it like you stole it. But don\'t steal it. It\'s yours now.'],
        ['milo', 'Walk up to it and press J to hop on. I\'ll meet you out there!'],
      ],
      reward: { car: { id: 'ebike30', at: { shop: 'garage', dx: -190 }, name: "Milo's old e-bike" } },
    },
    {
      type: 'goto', at: 'treehouse', text: 'Ride out to the treehouse in Pinewood',
      hint: 'East, past the fields and the farms. Press J by the bike to get on; J again to get off.',
      cast: { milo: 'treehouse' },
    },
    {
      type: 'talk', who: 'milo',
      cast: { milo: 'treehouse' },
      lines: [
        ['milo', 'Took you long enough. I\'ve been here for ages. Okay, four minutes. But they were long minutes.'],
        ['*', 'The treehouse is smaller than you remember. Everything is. But the sign is still there: NO GROWNUPS, half in your handwriting and half in his.'],
        ['milo', 'Look.'],
        ['*', 'He unrolls a sheet of paper, soft from being folded a hundred times. A drawing of a plane: patched wings, a car engine, and a propeller that might once have been a ceiling fan.'],
        ['milo', 'The Tin Goose. I\'ve been building her out of junk for three years. In the clearing behind Old Harmon\'s barn.'],
        ['milo', 'Remember what we said? Up here, when we were ten?'],
        ['you', '"One day we\'re going to fly right out of this town."'],
        ['milo', 'You left on a bus. I\'m still working on the flying part.'],
        { choice: ['I\'m sorry I left without saying goodbye.', 'A ceiling fan? Really?'],
          replies: [
            [['milo', '...Yeah. That one stung for a while.'], ['milo', 'But you\'re here now. That\'s the bit that counts.']],
            [['milo', 'It is a VERY powerful ceiling fan. It was in a restaurant. A big one.']],
          ] },
        ['milo', 'Problem is, I\'m missing parts. Half the box fell off my truck on the way back from the scrapyard. Somewhere in these woods.'],
        ['milo', 'Help me look? Five pieces. They\'ll glint in the light.'],
      ],
    },
    {
      type: 'collect', name: 'Tin Goose parts', icon: '⚙️', cast: { milo: 'treehouse' },
      text: 'Find the five lost Tin Goose parts in Pinewood',
      items: [
        { x: 13900, note: 'A propeller bolt, the size of your fist.' },
        { x: 14360, note: 'A spark plug. Slightly chewed. By what?' },
        { x: 15060, note: 'Half a steering wheel. Planes do not have steering wheels. Milo will not be told.' },
        { x: 15420, note: 'A rusty gauge that just says FUEL?' },
        { x: 16020, note: 'A tiny brass bell. Milo says it is "for morale".' },
      ],
    },
    {
      type: 'talk', who: 'milo', cast: { milo: 'treehouse' },
      lines: [
        ['milo', 'You found the bell! The bell is the most important part.'],
        ['you', 'What does the bell do?'],
        ['milo', 'It goes "ding". Morale, {name}. Morale.'],
        ['milo', 'Right. Race you back to town. Loser buys pizza. I\'m on my dirt bike, so, you know. Sorry in advance.'],
        ['milo', 'Line up at the start by the treehouse. Bike, feet, I don\'t care. Finish line is just past the diner!'],
      ],
    },
    {
      type: 'race', start: 'treehouse', checkpoints: [12700, 10400, 6400, 2900, 1150], limit: 85, name: 'Race Milo home',
      rival: { car: 'crf110', color: '#e67e22', name: 'Milo', time: 49 },
      cast: { milo: null },
      text: 'Race Milo back to Old Town: line up at the treehouse start gate',
      hint: 'Stand still at the start gate (on the e-bike is fastest) and wait for GO. Hit every checkpoint.',
      after: [
        ['milo', 'You CHEATED. I don\'t know how. But I know it, in my heart.'],
        ['milo', 'Fine. Pizza is on me. Later. Right now... is that shouting? Over by Rosa\'s?'],
      ],
      reward: { money: 60 },
    },
    {
      type: 'fight', at: 'storeDoor', text: 'Get those men away from Rosa\'s door',
      hint: 'X to punch, Y (or right click) to kick. Step back when they swing, then hit back.',
      cast: { rosa: { at: 'storeDoor', dx: 90 }, milo: { at: 'storeDoor', dx: 240 } },
      before: [
        ['*', 'Outside Rosa\'s store, two men in grey caps are leaning on her door, not letting anybody in.'],
        ['rosa', 'I told you! I am not selling! Not to you, not to your boss, not to the Pope!'],
        ['courier', 'Mr. Vane makes very generous offers, lady. Once.'],
        ['milo', 'Uh. {name}? I am a lover, not a fighter. Mostly a lover of carburettors.'],
        ['you', 'Hey! She said no.'],
      ],
      enemies: [{ kind: 'tough', name: 'Grey Coat', hp: 70, power: 9 }, { kind: 'civilian', name: 'Grey Coat', hp: 60 }],
      after: [
        ['rosa', 'Ha! And STAY out! Tell your boss Rosa Delgado has a mop and she is not afraid to use it!'],
        ['rosa', 'Oh, look at you. June\'s baby, all grown up and punching.'],
      ],
    },
    {
      type: 'talk', who: 'reyes',
      cast: { reyes: { at: 'storeDoor', dx: -110 }, rosa: { at: 'storeDoor', dx: 90 }, milo: { at: 'storeDoor', dx: 240 } },
      lines: [
        ['reyes', 'Hold it. What happened here?'],
        ['rosa', 'Officer Reyes! These two thugs were—'],
        ['reyes', 'I saw. I also saw somebody put a man into a hedge.'],
        ['reyes', 'You\'re June Holloway\'s grandkid. The one who left.'],
        { choice: ['They started it.', "I'm the one who came back."],
          replies: [
            [['reyes', 'They usually do. That isn\'t always the point.']],
            [['reyes', 'We\'ll see if you stay.']],
          ] },
        ['reyes', 'Those men work for Vane Holdings. Everybody in this town knows it, and nobody can prove a thing.'],
        ['reyes', 'Do me a favour. Don\'t make my job harder than it already is. I\'ve got my eye on you, {name}.'],
      ],
    },
    {
      type: 'talk', who: 'rosa',
      cast: { rosa: { at: 'storeDoor', dx: 90 }, milo: { at: 'storeDoor', dx: 240 } },
      lines: [
        ['rosa', 'Victor Vane. Big man, big tower, big plans. He wants to knock down Old Town and build a casino. "Vane Harbor".'],
        ['rosa', 'Half the street has sold already. The Pattersons. The Kims. Even the barber, and he swore he would die in that chair.'],
        ['rosa', 'Your Nana is the last big holdout. The diner is the heart of this street. If June sells, everybody sells.'],
        ['you', 'She won\'t sell.'],
        ['rosa', 'No. But Vane does not ask twice. You keep an eye on her, you hear me?'],
        ['milo', 'And I\'ll keep an eye on you. Since apparently you punch people now.'],
      ],
    },
    {
      type: 'talk', who: 'nana', time: 'sunset',
      text: 'Go back to the diner',
      lines: [
        ['nana', 'Rosa called. Rosa called four times. You punched a man?'],
        ['you', 'Two men. Technically.'],
        ['nana', 'Technically. Hm.'],
        ['nana', 'Your grandfather punched a man once. 1977. The man had insulted my meatloaf.'],
        ['nana', 'I was furious. I made him sleep on the porch for a week.'],
        ['nana', 'Be careful, {name}. Those men are not schoolyard bullies. They have a very rich friend.'],
        ['you', 'Nana, the letter. The one that said final notice.'],
        ['nana', '...'],
        ['nana', 'Eat your pie. It\'s getting cold.'],
      ],
    },
  ],
  sides: [
    {
      id: 'volt2', title: "Volt's challenge", icon: '⚡', unlock: 7,
      steps: [
        {
          type: 'talk', who: 'volt', at: 'ebikesDoor', text: 'The owner of Volt Cycles wants a word',
          lines: [
            ['volt', 'Nice bike. Is that Milo\'s old thirty? I sold him that. He named it. He named it "Gerald".'],
            ['volt', 'Tell you what. My shop rider, Zip, thinks nobody in Kravix can beat him across the fields. Prove him wrong and I will pay you.'],
            ['volt', 'Start line is out on the fields road. Bikes only. No cars, no planes, no shortcuts through the farmhouse.'],
          ],
        },
        {
          type: 'race', start: { x: 3600, label: 'the fields start line' }, checkpoints: [5400, 7600, 9800, 11200], limit: 60, by: 'bike', name: 'Beat Zip across the fields',
          rival: { car: 'surron', color: '#0ea5e9', name: 'Zip', time: 34 },
          text: 'Line up at the fields start line on a bike',
          hint: 'Your e-bike is perfect for this. Stand still at the start until GO.',
          after: [['volt', 'Ha! Zip is going to be insufferable about this for weeks. Worth it. Here, you earned it.']],
          cast: { volt: { at: { x: 3500, label: 'the fields start line' } } },
        },
      ],
      reward: { money: 120 },
    },
    {
      id: 'tony2', title: "Tony's pizza rush", icon: '🍕', unlock: 6,
      steps: [{
        type: 'deliver', from: { who: 'tony' }, to: 'pipshouse', item: 'a hot pizza', icon: '🍕', limit: 75, lateText: 'The pizza went cold',
        text: 'Pick up a pizza from Tony', text2: "Deliver the pizza to Pip's house on Maple Row, while it's hot",
        cast: { tony: 'pizzeriaDoor' },
        pickup: [
          ['tony', 'You! Pie kid! You have wheels now? My delivery boy is "sick". By sick I mean he went fishing.'],
          ['tony', 'One pepperoni, Maple Row, the Alvarez house. Seventy-five seconds or it is free, and if it is free, I cry.'],
        ],
        dropoff: [
          ['*', 'A tired woman in nurse\'s scrubs opens the door. Behind her, Pip is shrieking "PIZZA!" at a volume that should not be possible.'],
          ['alvarez', 'You must be June\'s grandchild. Pip has talked about nothing else. Something about a chicken and a cape?'],
          ['alvarez', 'Thank you. Here, keep the change. And... thank you for being kind to him. Nana June is about the only family he has around here, besides me.'],
        ],
        reward: { money: 70 },
      }],
    },
    {
      id: 'gus2', title: 'Hidden in the scrap', icon: '🔩', unlock: 9,
      steps: [
        {
          type: 'talk', who: 'gus', text: 'Gus wants a word at the garage',
          lines: [
            ['gus', 'Milo says you are good at finding things.'],
            ['gus', 'I dropped my lucky wrench in the scrap heaps out at The Works. West end of the valley, past the tower.'],
            ['gus', 'Forty years I have had that wrench. Do not tell Milo I said "lucky".'],
          ],
        },
        {
          type: 'search', item: "Gus's lucky wrench", text: "Find Gus's lucky wrench in the scrap heaps at The Works",
          spots: [
            { at: { x: -14350, label: 'a pile of scrap' }, verb: 'dig' },
            { at: { x: -14900, label: 'a pile of scrap' }, verb: 'dig' },
            { at: { x: -15550, label: 'a pile of scrap' }, verb: 'dig' },
          ],
          answer: 'random',
          found: [['*', 'Under a hubcap and about three hundred crisp packets: a wrench with GUS scratched into the handle. And a tiny heart. Huh.']],
        },
        {
          type: 'talk', who: 'gus', text: 'Take the wrench back to Gus',
          lines: [
            ['gus', '...'],
            ['gus', 'My wife scratched that heart on it. 1983.'],
            ['gus', 'Hmph. Adequate work. Here.'],
          ],
          reward: { money: 90, items: ['soda'] },
        },
      ],
    },
  ],
  collect: {
    name: 'Sky Ace trading cards', icon: '🃏', reward: { money: 180 },
    items: [
      { x: 2300, note: 'Card #7: The Red Baron. Milo traded his lunch for a week to get this.' },
      { x: -3350, note: 'Card #12: "Wings of Steel". You hid this one from Milo for a whole summer.' },
      { x: -6700, note: 'Card #3: The Flying Fortress. Slightly chewed.' },
      { x: 11420, note: 'Card #1: Amelia. The rarest one. You both thought it was lost.' },
      { x: 13250, note: 'Card #19: A crop duster. On the back, in Milo\'s writing: "this is us one day".' },
      { x: 14560, note: 'Card #22: Blank. You drew yourselves on it as pilots, aged nine.' },
    ],
  },
  outro: [
    ['*', 'That night, from your bedroom window, you can see Vane Tower glowing purple far to the west. Taller than anything else in the valley.'],
    ['*', 'It looks like it is watching.'],
  ],
  reward: { money: 150 },
});
