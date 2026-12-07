// Cartões SINAL VERMELHO, AMARELO e VERDE (Workflow final, Etapa 2.3).
// Quem decide a cor, a variante e a oferta é o servidor (sinal_v3, a partir do uso real da conta); o link e o
// preço especial chegam só por ele. Aqui o cartão é montado com os textos de ofertas.json e os números reais.
import { esc, ic, modal, toast, $ } from './ui.js?v=202612071157';
import * as C from './conta.js?v=202612071157';
import * as D from './dados.js?v=202612071157';
import { evento, enviar } from './uso.js?v=202612071157';

const SEM_SHELL = /^#\/(entrar|cadastro|esqueci|nova-senha|quiz|bem-vindo-pro)/;
let ocupado = false;
let pendente = null;

const preencher = (t, v) => String(t || '').replace(/\{(\w+)\}/g, (_, k) => esc(v[k] ?? ''));
function quando(iso) {
  const d = new Date(iso);
  const dia = d.toLocaleDateString('pt-BR', { day: '2-digit', month: '2-digit' });
  const hora = d.toLocaleTimeString('pt-BR', { hour: '2-digit', minute: '2-digit' });
  return d.toDateString() === new Date().toDateString() ? `hoje às ${hora}` : `${dia} às ${hora}`;
}
// Espera outro aviso grande (nível novo, fase concluída) fechar antes de abrir o cartão
const semModal = () => new Promise((ok) => { const t = setInterval(() => { if (!$('.modal-fundo')) { clearInterval(t); ok(); } }, 400); });

// Teste de tela (prints automáticos) pode desligar o cartão com localStorage "drive-sem-sinal" = "1"
const desligado = () => { try { return localStorage.getItem('drive-sem-sinal') === '1'; } catch { return false; } };

export async function mostrarSinal(momento = 'entrada') {
  if (!C.logado() || C.pro() || desligado()) return;
  if (SEM_SHELL.test(location.hash)) { pendente = momento; return; }
  if (ocupado || $('.modal.sinal')) return;
  ocupado = true;
  try {
    await enviar();
    const [s, cfg] = await Promise.all([C.sinal(momento), D.ofertas()]);
    if (!s?.mostrar) return;
    const [{ linhaNivel }, F] = await Promise.all([import('./telas/nivel.js?v=202612071157'), import('./telas/forbia.js?v=202612071157')]);
    const [L, prox] = await Promise.all([linhaNivel(), F.proximaEtapa()]);
    await semModal();
    if (C.pro() || SEM_SHELL.test(location.hash)) return;
    abrirCartao(s, cfg, L, prox, F.barra);
  } catch { /* sem rede ou sem a função: o app segue sem o cartão */ } finally { ocupado = false; }
}
// Entrou pela tela de login ou pelo quiz: o cartão espera a primeira tela do app
addEventListener('hashchange', () => { if (pendente && !SEM_SHELL.test(location.hash)) { const m = pendente; pendente = null; setTimeout(() => mostrarSinal(m), 900); } });

function textoDa(s, cfg, L) {
  const v = cfg.cores[s.cor].variantes[s.variante] || cfg.cores[s.cor].variantes.a;
  const n = cfg.numero;
  const top = Math.max(1, 100 - (s.percentil || 0));
  const plural = (k, um, varios) => (k === 1 ? um : varios);
  let usa;
  // número só com base de comparação de verdade (20 membros ativos ou mais): nunca "1%" de uma base de 3 pessoas
  if (s.cor === 'vermelho') usa = !s.fixos && (s.x || 0) >= n.vermelho_min_x;
  else if (s.cor === 'verde') usa = !s.fixos && s.motivo !== 'boas_vindas' && top <= n.verde_max_top;
  else usa = Boolean(L.prox);
  const faltam = Math.max(1, L.faltam);
  const vals = { x: s.x, quem: cfg.quem[s.base] || cfg.quem.ativos, top, p: s.percentil, n: faltam, etapas: plural(faltam, 'etapa', 'etapas'),
    nivel: L.prox?.nome, feitas: L.total, etapas_feitas: plural(L.total, 'etapa', 'etapas'), volta: s.volta };
  return { usa, titulo: preencher(v.titulo, vals), texto: preencher(usa ? v.texto : v.sem_numero, vals), motivo: preencher(cfg.motivos[s.motivo], vals) };
}

function abrirCartao(s, cfg, L, prox, barra) {
  const ref = `${s.cor}:${s.variante}:${s.oferta ? s.oferta.tipo : 'nenhuma'}`;
  const t = textoDa(s, cfg, L);
  const o = s.oferta;
  const vals = o ? { preco: o.preco, normal: cfg.preco_normal, quando: quando(o.valido_ate) } : {};
  const oc = o && cfg.oferta[o.tipo];
  const ofertaHTML = !o ? `<p class="mudo">${esc(cfg.oferta.pausa)}</p>` : `<div class="sinal-oferta">
      <span class="sinal-chave" aria-hidden="true">${ic('key-round')}</span>
      <div><b>${preencher(oc.titulo, vals)}</b><p>${preencher(oc.texto, vals)}</p><p class="fraco">${preencher(oc.validade, vals)}</p></div></div>`;
  const botao = !o ? '' : o.tipo === 'pro24'
    ? `<button class="btn acao" data-sinal-resgatar>${ic('key-round')}${esc(oc.botao)}</button>`
    : `<a class="btn acao" href="${esc(o.link)}" target="_blank" rel="noopener" data-sinal-checkout>${ic('key-round')}${preencher(oc.botao, vals)}${ic('external-link')}</a>`;
  const luz = (c) => `<i class="luz luz-${c}${c === s.cor ? ' acesa' : ''}"></i>`;
  const fechar = modal(`<div class="sinal-topo">
      <span class="semaforo" aria-hidden="true">${luz('vermelho')}${luz('amarelo')}${luz('verde')}</span>
      <span class="sinal-rotulo">${esc(cfg.cores[s.cor].rotulo)}</span>
      <button class="sinal-x" data-fechar aria-label="Fechar">${ic('x')}</button></div>
    <div class="modal-corpo">
      <h2>${t.titulo}</h2><p class="sinal-texto">${t.texto}</p>${t.motivo ? `<p class="fraco">${t.motivo}</p>` : ''}
      <div class="sinal-progresso"><p><b>${L.total} ${L.total === 1 ? 'etapa concluída' : 'etapas concluídas'}</b>${s.cor === 'amarelo' && t.usa ? '' : ` · ${esc(L.txt)}`}</p>${L.prox ? barra(L.feitos, L.alvoN) : ''}</div>
      ${ofertaHTML}
      <div class="acoes">${botao}${prox ? `<a class="btn${o ? ' fantasma' : ' acao'}" href="${prox.href}" data-fechar data-sinal-seguir>${esc(cfg.continuar)}${ic('arrow-right')}</a>` : ''}
        <button class="btn fantasma" data-fechar>${esc(cfg.fechar)}</button></div></div>`, { classe: `sinal sinal-${s.cor}` });
  evento('sinal_visto', ref);
  const fundo = $('.modal.sinal')?.closest('.modal-fundo');
  let acao = null;
  fundo?.addEventListener('click', async (e) => {
    if (e.target.closest('[data-sinal-seguir]')) acao = 'seguir';
    if (e.target.closest('[data-sinal-checkout]')) {
      acao = 'checkout'; evento('sinal_clicou', ref); evento('clicou_checkout', `sinal:${ref}`); enviar(); fechar();
    }
    const b = e.target.closest('[data-sinal-resgatar]');
    if (b) {
      acao = 'resgate'; b.disabled = true; evento('sinal_clicou', ref);
      try {
        const r = await C.resgatarSinal(o.id, s.variante);
        fechar();
        toast(preencher(cfg.oferta.resgatado, { quando: quando(r.pro_ate) }), 'key-round', 6000);
        (await import('./app.js?v=202612071157')).render();
      } catch (erro) { b.disabled = false; toast(esc(erro.message), 'triangle-alert'); }
    }
  }, { capture: true }); // antes do clique do modal, para a ação ficar marcada antes de o cartão sumir
  // Fechou sem usar (X, "Agora não", fora do cartão ou Esc): conta para não repetir a mesma oferta
  const obs = new MutationObserver(() => {
    if (fundo && !fundo.isConnected) { obs.disconnect(); if (!acao) { evento('sinal_fechou', ref); enviar(); } }
  });
  obs.observe(document.body, { childList: true });
}
