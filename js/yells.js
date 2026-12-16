// What officers shout when they see you break the law. One list per crime;
// no line comes round again until the rest of its list has been used.
const Yells = (() => {
  const lines = text => text.trim().split('\n').map(s => s.trim());

  const LISTS = {
    assault: lines(`
      HEY! Leave them alone!
      Hands off! Now!
      I saw that! Stop right there!
      Break it up!
      Put your fists down!
      That is assault, pal!
      Hit them again, I dare you!
      Step back from them!
      What did they ever do to you?!
      Knock it off!
      Not on my street!
      You think this is a boxing ring?
      Back away! Slowly!
      Somebody is going to jail!
      I said NO punching!
      Keep your hands to yourself!
      That is a person, not a bag!
      Freeze, tough guy!
      Fight's over! You lose!
      Don't you touch them!
      I have eyes, you know!
      Right in front of me? Really?!
      Cut that out this instant!
      You're done, slugger!
      Leave the civilian alone!
      One more swing and you're mine!
      Stop kicking people!
      Hands where I can see them!
      That's enough out of you!
      Ma'am! Sir! Are you okay?!
      Violence is not the answer!
      You picked the wrong shift!`),
    officer: lines(`
      You just hit a police officer!
      BIG mistake!
      Officer under attack!
      On the ground! NOW!
      Did you just punch me?!
      I felt that!
      Oh, you're finished!
      That's a felony, genius!
      Backup! I need backup!
      Nobody hits the badge!
      You'll regret that one!
      My nose! MY NOSE!
      Assaulting an officer! Wow!
      I just had this uniform cleaned!
      Get your hands off me!
      Stop resisting!
      You want the whole station?!
      Every cop in town will hear this!
      That was my good arm!
      You're going away for this!
      I've been hit by tougher. Barely!
      Down! Get DOWN!
      Do you know who I am?!
      You just made my list!
      Ten years on the job and THIS?!
      Don't make me use the taser!
      Hit an officer? Bold. Stupid.
      I'm writing that down!
      Send everyone! Send the van!
      Last warning, stick!
      Cuffs. You. Me. Now.
      My mother will hear about this!`),
    car: lines(`
      HEY! That is not your car!
      Get out of that vehicle!
      Stop, thief!
      Step away from the car!
      I saw you break in!
      That's grand theft auto!
      Drop the door handle!
      Is that your car? No!
      You can't just take that!
      Somebody paid for that!
      Out! Out of the car!
      Turn that engine off!
      Car thief! Right here!
      Do you even have a licence?!
      Put it back where you found it!
      That's not yours and you know it!
      Unbelievable. In broad daylight!
      Hands off the steering wheel!
      You're stealing with me watching?!
      That plate is not in your name!
      Don't you dare start it!
      Walk, like everyone else!
      The owner wants that back!
      Buy one like a normal person!
      Stick Motors is right over there!
      Freeze! Hands off the paintwork!
      That's somebody's baby!
      I'm calling in the plates!
      No joyriding on my watch!
      You touch it, you're booked!
      Keys! Where are your keys?!
      Stop that car this second!`),
    carjack: lines(`
      CARJACKING! Stop!
      Let that driver go!
      Out of the car! Out!
      Leave the driver alone!
      You pulled them right out!
      That's armed... well, LEGGED robbery!
      Give them their car back!
      Unhand that motorist!
      Sir, stay calm! I see them!
      You animal! They were driving!
      Stop dragging people out!
      Get your own ride!
      That seat is taken!
      Carjacker on the loose!
      I watched the whole thing!
      You can't hop in like that!
      Let go of the door!
      That driver has places to be!
      Step out and lie down!
      Hijacking a commuter?! Really?!
      You're going straight to a cell!
      Drop it! Drop the car!
      They're still wearing the seatbelt!
      Don't you drive away from me!
      Dispatch, we've got a carjacking!
      Stop! Stop! STOP!
      The poor thing is walking home now!
      That's the worst way to get a lift!
      Ask nicely next time! Or don't!
      You're not a taxi customer!
      Release the vehicle!
      I've got your face memorised!`),
    plane: lines(`
      Is that... STOP THAT PLANE!
      You can't just take a plane!
      Get down from there!
      That is a WHOLE aeroplane!
      Do you even know how to fly?!
      Shut those engines down!
      Passengers are on board!
      Out of the cockpit, now!
      Hijacker! HIJACKER!
      That's not a car, you maniac!
      Tower, we have a problem!
      You don't have a pilot's licence!
      The airport wants that back!
      Don't you take off!
      Get off the runway!
      Put the jet down!
      Who gave you the controls?!
      That's millions of dollars!
      There are peanuts on that flight!
      Stop taxiing this instant!
      You'll crash that thing!
      I can't chase that on foot!
      Ground that plane!
      Somebody close the airport!
      Wheels down and hands up!
      This is above my pay grade!
      You're in SO much trouble!
      Those people have connections!
      Seatbelt sign is ON, criminal!
      Come back here with that!
      I've never ticketed a jet before!
      Captain, you are under arrest!`),
    trespass: lines(`
      Hey! You can't be in there!
      Can you not read the sign?!
      Restricted area! Get out!
      No trespassing means YOU!
      Off the airport! Now!
      That's private property!
      Turn around and walk out!
      Planes land there, you goose!
      Staff only, pal!
      Where's your badge? No badge!
      The sign is in capital letters!
      Get off the tarmac!
      You're not a passenger!
      Security! Intruder!
      Do you want to be hit by a jet?
      Back past the sign, please!
      Nobody strolls on my runway!
      I see you sneaking!
      This isn't a park!
      You'll be sucked into an engine!
      Boarding pass! Show me!
      Walk back the way you came!
      That line was not a suggestion!
      You there! By the planes!
      Unauthorised stick on site!
      Leave. Immediately.
      The terminal is not that way!
      Hands off the aircraft!
      Lost? Be lost somewhere else!
      I'm counting to three!
      Trespasser spotted!
      Don't even look at those planes!`),
    runover: lines(`
      STOP THE CAR!
      You just ran someone over!
      Pull over! PULL OVER!
      That was a pedestrian!
      Brakes! Use your BRAKES!
      Are you blind?!
      Hit and run! HIT AND RUN!
      The pavement is not a road!
      You flattened them!
      Slow down, you lunatic!
      Somebody get a medic!
      Licence. Gone. Forever.
      That's a crossing, not a target!
      Out of the car, right now!
      You drove straight through them!
      Do you see what you did?!
      Ambulance! We need an ambulance!
      Stop that vehicle!
      People are not speed bumps!
      You'll never drive again!
      I saw the whole crunch!
      Don't you flee the scene!
      Park it! PARK IT!
      Eyes on the road!
      This is not a video game! ...Is it?
      Reckless! Absolutely reckless!
      They had right of way!
      You honk, THEN you stop!
      Turn off the engine!
      Back away from the wheel!
      I'm taking your tyres!
      That poor person!`),
    explosion: lines(`
      Get down!
      What have you done?!
      Everybody back!
      Something just blew up!
      Run! It's going to go again!
      Fire! FIRE!
      You blew it up!
      Clear the street!
      My eyebrows! Where are they?!
      Stay away from the wreck!
      Call the fire brigade!
      That was not a firework!
      Are you out of your mind?!
      Cover your heads!
      There's debris everywhere!
      You're behind this, aren't you?!
      Nobody move! Except away!
      I can't hear my own shouting!
      The whole block felt that!
      Dispatch, send EVERYONE!
      Demolition without a permit!
      Look at this mess!
      You'll pay for every window!
      Back behind the line!
      That was a perfectly good car!
      Smoke! I see smoke!
      Freeze, you walking bonfire!
      This is a disaster!
      Explosions are illegal!
      Get the civilians out!
      Someone's getting life for this!
      BOOM is not an excuse!`),
    crash: lines(`
      Oh no. The plane!
      Call it in! CALL IT IN!
      You are in so much trouble!
      You crashed a whole aeroplane!
      Mayday! Mayday!
      That's coming out of the sky!
      Heads up! Falling plane!
      What did you DO?!
      Search for survivors!
      Ambulances, all of them!
      You call that a landing?!
      The wheels go on the BOTTOM!
      Tape off the area!
      There were people on that!
      Somebody find the black box!
      You walked away from THAT?!
      Pilot, you're under arrest!
      This will be on every channel!
      Catastrophe! Total catastrophe!
      Stay where you landed!
      The news helicopters are coming!
      That's the worst parking ever!
      I'll need a bigger notebook!
      Don't you limp away from me!
      Flying lessons! Ever heard of them?!
      The wreckage is a crime scene!
      Do not touch anything!
      Insurance will not cover this!
      You've blocked the whole road!
      My report will be forty pages!
      The airport will hear about this!
      Gravity wins and you go to jail!`),
    escape: lines(`
      Prisoner on the loose!
      STOP! You are still serving time!
      Sound the alarm!
      Get back in your cell!
      Jailbreak! JAILBREAK!
      Where do you think you're going?!
      Your sentence isn't over!
      Lock down the gates!
      That's my prisoner!
      You broke my nice door!
      How did you get those keys?!
      Freeze, inmate!
      Back behind bars!
      Nobody leaves early!
      Escapee heading outside!
      I turned away for ONE second!
      The warden will have my head!
      You'll get double for this!
      Stop running!
      Your bunk misses you!
      There's no checkout here!
      Guards! GUARDS!
      That wall was load bearing!
      You can't outrun the law!
      Visiting hours don't work that way!
      Parole denied!
      Come back and finish your time!
      I saw you slip out!
      Catch that jailbird!
      You forgot to sign out!
      Ten more seconds? Try ten more years!
      Not on my watch, convict!`),
  };

  const decks = {};
  function draw(what) {
    if (!LISTS[what]) return null;
    let deck = decks[what];
    if (!deck || !deck.length) {
      deck = decks[what] = [...LISTS[what]];
      for (let i = deck.length - 1; i > 0; i--) {
        const j = Math.floor(Math.random() * (i + 1));
        [deck[i], deck[j]] = [deck[j], deck[i]];
      }
    }
    return deck.pop();
  }

  return { draw, LISTS };
})();
