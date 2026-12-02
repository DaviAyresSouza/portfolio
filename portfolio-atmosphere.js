(() => {
  const { gsap, ScrollTrigger } = window;
  const select = selector => [...document.querySelectorAll(selector)];
  const backgrounds = select('main > section[data-theme="light"]').map(section => {
    const surface = document.createElement('div');
    surface.className = 'section-atmosphere';
    surface.setAttribute('aria-hidden', 'true');
    surface.append(document.createElement('span'));
    section.prepend(surface);
    return { section, surface, glow: surface.firstElementChild };
  });
  const nav = document.querySelector('.nav');
  nav?.classList.toggle('scrolled', scrollY > 100);

  const follow = matchMedia('(hover: hover) and (pointer: fine) and (prefers-reduced-motion: no-preference)');
  select('.portrait-bloom').forEach(surface => {
    const section = surface.closest('section');
    if (!section) return;
    const fog = section.classList.contains('hero');
    if (fog) {
      if ('IntersectionObserver' in window) {
        const observer = new IntersectionObserver(([entry]) => {
          surface.classList.toggle('is-fog-visible', entry.isIntersecting);
        });
        observer.observe(section);
      } else {
        surface.classList.add('is-fog-visible');
      }
    }
    const reset = () => {
      surface.style.removeProperty('--bloom-x');
      surface.style.removeProperty('--bloom-y');
      if (fog) {
        surface.style.removeProperty('--fog-pointer-x');
        surface.style.removeProperty('--fog-pointer-y');
      }
    };
    section.addEventListener('pointermove', event => {
      if (!follow.matches || event.pointerType === 'touch') return;
      const bounds = section.getBoundingClientRect();
      const x = (event.clientX - bounds.left) / bounds.width - .5;
      const y = (event.clientY - bounds.top) / bounds.height - .5;
      surface.style.setProperty('--bloom-x', (x * 28).toFixed(1) + 'px');
      surface.style.setProperty('--bloom-y', (y * 22).toFixed(1) + 'px');
      if (fog) {
        surface.style.setProperty('--fog-pointer-x', x.toFixed(3));
        surface.style.setProperty('--fog-pointer-y', y.toFixed(3));
      }
    }, { passive: true });
    section.addEventListener('pointerleave', reset);
    section.addEventListener('pointercancel', reset);
    follow.addEventListener('change', reset);
  });

  if (!gsap || !ScrollTrigger) return;

  function splitWords(element) {
    const walker = document.createTreeWalker(element, NodeFilter.SHOW_TEXT, {
      acceptNode: node => node.textContent.trim() ? NodeFilter.FILTER_ACCEPT : NodeFilter.FILTER_REJECT
    });
    const nodes = [];
    while (walker.nextNode()) nodes.push(walker.currentNode);
    const words = [];
    nodes.forEach(node => {
      const fragment = document.createDocumentFragment();
      node.textContent.split(/(\s+)/).forEach(word => {
        if (!word.trim()) {
          fragment.append(word);
          return;
        }
        const span = document.createElement('span');
        span.className = 'blur-word';
        span.textContent = word;
        fragment.append(span);
        words.push(span);
      });
      node.replaceWith(fragment);
    });
    return words;
  }

  const headings = select('h2.reveal:not(.contact h2)').map(heading => ({ heading, words: splitWords(heading) }));
  const viewport = (trigger, start = 'top bottom') => ({
    trigger, start, end: 'bottom top', toggleActions: 'restart reset restart reset'
  });

  gsap.matchMedia().add('(prefers-reduced-motion: no-preference)', () => {
    const letters = select('.hero-title .wave-letter');
    if (letters.length) {
      const shimmer = gsap.timeline({ repeat: -1, repeatDelay: .75, scrollTrigger: viewport('.hero') });
      shimmer.to(letters, {
        yPercent: -4, color: '#fff', webkitTextStrokeColor: '#fff',
        textShadow: '0 0 .25em #bdd9ffb5',
        duration: .34, stagger: .065, ease: 'sine.out'
      }).to(letters, {
        yPercent: 0, color: (_, letter) => letter.closest('.outline') ? 'transparent' : '#e2e7ed',
        webkitTextStrokeColor: '#d4d7db', textShadow: '0 0 0 transparent',
        duration: .62, stagger: .065, ease: 'sine.inOut'
      }, .34);
    }

    backgrounds.forEach(({section, surface, glow}) => {
      const pass = gsap.timeline({
        scrollTrigger: { trigger: section, start: 'top bottom', end: 'bottom top', scrub: .85 }
      });
      pass.fromTo(glow, { xPercent: -6, yPercent: -4 }, {
        xPercent: 8, yPercent: 7, ease: 'none'
      }, 0);
      if (!section.classList.contains('practice')) {
        pass.to(surface, { '--grid-x': '26px', '--grid-y': '46px', ease: 'none' }, 0);
      }
    });

    headings.forEach(({ heading, words }) => {
      gsap.fromTo(words, { y: 25, opacity: 0, filter: 'blur(10px)' }, {
        y: 0, opacity: 1, filter: 'blur(0px)', duration: .75, stagger: .055, ease: 'power3.out',
        scrollTrigger: viewport(heading, 'top 97%')
      });
    });

    select('.about-visual, .reel-header h2, .tunnel-header h2, #project-grid, .bow-copy').forEach(element => {
      gsap.fromTo(element, { y: 20, opacity: .25 }, {
        y: 0, opacity: 1, duration: .75, ease: 'power3.out',
        scrollTrigger: viewport(element, 'top 96%')
      });
    });

    const wordmark = document.querySelector('.footer-wordmark');
    if (!wordmark || !('IntersectionObserver' in window)) return;
    const original = Array.from(wordmark.childNodes);
    const characters = [];
    const visual = document.createDocumentFragment();
    for (const node of original) {
      if (node.nodeType !== Node.TEXT_NODE) {
        visual.append(node);
        continue;
      }
      for (const character of node.textContent) {
        if (/\s/.test(character)) {
          visual.append(character);
        } else {
          const letter = document.createElement('span');
          letter.className = 'footer-letter';
          letter.setAttribute('aria-hidden', 'true');
          letter.textContent = character;
          characters.push(letter);
          visual.append(letter);
        }
      }
    }
    wordmark.replaceChildren(visual);
    const reveal = gsap.timeline({ paused: true });
    reveal.fromTo(characters, { y: '1em', opacity: 0 }, {
      y: 0, opacity: 1, duration: 1.05, stagger: { amount: 2.75 },
      ease: 'power3.out', clearProps: 'transform,opacity'
    }, 0);
    reveal.fromTo(wordmark.querySelector('.wordmark-registration'), { opacity: 0 }, {
      opacity: 1, duration: .25, clearProps: 'opacity'
    }, 3.75);
    reveal.fromTo(wordmark, { '--footer-reflection': 0 }, {
      '--footer-reflection': .27, duration: .8, clearProps: '--footer-reflection'
    }, 3.2);
    const visibility = new IntersectionObserver(([entry]) => {
      if (entry.isIntersecting) reveal.restart();
      else reveal.pause(0);
    });
    visibility.observe(wordmark.parentElement);
    return () => {
      visibility.disconnect();
      reveal.kill();
      wordmark.style.removeProperty('--footer-reflection');
      wordmark.querySelector('.wordmark-registration')?.style.removeProperty('opacity');
      wordmark.replaceChildren(...original);
    };
  });
})();
