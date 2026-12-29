// Страница «Документы»: скан в рамке открывается крупно в Fancybox.
// Сертификаты и экспертизы листаются каждые в своём разделе (data-fancybox="certificates" / "expertise").
// Без Fancybox ссылка просто открывает картинку.
(() => {
  if (!window.Fancybox || !document.querySelector('.docs')) return;
  Fancybox.bind('[data-fancybox="certificates"], [data-fancybox="expertise"]', {
    Hash: false,
    Carousel: { Thumbs: false },
    l10n: {
      CLOSE: 'Закрыть', NEXT: 'Следующий документ', PREV: 'Предыдущий документ',
      MODAL: 'Закрыть можно клавишей Esc', ERROR: 'Не удалось открыть. <br /> Попробуйте позже.',
      IMAGE_ERROR: 'Скан не загрузился. <br /> Попробуйте позже.', TOGGLE_FULL: 'Увеличить или уменьшить',
      ZOOM_IN: 'Увеличить', ZOOM_OUT: 'Уменьшить', TOGGLE_FULLSCREEN: 'Во весь экран', TOGGLE_THUMBS: 'Миниатюры',
      TOGGLE_AUTOPLAY: 'Показ документов', DOWNLOAD: 'Скачать', GOTO: 'Документ %d',
    },
  });
})();
