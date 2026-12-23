// Cartões SINAL VERMELHO, AMARELO e VERDE (Workflow final, Etapa 2.3).
// Quem decide a cor, a variante e a oferta é o servidor (sinal_v3, a partir do uso real da conta); o link e o
// preço especial chegam só por ele. Aqui o cartão é montado com os textos de ofertas.json e os números reais.
import { esc, ic, modal, toast, $ } from './ui.js?v=202612231300';
import * as C from './conta.js?v=202612231300';
import * as D from './dados.js?v=202612231300';
import { evento, enviar } from './uso.js?v=202612231300';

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
// Espera outro aviso grande (nível novo, ilha conquistada) fechar antes de abrir o cartão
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
    const [s, cfg, planos] = await Promise.all([C.sinal(momento), D.ofertas(), D.planos()]);
    if (!s?.mostrar) return;
    // Sinal verde só para conta cadastrada que já fez a primeira geração (Pedro, 18/12)
    if (s.cor === 'verde' && (C.visitante() || !(await C.jaGerou()))) return;
    const [{ linhaNivel }, F] = await Promise.all([import('./telas/nivel.js?v=202612231300'), import('./telas/forbia.js?v=202612231300')]);
    const [L, prox] = await Promise.all([linhaNivel(), F.proximaMissao()]);
    await semModal();
    if (C.pro() || SEM_SHELL.test(location.hash)) return;
    const preco = (id) => (planos.opcoes || []).find((x) => x.id === id)?.preco;
    abrirCartao(s, { ...cfg, preco_mensal: preco('mensal') || cfg.preco_mensal, preco_normal: preco('anual') || cfg.preco_normal }, L, prox, F.barra);
  } catch (erro) {
    // Sem rede ou sem a função: o app segue sem o cartão, mas a falha fica
    // registrada em vez de sumir em silêncio (item 54).
    console.error('Não deu para mostrar o cartão de sinal:', erro);
  } finally { ocupado = false; }
}
// Entrou pela tela de login ou pelo quiz: o cartão espera a primeira tela do app
addEventListener('hashchange', () => { if (pendente && !SEM_SHELL.test(location.hash)) { const m = pendente; pendente = null; setTimeout(() => mostrarSinal(m), 900); } });

// AJ2 (C.1): cada cor tem título, 1 linha com o dado real da pessoa e 1 botão. Todo número vem do banco (sinal_v3).
// AJ3 (1.7), pedido do Pedro: o cartão é "uma recompensa que ele ganhou, sem tentar convencer". Com oferta, o título diz o que
// a pessoa ganhou (por tipo de oferta e variante) e a linha diz por quê, com o dado real; sem oferta, fica o título de pausa.
function textoDa(s, cfg, L) {
  const v = cfg.cores[s.cor].variantes[s.variante] || cfg.cores[s.cor].variantes.a;
  const n = cfg.numero;
  const top = Math.max(1, 100 - (s.percentil || 0));
  const plural = (k, um, varios) => (k === 1 ? um : varios);
  const m = s.metricas || {};
  let usa;
  // número só com base de comparação de verdade (20 membros ativos ou mais): nunca "1%" de uma base de 3 pessoas
  if (s.cor === 'vermelho') usa = !s.fixos && (s.x || 0) >= n.vermelho_min_x;
  else if (s.cor === 'verde') usa = !s.fixos && s.motivo !== 'boas_vindas' && top <= n.verde_max_top;
  else usa = Boolean(L.prox);
  const faltam = Math.max(1, L.faltam);
  const d14 = m.dias_14 || 0, e14 = m.missoes_14 || 0;
  // o que a pessoa fez nos últimos 14 dias, só com o que não é zero
  const feito = [d14 && `${d14} ${plural(d14, 'dia ativo', 'dias ativos')}`, e14 && `${e14} ${plural(e14, 'etapa concluída', 'etapas concluídas')}`]
    .filter(Boolean).join(' e ') || `${L.total} ${plural(L.total, 'etapa concluída', 'etapas concluídas')}`;
  const vals = { x: s.x, quem: cfg.quem[s.base] || cfg.quem.ativos, top, p: s.percentil, n: faltam, missoes: plural(faltam, 'etapa', 'etapas'),
    nivel: L.prox?.nome, atual: L.atual?.nome, feitas: L.total, missoes_feitas: plural(L.total, 'etapa', 'etapas'), volta: s.volta,
    feito, d7: m.dias_7 || 0, dias7: plural(m.dias_7 || 0, 'dia', 'dias'), dant: m.dias_ant || 0 };
  const linha = usa ? v.texto : (s.cor === 'amarelo' ? v.sem_numero : (cfg.motivos[s.motivo] || cfg.motivos[s.cor]));
  const o = s.oferta;
  const premio = o && cfg.recompensa?.[o.tipo];
  const titulo = premio ? (premio[s.variante] || premio.a) : (!usa && v.titulo_sem ? v.titulo_sem : v.titulo_pausa);
  const vt = { ...vals, horas: o?.horas ?? 24, preco: o?.preco ?? '' };
  return { usa, premio: Boolean(premio), titulo: preencher(titulo, vt), linha: preencher(linha, vt) };
}

// Contagem real até o fim da oferta (valido_ate gravado no banco)
function contagem(iso) {
  const ms = Math.max(0, Date.parse(iso) - Date.now());
  const h = Math.floor(ms / 3600000), mi = Math.floor(ms / 60000) % 60, se = Math.floor(ms / 1000) % 60;
  const p2 = (k) => String(k).padStart(2, '0');
  return `${p2(h)}:${p2(mi)}:${p2(se)}`;
}

function abrirCartao(s, cfg, L, prox, barra) {
  const ref = `${s.cor}:${s.variante}:${s.oferta ? s.oferta.tipo : 'nenhuma'}`;
  const t = textoDa(s, cfg, L);
  const o = s.oferta;
  const vals = o ? { preco: o.preco, normal: cfg.preco_normal, mensal: cfg.preco_mensal, horas: o.horas } : {};
  const oc = o && cfg.oferta[o.tipo];
  // Valor: o preço do Pro riscado, o da oferta em destaque e a contagem até a validade
  const ofertaHTML = !o ? '' : `<div class="sinal-oferta">
      <div class="sinal-oferta-cab"><span class="sinal-oferta-nome sinal-premio">${ic('gift')}${preencher(oc.nome, vals)}</span>${o.valido_ate
        ? `<span class="sinal-prazo">${ic('timer')}${esc(oc.prazo)} <b data-prazo="${esc(o.valido_ate)}">${contagem(o.valido_ate)}</b></span>` : ''}</div>
      <p class="sinal-valor"><s>${preencher(oc.de, vals)}</s><b>${preencher(oc.por, vals)}</b><small>${preencher(oc.sufixo, vals)}</small></p>
      <ul class="sinal-inclui">${(cfg.oferta.inclui || []).map((x) => `<li>${ic('check')}${esc(x)}</li>`).join('')}</ul></div>`;
  // Visitante (tipo "conta"): o Pro por 24 h só sai para conta com e-mail; o botão leva para criar a conta (Perfil).
  // Preço especial: o link da Cakto não vem com o cartão; sai do servidor só no clique (C.sinalLink).
  // Sem oferta (pausa): o único botão é seguir para a próxima missão.
  const botao = !o ? (prox ? `<a class="btn acao" href="${prox.href}" data-fechar data-sinal-seguir>${esc(cfg.continuar)}${ic('arrow-right')}</a>`
      : `<button class="btn acao" data-fechar>${esc(cfg.fechar)}</button>`)
    : o.tipo === 'pro24'
      ? `<button class="btn acao" data-sinal-resgatar>${ic('key-round')}${esc(oc.botao)}</button>`
      : o.tipo === 'conta'
        ? `<a class="btn acao" href="#/perfil" data-fechar data-sinal-conta>${ic('key-round')}${preencher(oc.botao, vals)}</a>`
        : `<button class="btn acao" data-sinal-checkout>${ic('key-round')}${preencher(oc.botao, vals)}${ic('external-link')}</button>`;
  const luz = (c) => `<i class="luz luz-${c}${c === s.cor ? ' acesa' : ''}"></i>`;
  const fechar = modal(`<div class="sinal-topo">
      <span class="semaforo" aria-hidden="true">${luz('vermelho')}${luz('amarelo')}${luz('verde')}</span>
      <span class="sinal-rotulo">${esc(cfg.cores[s.cor].rotulo)}</span>
      <button class="sinal-x" data-fechar aria-label="Fechar">${ic('x')}</button></div>
    <div class="modal-corpo">
      <h2>${t.titulo}</h2><p class="sinal-linha">${t.linha}</p>
      ${s.cor === 'amarelo' && L.prox ? barra(L.feitos, L.alvoN) : ''}
      ${ofertaHTML}
      <div class="acoes">${botao}</div></div>`, { classe: `sinal sinal-${s.cor}` });
  const relogio = setInterval(() => {
    const el = $('.modal.sinal [data-prazo]');
    if (!el) { clearInterval(relogio); return; }
    el.textContent = contagem(el.dataset.prazo);
  }, 1000);
  evento('sinal_visto', ref);
  const fundo = $('.modal.sinal')?.closest('.modal-fundo');
  let acao = null;
  fundo?.addEventListener('click', async (e) => {
    if (e.target.closest('[data-sinal-seguir]')) acao = 'seguir';
    if (e.target.closest('[data-sinal-conta]')) { acao = 'conta'; evento('sinal_clicou', ref); enviar(); }
    const k = e.target.closest('[data-sinal-checkout]');
    if (k) {
      acao = 'checkout'; k.disabled = true;
      const aba = window.open('', '_blank'); // aberta já no clique, para o navegador não bloquear
      try {
        const link = await C.sinalLink(o.id);
        evento('sinal_clicou', ref); evento('clicou_checkout', `sinal:${ref}`); enviar();
        if (aba) { aba.opener = null; aba.location.href = link; } else location.href = link;
        fechar();
      } catch (erro) { aba?.close(); acao = null; k.disabled = false; toast(esc(erro.message), 'triangle-alert'); }
    }
    const b = e.target.closest('[data-sinal-resgatar]');
    if (b) {
      acao = 'resgate'; b.disabled = true; evento('sinal_clicou', ref);
      try {
        const r = await C.resgatarSinal(o.id, s.variante);
        fechar();
        toast(preencher(cfg.oferta.resgatado, { quando: quando(r.pro_ate) }), 'key-round', 6000);
        const App = await import('./app.js?v=202612231300');
        App.marcarTopoSujo();
        App.render();
      } catch (erro) { b.disabled = false; toast(esc(erro.message), 'triangle-alert'); }
    }
  }, { capture: true }); // antes do clique do modal, para a ação ficar marcada antes de o cartão sumir
  // Fechou sem usar (X, "Agora não", fora do cartão ou Esc): conta para não repetir a mesma oferta
  const obs = new MutationObserver(() => {
    if (fundo && !fundo.isConnected) { obs.disconnect(); if (!acao) { evento('sinal_fechou', ref); enviar(); } }
  });
  obs.observe(document.body, { childList: true });
}
