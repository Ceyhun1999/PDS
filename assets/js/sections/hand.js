// Блок «В руке» — бесконечная лента из трёх ракурсов (как loop: true). Анимации от прокрутки страницы нет.
// Лента — родная горизонтальная прокрутка со «щелчком» по кадрам (свайп, тачпад, стрелки клавиатуры).
// Бесконечность: перед кадрами и после них стоят их копии (скрыты от чтения с экрана и от фокуса).
// Когда лента останавливается на копии, она без движения переставляется на такой же настоящий кадр —
// снаружи это незаметно, листать можно сколько угодно в обе стороны.
// Здесь же кнопки «назад/вперёд» рядом с кнопкой корзины и перетаскивание мышью.
// Без JS лента — обычная, с краями; кнопки скрыты.
(() => {
  const section = document.querySelector('.hand');
  const track = section?.querySelector('.hand__track');
  const list = track?.querySelector('.hand__slides');
  const nav = section?.querySelector('.hand__nav');
  if (!track || !list || !nav) return;

  const originals = [...list.querySelectorAll('.hand__slide')];
  const arrows = [...nav.querySelectorAll('.hand__arrow')];
  if (originals.length < 2) return;
  let drag = null; // перетаскивание мышью: пока тянут, лента не переставляется
  const calm = matchMedia('(prefers-reduced-motion: reduce)');
  const behavior = () => (calm.matches ? 'auto' : 'smooth');

  // ---------- копии по краям ----------
  const copy = (s) => {
    const c = s.cloneNode(true);
    c.setAttribute('aria-hidden', 'true');
    c.inert = true;
    c.classList.add('is-copy');
    return c;
  };
  list.prepend(...originals.map(copy));
  list.append(...originals.map(copy));

  const n = originals.length;
  const step = () => originals[1].offsetLeft - originals[0].offsetLeft; // кадр + промежуток
  const loop = () => step() * n; // ширина одного набора кадров
  // позиции «щелчка» — кратные шагу от начала ленты: 0 — первая копия, loop() — первый настоящий кадр

  // переставить ленту на такой же кадр в настоящем наборе, без движения
  function settle() {
    if (drag) return;
    const s = step();
    const w = loop();
    const x = track.scrollLeft;
    let to = x;
    if (x < w - s / 2) to = x + w;
    else if (x >= 2 * w - s / 2) to = x - w;
    if (to !== x) track.scrollTo({ left: to, behavior: 'instant' });
  }

  // остановка ленты: scrollend, а для браузеров без него (и на всякий случай) — пауза после последнего сдвига
  let idle = 0;
  track.addEventListener('scrollend', settle);
  track.addEventListener('scroll', () => { clearTimeout(idle); idle = setTimeout(settle, 160); }, { passive: true });

  // при смене ширины кадры меняют размер: держим тот же кадр
  let index = n;
  track.addEventListener('scroll', () => { if (!drag) index = Math.round(track.scrollLeft / step()); }, { passive: true });
  addEventListener('resize', () => {
    track.scrollTo({ left: index * step(), behavior: 'instant' });
    settle();
  }, { passive: true });

  track.scrollTo({ left: loop(), behavior: 'instant' }); // старт на первом настоящем кадре
  nav.hidden = false;

  // ---------- стрелки: на один кадр, по кругу ----------
  arrows.forEach((a) => a.addEventListener('click', () => {
    settle(); // если лента стоит на копии — сначала на настоящий кадр, чтобы запаса хватило в обе стороны
    track.scrollBy({ left: Number(a.dataset.dir) * step(), behavior: behavior() });
  }));

  // ---------- перетаскивание мышью (на касаниях лента листается сама) ----------
  track.addEventListener('pointerdown', (e) => {
    if (e.pointerType !== 'mouse' || e.button !== 0) return;
    settle();
    drag = { x: e.clientX, left: track.scrollLeft, moved: false, id: e.pointerId };
  });
  track.addEventListener('pointermove', (e) => {
    if (!drag || e.pointerId !== drag.id) return;
    const dx = e.clientX - drag.x;
    if (!drag.moved && Math.abs(dx) < 5) return;
    if (!drag.moved) {
      drag.moved = true;
      track.setPointerCapture(drag.id);
      track.classList.add('is-dragging'); // «щелчок» выключен, пока тянут
    }
    track.scrollLeft = drag.left - dx;
  });
  const drop = (e) => {
    if (!drag || e.pointerId !== drag.id) return;
    const { moved, left } = drag;
    drag = null;
    if (!moved) return;
    track.classList.remove('is-dragging');
    // доводим до ближайшего кадра в сторону движения
    const s = step();
    const dir = Math.sign(track.scrollLeft - left);
    const target = (dir > 0 ? Math.ceil : Math.floor)(track.scrollLeft / s - dir * 0.15) * s;
    track.scrollTo({ left: target, behavior: behavior() });
  };
  track.addEventListener('pointerup', drop);
  track.addEventListener('pointercancel', drop);
  track.addEventListener('dragstart', (e) => e.preventDefault()); // картинка не утаскивается как файл
})();
