(() => {
  const root = document.documentElement;
  const loader = document.querySelector('.loader');
  if (!root.classList.contains('intro-pending')) {
    loader.remove();
    return;
  }

  const portrait = document.querySelector('.hero-photo img');
  const delay = time => new Promise(resolve => setTimeout(resolve, time));
  const portraitReady = portrait.decode ? portrait.decode().catch(() => {}) :
    portrait.complete ? Promise.resolve() :
      new Promise(resolve => {
        portrait.addEventListener('load', resolve, { once: true });
        portrait.addEventListener('error', resolve, { once: true });
      });

  function reveal() {
    if (!root.classList.contains('intro-pending')) return;
    root.classList.replace('intro-pending', 'intro-revealing');
    setTimeout(() => {
      loader.remove();
      root.classList.remove('intro-revealing');
    }, 1850);
  }

  Promise.all([delay(1050), Promise.race([portraitReady, delay(1900)])]).then(reveal);
  window.addEventListener('hashchange', reveal, { once: true });
})();

if (matchMedia('(hover:hover) and (pointer:fine)').matches) {
  const nav = document.querySelector('.nav');
  let cursorPoint;

  function updateNavCursor() {
    if (!cursorPoint) return;
    const surface = document.elementsFromPoint(...cursorPoint).find(el => el.matches('[data-theme]'));
    nav.classList.toggle('nav-light-surface', surface?.dataset.theme === 'light');
  }

  nav.addEventListener('pointermove', event => {
    cursorPoint = [event.clientX, event.clientY];
    updateNavCursor();
  }, { passive: true });
  nav.addEventListener('pointerleave', () => { cursorPoint = undefined; });
  window.addEventListener('scroll', updateNavCursor, { passive: true });
}
