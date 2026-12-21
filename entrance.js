// Play on every homepage load, including a refresh at #home. Leave section links alone.
(() => {
  const intro = document.getElementById('brand-intro');
  const brand = document.querySelector('.mast .brand');
  const reduce = matchMedia('(prefers-reduced-motion: reduce)');
  if (
    !intro ||
    !brand ||
    !['', '#home', '#top'].includes(location.hash) ||
    reduce.matches ||
    getComputedStyle(intro).position !== 'fixed'
  )
    return;

  const root = document.documentElement;
  const origin = intro.querySelector('.intro-origin');
  const mark = brand.querySelector('.intro-mark');
  const draft = brand.querySelector('.intro-draft');
  if (!mark || !draft || !origin) return;

  const controller = new AbortController();
  const signal = controller.signal;
  const sizes = new ResizeObserver(align);
  function align() {
    // Invert the initial offset. The final position always comes from the normal header layout.
    const start = origin.getBoundingClientRect();
    const end = brand.getBoundingClientRect();
    if (!start.width || !start.height || !end.width || !end.height) return;
    mark.style.setProperty('--start-x', start.left - end.left + 'px');
    mark.style.setProperty('--start-y', start.top - end.top + 'px');
    mark.style.setProperty('--start-sx', start.width / end.width);
    mark.style.setProperty('--start-sy', start.height / end.height);
  }
  function finish() {
    controller.abort();
    sizes.disconnect();
    clearTimeout(reveal);
    clearTimeout(endTimer);
    intro.hidden = true;
    draft.hidden = true;
    root.classList.remove('intro-active', 'intro-departing');
  }
  const reveal = setTimeout(() => root.classList.add('intro-departing'), 3150);
  const endTimer = setTimeout(finish, 4000);
  for (const event of ['keydown', 'wheel', 'touchmove', 'hashchange', 'pagehide']) {
    window.addEventListener(event, finish, { signal, passive: true });
  }
  intro.addEventListener('click', finish, { signal });
  reduce.addEventListener('change', finish, { signal });
  window.addEventListener('resize', align, { signal, passive: true });
  intro.hidden = false;
  align();
  root.classList.add('intro-active');
  draft.hidden = false;
  sizes.observe(origin);
  sizes.observe(brand);
  sizes.observe(intro);
  sizes.observe(brand.parentElement);
})();
