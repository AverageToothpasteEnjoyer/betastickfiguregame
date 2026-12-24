// Chapter 12: Breakout. Bruno roars about his favourite tooth, you get out of Blackrock, and the
// whole valley comes looking for "the Pancake Bandit". Milo at the treehouse, Nana on the radio,
// Sal's cabin key, bounty hunters at the radio tower, and the long climb up into the snow.
StoryData.add({
  n: 12, id: 'breakout', title: 'Breakout',
  quote: '"Bruno is good at noise." — Bruno',
  time: 'night',
  respawn: 'treehouse',
  airportPass: true,
  summary: 'You broke out of Blackrock while Bruno screamed about his tooth. Nana told the whole valley you were innocent, live on KRVX. Now you are hiding in Sal\'s cabin in the snow, and Victor Vane has put a price on your head.',
  people: {
    rook: { name: 'Rook', color: '#1f2937', acc: 'bandana', voice: 230, face: '🎯', hue: 0 },
  },
  places: {
    brunoCell: { prison: true, dx: 1623, label: "Bruno's cell" },
    salStove: { lm: 'salcabin', inside: true, dx: 44, label: 'the stove' },
    milohideout: { lm: 'treehouse', dx: 40, label: 'the treehouse' },
  },
  intro: [
    ['*', 'The next night. Ten o\'clock. Blackrock Prison.'],
    ['*', 'You have been staring at the cell block door for so long that you could draw it from memory. Bruno has drawn it for you. It has a small bird on it.'],
  ],
  steps: [
    {
      type: 'scene',
      cast: { bruno: 'brunoCell' },
      lines: [
        ['*', 'Ten o\'clock. The guards change. Twelve steps down the corridor. A pause.'],
        ['bruno', '(whispering) Ready?'],
        ['you', 'No.'],
        ['bruno', 'Good. Ready people are boring.'],
        ['*', 'Bruno takes a very deep breath. And then he roars. It is the loudest sound you have ever heard a human being make. The bars rattle. Dust falls from the ceiling.'],
        { shake: 10 },
        ['bruno', 'MY TOOTH! MY TOOTH HAS COME OUT! IT WAS MY FAVOURITE TOOTH! SOMEBODY HELP BRUNO!'],
        ['*', 'Boots come running down the corridor, towards the noise. This is it.'],
      ],
    },
    {
      type: 'breakout',
      text: 'Break out of Blackrock Prison',
      hint: 'Knock out a guard and grab his keys (then hold X at each door), or punch the doors down (loud!). Then run out through the front gate, on the left.',
      cast: { bruno: 'brunoCell' },
      radio: [
        ['bruno', 'GO! Do not worry about Bruno! Bruno has a very hard head!'],
        ['bruno', 'OW. MY TOOTH. That one is real. Somebody stepped on it.'],
      ],
    },
    {
      type: 'escape', stars: 4,
      text: 'Lose the police',
      hint: 'They will come from everywhere. Break their line of sight, then hide: indoors, or deep in the trees.',
      news: {
        head: 'PRISON BREAK at Blackrock: "Pancake Bandit" escapes with convicted arsonist', cat: 'crime', breaking: true,
        body: [
          'Two inmates escaped from Blackrock Prison last night after one of them caused what guards described as "an enormous fuss about a tooth".',
          'One is the suspect in this week\'s robbery of Kravix Savings, known locally as "the Pancake Bandit". The other is a very large man named Bruno.',
          'Chief Harlan Stroud has asked residents to stay indoors, and has requested two helicopters, "and a third, if possible, for morale".',
        ],
      },
      radio: [
        ['bruno', '(shouting, somewhere far away) THIS WAY, POLICEMEN! BRUNO IS OVER HERE! BRUNO IS VERY ESCAPED!'],
        ['*', 'He is drawing them off. Somewhere out there in the dark, a giant is running the wrong way on purpose. Go.'],
      ],
    },
    {
      type: 'goto', at: 'milohideout', text: 'Get to the treehouse in Pinewood',
      hint: 'West of the prison, in the trees.',
      cast: { milo: 'treehouse' },
      radio: [
        ['milo', 'It\'s me. Don\'t say anything. I\'m at the treehouse. Come alone.'],
        ['milo', 'Unless you\'re with the giant. Are you with the giant? Please tell me you aren\'t with the giant. He looks at me like I\'m a sandwich.'],
      ],
    },
    {
      type: 'talk', who: 'milo', at: 'treehouse', text: 'Talk to Milo',
      lines: [
        ['milo', '{name}! You\'re OUT! You\'re actually out! You absolute LEGEND!'],
        ['milo', 'Okay, okay, keep your voice down. They\'ve got roadblocks on every road out of Old Town. And helicopters. HELICOPTERS. For you!'],
        ['milo', 'The news is calling you "the Pancake Bandit". Which, honestly? Great name. Terrible situation. Great name.'],
        ['you', 'Where\'s Bruno?'],
        ['milo', 'The giant? Last I heard, he was running across a turnip field with nine police officers behind him, shouting about his tooth.'],
        ['milo', 'Here. I brought supplies. A burger. A torch. And this.'],
        ['*', 'He hands you a grey hoodie. KRAVIX PANCAKE FESTIVAL — VOLUNTEER, it says on the back.'],
        ['milo', 'Hood up. Head down. Nobody looks twice at a festival volunteer. Nobody looks ONCE.'],
        { look: 'hood' },
        { choice: ['Milo... thank you. For everything.', 'This hoodie smells of syrup.'],
          replies: [
            [['milo', 'Don\'t. If you get soppy I\'ll get soppy, and I only just stopped crying about the giant\'s tooth.']],
            [['milo', 'Everything in my life smells of syrup. I\'ve made my peace with it.']],
          ] },
      ],
      reward: { items: ['burger'] },
    },
    {
      type: 'scene', time: 'sunset',
      cast: { milo: 'treehouse' },
      lines: [
        ['*', 'Dawn. You and Milo sit in the treehouse with his little radio between you, the one that only gets one station: KRVX, from the tower out in Sundown Flats.'],
        ['*', 'The news. Roadblocks. Helicopters. "Dangerous." Then the presenter clears his throat.'],
        ['*', '"And now, an unusual request. A local lady has asked to say a few words. Ms. June Holloway, of June\'s Diner. Go ahead, June."'],
        ['nana', 'Is it on? Is this thing on? Hello?'],
        ['nana', 'If my grandchild is listening... and I know you are, because you never could sleep when you were worried...'],
        ['nana', 'I know you didn\'t do it, sweetheart. Everybody who matters knows.'],
        ['nana', 'Wherever you are: keep warm. Stay safe. And for heaven\'s sake...'],
        ['nana', 'Eat something.'],
        ['*', 'Milo is wiping his eyes on his sleeve and pretending it\'s sawdust. You don\'t say anything. You can\'t.'],
        ['milo', 'Okay. So. Sal has a cabin up in Frost Pines. Nobody goes up there. Nobody even remembers it\'s there, except Sal.'],
        ['milo', 'He\'s at his hangar. But the police are crawling all over Harmon\'s farm looking for you. You\'ll have to sneak in.'],
      ],
    },
    {
      type: 'stealth', to: 'salhangar', radius: 100, onSpotted: 'fail', disguise: 'hood', guardName: 'Officer',
      spottedText: 'A police officer recognised you!',
      guards: [{ x0: 12900, x1: 13420, see: 320, hat: '#3b82f6' }, { x0: 12080, x1: 12640, see: 320, hat: '#3b82f6' }],
      text: "Sneak past the police to Sal's hangar",
      hint: 'Your hood makes you hard to recognise, but not invisible. Crouch (S) when they look your way.',
      retry: [['milo', '(on the phone) Back off, back off! Wait for them to turn round. You can do this. Probably. Mostly.']],
    },
    {
      type: 'talk', who: 'sal', at: 'salhangarIn', text: 'Get inside the hangar and talk to Sal',
      lines: [
        ['sal', 'Get inside. Quick. Before one of those clowns decides to look at something.'],
        ['sal', 'Sit. You look like something the cat wouldn\'t bother dragging in.'],
        ['you', 'Sal, I didn\'t—'],
        ['sal', 'I know you didn\'t. I have known June Holloway for fifty-seven years. Nobody raised by her robs a bank. They\'d be too busy making sure the teller had eaten.'],
        ['sal', 'Here. The key to my cabin. Up past the canyon, in the pines, where the road gives up. There is a stove, a roof that mostly works, and enough tins to feed an army of one.'],
        ['sal', 'I would fly you up there myself, but they are watching my plane like it owes them money.'],
        ['sal', 'Go the long way. Past the prison, through the desert, up the canyon. Keep your hood up and your head down.'],
        { choice: ['Why are you helping me, Sal?', 'Will you look after Nana?'],
          replies: [
            [['sal', '...'], ['sal', 'Fifty-seven years ago, I left this valley to go and fly. I left June behind. I told myself the sky was more important.'], ['sal', 'I was wrong. I have been wrong about it every single day since. I am not leaving another Holloway on their own when it counts.']],
            [['sal', 'Every single day. She will hate it. She will throw a pan at me. I will take it as a sign of affection.']],
          ] },
        ['sal', 'Now go. And {name}? The sky is still up there. Waiting. It is very patient.'],
      ],
      reward: { money: 100, items: ['medkit'] },
    },
    {
      type: 'goto', at: 'radiotower', text: 'Head east, past the prison, into Sundown Flats', time: 'day',
      hint: 'Stay off the main road near the prison. Keep your hood up.',
      radio: [
        ['milo', 'Bad news. Juno says Vane has put a bounty on you. Ten thousand dollars. Every Grey Coat in the valley is out looking.'],
        ['milo', 'Good news: ten thousand dollars! That\'s a lot! You\'re worth a LOT!'],
        ['milo', '...I\'m not helping, am I? I\'m going to stop talking now. Stopping. Stopped.'],
      ],
    },
    {
      type: 'fight', at: 'radiotower', text: 'Fight off the bounty hunters',
      waves: [
        [{ kind: 'tough', name: 'Bounty hunter', hp: 100 }, { kind: 'tough', name: 'Bounty hunter', hp: 100 }],
        [{ kind: 'tough', name: 'Rook', hp: 220, power: 14, hat: null, acc: 'bandana', color: '#1f2937', cash: 120 }, { kind: 'civilian', name: 'Bounty hunter', hp: 80 }],
      ],
      shouts: [
        [['courier', 'There! The Pancake Bandit! That\'s ten grand, boys!']],
        [['rook', 'Step aside, amateurs. This one\'s mine.']],
      ],
      after: [
        ['*', 'Rook goes down hard in the dust under the radio tower. His phone skitters out of his pocket.'],
        ['*', 'On the screen, a message: "BOUNTY: HOLLOWAY. BRING THEM ALIVE. — V.V."'],
        ['you', 'Alive. Well. That\'s something.'],
      ],
    },
    {
      type: 'goto', at: 'salcabin', text: "Climb up to Sal's cabin in Frost Pines", time: 'sunset',
      hint: 'Up through Red Canyon, into the snow. Keep going.',
      radio: [
        ['juno', 'Holloway. It\'s Juno. Milo gave me this number. Don\'t tell me where you are; they might be listening.'],
        ['juno', 'I\'m going back over everything. The bank, the car, Knox Auto. Vane slipped up somewhere. Men like him always do. They just pay people to clean up after them.'],
        ['juno', 'Stay alive. I\'d hate to have to write your obituary. I would make it far too interesting.'],
      ],
    },
    {
      type: 'enter', at: 'salcabinIn', text: 'Get inside the cabin', time: 'night',
      after: [
        ['*', 'Sal\'s cabin is one room: a stove, a bed with far too many blankets, and photographs on every wall. Planes, mostly.'],
        ['*', 'And one, in a frame by the bed: a young woman with a laugh like sunshine, leaning on the wing of a little yellow plane. On the corner, in faded ink: "June, 1969."'],
        ['you', 'Oh, Sal.'],
      ],
    },
    {
      type: 'hold', verb: 'Light', name: 'stove', icon: '🔥', doneIcon: '✅', hold: 3,
      spots: [{ at: 'salStove' }],
      text: 'Light the stove (hold X)',
      after: [
        ['*', 'The stove catches. The little room fills with orange light and the smell of old pine.'],
        ['*', 'Outside, the snow starts to come down harder. Somewhere out there are helicopters, bounty hunters, and a man with a long purple car.'],
        ['*', 'In here, for tonight, there is just the crackle of the fire and a photograph of your grandmother, laughing.'],
      ],
    },
    {
      type: 'scene',
      sms: { from: 'bruno', text: 'Bruno is free. Bruno is hiding. Bruno is good at hiding. Bruno is bad at texting. Do not worry about Bruno. I will find you. B' },
      lines: [
        ['*', 'Your phone buzzes. An unknown number.'],
        ['*', '"Bruno is free. Bruno is hiding. Bruno is good at hiding. Bruno is bad at texting. Do not worry about Bruno. I will find you. B"'],
        ['you', '...How did he even get this number?'],
        ['*', 'You lie down on Sal\'s bed under nine blankets, with Walter\'s stopped watch on your wrist and a little wooden bird in your hand, and you listen to the snow.'],
        ['you', 'Tomorrow. Tomorrow we fight back.'],
      ],
    },
  ],
  sides: [
    {
      id: 'tin12', title: "Milo's emergency fund", icon: '🥫', unlock: 5,
      steps: [
        {
          type: 'talk', who: 'milo', at: 'treehouse', text: 'Milo remembers something',
          lines: [
            ['milo', 'Oh! OH. Emergency fund! I buried an emergency tin around the treehouse. For emergencies. This is one.'],
            ['milo', 'I don\'t remember where exactly. It was a long time ago. Tuesday. I was very tired.'],
          ],
        },
        {
          type: 'search', item: "Milo's emergency tin", answer: 'random', text: "Find Milo's emergency tin near the treehouse",
          spots: [
            { at: { lm: 'treehouse', dx: -190, label: 'a hollow log' }, verb: 'dig', empty: [['*', 'A hollow log. A very surprised squirrel. Not a tin.']] },
            { at: { lm: 'treehouse', dx: 170, label: 'under a flat rock' }, verb: 'dig', empty: [['*', 'Under the rock: worms, and a single sock. Milo\'s? Probably Milo\'s.']] },
            { at: { lm: 'treehouse', dx: 330, label: 'a fox hole (hopefully empty)' }, verb: 'dig', empty: [['*', 'It is not empty. The fox is not pleased. You apologise to the fox.']] },
          ],
          found: [['*', 'An old biscuit tin. Inside: two hundred dollars, a coupon for a free burger, and a photo of you and Milo aged ten, grinning, with no front teeth between you.']],
          reward: { money: 200 },
        },
      ],
    },
    {
      id: 'sap12', title: "Pruitt's maple trees", icon: '🍁', unlock: 6,
      steps: [
        {
          type: 'talk', who: 'pruitt', at: 'sugarshack', text: 'An old man is waving from the sugar shack',
          lines: [
            ['pruitt', 'You there. Hood. Never seen you before. Good. I don\'t see anybody. Haven\'t read a newspaper since 1983.'],
            ['pruitt', 'The trees tell me everything I need to know. Today they are telling me my taps are blocked and my back is too old.'],
            ['pruitt', 'Three trees. Clear the taps. Hold steady, mind. Sap is like trust: it only flows if you are patient.'],
          ],
        },
        {
          type: 'hold', verb: 'Clear', name: 'maple taps', icon: '🍁', doneIcon: '✅', hold: 2.5,
          text: "Clear the taps on Pruitt's three maple trees (hold X)",
          spots: [{ at: { x: 15340, label: 'a maple tree' } }, { at: { x: 15520, label: 'a maple tree' } }, { at: { x: 16000, label: 'a maple tree' } }],
          cast: { pruitt: 'sugarshack' },
        },
        {
          type: 'talk', who: 'pruitt', at: 'sugarshack', text: 'Tell Pruitt the sap is flowing',
          lines: [
            ['pruitt', 'Hear that? Drip, drip. That is the sound of the best syrup in the valley. June Holloway buys every drop.'],
            ['pruitt', '...You have her chin. Never mind. I haven\'t seen you. Here, take my old canvas coat. Moose-proof. Probably proof against other things too.'],
          ],
          reward: { armor: 40, money: 60 },
        },
      ],
    },
  ],
  collect: {
    name: "Bruno's wooden birds", icon: '🐦', reward: { money: 150 }, flag: 'brunoBirds',
    items: [
      { x: 13920, note: 'A wooden sparrow, left on a fence post. Beautifully carved. Bruno came this way.' },
      { x: 15120, note: 'A robin. Its wings are only half finished. He must have been in a hurry.' },
      { x: 19520, note: 'A tiny owl, balanced on top of a cactus.' },
      { x: 20480, note: 'A hummingbird, so thin you can almost see through it.' },
      { x: 21820, note: 'A crow with a crooked beak. Carved twice as carefully as the others. His favourite, maybe.' },
      { x: 22880, note: 'A seagull. It looks extremely annoyed. Bruno has a sense of humour.' },
      { x: 23920, note: 'A dove. Underneath, scratched in tiny letters: "for the lady in the fire. sorry."' },
    ],
  },
  chatter: {
    milo: [['I\'m not scared. I\'m excited. It\'s a very scared kind of excited.'], ['If anyone asks, you were never here, I was never here, and this treehouse does not exist.']],
    sal: [['Keep your head down and your eyes up. That works for flying, too.']],
    pruitt: [['Haven\'t seen you. Don\'t intend to.']],
  },
  outro: [
    ['*', 'Far below, at the bottom of the valley, the lights of Old Town flicker in the snow-haze. Somewhere down there, a diner with new paint. A grandmother who cannot sleep.'],
    ['*', 'And at the other end of the valley, a purple tower, lit up all night long.'],
    ['you', 'I\'m coming for your book, Victor.'],
  ],
  reward: { money: 300, items: ['medkit'] },
});
