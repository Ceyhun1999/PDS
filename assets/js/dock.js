// Кнопка связи в правом нижнем углу: раскрывает каналы (почта, телефон, MAX).
// Закрывается по Esc, щелчку мимо, уходу фокуса и после выбора канала.
// Вокруг кнопки расходится сигнал, пока её ни разу не открыли.
// Появляется после первого полуэкрана прокрутки, чтобы не спорить с началом сцены сборки; у подвала уходит.
(() => {
  const dock = document.querySelector('.dock');
  if (!dock) return;
  const button = dock.querySelector('.dock__button');
  const list = dock.querySelector('.dock__list');
  const label = dock.querySelector('.dock__label');

  // сигнал вокруг кнопки затихает после первого открытия и не возвращается до конца визита
  const QUIET = 'pds-dock-quiet';
  try { if (sessionStorage.getItem(QUIET)) dock.classList.add('is-quiet'); } catch (e) {}

  const set = (open) => {
    if (open && !dock.classList.contains('is-quiet')) {
      dock.classList.add('is-quiet');
      try { sessionStorage.setItem(QUIET, '1'); } catch (e) {}
    }
    dock.classList.toggle('is-open', open);
    button.setAttribute('aria-expanded', String(open));
    label.textContent = open ? 'Закрыть' : 'Связаться';
  };
  button.addEventListener('click', () => set(!dock.classList.contains('is-open')));
  list.addEventListener('click', (e) => { if (e.target.closest('a')) set(false); });
  document.addEventListener('click', (e) => { if (!dock.contains(e.target)) set(false); });
  document.addEventListener('keydown', (e) => {
    if (e.key !== 'Escape' || !dock.classList.contains('is-open')) return;
    set(false);
    button.focus();
  });
  dock.addEventListener('focusout', (e) => { if (e.relatedTarget && !dock.contains(e.relatedTarget)) set(false); });

  // появление: после полуэкрана прокрутки кнопка выезжает снизу;
  // у подвала уходит — там те же каналы крупно, и кнопка не ложится на них
  const footer = document.querySelector('.site-footer');
  let queued = false;
  const check = () => {
    queued = false;
    const nearFooter = footer ? footer.getBoundingClientRect().top < innerHeight * 0.75 : false;
    const away = scrollY < innerHeight * 0.5 || nearFooter;
    if (away) set(false);
    dock.classList.toggle('is-away', away);
  };
  addEventListener('scroll', () => { if (!queued) { queued = true; requestAnimationFrame(check); } }, { passive: true });
  check();
})();
