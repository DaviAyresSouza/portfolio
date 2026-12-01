(() => {
  const gsap = window.gsap;
  const motion = matchMedia('(prefers-reduced-motion: reduce)');
  const controls = 'button, summary, [data-interactive-link], a.underlink, .manage-actions label';
  const mediaControls = '.project-button, .reel-card, .tunnel-card';
  const layers = new WeakMap();

  function setupControl(control) {
    if (layers.has(control)) return;
    const circle = document.createElement('span');
    circle.className = 'interaction-fill';
    circle.setAttribute('aria-hidden', 'true');
    const media = control.matches(mediaControls);
    const compact = media || control.matches('.menu-toggle, .dialog-close, .reel-arrow, .tunnel-controls button, .modal-navigation button, summary');
    control.classList.add(media ? 'interaction-media' : compact ? 'interaction-compact' : 'interaction-pill');
    control.prepend(circle);
    if (!compact && !control.querySelector('.ui-icon')) {
      const arrow = document.createElementNS('http://www.w3.org/2000/svg', 'svg');
      arrow.setAttribute('class', 'ui-icon interaction-arrow');
      arrow.setAttribute('aria-hidden', 'true');
      arrow.setAttribute('focusable', 'false');
      const use = document.createElementNS('http://www.w3.org/2000/svg', 'use');
      use.setAttribute('href', 'assets/ui-icons.svg#next');
      arrow.append(use);
      control.append(arrow);
    }
    layers.set(control, circle);
  }

  function setupControls(root) {
    if (root instanceof Element && root.matches(controls)) setupControl(root);
    root.querySelectorAll?.(controls).forEach(setupControl);
  }

  setupControls(document);
  new MutationObserver(records => {
    records.forEach(record => record.addedNodes.forEach(setupControls));
  }).observe(document.body, { childList: true, subtree: true });

  function highlight(control, active) {
    if (!control || (active && (control.disabled || control.getAttribute('aria-disabled') === 'true'))) return;
    const layer = layers.get(control);
    if (!layer) return;
    control.classList.toggle('is-highlighted', active);
    const radius = Math.hypot(control.clientWidth, control.clientHeight) + 28;
    const scale = active ? radius / 5 : 1;
    if (gsap && !motion.matches) gsap.to(layer, { scale, duration: active ? .44 : .3, ease: 'power3.out', overwrite: 'auto' });
    else {
      gsap?.killTweensOf(layer);
      layer.style.transform = 'scale(' + scale + ')';
    }
    if (!control.matches('.glass-project:not(.is-opening) .project-button')) return;
    const folder = control.querySelector('.glass-folder');
    const sheets = control.querySelectorAll('.glass-folder-sheet');
    const cover = control.querySelector('.project-cover');
    if (gsap && !motion.matches) {
      const options = { duration: .42, ease: 'power3.out', overwrite: 'auto' };
      gsap.to(folder, { rotationX: active ? 5 : 0, rotationY: active ? -3 : 0, ...options });
      gsap.to(cover, { y: active ? -11 : 0, ...options });
      gsap.to(sheets, { y: index => active ? -16 - index * 7 : 0, rotation: index => active ? (index ? 9 : -10) : 0, ...options });
    }
  }

  function route(event) {
    const control = event.target.closest?.(controls);
    if (!control) return;
    const entering = event.type === 'pointerover' || event.type === 'focusin';
    if (event.type.startsWith('pointer')) {
      if (event.pointerType === 'touch' || control.contains(event.relatedTarget)) return;
      if (!entering && control.matches(':focus-visible')) return;
    } else if (entering ? !control.matches(':focus-visible') : control.matches(':hover')) return;
    highlight(control, entering);
  }
  ['pointerover', 'pointerout', 'focusin', 'focusout'].forEach(type => document.addEventListener(type, route));

  if (!gsap) return;
  const media = gsap.matchMedia();
  media.add('(prefers-reduced-motion: no-preference)', () => {
    const split = typeof Intl.Segmenter === 'function' ? new Intl.Segmenter('pt', { granularity: 'grapheme' }) : null;

    function makeLetters(title) {
      if (title.dataset.blurReady) return [...title.querySelectorAll('.reveal-letter')];
      title.dataset.blurReady = 'true';
      if (!title.hasAttribute('aria-label')) {
        const clone = title.cloneNode(true);
        clone.querySelectorAll('img').forEach(img => img.replaceWith(img.alt));
        clone.querySelectorAll('br').forEach(br => br.replaceWith(' '));
        title.setAttribute('aria-label', clone.textContent.replace(/\s+/g, ' ').trim());
      }
      const walker = document.createTreeWalker(title, NodeFilter.SHOW_TEXT);
      const nodes = [];
      while (walker.nextNode()) {
        if (!walker.currentNode.parentElement.closest('svg, [aria-hidden="true"]')) nodes.push(walker.currentNode);
      }
      for (const node of nodes) {
        const fragment = document.createDocumentFragment();
        for (const word of node.textContent.split(/(\s+)/).filter(Boolean)) {
          if (!word.trim()) { fragment.append(word); continue; }
          const group = document.createElement('span');
          group.className = 'reveal-word';
          group.setAttribute('aria-hidden', 'true');
          const letters = split ? Array.from(split.segment(word), part => part.segment) : Array.from(word);
          for (const char of letters) {
            const letter = document.createElement('span');
            letter.className = 'reveal-letter';
            letter.textContent = char;
            group.append(letter);
          }
          fragment.append(group);
        }
        node.replaceWith(fragment);
      }
      return [...title.querySelectorAll('.reveal-letter')];
    }

    function reveal(letters, trigger, delay = 0) {
      if (!letters.length) return;
      gsap.fromTo(letters, { opacity: 0, filter: 'blur(10px)' }, {
        opacity: 1, filter: 'blur(0px)', duration: .62, delay, ease: 'power2.out',
        stagger: { amount: Math.min(.65, letters.length * .022) },
        clearProps: 'filter,opacity',
        ...(trigger && window.ScrollTrigger ? { scrollTrigger: { trigger, start: 'top 92%', once: true } } : {})
      });
    }

    document.querySelectorAll('main section h2').forEach(title => reveal(makeLetters(title), title));
    const hero = document.querySelector('.hero-title');
    const heroLetters = [...hero.querySelectorAll('.wave-letter')];
    let intro;
    if (document.documentElement.classList.contains('intro-pending')) {
      intro = new MutationObserver(() => {
        if (document.documentElement.classList.contains('intro-pending')) return;
        intro.disconnect();
        reveal(heroLetters, null, .55);
      });
      intro.observe(document.documentElement, { attributes: true, attributeFilter: ['class'] });
    } else if (!location.hash || location.hash === '#inicio') {
      reveal(heroLetters, null);
    }

    if (window.ScrollTrigger) {
      gsap.from('.glass-folder', {
        y: 24, opacity: 0, duration: .68, ease: 'power3.out', stagger: .065, clearProps: 'opacity,transform',
        scrollTrigger: { trigger: '#project-grid', start: 'top 89%', once: true }
      });
    }
    return () => intro?.disconnect();
  });
})();
