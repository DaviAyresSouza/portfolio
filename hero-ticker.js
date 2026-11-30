(() => {
  const ticker = document.querySelector('.ticker');
  const track = ticker.querySelector('.ticker-track');
  const [first, second] = track.children;
  const cycle = first.firstElementChild;
  let copies = 0;

  function fit() {
    const width = cycle.getBoundingClientRect().width;
    if (!width || !ticker.clientWidth) return;
    const needed = Math.max(1, Math.ceil(ticker.clientWidth / width));
    if (copies !== needed) {
      copies = needed;
      const clones = () => Array.from({ length: copies }, () => cycle.cloneNode(true));
      first.replaceChildren(cycle, ...clones().slice(1));
      second.replaceChildren(...clones());
    }
    track.style.setProperty('--ticker-duration', (copies * width / 36) + 's');
    track.classList.add('is-running');
  }

  fit();
  if ('ResizeObserver' in window) {
    const observer = new ResizeObserver(fit);
    observer.observe(ticker);
    observer.observe(cycle);
  } else {
    window.addEventListener('resize', fit);
  }
  document.fonts?.ready.then(fit);
})();
