// Поля телефона на всём сайте: выбор страны с флагом и кодом (intl-tel-input, CDN), формат номера по стране,
// проверка номера. Подключается к любому <input type="tel" data-phone> — новые формы получают это сами.
// По умолчанию Россия, следом Беларусь и Казахстан; названия стран — на русском (из браузера).
// Модуль проверки номеров тяжёлый (~260 КБ), поэтому библиотека включается, только когда поле подходит к экрану.
// Без CDN поле остаётся обычным полем телефона; проверку тогда делает форма сама (pdsPhone.valid → null).
(() => {
  const VERSION = '29.5.13';
  const fields = [...document.querySelectorAll('input[type="tel"][data-phone]')];
  const instances = new Map();

  window.pdsPhone = {
    // true / false — номер корректен для выбранной страны; null — библиотека ещё не готова
    valid(input) {
      const iti = instances.get(input);
      if (!iti || !window.intlTelInput?.utils) return null;
      return iti.isValidNumber();
    },
    // полный номер в международном формате (+79001234567) или '' — для отправки на сервер
    number(input) {
      const iti = instances.get(input);
      return iti && window.intlTelInput?.utils ? iti.getNumber() : '';
    },
  };

  if (!fields.length || typeof window.intlTelInput !== 'function') return;

  const ru = {
    selectedCountryAriaLabel: 'Изменить страну для номера телефона, выбрана ${countryName} (${dialCode})',
    noCountrySelected: 'Выберите страну для номера телефона',
    countryListAriaLabel: 'Список стран',
    searchPlaceholder: 'Поиск страны',
    clearSearchAriaLabel: 'Очистить поиск',
    closeCountrySelectorAriaLabel: 'Закрыть',
    searchEmptyState: 'Ничего не найдено',
    searchSummaryAria(count) {
      if (count === 0) return 'Ничего не найдено';
      const m10 = count % 10, m100 = count % 100;
      if (m10 === 1 && m100 !== 11) return `Найдена ${count} страна`;
      if (m10 >= 2 && m10 <= 4 && !(m100 >= 12 && m100 <= 14)) return `Найдено ${count} страны`;
      return `Найдено ${count} стран`;
    },
  };

  function setup(input) {
    if (instances.has(input)) return;
    input.removeAttribute('placeholder'); // подсказкой станет пример номера выбранной страны
    const iti = window.intlTelInput(input, {
      initialCountry: 'ru',
      countryOrder: ['ru', 'by', 'kz'],
      countryNameLocale: 'ru',
      uiTranslations: ru,
      separateDialCode: true,
      strictMode: true,
      // полный номер и код страны уходят на сервер скрытыми полями
      hiddenInputs: (name) => ({ phone: `${name}_full`, country: `${name}_country` }),
      loadUtils: () => import(`https://cdn.jsdelivr.net/npm/intl-tel-input@${VERSION}/dist/js/utils.js`),
    });
    instances.set(input, iti);
    // плавная прокрутка (Lenis) забирает колесо мыши себе — список стран прокручивается сам
    input.addEventListener('open:countryselector', () => {
      document.querySelectorAll('.iti__country-list').forEach((list) => list.setAttribute('data-lenis-prevent', ''));
    });
  }

  if (!('IntersectionObserver' in window)) { fields.forEach(setup); return; }
  const io = new IntersectionObserver((entries) => {
    entries.forEach((e) => {
      if (!e.isIntersecting) return;
      io.unobserve(e.target);
      setup(e.target);
    });
  }, { rootMargin: '600px 0px' });
  fields.forEach((f) => {
    io.observe(f);
    f.addEventListener('focus', () => setup(f), { once: true }); // переход с клавиатуры раньше, чем доехали
  });
})();
