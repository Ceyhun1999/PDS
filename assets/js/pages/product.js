// Страница товара: лента снимков (свайп, стрелки, миниатюры) и Fancybox по нажатию — листаются параллельно, выбор цвета, количество, «В корзину» с выбранным цветом.
// Цвет записывается в позицию корзины как variant; у каждого цвета своя позиция (id + цвет).
// Когда придут снимки других цветов: у миниатюр (и их кадров в ленте, по тому же порядку) добавить data-color="<название>" — тогда при выборе цвета
// показываются только его снимки. Пока у всех снимков цвет один (оливковый), фильтр ничего не прячет.
(() => {
  const root = document.querySelector('.product');
  if (!root) return;
  const reduce = matchMedia('(prefers-reduced-motion: reduce)');

  // ---------- Снимки: лента + миниатюры + Fancybox, один общий номер кадра ----------
  const track = root.querySelector('.pgal__track');
  const slides = [...track.children];
  const thumbs = [...root.querySelectorAll('.pgal__thumb')];
  const prev = root.querySelector('.pgal__arrow--prev');
  const next = root.querySelector('.pgal__arrow--next');
  const empty = root.querySelector('.pgal__empty');
  const visible = () => slides.filter((s) => !s.hidden);
  let current = 0; // номер среди видимых кадров

  function mark(i) {
    current = i;
    const v = visible();
    thumbs.forEach((t) => t.removeAttribute('aria-current'));
    const slide = v[i];
    if (slide) thumbs[slides.indexOf(slide)].setAttribute('aria-current', 'true');
    prev.disabled = i <= 0;
    next.disabled = i >= v.length - 1;
    // миниатюру выбранного кадра держим в поле зрения ряда
    const t = slide && thumbs[slides.indexOf(slide)];
    if (t) {
      const row = t.closest('.pgal__thumbs');
      const l = t.offsetLeft - row.offsetLeft, r = l + t.offsetWidth;
      if (l < row.scrollLeft || r > row.scrollLeft + row.clientWidth) row.scrollTo({ left: l - 4, behavior: reduce.matches ? 'auto' : 'smooth' });
    }
  }
  function go(i, instant) {
    const v = visible();
    i = Math.max(0, Math.min(v.length - 1, i));
    if (!v[i]) return;
    track.scrollTo({ left: v[i].offsetLeft - track.offsetLeft, behavior: instant || reduce.matches ? 'auto' : 'smooth' });
    mark(i);
  }

  // после листания пальцем или колесом — номер кадра по положению ленты
  let raf = 0;
  track.addEventListener('scroll', () => {
    cancelAnimationFrame(raf);
    raf = requestAnimationFrame(() => {
      const i = Math.round(track.scrollLeft / track.clientWidth);
      if (i !== current) mark(i);
    });
  }, { passive: true });

  prev.addEventListener('click', () => go(current - 1));
  next.addEventListener('click', () => go(current + 1));
  thumbs.forEach((t, n) => t.addEventListener('click', () => go(visible().indexOf(slides[n]))));
  track.addEventListener('keydown', (e) => {
    if (e.key !== 'ArrowLeft' && e.key !== 'ArrowRight') return;
    e.preventDefault();
    go(current + (e.key === 'ArrowRight' ? 1 : -1));
    visible()[current]?.querySelector('a').focus({ preventScroll: true });
  });
  root.querySelector('.pgal__thumbs').addEventListener('keydown', (e) => {
    if (e.key !== 'ArrowLeft' && e.key !== 'ArrowRight') return;
    const own = thumbs.filter((t) => !t.closest('li').hidden);
    const i = own.indexOf(document.activeElement);
    if (i < 0) return;
    e.preventDefault();
    const t = own[(i + (e.key === 'ArrowRight' ? 1 : -1) + own.length) % own.length];
    t.focus();
    t.click();
  });
  window.addEventListener('resize', () => go(current, true));
  mark(0);

  // Fancybox: открывается с нажатого кадра; при листании внутри лента под ним едет следом,
  // поэтому при закрытии снимок «возвращается» ровно в тот кадр, который сейчас открыт.
  if (window.Fancybox) {
    Fancybox.bind(track, '[data-fancybox="product"]', {
      Hash: false,
      Carousel: { Thumbs: false },
      l10n: {
        CLOSE: 'Закрыть', NEXT: 'Следующий снимок', PREV: 'Предыдущий снимок',
        MODAL: 'Закрыть можно клавишей Esc', ERROR: 'Не удалось открыть. <br /> Попробуйте позже.',
        IMAGE_ERROR: 'Снимок не загрузился. <br /> Попробуйте позже.', TOGGLE_FULL: 'Увеличить или уменьшить',
        ZOOM_IN: 'Увеличить', ZOOM_OUT: 'Уменьшить', TOGGLE_FULLSCREEN: 'Во весь экран', TOGGLE_THUMBS: 'Миниатюры',
        TOGGLE_AUTOPLAY: 'Показ снимков', DOWNLOAD: 'Скачать', GOTO: 'Снимок %d',
      },
      on: {
        'Carousel.change': (fb, carousel) => go(carousel.getPageIndex(), true),
      },
    });
  }

  // ---------- Цвет ----------
  const colorName = root.querySelector('.pcolor__name');
  const color = () => root.querySelector('input[name="color"]:checked')?.value || '';
  root.querySelectorAll('input[name="color"]').forEach((r) => r.addEventListener('change', () => {
    const c = color();
    colorName.textContent = c;
    slides.forEach((sl, n) => {
      const col = thumbs[n].dataset.color;
      const hide = Boolean(col) && col !== c;
      sl.hidden = hide;
      thumbs[n].closest('li').hidden = hide;
    });
    empty.hidden = visible().length > 0;
    go(0, true);
  }));

  // ---------- Количество ----------
  const out = root.querySelector('.qty__value');
  const minus = root.querySelector('.qty [data-step="-1"]');
  let qty = 1;
  const paint = () => { out.textContent = qty; minus.disabled = qty <= 1; };
  root.querySelector('.qty').addEventListener('click', (e) => {
    const b = e.target.closest('[data-step]');
    if (!b) return;
    qty = Math.min(99, Math.max(1, qty + Number(b.dataset.step)));
    paint();
  });
  paint();

  // ---------- В корзину ----------
  const add = root.querySelector('.pbuy__add');
  const status = root.querySelector('.pbuy__status');
  add.addEventListener('click', () => {
    if (!window.pdsCart) return;
    const c = color();
    const d = add.dataset;
    window.pdsCart.add({ id: `${d.id}-${c.toLowerCase()}`, name: d.name, variant: c, price: null, image: d.image, url: 'product.html' }, qty);
    status.textContent = `${d.name}, ${c.toLowerCase()}, ${qty} шт. — в корзине`;
    if (!add.dataset.label) add.dataset.label = add.textContent;
    add.textContent = 'Добавлено';
    clearTimeout(add._t);
    add._t = setTimeout(() => { add.textContent = add.dataset.label; }, 1800);
    qty = 1; paint();
  });
})();
