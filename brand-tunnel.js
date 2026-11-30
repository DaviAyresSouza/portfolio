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
  const last = brands.length - 1;
  const projects = new Map((window.PORTFOLIO_SELECTED_PROJECTS || []).map(project => [project.id, project]));
  const clamp = value => Math.max(0, Math.min(last, value));
  let current = 0;
  let target = 0;
  let lastFrame = 0;
  let drag;
  let ignoreClickUntil = 0;
  let focusCard = false;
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
    const media = projects.get(brand.projects[0])?.media?.[0];
    const cover = new Image();
    cover.alt = '';
    cover.draggable = false;
    cover.loading = 'lazy';
    cover.decoding = 'async';
    cover.addEventListener('load', () => {
      const ratio = cover.naturalWidth / cover.naturalHeight;
      button.style.setProperty('--cover-ratio', Math.min(2.5, Math.max(.48, ratio)));
      button.classList.toggle('is-portrait', ratio < .75);
      cover.classList.add('is-ready');
    }, { once: true });
    const source = media?.poster || (media?.type?.startsWith('image/') && media.data);
    if (source) cover.src = source;
    image.append(cover);
    title.className = 'tunnel-card-title';
    title.textContent = brand.name;
    count.className = 'tunnel-card-count';
    count.textContent = brand.projects.length === 1 ? '1 projeto' : brand.projects.length + ' projetos';
    button.append(image, title, count);
    button.addEventListener('click', () => {
      if (performance.now() < ignoreClickUntil) return;
      button.dispatchEvent(new CustomEvent('portfolio:open-brand', {
        bubbles: true,
        detail: { brand: brand.name, trigger: button }
      }));
    });
    stage.append(button);
    return button;
  });

  function scrollRange() {
    return Math.max(1, section.offsetHeight - screen.offsetHeight);
  }

  function readScroll() {
    if (!motion.matches && !drag?.horizontal) {
      target = clamp(-section.getBoundingClientRect().top * last / scrollRange());
    }
  }

  function paint(time = performance.now()) {
    frame = 0;
    const elapsed = Math.min(48, Math.max(10, time - lastFrame));
    lastFrame = time;
    const difference = target - position;
    position = motion.matches || Math.abs(difference) < .004 ? target :
      position + difference * (1 - Math.exp(-elapsed / (drag?.horizontal ? 38 : 96)));
    const index = Math.round(position);
    const width = stage.clientWidth;
    const height = stage.clientHeight;
    const moving = Math.abs(position - target) > .004;
    stage.style.setProperty('--card-height', Math.max(75, Math.min(400, height * .85 - 52)) + 'px');
    if (current !== index || !label.textContent) {
      current = index;
      label.textContent = brands[index].name;
      prev.disabled = index === 0;
      next.disabled = index === cards.length - 1;
    }
    cards.forEach((card, i) => {
      const offset = i - position;
      const distance = Math.abs(offset);
      const shown = motion.matches ? i === index : offset > -1.12 && offset < 9.4;
      card.style.visibility = shown ? 'visible' : 'hidden';
      card.tabIndex = i === index ? 0 : -1;
      if (i === index) card.setAttribute('aria-current', 'true');
      else card.removeAttribute('aria-current');
      if (!shown) return;
      if (motion.matches) {
        card.style.transform = 'translate(-50%, -50%)';
        card.style.opacity = 1;
        card.style.zIndex = 20;
        return;
      }
      const theta = offset * .91 + position * .3 - .7;
      const diverge = 1 - Math.exp(-distance * 2.25);
      const spread = compact.matches ? .94 : 1;
      const perspective = 1 / (1 + distance * .4);
      const x = Math.cos(theta) * width * .42 * spread * diverge;
      const y = Math.sin(theta) * height * .36 * diverge - distance * 3;
      const spin = Math.sin(theta) * 26 * diverge;
      const tilt = Math.cos(theta) * 25 * diverge;
      const bank = Math.sin(theta) * 16 * diverge;
      const passed = offset < 0 ? Math.min(1, -offset * .94) : 0;
      const scale = offset < 0 ? 1 + passed * .42 : perspective;
      card.style.transform = `translate(-50%, -50%) translate3d(${x}px, ${y}px, 0) rotateZ(${bank}deg) rotateY(${spin}deg) rotateX(${tilt}deg) scale(${scale})`;
      const fade = Math.min(1, Math.max(0, (9.4 - offset) / 1.7));
      card.style.opacity = fade * Math.max(0, (1 - passed) * (1 - Math.max(0, distance - 1) * .082));
      card.style.zIndex = i === index ? 25 : 20 - Math.round(distance * 2);
    });
    if (moving && visible) queuePaint();
    if (focusCard && !moving) {
      focusCard = false;
      cards[index].focus({ preventScroll: true });
    }
  }

  function queuePaint() {
    if (!frame) frame = requestAnimationFrame(paint);
  }

  function navigate(destination) {
    target = clamp(destination);
    if (!motion.matches) {
      const top = scrollY + section.getBoundingClientRect().top;
      window.scrollTo({ top: top + scrollRange() * target / last, behavior: 'instant' });
    }
    queuePaint();
  }

  function step(direction) {
    navigate(Math.round(target) + direction);
  }

  prev.addEventListener('click', () => step(-1));
  next.addEventListener('click', () => step(1));
  section.addEventListener('keydown', event => {
    if (!['ArrowLeft', 'ArrowRight'].includes(event.key)) return;
    event.preventDefault();
    focusCard = stage.contains(document.activeElement);
    step(event.key === 'ArrowRight' ? 1 : -1);
  });

  stage.addEventListener('pointerdown', event => {
    if (!event.isPrimary || event.pointerType !== 'touch') return;
    drag = { id: event.pointerId, x: event.clientX, y: event.clientY, origin: target, horizontal: false };
  });
  stage.addEventListener('pointermove', event => {
    if (drag?.id !== event.pointerId) return;
    const dx = event.clientX - drag.x;
    const dy = event.clientY - drag.y;
    if (!drag.horizontal) {
      if (Math.abs(dx) < 9 || Math.abs(dx) < Math.abs(dy) * 1.2) return;
      drag.horizontal = true;
      stage.setPointerCapture(event.pointerId);
    }
    if (!motion.matches) {
      target = clamp(drag.origin - dx / Math.max(105, stage.clientWidth * .42));
      queuePaint();
    }
  });

  function finishDrag(event) {
    if (drag?.id !== event.pointerId) return;
    const { horizontal, origin, x } = drag;
    drag = undefined;
    if (!horizontal) return;
    ignoreClickUntil = performance.now() + 400;
    const dx = event.clientX - x;
    const start = Math.round(origin);
    const direction = dx < 0 ? 1 : -1;
    const destination = event.type === 'pointerup' && Math.abs(dx) > 36 ?
      (motion.matches ? start + direction :
        direction > 0 ? Math.max(start + 1, Math.round(target)) : Math.min(start - 1, Math.round(target))) : start;
    navigate(destination);
  }

  stage.addEventListener('pointerup', finishDrag);
  stage.addEventListener('pointercancel', finishDrag);
  stage.addEventListener('lostpointercapture', finishDrag);

  window.addEventListener('scroll', () => {
    if (!visible) return;
    readScroll();
    queuePaint();
  }, { passive: true });
  window.addEventListener('resize', () => { readScroll(); queuePaint(); });
  motion.addEventListener('change', () => { readScroll(); queuePaint(); });
  if ('IntersectionObserver' in window) {
    new IntersectionObserver(([entry]) => {
      visible = entry.isIntersecting;
      if (visible) {
        readScroll();
        queuePaint();
      }
    }).observe(section);
  } else {
    visible = true;
  }
  section.hidden = false;
  readScroll();
  position = target;
  paint();
  const landingSection = [section, document.querySelector('#motion-reel')]
    .find(element => element && '#' + element.id === location.hash);
  if (landingSection) {
    requestAnimationFrame(() => {
      landingSection.scrollIntoView({ behavior: 'instant' });
      readScroll();
      position = target;
      queuePaint();
    });
  }
})();
