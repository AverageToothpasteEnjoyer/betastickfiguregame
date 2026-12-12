// The dealership and the shop: a menu you open at their doors. The game waits
// while it is open.
const Shop = (() => {
  const panel = document.getElementById('shop');
  const title = document.getElementById('shop-title');
  const moneyLine = document.getElementById('shop-money');
  const list = document.getElementById('shop-list');
  let isOpen = false;
  let kind = null;

  const ITEMS = [
    { id: 'burger', name: 'Burger', note: 'Restores 35 health', price: 12, apply: () => NPCs.heal(35) },
    { id: 'medkit', name: 'First aid kit', note: 'Restores all your health', price: 40, apply: () => NPCs.heal(100) },
    { id: 'armor', name: 'Body armor', note: 'Soaks most of the damage you take, until it wears out', price: 120, apply: () => NPCs.giveArmor(60) },
  ];

  const stars = n => '★'.repeat(n) + '☆'.repeat(5 - n);

  function row(inner) {
    const el = document.createElement('div');
    el.className = 'shop-row';
    el.innerHTML = inner;
    return el;
  }

  function render() {
    moneyLine.textContent = `You have $${NPCs.money}`;
    list.innerHTML = '';
    list.className = kind === 'dealership' ? '' : 'items';

    if (kind === 'dealership') {
      title.textContent = 'Car dealership';
      for (const model of CarModels.MODELS.filter(m => m.price)) {
        const el = row(`
          <canvas width="260" height="112"></canvas>
          <div class="info"><b>${model.title}</b><br>
            Top speed ${Math.round(model.top * 0.24)} km/h<br>
            Pickup ${stars(Math.max(1, Math.min(5, Math.round(model.accel / 115))))}</div>
          <span class="price">$${model.price}</span>
          <button class="buy primary">Buy</button>`);
        CarModels.thumbnail(el.querySelector('canvas'), model, CarModels.COLORS[CarModels.MODELS.indexOf(model) % 4]);
        const button = el.querySelector('button');
        button.disabled = NPCs.money < model.price;
        button.onclick = () => {
          const result = Cars.buy(model.id);
          if (result.ok) close();
          else render();
        };
        list.append(el);
      }
    } else {
      title.textContent = 'Shop';
      for (const item of ITEMS) {
        const el = row(`
          <div class="info"><b>${item.name}</b><br>${item.note}</div>
          <span class="price">$${item.price}</span>
          <button class="buy primary">Buy</button>`);
        const button = el.querySelector('button');
        button.disabled = NPCs.money < item.price;
        button.onclick = () => {
          if (NPCs.spend(item.price)) item.apply();
          render();
        };
        list.append(el);
      }
    }
  }

  function open(type) {
    kind = type;
    render();
    panel.hidden = false;
    isOpen = true;
    Input.setActive(false);
  }

  function close() {
    if (!isOpen) return;
    isOpen = false;
    panel.hidden = true;
    Input.setActive(true);
  }

  // A new game, or back to the menu: shut it without touching the controls.
  function reset() {
    isOpen = false;
    panel.hidden = true;
  }

  document.getElementById('shop-close').onclick = close;
  // Esc closes the shop instead of leaving the game. This runs before the menu's own handler.
  addEventListener('keydown', e => {
    if (isOpen && e.code === 'Escape') {
      close();
      e.stopImmediatePropagation();
      e.preventDefault();
    }
  }, true);

  return { open, close, reset, get isOpen() { return isOpen; } };
})();
