// Works out what the game is running on (phone, tablet or computer) and looks after the
// things only phones and tablets need. Add ?mobile=1 or ?mobile=0 to the address to force it.
const Device = (() => {
  const match = q => typeof matchMedia === 'function' && matchMedia(q).matches;
  const forced = new URLSearchParams(location.search).get('mobile');
  const ua = navigator.userAgent;

  const uaMobile = Boolean(navigator.userAgentData && navigator.userAgentData.mobile)
    || /Android|iPhone|iPad|iPod|Mobile|Windows Phone|webOS|BlackBerry|Opera Mini|Silk/i.test(ua);
  const iPad = /Macintosh/.test(ua) && navigator.maxTouchPoints > 1;   // iPads say they are Macs
  const fingersOnly = match('(pointer: coarse)') && !match('(any-pointer: fine)');

  const mobile = forced !== null ? forced !== '0' : uaMobile || iPad || fingersOnly;
  const phone = mobile && Math.min(screen.width, screen.height) < 600;
  const tablet = mobile && !phone;
  const iOS = /iPhone|iPad|iPod/.test(ua) || iPad;
  // Buttons on the screen: every mobile, and anything else whose main pointer is a finger.
  let touch = mobile || (forced === null && match('(pointer: coarse)'));

  const root = document.documentElement;
  for (const [name, on] of Object.entries({ mobile, phone, tablet, ios: iOS })) root.classList.toggle(name, on);

  // Keyboard hints, said the way the on-screen buttons are labelled.
  const WORDS = [
    // Flying and sneaking.
    [/\bHold S\b/g, 'Hold Duck'], [/Sprint! Hold Shift/g, 'Sprint! Tap Run'], [/Sprint with Shift/g, 'Sprint with Run'],
    [/\bShift opens the throttle\b/g, 'Power + opens the throttle'], [/\bShift(: throttle| for throttle)/g, 'Power +$1'],
    [/\bwith Space\b/g, 'with Power −'], [/\bSpace throttle down\b/g, 'Power − throttle down'], [/\(Space\)/g, '(Power −)'],
    [/\bSpace, G, nose down \(→\)/g, 'Power −, Wheels, Nose down'], [/\bSpace is your brakes\b/g, 'Power − is your brakes'],
    [/\b([Pp])ress F\b/g, (m, p) => (p === 'P' ? 'Tap Turn' : 'tap Turn')], [/\bF (to turn|again|turns)\b/g, 'Turn $1'],
    [/\bwith G\b/g, 'with Wheels'], [/\(G wheels\b/g, '(Wheels'], [/\bbail out with J\b/g, 'bail out with Get out'],
    [/←\/→: nose up\/down/g, 'Nose up / Nose down buttons'], [/← \/ → to tilt/g, 'Nose up / down to tilt'], [/← nose up, → nose down/g, 'Nose up and Nose down tilt her'], [/→ nose down/g, 'Nose down'],
    [/\bX at (the|a) (counter|table)\b/g, 'Use at $1 $2'],
    // Story hints. These go first: "hold Shift" means something else in a plane.
    [/\bA \/ D\b/g, '◀ / ▶'], [/\bhold Shift to run\b/g, 'tap Run to run'], [/\bHold Shift to sprint\b/g, 'Tap Run to sprint'], [/Run \(Shift\)/g, 'Run'],
    [/X to punch, Y( \(or right click\))? to kick/g, 'Use to punch, Kick to kick'],
    [/\bwith X\b/g, 'with Use'], [/\bthen X\b/g, 'then Use'], [/\(X\)/g, '(Use)'], [/\(X at the stairs\)/g, '(Use at the stairs)'],
    [/\(J\)/g, '(Car/Fly)'], [/\bJ again to get off\b/g, 'Get out to get off'], [/\bSpace to brake\b/g, 'Brake to stop'],
    [/Click shoot {2}· {2}Y kick/g, 'Use shoot  ·  Kick'],
    [/X punch {2}· {2}Y kick/g, 'Use punch  ·  Kick'],
    [/E talk {2}· {2}/g, 'Talk  ·  '],
    [/\bPress E\b/g, 'Tap Talk'], [/\bpress E\b/g, 'tap Talk'],
    [/\bPress G\b/g, 'Tap Door'], [/\bpress G\b/g, 'tap Door'],
    [/\bPress X\b/g, 'Tap Use'], [/\bpress X\b/g, 'tap Use'],
    [/\bPress J\b/g, 'Tap Car/Fly'], [/\bpress J\b/g, 'tap Car/Fly'],
    [/\bHold X\b/g, 'Hold Use'], [/\bhold X\b/g, 'hold Use'],
    [/\bHold J\b/g, 'Hold Car/Fly'], [/\bhold J\b/g, 'hold Car/Fly'],
    [/\bhold F\b/g, 'hold Block'], [/\bhold S\b/g, 'hold Duck'], [/\bhold Q\b/g, 'hold Clutch'],
    [/\bhold Shift\b/g, 'hold Power +'], [/\(Shift\)/g, '(Power +)'],
    [/\(←\)/g, '(Nose up)'], [/\(→\)/g, '(Nose down)'],
    [/Press its number to pick it, then hold right click to use it/g, 'Tap its slot to pick it, then hold the slot to use it'],
    [/\b[Hh]old right click to use\b/g, 'Press and hold its slot to use'],
    [/\bclick to shoot\b/g, 'tap Use to shoot'],
    [/Press P to open or close the phone\. Esc goes back\./g, 'Tap the phone button to open or close it.'],
    [/Click or press 1-\d/g, 'Tap an answer'], [/Click an answer or press 1, 2 or 3 · Esc to walk out/g, 'Tap an answer'],
    [/ · Esc to step away/g, ''], [/click or press 1-\d/g, 'tap one'], [/\bE: /g, 'Talk: '], [/\bX: /g, 'Use: '], [/E \/ Space/g, 'Tap'], [/E: next/g, 'Tap: next'],
  ];
  function text(value) {
    if (!touch || typeof value !== 'string') return value;
    return WORDS.reduce((out, [from, to]) => out.replace(from, to), value);
  }

  // Full screen, and keep the screen awake. Both need a tap first, and not every browser has them.
  const fullscreenElement = () => document.fullscreenElement || document.webkitFullscreenElement;
  const canFullscreen = Boolean(root.requestFullscreen || root.webkitRequestFullscreen);
  function fullscreen() {
    if (!canFullscreen || fullscreenElement()) return;
    const request = root.requestFullscreen || root.webkitRequestFullscreen;
    try { const p = request.call(root, { navigationUI: 'hide' }); if (p) p.catch(() => {}); } catch { /* not allowed here */ }
  }
  function toggleFullscreen() {
    if (!fullscreenElement()) return fullscreen();
    (document.exitFullscreen || document.webkitExitFullscreen).call(document);
  }

  let lock = null, asking = false;
  async function stayAwake(playing) {
    if (!playing) { if (lock) lock.release().catch(() => {}); lock = null; return; }
    if (lock || asking || document.hidden || !navigator.wakeLock) return;
    asking = true;
    try { lock = await navigator.wakeLock.request('screen'); lock.addEventListener('release', () => { lock = null; }); } catch { /* low battery, or not allowed */ }
    asking = false;
  }

  const buzz = ms => { if (touch && navigator.vibrate) try { navigator.vibrate(ms); } catch { /* no motor */ } };

  function init() {
    if (!touch) return;
    const $ = id => document.getElementById(id);
    $('dialogue').querySelector('span').textContent = text('E: next');

    // Starting a game from a phone goes full screen, so the address bar is out of the way.
    if (mobile) {
      document.addEventListener('click', e => {
        if (e.target.closest && e.target.closest('#play, #story-go, #story-begin, #story-chapters button, #mp-list button, #mp-create button')) fullscreen();
      }, true);
    }
    if (canFullscreen) {
      const button = Object.assign(document.createElement('button'), { type: 'button', id: 'pause-full', textContent: 'Full screen' });
      button.onclick = toggleFullscreen;
      $('toggle-sound').after(button);
    }
    // A tap on the speech box moves it on.
    $('dialogue').addEventListener('pointerdown', () => { Input.press('KeyE'); Input.release('KeyE'); });
    // No pinch zooming or long-press menus in the middle of a game.
    document.addEventListener('gesturestart', e => e.preventDefault());
    document.addEventListener('contextmenu', e => { if (!/INPUT|TEXTAREA/.test(e.target.tagName)) e.preventDefault(); });
    // Switching apps pauses the game (a lobby carries on without you, so not there).
    document.addEventListener('visibilitychange', () => {
      if (document.hidden && !$('hud').hidden && !Menu.paused && !Net.active) $('quit').click();
    });
  }

  // "Add to Home Screen" opens it like an app. (Only when served from a website.)
  if (/^https?:$/.test(location.protocol)) {
    document.head.append(Object.assign(document.createElement('link'), { rel: 'manifest', href: 'manifest.webmanifest' }));
  }

  return {
    mobile, phone, tablet, iOS, init, text, fullscreen, stayAwake, buzz,
    get touch() { return touch; },
    enableTouch() { touch = true; },
  };
})();
