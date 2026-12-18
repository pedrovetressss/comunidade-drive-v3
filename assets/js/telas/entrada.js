// Login, cadastro, esqueci a senha e criar nova senha. Padrão Discord (item 1 do pedido):
// a arte de fundo em tela cheia, escura e calma, e um card neutro por cima. Sem enfeite além disso.
import { MARCA, raiz } from '../marca.js?v=202612180539';
import { esc, ic, $ } from '../ui.js?v=202612180539';
import * as C from '../conta.js?v=202612180539';
import { cssDaTela } from '../ui.js?v=202612180539';
await cssDaTela(import.meta.url);

const fundo = () => `<style>
  .tela-cheia .fundo-arte{background-image:url('${raiz()}assets/midia/capas/telas/login.webp')}
  @media (max-width:700px){.tela-cheia .fundo-arte{background-image:url('${raiz()}assets/midia/capas/telas/login-vertical.webp')}}
</style><div class="fundo-arte" aria-hidden="true"></div>`;

const logo = () => `<div class="marca-mini"><b>Drive AI</b></div>`;
const senhaCampo = (id, rotulo, auto) => `<div class="campo"><label for="${id}">${rotulo}</label>
  <div class="senha-campo"><input type="password" id="${id}" name="${id}" autocomplete="${auto}" required minlength="8">
  <button type="button" data-mostrar="${id}" aria-label="Mostrar a senha">${ic('eye')}</button></div></div>`;
const termos = () => `<p class="termos">Ao entrar, você concorda com os <a href="${raiz()}termos.html">Termos</a> e a <a href="${raiz()}privacidade.html">Privacidade</a>.</p>`;

const TELAS = {
  entrar: () => `<h1>Que bom te ver</h1><p class="sub">Entre para continuar de onde parou.</p>
    <form id="f" class="grid" novalidate style="display:grid;gap:16px">
      <div class="campo"><label for="email">E-mail</label><input type="email" id="email" autocomplete="email" required></div>
      ${senhaCampo('senha', 'Senha', 'current-password')}
      <a class="linha-esqueci" href="#/esqueci">Esqueceu a senha?</a>
      <p class="erro" id="msg" role="alert" hidden></p>
      <button class="btn acao largo" type="submit">Entrar</button>
      <p class="rodape-login">Precisa de uma conta? <a href="#/cadastro">Cadastre-se</a></p>
    </form>${termos()}`,
  cadastro: () => `<h1>Criar sua conta</h1><p class="sub">Grátis, sem cartão. Leva 30 segundos.</p>
    <form id="f" novalidate style="display:grid;gap:16px">
      <div class="campo"><label for="nome">Como quer ser chamado</label><input type="text" id="nome" autocomplete="name" required maxlength="60"></div>
      <div class="campo"><label for="email">E-mail</label><input type="email" id="email" autocomplete="email" required></div>
      ${senhaCampo('senha', 'Senha (mínimo 8 caracteres)', 'new-password')}
      <p class="erro" id="msg" role="alert" hidden></p>
      <button class="btn acao largo" type="submit">Testar grátis agora</button>
      <p class="rodape-login">Já tem conta? <a href="#/entrar">Entrar</a></p>
    </form>${termos()}`,
  esqueci: () => `<h1>Trocar a senha</h1><p class="sub">Mandamos um link para você criar uma senha nova.</p>
    <form id="f" novalidate style="display:grid;gap:16px">
      <div class="campo"><label for="email">E-mail da sua conta</label><input type="email" id="email" autocomplete="email" required></div>
      <p class="erro" id="msg" role="alert" hidden></p>
      <button class="btn acao largo" type="submit">Mandar o link</button>
      <p class="rodape-login"><a href="#/entrar">Voltar para entrar</a></p>
    </form>`,
  'nova-senha': () => `<h1>Criar nova senha</h1><p class="sub">Escolha uma senha que você não usa em outro lugar.</p>
    <form id="f" novalidate style="display:grid;gap:16px">
      ${senhaCampo('senha', 'Senha nova (mínimo 8 caracteres)', 'new-password')}
      ${senhaCampo('senha2', 'Repita a senha nova', 'new-password')}
      <p class="erro" id="msg" role="alert" hidden></p>
      <button class="btn acao largo" type="submit">Salvar a senha nova</button>
    </form>`,
};

export async function tela(hash, { aoTerminar }) {
  const qual = (hash.match(/^#\/([\w-]+)/) || [])[1] || 'entrar';
  document.title = `${{ entrar: 'Entrar', cadastro: 'Criar conta', esqueci: 'Trocar a senha', 'nova-senha': 'Criar nova senha' }[qual]} · ${MARCA.nome}`;
  const semSessao = qual === 'nova-senha' && !C.logado();
  document.body.innerHTML = `<main class="tela-cheia">${fundo()}
    <section class="cartao-login" aria-labelledby="t">${logo()}${semSessao
      ? `<h1 id="t">Link vencido</h1><p class="sub">O link de troca de senha vale por pouco tempo. Peça outro.</p><a class="btn acao largo" href="#/esqueci">Pedir outro link</a>`
      : TELAS[qual]().replace('<h1>', '<h1 id="t">')}</section>
  </main>`;
  // Item 14: o ouvinte mora na tela (que sai do documento ao trocar), não
  // no <body> que persiste — antes acumulava a cada visita e o olho de
  // mostrar a senha ligava e desligava junto, parecendo morto.
  $('.tela-cheia').addEventListener('click', (e) => {
    const b = e.target.closest('[data-mostrar]');
    if (!b) return;
    const inp = $(`#${b.dataset.mostrar}`);
    const ver = inp.type === 'password';
    inp.type = ver ? 'text' : 'password';
    b.innerHTML = ic(ver ? 'eye-off' : 'eye');
    b.setAttribute('aria-label', ver ? 'Esconder a senha' : 'Mostrar a senha');
  });
  const f = $('#f');
  if (!f) return;
  // Sem foco automático: abrir a tela não abre o teclado (direção Astryx, Pedro 18/12).
  f.addEventListener('submit', async (e) => {
    e.preventDefault();
    const msg = $('#msg');
    const botao = $('button[type=submit]', f);
    const val = (id) => ($(`#${id}`)?.value || '').trim();
    const falha = (t) => { msg.hidden = false; msg.className = 'erro'; msg.textContent = t; botao.disabled = false; };
    msg.hidden = true; botao.disabled = true;
    try {
      if (qual === 'entrar') {
        if (!val('email') || !$('#senha').value) return falha('Preencha o e-mail e a senha.');
        await C.entrar(val('email'), $('#senha').value);
      } else if (qual === 'cadastro') {
        if (!val('nome') || !val('email')) return falha('Preencha o nome e o e-mail.');
        if ($('#senha').value.length < 8) return falha('A senha precisa ter pelo menos 8 caracteres.');
        const r = await C.cadastrar(val('nome'), val('email'), $('#senha').value);
        if (!r.confirmado) { msg.hidden = false; msg.className = 'ok-msg'; msg.textContent = 'Conta criada. Confirme pelo link que mandamos no seu e-mail e depois entre.'; }
      } else if (qual === 'esqueci') {
        if (!/.+@.+\..+/.test(val('email'))) return falha('Confira o e-mail.');
        await C.esqueci(val('email'));
        msg.hidden = false; msg.className = 'ok-msg';
        msg.textContent = 'Se esse e-mail tiver conta, o link chega em alguns minutos. Confira também o spam.';
      } else if (qual === 'nova-senha') {
        const s1 = $('#senha').value; const s2 = $('#senha2').value;
        if (s1.length < 8) return falha('A senha precisa ter pelo menos 8 caracteres.');
        if (s1 !== s2) return falha('As duas senhas estão diferentes.');
        await C.novaSenha(s1);
        $('.cartao-login').innerHTML = `${logo()}<h1>Senha nova salva</h1><p class="sub">Da próxima vez, entre com ela.</p>
          <button class="btn acao largo" id="seguir">Continuar</button>`;
        $('#seguir').addEventListener('click', aoTerminar);
        return;
      }
      botao.disabled = false;
    } catch (erro) { falha(erro.message); }
  });
}
