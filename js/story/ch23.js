// Chapter 23: Victor. Red Canyon at dawn: his bodyguards, his last offer, and the fight. Reyes reads him his rights.
// The money, the deed and Walter's watch come home to a diner full of people. And Nana is so, so tired.
StoryData.add({
  n: 23, id: 'victor', title: 'Victor',
  quote: '"Everyone has a price, {name}. Everyone." — Victor Vane',
  time: 'day',
  start: 'wreck',
  summary: 'Victor Vane is in handcuffs. The money, the deed and Walter\'s watch are home. And Nana, holding that watch in her armchair, is very, very tired.',
  places: {
    wreck: { x: 22200, label: "the wreck of Vane's jet" },
    miloWreck: { x: 22110, label: 'the wreck' },
    deeper: { x: 22950, label: 'deeper in the canyon' },
    canyonRest: { x: 21700, label: 'a ledge in Red Canyon' },
    ridge: { x: 24700, label: 'the snowy ridge above the canyon' },
    vaneDown: { x: 24760, label: 'the ridge' },
    reyesRidge: { x: 24560, label: 'the ridge' },
    haleRidge: { x: 24480, label: 'the ridge' },
    miloRidge: { x: 24420, label: 'the ridge' },
    briefcase: { x: 24300, label: 'a dropped briefcase' },
    drift: { x: 24580, label: 'a snowdrift' },
    pine: { x: 24900, label: 'behind a pine tree' },
    partyNana: { lm: 'diner', inside: true, dx: -40, label: "June's Diner" },
    partyRosa: { lm: 'diner', inside: true, dx: -200, label: "June's Diner" },
    partyGus: { lm: 'diner', inside: true, dx: 100, label: "June's Diner" },
    partySal: { lm: 'diner', inside: true, dx: 50, label: "June's Diner" },
    partyJuno: { lm: 'diner', inside: true, dx: 190, label: "June's Diner" },
    partyMilo: { lm: 'diner', inside: true, dx: 240, label: "June's Diner" },
    partyMarty: { lm: 'diner', dx: 300, label: "outside June's Diner" },
    partyTony: { lm: 'diner', dx: 390, label: "outside June's Diner" },
    partyPip: { lm: 'diner', dx: -250, label: "outside June's Diner" },
    stepsNana: { lm: 'diner', dx: 190, label: 'the diner steps' },
    homeChair: { home: true, dx: 35, label: "Walter's armchair" },
  },
  // Everyone waits at the diner all day; the canyon steps move Milo, Vane, Reyes and Hale about themselves.
  cast: {
    milo: 'partyMilo', nana: { at: 'partyNana', mode: 'sit' }, rosa: 'partyRosa', gus: 'partyGus', sal: 'partySal',
    juno: 'partyJuno', marty: 'partyMarty', tony: 'partyTony', pip: 'partyPip',
  },
  intro: [
    ['*', 'Red Canyon, just after dawn. The rock glows like the inside of an oven. The air smells of jet fuel and sagebrush.'],
    ['*', 'Ahead of you: footprints. Behind you: an old yellow crop duster with a new dent, and a mechanic with a bump on his head.'],
  ],
  steps: [
    {
      type: 'scene',
      cast: { milo: 'miloWreck' },
      lines: [
        ['milo', 'Two big guys and one little guy in fancy shoes. The big guys are walking backwards. Like they\'re guarding him.'],
        ['you', 'You can tell all that from the footprints?'],
        ['milo', 'No, I can see them. They\'re just over there. Cracking their knuckles. Very big knuckles.'],
        ['milo', '{name}, I\'m not a fighter. You know I\'m not a fighter.'],
        ['milo', '...But I have a wrench, and I am VERY angry about Nana\'s watch.'],
        { choice: ['Stay with the plane, Milo. I\'ve got this.', 'Stay close. Swing at anything in a grey hat.'],
          replies: [
            [['milo', 'Okay. Good. Yes. I\'ll guard the plane. From... vultures. Are there vultures? There are DEFINITELY vultures.']],
            [['milo', 'Grey hats. Got it. Swing at grey hats. Not at my own feet. Got it.']],
          ] },
      ],
    },
    {
      type: 'fight', at: 'deeper', respawn: 'canyonRest', text: 'Get past Vane\'s bodyguards',
      hint: 'Use what you have: armour, first aid, an energy drink. Back off when they swing.',
      cast: { milo: 'miloWreck' },
      waves: [
        [{ kind: 'tough', name: 'Vane Bodyguard', hp: 130, hat: '#1f2937' }, { kind: 'tough', name: 'Vane Bodyguard', hp: 130, hat: '#1f2937' }],
        [{ kind: 'brute', name: 'Vane Bodyguard', hp: 230, power: 16, hat: '#1f2937' }, { kind: 'tough', name: 'Vane Bodyguard', hp: 120, hat: '#1f2937' }],
      ],
      shouts: [
        [['courier', 'Mr. Vane is not to be disturbed!']],
        [['courier', 'He is NOT paying us enough for this!']],
      ],
      after: [
        ['*', 'The last bodyguard drops his radio and sits down in the dust, completely done.'],
        ['*', 'Up the canyon, a tall figure with a strongbox under one arm is scrambling toward the snow line.'],
        ['you', 'VANE!'],
      ],
      reward: { money: 200 },
    },
    {
      type: 'chase', path: [23050, 23500, 24000, 24400, 24700], speed: 240, escape: 1800, respawn: 'canyonRest',
      target: { name: 'Victor Vane', color: '#4c1d95', hat: '#4c1d95' },
      text: 'Catch Victor Vane', hint: 'Run! He is heading up out of the canyon, into the snow.',
      cast: { milo: null },
      shout: [['vane', 'Do you know what this box is worth, {name}? More than your whole street! More than your grandmother!']],
      caught: [['*', 'On a snowy ridge above the canyon, Vane slips, drops to one knee, and finally turns round to face you.']],
    },
    {
      type: 'scene',
      cast: { vane: 'ridge', milo: null },
      lines: [
        ['vane', 'Well. Here we are. You, me, a box of money, and a very nice view.'],
        ['vane', 'Do you know, I came to Kravix eleven years ago with nothing but a briefcase and a plan? I bought this valley one frightened person at a time.'],
        ['vane', 'The mayor. The chief. The bank. Your neighbours, who sold their homes for half what they were worth and thanked me for it.'],
        ['vane', 'Everyone has a price, {name}. Everyone. I have never once been wrong.'],
        ['you', 'Nana didn\'t.'],
        ['vane', 'Your grandmother is a stubborn old woman with a tired heart and a dying diner.'],
        ['vane', 'So here is my last offer. Half of what\'s in this box. Walk away. Tell them I got away. Buy June a nice little flat by the sea.'],
        { choice: ['No.', 'Give me Walter\'s watch, and I\'ll think about it.', 'You want my price? It\'s you, in handcuffs.'],
          replies: [
            [['vane', 'No. Just like her. One syllable. It\'s so very irritating.']],
            [['vane', 'The old watch? Sentimental junk. It doesn\'t even keep time.'], ['you', 'It kept his.'], ['vane', '...How touching. No.']],
            [['vane', 'Ha! Oh, I like you. I am going to enjoy this.']],
          ] },
        ['vane', 'Very well. If you won\'t take my money...'],
        ['*', 'He takes off his top hat, sets it carefully on top of the strongbox, and rolls up his purple sleeves.'],
        ['vane', '...I shall take it out of you.'],
      ],
    },
    {
      type: 'fight', at: 'ridge', trigger: 500, respawn: 'canyonRest', text: 'Defeat Victor Vane',
      hint: 'He is quick and he blocks. Let him swing, step back, then punish him. Kicks hit harder.',
      cast: { vane: null, milo: null },
      enemies: [{ kind: 'tough', name: 'Victor Vane', hp: 420, power: 15, color: '#4c1d95', acc: 'tophat', hat: null, size: 1.04, boss: true, cash: 0 }],
      shouts: [[['vane', 'I was boxing champion at university. TWICE!']]],
      after: [
        ['*', 'Victor Vane goes down in the snow like a dropped umbrella. He tries to get up. He decides against it.'],
        ['vane', '...University was a very long time ago.'],
      ],
      reward: { money: 500 },
    },
    {
      type: 'scene', flag: 'vaneFallen',
      cast: { vane: { at: 'vaneDown', mode: 'lie' }, reyes: 'reyesRidge', hale: 'haleRidge', milo: 'miloRidge' },
      lines: [
        ['*', 'Boots crunch through the snow. Officer Reyes comes over the ridge, out of breath, with Inspector Hale behind her and Milo puffing along at the back holding a wrench.'],
        ['reyes', 'Victor Vane. You\'re under arrest for bribing a police officer, conspiracy, fraud, arson, kidnapping and theft.'],
        ['hale', 'Also for the fire bombs. And for flying a jet over a national forest without filing a proper flight plan. That one\'s mine. I\'m very excited about it.'],
        ['vane', 'My lawyers will have me out in a week.'],
        ['hale', 'Your lawyers are in my office right now, Mr. Vane, giving statements in exchange for leniency. They talk a great deal. Two of them cried.'],
        ['*', 'The handcuffs click shut. For the first time since you came home, Victor Vane has nothing at all to say.'],
        ['vane', '...'],
        ['vane', 'You can\'t save everything, {name}.'],
        ['*', 'He says it quietly, almost kindly. That is what makes it land like a stone in your stomach.'],
        ['reyes', 'Get him out of here.'],
        { flag: 'vaneFallen' },
      ],
      newsAfter: { cat: 'crime', head: 'VICTOR VANE ARRESTED IN RED CANYON', breaking: true,
        body: ['Property developer Victor Vane was arrested this morning on a ridge above Red Canyon, hours after his private jet crash-landed there.', 'He faces charges of bribery, fraud, arson, kidnapping and theft. The purple sign on Vane Tower was switched off at noon.', 'Asked for comment, state inspector Hale said: "Ha."'] },
    },
    {
      type: 'search', item: 'the strongbox', text: 'Search the ridge for the strongbox',
      cast: { vane: null, reyes: 'reyesRidge', hale: 'haleRidge', milo: 'miloRidge' },
      answer: 1,
      spots: [
        { at: 'briefcase', verb: 'open', empty: [['*', 'Vane\'s briefcase. Silk shirts, a gold toothbrush, and eleven passports with eleven different names. Hale is going to love this.']] },
        { at: 'drift', verb: 'dig' },
        { at: 'pine', verb: 'look', empty: [['*', 'Behind the pine: snow, more snow, and one very confused squirrel.']] },
      ],
      found: [
        ['*', 'Half buried in a snowdrift: the strongbox. Inside, wrapped in a strip of festival bunting, every single dollar.'],
        ['*', 'The deed to June\'s Diner and the house. The wedding photo. And, at the very bottom, silent, its hands still at twenty to seven, an old silver watch.'],
        ['*', 'Engraved on the back, worn almost smooth: J & W. 12.26.74. ALWAYS.'],
        ['milo', 'You found it. You actually found it.'],
      ],
      after: [
        ['hale', 'One more thing. Stroud\'s department put five thousand dollars on your head, back when you were a fugitive.'],
        ['hale', 'It seems only right that the reward goes to the person who actually solved the crime. Don\'t spend it all on pancakes.'],
      ],
      reward: { money: 5000 },
    },
    {
      type: 'scene',
      lines: [
        { fade: 'Reyes drives you all home in the back of her squad car, with the siren on, for no reason at all. Milo asks her to do it four more times. She does.', time: 3.2, tp: 'dinerFront', set: { time: 'sunset' } },
        ['*', 'By the time you reach Old Town the sun is going down, and the whole street has come out to meet you. Somebody has hung the festival bunting back up.'],
      ],
    },
    {
      type: 'talk', who: 'nana', text: 'Take the strongbox to Nana, inside the diner',
      lines: [
        ['nana', 'Is that... is that what I think it is?'],
        ['*', 'You put the strongbox on the counter, and open it, and lay the deed in her hands. Then the money. Then, last of all, the watch.'],
        ['*', 'Nana doesn\'t look at the deed. She doesn\'t look at the money. She picks up the watch in both hands, holds it against her cheek, and closes her eyes.'],
        ['nana', 'Hello, you old fool. I thought I\'d lost you twice.'],
        ['nana', '{name}. Come here.'],
        ['*', 'She hugs you for a long time. Over her shoulder, Rosa is weeping into a tea towel, and Gus is examining the ceiling very closely.'],
        ['nana', 'You came home. And then you brought home back to me.'],
        { choice: ['I\'m not going anywhere again, Nana.', 'Can I have some pie now?'],
          replies: [
            [['nana', 'I know, sweetheart. I know you\'re not.']],
            [['nana', 'You can have ALL the pie. Rosa! Get this child some pie! Get everybody pie!']],
          ] },
      ],
    },
    {
      type: 'rounds', item: 'thanks', icon: '🎉',
      text: 'Celebrate with everyone at the diner',
      stops: [
        { who: 'rosa', lines: [
          ['rosa', 'Forty-one thousand, three hundred and eighty dollars. I\'ve counted it again. Every penny. Even Marty\'s lucky dollar.'],
          ['rosa', 'I\'m never letting it out of my sight. I\'m going to sleep in the safe. I\'ve measured it. I fit if I don\'t breathe.'],
        ] },
        { who: 'gus', lines: [
          ['gus', 'Heard you chased a jet through a canyon in Sal\'s old duster.'],
          ['you', 'And?'],
          ['gus', '...Better than adequate.'],
          ['*', 'Coming from Gus, this is basically a parade.'],
        ] },
        { who: 'marty', lines: [
          ['marty', 'The Hero of Kravix! I\'ve already ordered a billboard. It\'s you, on a horse. I didn\'t have a photo of you, so it\'s mostly horse.'],
          ['marty', 'Want a car? On the house! ...Kidding. Unless? No. On the house. I mean it. One day. Not today. Soon. Maybe.'],
        ] },
        { who: 'tony', lines: [
          ['tony', 'I made a pizza in the shape of Vane\'s face. Everybody\'s been biting it. Very therapeutic.'],
          ['tony', 'Pizza is a pie. Justice is a pie. Tonight, everything is a pie.'],
        ] },
        { who: 'pip', lines: [
          ['pip', 'Captain Kravix\'s sidekick BEAT THE BOSS! I\'m drawing it now! You\'ve got a cape AND a jetpack in this one!'],
          ['pip', 'Nugget wants to say well done. ...She said "bok". That\'s "well done" in chicken.'],
        ] },
        { who: 'sal', lines: [
          ['sal', 'Gus is driving out tomorrow to fetch my duster from the canyon. He\'s thrilled. He\'s never towed a plane.'],
          ['sal', 'June\'s been holding that watch all evening. Walter was a good man. Better than me.'],
          ['sal', '...She saved me the last dance, though. Remember that, kid. Always save the last dance.'],
        ] },
      ],
    },
    {
      type: 'scene',
      lines: [
        ['milo', 'Juno. I need to ask you something. It\'s important. I\'ve practised it on Gus.'],
        ['gus', 'He has. Many times. In the garage. To a carburettor.'],
        ['milo', 'Will you be my... my... co-pilot?'],
        ['juno', 'Is that a flying question or a kissing question?'],
        ['milo', '...Yes?'],
        ['juno', 'Then yes. Obviously yes. You absolute idiot.'],
        ['*', 'Juno kisses him on the cheek. Milo stays exactly where he is, frozen and beaming, for the next eleven minutes.'],
        ['*', 'Nana catches your eye across the room and mouths: FINALLY.'],
      ],
    },
    {
      type: 'talk', who: 'nana', time: 'night', text: 'Nana has gone outside. Find her on the diner steps',
      cast: { nana: { at: 'stepsNana', mode: 'sit' } },
      lines: [
        ['nana', 'There you are. Sit with me a minute. It\'s too loud in there. Lovely loud. But loud.'],
        ['*', 'She\'s sitting on the diner steps with the watch in her lap, wrapped in Walter\'s old cardigan, looking up at the stars.'],
        ['nana', 'I\'m tired, sweetheart.'],
        ['you', 'It\'s been a big day.'],
        ['nana', 'No. I mean I\'m tired.'],
        ['*', 'She doesn\'t say any more than that. She doesn\'t need to.'],
        ['nana', 'Walk me home? Slowly. I want to hear the sea.'],
        { choice: ['Always, Nana.', 'Doctor Okafor can do the surgery now. We have the money.'],
          replies: [
            [['nana', 'Always is a long time, sweetheart. I\'ll take tonight.']],
            [['nana', 'I know. We\'ll talk to her. Tomorrow.'], ['nana', 'Tonight I just want to walk home with my grandchild.']],
          ] },
      ],
    },
    {
      type: 'escort', who: 'nana', to: 'homeDoor', speed: 0.55, radius: 80,
      text: 'Walk Nana home. Slowly.',
      cast: { nana: 'stepsNana' },
      radio: [
        ['nana', 'Hear that? The sea. Walter proposed to me up in that lighthouse with that sound all around us. And a lot of seagulls. He was very annoyed about the seagulls.'],
        ['nana', 'He was so nervous he dropped the ring. We were on our hands and knees for an hour. I found it. I always found everything.'],
        ['nana', 'I\'m glad you\'re here, sweetheart. I\'m so glad you got on that bus.'],
      ],
    },
    {
      type: 'enter', at: 'home', text: 'Help Nana inside',
      cast: { nana: { at: 'homeChair', mode: 'sit' } },
    },
    {
      type: 'scene',
      cast: { nana: { at: 'homeChair', mode: 'sit' } },
      lines: [
        ['*', 'She sinks into Walter\'s armchair with the watch in both hands. You put the terrible radio station on, very quietly.'],
        ['nana', 'Thank you for coming home, {name}.'],
        ['you', 'You sent a postcard.'],
        ['nana', 'I sent a postcard. You got on the bus. That\'s the hard part. Getting on the bus.'],
        ['nana', 'Whatever happens now, the diner is in good hands. I\'ve watched those hands flip pancakes. They\'re terrible. They\'ll learn.'],
        ['you', 'Nana. Nothing\'s going to happen.'],
        ['nana', 'Of course not, sweetheart. Go to bed.'],
        ['*', 'By the time you\'ve fetched her a blanket, she\'s asleep, the watch held against her chest, a small smile on her face.'],
        ['*', 'You sit on the floor beside her chair and listen to it. Tick. Tick. Tick.'],
        ['*', 'For the first time in weeks, everything is quiet.'],
        ['*', 'That is what frightens you.'],
      ],
    },
  ],
  sides: [
    {
      id: 'hale23', title: 'Loose Ends', icon: '🕵️', unlock: 6,
      steps: [
        {
          type: 'talk', who: 'hale', at: 'haleRidge', text: 'Inspector Hale needs a hand on the ridge',
          lines: [
            ['hale', 'Vane\'s bodyguards threw their phones away when they ran. Burner phones. Very cheap, very cheerful, very full of evidence.'],
            ['hale', 'Three of them, somewhere down in the canyon. Fetch them for me and I\'ll make sure the reward reaches you.'],
          ],
        },
        {
          type: 'collect', name: 'burner phones', icon: '📱', text: 'Find the three burner phones in Red Canyon',
          items: [
            { x: 23320, note: 'Burner phone #1. The last message reads: "is it too late to quit".' },
            { x: 22620, note: 'Burner phone #2. Forty missed calls from "MUM".' },
            { x: 24120, note: 'Burner phone #3. Its wallpaper is a photo of Victor Vane. Yikes.' },
          ],
        },
        {
          type: 'talk', who: 'hale', at: 'haleRidge', text: 'Take the phones back to Inspector Hale',
          lines: [
            ['hale', 'Excellent. Between these and his lawyers, Mr. Vane is going to be very well acquainted with a very small room.'],
            ['hale', 'You\'d make a good inspector, you know. Think about it. The hours are terrible and the coffee is worse.'],
          ],
        },
      ],
      reward: { money: 180, items: ['armor'] },
    },
    {
      id: 'poster23', title: 'Welcome Back, Hero', icon: '🖍️', unlock: 9,
      steps: [
        {
          type: 'talk', who: 'pip', text: 'Pip has made something enormous',
          lines: [
            ['pip', 'I made a poster! It\'s the biggest thing I\'ve ever drawn! It\'s bigger than ME!'],
            ['pip', 'It says WELCOME BACK HERO, but I ran out of room, so it says WELCOME BACK HER. Help me hang it on the diner?'],
          ],
        },
        {
          type: 'hold', verb: 'Hang', name: 'poster corners', icon: '🖍️', doneIcon: '✨', hold: 2,
          spots: [{ at: { lm: 'diner', dx: -95, label: 'the diner front' } }, { at: { lm: 'diner', dx: 95, label: 'the diner front' } }],
          text: 'Hang Pip\'s poster on the front of the diner (hold X at both corners)',
        },
      ],
      reward: { money: 80, items: ['soda'] },
    },
    {
      id: 'photo23', title: "Sal's Ticket Stub", icon: '🎟️', unlock: 9,
      steps: [
        {
          type: 'talk', who: 'sal', text: 'Sal wants a quiet word',
          lines: [
            ['sal', 'Do me a favour, kid. In my hangar, on the workbench, there\'s an old tobacco tin. Inside it, a ticket stub.'],
            ['sal', 'June and me. 1969. The Sundown Drive-In. The last film we ever saw together. I\'ve looked at it every morning for fifty-seven years.'],
            ['sal', 'I think it\'s time she had it back. I can\'t give it to her myself. My hands would shake.'],
          ],
        },
        {
          type: 'deliver', from: 'salhangarIn', to: { who: 'nana' }, item: "Sal's old ticket stub", icon: '🎟️', auto: true,
          text: 'Fetch the tin from Sal\'s hangar at Harmon Farms', text2: 'Give Sal\'s ticket stub to Nana',
          dropoff: [
            ['nana', 'Is that... where on earth did you get this?'],
            ['*', 'A faded ticket stub: SUNDOWN DRIVE-IN · ADMIT ONE · AUG 1969. On the back, in a young man\'s careful handwriting: Same time next week?'],
            ['nana', 'Salvatore Romero, you sentimental old fool. You kept it. Fifty-seven years.'],
            ['nana', 'I kept mine too, you know. The other half. It\'s in my recipe box. Don\'t you dare tell him.'],
          ],
        },
      ],
      reward: { money: 150 },
    },
  ],
  collect: {
    name: 'Stolen Old Town deeds', icon: '📜', flag: 'deedsReturned', reward: { money: 350 },
    items: [
      { at: { lm: 'warehouse13', inside: true, dx: 150 }, note: 'The Pattersons\' bakery. Mrs. Patterson is going to bake you a cake the size of a car.' },
      { at: { lm: 'chopshop', inside: true, dx: -160 }, note: 'The Kims\' laundromat, under a pile of greasy rags. Which is ironic.' },
      { at: { lm: 'vanetower', inside: true, floor: 5, dx: 140 }, note: 'Barber Sid\'s shop. He swore he\'d die in that chair. Now he can.' },
      { at: { lm: 'vanetower', inside: true, floor: 7, dx: -160 }, note: 'Mrs. Abernathy\'s house! She never even knew she\'d lost it. Duchess knew. Duchess always knows.' },
      { x: -17760, note: 'The old harbour master\'s cottage, in a crate stamped FRAGILE.' },
      { x: 19970, note: 'Radio station KRVX, taped behind a fuse box at the foot of the tower.' },
      { x: 20660, note: 'The Sundown Drive-In itself. He was going to turn it into a car park.' },
      { x: 22330, note: 'The last one, in the wreck of the jet: Rosa\'s shop. Rosa is going to scream so loudly.' },
    ],
  },
  chatter: {
    rosa: [['I\'m going to sleep in the safe tonight.', 'Don\'t laugh. I\'ve measured it.']],
    marty: [['The billboard goes up tomorrow!', 'It\'s you, on a horse. The horse is very handsome.']],
    juno: [['I\'ve written four thousand words tonight.', 'Two thousand of them are about Milo. I\'m cutting those. I\'m keeping those.']],
    milo: [['Co-pilot.', 'She said yes. She said "obviously yes". I\'m going to have it engraved on something.']],
    tony: [['Another slice?', 'Of PIE?']],
  },
  outro: [
    ['*', 'Out at sea, the lighthouse turns, and turns, and turns.'],
  ],
  reward: { money: 800 },
});
