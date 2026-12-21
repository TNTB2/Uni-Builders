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
        'Two bands of light give this room its character. One frames the bottles behind the bar. The other picks out the uneven face of the tiles below the counter.',
      alt: 'A dining bar with backlit timber shelving, a pale counter and terracotta tiles.',
      details: [
        {
          name: 'Shelves',
          x: 43,
          y: 23,
          text: 'Upright bottles in the centre break the rhythm of the horizontal racks on either side.',
        },
        {
          name: 'Counter',
          x: 76,
          y: 54,
          text: 'The pale counter projects past the tiled face, leaving knee room for the stools and a recess for the strip light.',
        },
        {
          name: 'Tiling',
          x: 62,
          y: 82,
          text: 'The warm colour continues onto the floor. Pale joints trace the staggered pattern between the tiles.',
        },
      ],
    },
    {
      category: 'Residential construction',
      intro:
        'Two pitched roofs meet above a sheltered entrance. The red brick gable gives the house a clear face from the street, with the front door set back beside it.',
      alt: 'A single-storey house with a red brick gable, recessed entry and dark garage door.',
      details: [
        {
          name: 'Gable',
          x: 31,
          y: 40,
          text: 'The roof projects slightly beyond the brickwork. Its shadow draws a fine line along the top of the gable.',
        },
        {
          name: 'Entrance',
          x: 50,
          y: 54,
          text: 'A short return in the wall creates a sheltered approach. Narrow windows mark the turn towards the door.',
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
        'Timber-grain cupboards meet black worktops in this kitchen. Explore three views from the installation.',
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
          text: 'A drinks fridge slips under the counter. Two open shelves connect the wall to the tall glazed cabinet.',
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
        'The upper floor reaches out over the driveway, making a covered entrance below and a deep terrace above. Slide between the photograph and our drawing to follow the edges of the slabs.',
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
    const source = note.src || prints[section].getAttribute('src');
    if (photo.getAttribute('src') !== source) {
      photo.src = source;
      photo.alt = note.alt || project.alt;
      study.classList.toggle('upright', Boolean(note.src));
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
  discuss.addEventListener('click', () => story.close());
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
