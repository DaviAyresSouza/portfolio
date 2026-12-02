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
      if (disposed || !pages.length) return;
      const frame = document.createElement('div');
      frame.className = 'viewer-frame';
      const viewport = document.createElement('div');
      viewport.className = 'viewer-viewport';
      viewport.tabIndex = 0;
      viewport.setAttribute('aria-label', 'Páginas de ' + project.title + '. Arraste ou use as setas do teclado.');
      const track = document.createElement('div');
      track.className = 'viewer-track';
      track.append(...pages);
      viewport.append(track);
      frame.append(viewport);
      const indicator = document.createElement('p');
      indicator.className = 'viewer-page';
      indicator.hidden = pages.length === 1;
      viewer.replaceChildren(frame, indicator);

      let index = 0;
      let drag;
      let deadline = 0;
      let automatic = true;
      const last = pages.length - 1;
      frame.classList.toggle('has-pages', last > 0);
      const arrows = [-1, 1].map(direction => {
        const button = document.createElement('button');
        const icon = direction < 0 ? 'prev' : 'next';
        button.type = 'button';
        button.className = 'viewer-arrow viewer-arrow-' + icon;
        button.setAttribute('aria-label', direction < 0 ? 'Página anterior' : 'Próxima página');
        button.innerHTML = '<svg class="ui-icon" aria-hidden="true"><use href="assets/ui-icons.svg#' + icon + '"></use></svg>';
        button.hidden = last === 0;
        button.addEventListener('click', () => navigate(direction));
        frame.append(button);
        return button;
      });

      function fit() {
        const image = pages[index].firstElementChild;
        const width = image?.naturalWidth || image?.width;
        const height = image?.naturalHeight || image?.height;
        if (width && height) viewport.style.setProperty('--viewer-ratio', width / height);
      }

      function display() {
        arrows[0].disabled = index === 0;
        arrows[1].disabled = index === last;
        indicator.textContent = (index + 1) + ' / ' + pages.length;
        pages.forEach((page, number) => page.setAttribute('aria-hidden', String(number !== index)));
        fit();
        prepare?.(index, fit);
        if (index < last) prepare?.(index + 1, fit);
      }

      function go(destination) {
        const next = Math.max(0, Math.min(last, destination));
        track.style.setProperty('--viewer-drag', '0px');
        if (index === next) return;
        track.classList.toggle('is-jump', Math.abs(index - next) > 1);
        track.style.setProperty('--viewer-offset', (-100 * next) + '%');
        index = next;
        display();
      }

      function navigate(direction) {
        deadline = performance.now() + 6500;
        go(index + direction);
      }

      viewport.addEventListener('load', fit, true);
      viewport.addEventListener('pointerdown', event => {
        if (!event.isPrimary || event.button !== 0 || last === 0) return;
        deadline = performance.now() + 6500;
        drag = { id: event.pointerId, x: event.clientX, y: event.clientY, width: viewport.clientWidth, active: false };
      });
      viewport.addEventListener('pointermove', event => {
        if (drag?.id !== event.pointerId) return;
        const x = event.clientX - drag.x;
        const y = event.clientY - drag.y;
        if (!drag.active) {
          if (Math.max(Math.abs(x), Math.abs(y)) < 8) return;
          if (Math.abs(y) >= Math.abs(x)) {
            drag = undefined;
            return;
          }
          drag.active = true;
          viewport.setPointerCapture(event.pointerId);
          viewport.classList.add('is-dragging');
          track.classList.remove('is-jump');
        }
        const edge = (x > 0 && index === 0) || (x < 0 && index === last);
        const displacement = Math.max(-drag.width, Math.min(drag.width, edge ? x * .24 : x));
        track.style.setProperty('--viewer-drag', displacement + 'px');
      });

      function endDrag(event) {
        if (drag?.id !== event.pointerId) return;
        const gesture = drag;
        drag = undefined;
        viewport.classList.remove('is-dragging');
        if (!gesture.active) return;
        const x = event.clientX - gesture.x;
        const limit = Math.min(64, gesture.width * .16);
        const move = event.type === 'pointerup' && Math.abs(x) > limit;
        deadline = performance.now() + 6500;
        go(index - (move ? Math.sign(x) : 0));
      }
      viewport.addEventListener('pointerup', endDrag);
      viewport.addEventListener('pointercancel', endDrag);
      viewport.addEventListener('lostpointercapture', endDrag);
      viewport.addEventListener('pointerleave', () => {
        if (drag && !drag.active) drag = undefined;
      });
      viewport.addEventListener('keydown', event => {
        if (event.key === ' ') {
          event.preventDefault();
          automatic = !automatic;
        }
        if (event.key !== 'ArrowLeft' && event.key !== 'ArrowRight') return;
        event.preventDefault();
        navigate(event.key === 'ArrowRight' ? 1 : -1);
      });
      const timer = setInterval(() => {
        if (automatic && last > 0 && !motion.matches && !drag && !document.hidden && performance.now() > deadline) {
          go((index + 1) % pages.length);
        }
      }, 5000);
      dispose = () => clearInterval(timer);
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
        slideshow(pages, async (index, fit) => {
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
            if (!disposed) {
              slide.replaceChildren(canvas);
              fit();
            }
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
      slideshow(pages, index => { pages[index].firstElementChild.loading = 'eager'; });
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
