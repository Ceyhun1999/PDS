// Уведомление о cookie внизу слева: один раз, пока посетитель не нажмёт «Понятно».
// Сейчас сайт не ставит cookie-файлы и не подключает аналитику: в браузере хранятся только корзина, тема
// и отметка о кнопке связи (см. cookies.html). Поэтому выбор «принять/отказаться» не нужен — уведомление сообщает и даёт ссылку.
// Если появится аналитика или реклама (Яндекс Метрика и т. п.): добавить кнопку «Отказаться», запускать счётчик
// только после «Принять» (событие 'pds:consent' на document, значение в localStorage 'pds-cookie-notice' = 'all')
// и обновить cookies.html.
(() => {
  const KEY = 'pds-cookie-notice';
  try { if (localStorage.getItem(KEY)) return; } catch (e) { return; } // хранилище недоступно — уведомление не нужно

  const note = document.createElement('section');
  note.className = 'cookie-note';
  note.setAttribute('aria-label', 'Уведомление о cookie');
  note.innerHTML = `
    <p class="cookie-note__text">Сайт хранит в браузере корзину и выбранную тему. Cookie-файлы и аналитику не используем.
      <a href="cookies.html">Политика cookie</a></p>
    <button class="cookie-note__ok" type="button">Понятно</button>`;

  const close = () => {
    try { localStorage.setItem(KEY, 'necessary'); } catch (e) {}
    document.dispatchEvent(new CustomEvent('pds:consent', { detail: { level: 'necessary' } }));
    note.classList.remove('is-shown');
    const gone = () => note.remove();
    if (matchMedia('(prefers-reduced-motion: reduce)').matches) gone();
    else note.addEventListener('transitionend', gone, { once: true });
  };
  note.querySelector('.cookie-note__ok').addEventListener('click', close);

  document.body.append(note);
  // показ — на следующем кадре, чтобы сработал переход
  requestAnimationFrame(() => requestAnimationFrame(() => note.classList.add('is-shown')));
})();
