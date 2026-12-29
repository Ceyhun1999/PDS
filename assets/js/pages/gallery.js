// Страница «Галерея»: снимок открывается крупно в Fancybox, все снимки листаются одной лентой (data-fancybox="gallery").
// Без Fancybox ссылка просто открывает картинку.
(() => {
  if (!window.Fancybox || !document.querySelector('.gal')) return;
  Fancybox.bind('[data-fancybox="gallery"]', {
    Hash: false,
    l10n: {
      CLOSE: 'Закрыть', NEXT: 'Следующий снимок', PREV: 'Предыдущий снимок',
      MODAL: 'Закрыть можно клавишей Esc', ERROR: 'Не удалось открыть. <br /> Попробуйте позже.',
      IMAGE_ERROR: 'Снимок не загрузился. <br /> Попробуйте позже.', TOGGLE_FULL: 'Увеличить или уменьшить',
      ZOOM_IN: 'Увеличить', ZOOM_OUT: 'Уменьшить', TOGGLE_FULLSCREEN: 'Во весь экран', TOGGLE_THUMBS: 'Миниатюры',
      TOGGLE_AUTOPLAY: 'Показ снимков', DOWNLOAD: 'Скачать', GOTO: 'Снимок %d',
    },
  });
})();
