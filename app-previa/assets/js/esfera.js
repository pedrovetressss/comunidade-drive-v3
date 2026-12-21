// AI core da DRIVE AI: a esfera do JARVIS do Matheus, clonada do original
// (08-revisao-v3/_referencias/jarvis-core/index-original.html, <canvas id="esfera">, script das linhas 196 a 276).
// O desenho é o mesmo (2.400 pontos em espiral de Fibonacci, rotação, inclinação, onda e brilho). Mudou só o que o pedido manda:
// - fica só a bolinha: sem voz, sem microfone e sem áudio; o "volume" virou um pulso pelo estado (repouso, pensando, respondendo);
// - mede o próprio quadro em vez da janela inteira, e a cor dos pontos é a do texto do tema (branca no Drive e no Escuro);
// - pausa fora de vista e com a aba escondida; com prefers-reduced-motion, desenha 1 quadro e fica parada.
export function esfera(tela, sinal) {
  const ctx = tela.getContext('2d');
  let W = 0, H = 0, cor = '255,255,255';
  const parada = matchMedia('(prefers-reduced-motion: reduce)').matches;
  function medir() {
    const dpr = Math.min(2, window.devicePixelRatio || 1);
    W = tela.clientWidth; H = tela.clientHeight;
    tela.width = W * dpr; tela.height = H * dpr;
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    const m = getComputedStyle(tela).color.match(/\d+(\.\d+)?/g);
    if (m) cor = m.slice(0, 3).join(',');
  }
  const ro = new ResizeObserver(() => { medir(); if (parada) quadro(performance.now()); });
  ro.observe(tela);
  medir();

  // Item 71: 2.400 pontos é o teto do quadro grande; em tela pequena o
  // mesmo desenho sai com menos pontos (a densidade fica parecida) e o
  // celular não paga o quadro inteiro a cada frame.
  const N = Math.max(900, Math.min(2400, Math.round((tela.clientWidth * tela.clientHeight) / 90) || 2400));
  const pontos = [];
  for (let i = 0; i < N; i++) {
    const y = 1 - (i / (N - 1)) * 2;
    const r = Math.sqrt(1 - y * y);
    const th = i * 2.399963229728653;
    pontos.push([Math.cos(th) * r, y, Math.sin(th) * r, Math.random() * Math.PI * 2]);
  }

  let estado = 'repouso';
  let nivel = 0, rot = 0, veloc = 0.002;
  const t0 = performance.now();
  const trabalhando = () => estado === 'pensando';

  function quadro(agora) {
    const t = (agora - t0) / 1000;
    let alvo;
    // no original: 'ouvindo' e 'falando' usavam o volume do microfone e da voz; aqui 'respondendo' é um pulso
    if (estado === 'respondendo') alvo = 0.3 + 0.22 * Math.abs(Math.sin(t * 7.5));
    else if (trabalhando()) alvo = 0.16 + 0.1 * Math.sin(t * 3.4);
    else alvo = 0.04 + 0.03 * Math.sin(t * 1.2);
    nivel += (alvo - nivel) * 0.2;

    const vAlvo = trabalhando() ? 0.014 : estado === 'respondendo' ? 0.006 : 0.0024;
    veloc += (vAlvo - veloc) * 0.04;
    rot += veloc;

    ctx.clearRect(0, 0, W, H);
    const cx = W / 2, cy = H / 2;
    const R = Math.min(W, H) * 0.38 * (1 + nivel * 0.3); // no original, 0.2 da janela inteira; aqui o quadro é menor que a janela (Ajustes 3 · Parte 4: "bolinha pequena e apagada"; parte 3.6: maior, sem o header)

    const brilho = ctx.createRadialGradient(cx, cy, R * 0.05, cx, cy, Math.min(R * 2.1, Math.min(W, H) / 2)); // o brilho some antes da borda do quadro (sem caixa visível)
    brilho.addColorStop(0, `rgba(${cor},${0.09 + nivel * 0.22})`);
    brilho.addColorStop(0.4, `rgba(${cor},${0.025 + nivel * 0.05})`);
    brilho.addColorStop(1, `rgba(${cor},0)`);
    ctx.globalAlpha = 1;
    ctx.fillStyle = brilho;
    ctx.fillRect(0, 0, W, H);

    ctx.fillStyle = `rgb(${cor})`;
    const cr = Math.cos(rot), sr = Math.sin(rot);
    const inc = 0.42, ci = Math.cos(inc), si = Math.sin(inc);
    const forca = estado === 'respondendo' ? 0.6 : 0.35;
    for (let i = 0; i < N; i++) {
      const p = pontos[i];
      const onda = 1 + nivel * forca * Math.sin(p[3] + t * 6 + p[1] * 5);
      const x = p[0] * onda, y = p[1] * onda, z = p[2] * onda;
      const x1 = x * cr + z * sr, z1 = -x * sr + z * cr;
      const y1 = y * ci - z1 * si, z2 = y * si + z1 * ci;
      const prof = (z2 + 1.3) / 2.6;
      const esc = 1.4 / (1.9 - z2 * 0.5);
      const tam = (0.55 + 1.35 * prof) * (1 + nivel * 0.35);
      ctx.globalAlpha = Math.max(0.04, Math.min(1, 0.06 + 0.9 * prof * prof));
      ctx.fillRect(cx + x1 * R * esc - tam / 2, cy + y1 * R * esc - tam / 2, tam, tam);
    }
    ctx.globalAlpha = 1;
  }

  // Laço: só roda com a esfera na tela, a aba visível e o movimento permitido. Sai sozinho quando a tela troca.
  let visivel = true, rodando = false, raf = 0;
  function laco(agora) {
    if (!tela.isConnected) { parar(); return; }
    quadro(agora);
    raf = requestAnimationFrame(laco);
  }
  function ligar() { if (!rodando && !parada && visivel && !document.hidden && tela.isConnected) { rodando = true; raf = requestAnimationFrame(laco); } }
  function desligar() { rodando = false; cancelAnimationFrame(raf); }
  const io = new IntersectionObserver(([e]) => { visivel = e.isIntersecting; visivel ? ligar() : desligar(); });
  io.observe(tela);
  const aba = () => (document.hidden ? desligar() : ligar());
  document.addEventListener('visibilitychange', aba);
  function parar() { desligar(); io.disconnect(); ro.disconnect(); document.removeEventListener('visibilitychange', aba); }
  // Item 15: sair da tela desliga observers e ouvinte mesmo com a esfera
  // pausada (antes só o laço de desenho percebia a saída).
  sinal?.addEventListener('abort', parar, { once: true });
  if (parada) quadro(t0); else ligar();

  return {
    estado(novo) { estado = novo; tela.dataset.estado = novo; if (parada) quadro(performance.now()); },
    medir() { medir(); if (parada) quadro(performance.now()); },
    parar,
  };
}
