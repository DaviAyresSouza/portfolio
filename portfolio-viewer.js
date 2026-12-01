(() => {
  const motion = matchMedia('(prefers-reduced-motion: reduce)');
  const pdfBase = 'https://cdn.jsdelivr.net/npm/pdfjs-dist@4.10.38/legacy/build/';
  let pdfModule;

  window.createInlineVideo = (media, title) => {
    const node = document.createElement('div');
    node.className = 'inline-video';
    const video = document.createElement('video');
    video.playsInline = true;
    video.defaultMuted = true;
    video.muted = true;
    video.preload = 'metadata';
    video.setAttribute('aria-label', title);
    video.setAttribute('controlslist', 'nodownload noremoteplayback');
    if (media.poster) video.poster = media.poster;
    video.src = media.data;

    const sound = document.createElement('button');
    sound.type = 'button';
    sound.className = 'inline-video-sound';
    function labelSound() {
      sound.textContent = video.muted ? 'Ativar som' : 'Silenciar';
      sound.setAttribute('aria-pressed', String(!video.muted));
    }
    sound.addEventListener('click', () => {
      video.muted = !video.muted;
      labelSound();
    });
    video.addEventListener('volumechange', labelSound);
    labelSound();
    const controls = document.createElement('div');
    controls.className = 'inline-video-controls';
    const play = document.createElement('button');
    play.type = 'button';
    const seek = document.createElement('input');
    seek.type = 'range';
    seek.min = 0;
    seek.max = 0;
    seek.step = '.1';
    seek.value = 0;
    seek.disabled = true;
    seek.setAttribute('aria-label', 'Posição do vídeo');
    function syncPlayback() {
      const label = video.paused ? 'Reproduzir' : 'Pausar';
      play.textContent = label;
      play.setAttribute('aria-label', label + ' vídeo');
    }
    play.addEventListener('click', () => {
      if (video.paused) video.play().catch(() => {});
      else video.pause();
    });
    seek.addEventListener('input', () => { video.currentTime = Number(seek.value); });
    video.addEventListener('loadedmetadata', () => {
      if (!Number.isFinite(video.duration) || video.duration <= 0) return;
      seek.max = video.duration;
      seek.disabled = false;
    });
    video.addEventListener('timeupdate', () => {
      seek.value = video.currentTime;
      const seconds = Math.floor(video.currentTime);
      seek.setAttribute('aria-valuetext', Math.floor(seconds / 60) + ':' + String(seconds % 60).padStart(2, '0'));
    });
    ['playing', 'pause', 'ended'].forEach(type => video.addEventListener(type, syncPlayback));
    video.addEventListener('error', () => {
      video.controls = true;
      controls.hidden = true;
    });
    syncPlayback();
    controls.append(play, seek);
    node.append(video, sound, controls);
    return { node, video, dispose() { video.pause(); video.removeAttribute('src'); video.load(); node.remove(); } };
  };

  window.mountPortfolioViewer = (container, project) => {
    let disposed = false;
    let pdfTask;
    let dispose = () => {};
    const viewer = document.createElement('div');
    viewer.className = 'portfolio-viewer';
    container.replaceChildren(viewer);
    if (project.description) {
      const description = document.createElement('p');
      description.className = 'viewer-description';
      description.textContent = project.description;
      container.append(description);
    }
    const media = project.media || [];
    const mediaFirst = media[0];

    function showVideo(index = 0, muted = true) {
      if (disposed) return;
      dispose();
      const player = window.createInlineVideo(media[index], project.title);
      player.video.muted = muted;
      viewer.replaceChildren(player.node);
      player.video.play().catch(() => {});
      dispose = () => player.dispose();
      if (index + 1 < media.length && media[index + 1].type.startsWith('video/')) {
        player.video.addEventListener('ended', () => showVideo(index + 1, player.video.muted), { once: true });
      }
    }

    function slideshow(pages, prepare) {
      if (disposed) return;
      const track = document.createElement('div');
      track.className = 'viewer-track';
      track.tabIndex = 0;
      track.setAttribute('aria-label', 'Páginas de ' + project.title + '. Arraste ou use as setas do teclado.');
      track.append(...pages);
      const frame = document.createElement('div');
      frame.className = 'viewer-frame';
      frame.append(track);
      const indicator = document.createElement('p');
      indicator.className = 'viewer-page';
      viewer.replaceChildren(frame, indicator);
      let shown = -1;
      let settled = 0;
      let settleTimer;
      let reveal;
      const arrows = [-1, 1].map(direction => {
        const button = document.createElement('button');
        const icon = direction < 0 ? 'prev' : 'next';
        button.type = 'button';
        button.className = 'viewer-arrow viewer-arrow-' + icon;
        button.setAttribute('aria-label', direction < 0 ? 'Página anterior' : 'Próxima página');
        button.innerHTML = '<svg class="ui-icon" aria-hidden="true"><use href="assets/ui-icons.svg#' + icon + '"></use></svg>';
        button.hidden = pages.length < 2;
        button.addEventListener('click', () => navigate(direction));
        frame.append(button);
        return button;
      });
      let deadline = 0;
      let drag;
      let automatic = true;

      function pageIndex() {
        return Math.max(0, Math.min(pages.length - 1, Math.round(track.scrollLeft / Math.max(1, track.clientWidth))));
      }

      function display() {
        const index = pageIndex();
        if (index === shown) return;
        shown = index;
        arrows[0].disabled = index === 0;
        arrows[1].disabled = index === pages.length - 1;
        indicator.hidden = pages.length === 1;
        indicator.textContent = (index + 1) + ' / ' + pages.length;
        prepare?.(index);
        if (index + 1 < pages.length) prepare?.(index + 1);
      }

      function settle() {
        if (drag) return;
        const index = pageIndex();
        display();
        const direction = Math.sign(index - settled);
        settled = index;
        if (!direction || motion.matches || !pages[index].animate) return;
        reveal?.cancel();
        reveal = pages[index].animate([
          { filter: 'blur(9px)', opacity: .45, transform: 'translateX(' + direction * 14 + 'px)' },
          { filter: 'blur(0)', opacity: 1, transform: 'translateX(0)' }
        ], { duration: 330, easing: 'cubic-bezier(.2,.7,.2,1)' });
      }

      function go(index) {
        const destination = Math.max(0, Math.min(pages.length - 1, index));
        track.scrollTo({ left: destination * track.clientWidth, behavior: 'instant' });
        settle();
      }

      function navigate(direction) {
        deadline = performance.now() + 6500;
        go(pageIndex() + direction);
      }

      track.addEventListener('scroll', () => {
        display();
        clearTimeout(settleTimer);
        settleTimer = setTimeout(settle, 110);
      }, { passive: true });
      track.addEventListener('scrollend', settle);
      track.addEventListener('pointerdown', event => {
        deadline = performance.now() + 6500;
        if (event.pointerType !== 'mouse' || event.button !== 0 || pages.length < 2) return;
        drag = { x: event.clientX, page: pageIndex(), left: track.scrollLeft };
        track.setPointerCapture(event.pointerId);
        track.classList.add('is-dragging');
      });
      track.addEventListener('pointermove', event => {
        if (!drag) return;
        track.scrollLeft = drag.left - event.clientX + drag.x;
      });
      function endDrag(event) {
        if (!drag) return;
        const shift = event.type === 'pointerup' ? drag.x - event.clientX : 0;
        const index = drag.page + (Math.abs(shift) > 32 ? Math.sign(shift) : 0);
        drag = undefined;
        track.classList.remove('is-dragging');
        go(index);
      }
      track.addEventListener('pointerup', endDrag);
      track.addEventListener('pointercancel', endDrag);
      track.addEventListener('lostpointercapture', endDrag);
      track.addEventListener('touchmove', () => { deadline = performance.now() + 6500; }, { passive: true });
      track.addEventListener('keydown', event => {
        if (event.key === ' ') {
          event.preventDefault();
          automatic = !automatic;
        }
        if (event.key !== 'ArrowLeft' && event.key !== 'ArrowRight') return;
        event.preventDefault();
        navigate(event.key === 'ArrowRight' ? 1 : -1);
      });
      const timer = setInterval(() => {
        if (automatic && pages.length > 1 && !motion.matches && !drag && !document.hidden && performance.now() > deadline) {
          go((pageIndex() + 1) % pages.length);
        }
      }, 5000);
      dispose = () => {
        clearInterval(timer);
        clearTimeout(settleTimer);
        reveal?.cancel();
      };
      display();
    }

    async function showPdf(url) {
      viewer.textContent = 'Carregando apresentação…';
      try {
        pdfModule ??= import(pdfBase + 'pdf.mjs').catch(error => { pdfModule = undefined; throw error; });
        const pdfjs = await pdfModule;
        if (disposed) return;
        pdfjs.GlobalWorkerOptions.workerSrc = pdfBase + 'pdf.worker.mjs';
        pdfTask = pdfjs.getDocument({ url });
        const pdf = await pdfTask.promise;
        if (disposed) return;
        const pages = Array.from({ length: pdf.numPages }, (_, index) => {
          const slide = document.createElement('div');
          slide.className = 'viewer-slide';
          slide.setAttribute('aria-label', 'Página ' + (index + 1));
          return slide;
        });
        slideshow(pages, async index => {
          const slide = pages[index];
          if (slide.dataset.rendering) return;
          slide.dataset.rendering = 'true';
          try {
            const page = await pdf.getPage(index + 1);
            if (disposed) return;
            const natural = page.getViewport({ scale: 1 });
            const viewport = page.getViewport({ scale: Math.min(2, 1250 / Math.max(natural.width, natural.height)) });
            const canvas = document.createElement('canvas');
            canvas.width = viewport.width;
            canvas.height = viewport.height;
            await page.render({ canvasContext: canvas.getContext('2d'), viewport }).promise;
            if (!disposed) slide.replaceChildren(canvas);
          } catch {
            if (!disposed) slide.textContent = 'Página indisponível.';
          }
        });
        const link = document.createElement('a');
        link.className = 'viewer-pdf-link';
        link.href = url;
        link.target = '_blank';
        link.rel = 'noopener';
        link.textContent = 'Abrir PDF';
        container.append(link);
      } catch {
        if (disposed) return;
        const link = document.createElement('a');
        link.href = url;
        link.target = '_blank';
        link.rel = 'noopener';
        link.textContent = 'Abrir a apresentação em PDF';
        viewer.replaceChildren(link);
      }
    }

    if (mediaFirst?.type.startsWith('video/')) showVideo();
    else if (mediaFirst?.type === 'application/pdf') showPdf(mediaFirst.data);
    else if (mediaFirst) {
      const pages = media.filter(item => item.type.startsWith('image/')).map((item, index) => {
        const slide = document.createElement('div');
        slide.className = 'viewer-slide';
        const image = new Image();
        image.src = item.data;
        image.alt = project.title + ' — página ' + (index + 1);
        image.loading = index < 2 ? 'eager' : 'lazy';
        image.draggable = false;
        slide.append(image);
        return slide;
      });
      slideshow(pages);
    } else {
      viewer.textContent = 'Este projeto está sem mídia disponível.';
    }

    return () => {
      disposed = true;
      dispose();
      pdfTask?.destroy().catch(() => {});
    };
  };
})();
