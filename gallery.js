// Keep the gallery in the same order for mouse, touch and keyboard navigation.
(() => {
  const album = document.querySelector('#album');
  if (!album) return;
  const choices = [...album.querySelectorAll('[data-collection]')];
  const cards = [...album.querySelectorAll('[data-photo]')];
  const reduced = matchMedia('(prefers-reduced-motion: reduce)');
  function select(choice, animate = false) {
    const filter = choice.dataset.collection;
    choices.forEach((button) => button.setAttribute('aria-pressed', String(button === choice)));
    const group = cards.filter((card) => !filter || card.dataset.subject === filter);
    cards.forEach((card) => {
      card.hidden = !group.includes(card);
      card.classList.remove('first-image', 'lead-image', 'wide-image', 'last-image');
    });
    group[0].classList.add('first-image');
    if (group.length > 4) group[0].classList.add('lead-image');
    const paired = [0, 4, 2][group.length % 3];
    if (paired) group.slice(-paired).forEach((card) => card.classList.add('wide-image'));
    if (group.length % 2 === 0) group[group.length - 1].classList.add('last-image');
    album.scrollTop = 0;
    album.querySelector('.result-count').textContent = group.length + ' photos';
    if (animate && !reduced.matches)
      album.querySelector('.thumbs').animate(
        [
          { opacity: 0.38, transform: 'translateY(8px)' },
          { opacity: 1, transform: 'none' },
        ],
        { duration: 325, easing: 'cubic-bezier(.2,.74,.18,1)' },
      );
  }
  choices.forEach((button) => button.addEventListener('click', () => select(button, true)));
  document.querySelector('[data-gallery]')?.addEventListener('click', () => select(choices[0]));
  select(choices[0]);
})();

// Portrait phones have room below the photograph for a small, directly selectable strip.
(() => {
  const viewer = document.querySelector('#photo-dialog');
  const ribbon = viewer?.querySelector('.photo-ribbon');
  if (!ribbon) return;
  const slots = Array.from({ length: 5 }, () => {
    const button = document.createElement('button');
    button.type = 'button';
    const thumb = new Image();
    thumb.alt = '';
    button.append(thumb);
    ribbon.append(button);
    button.addEventListener('click', () => {
      const image = document.querySelector('#album [data-photo="' + button.dataset.target + '"]');
      image?.click();
    });
    return button;
  });
  viewer.addEventListener('photochange', ({ detail: { photos, index } }) => {
    const start = Math.max(0, Math.min(index - 2, photos.length - slots.length));
    slots.forEach((button, i) => {
      const photo = photos[start + i];
      button.hidden = !photo;
      if (!photo) return;
      button.firstElementChild.src = photo.src;
      button.dataset.target = photo.parentElement.dataset.photo;
      button.setAttribute('aria-label', photo.parentElement.getAttribute('aria-label'));
      if (start + i === index) button.setAttribute('aria-current', 'true');
      else button.removeAttribute('aria-current');
    });
  });
})();
