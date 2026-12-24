// Статьи: «Подробнее» выдвигает полный текст статьи снизу плитки, «Свернуть» или Esc убирает.
// Текст всегда в разметке (его видят поисковики); без JS он стоит под плиткой (класс is-live ставится только здесь).
// Закрытый текст недоступен с клавиатуры (inert); фокус переходит на видимую кнопку.
(() => {
  const section = document.querySelector('.posts');
  if (!section) return;
  section.classList.add('is-live');

  section.querySelectorAll('.post__card').forEach((card) => {
    const more = card.querySelector('.post__more');
    const full = card.querySelector('.post__full');
    const close = card.querySelector('.post__close');
    if (!more || !full || !close) return;
    full.inert = true;

    const set = (open) => {
      card.classList.toggle('is-open', open);
      more.setAttribute('aria-expanded', String(open));
      full.inert = !open;
      more.inert = open; // под открытым текстом кнопку не видно
      (open ? close : more).focus({ preventScroll: true });
      if (open) full.scrollTop = 0;
    };
    more.addEventListener('click', () => set(true));
    close.addEventListener('click', () => set(false));
    card.addEventListener('keydown', (e) => {
      if (e.key === 'Escape' && card.classList.contains('is-open')) set(false);
    });
  });
})();
