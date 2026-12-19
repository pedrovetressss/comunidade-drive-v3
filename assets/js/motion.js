// Vídeo animado do negócio (Ajustes 3, Parte 3C): o "motor" que desenha as cenas escritas pelo Gemini, a página da animação
// e a gravação do vídeo no navegador da pessoa (sem servidor de vídeo).
// - motor(): roda só DENTRO do iframe sandbox (allow-scripts, sem allow-same-origin) e no HTML baixado. Ele é o mesmo
//   para a prévia e para o vídeo: cada quadro depende só do tempo t, então o que se vê é o que se baixa.
// - O código gerado nunca roda nesta página: ela só monta o HTML (texto) e recebe os quadros prontos (ImageBitmap).
// - Vídeo: WebCodecs (H.264) + MP4 montado aqui, 30 quadros por segundo, 1080 na largura menor. Sem H.264, sai WebM.

// ======================================================================================================
// Motor (vai como texto para dentro do iframe: não pode usar nada de fora desta função)
// ======================================================================================================
import { ICONES } from './icones.js?v=202612182157';

export function motor() {
  'use strict';
  const D = window.__M;
  const C = window.__C || [];
  const FONTE = '"DriveM", "Arial Black", "Segoe UI", system-ui, sans-serif';
  const clamp = (v, a, b) => (v < a ? a : v > b ? b : v);
  const E = {
    linear: (x) => clamp(x, 0, 1),
    saida: (x) => 1 - Math.pow(1 - clamp(x, 0, 1), 3),
    entrada: (x) => Math.pow(clamp(x, 0, 1), 3),
    suave: (x) => { x = clamp(x, 0, 1); return x < 0.5 ? 4 * x * x * x : 1 - Math.pow(-2 * x + 2, 3) / 2; },
    mola: (x) => { x = clamp(x, 0, 1); const c1 = 1.70158, c3 = c1 + 1; return 1 + c3 * Math.pow(x - 1, 3) + c1 * Math.pow(x - 1, 2); },
    elastico: (x) => { x = clamp(x, 0, 1); if (x === 0 || x === 1) return x; return Math.pow(2, -10 * x) * Math.sin((x * 10 - 0.75) * (2 * Math.PI / 3)) + 1; },
    expo: (x) => (x >= 1 ? 1 : 1 - Math.pow(2, -10 * clamp(x, 0, 1))),
  };
  const faixa = (p, a, b) => clamp((p - a) / ((b - a) || 1e-6), 0, 1);
  const mix = (a, b, k) => a + (b - a) * k;
  const rand = (n) => { const x = Math.sin((n + 1) * 12.9898 + 78.233) * 43758.5453; return x - Math.floor(x); };
  const rgb = (c) => {
    const h = String(c || '#000').replace('#', '');
    const f = h.length === 3 ? h.split('').map((x) => x + x).join('') : h.slice(0, 6);
    return [0, 2, 4].map((i) => parseInt(f.slice(i, i + 2), 16) || 0);
  };
  const alfa = (c, a) => (typeof c === 'string' && c[0] === '#' ? `rgba(${rgb(c).join(',')},${clamp(a, 0, 1)})` : c);
  // Área segura de cada formato (esquerda, topo, direita, base): fora dela a interface da rede cobre o vídeo
  const SEG = { '9:16': [0.08, 0.11, 0.08, 0.2], '1:1': [0.07, 0.07, 0.07, 0.07], '16:9': [0.06, 0.08, 0.06, 0.1] };

  function rr(ctx, x, y, w, h, r) {
    r = Math.max(0, Math.min(r, w / 2, h / 2));
    ctx.beginPath();
    ctx.moveTo(x + r, y); ctx.arcTo(x + w, y, x + w, y + h, r); ctx.arcTo(x + w, y + h, x, y + h, r);
    ctx.arcTo(x, y + h, x, y, r); ctx.arcTo(x, y, x + w, y, r); ctx.closePath();
  }

  // Números do texto sobem de 0 até o valor (counter / number roll), no formato brasileiro (1.200 · 4,9 · R$ 79)
  const contados = new Set();
  function contar(T, q) {
    const s = String(T).replace(/\d{1,3}(?:\.\d{3})+(?:,\d+)?|\d+(?:,\d+)?/g, (m) => {
      const dec = (m.split(',')[1] || '').length;
      const milhar = /\.\d{3}/.test(m);
      const v = parseFloat(m.replace(/\./g, '').replace(',', '.')) * clamp(q, 0, 1);
      let x = v.toFixed(dec).replace('.', ',');
      if (milhar) { const [i, d] = x.split(','); x = i.replace(/\B(?=(\d{3})+(?!\d))/g, '.') + (d ? `,${d}` : ''); }
      return x;
    });
    contados.add(s);
    return s;
  }
  // Só o que veio do briefing vai para a tela: o texto (ou um pedaço dele) ou um número contado a partir dele
  const permitido = (M, s) => contados.has(s) || M.f.some((f) => f.includes(s));

  // ---------- Texto: quebra de linha, tamanho que cabe na área segura e os efeitos com o nome do vocabulário ----------
  const layouts = new Map();
  const PALAVRA_FRACA = new Set(['a', 'o', 'as', 'os', 'e', 'é', 'de', 'do', 'da', 'dos', 'das', 'no', 'na', 'nos', 'nas', 'em', 'um', 'uma', 'com', 'por', 'para', 'pra', 'que', 'ao', 'à', 'se', 'ou']);
  function medir(ctx, M, T, o) {
    const chave = [M.W, M.H, T, o.tam, o.larg, o.alt, o.peso].join('|');
    if (layouts.has(chave)) return layouts.get(chave);
    const A = M.area;
    const larg = A.w * clamp(o.larg ?? 1, 0.25, 1);
    const altMax = A.h * clamp(o.alt ?? 0.6, 0.12, 1);
    const piso = M.min * 0.045, pisoAbs = M.min * 0.032; // legível no celular
    let tam = Math.max(piso, M.min * clamp(o.tam ?? 0.09, 0.03, 0.25));
    const palavras = T.split(/\s+/).filter(Boolean);
    const peso = o.peso || 800;
    let L;
    for (let k = 0; k < 80; k++) {
      ctx.font = `${peso} ${tam}px ${FONTE}`;
      const esp = ctx.measureText(' ').width;
      const linhas = []; let atual = [], w = 0, maior = 0;
      for (const p of palavras) {
        const pw = ctx.measureText(p).width; maior = Math.max(maior, pw);
        if (atual.length && w + esp + pw > larg) {
          // "R$" nunca fica sozinho no fim da linha: desce junto com o valor (Ajustes 3 · Parte 4)
          const leva = atual.length > 1 && atual[atual.length - 1].t === 'R$' ? [atual.pop()] : [];
          if (leva.length) w -= esp + leva[0].w;
          linhas.push({ p: atual, w }); atual = [...leva, { t: p, w: pw }]; w = leva.length ? leva[0].w + esp + pw : pw;
        }
        else { w = atual.length ? w + esp + pw : pw; atual.push({ t: p, w: pw }); }
      }
      if (atual.length) linhas.push({ p: atual, w });
      const lh = tam * 1.12;
      L = { tam, esp, lh, linhas, larg, maior, peso, n: palavras.length, w: Math.max(...linhas.map((l) => l.w)), h: linhas.length * lh };
      if ((maior <= larg && L.h <= altMax) || tam <= pisoAbs) break;
      tam = Math.max(pisoAbs, tam * 0.94);
    }
    // Uma palavra enorme que nem no piso cabe: o bloco inteiro encolhe para caber (nada sai cortado)
    L.fator = Math.min(1, larg / Math.max(L.w, 1), altMax / Math.max(L.h, 1));
    layouts.set(chave, L);
    return L;
  }

  const EF = {
    'fade in': ['b', (q) => ({ a: E.saida(q) })],
    'fade out': ['b', (q) => ({ a: 1 - E.entrada(q) })],
    'slide up': ['b', (q, L) => ({ a: E.saida(q), dy: (1 - E.saida(q)) * L.tam * 0.9 })],
    'scale in': ['b', (q) => ({ a: E.saida(q), s: 0.86 + 0.14 * E.saida(q) })],
    'blur in': ['b', (q, L) => ({ a: E.saida(q), blur: (1 - E.saida(q)) * L.tam * 0.3 })],
    'mask reveal': ['l', (q, L) => ({ dy: (1 - E.suave(q)) * L.lh })],
    typewriter: ['c', () => ({})],
    stagger: ['p', (q, L) => ({ a: E.saida(q), dy: (1 - E.saida(q)) * L.tam * 0.6 })],
    'split text': ['p', (q, L) => ({ a: E.saida(q), dy: (1 - E.saida(q)) * L.tam * 0.9, rot: (1 - E.saida(q)) * 0.12 })],
    'kinetic typography': ['p', (q) => ({ a: clamp(q * 3, 0, 1), s: 0.35 + 0.65 * E.mola(q) })],
    counter: ['b', (q) => ({ a: clamp(q * 4, 0, 1) })],
    'path draw': ['b', (q) => ({ a: E.saida(q) })],
    morph: ['b', (q) => ({ a: E.saida(q), s: 0.6 + 0.4 * E.mola(q), rot: (1 - E.saida(q)) * -0.18 })],
    parallax: ['p', (q, L, i) => ({ a: E.saida(q), dy: (1 - E.saida(q)) * L.tam * (0.8 + (i % 3) * 0.7) })],
    'scroll-driven': ['b', (q, L) => ({ a: E.linear(q * 1.5), dy: (1 - E.linear(q)) * L.tam * 1.4 })],
    'ken burns': ['b', (q) => ({ a: faixa(q, 0, 0.2), s: 1 + 0.07 * q })],
    'zoom punch': ['b', (q) => ({ a: clamp(q * 5, 0, 1), s: 1 + 0.55 * (1 - E.expo(q)) })],
    'whip pan': ['b', (q, L, i, M) => ({ a: clamp(q * 3, 0, 1), dx: (1 - E.expo(q)) * M.W * 0.7, blur: (1 - E.expo(q)) * 26 })],
    glitch: ['b', (q) => ({ a: clamp(q * 3, 0, 1) })],
    shake: ['b', (q, L, i, M) => ({ a: clamp(q * 4, 0, 1), dx: Math.sin(M.t * 70) * (1 - q) * L.tam * 0.18 })],
    spring: ['p', (q) => ({ a: clamp(q * 4, 0, 1), s: Math.max(0, E.mola(q)) })],
    flip: ['p', (q) => ({ a: clamp(q * 2, 0, 1), sy: Math.abs(Math.cos((1 - E.saida(q)) * Math.PI / 2)) })],
    'light sweep': ['b', (q) => ({ a: E.saida(q) })],
    marquee: ['b', (q, L) => ({ a: E.saida(q), dx: (1 - E.saida(q)) * L.tam * 3 })],
    'loop idle': ['b', (q, L, i, M) => ({ a: E.saida(clamp(q * 3, 0, 1)), s: 1 + 0.025 * Math.sin(M.t * Math.PI * 0.9) })],
  };
  EF['number roll'] = EF.counter; EF.bounce = EF.spring; EF.shine = EF['light sweep']; EF['line draw'] = EF['path draw'];

  function texto(M, ctx, T, o) {
    o = o || {};
    if (T === undefined || T === null) return null;
    T = String(T).replace(/\s+/g, ' ').trim();
    if (!T) return null;
    if (!permitido(M, T)) { if (M.fora.length < 40 && !M.fora.includes(T)) M.fora.push(T); return null; }
    const nome = String(o.efeito || 'fade in').toLowerCase();
    const [modo, fn] = EF[nome] || EF['fade in'];
    const q = clamp(o.p ?? 1, 0, 1);
    const L = medir(ctx, M, T, o);
    const A = M.area;
    const pad = o.fundo ? L.tam * 0.5 : 0;
    const bw = L.w * L.fator, bh = L.h * L.fator;
    const alinhar = o.alinhar || 'center';
    let left = alinhar === 'left' ? A.x + A.w * (o.x ?? 0) + pad : alinhar === 'right' ? A.x + A.w * (o.x ?? 1) - bw - pad : A.x + A.w * (o.x ?? 0.5) - bw / 2;
    let top = A.y + A.h * (o.y ?? 0.5) - bh / 2;
    left = clamp(left, A.x + pad, A.x + A.w - bw - pad);
    top = clamp(top, A.y + pad, A.y + A.h - bh - pad);
    const cx = left + bw / 2, cy = top + bh / 2;
    const cor = o.cor || M.cor.texto, corM = o.destaque || M.cor.destaque;
    // Destaque só em palavra que conta: artigo, preposição e conectivo não ganham a cor (Ajustes 3 · Parte 4: "Turmas de **no** máximo")
    const pals = L.linhas.flatMap((l) => l.p.map((x) => x.t.toLowerCase()));
    const marcar = new Set((Array.isArray(o.marcar) ? o.marcar : []).map((i) => (i < 0 ? L.n + i : i)).filter((i) => !PALAVRA_FRACA.has(pals[i])));
    const caixa = { x: left - pad, y: top - pad, w: bw + pad * 2, h: bh + pad * 2, tam: L.tam * L.fator, T };
    M.caixas.push(caixa);

    ctx.save();
    const tb = modo === 'b' ? fn(q, L, 0, M) : { a: 1 };
    ctx.translate(cx + (tb.dx || 0), cy + (tb.dy || 0));
    if (tb.rot) ctx.rotate(tb.rot);
    const s = (tb.s ?? 1) * L.fator;
    ctx.scale(s * (tb.sx ?? 1), s * (tb.sy ?? 1));
    ctx.globalAlpha *= clamp(tb.a ?? 1, 0, 1);
    if (tb.blur > 0.5) ctx.filter = `blur(${tb.blur}px)`;
    const ox = -L.w / 2, oy = -L.h / 2; // canto do bloco, no espaço sem o fator
    if (o.fundo) {
      ctx.save();
      if (modo !== 'b') ctx.globalAlpha *= E.saida(faixa(q, 0, 0.3));
      if (o.brilho) { ctx.shadowColor = 'rgba(0,0,0,.35)'; ctx.shadowBlur = L.tam * 0.6; ctx.shadowOffsetY = L.tam * 0.15; } // o botão se solta do fundo
      ctx.fillStyle = o.fundo; rr(ctx, ox - pad / L.fator, oy - pad / L.fator, L.w + 2 * pad / L.fator, L.h + 2 * pad / L.fator, (o.raio ?? 0.5) * L.tam * 1.6);
      ctx.fill(); ctx.restore();
    }
    if (o.sombra) { ctx.shadowColor = 'rgba(0,0,0,.35)'; ctx.shadowBlur = L.tam * 0.25; ctx.shadowOffsetY = L.tam * 0.06; }
    ctx.font = `${L.peso} ${L.tam}px ${FONTE}`;
    ctx.textBaseline = 'middle'; ctx.textAlign = 'left';
    const total = T.replace(/\s+/g, '').length;
    const visiveis = modo === 'c' ? Math.floor(q * total + 0.0001) : Infinity;
    let gi = 0, ci = 0, cursor = null;
    L.linhas.forEach((ln, li) => {
      const lx = alinhar === 'left' ? ox : alinhar === 'right' ? ox + L.w - ln.w : ox + (L.w - ln.w) / 2;
      const ly = oy + li * L.lh + L.lh / 2;
      if (modo === 'l') { ctx.save(); ctx.beginPath(); ctx.rect(ox - L.tam, ly - L.lh / 2, L.w + L.tam * 2, L.lh); ctx.clip(); }
      let x = lx;
      for (const pw of ln.p) {
        const i = gi++;
        let txt = pw.t;
        if (nome === 'counter' || nome === 'number roll') txt = contar(txt, E.saida(q));
        if (modo === 'c') {
          const resto = visiveis - ci; ci += txt.length;
          if (resto <= 0) { x += pw.w + L.esp; continue; }
          if (resto <= txt.length) { txt = txt.slice(0, resto); cursor = { x: x + ctx.measureText(txt).width, y: ly }; }
        }
        let tr = {};
        if (modo === 'p') { const ini = L.n > 1 ? (i / (L.n - 1)) * 0.55 : 0; tr = fn(faixa(q, ini, ini + 0.45), L, i, M); }
        else if (modo === 'l') tr = fn(faixa(q, li * 0.12, li * 0.12 + 0.7), L, i, M);
        let c = marcar.has(i) ? corM : cor;
        if (nome === 'kinetic typography' && q < 1) { const ini = L.n > 1 ? (i / (L.n - 1)) * 0.55 : 0; if (q >= ini && q < ini + 0.45) c = corM; }
        ctx.save();
        const mx = x + pw.w / 2;
        ctx.translate(mx + (tr.dx || 0), ly + (tr.dy || 0));
        if (tr.rot) ctx.rotate(tr.rot);
        const ws = tr.s ?? 1;
        if (ws <= 0.001 || (tr.sy ?? 1) <= 0.001) { ctx.restore(); x += pw.w + L.esp; continue; }
        ctx.scale(ws * (tr.sx ?? 1), ws * (tr.sy ?? 1));
        ctx.globalAlpha *= clamp(tr.a ?? 1, 0, 1);
        if (nome === 'glitch' && q < 1) {
          const f = Math.floor(M.t * 15), k = (1 - q) * L.tam * 0.08;
          if (rand(f + i) > 0.35) { ctx.fillStyle = alfa(corM, 0.85); ctx.fillText(txt, -pw.w / 2 + k * (rand(f) * 2 - 1) * 3, -k); ctx.fillStyle = alfa(M.cor.fundo2, 0.85); ctx.fillText(txt, -pw.w / 2 - k * 2, k); }
        }
        ctx.fillStyle = c;
        ctx.fillText(txt, -pw.w / 2, 0);
        ctx.restore();
        x += pw.w + L.esp;
      }
      if (modo === 'l') ctx.restore();
      if (nome === 'path draw' || nome === 'line draw') {
        const k = E.suave(faixa(q, 0.2 + li * 0.1, 0.9));
        ctx.save(); ctx.shadowColor = 'transparent'; ctx.strokeStyle = corM; ctx.lineWidth = L.tam * 0.09; ctx.lineCap = 'round';
        ctx.beginPath(); ctx.moveTo(lx, ly + L.tam * 0.62); ctx.lineTo(lx + ln.w * k, ly + L.tam * 0.62); if (k > 0.01) ctx.stroke(); ctx.restore();
      }
    });
    if (nome === 'typewriter' && q < 1) { // cursor piscando logo depois da última letra que apareceu
      const cx0 = cursor ? cursor.x : (alinhar === 'left' ? ox : alinhar === 'right' ? ox + L.w - L.linhas[0].w : ox + (L.w - L.linhas[0].w) / 2);
      const cy0 = cursor ? cursor.y : oy + L.lh / 2;
      ctx.save(); ctx.globalAlpha *= Math.floor(M.t * 2.5) % 2 ? 0.25 : 1; ctx.fillStyle = corM;
      ctx.fillRect(cx0 + L.tam * 0.06, cy0 - L.lh * 0.36, L.tam * 0.08, L.lh * 0.72); ctx.restore();
    }
    if (nome === 'light sweep' || nome === 'shine' || o.brilho) { // faixa de luz que atravessa o bloco a cada 2,2 s
      const k = (M.t % 2.2) / 2.2;
      const bx = ox - pad / L.fator, by = oy - pad / L.fator, bW = L.w + 2 * pad / L.fator, bH = L.h + 2 * pad / L.fator;
      ctx.save(); ctx.shadowColor = 'transparent';
      rr(ctx, bx, by, bW, bH, (o.raio ?? 0.5) * L.tam * 1.6); ctx.clip();
      const px = mix(bx - bW * 0.6, bx + bW * 1.6, k);
      const g = ctx.createLinearGradient(px - L.tam, 0, px + L.tam, 0);
      g.addColorStop(0, 'rgba(255,255,255,0)'); g.addColorStop(0.5, 'rgba(255,255,255,.45)'); g.addColorStop(1, 'rgba(255,255,255,0)');
      ctx.fillStyle = g; ctx.fillRect(bx, by, bW, bH); ctx.restore();
    }
    ctx.restore();
    return caixa;
  }

  // ---------- Formas e fundo ----------
  function fundo(ctx, c1, c2, ang) {
    const M = this; const a = ((ang ?? 135) * Math.PI) / 180, r = Math.hypot(M.W, M.H) / 2;
    const g = ctx.createLinearGradient(M.W / 2 - Math.cos(a) * r, M.H / 2 - Math.sin(a) * r, M.W / 2 + Math.cos(a) * r, M.H / 2 + Math.sin(a) * r);
    g.addColorStop(0, c1 || M.cor.fundo); g.addColorStop(1, c2 || M.cor.fundo2);
    ctx.fillStyle = g; ctx.fillRect(0, 0, M.W, M.H);
  }
  function luz(ctx, x, y, r, cor, a) {
    const g = ctx.createRadialGradient(x, y, 0, x, y, Math.max(1, r));
    g.addColorStop(0, alfa(cor || this.cor.destaque, a ?? 0.45)); g.addColorStop(1, alfa(cor || this.cor.destaque, 0));
    ctx.fillStyle = g; ctx.fillRect(x - r, y - r, r * 2, r * 2);
  }
  function ret(ctx, x, y, w, h, r, cor) { if (w <= 0 || h <= 0) return; rr(ctx, x, y, w, h, r || 0); ctx.fillStyle = cor || this.cor.destaque; ctx.fill(); }
  function circ(ctx, x, y, r, cor) { if (r <= 0) return; ctx.beginPath(); ctx.arc(x, y, r, 0, Math.PI * 2); ctx.fillStyle = cor || this.cor.destaque; ctx.fill(); }
  function anel(ctx, x, y, r, esp, cor, prog) {
    const k = clamp(prog ?? 1, 0, 1); if (r <= 0 || k <= 0) return;
    // Ajustes 3 · Parte 4: o anel é desenhado no fim da cena, já sabendo onde está o texto, para nunca cruzar uma frase
    if (this.aneis) { this.aneis.push({ x, y, r, esp: esp || 8, cor: cor || this.cor.destaque, k, m: ctx.getTransform(), a: ctx.globalAlpha, f: ctx.filter }); return; }
    ctx.beginPath(); ctx.arc(x, y, r, -Math.PI / 2, -Math.PI / 2 + Math.PI * 2 * k);
    ctx.strokeStyle = cor || this.cor.destaque; ctx.lineWidth = esp || 8; ctx.lineCap = 'round'; ctx.stroke();
  }
  // O traço do anel (de r - esp/2 a r + esp/2) passa por dentro da caixa do texto?
  function cruza(n, y, b) {
    const dx = Math.max(b.x - n.x, 0, n.x - (b.x + b.w)), dy = Math.max(b.y - y, 0, y - (b.y + b.h));
    const perto = Math.hypot(dx, dy);
    const longe = Math.max(...[[b.x, b.y], [b.x + b.w, b.y], [b.x, b.y + b.h], [b.x + b.w, b.y + b.h]].map(([px, py]) => Math.hypot(px - n.x, py - y)));
    return perto <= n.r + n.esp / 2 && longe >= n.r - n.esp / 2;
  }
  function aneisNoFim(ctx, M, caixas) {
    for (const n of M.aneis) {
      let y = n.y;
      const ruins = caixas.filter((b) => cruza(n, y, b));
      if (ruins.length) {
        const folga = n.r * 0.15 + n.esp;
        const topo = Math.min(...ruins.map((b) => b.y)), base = Math.max(...ruins.map((b) => b.y + b.h));
        const opcoes = [topo - n.r - folga, base + n.r + folga].filter((v) => v - n.r - n.esp >= 0 && v + n.r + n.esp <= M.H && !caixas.some((b) => cruza(n, v, b)));
        if (!opcoes.length) continue; // não cabe sem cruzar o texto: o enfeite sai
        y = opcoes.sort((u, v) => Math.abs(u - n.y) - Math.abs(v - n.y))[0];
      }
      ctx.save(); ctx.setTransform(n.m); ctx.globalAlpha = n.a; ctx.filter = n.f;
      ctx.beginPath(); ctx.arc(n.x, y, n.r, -Math.PI / 2, -Math.PI / 2 + Math.PI * 2 * n.k);
      ctx.strokeStyle = n.cor; ctx.lineWidth = n.esp; ctx.lineCap = 'round'; ctx.stroke(); ctx.restore();
    }
    M.aneis = null;
  }
  function traco(ctx, pts, prog, cor, esp) {
    if (!Array.isArray(pts) || pts.length < 2) return;
    const seg = []; let tot = 0;
    for (let i = 1; i < pts.length; i++) { const d = Math.hypot(pts[i][0] - pts[i - 1][0], pts[i][1] - pts[i - 1][1]); seg.push(d); tot += d; }
    let falta = tot * clamp(prog ?? 1, 0, 1);
    ctx.beginPath(); ctx.moveTo(pts[0][0], pts[0][1]);
    for (let i = 1; i < pts.length && falta > 0; i++) {
      const k = Math.min(1, falta / (seg[i - 1] || 1));
      ctx.lineTo(mix(pts[i - 1][0], pts[i][0], k), mix(pts[i - 1][1], pts[i][1], k)); falta -= seg[i - 1];
    }
    ctx.strokeStyle = cor || this.cor.destaque; ctx.lineWidth = esp || 8; ctx.lineCap = 'round'; ctx.lineJoin = 'round'; ctx.stroke();
  }

  const cacheM = {};
  function fazM(W, H) {
    const k = `${W}x${H}`;
    if (cacheM[k]) return cacheM[k];
    const [e, t, d, b] = SEG[D.formato] || SEG['9:16'];
    const M = {
      W, H, min: Math.min(W, H), area: { x: W * e, y: H * t, w: W * (1 - e - d), h: H * (1 - t - b) },
      cor: D.paleta, f: D.textos.slice(), e: E, fps: D.fps, dur: D.duracao, t: 0, d: 1, caixas: [], fora: [],
      faixa, mix, clamp, rand, alfa, contar,
      tremor: (s, forca) => ({ x: Math.sin(s * 53) * (forca ?? 10), y: Math.cos(s * 47) * (forca ?? 10) }),
    };
    M.fundo = fundo.bind(M); M.luz = luz.bind(M); M.ret = ret.bind(M); M.circ = circ.bind(M); M.anel = anel.bind(M); M.traco = traco.bind(M);
    M.texto = (ctx, T, o) => texto(M, ctx, T, o);
    M.pilula = (ctx, T, o) => texto(M, ctx, T, Object.assign({ fundo: M.cor.destaque, cor: M.cor.fundo, tam: 0.085, brilho: true, raio: 1, larg: 0.9, alt: 0.3 }, o || {}));
    cacheM[k] = M;
    return M;
  }

  // Cena padrão: entra quando a cena escrita pela IA falha. Fundo da paleta e o texto com o efeito escolhido.
  function padrao(ctx, p, M, T, c, i) {
    M.fundo(ctx, M.cor.fundo, M.cor.fundo2, 120 + i * 35);
    M.luz(ctx, M.W * (0.2 + 0.6 * rand(i)), M.H * (0.25 + 0.5 * rand(i + 7)), M.min * 0.75, M.cor.destaque, 0.22);
    if (i === D.cenas.length - 1) M.pilula(ctx, T, { p: faixa(p, 0, 0.3), efeito: 'spring' });
    else M.texto(ctx, T, { efeito: c.efeito, p: faixa(p, 0, 0.4), tam: 0.1 });
  }
  // ---------- Biblioteca fixa de cenas (parte 3.5) ----------
  // Clone da estrutura do HyperFrames (heygen-com/hyperframes, registry/examples/product-promo): abertura com a marca
  // (peças que convergem dos cantos com back.out e stagger 0,05 s, anel que abre e some, pulso de 1,05), o miolo
  // (legenda que entra com power3.out, quadro que cresce com back.out(1.4), cartões que carimbam com back.out(1.5))
  // e o encerramento (marca entra da direita com power4.out, pulso de 1,15 e a chamada em pílula). A IA só escolhe a cena.
  const voltar = (x, s) => { x = clamp(x, 0, 1); const c = s ?? 1.70158; return 1 + (c + 1) * Math.pow(x - 1, 3) + c * Math.pow(x - 1, 2); };
  const p3 = (x) => 1 - Math.pow(1 - clamp(x, 0, 1), 3), p4 = (x) => 1 - Math.pow(1 - clamp(x, 0, 1), 4);
  const IMG = {};
  ['logo', 'foto'].forEach((k) => { if (D[k]) { const im = new Image(); im.src = D[k]; IMG[k] = im; } });
  (D.icones || []).forEach((u, i) => { if (u) { const im = new Image(); im.src = u; IMG[`ic${i}`] = im; } });
  (D.fotos || []).forEach((u, i) => { if (u) { const im = new Image(); im.src = u; IMG[`f${i}`] = im; } });
  // Selo do ícone: quadrado arredondado na cor de destaque que entra com mola (back.out 1.7)
  function selo(ctx, M, i, cx, cy, tam, q) {
    if (!pronta(`ic${i}`) || q <= 0) return;
    const k = Math.max(0, voltar(q, 1.7));
    ctx.save(); ctx.translate(cx, cy); ctx.scale(k, k); ctx.rotate((1 - Math.min(1, k)) * 0.3);
    ctx.shadowColor = 'rgba(0,0,0,.3)'; ctx.shadowBlur = tam * 0.25; ctx.shadowOffsetY = tam * 0.08;
    ret.call(M, ctx, -tam / 2, -tam / 2, tam, tam, tam * 0.28, M.cor.destaque);
    ctx.shadowColor = 'transparent';
    ctx.drawImage(IMG[`ic${i}`], -tam * 0.3, -tam * 0.3, tam * 0.6, tam * 0.6);
    ctx.restore();
  }
  // A foto da cena em tela cheia, com zoom lento (Ken Burns) e a cor do fundo por cima para o texto ler
  function fotoFundo(ctx, M, i, p) {
    const k = pronta(`f${i}`) ? `f${i}` : null;
    if (!k) return false;
    const z = 1.04 + 0.08 * p;
    ctx.save(); ctx.translate(M.W / 2, M.H / 2); ctx.scale(z, z); ctx.translate(-M.W / 2, -M.H / 2); cobrir(ctx, IMG[k], 0, 0, M.W, M.H); ctx.restore();
    const g = ctx.createLinearGradient(0, 0, 0, M.H); g.addColorStop(0, alfa(M.cor.fundo, 0.35)); g.addColorStop(0.55, alfa(M.cor.fundo, 0.7)); g.addColorStop(1, alfa(M.cor.fundo, 0.95));
    ctx.fillStyle = g; ctx.fillRect(0, 0, M.W, M.H);
    return true;
  }
  const pronta = (k) => IMG[k] && IMG[k].complete && IMG[k].naturalWidth > 0;
  function cobrir(ctx, im, x, y, w, h) {
    const k = Math.max(w / im.naturalWidth, h / im.naturalHeight), iw = im.naturalWidth * k, ih = im.naturalHeight * k;
    ctx.save(); ctx.beginPath(); ctx.rect(x, y, w, h); ctx.clip(); ctx.drawImage(im, x + (w - iw) / 2, y + (h - ih) / 2, iw, ih); ctx.restore();
  }
  // A marca: o logo da pessoa, ou 5 peças da paleta (sem logo nada de texto inventado)
  function marca(ctx, M, cx, cy, tam, q, s) {
    ctx.save(); ctx.translate(cx, cy); ctx.scale(s, s);
    if (pronta('logo')) {
      const im = IMG.logo, k = Math.min(tam * 1.6 / im.naturalWidth, tam / im.naturalHeight);
      ctx.globalAlpha = clamp(q * 3, 0, 1);
      ctx.drawImage(im, -im.naturalWidth * k / 2, -im.naturalHeight * k / 2, im.naturalWidth * k, im.naturalHeight * k);
    } else {
      // 4 peças (quadrados arredondados) que vêm dos cantos e se encaixam: back.out(1.1), stagger 0,05 s em 0,6 s
      const d = 0.05 / 0.6, dur = 1 - 3 * d, lado = tam * 0.44, gap = tam * 0.06;
      const cores = [M.cor.destaque, M.cor.texto, M.cor.texto, M.cor.destaque];
      [[-1, -1], [1, -1], [-1, 1], [1, 1]].forEach(([sx, sy], i) => {
        const k = voltar(faixa(q, i * d, i * d + dur), 1.1);
        const x = mix(sx * M.W * 0.6, sx * (lado / 2 + gap / 2), k), y = mix(sy * M.H * 0.6, sy * (lado / 2 + gap / 2), k);
        ctx.globalAlpha = i === 1 || i === 2 ? 0.9 : 1;
        ret.call(M, ctx, x - lado / 2, y - lado / 2, lado, lado, lado * 0.28, cores[i]);
      });
      ctx.globalAlpha = 1;
    }
    ctx.restore();
  }
  const BIB = {
    abertura(ctx, p, M, T, c, i) {
      M.fundo(ctx, M.cor.fundo, M.cor.fundo, 90);
      const s0 = p * M.d, tam = M.min * 0.22, cx = M.W / 2, cy = M.H / 2;
      const anelK = faixa(s0, 0.8, 1.2);
      if (anelK > 0 && anelK < 1) { ctx.save(); ctx.globalAlpha = 1 - anelK; ctx.beginPath(); ctx.arc(cx, cy, tam * mix(0.2, 2.5, p3(anelK)), 0, Math.PI * 2); ctx.strokeStyle = M.cor.texto; ctx.lineWidth = M.min * 0.006; ctx.stroke(); ctx.restore(); }
      const pulso = s0 < 0.8 ? 1 : s0 < 0.95 ? mix(1, 1.05, p3(faixa(s0, 0.8, 0.95))) : mix(1.05, 1, E.entrada(faixa(s0, 0.95, 1.1)));
      const sai = M.d > 1.6 ? 1 - E.entrada(faixa(s0, M.d - 0.35, M.d - 0.05)) : 1;
      marca(ctx, M, cx, cy, tam, faixa(s0, 0, 0.6), pulso * sai);
      if (T) M.texto(ctx, T, { efeito: 'fade in', p: faixa(s0, 1.1, 1.5), y: 0.82, tam: 0.06 });
    },
    manchete(ctx, p, M, T, c, i) {
      if (!fotoFundo(ctx, M, i, p)) {
        M.fundo(ctx, M.cor.fundo, M.cor.fundo2, 120 + i * 30 + M.t * 4);
        M.luz(ctx, M.W * (0.25 + 0.5 * rand(i)), M.H * 0.3, M.min * 0.8, M.cor.destaque, 0.2);
      }
      selo(ctx, M, i, M.W / 2, M.area.y + M.area.h * 0.2, M.min * 0.17, faixa(p * M.d, 0, 0.45));
      M.texto(ctx, T, { efeito: c.efeito || 'slide up', p: faixa(p * M.d, 0.1, 0.9) , tam: 0.12, y: 0.56, marcar: [-1] });
    },
    numero(ctx, p, M, T, c, i) {
      M.fundo(ctx, M.cor.fundo, M.cor.fundo2, 160);
      M.anel(ctx, M.W / 2, M.area.y + M.area.h * 0.28, M.min * 0.16, M.min * 0.022, M.cor.destaque, E.suave(faixa(p, 0, 0.7)));
      selo(ctx, M, i, M.W / 2, M.area.y + M.area.h * 0.28, M.min * 0.15, faixa(p * M.d, 0.15, 0.6));
      M.texto(ctx, T, { efeito: /\d/.test(T) ? 'counter' : 'slide up', p: faixa(p, 0, 0.6), y: 0.72, tam: 0.1, marcar: [-1] });
    },
    cartao(ctx, p, M, T, c, i) {
      if (!fotoFundo(ctx, M, i, p)) M.fundo(ctx, M.cor.fundo2, M.cor.fundo, 200);
      const s0 = p * M.d, k = voltar(faixa(s0, 0.1, 0.7), 1.5);
      const w = M.area.w * 0.94, h = M.area.h * 0.46, x = M.W / 2, y = M.area.y + M.area.h / 2;
      ctx.save(); ctx.translate(x, y); ctx.rotate((1 - k) * -0.08); ctx.scale(Math.max(0, k), Math.max(0, k));
      ctx.shadowColor = 'rgba(0,0,0,.35)'; ctx.shadowBlur = M.min * 0.05; ctx.shadowOffsetY = M.min * 0.02;
      M.ret(ctx, -w / 2, -h / 2, w, h, M.min * 0.05, M.cor.texto);
      ctx.restore(); limpar(ctx);
      selo(ctx, M, i, x, y - h / 2, M.min * 0.15, faixa(s0, 0.45, 0.85));
      if (k > 0.6) M.texto(ctx, T, { efeito: 'fade in', p: faixa(s0, 0.45, 0.9), tam: 0.09, larg: 0.84, alt: 0.4, cor: M.cor.fundo });
    },
    produto(ctx, p, M, T, c, i) {
      M.fundo(ctx, M.cor.fundo, M.cor.fundo2, 140);
      const s0 = p * M.d, k = voltar(faixa(s0, 0.1, 0.7), 1.4);
      const w = M.area.w, h = Math.min(M.area.h * 0.5, w * 0.8), x = M.area.x, y = M.area.y + M.area.h * 0.06;
      ctx.save(); ctx.translate(x + w / 2, y + h / 2); ctx.scale(Math.max(0, k), Math.max(0, k)); ctx.translate(-(x + w / 2), -(y + h / 2));
      rr(ctx, x, y, w, h, M.min * 0.04); ctx.save(); ctx.clip();
      const fk = pronta('foto') ? 'foto' : pronta(`f${i}`) ? `f${i}` : null;
      if (fk) { const z = 1 + 0.06 * p; ctx.translate(x + w / 2, y + h / 2); ctx.scale(z, z); ctx.translate(-(x + w / 2), -(y + h / 2)); cobrir(ctx, IMG[fk], x, y, w, h); }
      else { fundo.call(M, ctx, M.cor.fundo2, M.cor.destaque, 45); luz.call(M, ctx, x + w * 0.7, y + h * 0.3, h, M.cor.texto, 0.25); }
      ctx.restore(); ctx.restore(); limpar(ctx);
      selo(ctx, M, i, x + w - M.min * 0.1, y + h - M.min * 0.02, M.min * 0.14, faixa(s0, 0.5, 0.95));
      M.texto(ctx, T, { efeito: 'slide up', p: faixa(s0, 0.6, 1.2), y: 0.8, tam: 0.09, alt: 0.3, marcar: [-1] });
    },
    passo(ctx, p, M, T, c, i) {
      M.fundo(ctx, M.cor.fundo, M.cor.fundo2, 100);
      const n = D.cenas.slice(0, i + 1).filter((x) => x.cena === 'passo').length;
      const k = voltar(faixa(p * M.d, 0, 0.5), 1.7), r = M.min * 0.11, cx = M.W / 2, cy = M.area.y + M.area.h * 0.24;
      fotoFundo(ctx, M, i, p);
      M.circ(ctx, cx, cy, r * Math.max(0, k), M.cor.destaque);
      selo(ctx, M, i, cx + r * 0.95, cy + r * 0.75, r * 0.8, faixa(p * M.d, 0.25, 0.7));
      if (k > 0.2) { ctx.save(); ctx.globalAlpha = clamp(k, 0, 1); ctx.font = `800 ${r * 1.1}px ${FONTE}`; ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.fillStyle = M.cor.fundo; ctx.fillText(String(n), cx, cy + r * 0.06); ctx.restore(); }
      M.texto(ctx, T, { efeito: 'slide up', p: faixa(p * M.d, 0.3, 1), y: 0.66, tam: 0.1 });
    },
    encerramento(ctx, p, M, T, c, i) {
      M.fundo(ctx, M.cor.fundo, M.cor.fundo, 90);
      const s0 = p * M.d, tam = M.min * 0.2, cy = M.area.y + M.area.h * 0.3;
      const x = mix(M.W * 1.3, M.W / 2, p4(faixa(s0, 0, 1.2)));
      const pulso = s0 < 1.2 ? 1 : s0 < 1.7 ? mix(1, 1.15, voltar(faixa(s0, 1.2, 1.7), 1.7)) : mix(1.15, 1, E.suave(faixa(s0, 1.7, 2.1)));
      marca(ctx, M, x, cy, tam, 1, pulso);
      M.pilula(ctx, T, { efeito: 'spring', p: faixa(s0, Math.min(1.4, M.d * 0.35), Math.min(2.2, M.d * 0.6)), y: 0.72 });
    },
  };
  function limpar(ctx) {
    ctx.setTransform(1, 0, 0, 1, 0, 0); ctx.globalAlpha = 1; ctx.globalCompositeOperation = 'source-over';
    ctx.filter = 'none'; ctx.shadowColor = 'transparent'; ctx.shadowBlur = 0; ctx.shadowOffsetX = 0; ctx.shadowOffsetY = 0;
  }
  const falhas = new Set();
  function camada(ctx, i, t, M) {
    const c = D.cenas[i];
    const d = Math.max(0.1, c.fim - c.inicio), s = t - c.inicio, p = clamp(s / d, 0, 1);
    M.d = d;
    const T = M.f[c.frase] ?? '';
    ctx.save();
    const desde = M.caixas.length; M.aneis = [];
    try {
      if (c.cena && BIB[c.cena]) BIB[c.cena](ctx, p, M, T, c, i); else if (C[i]) C[i](ctx, p, M.W, M.H, M, T, s); else padrao(ctx, p, M, T, c, i);
      aneisNoFim(ctx, M, M.caixas.slice(desde));
    } catch (e) {
      M.aneis = null;
      falhas.add(i);
      ctx.restore(); limpar(ctx); ctx.save();
      ctx.fillStyle = D.paleta.fundo; ctx.fillRect(0, 0, M.W, M.H);
      padrao(ctx, p, M, T, c, i);
    }
    ctx.restore();
  }
  function indice(t) {
    let i = 0;
    while (i < D.cenas.length - 1 && t >= D.cenas[i + 1].inicio) i++;
    return i;
  }
  // Transições (meio segundo no começo da cena nova, desenhando a anterior por baixo)
  function desenhar(ctx, t, W, H) {
    const M = fazM(W, H);
    M.t = t; M.caixas.length = 0;
    if (ctx.reset) ctx.reset(); else { limpar(ctx); ctx.clearRect(0, 0, W, H); }
    ctx.fillStyle = D.paleta.fundo; ctx.fillRect(0, 0, W, H);
    const i = indice(t), c = D.cenas[i];
    const TR = Math.min(0.5, (c.fim - c.inicio) * 0.3);
    const k = i > 0 ? clamp((t - c.inicio) / TR, 0, 1) : 1;
    const tipo = c.transicao || 'corte';
    if (k >= 1 || tipo === 'corte') { camada(ctx, i, t, M); return M; }
    const e = E.suave(k);
    ctx.save();
    if (tipo === 'deslizar') ctx.translate(-W * 0.35 * e, 0);
    if (tipo === 'chicote') { ctx.translate(-W * e, 0); if (e > 0.05) ctx.filter = `blur(${Math.round(30 * Math.sin(e * Math.PI))}px)`; }
    if (tipo === 'zoom') { ctx.translate(W / 2, H / 2); ctx.scale(1 + 0.25 * e, 1 + 0.25 * e); ctx.translate(-W / 2, -H / 2); }
    camada(ctx, i - 1, t, M);
    ctx.restore(); limpar(ctx);
    ctx.save();
    if (tipo === 'fade') ctx.globalAlpha = e;
    if (tipo === 'deslizar') ctx.translate(W * (1 - e), 0);
    if (tipo === 'chicote') { ctx.translate(W * (1 - e), 0); if (e < 0.95) ctx.filter = `blur(${Math.round(30 * Math.sin(e * Math.PI))}px)`; }
    if (tipo === 'zoom') { ctx.globalAlpha = e; ctx.translate(W / 2, H / 2); ctx.scale(0.8 + 0.2 * e, 0.8 + 0.2 * e); ctx.translate(-W / 2, -H / 2); }
    if (tipo === 'cortina') { ctx.beginPath(); ctx.rect(0, 0, W * e, H); ctx.clip(); }
    if (tipo === 'circulo') { ctx.beginPath(); ctx.arc(W / 2, H / 2, Math.hypot(W, H) / 2 * e, 0, Math.PI * 2); ctx.clip(); }
    camada(ctx, i, t, M);
    ctx.restore(); limpar(ctx);
    return M;
  }

  // Teste prévio: a cena que quebra em qualquer ponto vira a cena padrão desde o início (prévia e vídeo iguais)
  const quebradas = [];
  (function testar() {
    const cv = document.createElement('canvas'); cv.width = 108; cv.height = Math.round(108 * D.h / D.w);
    const ctx = cv.getContext('2d');
    D.cenas.forEach((c, i) => {
      if (!C[i] && !(c.cena && BIB[c.cena])) { if (c.codigo !== false) quebradas.push(i); return; }
      for (const p of [0, 0.1, 0.25, 0.5, 0.75, 0.95, 1]) {
        falhas.clear();
        try { desenhar(ctx, c.inicio + p * (c.fim - c.inicio - 0.001), cv.width, cv.height); } catch (e) { falhas.add(i); }
        if (falhas.has(i)) { C[i] = null; c.cena = null; quebradas.push(i); break; }
      }
    });
  })();

  // ---------- Prévia: toca em loop; clique pausa. Com prefers-reduced-motion, começa parada ----------
  const tela = document.getElementById('v');
  const ctxTela = tela.getContext('2d', { alpha: false });
  const parada = matchMedia('(prefers-reduced-motion: reduce)').matches;
  let tocando = !parada, base = performance.now(), tPausa = parada ? Math.min(D.duracao, D.cenas[0].fim * 0.9) : 0, gravando = false;
  const botao = document.getElementById('play');
  function ajustar() {
    const r = tela.getBoundingClientRect();
    const dpr = Math.min(2, window.devicePixelRatio || 1);
    const w = Math.max(1, Math.min(D.w, Math.round(r.width * dpr)));
    tela.width = w; tela.height = Math.round(w * D.h / D.w);
  }
  ajustar(); addEventListener('resize', () => { ajustar(); if (!tocando) desenhar(ctxTela, tPausa, tela.width, tela.height); });
  function laco(agora) {
    if (tocando && !gravando && !document.hidden) desenhar(ctxTela, ((agora - base) / 1000) % D.duracao, tela.width, tela.height);
    requestAnimationFrame(laco);
  }
  function alternar() {
    if (tocando) { tPausa = ((performance.now() - base) / 1000) % D.duracao; tocando = false; }
    else { base = performance.now() - tPausa * 1000; tocando = true; }
    botao.hidden = tocando;
  }
  tela.addEventListener('click', alternar); botao.addEventListener('click', alternar);
  addEventListener('keydown', (e) => { if (e.key === ' ') { e.preventDefault(); alternar(); } });

  // ---------- Conversa com a página do site (só quando está num iframe): quadros para o vídeo e a conferência ----------
  let off = null, offCtx = null;
  function quadroCheio(i) {
    if (!off) {
      off = typeof OffscreenCanvas !== 'undefined' ? new OffscreenCanvas(D.w, D.h) : Object.assign(document.createElement('canvas'), { width: D.w, height: D.h });
      offCtx = off.getContext('2d', { alpha: false });
    }
    desenhar(offCtx, i / D.fps, D.w, D.h);
    return off.transferToImageBitmap ? Promise.resolve(off.transferToImageBitmap()) : createImageBitmap(off);
  }
  let pronto = false;
  const avisar = (msg, transf) => { if (window.parent !== window) window.parent.postMessage(Object.assign({ drive: 'motion' }, msg), '*', transf || []); };
  addEventListener('message', async (e) => {
    const d = e.data;
    if (e.source !== window.parent || !d || d.drive !== 'motion') return;
    if (d.cmd === 'ping' && pronto) avisar({ cmd: 'pronto', quebradas });
    if (d.cmd === 'quadro') {
      gravando = true;
      try { const bmp = await quadroCheio(d.i); avisar({ cmd: 'quadro', i: d.i, bmp }, [bmp]); }
      catch (erro) { avisar({ cmd: 'erro', i: d.i, erro: String(erro && erro.message || erro) }); }
    }
    if (d.cmd === 'fim') { gravando = false; base = performance.now(); }
    if (d.cmd === 'conferir') { // texto e área segura no meio e no fim de cada cena, no tamanho do vídeo
      const cv = document.createElement('canvas'); cv.width = D.w; cv.height = D.h; const cx = cv.getContext('2d');
      const res = [];
      D.cenas.forEach((c, i) => {
        for (const p of [0.6, 0.97]) {
          const M = desenhar(cx, c.inicio + p * (c.fim - c.inicio), D.w, D.h);
          const A = M.area;
          res.push({ cena: i, p, caixas: M.caixas.map((b) => ({ T: b.T, tam: Math.round(b.tam), dentro: b.x >= A.x - 1 && b.y >= A.y - 1 && b.x + b.w <= A.x + A.w + 1 && b.y + b.h <= A.y + A.h + 1, noQuadro: b.x >= 0 && b.y >= 0 && b.x + b.w <= D.w && b.y + b.h <= D.h })) });
        }
      });
      const M = fazM(D.w, D.h);
      avisar({ cmd: 'conferir', res, fora: M.fora.slice(), quebradas, area: M.area });
    }
  });
  const fonte = document.fonts && document.fonts.load ? document.fonts.load(`800 60px ${FONTE}`).catch(() => null) : Promise.resolve();
  const imagens = Promise.all(Object.values(IMG).map((im) => (im.decode ? im.decode().catch(() => null) : null)));
  Promise.race([Promise.all([fonte, imagens]), new Promise((r) => setTimeout(r, 2500))]).then(() => {
    layouts.clear();
    pronto = true;
    botao.hidden = tocando;
    if (!tocando) desenhar(ctxTela, tPausa, tela.width, tela.height);
    requestAnimationFrame(laco);
    avisar({ cmd: 'pronto', quebradas });
  });
}

// ======================================================================================================
// Página da animação (prévia no iframe e "Baixar HTML"): HTML único, sem rede (CSP), com o motor e as cenas
// ======================================================================================================
let fonte64 = null;
export async function carregarFonte() {
  if (fonte64 !== null) return fonte64;
  try {
    const r = await fetch(new URL('../fontes/bricolage-800-latin.woff2', import.meta.url));
    const b = new Uint8Array(await r.arrayBuffer());
    let s = ''; for (let i = 0; i < b.length; i += 0x8000) s += String.fromCharCode(...b.subarray(i, i + 0x8000));
    fonte64 = btoa(s);
  } catch { fonte64 = ''; }
  return fonte64;
}
const escH = (s) => String(s).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
// Última barreira antes de pôr o código da cena no HTML (o servidor já conferiu): nada que feche o <script>
const cenaSegura = (c) => typeof c === 'string' && c.trim() && !/<\/|<!--|<script/i.test(c);

// Logo e foto da pessoa (parte 3.5): só data URL de imagem, que a CSP do HTML aceita (img-src data:)
const imagemSegura = (u) => (typeof u === 'string' && /^data:image\/(png|jpeg|webp);base64,[A-Za-z0-9+/=]+$/.test(u) ? u : null);

// ======================================================================================================
// Piloto HTML "Produto hero" (fluxo aprovado, item 7): template determinístico em HTML/CSS/JS com
// slots só de texto (título, frases e chamada que o briefing/IA já produzem) e as cores escolhidas
// na grade. Não substitui o motor clássico: entra só quando r.template === 'produto-hero' e fala o
// mesmo protocolo de gravação (ping/quadro/fim/conferir), então prévia, HTML baixado e vídeo saem
// do mesmo desenho. Cada quadro é função pura do tempo t: desenhar(t) posiciona o palco, e o quadro
// do vídeo é a foto desse palco (SVG foreignObject), sem relógio nem aleatoriedade.
//
// Arco começo/meio/fim (correção de 2026-12-17): o template lê as cenas que o servidor já monta
// (abertura, 1 cena por frase com tipo/ícone/foto, encerramento) em vez de só trocar a frase
// embaixo do mesmo cartão. Abertura = gancho com o título e a revelação do produto; meio = cada
// benefício muda o palco conforme o tipo da cena (manchete, número, cartão, produto, passo) e o
// ícone/foto daquela frase; encerramento = cena própria de lockup (produto em medalhão, marca e
// chamada em pílula), não a última frase disfarçada. O tempo do meio segue proporcional ao tempo
// de leitura de cada frase que o servidor calculou (frase maior, mais tempo na tela).
// ======================================================================================================
function templateProdutoHero() {
  'use strict';
  const D = window.__M;
  const P = D.paleta || {};
  const cor = (v, padrao) => (/^#[0-9a-f]{6}$/i.test(String(v || '')) ? v : padrao);
  const FUNDO = cor(P.fundo, '#1b0039'), FUNDO2 = cor(P.fundo2, '#3a0b78');
  const TEXTO = cor(P.texto, '#ffffff'), DESTAQUE = cor(P.destaque, '#dfff3f');
  const W = D.w, H = D.h, U = Math.min(W, H) / 100;
  const DUR = Math.max(1, Number(D.duracao) || 12);
  const textos = (D.textos || []).filter((t) => String(t || '').trim());
  const N = Math.max(1, textos.length);
  const frasesTexto = N > 1 ? textos.slice(0, -1) : [];
  const ctaTexto = textos[N - 1] || '';
  const tituloTexto = String(D.titulo || '').slice(0, 60);
  const clamp = (v, a, b) => (v < a ? a : v > b ? b : v);
  const faixa = (p, a, b) => clamp((p - a) / ((b - a) || 1e-6), 0, 1);
  const saida = (x) => 1 - Math.pow(1 - clamp(x, 0, 1), 3);
  const mola = (x) => { x = clamp(x, 0, 1); const c1 = 1.70158, c3 = c1 + 1; return 1 + c3 * Math.pow(x - 1, 3) + c1 * Math.pow(x - 1, 2); };
  const mistura = (a, b, k) => a + (b - a) * k;
  const el = (tag, classe, pai, texto) => {
    const n = document.createElement(tag);
    if (classe) n.className = classe;
    if (texto != null) n.textContent = texto;
    if (pai) pai.appendChild(n);
    return n;
  };

  // ---- Atos: abertura + 1 cena por frase + encerramento, a partir das cenas do servidor ----
  const cenasServidor = Array.isArray(D.cenas) ? D.cenas : [];
  const TIPOS = ['manchete', 'numero', 'cartao', 'produto', 'passo'];
  const meio = frasesTexto.map((texto, i) => {
    const c = cenasServidor.find((x) => x && x.frase === i && x.cena !== 'abertura' && x.cena !== 'encerramento') || {};
    const durServidor = Number(c.fim) - Number(c.inicio);
    const palavras = String(texto).split(/\s+/).filter(Boolean).length;
    return {
      texto, tipo: TIPOS.includes(c.cena) ? c.cena : 'produto',
      icone: c.icone || null, iconeClaro: c.iconeClaro || null, foto: c.foto || null,
      // Ritmo por tamanho da frase: o peso é o tempo de leitura do servidor; sem ele, as palavras
      peso: durServidor > 0.2 ? durServidor : Math.max(1.4, palavras * 0.42),
    };
  });
  const abreDur = clamp(DUR * 0.14, 1, 1.8);
  const fechaDur = clamp(DUR * 0.24, 1.8, 3.2);
  const meioTotal = Math.max(0.6, DUR - abreDur - fechaDur);
  const pesoTotal = meio.reduce((a, c) => a + c.peso, 0) || 1;
  const atos = [{ tipo: 'abertura', dur: abreDur }];
  meio.forEach((c, i) => atos.push({ tipo: 'meio', i, dur: meioTotal * c.peso / pesoTotal }));
  atos.push({ tipo: 'encerramento', dur: fechaDur });
  let acumulado = 0;
  atos.forEach((a) => { a.inicio = acumulado; acumulado += a.dur; a.fim = acumulado; });
  const passoNumero = meio.map((c, i) => meio.slice(0, i + 1).filter((x) => x.tipo === 'passo').length);

  const palco = document.getElementById('palco');
  palco.style.width = `${W}px`; palco.style.height = `${H}px`;
  palco.style.background = `linear-gradient(155deg, ${FUNDO} 0%, ${FUNDO2} 130%)`;
  palco.style.color = TEXTO;
  palco.style.setProperty('--destaque', DESTAQUE);
  palco.style.setProperty('--fundo', FUNDO);
  palco.style.setProperty('--fundo2', FUNDO2);
  palco.style.setProperty('--texto', TEXTO);

  const fundoAbertura = el('div', 'fundo-ato abertura', palco);
  const fundoFinal = el('div', 'fundo-ato final', palco);
  const auroraA = el('div', 'aurora a', palco);
  const auroraB = el('div', 'aurora b', palco);
  el('div', 'pontos', palco);
  const halo = el('div', 'halo', palco);
  const anel = el('div', 'anel', palco);

  const topo = el('div', 'topo', palco);
  const marca = el('div', 'marca', topo);
  if (D.logo) { const im = el('img', 'logo', marca); im.src = D.logo; im.alt = ''; }
  el('span', '', marca, tituloTexto.slice(0, 42));
  const contador = el('div', 'contador', topo, '');

  // Gancho da abertura: o título/marca grande, palavra a palavra
  const tituloAbertura = el('div', 'titulo-abertura', palco);
  tituloAbertura.style.fontSize = `${U * (tituloTexto.length > 30 ? 6.4 : tituloTexto.length > 18 ? 7.8 : 9.2)}px`;
  const palavrasTitulo = tituloTexto.split(/\s+/).filter(Boolean).map((palavra, k, todas) => {
    const s = el('span', `palavra${k === todas.length - 1 && todas.length > 1 ? ' forte' : ''}`, tituloAbertura, palavra);
    tituloAbertura.appendChild(document.createTextNode(' '));
    return s;
  });

  // Cartão do produto: 1 camada por cena do meio (foto da cena, ou forma com o ícone da cena),
  // cruzando de uma para outra; a abertura revela a primeira e o lockup guarda a última.
  const cartao = el('div', 'cartao', palco);
  const camadasCaixa = el('div', 'camadas', cartao);
  const camadas = (meio.length ? meio : [{ foto: D.foto, iconeClaro: D.iconeTexto }]).map((c, i) => {
    const camada = el('div', 'camada', camadasCaixa);
    const foto = c.foto || (i === 0 ? D.foto : null);
    if (foto) { const im = el('img', 'foto', camada); im.src = foto; im.alt = ''; }
    else {
      const forma = el('div', 'forma', camada);
      el('div', 'forma-brilho', forma);
      const icone = c.iconeClaro || D.iconeTexto;
      if (icone) { const im = el('img', 'forma-icone', forma); im.src = icone; im.alt = ''; }
    }
    return camada;
  });
  const selo = el('div', 'selo', cartao);
  const selos = (meio.length ? meio : [{ icone: D.icone }]).map((c) => {
    const icone = c.icone || D.icone;
    if (!icone) return null;
    const im = el('img', 'selo-icone', selo); im.src = icone; im.alt = '';
    return im;
  });

  // Anel de progresso da cena "numero" e número grande da cena "passo"
  const anelNumero = document.createElementNS('http://www.w3.org/2000/svg', 'svg');
  anelNumero.setAttribute('class', 'anel-numero');
  anelNumero.setAttribute('viewBox', '0 0 100 100');
  const circuloNumero = document.createElementNS('http://www.w3.org/2000/svg', 'circle');
  circuloNumero.setAttribute('cx', '50'); circuloNumero.setAttribute('cy', '50'); circuloNumero.setAttribute('r', '46');
  circuloNumero.setAttribute('fill', 'none'); circuloNumero.setAttribute('stroke', DESTAQUE);
  circuloNumero.setAttribute('stroke-width', '3.5'); circuloNumero.setAttribute('stroke-linecap', 'round');
  circuloNumero.setAttribute('stroke-dasharray', '289');
  anelNumero.appendChild(circuloNumero);
  palco.appendChild(anelNumero);
  const passoNum = el('div', 'passo-num', palco, '');

  const manchetes = el('div', 'manchetes', palco);
  const frases = meio.map((c) => {
    const caixa = el('div', `frase tipo-${c.tipo}`, manchetes);
    const base = c.texto.length > 46 ? 6.8 : c.texto.length > 30 ? 8.2 : 9.8;
    caixa.style.fontSize = `${U * (c.tipo === 'manchete' ? base * 1.16 : c.tipo === 'cartao' ? base * 0.86 : base)}px`;
    const palavras = String(c.texto).split(/\s+/).filter(Boolean).map((palavra, k, todas) => {
      const s = el('span', `palavra${k === todas.length - 1 ? ' forte' : ''}`, caixa, palavra);
      caixa.appendChild(document.createTextNode(' '));
      return s;
    });
    return { caixa, palavras };
  });

  // Lockup do encerramento: marca (logo e/ou título) + chamada em pílula, cena própria
  const lockup = el('div', 'lockup', palco);
  if (D.logo) { const im = el('img', 'lockup-logo', lockup); im.src = D.logo; im.alt = ''; }
  const lockupTitulo = el('div', 'lockup-titulo', lockup, tituloTexto);
  lockupTitulo.style.fontSize = `${U * (tituloTexto.length > 30 ? 7 : tituloTexto.length > 18 ? 8.4 : 9.6)}px`;
  const ctaFinal = el('div', 'cta-final', lockup, ctaTexto);
  ctaFinal.style.fontSize = `${U * (ctaTexto.length > 34 ? 5.6 : ctaTexto.length > 22 ? 6.8 : 8)}px`;

  const progresso = el('div', 'progresso', palco);
  const barras = atos.map((a) => {
    const b = el('div', 'barra', progresso);
    b.style.flexGrow = String(Math.max(0.4, a.dur));
    return el('i', '', b);
  });
  const botao = document.getElementById('play');

  // Pose do cartão por ato: o palco muda de verdade entre começo, cada benefício e o fim
  const cartaoW = Math.min(W * 0.8, U * 84), cartaoH = Math.min(H * 0.46, U * 84);
  const centroBaseY = H * 0.13 + cartaoH / 2;
  function pose(ato) {
    if (ato.tipo === 'abertura') return { x: 0, y: U * 11, escala: 0.97, raio: U * 6, rot: 0 };
    if (ato.tipo === 'encerramento') return { x: 0, y: -U * 15, escala: 0.48, raio: U * 42, rot: 0 };
    const lado = ato.i % 2 ? 1 : -1;
    switch (meio[ato.i].tipo) {
      case 'manchete': return { x: 0, y: -U * 13, escala: 0.38, raio: U * 42, rot: 0 };
      case 'numero': return { x: 0, y: -U * 11, escala: 0.48, raio: U * 42, rot: 0 };
      case 'cartao': return { x: lado * U * 1.6, y: -U * 13, escala: 0.54, raio: U * 6, rot: lado * -1.6 };
      case 'passo': return { x: 0, y: -U * 12, escala: 0.42, raio: U * 42, rot: 0 };
      default: return { x: lado * U * 2.2, y: 0, escala: 1, raio: U * 6, rot: lado * 1.4 };
    }
  }
  const fraseY = (tipo) => (tipo === 'manchete' ? -U * 21 : tipo === 'numero' ? -U * 11 : tipo === 'passo' ? -U * 10 : tipo === 'cartao' ? -U * 8 : 0);

  let atoAtual = -1;
  function desenhar(t) {
    let ai = atos.length - 1;
    for (let i = 0; i < atos.length; i++) if (t < atos[i].fim) { ai = i; break; }
    const ato = atos[ai];
    const local = t - ato.inicio;
    const p = clamp(local / ato.dur, 0, 1);
    if (ai !== atoAtual) {
      atoAtual = ai;
      contador.textContent = ato.tipo === 'meio' ? `${String(ato.i + 1).padStart(2, '0')} / ${String(meio.length).padStart(2, '0')}` : '';
      if (ato.tipo === 'meio' && meio[ato.i].tipo === 'passo') passoNum.textContent = String(passoNumero[ato.i]);
    }
    const anterior = ai > 0 ? atos[ai - 1] : ato;

    // Fundo vivo, mas determinístico; cada ato tem seu clima
    auroraA.style.transform = `translate(${Math.sin(t * 0.35) * U * 6}px, ${Math.cos(t * 0.28) * U * 5}px)`;
    auroraB.style.transform = `translate(${Math.cos(t * 0.3) * U * -7}px, ${Math.sin(t * 0.24) * U * 6}px)`;
    fundoAbertura.style.opacity = String(ato.tipo === 'abertura' ? 0.5 : ato.tipo === 'meio' && ato.i === 0 ? 0.5 * (1 - saida(faixa(local, 0, 0.6))) : 0);
    const eFinal = ato.tipo === 'encerramento' ? saida(faixa(local, 0, 0.8)) : 0;
    fundoFinal.style.opacity = String(eFinal);
    halo.style.opacity = String(0.5 * eFinal);
    halo.style.transform = `translate(-50%, -50%) scale(${0.6 + 0.4 * eFinal})`;

    // Topo (marca + contador) só no meio: abertura e lockup já são a marca
    const eTopo = ato.tipo === 'meio' ? (ato.i === 0 ? saida(faixa(local, 0.15, 0.7)) : 1) : ato.tipo === 'encerramento' ? 1 - saida(faixa(local, 0, 0.45)) : 0;
    topo.style.opacity = String(eTopo);
    topo.style.transform = `translateY(${(1 - eTopo) * -U * 3}px)`;

    // Gancho da abertura entra palavra a palavra e sai por cima na primeira frase
    if (ato.tipo === 'abertura') {
      tituloAbertura.style.opacity = '1';
      tituloAbertura.style.transform = 'translateY(0)';
      palavrasTitulo.forEach((palavra, k) => {
        const e = saida(faixa(local, 0.08 + k * 0.09, 0.55 + k * 0.09));
        palavra.style.opacity = String(e);
        palavra.style.transform = `translateY(${(1 - e) * 0.55}em) rotate(${(1 - e) * 3}deg)`;
      });
    } else if (ato.tipo === 'meio' && ato.i === 0 && local < 0.55) {
      const e = saida(faixa(local, 0, 0.55));
      tituloAbertura.style.opacity = String(1 - e);
      tituloAbertura.style.transform = `translateY(${-e * U * 5}px)`;
      palavrasTitulo.forEach((palavra) => { palavra.style.opacity = '1'; palavra.style.transform = 'none'; });
    } else {
      tituloAbertura.style.opacity = '0';
    }

    // Cartão: revelação na abertura, pose nova a cada benefício, medalhão no lockup
    const poseAtual = pose(ato), poseAntes = pose(anterior);
    let kPose, opacidadeCartao = 1;
    if (ato.tipo === 'abertura') {
      kPose = mola(faixa(local, 0.05, Math.max(0.6, ato.dur * 0.78)));
      opacidadeCartao = clamp(kPose, 0, 1);
      const revela = saida(faixa(local, 0.1, Math.max(0.65, ato.dur * 0.85)));
      camadasCaixa.style.clipPath = `inset(${(1 - revela) * 74}% 0 0 0 round ${U * 6}px)`;
    } else {
      kPose = saida(faixa(local, 0, ato.tipo === 'encerramento' ? 0.85 : 0.6));
      camadasCaixa.style.clipPath = '';
    }
    const flutua = ato.tipo === 'meio' ? Math.sin(t * 0.9) * U * 0.6 : 0;
    const cx = mistura(ato.tipo === 'abertura' ? 0 : poseAntes.x, poseAtual.x, kPose);
    const cy = mistura(ato.tipo === 'abertura' ? U * 24 : poseAntes.y, poseAtual.y, kPose) + flutua;
    const escala = mistura(ato.tipo === 'abertura' ? 0.76 : poseAntes.escala, poseAtual.escala, kPose)
      * (ato.tipo === 'meio' ? 1 + 0.02 * Math.sin(p * Math.PI) : 1);
    const rot = mistura(ato.tipo === 'abertura' ? -2 : poseAntes.rot, poseAtual.rot, kPose);
    cartao.style.opacity = String(opacidadeCartao);
    cartao.style.borderRadius = `${mistura(poseAntes.raio, poseAtual.raio, kPose)}px`;
    cartao.style.transform = `translateX(-50%) translate(${cx}px, ${cy}px) rotate(${rot}deg) scale(${escala})`;
    const centroY = centroBaseY + cy;

    // Anel que abre a cada ato, centrado no cartão
    const pulsoAnel = faixa(local, 0, 1.1);
    anel.style.top = `${centroY}px`;
    anel.style.opacity = String(0.55 * (1 - pulsoAnel));
    anel.style.transform = `translate(-50%, -50%) scale(${0.72 + 0.55 * saida(pulsoAnel)})`;

    // Camada (foto/ícone) e selo da cena atual cruzam com os da anterior
    const camadaAtual = ato.tipo === 'abertura' ? 0 : ato.tipo === 'encerramento' ? camadas.length - 1 : ato.i;
    const camadaAntes = anterior.tipo === 'abertura' ? 0 : anterior.tipo === 'encerramento' ? camadas.length - 1 : anterior.i;
    const eCamada = ai === 0 ? 1 : saida(faixa(local, 0, 0.5));
    camadas.forEach((camada, i) => {
      camada.style.opacity = String(i === camadaAtual ? eCamada : i === camadaAntes ? 1 - eCamada : 0);
    });
    const seloVisivel = ato.tipo === 'abertura' || (ato.tipo === 'meio' && (meio[ato.i].tipo === 'produto' || meio[ato.i].tipo === 'cartao'));
    const eSelo = mola(faixa(local, 0.3, 0.9));
    selo.style.opacity = String(seloVisivel ? clamp(eSelo, 0, 1) : 0);
    selo.style.transform = `scale(${Math.max(0.01, eSelo)}) rotate(${-8 + 8 * saida(faixa(local, 0.3, 0.9))}deg)`;
    selos.forEach((im, i) => { if (im) im.style.opacity = String(i === camadaAtual ? eCamada : i === camadaAntes ? 1 - eCamada : 0); });

    // Cena número: anel completa ao redor do medalhão; cena passo: número carimba
    const ehNumero = ato.tipo === 'meio' && meio[ato.i].tipo === 'numero';
    anelNumero.style.top = `${centroY}px`;
    anelNumero.style.opacity = String(ehNumero ? saida(faixa(local, 0, 0.4)) : 0);
    circuloNumero.setAttribute('stroke-dashoffset', String(289 * (1 - (ehNumero ? saida(faixa(p, 0.05, 0.85)) : 0))));
    const ehPasso = ato.tipo === 'meio' && meio[ato.i].tipo === 'passo';
    const ePasso = mola(faixa(local, 0.15, 0.75));
    passoNum.style.top = `${centroY}px`;
    passoNum.style.opacity = String(ehPasso ? clamp(ePasso, 0, 1) : 0);
    passoNum.style.transform = `translate(-50%, -50%) scale(${Math.max(0.01, ePasso)}) rotate(${(1 - clamp(ePasso, 0, 1)) * -10}deg)`;

    // Frases do meio: a atual entra palavra a palavra na posição do seu tipo; a anterior sai
    frases.forEach((f, i) => {
      const yBase = fraseY(meio[i].tipo);
      if (ato.tipo === 'meio' && i === ato.i) {
        f.caixa.style.opacity = '1';
        f.caixa.style.transform = `translateY(${yBase + (1 - saida(faixa(local, 0, 0.5))) * U * 3}px)`;
        f.palavras.forEach((palavra, k) => {
          const passoPalavra = Math.min(0.09, (ato.dur * 0.55) / Math.max(1, f.palavras.length));
          const e = saida(faixa(local, 0.08 + k * passoPalavra, 0.08 + k * passoPalavra + Math.min(0.45, ato.dur * 0.35)));
          palavra.style.opacity = String(e);
          palavra.style.transform = `translateY(${(1 - e) * 0.55}em) rotate(${(1 - e) * 3}deg)`;
        });
      } else if ((ato.tipo === 'meio' && i === ato.i - 1 && local < 0.45) || (ato.tipo === 'encerramento' && i === frases.length - 1 && local < 0.45)) {
        const e = saida(faixa(local, 0, 0.45));
        f.caixa.style.opacity = String(1 - e);
        f.caixa.style.transform = `translateY(${yBase - e * U * 4}px)`;
        f.palavras.forEach((palavra) => { palavra.style.opacity = '1'; palavra.style.transform = 'none'; });
      } else {
        f.caixa.style.opacity = '0';
        f.caixa.style.transform = `translateY(${yBase + U * 4}px)`;
      }
    });

    // Lockup final: marca entra da direita, chamada carimba em pílula e pulsa uma vez
    if (ato.tipo === 'encerramento') {
      const eMarca = saida(faixa(local, 0.25, 1.15));
      lockup.style.opacity = '1';
      lockupTitulo.style.opacity = String(eMarca);
      lockupTitulo.style.transform = `translateX(${(1 - eMarca) * U * 26}px)`;
      const logoFinal = lockup.querySelector('.lockup-logo');
      if (logoFinal) { logoFinal.style.opacity = String(eMarca); logoFinal.style.transform = `translateX(${(1 - eMarca) * U * 26}px)`; }
      const eCta = mola(faixa(local, 0.75, 1.55));
      const pulso = 1 + 0.05 * Math.sin(faixa(local, 1.55, 2.3) * Math.PI);
      ctaFinal.style.opacity = String(clamp(eCta, 0, 1));
      ctaFinal.style.transform = `scale(${Math.max(0.01, eCta) * pulso})`;
    } else {
      lockup.style.opacity = '0';
    }

    barras.forEach((barra, i) => { barra.style.width = `${i < ai ? 100 : i === ai ? p * 100 : 0}%`; });
  }

  // Prévia: palco em tamanho de vídeo, encolhido para caber na tela; clique pausa
  function ajustar() {
    const k = Math.min(innerWidth / W, innerHeight / H);
    palco.style.transform = `translate(-50%, -50%) scale(${k})`;
  }
  ajustar(); addEventListener('resize', ajustar);
  const parada = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const atoParada = atos[Math.min(1, atos.length - 1)];
  let tocando = !parada, base = performance.now(), tPausa = parada ? atoParada.inicio + atoParada.dur * 0.8 : 0, gravando = false;
  function laco(agora) {
    if (tocando && !gravando && !document.hidden) desenhar(((agora - base) / 1000) % DUR);
    requestAnimationFrame(laco);
  }
  function alternar() {
    if (tocando) { tPausa = ((performance.now() - base) / 1000) % DUR; tocando = false; }
    else { base = performance.now() - tPausa * 1000; tocando = true; }
    botao.hidden = tocando;
  }
  palco.addEventListener('click', alternar); botao.addEventListener('click', alternar);
  addEventListener('keydown', (e) => { if (e.key === ' ') { e.preventDefault(); alternar(); } });

  // Quadro do vídeo: foto do palco no instante pedido (mesmo protocolo do motor clássico)
  const estiloTexto = document.querySelector('style').textContent;
  async function quadroCheio(i) {
    desenhar(Math.min(DUR - 0.001, i / D.fps));
    const clone = palco.cloneNode(true);
    clone.style.transform = 'none';
    clone.style.position = 'relative';
    clone.style.left = '0'; clone.style.top = '0';
    clone.setAttribute('xmlns', 'http://www.w3.org/1999/xhtml');
    const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="${W}" height="${H}"><style>${estiloTexto.replace(/]]>/g, '')}</style><foreignObject width="100%" height="100%">${new XMLSerializer().serializeToString(clone)}</foreignObject></svg>`;
    const img = new Image();
    await new Promise((ok, falha) => { img.onload = ok; img.onerror = falha; img.src = `data:image/svg+xml;charset=utf-8,${encodeURIComponent(svg)}`; });
    const cv = document.createElement('canvas'); cv.width = W; cv.height = H;
    const ctx = cv.getContext('2d', { alpha: false });
    ctx.fillStyle = FUNDO; ctx.fillRect(0, 0, W, H);
    ctx.drawImage(img, 0, 0, W, H);
    return createImageBitmap(cv);
  }
  let pronto = false;
  const avisar = (msg, transf) => { if (window.parent !== window) window.parent.postMessage(Object.assign({ drive: 'motion' }, msg), '*', transf || []); };
  addEventListener('message', async (e) => {
    const d = e.data;
    if (e.source !== window.parent || !d || d.drive !== 'motion') return;
    if (d.cmd === 'ping' && pronto) avisar({ cmd: 'pronto', quebradas: [] });
    if (d.cmd === 'quadro') {
      gravando = true;
      try { const bmp = await quadroCheio(d.i); avisar({ cmd: 'quadro', i: d.i, bmp }, [bmp]); }
      catch (erro) { avisar({ cmd: 'erro', i: d.i, erro: String(erro && erro.message || erro) }); }
    }
    if (d.cmd === 'fim') { gravando = false; base = performance.now(); }
    if (d.cmd === 'conferir') {
      const res = atos.map((ato, ai) => {
        desenhar(Math.min(DUR - 0.001, ato.inicio + ato.dur * 0.85));
        const alvo = ato.tipo === 'abertura' ? tituloAbertura : ato.tipo === 'encerramento' ? ctaFinal : frases[ato.i].caixa;
        const texto = ato.tipo === 'abertura' ? tituloTexto : ato.tipo === 'encerramento' ? ctaTexto : meio[ato.i].texto;
        const r = alvo.getBoundingClientRect();
        const palcoR = palco.getBoundingClientRect();
        const k = W / palcoR.width;
        // Dentro do quadro do vídeo (o palco), não da janela: a prévia pode estar fora da tela
        const caixa = { T: texto, tam: Math.round(parseFloat(alvo.style.fontSize) || 0), dentro: true, noQuadro: r.left >= palcoR.left - 1 && r.top >= palcoR.top - 1 && r.right <= palcoR.right + 1 && r.bottom <= palcoR.bottom + 1 };
        caixa.dentro = caixa.noQuadro && r.width * k <= W;
        return { cena: ai, p: 0.85, caixas: [caixa] };
      });
      const fora = res.flatMap((r) => r.caixas.filter((c) => !c.dentro).map((c) => ({ cena: r.cena, T: c.T }))); avisar({ cmd: 'conferir', res, fora, quebradas: fora, area: { x: 0, y: 0, w: W, h: H } });
    }
  });
  const fonte = document.fonts && document.fonts.load ? document.fonts.load('800 60px "DriveM"').catch(() => null) : Promise.resolve();
  const imagens = Promise.all([...palco.querySelectorAll('img')].map((im) => (im.decode ? im.decode().catch(() => null) : null)));
  Promise.race([Promise.all([fonte, imagens]), new Promise((r) => setTimeout(r, 2500))]).then(() => {
    pronto = true;
    botao.hidden = tocando;
    desenhar(tocando ? 0 : tPausa);
    requestAnimationFrame(laco);
    avisar({ cmd: 'pronto', quebradas: [] });
  });
}

function montarHTMLProdutoHero(r, fonte = '', midia = {}) {
  const corValida = (v, padrao) => (/^#[0-9a-f]{6}$/i.test(v || '') ? v : padrao);
  const iconeSvg = (nome, cor, largura) => (nome && ICONES[nome]
    ? `data:image/svg+xml;base64,${btoa(`<svg xmlns="http://www.w3.org/2000/svg" width="240" height="240" viewBox="0 0 24 24" fill="none" stroke="${cor}" stroke-width="${largura}" stroke-linecap="round" stroke-linejoin="round">${ICONES[nome]}</svg>`)}`
    : null);
  const fotoDaCena = (c) => {
    const fotoUsuario = Number.isInteger(c.foto_usuario) ? midia.imagens?.[c.foto_usuario] : null;
    const fotoGerada = c.imagem?.b64 ? `data:${c.imagem.tipo || 'image/jpeg'};base64,${c.imagem.b64}` : null;
    return imagemSegura(fotoUsuario || fotoGerada);
  };
  // As cenas do servidor viajam para o template: tipo, ícone e foto de cada frase
  const cenas = (r.cenas || []).map((c) => ({
    inicio: Number(c.inicio) || 0, fim: Number(c.fim) || 0, frase: c.frase, cena: c.cena || '',
    icone: iconeSvg(c.icone, corValida(r.paleta?.fundo, '#000000'), 1.8),
    iconeClaro: iconeSvg(c.icone, corValida(r.paleta?.texto, '#ffffff'), 1.5),
    foto: fotoDaCena(c),
  }));
  const cenaIcone = (r.cenas || []).find((c) => c.icone && ICONES[c.icone]);
  const dados = {
    formato: r.formato, w: r.w, h: r.h, fps: r.fps || 30, duracao: r.duracao,
    paleta: r.paleta, textos: r.textos, titulo: r.titulo || '', cenas,
    logo: imagemSegura(midia.logo),
    foto: imagemSegura(midia.imagens?.[0]) || cenas.find((c) => c.foto)?.foto || null,
    icone: cenaIcone ? iconeSvg(cenaIcone.icone, corValida(r.paleta?.fundo, '#000000'), 1.8) : null,
    iconeTexto: cenaIcone ? iconeSvg(cenaIcone.icone, corValida(r.paleta?.texto, '#ffffff'), 1.5) : null,
  };
  const json = JSON.stringify(dados).replace(/</g, '\\u003c');
  const u = Math.min(r.w, r.h) / 100;
  return `<!doctype html>
<html lang="pt-BR"><head><meta charset="utf-8">
<meta http-equiv="Content-Security-Policy" content="default-src 'none'; script-src 'unsafe-inline'; style-src 'unsafe-inline'; font-src data:; img-src data: blob:">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>${escH(r.titulo || 'Animação')}</title>
<style>
${fonte ? `@font-face{font-family:"DriveM";src:url(data:font/woff2;base64,${fonte}) format("woff2");font-weight:200 800;font-display:block}` : ''}
*{box-sizing:border-box;margin:0;padding:0}
html,body{height:100%;background:#0b0b10;overflow:hidden;font-family:"DriveM","Arial Black","Segoe UI",system-ui,sans-serif}
#palco{position:absolute;left:50%;top:50%;overflow:hidden;cursor:pointer;transform-origin:center;font-family:"DriveM","Arial Black","Segoe UI",system-ui,sans-serif}
.fundo-ato{position:absolute;inset:0;pointer-events:none;opacity:0}
.fundo-ato.abertura{background:radial-gradient(circle at 50% 38%,transparent 0%,var(--fundo) 78%)}
.fundo-ato.final{background:linear-gradient(200deg,var(--fundo2) 0%,var(--fundo) 72%)}
.aurora{position:absolute;border-radius:50%;pointer-events:none}
.aurora.a{width:${u * 95}px;height:${u * 95}px;left:${-u * 30}px;top:${-u * 34}px;background:radial-gradient(circle,var(--destaque) 0%,transparent 62%);opacity:.34}
.aurora.b{width:${u * 85}px;height:${u * 85}px;right:${-u * 28}px;bottom:${-u * 30}px;background:radial-gradient(circle,var(--texto) 0%,transparent 62%);opacity:.16}
.pontos{position:absolute;inset:0;background-image:radial-gradient(var(--texto) ${Math.max(2, u * 0.32)}px,transparent ${Math.max(2.6, u * 0.42)}px);background-size:${u * 5.2}px ${u * 5.2}px;opacity:.13;pointer-events:none}
.halo{position:absolute;left:50%;top:42%;width:${u * 88}px;height:${u * 88}px;border-radius:50%;background:radial-gradient(circle,var(--destaque) 0%,transparent 62%);opacity:0;pointer-events:none}
.anel{position:absolute;left:50%;top:42%;width:${u * 72}px;height:${u * 72}px;border:${Math.max(3, u * 0.55)}px solid var(--destaque);border-radius:50%;pointer-events:none}
.topo{position:absolute;left:${u * 8}px;right:${u * 8}px;top:${u * 6.5}px;display:flex;align-items:center;justify-content:space-between;gap:${u * 3}px;z-index:3}
.marca{display:flex;align-items:center;gap:${u * 2}px;font-size:${u * 3.9}px;font-weight:800;letter-spacing:.04em;text-transform:uppercase;white-space:nowrap;overflow:hidden}
.marca .logo{height:${u * 6}px;width:auto;max-width:${u * 22}px;object-fit:contain}
.contador{font-size:${u * 3}px;font-weight:700;letter-spacing:.18em;opacity:.75;white-space:nowrap}
.titulo-abertura{position:absolute;left:${u * 8}px;right:${u * 8}px;top:${u * 6.5}px;font-weight:800;line-height:1.02;letter-spacing:-.01em;text-wrap:balance;z-index:3}
.titulo-abertura .palavra{display:inline-block}
.titulo-abertura .palavra.forte{color:var(--destaque)}
.cartao{position:absolute;left:50%;top:13%;width:min(${r.w * 0.8}px,${u * 84}px);height:min(${r.h * 0.46}px,${u * 84}px);border-radius:${u * 6}px;background:linear-gradient(150deg,var(--texto) 0%,var(--destaque) 160%);box-shadow:0 ${u * 5}px ${u * 12}px rgba(0,0,0,.42);z-index:2}
.camadas{position:absolute;inset:0;border-radius:inherit;overflow:hidden}
.camada{position:absolute;inset:0;opacity:0}
.camada .foto{width:100%;height:100%;object-fit:cover;display:block}
.forma{position:absolute;inset:0;overflow:hidden;background:radial-gradient(circle at 78% 16%,color-mix(in srgb,var(--destaque) 52%,transparent) 0%,transparent 48%),linear-gradient(150deg,var(--fundo2),var(--fundo) 135%)}
.forma-brilho{position:absolute;width:64%;height:64%;left:18%;top:16%;border-radius:50%;background:radial-gradient(circle,var(--texto) 0%,transparent 64%);opacity:.28}
.forma-icone{position:absolute;left:50%;top:50%;width:52%;height:52%;transform:translate(-50%,-50%);opacity:.92}
.selo{position:absolute;right:${-u * 3.5}px;bottom:${-u * 3.5}px;width:${u * 15}px;height:${u * 15}px;border-radius:50%;background:var(--destaque);box-shadow:0 ${u * 2}px ${u * 5}px rgba(0,0,0,.35);z-index:3}
.selo-icone{position:absolute;left:21%;top:21%;width:58%;height:58%}
.anel-numero{position:absolute;left:50%;width:${u * 54}px;height:${u * 54}px;transform:translate(-50%,-50%) rotate(-90deg);opacity:0;z-index:3;pointer-events:none}
.passo-num{position:absolute;left:50%;width:${u * 20}px;height:${u * 20}px;border-radius:50%;background:var(--destaque);color:var(--fundo);font-size:${u * 11}px;font-weight:800;display:grid;place-items:center;box-shadow:0 ${u * 2}px ${u * 6}px rgba(0,0,0,.35);opacity:0;z-index:3}
.manchetes{position:absolute;left:${u * 8}px;right:${u * 8}px;bottom:${u * 13}px;height:${u * 34}px;z-index:3}
.frase{position:absolute;left:0;right:0;bottom:0;font-weight:800;line-height:1.04;letter-spacing:-.01em;text-wrap:balance}
.frase .palavra{display:inline-block}
.frase .palavra.forte{color:var(--destaque)}
.frase.tipo-manchete,.frase.tipo-numero,.frase.tipo-passo{text-align:center}
.frase.tipo-cartao{background:var(--texto);color:var(--fundo);border-radius:${u * 4.5}px;padding:${u * 4.5}px ${u * 5}px;box-shadow:0 ${u * 3}px ${u * 9}px rgba(0,0,0,.35)}
.frase.tipo-cartao .palavra.forte{color:var(--fundo2)}
.lockup{position:absolute;left:${u * 8}px;right:${u * 8}px;top:52%;text-align:center;z-index:3;opacity:0}
.lockup-logo{height:${u * 15}px;width:auto;max-width:${u * 60}px;object-fit:contain}
.lockup-titulo{font-weight:800;line-height:1.04;letter-spacing:-.01em;text-wrap:balance}
.cta-final{display:inline-block;margin-top:${u * 4.5}px;background:var(--destaque);color:var(--fundo);border-radius:999px;padding:${u * 3.4}px ${u * 6.5}px;font-weight:800;line-height:1.05;box-shadow:0 ${u * 3}px ${u * 8}px rgba(0,0,0,.35);max-width:100%}
.progresso{position:absolute;left:${u * 8}px;right:${u * 8}px;bottom:${u * 7}px;display:flex;gap:${u * 1.6}px;z-index:3}
.progresso .barra{flex:1;height:${Math.max(5, u * 0.9)}px;border-radius:999px;background:color-mix(in srgb,var(--texto) 28%,transparent);overflow:hidden}
.progresso .barra i{display:block;height:100%;width:0;background:var(--destaque);border-radius:999px}
#play{position:fixed;inset:0;margin:auto;width:84px;height:84px;border-radius:50%;border:0;background:rgba(0,0,0,.55);color:#fff;font-size:34px;cursor:pointer;z-index:5}
#play[hidden]{display:none}
</style></head>
<body><main id="palco" aria-label="${escH(r.titulo || 'Animação')}"></main><button id="play" type="button" aria-label="Tocar" hidden>&#9654;</button>
<script>window.__M=${json};</script>
<script>(${templateProdutoHero.toString()})();</script>
</body></html>`;
}

export function montarHTML(r, fonte = '', midia = {}) {
  if (r.template === 'produto-hero') return montarHTMLProdutoHero(r, fonte, midia);
  const temMapaFotos = r.cenas.some((c) => Number.isInteger(c.foto_usuario));
  const dados = {
    formato: r.formato, w: r.w, h: r.h, fps: r.fps || 30, duracao: r.duracao, paleta: r.paleta, textos: r.textos,
    cenas: r.cenas.map((c) => ({ inicio: c.inicio, fim: c.fim, frase: c.frase, efeito: c.efeito, transicao: c.transicao, cena: c.cena || null, codigo: cenaSegura(c.codigo) ? true : false })),
    logo: imagemSegura(midia.logo), foto: temMapaFotos ? null : imagemSegura(midia.imagens?.[0]),
    // Parte 4: o ícone de cada cena (Lucide, na cor de destaque) e a foto que o servidor gerou para a cena
    icones: r.cenas.map((c) => (c.icone && ICONES[c.icone] ? `data:image/svg+xml;base64,${btoa(`<svg xmlns="http://www.w3.org/2000/svg" width="240" height="240" viewBox="0 0 24 24" fill="none" stroke="${/^#[0-9a-f]{6}$/i.test(r.paleta?.fundo || '') ? r.paleta.fundo : '#000000'}" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">${ICONES[c.icone]}</svg>`)}` : null)),
    fotos: r.cenas.map((c) => {
      const fotoUsuario = Number.isInteger(c.foto_usuario) ? midia.imagens?.[c.foto_usuario] : null;
      const fotoGerada = c.imagem?.b64 ? `data:${c.imagem.tipo || 'image/jpeg'};base64,${c.imagem.b64}` : null;
      return imagemSegura(fotoUsuario || fotoGerada);
    }),
  };
  const json = JSON.stringify(dados).replace(/</g, '\\u003c');
  const cenas = r.cenas.map((c, i) => (cenaSegura(c.codigo) ? `<script>__C[${i}]=function(ctx,p,W,H,M,T,s){\n${c.codigo}\n};</script>` : '')).join('\n');
  return `<!doctype html>
<html lang="pt-BR"><head><meta charset="utf-8">
<meta http-equiv="Content-Security-Policy" content="default-src 'none'; script-src 'unsafe-inline'; style-src 'unsafe-inline'; font-src data:; img-src data: blob:">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>${escH(r.titulo || 'Animação')}</title>
<style>
${fonte ? `@font-face{font-family:"DriveM";src:url(data:font/woff2;base64,${fonte}) format("woff2");font-weight:200 800;font-display:block}` : ''}
html,body{margin:0;height:100%;background:#0b0b10}
body{display:grid;place-items:center;overflow:hidden;font-family:system-ui,sans-serif}
#v{display:block;width:min(100vw,calc(100vh * ${r.w} / ${r.h}));aspect-ratio:${r.w} / ${r.h};cursor:pointer;background:${escH(r.paleta?.fundo || '#000')}}
#play{position:fixed;inset:0;margin:auto;width:84px;height:84px;border-radius:50%;border:0;background:rgba(0,0,0,.55);color:#fff;font-size:34px;cursor:pointer}
#play[hidden]{display:none}
</style></head>
<body><canvas id="v" width="${r.w}" height="${r.h}" aria-label="${escH(r.titulo || 'Animação')}"></canvas><button id="play" type="button" aria-label="Tocar" hidden>&#9654;</button>
<script>window.__M=${json};window.__C=[];</script>
${cenas}
<script>(${motor.toString()})();</script>
</body></html>`;
}

// ======================================================================================================
// Vídeo: pede cada quadro ao iframe e grava (MP4 com WebCodecs; sem H.264, WebM com MediaRecorder)
// ======================================================================================================
function conversa(ifr) {
  const esperando = new Map();
  let aoPronto = null;
  const ouvir = (e) => {
    if (e.source !== ifr.contentWindow || !e.data || e.data.drive !== 'motion') return;
    const d = e.data;
    if (d.cmd === 'pronto' && aoPronto) { aoPronto(d); aoPronto = null; }
    if ((d.cmd === 'quadro' || d.cmd === 'erro') && esperando.has(d.i)) { const [ok, falha] = esperando.get(d.i); esperando.delete(d.i); d.cmd === 'quadro' ? ok(d.bmp) : falha(new Error(d.erro)); }
    if (d.cmd === 'conferir' && esperando.has('conferir')) { esperando.get('conferir')[0](d); esperando.delete('conferir'); }
  };
  addEventListener('message', ouvir);
  const enviar = (msg) => ifr.contentWindow.postMessage(Object.assign({ drive: 'motion' }, msg), '*');
  return {
    pronto: () => new Promise((ok, falha) => {
      aoPronto = ok;
      let n = 0;
      const t = setInterval(() => { if (!aoPronto) return clearInterval(t); if (++n > 50) { clearInterval(t); falha(new Error('A prévia não respondeu. Recarregue a tela.')); } enviar({ cmd: 'ping' }); }, 200);
      enviar({ cmd: 'ping' });
    }),
    quadro: (i) => new Promise((ok, falha) => { esperando.set(i, [ok, falha]); enviar({ cmd: 'quadro', i }); }),
    conferir: () => new Promise((ok) => { esperando.set('conferir', [ok]); enviar({ cmd: 'conferir' }); }),
    fim: () => { enviar({ cmd: 'fim' }); removeEventListener('message', ouvir); },
  };
}

async function codecH264(w, h) {
  if (typeof VideoEncoder === 'undefined' || typeof VideoFrame === 'undefined') return null;
  const base = { width: w, height: h, bitrate: w * h > 1.5e6 ? 8_000_000 : 6_000_000, framerate: 30, avc: { format: 'avc' } };
  for (const codec of ['avc1.640028', 'avc1.4d0028', 'avc1.42e028', 'avc1.640032', 'avc1.4d0032', 'avc1.42e032']) {
    try { const s = await VideoEncoder.isConfigSupported({ ...base, codec }); if (s.supported) return { ...base, codec }; } catch { /* próximo */ }
  }
  return null;
}

export async function conferir(ifr) {
  const c = conversa(ifr);
  try { await c.pronto(); return await c.conferir(); } finally { c.fim(); }
}

// aoProgresso(feitos, total). Devolve { blob, ext, ms }
export async function gravar(ifr, r, aoProgresso = () => {}) {
  const t0 = performance.now();
  const c = conversa(ifr);
  const N = Math.round(r.duracao * (r.fps || 30)), fps = r.fps || 30;
  try {
    await c.pronto();
    const cfg = await codecH264(r.w, r.h);
    if (cfg) {
      const amostras = []; let desc = null, erro = null;
      const enc = new VideoEncoder({
        output: (ch, meta) => {
          const dd = meta?.decoderConfig?.description;
          if (dd && !desc) desc = dd instanceof ArrayBuffer ? new Uint8Array(dd.slice(0)) : new Uint8Array(dd.buffer.slice(dd.byteOffset, dd.byteOffset + dd.byteLength));
          const b = new Uint8Array(ch.byteLength); ch.copyTo(b);
          amostras.push({ dados: b, chave: ch.type === 'key', ts: ch.timestamp });
        },
        error: (e) => { erro = e; },
      });
      enc.configure(cfg);
      let prox = c.quadro(0);
      for (let i = 0; i < N; i++) {
        if (erro) throw erro;
        const bmp = await prox;
        if (i + 1 < N) prox = c.quadro(i + 1); // o próximo quadro é desenhado enquanto este é codificado
        const vf = new VideoFrame(bmp, { timestamp: Math.round((i * 1e6) / fps), duration: Math.round(1e6 / fps) });
        enc.encode(vf, { keyFrame: i % (fps * 2) === 0 });
        vf.close(); bmp.close();
        while (enc.encodeQueueSize > 6) await new Promise((ok) => setTimeout(ok, 4));
        aoProgresso(i + 1, N);
      }
      await enc.flush(); enc.close();
      if (erro) throw erro;
      if (desc && amostras.length === N) return { blob: mp4({ w: r.w, h: r.h, fps, avcC: desc, amostras }), ext: 'mp4', ms: performance.now() - t0 };
    }
    return { ...(await gravarComRecorder(c, r, N, fps, aoProgresso)), ms: performance.now() - t0 };
  } finally { c.fim(); }
}

// Sem H.264 no WebCodecs: o quadro pronto vai para um canvas e o MediaRecorder grava (WebM na maioria).
// O gravador fica pausado enquanto o próximo quadro é desenhado e grava 1/30 s de cada um: a duração sai certa mesmo
// num aparelho lento.
async function gravarComRecorder(c, r, N, fps, aoProgresso) {
  if (typeof MediaRecorder === 'undefined') throw new Error('Este navegador não grava vídeo. Use o Chrome, o Edge ou o Safari atualizados.');
  const cv = document.createElement('canvas'); cv.width = r.w; cv.height = r.h;
  const cx = cv.getContext('2d');
  const tipos = ['video/webm;codecs=vp9', 'video/webm;codecs=vp8', 'video/webm', 'video/mp4'];
  const mime = tipos.find((t) => MediaRecorder.isTypeSupported(t)) || '';
  const fluxo = cv.captureStream(0);
  const trilha = fluxo.getVideoTracks()[0];
  const rec = new MediaRecorder(fluxo, { mimeType: mime, videoBitsPerSecond: 8_000_000 });
  const partes = []; rec.ondataavailable = (e) => e.data.size && partes.push(e.data);
  const parou = new Promise((ok) => { rec.onstop = ok; });
  const dormir = (ms) => new Promise((ok) => setTimeout(ok, ms));
  for (let i = 0; i < N; i++) {
    const bmp = await c.quadro(i);
    cx.drawImage(bmp, 0, 0); bmp.close();
    if (i === 0) rec.start(); else rec.resume();
    if (trilha.requestFrame) trilha.requestFrame();
    const t = performance.now(); await dormir(1000 / fps - 2); while (performance.now() - t < 1000 / fps) await dormir(1);
    if (i < N - 1) rec.pause();
    aoProgresso(i + 1, N);
  }
  rec.stop(); await parou;
  const tipo = (mime.split(';')[0] || 'video/webm');
  return { blob: new Blob(partes, { type: tipo }), ext: tipo.includes('mp4') ? 'mp4' : 'webm' };
}

// ---------- MP4 (ISO BMFF) com 1 trilha H.264: ftyp + moov + mdat ----------
function mp4({ w, h, fps, avcC, amostras }) {
  const enc = new TextEncoder();
  const u32 = (n) => { const b = new Uint8Array(4); new DataView(b.buffer).setUint32(0, n >>> 0); return b; };
  const u16 = (n) => { const b = new Uint8Array(2); new DataView(b.buffer).setUint16(0, n & 0xffff); return b; };
  const i32 = (n) => { const b = new Uint8Array(4); new DataView(b.buffer).setInt32(0, n | 0); return b; };
  const zeros = (n) => new Uint8Array(n);
  const juntar = (partes) => { const t = partes.reduce((s, p) => s + p.length, 0); const o = new Uint8Array(t); let k = 0; for (const p of partes) { o.set(p, k); k += p.length; } return o; };
  const caixa = (tipo, ...partes) => { const corpo = juntar(partes); return juntar([u32(corpo.length + 8), enc.encode(tipo), corpo]); };
  const cheia = (tipo, v, flags, ...partes) => caixa(tipo, new Uint8Array([v, (flags >> 16) & 255, (flags >> 8) & 255, flags & 255]), ...partes);
  const matriz = juntar([0x00010000, 0, 0, 0, 0x00010000, 0, 0, 0, 0x40000000].map(u32));
  const n = amostras.length, ESC = fps * 1000, DELTA = 1000;
  const durMov = Math.round((n * 1000) / fps);
  // composição: se o codificador reordenar quadros, o ctts guarda a diferença entre exibição e decodificação
  const offs = amostras.map((a, i) => Math.round(((a.ts * ESC) / 1e6)) - i * DELTA);
  const comCtts = offs.some((o) => o !== 0);
  const ftyp = caixa('ftyp', enc.encode('isom'), u32(512), enc.encode('isom'), enc.encode('iso2'), enc.encode('avc1'), enc.encode('mp41'));
  const moov = (offset) => caixa('moov',
    cheia('mvhd', 0, 0, u32(0), u32(0), u32(1000), u32(durMov), u32(0x00010000), u16(0x0100), u16(0), zeros(8), matriz, zeros(24), u32(2)),
    caixa('trak',
      cheia('tkhd', 0, 3, u32(0), u32(0), u32(1), u32(0), u32(durMov), zeros(8), u16(0), u16(0), u16(0), u16(0), matriz, u32(w * 65536), u32(h * 65536)),
      caixa('mdia',
        cheia('mdhd', 0, 0, u32(0), u32(0), u32(ESC), u32(n * DELTA), u16(0x55c4), u16(0)),
        cheia('hdlr', 0, 0, u32(0), enc.encode('vide'), zeros(12), enc.encode('VideoHandler\0')),
        caixa('minf',
          cheia('vmhd', 0, 1, u16(0), zeros(6)),
          caixa('dinf', cheia('dref', 0, 0, u32(1), cheia('url ', 0, 1))),
          caixa('stbl',
            cheia('stsd', 0, 0, u32(1), caixa('avc1', zeros(6), u16(1), zeros(16), u16(w), u16(h), u32(0x00480000), u32(0x00480000), u32(0), u16(1), zeros(32), u16(0x0018), u16(0xffff), caixa('avcC', avcC))),
            cheia('stts', 0, 0, u32(1), u32(n), u32(DELTA)),
            ...(comCtts ? [cheia('ctts', 1, 0, u32(n), ...offs.flatMap((o) => [u32(1), i32(o)]))] : []),
            cheia('stss', 0, 0, u32(amostras.filter((a) => a.chave).length), ...amostras.flatMap((a, i) => (a.chave ? [u32(i + 1)] : []))),
            cheia('stsz', 0, 0, u32(0), u32(n), ...amostras.map((a) => u32(a.dados.length))),
            cheia('stsc', 0, 0, u32(1), u32(1), u32(n), u32(1)),
            cheia('stco', 0, 0, u32(1), u32(offset)))))));
  const tamMoov = moov(0).length;
  const tamDados = amostras.reduce((s, a) => s + a.dados.length, 0);
  const mdatCab = juntar([u32(tamDados + 8), enc.encode('mdat')]);
  return new Blob([ftyp, moov(ftyp.length + tamMoov + 8), mdatCab, ...amostras.map((a) => a.dados)], { type: 'video/mp4' });
}
