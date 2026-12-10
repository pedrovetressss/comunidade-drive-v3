(() => {
  const cena = document.querySelector('.lp-parallax');
  if (!cena) return;
  const hero = cena.closest('.hero-foto') || cena.parentElement;
  if (!hero) return;
  const intensidade = {{INTENSIDADE}};
  const reduzir = matchMedia('(prefers-reduced-motion: reduce)').matches;
  if (reduzir) return;
  let alvoX = 0, alvoY = 0, atualX = 0, atualY = 0, raf = 0;
  const mouse = matchMedia('(hover: hover) and (pointer: fine)').matches;
  const mover = (tempo) => {
    if (!mouse) alvoX = Math.sin(tempo / 5200) * 0.22;
    atualX += (alvoX - atualX) * 0.08;
    atualY += (alvoY - atualY) * 0.08;
    cena.style.setProperty('--tx1', `${atualX * intensidade * -20 / 22}px`);
    cena.style.setProperty('--ty1', `${atualY * intensidade * -7 / 22}px`);
    cena.style.setProperty('--tx2', `${atualX * intensidade}px`);
    cena.style.setProperty('--ty2', `${atualY * intensidade * 9 / 22}px`);
    cena.style.setProperty('--tx3', `${atualX * intensidade * 42 / 22}px`);
    cena.style.setProperty('--ty3', `${atualY * intensidade * 16 / 22}px`);
    if (!mouse || Math.abs(alvoX - atualX) > 0.01 || Math.abs(alvoY - atualY) > 0.01) raf = requestAnimationFrame(mover);
    else raf = 0;
  };
  const iniciar = () => { if (!raf) raf = requestAnimationFrame(mover); };
  const apontar = (evento) => {
    const ret = cena.getBoundingClientRect();
    alvoX = (evento.clientX - ret.left) / ret.width - 0.5;
    alvoY = (evento.clientY - ret.top) / ret.height - 0.5;
    iniciar();
  };
  if (mouse) {
    hero.addEventListener('pointermove', apontar, { passive: true });
    hero.addEventListener('pointerleave', () => { alvoX = 0; alvoY = 0; iniciar(); }, { passive: true });
  } else iniciar();
})();
