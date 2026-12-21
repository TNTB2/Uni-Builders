// This file runs before the homepage is painted. Section links open directly.
(() => {
  const intro = document.getElementById('brand-intro');
  const destination = document.querySelector('.mast .brand img');
  const reduce = matchMedia('(prefers-reduced-motion: reduce)');
  if (
    !intro ||
    !destination ||
    location.hash ||
    reduce.matches ||
    getComputedStyle(intro).position !== 'fixed'
  )
    return;
  const key = 'unibuilders.intro.seen';
  try {
    if (sessionStorage.getItem(key)) return;
    sessionStorage.setItem(key, '1');
  } catch {
    if (performance.getEntriesByType('navigation')[0]?.type !== 'navigate') return;
  }

  const root = document.documentElement;
  const mark = intro.querySelector('.intro-mark');
  const origin = intro.querySelector('.intro-origin');
  const sizes = new ResizeObserver(align);
  const controller = new AbortController();
  const signal = controller.signal;
  const passive = { signal, passive: true };
  const reveal = setTimeout(() => root.classList.add('intro-departing'), 2850);
  // At four seconds the logo has already settled. If rendering began late, let it finish moving.
  let fallback = setTimeout(() => {
    const motion = mark.getAnimations().find((animation) => animation.animationName === 'ub-dock');
    if (motion && motion.currentTime < 3840) {
      fallback = setTimeout(finish, 500);
    } else {
      finish();
    }
  }, 4000);
  function finish() {
    clearTimeout(fallback);
    clearTimeout(reveal);
    controller.abort();
    sizes.disconnect();
    intro.hidden = true;
    root.classList.remove('intro-active', 'intro-departing');
  }
  function align() {
    // Measure the stationary layout box, never the in-flight transform.
    const start = origin.getBoundingClientRect();
    const end = destination.getBoundingClientRect();
    if (!start.width || !start.height || !end.width || !end.height) return;
    const dx = end.left + end.width / 2 - (start.left + start.width / 2);
    const dy = end.top + end.height / 2 - (start.top + start.height / 2);
    mark.style.setProperty('--land-x', dx + 'px');
    mark.style.setProperty('--land-y', dy + 'px');
    mark.style.setProperty('--land-sx', end.width / start.width);
    mark.style.setProperty('--land-sy', end.height / start.height);
  }
  intro.addEventListener(
    'animationend',
    (e) => {
      if (e.animationName === 'ub-dock') finish();
    },
    { signal },
  );
  intro.addEventListener('click', finish, { signal });
  for (const event of ['keydown', 'wheel', 'touchmove', 'hashchange', 'pagehide']) {
    window.addEventListener(event, finish, passive);
  }
  reduce.addEventListener('change', finish, { signal });
  window.addEventListener('resize', align, passive);
  root.classList.add('intro-active');
  intro.hidden = false;
  align();
  sizes.observe(origin);
  sizes.observe(destination);
  sizes.observe(intro);
  sizes.observe(document.querySelector('.mast-row'));
})();
