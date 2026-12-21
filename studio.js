'use strict';
(() => {
  const $ = (s, root = document) => root.querySelector(s);
  const all = (s, root = document) => Array.from(root.querySelectorAll(s));
  const viewport = $('main'),
    panels = all('main > .scene'),
    ruler = all('.ruler a');
  const mast = $('.mast'),
    nav = $('#main-nav'),
    toggle = $('.menu-toggle'),
    body = document.body;
  const reduce = matchMedia('(prefers-reduced-motion: reduce)'),
    home = $('#home'),
    mode = $('.mode');
  const certificate = $('#certificate'),
    album = $('#album'),
    box = $('#photo-dialog');
  const buttons = all('[data-forward]'),
    backward = $('[data-back]');
  const sectionLabel = $('.current-label'),
    explore = $('.explore'),
    rail = $('nav.rail');
  const limit = (n, min, max) => Math.min(max, Math.max(min, n));
  const opened = () => $('dialog[open]');
  let current = -1,
    frame = 0,
    busy = false,
    generation = 0,
    resizeFrame,
    watchIndex = 0;
  const pageWidth = () => viewport.clientWidth;
  function tall() {
    if (current >= 0)
      body.classList.toggle('tall', panels[current].scrollHeight > panels[current].clientHeight + 3);
  }
  const officeMap = $('.office-map');
  const mapPointer = matchMedia('(hover: hover) and (pointer: fine)');
  if (officeMap) {
    // A scrolling visitor can pass through Areas without the iframe taking over the wheel.
    // Moving the mouse over the map, or tabbing into it, restores native map controls.
    const unlock = () => officeMap.classList.remove('passing');
    officeMap.parentElement.addEventListener('pointermove', (e) => {
      if (!busy && e.pointerType === 'mouse') unlock();
    });
    officeMap.addEventListener('focus', unlock);
  }
  function activate(index) {
    if (index === current) return;
    current = index;
    if (officeMap && panels[index].id !== 'areas') officeMap.classList.remove('passing');
    const panel = panels[index],
      dark = panel.classList.contains('dark');
    body.classList.toggle('tone-dark', dark);
    body.classList.toggle('tone-light', !dark);
    body.classList.toggle('at-end', index === panels.length - 1);
    panels.forEach((p, i) => {
      p.classList.toggle('active', i === index);
      $('.inside', p).inert = i !== index;
    });
    const id = home
      ? panel.id
      : body.classList.contains('faq-page')
        ? 'faq'
        : body.classList.contains('service-page')
          ? 'services'
          : '';
    all('[data-nav]', nav).forEach((a) =>
      a.dataset.nav === id ? a.setAttribute('aria-current', 'location') : a.removeAttribute('aria-current'),
    );
    ruler.forEach((a, i) =>
      i === index ? a.setAttribute('aria-current', 'step') : a.removeAttribute('aria-current'),
    );
    if (rail) {
      sectionLabel.textContent = panel.dataset.title;
      backward.disabled = index === 0;
      buttons.forEach((b) =>
        b.setAttribute(
          'aria-label',
          index === panels.length - 1 ? 'Return to first section' : 'Next section',
        ),
      );
      $('span', explore).textContent = index === panels.length - 1 ? 'Back to start' : 'Scroll to explore';
    }
    tall();
  }
  const facade = $('.facade');
  function reveal(x) {
    panels.forEach((p, i) => p.classList.toggle('showing', Math.abs(i - x) < 0.98));
  }
  function draw() {
    const x = viewport.scrollLeft / pageWidth();
    reveal(x);
    activate(limit(Math.round(x), 0, panels.length - 1));
    if (home && x < 1.25 && !reduce.matches) {
      facade.style.translate = x * pageWidth() * 0.23 + 'px 0';
      home.classList.toggle('scrolling', x > 0);
      facade.style.setProperty('--reveal', 100 - Math.max(0, x) * 70 + '%');
    }
  }
  function syncAddress() {
    if (panels.length === 1 || current < 0 || opened()) return;
    const h = current === 0 ? '' : '#' + panels[current].id;
    if (location.hash !== h) history.replaceState(null, '', location.pathname + location.search + h);
  }
  function stop() {
    generation++;
    cancelAnimationFrame(frame);
    busy = false;
    viewport.classList.remove('in-motion');
  }
  function jump(i, { instant = false, focus = false, write = true, arrived } = {}) {
    i = limit(i, 0, panels.length - 1);
    const w = pageWidth(),
      start = viewport.scrollLeft,
      dest = w * i,
      distance = dest - start;
    stop();
    const stamp = generation;
    const finish = () => {
      if (stamp !== generation) return;
      viewport.scrollLeft = dest;
      draw();
      stop();
      if (write) syncAddress();
      if (focus) panels[i].focus({ preventScroll: true });
      if (arrived) arrived();
      tall();
    };
    if (instant || reduce.matches || Math.abs(distance) < 2) {
      finish();
      return;
    }
    // Neighbouring scenes track the wheel. Far jumps dissolve directly into the selected scene.
    if (Math.abs(distance) > w * 1.2) {
      finish();
      if (panels[i].animate)
        panels[i].animate([{ opacity: 0.65 }, { opacity: 1 }], { duration: 320, easing: 'ease-out' });
      return;
    }
    busy = true;
    viewport.classList.add('in-motion');
    const startTime = performance.now();
    const tick = (now) => {
      if (stamp !== generation) return;
      const t = limit((now - startTime) / 730, 0, 1);
      if (t >= 1) {
        finish();
        return;
      }
      const k = t * t * (3 - 2 * t);
      viewport.scrollLeft = start + distance * k;
      draw();
      frame = requestAnimationFrame(tick);
    };
    frame = requestAnimationFrame(tick);
  }
  function findHash(hash, focus = false, instant = false) {
    const id = decodeSafe(hash.slice(1)) || 'top';
    const target = document.getElementById(id);
    if (!target) return;
    if (target === certificate) {
      jump(panels.indexOf($('#process')), {
        instant,
        write: false,
        arrived: () => {
          if (!certificate.open) certificate.showModal();
        },
      });
      return;
    }
    const pane = id === 'main' ? panels[current] : target.closest('.scene') || panels[0],
      index = panels.indexOf(pane);
    if (target.tagName === 'DETAILS') target.open = true;
    if (pane === target || id === 'top' || id === 'main') pane.scrollTop = 0;
    jump(index, {
      instant,
      focus,
      write: false,
      arrived: () => {
        if (target !== pane && pane.contains(target) && pane.scrollHeight > pane.clientHeight + 2) {
          const top = target.getBoundingClientRect().top - pane.getBoundingClientRect().top;
          pane.scrollTop += top - mast.offsetHeight - 18;
        }
      },
    });
  }
  function decodeSafe(s) {
    try {
      return decodeURIComponent(s);
    } catch {
      return '';
    }
  }
  function closeMenu() {
    toggle.setAttribute('aria-expanded', 'false');
    toggle.setAttribute('aria-label', 'Open navigation');
    body.classList.remove('menu-open');
  }
  toggle.addEventListener('click', (e) => {
    if (body.classList.contains('menu-open')) {
      closeMenu();
      return;
    }
    body.classList.add('menu-open');
    toggle.setAttribute('aria-expanded', 'true');
    toggle.setAttribute('aria-label', 'Close navigation');
    if (!e.detail) $('a', nav).focus();
  });
  document.addEventListener('pointerdown', (e) => {
    if (!mast.contains(e.target)) closeMenu();
  });
  document.addEventListener('focusin', (e) => {
    if (!mast.contains(e.target)) closeMenu();
  });
  document.addEventListener('click', (e) => {
    const a = e.target.closest('a');
    if (
      !a ||
      e.defaultPrevented ||
      e.button !== 0 ||
      e.ctrlKey ||
      e.shiftKey ||
      e.altKey ||
      e.metaKey ||
      a.target === '_blank'
    )
      return;
    closeMenu();
    if (a.dataset.service && $('#project-service')) $('#project-service').value = a.dataset.service;
    const href = a.getAttribute('href');
    if (!href?.startsWith('#') || !document.getElementById(decodeSafe(href.slice(1)))) return;
    e.preventDefault();
    if (location.hash !== href) history.pushState(null, '', href);
    findHash(href, true);
  });
  window.addEventListener('hashchange', () => {
    if (certificate?.open && location.hash !== '#certificate') certificate.close();
    findHash(location.hash, true, true);
  });
  buttons.forEach((b) =>
    b.addEventListener('click', () => jump(current === panels.length - 1 ? 0 : current + 1)),
  );
  backward?.addEventListener('click', () => jump(current - 1));
  function canMove(el, dir) {
    return dir > 0 ? el.scrollHeight - el.scrollTop - el.clientHeight > 2 : el.scrollTop > 2;
  }
  // Keep normal reading and input scrolling wherever there is more content inside a screen.
  let accumulated = 0,
    latest = 0,
    blockUntil = 0,
    lastDirection = 0;
  window.addEventListener(
    'wheel',
    (e) => {
      if (
        e.ctrlKey ||
        e.metaKey ||
        e.altKey ||
        opened() ||
        body.classList.contains('menu-open') ||
        panels.length === 1
      )
        return;
      const horizontal = Math.abs(e.deltaX) > Math.abs(e.deltaY),
        delta = horizontal ? e.deltaX : e.deltaY;
      const dir = Math.sign(delta),
        pane = panels[current],
        now = performance.now();
      if (!dir || !pane || e.target.closest('select')) return;
      if (!horizontal && e.target.closest('textarea') && canMove(e.target, dir)) return;
      const gap = now - latest;
      latest = now;
      if (
        busy ||
        now < blockUntil ||
        (dir === lastDirection && gap < 105 && blockUntil && now - blockUntil < 155 && Math.abs(delta) < 26)
      ) {
        e.preventDefault();
        if (!busy && gap < 105) blockUntil = now + 105;
        return;
      }
      if (!horizontal && canMove(pane, dir)) {
        if (!pane.contains(e.target)) {
          e.preventDefault();
          pane.scrollBy(0, delta);
        } else if (e.target.closest('textarea')) {
          e.preventDefault();
          pane.scrollBy(0, delta);
        }
        accumulated = 0;
        return;
      }
      e.preventDefault();
      if (gap > 180 || Math.sign(accumulated) !== dir) accumulated = 0;
      accumulated += delta * (e.deltaMode === 0 ? 1 : 32);
      if (Math.abs(accumulated) < 28) return;
      accumulated = 0;
      lastDirection = dir;
      blockUntil = now + (reduce.matches ? 250 : 730);
      if (current + dir >= 0 && current + dir < panels.length) {
        if (officeMap && panels[current + dir].contains(officeMap) && mapPointer.matches) {
          officeMap.classList.add('passing');
        }
        jump(current + dir);
      }
    },
    { passive: false },
  );
  let touch = null,
    scrollTimer;
  viewport.addEventListener(
    'touchstart',
    (e) => {
      if (busy) stop();
      const p = e.touches[0],
        pane = panels[current];
      touch =
        e.touches.length === 1 && !e.target.closest('input,select,textarea,iframe')
          ? {
              x: p.clientX,
              y: p.clientY,
              i: current,
              top: pane.scrollTop,
              up: canMove(pane, -1),
              down: canMove(pane, 1),
            }
          : null;
    },
    { passive: true },
  );
  viewport.addEventListener(
    'touchend',
    (e) => {
      const p = e.changedTouches[0],
        a = touch;
      touch = null;
      if (!a || e.touches.length || a.i !== current || panels.length === 1) return;
      const dx = a.x - p.clientX,
        dy = a.y - p.clientY;
      if (
        Math.abs(dy) < 52 ||
        Math.abs(dy) < Math.abs(dx) * 1.3 ||
        Math.abs(panels[current].scrollTop - a.top) > 4
      )
        return;
      if (dy > 0 ? !a.down : !a.up) jump(current + Math.sign(dy));
    },
    { passive: true },
  );
  viewport.addEventListener('touchcancel', () => (touch = null));
  viewport.addEventListener(
    'scroll',
    () => {
      if (busy) return;
      const was = current;
      draw();
      if (current !== was) {
        clearTimeout(scrollTimer);
        scrollTimer = setTimeout(() => {
          if (!busy && Math.abs(current - viewport.scrollLeft / pageWidth()) < 0.08) syncAddress();
        }, 350);
      }
    },
    { passive: true },
  );
  document.addEventListener('keydown', (e) => {
    if (e.key === 'Escape' && body.classList.contains('menu-open')) {
      closeMenu();
      toggle.focus();
      return;
    }
    if (e.ctrlKey || e.altKey || e.metaKey || e.shiftKey || e.defaultPrevented) return;
    if (box?.open && ['ArrowRight', 'ArrowLeft'].includes(e.key)) {
      e.preventDefault();
      setPhoto(watchIndex + (e.key === 'ArrowRight' ? 1 : -1));
      return;
    }
    if (
      opened() ||
      body.classList.contains('menu-open') ||
      e.target.closest('input,textarea,select,[contenteditable]') ||
      panels.length === 1
    )
      return;
    const k = e.key;
    if (k === ' ' && e.target.closest('button,a,summary')) return;
    if (k === 'End' || k === 'Home') {
      e.preventDefault();
      jump(k === 'End' ? panels.length - 1 : 0, { focus: true });
      return;
    }
    const step = { ArrowRight: 1, ArrowLeft: -1, ArrowUp: -1, ArrowDown: 1, PageDown: 1, PageUp: -1, ' ': 1 }[
      k
    ];
    if (!step) return;
    e.preventDefault();
    if (!['ArrowLeft', 'ArrowRight'].includes(k) && canMove(panels[current], step)) {
      panels[current].scrollBy({
        top: step * (k.startsWith('Arrow') ? 82 : panels[current].clientHeight * 0.6),
        behavior: reduce.matches ? 'instant' : 'smooth',
      });
      return;
    }
    if (!e.repeat && !busy) jump(current + step, { focus: true });
  });
  window.addEventListener('resize', () => {
    cancelAnimationFrame(resizeFrame);
    resizeFrame = requestAnimationFrame(() => {
      if (innerWidth > 920) closeMenu();
      jump(current, { instant: true, write: false });
    });
  });
  mode?.addEventListener('click', () => {
    const state = home.classList.toggle('blueprint');
    mode.setAttribute('aria-pressed', String(state));
  });
  $('.enlarge-plan')?.addEventListener('click', () => $('#full-blueprint').showModal());
  const services = all('.service'),
    plates = all('#services .plate');
  services.forEach((s, i) => {
    $('summary', s).addEventListener('click', (e) => {
      e.preventDefault();
      const expand = !s.open;
      services.forEach((d, x) => {
        d.open = x === i && expand;
        plates[x].classList.toggle('chosen', x === i);
      });
      tall();
    });
  });
  all('.faq details').forEach((d) => {
    d.addEventListener('toggle', () => {
      if (!d.open) return;
      all('details', d.parentNode).forEach((t) => {
        if (t !== d) t.open = false;
      });
      requestAnimationFrame(() => {
        const pane = d.closest('.scene'),
          bounds = d.getBoundingClientRect(),
          bottom = innerHeight - rail.offsetHeight - 12;
        if (bounds.bottom > bottom)
          pane.scrollTop += Math.min(bounds.bottom - bottom, bounds.top - mast.offsetHeight - 14);
      });
    });
  });
  const photos = all('#album [data-photo] img');
  function setPhoto(i) {
    watchIndex = (i + photos.length) % photos.length;
    const photo = photos[watchIndex],
      main = $('[data-large-photo]');
    main.src = photo.src;
    main.alt = photo.alt;
    $('#photo-title').textContent = $('.picture-tag', photo.parentNode).textContent;
    $('[data-photo-description]').textContent = photo.alt;
    if (!reduce.matches) main.animate([{ opacity: 0.5 }, { opacity: 1 }], { duration: 320 });
  }
  all('[data-photo]').forEach((b) =>
    b.addEventListener('click', () => {
      setPhoto(Number(b.dataset.photo));
      box.showModal();
    }),
  );
  $('[data-gallery]')?.addEventListener('click', () => album.showModal());
  $('[data-gallery-grid]')?.addEventListener('click', () => {
    box.close();
    if (!album.open) album.showModal();
  });
  $('[data-next-photo]')?.addEventListener('click', () => setPhoto(watchIndex + 1));
  $('[data-prev-photo]')?.addEventListener('click', () => setPhoto(watchIndex - 1));
  let startX = 0;
  box?.addEventListener(
    'touchstart',
    (e) => {
      startX = e.touches.length === 1 ? e.touches[0].clientX : 0;
    },
    { passive: true },
  );
  box?.addEventListener(
    'touchend',
    (e) => {
      const dx = startX - e.changedTouches[0].clientX;
      if (startX && Math.abs(dx) > 50) setPhoto(watchIndex + Math.sign(dx));
      startX = 0;
    },
    { passive: true },
  );
  all('[data-close]').forEach((b) => b.addEventListener('click', () => b.closest('dialog').close()));
  all('dialog').forEach((d) =>
    d.addEventListener('click', (e) => {
      if (e.target === d && d === certificate) d.close();
    }),
  );
  certificate?.addEventListener('close', () => {
    if (location.hash === '#certificate') syncAddress();
  });
  all('[data-year]').forEach((e) => (e.textContent = new Date().getFullYear()));
  document.documentElement.classList.add('enhanced');
  if ('scrollRestoration' in history) history.scrollRestoration = 'manual';
  reveal(0);
  activate(0);
  findHash(location.hash, false, true);
  const observer = new ResizeObserver(tall);
  all('.inside').forEach((el) => observer.observe(el));
  if (reduce.addEventListener)
    reduce.addEventListener('change', () => {
      if (facade) facade.style.translate = '';
      home?.classList.remove('scrolling');
      jump(current, { instant: true, write: false });
    });
})();
