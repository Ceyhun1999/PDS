// Статьи на главной: стрелки «назад/вперёд» и перетаскивание мышью для ленты плиток.
// Лента — родная горизонтальная прокрутка со «щелчком» по плиткам: свайп и тачпад работают и без этого файла.
// Стрелки листают на одну плитку и гаснут у краёв. Сама лента не движется — автопрокрутки нет.
(() => {
  const section = document.querySelector('.journal');
  const track = section?.querySelector('.journal__track');
  const nav = section?.querySelector('.journal__nav');
  if (!track || !nav) return;

  const slides = [...track.querySelectorAll('.journal__slide')];
  const [prev, next] = nav.querySelectorAll('.journal__arrow');
  if (slides.length < 2) return;
  const calm = matchMedia('(prefers-reduced-motion: reduce)');
  const behavior = () => (calm.matches ? 'auto' : 'smooth');
  const step = () => slides[1].offsetLeft - slides[0].offsetLeft; // плитка + промежуток

  function paint() {
    const max = track.scrollWidth - track.clientWidth;
    prev.disabled = track.scrollLeft <= 2;
    next.disabled = track.scrollLeft >= max - 2;
    nav.hidden = max <= 2; // все плитки помещаются — стрелки не нужны
  }

  nav.addEventListener('click', (e) => {
    const b = e.target.closest('.journal__arrow');
    if (!b || b.disabled) return;
    track.scrollBy({ left: step() * Number(b.dataset.dir), behavior: behavior() });
  });

  // стрелки клавиатуры, когда фокус на ленте
  track.addEventListener('keydown', (e) => {
    if (e.target !== track || (e.key !== 'ArrowLeft' && e.key !== 'ArrowRight')) return;
    e.preventDefault();
    track.scrollBy({ left: step() * (e.key === 'ArrowRight' ? 1 : -1), behavior: behavior() });
  });

  let raf = 0;
  track.addEventListener('scroll', () => { cancelAnimationFrame(raf); raf = requestAnimationFrame(paint); }, { passive: true });
  addEventListener('resize', paint);

  // ---------- перетаскивание мышью ----------
  // Пока кнопка мыши не сдвинулась на 6px, это обычный щелчок и ссылка «Подробнее» срабатывает.
  let drag = null;
  track.addEventListener('pointerdown', (e) => {
    if (e.pointerType !== 'mouse' || e.button !== 0) return;
    drag = { x: e.clientX, left: track.scrollLeft, moved: false, id: e.pointerId };
  });
  track.addEventListener('pointermove', (e) => {
    if (!drag) return;
    const dx = e.clientX - drag.x;
    if (!drag.moved && Math.abs(dx) < 6) return;
    if (!drag.moved) {
      drag.moved = true;
      track.classList.add('is-dragging');
      track.setPointerCapture(drag.id);
    }
    track.scrollLeft = drag.left - dx;
  });
  const end = () => {
    if (!drag) return;
    const moved = drag.moved;
    drag = null;
    if (!moved) return;
    // вернуть «щелчок» и доехать до ближайшей плитки
    const left = track.scrollLeft;
    track.classList.remove('is-dragging');
    track.scrollLeft = left;
    const s = step();
    track.scrollTo({ left: Math.round(left / s) * s, behavior: behavior() });
  };
  track.addEventListener('pointerup', end);
  track.addEventListener('pointercancel', end);
  track.addEventListener('dragstart', (e) => e.preventDefault());

  nav.hidden = false;
  paint();
})();
