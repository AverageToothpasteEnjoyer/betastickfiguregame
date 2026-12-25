// Chapter 4: Bluebell. Grandpa Walter's old Beetle comes out from under its tarp. Parts from the scrap
// heaps and from right under Knox Auto's nose, a car that starts with Walter's mixtape playing, and
// then, at midnight, a brick through the diner window.
StoryData.add({
  n: 4, id: 'bluebell', title: 'Bluebell',
  quote: '"She is not old. She is vintage. Like me." — Walter Holloway, about his car (and himself)',
  time: 'day',
  start: 'home',
  startFade: 'The next morning…',
  airportPass: true,
  summary: 'Bluebell runs again, and the tape deck still plays Walter\'s mixtape. Then a brick came through the diner window with a note: SELL OR ELSE. One of the men who threw it was carrying a Vane Holdings keycard.',
  cast: {
    nana: 'dinerCounter',
    rosa: 'store',
    gus: 'garageBoss',
  },
  intro: [
    ['*', 'Nana is up before you, as always. On the kitchen table, next to a plate of eggs with a note on it (EAT), is an old shoebox.'],
    ['*', 'Inside: a road map from 1979, a pair of driving gloves, and a photograph of a tall man with a moustache leaning on a small blue car, grinning like he invented it.'],
  ],
  steps: [
    {
      type: 'talk', who: 'nana',
      text: 'Find Nana at the diner',
      lines: [
        ['nana', 'Here.'],
        ['*', 'She puts a key on the counter. It hangs on a faded blue ribbon. The tag says, in square capital letters: BLUEBELL.'],
        ['nana', 'Your grandfather\'s car. A 1979 Beetle, the colour of a robin\'s egg. He called her Bluebell. On bad days, he called her "the other woman".'],
        ['nana', 'She has been under a tarp in Old Harmon\'s barn since the funeral. I could not look at her. And I could not sell her.'],
        ['nana', 'She is yours, if you can wake her up. Milo will help. Milo would help a toaster if it asked nicely.'],
        { choice: ['Nana... are you sure?', "I'll take care of her. I promise."],
          replies: [
            [['nana', 'I am sure that a car is for driving, and that you need one, and that Walter would haunt me if she rusted.'], ['nana', 'So yes. I am sure.']],
            [['nana', 'I know you will. You have his hands. Big, clumsy, careful hands.']],
          ] },
        ['nana', 'Go on. And {name}... if the tape deck still works, do not touch the volume. He had it exactly where he liked it.'],
      ],
    },
    {
      type: 'goto', at: 'harmonbarn', text: "Go to Old Harmon's barn",
      hint: 'At the east end of Harmon Farms, past Sal\'s airstrip.',
      radio: [
        ['milo', 'Nana June just told me. BLUEBELL. Bluebell is coming back. I am coming. I am bringing every tool I own.'],
        ['milo', 'And snacks. Mostly snacks, if I am honest. Tools are heavy.'],
      ],
    },
    {
      type: 'interact', at: 'harmonbarn', verb: 'Pull the tarp off', icon: '🚙',
      text: 'Pull the tarp off Bluebell',
      cast: { milo: { at: { lm: 'harmonbarn', dx: 140 } }, harmon: { at: { lm: 'harmonbarn', dx: -150 } } },
      lines: [
        ['*', 'Dust explodes off the tarp in a great grey cloud. Old Harmon sneezes so hard his hat falls off.'],
        ['*', 'Underneath: Bluebell. Small, round, robin\'s-egg blue, with two flat tyres and a face like she has been waiting for someone to say sorry.'],
        ['*', 'On the dashboard, a pressed daisy, gone brown. In the tape deck, a cassette, still half-played.'],
        ['harmon', 'Walter used to park her right there every Sunday. Came to buy eggs. Stayed three hours. Talked about June the whole time.'],
      ],
    },
    {
      type: 'talk', who: 'milo',
      cast: { milo: { at: { lm: 'harmonbarn', dx: 140 } }, harmon: { at: { lm: 'harmonbarn', dx: -150 } } },
      lines: [
        ['milo', 'Oh, she is beautiful.'],
        ['milo', 'By beautiful I mean she is a disaster. Dead battery. Two flat tyres, two worse tyres. Spark plugs like old teeth. And the fuel pump is just... a rumour.'],
        ['milo', 'Okay. Shopping list. One: a battery. The scrap heaps out at The Works are full of them.'],
        ['milo', 'Two: a fuel pump for a 1979 Beetle. The only place in the valley with old Volkswagen parts is the junk pile behind Knox Auto.'],
        ['you', 'Knox Auto? Never heard of it.'],
        ['milo', 'You have been gone six years. Knox runs the dodgiest garage in the valley, and his boys wear grey caps. So, you know. Do not be seen. His mechanics do not like visitors. They like money and hitting things.'],
        ['milo', 'Three: Gus has tyres. Four: Marty has spark plugs, because Marty has everything, because nobody ever buys anything from Marty.'],
        { choice: ['On it. Back before you finish the snacks.', 'Why do I feel like this is a heist?'],
          replies: [
            [['milo', 'Then you had better be very, very fast.']],
            [['milo', 'Because it is a little bit of a heist. A tiny one. A heist-ette.']],
          ] },
      ],
    },
    {
      type: 'search', item: 'a car battery',
      text: 'Find a working battery in the scrap heaps at The Works',
      hint: 'The Works is at the far west end of the valley, past Vane Tower. Press E at the scrap heaps.',
      cast: { milo: { at: { lm: 'harmonbarn', dx: 140 } } },
      spots: [
        { at: { x: -14230, label: 'a scrap heap' }, verb: 'dig', empty: [['*', 'A battery! No. A lunchbox shaped like a battery. Someone was very confused.']] },
        { at: { x: -14470, label: 'a scrap heap' }, verb: 'dig', empty: [['*', 'Hubcaps, hubcaps and more hubcaps. You could build a hubcap house out here.']] },
        { at: { x: -14660, label: 'a scrap heap' }, verb: 'dig', empty: [['*', 'A battery, but it is leaking something green and making a noise like a sad kettle. You leave it alone.']] },
      ],
      answer: 'random',
      found: [['*', 'Under a sheet of rusty metal: a battery that still has a little life in it. The terminals spark when you wipe them. Good enough.']],
    },
    {
      type: 'stealth', to: { x: -15700, label: 'the junk pile behind Knox Auto' },
      text: 'Sneak past Knox\'s mechanics to the junk pile behind Knox Auto',
      hint: 'Hold S to crouch and creep. Move when they face away. If they turn round while you are close, you are caught.',
      guards: [
        { x0: -14860, x1: -14590, see: 300 },
        { x0: -15520, x1: -15190, see: 300 },
      ],
      spottedText: 'One of Knox\'s mechanics saw you!',
      retry: [['*', '"Hey! Get lost!" You back off before anyone throws a wrench. Try again, slower.']],
      after: [
        ['*', 'Behind Knox Auto, a mountain of old car parts. Most of it looks stolen. Some of it still has the owners\' parking permits on.'],
        ['*', 'You dig out a dusty box marked VW 1975-82. Inside, wrapped in newspaper: a fuel pump.'],
        ['*', 'Through a window you can see into the shop. Two shiny new cars with no plates. A stack of purple envelopes on a desk. A grey cap on a hook.'],
        ['you', 'Fuel pump: got it. Time to go.'],
      ],
    },
    {
      type: 'talk', who: 'marty', at: 'dealershipDoor',
      text: 'Get spark plugs from Marty at Stick Motors',
      lines: [
        ['marty', 'My friend! My favourite customer who has never bought anything! You came back! Is it for the Corolla? It is for the Corolla.'],
        ['you', 'I need spark plugs. For a 1979 Beetle.'],
        ['marty', 'A 1979... Walter\'s Bluebell? You are fixing Bluebell?'],
        ['*', 'Marty\'s eyes go misty. He disappears into the showroom and comes back with a small box, holding it like a baby bird.'],
        ['marty', 'Original Bosch plugs. I have been saving them for twenty years. Walter used to say I was the only honest car salesman in Kravix.'],
        ['marty', 'He was wrong, obviously, but it was a lovely thing to say. One condition: let me put a little Stick Motors sticker on her back window.'],
        { choice: ['Fine. One small sticker.', 'Absolutely not.'],
          flags: ['martySticker', null],
          replies: [
            [['marty', 'YES! Free advertising! She will be the most famous Beetle in the valley! Small sticker. Medium. Small-medium.']],
            [['marty', '...You sound exactly like June. Take them anyway. For Walter.']],
          ] },
      ],
    },
    {
      type: 'deliver', from: { who: 'gus' }, to: { who: 'milo' }, item: 'four tyres', icon: '⭕',
      text: 'Pick up tyres from Gus at the garage', text2: 'Take the tyres to Milo at the barn',
      cast: { milo: { at: { lm: 'harmonbarn', dx: 140 } } },
      pickup: [
        ['gus', 'Bluebell.'],
        ['gus', 'Hmph. Walter bought these tyres off me in 2016. Never got to put them on.'],
        ['gus', 'Take them. No charge. Do not argue. Do not thank me. Go.'],
      ],
      dropoff: [
        ['milo', 'Gus gave you the good tyres? For FREE? Gus once charged me for breathing near his compressor.'],
        ['milo', 'Okay. Battery, fuel pump, plugs, tyres. Now, all I need is a light. It\'s dark in here and my torch is... somewhere in my snacks.'],
      ],
    },
    {
      type: 'hold', verb: 'Hold the torch', name: 'torch', icon: '🔦', doneIcon: '💡', hold: 9,
      spots: [{ at: { lm: 'harmonbarn', dx: 60, label: 'Bluebell' } }],
      text: 'Hold the torch while Milo works (hold X)',
      cast: { milo: { at: { lm: 'harmonbarn', dx: 140 } } },
      radio: [
        ['milo', 'Okay, battery in. Fuel pump... in. Mostly in. In enough. Spanner. No, the other spanner. That is a banana.'],
        ['milo', 'Plugs. Ooh, these are lovely. Marty was right, they do not make them like this anymore. They do not make Marty like that anymore either.'],
        ['milo', 'Tyres... and... done. I think. Either she starts, or she explodes. Both would be very exciting.'],
      ],
    },
    {
      type: 'talk', who: 'milo',
      cast: { milo: { at: { lm: 'harmonbarn', dx: 140 } }, harmon: { at: { lm: 'harmonbarn', dx: -150 } } },
      lines: [
        ['milo', 'Moment of truth. You do it. She is yours.'],
        ['*', 'You turn the key. Bluebell coughs. Splutters. Coughs again, like an old man waking from a nap he did not agree to.'],
        ['*', 'And then she roars. Well. Purrs. Loudly. Harmon\'s hens scatter in every direction.'],
        ['*', 'The tape deck clicks, and a song from 1979 crackles out, mid-chorus, exactly where Walter stopped it.'],
        ['milo', 'She lives! SHE LIVES!'],
        ['harmon', 'Well, I\'ll be. Sounds just like she used to. Walter would\'ve cried.'],
        ['milo', 'I am crying. These are engine-fume tears. Drive her home, {name}. Show Nana June.'],
      ],
      reward: { car: { id: 'beetle', at: { x: 13180 }, color: '#8ecae6', name: 'Bluebell' } },
    },
    {
      type: 'drive', car: 'own', to: 'dinerFront',
      text: 'Drive Bluebell home to the diner',
      hint: 'Walk up to her and press J to get in. A / D to drive, Space to brake.',
      cast: { milo: null, harmon: null },
      radio: [
        ['*', 'The cassette case on the passenger seat says, in Walter\'s handwriting: JUNE\'S FAVOURITES · 1979.'],
        ['*', 'The first song is terrible. A man with a very big voice singing about a very small boat.'],
        ['*', 'You leave the volume exactly where it is.'],
      ],
    },
    {
      type: 'talk', who: 'reyes',
      cast: { reyes: { at: { lm: 'diner', dx: 330 } } },
      text: 'Officer Reyes is waving you down outside the diner',
      lines: [
        ['reyes', 'Licence and registration.'],
        ['you', 'Officer, I was going twelve miles an hour.'],
        ['reyes', 'You were. Downhill. This vehicle is registered to a Walter Holloway. Are you Walter Holloway?'],
        { choice: ["He's my grandfather. Was.", 'Do I look like a Walter?'],
          replies: [
            [['reyes', '...I know. I\'m sorry. That was a bad joke. I make bad jokes when I don\'t know what to say.']],
            [['reyes', 'Everyone looks a bit like a Walter in a Beetle.']],
          ] },
        ['reyes', 'He fixed my bike when I was eight. Chain came off right outside the diner. He fixed it, gave me a pancake, told me to "pedal like the wind, kid".'],
        ['reyes', 'I pedalled straight into a hedge.'],
        ['reyes', 'Get her registered at Town Hall this week. And {name}? Drive carefully. Some people in this town would love an excuse to take her off you.'],
      ],
    },
    {
      type: 'talk', who: 'nana', at: 'dinerFront', time: 'sunset',
      text: 'Show Nana what you did',
      cast: { reyes: null },
      lines: [
        ['*', 'Nana comes out of the diner wiping her hands on her apron. She stops in the doorway, and goes very still.'],
        ['nana', '...Oh.'],
        ['nana', 'Oh, look at her.'],
        ['*', 'She walks slowly round the car, touching the roof, the door handle, the little dent in the bumper.'],
        ['nana', 'He taught me to drive in this car. 1980. I put us in a ditch on the way to Gull Point and he laughed so hard he got the hiccups.'],
        ['nana', 'He said, "June, you drive like you cook. Fast, and with total confidence, and you always end up somewhere interesting."'],
        ['*', 'She opens the passenger door and sits down, just for a moment, with her hands in her lap.'],
        ['nana', 'Thank you, sweetheart. I mean it. You do not know what this... Well. You do. I can tell you do.'],
        ['nana', 'Now go home and sleep. I will lock up. I want to sit here a minute.'],
      ],
    },
    {
      type: 'sleep', caption: 'Midnight…', wake: 'night',
      text: 'Go home to bed (press E at your bed)',
      cast: { nana: 'home' },
    },
    {
      type: 'scene',
      cast: { nana: { at: { lm: 'diner', dx: 190 } } },
      lines: [
        ['*', 'CRASH.'],
        { sfx: 'boom' }, { shake: 6 },
        ['*', 'Breaking glass. Tyres squealing. You are out of bed and through the door before you are awake.'],
        { fade: 'You run outside…', hold: 1.2, tp: 'dinerFront' },
        ['*', 'The front window of June\'s Diner is a jagged hole. On the floor inside, among the glass: a brick, with a sheet of paper tied round it.'],
        ['*', 'SELL OR ELSE.'],
        ['*', 'At the end of the street, a dark car with no lights on is pulling away. Two grey caps in the front seats.'],
        ['nana', '{name}! Don\'t you dare! Don\'t you— oh, you are going to anyway, aren\'t you.'],
        ['nana', 'Then take Bluebell and BE CAREFUL.'],
      ],
    },
    {
      type: 'chase', path: [560, -2600, -6400, -10200, -13200, -14650], speed: 360, escape: 2100, wake: 900,
      target: { name: 'the vandals', car: 'civic', color: '#26262b' },
      text: 'Chase the car that threw the brick', fightText: 'Deal with the vandals',
      hint: 'Jump in Bluebell (J) and follow. Ram them, or stay right on their bumper, to make them stop.',
      cast: { nana: { at: { lm: 'diner', dx: 190 } } },
      caught: [
        ['*', 'The dark car skids to a stop outside Knox Auto. Two men in grey caps pile out, one of them still holding a second brick.'],
        ['courier', 'You followed us? In THAT? It sounds like a hairdryer!'],
      ],
      enemies: [
        { kind: 'tough', name: 'Brick Thrower', hp: 95, power: 10 },
        { kind: 'tough', name: 'Grey Coat', hp: 80, power: 9 },
      ],
      after: [
        ['*', 'The Brick Thrower scrambles back into the car and it screeches off into the dark, one headlight and no dignity.'],
        ['*', 'Something is lying on the road where he fell. A plastic card on a lanyard.'],
        ['*', 'VANE HOLDINGS · ACCESS: LEVEL 1 · Vane Tower, Vane Strip.'],
        ['you', 'Sell or else. Signed, Victor Vane.'],
      ],
      flag: 'hasKeycard',
    },
    {
      type: 'hold', verb: 'Board up', name: 'broken windows', icon: '🔨', doneIcon: '✅', hold: 3,
      text: 'Help board up the diner\'s broken windows (hold X)',
      spots: [{ at: { lm: 'diner', dx: -95, label: 'the broken window' } }, { at: { lm: 'diner', dx: 95, label: 'the broken window' } }],
      cast: { nana: { at: { lm: 'diner', dx: 190 } }, milo: { at: { lm: 'diner', dx: 250 } }, rosa: { at: { lm: 'diner', dx: 300 } } },
      before: [
        ['milo', 'I heard. Everyone heard. Mrs. Abernathy\'s cat heard, and she has never cared about anything.'],
        ['milo', 'I brought planks. Rosa brought a casserole.'],
        ['rosa', 'I bring a casserole to everything. Births, deaths, vandalism. Casserole is how this town says "I am furious on your behalf".'],
        ['nana', 'Boards on the windows, then. Just until the glazier comes.'],
      ],
      flag: 'dinerBoarded',
      after: [
        ['*', 'When the last board is up, June\'s Diner looks like it has two black eyes.'],
        ['nana', 'Fifty years. Floods, the recession, the year the grill caught fire twice. Nobody ever threw a brick at us.'],
        ['milo', 'We\'ll get the glass fixed, Nana June. First thing.'],
        ['nana', 'Glass, yes. Glass is easy.'],
      ],
    },
  ],
  sides: [
    {
      id: 'martyrace', title: "Marty's lucky hat", icon: '🏁', unlock: 10,
      steps: [
        {
          type: 'talk', who: 'marty', at: 'dealershipDoor',
          lines: [
            ['marty', 'Bluebell is on the road! Wonderful! Terrible news for my sales, but wonderful!'],
            ['marty', 'Here is a proposal. You, Bluebell. Me, a Camaro SS. Out to Harbor Park and back. If you win, I give you a hundred and fifty dollars.'],
            ['marty', 'If I win, you come to the showroom and let me tell you about finance plans. For one whole hour.'],
            ['you', 'That is the scariest bet anyone has ever offered me.'],
          ],
        },
        {
          type: 'race', start: 'dealershipDoor', checkpoints: [-3200, -5600, -2600, 500], limit: 62, by: 'car', name: "Marty's challenge",
          rival: { car: 'camaro', color: '#c0392b', name: 'Marty', time: 39 },
          text: 'Line up outside Stick Motors in a car for Marty\'s race',
          hint: 'Out to the park, then turn round (brake, then drive the other way) and back.',
          after: [['marty', 'Beaten by a 1979 Beetle! In my own Camaro! I am going to have to lie about this for the rest of my life.']],
        },
        {
          type: 'talk', who: 'marty', at: 'dealershipDoor', text: 'Collect your winnings from Marty',
          lines: [
            ['marty', 'A deal is a deal. Here. And off the record? Walter would have done a little dance. He did a little dance every time he beat me.'],
            ['marty', 'He beat me every time.'],
          ],
          reward: { money: 150 },
        },
      ],
    },
    {
      id: 'piptall', title: 'Tall Things of Kravix', icon: '📷', unlock: 3,
      steps: [
        {
          type: 'talk', who: 'pip', at: { lm: 'diner', dx: 280 },
          lines: [
            ['pip', 'I have a school project. "Tall Things of Kravix". I need photos of the two tallest fun things.'],
            ['pip', 'The ferris wheel, and the lighthouse. Vane Tower is taller, but Ms. Finch says it does not count because it is "rude".'],
            ['pip', 'Mum says I can\'t go to the lighthouse on my own because of the sea. And sharks. There are no sharks. But she says "you never know".'],
          ],
        },
        { type: 'snap', at: { lm: 'ferriswheel', dx: 260, label: 'a good spot to see the ferris wheel' }, subject: 'the ferris wheel', radius: 140 },
        { type: 'snap', at: { lm: 'lighthouse', dx: 420, label: 'a good spot to see the lighthouse' }, subject: 'the lighthouse', radius: 160 },
        {
          type: 'talk', who: 'pip', at: { lm: 'diner', dx: 280 }, text: 'Bring Pip the photos',
          lines: [
            ['pip', 'These are SO good. The lighthouse one looks like it is about to say something.'],
            ['pip', 'I am going to get an A. Or a B. Or a sticker. Ms. Finch gives stickers to everybody, so I will definitely get a sticker.'],
            ['pip', 'Here. My mum said to give you this for helping. She said, "Don\'t argue with Pip, he will win."'],
          ],
          reward: { money: 60, items: ['soda'] },
        },
      ],
    },
    {
      id: 'scarecrow', title: "Old Harmon's scarecrow", icon: '🌾', unlock: 4,
      steps: [
        {
          type: 'talk', who: 'harmon', at: { lm: 'harmonbarn', dx: -150 },
          lines: [
            ['harmon', 'The crows have been at my scarecrow again. Pulled his head clean off. Walter built that scarecrow, you know. In 1988.'],
            ['harmon', 'He gave it June\'s old sun hat, to make her laugh. Would you stuff him back together? He\'s out by the strip.'],
          ],
        },
        {
          type: 'hold', verb: 'Mend', name: 'scarecrow', icon: '🧑‍🌾', doneIcon: '✅', hold: 4,
          text: 'Mend the scarecrow by the airstrip (hold X)',
          spots: [{ at: { x: 11330, label: 'the scarecrow' } }],
        },
        {
          type: 'talk', who: 'harmon', at: { lm: 'harmonbarn', dx: -150 }, text: 'Tell Old Harmon the scarecrow is fixed',
          lines: [
            ['harmon', 'Good as new! Better. You gave him a smile. Walter always forgot the smile.'],
            ['harmon', 'Here. A little something, and a dozen eggs for June. Mind, these ones are allowed to crack.'],
          ],
          reward: { money: 70, items: ['water'] },
        },
      ],
    },
  ],
  collect: {
    name: "Walter's cassette tapes", icon: '📼', reward: { money: 220 },
    items: [
      { x: 2480, note: '"June\'s Favourites, Vol. 2". Every song is somehow about pancakes.' },
      { x: 11390, note: '"Driving Music". Every song is about cars, and slightly wrong about cars.' },
      { x: 14420, note: '"For the Grandbaby". Lullabies, sung by Walter. Off-key. Perfect.' },
      { x: -17660, note: '"Sea Shanties for Bad Days". He had a lot of bad days in 1999. He sang through all of them.' },
      { at: { lm: 'hospital', inside: true, floor: 1, dx: 130, label: 'upstairs at St. Agnes' }, note: '"Hospital Mix". Made for his last stay. Side B is just Nana talking to him. You stop the tape.' },
      { at: { lm: 'vanetower', inside: true, floor: 2, dx: -170, label: 'inside Vane Tower' }, note: '"Walter vs. The Bank, 1999". Him shouting at a loan officer. What is this doing inside Vane Tower?' },
      { x: -19720, note: '"Beach Day, 2003". You can hear a very small you laughing in the background.' },
    ],
  },
  chatter: {
    nana: [['Do not drive her in the rain. She sulks.'], ['If you hear a squeak from the back left wheel, that is normal. Walter said it was "her little song".']],
    gus: [['Hmph. Bluebell.', 'Check her oil. Every week. I will know if you don\'t.']],
    rosa: [['A brick! In Old Town! I have not been this angry since they discontinued my shampoo.']],
  },
  outro: [
    ['*', 'You cannot sleep. At three in the morning you go downstairs for water.'],
    ['*', 'Nana is at the kitchen table in her dressing gown. In front of her: a calculator, a stack of letters with purple V\'s on them, and a cold cup of tea.'],
    ['*', 'She does not look up.'],
    ['nana', 'Sit down, sweetheart.'],
    ['nana', 'Tomorrow, you and I need to talk. Properly. No more junk mail.'],
  ],
  reward: { money: 300 },
});
