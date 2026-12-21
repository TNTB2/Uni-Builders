'use strict';
(() => {
  const work = document.querySelector('#work');
  const story = document.querySelector('#project-story');
  if (!work || !story) return;

  const picks = [...work.querySelectorAll('[data-story]')];
  const prints = [...work.querySelectorAll('.project-print')];
  const cover = work.querySelector('.project-cover');
  const reduce = matchMedia('(prefers-reduced-motion: reduce)');
  const find = (selector) => story.querySelector(selector);
  const options = find('.study-options');
  const study = find('.study');
  const pins = find('.study-pins');
  const photo = find('.study-photo');
  const plan = find('.study-plan');
  const comparison = find('.compare');
  const slider = find('input');
  const discuss = find('a');
  let selected = 0;
  let section = 0;
  let detail = 0;

  // Positions are percentages of each original photograph, independent of the screen crop.
  const projects = [
    {
      category: 'Interior finishes',
      intro:
        'Four recesses in a brick wall became a backlit bottle display. Choose Brickwork to see the wall taking shape.',
      alt: 'Lit bottle racks behind a pale counter, with timber stools and raised brickwork below.',
      details: [
        {
          name: 'Shelves',
          x: 43,
          y: 23,
          text: 'The two wider recesses hold bottles on their sides. In between, two smaller shelves display them upright.',
        },
        {
          name: 'Counter',
          x: 76,
          y: 54,
          text: 'The counter projects beyond the brick face. That leaves knee room for diners and hides a strip of light under the edge.',
        },
        {
          name: 'Brickwork',
          x: 61,
          y: 63,
          src: 'media/Gallery%20Images/Home-BrickWalls.jpg',
          alt: 'A bricklayer fits the top course above the four openings in the bar wall.',
          text: 'Timber braces hold the openings in place. Bricks set at different depths cast small shadows when the lights come on.',
        },
      ],
    },
    {
      category: 'Residential construction',
      intro:
        'The garage takes up much of the street frontage. A red brick gable on the other side of the entrance balances its width.',
      alt: 'A single-storey house with a red brick gable, recessed entry and dark garage door.',
      details: [
        {
          name: 'Gable',
          x: 31,
          y: 40,
          text: 'The roof extends just past the brickwork. A narrow strip of shadow follows the pitch of the gable.',
        },
        {
          name: 'Entrance',
          x: 50,
          y: 54,
          text: 'The recessed front door gives visitors a sheltered place to stand. Narrow windows mark the turn towards it.',
        },
        {
          name: 'Garage',
          x: 75,
          y: 49,
          text: 'A broad rendered surround frames the garage door. The dark finish picks up the colour of the roof and window frames.',
        },
      ],
    },
    {
      category: 'Kitchen installation',
      intro:
        'How do you fit a laundry into a kitchen? Here, one continuous worktop ties the sink and washing machine together.',
      alt: 'A corner of the kitchen with timber-grain wall cupboards above a black counter.',
      details: [
        {
          name: 'Corner',
          text: 'The black splashback wraps around the corner at the same height on both walls. The matching sink sits close to the return.',
        },
        {
          name: 'Storage',
          src: 'media/uni-builders/Kitchen1.jpeg',
          alt: 'A glazed cabinet alongside open timber shelves and an under-counter drinks fridge.',
          text: 'A drinks fridge sits under a separate counter. Open shelves make room for glasses beside the tall cabinet.',
        },
        {
          name: 'Appliances',
          src: 'media/uni-builders/Kitchen3.jpeg',
          alt: 'A washing machine fitted beneath the worktop beside the kitchen sink.',
          text: 'The worktop continues over the washing machine. A recess in the wall cupboards leaves the socket accessible.',
        },
      ],
    },
    {
      category: 'Residential construction',
      intro:
        'A single slab forms the terrace upstairs and shelters the entrance below. Drag across the photo to see how the two floors line up.',
      alt: 'A two-storey home at dusk with a deep balcony, broad roof slab and exposed brickwork.',
      drawing: true,
    },
  ];

  function preview(index) {
    selected = index;
    prints.forEach((el, i) => el.classList.toggle('featured', i === index));
    picks.forEach((el, i) => el.classList.toggle('featured', i === index));
    cover.setAttribute('aria-label', 'View project, ' + picks[index].textContent.trim());
  }

  function showDetail(index) {
    const project = projects[section];
    const note = project.details[index];
    detail = index;
    [...options.children].forEach((el, i) => el.setAttribute('aria-pressed', String(i === index)));
    [...pins.children].forEach((el, i) => el.classList.toggle('selected', i === index));
    find('#story-note').textContent = note.text;
    if (!reduce.matches)
      find('#story-note').animate(
        [
          { opacity: 0.15, transform: 'translateY(5px)' },
          { opacity: 1, transform: 'none' },
        ],
        { duration: 260, easing: 'ease-out' },
      );
    if (note.src && pins.contains(document.activeElement))
      options.children[index].focus({ preventScroll: true });
    pins.hidden = Boolean(note.src);
    const source = note.src || prints[section].getAttribute('src');
    if (photo.getAttribute('src') !== source) {
      photo.src = source;
      photo.alt = note.alt || project.alt;
      study.classList.toggle('upright', Boolean(note.src) && section === 2);
      if (!reduce.matches)
        photo.animate([{ opacity: 0.48 }, { opacity: 1 }], { duration: 290, easing: 'ease-out' });
    }
  }

  function compare() {
    study.style.setProperty('--drawing-width', slider.value + '%');
    slider.setAttribute('aria-valuetext', slider.value + '% drawing');
  }
  slider.addEventListener('input', compare);

  function showProject(index) {
    section = index;
    preview(index);
    pins.hidden = false;
    const project = projects[index];
    find('#story-type').textContent = project.category;
    find('#story-title').textContent = picks[index].textContent.trim();
    find('#story-intro').textContent = project.intro;
    photo.src = prints[index].getAttribute('src');
    photo.alt = project.alt;
    study.classList.remove('upright');
    study.classList.toggle('wide', !!project.drawing);
    plan.hidden = comparison.hidden = !project.drawing;
    options.hidden = find('#story-note').hidden = !!project.drawing;
    options.replaceChildren();
    pins.replaceChildren();
    if (project.drawing) {
      slider.value = 45;
      compare();
    } else {
      project.details.forEach(({ name, x, y }, i) => {
        const button = document.createElement('button');
        button.type = 'button';
        button.textContent = name;
        button.setAttribute('aria-controls', 'story-note');
        button.addEventListener('click', () => showDetail(i));
        options.append(button);
        if (!x) return;
        const pin = document.createElement('button');
        pin.type = 'button';
        pin.setAttribute('aria-label', 'Show detail, ' + name);
        pin.setAttribute('aria-controls', 'story-note');
        pin.style.left = x + '%';
        pin.style.top = y + '%';
        pin.addEventListener('click', () => showDetail(i));
        pins.append(pin);
      });
      showDetail(0);
    }
    if (!story.open) story.showModal();
    story.scrollTop = 0;
    if (!reduce.matches)
      find('.story-spread').animate([{ opacity: 0.28 }, { opacity: 1 }], {
        duration: 350,
        easing: 'ease-out',
      });
  }

  preview(0);
  picks.forEach((button, i) => {
    button.addEventListener('pointerenter', (e) => {
      if (e.pointerType === 'mouse') preview(i);
    });
    button.addEventListener('focus', () => preview(i));
    button.addEventListener('click', () => showProject(i));
  });
  cover.addEventListener('click', () => showProject(selected));
  find('[data-story-next]').addEventListener('click', () => showProject((section + 1) % projects.length));
  discuss.addEventListener('click', (e) => {
    if (e.ctrlKey || e.metaKey || e.altKey || e.shiftKey) return;
    const choice = document.querySelector('#project-service');
    if (choice && !choice.value)
      choice.value = section === 0 || section === 2 ? 'Renovation or addition' : 'New home construction';
    story.close();
  });
  story.addEventListener('keydown', (e) => {
    if (
      e.target === slider ||
      e.ctrlKey ||
      e.metaKey ||
      e.altKey ||
      !['ArrowRight', 'ArrowLeft'].includes(e.key)
    )
      return;
    e.preventDefault();
    const dir = e.key === 'ArrowRight' ? 1 : -1;
    if (options.contains(e.target)) {
      const count = options.children.length;
      showDetail((detail + dir + count) % count);
      options.children[detail].focus({ preventScroll: true });
    } else {
      const focus = pins.contains(e.target);
      showProject((section + dir + projects.length) % projects.length);
      if (focus) find('[data-story-next]').focus({ preventScroll: true });
    }
  });
  // Use the same native range for the keyboard, slider and direct scrubbing on the drawing.
  let scrub = null;
  function atPoint(e) {
    const r = study.getBoundingClientRect();
    slider.value = Math.round(((e.clientX - r.left) / r.width) * 100);
    compare();
  }
  study.addEventListener('pointerdown', (e) => {
    if (plan.hidden || !e.isPrimary || e.button !== 0 || e.target.closest('button')) return;
    scrub = e.pointerId;
    study.setPointerCapture(scrub);
    atPoint(e);
  });
  study.addEventListener('pointermove', (e) => {
    if (e.pointerId === scrub) atPoint(e);
  });
  study.addEventListener('lostpointercapture', () => {
    scrub = null;
  });
  // Keep the full photograph available for inspecting joinery and brickwork at phone sizes.
  const viewer = document.querySelector('#study-closeup');
  const frame = viewer.querySelector('.detail-frame');
  const zoom = viewer.querySelector('.detail-scale');
  const image = frame.querySelector('img');
  const zoomLabel = viewer.querySelector('.detail-bottom span');
  let large = false,
    drag = null;
  function resetSize() {
    if (!viewer.open || !image.naturalWidth) return;
    const factor = Math.min(frame.clientWidth / image.naturalWidth, frame.clientHeight / image.naturalHeight);
    const scale = large ? Math.max(1.65, Math.min(3, 1 / factor)) : 1;
    image.style.width = Math.round(factor * scale * image.naturalWidth) + 'px';
    image.style.height = Math.round(factor * scale * image.naturalHeight) + 'px';
    frame.scrollTo(
      (frame.scrollWidth - frame.clientWidth) / 2,
      (frame.scrollHeight - frame.clientHeight) / 2,
    );
  }
  function magnify(state, e) {
    const r = image.getBoundingClientRect();
    const x = e && r.width ? (e.clientX - r.left) / r.width : 0.5;
    const y = e && r.height ? (e.clientY - r.top) / r.height : 0.5;
    large = state;
    const label = state ? 'Zoom out' : 'Zoom in';
    zoom.setAttribute('aria-pressed', String(state));
    zoom.setAttribute('aria-label', label);
    zoomLabel.textContent = label;
    viewer.classList.toggle('enlarged', large);
    resetSize();
    if (large)
      frame.scrollTo(
        image.clientWidth * x - frame.clientWidth / 2,
        image.clientHeight * y - frame.clientHeight / 2,
      );
  }
  find('.study-expand').addEventListener('click', () => {
    image.src = photo.src;
    image.alt = photo.alt;
    viewer.querySelector('.kicker').textContent = find('#story-title').textContent;
    viewer.showModal();
    magnify(false);
  });
  image.addEventListener('load', resetSize);
  image.draggable = false;
  new ResizeObserver(resetSize).observe(frame);
  zoom.addEventListener('click', () => magnify(!large));
  frame.addEventListener('pointerdown', (e) => {
    if (!large || e.pointerType !== 'mouse' || e.button !== 0) return;
    frame.setPointerCapture(e.pointerId);
    drag = { id: e.pointerId, x: e.clientX, y: e.clientY, startX: frame.scrollLeft, startY: frame.scrollTop };
  });
  frame.addEventListener('pointermove', (e) => {
    if (e.pointerId === drag?.id)
      frame.scrollTo(drag.startX + drag.x - e.clientX, drag.startY + drag.y - e.clientY);
  });
  frame.addEventListener('lostpointercapture', () => {
    drag = null;
  });
  image.addEventListener('click', (e) => {
    if (!large) magnify(true, e);
  });
  viewer.addEventListener('keydown', (e) => {
    if (!large || e.ctrlKey || e.altKey || e.metaKey) return;
    const key = { ArrowLeft: [-85, 0], ArrowRight: [85, 0], ArrowUp: [0, -85], ArrowDown: [0, 85] }[e.key];
    if (key) {
      e.preventDefault();
      frame.scrollBy(...key);
    }
  });

  const reviews = document.querySelector('#reviews');
  work.querySelector('.ratings-link').addEventListener('click', () => {
    reviews.showModal();
    reviews.scrollTop = 0;
  });
  reviews.addEventListener('click', (e) => {
    if (e.target !== reviews) return;
    const r = reviews.getBoundingClientRect();
    if (e.clientX < r.left || e.clientX > r.right || e.clientY < r.top || e.clientY > r.bottom)
      reviews.close();
  });
})();
