// Шапка: переключатель темы, чёрная подложка со второго блока, меню на весь экран для телефона и планшета.
// Без JS шапка видна всегда, пункты на десктопе работают; кнопки темы и меню просто ничего не делают.
(() => {
  const root = document.documentElement;
  const header = document.querySelector('[data-header]');
  if (!header) return;

  // ---------- Тема ----------
  // Основная тема светлая; тёмная включается переключателем и сохраняется.
  const meta = document.querySelector('meta[name="theme-color"]');
  const COLORS = { light: '#E9EBEA', dark: '#17191A' };
  const toggles = document.querySelectorAll('[data-theme-toggle]');
  const current = () => (root.dataset.theme === 'dark' ? 'dark' : 'light');

  function paint() {
    const dark = current() === 'dark';
    toggles.forEach((b) => b.setAttribute('aria-pressed', String(dark)));
    if (meta) meta.content = COLORS[current()]; // цвет адресной строки на телефоне
  }

  toggles.forEach((b) => b.addEventListener('click', () => {
    const next = current() === 'dark' ? 'light' : 'dark';
    if (next === 'dark') root.dataset.theme = 'dark'; else delete root.dataset.theme;
    try { localStorage.setItem('pds-theme', next); } catch (e) {}
    paint();
  }));
  paint();

  // ---------- Прокрутка ----------
  // Шапка закреплена всегда (магазин: корзина и каталог под рукой). Над первым экраном она прозрачная;
  // чёрная подложка выезжает, когда до шапки доходит блок с data-header-solid (на главной — второй блок).
  // Пока первый экран (блок перед меткой) уезжает вверх, прозрачная шапка спрятана: иначе его подписи
  // проходят под логотипом и пунктами. Сборка на первом экране закреплена — до её конца низ блока
  // стоит у нижнего края окна, так что шапка прячется только после сборки.
  // На страницах без такой метки подложка появляется сразу после начала прокрутки.
  const menu = document.getElementById('site-menu');
  const mark = document.querySelector('[data-header-solid]');
  const before = mark?.previousElementSibling; // на главной — первый экран (или обёртка его закрепления)
  let queued = false;

  function onScroll() {
    queued = false;
    const h = header.offsetHeight; // все чтения раскладки до записи классов
    const solid = mark ? mark.getBoundingClientRect().top <= h : scrollY > 8;
    const leaving = !solid && before && scrollY > 8
      && before.getBoundingClientRect().bottom < innerHeight - 1;
    // с клавиатуры шапка не прячется, пока фокус в ней; при открытом меню — тоже
    const keep = menu?.open || Boolean(header.querySelector(':focus-visible'));
    header.classList.toggle('is-scrolled', solid);
    header.classList.toggle('is-hidden', Boolean(leaving) && !keep);
  }
  addEventListener('resize', onScroll, { passive: true });
  addEventListener('scroll', () => {
    if (!queued) { queued = true; requestAnimationFrame(onScroll); }
  }, { passive: true });
  header.addEventListener('focusin', () => {
    if (header.querySelector(':focus-visible')) header.classList.remove('is-hidden');
  });
  onScroll();

  // ---------- Меню ----------
  const opener = header.querySelector('[aria-controls="site-menu"]');
  if (!menu || !opener || typeof menu.showModal !== 'function') return;
  const calm = matchMedia('(prefers-reduced-motion: reduce)');

  function open() {
    menu.showModal();
    root.style.overflow = 'hidden';
    opener.setAttribute('aria-expanded', 'true');
    requestAnimationFrame(() => requestAnimationFrame(() => menu.classList.add('is-open')));
  }

  function close(after) {
    if (!menu.open) return;
    menu.classList.remove('is-open');
    const done = () => {
      menu.close();
      root.style.overflow = '';
      opener.setAttribute('aria-expanded', 'false');
      after?.();
    };
    calm.matches ? done() : setTimeout(done, 300);
  }

  opener.addEventListener('click', open);
  menu.querySelector('[data-menu-close]')?.addEventListener('click', () => close());
  // Esc: своё закрытие, чтобы прошла анимация и вернулась прокрутка
  menu.addEventListener('cancel', (e) => { e.preventDefault(); close(); });
  // пункт меню: сначала закрыть, потом перейти (якорь обработает smooth-scroll.js)
  menu.addEventListener('click', (e) => {
    const link = e.target.closest('a[href]');
    if (!link || e.metaKey || e.ctrlKey || e.shiftKey) return;
    e.preventDefault();
    close(() => {
      const url = new URL(link.href, location.href);
      if (url.pathname === location.pathname && url.hash) {
        // тот же адрес: переход через общий обработчик якорей
        const same = document.createElement('a');
        same.href = url.hash;
        same.hidden = true;
        document.body.append(same);
        same.click();
        same.remove();
      } else {
        location.href = link.href;
      }
    });
  });
  // меню нужно только до 1024px: при повороте планшета закрыть
  matchMedia('(min-width: 1024px)').addEventListener('change', (e) => { if (e.matches) close(); });
})();
