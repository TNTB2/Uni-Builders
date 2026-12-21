'use strict';
(() => {
  const screen = document.getElementById('showreel');
  if (!screen) return;
  const $ = (s) => screen.querySelector(s);
  const strip = $('.reel-progress'),
    art = $('.reel-art'),
    toggle = $('.reel-switch'),
    stamp = $('.reel-time');
  const reduce = matchMedia('(prefers-reduced-motion: reduce)');
  // These photographs span several jobs. Only the two views of the bar form a construction sequence.
  const shots = [
    [
      'Home-Foundation',
      'Groundwork',
      'The team levels the ground inside the first courses of brickwork.',
      50,
      61,
      48,
    ],
    ['glazed-storey', 'Upstairs', 'A wall of glass sits beside a row of arched windows.', 54, 33, 62],
    ['Home-BrickWalls', 'Built by hand', 'A bricklayer shapes four recesses for a dining bar.', 43, 36, 43],
    ['Home-DiningArea', 'Lights on', 'The same four recesses now hold bottles, lit from within.', 44, 38, 43],
    ['Bathroom-Zink', 'Finishing touches', 'A wall-mounted tap leaves the white counter clear.', 63, 47, 81],
    ['Home2', 'At dusk', 'Warm light under the terrace marks the way to the front door.', 55, 54, 54],
  ];
  const length = 4000,
    total = shots.length * length;
  let index = -1,
    position = 0,
    last = 0,
    frame = 0,
    playing = false,
    ready = false;
  const layers = [],
    segments = [];
  function setup() {
    if (ready) return;
    ready = true;
    shots.forEach(([src, title, caption, x, y, phoneX], i) => {
      const img = new Image();
      img.fetchPriority = i === 0 ? 'high' : 'auto';
      img.alt = '';
      img.style.setProperty('--shot-x', x + '%');
      img.style.setProperty('--shot-y', y + '%');
      img.style.setProperty('--phone-x', phoneX + '%');
      img.src = (src === 'glazed-storey' ? 'media/uni-builders/' : 'media/Gallery%20Images/') + src + '.jpg';
      art.append(img);
      layers.push(img);
      const b = document.createElement('button');
      b.type = 'button';
      b.setAttribute('aria-label', 'View ' + title);
      b.addEventListener('click', () => seek(i));
      strip.append(b);
      segments.push(b);
    });
  }
  function paint() {
    const i = Math.min(Math.floor(position / length), shots.length - 1);
    const t = position / length - i;
    if (index !== i) {
      index = i;
      $('h2').textContent = shots[i][1];
      $('.frame-copy p').textContent = shots[i][2];
      layers.forEach((img, j) => {
        img.style.opacity = j === i ? '1' : '0';
        img.style.zIndex = j === i ? '1' : '0';
      });
      segments.forEach((bar, j) => {
        bar.style.setProperty('--viewed', j < i ? 1 : 0);
        if (j === i) bar.setAttribute('aria-current', 'step');
        else bar.removeAttribute('aria-current');
      });
      if (!reduce.matches)
        $('.frame-copy').animate(
          [
            { opacity: 0.1, transform: 'translateY(9px)' },
            { opacity: 1, transform: 'none' },
          ],
          { duration: 470, easing: 'ease-out' },
        );
    }
    segments[i].style.setProperty('--viewed', t);
    const time = '0:' + String(Math.ceil((total - position) / 1000)).padStart(2, '0');
    if (stamp.textContent !== time) stamp.textContent = time;
    const image = layers[i];
    if (!reduce.matches) {
      image.style.transform = 'scale(' + (1.004 + 0.063 * (i % 2 ? 1 - t : t)) + ')';
      if (i > 0) {
        const dissolve = Math.min(1, t * 6);
        image.style.opacity = dissolve;
        layers[i - 1].style.opacity = dissolve < 1 ? '1' : '0';
      }
    } else {
      image.style.transform = 'none';
      image.style.opacity = '1';
      if (i > 0) layers[i - 1].style.opacity = '0';
    }
  }
  function tick(now) {
    if (!playing || !screen.open) return;
    const next = Math.min(total, position + Math.max(0, now - last));
    const target = layers[Math.min(shots.length - 1, Math.floor(next / length))];
    // Hold the current picture while a slow connection catches up.
    if (!target.complete) {
      last = now;
      frame = requestAnimationFrame(tick);
      return;
    }
    position = next;
    last = now;
    paint();
    if (position >= total) play(false);
    else frame = requestAnimationFrame(tick);
  }
  function play(active) {
    cancelAnimationFrame(frame);
    playing = active;
    if (active && position >= total) {
      position = 0;
      paint();
    }
    const mode = playing ? 0 : position >= total ? 2 : 1;
    toggle.setAttribute('aria-label', ['Pause showreel', 'Play showreel', 'Replay showreel'][mode]);
    [...toggle.children].forEach((s, i) => (s.hidden = i !== mode));
    if (active) {
      last = performance.now();
      frame = requestAnimationFrame(tick);
    }
  }
  function seek(i) {
    position = Math.min(shots.length - 1, Math.max(0, i)) * length;
    // A paused visitor sees the chosen frame immediately, past the dissolve.
    if (i > 0) position += length / 6;
    last = performance.now();
    paint();
    play(playing);
  }
  document.querySelectorAll('[data-screening]').forEach((b) =>
    b.addEventListener('click', () => {
      setup();
      index = -1;
      position = 0;
      screen.showModal();
      toggle.focus({ preventScroll: true });
      paint();
      play(true);
    }),
  );
  toggle.addEventListener('click', () => play(!playing));
  screen.addEventListener('close', () => play(false));
  window.addEventListener('pagehide', () => {
    if (screen.open) play(false);
  });
  document.addEventListener('visibilitychange', () => {
    if (screen.open && document.hidden) play(false);
  });
  screen.addEventListener('keydown', (e) => {
    if (e.altKey || e.ctrlKey || e.metaKey) return;
    if (['ArrowLeft', 'ArrowRight'].includes(e.key)) {
      e.preventDefault();
      seek(index + (e.key === 'ArrowRight' ? 1 : -1));
      if (strip.contains(e.target)) segments[index].focus();
    }
    if (e.code === 'Space' && !e.target.closest('button')) {
      e.preventDefault();
      play(!playing);
    }
  });
  let start;
  screen.addEventListener(
    'touchstart',
    (e) => {
      start = e.touches.length === 1 ? e.touches[0] : null;
    },
    { passive: true },
  );
  screen.addEventListener(
    'touchend',
    (e) => {
      if (!start) return;
      const dx = e.changedTouches[0].clientX - start.clientX;
      if (Math.abs(dx) > 50 && Math.abs(dx) > Math.abs(e.changedTouches[0].clientY - start.clientY))
        seek(index - Math.sign(dx));
      start = null;
    },
    { passive: true },
  );
  $('[data-reel-gallery]').addEventListener('click', () => {
    screen.close();
    document.querySelector('[data-gallery]').click();
  });
  document.querySelector('[data-read-reviews]').addEventListener('click', () => {
    document.querySelector('.ratings-link').click();
  });
})();
