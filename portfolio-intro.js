(() => {
  const root = document.documentElement;
  const loader = document.querySelector('.loader');
  if (!root.classList.contains('intro-pending')) {
    loader.remove();
    return;
  }

  const name = loader.querySelector('.intro-name');
  const letters = Array.from(name.textContent, character => {
    const letter = document.createElement('span');
    letter.className = 'intro-letter';
    letter.textContent = character;
    return letter;
  });
  name.replaceChildren(...letters);
  const gsap = window.gsap;
  gsap?.fromTo(letters, { y: 34, scaleY: .72, filter: 'blur(8px)', opacity: 0 }, {
    y: 0, scaleY: 1, filter: 'blur(0px)', opacity: 1, duration: .58, stagger: .036, ease: 'power3.out'
  });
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
    if (gsap) {
      gsap.timeline()
        .to(letters, { x: index => index % 2 ? 3 : -3, opacity: .25, duration: .035, stagger: .012 })
        .to(letters, { x: 0, opacity: 1, duration: .055 }, .13)
        .to(letters, { scaleY: .045, filter: 'blur(3px)', opacity: 0, duration: .155, ease: 'power3.in' }, .19);
    }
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
