// Первый экран: целое изделие и выноски при прокрутке.
// Изделие собрано из шести слоёв одного снимка (рамка, накладка рукояти, кожух, предохранитель, кнопка сброса обоймы,
// обойма) и стоит целым: разлёт частей убран по просьбе заказчика (2026-12-29).
// Блок закрепляется: по изделию проходит свет, затем оно приближается и уходит влево,
// от шести точек на корпусе по очереди тянутся линии к подписям справа (как на чертеже), затем цвета корпуса.
// В конце подписи уходят, изделие возвращается в центр, название выходит на полную яркость.
// На телефоне и планшете подписи едут лентой внизу, линий нет. Прокрутка назад проходит всё в обратном порядке.
// Без GSAP, на низких экранах и при «Меньше движения» всё сразу на месте. Движутся только transform и opacity.
(() => {
  const root = document.documentElement;
  const hero = document.querySelector('.hero--build');
  if (!hero) return;
  const releaseGuard = () => root.classList.remove('js-motion'); // снимает CSS-скрытие первого показа
  if (!window.gsap || !window.ScrollTrigger) { releaseGuard(); return; }
  gsap.registerPlugin(ScrollTrigger);

  const $ = (s) => hero.querySelector(s);
  const stage = $('.hero__stage');
  const word = $('.hero__word');
  const lead = $('.hero__lead');
  const title = $('.hero__title');
  const product = $('.hero__product');
  const productIn = $('.hero__product-in');
  const shadow = $('.hero__shadow');
  const sweep = $('.hero__sweep i');
  const key = $('.hero__key');
  const strip = $('.hero__details');
  const colors = $('.hero__colors');
  const details = [...hero.querySelectorAll('.hero__detail')].map((el) => {
    const name = el.dataset.detail;
    return {
      el,
      title: el.querySelector('.callout__title'),
      point: $(`.hero__point[data-for="${name}"]`),
      line: $(`.hero__line[data-for="${name}"]`),
      end: $(`.hero__end[data-for="${name}"]`),
    };
  });
  const scrub = (s) => window.pdsScroll?.scrub(s) ?? s;

  // Первый показ: изделие и подпись проявляются, один раз за загрузку
  let introDone = false;
  function intro() {
    introDone = true;
    // проявляется заголовок целиком: яркостью самой подписи управляет только сцена,
    // иначе при открытии страницы посреди сцены подпись могла остаться скрытой
    gsap.set([productIn, title, word], { autoAlpha: 0 });
    releaseGuard();
    gsap.to(productIn, { autoAlpha: 1, duration: 1.4, ease: 'power2.out' });
    gsap.to(title, { autoAlpha: 1, duration: 0.8, delay: 0.4 });
    gsap.set(word, { visibility: 'inherit' }); // яркость названия дальше ведёт сцена
  }

  // Начало сцены: название приглушено, по целому изделию проходит свет
  const BUILT = 2; // к этому моменту шкалы свет прошёл
  function opening(tl) {
    tl.fromTo(word, { autoAlpha: 0.1, yPercent: 6 }, { autoAlpha: 0.1, yPercent: 6, duration: 0.01 }, 0)
      // подпись в начале сцены видна всегда, даже если страница открылась посреди сцены
      .fromTo(lead, { autoAlpha: 1, y: 0 }, { autoAlpha: 1, y: 0, duration: 0.01 }, 0)
      .fromTo(sweep, { xPercent: -130, skewX: -16, opacity: 0 }, { opacity: 1, duration: 0.1 }, 0.1)
      .to(sweep, { xPercent: 330, duration: 1.8, ease: 'power1.inOut' }, 0.1)
      .to(sweep, { opacity: 0, duration: 0.1 }, 1.9);
  }

  // Финал для обоих режимов: изделие в исходном кадре, название на полной яркости, подпись на месте
  function finale(tl, at) {
    tl.to(product, { x: 0, y: 0, scale: 1, duration: 2.4, ease: 'power2.inOut' }, at)
      .to(key, { x: 0, y: 0, duration: 2.4, ease: 'power2.inOut' }, at)
      .to(word, { xPercent: 0, yPercent: 0, autoAlpha: 1, duration: 2.4, ease: 'power2.inOut' }, at)
      .to(lead, { autoAlpha: 1, y: 0, duration: 0.8 }, at + 1.8)
      .to({}, { duration: 0.4 }); // короткая пауза на собранном изделии перед следующим блоком
  }

  // ---------- Десктоп: свет, затем выноски справа ----------
  function wideScene() {
    const shift = { x: () => -0.2 * innerWidth, y: () => -0.17 * innerHeight, scale: 1.25 };

    gsap.set([...details.map((d) => d.el), colors], { autoAlpha: 0, y: 12 });
    gsap.set(details.map((d) => d.point), { scale: 0 });
    gsap.set(details.map((d) => d.line), { scaleX: 0 });
    gsap.set(details.map((d) => d.end), { scale: 0 });

    // Подписи стоят напротив своих точек (линии почти горизонтальные, как на чертеже).
    // Если точки близко, подпись сдвигается ровно настолько, чтобы не налезать на соседнюю.
    // Всё считается из раскладки (offset*) для положения изделия после приближения.
    const GAP = 14;
    const measure = () => {
      const pw = product.offsetWidth, ph = product.offsetHeight;
      const cx = product.offsetLeft + pw / 2, cy = product.offsetTop + ph / 2;
      const tx = shift.x(), ty = shift.y(), s = shift.scale;
      const top0 = stage.offsetHeight * 0.06 + 40, bottom0 = stage.offsetHeight - 24;
      const rows = details.map((d) => {
        const style = getComputedStyle(d.point);
        const fx = parseFloat(style.getPropertyValue('--px')) / 100;
        const fy = parseFloat(style.getPropertyValue('--py')) / 100;
        const ax = cx + (product.offsetLeft + fx * pw - cx) * s + tx;
        const ay = cy + (product.offsetTop + fy * ph - cy) * s + ty;
        const mid = d.title.offsetTop + d.title.offsetHeight / 2; // середина названия внутри подписи
        return { d, ax, ay, mid, h: d.el.offsetHeight, top: ay - mid };
      });
      // сверху вниз: не выше края и не налезая на предыдущую
      rows.forEach((r, i) => { r.top = Math.max(r.top, top0, i ? rows[i - 1].top + rows[i - 1].h + GAP : -Infinity); });
      // снизу вверх: не ниже края экрана
      for (let i = rows.length - 1; i >= 0; i--) {
        const limit = i === rows.length - 1 ? bottom0 : rows[i + 1].top - GAP;
        rows[i].top = Math.min(rows[i].top, limit - rows[i].h);
      }
      rows.forEach(({ d, ax, ay, mid, top }) => {
        d.el.style.top = `${Math.round(top)}px`;
        const bx = d.el.offsetLeft - 14, by = top + mid;
        const dx = bx - ax, dy = by - ay;
        gsap.set(d.line, { x: ax, y: ay, width: Math.hypot(dx, dy), rotation: Math.atan2(dy, dx) * 180 / Math.PI });
        gsap.set(d.end, { x: bx, y: by });
      });
    };
    measure();
    ScrollTrigger.addEventListener('refresh', measure);

    const tl = gsap.timeline({
      defaults: { ease: 'none' },
      scrollTrigger: {
        trigger: hero, pin: stage, start: 'top top',
        end: () => '+=' + innerHeight * 5,
        scrub: scrub(0.5),
        invalidateOnRefresh: true,
      },
    });
    opening(tl);

    // Приближение: изделие уходит влево, подпись уступает место выноскам
    const T = BUILT + 1.2;
    tl.to(product, { ...shift, duration: 3, ease: 'power1.inOut' }, T)
      .to(key, { x: shift.x, y: shift.y, duration: 3, ease: 'power1.inOut' }, T)
      .to(word, { xPercent: -6, yPercent: -12, duration: 3, ease: 'power1.inOut' }, T)
      .fromTo(lead, { autoAlpha: 1, y: 0 }, { autoAlpha: 0, y: -16, duration: 0.8, immediateRender: false }, T);
    // Выноски по очереди: точка, линия, подпись
    details.forEach((d, i) => {
      const at = T + 2.4 + i * 0.75;
      tl.to(d.point, { scale: 1, duration: 0.3, ease: 'back.out(2)' }, at)
        .to(d.line, { scaleX: 1, duration: 0.5, ease: 'power2.inOut' }, at + 0.15)
        .to(d.end, { scale: 1, duration: 0.2 }, at + 0.6)
        .to(d.el, { autoAlpha: 1, y: 0, duration: 0.6, ease: 'power2.out' }, at + 0.55);
    });
    tl.to(colors, { autoAlpha: 1, y: 0, duration: 0.6, ease: 'power2.out' }, T + 7);

    // Выноски уходят, изделие возвращается
    const E = T + 8;
    tl.to(details.flatMap((d) => [d.point, d.line, d.end, d.el]), { autoAlpha: 0, duration: 0.6, stagger: 0.03 }, E)
      .to(colors, { autoAlpha: 0, duration: 0.6 }, E);
    finale(tl, E + 0.7);

    return () => ScrollTrigger.removeEventListener('refresh', measure);
  }

  // ---------- Телефон и планшет: свет, затем лента подписей внизу ----------
  function compactScene() {
    const tl = gsap.timeline({
      defaults: { ease: 'none' },
      scrollTrigger: {
        trigger: hero, pin: stage, start: 'top top',
        end: () => '+=' + innerHeight * 4.5,
        scrub: scrub(0.4),
        invalidateOnRefresh: true,
      },
    });
    opening(tl);

    const T = BUILT + 1;
    const lift = () => -0.12 * innerHeight;
    tl.to(product, { y: lift, scale: 1.05, duration: 2.5, ease: 'power1.inOut' }, T)
      .to(key, { y: lift, duration: 2.5, ease: 'power1.inOut' }, T)
      .to(word, { yPercent: -20, autoAlpha: 0.12, duration: 2.5, ease: 'power1.inOut' }, T)
      .fromTo(lead, { autoAlpha: 1 }, { autoAlpha: 0, duration: 0.6, immediateRender: false }, T)
      // лента подписей проходит справа налево и останавливается на цветах корпуса
      .fromTo(strip, { x: () => innerWidth }, { x: () => innerWidth - strip.offsetWidth, duration: 8 }, T + 0.4)
      .to(strip, { x: () => -strip.offsetWidth, duration: 1.6, ease: 'power1.in' }, T + 9);
    finale(tl, T + 9.2);
  }

  const mm = gsap.matchMedia();
  mm.add(
    {
      wide: '(prefers-reduced-motion: no-preference) and (min-width: 1024px) and (min-height: 600px)',
      compact: '(prefers-reduced-motion: no-preference) and (min-height: 480px)',
    },
    (context) => {
      const { wide, compact } = context.conditions;
      if (!wide && !compact) { releaseGuard(); return; }
      const mode = wide ? 'is-wide' : 'is-compact';
      hero.classList.add('is-live', mode);
      if (!introDone) intro();
      const cleanup = wide ? wideScene() : compactScene();
      return () => {
        cleanup?.();
        hero.classList.remove('is-live', mode);
      };
    }
  );
})();
