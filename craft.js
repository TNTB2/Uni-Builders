'use strict';
(() => {
  const guide = document.querySelector('#scope .craft');
  if (!guide) return;
  const choices = guide.querySelector('.craft-picks');
  const buttons = Array.from(choices.children);
  const photos = guide.querySelectorAll('figure');
  const notes = guide.querySelectorAll('.craft-notes p');
  function select(index) {
    buttons.forEach((button, i) => {
      const active = index === i;
      button.setAttribute('aria-pressed', String(active));
      photos[i].setAttribute('aria-hidden', String(!active));
      notes[i].hidden = !active;
    });
  }
  buttons.forEach((button, i) => {
    button.addEventListener('click', () => select(i));
    button.addEventListener('keydown', (e) => {
      if (e.ctrlKey || e.shiftKey || e.altKey || e.metaKey) return;
      const jump = { ArrowLeft: -1, ArrowRight: 1 }[e.key];
      if (!jump) return;
      e.preventDefault();
      const next = (buttons.length + i + jump) % buttons.length;
      select(next);
      buttons[next].focus({ preventScroll: true });
    });
  });
  select(0);
  choices.hidden = false;
  guide.classList.add('interactive');
})();
