// Подвал: заявка по телефону. Сервера для заявок пока нет (будет на OpenCart), поэтому номер никуда не отправляется:
// форма проверяет его и честно сообщает, что приём заявок ещё не подключён. Когда появится обработчик —
// задать форме action/method и убрать перехват отправки.
(() => {
  const form = document.querySelector('.site-footer__form');
  if (!form) return;
  const input = form.querySelector('input[type="tel"]');
  const status = form.querySelector('[role="status"]');

  // российский номер: 10 цифр без кода страны или 11, начиная с 7 или 8 (+7, 8 …)
  const valid = (v) => {
    const d = v.replace(/\D/g, '');
    return d.length === 10 || (d.length === 11 && /^[78]/.test(d));
  };

  form.addEventListener('submit', (e) => {
    e.preventDefault();
    const value = input.value.trim();
    // номер проверяет библиотека выбора страны (phone.js); пока она не загрузилась — российский формат
    const byCountry = window.pdsPhone?.valid(input);
    const ok = byCountry ?? valid(value);
    input.setAttribute('aria-invalid', String(!ok));
    if (!ok) {
      status.textContent = value === '' ? 'Введите номер телефона.' : 'Проверьте номер для выбранной страны.';
      input.focus();
      return;
    }
    status.textContent = 'Приём заявок пока не подключён, номер не сохранён.';
  });
  input.addEventListener('input', () => {
    if (input.getAttribute('aria-invalid') === 'true') { input.removeAttribute('aria-invalid'); status.textContent = ''; }
  });
})();
