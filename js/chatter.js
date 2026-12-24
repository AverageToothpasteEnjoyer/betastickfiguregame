// Small talk. Each topic has openers and follow-ups, and any opener can go with
// any follow-up, so ten of each make a hundred different conversations.
const Chatter = (() => {
  const topic = (open, close, only) => ({ open: open.split('\n').map(s => s.trim()), close: close.split('\n').map(s => s.trim()), only });

  const TOPICS = {
    weather: topic(`Nice weather we are having.
      Looks like it might rain later.
      That sun is something else today.
      I checked the forecast this morning.
      You feel that breeze?
      The clouds look weird today.
      I left my umbrella at home again.
      Is it just me or is it warm?
      The sky has been the same all week.
      My knee says a storm is coming.`,
    `Not that I can do anything about it.
      The forecast is never right anyway.
      I am dressed completely wrong for it.
      My grandma would know what it means.
      Either way, I am staying outside.
      Good day to do absolutely nothing.
      I blame the weatherman personally.
      You can't argue with the sky. I tried.
      Still beats being stuck indoors.
      Ask me again in five minutes.`),
    traffic: topic(`The traffic here is unbelievable.
      A car honked at me for existing.
      I waited ten minutes to cross the road.
      Did you see how fast that one went?
      Nobody uses a turn signal any more.
      I saw a bus take up two lanes.
      Somebody double parked outside my place.
      The road was quiet this morning. Too quiet.
      I got splashed by a pickup.
      Every driver in this town is in a hurry.`,
    `Look both ways. Then look again.
      I walk everywhere now. It is safer.
      Somebody should do something. Not me.
      I would drive better, if I could drive.
      The police never see it when it counts.
      My nerves cannot take it.
      I wrote the mayor. No reply yet.
      At least the sidewalk is still ours.
      One day I will own a tank.
      Stay on the kerb, friend.`),
    cars: topic(`I have been saving up for a car.
      Have you seen the sports cars at Stick Motors?
      My cousin bought a Beetle.
      I test sat a Mustang once.
      That Lamborghini costs more than my house.
      I had a van. I miss that van.
      Pickup trucks are having a moment.
      I want a Jeep so bad.
      My neighbour washes their car every day.
      I learned to drive in a school bus. Long story.`,
    `The cheap ones are by the door, they tell me.
      Any year now it will be mine.
      I can afford one wheel so far.
      Don't park it anywhere you love.
      Insurance alone would finish me.
      I would only crash it anyway.
      You look like someone who would steal one.
      I practise the engine noises at home.
      A bicycle never asks for fuel.
      If you get one, give me a lift.`),
    planes: topic(`I flew somewhere last week.
      I saw a jet come in very low.
      The airport lost my suitcase.
      The airport put up a very stern sign.
      I always wanted to be a pilot.
      A 737 woke me up at dawn.
      Plane tickets are on sale.
      I cannot sleep on planes.
      The peanuts on my flight were one peanut.
      My uncle says he can land anything.`,
    `I am never flying again. Until Tuesday.
      Keep your wheels down, that is my advice.
      I clap when we land. Every time.
      How do they even stay up there?
      I prefer the ground. It is reliable.
      The window seat is worth fighting for.
      Somebody ought to lock those planes.
      Seat belts. That is all I am saying.
      Still waiting on that refund.
      If you fly one, please tell me first.`),
    food: topic(`I could really go for a burger.
      The corner shop burgers are unreal.
      I skipped breakfast and regret it.
      I tried cooking last night.
      Somebody ate my sandwich at work.
      There is a soup I keep thinking about.
      I am on a diet. Day one. Again.
      My fridge has one lemon in it.
      I put hot sauce on everything.
      Pizza is a food group, right?`,
    `Twelve dollars well spent, though.
      My stomach is filing a complaint.
      The smoke alarm was very supportive.
      Some things you never forgive.
      I would trade my hat for a snack.
      Lunch cannot come soon enough.
      I have no self control and I am fine with it.
      Don't tell my doctor.
      Rosa at the shop knows my order.
      Anyway, now you are hungry too.`),
    work: topic(`My boss scheduled a meeting about meetings.
      I work nights at the warehouse.
      I got promoted to the same job.
      I am on my lunch break.
      I have not had a day off in ages.
      My office chair finally gave up.
      I quit this morning. Felt great.
      They want me to work Saturday.
      I count boxes for a living.
      The new hire already has my parking spot.`,
    `It pays the bills. Some of them.
      I am thinking of becoming a pigeon.
      Nobody would notice if I left. I checked.
      Retirement is only forty years away.
      I do my best work while not working.
      The coffee is the only reason I stay.
      Don't tell anyone you saw me out here.
      My resume is mostly confidence.
      I deserve a raise, or a nap.
      Are you hiring, by any chance?`),
    home: topic(`My neighbours practise drums at midnight.
      I just painted my front door.
      The rent went up again.
      My roof has a leak with a personality.
      I bought a plant.
      I locked myself out this morning.
      I assembled a shelf with only two parts left over.
      My bed is the best thing I own.
      The new house down the road is very cute.
      I still have boxes from when I moved.`,
    `Home sweet home, apparently.
      I am handling it extremely calmly.
      The landlord says it is a feature.
      I will deal with it next year.
      At least nobody has crashed into it.
      You should come over. Not today. Or soon.
      Adulthood was a trap.
      I talk to the furniture now.
      Sleep is how I solve most problems.
      That is the whole story, sadly.`),
    pets: topic(`My dog ate a whole sock.
      I have a goldfish named Admiral.
      A pigeon has been following me.
      My cat knocked my phone off the table.
      I want a parrot that does taxes.
      A duck stared at me for a full minute.
      I feed a crow and now it brings me things.
      My hamster runs more than I do.
      I am dog sitting for a friend.
      A squirrel stole my pretzel.`,
    `We are not speaking at the moment.
      Animals know something we don't.
      I respect the confidence, honestly.
      It was personal. I could tell.
      I would do anything for that creature.
      The vet knows me by name.
      I think it is planning something.
      Honestly the best company there is.
      I have photos. Hundreds.
      Do you have any pets? You look like a lizard person.`),
    sports: topic(`Did you catch the game last night?
      I joined a bowling league.
      I ran a whole block yesterday.
      The Stickland Rovers lost again.
      I took up jogging.
      My team has not won since I was little.
      I can do one push up. A good one.
      I tried the ski slopes once.
      There is a fight club behind the library. It is for chess.
      I bought running shoes.`,
    `I am still recovering.
      Next season is our season.
      The referee needs glasses.
      Mostly I am in it for the snacks.
      My legs have opinions about it.
      I have a trophy for turning up.
      It is about taking part, they say. They lie.
      Don't ask for the score.
      I peaked in gym class.
      You look like you could outrun the police.`),
    tech: topic(`My phone is at three percent.
      The internet has been down all morning.
      I got a smart toaster.
      I forgot every password I own.
      My TV only gets the news now.
      I printed an email once, for safety.
      My watch says I have walked nine steps.
      I updated something and everything moved.
      I still have a flip phone.
      The vending machine took my coin.`,
    `Technology and I are on a break.
      I turned it off and on. Twice.
      The future is very annoying.
      I blame whoever invented the charger.
      I am going back to paper.
      The toaster knows too much.
      A kid fixed it in four seconds.
      It was working yesterday, I swear.
      Do you know anything about computers? No? Same.
      Anyway, I hit it and now it works.`),
    money: topic(`Everything costs more than it did.
      I found a coin on the pavement.
      I have been budgeting.
      I lent a friend twenty dollars.
      The bank charged me for having no money.
      I keep my savings in a sock.
      I bought something I do not need.
      I almost won the lottery. One number.
      Payday is still a week away.
      My wallet has a moth in it.`,
    `Money comes and money goes. Mostly goes.
      The moth is fine, thanks for asking.
      Don't get any ideas about my pockets.
      I will be rich by spring. Which spring, I don't say.
      I can't afford to think about it.
      The sock is getting lighter.
      If you see cash on the ground, it was mine.
      Selling a car would sort me right out.
      I am one burger from broke.
      Still, can't complain. Well, I can.`),
    health: topic(`I have been getting more sleep.
      My back clicks when I stand up.
      I drank a whole glass of water today.
      I have a cold coming on.
      I tried yoga.
      I sneezed so hard I saw the future.
      My doctor says I should walk more.
      I stubbed my toe on the way out.
      I feel amazing and I don't trust it.
      I woke up with a crick in my neck.`,
    `The first aid kit at the shop fixes anything.
      I am basically an athlete now.
      I will walk it off. Slowly.
      Getting old is not for the weak.
      I looked it up and now I am worried.
      Rest and soup, that is my plan.
      Do not make me laugh, it hurts.
      My body filed for early retirement.
      A nap would sort it.
      You should drink some water too.`),
    dreams: topic(`I dreamt I could fly without a plane.
      I had a dream my teeth were cars.
      I want to open a tiny bakery.
      Some day I will see the desert at sunrise.
      I dreamt I was the mayor.
      I have been thinking about moving to the snow.
      I want to learn the accordion.
      Last night I dreamt I was a stick figure. Oh wait.
      I plan to write a novel.
      I dreamt a helicopter adopted me.`,
    `Then my alarm went off, naturally.
      Don't laugh. I am serious.
      I have told nobody but you. And six others.
      It could happen. Stranger things have.
      I got as far as buying a notebook.
      What do you think it means?
      I will start on Monday. Some Monday.
      Everybody needs something.
      My family is not supportive.
      What is your dream? Let me guess: crime.`),
    family: topic(`My mum calls me every hour.
      My brother borrowed my hat and lost it.
      My sister is a prison guard.
      Grandpa says he invented the sandwich.
      My cousin is staying for a week. It has been a year.
      My dad tells the same joke every dinner.
      My aunt knits sweaters for lamp posts.
      My nephew bit me.
      We are having a reunion. Send help.
      My twin and I look nothing alike. Or exactly alike. Hard to tell.`,
    `Family, what can you do.
      I love them from a safe distance.
      We do not talk about it at the table.
      It runs in the family, I am afraid.
      I am the normal one, if you can believe it.
      Holidays are going to be interesting.
      I changed the locks. They had spare keys.
      Anyway, call your mum.
      I have their number blocked until Friday.
      Still, I would not swap them. For less than a car.`),
    neighbourhood: topic(`They say someone escaped from the prison.
      The old man on the corner knows everything.
      Somebody keeps ignoring the airport signs.
      The tower block has a ghost, apparently.
      A food truck showed up out of nowhere.
      I heard sirens all night.
      They are building something by the docks.
      The airport has a new security guard. Just the one.
      There was a fist fight outside the dealership.
      My street lamp blinks in code.`,
    `You did not hear it from me.
      I mind my own business, loudly.
      The neighbourhood has gone very strange.
      I watch it all from my window.
      Nobody ever tells the police anything.
      It keeps the place interesting.
      I moved here for the quiet. Ha.
      Lock your doors, that is all.
      Probably nothing. Probably.
      Were you involved? Don't answer that.`),
    existence: topic(`Do you ever wonder why we are so thin?
      I looked at my hands today. No fingers.
      If you walk far enough, you end up where you started.
      Why is everyone here the same height?
      I have never once seen my own back.
      Do you think someone is controlling you?
      The sun never really moves, have you noticed?
      I cannot remember being a child.
      What if the sky is just painted on?
      Sometimes I forget what I was doing and just stroll.`,
    `Don't think about it too hard.
      Anyway, lovely chatting.
      I have been up since four.
      The others say I should stop asking.
      It keeps me awake, you know.
      Forget I said anything.
      You felt it too, didn't you?
      My head is just a circle. A circle!
      There are no answers, only pavement.
      Right, back to walking in one direction.`),
    jokes: topic(`I have a joke about a plane, but it might not land.
      Why did the stick figure cross the road? Traffic let him.
      I saw a sign that said no jokes. I ignored it.
      I told my car a joke. It did not turn over.
      What do you call a stick in a hurry? A dash.
      I was going to tell a jail joke, but it has a long sentence.
      My friend drew me a map. I am all over it.
      I would tell you a skeleton joke, but we are basically one.
      The burger joke is good, but a bit cheesy.
      I asked for a haircut. There was nothing to cut.`,
    `...Tough crowd.
      I have been working on that all week.
      You can laugh. It is allowed.
      My last audience was a pigeon.
      Don't steal it. It is all I have.
      I will be here all day. Literally.
      That one kills at funerals.
      No? Not even a little?
      I will see myself out. I am already out.
      Tell your friends. If you have any.`),
    crime: topic(`Somebody stole a police car last week.
      I saw someone stroll right past the airport sign.
      My bike went missing.
      I heard the prison bars are not as strong as they look.
      A person punched a school bus yesterday.
      I always lock my doors now.
      The cops carry tasers these days.
      I witnessed a carjacking before lunch.
      They say the guards carry the keys on them.
      Someone has been selling cars that are not theirs.`,
    `I didn't see anything. I never do.
      Some people just have no manners.
      I hope they throw away the key.
      You would not know anything about it, would you?
      This town used to be quiet, I think.
      Five stars brings out the helicopters, you know.
      I keep my hands where people can see them.
      Crime does not pay. Selling cars does.
      I would make a terrible criminal. I wave at cops.
      Stay out of trouble, if you know how.`),
    music: topic(`I have had one song stuck in my head all day.
      I am learning the ukulele.
      I went to a concert in a car park.
      My band needs a drummer.
      I sing in the shower, loudly.
      The radio played the same song nine times.
      I whistle when I am nervous.
      I found my old cassette tapes.
      Someone busks by the bank with a saucepan.
      I wrote a song about a burger.`,
    `It is not good, but it is loud.
      The neighbours have left notes.
      Want to hear it? Too late, you are leaving.
      Music was better when I was younger. Yesterday.
      I only know the one chord.
      I am very popular with dogs.
      We are called The Stick Figures. Obviously.
      Turn it up, that is my motto.
      I have no rhythm and no regrets.
      La la la. Sorry.`),
    holiday: topic(`I am saving up for a holiday.
      I went to the desert once.
      The mountains are lovely this time of year.
      I spent a week at a farm.
      I took a road trip that went in a circle.
      The forest walk is nice if you do not get lost.
      I sent myself a postcard.
      I never unpacked from last time.
      The beach at the harbor is mostly crates.
      I want to go somewhere with no people.`,
    `I came back more tired than I left.
      Ten out of ten, would nap again.
      The photos are all of my thumb. If I had thumbs.
      You should go. Somewhere. Far.
      Home is nicer after, though.
      I got sunburnt on my outline.
      The souvenir broke on the way back.
      Next time I am taking the train. If they build one.
      It was mostly queueing.
      Anyway, back to real life.`),
    time: topic(`Is it Monday already?
      I thought today was Sunday.
      The days are going so fast.
      I have been waiting for the bus an hour.
      I woke up at noon.
      My watch stopped at a quarter to three.
      It was light out when I left. It still is.
      I am early for something, I forget what.
      I blinked and it was afternoon.
      I have nowhere to be, for once.`,
    `Time is a scam.
      I will think about it later.
      There is never enough of it, or too much.
      Do not rush me.
      I plan to waste the rest thoroughly.
      Anyway, you are keeping me. Kidding.
      The bus is not coming. I accept that.
      Where does it all go?
      I should write things down.
      See you same time tomorrow, maybe.`),

    // Only said on certain maps.
    coffee: topic(`I need coffee before I can have opinions.
      The café on the corner burnt my toast and my soul.
      I have had four cups. I can see sounds.
      Decaf is just hot sadness.
      Somebody wrote my name wrong on the cup again.
      I do not trust people who like tea more than coffee.
      They put a leaf in my latte. A leaf.
      My coffee order has six words in it.
      I once drank a whole pot waiting for a bus.
      The smell alone gets me out of bed.`,
    `Do not talk to me until the second cup.
      I would trade my bike for a refill.
      It is a lifestyle, not a drink.
      Be kind to your barista. They know things.
      Medically, I am about forty percent bean.
      Do not tell my doctor.
      Some mornings it is the only thing holding me up.
      Black. Like my mood.
      I tip well. Out of fear.
      Mind the cup. It is hot, like they said.`),
    movies: topic(`Have you seen that new movie about the talking car?
      I fell asleep at the cinema again.
      The popcorn cost more than the ticket.
      Every film is a sequel these days.
      I cried at a cartoon last week.
      Somebody talked through the whole film.
      I can do the whole speech from my favourite one.
      They made a remake of a remake.
      The trailer was better than the movie.
      I watched a whole series in one night.`,
    `No spoilers. I mean it.
      The book was better. Always is.
      I liked the dog. The dog was good.
      Five stars for the snacks.
      Two thumbs up. I only have the two.
      I would watch it again, with a pillow.
      The ending made no sense. I loved it.
      Do they ever just let the hero lose?
      Never trust a film with a number in the title.
      I am still thinking about the car chase.`),
    gardening: topic(`My tomatoes are finally coming in.
      Something is eating my lettuce.
      I talk to my plants. They listen.
      The cactus has been blooming for a week.
      My neighbour's hedge is attacking my fence.
      I grew a pumpkin the size of a tire.
      Weeds again. They never take a day off.
      I planted sunflowers and now I have a jungle.
      The garden gnome has moved again.
      Compost is the secret to everything.`,
    `Gardening is just waiting with dirt on your hands.
      I think the squirrels are working together.
      Plants never judge you. Much.
      Bring a hat. The sun is rude out there.
      I am up to my elbows in mulch.
      One day I will grow something that lives.
      It is cheaper than therapy.
      They say the roses like jazz.
      The bees and I have an understanding.
      Do not step on the beans.`),
    books: topic(`I am reading a book about a lighthouse keeper.
      The library has a new section for mysteries.
      I only read the last page first.
      I have a stack of books taller than me.
      Someone spoiled the ending in the first chapter.
      I dog-eared a page and felt terrible.
      There is a book club on my street. It is mostly cake.
      I read the whole thing in one sitting.
      The sequel is never as good.
      I found a note inside a used book.`,
    `Ten out of ten, would read the back cover again.
      It is lighter than my phone, honestly.
      I smell every new book. Do not judge.
      The cat sat on the bookmark.
      A good book is a free holiday.
      I lend them out and never see them again.
      Nobody told me the dragon dies.
      Reading by the window, that is the dream.
      The author lives somewhere near here, I hear.
      Page one hundred is where it gets good.`),
    fitness: topic(`I started jogging this week.
      My gym membership is mostly a donation.
      I did ten push ups and then the floor won.
      I just bought running shoes. Halfway there.
      My smartwatch says I should stand up.
      Stretching feels better than it should.
      I tried yoga. My back says no.
      Everyone at the gym stares at themselves.
      I ran for a bus and missed it anyway.
      I did a plank for a whole minute. Felt like a year.`,
    `Tomorrow I will run twice as far.
      My legs filed a complaint.
      It is mostly the snacks after that count.
      If you see me running, something is chasing me.
      Do not tell me about protein.
      Sore, but in a good way. Mostly.
      Cardio is just walking, but sweatier.
      At least stick figures have no belly to lose.
      I would rather punch a bag. Or a guard.
      Mind the stairs. They are the real workout.`),
    space: topic(`Did you know there are more stars than grains of sand?
      I looked at the moon for an hour last night.
      Imagine living on a rocket.
      Somebody said they saw a UFO over the airport.
      I wanted to be an astronaut.
      The sky was so clear I could see the planets.
      They found another planet, apparently.
      I wonder what it is like with no gravity.
      There was a shooting star last night.
      Space is cold and empty. Like my fridge.`,
    `I would go, if the snacks are good.
      I made a wish. Cannot say what.
      I bet it has no parking either.
      Makes your problems look tiny.
      Wake me when we have a moon base.
      The planes here are as high as I go.
      If they find a nice planet, save me a seat.
      I would miss the burgers.
      Somewhere out there a stick figure looks back.
      Do not stare too long. You will get dizzy.`),
    fashion: topic(`Is it just me, or are hats back?
      I have worn the same line for a decade.
      Everyone is wearing orange lately.
      My cousin has a shirt with a pocket on the pocket.
      Stripes make you look taller. Probably.
      I bought a scarf and it was a mistake.
      Sunglasses make me feel invisible.
      I wore my best shoes and then it rained.
      Socks with sandals is a bold choice.
      I dressed up for nothing.`,
    `Style is just confidence with better lighting.
      At least my outfit matches the street.
      Hats hide everything. Try one.
      Black goes with everything. Even prison.
      Never trust anyone in white at a barbecue.
      I think I look great. That is what counts.
      Fashion is a form of self defence.
      I will spend more on shoes than on the rent.
      You could pull off a beanie.
      Look sharp, you never know who is watching.`),
    sleep: topic(`I did not sleep at all last night.
      I slept twelve hours and still feel tired.
      My alarm and I are not on speaking terms.
      I had a dream about a giant sandwich.
      The neighbour's dog barked all night.
      I counted sheep and lost count at four.
      I nap whenever I can. It is a talent.
      I fell asleep on the bus and rode to the end.
      Whoever invented mornings should apologise.
      My pillow and I have grown close.`,
    `Five more minutes. Always five more.
      If I fall asleep standing, wake me gently.
      Sleep is the best thing I do.
      A nap is just a small holiday.
      I will sleep when I am retired.
      Do not wake me for anything less than pizza.
      It is the only honest rest in this town.
      Even prison has a bed. I checked.
      The secret is a cold room.
      Tell the dog to be quiet, please.`),
    town: topic(`This town used to be so much quieter.
      Did you know there is an airport out past downtown?
      I have lived here my whole life and still get lost.
      There is a shop in the basement of that building. Stairs and everything.
      The old buildings are being knocked down.
      I heard the mayor is a retired wrestler.
      Somebody painted the fence overnight.
      The hills out there look nice in the evening.
      They put a new crossing in. It does nothing.
      Folks around here talk about everything but the prison.`,
    `It grows on you, like moss.
      Keep walking, you will find something.
      Right. That is why I never leave.
      I like it, honestly. Mostly the quiet bits.
      Everyone knows everyone. Sadly.
      I miss the old market.
      Ask anyone. They will point the wrong way.
      It could use more benches.
      Not bad for a place made of lines.
      If you get lost, go toward the tall buildings.`),
    shopping: topic(`I stood in the shop for an hour and bought one pack of gum.
      The prices in the basement shop are fair.
      I keep a bag of snacks for emergencies.
      I always buy water and never drink it.
      The clerk knows my order already.
      I tried the energy drink. I could see time.
      Armor is expensive, but so are hospitals.
      I carry a first aid kit now. Just in case.
      Do not buy the pizza when you are angry.
      Sales make me spend more, somehow.`,
    `Save the good stuff for when you need it.
      Keep it on your hotbar for later.
      A full bag is a happy bag.
      Money is only paper with extra steps.
      I always check the second basement first.
      I never leave home without a burger.
      Spend it, or someone will take it. Ask the police.
      Worth every dollar. Almost.
      The knuckles are tempting, I will admit.
      Stock up before you go anywhere dangerous.`),
    prison: topic(`I heard the food in the prison is terrible.
      Somebody told me the cells have numbers.
      I know a guy who was inside for a week.
      They say nobody gets out of there easy.
      There was a plane crash near the prison, I think.
      The guards do not blink. I have checked.
      If you ever get caught, stay quiet and wait.
      I would never survive a day in there.
      They say the bars can be broken, if you are loud.
      I do not even jaywalk, for the record.`,
    `Take the keys from a guard and run.
      I would just read the whole time.
      Five stars and they do not let you out. That is the rumour.
      Stay on the right side of the cops.
      I bring them cookies. Just in case.
      Break a door and the alarm goes. Everyone knows.
      Never go there. Not even to visit.
      Orange is not my colour.
      Someone has to make it out one day.
      Eight cells. Three of them are always empty.`),
    snow: topic(`It is freezing out here.
      I cannot feel my circle. My head, I mean.
      The roads are pure ice today.
      I built a snowman and it moved.
      I fell over three times on the way here.
      My cocoa froze solid.
      There is snow in my everything.
      I saw a car slide straight past its house.
      The lodge has the last working heater.`,
    `Brake early, that is the trick.
      I moved here on purpose. Imagine.
      Spring is a rumour.
      I need a bigger hat.
      Walk like a penguin, you will be fine.
      The hot drinks are the only good part.
      I am not leaving, I am stuck.
      You are dressed like it is summer.
      Watch the ice. It watches you.
      Brr. That is all I have got.`, 'snow'),
    harbor: topic(`The port never sleeps.
      A crane almost picked me up.
      There is a container that hums at night.
      The factory smoke smells like Tuesday.
      I load ships all day.
      A ship horn went off right by my ear.
      The seagulls run this town.
      Somebody lost a crate of rubber ducks.
      The skyscrapers block my sunshine.
      The downtown traffic is worse than ever.`,
    `Welcome to Port Stick.
      The pay is salty, like everything.
      Keep your sandwich away from the birds.
      I don't ask what is in the boxes.
      You get used to the noise. WHAT?
      The sea is nice if you squint.
      Watch your head under the cranes.
      City life, eh.
      I am moving inland one day.
      Smells like fish and ambition.`, 'harbor'),
    guard: topic(`Back away from the bars.
      You again. Settle in.
      I have walked this corridor four hundred times today.
      Lights out is when I say it is.
      Someone dug a tunnel with a spoon last week.
      The food here is not my fault.
      My shift ends in six hours.
      Do you know how many keys I carry?
      Cell three snores. Loudly.
      The warden wants everything spotless.`,
    `Don't get any ideas.
      These keys stay with me. Why are you looking at them?
      Serve your time and we are fine.
      I have seen every escape there is. Mostly.
      That door is stronger than it looks. Probably.
      I never wanted to work indoors.
      Make one noise and the whole block hears it.
      Visiting hours are never.
      I would rather be at the beach.
      Now keep it down.`, 'guard'),
    cop: topic(`Quiet shift so far.
      I have written nine tickets today.
      Someone reported a suspicious pigeon.
      My taser needs charging.
      I have been on my feet since dawn.
      Dispatch keeps sending me to the airport.
      The paperwork on a stolen plane is unreal.
      I used to be in traffic. Never again.
      The sergeant took my doughnut.
      Somebody keeps breaking out of our prison.`,
    `Don't make my day longer.
      Move along, citizen.
      I have got my eye on you. One of them.
      Stay out of trouble and we get along fine.
      And no, you can't see the taser.
      I did not sign up for helicopters.
      Jaywalking is still a thing, you know.
      Have a lawful afternoon.
      I retire in thirty one years.
      Keep your fists to yourself.`, 'cop'),
    wantedMax: topic(`It is you. Five stars. Please stay away from me.
      Is that a whole army behind you?
      I have never seen so many sirens.
      The whole town is looking for you.
      You are the most wanted stick in the world.
      I am not looking. I am looking away.
      They say they will lock you up forever.
      The helicopters are loud, you know.
      You are on every screen.
      They are not going to let this go.`,
    `If they catch you, you are not coming out. Unless you break out.
      Run. Or hide. Or run and hide.
      Forever is a long time in a cell.
      I will say I never met you.
      I admire your commitment, truly.
      Do not come near my house.
      The prison is a bad place for a holiday.
      Whatever you did, it was a lot.
      Good luck. You will need all of it.
      I did not see anything, officer. Nothing.`, 'wanted'),
    wantedLow: topic(`Hang on. I know that face.
      An officer was just asking about you.
      You have got a star on you, don\'t you?
      Somebody called the police. It wasn\'t me.
      You look like you are in a bit of trouble.
      I heard a siren. Was that for you?
      They are looking for somebody your height.
      Don\'t stand so close to me right now.
      What did you do this time?
      My neighbour just described you on the phone.
      You keep looking over your shoulder.
      The police scanner mentioned a suspicious stick.
      I saw that. Just so you know.
      Are you running from someone?
      There is a patrol asking around.
      You are sweating, friend.
      I don\'t want any part of this.
      Word travels fast around here.
      Aren\'t you supposed to be hiding?
      A cop just ran past looking very annoyed.`,
    `I\'d lie low for a bit if I were you.
      If they ask, you went the other way.
      Get indoors before someone spots you.
      Stay out of sight and it will blow over.
      I have not seen a thing. Probably.
      You did not hear it from me.
      Walk, don\'t run. Running looks guilty.
      I would say sorry to somebody.
      Just leave me out of it.
      They forget eventually. Usually.
      Keep your hands to yourself till then.
      Maybe try not punching anyone for a while.
      There is no reward yet. Lucky you.
      Don\'t bring them to my door.
      Wear a hat or something.
      I am very bad at keeping secrets.
      Find somewhere quiet and wait it out.
      Mum always said to avoid your sort.
      Good luck. You will need a little.
      Now shoo, before they see us talking.`, 'wanted'),
    wantedHigh: topic(`You are all over the news!
      That is you! The one with the stars!
      Every officer in town is after you.
      The radio just read out your description.
      Are those helicopters for you?
      Please don\'t hurt me, I have a goldfish.
      My phone just got an emergency alert about you.
      You should not be out in the open.
      They have roadblocks up because of you.
      I have never met a fugitive before.
      Oh no. Oh no no no. It\'s you.
      The whole street is hiding from you.
      They are saying you are extremely dangerous.
      Your face is on every screen in town.
      I can hear sirens from three directions.
      What did you even do to get that many stars?
      The police are not playing any more.
      Somebody is going to film this.
      I was having such a normal day.
      You have got some nerve walking around.`,
    `Please go and be wanted somewhere else.
      Run. Why are you talking to me?
      I am going to pretend I fainted.
      Turn yourself in, they might be gentle.
      If anyone asks, I screamed bravely.
      You have about ten seconds, I reckon.
      This is above my pay grade.
      Can I get an autograph before they arrive?
      Don\'t take me hostage, I talk too much.
      Get off the street and stay off it.
      The taser is not fun. Ask my uncle.
      Prison food is worse than you think.
      I am calling my mum, not the police.
      Whatever happens, I was never here.
      Stay away from my car.
      They will not stop until you hide.
      I admire it and I hate it.
      My legs have stopped working. Carry on.
      Tonight\'s news is going to be great.
      Nice knowing you, I suppose.`, 'wanted'),
    wantedScared: topic(`Eek! It\'s the wanted one!
      Please, take my lunch money.
      I did not see you. My eyes are closed.
      Oh dear. Oh dear, oh dear.
      Is this a robbery? It feels like a robbery.
      I knew I should have stayed in bed.
      W-w-what a lovely crime you are having.
      I am not a witness. I am barely a person.
      Don\'t look at me like that.
      My knees have gone all wobbly.
      You are not going to steal me, are you?
      I have already forgotten your face.`,
    `Please leave. Politely. Please.
      I will not tell a soul. I don\'t know any.
      Can I go home now?
      I am going to faint in a moment.
      I never call the police. Phones scare me.
      Take the whole sidewalk, it is yours.
      My mum is expecting me alive.
      I will hide in a bin until you are gone.
      This is the worst walk of my life.
      You seem nice. Please stay nice.
      I only came out for bread.
      Just blink if I am allowed to run.`, 'wanted'),
    wantedTough: topic(`Heard the cops want you.
      Stars on your head. Cute.
      So you are the big criminal, huh.
      I have had more stars than that.
      The law is looking for you, pal.
      You are making a lot of noise in my town.
      Sirens again. Your doing, I bet.
      Somebody has been a busy little troublemaker.
      You don\'t look that dangerous.
      They sent helicopters for THAT?
      Running from the badge, are we?
      I should turn you in for the fun of it.`,
    `Don\'t get caught near me.
      I hate cops. I hate you slightly less.
      Keep your head down, amateur.
      Prison is fine. Bring a spoon.
      If they grab you, swing first.
      Not my problem. Not yet.
      Bring me into it and you\'ll regret it.
      Respect. A little. Don\'t push it.
      They never search behind the dumpsters.
      Run faster than that, is my advice.
      First time? It shows.
      I never saw you, and you never saw me.`, 'wanted'),
    wantedStaff: topic(`You are the one on the radio!
      I have a very quiet alarm button back here.
      We don\'t usually serve fugitives.
      Did you bring the police in with you?
      Please don\'t rob the place.
      There are sirens outside. For you, I take it.
      My manager is not going to like this.
      You are tracking trouble all over my floor.
      I saw your picture on the little TV.
      Um. Shopping? Now? With all that going on?
      The security camera has your good side.
      You picked a funny time to drop in.`,
    `Money is money, I suppose.
      Buy something or go, quickly.
      If they ask, you are a mannequin.
      I will count to a hundred before I call.
      Don\'t break anything on the way out.
      Cash only for wanted people. New rule.
      You can stay till the sirens pass. Maybe.
      I do not get paid enough for this.
      Just keep it civil in here.
      The back stairs won\'t save you, by the way.
      No refunds if you get arrested.
      I am going to stand very still now.`, 'wanted'),
  };

  // Deal lines like cards, so none comes round again until the rest have.
  const decks = new Map();
  function draw(list) {
    let deck = decks.get(list);
    if (!deck || !deck.length) {
      deck = [...list];
      for (let i = deck.length - 1; i > 0; i--) {
        const j = Math.floor(Math.random() * (i + 1));
        [deck[i], deck[j]] = [deck[j], deck[i]];
      }
      decks.set(list, deck);
    }
    return deck.pop();
  }

  const everyday = () => Object.values(TOPICS).filter(t => !t.only);

  // One conversation. `place` is 'snow', 'harbor' or null.
  function conversation(kind, place) {
    let t;
    if (kind === 'cop' || kind === 'guard') t = TOPICS[kind];
    else if (place && Math.random() < 0.3) t = TOPICS[place];
    else {
      const list = everyday();
      t = list[Math.floor(Math.random() * list.length)];
    }
    return [draw(t.open), draw(t.close)];
  }

  // What someone says when the police are after you: it depends on who they are
  // and how many stars you have.
  function wanted(kind, level) {
    const t = kind === 'clerk' || kind === 'salesman' || kind === 'biker' || kind === 'boss' ? TOPICS.wantedStaff
      : kind === 'wimp' ? TOPICS.wantedScared
      : kind === 'tough' || kind === 'brute' ? TOPICS.wantedTough
      : level >= 5 ? TOPICS.wantedMax : level >= 3 ? TOPICS.wantedHigh : TOPICS.wantedLow;
    return [draw(t.open), draw(t.close)];
  }

  return { conversation, wanted, TOPICS };
})();
