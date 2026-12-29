// Корзина: хранение в localStorage, счётчик в шапке, вывод позиций на страницах «Корзина» и «Оформление заказа».
// На этапе вёрстки корзина живёт в браузере; при переносе в OpenCart window.pdsCart заменится запросами к его корзине
// (страницы: checkout/cart и checkout/checkout).
//
// window.pdsCart
//   items()                — список позиций [{ id, name, variant, qty, price, image, url }]
//   add(item, qty = 1)     — добавить (одинаковый id складывается)
//   setQty(id, qty)        — изменить количество (0 удаляет)
//   remove(id)             — удалить позицию
//   clear()                — очистить корзину
//   count()                — сколько штук всего
//   total()                — сумма в рублях или null, если у какой-то позиции цены ещё нет
//   format(rub)            — «1 990 ₽»
// Событие 'pds:cart' на document — после любого изменения (и после изменения в другой вкладке).
// price: число в рублях или null, пока цена не утверждена.
// url: страница товара; без него — product.html (аксессуары — product.html#accessories), см. urlOf().
//
// Разметка, которую cart.js наполняет сам:
//   [data-cart-link]   — ссылка на корзину в шапке, внутри .cart-link__count
//   [data-cart]        — страница корзины: [data-cart-list] (ul), [data-cart-empty], [data-cart-full], [data-cart-total], [data-cart-count]
//   [data-cart-summary] — состав заказа на оформлении (только чтение): [data-cart-list], [data-cart-total], [data-cart-empty], [data-cart-full]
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
  const read = (raw) => { try { return JSON.parse(raw) || []; } catch (e) { return []; } };
  let items = read(localStorage.getItem(KEY));
  const emit = () => document.dispatchEvent(new CustomEvent('pds:cart', { detail: { items: items.slice() } }));
  const save = () => {
    try { localStorage.setItem(KEY, JSON.stringify(items)); } catch (e) {}
    emit();
  };
  const count = () => items.reduce((s, i) => s + i.qty, 0);
  const total = () => (items.some((i) => i.price == null) ? null : items.reduce((s, i) => s + i.price * i.qty, 0));

  const api = {
    items: () => items.map((i) => ({ ...i })),
    add(item, qty = 1) {
      const found = items.find((i) => i.id === item.id);
      if (found) found.qty = Math.min(99, found.qty + qty);
      else items.push({ id: item.id, name: item.name, variant: item.variant || '', qty: Math.min(99, qty), price: item.price ?? null, image: item.image || '', url: item.url || '' });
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
    clear() { items = []; save(); },
    count,
    total,
    format: (v) => rub.format(v),
  };
  window.pdsCart = api;

  // ---------- Кнопки «В корзину» на странице ----------
  // <button data-add-to-cart data-id data-name [data-variant] [data-price] [data-image] [data-url]>
  // Рядом может стоять [role="status"] — туда пишется подтверждение для экранного диктора и глаз.
  document.addEventListener('click', (e) => {
    const btn = e.target.closest('[data-add-to-cart]');
    if (!btn) return;
    const d = btn.dataset;
    const price = d.price ? Number(d.price) : null;
    api.add({ id: d.id, name: d.name, variant: d.variant, price, image: d.image, url: d.url });
    const status = btn.parentElement.querySelector('[role="status"]');
    if (status) status.textContent = `${d.name} — в корзине`;
    if (!btn.dataset.label) btn.dataset.label = btn.textContent;
    btn.textContent = 'Добавлено';
    clearTimeout(btn._t);
    btn._t = setTimeout(() => { btn.textContent = btn.dataset.label; }, 1800);
  });

  // ---------- Счётчик в шапке ----------
  const links = document.querySelectorAll('[data-cart-link]');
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

  // ---------- Позиции на странице ----------
  // страница товара: сохранённая ссылка, иначе по виду позиции (у позиций, добавленных раньше, ссылки нет)
  const urlOf = (i) => i.url || (i.id.startsWith('acc-') ? 'product.html#accessories' : 'product.html');
  const priceText = (i) => (i.price == null ? 'Цена уточняется' : rub.format(i.price * i.qty));

  // editable: страница корзины (количество и «Удалить»); иначе — состав заказа на оформлении
  function row(i, editable) {
    const li = document.createElement('li');
    li.className = 'cart-item';
    li.dataset.id = i.id;
    li.innerHTML = editable ? `
      <a class="cart-item__pic" tabindex="-1" aria-hidden="true"></a>
      <div class="cart-item__body">
        <p class="cart-item__name"><a class="cart-item__link"></a></p>
        <p class="cart-item__variant"></p>
        <div class="cart-item__qty" role="group">
          <button type="button" data-step="-1">−</button>
          <output aria-live="polite">${i.qty}</output>
          <button type="button" data-step="1">+</button>
        </div>
      </div>
      <div class="cart-item__side">
        <p class="cart-item__price">${priceText(i)}</p>
        <button class="cart-item__remove" type="button">Удалить</button>
      </div>` : `
      <a class="cart-item__pic" tabindex="-1" aria-hidden="true"></a>
      <div class="cart-item__body">
        <p class="cart-item__name"><a class="cart-item__link"></a></p>
        <p class="cart-item__variant"></p>
        <p class="cart-item__count">${i.qty} шт.</p>
      </div>
      <p class="cart-item__price">${priceText(i)}</p>`;
    if (i.image) {
      const img = new Image(160, 120);
      img.alt = '';
      img.src = i.image;
      li.querySelector('.cart-item__pic').append(img);
    }
    const link = li.querySelector('.cart-item__link');
    link.href = urlOf(i);
    link.textContent = i.name;
    li.querySelector('.cart-item__pic').href = urlOf(i);
    li.querySelector('.cart-item__variant').textContent = i.variant;
    if (editable) {
      const label = i.variant ? `${i.name}, ${i.variant}` : i.name;
      li.querySelector('.cart-item__qty').setAttribute('aria-label', `Количество: ${label}`);
      li.querySelector('[data-step="-1"]').setAttribute('aria-label', i.qty === 1 ? `Убрать из корзины: ${label}` : `Уменьшить количество: ${label}`);
      li.querySelector('[data-step="1"]').setAttribute('aria-label', `Увеличить количество: ${label}`);
      li.querySelector('.cart-item__remove').setAttribute('aria-label', `Удалить из корзины: ${label}`);
    }
    return li;
  }

  const views = [...document.querySelectorAll('[data-cart], [data-cart-summary]')];
  function render() {
    views.forEach((view) => {
      const editable = view.hasAttribute('data-cart');
      const has = items.length > 0;
      view.querySelector('[data-cart-list]')?.replaceChildren(...items.map((i) => row(i, editable)));
      view.querySelectorAll('[data-cart-empty]').forEach((el) => { el.hidden = has; });
      view.querySelectorAll('[data-cart-full]').forEach((el) => { el.hidden = !has; });
      const sum = total();
      view.querySelectorAll('[data-cart-total]').forEach((el) => { el.textContent = sum == null ? 'Уточняется' : rub.format(sum); });
      const n = count();
      view.querySelectorAll('[data-cart-count]').forEach((el) => { el.textContent = `${n} ${plural(n)}`; });
    });
  }

  const cartView = document.querySelector('[data-cart]');
  cartView?.addEventListener('click', (e) => {
    const li = e.target.closest('.cart-item');
    if (!li) return;
    const id = li.dataset.id;
    const step = e.target.closest('[data-step]');
    const list = cartView.querySelector('[data-cart-list]');
    if (step) {
      const it = items.find((i) => i.id === id);
      api.setQty(id, it.qty + Number(step.dataset.step));
      // фокус остаётся на той же кнопке после перерисовки; позиция ушла — на следующую или на заголовок
      (cartView.querySelector(`.cart-item[data-id="${CSS.escape(id)}"] [data-step="${step.dataset.step}"]`)
        ?? list.querySelector('.cart-item__remove') ?? cartView.querySelector('[data-cart-focus]'))?.focus();
    } else if (e.target.closest('.cart-item__remove')) {
      api.remove(id);
      (list.querySelector('.cart-item__remove') ?? cartView.querySelector('[data-cart-focus]'))?.focus();
    }
  });

  render();
  document.addEventListener('pds:cart', () => { paintCount(true); render(); });
  // другая вкладка изменила корзину
  addEventListener('storage', (e) => {
    if (e.key !== KEY) return;
    items = read(e.newValue);
    emit();
  });
})();
