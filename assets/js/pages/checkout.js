// Оформление заказа: проверка полей. Сервера для заказов пока нет (будет OpenCart), поэтому заказ никуда не отправляется:
// после проверки форма честно сообщает, что приём заказов ещё не подключён, и корзина остаётся как была.
// Ошибка показывается под полем после попытки отправки и снимается, как только поле исправлено.
(() => {
  const form = document.querySelector('.checkout');
  if (!form) return;
  const status = form.querySelector('.checkout__status');

  // российский номер, пока библиотека выбора страны не загрузилась: 10 цифр или 11 с 7/8 в начале
  const ruPhone = (v) => { const d = v.replace(/\D/g, ''); return d.length === 10 || (d.length === 11 && /^[78]/.test(d)); };

  const rules = {
    name: (el) => (el.value.trim().length < 2 ? 'Укажите имя и фамилию получателя.' : ''),
    phone: (el) => {
      if (!el.value.trim()) return 'Введите номер телефона.';
      const ok = window.pdsPhone?.valid(el) ?? ruPhone(el.value);
      return ok ? '' : 'Проверьте номер для выбранной страны.';
    },
    email: (el) => (el.value.trim() && !el.validity.valid ? 'Проверьте адрес почты, например name@mail.ru.' : ''),
    city: (el) => (!el.value.trim() ? 'Укажите город.' : ''),
    point: (el) => (!el.value.trim() ? 'Укажите адрес пункта выдачи СДЭК.' : ''),
    adult: (el) => (!el.checked ? 'Заказ доступен лицам не моложе 18 лет.' : ''),
  };

  const errorOf = (el) => document.getElementById(el.getAttribute('aria-describedby'));
  function check(el) {
    const msg = rules[el.name](el);
    el.setAttribute('aria-invalid', String(Boolean(msg)));
    errorOf(el).textContent = msg;
    return !msg;
  }

  const fields = Object.keys(rules).map((n) => form.elements[n]);
  form.addEventListener('submit', (e) => {
    e.preventDefault();
    status.textContent = '';
    const bad = fields.filter((el) => !check(el));
    if (bad.length) { bad[0].focus(); return; }
    status.textContent = 'Приём заказов пока не подключён, заказ не отправлен. Корзина сохранена.';
  });
  fields.forEach((el) => {
    el.addEventListener(el.type === 'checkbox' ? 'change' : 'input', () => {
      if (el.getAttribute('aria-invalid') === 'true') check(el);
    });
  });
})();
