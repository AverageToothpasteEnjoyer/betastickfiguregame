// Chapter 3: Thunder Pancakes. Four ingredients from four corners of the valley, a grumpy hermit,
// a runaway flock, a fragile basket of eggs (and a note signed "S."), the Pancake Festival, and the
// first time Victor Vane says his plan out loud. It ends at Grandpa Walter's grave.
StoryData.add({
  n: 3, id: 'pancakes', title: 'Thunder Pancakes',
  quote: '"Brown butter. Real maple. A pinch of the good cinnamon. And never, ever rush a pancake." — Walter Holloway\'s recipe card',
  time: 'day',
  start: 'home',
  startFade: 'Two days before the Pancake Festival…',
  airportPass: true,
  summary: 'Nana won her eighth blue ribbon, and Victor Vane told the whole town he means to flatten Old Town. Then Nana sat down at Walter\'s grave and could not get up for a while.',
  cast: {
    nana: 'dinerCounter',
    rosa: 'store',
    pip: 'dinerBooth',
    abernathy: { at: { x: -1700, label: "Mrs. Abernathy's gate" } },
  },
  intro: [
    ['*', 'Overnight, posters have appeared on every lamp post in Old Town: THE 51st KRAVIX PANCAKE FESTIVAL · HARBOR PARK · THIS SATURDAY.'],
    ['*', 'Underneath, in smaller letters: "Proudly sponsored by Vane Holdings."'],
    ['*', 'Somebody has drawn a moustache on the V.'],
  ],
  steps: [
    {
      type: 'talk', who: 'nana',
      lines: [
        ['nana', 'Two days, {name}. Two days until the Pancake Festival.'],
        ['nana', 'Seven blue ribbons I have won. Seven. Every year since I opened, except one.'],
        ['you', 'Which year did you lose?'],
        ['nana', 'I did not lose. The year Walter got sick, I did not enter. That is not losing. That is life.'],
        ['nana', 'This year, I want that ribbon. For him. One more time.'],
        { choice: ["Then let's win it.", 'One more time? You say that like it\'s the last time.'],
          replies: [
            [['nana', 'That is the spirit. You sound like your grandfather. He was also very confident about things he knew nothing about.']],
            [['nana', '...Figure of speech, sweetheart. Old ladies talk like that. It makes people bring us biscuits.']],
          ] },
        ['nana', 'Thunder Pancakes need four things, and I have none of them. Rosa\'s good cinnamon. Fresh eggs. Wild thunderberries. And Pruitt\'s maple syrup.'],
        ['nana', 'Pruitt lives in the woods past the farms and hates everybody. You two will get along wonderfully.'],
        ['nana', 'Start with Rosa. And take a muffin. Eat it. I will know if you do not eat it.'],
      ],
    },
    {
      type: 'talk', who: 'rosa',
      lines: [
        ['rosa', 'The festival! I know, I know: the good cinnamon. I put a tin aside the minute I saw the posters. Then I put it somewhere safe.'],
        ['rosa', 'Then I forgot where safe is.'],
        ['you', 'Rosa.'],
        ['rosa', 'It is in the stockroom! Basement two. Down the stairs, past the energy drinks. Look for a tin with a lighthouse on the lid.'],
        ['rosa', 'And {name}... Vane Holdings is "sponsoring" the festival this year. Big banner, big money. Mr. Vane himself is coming to judge.'],
        ['rosa', 'That man does not do anything for free. Not even pancakes.'],
      ],
    },
    {
      type: 'search', item: 'the good cinnamon',
      text: "Find Rosa's tin of good cinnamon in the stockroom (Basement 2)",
      hint: 'Take the stairs down at the far end of the shop (X at the stairs). Press E at each spot to look.',
      spots: [
        { at: { shop: 'store', inside: true, floor: 2, dx: -225, label: 'the stockroom' }, verb: 'look', empty: [['*', 'A box of dented soup cans. On top, a note in Rosa\'s writing: SECRET. The soup is not a secret. It is just soup.']] },
        { at: { shop: 'store', inside: true, floor: 2, dx: 0, label: 'the stockroom' }, verb: 'look', empty: [['*', 'Mops. Seven of them. Rosa does not have a mop problem. Rosa has a mop collection.']] },
        { at: { shop: 'store', inside: true, floor: 2, dx: 215, label: 'the stockroom' }, verb: 'look', empty: [['*', 'A framed photo of Rosa and Nana in matching sunglasses, 1985. Both of them look completely unstoppable.']] },
      ],
      answer: 'random',
      found: [
        ['*', 'Wedged behind the energy drinks: a dented tin with a lighthouse on the lid. When you open it, the whole basement smells like Christmas.'],
        ['you', 'Cinnamon: check. Three to go.'],
      ],
    },
    {
      type: 'talk', who: 'pruitt', at: { lm: 'sugarshack', dx: 110, label: "Pruitt's sugar shack" },
      text: "Get maple syrup from Pruitt's sugar shack in Pinewood",
      hint: 'East, past the airfield and the farms, into the woods. The e-bike is quickest.',
      radio: [
        ['nana', 'Pruitt does not like people. Or talking. Or the colour orange. Are you wearing orange?'],
        ['you', 'No?'],
        ['nana', 'Good. Tell him June sent you, and do NOT touch his buckets.'],
      ],
      lines: [
        ['pruitt', '...'],
        ['you', 'Hi. June sent me. For maple syrup.'],
        ['pruitt', 'June.'],
        ['pruitt', 'Hm.'],
        ['pruitt', 'Taps are broke. Squirrels. Fix three taps, get a jar.'],
        ['you', 'That was more words than I expected.'],
        ['pruitt', 'Don\'t push it.'],
      ],
    },
    {
      type: 'hold', verb: 'Fix', name: 'sap taps', icon: '🪣', doneIcon: '✅', hold: 2,
      text: 'Fix three of Pruitt\'s sap taps on the maple trees (hold X)',
      cast: { pruitt: { at: { lm: 'sugarshack', dx: 110 } } },
      spots: [
        { at: { x: 15260, label: 'a maple tree' } },
        { at: { x: 15460, label: 'a maple tree' } },
        { at: { x: 15990, label: 'a maple tree' } },
      ],
      after: [['*', 'Somewhere in the trees, a squirrel watches you put its favourite toys back together. It looks betrayed.']],
    },
    {
      type: 'talk', who: 'pruitt', at: { lm: 'sugarshack', dx: 110 },
      lines: [
        ['pruitt', 'Hm.'],
        ['pruitt', 'Good taps.'],
        ['*', 'He hands you a small glass jar. The syrup inside is the colour of a sunset.'],
        ['pruitt', 'For June. Not you. June.'],
        ['pruitt', 'She brought me soup when my Martha died. Every day. Six weeks.'],
        ['pruitt', 'Thunderberries are ripe in the woods. Little blue ones. Don\'t eat the red ones. Go on.'],
      ],
    },
    {
      type: 'collect', name: 'thunderberries', icon: '🫐',
      text: 'Pick six bunches of wild thunderberries in Pinewood',
      cast: { pruitt: { at: { lm: 'sugarshack', dx: 110 } } },
      items: [
        { x: 13820, note: 'Fat and blue. One for the basket, one for you.' },
        { x: 14240, note: 'Right under the treehouse. Some things never change.' },
        { x: 14980, note: 'A whole bush of them, glittering with dew.' },
        { x: 15170, note: 'A squirrel was guarding these. You win this round.' },
        { x: 15600, note: 'Right by the sugar shack. Pruitt pretends not to see you.' },
        { x: 16080, note: 'The last bunch, at the edge of the woods. You can see the prison wall from here. Nice view, grim neighbour.' },
      ],
    },
    {
      type: 'talk', who: 'sal', at: { lm: 'salhangar', dx: 180, label: "Sal's hangar" },
      text: 'Ask about eggs at Harmon Farms (by the hangar)',
      lines: [
        ['sal', 'If you are selling something, I have one. If you are lost, town is that way. If you are a chicken, get off my runway.'],
        ['you', 'I\'m June Holloway\'s grandkid. I\'m looking for Old Harmon. For eggs.'],
        ['sal', '...'],
        ['sal', 'June\'s.'],
        ['*', 'The old man looks at you for a long moment, the way you would read a map of somewhere you used to live.'],
        ['sal', 'You have her chin. Shame. She had a very stubborn chin.'],
        ['sal', 'Harmon\'s hens got out again. They are all over my airstrip. Catch them, and he will give you every egg he has. He owes me. Everybody owes me.'],
        ['sal', 'Name is Sal. Salvatore Romero. Sal\'s Flying Circus. Population: me.'],
      ],
    },
    {
      type: 'catch', count: 6, name: "Old Harmon's hens", area: [11900, 13200], speed: 210, juke: 0.25,
      text: "Catch Old Harmon's six runaway hens on Sal's airstrip",
      hint: 'They scatter when you get close. Herd them toward an end of the strip and pounce.',
      cast: { sal: { at: { lm: 'salhangar', dx: 180 } }, harmon: 'harmonbarn' },
      radio: [['sal', 'The brown one is Henrietta. She bites. She also flies better than most pilots I know.']],
    },
    {
      type: 'talk', who: 'harmon', at: 'harmonbarn',
      cast: { sal: { at: { lm: 'salhangar', dx: 180 } } },
      lines: [
        ['harmon', 'You caught Henrietta! Nobody catches Henrietta. She has a mean left wing.'],
        ['harmon', 'June\'s pancakes are the only reason I keep hens at all, honest truth. Here: a basket for the festival.'],
        ['harmon', 'Now, mind, Sal wants a word before you go. He is pretending he does not.'],
      ],
    },
    {
      type: 'deliver', from: { who: 'sal' }, to: { who: 'nana' }, item: 'a basket of eggs', icon: '🥚', fragile: true,
      brokeText: 'You cracked the eggs! Sal is going to be impossible about this.',
      text: 'Collect the egg basket from Sal', text2: 'Take the eggs to Nana at the diner without cracking them',
      hint: 'Fragile! Do not crash, do not get hit. Walking is slow but safe.',
      cast: { sal: { at: { lm: 'salhangar', dx: 180 } } },
      retry: [['sal', 'I heard that from here. Come back. I have more eggs. I always have more eggs.']],
      pickup: [
        ['sal', 'Give me that basket.'],
        ['*', 'He takes out three of Harmon\'s eggs and puts in three of his own, bigger, browner, each one wrapped in a page of newspaper.'],
        ['sal', 'Mine. Better hens. Do not tell Harmon.'],
        ['sal', 'And tell June...'],
        ['sal', 'Tell her good luck.'],
        ['sal', 'No. Do not tell her anything. Tell her the eggs are from Harmon.'],
        ['you', 'Sure. From Harmon.'],
        ['sal', 'Go. And if you crack them, keep driving. Do not come back. Leave the country.'],
      ],
      dropoff: [
        ['nana', 'Eggs! And not one cracked. You must have driven like a hearse.'],
        ['*', 'Under the eggs there is a folded scrap of paper. Two words in shaky capitals: GOOD LUCK. The LUCK is underlined three times. And one letter: S.'],
        ['nana', '...'],
        ['nana', 'Salvatore Romero.'],
        ['nana', 'Fifty-seven years, and that man still cannot write "luck" without underlining it.'],
        { choice: ['Nana... are you blushing?', 'Who is Sal, exactly?'],
          replies: [
            [['nana', 'It is warm in here. The grill. Grills are warm. That is science.']],
            [['nana', 'An old friend. A very old friend, who flies planes and does not telephone.'], ['nana', 'Ask me again when you are older. Like forty.']],
          ] },
      ],
      reward: { money: 80 },
    },
    {
      type: 'diner', orders: 7, menu: ['pancakes', 'eggs', 'coffee'], patience: 50, open: 2, most: 2, gap: 6,
      text: 'Test batch: serve 7 orders of the new Thunder Pancakes',
      hint: 'Pancakes from the grill, eggs from the stove, coffee from the pot. Some tables want two things now.',
      before: [
        ['nana', 'Practice run. If the regulars do not like them, nobody will.'],
        ['nana', 'Pancakes off the grill, eggs off the stove, coffee from the pot. Some of them will want two things now. Keep up.'],
        ['nana', 'Walter\'s rule: never rush a pancake. Walter\'s other rule: never keep a hungry man waiting. Yes, they contradict. That is cooking.'],
      ],
      after: [
        ['nana', 'Gus finished his. Gus never finishes anything. Gus once left half a doughnut in 1996 and it is still in his glovebox.'],
        ['nana', 'We are ready. Go to bed. Tomorrow we win.'],
      ],
    },
    {
      type: 'sleep', caption: 'The morning of the Pancake Festival…', wake: 'day',
      text: 'Go home and get some sleep (press E at your bed)',
      cast: { nana: 'home', pip: null },
    },
    {
      type: 'escort', who: 'nana', to: 'bandstand', speed: 0.85, radius: 160,
      text: 'Walk Nana to the Pancake Festival at Harbor Park',
      hint: 'Harbor Park is west of Old Town. Nana will hop on the back if you ride.',
      cast: { nana: 'homeYard', rosa: { at: { lm: 'bandstand', dx: -140 } }, pip: { at: { lm: 'bandstand', dx: -200 } }, tony: { at: { lm: 'bandstand', dx: 230 } } },
      before: [
        ['nana', 'Big day. I have the batter. You carry the griddle. Rosa is bringing the folding table. Pip is bringing... enthusiasm.'],
        ['nana', 'Walk with me to Harbor Park. And no running. I am seventy-eight, not a rocket.'],
      ],
      radio: [
        ['nana', 'The first festival I entered was 1975. Walter carried the griddle the whole way, and I let him think I could not have.'],
        ['nana', 'I won. He cried. He said it was the syrup in his eye. Nobody gets syrup in their eye, {name}.'],
      ],
    },
    {
      type: 'rounds', item: 'Thunder Pancakes', icon: '🥞',
      text: 'Serve Thunder Pancakes to the five festival judges',
      cast: {
        nana: { at: { lm: 'bandstand', dx: 90 } },
        rosa: { at: { lm: 'bandstand', dx: -140 } }, pip: { at: { lm: 'bandstand', dx: -200 } }, tony: { at: { lm: 'bandstand', dx: 230 } },
        mayor: { at: { x: -5640, label: 'the judges' } }, finch: { at: { x: -5760, label: 'the judges' } }, harmon: { at: { x: -5900, label: 'the judges' } },
        doyle: { at: { x: -6140, label: 'the judges' } }, vane: { at: { x: -6290, label: 'the judges' } },
      },
      before: [
        ['*', 'Harbor Park is packed: stalls, bunting, a brass band playing slightly different songs at the same time. Next to the bandstand hangs a huge purple banner: VANE HOLDINGS · BUILDING KRAVIX\'S FUTURE.'],
        ['nana', 'Five judges, five plates. Smile. Do not drop anything. Do not breathe on the syrup.'],
        ['nana', 'And the tall one at the end in the purple suit. That is Victor Vane. Be polite. Be very polite. Then come straight back.'],
      ],
      stops: [
        { who: 'mayor', lines: [
          ['mayor', 'Oh! June\'s famous Thunder Pancakes. I have been dreaming about these since, well, last year.'],
          ['mayor', 'Mmm. Oh my. Oh, that is... I must not show bias. I am the Mayor. Write down "very nice". No, write "exceptional". No— don\'t write anything.'],
        ] },
        { who: 'finch', lines: [
          ['finch', 'Pip tells me you can catch a chicken with your bare hands. He wrote a whole essay about it. It was two pages long and mostly drawings.'],
          ['finch', 'Mm! Cinnamon. Good cinnamon. Is that Rosa\'s secret tin? Do not tell me. I have to be impartial. It is.'],
        ] },
        { who: 'harmon', lines: [
          ['harmon', 'These are my eggs in here, you know. Mostly. Some of them are suspiciously big.'],
          ['harmon', 'Ten out of ten. Eleven. Write eleven.'],
        ] },
        { who: 'doyle', lines: [
          ['doyle', 'Bless you, child. I have judged forty-one of these festivals, and I have prayed for forgiveness after every one.'],
          ['doyle', 'Gluttony is a sin. This pancake makes it a very understandable one.'],
        ] },
        { who: 'vane', lines: [
          ['vane', 'Ah. The prodigal grandchild. I have heard so much about you.'],
          ['*', 'He takes one small, precise bite, and dabs his mouth with a silk handkerchief.'],
          ['vane', 'Exquisite. Truly. It would be such a shame if something this good came to an end.'],
          ['vane', 'Do tell June I said so. I will tell her myself, in a moment.'],
        ] },
      ],
    },
    {
      type: 'scene',
      cast: {
        nana: { at: { lm: 'bandstand', dx: 90 } }, mayor: { at: { lm: 'bandstand', dx: -30 } }, vane: { at: { lm: 'bandstand', dx: 30 } },
        rosa: { at: { lm: 'bandstand', dx: -140 } }, pip: { at: { lm: 'bandstand', dx: -200 } }, tony: { at: { lm: 'bandstand', dx: 230 } },
        finch: null, harmon: null, doyle: null,
      },
      lines: [
        ['mayor', 'Ahem! Ladies and gentlemen! The judges have reached a decision. It was very close. It was four votes to one.'],
        ['mayor', 'The winner of the fifty-first Kravix Pancake Festival is... June Holloway!'],
        ['*', 'The crowd cheers. Rosa screams. Pip screams because Rosa is screaming. Nana takes the blue ribbon, and for a second she is not seventy-eight at all.'],
        ['mayor', 'And now, um, our sponsor would like to say a few words. Mr. Victor Vane, everybody.'],
        ['vane', 'Thank you, Penny. And congratulations, June. A classic. Like this whole charming little town.'],
        ['vane', 'But charm does not pay bills. Kravix deserves a future. So today I am proud to announce: Vane Harbor.'],
        ['vane', 'A resort. A marina. A casino. Two thousand jobs. Built right on the water, where Old Town stands today.'],
        ['*', 'The cheering stops. Somewhere the brass band plays one more confused note and goes quiet.'],
        ['tony', 'Where Old Town stands? My pizzeria is in Old Town!'],
        ['rosa', 'My SHOP is in Old Town!'],
        ['vane', 'And everyone who sells will be paid handsomely. Most of you already have. The rest of you...'],
        ['vane', 'Well. June. You know my offer.'],
        ['nana', 'You can take your offer, Victor, and fold it until it is very small and pointy.'],
        ['nana', 'June\'s Diner is not for sale. Not to you. Not ever. Over my dead body.'],
        ['vane', 'Let\'s not be dramatic, June. Everyone has a price.'],
        ['vane', 'Enjoy your ribbon.'],
        { go: 'vane', to: { x: -7600 } },
        ['pip', '{name}? Is that man a bad guy? Like in comics?'],
        { choice: ['Yeah, Pip. I think he is.', "He's just a man with a lot of money."],
          replies: [
            [['pip', 'Then Captain Kravix is going to need a sidekick.'], ['pip', 'You can borrow my cape. It\'s a tea towel.']],
            [['pip', 'That\'s what bad guys in comics always say. "I just have a lot of money."']],
          ] },
      ],
    },
    {
      type: 'escort', who: 'nana', to: 'grave', speed: 0.7, radius: 120, time: 'sunset',
      text: "Walk Nana to Grandpa Walter's grave",
      hint: 'The cemetery is in Maple Row, just west of the park.',
      before: [
        ['nana', 'Walk with me, sweetheart. Not home. To the cemetery. I want to show Walter the ribbon.'],
        ['nana', 'Do not make that face. He would want to know. He was very competitive. About pancakes, anyway.'],
      ],
      radio: [
        ['nana', 'Everyone has a price, he says. I know my price. It is everything I have, and he cannot afford it.'],
        ['nana', '...Slow down a little, would you? My feet are being dramatic today.'],
      ],
    },
    {
      type: 'interact', at: 'grave', verb: 'Leave the ribbon', icon: '🎀',
      text: "Leave the blue ribbon on Grandpa Walter's grave",
      cast: { nana: { at: { lm: 'cemetery', dx: -105 } } },
      lines: [
        ['*', 'You lay the blue ribbon on the headstone: WALTER HOLLOWAY. HUSBAND. GRANDFATHER. FIXER OF SIGNS.'],
        ['nana', 'We won again, Walt. Eight. Your cinnamon, Pruitt\'s syrup, Harmon\'s eggs. Well. Mostly Harmon\'s eggs.'],
        ['nana', 'Our grandbaby carried the griddle. Like you used to.'],
        ['nana', 'And there is a man who wants to knock the whole street down. You would have punched him. I nearly did.'],
        ['*', 'She lowers herself onto the bench beside the grave. It takes a long time. She is breathing like she ran here.'],
        ['you', 'Nana? Are you okay?'],
        ['nana', 'Just tired. Big day. Old ladies get tired, {name}. It is in the contract.'],
        ['nana', 'Sit with me a minute. Just a minute. Then you can help me up, and we will never speak of it.'],
        ['*', 'You sit. The sun goes down over the harbour. Neither of you says anything for a long time, and it is the nicest conversation you have had in years.'],
      ],
    },
  ],
  sides: [
    {
      id: 'pipposters', title: "Pip's posters", icon: '🖍️',
      steps: [
        {
          type: 'talk', who: 'pip',
          lines: [
            ['pip', 'I made posters for Nana June! For the festival! They are better than the Vane ones because mine have dragons.'],
            ['pip', 'Can you put them up? One at the bus stop, one by the fountain, one at my school, and one on Rosa\'s door. Mum says I can\'t go that far on my own.'],
          ],
        },
        {
          type: 'rounds', item: "Pip's posters", icon: '🖍️', auto: true,
          text: "Put up Pip's posters at four spots around town",
          stops: [
            { at: { lm: 'busstop', dx: -70, label: 'the bus stop' } },
            { at: { lm: 'fountain', dx: 90, label: 'the fountain' } },
            { at: { lm: 'school', dx: 170, label: 'Kravix School' } },
            { at: { shop: 'store', dx: -120, label: "Rosa's door" } },
          ],
        },
        {
          type: 'talk', who: 'pip', text: 'Tell Pip the posters are up',
          lines: [
            ['pip', 'You did all four? Even the school? Ms. Finch is going to see the dragon one. That one has a dragon eating a Vane banner.'],
            ['pip', 'Here. I drew you. That\'s you catching Nugget. You have a cape now. It is a small cape, like I said.'],
          ],
          reward: { money: 60 },
        },
      ],
    },
    {
      id: 'duchess', title: 'Where is Duchess?', icon: '🐈', unlock: 2,
      steps: [
        {
          type: 'talk', who: 'abernathy',
          lines: [
            ['abernathy', 'Have you seen Duchess? She has been gone since breakfast. She never misses lunch. She has never missed anything that involves food.'],
            ['abernathy', 'She likes high places, warm places and places she is not allowed. Please look. She hates you, but she hates everyone, so it is not personal.'],
          ],
        },
        {
          type: 'search', item: 'Duchess', text: 'Find Duchess the cat somewhere in Old Town',
          spots: [
            { at: { x: -2060, label: 'under a parked car' }, verb: 'look', empty: [['*', 'Under the car: a hubcap, a lost glove and a very surprised pigeon. No cat.']] },
            { at: { lm: 'busstop', label: 'the bus shelter' }, verb: 'look', empty: [['*', 'On top of the bus shelter there is a dent shaped exactly like a large cat. The cat itself has moved on.']] },
            { at: { lm: 'diner', dx: 135, label: "Nana's flower pots" }, verb: 'look' },
          ],
          answer: 2,
          found: [
            ['*', 'In Nana\'s biggest flower pot, flattening a whole row of marigolds: Duchess. She is warm, asleep, and furious that you found her.'],
            ['*', 'She allows herself to be carried. She makes it clear this is a favour to you.'],
          ],
        },
        {
          type: 'talk', who: 'abernathy', text: 'Bring Duchess home to Mrs. Abernathy',
          lines: [
            ['abernathy', 'DUCHESS! In June\'s marigolds? Again? Oh, you wicked thing. Come here.'],
            ['abernathy', 'Thank you, dear. Here, for your trouble. And tell June I will replace the marigolds. Again.'],
          ],
          reward: { money: 80, items: ['burger'] },
        },
      ],
    },
    {
      id: 'tonypancake', title: "Tony's secret weapon", icon: '🍕', unlock: 9,
      steps: [
        {
          type: 'talk', who: 'tony', at: 'pizzeriaDoor',
          lines: [
            ['tony', 'Psst. You. Pie kid. Come here. I am entering the festival this year.'],
            ['tony', 'Behold: the pizza pancake. It is a pancake. It is a pizza. It is a pie, technically, so I win twice.'],
            ['tony', 'I need an honest opinion. Take it to Gus. Gus has never said a nice thing in his life, so if he likes it, I am unbeatable.'],
          ],
        },
        {
          type: 'deliver', from: 'pizzeriaDoor', to: { who: 'gus' }, item: 'a pizza pancake', icon: '🍕', auto: true,
          text: 'Take Tony\'s pizza pancake to Gus', text2: 'Take the pizza pancake to Gus at the garage',
          cast: { gus: 'garageDoor' },
          dropoff: [
            ['gus', 'What is this.'],
            ['you', 'Tony calls it a pizza pancake.'],
            ['*', 'Gus takes a bite. He chews for a very long time. A tear rolls down his cheek.'],
            ['gus', 'Hmph.'],
            ['gus', 'Tell him no. Tell him I said no. Do not tell him I finished it.'],
          ],
        },
        {
          type: 'talk', who: 'tony', at: 'pizzeriaDoor', text: 'Give Tony the verdict',
          lines: [
            ['tony', 'Well? What did Gus say?'],
            { choice: ['He said no. But he finished it.', 'He cried.'],
              replies: [
                [['tony', 'He FINISHED it? Gus? That is basically a gold medal.']],
                [['tony', 'Tears of joy! I knew it! Tony does it again!']],
              ] },
            ['tony', 'Next year, the pizza pancake rises. This year... I let June win. Out of respect. Here, a little something.'],
          ],
          reward: { money: 70 },
        },
      ],
    },
  ],
  collect: {
    name: "Nana's lost blue ribbons", icon: '🎀', reward: { money: 200 },
    items: [
      { x: -5960, note: '1975: First prize. The year she opened the diner.' },
      { x: -8330, note: '1982: "Best in Show". Grandpa Walter framed this one, then lost the frame.' },
      { at: { lm: 'lighthouse', inside: true, floor: 1, dx: 40, label: 'inside the lighthouse' }, note: '1990: The lighthouse keeper "borrowed" it to show his wife. Nana is still annoyed.' },
      { x: -13260, note: '1998: Back when Vane Strip was still called Harbour Road.' },
      { at: { lm: 'townhall', inside: true, floor: 1, dx: -90, label: 'upstairs at Town Hall' }, note: '2005: Signed by every judge, including a very young Penny Whitlock.' },
      { x: 20260, note: '2010: All the way out in Sundown Flats. Wind is a funny thing.' },
      { x: 15330, note: '2016: Her last ribbon before Walter got sick.' },
    ],
  },
  chatter: {
    nana: [['Taste this batter. No, you are not allowed to say "it is batter".'], ['Seven ribbons. I want eight. Eight is a good round number. Shaped like a pancake on a pancake.']],
    pip: [['I am making Nana June a good-luck card. It has eight dragons on it. One for each ribbon, plus a spare.']],
    rosa: [['I found three more tins of cinnamon while you were downstairs. I hide things from myself, apparently.']],
  },
  outro: [
    ['*', 'You walk her home slowly, her arm through yours, the ribbon pinned to her apron.'],
    ['*', 'At the door she stops, and holds your face in both hands.'],
    ['nana', 'Tomorrow I want to show you something of your grandfather\'s. Something in Harmon\'s barn.'],
    ['nana', 'It has been asleep for nine years. I think it is time somebody woke it up.'],
  ],
  reward: { money: 250 },
});
