(() => {
  const hero = document.querySelector('.hero-foto');
  const revelada = hero?.querySelector('.lp-xray-revelada');
  if (!hero || !revelada) return;
  const raio = {{RAIO}};
  const modo = {{MODO}};
  const reduzir = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const mouse = matchMedia('(hover: hover) and (pointer: fine)').matches;
  let x = 50, y = 50, alvoX = 50, alvoY = 50, animando = false;
  revelada.style.setProperty('--r', `${raio}px`);
  revelada.style.setProperty('--x', '50%');
  revelada.style.setProperty('--y', '50%');
  if (reduzir) return;

  const animar = () => {
    x += (alvoX - x) * 0.12;
    y += (alvoY - y) * 0.12;
    revelada.style.setProperty('--x', `${x}%`);
    revelada.style.setProperty('--y', `${y}%`);
    if (Math.abs(alvoX - x) > 0.05 || Math.abs(alvoY - y) > 0.05) {
      requestAnimationFrame(animar);
    } else {
      animando = false;
    }
  };
  const iniciar = () => {
    if (animando) return;
    animando = true;
    requestAnimationFrame(animar);
  };
  const apontar = (evento) => {
    const ret = hero.getBoundingClientRect();
    if (!ret.width || !ret.height) return;
    alvoX = Math.max(0, Math.min(100, (evento.clientX - ret.left) / ret.width * 100));
    alvoY = Math.max(0, Math.min(100, (evento.clientY - ret.top) / ret.height * 100));
    iniciar();
  };
  const voltar = () => {
    alvoX = 50;
    alvoY = 50;
    iniciar();
  };

  if ((modo === 'mouse' || modo === 'ambos') && mouse) {
    hero.addEventListener('pointermove', (evento) => {
      if (evento.pointerType === 'mouse') apontar(evento);
    }, { passive: true });
    hero.addEventListener('pointerleave', voltar, { passive: true });
  }
  if (modo === 'touch' || modo === 'ambos') {
    hero.addEventListener('touchmove', (evento) => {
      if (evento.touches[0]) apontar(evento.touches[0]);
    }, { passive: true });
    hero.addEventListener('touchend', voltar, { passive: true });
    hero.addEventListener('touchcancel', voltar, { passive: true });
  }
})();
