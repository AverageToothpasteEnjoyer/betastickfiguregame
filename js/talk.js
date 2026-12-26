// Talking to people: press E next to someone. A box shows their head and neck
// with what they are saying beside it. Press E again for the next line.
const Talk = (() => {
  const REACH = 70;
  const LEAVE = 120;           // walk this far off and the chat is over
  const TYPE_SPEED = 45;       // letters per second
  const AGAIN = 15 * 60;       // seconds before the same person will talk to you again
  let clock = 0;               // seconds of play, to measure that by

  // A big pool of first names for people, and surnames for officers and guards.
  const FIRST_NAMES = ('Aaliyah Abdul Ada Adrian Agnes Ahmed Aiko Alan Alejandro Alice Alma Amara Amir Anders Andre Angela Anika Anton Anya Archie Arjun Asha Astrid Aubrey Barnaby Bea Beatriz Benny Bernard Bianca Bjorn Blanca Boris Brenda Bruno Bryn Caleb Camila Carmen Cedric Celeste Chandra Chen Chiara Chidi Clara Clive Cole Cora Cyrus Dahlia Damian Daphne Darnell Deepa Delia Desmond Diego Dimitri Dolores Dominic Dora Duncan Edith Eduardo Eileen Elena Eli Elsa Emeka Emil Enzo Esme Esther Eugene Fatima Faye Fergus Fiona Flora Floyd Frida Gabe Gemma George Gia Gideon Gloria Grace Greta Gus Hadiza Hamza Hana Harold Harper Hattie Hector Heidi Hiro Holly Hugo Ida Ignacio Imani Ines Ingrid Irene Isaac Isla Ivan Jada Jamal Jasper Javier Jia Joaquin Jolene Jonah Josie Jules Juno Kai Kamal Kareem Keiko Kelvin Kenji Kira Kofi Kwame Lachlan Laila Lars Layla Leif Leon Leticia Liam Linus Lola Lorenzo Lottie Lucia Ludo Luna Mabel Magnus Maisie Malik Manuel Marge Mateo Maud Maya Mei Mercy Milo Mina Mira Moses Mustafa Nadia Naomi Nell Nico Nikhil Noor Nora Norman Odette Olga Omar Opal Orla Oscar Otto Pablo Paloma Pearl Pedro Penny Percy Petra Phoebe Pip Quentin Quinn Rafael Raj Ramona Ravi Reggie Remy Rhea Rocco Rohan Rosalind Rowan Ruby Rufus Sabine Sadie Salma Sana Santiago Saoirse Selma Sergio Shanice Silas Simone Sofia Stella Sunil Suzette Sven Tadeo Tamsin Tariq Tatiana Teresa Thandi Tobias Tova Tuan Uma Umberto Ursula Valentina Vera Victor Vikram Viola Wade Walter Wanda Wei Wendell Wilma Winston Xavier Ximena Yara Yasmin Yosef Yuki Yusuf Zadie Zainab Zara Zeke Zelda Zora').split(' ');
  const SURNAMES = ("Abernathy Acosta Adeyemi Alvarez Andersen Arroyo Bailey Banerjee Barros Beaumont Becker Bellamy Blackwood Booker Brannigan Briggs Cabrera Calloway Carmichael Castillo Chang Cho Cobb Costa Crane Cruz Dalton Delgado Diaz Dogan Donovan Doyle Drummond Dubois Eriksen Espinoza Fairbanks Farrow Ferreira Finch Fitzgerald Fontaine Fraser Fujimoto Gallagher Garrison Gentry Goldberg Grimes Gupta Haddad Halloran Hansen Harlow Hashimoto Hawkins Holloway Hoang Ibarra Ivanov Jankowski Jensen Kaminski Kapoor Keane Kendrick Khan Kimura Kowalski Lafferty Lam Larkin Lindqvist Lombardi Lowe Maddox Mahoney Malone Marquez Mbeki McCready Medina Mercer Mitchell Moreau Morales Mulligan Nakamura Navarro Nguyen Novak Nwosu O'Brien Okafor Ortega Osei Padilla Pancake Park Pemberton Petrov Pickett Quigley Quintero Radley Ramirez Rao Reyes Rhodes Rosario Rourke Salazar Sato Schultz Serrano Shah Sinclair Sokolov Stroud Sullivan Takahashi Thorne Torres Tran Underhill Valdez Vance Vargas Vasquez Villanueva Wagner Walcott Weatherby Whitaker Winslow Wolfe Yamamoto Yilmaz Zamora Zielinski").split(' ');
  const unused = { first: [], sur: [] };

  // No name comes round again until the whole pool has been handed out.
  function takeName(key, pool) {
    if (!unused[key].length) unused[key] = [...pool];
    return unused[key].splice(Math.floor(Math.random() * unused[key].length), 1)[0];
  }

  function nameFor(npc) {
    if (!npc.police) return takeName('first', FIRST_NAMES);
    const rank = npc.warder ? 'Guard' : npc.kind === 'swat' ? 'Sergeant' : 'Officer';
    return rank + ' ' + takeName('sur', SURNAMES);
  }


  // A few lines for each sort of person. One conversation is one set.
  const CHAT = {
    wimp: [
      ['Oh! You startled me.', 'I only came out to get milk, I swear.'],
      ['Um, hi.', 'You are not going to punch me, are you?'],
      ['I heard a car backfire this morning.', 'I hid for an hour.'],
    ],
    civilian: [
      ['Hey there.', 'Nice day for a walk, isn\'t it?'],
      ['The traffic round here is unbelievable.', 'Look both ways. Then look again.'],
      ['I have been saving for a car.', 'The one at Stick Motors. Any day now.'],
      ['The airport lost my suitcase again.', 'Third time this year!'],
      ['Try the burgers at the Conveniently Placed Convenience Store.', 'Best twelve dollars you will ever spend.'],
    ],
    tough: [
      ['What are you looking at?', '...Relax. I am messing with you.'],
      ['Been in a few scraps.', 'Tip: when they swing and miss, that is your chance.'],
      ['Gym\'s closed today.', 'So I am just standing here. Flexing.'],
    ],
    brute: [
      ['Hm.', 'You are small.'],
      ['Me and the prison guards go way back.', 'They never did find my spoon.'],
      ['I once stopped a bus.', 'With my face. Would not recommend.'],
    ],
    cop: [
      ['Move along, citizen.', 'And keep off the airport. The sign is there for a reason.'],
      ['Afternoon.', 'Stay out of trouble and we will get along fine.'],
    ],
    clerk: [
      ['Welcome in!', 'Stand by anything on the tables and press X to buy it.'],
      ['Hurt? The first aid kit fixes you right up.', 'The armor stops you getting hurt in the first place.'],
      ['Anything you buy goes on your hotbar.', 'Press its number to pick it, then hold right click to use it.'],
      ['Everything is in the basements.', 'Food and drink on the first, health and gear on the second.'],
    ],
    boss: [
      ['Morning! Your shift starts the moment you are in.', 'Do whatever lights up. Quick and tidy.'],
      ['Miss nothing in a shift and you get a tip.', 'Do it five times and I will think about a raise.'],
      ['Good worker, you.', 'Do not tell the others I said so.'],
    ],
    biker: [
      ['Welcome to Volt Cycles!', 'Pedal bikes at the top, the fast electric ones right at the bottom. Press X beside one to buy it.'],
      ['Torque is what gets you off the line.', 'The Sur-Ron has plenty. The Honda... has a lot of character.'],
      ['Got a bike you do not want?', 'Ride it up out front and hold J. I will give you a fair price.'],
    ],
    salesman: [
      ['Welcome to Stick Motors!', 'Cheap ones by the door, fast ones at the far ends. Press X beside one to buy it.'],
      ['Got a car you don\'t want?', 'Drive it up out front and hold J. I will take it off your hands, no questions.'],
    ],
  };

  let current = null;          // { speaker, name, lines, index, shown }
  let box, face, nameLine, textLine;

  function elements() {
    if (box || typeof document === 'undefined') return Boolean(box);
    box = document.getElementById('dialogue');
    if (!box) return false;
    face = document.getElementById('talk-face');
    nameLine = document.getElementById('talk-name');
    textLine = document.getElementById('talk-text');
    return true;
  }

  const pick = list => list[Math.floor(Math.random() * list.length)];

  const chattedOut = person => person.talkAgain > clock;

  // Who you could talk to right now, or null.
  function target(player) {
    if (player.stun || player.tased || !player.grounded) return null;
    if (player.inShop) {
      const person = Shop.staffNear(player);
      return person && !chattedOut(person) ? person : null;
    }
    let best = null, bestGap = REACH;
    for (const npc of NPCs.people) {
      if (chattedOut(npc) || npc.mood !== 'calm' || Player.layerOf(npc.body) !== Player.layerOf(player)) continue;
      const gap = Math.abs(World.dx(player.x, npc.body.x));
      if (gap < bestGap && Math.abs(npc.body.y - player.y) < 45) [best, bestGap] = [npc, gap];
    }
    return best;
  }

  // What they say depends on what has been going on.
  function linesFor(speaker, player) {
    const kind = speaker.warder ? 'guard' : speaker.kind === 'swat' ? 'cop' : speaker.kind;
    const staffer = kind === 'clerk' || kind === 'salesman' || kind === 'biker' || kind === 'boss';
    if (!speaker.police && Wanted.level > 0) return Chatter.wanted(kind, Wanted.level);   // they know
    if (!staffer && !speaker.police) {
      if (speaker.grudge > 0) return ['You again.', 'Don\'t think I have forgotten what you did.'];
      if (Aftermath.sites.some(s => Math.abs(World.dx(s.x, player.x)) < 1400)) {
        return pick([['Did you see that plane come down?!', 'I am never flying again.'], ['It is all over the news.', 'Two helicopters, and they still got my bad side.']]);
      }
      if (speaker.hp < speaker.type.hp) return ['Ow... everything hurts.', 'Some people have no manners.'];
    }
    if (!staffer && NPCs.health < 40) return ['You look awful.', 'Get yourself something from the convenience store.'];
    // Shop staff, guards and the odd in-character remark; otherwise small talk.
    if (staffer || (CHAT[kind] && kind !== 'civilian' && Math.random() < 0.25)) return pick(CHAT[kind]);
    const place = World.grip < 1 ? 'snow' : World.shops.length && World.typeAt(World.spawnX) === 'downtown' ? 'harbor' : null;
    return Chatter.conversation(kind, place);
  }

  function close() {
    if (current?.speaker) current.speaker.talking = false;
    current = null;
    if (elements()) box.hidden = true;
  }

  // E: start a chat, finish the line being typed, or move to the next one.
  function press(player) {
    if (current) {
      const line = current.lines[current.index];
      if (current.shown < line.length) current.shown = line.length;
      else if (current.index + 1 < current.lines.length) { current.index++; current.shown = 0; }
      else close();
      return;
    }
    const speaker = target(player);
    if (!speaker) return;
    speaker.name = speaker.name || nameFor(speaker);
    speaker.talking = true;
    speaker.talkAgain = clock + AGAIN;
    current = { speaker, name: speaker.name, lines: linesFor(speaker, player).map(Device.text), index: 0, shown: 0, time: 0 };
  }

  function update(dt, player) {
    clock += dt;
    if (!current) return;
    const { speaker } = current;
    const gone = speaker.mood && speaker.mood !== 'calm';
    if (gone || player.stun || player.tased || Player.layerOf(player) !== Player.layerOf(speaker.body)
        || Math.abs(World.dx(player.x, speaker.body.x)) > LEAVE) {
      close();
      return;
    }
    current.time += dt;
    current.shown = Math.min(current.lines[current.index].length, current.shown + TYPE_SPEED * dt);
  }

  // Head and neck, close up.
  function drawHead(ctx, body) {
    const w = ctx.canvas.width, h = ctx.canvas.height;
    ctx.clearRect(0, 0, w, h);
    ctx.save();
    ctx.lineCap = 'round';
    ctx.strokeStyle = '#8a8f98';
    ctx.lineWidth = 9;
    const x = w / 2, y = h * 0.43, r = w * 0.3;
    ctx.beginPath();                        // neck
    ctx.moveTo(x, y + r);
    ctx.lineTo(x, h - 6);
    ctx.stroke();
    ctx.fillStyle = '#f4f5f7';
    ctx.beginPath();
    ctx.arc(x, y, r, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
    if (body.hat) {
      ctx.fillStyle = body.hat;
      ctx.strokeStyle = '#111';
      ctx.lineWidth = 2.5;
      ctx.beginPath();
      ctx.arc(x, y - r * 0.18, r * 1.02, Math.PI * 1.04, Math.PI * 1.96);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
    }
    ctx.restore();
  }

  function render() {
    if (!elements()) return;
    box.hidden = !current;
    if (!current) return;
    const line = current.lines[current.index];
    const text = line.slice(0, Math.floor(current.shown));
    if (nameLine.textContent !== current.name) nameLine.textContent = current.name;
    if (textLine.textContent !== text) textLine.textContent = text;
    drawHead(face.getContext('2d'), current.speaker.body);
  }

  return { press, update, render, close, target, get current() { return current; } };
})();
