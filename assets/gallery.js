// Opens a video card in a full-window player. Without JavaScript the card is a plain link to the video file.
const dialog = document.querySelector('#player');
if (dialog && dialog.showModal) {
  const video = dialog.querySelector('video');
  const title = dialog.querySelector('h2');
  let opener = null;

  const open = (card, from) => {
    const link = card.querySelector('.video-open');
    // the roof fight exists in two shapes: the wide one for wide screens, the tall one for a phone held upright
    const wide = link.dataset.wide && window.matchMedia('(orientation: landscape)').matches;
    opener = from;
    title.textContent = card.querySelector('h3').firstChild.textContent.trim();
    video.setAttribute('aria-label', title.textContent);
    video.poster = (wide && link.dataset.widePoster) || link.querySelector('img').currentSrc || '';
    video.src = wide ? link.dataset.wide : link.getAttribute('href');
    dialog.showModal();
    video.play().catch(() => { /* the visitor presses play */ });
  };

  document.querySelectorAll('[data-video]').forEach((card) => {
    card.querySelectorAll('.video-open, .video-link').forEach((a) => a.addEventListener('click', (e) => {
      if (e.metaKey || e.ctrlKey || e.shiftKey) return;
      e.preventDefault();
      open(card, e.currentTarget);
    }));
  });
  dialog.querySelector('.player-close').addEventListener('click', () => dialog.close());
  dialog.addEventListener('close', () => {
    video.pause();
    video.removeAttribute('src');
    video.load();
    if (opener) opener.focus({ preventScroll: true });
  });
}
