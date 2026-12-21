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
    touchPointer = matchMedia('(pointer: coarse)'),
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
    finishMotion = null,
    trackWidth = 0,
    pendingAddress = false,
    scrollTimer,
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
  const mapTouch = matchMedia('(pointer: coarse), (hover: none)');
  let mapButton;
  function setMapActive(active) {
    mapButton.hidden = !mapTouch.matches;
    mapButton.textContent = active ? 'Done' : 'Explore map';
    mapButton.setAttribute('aria-pressed', String(active));
    officeMap.parentElement.classList.toggle('map-touch-active', active);
    officeMap.inert = mapTouch.matches && !active;
  }
  function lockMap() {
    if (mapButton?.getAttribute('aria-pressed') === 'true') setMapActive(false);
  }
  if (officeMap) {
    // Keep swipes on the page until a touch visitor chooses to explore the map.
    mapButton = document.createElement('button');
    mapButton.type = 'button';
    mapButton.className = 'map-touch-toggle';
    officeMap.id ||= 'office-map';
    mapButton.setAttribute('aria-controls', officeMap.id);
    officeMap.before(mapButton);
    setMapActive(false);
    mapButton.addEventListener('click', () => setMapActive(officeMap.inert));
    mapTouch.addEventListener?.('change', () => setMapActive(false));
    // A scrolling visitor can pass through Areas without the iframe taking over the wheel.
    // Moving the mouse over the map, or tabbing into it, restores native map controls.
    const unlock = () => officeMap.classList.remove('passing');
    officeMap.parentElement.addEventListener('pointermove', (e) => {
      if (!finishMotion && e.pointerType === 'mouse') unlock();
    });
    officeMap.addEventListener('focus', unlock);
  }
  function activate(index) {
    if (index === current) return;
    current = index;
    if (officeMap && panels[index].id !== 'areas') {
      lockMap();
      officeMap.classList.remove('passing');
    }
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
  // Projected clearances in the existing 700 × 620 drawing, at 23.6 SVG units per metre.
  // Close each void to make the assembled house. Keep its midpoint fixed as the roof lifts.
  const drawStructure = (() => {
    const svg = $('#process .axon svg');
    if (!svg) return () => {};
    const index = panels.indexOf(svg.closest('.scene'));
    const levels = all('.axon-layer', svg);
    if (index < 0 || levels.length !== 4) return () => {};
    const guides = levels[0].previousElementSibling;
    const dimensions = levels[3].nextElementSibling;
    const short = matchMedia('(orientation: landscape) and (max-height: 610px)');
    const edges = [
      'M59 466 461.5 578 640.6 452.6',
      'M90 419.5 455.5 521.2 607.1 415',
      'M79.3 299.8 458.1 405.2 617.6 293.5',
      'M76.1 152.2 455.3 257.8 619.6 142.8',
    ].map((d, i) => {
      const path = document.createElementNS(svg.namespaceURI, 'path');
      path.setAttribute('d', d);
      path.setAttribute('pathLength', '1');
      path.setAttribute('class', 'edge-trace');
      levels[i].append(path);
      return path;
    });
    const ease = (t) => t * t * (3 - 2 * t);
    const phase = (x, start, end) => ease(limit((x - start) / (end - start), 0, 1));
    let previous;
    return (x) => {
      // The drawing sits on the left on landscape phones, on the right on desktop.
      const distance = x - index;
      const range = distance < 0 !== short.matches ? 0.58 : 0.84;
      const p = reduce.matches ? 1 : Math.max(0, 1 - Math.abs(distance) / range);
      if (previous === p) return;
      previous = p;
      const base = 39.648 * (1 - phase(p, 0.17, 1));
      const storey = 44.368 * (1 - phase(p, 0.08, 0.95));
      const roof = 67.26 * (1 - phase(p, 0, 0.88));
      const middle = (base + storey + roof) / 2;
      const offsets = [-middle, base - middle, middle - roof, middle];
      levels.forEach((level, i) => {
        level.style.transform = p === 1 ? 'none' : 'translateY(' + offsets[i] + 'px)';
        edges[i].style.strokeDashoffset = 0.27 - 1.31 * phase(p, 0.06 * i, 0.82 + 0.06 * i);
      });
      guides.style.opacity = 0.8 * phase(p, 0.38, 0.93);
      dimensions.style.opacity = 0.94 * phase(p, 0.76, 1);
    };
  })();

  let firstVisible, lastVisible;
  function reveal(x) {
    const first = Math.floor(x + 0.02),
      last = Math.ceil(x - 0.02);
    if (first === firstVisible && last === lastVisible) return;
    firstVisible = first;
    lastVisible = last;
    panels.forEach((p, i) => p.classList.toggle('showing', i >= first && i <= last));
  }
  function draw(left, width) {
    if (!width) return;
    const x = limit(left / width, 0, panels.length - 1);
    activate(Math.round(x));
    reveal(x);
    drawStructure(x);
    if (home && x <= 1 && !reduce.matches) {
      facade.style.translate = Math.max(0, left) * 0.23 + 'px 0';
      home.classList.toggle('scrolling', x > 0);
      facade.style.setProperty('--reveal', 100 - x * (2 - x) * 74 + '%');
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
    finishMotion = null;
    pendingAddress = false;
    clearTimeout(scrollTimer);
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
      const width = pageWidth();
      viewport.scrollLeft = width * i;
      draw(width * i, width);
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
        panels[i].animate([{ opacity: 0.65 }, { opacity: 1 }], {
          duration: touchPointer.matches ? 220 : 320,
          easing: 'ease-out',
        });
      return;
    }
    finishMotion = finish;
    viewport.classList.add('in-motion');
    const startTime = performance.now(),
      duration = touchPointer.matches ? 480 : 730;
    const tick = (now) => {
      if (stamp !== generation) return;
      const t = limit((now - startTime) / duration, 0, 1);
      if (t >= 1) {
        finish();
        return;
      }
      const k = t * t * (3 - 2 * t),
        left = start + distance * k;
      viewport.scrollLeft = left;
      draw(left, w);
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
    if (!body.classList.contains('menu-open')) return;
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
  function dismissOutside(e) {
    if (!mast.contains(e.target)) closeMenu();
    if (e.target !== mapButton && e.target !== officeMap) lockMap();
  }
  document.addEventListener('pointerdown', dismissOutside);
  document.addEventListener('focusin', dismissOutside);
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
        finishMotion ||
        now < blockUntil ||
        (dir === lastDirection && gap < 105 && blockUntil && now - blockUntil < 155 && Math.abs(delta) < 26)
      ) {
        e.preventDefault();
        if (!finishMotion && gap < 105) blockUntil = now + 105;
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
  let touch = null;
  viewport.addEventListener(
    'touchstart',
    (e) => {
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
    'touchmove',
    () => {
      // A tap can finish the current transition. A drag returns control to native snap.
      if (!finishMotion) return;
      stop();
      pendingAddress = true;
      queueAddress();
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
  // A slow drag may pass the midpoint long before the browser finishes snapping.
  function settleAddress() {
    if (!pendingAddress || finishMotion || Math.abs(viewport.scrollLeft - current * trackWidth) > 2) return;
    clearTimeout(scrollTimer);
    pendingAddress = false;
    syncAddress();
  }
  function queueAddress() {
    clearTimeout(scrollTimer);
    scrollTimer = setTimeout(settleAddress, 140);
  }
  viewport.addEventListener('scrollend', settleAddress);
  viewport.addEventListener(
    'scroll',
    () => {
      if (finishMotion || pageWidth() !== trackWidth) return;
      const was = current;
      draw(viewport.scrollLeft, trackWidth);
      if (current !== was) pendingAddress = true;
      if (pendingAddress) queueAddress();
    },
    { passive: true },
  );
  document.addEventListener('keydown', (e) => {
    if (e.key === 'Escape') lockMap();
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
    if (!e.repeat && !finishMotion) jump(current + step, { focus: true });
  });
  function keepFieldVisible() {
    const field = document.activeElement,
      pane = panels[current];
    if (!touchPointer.matches || !field?.matches('input,select,textarea') || !pane?.contains(field)) return;
    const bounds = field.getBoundingClientRect(),
      top = mast.offsetHeight + 10,
      bottom = viewport.clientHeight - (rail?.offsetHeight || 0) - 10;
    const offset = Math.min(bounds.top - top, Math.max(0, bounds.bottom - bottom));
    if (offset) pane.scrollTop += offset;
  }
  viewport.addEventListener('focusin', (e) => {
    if (e.target.matches('input,select,textarea')) requestAnimationFrame(keepFieldVisible);
  });
  window.addEventListener('resize', () => {
    cancelAnimationFrame(resizeFrame);
    resizeFrame = requestAnimationFrame(() => {
      if (innerWidth > 920) closeMenu();
      // Address-bar or keyboard height changes must not interrupt an in-flight swipe.
      const width = pageWidth();
      if (width !== trackWidth) {
        trackWidth = width;
        touch = null;
        if (finishMotion) finishMotion();
        else jump(current, { instant: true, write: pendingAddress });
      } else tall();
      keepFieldVisible();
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
  const visiblePhotos = () => all('#album [data-photo]:not([hidden]) img');
  function setPhoto(i) {
    const photos = visiblePhotos();
    if (!photos.length) return;
    watchIndex = (i + photos.length) % photos.length;
    const photo = photos[watchIndex],
      main = $('[data-large-photo]');
    $('.gallery-position', box).textContent = watchIndex + 1 + ' / ' + photos.length;
    main.src = photo.src;
    main.alt = photo.alt;
    box.dispatchEvent(new CustomEvent('photochange', { detail: { photos, index: watchIndex } }));
    $('#photo-title').textContent = $('.picture-tag', photo.parentNode).textContent;
    $('[data-photo-description]').textContent = photo.alt;
    if (!reduce.matches) main.animate([{ opacity: 0.5 }, { opacity: 1 }], { duration: 320 });
  }
  all('#album [data-photo]').forEach((b) =>
    b.addEventListener('click', () => {
      setPhoto(visiblePhotos().indexOf($('img', b)));
      if (!box.open) box.showModal();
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
  trackWidth = pageWidth();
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
      if (finishMotion) finishMotion();
      else jump(current, { instant: true, write: pendingAddress });
    });
})();
