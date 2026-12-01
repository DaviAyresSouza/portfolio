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

  const headings = select('h2.reveal').map(heading => ({ heading, words: splitWords(heading) }));
  const viewport = (trigger, start = 'top bottom') => ({
    trigger, start, end: 'bottom top', toggleActions: 'restart reset restart reset'
  });

  gsap.matchMedia().add('(prefers-reduced-motion: no-preference)', () => {
    select('.portrait-bloom').forEach(surface => {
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
          scrollTrigger: viewport(section)
        });
      });
    });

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
    const reveal = gsap.fromTo(wordmark, {
      yPercent: 24, opacity: .25, filter: 'blur(14px)'
    }, {
      yPercent: 0, opacity: 1, filter: 'blur(0px)',
      duration: .78, ease: 'power3.out', paused: true, immediateRender: false,
      clearProps: 'transform,opacity,filter'
    });
    const visibility = new IntersectionObserver(([entry]) => {
      if (entry.isIntersecting) reveal.restart();
      else reveal.pause();
    });
    visibility.observe(wordmark.parentElement);
    return () => visibility.disconnect();
  });
})();
