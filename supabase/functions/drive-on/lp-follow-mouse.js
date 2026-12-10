(() => {
  const hero = document.querySelector('.hero-foto');
  const video = hero?.querySelector('video[data-mouse]');
  if (!hero || !video) return;
  const sensibilidade = {{SENSIBILIDADE}};
  const reduzir = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const mouse = matchMedia('(hover: hover) and (pointer: fine)').matches;
  let anteriorX = null;
  let alvo = 0;
  let buscando = false;

  const buscarAlvo = () => {
    if (!video.duration || Math.abs(video.currentTime - alvo) < 0.001) {
      buscando = false;
      return;
    }
    buscando = true;
    video.currentTime = alvo;
  };

  const iniciarNoMeio = () => {
    if (!Number.isFinite(video.duration) || !video.duration) return;
    alvo = video.duration / 2;
    buscarAlvo();
  };
  video.addEventListener('loadedmetadata', () => {
    if (video.poster) {
      iniciarNoMeio();
      return;
    }
    video.addEventListener('loadeddata', () => {
      try {
        const canvas = document.createElement('canvas');
        canvas.width = video.videoWidth;
        canvas.height = video.videoHeight;
        canvas.getContext('2d').drawImage(video, 0, 0);
        video.poster = canvas.toDataURL('image/jpeg', 0.88);
        iniciarNoMeio();
      } catch {
        hero.dataset.static = 'true';
      }
    }, { once: true });
  }, { once: true });

  video.addEventListener('seeked', () => {
    buscando = false;
    if (video.duration && Math.abs(video.currentTime - alvo) > 0.001) buscarAlvo();
  });

  if (reduzir || !mouse) {
    hero.dataset.static = 'true';
    return;
  }

  hero.addEventListener('pointermove', (evento) => {
    if (!video.duration) return;
    if (anteriorX === null) {
      anteriorX = evento.clientX;
      return;
    }
    const diferenca = evento.clientX - anteriorX;
    anteriorX = evento.clientX;
    alvo = Math.max(0, Math.min(video.duration, alvo + (diferenca / innerWidth) * sensibilidade * video.duration));
    if (!buscando) buscarAlvo();
  }, { passive: true });

  hero.addEventListener('pointerleave', () => { anteriorX = null; });
})();
