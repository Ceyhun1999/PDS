// Преимущества: карточки-перевёртыши. «+» в правом нижнем углу выдвигает оборот с текстом и ссылкой, «−» убирает.
// Закрытый оборот недоступен с клавиатуры и для экранного диктора (inert); фокус переходит на кнопку, которая видна.
// Без JS кнопок нет, оборот стоит под лицевой стороной (класс is-live ставится только здесь).
(() => {
  const section = document.querySelector('.perks');
  if (!section) return;
  section.classList.add('is-live');

  section.querySelectorAll('.perks__item').forEach((item) => {
    const show = item.querySelector('.perks__toggle--show');
    const hide = item.querySelector('.perks__toggle--hide');
    const back = item.querySelector('.perks__back');
    show.hidden = false;
    hide.hidden = false;
    back.inert = true;

    const set = (open) => {
      item.classList.toggle('is-open', open);
      show.setAttribute('aria-expanded', String(open));
      back.inert = !open;
      show.inert = open; // под открытым оборотом «+» не видно — и в Tab его нет
      (open ? hide : show).focus({ preventScroll: true });
    };
    show.addEventListener('click', () => set(true));
    hide.addEventListener('click', () => set(false));
    item.addEventListener('keydown', (e) => {
      if (e.key === 'Escape' && item.classList.contains('is-open')) set(false);
    });
  });
})();
