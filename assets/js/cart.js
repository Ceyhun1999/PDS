// Корзина: хранение в localStorage, счётчик в шапке и выезжающая панель справа.
// На этапе вёрстки корзина живёт в браузере; при переносе в OpenCart window.pdsCart заменится запросами к его корзине.
//
// window.pdsCart
//   items()                — список позиций [{ id, name, variant, qty, price, image }]
//   add(item, qty = 1)     — добавить (одинаковый id складывается)
//   setQty(id, qty)        — изменить количество (0 удаляет)
//   remove(id)             — удалить позицию
//   open()                 — открыть панель
// Событие 'pds:cart' на document — после любого изменения.
// price: число в рублях или null, пока цена не утверждена.
(() => {
  const KEY = 'pds-cart';
  const rub = new Intl.NumberFormat('ru-RU', { style: 'currency', currency: 'RUB', maximumFractionDigits: 0 });
  const plural = (n) => {
    const m10 = n % 10, m100 = n % 100;
    if (m10 === 1 && m100 !== 11) return 'товар';
    if (m10 >= 2 && m10 <= 4 && (m100 < 12 || m100 > 14)) return 'товара';
    return 'товаров';
  };

  // ---------- Данные ----------
  let items = [];
  try { items = JSON.parse(localStorage.getItem(KEY)) || []; } catch (e) { items = []; }
  const save = () => {
    try { localStorage.setItem(KEY, JSON.stringify(items)); } catch (e) {}
    document.dispatchEvent(new CustomEvent('pds:cart', { detail: { items: items.slice() } }));
  };
  const count = () => items.reduce((s, i) => s + i.qty, 0);

  const api = {
    items: () => items.map((i) => ({ ...i })),
    add(item, qty = 1) {
      const found = items.find((i) => i.id === item.id);
      if (found) found.qty += qty;
      else items.push({ id: item.id, name: item.name, variant: item.variant || '', qty, price: item.price ?? null, image: item.image || '' });
      save();
    },
    setQty(id, qty) {
      const found = items.find((i) => i.id === id);
      if (!found) return;
      if (qty <= 0) items = items.filter((i) => i.id !== id);
      else found.qty = Math.min(99, qty);
      save();
    },
    remove(id) { items = items.filter((i) => i.id !== id); save(); },
    open: () => open(),
  };
  window.pdsCart = api;

  // ---------- Кнопки «В корзину» на странице ----------
  // <button data-add-to-cart data-id data-name [data-variant] [data-price] [data-image]>
  // Рядом может стоять [role="status"] — туда пишется подтверждение для экранного диктора и глаз.
  document.addEventListener('click', (e) => {
    const btn = e.target.closest('[data-add-to-cart]');
    if (!btn) return;
    const d = btn.dataset;
    const price = d.price ? Number(d.price) : null;
    api.add({ id: d.id, name: d.name, variant: d.variant, price, image: d.image });
    const status = btn.parentElement.querySelector('[role="status"]');
    if (status) status.textContent = `${d.name} — в корзине`;
    if (!btn.dataset.label) btn.dataset.label = btn.textContent;
    btn.textContent = 'Добавлено';
    clearTimeout(btn._t);
    btn._t = setTimeout(() => { btn.textContent = btn.dataset.label; }, 1800);
  });

  // ---------- Счётчик в шапке ----------
  const links = document.querySelectorAll('[data-cart-open]');
  function paintCount(bump) {
    const n = count();
    links.forEach((link) => {
      link.setAttribute('aria-label', `Корзина, ${n} ${plural(n)}`);
      const num = link.querySelector('.cart-link__count');
      if (!num) return;
      num.textContent = n;
      if (bump) { num.classList.remove('is-bumped'); void num.offsetWidth; num.classList.add('is-bumped'); }
    });
  }
  paintCount(false);

  // ---------- Панель ----------
  const panel = document.getElementById('cart-panel');
  if (!panel || typeof panel.showModal !== 'function') {
    document.addEventListener('pds:cart', () => paintCount(true));
    return;
  }
  const root = document.documentElement;
  const list = panel.querySelector('.cart-panel__list');
  const empty = panel.querySelector('.cart-panel__empty');
  const foot = panel.querySelector('.cart-panel__foot');
  const total = panel.querySelector('.cart-panel__total-value');
  const calm = matchMedia('(prefers-reduced-motion: reduce)');
  let opener = null;

  function row(i) {
    const li = document.createElement('li');
    li.className = 'cart-item';
    li.dataset.id = i.id;
    const price = i.price == null ? 'Цена уточняется' : rub.format(i.price * i.qty);
    li.innerHTML = `
      <div class="cart-item__pic"></div>
      <div class="cart-item__body">
        <p class="cart-item__name"></p>
        <p class="cart-item__variant"></p>
        <div class="cart-item__qty" role="group" aria-label="Количество">
          <button type="button" data-step="-1" aria-label="Уменьшить количество">−</button>
          <output aria-live="polite">${i.qty}</output>
          <button type="button" data-step="1" aria-label="Увеличить количество">+</button>
        </div>
      </div>
      <div class="cart-item__side">
        <p class="cart-item__price">${price}</p>
        <button class="cart-item__remove" type="button">Удалить</button>
      </div>`;
    if (i.image) {
      const img = new Image(160, 120);
      img.alt = '';
      img.src = i.image;
      li.querySelector('.cart-item__pic').append(img);
    }
    li.querySelector('.cart-item__name').textContent = i.name;
    li.querySelector('.cart-item__variant').textContent = i.variant;
    return li;
  }

  function render() {
    list.replaceChildren(...items.map(row));
    const has = items.length > 0;
    empty.hidden = has;
    list.hidden = !has;
    foot.hidden = !has;
    const unknown = items.some((i) => i.price == null);
    total.textContent = unknown ? 'Уточняется' : rub.format(items.reduce((s, i) => s + i.price * i.qty, 0));
  }

  list.addEventListener('click', (e) => {
    const li = e.target.closest('.cart-item');
    if (!li) return;
    const id = li.dataset.id;
    const step = e.target.closest('[data-step]');
    if (step) {
      const it = items.find((i) => i.id === id);
      api.setQty(id, it.qty + Number(step.dataset.step));
      // фокус остаётся на той же кнопке после перерисовки
      panel.querySelector(`.cart-item[data-id="${CSS.escape(id)}"] [data-step="${step.dataset.step}"]`)?.focus()
        ?? panel.querySelector('.cart-panel__close').focus();
    } else if (e.target.closest('.cart-item__remove')) {
      api.remove(id);
      (list.querySelector('.cart-item__remove') || panel.querySelector('.cart-panel__close')).focus();
    }
  });

  function open() {
    if (panel.open) return;
    opener = document.activeElement;
    render();
    panel.showModal();
    root.style.overflow = 'hidden';
    links.forEach((l) => l.setAttribute('aria-expanded', 'true'));
    requestAnimationFrame(() => requestAnimationFrame(() => panel.classList.add('is-open')));
  }

  function close(after) {
    if (!panel.open) return;
    panel.classList.remove('is-open');
    const done = () => {
      panel.close();
      root.style.overflow = '';
      links.forEach((l) => l.setAttribute('aria-expanded', 'false'));
      opener?.focus?.();
      after?.();
    };
    calm.matches ? done() : setTimeout(done, 350);
  }

  links.forEach((l) => l.addEventListener('click', (e) => { e.preventDefault(); open(); }));
  panel.querySelector('.cart-panel__close').addEventListener('click', () => close());
  panel.addEventListener('cancel', (e) => { e.preventDefault(); close(); });
  // щелчок по затемнению мимо панели закрывает её
  panel.addEventListener('click', (e) => { if (e.target === panel) close(); });
  // ссылки внутри панели: сначала закрыть, потом перейти
  panel.addEventListener('click', (e) => {
    const a = e.target.closest('a[href]');
    if (!a || e.metaKey || e.ctrlKey || e.shiftKey) return;
    e.preventDefault();
    close(() => { location.href = a.href; });
  });

  document.addEventListener('pds:cart', () => {
    paintCount(true);
    if (panel.open) render();
  });
  // другая вкладка изменила корзину
  addEventListener('storage', (e) => {
    if (e.key !== KEY) return;
    try { items = JSON.parse(e.newValue) || []; } catch (err) { items = []; }
    paintCount(true);
    if (panel.open) render();
  });
})();
