// Chapter 6: Street Money. Knox's night races for cash: three of them, each faster and meaner, the last
// one against Knox himself through the whole valley. Then you carry the first payment to Vane Tower by
// hand, climb to the penthouse, and Victor Vane makes you an offer. And asks about Nana's heart.
StoryData.add({
  n: 6, id: 'streetmoney', title: 'Street Money',
  quote: '"Fast is fine. Accurate is better. Bluebell is neither, but she is very determined." — Milo',
  time: 'day',
  start: 'home',
  startFade: 'Saturday…',
  airportPass: true,
  summary: 'You beat Knox\'s whole crew in a 1979 Beetle and paid Vane his first two thousand dollars, with his own money. He offered you fifty thousand to betray Nana. Then he asked about her heart.',
  people: {
    dash: { name: 'Dash', color: '#374151', hat: '#4b5563', voice: 300, face: '🏎️', hue: 0 },
    vex: { name: 'Vex', color: '#7f1d1d', hat: '#4b5563', voice: 280, face: '🔥', hue: 0 },
    receptionist: { name: 'Receptionist', color: '#475569', acc: 'glasses', voice: 520, face: '💁', hue: 270 },
  },
  cast: {
    nana: 'dinerCounter',
    milo: 'garage',
    gus: 'garageBoss',
    rosa: 'store',
  },
  intro: [
    ['*', 'Saturday. There is a flyer under Bluebell\'s windscreen wiper. Black paper, silver ink.'],
    ['*', 'THE WORKS · MIDNIGHT · THREE RACES · WINNER TAKES ALL. No address. Nobody in Kravix needs one.'],
  ],
  steps: [
    {
      type: 'talk', who: 'milo',
      text: 'Talk to Milo at Stick Garage',
      lines: [
        ['milo', 'Tonight is the night. The races. Knox\'s races. I have not slept. I have had four coffees and a sandwich that I think was mostly coffee.'],
        ['milo', 'Okay. Here is the thing. Bluebell is a 1979 Beetle. Knox drives a Supra. A Supra is basically a rocket that pays taxes.'],
        ['milo', 'But. BUT. I have been up all night with the manual and a torch, and I think I can get a little more out of her. A little. Like, a hair dryer\'s worth.'],
        { choice: ["You don't have to come tonight.", 'I need my pit crew.'],
          replies: [
            [['milo', 'Are you joking? You think I am letting you race Knox without me? Who would tell you to brake?'], ['you', 'I know how to brake.'], ['milo', 'Who would tell you WHEN?']],
            [['milo', 'Pit crew. Pit. Crew. I am going to make a badge. I am going to make two badges. One for me, one for my spare badge.']],
          ] },
        ['milo', 'Bring her round the front of the garage. Let\'s see what she\'s hiding.'],
      ],
    },
    {
      type: 'drive', car: 'own', to: 'garageDoor',
      text: 'Bring Bluebell to the front of Stick Garage',
      hint: 'Press J beside Bluebell to get in.',
    },
    {
      type: 'hold', verb: 'Tune', name: 'parts of Bluebell', icon: '🔧', doneIcon: '✅', hold: 3,
      text: 'Help Milo tune Bluebell: engine, exhaust and tyres (hold X)',
      cast: { milo: { at: { shop: 'garage', dx: -250 } } },
      spots: [
        { at: { shop: 'garage', dx: -100, label: 'the engine' } },
        { at: { shop: 'garage', dx: -180, label: 'the exhaust' } },
        { at: { shop: 'garage', dx: 95, label: 'the tyres' } },
      ],
      radio: [
        ['milo', 'Engine first. Hold it steady. If it bites you, it likes you.'],
        ['milo', 'Exhaust. Lovely. She sounds less like a hair dryer now. More like a very angry hair dryer.'],
        ['milo', 'Tyres. Pump them up hard. Hard tyres, fast car. That is science. I think. Gus told me, so it is either science or a joke.'],
      ],
      after: [
        ['milo', 'There. She will not win a drag race against anything with a spoiler. But on corners, on turns, when you have to brake and swing round?'],
        ['milo', 'Nothing in this valley handles like Bluebell. Walter made sure of that. Remember: you win races on the turns.'],
      ],
    },
    {
      type: 'talk', who: 'gus',
      text: 'Gus wants a word before you go',
      lines: [
        ['gus', 'Hmph.'],
        ['gus', 'Knox\'s races. People get hurt at Knox\'s races. Cars go in the harbour. People go in after them.'],
        ['gus', 'Walter raced, once. 1981. Came second. Said it was the best night of his life and he never wanted to do it again.'],
        ['*', 'He puts a first aid kit in your hands. It is very old. It has a sticker on it that says WALTER in faded marker.'],
        ['gus', 'His. Bring it back. Bring yourself back. In that order.'],
      ],
      reward: { items: ['medkit'] },
    },
    {
      type: 'goto', at: { x: -14200, label: 'the starting line at The Works' }, by: 'car', radius: 160,
      text: 'Drive to the starting line at The Works',
      hint: 'The Works is at the west end of the valley, past Vane Tower.',
      before: [{ fade: 'Midnight.', hold: 1.6, set: { time: 'night' } }],
      cast: { milo: null },
      radio: [
        ['milo', 'I am in the van behind you. It is Gus\'s van. Gus does not know. Please do not tell Gus.'],
        ['milo', 'Wow, look at the Strip at night. All those lights. Every one of them paid for by somebody\'s house.'],
      ],
    },
    {
      type: 'talk', who: 'knox', at: { x: -14380, label: 'Knox' },
      cast: { milo: { at: { x: -14080 } }, dash: { at: { x: -14470 } }, vex: { at: { x: -14540 } } },
      lines: [
        ['*', 'The Works at midnight: headlights, engines, music thumping out of a car with no wheels. Thirty people in grey caps, all turning to look at the little blue Beetle.'],
        ['*', 'Somebody laughs. Then everybody does.'],
        ['knox', 'Grandma\'s Pancake! You came! And you brought... is that a car, or a hat?'],
        ['knox', 'Rules. Three races. You race my crew, then you race me. Checkpoints, no shortcuts, no crying.'],
        ['knox', 'Win, and the pot is yours. Lose, and you buy everybody breakfast. At June\'s. Full price.'],
        { choice: ["Let's race.", 'Why do you work for Vane, Knox?'],
          replies: [
            [['knox', 'Love the energy. Hate the car.']],
            [['knox', 'Because Vane pays, and the sea does not care how you got your boat.'], ['knox', 'Also, he gave me a garage when I was sixteen and nobody else would give me a job. People are complicated, Pancake.']],
          ] },
        ['knox', 'First up: the Harbor Run. Dash. Out along the docks to the lighthouse. Line up at the start.'],
        ['dash', 'This is going to be embarrassing for you. And for your car. Mostly for your car.'],
      ],
    },
    {
      type: 'race', start: { x: -14300, label: "Knox's starting line" }, checkpoints: [-16000, -18000, -19700, -20250], limit: 45, by: 'car', name: 'Race 1: The Harbor Run',
      rival: { car: 'civic', color: '#26262b', name: 'Dash', time: 21 },
      text: 'Race 1: line up in your car at Knox\'s starting line',
      hint: 'Stop at the start gate and wait for GO. Hit every checkpoint. Finish by the lighthouse.',
      cast: { knox: { at: { x: -14450 } }, milo: { at: { x: -14080 } } },
      after: [
        ['dash', 'That car should not go that fast. That car should not go at ALL.'],
        ['you', 'She\'s vintage.'],
      ],
      reward: { money: 400 },
    },
    {
      type: 'talk', who: 'knox', at: { x: -20080, label: 'Knox, by the lighthouse' },
      cast: { vex: { at: { x: -20180 } } },
      lines: [
        ['knox', 'Huh. Dash. Beaten by a Beetle. You will never live this down, Dash. I am going to make sure of it.'],
        ['knox', 'Race two. Vex. From here, all the way back along the coast to the Strip. Vex does not brake. Vex has never braked. Vex thinks brakes are a rumour.'],
        ['vex', 'I heard about your little brick, Pancake. Shame about the window.'],
        { choice: ['Was that you?', "Talk is cheap. Let's go."],
          replies: [
            [['vex', 'Me? I don\'t throw bricks. I throw cars.']],
            [['vex', 'Everything in this valley is cheap. Except Old Town. Old Town is about to get very expensive.']],
          ] },
      ],
    },
    {
      type: 'race', start: { x: -19960, label: 'the start by the lighthouse' }, checkpoints: [-18000, -16000, -14100, -12300], limit: 50, by: 'car', name: 'Race 2: The Coast Road',
      rival: { car: 'mustang', color: '#c0392b', name: 'Vex', time: 23 },
      text: 'Race 2: line up by the lighthouse',
      hint: 'A long straight back east. Keep it flat out and do not hit the traffic.',
      cast: { knox: { at: { x: -20080 } } },
      after: [
        ['vex', '...'],
        ['vex', 'You cheated. You must have. Nobody beats Vex. Vex is unbeatable. I am Vex.'],
      ],
      reward: { money: 500 },
    },
    {
      type: 'talk', who: 'knox', at: { x: -12160, label: 'Knox, on Vane Strip' },
      cast: { milo: { at: { x: -11900 } } },
      lines: [
        ['*', 'Knox is leaning on a black Supra under the purple lights of Vane Tower. He is not laughing any more.'],
        ['knox', 'Okay. You can drive. Walter Holloway\'s grandkid can actually drive.'],
        ['knox', 'My boss likes to keep an eye on talent. He is watching tonight, you know. Up there. Top floor.'],
        ['*', 'High above, behind the glass at the top of Vane Tower, a single light is on.'],
        ['knox', 'Last race. You and me. The Big One. Out to the lighthouse, then back across the whole valley. Midtown, the park, finish in your own street.'],
        ['knox', 'Win, and you take everything. Lose, and I take everything you won tonight. Fair?'],
        ['milo', 'That is not fair! That is the opposite of fair! That is... raffle maths!'],
        ['knox', 'Line up, Pancake.'],
      ],
    },
    {
      type: 'race', start: { x: -12150, label: 'the start on Vane Strip' }, checkpoints: [-16000, -20100, -14000, -9000, -5500, -1000], limit: 130, by: 'car', name: 'Race 3: The Big One',
      rival: { car: 'supra', color: '#15151a', name: 'Knox', time: 82 },
      text: 'Race 3: the Big One against Knox. Line up on Vane Strip',
      hint: 'Out to the lighthouse, brake hard, swing round, then all the way east through Midtown and the park to Old Town.',
      cast: { milo: { at: { x: -11900 } } },
      radio: [
        ['milo', 'Turn round at the lighthouse! Brake, then go the other way! You win on the turns! Walter\'s rule!'],
        ['milo', 'Okay he is ahead, he is ahead, he has a SUPRA, but you have BLUEBELL, and Bluebell has... heart. And a cassette player.'],
      ],
      after: [
        ['*', 'You cross the line outside Rosa\'s store half a second ahead of the Supra, horn blaring. Lights come on all along the street. People lean out of windows in their pyjamas.'],
        ['*', 'Somebody cheers. Then the whole street does. Rosa is banging a saucepan with a ladle.'],
        ['*', 'Knox gets out of his car. For a moment he just stands there. Then he laughs, a real laugh, and throws you a fat roll of cash.'],
        ['knox', 'You know where that money is going, right? Straight to Vane Tower. It is his money. You are paying him with his own money.'],
        ['knox', 'Spend it there anyway, Pancake. I would hate for you to lose your grandmother\'s house over something as silly as pride.'],
        ['knox', 'See you around.'],
      ],
      reward: { money: 800 },
    },
    {
      type: 'sleep', caption: 'Sunday morning…', wake: 'day',
      text: 'Go home and sleep (press E at your bed)',
      cast: { nana: 'home', milo: null },
    },
    {
      type: 'talk', who: 'nana',
      text: 'Talk to Nana at the diner',
      lines: [
        ['nana', 'Rosa says you won a race at two o\'clock this morning. In Bluebell. On my street. In front of Mrs. Abernathy\'s cat.'],
        ['nana', 'Duchess has not slept since. Neither has Mrs. Abernathy.'],
        ['nana', 'And there is one thousand seven hundred dollars on my kitchen table. Where did it come from, {name}?'],
        { choice: ['Street racing. For Knox. I won.', 'I won a... cooking competition?'],
          flags: ['toldNanaRacing', 'liedToNana'],
          replies: [
            [['nana', '...'], ['nana', 'Your grandfather did that once. 1981. He came second and I did not speak to him for a week.'], ['nana', 'I am very angry with you. I am also very, very proud. Do not tell me which one is winning.']],
            [['nana', 'At two in the morning.'], ['you', 'It was a very competitive competition.'], ['nana', 'You have never been able to lie to me, sweetheart. Not since you were four and hid my car keys in the soup.'], ['nana', 'I am not going to ask. Just promise me you will not do it again.'], ['you', '...I promise.'], ['nana', 'That was also a lie. Lovely. We are making progress.']],
          ] },
        ['nana', 'The first payment is due tomorrow. Two thousand dollars. He wants it brought to his tower by hand. By family.'],
        ['nana', 'I will not go up there. I will not stand in that man\'s building and say thank you.'],
        ['you', 'Then I\'ll go.'],
        ['nana', 'Take the money. Look him in the eye. And come straight home.'],
      ],
    },
    {
      type: 'pay', who: 'receptionist', at: 'vanelobby', amount: 2000, label: 'Vane Holdings: loan payment',
      text: "Pay $2,000 at the Vane Tower reception desk",
      hint: 'Short? Work a shift, or try the side jobs. Vane Tower is the tall purple building on Vane Strip.',
      short: [['receptionist', 'Two thousand dollars, exactly. Not a penny less. Mr. Vane is very particular about pennies. He owns a lot of them.']],
      lines: [
        ['receptionist', 'Two thousand dollars. Exactly. Lovely. I will write you a receipt.'],
        ['receptionist', 'Oh. Mr. Vane would like to see you. Personally. In the penthouse.'],
        ['receptionist', 'You will have to take the stairs. The lift is for Vane Holdings employees only. It is very nice. It has a fountain in it.'],
      ],
    },
    {
      type: 'enter', at: 'vaneoffice',
      text: "Climb the stairs to Vane's penthouse (the top floor)",
      hint: 'Seven flights. Press X at each staircase.',
      cast: { vane: { at: { lm: 'vanetower', inside: true, floor: 7, dx: -10 } } },
    },
    {
      type: 'talk', who: 'vane',
      cast: { vane: { at: { lm: 'vanetower', inside: true, floor: 7, dx: -10 } } },
      lines: [
        ['*', 'The penthouse is all glass and purple carpet. The whole valley is spread out below the windows: the docks, the park, the little roofs of Old Town, and the mountains beyond.'],
        ['vane', 'Ah. Come in. Mind the carpet. It was flown in from somewhere. I forget where. Somewhere with goats.'],
        ['vane', 'Two thousand dollars, delivered by hand. You are very conscientious. June raised you well. Eventually.'],
        ['vane', 'You do know where that money came from? Knox\'s races. Which I own. You have just paid me with my own money.'],
        ['vane', 'I find that very satisfying. Like a snake eating its own tail. A rich snake. In a lovely suit.'],
        ['vane', 'Let me be direct. I like you. You are stubborn, resourceful, and you photograph very well.'],
        ['*', 'He slides a photo across the desk. It is you, crouched behind the containers at the docks, holding a camera.'],
        ['vane', 'Dennis is not as stupid as he looks. Nobody could be.'],
        ['vane', 'So. An offer. Come and work for me. Head of Community Relations. Fifty thousand dollars. Today. In cash.'],
        ['vane', 'All you have to do is help June see sense. She sells. She moves somewhere warm, with a garden, and she never lifts a spatula again.'],
        { choice: ['No.', 'Go to hell, Victor.', 'Fifty thousand dollars?'],
          flags: [null, null, 'heardVaneOut'],
          replies: [
            [['vane', 'Just "no". How refreshing. Most people make a speech.']],
            [['vane', 'I own a hotel there. The views are lovely.']],
            [['vane', 'I thought that might get your attention.'], ['you', "...No. I just wanted to hear you say it twice, so I'd remember the exact moment I said no."], ['vane', 'Ha! Oh, you are good. You are wasted on pancakes.']],
          ] },
        ['vane', 'Everyone has a price, {name}. Yours just has not come up yet. It will.'],
        ['vane', 'Oh, and do give June my regards. How is her heart these days?'],
        ['you', 'Her... heart?'],
        ['vane', 'I hear it is very... delicate.'],
        ['*', 'He smiles. It is the worst smile you have ever seen.'],
        ['vane', 'Do take the stairs. They are very good for the heart.'],
      ],
    },
    {
      type: 'talk', who: 'stroud', at: { lm: 'vanetower', dx: 180, label: 'outside Vane Tower' },
      text: 'Leave Vane Tower',
      cast: { vane: null },
      lines: [
        ['*', 'Outside, a police car is parked across the pavement. Chief Stroud is leaning on it, eating a doughnut. Of course he is.'],
        ['stroud', 'Well, well. The famous racer. The famous photographer.'],
        ['stroud', 'You know, kid, there were a lot of complaints about noise on Old Town Road last night. Speeding. Reckless driving. Very dangerous.'],
        ['stroud', 'I could write you up for that. I could take that little blue car off you. Impound it. Crush it into a nice little cube.'],
        { choice: ['Try it.', 'Enjoy your doughnut, Chief. And your envelope.'],
          replies: [
            [['stroud', 'Oh, I won\'t. Not today. Today I am just giving friendly advice.']],
            [['stroud', '...'], ['stroud', 'You want to be very careful what you say about envelopes, kid. Envelopes have a way of getting lost. People too.']],
          ] },
        ['stroud', 'Drive carefully. Bad things happen on these roads at night.'],
      ],
    },
  ],
  sides: [
    {
      id: 'vexrematch', title: "Vex's rematch", icon: '🔥', unlock: 11,
      steps: [
        {
          type: 'talk', who: 'vex', at: { x: -1300, label: 'Vex, in Old Town' }, text: 'Vex wants a rematch in Old Town',
          lines: [
            ['vex', 'Pancake. You and me. Again. Daylight. No excuses.'],
            ['vex', 'From here to the park fountain. Three hundred dollars says I win.'],
            ['vex', 'I have been practising braking. I braked twice this morning. It was horrible.'],
          ],
        },
        {
          type: 'race', start: { x: -1250, label: "Vex's start line" }, checkpoints: [-3600, -6000], limit: 30, by: 'car', name: "Vex's rematch",
          rival: { car: 'mustang', color: '#c0392b', name: 'Vex', time: 15 },
          text: "Line up next to Vex's Mustang for the rematch",
          after: [['vex', 'AGAIN? In a BEETLE? I am selling my car. I am buying a bicycle. I am becoming a monk.']],
        },
        {
          type: 'talk', who: 'vex', at: { lm: 'fountain', dx: 120 }, text: 'Collect your $300 from Vex at the fountain',
          lines: [
            ['vex', 'Here. Three hundred. Take it before I change my mind.'],
            ['vex', 'And Pancake? Watch Stroud. He has been asking Knox about you. Knox does not like it. Neither do I.'],
          ],
          reward: { money: 300 },
        },
      ],
    },
    {
      id: 'gusnight', title: "Gus's Sunday shift", icon: '🔩', unlock: 12,
      steps: [
        {
          type: 'talk', who: 'gus',
          lines: [
            ['gus', 'Hmph. You brought the first aid kit back.'],
            ['gus', 'Sunday shift. Double pay. Milo is asleep under a car. Do not wake him. He talks in his sleep, and it is worse than when he is awake.'],
          ],
        },
        { type: 'shift', job: 'mechanic', count: 1, hire: true, text: 'Work one Sunday shift at Stick Garage' },
        {
          type: 'talk', who: 'gus', text: 'Collect your Sunday bonus from Gus',
          lines: [
            ['gus', 'Adequate.'],
            ['gus', 'Here. Sunday bonus. For the jar. Do not tell June it came from me.'],
          ],
          reward: { money: 120 },
        },
      ],
    },
    {
      id: 'rosaraffle', title: "Rosa's raffle", icon: '🎟️', unlock: 12,
      steps: [
        {
          type: 'talk', who: 'rosa',
          lines: [
            ['rosa', 'A raffle! For June\'s jar! First prize: a whole pie. Second prize: two pies. Third prize: Tony has to say pizza is not a pie.'],
            ['rosa', 'Sell these tickets to Marty, Tony and Mrs. Abernathy. They will all say no, and then they will all say yes. Eye contact, remember.'],
          ],
        },
        {
          type: 'rounds', item: 'raffle tickets', icon: '🎟️',
          text: 'Sell raffle tickets to Marty, Tony and Mrs. Abernathy',
          cast: { marty: 'dealershipDoor', tony: 'pizzeriaDoor', abernathy: { at: { x: -1700, label: "Mrs. Abernathy's gate" } } },
          stops: [
            { who: 'marty', lines: [['marty', 'A raffle? I will take ten! Is there a car in it? There should be a car in it. I could donate a car. A small one. A very small one. A toy.']] },
            { who: 'tony', lines: [['tony', 'Third prize is WHAT? I will buy every ticket just to make sure I win it and nobody ever makes me say it.']] },
            { who: 'abernathy', lines: [['abernathy', 'Two tickets, please. One for me and one for Duchess. If she wins, she wants the pie. She will not share.']] },
          ],
        },
        {
          type: 'talk', who: 'rosa', text: 'Bring the raffle money to Rosa',
          lines: [
            ['rosa', 'All sold! Even Marty? Marty never buys anything. Marty is the only salesman in the world who has never bought anything.'],
            ['rosa', 'Here, sweetheart, a cut for the runner. Now go and have a nap. You look like a raffle ticket somebody sat on.'],
          ],
          reward: { money: 90 },
        },
      ],
    },
  ],
  collect: {
    name: 'Lost hubcaps', icon: '💿', reward: { money: 300 },
    items: [
      { x: -14560, note: 'A chrome hubcap with a skull painted on it. Very scary. Slightly dented.' },
      { x: -17880, note: 'Off something expensive. It still smells faintly of someone else\'s money.' },
      { x: -19480, note: 'Half buried in the sand at Gull Point. A crab has moved in. You let it keep its house.' },
      { x: -12520, note: 'Right under Vane Tower. Gold-plated. Of course it is.' },
      { x: -9420, note: 'Outside the hospital. Somebody took a corner very fast.' },
      { at: { lm: 'chopshop', inside: true, dx: 130, label: 'inside Knox Auto' }, note: 'A whole stack of them inside Knox Auto, still with stolen-car stickers. You take one for evidence. And for your collection.' },
      { at: { lm: 'warehouse13', inside: true, dx: 170, label: 'inside Warehouse 13' }, note: 'On a pallet marked FRAGILE · VANE HOLDINGS. Under the hubcap: a crate of purple envelopes.' },
    ],
  },
  chatter: {
    milo: [['I made the badges. PIT CREW. And one that says PIT CREW (SPARE).'], ['Every time you turned at the lighthouse my heart did a little loop the loop.']],
    nana: [['Do not tell me what Victor said. Not yet. Let me finish my coffee first.']],
    gus: [['Hmph. Walter came second in 1981.', 'You came first. Do not let it go to your head. It is already a big head.']],
  },
  outro: [
    ['*', 'You drive home slowly, the radio off, Vane\'s voice going round and round in your head.'],
    ['*', 'How is her heart these days.'],
    ['*', 'At the diner, Nana is flipping pancakes and singing along to the radio, badly, at full volume.'],
    ['you', 'Nana. Is your heart okay?'],
    ['nana', 'My heart? My heart is cast iron, sweetheart. Like my best pan. What a question.'],
    ['nana', 'Now sit down and eat something. You look like you have been up a tower.'],
    ['*', 'She laughs, and turns back to the grill. But just for a second, before she turned, you saw her hand go to her chest.'],
  ],
  reward: { money: 400 },
});
