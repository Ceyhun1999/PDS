// Плавная прокрутка (Lenis): колесо мыши и переходы по якорям. На касаниях прокрутка остаётся родной.
// При «Меньше движения» и без CDN Lenis не создаётся, переходы мгновенные.
// window.pdsScroll: jump(top), glide(top, done), scrub(sec) — общие помощники для сцен.
(() => {
  const calm = matchMedia('(prefers-reduced-motion: reduce)');
  const mouse = matchMedia('(hover: hover) and (pointer: fine)');
  const gsapReady = Boolean(window.gsap && window.ScrollTrigger);
  if (gsapReady) gsap.registerPlugin(ScrollTrigger);
  let lenis = null;
  const tick = (time) => lenis.raf(time * 1000);
  const measure = () => lenis?.resize(); // закреплённые сцены меняют высоту страницы

  function sync() {
    if (lenis) {
      if (gsapReady) { gsap.ticker.remove(tick); ScrollTrigger.removeEventListener('refresh', measure); }
      lenis.destroy();
      lenis = null;
    }
    if (calm.matches || !window.Lenis) return;
    lenis = new Lenis({ autoRaf: !gsapReady });
    if (!gsapReady) return;
    lenis.on('scroll', ScrollTrigger.update);
    gsap.ticker.add(tick);
    gsap.ticker.lagSmoothing(0);
    ScrollTrigger.addEventListener('refresh', measure);
  }
  calm.addEventListener('change', sync);
  sync();

  const jump = (top) => (lenis ? lenis.scrollTo(top, { immediate: true, force: true }) : scrollTo({ top, behavior: 'instant' }));
  const glide = (top, done) => {
    const screens = Math.abs(top - scrollY) / innerHeight;
    if (!lenis || screens < 0.01) { jump(top); done?.(); return; }
    lenis.scrollTo(top, {
      duration: Math.min(2.2, 0.8 + screens * 0.12), // дальний путь дольше, но не бесконечно
      easing: (t) => (t < 0.5 ? 4 * t ** 3 : 1 - (-2 * t + 2) ** 3 / 2),
      onComplete: () => done?.(),
    });
  };
  window.pdsScroll = {
    jump, glide,
    // колесо уже сглажено Lenis, поэтому сцены почти не запаздывают; на касаниях сглаживает сама сцена
    scrub: (seconds) => (lenis && mouse.matches ? 0.15 : seconds),
  };

  // Якоря: закреплённая сцена начинается со своего старта, фиксированная шапка не закрывает начало блока
  addEventListener('click', (e) => {
    if (e.defaultPrevented || e.button || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return;
    const hash = e.target.closest?.('a[href^="#"]')?.hash;
    if (!hash || hash.length < 2) return;
    const target = document.getElementById(decodeURIComponent(hash.slice(1)));
    if (!target) return;
    e.preventDefault();
    if (location.hash !== hash) history.pushState(null, '', hash);
    const pinned = gsapReady && ScrollTrigger.getAll().find((t) => t.trigger === target && t.pin);
    const pad = parseFloat(getComputedStyle(document.documentElement).scrollPaddingTop) || 0;
    glide(pinned ? pinned.start : target.getBoundingClientRect().top + scrollY - pad, () => {
      if (!target.matches('a, button, input, [tabindex]')) target.tabIndex = -1;
      target.focus({ preventScroll: true });
    });
  });
})();
