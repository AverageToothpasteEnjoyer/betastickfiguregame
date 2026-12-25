// Bikes and scooters, drawn in code. `mph` and `nm` are the real figures from the makers
// and reviews; `top` and `accel` are the game numbers: top comes from mph on the speed
// scale everything shares (speed.js), accel follows the torque.
const BikeModels = (() => {
  const U = 30;
  const INK = '#1a1a1e';

  const BIKES = [
    { id: 'pedal',     maker: 'Generic', name: 'pedal bike',     mph: 20,   accel: 100, hp: 30, price: 15,  spec: '20 mph · pedal power' },
    { id: 'scooter19', maker: 'Generic', name: 'e-scooter',      mph: 19,   accel: 150, hp: 25, price: 20,  spec: '19 mph' },
    { id: 'jetson',    maker: 'Jetson',  name: 'Bolt Pro',       mph: 15.5, accel: 130, hp: 30, price: 25,  spec: '15.5 mph · 350 W' },
    { id: 'ebike30',   maker: 'Generic', name: '30 mph e-bike',  mph: 30,   accel: 220, hp: 35, price: 45,  spec: '30 mph' },
    { id: 'g4',        maker: 'Kukirin', name: 'G4',             mph: 43,   accel: 380, hp: 30, price: 60,  spec: '43 mph · 2000 W' },
    { id: 'moped',     maker: 'Vespa',   name: 'Primavera 50',   mph: 30,   accel: 170, hp: 45, price: 70,  spec: '30 mph · 3.1 N·m' },
    { id: 'soleil',    maker: 'Tuttio',  name: 'Soleil 01',      mph: 37,   accel: 450, hp: 40, price: 75,  spec: '37 mph · 200 N·m' },
    { id: 'yozma',     maker: 'Yozma',   name: 'IN 10',          mph: 40,   accel: 480, hp: 40, price: 85,  spec: '40 mph · 146 N·m' },
    { id: 'crf110',    maker: 'Honda',   name: 'CRF110F',        mph: 47,   accel: 330, hp: 45, price: 120, spec: '47 mph · 8.9 N·m' },
    { id: 'surron',    maker: 'Sur-Ron', name: 'Light Bee X',    mph: 46,   accel: 560, hp: 45, price: 130, spec: '46 mph · 266 N·m' },
    { id: 'varg',      maker: 'Stark',   name: 'Varg SM',        mph: 96,   accel: 700, hp: 50, price: 400, spec: '96 mph · 914 N·m' },
  ];

  // The plain pedal bike and e-scooter. Sizes in game units: wb = wheelbase, r = wheel radius, h = height without the rider.
  const SPEC = {
    pedal:     { kind: 'bicycle', wb: 37, r: 11.5, frame: '#e8e8ee' },
    scooter19: { kind: 'scooter', wb: 30, r: 4.6, h: 38, deck: '#54555c', accent: '#ff8a1f' },
  };
  const BIG = 1.15;   // those two are drawn a little larger than life so they read next to the people
  for (const k in SPEC) { SPEC[k].wb *= BIG; SPEC[k].r *= BIG; if (SPEC[k].h) SPEC[k].h *= BIG; }

  // ---------------------------------------------------------------- the rest, traced from pictures
  // Each of these is drawn straight off a picture of the real thing, in that picture's own pixels:
  //   wb           wheelbase in game units, which sets the size
  //   ground       the pixel row the tyres stand on
  //   rear, front  [axle column, tyre radius]
  //   span         [left, right, top] of the whole bike
  //   wheel        how the [rear, front] wheels look (see roll)
  //   rider        where the hips, feet and hands go
  //   draw         the bike itself, with the tools `t` hands it
  // A picture that faces left is simply turned round.
  const dirt = { knob: 9, spoke: '#c4c8d0', spokeW: 2.4 };
  const ART = {
    jetson: {
      wb: 31, ground: 538, rear: [95, 91], front: [537, 91], span: [4, 630, 0],
      wheel: [{ tyre: 21, rim: '#2a2a30', rimW: 8, mag: 7, spoke: '#2a2a30', hub: 16, motor: 40 },
              { tyre: 21, rim: '#2a2a30', rimW: 8, mag: 7, spoke: '#2a2a30', hub: 16, rotor: 43, behind: true }],
      rider: { hip: [192, 152], foot: [280, 470], hand: [456, 20], lean: 0.28 },
      draw(t) {
        const frame = '#34353c', black = '#202024';
        t.chain([303, 408], 44, t.rear, 17, '#62646c', 3);
        // mudguards
        t.panel('M 26 319 Q 82 315 131 331 Q 170 345 184 366 L 173 369 Q 146 346 110 338 Q 66 326 26 319 Z', black);
        t.panel('M 421 433 Q 437 381 486 351 L 498 362 Q 461 386 440 421 Z', black);
        // rear stays
        t.rod([t.rear, [193, 338]], 17, frame);
        t.rod([t.rear, [302, 404]], 19, frame);
        // seat post, its tube and the reflector
        t.rod([[159, 176], [188, 297]], 13, frame);
        t.rod([[184, 282], [208, 368]], 20, frame);
        t.rod([[178, 283], [197, 277]], 11, black);
        t.panel('M 142 259 L 155 254 L 161 269 L 148 273 Z', '#c4282a');
        // saddle on its springs
        t.coil([117, 176], [117, 198], 7, '#a4a8b0', 3);
        t.rod([[108, 184], [172, 180]], 5, black);
        t.panel('M 88 169 Q 84 141 105 137 Q 130 134 150 147 Q 175 152 196 141 Q 220 139 220 154 Q 217 168 190 172 Q 170 174 150 181 Q 118 188 90 179 Z', black);
        // the battery in its printed case
        const cell = 'M 246 371 Q 231 330 262 299 Q 301 270 361 273 L 421 290 Q 445 300 440 314 Q 420 323 381 325 L 346 346 Q 321 371 300 386 Q 270 396 246 371 Z';
        t.panel(cell, '#1b1b1f');
        t.print(cell, () => ['SONJETSONJETSONJET', 'JETSONJETSONJETSON', 'TSONJETSONJETSONJE', 'ONJETSONJETSONJETS']
          .forEach((row, i) => t.text(row, 320 + i * 10, 291 + i * 21, 19, '#474951', -0.45)));
        // the two arches and the lower tube
        t.tube('M 212 358 C 214 290 270 248 350 248 C 420 250 455 290 473 316', 14, frame);
        t.tube('M 232 372 C 226 320 270 273 352 271 C 398 272 425 292 446 312', 7, frame);
        t.tube('M 284 398 C 330 388 356 346 398 332 L 478 310', 24, frame);
        t.text('JETSON', 424, 326, 19, '#f4f5f8', -0.27);
        t.panel('M 228 390 L 332 360 L 373 398 L 352 409 L 322 379 L 250 408 Z', frame);
        // chainring, crank and pedal
        t.dot(303, 408, 46, black);
        for (let i = 0; i < 5; i++) t.arc(303, 408, 27, t.spin + i * 1.2566, t.spin + i * 1.2566 + 0.7, 15, '#7d808a');
        t.rod([[303, 408], [280, 474]], 12, '#2c2d34');
        t.rod([[264, 480], [298, 478]], 15, '#3d3e46');
        t.dot(303, 408, 9, '#a0a4ae');
        // head tube, fork, lamp and the tall folding stem
        t.rod([[462, 262], [508, 342]], 23, frame);
        t.rod([[503, 336], t.front], 17, frame);
        t.dot(t.front[0], t.front[1], 8, '#b4b8c0');
        t.panel('M 476 276 L 513 274 Q 519 292 510 309 L 490 311 Z', black);
        t.dot(510, 290, 6, '#fff3c4');
        t.tube('M 473 272 L 449 180 L 444 90 Q 443 62 456 46', 16, frame);
        t.panel('M 438 198 L 470 194 L 479 252 L 447 258 Z', frame);
        t.stroke('M 448 108 L 452 168', 3, '#8a8d96');
        t.stroke('M 462 224 Q 446 252 408 263', 6, '#2a2a30');
        t.stroke('M 478 44 Q 470 78 461 90', 3, '#2a2a30');
        t.rod([[455, 50], [458, 26]], 11, black);
        t.rod([[449, 6], [462, 28]], 21, '#1a1a1e');
        t.stroke('M 470 36 L 498 43 L 507 36', 5, '#35363d');
        t.dot(486, 23, 9, '#2c2d33');
      },
    },

    ebike30: {
      wb: 42, ground: 394, rear: [123, 120], front: [540, 122], span: [3, 663, 20],
      wheel: [{ tyre: 15, rubber: '#33453f', stripe: '#d5dfdc', rim: '#33453f', rimW: 10, spokes: 18, spoke: '#3c4a46', spokeW: 1.8, hub: 9, cassette: 30 },
              { tyre: 15, rubber: '#33453f', stripe: '#d5dfdc', rim: '#33453f', rimW: 10, spokes: 18, spoke: '#3c4a46', spokeW: 1.8, hub: 12, hubColour: '#8a4210', rotor: 31, rotorColour: '#2b3432' }],
      rider: { hip: [232, 100], foot: [292, 326], hand: [418, 36], lean: 0.5 },
      draw(t) {
        const yellow = '#ffb400', orange = '#ff7a0e', dark = '#222e2c', teal = '#33453f';
        const [rx, ry] = t.rear, [fx, fy] = t.front;
        // mudguards
        t.arc(rx, ry, 134, -1.56, -0.2, 8, teal);
        t.arc(fx, fy, 131, 3.32, 4.86, 8, teal);
        // chain and derailleur
        t.chain([300, 284], 37, t.rear, 24, dark, 6);
        t.panel('M 108 286 L 150 283 L 162 297 L 144 299 L 148 331 L 136 340 L 133 311 L 118 300 Z', dark);
        t.dot(139, 331, 9, dark);
        // the back triangle, moving with the wheel
        t.tube('M 127 272 L 296 284', 16, yellow);
        t.stroke('M 140 279 L 288 290', 5, orange);
        t.tube('M 128 270 L 248 170', 14, yellow);
        t.stroke('M 142 266 L 243 182', 4, orange);
        // mint battery on the down tube
        t.panel('M 293 216 Q 290 208 297 199 L 360 128 Q 369 120 379 125 L 393 135 Q 398 141 393 149 L 326 236 Q 318 244 309 239 Z', '#83d9a6');
        t.fill('M 298 206 L 322 178 L 332 192 L 308 225 Z', '#5fae82');
        t.dot(374, 147, 6.5, '#ff5a1f', false);
        t.panel('M 430 92 L 458 88 L 479 130 L 332 290 Q 312 302 295 288 L 290 270 Q 310 262 322 250 Z', yellow);
        t.fill('M 452 108 L 470 133 L 330 286 L 312 278 Z', orange);
        t.stroke('M 327 240 L 397 152', 9, dark);
        // step-through top tube, seat tube, head tube
        t.tube('M 241 150 L 297 282', 19, yellow);
        t.tube('M 442 92 L 328 127 Q 319 131 313 139 L 268 200', 19, yellow);
        t.stroke('M 436 103 L 329 137 L 275 201', 8, orange);
        t.tube('M 438 82 L 468 141', 20, yellow);
        // saddle
        t.rod([[229, 110], [246, 162]], 12, dark);
        t.rod([[234, 150], [260, 143]], 8, dark);
        t.stroke('M 222 117 Q 236 131 252 112', 6, dark);
        t.panel('M 186 87 Q 200 83 216 87 L 256 97 Q 280 100 275 108 L 241 112 Q 220 114 205 117 L 183 116 Q 177 112 181 102 Z', '#2a3a37');
        t.fill('M 193 88 L 212 87 L 204 115 L 188 114 Z', '#6f807b');
        // suspension fork
        t.rod([[466, 136], [489, 175]], 15, '#cfd4d8');
        t.slide([466, 136], () => {
          t.rod([[484, 168], [540, 272]], 16, dark);
          t.panel('M 501 246 L 517 242 L 523 270 L 509 275 Z', dark);
          t.dot(540, 272, 7, '#8a4210');
        });
        t.panel('M 457 130 L 479 119 L 492 141 L 470 151 Z', '#56665f');
        // bars, lever and cables
        t.rod([[441, 84], [432, 62], [436, 47]], 15, dark);
        t.rod([[428, 46], [446, 34], [464, 37]], 9, dark);
        t.rod([[411, 36], [433, 36]], 15, dark);
        t.stroke('M 427 22 Q 450 16 470 34', 6, dark);
        t.stroke('M 462 32 C 506 30 497 96 489 142 Q 492 190 509 244', 3, dark);
        t.stroke('M 466 44 C 471 80 462 100 458 122', 3, dark);
        // chainring, cranks and pedals
        t.dot(300, 284, 39, dark);
        for (let i = 0; i < 5; i++) t.arc(300, 284, 22, t.spin + i * 1.2566, t.spin + i * 1.2566 + 0.62, 13, orange);
        t.rod([[300, 284], [368, 287]], 9, '#43544f');
        t.rod([[366, 288], [382, 288]], 14, dark);
        t.rod([[300, 284], [292, 338]], 11, dark);
        t.rod([[276, 341], [308, 341]], 11, dark);
        t.dot(300, 284, 8, '#56665f');
      },
    },

    g4: {
      wb: 38, ground: 511, rear: [438, 51], front: [66, 50], span: [16, 496, 20],
      wheel: [{ tyre: 20, rubber: '#1a1a1d', rim: '#2e2e34', rimW: 6, hub: 8, solid: true },
              { tyre: 20, rubber: '#1a1a1d', rim: '#2e2e34', rimW: 6, hub: 8, solid: true, rotor: 17 }],
      rider: { hip: [252, 178], foot: [200, 395], foot2: [316, 395], hand: [134, 54], lean: 0.05 },
      draw(t) {
        const black = '#202024', steel = '#56575e', orange = '#f79212';
        // springs tucked behind the arms
        t.coil([385, 419], [393, 450], 7, orange, 4);
        t.coil([121, 418], [115, 446], 7, orange, 4);
        // the two swing arms
        t.swing([362, 440], t.rear0, t.rear, () => {
          t.panel('M 350 428 L 374 431 L 449 461 Q 451 479 436 480 L 372 456 L 360 463 L 350 451 Z', steel);
          t.checks(364, 439, 5, 3, 4.4, orange);
          t.stroke('M 404 461 L 420 466', 4, orange);
          t.dot(440, 470, 7, '#d3d6dc');
          // rear mudguard and reflector, riding on the arm so they stay over the wheel
          t.panel('M 443 406 Q 470 406 488 427 Q 498 444 495 452 L 482 447 Q 470 421 443 416 Z', black);
          t.dot(490, 440, 4, '#e03030', false);
        });
        t.swing([146, 436], t.front0, t.front, () => {
          t.panel('M 54 461 Q 54 477 69 476 L 153 441 L 146 427 L 126 431 L 58 455 Z', steel);
          t.checks(85, 447, 5, 3, 4.4, orange);
          t.dot(62, 467, 7, '#d3d6dc');
        });
        // deck: grip tape on top, painted side
        t.rod([[284, 461], [348, 461]], 6, black);
        t.panel('M 162 425 L 170 404 L 348 404 L 352 425 Z', '#1d1d21');
        t.stroke('M 180 410 L 192 419 L 204 410 M 212 410 L 224 419 L 236 410 M 244 410 L 256 419 L 268 410 M 276 410 L 288 419 L 300 410 M 308 410 L 320 419 L 332 410', 2.5, '#44454d');
        t.panel('M 156 424 L 353 424 L 353 456 L 156 454 Z', '#4c4d53');
        t.checks(162, 436, 5, 3, 4.4, orange);
        t.checks(324, 439, 5, 3, 4.4, orange);
        t.text('B-05-1', 210, 440, 12.5, orange);
        t.text('G4', 300, 415, 12, orange);
        // kick plate and tail light
        t.panel('M 349 398 L 385 394 L 389 428 L 350 428 Z', '#2a2a2f');
        t.panel('M 392 403 L 402 402 L 402 413 L 393 414 Z', '#e03030');
        t.panel('M 343 408 L 401 389 L 413 376 L 421 386 L 408 402 L 351 420 Z', black);
        // neck up from the deck, folding clamp and stem
        t.panel('M 92 345 L 121 345 L 163 409 L 165 431 L 149 450 L 130 421 L 114 400 L 85 389 Z', black);
        t.dot(96, 385, 4, '#62646c'); t.dot(150, 436, 5, '#62646c'); t.dot(121, 408, 4, '#62646c');
        t.rod([[102, 345], [160, 86]], 21, black);
        t.panel('M 88 291 L 112 296 L 105 350 L 82 344 Z', '#26262b');
        t.stroke('M 93 308 Q 85 294 92 283', 6, '#35363d');
        t.panel('M 152 100 L 172 103 L 166 156 L 147 152 Z', black);
        t.text('KuKirin', 159, 128, 14, orange, 1.79);
        t.text('KuKirin G4', 131, 215, 18, orange, 1.79);
        t.checks(103, 296, 4, 3, 4.4, orange);
        // bars, display, grips and cables
        t.stroke('M 121 290 C 146 312 158 356 158 402', 4, '#141417');
        t.stroke('M 140 92 Q 116 160 112 282', 3.5, '#141417');
        t.rod([[158, 90], [140, 71], [133, 48]], 11, black);
        t.panel('M 115 60 L 141 62 L 147 92 L 121 95 Z', '#2b2b31');
        t.rod([[160, 81], [181, 80]], 13, '#1a1a1e');
        t.rod([[124, 24], [138, 50]], 18, '#1a1a1e');
        t.stroke('M 132 54 L 98 46', 5, '#35363d');
        t.dot(96, 45, 4.5, '#35363d');
      },
    },

    moped: {
      wb: 47, ground: 497, rear: [155, 86], front: [663, 84], span: [42, 750, 0],
      wheel: [{ tyre: 21, rim: '#c6c9d0', rimW: 8, twin: 5, spoke: '#a8acb5', hub: 24 },
              { tyre: 21, rim: '#c6c9d0', rimW: 8, twin: 5, spoke: '#a8acb5', hub: 24, rotor: 43, behind: true }],
      rider: { hip: [320, 184], foot: [468, 346], hand: [492, 114], lean: 0.18 },
      draw(t) {
        const paint = '#e4571c', deep = '#b23d0c', black = '#222226', chrome = '#dde0e6';
        // engine and exhaust: they swing with the back wheel
        t.swing([342, 392], t.rear0, t.rear, () => {
          t.rod([[276, 394], [155, 411]], 30, black);
          t.panel('M 228 352 L 302 370 L 343 394 L 347 414 L 300 424 L 240 420 L 214 392 Z', black);
          t.dot(278, 386, 27, '#2e2e35'); t.ring(278, 386, 13, 5, '#131316');
          t.panel('M 286 410 L 320 408 L 326 427 L 292 431 Z', '#a9adb5');
          t.rod([[250, 441], [322, 428]], 14, '#a2a6af');
          t.panel('M 105 385 Q 103 372 119 374 L 180 378 Q 232 388 253 412 Q 259 430 240 441 L 209 443 Q 190 439 170 421 L 116 406 Q 103 398 105 385 Z', '#cdd1d8');
          t.panel('M 108 400 L 172 424 L 208 446 L 255 444 L 248 454 L 200 454 L 168 434 L 110 414 Z', black);
          t.stroke('M 141 381 L 195 393 M 141 392 L 199 406 M 147 404 L 198 418', 5, black);
          t.dot(127, 394, 6, '#eef0f4'); t.dot(207, 429, 5, '#eef0f4');
        });
        // front link and spring, under the mudguard
        t.rod([[596, 300], [634, 374]], 17, '#3d3e45');
        t.rod([[634, 374], t.front], 19, '#3d3e45');
        t.coil([610, 318], [640, 368], 9, '#6a6c74', 4);
        t.dot(t.front[0], t.front[1], 9, '#d3d6dc');
        // mud flap and reflector
        t.panel('M 78 321 L 90 331 L 52 383 L 42 379 L 66 340 Z', '#2a2a2f');
        t.dot(85, 338, 12, '#e8a21c');
        // floorboard, leg shield and the round tail
        t.panel('M 298 368 L 402 346 Q 470 362 505 352 Q 536 340 548 306 L 580 272 L 602 300 L 576 360 Q 552 400 500 406 L 420 421 L 368 420 Q 346 412 340 398 L 300 400 Z', paint);
        t.panel('M 499 136 L 519 119 L 553 126 Q 590 190 629 232 Q 657 260 651 276 Q 612 286 592 301 Q 572 322 560 354 Q 541 394 500 406 L 470 405 Q 520 370 533 318 Q 546 262 536 225 Q 523 185 500 146 Z', paint);
        t.panel('M 60 304 Q 66 286 93 268 Q 130 231 171 219 Q 240 210 301 231 L 366 251 Q 397 262 393 271 Q 376 293 369 323 Q 367 340 381 347 L 402 347 L 402 373 L 300 371 Q 200 352 120 326 Q 70 313 60 304 Z', paint);
        t.stroke('M 152 262 Q 238 232 302 263 Q 340 293 302 336', 5, deep);
        t.stroke('M 98 290 Q 162 258 252 262', 4, '#f48f60');
        t.stroke('M 330 262 Q 353 292 343 346', 4, deep);
        // lamps and lettering on the tail
        t.panel('M 78 279 Q 90 251 123 236 L 128 247 Q 101 261 84 287 Z', '#b92418');
        t.stroke('M 76 280 Q 90 248 124 233', 5, chrome);
        t.panel('M 92 284 Q 116 261 154 258 L 141 271 Q 116 271 101 286 Z', chrome);
        t.text('Primavera', 126, 314, 19, '#f1f2f5', 0.26, 'italic bold');
        // seat and grab rail
        t.rod([[219, 215], [152, 201], [135, 190], [142, 182], [164, 190]], 7, chrome);
        t.rod([[153, 202], [159, 218]], 6, chrome);
        t.panel('M 141 184 Q 144 169 171 167 Q 216 165 252 176 Q 290 190 321 190 Q 346 188 372 188 Q 406 188 418 212 Q 430 240 422 251 Q 413 273 394 267 Q 342 252 300 231 Q 270 217 230 216 L 151 213 Q 140 200 141 184 Z', black);
        t.panel('M 405 344 Q 456 356 507 351 L 516 340 L 512 357 Q 464 368 405 356 Z', black);
        t.panel('M 341 374 L 368 371 L 371 384 L 344 387 Z', black);
        t.dot(361, 425, 10, '#2a2a2f');
        // trim, dash and badges
        t.stroke('M 531 134 Q 546 162 561 184 L 597 263 Q 601 276 593 293 L 563 352 Q 546 386 505 393 L 378 386', 6, chrome);
        t.panel('M 497 139 L 521 147 L 541 199 L 534 211 L 515 196 Z', black);
        t.text('Vespa', 567, 173, 16, '#f1f2f5', 1.05, 'italic bold');
        t.panel('M 579 208 Q 603 222 617 263 L 606 263 Q 590 240 579 221 Z', chrome);
        t.stroke('M 629 238 L 640 244 M 634 249 L 645 255 M 638 260 L 649 266', 4, deep);
        // headset, headlight, grip and mirror
        t.panel('M 493 112 L 531 116 L 541 141 L 505 149 Z', paint);
        t.panel('M 486 106 Q 476 92 491 81 Q 510 65 526 61 Q 542 55 557 62 L 561 116 Q 545 127 520 119 L 495 117 Z', paint);
        t.oval(561, 89, 15, 31, chrome);
        t.oval(565, 89, 8, 22, '#fdf6d8');
        t.rod([[510, 84], [511, 44]], 5, '#b9bdc5');
        t.rod([[507, 92], [510, 78]], 11, black);
        t.oval(509, 22, 9, 23, '#cbd0d8');
        t.rod([[477, 118], [507, 108]], 18, black);
        t.dot(476, 119, 10, '#2a2a2f');
        t.stroke('M 488 100 Q 508 94 527 112', 5, '#c8ccd3');
        // front mudguard and its crest
        t.panel('M 582 386 Q 574 330 606 297 Q 646 268 690 291 Q 721 310 729 335 Q 701 338 666 333 Q 621 340 601 372 Z', paint);
        t.panel('M 668 281 Q 694 287 709 307 L 700 307 Q 686 292 668 288 Z', chrome);
      },
    },

    soleil: {
      wb: 44, ground: 432, rear: [462, 84], front: [90, 87], span: [3, 546, 50],
      wheel: [{ ...dirt, knob: 8, tyre: 18, rim: '#f5661f', rimW: 7, spokes: 16, hub: 13, sprocket: 44 },
              { ...dirt, knob: 8, tyre: 17, rim: '#f5661f', rimW: 7, spokes: 18, hub: 13, rotor: 40 }],
      rider: { hip: [372, 162], foot: [290, 326], hand: [246, 64], lean: 0.2 },
      draw(t) {
        const black = '#222226', orange = '#f5661f', blade = '#9ba0a8';
        t.chain([332, 315], 14, t.rear, 44, '#4a4c52', 6);
        t.swing([330, 316], t.rear0, t.rear, () => {
          t.panel('M 326 303 L 374 311 L 468 343 Q 477 352 468 362 L 452 364 L 370 333 L 326 330 Z', black);
          t.fill('M 372 320 L 408 328 L 420 338 L 402 336 L 410 344 L 386 332 Z', orange);
          t.checks(400, 334, 6, 3, 4, orange);
          t.dot(462, 349, 10, '#c9ccd3'); t.dot(462, 349, 4, black);
        });
        // folded stand under the battery
        t.rod([[318, 346], [392, 368]], 10, black);
        t.rod([[322, 347], [352, 357]], 8, orange);
        t.dot(392, 368, 7, black);
        // rear frame and shock
        t.panel('M 338 200 L 442 178 L 422 196 L 354 240 L 342 266 Z', black);
        t.rod([[350, 238], [366, 296]], 9, '#2c2c32');
        t.coil([352, 240], [365, 291], 16, orange, 6);
        t.rod([[364, 232], [370, 252]], 18, black);
        // battery box, down tube and damper
        t.panel('M 250 196 L 332 204 L 342 298 L 336 338 L 292 338 Q 272 322 258 272 Z', black);
        t.panel('M 192 190 L 222 196 L 264 284 L 250 294 L 204 206 Z', black);
        t.rod([[213, 206], [238, 262]], 9, '#bdc1c9');
        t.stroke('M 238 262 Q 252 282 259 292', 5, orange);
        t.dot(326, 315, 6, '#c9ccd3');
        // seat and tank in one black shell
        t.panel('M 193 130 L 248 148 Q 300 164 346 163 Q 388 158 434 153 L 460 168 L 442 182 L 398 196 L 346 211 L 320 211 L 306 200 L 230 196 L 186 176 Z', black);
        t.fill('M 268 154 Q 308 166 346 163 Q 390 158 434 153 L 459 168 Q 410 176 350 178 Q 300 176 268 154 Z', '#37373e');
        t.ring(237, 176, 8.5, 2.8, '#f4f5f7'); t.ring(237, 176, 3.4, 2, '#f4f5f7');
        t.text('TUTTIO', 281, 197, 18, '#ffffff', 0.33);
        // mudguards
        t.panel('M 440 178 Q 478 167 528 182 L 504 183 Q 478 181 448 193 Z', blade);
        t.panel('M 54 173 Q 92 169 132 173 L 168 180 L 160 192 Q 112 176 54 177 Z', blade);
        t.panel('M 172 193 L 197 199 L 197 233 L 188 228 Z', blade);
        // orange upside-down forks
        t.rod([[189, 108], [133, 247]], 22, orange);
        t.slide([190, 106], () => {
          t.rod([[136, 240], [90, 343]], 15, '#c9ccd3');
          t.rod([[128, 260], [103, 320]], 9, black);
          t.panel('M 122 336 L 137 340 L 135 362 L 121 358 Z', black);
          t.dot(90, 343, 9, '#2a2a30');
        });
        t.rod([[152, 178], [181, 189]], 12, black);
        t.rod([[174, 108], [204, 118]], 14, black);
        t.rod([[181, 111], [193, 115]], 6, '#d82a20', false);
        // bars, cables and the key in the ignition
        t.rod([[188, 104], [196, 88], [216, 76], [240, 66]], 10, black);
        t.rod([[237, 66], [258, 60]], 22, '#1a1a1e');
        t.dot(215, 70, 9, '#4a4c53');
        t.stroke('M 226 58 L 204 50', 5, '#2a2a30');
        t.stroke('M 256 80 L 263 86 L 265 97', 3, '#9a9da5');
        t.dot(263, 86, 4, black);
        t.stroke('M 226 64 C 186 44 168 80 164 150 L 157 182', 3.5, '#17171a');
        t.stroke('M 222 72 C 196 82 180 120 170 160', 3.5, '#17171a');
        t.rod([[280, 332], [298, 332]], 10, '#4a4c53');   // footpeg
      },
    },

    yozma: {
      wb: 46, ground: 434, rear: [568, 91], front: [148, 103], span: [45, 660, 52],
      wheel: [{ ...dirt, tyre: 22, rim: '#2c2c32', rimW: 8, spokes: 16, hub: 14, sprocket: 40 },
              { ...dirt, tyre: 18, rim: '#2c2c32', rimW: 8, spokes: 18, hub: 14, rotor: 39 }],
      rider: { hip: [455, 148], foot: [434, 322], hand: [310, 74], lean: 0.25 },
      draw(t) {
        const red = '#dc2129', black = '#222226', grey = '#62636a';
        t.chain([434, 312], 17, t.rear, 40, '#bfc3ca', 6);
        t.swing([430, 312], t.rear0, t.rear, () => {
          t.panel('M 424 296 L 500 308 L 578 334 Q 588 344 580 355 L 560 357 L 498 329 L 428 320 Z', black);
          t.fill('M 521 320 L 543 328 L 538 337 L 516 328 Z', red);
          t.text('IN10 PRO', 484, 313, 11, red, 0.25);
          t.dot(568, 343, 11, '#c9ccd3'); t.dot(568, 343, 5, black);
        });
        // side panels under the seat, tail and lamp
        t.panel('M 392 188 L 440 181 L 500 161 L 566 149 L 522 168 L 480 187 L 462 196 L 442 221 L 426 252 L 412 232 L 400 208 Z', grey);
        t.panel('M 418 220 L 478 196 L 431 258 Z', black);
        t.panel('M 540 150 L 627 141 L 603 153 L 562 163 L 528 167 Z', black);
        t.fill('M 554 158 L 590 150 L 584 156 L 558 162 Z', red);
        t.panel('M 574 160 L 588 158 L 591 169 L 577 172 Z', red);
        // rear shock and its red spring
        t.rod([[436, 240], [474, 296]], 9, black);
        t.coil([440, 246], [470, 290], 15, '#c81f27', 6);
        t.panel('M 334 141 Q 362 139 392 146 Q 440 153 566 142 L 548 154 Q 482 170 452 182 Q 432 188 418 180 L 336 147 Z', '#e62a31');   // seat
        // frame and battery covers
        t.panel('M 264 104 L 296 118 L 292 128 L 326 144 L 392 190 L 420 218 L 442 300 L 436 312 L 424 306 L 404 226 L 384 202 L 312 150 L 270 130 Z', black);
        t.panel('M 276 130 L 318 146 L 388 190 L 408 230 L 354 252 L 318 270 L 296 252 L 266 172 Z', grey);
        t.panel('M 297 250 L 400 222 L 409 233 L 320 270 Z', '#2f3036');
        t.panel('M 315 167 L 382 199 L 374 212 L 312 219 L 295 196 Q 309 188 315 167 Z', red);
        t.text('YOZMA', 335, 201, 14, '#141417', -0.33);
        t.panel('M 262 168 L 281 176 L 307 250 L 330 292 L 320 301 L 295 268 Z', black);
        // motor cover with its chevrons
        t.panel('M 326 270 Q 330 260 346 258 L 410 258 L 424 298 L 440 328 L 422 347 L 352 347 Q 336 338 330 306 Z', black);
        t.stroke('M 390 273 L 364 295 L 390 318', 9, '#7b7d86');
        t.stroke('M 411 280 L 394 295 L 411 311', 7, '#5d5f68');
        t.stroke('M 318 221 L 337 262', 5, '#c9ccd3');
        // front mudguard and side skirt
        t.panel('M 92 178 Q 128 157 176 151 L 228 158 L 240 171 L 221 173 Q 192 159 166 160 L 126 169 Z', red);
        t.panel('M 238 170 L 255 178 Q 268 202 293 226 L 277 222 Q 250 206 240 190 Z', red);
        t.rod([[280, 102], [213, 220]], 24, black);
        t.slide([279, 104], () => {
          t.rod([[222, 204], [148, 333]], 17, '#28282d');
          t.text('YOZMA', 174, 289, 12, red, -1.05);
          t.panel('M 176 319 Q 188 313 198 323 L 195 346 Q 184 353 176 345 Z', red);
          t.dot(148, 333, 10, '#d0d3da');
        });
        t.panel('M 256 98 L 271 105 L 242 166 L 224 170 L 231 141 Z', black);   // front plate
        // bars and display
        t.rod([[280, 104], [292, 86], [301, 74]], 10, black);
        t.panel('M 254 52 L 280 55 L 278 80 L 252 76 Z', '#2e2e35');
        t.rod([[299, 68], [320, 82]], 22, '#1a1a1e');
        t.stroke('M 298 60 L 322 56', 5, '#2a2a30');
        if (t.parked) t.rod([[444, 334], [431, 430]], 9, black);   // kickstand, down when nobody is on it
        t.rod([[424, 334], [448, 334]], 10, '#9a9da6');            // footpeg
      },
    },

    crf110: {
      wb: 45, ground: 278, rear: [105, 60], front: [386, 66], span: [45, 454, 30],
      wheel: [{ tyre: 12, knob: 6, rim: '#c6cad1', rimW: 5, spokes: 16, spoke: '#9da2ac', spokeW: 1.4, hub: 7, drum: 16 },
              { tyre: 13, knob: 6, rim: '#c6cad1', rimW: 5, spokes: 18, spoke: '#9da2ac', spokeW: 1.4, hub: 7, drum: 22 }],
      rider: { hip: [170, 95], foot: [192, 204], hand: [284, 39], lean: 0.3 },
      draw(t) {
        const red = '#e2231c', black = '#29292d', alloy = '#c0c4cb';
        // muffler, tucked behind the side panel
        t.panel('M 77 117 Q 76 110 86 112 L 110 118 L 128 130 L 124 142 L 104 137 L 82 129 Q 76 126 77 117 Z', black);
        t.fill('M 76 117 L 84 113 L 84 130 L 78 127 Z', '#5a5b62');
        // chain, swingarm and the tubes above it
        t.chain([190, 208], 9, t.rear, 15, '#43444a', 3);
        t.swing([180, 204], t.rear0, t.rear, () => {
          t.panel('M 187 196 L 110 210 Q 100 213 102 222 Q 106 229 114 225 L 187 212 Z', alloy);
          t.dot(105, 216, 6, '#8d919b');
        });
        t.rod([t.rear, [152, 162]], 6, alloy);
        t.rod([[152, 162], [182, 200]], 6, '#a0a5af');
        // engine
        t.panel('M 180 178 Q 186 168 206 168 L 250 172 L 264 188 Q 266 212 252 220 L 236 230 L 196 230 L 182 216 Z', alloy);
        t.panel('M 252 170 L 292 164 L 306 188 L 300 204 L 266 210 L 256 196 Z', '#91959d');
        t.stroke('M 262 178 L 297 173 M 262 188 L 302 184 M 264 198 L 300 195', 3, '#5c5f66');
        t.dot(233, 199, 23, '#d3d6dc'); t.dot(233, 199, 14, '#b0b4bc');
        t.rod([[193, 218], [193, 190], [207, 170], [219, 164]], 5, '#d0d3da');              // kick starter
        t.fill('M 280 185 L 294 183 L 291 197 Z', '#d8201a');
        t.tube('M 200 154 C 232 160 260 168 267 186 C 272 202 266 219 277 224 C 287 227 291 218 290 210', 8.5, black);   // exhaust pipe
        // frame
        t.panel('M 228 106 L 300 108 L 314 128 L 298 168 L 284 170 L 270 142 L 240 136 L 208 150 L 190 200 L 174 198 L 186 146 Z', '#2e2e33');
        t.panel('M 219 148 L 236 127 L 270 114 L 274 125 L 246 137 L 233 156 Z', '#c9ccd3');
        // side panel, tail and seat
        t.panel('M 102 99 L 150 111 Q 178 124 213 118 L 215 132 L 189 167 L 161 163 L 136 151 L 122 133 Z', red);
        t.panel('M 48 83 L 101 89 L 118 96 L 108 101 Q 80 98 48 83 Z', red);
        t.panel('M 99 89 Q 140 89 170 99 Q 196 104 220 96 L 250 81 L 254 90 Q 232 108 200 119 Q 184 125 170 119 L 114 97 Z', red);
        t.stroke('M 116 98 Q 160 113 182 121 Q 198 125 222 113', 2, '#8f0f0b');
        t.text('HONDA', 143, 101, 12.5, '#ffffff', 0.24);
        // tank, shrouds and stickers
        t.panel('M 262 69 Q 272 62 283 68 L 281 78 L 264 78 Z', black);
        t.panel('M 240 84 Q 262 72 278 80 L 338 114 L 304 171 L 292 171 L 299 136 Q 292 122 274 118 L 230 111 Z', red);
        t.fill('M 313 113 L 324 117 L 304 153 L 298 149 Z', '#2c3f94');
        t.text('110', 305, 130, 18, '#ffffff', -1.15);
        t.text('CRF', 299, 100, 9, '#ffffff', 0.42);
        t.dot(275, 92, 3.5, '#d5d8de');
        // front mudguard and fork guard
        t.panel('M 338 118 Q 350 106 373 106 L 400 110 Q 428 120 454 137 L 446 138 Q 420 128 396 124 L 372 126 L 352 135 L 338 143 Z', red);
        t.panel('M 346 130 L 340 146 L 322 171 L 310 173 L 318 150 L 330 136 Z', red);
        // silver forks
        t.rod([[306, 68], [350, 148]], 11, '#d4d7de');
        t.slide([306, 68], () => {
          t.rod([[342, 133], [386, 214]], 15, '#c5c8d0');
          t.dot(386, 214, 6, '#8d919b');
        });
        t.rod([[299, 74], [319, 69]], 11, black);
        t.rod([[320, 108], [339, 101]], 11, black);
        // number plate and bars
        t.panel('M 320 52 L 334 54 L 353 98 L 358 111 L 340 113 L 328 90 Z', '#ee3f30');
        t.rod([[306, 66], [298, 50], [288, 42]], 8, black);
        t.rod([[275, 38], [296, 44]], 11, '#1f1f23');
        t.dot(299, 44, 7, '#5a5c63');
        t.stroke('M 268 84 C 262 52 300 48 314 64 Q 330 84 340 112', 3, '#17171a');
        t.rod([[178, 210], [200, 210]], 8, '#9ca0aa');   // footpeg
      },
    },

    surron: {
      wb: 49, ground: 527, rear: [159, 136], front: [724, 136], span: [23, 860, 10],
      wheel: [{ ...dirt, tyre: 21, rim: '#2a2a30', rimW: 9, spokes: 18, hub: 17, sprocket: 46 },
              { ...dirt, tyre: 21, rim: '#2a2a30', rimW: 9, spokes: 18, hub: 17, rotor: 47 }],
      rider: { hip: [336, 152], foot: [356, 374], hand: [564, 42], lean: 0.4 },
      draw(t) {
        const white = '#e8e9ed', black = '#1f1f24', plate = '#2c2c33';
        // the chain, swingarm and its guard go up and down with the back wheel
        t.chain([346, 357], 15, t.rear, 46, '#b89f6a', 5);
        t.swing([362, 337], t.rear0, t.rear, () => {
          t.panel('M 368 326 L 318 300 Q 300 295 282 308 L 164 379 Q 148 390 156 403 Q 166 413 182 402 L 318 352 L 366 348 Z', white);
          t.fill('M 200 382 L 292 338 L 312 340 L 216 382 Z', plate);
          t.panel('M 108 340 L 128 324 L 262 316 L 270 326 L 178 340 L 150 362 Z', black);
          t.dot(159, 391, 9, '#3c3c43');
        });
        // tail and subframe
        t.panel('M 166 133 L 222 141 L 272 160 L 262 170 L 222 158 L 196 146 Z', black);
        t.panel('M 246 158 L 338 186 L 372 198 L 442 206 L 440 224 L 372 214 L 408 258 L 394 268 L 330 200 L 300 182 Z', black);
        t.panel('M 244 262 Q 258 286 304 298 L 292 308 Q 262 300 250 284 Z', black);
        // linkage and rear shock
        t.panel('M 316 266 L 336 266 L 386 292 L 379 303 L 332 288 L 330 302 L 316 302 Z', black);
        t.rod([[404, 230], [336, 306]], 11, '#5a5c64');
        t.coil([398, 237], [344, 297], 15, '#4c4d57', 6);
        t.rod([[381, 221], [368, 250]], 20, black);
        t.dot(383, 218, 6, '#3a6fd8');
        t.dot(322, 270, 9, '#8d919b'); t.dot(380, 297, 8, '#8d919b');
        t.panel('M 218 142 Q 226 133 250 136 L 334 155 Q 372 163 394 153 Q 414 151 414 166 Q 413 177 386 182 Q 360 193 330 188 L 240 158 Z', '#26262b');   // seat
        // controller lid, motor and battery
        t.panel('M 420 178 Q 436 156 462 152 L 506 141 L 530 146 L 534 158 L 470 180 L 440 192 L 420 200 Z', black);
        t.fill('M 500 165 L 515 163 L 517 172 L 502 174 Z', '#f07a1a');
        t.panel('M 384 346 L 420 330 L 470 328 L 504 318 L 494 362 L 470 390 L 440 405 L 408 403 L 390 376 Z', black);
        t.panel('M 466 205 L 516 182 L 546 170 L 522 196 L 484 294 Q 477 312 454 314 L 412 320 L 402 312 L 440 236 Q 448 215 466 205 Z', '#252329');
        t.stroke('M 478 218 L 448 308 M 500 208 L 468 308', 3, '#403d46');
        t.dot(421, 366, 31, '#37373f'); t.ring(421, 366, 19, 4, '#5b5d66'); t.dot(421, 366, 8, '#9a9ea8');
        t.panel('M 522 238 L 532 244 L 508 340 L 492 340 Z', black);
        // the white frame
        t.panel('M 548 133 L 569 132 L 582 154 L 516 183 L 468 207 Q 450 216 442 236 L 402 316 L 380 360 L 354 345 L 370 312 L 428 202 Q 440 188 466 178 Z', white);
        t.panel('M 562 150 L 581 152 Q 586 174 564 182 L 546 206 L 502 318 Q 492 334 470 336 L 420 346 L 404 356 L 398 340 L 412 320 L 454 314 Q 476 310 484 292 L 522 194 L 540 170 Z', white);
        t.panel('M 354 343 L 382 338 L 410 320 L 424 344 L 404 356 L 394 372 L 414 398 L 398 405 L 386 394 L 370 364 Z', white);
        t.stroke('M 526 173 L 557 159', 4, black);
        t.dot(556, 148, 7, '#9a9da6');
        t.dot(363, 337, 10, '#c3c7cf');
        t.rod([[334, 384], [372, 383]], 13, '#2e2e35');   // footpeg
        t.dot(340, 385, 8, '#9a9ea8');
        // front mudguard and headlight
        t.panel('M 598 186 Q 656 170 702 181 L 764 196 L 749 200 Q 690 191 660 195 L 622 204 Z', black);
        t.panel('M 612 194 L 574 240 L 566 234 L 590 200 Z', black);
        t.panel('M 588 92 Q 596 80 618 84 L 632 96 Q 632 112 616 115 L 594 108 Z', black);
        t.dot(624, 99, 7, '#fff3c4');
        // upside-down forks: the thick tubes stay put, the legs slide up into them
        t.rod([[568, 112], [652, 276]], 28, black);
        t.stroke('M 611 204 L 627 196', 5, '#d08a30');
        t.slide([568, 112], () => {
          t.rod([[648, 268], [724, 391]], 21, '#2a2a30');
          t.panel('M 688 394 L 706 383 L 722 402 L 704 416 Z', '#303038');
          t.dot(724, 391, 10, '#3c3c43'); t.dot(737, 412, 5, '#ee5a1f');
        });
        // clamps, bars, grip, levers and cables
        t.rod([[558, 118], [592, 128]], 18, black);
        t.rod([[556, 100], [584, 108]], 14, '#2e2e35');
        t.rod([[570, 102], [581, 74], [577, 52], [566, 36]], 10, black);
        t.rod([[562, 17], [573, 43]], 17, '#9a9da3');
        t.rod([[536, 112], [566, 102]], 15, '#26262b');
        t.dot(532, 113, 9, '#64666d');
        t.rod([[560, 96], [575, 92]], 7, '#2aa4d8', false);
        t.stroke('M 578 56 L 600 62 L 612 76', 6, '#2a2a30');
        t.stroke('M 588 66 C 630 80 640 140 604 170', 4, '#17171a');
        t.stroke('M 584 84 C 606 96 600 150 590 186', 4, '#17171a');
      },
    },
    // A supermoto: 17 inch road tyres on black spoked rims, a big front disc and gold forks.
    varg: {
      wb: 54, ground: 353, rear: [95, 76], front: [457, 76], span: [8, 516, 48],
      wheel: [{ tyre: 20, rim: '#1f1f24', rimW: 9, spokes: 18, spoke: '#868b95', spokeW: 1.6, hub: 11, sprocket: 32, rotor: 26, rotorColour: '#9a9ea8' },
              { tyre: 20, rim: '#1f1f24', rimW: 9, spokes: 18, spoke: '#868b95', spokeW: 1.6, hub: 11, rotor: 43, rotorColour: '#5a5d65' }],
      rider: { hip: [196, 111], foot: [242, 252], hand: [326, 62], lean: 0.3 },
      draw(t) {
        const olive = '#6a6c62', black = '#202025', alloy = '#c8cbd2';
        // the folded stand and the post behind it
        t.rod([[151, 190], [196, 236]], 5, '#b6bac2');
        t.dot(151, 190, 4.5, '#d8dbe0');
        t.rod([[188, 204], [179, 238]], 8, black);
        // chain, swingarm and linkage
        t.chain([222, 262], 10, t.rear, 32, '#4a4c53', 5);
        t.swing([232, 250], t.rear0, t.rear, () => {
          t.panel('M 80 269 Q 84 263 96 261 L 210 236 Q 230 232 240 240 L 240 256 L 214 264 L 100 288 Q 82 290 80 278 Z', alloy);
          t.panel('M 101 250 L 115 245 L 121 259 L 107 264 Z', '#a8acb4');   // brake caliper
          t.dot(184, 252, 7, '#3a3c42');
          t.dot(95, 277, 8, '#b9bdc5'); t.dot(95, 277, 3, '#3a3c42');
        });
        t.rod([[188, 266], [226, 262]], 6, '#a6aab2');
        t.dot(208, 268, 6, '#8d919b');
        // the frame behind the motor
        t.panel('M 206 148 L 244 158 L 240 176 L 232 200 L 232 244 L 220 246 L 212 214 Z', '#2b2825');
        t.panel('M 218 214 L 234 208 L 238 262 L 224 266 Z', '#bfc2c9');
        // the finned battery and the bar across it
        const cell = 'M 246 162 L 300 170 L 342 184 L 336 214 L 332 250 L 302 260 L 250 262 L 244 200 Z';
        t.panel(cell, '#35363c');
        t.print(cell, () => t.stroke(Array.from({ length: 11 }, (_, i) => `M 258 ${172 + i * 8} L 336 ${182 + i * 8}`).join(' '), 2.2, '#585a62'));
        t.rod([[268, 236], [318, 170]], 13, '#222227');
        // skid plate
        t.panel('M 220 262 Q 236 277 262 276 L 302 267 L 328 256 Q 340 238 343 214 L 332 214 L 327 243 Q 320 252 300 256 L 262 263 L 232 258 Z', black);
        t.dot(323, 224, 4, '#c9ccd3');
        // the silver motor casing and the footpeg
        t.panel('M 234 178 Q 244 168 258 177 L 281 204 L 273 214 L 273 240 Q 269 259 250 262 Q 234 261 232 244 L 230 204 Q 229 186 234 178 Z', '#d6d9df');
        t.stroke('M 250 181 L 275 206', 3, '#8f939b');
        t.stroke('M 238 204 Q 236 240 247 253', 2.5, '#a2a6ae');
        t.dot(247, 221, 7, '#2c2e34');
        t.rod([[229, 258], [250, 258]], 6, '#9a9da6');
        // the shroud, from the seat round to the forks
        t.panel('M 214 148 Q 262 140 300 112 L 322 100 L 346 116 L 398 128 L 384 150 Q 368 170 357 193 L 342 197 L 331 168 Q 326 158 314 158 L 297 162 Q 290 172 282 170 L 258 160 L 230 154 Z', olive);
        // rear fender and side panel, all one piece
        t.panel('M 22 112 L 100 115 L 150 128 L 218 146 Q 232 156 232 172 L 226 214 L 212 214 Q 188 208 174 196 Q 142 162 108 135 Q 90 124 60 119 Z', olive);
        t.panel('M 112 126 L 150 132 L 158 145 L 136 139 Z', black);
        t.stroke('M 151 130 L 161 146', 3, '#dfe1e5');
        // tail light and number plate holder
        t.panel('M 27 114 L 54 118 L 78 128 L 66 130 L 50 127 Q 36 129 30 135 L 13 164 L 8 162 L 20 137 L 9 135 Q 20 129 32 127 Q 40 122 34 117 Z', black);
        t.fill('M 25 113 L 42 117 L 38 119 L 27 116 Z', '#e0262c');
        t.dot(64, 129, 3.5, '#eef0f4');
        // seat, and the black cover in front of it
        t.panel('M 100 115 Q 150 123 200 125 Q 250 124 296 102 L 321 92 Q 328 96 318 104 Q 292 122 268 134 Q 250 145 232 144 Q 172 139 112 123 Z', '#1d1d21');
        t.panel('M 309 108 L 346 90 L 362 93 L 378 122 L 366 128 L 326 125 Z', '#1d1b22');
        t.stroke('M 309 121 Q 332 131 362 128', 4, '#b9bcb4');
        t.text('Varg', 356, 143, 18, '#e9eaee', 0.12, 'italic');
        // front number plate and fender
        t.panel('M 366 77 L 377 84 L 399 116 L 384 120 L 371 100 Z', '#e8e9ee');
        t.panel('M 386 119 Q 420 119 460 127 L 516 150 L 500 148 Q 466 138 438 135 L 404 139 L 390 153 L 384 138 Z', olive);
        // upside-down forks: gold tubes, and black guards that follow the front wheel
        t.slide([352, 76], () => t.rod([[407, 196], [447, 272]], 8, '#c9ccd3'));
        t.rod([[352, 76], [417, 202]], 15, '#b6a97e');
        t.rod([[368, 127], [388, 118]], 9, '#c4c8d0');
        t.slide([352, 76], () => {
          t.panel('M 417 256 Q 429 254 430 265 L 427 284 Q 421 290 415 285 L 413 266 Z', '#2c2d33');   // brake caliper
          t.rod([[413, 190], [454, 272]], 14, black);
          t.dot(457, 279, 8.5, '#c9ccd3'); t.dot(457, 279, 3.5, '#33343a');
        });
        // clamp, bars, grip, lever and cable
        t.rod([[350, 84], [363, 72]], 12, '#c4c8d0');
        t.rod([[356, 74], [347, 61]], 10, black);
        t.rod([[318, 65], [350, 57]], 9, black);
        t.dot(341, 58, 10, '#2a2a2f');
        t.rod([[314, 65], [323, 64]], 11, '#19191c');
        t.stroke('M 352 52 Q 363 58 368 70', 3, '#cfd2d8');
        t.stroke('M 344 62 C 372 68 380 92 372 108', 3, '#141417');
      },
    },
  };

  // How far each end of the bike gives, in game units, when the suspension is fully squashed: [front, rear].
  const TRAVEL = { pedal: [0.8, 0.8], scooter19: [0.8, 0.8], jetson: [0.8, 0.8], g4: [2.6, 2.6], ebike30: [2.4, 1], moped: [3.2, 3], crf110: [5.5, 5.5], yozma: [6, 6], soleil: [6, 6], surron: [6.5, 6.5], varg: [7, 7] };

  for (const m of BIKES) {
    const s = SPEC[m.id], a = ART[m.id];
    let wb, W, H, r;
    if (a) {
      const k = a.wb / Math.abs(a.front[0] - a.rear[0]), mid = (a.rear[0] + a.front[0]) / 2;
      wb = a.wb; r = a.rear[1] * k;
      W = 2 * Math.max(mid - a.span[0], a.span[1] - mid) * k;
      H = (a.ground - a.span[2]) * k;
    } else {
      wb = s.wb; r = s.r;
      W = s.wb + s.r * 2 + 8;
      H = s.kind === 'bicycle' ? s.r * 2.45 : s.h;
    }
    m.top = Math.round(Speed.units(m.mph));
    m.L = W / U;
    m.H = H / U;
    m.r = r / U;
    m.wheels = [(W / 2 - wb / 2) / W, (W / 2 + wb / 2) / W];
    m.bike = { art: m.id };
    m.color = '#888';
  }

  // Two-bone limb from a to c, the joint bending to one side.
  function limb(a, c, l1, l2, side) {
    const dx = c[0] - a[0], dy = c[1] - a[1], len = Math.hypot(dx, dy) || 1e-6;
    const d = Math.min(len, l1 + l2 - 0.01);
    const k = (l1 * l1 - l2 * l2 + d * d) / (2 * d), hgt = Math.sqrt(Math.max(0, l1 * l1 - k * k));
    const ux = dx / len, uy = dy / len;
    return [a[0] + ux * k - uy * hgt * side, a[1] + uy * k + ux * hgt * side];
  }

  // ---------------------------------------------------------------- colour and path helpers
  const hex = c => { c = c.replace('#', ''); if (c.length === 3) c = c.replace(/./g, m => m + m); return [0, 2, 4].map(i => parseInt(c.slice(i, i + 2), 16)); };
  const toHex = v => '#' + v.map(n => Math.max(0, Math.min(255, Math.round(n))).toString(16).padStart(2, '0')).join('');
  const mix = (a, b, t) => { const A = hex(a), B = hex(b); return toHex(A.map((n, i) => n + (B[i] - n) * t)); };

  // The traced outlines are SVG path strings (M, L, Q, C and Z only): each is built once and kept,
  // with its top and bottom for the shading.
  const paths = new Map();
  function path(d) {
    let q = paths.get(d);
    if (!q) {
      const n = d.match(/-?\d*\.?\d+/g).map(Number);
      let lo = Infinity, hi = -Infinity;
      for (let i = 1; i < n.length; i += 2) { lo = Math.min(lo, n[i]); hi = Math.max(hi, n[i]); }
      paths.set(d, q = { shape: new Path2D(d), lo, hi: hi > lo ? hi : lo + 1 });
    }
    return q;
  }

  function draw(ctx, model, opts = {}) {
    const { facing = 1, driver = null, paint = c => c, line = INK, tilt = 0, trick = 0 } = opts;
    const id = model.bike.art, s = SPEC[id], a = ART[id];
    const P = c => (c[0] === '#' ? paint(c) : c);
    // The Paper theme paints every colour white, so there the drawing is done in the map's ink (as the cars are).
    const flat = paint('#000000') === paint('#ffffff');
    const I = c => (flat ? line : P(c));
    // Where the map's ink is light (night) the cars are outlined in it, so the traced bikes are too:
    // each is first laid down a little fat in that ink, then drawn over it.
    const dark = !flat && hex(line).reduce((sum, v) => sum + v, 0) > 380;
    const RIM = 0.9;   // game units
    ctx.save();
    ctx.scale(facing, 1);
    ctx.lineCap = 'round'; ctx.lineJoin = 'round';

    // A path from [['M', x, y], ['L', x, y], ['Q', cx, cy, x, y], ['C', ...], ['Z']].
    const trace = cmds => {
      ctx.beginPath();
      let lo = Infinity, hi = -Infinity;
      for (const c of cmds) {
        for (let i = 2; i < c.length; i += 2) { lo = Math.min(lo, c[i]); hi = Math.max(hi, c[i]); }
        if (c[0] === 'M') ctx.moveTo(c[1], c[2]);
        else if (c[0] === 'L') ctx.lineTo(c[1], c[2]);
        else if (c[0] === 'Q') ctx.quadraticCurveTo(c[1], c[2], c[3], c[4]);
        else if (c[0] === 'C') ctx.bezierCurveTo(c[1], c[2], c[3], c[4], c[5], c[6]);
        else ctx.closePath();
      }
      return [lo, hi];
    };
    const shade = (lo, hi, col, light, dark) => {
      const g = ctx.createLinearGradient(0, lo, 0, hi === lo ? lo + 1 : hi);
      g.addColorStop(0, P(mix(col, '#ffffff', light))); g.addColorStop(0.45, P(col)); g.addColorStop(1, P(mix(col, '#000000', dark)));
      return g;
    };
    // Painted body panel: light on top, dark underneath, a thin dark edge.
    const body = (cmds, col, edge = true) => {
      const [lo, hi] = trace(cmds);
      ctx.fillStyle = shade(lo, hi, col, 0.32, 0.38); ctx.fill();
      if (edge) { ctx.strokeStyle = I(mix(col, '#000000', 0.68)); ctx.lineWidth = 0.8; ctx.stroke(); }
    };
    const strokePath = (cmds, w, col, edge = true) => {
      trace(cmds);
      if (edge) { ctx.strokeStyle = I(INK); ctx.lineWidth = w + 1.2; ctx.stroke(); trace(cmds); }
      ctx.strokeStyle = P(col); ctx.lineWidth = w; ctx.stroke();
    };
    // A round tube with a highlight along the top.
    const tube = (a, b, w, col, edge = true) => {
      ctx.lineCap = 'round';
      if (edge) { ctx.beginPath(); ctx.moveTo(a[0], a[1]); ctx.lineTo(b[0], b[1]); ctx.strokeStyle = I(INK); ctx.lineWidth = w + 1.2; ctx.stroke(); }
      ctx.beginPath(); ctx.moveTo(a[0], a[1]); ctx.lineTo(b[0], b[1]); ctx.strokeStyle = P(mix(col, '#000000', 0.18)); ctx.lineWidth = w; ctx.stroke();
      ctx.beginPath(); ctx.moveTo(a[0], a[1] - w * 0.14); ctx.lineTo(b[0], b[1] - w * 0.14); ctx.strokeStyle = P(mix(col, '#ffffff', 0.4)); ctx.lineWidth = Math.max(0.4, w * 0.34); ctx.stroke();
    };
    const disc = (c, r, col, edge = true, width = 0.7) => {
      ctx.beginPath(); ctx.arc(c[0], c[1], r, 0, Math.PI * 2);
      const g = ctx.createRadialGradient(c[0] - r * 0.3, c[1] - r * 0.35, r * 0.1, c[0], c[1], r);
      g.addColorStop(0, P(mix(col, '#ffffff', 0.45))); g.addColorStop(1, P(mix(col, '#000000', 0.3)));
      ctx.fillStyle = g; ctx.fill();
      if (edge) { ctx.strokeStyle = I(INK); ctx.lineWidth = width; ctx.stroke(); }
    };
    const rrect = (x, y, w, h, r, col) => body([['M', x + r, y], ['L', x + w - r, y], ['Q', x + w, y, x + w, y + r], ['L', x + w, y + h - r], ['Q', x + w, y + h, x + w - r, y + h], ['L', x + r, y + h], ['Q', x, y + h, x, y + h - r], ['L', x, y + r], ['Q', x, y, x + r, y], ['Z']], col);
    const ring = (c, r, w, col) => { ctx.beginPath(); ctx.arc(c[0], c[1], r, 0, Math.PI * 2); ctx.strokeStyle = P(col); ctx.lineWidth = w; ctx.stroke(); };
    // The wheel of the pedal bike and the plain scooter.
    const wheel = (c, r, ang = 0) => {
      const t = Math.max(2, r * 0.2);
      // tyre
      ctx.beginPath(); ctx.arc(c[0], c[1], r, 0, Math.PI * 2);
      const tg = ctx.createRadialGradient(c[0], c[1], r - t, c[0], c[1], r);
      tg.addColorStop(0, P('#34343a')); tg.addColorStop(0.6, P('#1d1d21')); tg.addColorStop(1, P('#0f0f12'));
      ctx.fillStyle = tg; ctx.fill();
      ring(c, r - t * 0.45, 0.5, '#4a4a52');   // sidewall line
      // rim
      ctx.beginPath(); ctx.arc(c[0], c[1], r - t, 0, Math.PI * 2);
      const rg = ctx.createLinearGradient(c[0], c[1] - r, c[0], c[1] + r);
      rg.addColorStop(0, P('#f4f5f8')); rg.addColorStop(1, P('#8f95a3'));
      ctx.fillStyle = rg; ctx.fill();
      ring(c, r - t, Math.max(0.7, r * 0.06), '#cfd3dc');
      // spokes: thin and crossed
      ctx.strokeStyle = I('#7d828d'); ctx.lineWidth = Math.max(0.3, r * 0.022);
      const n = r > 8 ? 18 : 10, hubR = Math.max(1.4, r * 0.12);
      for (let i = 0; i < n; i++) {
        const a = (i / n) * Math.PI * 2 + ang, b = a + (i % 2 ? 0.55 : -0.55);
        ctx.beginPath(); ctx.moveTo(c[0] + Math.cos(b) * hubR, c[1] + Math.sin(b) * hubR); ctx.lineTo(c[0] + Math.cos(a) * (r - t - 0.4), c[1] + Math.sin(a) * (r - t - 0.4)); ctx.stroke();
      }
      if (r > 8) { ring(c, (r - t) * 0.5, Math.max(0.6, r * 0.05), '#767b86'); ring(c, (r - t) * 0.43, Math.max(0.5, r * 0.035), '#a6abb6'); }   // brake disc
      disc(c, hubR, '#9ea3ae');
      // a bright valve and a reflector on the rim, so you can see it turn
      disc([c[0] + Math.cos(ang + 2.2) * (r - t - 1), c[1] + Math.sin(ang + 2.2) * (r - t - 1)], Math.max(0.6, r * 0.05), '#e8e8f0', false);
      if (r < 13) disc([c[0] + Math.cos(ang - 0.6) * (r - t - 0.8), c[1] + Math.sin(ang - 0.6) * (r - t - 0.8)], Math.max(0.6, r * 0.05), '#ffb300', false);
      ctx.beginPath(); ctx.arc(c[0], c[1], r, 0, Math.PI * 2); ctx.strokeStyle = I(INK); ctx.lineWidth = 0.8; ctx.stroke();
    };
    // A see-through wheel for the traced bikes. Lengths in `o` are picture pixels; k turns them into game units.
    const roll = (c, r, o, k, ang, glow = false) => {
      const at = (rad, t) => [c[0] + Math.cos(t) * rad, c[1] + Math.sin(t) * rad];
      const circle = (rad, w, col) => { ctx.beginPath(); ctx.arc(c[0], c[1], rad, 0, Math.PI * 2); ctx.strokeStyle = col; ctx.lineWidth = w; ctx.stroke(); };
      const seg = (p, q, w, col) => { ctx.beginPath(); ctx.moveTo(p[0], p[1]); ctx.lineTo(q[0], q[1]); ctx.strokeStyle = col; ctx.lineWidth = w; ctx.stroke(); };
      // many marks alike go down as one path: much cheaper than one at a time
      const segs = (list, w, col) => { ctx.beginPath(); for (const [p, q] of list) { ctx.moveTo(p[0], p[1]); ctx.lineTo(q[0], q[1]); } ctx.strokeStyle = col; ctx.lineWidth = w; ctx.stroke(); };
      const dots = (points, rad, col) => { ctx.beginPath(); for (const p of points) { ctx.moveTo(p[0] + rad, p[1]); ctx.arc(p[0], p[1], rad, 0, Math.PI * 2); } ctx.fillStyle = P(col); ctx.fill(); };
      const many = (n, mark) => Array.from({ length: n }, (_, i) => mark(i));
      const knob = (o.knob || 0) * k, tyre = o.tyre * k, outer = r - knob, inner = outer - tyre, rimW = o.rimW * k;
      const tip = inner - rimW * 0.5, hub = o.hub * k;
      if (glow) return knob ? circle(r + RIM * 0.4, RIM * 0.8, line) : circle((outer + inner) / 2, tyre + 2 * RIM, line);
      const brake = () => {   // a drilled brake disc on its spider
        const R = o.rotor * k, col = o.rotorColour || '#bfc3cb';
        for (let i = 0; i < 6; i++) seg(c, at(R * 0.85, ang + i * 1.047), R * 0.14, I(col));
        circle(R * 0.86, R * 0.28, P(col));
        circle(R, 0.25, I('#6d727d'));
        dots(many(12, i => at(R * 0.86, ang + i * 0.524 + 0.26)), R * 0.07, '#4a4c53');
      };
      if (o.rotor && o.behind) brake();
      if (o.solid) {   // a small scooter wheel: a closed hub with a few bolts
        disc(c, inner - rimW, '#1c1c20', false);
        circle((inner - rimW) * 0.62, 0.35, I('#45464e'));
        dots(many(5, i => at((inner - rimW) * 0.42, ang + i * 1.257)), r * 0.05, '#7b7e87');
      }
      if (o.spokes) segs(many(o.spokes, i => {
        const t = ang + (i / o.spokes) * Math.PI * 2;
        return [at(hub, t + (i % 2 ? 0.55 : -0.55)), at(tip, t)];
      }), o.spokeW * k, I(o.spoke));
      if (o.twin) for (let i = 0; i < o.twin; i++) {   // pairs of alloy bars
        const t = ang - Math.PI / 2 + (i / o.twin) * Math.PI * 2;
        for (const side of [-1, 1]) { seg(at(hub * 0.8, t + side * 0.26), at(tip, t + side * 0.11), 9 * k, I('#5c5f68')); seg(at(hub * 0.8, t + side * 0.26), at(tip, t + side * 0.11), 5 * k, P(o.spoke)); }
      }
      if (o.mag) for (let i = 0; i < o.mag; i++) {     // solid tapered spokes
        const t = ang - Math.PI / 2 + (i / o.mag) * Math.PI * 2;
        ctx.beginPath(); ctx.moveTo(...at(hub, t - 0.5)); ctx.lineTo(...at(tip, t - 0.07)); ctx.lineTo(...at(tip, t + 0.07)); ctx.lineTo(...at(hub, t + 0.5)); ctx.closePath();
        ctx.fillStyle = P(o.spoke); ctx.fill(); ctx.strokeStyle = I('#55565f'); ctx.lineWidth = 0.25; ctx.stroke();
      }
      if (o.rotor && !o.behind) brake();
      if (o.sprocket) {   // toothed ring
        const R = o.sprocket * k;
        for (let i = 0; i < 5; i++) seg(c, at(R * 0.8, ang + i * 1.257), R * 0.2, I('#b6bac3'));
        circle(R * 0.8, R * 0.24, P('#bfc3cb'));
        segs(many(22, i => [at(R * 0.9, ang + i * 0.2856), at(R * 1.02, ang + i * 0.2856)]), R * 0.09, I('#8d919b'));
      }
      if (o.drum) { disc(c, o.drum * k, '#b4b8c0'); circle(o.drum * k * 0.66, 0.3, I('#777b85')); }
      if (o.cassette) {
        const R = o.cassette * k;
        disc(c, R, '#2b3432', false);
        segs(many(16, i => [at(R * 0.9, ang + i * 0.3927), at(R * 1.12, ang + i * 0.3927)]), R * 0.14, I('#2b3432'));
        circle(R * 0.55, 0.35, I('#6f807b'));
      }
      if (o.motor) {   // hub motor
        const R = o.motor * k;
        disc(c, R, '#222228');
        circle(R * 0.62, 0.3, I('#55565f'));
        dots(many(6, i => at(R * 0.8, ang + i * 1.047)), R * 0.08, '#8d919b');
      }
      // rim and tyre
      circle(inner - rimW / 2, rimW, P(o.rim));
      circle(inner - rimW, 0.2, I('#4c4e57'));
      circle(outer - tyre / 2, tyre, P(o.rubber || '#1c1c1f'));
      if (knob) {
        const n = Math.round(r * 3.6);
        ctx.lineCap = 'butt'; ctx.strokeStyle = P('#1c1c1f'); ctx.lineWidth = knob + 0.25;
        const R = outer + knob / 2 - 0.12;
        ctx.beginPath();
        for (let i = 0; i < n; i++) { const t = ang + (i / n) * Math.PI * 2; ctx.moveTo(...at(R, t)); ctx.arc(c[0], c[1], R, t, t + (Math.PI * 1.15) / n); }
        ctx.stroke();
        ctx.lineCap = 'round';
      }
      circle(outer - tyre * 0.45, 0.3, P('#3b3b42'));   // sidewall line
      if (o.stripe) circle(inner + tyre * 0.14, tyre * 0.22, P(o.stripe));
      if (flat) { circle(r, 0.7, line); circle(inner, 0.5, line); }
      else if (!knob) circle(outer, 0.6, P(INK));
      disc(c, hub, o.hubColour || '#8f939d');
      disc(c, hub * 0.4, '#c9ccd3', false);
      disc(at(inner - rimW / 2, ang + 2.2), Math.max(0.3, rimW * 0.4), '#f0f0f6', false);   // valve, so you can see it turn
    };

    let hip, foot, foot2 = null, hand, lean = 0.3, hr = 6.3, leg = 11.5;
    // the rider's limbs: thin lines, like the player's figure
    const stick = pts => { ctx.strokeStyle = driver; ctx.lineWidth = 2.6; ctx.beginPath(); ctx.moveTo(pts[0][0], pts[0][1]); for (let i = 1; i < pts.length; i++) ctx.lineTo(pts[i][0], pts[i][1]); ctx.stroke(); };
    const wb = a ? a.wb : s.wb;
    const k = a ? a.wb / Math.abs(a.front[0] - a.rear[0]) : 1;      // game units to a picture pixel
    const rr = a ? a.rear[1] * k : s.r, rf = a ? a.front[1] * k : s.r;
    const A = [-wb / 2, -rr], F = [wb / 2, -rf];
    const spin = (opts.wheel || 0) * facing;
    const tr = TRAVEL[id] || [0, 0];
    const cf = Math.max(-0.6, Math.min(1.1, opts.susF || 0)) * tr[0], cr = Math.max(-0.6, Math.min(1.1, opts.susR || 0)) * tr[1];
    let Ab = A, Fb = F;      // the axles, as the body sees them
    // Everything drawn after this sits on the springs: it drops and tips with the squash.
    const mount = () => {
      const d = (cf + cr) / 2, th = (cf - cr) / wb, C = [0, -rr * 1.6];
      ctx.translate(0, d); ctx.translate(C[0], C[1]); ctx.rotate(th); ctx.translate(-C[0], -C[1]);
      const inv = w => { const x = w[0] - C[0], y = w[1] - d - C[1], c = Math.cos(-th), n = Math.sin(-th); return [C[0] + x * c - y * n, C[1] + x * n + y * c]; };
      Ab = inv(A); Fb = inv(F);
    };

    if (a) {   // traced from a picture: between the save and restore everything is in that picture's pixels
      const mid = (a.rear[0] + a.front[0]) / 2, kx = a.front[0] > a.rear[0] ? k : -k;
      const toPic = p => [p[0] / kx + mid, p[1] / k + a.ground];
      const toGame = p => [(p[0] - mid) * kx, (p[1] - a.ground) * k];
      const rear0 = [a.rear[0], a.ground - a.rear[1]], front0 = [a.front[0], a.ground - a.front[1]];
      const unit = 1 / k;   // picture pixels to one game unit
      const fat = 2 * RIM * unit;
      const open = (d, w, col) => { ctx.strokeStyle = col; ctx.lineWidth = w; ctx.stroke(path(d).shape); };
      const poly = (pts, w, col, dy = 0) => {
        ctx.beginPath(); ctx.moveTo(pts[0][0], pts[0][1] + dy);
        for (let i = 1; i < pts.length; i++) ctx.lineTo(pts[i][0], pts[i][1] + dy);
        ctx.strokeStyle = col; ctx.lineWidth = w; ctx.stroke();
      };
      // With `glow` the tools lay down only the fat outline.
      const tools = (glow, rear = toPic(Ab), front = toPic(Fb)) => ({
        rear, front, rear0, front0, spin, parked: !driver,
        // a painted or moulded part
        panel(d, col) {
          if (glow) return open(d, fat, line);
          const q = path(d);
          ctx.fillStyle = shade(q.lo, q.hi, col, 0.22, 0.32); ctx.fill(q.shape);
          ctx.strokeStyle = I(mix(col, '#000000', 0.62)); ctx.lineWidth = 0.55 * unit; ctx.stroke(q.shape);
        },
        fill(d, col) { if (!glow) { ctx.fillStyle = P(col); ctx.fill(path(d).shape); } },   // a sticker or a shine: no edge
        stroke(d, w, col) { open(d, glow ? w + fat : w, glow ? line : I(col)); },            // trim, creases, cables
        tube(d, w, col) {                                                                    // a bent tube
          if (glow) return open(d, w + fat, line);
          open(d, w + 1.1 * unit, I(INK)); open(d, w, P(mix(col, '#000000', 0.16)));
          ctx.save(); ctx.translate(0, -w * 0.16); open(d, w * 0.3, P(mix(col, '#ffffff', 0.3))); ctx.restore();
        },
        rod(pts, w, col, edge = true) {                                             // a straight one, or several joined
          if (glow) return poly(pts, w + fat, line);
          if (edge) poly(pts, w + 1.1 * unit, I(INK));
          poly(pts, w, P(mix(col, '#000000', 0.16))); poly(pts, w * 0.3, P(mix(col, '#ffffff', 0.3)), -w * 0.16);
        },
        dot(x, y, r, col, edge = true) { if (glow) this.arc(x, y, r, 0, Math.PI * 2, 0, col); else disc([x, y], r, col, edge, 0.45 * unit); },
        ring(x, y, r, w, col) { this.arc(x, y, r, 0, Math.PI * 2, w, col); },
        arc(x, y, r, from, to, w, col) { ctx.beginPath(); ctx.arc(x, y, r, from, to); ctx.strokeStyle = glow ? line : I(col); ctx.lineWidth = glow ? w + fat : w; ctx.stroke(); },
        oval(x, y, rx, ry, col) {
          ctx.beginPath(); ctx.ellipse(x, y, rx, ry, 0, 0, Math.PI * 2);
          if (glow) { ctx.strokeStyle = line; ctx.lineWidth = fat; ctx.stroke(); return; }
          ctx.fillStyle = shade(y - ry, y + ry, col, 0.45, 0.25); ctx.fill();
          ctx.strokeStyle = I(mix(col, '#000000', 0.6)); ctx.lineWidth = 0.55 * unit; ctx.stroke();
        },
        checks(x, y, cols, rows, size, col) {   // a chequered sticker
          if (glow) return;
          ctx.fillStyle = I(col);
          for (let i = 0; i < cols; i++) for (let j = 0; j < rows; j++) if ((i + j) % 2 === 0) ctx.fillRect(x + i * size, y + j * size, size, size);
        },
        coil(p, q, w, col, turns) {   // a shock spring: the near side of each turn, as slanted bars
          const len = Math.hypot(q[0] - p[0], q[1] - p[1]), ux = (q[0] - p[0]) / len, uy = (q[1] - p[1]) / len, step = len / turns;
          const at = (along, side) => [p[0] + ux * along - uy * side, p[1] + uy * along + ux * side];
          for (const [width, colour] of glow ? [[step * 0.55 + fat, line]] : [[step * 0.55 + 0.7 * unit, I(INK)], [step * 0.55, P(col)]]) {
            for (let i = 0; i < turns; i++) poly([at(i * step, -w), at((i + 0.7) * step, w)], width, colour);
          }
        },
        // a pattern printed on a part: kept inside its outline, and left off the Paper theme's line art
        print(d, part) {
          if (flat || glow) return;
          ctx.save(); ctx.clip(path(d).shape); part(); ctx.restore();
        },
        // lettering, which reads the right way round whichever way the bike faces
        text(str, x, y, size, col, turn = 0, style = 'bold') {
          if (glow) return;
          const m = Math.sign(kx) * facing;
          ctx.save(); ctx.translate(x, y); ctx.scale(m, 1); ctx.rotate(turn * m);
          ctx.font = `${style} ${size}px sans-serif`; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
          ctx.fillStyle = I(col); ctx.fillText(str, 0, 0); ctx.restore();
        },
        // the two runs of a chain or belt, between a front sprocket at p and the rear one at q
        chain(p, pr, q, qr, col, w) {
          if (glow) return;
          ctx.save(); ctx.lineCap = 'butt'; ctx.setLineDash([w * 1.2, w * 0.55]); ctx.lineDashOffset = spin * qr;
          ctx.beginPath(); ctx.moveTo(p[0], p[1] - pr); ctx.lineTo(q[0], q[1] - qr); ctx.moveTo(q[0], q[1] + qr); ctx.lineTo(p[0], p[1] + pr);
          ctx.strokeStyle = I(col); ctx.lineWidth = w; ctx.stroke(); ctx.restore();
        },
        // a swingarm: drawn where it sits in the picture, then turned about its pivot to follow the axle
        swing(pivot, from, to, part) {
          const a0 = Math.atan2(from[1] - pivot[1], from[0] - pivot[0]), a1 = Math.atan2(to[1] - pivot[1], to[0] - pivot[0]);
          const long = Math.hypot(to[0] - pivot[0], to[1] - pivot[1]) / Math.hypot(from[0] - pivot[0], from[1] - pivot[1]);
          ctx.save(); ctx.translate(pivot[0], pivot[1]); ctx.rotate(a1); ctx.scale(long, 1); ctx.rotate(-a0); ctx.translate(-pivot[0], -pivot[1]);
          part(); ctx.restore();
        },
        // the lower legs of a fork: they follow the front axle up the line to the steering head
        slide(head, part) {
          const dx = head[0] - front0[0], dy = head[1] - front0[1], len = Math.hypot(dx, dy);
          const d = ((front[0] - front0[0]) * dx + (front[1] - front0[1]) * dy) / len;
          ctx.save(); ctx.translate((dx / len) * d, (dy / len) * d); part(); ctx.restore();
        },
      });
      // the wheels stay on the road; everything drawn after mount() is on the springs
      const whole = glow => {
        roll(A, rr, a.wheel[0], k, spin, glow); roll(F, rf, a.wheel[1], k, spin, glow); mount();
        ctx.save(); ctx.scale(kx, k); ctx.translate(-mid, -a.ground);
        a.draw(tools(glow));
        ctx.restore();
      };
      if (dark) { ctx.save(); whole(true); ctx.restore(); }
      whole(false);
      const r = a.rider;
      hip = toGame(r.hip); foot = toGame(r.foot); hand = toGame(r.hand); lean = r.lean;
      if (r.foot2) foot2 = toGame(r.foot2);
    } else if (s.kind === 'bicycle') {
      const R = s.r, fc = s.frame;
      const lerp = (a, b, t) => [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t];
      const BB = [-s.wb * 0.06, -R * 0.8];
      const S = [BB[0] - R * 0.42, -R * 2.0], Sp = [S[0] - R * 0.1, -R * 2.22];
      const H1 = [F[0] - R * 0.5, -R * 2.12], Hb = lerp(F, H1, 0.8);
      // The cranks turn with the wheels and the rider's feet stay on the pedals. At rest they are where
      // the bike has always been drawn: near pedal low and forward. 2.2 turns of the wheel to one of these.
      const turn = Math.atan2(0.24, 0.34) + spin / 2.2, crank = R * Math.hypot(0.34, 0.24);
      const [pd, far] = [turn, turn + Math.PI].map(a => [BB[0] + Math.cos(a) * crank, BB[1] + Math.sin(a) * crank]);
      const crankArm = p => {
        tube(BB, p, 1.6, '#3a3a41', false);
        body([['M', p[0] - R * 0.2, p[1] - 0.6], ['L', p[0] + R * 0.2, p[1] - 0.6], ['L', p[0] + R * 0.2, p[1] + 0.8], ['L', p[0] - R * 0.2, p[1] + 0.8], ['Z']], '#2b2b31', false);
      };
      hip = [Sp[0] + 2, Sp[1] - 1.2]; leg = 12.4;
      const onto = p => { const toe = [p[0], p[1] - 1.8]; return [hip, limb(hip, toe, leg, leg, -1), toe]; };
      wheel(A, R, spin); wheel(F, R, spin); mount();
      // fenders
      const fen = (c, a0, a1) => strokePath([['M', c[0] + Math.cos(a0) * R * 1.07, c[1] + Math.sin(a0) * R * 1.07], ['Q', c[0] + Math.cos((a0 + a1) / 2) * R * 1.2, c[1] + Math.sin((a0 + a1) / 2) * R * 1.2, c[0] + Math.cos(a1) * R * 1.07, c[1] + Math.sin(a1) * R * 1.07]], 1.6, '#c5c9d2');
      fen(Ab, -2.9, -0.55); fen(Fb, -2.55, -0.25);
      // the far side goes on first, so the frame passes in front of it
      crankArm(far);
      if (driver) stick(onto(far));
      // drivetrain
      ctx.strokeStyle = I('#2a2a2e'); ctx.lineWidth = 0.9;
      ctx.beginPath(); ctx.moveTo(BB[0], BB[1] - R * 0.17); ctx.lineTo(A[0], A[1] - R * 0.09); ctx.moveTo(BB[0], BB[1] + R * 0.17); ctx.lineTo(A[0], A[1] + R * 0.09); ctx.stroke();
      // frame
      tube(Ab, BB, 2.6, fc); tube(Ab, S, 2.1, fc);
      tube(BB, S, 3, fc);
      tube([S[0] + R * 0.05, -R * 1.93], Hb, 3, fc);
      tube(BB, Hb, 3, fc);
      strokePath([['M', Fb[0], Fb[1]], ['Q', lerp(Fb, H1, 0.5)[0] + R * 0.05, lerp(Fb, H1, 0.5)[1], H1[0], H1[1]]], 2.4, '#b3b7c1');   // fork
      tube(S, Sp, 1.8, '#9a9ca6');
      // saddle
      body([['M', Sp[0] - R * 0.36, Sp[1] - 0.4], ['Q', Sp[0] - R * 0.3, Sp[1] - 2.2, Sp[0] - R * 0.05, Sp[1] - 2.0], ['Q', Sp[0] + R * 0.2, Sp[1] - 1.8, Sp[0] + R * 0.34, Sp[1] - 0.6], ['Q', Sp[0] + R * 0.2, Sp[1] + 0.9, Sp[0] - R * 0.1, Sp[1] + 0.9], ['Z']], '#26262b');
      // handlebar (swept back) and grip
      const Hs = [H1[0] - R * 0.08, H1[1] - R * 0.3];
      tube(H1, Hs, 2, '#33333a');
      const G = [Hs[0] - R * 0.32, Hs[1] + R * 0.1];
      strokePath([['M', Hs[0], Hs[1]], ['Q', Hs[0] - R * 0.05, Hs[1] - R * 0.28, Hs[0] - R * 0.26, Hs[1] - R * 0.12], ['L', G[0], G[1]]], 1.7, '#2b2b31');
      disc([G[0] - 0.2, G[1]], 1.9, '#18181c');
      tube(G, [G[0] + 3.2, G[1] - 1.8], 0.9, '#222', false);
      // crank, chainring, pedal
      disc(BB, R * 0.2, '#b9bcc6');
      crankArm(pd);
      // rear cog and derailleur
      disc(Ab, R * 0.12, '#b9bcc6'); tube([Ab[0] + 1, Ab[1] + R * 0.1], [Ab[0] + R * 0.22, Ab[1] + R * 0.36], 1.3, '#3a3a41', false); disc([Ab[0] + R * 0.24, Ab[1] + R * 0.4], 1.2, '#555');
      // lamps and lights
      disc([Hb[0] + R * 0.18, Hb[1] - R * 0.06], 2.1, '#fff0b8');
      disc([A[0] - R * 0.18, A[1] - R * 0.9], 1.4, '#e03030');
      rrect(A[0] - R * 0.3, S[1] + R * 0.2, R * 0.62, R * 0.1, 1, '#4b4e57'); disc([G[0] + 2, G[1] - 3.4], 1.2, '#d7b030');
      foot = onto(pd)[2]; hand = G; lean = 0.62;
    } else {            // the plain kick scooter
      const r = s.r;
      const deckY = -(r + 3.6);
      const Dn = [F[0] - r * 2.3, deckY], Sb = [F[0] - r * 0.7, -r * 1.6], T = [Sb[0] - 3.2, -s.h];
      wheel(A, r, spin); wheel(F, r, spin); mount();
      strokePath([['M', Ab[0] + Math.cos(-2.95) * r * 1.2, Ab[1] + Math.sin(-2.95) * r * 1.2], ['Q', Ab[0] + Math.cos(-1.9) * r * 1.5, Ab[1] + Math.sin(-1.9) * r * 1.5, Ab[0] + Math.cos(-0.5) * r * 1.2, Ab[1] + Math.sin(-0.5) * r * 1.2]], 1.7, '#34343a');   // rear fender
      // deck
      body([['M', A[0] + r * 0.4, deckY - 2.3], ['L', Dn[0], deckY - 2.3], ['Q', Dn[0] + 2.4, deckY - 2.2, Dn[0] + 3.4, deckY - 0.4], ['L', Dn[0] + 3, deckY + 1.8], ['L', A[0] + r * 0.4, deckY + 2.2], ['Q', A[0] - 0.5, deckY, A[0] + r * 0.4, deckY - 2.3], ['Z']], s.deck);
      strokePath([['M', A[0] + r * 1.4, deckY - 1.2], ['L', Dn[0] - 1.5, deckY - 1.2]], 0.9, '#1c1c20', false);    // grip tape
      strokePath([['M', A[0] + r * 0.6, deckY + 1.2], ['L', Dn[0] + 1, deckY + 1.2]], 0.8, s.accent, false);
      tube(Dn, Sb, 3, s.deck);
      tube(Fb, Sb, 2.3, '#7a7b84');                                                  // fork
      strokePath([['M', Sb[0], Sb[1]], ['L', T[0], T[1]]], 2.4, '#4c4d56');          // stem
      body([['M', Sb[0] - 3.4, Sb[1] - 10], ['L', Sb[0] + 1.4, Sb[1] - 10], ['L', Sb[0] + 1.4, Sb[1] - 4.5], ['L', Sb[0] - 3.4, Sb[1] - 4.5], ['Z']], '#26262c');   // folding clamp
      strokePath([['M', T[0] - 1, T[1]], ['L', T[0] + 3.4, T[1]]], 2.4, '#222227');   // bar seen from the side
      disc([T[0] + 3.6, T[1]], 1.9, s.accent);
      body([['M', T[0] - 2, T[1] + 1.6], ['L', T[0] + 2, T[1] + 1.6], ['L', T[0] + 2, T[1] + 4.6], ['L', T[0] - 2, T[1] + 4.6], ['Z']], '#15151a');   // display
      disc([F[0] - 1.2, Sb[1] - 3.4], 1.6, '#fff3c4'); disc([A[0] - r * 1.25, deckY + 1.4], 1.3, '#e03030', false);
      foot = [Dn[0] - r * 1.0, deckY - 3.2]; foot2 = [A[0] + r * 3.1, deckY - 3.2];
      hip = [(foot[0] + foot2[0]) / 2 + 1, deckY - 25]; hand = [T[0] + 2, T[1]]; lean = 0.05;
    }

    // -- the stick figure
    if (driver) {
      // the same proportions as the player's figure, drawn the same way (hollow head, thin line)
      const torso = 15.5, upper = 8.6, fore = 8.6;
      // lean forward until the hand can reach the bars
      let neck = null, sh = null;
      // With the front wheel up the rider leans in over the bars, to stay on.
      for (let l = lean + Math.min(0.55, tilt * 0.45); l < 1.3; l += 0.04) {
        neck = [hip[0] + Math.sin(l) * torso, hip[1] - Math.cos(l) * torso];
        sh = [neck[0] - Math.sin(l) * 2.6, neck[1] + Math.cos(l) * 2.6];
        if (Math.hypot(hand[0] - sh[0], hand[1] - sh[1]) <= upper + fore - 0.5) break;
      }
      const head = [neck[0] + (neck[0] - hip[0]) / torso * (hr + 0.65), neck[1] + (neck[1] - hip[1]) / torso * (hr + 0.65)];
      const knee = limb(hip, foot, leg, leg, -1), elbow = limb(sh, hand, upper, fore, 1);
      const parts = [[neck, hip], [hip, knee, foot], [sh, elbow, hand]];
      if (foot2) parts.unshift([hip, limb(hip, foot2, leg, leg, -1), foot2]);
      // Wheelie tricks: a hand in the air (the other one stays on the bars), or a leg stuck out behind.
      if (trick === 1) { const wave = [sh[0] - 9, sh[1] - 13]; parts.push([sh, limb(sh, wave, upper, fore, -1), wave]); }
      if (trick === 2) { const out = [hip[0] - leg * 1.8, hip[1] + 4]; parts[1] = [hip, limb(hip, out, leg, leg, 1), out]; }
      for (const pts of parts) stick(pts);
      ctx.strokeStyle = driver; ctx.lineWidth = 2.6; ctx.beginPath(); ctx.arc(head[0], head[1], hr, 0, Math.PI * 2); ctx.stroke();
    }
    ctx.restore();
  }

  return { BIKES, draw };
})();
