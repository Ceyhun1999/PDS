// Вопросы: плавное раскрытие ответов без анимации высоты (только transform и opacity, приём FLIP).
// Перед переключением запоминаем, где стоят вопросы ниже, переключаем <details>, и они плавно доезжают
// со старого места на новое. Пока едут, закрывают собой появляющийся ответ (у строк фон страницы),
// а сам ответ проявляется. Открыт один вопрос за раз (name="faq" у <details>).
// «Меньше движения» и без JS — обычное мгновенное раскрытие.
(() => {
  const root = document.querySelector('.faq__groups');
  if (!root || typeof Element.prototype.animate !== 'function') return;
  const calm = matchMedia('(prefers-reduced-motion: reduce)');
  const ease = 'cubic-bezier(.2, .7, .2, 1)';
  const DURATION = 380;
  const movers = () => [...root.querySelectorAll('.faq__group-title, .faq__item'), document.querySelector('.site-footer')].filter(Boolean);

  root.addEventListener('click', (e) => {
    const summary = e.target.closest('.faq__q');
    if (!summary || calm.matches) return;
    const item = summary.parentElement;
    e.preventDefault();

    const els = movers();
    // где элементы видны сейчас (с учётом ещё идущей анимации), затем снимаем её
    const before = els.map((el) => el.getBoundingClientRect().top);
    els.forEach((el) => el.getAnimations().forEach((a) => a.cancel()));

    item.open = !item.open; // соседний открытый вопрос браузер закроет сам

    els.forEach((el, i) => {
      const dy = before[i] - el.getBoundingClientRect().top;
      if (Math.abs(dy) < 1) return;
      el.animate([{ transform: `translateY(${dy}px)` }, { transform: 'none' }], { duration: DURATION, easing: ease });
    });

    if (item.open) {
      item.querySelector('.faq__a')?.animate(
        [{ opacity: 0, transform: 'translateY(-10px)' }, { opacity: 1, transform: 'none' }],
        { duration: DURATION, easing: ease },
      );
    }
  });
})();
