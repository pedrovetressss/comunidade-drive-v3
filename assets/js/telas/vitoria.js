// Tela de vitória da missão (parte 3.3, planta 1.3 prêmios): o resultado que a pessoa fez (o print ou o link dela)
// e um card para compartilhar, gerado no navegador. Nada é enviado ao servidor.
import { esc, ic, modal, primeiroNome } from '../ui.js?v=202612101202';
import * as C from '../conta.js?v=202612101202';
import * as D from '../dados.js?v=202612101202';
import { cssDaTela } from '../ui.js?v=202612101202';
await cssDaTela(import.meta.url);

const COR = { fundo: '#1b0039', card: '#26004F', sol: '#dfff3f', lilas: '#C9A8FF', branco: '#ffffff' };

async function missao(ref) {
  const r = await D.missao(ref);
  return r && { ...r.missao, jornada: r.jornada.titulo };
}

const carregar = (src) => new Promise((ok, falha) => { const im = new Image(); im.onload = () => ok(im); im.onerror = falha; im.src = src; });

// Quebra o texto em linhas que cabem na largura
function linhas(ctx, texto, larg, max) {
  const out = []; let atual = '';
  for (const p of String(texto).split(/\s+/)) {
    const t = atual ? `${atual} ${p}` : p;
    if (ctx.measureText(t).width > larg && atual) { out.push(atual); atual = p; } else atual = t;
  }
  if (atual) out.push(atual);
  if (out.length > max) { out.length = max; out[max - 1] = `${out[max - 1].replace(/\s+\S*$/, '')}…`; }
  return out;
}

async function desenhar(cv, m, foto, link) {
  await document.fonts.ready;
  const ctx = cv.getContext('2d'); const W = 1080; const H = 1350; const P = 84;
  ctx.fillStyle = COR.fundo; ctx.fillRect(0, 0, W, H);
  try { const logo = await carregar('../assets/img/logo-2p.webp'); ctx.drawImage(logo, P, P, 96, 96 * (logo.height / logo.width)); } catch { /* sem logo, segue */ }
  ctx.fillStyle = COR.sol; ctx.font = "700 30px 'DM Sans', sans-serif"; ctx.fillText('MISSÃO CONCLUÍDA', P, 260);
  ctx.fillStyle = COR.branco; ctx.font = "800 72px 'Bricolage Grotesque', sans-serif";
  let y = 350;
  for (const l of linhas(ctx, m.titulo, W - 2 * P, 3)) { ctx.fillText(l, P, y); y += 84; }
  // Área do resultado: o print da pessoa, ou o resultado da missão em texto
  const top = y + 20; const alt = H - top - 230;
  ctx.fillStyle = COR.card; ctx.beginPath(); ctx.roundRect(P, top, W - 2 * P, alt, 32); ctx.fill();
  if (foto) {
    ctx.save(); ctx.beginPath(); ctx.roundRect(P, top, W - 2 * P, alt, 32); ctx.clip();
    const k = Math.max((W - 2 * P) / foto.width, alt / foto.height);
    ctx.drawImage(foto, P + ((W - 2 * P) - foto.width * k) / 2, top + (alt - foto.height * k) / 2, foto.width * k, foto.height * k);
    ctx.restore();
  } else {
    ctx.fillStyle = COR.lilas; ctx.font = "500 46px 'DM Sans', sans-serif";
    const ls = linhas(ctx, m.resultado.charAt(0).toUpperCase() + m.resultado.slice(1), W - 2 * P - 96, 6);
    let ty = top + (alt - ls.length * 60) / 2 + 40;
    for (const l of ls) { ctx.fillText(l, P + 48, ty); ty += 60; }
  }
  ctx.fillStyle = COR.branco; ctx.font = "700 36px 'DM Sans', sans-serif";
  const nome = C.visitante() ? '' : primeiroNome(C.E.perfil?.nome);
  ctx.fillText(nome ? `${nome} fez com IA` : 'Feito com IA', P, H - 150);
  ctx.fillStyle = COR.lilas; ctx.font = "500 30px 'DM Sans', sans-serif";
  ctx.fillText(link ? link.replace(/^https?:\/\//, '').slice(0, 52) : `Comunidade DRIVE · ${m.jornada}`.slice(0, 60), P, H - 100);
}

// Abre a vitória e resolve quando a pessoa fecha (aí vem o baú, o nível ou a medalha)
export async function mostrarVitoria(r, ref, proxima) {
  const m = await missao(ref);
  if (!m) return;
  const s = r?.dia?.streak || C.sequencia();
  await new Promise((fim) => {
    modal(`<div class="modal-corpo vitoria">
        <span class="rotulo">${ic('circle-check', 'p')} Missão concluída</span>
        <h2>${esc(m.titulo)}</h2>
        <p class="mudo"><b>Resultado:</b> ${esc(m.resultado)}.</p>
        ${s ? `<p class="fraco">${ic('flame', 'p')} ${s} ${s === 1 ? 'dia seguido' : 'dias seguidos'}</p>` : ''}
        <div class="vit-card"><canvas width="1080" height="1350" aria-label="Card da sua missão para compartilhar"></canvas></div>
        <div class="vit-meu">
          <label class="btn">${ic('image')}Pôr o print do resultado<input type="file" accept="image/*" data-vit-foto hidden></label>
          <input type="url" placeholder="ou cole o link do que você fez" data-vit-link aria-label="Link do que você fez">
        </div>
        <div class="acoes"><button class="btn acao" data-vit-compartilhar>${ic('send')}Compartilhar</button>
          <button class="btn" data-vit-baixar>${ic('download')}Baixar imagem</button>
          ${proxima ? `<a class="btn fantasma" href="${esc(proxima.href)}" data-fechar>${esc(proxima.rotulo || 'Próxima missão')}${ic('arrow-right')}</a>` : '<button class="btn fantasma" data-fechar>Continuar</button>'}</div></div>`,
    { classe: 'festa', aoFechar: fim });
    const raiz = document.querySelector('.modal .vitoria');
    const cv = raiz.querySelector('canvas');
    let foto = null; let link = '';
    const redesenhar = () => desenhar(cv, m, foto, link).catch(() => {});
    redesenhar();
    raiz.querySelector('[data-vit-foto]').addEventListener('change', async (e) => {
      const f = e.target.files?.[0]; if (!f) return;
      const url = URL.createObjectURL(f);
      try { foto = await carregar(url); } finally { URL.revokeObjectURL(url); }
      redesenhar();
    });
    raiz.querySelector('[data-vit-link]').addEventListener('input', (e) => { link = e.target.value.trim(); redesenhar(); });
    const arquivo = () => new Promise((ok) => cv.toBlob((b) => ok(new File([b], 'missao-concluida.png', { type: 'image/png' })), 'image/png'));
    const baixar = async () => {
      const a = document.createElement('a'); a.href = URL.createObjectURL(await arquivo()); a.download = 'missao-concluida.png'; a.click();
      setTimeout(() => URL.revokeObjectURL(a.href), 2000);
    };
    raiz.querySelector('[data-vit-baixar]').addEventListener('click', baixar);
    raiz.querySelector('[data-vit-compartilhar]').addEventListener('click', async () => {
      const f = await arquivo();
      const texto = `Missão concluída: ${m.titulo}. Feito com IA na Comunidade DRIVE.${link ? ` ${link}` : ''}`;
      if (navigator.canShare?.({ files: [f] })) { try { await navigator.share({ files: [f], text: texto }); } catch { /* cancelou */ } } else await baixar();
    });
  });
}
