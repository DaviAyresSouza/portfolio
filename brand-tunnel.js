(() => {
  const brands = window.PORTFOLIO_BRANDS;
  if (!brands?.length) return;
  const section = document.querySelector('#marcas');
  const screen = section.querySelector('.tunnel-screen');
  const stage = section.querySelector('.tunnel-stage');
  const label = section.querySelector('.tunnel-current');
  const prev = section.querySelector('[data-tunnel-prev]');
  const next = section.querySelector('[data-tunnel-next]');
  const motion = matchMedia('(prefers-reduced-motion: reduce)');
  const compact = matchMedia('(max-width: 700px)');
  let current = 0;
  let position = 0;
  let visible = false;
  let frame = 0;

  const cards = brands.map(brand => {
    const button = document.createElement('button');
    const image = document.createElement('span');
    const title = document.createElement('span');
    const count = document.createElement('span');
    button.type = 'button';
    button.className = 'tunnel-card';
    image.className = 'tunnel-card-image';
    image.setAttribute('aria-hidden', 'true');
    image.style.backgroundPosition = (brand.cover % 5) * 25 + '% ' + (Math.floor(brand.cover / 5) * 100 / 3) + '%';
    title.className = 'tunnel-card-title';
    title.textContent = brand.name;
    count.className = 'tunnel-card-count';
    count.textContent = brand.projects.length === 1 ? '1 projeto' : brand.projects.length + ' projetos';
    button.append(image, title, count);
    button.addEventListener('click', () => {
      button.dispatchEvent(new CustomEvent('portfolio:open-brand', {
        bubbles: true,
        detail: { brand: brand.name, trigger: button }
      }));
    });
    stage.append(button);
    return button;
  });

  function paint() {
    frame = 0;
    const width = stage.clientWidth;
    const height = stage.clientHeight;
    const range = Math.max(1, section.offsetHeight - screen.offsetHeight);
    const progress = motion.matches ? position / (brands.length - 1) :
      Math.max(0, Math.min(1, -section.getBoundingClientRect().top / range));
    position = progress * (brands.length - 1);
    const index = Math.round(position);
    if (current !== index || !label.textContent) {
      current = index;
      label.textContent = brands[index].name;
      prev.disabled = index === 0;
      next.disabled = index === cards.length - 1;
    }
    section.style.setProperty('--tunnel-progress', progress);
    cards.forEach((card, i) => {
      const offset = i - position;
      const distance = Math.abs(offset);
      const shown = motion.matches ? i === index : offset > -1.12 && offset < 9.4;
      card.style.visibility = shown ? 'visible' : 'hidden';
      card.tabIndex = i === index ? 0 : -1;
      card.toggleAttribute('aria-current', i === index);
      if (!shown) return;
      if (motion.matches) {
        card.style.transform = 'translate(-50%, -50%)';
        card.style.opacity = 1;
        card.style.zIndex = 20;
        return;
      }
      const theta = offset * .91 + position * .3 - .7;
      const diverge = 1 - Math.exp(-distance * 2.25);
      const spread = compact.matches ? .65 : 1;
      const perspective = 1 / (1 + distance * .34);
      const x = Math.cos(theta) * width * .42 * spread * diverge;
      const y = Math.sin(theta) * height * .36 * diverge - distance * 3;
      const spin = Math.sin(theta) * 26 * diverge;
      const tilt = Math.cos(theta) * 25 * diverge;
      const bank = Math.sin(theta) * 16 * diverge;
      const passed = offset < 0 ? Math.min(1, -offset * .94) : 0;
      const scale = offset < 0 ? 1 + passed * .42 : perspective;
      card.style.transform = `translate(-50%, -50%) translate3d(${x}px, ${y}px, 0) rotateZ(${bank}deg) rotateY(${spin}deg) rotateX(${tilt}deg) scale(${scale})`;
      card.style.opacity = Math.max(0, (1 - passed) * (1 - Math.max(0, distance - 1) * .095));
      card.style.zIndex = i === index ? 25 : 20 - Math.round(distance * 2);
    });
  }

  function queuePaint() {
    if (!frame) frame = requestAnimationFrame(paint);
  }

  function step(direction) {
    const destination = Math.max(0, Math.min(brands.length - 1, current + direction));
    if (motion.matches) {
      position = destination;
      paint();
      return;
    }
    const range = section.offsetHeight - screen.offsetHeight;
    const top = scrollY + section.getBoundingClientRect().top;
    window.scrollTo({ top: top + range * destination / (brands.length - 1), behavior: 'instant' });
    paint();
  }

  prev.addEventListener('click', () => step(-1));
  next.addEventListener('click', () => step(1));
  section.addEventListener('keydown', event => {
    if (!['ArrowLeft', 'ArrowRight'].includes(event.key)) return;
    event.preventDefault();
    const refocus = stage.contains(document.activeElement);
    step(event.key === 'ArrowRight' ? 1 : -1);
    if (refocus) cards[current].focus({ preventScroll: true });
  });
  window.addEventListener('scroll', () => { if (visible) queuePaint(); }, { passive: true });
  window.addEventListener('resize', queuePaint);
  motion.addEventListener('change', queuePaint);
  if ('IntersectionObserver' in window) {
    new IntersectionObserver(([entry]) => {
      visible = entry.isIntersecting;
      if (visible) queuePaint();
    }).observe(section);
  } else {
    visible = true;
  }
  section.hidden = false;
  paint();
  const landingSection = [section, document.querySelector('#motion-reel')]
    .find(element => element && '#' + element.id === location.hash);
  if (landingSection) {
    requestAnimationFrame(() => {
      landingSection.scrollIntoView({ behavior: 'instant' });
      queuePaint();
    });
  }
})();
