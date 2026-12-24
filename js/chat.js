// Multiplayer chat, and the connection meter in the in-game menu.
const Chat = (() => {
  const $ = id => document.getElementById(id);
  const KEEP = 8;          // lines on screen
  const FADE_AFTER = 12000;

  // Signal bars for a round trip in milliseconds (null = not known yet).
  function bars(ms, note = '') {
    const level = ms === null || ms === undefined ? 0 : ms < 100 ? 4 : ms < 200 ? 3 : ms < 350 ? 2 : 1;
    const icon = document.createElement('span');
    icon.className = 'signal level-' + level;
    const words = level ? ['', 'Bad', 'Weak', 'Good', 'Great'][level] + ` connection, ${Math.round(ms)} ms${note}` : 'Connection not measured yet';
    icon.title = words;
    icon.setAttribute('aria-label', words);
    for (let i = 1; i <= 4; i++) icon.append(Object.assign(document.createElement('i'), { className: i <= level ? 'on' : '' }));
    return icon;
  }

  function add(name, text) {
    const line = document.createElement('div');
    // textContent: both are written by other people.
    line.append(Object.assign(document.createElement('b'), { textContent: name + ': ' }), text);
    $('chat-log').append(line);
    while ($('chat-log').children.length > KEEP) $('chat-log').firstChild.remove();
    setTimeout(() => line.classList.add('old'), FADE_AFTER);
  }

  function open() {
    $('chat').hidden = false;   // it can take a moment to appear after joining
    $('chat').classList.add('typing');
    $('chat-input').hidden = false;
    $('chat-input').focus();
    Input.setActive(false);   // letters go in the box, not to your figure
  }

  function close() {
    if ($('chat-input').hidden) return;
    $('chat').classList.remove('typing');
    $('chat-input').hidden = true;
    $('chat-input').value = '';
    $('chat-input').blur();
    Input.setActive(!Menu.paused);
  }

  // Big green / red banner at the top of the screen when somebody joins or leaves.
  function notice(kind, name) {
    const box = $('notices');
    if (!box) return;
    const line = document.createElement('div');
    line.className = kind === 'join' ? 'notice join' : 'notice left';
    line.textContent = `${name} ${kind === 'join' ? 'joined' : 'left'} the game`;
    box.append(line);
    while (box.children.length > 3) box.firstChild.remove();
    setTimeout(() => line.classList.add('fade'), 3200);
    setTimeout(() => line.remove(), 4000);
  }

  function init() {
    Net.onChat = add;
    Net.onNotice = notice;
    addEventListener('keydown', e => {
      const opens = e.key === 'Enter' || e.code === 'Enter' || e.code === 'KeyT';
      if (!opens || e.repeat || e.ctrlKey || e.metaKey || e.altKey || !Net.active || Menu.paused || !$('chat-input').hidden) return;
      e.preventDefault();
      open();
    });
    $('chat-open').onclick = () => { if (Net.active && !Menu.paused) open(); };
    $('chat-input').addEventListener('keydown', e => {
      e.stopPropagation();   // so Escape does not also open the menu
      if (e.key === 'Enter' || e.code === 'Enter') { Net.say($('chat-input').value); close(); }
      if (e.code === 'Escape') close();
    });
    $('chat-input').addEventListener('blur', close);

    setInterval(() => {
      $('chat').hidden = !Net.active;
      if (!Net.active) { close(); $('chat-log').replaceChildren(); }
      $('connection').replaceChildren(...(Net.active ? Net.connections() : []).map(({ name, ms }) => {
        const row = document.createElement('div');
        row.append(Object.assign(document.createElement('span'), { textContent: name }), bars(ms),
          Object.assign(document.createElement('small'), { textContent: ms === null ? '…' : Math.round(ms) + ' ms' }));
        return row;
      }));
    }, 1000);
  }

  return { init, bars, close };
})();
