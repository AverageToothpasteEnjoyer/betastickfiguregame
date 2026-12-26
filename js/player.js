// Stick figure: physics + procedural animation (no image files needed).
//
// All limb angles are measured from "hanging straight down", in radians,
// and positive means "toward the way the figure is facing".
const Player = (() => {
  const SIZE = 0.65;         // how big the figure is drawn (about 60 units tall)
  const WALK_SPEED = 120;
  const RUN_SPEED = 260;
  const CROUCH_SPEED = 60;
  const GRAVITY = 1500;
  const JUMP_VELOCITY = 450;
  const ATTACK_TIME = { punch: 0.34, kick: 0.5 };
  const IMPACT = 0.45;       // how far through a swing the blow lands
  const BRUISE_TIME = 30;    // seconds
  const MAX_BRUISES = 7;
  const BRUISE_SPOTS = 7;

  const THIGH = 20, SHIN = 20, TORSO = 27, UPPER_ARM = 15, FOREARM = 15, HEAD_R = 11;

  const lerp = (a, b, t) => a + (b - a) * t;
  const approach = (v, target, step) => v < target ? Math.min(v + step, target) : Math.max(v - step, target);

  // look = everything the customization menu will be able to change.
  const DEFAULT_LOOK = { color: '#000', thickness: 3 };

  function create(x, look = {}) {
    return {
      x,
      y: World.groundY(x),
      vx: 0,
      vy: 0,
      facing: 1,
      grounded: true,
      parachute: false,
      stun: 0,      // seconds left knocked down
      spin: 0,      // body rotation while tumbling
      hurt: 0,      // seconds left flinching from a hit
      attack: null, // the punch or kick in progress
      hand: 1,      // punches alternate hands
      size: 1,
      speedScale: 1,
      attackTime: 1,
      guarding: false,
      passGates: false,   // guards have keys
      inPrison: false,    // in the prison grounds, behind the street, where the walls apply
      inHome: false,      // inside your house
      inShop: null,       // the kind of building you are inside, if any
      building: null,     // its floors and walls
      floor: 0,           // how many storeys from the street
      floorY: null,       // height of the floor under you indoors (null = the ground)
      tased: 0,       // seconds left locked up by a taser
      aiming: false,  // arm out, aiming a taser or grabbing someone
      hat: null,      // a colour, for a cap
      bruises: [],   // marks from being hit, they fade after a while
      crouching: false,
      phase: 0,     // position in the walk cycle
      time: 0,
      landing: 0,    // squash after hitting the ground, 1 -> 0
      look: { ...DEFAULT_LOOK, ...look },
      pose: idlePose(0),
    };
  }

  function bruise(p) {
    p.bruises.push({ spot: Math.floor(Math.random() * BRUISE_SPOTS), size: 0.8 + Math.random() * 0.5, age: 0 });
    if (p.bruises.length > MAX_BRUISES) p.bruises.shift();
  }

  function update(p, intent, dt) {
    p.time += dt;
    p.hurt = Math.max(0, p.hurt - dt);
    for (const bruise of p.bruises) bruise.age += dt;
    if (p.bruises.length && p.bruises[0].age > BRUISE_TIME) p.bruises.shift();
    p.tased = Math.max(0, p.tased - dt);
    p.aiming = Boolean(intent.aim) && p.grounded;
    if (p.stun > 0 || p.hurt > 0 || p.tased > 0) intent = { move: 0, run: false, crouch: false, jump: false };

    if (p.attack) {
      const a = p.attack;
      const before = a.progress;
      a.progress += dt / (ATTACK_TIME[a.kind] * p.attackTime);
      a.impact = before < IMPACT && a.progress >= IMPACT;   // true for one step
      if (a.progress >= 1) p.attack = null;
    }
    const kind = intent.kick ? 'kick' : intent.punch ? 'punch' : null;
    if (kind && !p.attack && !intent.crouch && !p.parachute) {
      if (kind === 'punch') p.hand *= -1;
      p.attack = { kind, progress: 0, impact: false };
    }
    p.crouching = intent.crouch && p.grounded;

    const running = intent.run && intent.move !== 0 && !p.crouching;

    const topSpeed = p.crouching ? CROUCH_SPEED : running ? RUN_SPEED : WALK_SPEED;
    const accel = p.grounded ? 1400 : 700;   // on foot you start and stop at once, even on ice
    // You plant your feet to swing, and slide when hit.
    const drive = p.attack && p.grounded ? 0.25 : 1;
    if (!p.stun && !p.hurt) p.vx = approach(p.vx, intent.move * topSpeed * p.speedScale * drive, accel * dt);
    else if (p.grounded) p.vx = approach(p.vx, 0, 500 * dt);
    if (intent.move) p.facing = Math.sign(intent.move);
    if (intent.face) p.facing = intent.face;       // lets you back away without turning
    p.guarding = Boolean(intent.guard) && p.grounded && !p.attack && !(p.stun > 0);   // no blocking while still reeling from a hit

    if (intent.jump && p.grounded) {
      p.vy = -JUMP_VELOCITY;
      p.grounded = false;
      p.crouching = false;
    }

    const oldX = p.x;
    p.x += p.vx * dt;
    // Fences stop you unless your feet are above the top. Prison walls and locked
    // doors are fences too tall to jump; guards carry keys, so doors don't stop them.
    for (const fence of p.inPrison ? World.fences.concat(Prison.barriers) : p.inHome ? World.fences.concat(Home.barriers()) : p.inShop ? World.fences.concat(Shop.barriers(p)) : World.fences) {
      if (fence.gate && (fence.gate.open || p.passGates)) continue;
      // Only fences right here. On a looping map, "which side am I on" flips
      // at the point opposite a fence, which must not count as touching it.
      if (Math.abs(World.dx(fence.x, oldX)) > 100) continue;
      const side = World.dx(fence.x, oldX) < 0 ? -1 : 1;
      if (World.dx(fence.x, p.x) * side < 8 && p.y > World.groundY(fence.x) - fence.height) {
        p.x = fence.x + side * 8;
        p.vx = 0;
      }
    }
    p.x = World.wrap(p.x);

    const floor = p.floorY ?? World.groundY(p.x);
    if (p.grounded) {
      p.y = floor;   // stick to slopes
    } else {
      p.vy += GRAVITY * dt;
      if (p.parachute) p.vy = Math.min(p.vy, 110);
      p.y += p.vy * dt;
      if (p.y >= floor && p.vy > 0) {
        p.landing = Math.min(p.vy / JUMP_VELOCITY, 1);
        p.y = floor;
        p.vy = 0;
        p.grounded = true;
        p.parachute = false;
      }
    }
    p.landing = Math.max(0, p.landing - dt * 5);
    if (p.stun > 0) {
      if (p.grounded) {
        p.stun = Math.max(0, p.stun - dt);
        p.spin = p.stun ? p.facing * Math.PI / 2 : 0;   // flat out, then up
      } else {
        p.spin += p.facing * 11 * dt;
      }
    }

    // Advance the cycle by distance travelled so feet don't "ice skate".
    const speed = Math.abs(p.vx);
    const stride = (p.crouching ? 60 : speed > WALK_SPEED + 20 ? 170 : 95) * SIZE * p.size;
    if (p.grounded && speed > 5) p.phase = (p.phase + (speed * dt / stride) * Math.PI * 2) % (Math.PI * 2);

    // Ease toward the target pose so switching animations looks smooth.
    const target = targetPose(p);
    const t = 1 - Math.exp(-(p.attack ? 45 : 22) * dt);   // swings are snappy
    for (const key in target) p.pose[key] = lerp(p.pose[key], target[key], t);
  }

  // A pose: leg/arm angles for the near (1) and far (2) side, torso lean,
  // "air" = how far the lowest foot is lifted off the ground.
  function idlePose(time) {
    const breathe = Math.sin(time * 2.2);
    return {
      thigh1: 0.14, knee1: 0.04, thigh2: -0.14, knee2: 0.04,
      arm1: 0.16 + breathe * 0.03, elbow1: 0.15, arm2: -0.16 - breathe * 0.03, elbow2: 0.15,
      lean: 0.02 + breathe * 0.012, air: 0,
    };
  }

  function targetPose(p) {
    if (!p.grounded) {
      return p.vy < 0
        ? { thigh1: 0.9, knee1: 1.4, thigh2: -0.2, knee2: 0.7,
            arm1: 2.3, elbow1: 0.4, arm2: -0.9, elbow2: 0.6, lean: 0.12, air: 0 }
        : { thigh1: 0.45, knee1: 0.5, thigh2: -0.25, knee2: 0.35,
            arm1: 1.9, elbow1: 0.5, arm2: -1.7, elbow2: 0.5, lean: 0.05, air: 0 };
    }

    const speed = Math.abs(p.vx);
    const moving = speed > 5;
    const s = Math.sin(p.phase), c = Math.cos(p.phase);
    let pose;

    if (p.crouching) {
      const swing = moving ? s * 0.35 : 0;
      pose = {
        thigh1: 1.15 + swing, knee1: 1.9, thigh2: 0.55 - swing, knee2: 1.9,
        arm1: 0.5 - swing, elbow1: 0.9, arm2: 0.2 + swing, elbow2: 0.9, lean: 0.55, air: 0,
      };
    } else if (!moving) {
      pose = idlePose(p.time);
    } else if (speed <= WALK_SPEED + 20) {
      pose = {
        thigh1: s * 0.52, knee1: 0.08 + Math.max(0, c) * 0.9,
        thigh2: -s * 0.52, knee2: 0.08 + Math.max(0, -c) * 0.9,
        arm1: -s * 0.55, elbow1: 0.3, arm2: s * 0.55, elbow2: 0.3,
        lean: 0.07, air: 0,
      };
    } else {
      pose = {
        thigh1: 0.15 + s * 0.9, knee1: 0.35 + Math.max(0, c) * 1.6,
        thigh2: 0.15 - s * 0.9, knee2: 0.35 + Math.max(0, -c) * 1.6,
        arm1: -s * 1.1, elbow1: 1.5, arm2: s * 1.1, elbow2: 1.5,
        lean: 0.28, air: Math.abs(c) * 6,
      };
    }

    if (p.landing > 0) {
      const k = p.landing;
      pose.thigh1 += 0.7 * k; pose.knee1 += 1.3 * k;
      pose.thigh2 += 0.3 * k; pose.knee2 += 1.1 * k;
      pose.lean += 0.25 * k;
    }

    if (p.aiming) {
      Object.assign(pose, { arm1: 1.55, elbow1: 0.02, arm2: 1.35, elbow2: 0.1, lean: 0.04 });
    }
    if (p.guarding) {
      Object.assign(pose, { arm1: 1.15, elbow1: 2.0, arm2: 0.85, elbow2: 2.2, lean: -0.08 });
    }
    if (p.hurt > 0) {
      Object.assign(pose, { arm1: -0.9, elbow1: 0.8, arm2: -1.4, elbow2: 0.8, lean: -0.35 });
    } else if (p.attack) {
      const strike = p.attack.progress > 0.25 && p.attack.progress < 0.75;
      if (p.attack.kind === 'kick') {
        Object.assign(pose, strike
          ? { thigh1: 1.55, knee1: 0.05, thigh2: -0.15, knee2: 0.1, lean: -0.3, air: 0 }
          : { thigh1: 0.8, knee1: 1.8, thigh2: -0.1, knee2: 0.15, lean: -0.05, air: 0 });
        Object.assign(pose, { arm1: -0.6, elbow1: 0.8, arm2: 0.9, elbow2: 1.2 });
      } else {
        const swing = strike ? [1.6, 0.02] : [0.1, 2.4];
        const guard = [0.7, 1.9];
        const [front, back] = p.hand > 0 ? [swing, guard] : [guard, swing];
        Object.assign(pose, { arm1: front[0], elbow1: front[1], arm2: back[0], elbow2: back[1], lean: strike ? 0.25 : 0.05 });
      }
    }
    if (p.tased > 0) {
      // Arms flung up and shaking.
      Object.assign(pose, { arm1: 2.7 + Math.sin(p.time * 60) * 0.25, elbow1: 0.3, arm2: 2.4 + Math.cos(p.time * 55) * 0.25, elbow2: 0.3, lean: 0 });
    }
    return pose;
  }

  function draw(ctx, p) {
    const q = p.pose, f = p.facing;
    // Point at `len` from (x, y) in direction `angle` (0 = down, positive = forward).
    const reach = (from, angle, len) => ({
      x: from.x + Math.sin(angle) * len * f,
      y: from.y + Math.cos(angle) * len,
    });

    // Place the hip so the lowest foot rests on the ground.
    const legDrop = (thigh, knee) => Math.cos(thigh) * THIGH + Math.cos(thigh - knee) * SHIN;
    const drop = Math.max(legDrop(q.thigh1, q.knee1), legDrop(q.thigh2, q.knee2));
    const hip = { x: p.x, y: p.y - drop - q.air };
    const neck = reach(hip, Math.PI - q.lean, TORSO);
    const head = reach(neck, Math.PI - q.lean, HEAD_R + 1);
    const shoulder = reach(hip, Math.PI - q.lean, TORSO - 4);

    const limb = (root, a, b, lenA, lenB) => {
      const joint = reach(root, a, lenA);
      const end = reach(joint, b, lenB);
      ctx.beginPath();
      ctx.moveTo(root.x, root.y);
      ctx.lineTo(joint.x, joint.y);
      ctx.lineTo(end.x, end.y);
      ctx.stroke();
    };

    ctx.save();
    if (p.tased > 0) ctx.translate((Math.random() - 0.5) * 3, (Math.random() - 0.5) * 2);   // shaking
    if (p.spin) {
      // Spin around the middle in the air, or lie along the ground.
      const pivot = p.y - (p.grounded ? 4 : 28) * p.size;
      ctx.translate(p.x, pivot);
      ctx.rotate(p.spin);
      ctx.translate(-p.x, -pivot);
    }
    // Shrink around the feet, so they stay on the ground.
    ctx.translate(p.x, p.y);
    const scale = SIZE * p.size;
    ctx.scale(scale, scale);
    ctx.translate(-p.x, -p.y);
    ctx.strokeStyle = p.look.color;
    ctx.lineWidth = p.look.thickness / scale;
    ctx.lineCap = 'round';
    ctx.lineJoin = 'round';

    limb(hip, q.thigh2, q.thigh2 - q.knee2, THIGH, SHIN);
    limb(shoulder, q.arm2, q.arm2 + q.elbow2, UPPER_ARM, FOREARM);

    ctx.beginPath();
    ctx.moveTo(hip.x, hip.y);
    ctx.lineTo(neck.x, neck.y);
    ctx.stroke();
    ctx.beginPath();
    ctx.arc(head.x, head.y, HEAD_R, 0, Math.PI * 2);
    ctx.stroke();

    limb(hip, q.thigh1, q.thigh1 - q.knee1, THIGH, SHIN);
    limb(shoulder, q.arm1, q.arm1 + q.elbow1, UPPER_ARM, FOREARM);
    if (p.gun && typeof Guns !== 'undefined' && Guns.SPECS[p.gun]) {
      // A gun in the front hand, pointing where they face.
      const hand = reach(reach(shoulder, q.arm1, UPPER_ARM), q.arm1 + q.elbow1, FOREARM);
      const len = Guns.SPECS[p.gun].len, long = len > 12;
      ctx.save();
      ctx.lineWidth = (long ? 3.2 : 4) / scale * 1.1;
      ctx.strokeStyle = '#2b2f36';
      ctx.beginPath();
      ctx.moveTo(hand.x - f * (long ? 6 : 1), hand.y - 1);
      ctx.lineTo(hand.x + f * len, hand.y - 1);
      ctx.stroke();
      if (!long) {
        ctx.beginPath();
        ctx.moveTo(hand.x + f * 1, hand.y);
        ctx.lineTo(hand.x, hand.y + 5);
        ctx.stroke();
      } else {
        ctx.strokeStyle = p.gun === 'smg' ? '#2b2f36' : p.gun === 'rpg' ? '#4d7c0f' : '#6b4423';
        ctx.beginPath();
        ctx.moveTo(hand.x - f * 10, hand.y + 1.5);
        ctx.lineTo(hand.x - f * 2, hand.y);
        ctx.stroke();
      }
      if (p.gun === 'ak47') {   // the curved magazine
        ctx.strokeStyle = '#2b2f36';
        ctx.beginPath();
        ctx.moveTo(hand.x + f * 6, hand.y);
        ctx.quadraticCurveTo(hand.x + f * 7, hand.y + 6, hand.x + f * 12, hand.y + 9);
        ctx.stroke();
      }
      if (p.gun === 'rpg') {    // the tube out the back, and the warhead on the front
        ctx.strokeStyle = '#4d7c0f';
        ctx.beginPath();
        ctx.moveTo(hand.x - f * 16, hand.y - 3);
        ctx.lineTo(hand.x + f * len, hand.y - 3);
        ctx.stroke();
        ctx.fillStyle = '#b91c1c';
        ctx.beginPath();
        ctx.moveTo(hand.x + f * len, hand.y - 7);
        ctx.lineTo(hand.x + f * (len + 10), hand.y - 3);
        ctx.lineTo(hand.x + f * len, hand.y + 1);
        ctx.fill();
      }
      ctx.restore();
    }

    // Story Mode characters wear their own things (hair, glasses, a beard, a top hat), drawn round the head.
    if (p.accessory) {
      ctx.save();
      p.accessory(ctx, head, f, scale);
      ctx.restore();
    }

    if (p.hat) {
      ctx.fillStyle = p.hat;
      ctx.strokeStyle = '#111';
      ctx.lineWidth = 1.2;
      ctx.beginPath();
      ctx.arc(head.x, head.y, HEAD_R + 1.2, Math.PI * 1.02, Math.PI * 1.98);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
      ctx.fillRect(head.x - (HEAD_R + 1) + (f > 0 ? 2 : -3), head.y - 2.5, HEAD_R * 1.5, 3);   // peak
    }

    if (p.tased > 0) {
      // Crackling blue-white sparks around the body.
      ctx.strokeStyle = '#8fd3ff';
      ctx.lineWidth = 1.5 / scale;
      for (let i = 0; i < 4; i++) {
        let x = hip.x + (Math.random() - 0.5) * 30, y = hip.y - 40 + Math.random() * 45;
        ctx.beginPath();
        ctx.moveTo(x, y);
        for (let k = 0; k < 3; k++) ctx.lineTo((x += (Math.random() - 0.5) * 14), (y += (Math.random() - 0.3) * 10));
        ctx.stroke();
      }
      ctx.strokeStyle = p.look.color;
      ctx.lineWidth = p.look.thickness / scale;
    }

    // Bruises: on the face, body and legs.
    const along = (a, b, t) => ({ x: lerp(a.x, b.x, t), y: lerp(a.y, b.y, t) });
    const knee = reach(hip, q.thigh1, THIGH);
    const spots = [
      { x: head.x + 5 * f, y: head.y - 3 },   // black eye
      { x: head.x + 2 * f, y: head.y + 5 },
      { x: head.x - 4 * f, y: head.y - 4 },
      along(hip, neck, 0.7),
      along(hip, neck, 0.35),
      along(hip, knee, 0.6),
      reach(shoulder, q.arm1, UPPER_ARM * 0.7),
    ];
    for (const b of p.bruises) {
      const { x, y } = spots[b.spot];
      ctx.globalAlpha = Math.min(0.85, (BRUISE_TIME - b.age) / 8);
      ctx.fillStyle = '#6b2d8f';
      ctx.beginPath();
      ctx.arc(x, y, 3.6 * b.size, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#a3242f';
      ctx.beginPath();
      ctx.arc(x + 1, y + 1, 1.6 * b.size, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.globalAlpha = 1;

    if (p.parachute) {
      const canopy = head.y - 55;
      ctx.lineWidth = 1.5;
      ctx.beginPath();
      for (const dx of [-34, -12, 12, 34]) {
        ctx.moveTo(shoulder.x, shoulder.y);
        ctx.lineTo(p.x + dx, canopy);
      }
      ctx.stroke();
      ctx.fillStyle = '#e5484d';
      ctx.beginPath();
      ctx.ellipse(p.x, canopy, 36, 24, 0, Math.PI, Math.PI * 2);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
    }

    ctx.restore();
  }

  // Which of the separate places a body is in: 0 street, 1 prison, 2 home,
  // 3 car showroom, 4 corner shop.
  // Bodies in different places cannot touch each other.
  const layerOf = p => (p.inPrison ? 1 : p.inHome ? 2 : p.inShop === 'dealership' ? 3 : p.inShop ? 4 : 0);

  return { create, update, draw, bruise, layerOf };
})();
