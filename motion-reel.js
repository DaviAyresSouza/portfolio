(() => {
  const reel = document.querySelector('#motion-reel');
  const ids = ['bow-gta', 'flash-anuncio', 'watertech-video-tecnico', 'feijoada-casa-criancas', 'pizza-preparo'];
  const catalog = window.PORTFOLIO_SELECTED_PROJECTS || [];
  const projects = ids.map(id => catalog.find(project => project.id === 'selecionado-' + id)).filter(Boolean);
  if (!reel || projects.length < 3) return;

  const stage = reel.querySelector('.reel-stage');
  const label = reel.querySelector('.reel-current');
  const reduce = matchMedia('(prefers-reduced-motion: reduce)');
  let active = 0;
  let visible = false;
  let activePlayer;
  let resume = true;
  let frame = 0;
  let dragStart;
  let ignoreClickUntil = 0;
  let position = 0;
  let target = 0;
  let lastFrame = 0;

  const cards = projects.map((project, index) => {
    const card = document.createElement('div');
    card.className = 'reel-card';
    const button = document.createElement('button');
    button.type = 'button';
    button.className = 'reel-select';
    button.setAttribute('aria-label', 'Selecionar: ' + project.title);
    const image = new Image();
    image.alt = '';
    image.draggable = false;
    image.loading = 'lazy';
    image.src = project.media[0].poster;
    const title = document.createElement('mark');
    title.textContent = project.title;
    card.append(image, title, button);
    button.addEventListener('click', () => {
      if (performance.now() < ignoreClickUntil) return;
      select(index);
    });
    stage.append(card);
    return card;
  });

  function syncPreview() {
    const playingArea = visible && !document.hidden && !document.querySelector('dialog[open]');
    if (!playingArea) {
      if (activePlayer?.video && !activePlayer.video.paused) {
        resume = true;
        activePlayer.video.pause();
      }
      return;
    }
    if (!activePlayer) {
      const project = projects[active];
      activePlayer = window.createInlineVideo(project.media[0], project.title);
      cards[active].append(activePlayer.node);
      resume = !reduce.matches;
    }
    if (resume) {
      resume = false;
      activePlayer.video.play().catch(() => {});
    }
  }

  function wrap(value) {
    const length = cards.length;
    return ((value + length / 2) % length + length) % length - length / 2;
  }

  function paint(time = performance.now()) {
    frame = 0;
    const elapsed = Math.min(48, Math.max(10, time - lastFrame));
    lastFrame = time;
    const difference = target - position;
    position = reduce.matches || Math.abs(difference) < .005 ? target :
      position + difference * (1 - Math.exp(-elapsed / 112));
    cards.forEach((card, index) => {
      const step = wrap(index - position);
      const distance = Math.abs(step);
      const edgeFade = Math.min(1, Math.max(0, (cards.length / 2 - distance) * 3));
      card.style.setProperty('--step', step);
      card.style.setProperty('--drop', distance * 14 + 'px');
      card.style.setProperty('--depth', distance * -105 + 'px');
      card.style.setProperty('--angle', step * -13 + 'deg');
      card.style.setProperty('--scale', 1 - distance * .071);
      card.style.setProperty('--layer', 30 - Math.round(distance * 10));
      card.style.setProperty('--light', 1 - distance * .18);
      card.style.setProperty('--reel-opacity', edgeFade);
      card.style.pointerEvents = edgeFade < .08 ? 'none' : '';
    });
    if (Math.abs(position - target) > .005) {
      frame = requestAnimationFrame(paint);
    } else {
      position = target = active;
    }
  }

  function render() {
    cards.forEach((card, index) => {
      card.classList.toggle('is-current', index === active);
      const button = card.querySelector('.reel-select');
      button.hidden = index === active;
      button.tabIndex = -1;
    });
    const counter = document.createElement('span');
    counter.textContent = String(active + 1).padStart(2, '0') + ' / ' + String(cards.length).padStart(2, '0');
    label.replaceChildren(document.createTextNode(projects[active].title), counter);
    syncPreview();
  }

  function select(index) {
    const delta = wrap(index - active);
    if (!delta) return;
    target += delta;
    activePlayer?.dispose();
    activePlayer = undefined;
    active = (index + cards.length) % cards.length;
    render();
    if (!frame) frame = requestAnimationFrame(paint);
  }

  reel.querySelector('[data-reel-prev]').addEventListener('click', () => select(active - 1));
  reel.querySelector('[data-reel-next]').addEventListener('click', () => select(active + 1));
  reel.addEventListener('keydown', event => {
    if (event.target.closest('video, input, .inline-video') || (event.key !== 'ArrowLeft' && event.key !== 'ArrowRight')) return;
    event.preventDefault();
    select(active + (event.key === 'ArrowRight' ? 1 : -1));

  });
  stage.addEventListener('pointerdown', event => {
    dragStart = event.pointerType === 'touch' && !event.target.closest('.inline-video') ? { x: event.clientX, y: event.clientY } : null;
  });
  stage.addEventListener('pointercancel', () => { dragStart = null; });
  stage.addEventListener('pointerup', event => {
    if (!dragStart) return;
    const dx = event.clientX - dragStart.x;
    const dy = event.clientY - dragStart.y;
    dragStart = null;
    if (Math.abs(dx) > 44 && Math.abs(dx) > Math.abs(dy) * 1.3) {
      ignoreClickUntil = performance.now() + 450;
      select(active + (dx < 0 ? 1 : -1));
    }
  });
  new IntersectionObserver(([entry]) => {
    visible = entry.isIntersecting;
    syncPreview();
  }, { threshold: .2 }).observe(stage);
  document.addEventListener('visibilitychange', syncPreview);
  reduce.addEventListener('change', () => {
    syncPreview();
    if (!frame) frame = requestAnimationFrame(paint);
  });
  document.querySelectorAll('dialog').forEach(dialog => {
    new MutationObserver(syncPreview).observe(dialog, { attributes: true, attributeFilter: ['open'] });
  });
  reel.hidden = false;
  render();
  paint();
})();
