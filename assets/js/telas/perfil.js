// Perfil (nome, tema, segurança, plano), a aba "Você" do celular e os créditos.
import { MARCA } from '../marca.js?v=202612141040';
import { esc, ic, temasHTML, toast, primeiroNome, $, cssDaTela } from '../ui.js?v=202612141040';
import * as C from '../conta.js?v=202612141040';
import * as D from '../dados.js?v=202612141040';
import { render } from '../app.js?v=202612141040';
import { linhaNivel } from './nivel.js?v=202612141040';
import './planos.js'; // botão do pacote de prompts
await cssDaTela(import.meta.url);

const senhaCampo = (id, rotulo) => `<div class="campo"><label for="${id}">${rotulo}</label>
  <div class="senha-campo"><input type="password" id="${id}" autocomplete="new-password" minlength="8">
  <button type="button" data-mostrar="${id}" aria-label="Mostrar a senha">${ic('eye')}</button></div></div>`;

export async function perfil() {
  const p = C.E.perfil || {};
  const vis = C.visitante();
  const email = C.E.usuario?.email || '';
  const L = await linhaNivel();
  return {
    titulo: 'Perfil',
    classe: 'estreito',
    html: `<header class="cab"><h1>Perfil</h1><p>${vis ? 'Você está explorando sem conta. Crie a sua para não perder o que já fez.' : 'Seus dados, o tema, a senha e o plano.'}</p>
        <p><a class="btn fantasma" href="#/nivel">${ic('trending-up')}${esc(L.atual.nome)} · nível ${L.n}</a></p></header>
      ${C.admin() ? `<p class="card pad">${ic('key-round', 'p')} <b>Conta de administrador.</b> Tudo liberado e sem limite. O nível real começa no 1, como o de todo mundo; use "Ver como" no topo para simular outro.</p>` : ''}
      ${vis ? `<section class="secao card pad"><h2>Criar a sua conta</h2><p class="mudo">O que você fez até aqui continua na conta nova.</p>
        <form id="f-conta" novalidate style="display:grid;gap:14px;margin-top:12px">
          <div class="campo"><label for="c-nome">Como quer ser chamado</label><input type="text" id="c-nome" maxlength="60" autocomplete="name"></div>
          <div class="campo"><label for="c-email">E-mail</label><input type="email" id="c-email" autocomplete="email"></div>
          ${senhaCampo('c-senha', 'Senha (mínimo 8 caracteres)')}
          <p class="erro" role="alert" hidden></p><div class="acoes"><button class="btn acao" type="submit">Criar conta grátis</button></div></form></section>`
    : `<section class="secao card pad"><h2>Seus dados</h2>
        <form id="f-nome" novalidate style="display:grid;gap:14px;margin-top:12px">
          <div class="campo"><label for="p-nome">Nome</label><input type="text" id="p-nome" maxlength="60" value="${esc(p.nome || '')}" autocomplete="name"></div>
          <div class="campo"><label>E-mail</label><input type="email" value="${esc(email)}" disabled><small>Para trocar o e-mail, fale com o suporte.</small></div>
          <p class="erro" role="alert" hidden></p><div class="acoes"><button class="btn" type="submit">${ic('check')}Salvar o nome</button></div></form></section>
      <section class="secao card pad" id="seguranca"><h2>Segurança</h2><p class="mudo">Troque a senha quando quiser. A nova vale no próximo login.</p>
        <form id="f-senha" novalidate style="display:grid;gap:14px;margin-top:12px">
          ${senhaCampo('s1', 'Senha nova (mínimo 8 caracteres)')}${senhaCampo('s2', 'Repita a senha nova')}
          <p class="erro" role="alert" hidden></p><div class="acoes"><button class="btn" type="submit">${ic('key-round')}Trocar a senha</button></div></form></section>`}
      <section class="secao card pad"><h2>Tema</h2><p class="mudo">Fica salvo neste navegador.</p><div style="margin-top:12px">${temasHTML()}</div></section>
      <section class="secao card pad" style="display:grid;gap:10px"><h2>Plano</h2>
        ${C.pro() ? `<p>${C.admin() ? 'Administrador: tudo liberado.' : `<span class="selo-pro">PRO</span> Seu Pro está ligado.`}</p>
          <div class="acoes"><button class="btn" data-pacote>${ic('download')}Baixar o pacote de prompts</button><a class="btn fantasma" href="#/certificado">${ic('award')}Certificado de nível</a></div>`
        : `<p>Free · a ilha 1 de cada jornada sem limite; conteúdos gratuitos e projetos não Pro sem limite diário.</p><div class="acoes"><a class="btn acao" href="#/planos">Ver o Pro</a></div>`}</section>
      <section class="secao card pad" style="display:grid;gap:10px"><h2>Seu plano de estudo</h2>
        <p class="mudo">${p.onboarding_ok ? 'Você já respondeu as 5 perguntas. Refaça se o seu objetivo mudou.' : 'Responda as 5 perguntas para ter o seu plano.'}</p>
        <div class="acoes"><a class="btn" href="#/quiz${p.onboarding_ok ? '/refazer' : ''}">${ic('repeat')}${p.onboarding_ok ? 'Refazer as 5 perguntas' : 'Responder as 5 perguntas'}</a></div></section>
      <section class="secao card pad" style="display:grid;gap:10px"><h2>Ajuda</h2>
        <div class="acoes"><a class="btn fantasma" href="${MARCA.whatsapp}" target="_blank" rel="noopener">${ic('message-circle')}Suporte no WhatsApp</a></div></section>
      <section class="secao"><button class="btn fantasma" id="sair">${ic('log-out')}Sair da conta</button></section>`,
    montar: (el) => {
      el.addEventListener('click', (e) => {
        const b = e.target.closest('[data-mostrar]');
        if (!b) return;
        const inp = $(`#${b.dataset.mostrar}`, el); const ver = inp.type === 'password';
        inp.type = ver ? 'text' : 'password'; b.innerHTML = ic(ver ? 'eye-off' : 'eye');
      });
      $('#sair', el).onclick = async () => { await C.sair(); location.hash = '#/entrar'; };
      const form = (id, fn) => $(id, el)?.addEventListener('submit', async (e) => {
        e.preventDefault();
        const f = e.target; const msg = $('.erro', f); const bt = $('button[type=submit]', f);
        msg.hidden = true; bt.disabled = true;
        try { await fn(f); } catch (erro) { msg.hidden = false; msg.textContent = erro.message; }
        bt.disabled = false;
      });
      form('#f-nome', async () => { const n = $('#p-nome', el).value.trim(); if (!n) throw new Error('Escreva o seu nome.'); await C.salvarNome(n); toast('Nome salvo.'); render(); });
      form('#f-senha', async (f) => {
        const s1 = $('#s1', f).value; const s2 = $('#s2', f).value;
        if (s1.length < 8) throw new Error('A senha precisa ter pelo menos 8 caracteres.');
        if (s1 !== s2) throw new Error('As duas senhas estão diferentes.');
        await C.novaSenha(s1); f.reset(); toast('Senha trocada. Use a nova no próximo login.', 'key-round');
      });
      form('#f-conta', async () => {
        const n = $('#c-nome', el).value.trim(); const em = $('#c-email', el).value.trim(); const s = $('#c-senha', el).value;
        if (!n || !/.+@.+\..+/.test(em)) throw new Error('Preencha o nome e um e-mail válido.');
        if (s.length < 8) throw new Error('A senha precisa ter pelo menos 8 caracteres.');
        await C.criarContaDoVisitante(n, em, s);
        toast('Conta criada. Se pedirmos confirmação, o link chega no seu e-mail.', 'mail', 7000);
        await C.recarregar(); render();
      });
    },
  };
}

// Aba "Você": organização aprovada pelo Pedro (14/12) — perfil, plano, progresso (Seu nível),
// conquistas, certificados e configurações, nessa hierarquia. Só reorganiza cards e destaque:
// cada texto é o atual, palavra por palavra, e nenhum destino some (Salvos fica no bloco do
// nível; Criadores, Segurança, Tema, plano de estudo, Como funciona, Ajuda, Créditos e Sair
// ficam na lista final).
export async function voce() {
  const L = await linhaNivel();
  const p = C.E.perfil || {};
  const vis = C.visitante();
  const nome = vis ? 'Visitante' : primeiroNome(p.nome);
  const inicial = esc(nome.trim()[0] || 'M').toUpperCase();
  const pct = L.alvoN ? Math.round((L.feitos / L.alvoN) * 100) : 100;
  const linha = (href, icone, t, sub, extra = '') => `<a class="voce-linha" href="${href}" ${extra}>${ic(icone)}<span><b>${t}</b>${sub ? `<small>${sub}</small>` : ''}</span>${ic('chevron-right')}</a>`;
  return {
    titulo: 'Você',
    html: `<header class="cab"><h1>${esc(nome)}</h1><p>Nível ${L.n} · ${esc(L.atual.nome)} · ${esc(L.txt)}</p></header>
      <div class="voce-grade">
        <a class="card pad voce-card voce-perfil" href="#/perfil">
          <span class="voce-avatar" aria-hidden="true">${inicial}</span>
          <span class="voce-txt"><b>Perfil</b><small>Dados, tema, senha e plano</small></span>${ic('chevron-right')}</a>
        <section class="card pad voce-card voce-plano">
          ${C.pro() ? `<h2>Plano</h2><p>${C.admin() ? 'Administrador: tudo liberado.' : '<span class="selo-pro">PRO</span> Seu Pro está ligado.'}</p>
            <div class="acoes"><button class="btn" data-pacote>${ic('download')}Baixar o pacote de prompts</button><a class="btn fantasma" href="#/planos">${ic('credit-card')}Planos</a></div>`
          : `<a class="voce-bloco-link" href="#/planos"><span class="voce-txt"><b>Planos</b><small>O que o Pro libera</small></span>${ic('chevron-right')}</a>`}
        </section>
        <section class="card pad voce-card voce-progresso">
          <a class="voce-bloco-link" href="#/nivel"><span class="voce-txt"><b>Seu nível</b><small>Os 5 títulos, suas medalhas e o certificado</small></span>${ic('chevron-right')}</a>
          <div class="barra" role="progressbar" aria-valuemin="0" aria-valuemax="${L.alvoN}" aria-valuenow="${L.feitos}" aria-label="${L.feitos} de ${L.alvoN}"><i style="width:${pct}%"></i></div>
          <p class="mudo">${esc(L.txt)}</p>
          ${linha('#/salvos', 'bookmark', 'Salvos', 'O que você guardar com o marcador no canto dos cards aparece aqui.')}
        </section>
        <div class="voce-dupla">
          <a class="card pad voce-card voce-mini" href="#/conquistas">${ic('trophy', 'g')}<span class="voce-txt"><b>Conquistas</b><small>Medalhas e dias seguidos</small></span></a>
          <section class="card pad voce-card voce-mini">${ic('award', 'g')}<span class="voce-txt"><b>Certificado</b>
            ${C.pro() ? `<small><a href="#/certificado">Certificado de nível</a></small><small><a href="#/certificado/engenharia">Certificado de Engenharia de IA</a></small>`
            : `<small><a href="#/planos">Certificados no Pro</a></small>`}</span></section>
        </div>
        <section class="card voce-config" aria-label="Perfil">
          ${linha('#/criadores', 'lock', 'Criadores', 'Em breve')}
          ${linha('#/perfil', 'key-round', 'Segurança', 'Troque a senha quando quiser. A nova vale no próximo login.')}
          <div class="voce-linha voce-tema">${ic('palette')}<span><b>Tema</b><small>Fica salvo neste navegador.</small></span>${temasHTML()}</div>
          ${linha(`#/quiz${p.onboarding_ok ? '/refazer' : ''}`, 'repeat', 'Seu plano de estudo', p.onboarding_ok ? 'Você já respondeu as 5 perguntas. Refaça se o seu objetivo mudou.' : 'Responda as 5 perguntas para ter o seu plano.')}
          ${linha('#/como-funciona', 'circle-help', 'Como funciona', '')}
          ${linha(MARCA.whatsapp, 'message-circle', 'Ajuda', 'Suporte no WhatsApp', 'target="_blank" rel="noopener"')}
          ${linha('#/creditos', 'info', 'Créditos', '')}
          <button class="voce-linha voce-sair" id="sair">${ic('log-out')}<span><b>Sair da conta</b></span></button>
        </section>
      </div>`,
    montar: (el) => { $('#sair', el).onclick = async () => { await C.sair(); location.hash = '#/entrar'; }; },
  };
}

// Como funciona (pedido do Pedro: "explicar o que é a comunidade, como ela vai ajudar ele, os níveis e como usar, de jeito fácil")
export async function comoFunciona() {
  const passo = (n, t, s) => `<li class="card pad" style="display:grid;grid-template-columns:auto 1fr;gap:14px;align-items:start"><span class="passo-n">${n}</span><span><b>${t}</b><small class="fraco" style="display:block;margin-top:4px">${s}</small></span></li>`;
  return {
    titulo: 'Como funciona',
    classe: 'estreito',
    html: `<header class="cab"><h1>Como funciona</h1>
        <p>A ${esc(MARCA.nome)} ensina você a usar IA no seu trabalho e no seu negócio, com o passo a passo pronto.</p></header>
      <section class="secao"><h2>Como ela ajuda</h2>
        <p class="mudo">Cada missão termina com algo pronto para usar: uma página de vendas no ar, um assistente respondendo no WhatsApp, um mês de posts planejado.</p></section>
      <section class="secao"><h2>Como usar, em 3 passos</h2><ol style="display:grid;gap:10px;list-style:none;padding:0;margin-top:12px">
        ${passo(1, 'Escolha uma jornada', 'A Season mostra o mapa com todas as ilhas e a sua próxima missão. Nunca usou IA? Comece por "Aprenda a usar o Claude".')}
        ${passo(2, 'Siga o passo a passo', 'Copie o prompt pronto, cole na IA e confira o resultado.')}
        ${passo(3, 'Clique em "Deu certo"', 'A missão fica marcada e conta para o seu nível.')}</ol></section>
      <section class="secao"><h2>Ilhas, baús e sequência</h2>
        <p class="mudo">Cada jornada tem ilhas. Concluiu todas as missões de uma ilha, você a conquista e abre um baú: escolhe um conteúdo Pro que fica liberado para sempre.</p>
        <p class="mudo">Faça pelo menos 1 missão por dia para não perder a sequência. Todo mês tem uma temporada nova, com o assunto de IA do momento.</p>
        <p class="mudo">Seu título no perfil sobe com 4, 7, 12 e 20 missões concluídas.</p></section>
      <div class="acoes" style="margin-top:24px"><a class="btn acao" href="#/inicio">Ver o meu próximo passo${ic('arrow-right')}</a><a class="btn fantasma" href="#/nivel">Ver seu nível</a></div>`,
  };
}

export async function creditos() {
  const [p, b] = await Promise.all([D.projetos(), D.biblioteca()]);
  return {
    titulo: 'Créditos',
    classe: 'estreito',
    html: `<header class="cab"><h1>Créditos</h1><p>O que a ${MARCA.nome} usa e de quem é.</p></header>
      <section class="secao card pad texto-md">
        <h3>Projetos prontos</h3><p>Código aberto de terceiros. Cada um mantém a licença e o aviso de copyright do autor:</p>
        <ul>${p.itens.map((x) => `<li>${esc(x.detalhes_tecnicos?.codinome || x.slug)} · ${esc(x.detalhes_tecnicos?.autor || '')} · licença ${esc(x.detalhes_tecnicos?.licenca || 'ver o repositório')} · <a href="${esc(x.detalhes_tecnicos?.repositorio || '#')}" target="_blank" rel="noopener">GitHub</a></li>`).join('')}</ul>
        <h3>Biblioteca</h3><p>${b.itens.length} ferramentas abertas, cada uma com o link do repositório na própria página.</p>
        <h3>Engenharia de IA</h3><p>Baseado no AI Engineering Roadmap da CampusX, adaptado para o português.</p>
        <h3>Ícones e fontes</h3><p>Ícones Tabler (licença MIT). Fontes Bricolage Grotesque e DM Sans (SIL Open Font License), servidas pelo Google Fonts.</p>
        <h3>Imagens</h3><p>Capas geradas para a ${MARCA.nome}. Prints de projetos e ferramentas vêm dos próprios repositórios.</p>
      </section>`,
  };
}
