(() => {
  const brands = window.PORTFOLIO_BRANDS;
  if (!brands?.length) return;
  const section = document.querySelector('#marcas');
  const screen = section.querySelector('.tunnel-screen');
  const gallery = document.getElementById('browse-dialog');
  const stage = section.querySelector('.tunnel-stage');
  const label = section.querySelector('.tunnel-current');
  const counter = section.querySelector('.tunnel-position');
  const open = section.querySelector('.tunnel-open');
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
  let opening = false;
  let position = 0;
  let visible = false;
  let frame = 0;
  const orbit = { angle: 0 };
  let orbitTween;
  const metal = window.createCardMetal();

  const cards = brands.map(brand => {
    const button = document.createElement('button');
    const image = document.createElement('span');
    button.type = 'button';
    button.className = 'tunnel-card';
    button.setAttribute('aria-haspopup', 'dialog');
    button.setAttribute('aria-label', 'Ver projetos de ' + brand.name);
    image.className = 'tunnel-card-image';
    image.setAttribute('aria-hidden', 'true');

    const media = projects.get(brand.projects[0])?.media?.[0];
    const source = brand.cover ? 'assets/brand-cards/' + brand.cover + '.webp' : media?.poster;
    const cover = new Image();
    cover.alt = '';
    cover.draggable = false;
    cover.loading = 'lazy';
    cover.decoding = 'async';
    if (source) cover.src = source;
    image.classList.toggle('is-project-preview', !brand.cover);

    const reflection = document.createElement('span');
    reflection.className = 'tunnel-metal-reflection';
    if (brand.cover) reflection.style.setProperty('--metal-art', 'url("' + source + '")');
    image.append(cover, reflection);
    button.append(image);

    const hover = { scale: 1, lift: 0 };
    button.hoverShape = hover;
    function animateHover(active) {
      if (motion.matches) return;
      button.classList.toggle('is-metal-hover', active);
      window.gsap?.to(hover, {
        scale: active ? 1.065 : 1,
        lift: active ? 1 : 0,
        duration: active ? .52 : .35,
        ease: 'power2.out',
        overwrite: true,
        onUpdate: queuePaint
      });
    }
    function moveReflection(event) {
      if (event.pointerType === 'touch' || motion.matches || drag?.horizontal) return;
      const bounds = image.getBoundingClientRect();
      if (!bounds.width || !bounds.height) return;
      const x = Math.max(0, Math.min(1, (event.clientX - bounds.left) / bounds.width));
      const y = Math.max(0, Math.min(1, (event.clientY - bounds.top) / bounds.height));
      if (!metal.move(reflection, x, y)) {
        reflection.style.setProperty('--metal-x', x * 100 + '%');
        reflection.style.setProperty('--metal-y', y * 100 + '%');
        reflection.classList.add('metal-fallback');
      }
    }
    button.addEventListener('pointerenter', event => {
      if (event.pointerType === 'touch') return;
      moveReflection(event);
      animateHover(true);
    });
    button.addEventListener('pointermove', moveReflection, { passive: true });
    button.addEventListener('pointerleave', () => {
      animateHover(false);
      metal.leave(reflection);
    });
    button.addEventListener('click', event => {
      if (!event.detail || performance.now() >= ignoreClickUntil) openBrand(button, brand, button);
    });
    stage.append(button);
    return button;
  });

  async function openBrand(card, brand, trigger) {
    if (opening) return;
    opening = true;
    try {
      if (!motion.matches && card.animate && getComputedStyle(card).visibility === 'visible') {
        const box = card.getBoundingClientRect();
        const rect = screen.getBoundingClientRect();
        if (box.width && box.height) {
          const copy = card.cloneNode(true);
          copy.classList.remove('is-metal-hover');
          copy.classList.add('tunnel-card-flight');
          copy.setAttribute('aria-hidden', 'true');
          copy.tabIndex = -1;
          copy.style.cssText += `left:${box.left}px;top:${box.top}px;width:${box.width}px;height:${box.height}px;transform:none;opacity:1;visibility:visible;z-index:110`;
          document.body.append(copy);
          screen.classList.add('is-opening');
          const x = rect.left + rect.width * (compact.matches ? .5 : .33) - box.left - box.width / 2;
          const y = Math.max(0, rect.top) + rect.height * (compact.matches ? .42 : .49) - box.top - box.height / 2;
          const scale = Math.min(compact.matches ? 1.5 : 1.85, innerWidth * .74 / box.width, innerHeight * .65 / box.height);
          try {
            await copy.animate([
              { transform: 'translate3d(0,0,0) scale(1)' },
              { transform: `translate3d(${x}px,${y}px,0) scale(${scale})` }
            ], { duration: 440, easing: 'cubic-bezier(.2,.72,.2,1)', fill: 'forwards' }).finished;
          } finally {
            copy.remove();
            screen.classList.remove('is-opening');
          }
        }
      }
    } catch {
      // A canceled visual transition still opens the gallery.
    } finally {
      opening = false;
      trigger.dispatchEvent(new CustomEvent('portfolio:open-brand', {
        bubbles: true,
        detail: { brand: brand.name, trigger }
      }));
    }
  }

  open.addEventListener('click', () => openBrand(cards[current], brands[current], open));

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
      position + difference * (1 - Math.exp(-elapsed / (drag?.horizontal ? 94 : 235)));
    const index = Math.round(position);
    const width = stage.clientWidth;
    const height = stage.clientHeight;
    const moving = Math.abs(position - target) > .004;
    stage.style.setProperty('--card-height', Math.max(75, Math.min(340, height * (compact.matches ? .43 : .49))) + 'px');
    if (current !== index || !label.textContent) {
      current = index;
      label.textContent = brands[index].name;
      counter.textContent = String(index + 1).padStart(2, '0') + ' / ' + String(cards.length).padStart(2, '0');
      prev.disabled = index === 0;
      next.disabled = index === cards.length - 1;
    }
    cards.forEach((card, i) => {
      const offset = ((i - position + 1.7 + cards.length) % cards.length) - 1.7;
      const shown = motion.matches ? i === index : offset > -1.7 && offset < 12;
      card.style.visibility = shown ? 'visible' : 'hidden';
      card.tabIndex = i === index ? 0 : -1;
      if (i === index) card.setAttribute('aria-current', 'true');
      else card.removeAttribute('aria-current');
      if (!shown) return;
      if (motion.matches) {
        card.style.transform = 'translate(-50%, -50%)';
        card.style.opacity = 1;
        card.style.zIndex = 20;
        card.style.pointerEvents = '';
        return;
      }

      // Cards share a helical path. Progress moves the camera along its axis.
      const angle = (compact.matches ? -2.23 : -2.65) - offset * .64 + orbit.angle;
      const spread = 1 + Math.max(0, Math.min(offset, 6)) * .055;
      const radiusX = width * (compact.matches ? .29 : .34) * spread;
      const radiusY = height * .31 * spread;
      const x = Math.cos(angle) * radiusX;
      const y = Math.sin(angle) * radiusY;
      const z = -offset * (compact.matches ? 174 : 148);
      const yaw = -Math.cos(angle) * 28;
      const pitch = Math.sin(angle) * 18;
      const bank = Math.sin(angle + .6) * 19;
      const nearFade = offset < 0 ? Math.max(0, 1 + offset / 1.15) : 1;
      const farFade = Math.max(0, 1 - Math.max(0, offset - 4) / 8);
      const opacity = nearFade * farFade;
      const { scale, lift } = card.hoverShape;
      card.style.transform = `translate3d(${x}px,${y}px,${z}px) translate(-50%,-50%) rotateZ(${bank}deg) rotateY(${yaw - lift * 14}deg) rotateX(${pitch + lift * 9}deg) scale(${scale})`;
      card.style.opacity = opacity;
      card.style.pointerEvents = opacity > .28 ? '' : 'none';
      card.style.zIndex = lift > .06 ? 100 : Math.round(50 - offset * 3);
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
    if (!event.isPrimary || event.button !== 0 || opening) return;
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
      target = clamp(drag.origin - dx / Math.max(150, stage.clientWidth * .62));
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

  window.addEventListener('pointerup', finishDrag);
  window.addEventListener('pointercancel', finishDrag);
  stage.addEventListener('lostpointercapture', event => {
    if (event.target === stage) finishDrag(event);
  });

  window.addEventListener('scroll', () => {
    if (!visible || opening || gallery.open) return;
    readScroll();
    queuePaint();
  }, { passive: true });
  window.addEventListener('resize', () => { readScroll(); queuePaint(); });
  function syncOrbit() {
    if (!window.gsap) return;
    orbitTween ??= window.gsap.to(orbit, { angle: Math.PI * 2, duration: 65, repeat: -1, ease: 'none', paused: true, onUpdate: queuePaint });
    orbitTween.paused(!visible || motion.matches || gallery.open || document.hidden);
    if (motion.matches) {
      orbit.angle = 0;
      cards.forEach(card => {
        card.classList.remove('is-metal-hover');
        metal.leave(card.querySelector('.tunnel-metal-reflection'));
        window.gsap.killTweensOf(card.hoverShape);
        window.gsap.set(card.hoverShape, { scale: 1, lift: 0 });
      });
    }
  }
  document.addEventListener('visibilitychange', syncOrbit);
  gallery.addEventListener('close', syncOrbit);
  new MutationObserver(syncOrbit).observe(gallery, { attributes: true, attributeFilter: ['open'] });
  motion.addEventListener('change', () => { syncOrbit(); readScroll(); queuePaint(); });
  if ('IntersectionObserver' in window) {
    new IntersectionObserver(([entry]) => {
      visible = entry.isIntersecting;
      syncOrbit();
      if (visible) {
        readScroll();
        queuePaint();
      }
    }).observe(section);
  } else {
    visible = true;
    syncOrbit();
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
