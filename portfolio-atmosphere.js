(() => {
  const footer = document.querySelector('.wordmark-footer');
  const time = document.getElementById('footer-local-time');
  const status = document.getElementById('footer-status');
  const formatter = new Intl.DateTimeFormat('pt-BR', {
    timeZone: 'America/Sao_Paulo', hour: '2-digit', minute: '2-digit', hourCycle: 'h23'
  });
  function updateClock() {
    const now = new Date();
    time.textContent = formatter.format(now) + ' BRT';
    time.dateTime = now.toISOString();
  }
  function updateStatus() {
    footer.classList.toggle('is-offline', !navigator.onLine);
    status.textContent = navigator.onLine ? 'Online' : 'Sem conexão';
  }
  updateClock();
  updateStatus();
  setInterval(updateClock, 12000);
  window.addEventListener('online', updateStatus);
  window.addEventListener('offline', updateStatus);

  const backgrounds = [...document.querySelectorAll('main > section[data-theme="light"]')].map(section => {
    const surface = document.createElement('div');
    surface.className = 'section-atmosphere';
    surface.setAttribute('aria-hidden', 'true');
    surface.append(document.createElement('span'));
    section.prepend(surface);
    return { section, layer: surface.firstElementChild };
  });
  const gsap = window.gsap;
  if (!gsap) return;
  gsap.matchMedia().add('(prefers-reduced-motion: no-preference)', () => {
    document.querySelectorAll('.portrait-bloom').forEach(surface => {
      const section = surface.closest('section');
      Array.from(surface.children).forEach((layer, index) => {
        gsap.to(layer, {
          xPercent: index === 1 ? 15 : -11,
          yPercent: index === 1 ? -14 : 12,
          rotation: index === 1 ? 9 : -8,
          scale: 1.15,
          duration: 12 + index * 3,
          ease: 'sine.inOut',
          yoyo: true,
          repeat: -1,
          ...(window.ScrollTrigger ? {
            scrollTrigger: {
              trigger: section,
              start: 'top bottom',
              end: 'bottom top',
              toggleActions: 'play pause resume pause'
            }
          } : {})
        });
      });
    });
    if (!window.ScrollTrigger) return;
    backgrounds.forEach(({section, layer}) => {
      gsap.fromTo(layer, { xPercent: -6, yPercent: -4 }, {
        xPercent: 8, yPercent: 7, ease: 'none',
        scrollTrigger: { trigger: section, start: 'top bottom', end: 'bottom top', scrub: 1 }
      });
    });
    gsap.from('.footer-wordmark', {
      yPercent: 58, opacity: 0, duration: 1.05, ease: 'power3.out',
      scrollTrigger: { trigger: '.footer-wordmark-frame', start: 'top 93%', once: true },
      clearProps: 'transform,opacity'
    });
  });
})();
