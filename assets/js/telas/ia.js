// IA DRIVE-ON (Ajustes 3, Parte 3): o chat da comunidade e os geradores (página de vendas, posts e anúncios e, na Parte 3C,
// animação em motion: o Gemini escreve as cenas, a prévia roda num iframe sandbox e o vídeo é gravado aqui, no navegador).
// Tudo passa pela Edge Function `drive-on`: ela confere a sessão e o limite do dia, guarda o histórico e chama o Gemini.
// O navegador só lê o próprio histórico (chat_v3) e o próprio uso (ia_uso_hoje_v3), pelo RLS.
import { esc, ic, toast, copiar } from '../ui.js?v=202612072334';
import { sb } from '../supabase.js?v=202612072334';
import { md } from '../markdown.js?v=202612072334';
import * as C from '../conta.js?v=202612072334';
import { esfera } from '../esfera.js?v=202612072334';
import { voltarSimples } from './forbia.js?v=202612072334';
import * as MO from '../motion.js?v=202612072334';

async function chamar(corpo) {
  const { data, error } = await sb.functions.invoke('drive-on', { body: corpo });
  if (error) {
    let msg = 'Sem conexão com a IA agora. Confira a internet e tente de novo.';
    try { const j = await error.context?.json(); if (j?.erro) msg = j.erro; } catch { /* resposta sem corpo */ }
    throw new Error(msg);
  }
  return data;
}
const usoHoje = async () => { const { data } = await sb.rpc('ia_uso_hoje_v3'); return data; };

// Bateu no limite: o caminho para o Pro (o evento bateu_limite já foi gravado no servidor, e alimenta os sinais)
function limiteHTML(uso, tipo) {
  const msg = tipo === 'geracao';
  if (uso?.pro) return `<div class="card porta ia-porta">${ic('clock', 'g')}<h3>Você usou ${msg ? `as ${uso.lim_geracoes} gerações` : `as ${uso.lim_mensagens} mensagens`} de hoje</h3>
    <p class="mudo">O limite volta amanhã, à meia-noite de Brasília.</p></div>`;
  return `<div class="card porta ia-porta">${ic('lock', 'g')}<h3>${msg ? 'Sua geração grátis de hoje já foi' : `Suas ${uso?.lim_mensagens || 5} mensagens grátis de hoje acabaram`}</h3>
    <p class="mudo">Volta amanhã, ou agora com o Pro: 100 mensagens e 10 gerações por dia na IA DRIVE-ON, e tudo da comunidade sem limite.</p>
    <div class="acoes"><a class="btn acao" href="#/planos">Ver o Pro</a></div></div>`;
}
function semLimite(tipo) {
  const hoje = new Date().toDateString();
  if (C.pro() || C.lembrado(`sinal-ia-${tipo}`) === hoje) return;
  C.lembrar(`sinal-ia-${tipo}`, hoje);
  setTimeout(() => import('../sinal.js?v=202612072334').then((m) => m.mostrarSinal('limite')), 600);
}

// =====================================================================================
// Chat
// =====================================================================================
const SUGESTOES = [
  'Por onde eu começo, se nunca usei IA?',
  'Me dá 3 ideias de serviço com IA para vender ainda este mês',
  'Escreve uma mensagem de WhatsApp para trazer cliente antigo de volta',
  'Qual mapa da comunidade combina com o meu objetivo?',
];

export async function chat() {
  const [{ data: hist }, uso] = await Promise.all([
    sb.from('chat_v3').select('id,papel,texto,criado_em').order('id', { ascending: false }).limit(40),
    usoHoje().catch(() => null),
  ]);
  const msgs = (hist || []).reverse();
  const bolha = (m) => `<div class="ia-msg ${m.papel === 'user' ? 'eu' : 'ela'}">${m.papel === 'user' ? `<p>${esc(m.texto)}</p>` : `<div class="ia-md">${md(m.texto)}</div>`}</div>`;
  const resta = uso ? uso.lim_mensagens - uso.mensagens : null;
  return {
    titulo: 'IA DRIVE-ON',
    classe: 'estreito ia-tela',
    html: `<section class="ia-chat${msgs.length ? '' : ' vazio'}" data-ia>
        <div class="ia-topo">
          <canvas class="ia-esfera" aria-hidden="true"></canvas>
          <header class="cab ia-cab"><h1>IA DRIVE-ON</h1><p>Ousada, direta e treinada no Método DRIVE: tira dúvida, ensina e faz com você.</p></header>
        </div>
        <div class="ia-msgs" aria-live="polite">${msgs.map(bolha).join('')}</div>
        <div class="ia-sugestoes" aria-label="Sugestões para começar">${SUGESTOES.map((s) => `<button type="button" class="btn pequeno" data-sugestao="${esc(s)}">${esc(s)}</button>`).join('')}</div>
        <div class="ia-atalhos">
          <a class="card ia-atalho" href="#/ia/pagina">${ic('app-window', 'g')}<span><b>Página de vendas</b><small>HTML pronto, com fotos e WhatsApp</small></span>${ic('chevron-right')}</a>
          <a class="card ia-atalho" href="#/ia/posts">${ic('flame', 'g')}<span><b>Posts e anúncios</b><small>10 ganchos e 5 anúncios para testar</small></span>${ic('chevron-right')}</a>
          <a class="card ia-atalho" href="#/ia/motion">${ic('play', 'g')}<span><b>Animação em motion</b><small>Vídeo animado do seu negócio, em MP4</small></span>${ic('chevron-right')}</a>
        </div>
        <div class="ia-entrada">${uso && resta <= 0 ? limiteHTML(uso, 'mensagem') : formHTML(uso)}</div>
      </section>`,
    montar: (el) => montarChat(el, uso),
  };
}
function formHTML(uso) {
  const resta = uso ? uso.lim_mensagens - uso.mensagens : null;
  return `<form class="ia-form" novalidate>
      <label class="sr" for="ia-texto">Sua mensagem para a IA DRIVE-ON</label>
      <textarea id="ia-texto" rows="1" maxlength="2000" placeholder="Pergunte ou peça algo…" required></textarea>
      <button class="btn acao" type="submit" aria-label="Enviar">${ic('send')}</button>
    </form>
    ${uso && !uso.pro && resta <= 2 ? `<p class="fraco ia-aviso">${resta === 1 ? 'Resta 1 mensagem grátis hoje.' : `Restam ${resta} mensagens grátis hoje.`} <a href="#/planos">No Pro, são 100 por dia.</a></p>` : ''}`;
}
// Aviso curto quando a IA não respondeu (Parte 3D): a pessoa não vê o fallback, só o "Tentar de novo" se tudo cair
const erroChat = (msg, texto) => `<div class="ia-msg ela erro-ia"><p>${esc(msg)}</p><button class="btn fantasma" type="button" data-tentar="${esc(texto)}">${ic('refresh-cw')}Tentar de novo</button></div>`;
const erroGerador = (msg) => `<div class="card pad erro-ia">${ic('triangle-alert', 'g')}<p>${esc(msg)}</p><button class="btn fantasma" type="button" data-tentar>${ic('refresh-cw')}Tentar de novo</button></div>`;
function montarChat(el, usoInicial) {
  const raiz = el.querySelector('[data-ia]');
  const core = esfera(raiz.querySelector('.ia-esfera'));
  const lista = raiz.querySelector('.ia-msgs');
  const rolar = () => lista.lastElementChild?.scrollIntoView({ block: 'end', behavior: matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth' });
  if (lista.children.length) setTimeout(() => lista.lastElementChild.scrollIntoView({ block: 'end' }), 50);
  let ocupado = false;

  async function enviar(texto) {
    texto = texto.trim();
    if (!texto || ocupado) return;
    ocupado = true;
    raiz.classList.remove('vazio');
    core.medir();
    lista.insertAdjacentHTML('beforeend', `<div class="ia-msg eu"><p>${esc(texto)}</p></div><div class="ia-msg ela pensando" role="status"><span class="ia-pontos"><i></i><i></i><i></i></span><span class="sr">A IA DRIVE-ON está pensando</span></div>`);
    rolar();
    core.estado('pensando');
    const form = raiz.querySelector('.ia-form'); const ta = form?.querySelector('textarea'); const bt = form?.querySelector('button');
    if (ta) { ta.value = ''; ta.style.height = ''; }
    if (bt) bt.disabled = true;
    const espera = lista.querySelector('.pensando');
    try {
      const r = await chamar({ acao: 'chat', texto });
      espera.remove();
      if (r.ok) {
        core.estado('respondendo');
        lista.insertAdjacentHTML('beforeend', `<div class="ia-msg ela nova"><div class="ia-md">${md(r.resposta)}</div></div>`);
        rolar();
        setTimeout(() => core.estado('repouso'), 1800);
      } else if (r.motivo === 'limite') {
        core.estado('repouso');
        lista.lastElementChild?.remove(); // a mensagem não foi enviada
        raiz.querySelector('.ia-entrada').innerHTML = limiteHTML(r.uso, 'mensagem');
        semLimite('chat');
        return;
      } else {
        core.estado('repouso');
        lista.insertAdjacentHTML('beforeend', erroChat(r.erro || 'Não deu certo agora.', texto));
        if (ta) ta.value = texto;
      }
      if (r.uso) {
        const resta = r.uso.lim_mensagens - r.uso.mensagens;
        const entrada = raiz.querySelector('.ia-entrada');
        if (resta <= 0 && !r.uso.pro) { entrada.innerHTML = limiteHTML(r.uso, 'mensagem'); }
        else if (!r.uso.pro && resta <= 2) { const v = ta?.value || ''; entrada.innerHTML = formHTML(r.uso); ligarForm(); const t2 = entrada.querySelector('textarea'); if (t2) { t2.value = v; } }
      }
    } catch (e) {
      espera?.remove(); core.estado('repouso');
      lista.insertAdjacentHTML('beforeend', erroChat(e.message, texto));
      if (ta) ta.value = texto;
    } finally {
      ocupado = false;
      const b2 = raiz.querySelector('.ia-form button'); if (b2) b2.disabled = false;
      raiz.querySelector('.ia-form textarea')?.focus({ preventScroll: true });
    }
  }
  function ligarForm() {
    const form = raiz.querySelector('.ia-form');
    if (!form) return;
    const ta = form.querySelector('textarea');
    form.addEventListener('submit', (e) => { e.preventDefault(); enviar(ta.value); });
    ta.addEventListener('keydown', (e) => { if (e.key === 'Enter' && !e.shiftKey) { e.preventDefault(); enviar(ta.value); } });
    ta.addEventListener('input', () => { ta.style.height = ''; ta.style.height = `${Math.min(ta.scrollHeight, 180)}px`; });
  }
  ligarForm();
  raiz.addEventListener('click', (e) => {
    const s = e.target.closest('[data-sugestao]'); if (s) enviar(s.dataset.sugestao);
    // Parte 3D: os 4 modelos caíram. "Tentar de novo" reenvia a mesma mensagem (a vaga do limite já voltou no servidor)
    const t = e.target.closest('[data-tentar]');
    if (t && !ocupado) { const bolha = t.closest('.erro-ia'); if (bolha.previousElementSibling?.classList.contains('eu')) bolha.previousElementSibling.remove(); bolha.remove(); enviar(t.dataset.tentar); }
  });
  if (usoInicial && usoInicial.lim_mensagens - usoInicial.mensagens <= 0 && !usoInicial.pro) semLimite('chat');
}

// =====================================================================================
// Geradores: briefing curto com um exemplo real em cada campo
// =====================================================================================
const GER = {
  pagina: {
    acao: 'lp', chave: 'ia-lp', titulo: 'Página de vendas',
    sub: 'Responda 7 campos e receba a página pronta, com fotos de banco, botão de WhatsApp e o passo a passo para pôr no ar.',
    botao: 'Criar minha página', esperando: 'Escrevendo a copy, montando o HTML e buscando as fotos no banco de imagens…',
    campos: [
      { id: 'negocio', rotulo: 'Negócio e cidade', ex: 'Doce Encanto, confeitaria de bolos de pote em Goiânia (Setor Bueno)', max: 160 },
      { id: 'oferta', rotulo: 'Oferta e preço', ex: 'Kit com 6 bolos de pote sortidos por R$ 79, entrega no mesmo dia', max: 240 },
      { id: 'publico', rotulo: 'Para quem', ex: 'Mães que trabalham fora e querem um doce caseiro para a família sem cozinhar', max: 240 },
      { id: 'diferencial', rotulo: 'Diferencial', ex: 'Receita da avó, sem conservante, e o bolo chega gelado em casa', max: 240 },
      { id: 'prova', rotulo: 'Prova', opcional: true, ex: 'Nota 4,9 no Google com 212 avaliações (só o que for verdade; pode deixar em branco)', max: 300 },
      { id: 'whatsapp', rotulo: 'WhatsApp', ex: '(62) 99812-4455', max: 30, tipo: 'tel' },
      { id: 'tom', rotulo: 'Tom', ex: 'Divertido e acolhedor', max: 80, opcoes: ['Divertido e acolhedor', 'Profissional e confiante', 'Direto e provocador', 'Sofisticado e calmo'] },
    ],
  },
  posts: {
    acao: 'posts', chave: 'ia-posts', titulo: 'Posts e anúncios virais',
    sub: 'Responda 7 campos e receba 10 ganchos com a primeira frase falada e 5 anúncios com ângulos diferentes, sem nada inventado.',
    botao: 'Criar meus posts', esperando: 'Escrevendo os 10 ganchos e os 5 anúncios só com os dados do seu briefing…',
    campos: [
      { id: 'negocio', rotulo: 'Negócio e nicho', ex: 'Studio Corpo Livre, pilates em Curitiba', max: 160 },
      { id: 'oferta', rotulo: 'Oferta e preço', ex: 'Plano mensal 2x por semana por R$ 289, com aula experimental grátis', max: 240 },
      { id: 'publico', rotulo: 'Público e dor', ex: 'Mulheres de 35 a 55 anos com dor nas costas de ficar o dia sentadas no trabalho', max: 300 },
      { id: 'diferencial', rotulo: 'Diferencial', ex: 'Turmas de no máximo 3 alunas e fisioterapeuta em toda aula', max: 240 },
      { id: 'rede', rotulo: 'Rede', ex: 'Instagram', max: 60, opcoes: ['Instagram', 'TikTok', 'YouTube Shorts', 'Facebook', 'LinkedIn', 'Kwai'] },
      { id: 'tom', rotulo: 'Tom', ex: 'Acolhedor e direto', max: 80, opcoes: ['Acolhedor e direto', 'Engraçado e provocador', 'Profissional e confiante', 'Inspirador'] },
      { id: 'prova', rotulo: 'Prova', opcional: true, ex: 'Mais de 1.200 kits entregues em 2026 (só o que for verdade; pode deixar em branco)', max: 300 },
    ],
  },
  // Parte 3C: "sabe esses videos virais editados com claude em 2026? gerado em html e convertido pra video" / "é com o gemini api"
  motion: {
    acao: 'motion', chave: 'ia-motion', titulo: 'Animação em motion',
    sub: 'Responda 7 campos e receba um vídeo animado do seu negócio, pronto para postar.',
    botao: 'Criar minha animação', esperando: 'Escrevendo as cenas da sua animação…', leva: 'Leva de 5 a 30 segundos.',
    campos: [
      { id: 'negocio', rotulo: 'Negócio e o que o vídeo anuncia', ex: 'Doce Encanto, confeitaria em Goiânia: o kit de 6 bolos de pote', max: 200, inteiro: true },
      { id: 'frases', rotulo: 'Frases que aparecem na tela (1 por linha, até 5)', tipo: 'area', max: 420, inteiro: true,
        exemplo: 'Bateu vontade de doce?\nKit com 6 bolos de pote\nR$ 79 com entrega no mesmo dia\nReceita da vó, sem conservante',
        ex: 'Bateu vontade de doce? / Kit com 6 bolos de pote / R$ 79 com entrega no mesmo dia / Receita da vó, sem conservante. Só aparece o que você escrever aqui.' },
      { id: 'cores', rotulo: 'Cores da marca', opcional: true, ex: 'Rosa #e91e63 e chocolate #3e2723 (pode deixar em branco)', max: 80 },
      { id: 'formato', rotulo: 'Formato', ex: 'Reels/Stories 9:16', escolha: [['9:16', 'Reels/Stories 9:16 (1080×1920)'], ['1:1', 'Feed 1:1 (1080×1080)'], ['16:9', 'Horizontal 16:9 (1920×1080)']] },
      { id: 'duracao', rotulo: 'Duração (segundos)', ex: '12 (de 6 a 20)', exemplo: '12', tipo: 'numero', min: 6, max: 20 },
      { id: 'estilo', rotulo: 'Estilo', ex: 'Texto cinético: frases grandes entrando no ritmo, como nos Reels', escolha: [['Texto cinético', 'Texto cinético'], ['Dados e números', 'Dados e números'], ['Revelação de produto', 'Revelação de produto'], ['Antes e depois', 'Antes e depois'], ['Passo a passo', 'Passo a passo']] },
      { id: 'cta', rotulo: 'Chamada final', ex: 'Peça no WhatsApp (62) 99812-4455', max: 60, inteiro: true },
    ],
  },
};

export const pagina = () => gerador('pagina');
export const posts = () => gerador('posts');
export const motion = () => gerador('motion');

async function gerador(qual) {
  const G = GER[qual];
  const salvo = C.lembrado(`${G.chave}-briefing`) || {};
  const ultimo = C.lembrado(`${G.chave}-resultado`);
  const campo = (f) => {
    const v = esc(salvo[f.id] || '');
    if (f.escolha) {
      const atual = salvo[f.id] || f.escolha[0][0];
      return `<div class="campo"><label for="b-${f.id}">${esc(f.rotulo)}</label><select id="b-${f.id}" name="${f.id}">${f.escolha.map(([val, rot]) => `<option value="${esc(val)}"${val === atual ? ' selected' : ''}>${esc(rot)}</option>`).join('')}</select><small>Ex.: ${esc(f.ex)}</small></div>`;
    }
    if (f.tipo === 'area') return `<div class="campo${f.inteiro ? ' inteiro' : ''}"><label for="b-${f.id}">${esc(f.rotulo)}</label><textarea class="frases" id="b-${f.id}" name="${f.id}" maxlength="${f.max}" rows="5" required>${v}</textarea><small>Ex.: ${esc(f.ex)}</small></div>`;
    if (f.tipo === 'numero') return `<div class="campo"><label for="b-${f.id}">${esc(f.rotulo)}</label><input type="number" id="b-${f.id}" name="${f.id}" min="${f.min}" max="${f.max}" step="1" inputmode="numeric" value="${v || f.exemplo}" required><small>Ex.: ${esc(f.ex)}</small></div>`;
    const entrada = f.opcoes
      ? `<input type="text" id="b-${f.id}" name="${f.id}" maxlength="${f.max}" list="l-${f.id}" value="${v}" ${f.opcional ? '' : 'required'}><datalist id="l-${f.id}">${f.opcoes.map((o) => `<option value="${esc(o)}">`).join('')}</datalist>`
      : `<input type="text" id="b-${f.id}" name="${f.id}" maxlength="${f.max}" value="${v}" ${f.opcional ? '' : 'required'} ${f.tipo === 'tel' ? 'inputmode="tel" autocomplete="tel"' : ''}>`;
    return `<div class="campo${f.inteiro ? ' inteiro' : ''}"><label for="b-${f.id}">${esc(f.rotulo)}${f.opcional ? ' <span class="fraco">(opcional)</span>' : ''}</label>${entrada}<small>Ex.: ${esc(f.ex)}</small></div>`;
  };
  return {
    titulo: G.titulo,
    classe: 'estreito ia-tela',
    html: `${voltarSimples('#/ia')}
      <header class="cab"><h1>${esc(G.titulo)}</h1><p>${esc(G.sub)}</p></header>
      <form class="card pad ia-briefing" data-gerador="${qual}" novalidate>
        <div class="ia-campos">${G.campos.map(campo).join('')}</div>
        <div class="acoes"><button class="btn acao" type="submit">${ic('sparkles')}${esc(G.botao)}</button>
          <button class="btn fantasma" type="button" data-exemplo>Preencher com o exemplo</button></div>
        <p class="fraco">Usa 1 geração do dia (Free: 1 · Pro: 10). Se a IA falhar, não conta.</p>
      </form>
      <div class="ia-resultado" aria-live="polite">${ultimo ? resultado(qual, ultimo) : ''}</div>`,
    montar: (el) => montarGerador(el, qual),
  };
}

const resultado = (qual, r) => (qual === 'pagina' ? resultadoLP(r) : qual === 'motion' ? resultadoMotion(r) : resultadoPosts(r));

function montarGerador(el, qual) {
  const G = GER[qual];
  const form = el.querySelector('[data-gerador]');
  const saida = el.querySelector('.ia-resultado');
  let atual = C.lembrado(`${G.chave}-resultado`);
  if (atual) ligarResultado(saida, qual, atual);
  form.querySelector('[data-exemplo]').addEventListener('click', () => {
    for (const f of G.campos) if (!f.escolha) form.elements[f.id].value = f.exemplo ?? f.ex.replace(/ \(.*\)$/, '');
  });
  form.addEventListener('submit', async (e) => {
    e.preventDefault();
    const briefing = Object.fromEntries(G.campos.map((f) => [f.id, form.elements[f.id].value.trim()]));
    const falta = G.campos.find((f) => !f.opcional && briefing[f.id].length < 2);
    if (falta) { form.elements[falta.id].focus(); toast(`Preencha "${esc(falta.rotulo)}". O exemplo embaixo do campo mostra como.`, 'info'); return; }
    C.lembrar(`${G.chave}-briefing`, briefing);
    const bt = form.querySelector('[type=submit]'); bt.disabled = true;
    saida.innerHTML = `<div class="card pad ia-gerando"><canvas class="ia-esfera" aria-hidden="true"></canvas><p><b>${esc(G.esperando)}</b></p><p class="fraco">${esc(G.leva || 'Leva de 15 a 60 segundos.')} Não feche esta tela.</p></div>`;
    const core = esfera(saida.querySelector('.ia-esfera')); core.estado('pensando');
    saida.scrollIntoView({ block: 'start', behavior: 'smooth' });
    try {
      const r = await chamar({ acao: G.acao, briefing });
      core.parar();
      if (r.ok) {
        atual = r;
        try { C.lembrar(`${G.chave}-resultado`, r); } catch { /* sem espaço no navegador: fica só nesta tela */ }
        saida.innerHTML = resultado(qual, r);
        ligarResultado(saida, qual, r);
        saida.scrollIntoView({ block: 'start', behavior: 'smooth' });
      } else if (r.motivo === 'limite') {
        saida.innerHTML = limiteHTML(r.uso, 'geracao'); semLimite('geracao');
      } else {
        saida.innerHTML = erroGerador(r.erro || 'Não deu certo agora.');
      }
    } catch (erro) {
      core.parar();
      saida.innerHTML = erroGerador(erro.message);
    } finally { bt.disabled = false; }
  });
  saida.addEventListener('click', (e) => { if (e.target.closest('.erro-ia [data-tentar]')) form.requestSubmit(); });
}

// ---------- Resultado: página de vendas ----------
const PASSOS_NETLIFY = [
  'Clique em <b>Baixar ZIP</b> e descompacte o arquivo (no celular, use o app Arquivos).',
  'Abra <a href="https://app.netlify.com/drop" target="_blank" rel="noopener">app.netlify.com/drop</a> e entre com a sua conta grátis (dá para entrar com o Google).',
  'Arraste a pasta descompactada para a área pontilhada.',
  'Em segundos aparece o link da página. Abra no celular e toque no botão de WhatsApp para testar.',
  'Para trocar o endereço: <b>Site configuration › Change site name</b>.',
];
const PASSOS_GITHUB = [
  'Clique em <b>Baixar ZIP</b> e descompacte o arquivo.',
  'Entre em <a href="https://github.com/new" target="_blank" rel="noopener">github.com/new</a> (conta grátis), dê um nome ao repositório, deixe <b>Public</b> e clique em <b>Create repository</b>.',
  'Clique em <b>uploading an existing file</b> e arraste o que está <b>dentro</b> da pasta: o <code>index.html</code> e a pasta <code>imagens</code>. Depois, <b>Commit changes</b>.',
  'Vá em <b>Settings › Pages</b>, escolha <b>Branch: main</b> e a pasta <b>/ (root)</b>, e clique em <b>Save</b>.',
  'Em 1 ou 2 minutos o link aparece no topo da mesma tela: <code>seu-usuario.github.io/nome-do-repositorio</code>.',
];
function resultadoLP(r) {
  return `<section class="card pad ia-lp">
      <div class="ia-lp-cab"><div><span class="rotulo">Página pronta</span><h2>${esc(r.titulo)}</h2>
        <p class="fraco">${r.imagens?.length || 0} fotos do banco de imagens · botão de WhatsApp ligado ao seu número</p></div>
        <div class="acoes"><button class="btn acao" data-baixar="zip">${ic('download')}Baixar ZIP</button><button class="btn" data-baixar="html">${ic('file-text')}Baixar HTML</button></div></div>
      <div class="ia-previa-abas" role="group" aria-label="Tamanho da prévia"><button class="btn pequeno" aria-pressed="true" data-previa="celular">Celular</button><button class="btn pequeno" aria-pressed="false" data-previa="computador">Computador</button></div>
      <div class="ia-previa celular"><iframe title="Prévia da página gerada" sandbox="allow-popups allow-popups-to-escape-sandbox"></iframe></div>
      ${String(r.html || '').includes('[preencha') ? '<p class="fraco">O que está marcado como <mark class="preencha">[preencha: …]</mark> não veio no briefing: troque por um dado real antes de publicar.</p>' : ''}
      <p class="fraco">O ZIP leva o <code>index.html</code> e a pasta <code>imagens</code>. O HTML sozinho já leva as fotos dentro dele.</p>
      <div class="ia-publicar">
        <div><h3>${ic('upload', 'p')} No ar em 1 minuto: Netlify Drop</h3><ol class="passos-num">${PASSOS_NETLIFY.map((p) => `<li><span>${p}</span></li>`).join('')}</ol></div>
        <div><h3>${ic('github', 'p')} Grátis no GitHub Pages</h3><ol class="passos-num">${PASSOS_GITHUB.map((p) => `<li><span>${p}</span></li>`).join('')}</ol></div>
      </div>
    </section>`;
}

// ---------- Resultado: posts e anúncios ----------
const ROT_ANG = { dor: 'Dor', desejo: 'Desejo', prova: 'Prova', 'objeção': 'Objeção', oferta: 'Oferta' };
const ganchoTxt = (g, i) => `${i + 1}. ${g.gancho}\nFormato: ${g.formato}\nPrimeira frase: "${g.primeira_frase}"`;
const anuncioTxt = (a) => `${ROT_ANG[a.angulo] || a.angulo}: ${a.titulo}\n${a.texto}\nBotão: ${a.cta}`;
function postsMD(r) {
  return `# Posts e anúncios · IA DRIVE-ON\n\n## 10 ganchos\n\n${r.ganchos.map((g, i) => `### ${i + 1}. ${g.gancho}\n- **Formato:** ${g.formato}\n- **Primeira frase:** "${g.primeira_frase}"`).join('\n\n')}\n\n## 5 anúncios\n\n${r.anuncios.map((a) => `### ${ROT_ANG[a.angulo] || a.angulo}: ${a.titulo}\n${a.texto}\n\n**Botão:** ${a.cta}`).join('\n\n')}\n`;
}
const marcarPreencha = (s) => esc(s).replace(/\[preencha:[^\]]*\]/g, (m) => `<mark class="preencha">${m}</mark>`).replace(/\n/g, '<br>');
function resultadoPosts(r) {
  const temPreencha = JSON.stringify(r).includes('[preencha');
  return `<section class="ia-posts">
      <div class="ia-lp-cab"><div><span class="rotulo">Pronto para gravar e anunciar</span><h2>10 ganchos e 5 anúncios</h2>
        ${temPreencha ? '<p class="fraco">O que está marcado como <mark class="preencha">[preencha: …]</mark> não veio no briefing: troque por um dado real antes de publicar.</p>' : ''}</div>
        <div class="acoes"><button class="btn acao" data-copiar-tudo>${ic('copy')}Copiar tudo</button><button class="btn" data-baixar="md">${ic('download')}Baixar .md</button></div></div>
      <h3 class="ia-sec">Ganchos virais</h3>
      <ol class="ia-itens">${r.ganchos.map((g, i) => `<li class="card ia-item"><div><span class="rotulo">${esc(g.formato)}</span><b>${marcarPreencha(g.gancho)}</b><p>"${marcarPreencha(g.primeira_frase)}"</p></div>
        <button class="btn pequeno" data-copiar="${esc(ganchoTxt(g, i))}">${ic('copy')}Copiar</button></li>`).join('')}</ol>
      <h3 class="ia-sec">Anúncios para conversão e escala</h3>
      <ol class="ia-itens anuncios">${r.anuncios.map((a) => `<li class="card ia-item"><div><span class="rotulo">Ângulo: ${esc(ROT_ANG[a.angulo] || a.angulo)}</span><b>${marcarPreencha(a.titulo)}</b><p>${marcarPreencha(a.texto)}</p><p class="fraco">Botão: ${marcarPreencha(a.cta)}</p></div>
        <button class="btn pequeno" data-copiar="${esc(anuncioTxt(a))}">${ic('copy')}Copiar</button></li>`).join('')}</ol>
    </section>`;
}

// ---------- Resultado: animação em motion (Parte 3C) ----------
const ROT_FORMATO = { '9:16': 'Reels/Stories 9:16', '1:1': 'Feed 1:1', '16:9': 'Horizontal 16:9' };
function resultadoMotion(r) {
  return `<section class="card pad ia-motion">
      <div class="ia-lp-cab"><div><span class="rotulo">Animação pronta</span><h2>${esc(r.titulo)}</h2>
        <p class="fraco">${esc(ROT_FORMATO[r.formato] || r.formato)} · ${r.duracao} segundos · ${esc(r.estilo || '')}</p></div>
        <div class="acoes"><button class="btn acao" data-video>${ic('download')}Baixar vídeo</button><button class="btn" data-baixar="html">${ic('file-text')}Baixar HTML</button>
          <button class="btn fantasma" data-de-novo>${ic('refresh-cw')}Gerar de novo</button></div></div>
      <div class="ia-palco f-${String(r.formato).replace(':', 'x')}"><iframe title="Prévia da animação" sandbox="allow-scripts"></iframe></div>
      <div class="ia-gravando" hidden role="status"><progress max="100" value="0"></progress><span class="fraco"></span></div>
      <p class="fraco">O vídeo sai em MP4, ${r.w}×${r.h}. "Gerar de novo" usa 1 geração do dia.</p>
    </section>`;
}
async function ligarMotion(saida, r) {
  const ifr = saida.querySelector('.ia-palco iframe');
  const fonte = await MO.carregarFonte();
  if (!ifr.isConnected) return;
  ifr.srcdoc = MO.montarHTML(r, fonte);
  const nome = slug(r.titulo || 'animacao');
  const barra = saida.querySelector('.ia-gravando');
  let pronto = null;
  saida.onclick = async (e) => {
    if (e.target.closest('[data-baixar="html"]')) { baixar(new Blob([MO.montarHTML(r, fonte)], { type: 'text/html' }), `${nome}.html`); return; }
    if (e.target.closest('[data-de-novo]')) {
      const form = document.querySelector('[data-gerador="motion"]');
      const b = C.lembrado('ia-motion-briefing');
      if (form && b) for (const [k, v] of Object.entries(b)) if (form.elements[k]) form.elements[k].value = v;
      form?.requestSubmit();
      return;
    }
    const bt = e.target.closest('[data-video]');
    if (!bt || bt.disabled) return;
    if (pronto) { baixar(pronto.blob, `${nome}.${pronto.ext}`); return; }
    bt.disabled = true; barra.hidden = false;
    const prog = barra.querySelector('progress'), txt = barra.querySelector('span');
    txt.textContent = 'Preparando a gravação…';
    try {
      pronto = await MO.gravar(ifr, r, (k, n) => { prog.value = Math.round((k / n) * 100); txt.textContent = `Gravando o vídeo quadro a quadro: ${k} de ${n}`; });
      baixar(pronto.blob, `${nome}.${pronto.ext}`);
      const mb = (pronto.blob.size / 1048576).toFixed(1).replace('.', ',');
      barra.innerHTML = pronto.ext === 'mp4'
        ? `<p class="ia-video-ok">${ic('circle-check', 'p')}<span>Vídeo pronto: <b>${nome}.mp4</b> (${mb} MB, gravado em ${Math.max(1, Math.round(pronto.ms / 1000))} s). Clique em Baixar vídeo para baixar de novo.</span></p>`
        : `<p class="ia-video-ok">${ic('info', 'p')}<span>Este navegador não grava MP4, então o vídeo saiu em <b>WebM</b> (${mb} MB). O Instagram e o TikTok aceitam pelo computador. Para MP4, converta grátis em <a href="https://cloudconvert.com/webm-to-mp4" target="_blank" rel="noopener">cloudconvert.com/webm-to-mp4</a> ou abra no CapCut e exporte.</span></p>`;
    } catch (erro) {
      barra.innerHTML = `<p class="ia-video-ok">${ic('triangle-alert', 'p')}<span>${esc(erro.message || 'Não deu para gravar o vídeo neste navegador.')} Tente no Chrome ou no Edge do computador.</span></p>`;
    } finally { bt.disabled = false; }
  };
}

// ---------- Ações do resultado: prévia, baixar e copiar ----------
function ligarResultado(saida, qual, r) {
  if (qual === 'motion') { ligarMotion(saida, r); return; }
  const ifr = saida.querySelector('iframe');
  if (ifr) ifr.srcdoc = htmlComFotos(r);
  saida.onclick = (e) => {
    const p = e.target.closest('[data-previa]');
    if (p) {
      saida.querySelectorAll('[data-previa]').forEach((b) => b.setAttribute('aria-pressed', String(b === p)));
      saida.querySelector('.ia-previa').className = `ia-previa ${p.dataset.previa}`;
      return;
    }
    const b = e.target.closest('[data-baixar]');
    if (b) {
      const nome = slug(r.titulo || (qual === 'pagina' ? 'minha-pagina' : 'posts-e-anuncios'));
      if (b.dataset.baixar === 'html') baixar(new Blob([htmlComFotos(r)], { type: 'text/html' }), `${nome}.html`);
      if (b.dataset.baixar === 'zip') baixar(zipLP(r), `${nome}.zip`);
      if (b.dataset.baixar === 'md') baixar(new Blob([postsMD(r)], { type: 'text/markdown' }), 'posts-e-anuncios.md');
      return;
    }
    const t = e.target.closest('[data-copiar-tudo]');
    if (t) copiar(postsMD(r), t);
  };
}
const slug = (s) => String(s).toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, '').replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '').slice(0, 50) || 'pagina';
function baixar(blob, nome) {
  const a = document.createElement('a');
  a.href = URL.createObjectURL(blob); a.download = nome;
  document.body.append(a); a.click(); a.remove();
  setTimeout(() => URL.revokeObjectURL(a.href), 4000);
}

// Ajustes 3 · Parte 4: as fotos vêm do download da API (sem marca d'água), num link que expira. A prévia e o "Baixar HTML"
// levam a foto dentro do próprio HTML; o ZIP aponta para a pasta imagens/.
function htmlComFotos(r) {
  let html = String(r.html || '');
  for (const im of r.imagens || []) if (im.url && im.b64) html = html.split(im.url).join(`data:image/jpeg;base64,${im.b64}`);
  return html;
}

// ZIP com o index.html (fotos apontando para a pasta imagens/) e as fotos. Formato ZIP "store" (sem compressão: JPG já é comprimido)
function zipLP(r) {
  let html = r.html;
  const arquivos = [];
  for (const im of r.imagens || []) {
    html = html.split(im.url).join(im.arquivo);
    arquivos.push({ nome: im.arquivo, dados: Uint8Array.from(atob(im.b64), (c) => c.charCodeAt(0)) });
  }
  arquivos.unshift({ nome: 'index.html', dados: new TextEncoder().encode(html) });
  return zip(arquivos);
}
const TAB = (() => { const t = new Uint32Array(256); for (let n = 0; n < 256; n++) { let c = n; for (let k = 0; k < 8; k++) c = c & 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1; t[n] = c >>> 0; } return t; })();
const crc32 = (d) => { let c = 0xffffffff; for (let i = 0; i < d.length; i++) c = TAB[(c ^ d[i]) & 0xff] ^ (c >>> 8); return (c ^ 0xffffffff) >>> 0; };
function zip(arquivos) {
  const partes = [], central = []; let pos = 0;
  const agora = new Date();
  const hora = (agora.getHours() << 11) | (agora.getMinutes() << 5) | (agora.getSeconds() >> 1);
  const dia = ((agora.getFullYear() - 1980) << 9) | ((agora.getMonth() + 1) << 5) | agora.getDate();
  for (const a of arquivos) {
    const nome = new TextEncoder().encode(a.nome); const crc = crc32(a.dados); const n = a.dados.length;
    const loc = new DataView(new ArrayBuffer(30));
    [[0, 0x04034b50, 4], [4, 20, 2], [6, 0x0800, 2], [8, 0, 2], [10, hora, 2], [12, dia, 2], [14, crc, 4], [18, n, 4], [22, n, 4], [26, nome.length, 2], [28, 0, 2]]
      .forEach(([o, v, t]) => (t === 4 ? loc.setUint32(o, v, true) : loc.setUint16(o, v, true)));
    partes.push(loc, nome, a.dados);
    const cen = new DataView(new ArrayBuffer(46));
    [[0, 0x02014b50, 4], [4, 20, 2], [6, 20, 2], [8, 0x0800, 2], [10, 0, 2], [12, hora, 2], [14, dia, 2], [16, crc, 4], [20, n, 4], [24, n, 4], [28, nome.length, 2], [30, 0, 2], [32, 0, 2], [34, 0, 2], [36, 0, 2], [38, 0, 4], [42, pos, 4]]
      .forEach(([o, v, t]) => (t === 4 ? cen.setUint32(o, v, true) : cen.setUint16(o, v, true)));
    central.push(cen, nome);
    pos += 30 + nome.length + n;
  }
  const tamCentral = central.reduce((s, p) => s + p.byteLength, 0);
  const fim = new DataView(new ArrayBuffer(22));
  [[0, 0x06054b50, 4], [4, 0, 2], [6, 0, 2], [8, arquivos.length, 2], [10, arquivos.length, 2], [12, tamCentral, 4], [16, pos, 4], [20, 0, 2]]
    .forEach(([o, v, t]) => (t === 4 ? fim.setUint32(o, v, true) : fim.setUint16(o, v, true)));
  return new Blob([...partes, ...central, fim], { type: 'application/zip' });
}
