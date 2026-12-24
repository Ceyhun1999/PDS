// Первый экран: изделие собирается при прокрутке.
// Шесть наружных частей вырезаны из одного снимка: рамка, накладка рукояти, кожух, предохранитель,
// кнопка сброса обоймы, обойма (видимое основание). Блок закрепляется, прокрутка по очереди ставит части на место,
// затем по собранному изделию проходит свет. Дальше, как на главной: изделие приближается и уходит влево,
// от шести точек на корпусе по очереди тянутся линии к подписям справа (как на чертеже), затем цвета корпуса.
// В конце крупные планы уходят, изделие возвращается в центр, название выходит на полную яркость.
// На телефоне и планшете подписи едут лентой внизу, линий нет.
// Шаги слева загораются, когда часть встала на место. Прокрутка назад проходит всё в обратном порядке.
// Без GSAP, на низких экранах и при «Меньше движения» изделие сразу собрано. Движутся только transform и opacity.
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
  const product = $('.hero__product');
  const productIn = $('.hero__product-in');
  const shadow = $('.hero__shadow');
  const sweep = $('.hero__sweep i');
  const key = $('.hero__key');
  const steps = $('.build__steps');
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
  const part = (name) => $(`.build__part--${name}`);
  const step = (name) => $(`.build__step[data-step="${name}"]`);
  const scrub = (s) => window.pdsScroll?.scrub(s) ?? s;
  const DIM = 0.35; // яркость шага, чья часть ещё не на месте

  // Первый показ: части проявляются уже разнесёнными, один раз за загрузку
  let introDone = false;
  function intro() {
    introDone = true;
    gsap.set([productIn, word, lead], { autoAlpha: 0 });
    releaseGuard();
    gsap.to(productIn, { autoAlpha: 1, duration: 1.4, ease: 'power2.out' });
    gsap.to(lead, { autoAlpha: 1, duration: 0.8, delay: 0.4 });
    gsap.set(word, { visibility: 'inherit' }); // яркость названия дальше ведёт сцена
  }

  // Части: откуда приходят (смещение в процентах кадра изделия, поворот, масштаб), вокруг какой точки вращаются
  // и когда встают на место (в условных единицах шкалы сцены). Порядок = порядок шагов в списке.
  const PARTS = [
    { name: 'sleeve',  origin: '67% 68%', at: 0.5, dur: 1.8, wide: { xPercent: 46,  yPercent: 5,   rotation: 14,  scale: 1.06 }, compact: { xPercent: 18,  yPercent: 12,  rotation: 10,  scale: 1.04 } },
    { name: 'slide',   origin: '48% 12%', at: 1.8, dur: 2.2, wide: { xPercent: -8,  yPercent: -22, rotation: -7,  scale: 1.05 }, compact: { xPercent: -4,  yPercent: -24, rotation: -6,  scale: 1.04 } },
    { name: 'safety',  origin: '56% 25%', at: 3.5, dur: 1.5, wide: { xPercent: 50,  yPercent: -30, rotation: 60,  scale: 1.3  }, compact: { xPercent: 33,  yPercent: -24, rotation: 50,  scale: 1.25 } },
    { name: 'release', origin: '55% 35%', at: 4.6, dur: 1.5, wide: { xPercent: -62, yPercent: -4,  rotation: -40, scale: 1.25 }, compact: { xPercent: -39, yPercent: 26,  rotation: -35, scale: 1.2  } },
    { name: 'mag',     origin: '73% 95%', at: 5.8, dur: 1.4, wide: { xPercent: -4,  yPercent: 12,  rotation: 0,   scale: 1    }, compact: { xPercent: 4,   yPercent: 16,  rotation: 0,   scale: 1    } },
  ];
  const HOME = { x: 0, xPercent: 0, yPercent: 0, rotation: 0, scale: 1 };
  // Крайние части стартуют у самого края экрана (с отступом), а не на фиксированном проценте:
  // так разлёт максимальный на любой ширине и ничего не обрезается. frac — край видимой части в долях кадра изделия.
  const EDGE = { sleeve: { side: 'right', frac: 0.84 }, release: { side: 'left', frac: 0.47 } };
  const toEdge = (name) => () => {
    const e = EDGE[name], box = product.getBoundingClientRect();
    const margin = Math.max(16, innerWidth * 0.035);
    return e.side === 'right'
      ? Math.max(0, innerWidth - margin - (box.left + box.width * e.frac))
      : Math.min(0, margin - (box.left + box.width * e.frac));
  };

  // Сборка: общая часть для десктопа и телефона. Возвращает таймлайн; выноски дописываются после неё.
  const BUILT = 7.4; // к этому моменту шкалы все части на месте
  function assembly(tl, wide) {
    const seat = (at) => tl // короткая «посадка»: рамка чуть проседает и возвращается
      .to(part('frame'), { y: 4, duration: 0.1, ease: 'power1.out' }, at)
      .to(part('frame'), { y: 0, duration: 0.3, ease: 'power2.out' }, at + 0.1);
    const lift = () => -0.08 * innerHeight; // пока идёт сборка, изделие приподнято: снизу есть место для обоймы

    tl.fromTo(word, { autoAlpha: 0.1, yPercent: 6 }, { autoAlpha: 0.1, yPercent: 6, duration: 0.01 }, 0)
      .fromTo(shadow, { autoAlpha: 0.25 }, { autoAlpha: 1, duration: BUILT }, 0)
      .fromTo(product, { y: lift }, { y: lift, duration: 0.01 }, 0)
      // 1. рамка
      .fromTo(part('frame'), { yPercent: 5, scale: 0.97 }, { yPercent: 0, scale: 1, duration: 1, ease: 'power2.out' }, 0)
      .fromTo(step('frame'), { opacity: DIM }, { opacity: 1, duration: 0.4 }, 0.5);
    // 2–6. остальные части по очереди
    PARTS.forEach((p) => {
      const el = part(p.name);
      gsap.set(el, { transformOrigin: p.origin });
      const from = { ...(wide ? p.wide : p.compact) };
      if (EDGE[p.name]) { from.xPercent = 0; from.x = toEdge(p.name); }
      tl.fromTo(el, from, { ...HOME, duration: p.dur, ease: 'power2.inOut' }, p.at)
        .fromTo(step(p.name), { opacity: DIM }, { opacity: 1, duration: 0.4 }, p.at + p.dur - 0.3);
      seat(p.at + p.dur - 0.05);
    });
    // свет по собранному изделию
    tl.fromTo(sweep, { xPercent: -130, skewX: -16, opacity: 0 }, { opacity: 1, duration: 0.1 }, BUILT)
      .to(sweep, { xPercent: 330, duration: 1.8, ease: 'power1.inOut' }, BUILT)
      .to(sweep, { opacity: 0, duration: 0.1 }, BUILT + 1.8);
  }

  // Финал для обоих режимов: изделие в исходном кадре, название на полной яркости, подпись и шаги на месте
  function finale(tl, at) {
    tl.to(product, { x: 0, y: 0, scale: 1, duration: 2.4, ease: 'power2.inOut' }, at)
      .to(key, { x: 0, y: 0, duration: 2.4, ease: 'power2.inOut' }, at)
      .to(word, { xPercent: 0, yPercent: 0, autoAlpha: 1, duration: 2.4, ease: 'power2.inOut' }, at)
      .to([lead, steps], { autoAlpha: 1, y: 0, duration: 0.8 }, at + 1.8)
      .to({}, { duration: 0.4 }); // короткая пауза на собранном изделии перед следующим блоком
  }

  // ---------- Десктоп: сборка, затем выноски справа ----------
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
        end: () => '+=' + innerHeight * 7,
        scrub: scrub(0.5),
        invalidateOnRefresh: true,
      },
    });
    assembly(tl, true);

    // Приближение: изделие уходит влево, шаги и подпись уступают место выноскам
    const T = BUILT + 1.2;
    tl.to(product, { ...shift, duration: 3, ease: 'power1.inOut' }, T)
      .to(key, { x: shift.x, y: shift.y, duration: 3, ease: 'power1.inOut' }, T)
      .to(word, { xPercent: -6, yPercent: -12, duration: 3, ease: 'power1.inOut' }, T)
      .fromTo([lead, steps], { autoAlpha: 1, y: 0 }, { autoAlpha: 0, y: -16, duration: 0.8, immediateRender: false }, T);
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

  // ---------- Телефон и планшет: сборка, затем лента крупных планов внизу ----------
  function compactScene() {
    const tl = gsap.timeline({
      defaults: { ease: 'none' },
      scrollTrigger: {
        trigger: hero, pin: stage, start: 'top top',
        end: () => '+=' + innerHeight * 6,
        scrub: scrub(0.4),
        invalidateOnRefresh: true,
      },
    });
    assembly(tl, false);

    const T = BUILT + 1;
    const lift = () => -0.12 * innerHeight;
    tl.to(product, { y: lift, scale: 1.05, duration: 2.5, ease: 'power1.inOut' }, T)
      .to(key, { y: lift, duration: 2.5, ease: 'power1.inOut' }, T)
      .to(word, { yPercent: -20, autoAlpha: 0.12, duration: 2.5, ease: 'power1.inOut' }, T)
      .fromTo([lead, steps], { autoAlpha: 1 }, { autoAlpha: 0, duration: 0.6, immediateRender: false }, T)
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
