(() => {
  const motion = matchMedia('(prefers-reduced-motion: reduce)');

  document.querySelectorAll('.accordions details').forEach(details => {
    const summary = details.querySelector('summary');
    let animation;
    let expanding = false;

    function finish() {
      details.open = expanding;
      animation?.cancel();
      animation = undefined;
      details.style.removeProperty('overflow');
    }

    motion.addEventListener('change', () => {
      if (motion.matches && animation) finish();
    });

    summary.addEventListener('click', event => {
      if (motion.matches || !details.animate) return;
      event.preventDefault();

      const startHeight = details.getBoundingClientRect().height;
      expanding = animation ? !expanding : !details.open;
      animation?.cancel();

      details.open = expanding;
      const endHeight = details.getBoundingClientRect().height;
      details.open = true;
      details.style.overflow = 'clip';

      animation = details.animate(
        { height: [startHeight + 'px', endHeight + 'px'] },
        { duration: expanding ? 660 : 560, easing: 'cubic-bezier(.22, .75, .24, 1)', fill: 'forwards' }
      );
      animation.onfinish = finish;
    });
  });
})();
