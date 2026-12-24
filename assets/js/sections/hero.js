// Первый экран. Блок закрепляется, прокрутка ведёт четыре сцены:
// 1) загрузка: изделие проявляется, по корпусу один раз проходит свет, название выходит из-под маски;
// 2) изделие приближается и уходит влево, ракурс меняется на 3/4, справа окнами открываются крупные планы;
// 3) от точек на корпусе тянутся линии к крупным планам, по очереди появляются подписи и цвета корпуса;
// 4) крупные планы уходят, изделие возвращается в центр, закрепление снимается.
// На телефоне и планшете крупные планы едут лентой внизу, линий нет.
// Без GSAP, на низких экранах и при «Меньше движения» всё стоит в обычном потоке. Движутся только transform и opacity.
(() => {
  const root = document.documentElement;
  const hero = document.querySelector('.hero');
  if (!hero) return;
  const releaseGuard = () => root.classList.remove('js-motion'); // снимает CSS-скрытие первого показа
  if (!window.gsap || !window.ScrollTrigger) { releaseGuard(); return; }
  gsap.registerPlugin(ScrollTrigger);
  if (window.SplitText) gsap.registerPlugin(SplitText);

  const $ = (s) => hero.querySelector(s);
  const stage = $('.hero__stage');
  const word = $('.hero__word');
  const lead = $('.hero__lead');
  const key = $('.hero__key');
  const product = $('.hero__product');
  const productIn = $('.hero__product-in');
  const side = $('.hero__view--side');
  const cutSide = $('.hero__cut--side');
  const cutAngle = $('.hero__cut--angle');
  const angle = $('.hero__view--angle');
  const sweep = $('.hero__sweep i');
  const strip = $('.hero__details');
  const colors = $('.hero__colors');
  const details = [...hero.querySelectorAll('.hero__detail')].map((el) => {
    const name = el.dataset.detail;
    return {
      el,
      depth: Number(el.dataset.depth) || 1,
      frame: el.querySelector('.plate__frame'),
      mask: el.querySelector('.plate__mask'),
      pic: el.querySelector('.plate__mask picture'),
      cap: el.querySelector('.plate__caption'),
      point: $(`.hero__point[data-for="${name}"]`),
      line: $(`.hero__line[data-for="${name}"]`),
      end: $(`.hero__end[data-for="${name}"]`),
    };
  });
  const scrub = (s) => window.pdsScroll?.scrub(s) ?? s;

  // ---------- Сцена 1: первый показ, один раз за загрузку ----------
  let introDone = false;
  function intro() {
    introDone = true;
    gsap.set([productIn, word, lead], { autoAlpha: 0 });
    releaseGuard();

    gsap.fromTo(productIn, { autoAlpha: 0, scale: 1.04, y: 24 },
      { autoAlpha: 1, scale: 1, y: 0, duration: 1.8, ease: 'power3.out', clearProps: 'scale,y' });
    gsap.timeline({ delay: 1 })
      .set(sweep, { xPercent: -130, skewX: -16, opacity: 1 })
      .to(sweep, { xPercent: 330, duration: 1.8, ease: 'power1.inOut' })
      .set(sweep, { opacity: 0 });

    // Буквы и подпись выходят из-под маски, когда шрифт загружен (иначе маска режет запасной шрифт)
    document.fonts.ready.then(() => {
      gsap.set([word, lead], { autoAlpha: 1 });
      if (!window.SplitText) { gsap.from([word, lead], { autoAlpha: 0, duration: 0.8 }); return; }
      const chars = SplitText.create(word, { type: 'chars', mask: 'chars' });
      const lines = SplitText.create(lead, { type: 'lines', mask: 'lines' });
      gsap.timeline({ onComplete: () => { chars.revert(); lines.revert(); } })
        .from(chars.chars, { yPercent: 105, duration: 1.1, stagger: 0.06, ease: 'power4.out' }, 0.15)
        .from(lines.lines, { yPercent: 105, duration: 0.9, ease: 'power3.out' }, 0.6);
    });
  }

  // ---------- Смена ракурса ----------
  // Одна кромка идёт слева направо: левее неё новый ракурс, правее прежний. Окна едут, снимки внутри стоят
  // (встречный сдвиг). Наплыв прозрачностью не годится: два разных силуэта просвечивают друг через друга.
  const WIPE = { duration: 1.3, ease: 'power2.inOut' };
  function swapViews(tl, at) {
    tl.fromTo(cutAngle, { xPercent: -100 }, { xPercent: 0, ...WIPE }, at)
      .fromTo(angle, { xPercent: 100, rotation: 3 }, { xPercent: 0, rotation: 0, ...WIPE }, at)
      .fromTo(cutSide, { xPercent: 0 }, { xPercent: 100, ...WIPE }, at)
      .fromTo(side, { xPercent: 0, rotation: 0 }, { xPercent: -100, rotation: -3, ...WIPE }, at);
  }
  function swapBack(tl, at) {
    tl.to(cutAngle, { xPercent: 100, ...WIPE }, at)
      .to(angle, { xPercent: -100, rotation: 3, ...WIPE }, at)
      .fromTo(cutSide, { xPercent: -100 }, { xPercent: 0, immediateRender: false, ...WIPE }, at)
      .fromTo(side, { xPercent: 100, rotation: -3 }, { xPercent: 0, rotation: 0, immediateRender: false, ...WIPE }, at);
  }

  // ---------- Сцены 2–4, десктоп ----------
  function wideScene() {
    const shift = { x: () => -0.2 * innerWidth, y: () => -0.17 * innerHeight, scale: 1.25 };

    gsap.set(details.map((d) => d.mask), { xPercent: -101 });
    gsap.set(details.map((d) => d.pic), { xPercent: 101 });
    gsap.set([...details.map((d) => d.cap), colors], { autoAlpha: 0, y: 12 });
    gsap.set(details.map((d) => d.point), { scale: 0 });
    gsap.set(details.map((d) => d.line), { scaleX: 0 });
    gsap.set(details.map((d) => d.end), { scale: 0 });

    // Линии: от точки на корпусе (в положении после приближения) к ближайшей кромке крупного плана.
    // Считаются из раскладки (offset*), поэтому не зависят от текущего кадра анимации.
    const measure = () => {
      const pw = product.offsetWidth, ph = product.offsetHeight;
      const cx = product.offsetLeft + pw / 2, cy = product.offsetTop + ph / 2;
      const tx = shift.x(), ty = shift.y(), s = shift.scale;
      details.forEach(({ el, frame, point, line, end }) => {
        const style = getComputedStyle(point);
        const fx = parseFloat(style.getPropertyValue('--px')) / 100;
        const fy = parseFloat(style.getPropertyValue('--py')) / 100;
        const ax = cx + (product.offsetLeft + fx * pw - cx) * s + tx;
        const ay = cy + (product.offsetTop + fy * ph - cy) * s + ty;
        const l = el.offsetLeft + frame.offsetLeft, t = el.offsetTop + frame.offsetTop;
        const w = frame.offsetWidth, h = frame.offsetHeight;
        const bx = ax < l ? l : ax > l + w ? l + w : ax;
        const by = Math.min(Math.max(ay, t + h * 0.15), t + h * 0.85);
        const dx = bx - ax, dy = by - ay;
        gsap.set(line, { x: ax, y: ay, width: Math.hypot(dx, dy), rotation: Math.atan2(dy, dx) * 180 / Math.PI });
        gsap.set(end, { x: bx, y: by });
      });
    };
    measure();
    ScrollTrigger.addEventListener('refresh', measure);

    const tl = gsap.timeline({
      defaults: { ease: 'none' },
      scrollTrigger: {
        trigger: hero,
        pin: stage,
        start: 'top top',
        end: () => '+=' + innerHeight * 3.2,
        scrub: scrub(0.6),
        invalidateOnRefresh: true,
      },
    });

    // Сцена 2: приближение, смена ракурса, крупные планы
    tl.to(product, { ...shift, duration: 3, ease: 'power1.inOut' }, 0)
      .to(key, { x: shift.x, y: shift.y, duration: 3, ease: 'power1.inOut' }, 0)
      // название отступает на задний план, чтобы подписи крупных планов читались
      .to(word, { xPercent: -6, yPercent: -12, autoAlpha: 0.1, duration: 3, ease: 'power1.inOut' }, 0)
      // fromTo: подпись может ещё ждать шрифт, а сцена должна вернуть её видимой
      .fromTo(lead, { autoAlpha: 1, y: 0 }, { autoAlpha: 0, y: -16, duration: 0.8, immediateRender: false }, 0);
    swapViews(tl, 0.9);
    details.forEach((d, i) => {
      const at = 1.1 + i * 0.35;
      tl.fromTo(d.el, { y: () => 70 * d.depth }, { y: 0, duration: 1.9, ease: 'power2.out' }, at - 0.2)
        .to(d.mask, { xPercent: 0, duration: 1.3, ease: 'power2.inOut' }, at)
        .to(d.pic, { xPercent: 0, duration: 1.3, ease: 'power2.inOut' }, at);
    });

    // Сцена 3: выноски по очереди
    details.forEach((d, i) => {
      const at = 3.3 + i * 0.75;
      tl.to(d.point, { scale: 1, duration: 0.3, ease: 'back.out(2)' }, at)
        .to(d.line, { scaleX: 1, duration: 0.5, ease: 'power2.inOut' }, at + 0.15)
        .to(d.end, { scale: 1, duration: 0.2 }, at + 0.6)
        .to(d.cap, { autoAlpha: 1, y: 0, duration: 0.5, ease: 'power2.out' }, at + 0.5);
    });
    tl.to(colors, { autoAlpha: 1, y: 0, duration: 0.6, ease: 'power2.out' }, 6.3);

    // Сцена 4: всё лишнее уходит, изделие возвращается в исходный кадр
    tl.to(details.flatMap((d) => [d.point, d.line, d.end, d.cap]), { autoAlpha: 0, duration: 0.6 }, 7.3)
      .to(colors, { autoAlpha: 0, duration: 0.6 }, 7.3);
    details.forEach((d, i) => {
      tl.to(d.el, { y: () => -110 * d.depth, autoAlpha: 0, scale: 0.94, duration: 1.4, ease: 'power2.in' }, 7.5 + i * 0.15);
    });
    tl.to(product, { x: 0, y: 0, scale: 1, duration: 2.4, ease: 'power2.inOut' }, 8)
      .to(key, { x: 0, y: 0, duration: 2.4, ease: 'power2.inOut' }, 8)
      .to(word, { xPercent: 0, yPercent: 0, autoAlpha: 1, duration: 2.4, ease: 'power2.inOut' }, 8);
    swapBack(tl, 8.5);
    tl.to(lead, { autoAlpha: 1, y: 0, duration: 0.8 }, 9.8)
      .to({}, { duration: 0.4 }); // короткая пауза в исходном кадре перед следующим блоком

    return () => ScrollTrigger.removeEventListener('refresh', measure);
  }

  // ---------- Сцены 2–4, телефон и планшет ----------
  function compactScene() {
    const tl = gsap.timeline({
      defaults: { ease: 'none' },
      scrollTrigger: {
        trigger: hero,
        pin: stage,
        start: 'top top',
        end: () => '+=' + innerHeight * 2.6,
        scrub: scrub(0.4),
        invalidateOnRefresh: true,
      },
    });
    const lift = () => -0.12 * innerHeight;

    tl.to(product, { y: lift, scale: 1.05, duration: 2.5, ease: 'power1.inOut' }, 0)
      .to(key, { y: lift, duration: 2.5, ease: 'power1.inOut' }, 0)
      .to(word, { yPercent: -20, autoAlpha: 0.12, duration: 2.5, ease: 'power1.inOut' }, 0)
      .fromTo(lead, { autoAlpha: 1 }, { autoAlpha: 0, duration: 0.6, immediateRender: false }, 0);
    swapViews(tl, 0.8);
    // лента крупных планов проходит справа налево и останавливается на цветах корпуса
    tl.fromTo(strip, { x: () => innerWidth }, { x: () => innerWidth - strip.offsetWidth, duration: 6.4 }, 1)
      .to(strip, { x: () => -strip.offsetWidth, duration: 1.6, ease: 'power1.in' }, 8)
      .to(product, { y: 0, scale: 1, duration: 2, ease: 'power2.inOut' }, 8.2)
      .to(key, { y: 0, duration: 2, ease: 'power2.inOut' }, 8.2)
      .to(word, { yPercent: 0, autoAlpha: 1, duration: 2, ease: 'power2.inOut' }, 8.2);
    swapBack(tl, 8.6);
    tl.to(lead, { autoAlpha: 1, duration: 0.6 }, 9.6)
      .to({}, { duration: 0.3 });
  }

  // Снимки сцены (второй ракурс, крупные планы) загружаются и декодируются заранее, в свободное время:
  // иначе первый показ ракурса при прокрутке может дать один долгий кадр.
  let warmed = false;
  function warmImages() {
    if (warmed) return;
    warmed = true;
    const warm = () => hero.querySelectorAll('img[loading="lazy"]').forEach((img) => {
      img.loading = 'eager';
      img.decode?.().catch(() => {});
    });
    if ('requestIdleCallback' in window) requestIdleCallback(warm, { timeout: 2500 });
    else setTimeout(warm, 1500);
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
      warmImages();
      const cleanup = wide ? wideScene() : compactScene();
      return () => {
        cleanup?.();
        hero.classList.remove('is-live', mode);
      };
    }
  );
})();
