// Planos (ARQUITETURA 3.12): Free e Pro, as 3 opções da Cakto, comparativo, garantia e perguntas.
// O checkout é a Cakto; o WhatsApp é só suporte. #/bem-vindo-pro é o redirecionamento da Cakto.
import { MARCA } from '../marca.js?v=202612231600';
import { esc, enderecoSeguro, ic, img, toast } from '../ui.js?v=202612231600';
import * as C from '../conta.js?v=202612231600';
import * as D from '../dados.js?v=202612231600';
import { render, marcarTopoSujo } from '../app.js?v=202612231600';
import { evento, enviar } from '../uso.js?v=202612231600';

// Pacote com todos os prompts (Pro): montado no navegador, a partir dos mesmos dados das telas
export async function baixarPacote() {
  const [{ jornadas: js }, g, r] = await Promise.all([D.jornadas(), D.guias(), D.negocios()]);
  const L = [`# Pacote de prompts · ${MARCA.nome}`, '', 'Troque o que está entre colchetes pelos seus dados antes de colar.', ''];
  let n = 0;
  for (const j of js) {
    const ps = D.missoesDe(j).flatMap((m) => (m.conteudo?.passos || []).filter((p) => p.prompt).map((p) => ({ m, p })));
    if (!ps.length) continue;
    L.push(`## Jornada: ${j.titulo}`, '');
    for (const { m, p } of ps) { n += 1; L.push(`### ${n}. Etapa ${m.numero}: ${m.titulo}`, '', p.texto, '', '```', p.prompt, '```', ''); }
  }
  L.push('## Guias', '');
  for (const gg of g.guias) for (const p of gg.passos) for (const x of p.prompts) { n += 1; L.push(`### ${n}. ${gg.titulo} · passo ${p.n}${x.titulo ? `: ${x.titulo}` : ''}`, '', '```', x.texto, '```', ''); }
  L.push('## Negócios com IA', '');
  for (const md of r.modelos) {
    const fechado = await C.conteudoFechado('negocio', md.id);
    const prompt = fechado?.permitido ? fechado.conteudo?.prompt : null;
    if (prompt) { n += 1; L.push(`### ${n}. ${md.nome}`, '', '```', prompt, '```', ''); }
  }
  const blob = new Blob([L.join('\n')], { type: 'text/markdown;charset=utf-8' });
  const a = document.createElement('a');
  a.href = URL.createObjectURL(blob); a.download = 'pacote-de-prompts-comunidade-drive.md';
  document.body.append(a); a.click(); a.remove();
  setTimeout(() => URL.revokeObjectURL(a.href), 2000);
  toast(`Pacote baixado: ${n} prompts.`, 'download');
}
document.addEventListener('click', (e) => { if (e.target.closest('[data-pacote]')) { e.preventDefault(); if (C.pro()) baixarPacote(); else location.hash = '#/planos'; } });

// Coleta de uso: clicou no checkout de um plano (conta como intenção de compra para o sinal VERDE)
document.addEventListener('click', (e) => { const a = e.target.closest('[data-plano]'); if (a) { evento('clicou_checkout', a.dataset.plano); enviar(); } });

export async function planos() {
  const p = await D.planos();
  const pro = C.pro() && !C.proTemporario();
  if (!C.pro()) evento('viu_planos');
  return {
    titulo: p.titulo,
    html: `<header class="card largo" style="margin-bottom:24px"><div class="midia">${img(p.capa.src, p.capa.src_640, p.capa.legenda, { eager: true })}</div>
        <div class="largo-corpo"><h1>${esc(p.titulo)}</h1><p class="subtitulo">${esc(p.linha)}</p>
        ${pro ? `<p class="ok-msg">${ic('circle-check')} ${C.admin() ? 'Conta de administrador: tudo liberado.' : 'Seu Pro está ligado.'}</p>` : C.proTemporario()
          ? `<p class="ok-msg">${ic('key-round')} Seu Pro por 24 horas vai até ${C.proAte().toLocaleString('pt-BR', { day: '2-digit', month: '2-digit', hour: '2-digit', minute: '2-digit' })}. Para continuar depois, escolha um plano abaixo.</p>` : ''}</div></header>
      <div class="planos">
        <section class="card plano"><h2>${esc(p.free.nome)}</h2><p class="preco">${esc(p.free.preco)}<small>${esc(p.free.periodo)}</small></p>
          <p class="mudo">${esc(p.free.resumo)}</p><ul>${p.free.itens.map((x) => `<li>${ic('check', 'p')}<span>${esc(x)}</span></li>`).join('')}</ul>
          <p class="fraco">${esc(p.o_que_conta_no_limite)}</p>${pro ? '' : '<p class="etiqueta" style="justify-self:start">O seu plano agora</p>'}</section>
        <section class="card plano"><h2>${esc(p.pro.nome)}</h2><p class="mudo">${esc(p.pro.resumo)}</p>
          <ul>${p.pro.itens.map((x) => `<li>${ic('check', 'p')}<span><b>${esc(x.titulo)}.</b> ${esc(x.texto)}</span></li>`).join('')}</ul>
          <div class="opcoes">${p.pro.opcoes.map((o) => `<div class="opcao ${o.destaque ? 'destaque' : ''}">
            <b>${esc(o.nome)}</b>${o.selo ? `<span class="selo-economia">${esc(o.selo)}</span>` : ''}
            <p class="preco">${esc(o.preco)}<small>${esc(o.periodo)}</small></p><p class="nota">${esc(o.nota)}</p>
            ${C.visitante()
              ? `<a class="btn ${o.destaque ? 'acao' : ''} largo" href="#/perfil" data-plano-conta="${o.id}">${esc(o.botao)}${ic('arrow-right')}</a><p class="nota">Primeiro crie sua conta grátis: assim o Pro ativa nela, sem se perder.</p>`
              : `<a class="btn ${o.destaque ? 'acao' : ''} largo" href="${esc(enderecoSeguro(o.checkout))}${C.E.usuario?.email ? `?email=${encodeURIComponent(C.E.usuario.email)}` : ''}" target="_blank" rel="noopener" data-plano="${o.id}">${esc(o.botao)}${ic('external-link')}</a>`}</div>`).join('')}</div>
          <p class="fraco">${esc(p.pro.iguais)} ${C.visitante() ? 'Depois de criar a conta, volte aqui: o checkout já vai com o seu e-mail preenchido.' : 'O checkout já vai com o e-mail da sua conta preenchido: assim o Pro ativa nela.'}</p>
          <p>${ic('shield', 'p')} ${esc(p.pro.garantia)}</p></section>
      </div>
      <section class="secao"><h2>Grátis × Pro</h2><div class="card" style="overflow-x:auto"><table class="tabela"><thead><tr><th>O que</th><th>Grátis</th><th>Pro</th></tr></thead>
        <tbody>${p.comparativo.map(([a, b, c]) => `<tr><td>${esc(a)}</td><td>${esc(b)}</td><td>${esc(c)}</td></tr>`).join('')}</tbody></table></div></section>
      <section class="secao faq"><h2>Perguntas</h2>${p.perguntas.map((x) => `<details><summary>${esc(x.p)}${ic('chevron-down')}</summary><p>${esc(x.r)}</p></details>`).join('')}</section>
      <section class="secao card pad" style="display:flex;gap:16px;align-items:center;flex-wrap:wrap">${ic('message-circle', 'g')}<p style="flex:1">${esc(p.suporte.texto)}</p>
        <a class="btn fantasma" href="${esc(enderecoSeguro(p.suporte.whatsapp))}" target="_blank" rel="noopener">Suporte no WhatsApp</a></section>`,
  };
}

let espera = null;
// Item 32: confirmar o pagamento tem prazo. Antes a tela consultava o
// servidor a cada 5 s para sempre; agora, vencido o prazo, ela para de
// consultar e mostra a saída (suporte no WhatsApp e conferir de novo).
const PRAZO_CONFIRMAR_MS = 10 * 60 * 1000;
export async function bemVindoPro() {
  const p = await D.planos();
  const b = p.bem_vindo_pro;
  if (espera) { clearInterval(espera); espera = null; }
  if (C.pro()) {
    return {
      titulo: b.titulo,
      html: `<section class="card largo"><div class="midia">${img(b.capa.src, b.capa.src_640, 'O Pro ligado', { eager: true })}</div>
        <div class="largo-corpo"><span class="selo-pro" style="justify-self:start">PRO</span><h1>${esc(b.titulo)}</h1><p class="mudo">${esc(b.texto)}</p>
        <div class="acoes"><a class="btn acao" href="#/inicio">${esc(b.botao)}${ic('arrow-right')}</a>
          <button class="btn" data-pacote>${ic('download')}Baixar o pacote de prompts</button><a class="btn fantasma" href="#/certificado">${ic('award')}Ver o certificado</a></div></div></section>`,
    };
  }
  const inicio = Date.now();
  return {
    titulo: 'Confirmando o pagamento',
    html: `<section class="card largo"><div class="midia">${img(b.capa.src, b.capa.src_640, '', { eager: true })}</div>
      <div class="largo-corpo"><h1>Quase lá</h1><p class="mudo" id="bv-texto"><span class="giro" style="display:inline-block;vertical-align:middle;margin-right:8px"></span>${esc(b.esperando)}</p>
      <p class="fraco" id="bv-demora" hidden>${esc(b.nao_chegou)} <a href="${esc(enderecoSeguro(p.suporte.whatsapp))}" target="_blank" rel="noopener">Suporte no WhatsApp</a></p>
      <div class="acoes"><button class="btn" type="button" data-conferir-de-novo hidden>Conferir de novo</button><a class="btn fantasma" href="#/inicio">Voltar ao início</a></div></div></section>`,
    montar: (el, sinal) => {
      const parar = () => { if (espera) { clearInterval(espera); espera = null; } };
      sinal?.addEventListener('abort', parar, { once: true }); // sair da tela limpa o relógio
      el.addEventListener('click', (e) => { if (e.target.closest('[data-conferir-de-novo]')) render(); }, { signal: sinal });
      let conferindo = false;
      espera = setInterval(async () => {
        if (location.hash !== '#/bem-vindo-pro') { parar(); return; }
        if (Date.now() - inicio > PRAZO_CONFIRMAR_MS) {
          parar();
          const d = document.getElementById('bv-demora'); if (d) d.hidden = false;
          const bt = el.querySelector('[data-conferir-de-novo]'); if (bt) bt.hidden = false;
          const texto = document.getElementById('bv-texto'); if (texto) texto.querySelector('.giro')?.remove();
          return;
        }
        if (conferindo) return; // consulta lenta não empilha outra por cima
        conferindo = true;
        try { await C.recarregar(); } catch { /* tenta de novo no próximo ciclo */ } finally { conferindo = false; }
        if (C.pro()) { parar(); marcarTopoSujo(); render(); }
      }, 5000);
    },
  };
}
