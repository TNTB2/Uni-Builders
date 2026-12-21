// This file runs before the homepage is painted. Section links open directly.
(() => {
  const intro = document.getElementById('brand-intro');
  const reduce = matchMedia('(prefers-reduced-motion: reduce)');
  if (!intro || location.hash || reduce.matches || getComputedStyle(intro).position !== 'fixed') return;
  const key = 'unibuilders.intro.seen';
  try {
    if (sessionStorage.getItem(key)) return;
    sessionStorage.setItem(key, '1');
  } catch {
    if (performance.getEntriesByType('navigation')[0]?.type !== 'navigate') return;
  }

  const root = document.documentElement;
  const mark = intro.querySelector('.intro-mark');
  const controller = new AbortController();
  const signal = controller.signal;
  const passive = { signal, passive: true };
  const reveal = setTimeout(() => root.classList.add('intro-departing'), 2360);
  const fallback = setTimeout(finish, 3000);
  function finish() {
    clearTimeout(fallback);
    clearTimeout(reveal);
    controller.abort();
    intro.hidden = true;
    root.classList.remove('intro-active', 'intro-departing');
  }
  function align() {
    const destination = document.querySelector('.mast .brand img')?.getBoundingClientRect();
    if (!destination || !mark.offsetWidth) return;
    const x = destination.left + (destination.width - intro.clientWidth) / 2;
    const y = destination.top + (destination.height - intro.clientHeight) / 2;
    mark.style.setProperty('--land-x', x + 'px');
    mark.style.setProperty('--land-y', y + 'px');
    mark.style.setProperty('--land-scale', destination.width / mark.offsetWidth);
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
  document.addEventListener('DOMContentLoaded', align, { signal });
  root.classList.add('intro-active');
  intro.hidden = false;
  requestAnimationFrame(align);
})();
