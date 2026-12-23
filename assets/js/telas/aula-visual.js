// Aula visual (clone de teste, 22/12/2026): 2 páginas por método.
// Página 1 entende e decide; página 2 executa e confere. Card branco,
// workflow visual com logo real, legenda humana completa e detalhe executável.
import { esc, ic } from '../ui.js?v=202612233200';
import * as C from '../conta.js?v=202612233200';

const A = '../assets/midia/aula-visual/';
const logo = (f, alt, cls = '') => `<img class="av-logo ${cls}" src="${A}${f}" alt="${esc(alt)}" loading="lazy">`;
const onda = (cor) => `<span class="av-onda" style="--onda:${cor}" aria-hidden="true">${'<i></i>'.repeat(9)}</span>`;
const icone = (n, cls = '') => `<img class="av-icone ${cls}" src="${A}icones/${n}.svg" alt="" aria-hidden="true">`;
const seta = icone('arrow-right', 'seta');
const mic = `<span class="av-mic">${icone('mic')}</span>`;
const copiar = (texto, rotulo) => `<button type="button" class="btn pequeno av-copiar" data-copiar="${esc(texto)}">Copiar ${esc(rotulo)}</button>`;
const link = (href, texto) => `<a href="${href}" target="_blank" rel="noopener">${esc(texto)}</a>`;

export const ROTAS = {
  celular: {
    nome: 'Só tenho celular', ferramenta: 'Gemini app (ou Muse)',
    linha: 'No celular você conversa por voz e sai com o texto pronto para usar. O que ele não faz é mexer nos arquivos de um computador.',
    precisa: 'Celular com o Gemini app e uma conta Google. Nada para instalar no computador.',
    custa: 'R$ 0 para começar.',
    limite: 'A conversa ao vivo tem teto de sessões por dia no plano grátis. Se bater, você continua escrevendo no app.',
    resultado: 'Você sai com o roteiro e os textos da sua oferta prontos para copiar e colar onde vende.',
  },
  pc_gratis: {
    nome: 'Tenho computador e não quero gastar', ferramenta: 'Antigravity',
    linha: 'O Antigravity é o agente do Google que trabalha dentro de uma pasta do seu computador. Você pede, ele cria e altera os arquivos, e você confere antes de aceitar.',
    precisa: 'Computador (Windows, Mac ou Linux), conta Google pessoal e uma pasta com os arquivos da tarefa.',
    custa: 'R$ 0. Sem cartão e sem chave de API para começar.',
    limite: 'O plano grátis tem um teto de uso semanal. Quando ele bate, o agente pausa e volta na semana seguinte; você confere quanto já usou com o comando /usage.',
    resultado: 'Você sai com um arquivo pronto na sua pasta, feito a partir do seu material, sem abrir editor nenhum.',
  },
  pc_investindo: {
    nome: 'Tenho computador e topo investir', ferramenta: 'Claude Code',
    linha: 'O Claude Code faz o mesmo trabalho na sua pasta, com o plano pago da Anthropic. É a rota para quando o grátis ficar pequeno para o seu uso.',
    precisa: 'Computador e conta do Claude com plano pago ativo.',
    custa: 'Plano pago da Anthropic, cobrado por ela. A Drive não vende a ferramenta, só te mostra o caminho.',
    limite: 'O plano tem limite de uso próprio. Se pesar no bolso, a rota grátis do Antigravity continua aberta e você troca sem refazer a etapa.',
    resultado: 'Você sai com o arquivo pronto na sua pasta e um agente que aguenta tarefas maiores e mais longas.',
  },
};
export function rotaDoPerfil() {
  const q = C.E.perfil?.quiz_v3 || {};
  const local = C.lembrado('rota-aula');
  if (local && ROTAS[local]) return local;
  if (q.p6 === 'celular') return 'celular';
  if (q.p6 === 'pc') return q.p7 === 'investir' ? 'pc_investindo' : 'pc_gratis';
  return 'pc_gratis';
}

const CSS = `<style>
.av{--av-ink:#17102b;--av-mut:#5c5570;--av-lima:#c6f542;--av-roxo:#5b3df0;display:grid;gap:14px}
.av-barra{height:6px;border-radius:99px;background:rgba(127,120,160,.28);overflow:hidden}
.av-barra i{display:block;height:100%;border-radius:99px;background:var(--av-lima);transition:width .35s ease}
.av-abas{display:flex;gap:6px;flex-wrap:wrap}
.av-abas button{border:1px solid rgba(127,120,160,.35);background:transparent;color:inherit;border-radius:99px;padding:7px 13px;font:inherit;font-size:.85rem;cursor:pointer}
.av-abas button[aria-selected="true"]{background:var(--av-lima);color:#17102b;border-color:transparent;font-weight:700}
.av-cena{background:#fff;color:var(--av-ink);border-radius:22px;padding:22px 18px;display:grid;gap:16px;box-shadow:0 18px 40px rgba(10,4,40,.28)}
.av-cena h2{color:var(--av-ink);margin:0;font-size:1.55rem;line-height:1.12;letter-spacing:-.02em}
.av-cena h3{color:var(--av-ink);margin:4px 0 0;font-size:1.08rem;line-height:1.25}
.av-legenda{margin:0;color:var(--av-mut);font-size:1rem;line-height:1.5}
.av-legenda b{color:var(--av-ink)}
.av-fluxo{display:flex;align-items:center;justify-content:center;gap:10px;flex-wrap:wrap;padding:8px 0}
.av-logo{width:64px;height:64px;object-fit:contain}
.av-logo.grande{width:92px;height:92px}
.av-icone{display:inline-block;width:22px;height:22px;flex:none;vertical-align:-4px}.av-icone.seta{width:30px;height:30px}.av-icone.grande{width:56px;height:56px}.av-dica .av-icone,.av-alerta .av-icone{width:20px;height:20px;margin-right:2px}.av-logo-inline{display:inline-block;width:24px;height:30px;object-fit:contain;vertical-align:-8px;margin-right:6px}
.av-onda{display:inline-flex;gap:3px;align-items:center;height:44px}
.av-onda i{width:5px;border-radius:99px;background:var(--onda,#1a73e8);animation:avOnda 1.1s ease-in-out infinite}
.av-onda i:nth-child(odd){height:18px}.av-onda i:nth-child(even){height:34px}.av-onda i:nth-child(5){height:44px}
@keyframes avOnda{50%{transform:scaleY(.45)}}
@media(prefers-reduced-motion:reduce){.av-onda i{animation:none}}
.av-mic{width:58px;height:58px;border-radius:50%;background:#17102b;display:grid;place-items:center}.av-mic .av-icone{width:28px;height:28px;filter:invert(1)}
.av-pasta{display:grid;place-items:center}
.av-pagina{border:2px solid #17102b;border-radius:14px;padding:14px;display:grid;gap:7px;min-width:138px;background:#fff}
.av-pagina b{font-size:1.05rem}.av-pagina>span:not(.preco):not(.botao){height:8px;border-radius:99px;background:#e6e2f2}
.av-pagina .preco{font-size:1.5rem;font-weight:900;color:#2e7d12}
.av-pagina .botao{background:#1e7a34;color:#fff;border-radius:99px;text-align:center;font-weight:800;padding:7px}
.av-dica{background:#fff8d6;border:1.5px dashed #d9a400;color:#5c4300;border-radius:12px;padding:10px 13px;font-size:.92rem;line-height:1.45;margin:0}
.av-opcoes{display:grid;gap:10px}
.av-opcao{display:flex;gap:13px;align-items:center;text-align:left;width:100%;background:#fff;color:var(--av-ink);border:2px solid #e2def0;border-radius:18px;padding:14px;font:inherit;cursor:pointer}
.av-opcao[aria-pressed="true"]{border-color:#17102b;box-shadow:0 0 0 3px rgba(23,16,43,.18)}
.av-opcao .av-logo{width:52px;height:52px;flex:none}
.av-opcao b{display:block;font-size:1.02rem}.av-opcao small{color:var(--av-mut);line-height:1.4;display:block;margin-top:2px}
.av-selo{margin-left:auto;flex:none;background:#f0f0f0;color:#17102b;font-weight:900;border-radius:99px;padding:5px 10px;font-size:.85rem}
.av-fatos{display:grid;gap:0;border:1.5px solid #e2def0;border-radius:16px;overflow:hidden}
.av-fato{display:grid;grid-template-columns:118px 1fr;gap:12px;padding:12px 14px;background:#fafafa}
.av-fato+.av-fato{border-top:1px solid #ececec}
.av-fato b{color:var(--av-ink);font-size:.92rem}
.av-fato span{color:var(--av-mut);line-height:1.45;font-size:.95rem}
.av-passos{display:grid;gap:14px;margin:0;padding:0;list-style:none;counter-reset:avp}
.av-passo{display:grid;grid-template-columns:34px 1fr;gap:12px;align-items:start}
.av-passo::before{counter-increment:avp;content:counter(avp);width:34px;height:34px;border-radius:50%;background:#17102b;color:var(--av-lima);font-weight:900;display:grid;place-items:center;font-size:1rem}
.av-passo>div{display:grid;gap:8px;min-width:0}
.av-passo h3{margin:5px 0 0}
.av-terminal{background:#14101f;color:#f5f5f4;border-radius:16px;padding:14px 16px;font-family:ui-monospace,Menlo,monospace;font-size:.9rem;line-height:1.6;overflow-x:auto;white-space:pre-wrap;word-break:break-word}
.av-terminal .dim{color:#9a93b8}
.av-alerta{display:flex;gap:11px;align-items:flex-start;background:#fff1f1;border:1.5px solid #e5484d;color:#6b1113;border-radius:14px;padding:12px 14px;font-size:.95rem;line-height:1.45}
.av-alerta .tri{display:grid;place-items:center;padding-top:1px}.av-alerta .tri .av-icone{width:26px;height:26px}
.av-numero{font-size:3.4rem;font-weight:950;letter-spacing:-.04em;line-height:.95}
.av-barras{display:grid;gap:9px}
.av-linha-barra{display:grid;grid-template-columns:104px 1fr 74px;gap:9px;align-items:center;font-size:.88rem}
.av-trilho{height:14px;border-radius:99px;background:#e7e5e4;overflow:hidden}
.av-trilho i{display:block;height:100%;background:#17102b;border-radius:99px}
.av-check{display:grid;gap:8px;background:#f2f9e2;border:1.5px solid #b9d97a;border-radius:14px;padding:13px 15px}
.av-check b{color:#2e5c0e}
.av-check ul{margin:0;padding-left:20px;color:#33510f;line-height:1.5}
.av-nav{display:flex;justify-content:space-between;gap:10px;align-items:center}
.av-conta{font-size:.85rem;opacity:.75;text-align:center}
.av-materiais{display:grid;gap:10px}
.av-materiais .av-cena{padding:16px}
.av-copiar{align-self:start;background:#17102b;color:#c6f542;border:2px solid #17102b;font-weight:800;border-radius:99px;padding:9px 16px;cursor:pointer}
.av-links{display:grid;gap:8px;margin:0;padding-left:20px;line-height:1.5;color:var(--av-mut)}
.av-links a{color:var(--av-ink);font-weight:700;text-decoration-color:var(--av-lima);text-underline-offset:3px}
@media(max-width:480px){.av-numero{font-size:2.7rem}.av-logo.grande{width:74px;height:74px}.av-linha-barra{grid-template-columns:88px 1fr 64px}.av-fato{grid-template-columns:96px 1fr}}

/* Tipografia padrao unica (Pedro 22/12): Bricolage 800 so titulo/resultado;
   DM Sans 400/500/700 no resto. Sem peso sintetizado grosso. */
.av{font-family:var(--drive-font-body)}
.av-cena h2{font-family:var(--drive-font-display);font-weight:800;font-size:1.375rem;line-height:1.15}
.av-cena h3{font-family:var(--drive-font-body);font-weight:700;font-size:1.0625rem}
.av-legenda{font-size:.97rem;line-height:1.5;font-weight:400}.av-legenda b{font-weight:700}
.av-opcao b{font-weight:700}.av-opcao small{font-size:.88rem}
.av-selo{font-weight:700}.av-fato b{font-weight:700;font-size:.88rem}.av-fato span{font-size:.94rem}
.av-dica{font-size:.92rem}.av-dica b{font-weight:700}
.av-passo::before{font-weight:700}.av-copiar{font-weight:700}.av-links a{font-weight:500}
.av-abas button[aria-selected="true"]{font-weight:700}
.av-check b{font-weight:700}.av-alerta b{font-weight:700}
.av-pagina b{font-weight:700}.av-pagina .preco{font-family:var(--drive-font-display);font-weight:800}
.av-pagina .botao{font-weight:700}.av-numero{font-family:var(--drive-font-display);font-weight:800}
/* Sem molde de cards: fatos e opcoes em linhas, card so no elemento certo */
.av-fatos{border:0;border-radius:0;overflow:visible}
.av-fato{background:transparent;padding:9px 2px}.av-fato+.av-fato{border-top:1px solid #ececec}
.av-opcao{border:0;border-bottom:1px solid #ececec;border-radius:0;padding:12px 4px}
.av-opcao[aria-pressed="true"]{border-bottom:2px solid #17102b;box-shadow:none;background:#fafafa}
@media(min-width:760px){.av-opcoes{grid-template-columns:1fr}.av-opcao{align-items:center}.av-fatos{grid-template-columns:repeat(3,1fr)}}
</style>`;

const fato = (rotulo, texto) => `<div class="av-fato"><b>${esc(rotulo)}</b><span>${texto}</span></div>`;
const passo = (titulo, corpo) => `<li class="av-passo"><div><h3>${esc(titulo)}</h3>${corpo}</div></li>`;
const paginaOferta = `<span class="av-pagina"><b>Página da oferta</b><span></span><span></span><span class="preco">R$ 97</span><span class="botao">Quero entrar</span></span>`;
const PEDIDO = 'Olha os arquivos desta pasta e monta uma página de oferta com o que tem aqui: título claro, o que a pessoa recebe, preço e um botão para comprar. Antes de apagar ou trocar qualquer arquivo meu, me pergunta. No fim, me diz o nome do arquivo que você criou.';

function execucaoIlha1(rota) {
  if (rota === 'celular') return `
    <ol class="av-passos">
      ${passo('Abra a conversa por voz', `<p class="av-legenda">Abra o <b>Gemini app</b>, toque em <b>Live</b> e permita o microfone quando ele pedir. Você vai conversar falando, como numa ligação.</p>`)}
      ${passo('Fale o que você vende, sem roteiro decorado', `<p class="av-legenda">Conte em voz alta: o que é, para quem é, quanto custa e como a pessoa compra. Depois peça o texto pronto, assim:</p>
        <div class="av-terminal">“Com o que eu te contei, monta o texto da minha página de oferta: título, o que a pessoa recebe, preço e chamada para comprar. Fala comigo como cliente, sem palavra difícil.”</div>
        ${copiar('Com o que eu te contei, monta o texto da minha página de oferta: título, o que a pessoa recebe, preço e chamada para comprar. Fala comigo como cliente, sem palavra difícil.', 'o pedido')}`)}
      ${passo('Peça o ajuste falando e copie o resultado', `<p class="av-legenda">Se ficar genérico, diga o que está errado: “isso não parece comigo, troca o título”. Quando aprovar, peça <b>“me entrega o texto final para copiar”</b> e cole onde você vende.</p>`)}
    </ol>
    <div class="av-alerta"><span class="tri">${icone('triangle-alert')}</span><span><b>Erro comum:</b> a conversa ao vivo cai ou bate o teto do dia. Não perdeu nada: continue escrevendo no mesmo app e peça o texto final por escrito.</span></div>
    <div class="av-check"><b>Deu certo quando:</b><ul>
      <li>Você tem o texto completo da oferta copiado no celular.</li>
      <li>O preço e a forma de comprar estão certos, conferidos por você.</li>
      <li>Você sabe o limite desta rota: ela entrega o texto, não mexe em arquivo de computador.</li></ul></div>`;

  if (rota === 'pc_investindo') return `
    <ol class="av-passos">
      ${passo('Instale e entre na sua conta', `<p class="av-legenda">Baixe o <b>Claude Code</b> no site oficial da Anthropic, abra o terminal dentro da pasta da sua tarefa e entre com a conta do seu plano pago. O plano é cobrado pela Anthropic; a Drive não vende a ferramenta.</p>`)}
      ${passo('Abra o agente dentro da pasta certa', `<p class="av-legenda">Ele só enxerga a pasta onde você abriu. Separe uma pasta com o material da tarefa — fotos, textos, preços — e abra o Claude Code ali dentro.</p>`)}
      ${passo('Peça a tarefa, falando ou escrevendo', `<div class="av-terminal">${esc(PEDIDO)}</div>${copiar(PEDIDO, 'o pedido')}
        <p class="av-legenda">Ele mostra o que vai fazer antes de mexer. Leia e aprove só o que você entendeu.</p>`)}
      ${passo('Confira o arquivo antes de usar', `<p class="av-legenda">Abra o arquivo que ele criou, confira preço, promessa e botão. Achou erro, peça a correção na mesma conversa: “o preço certo é R$ 97, troca e me mostra de novo”.</p>`)}
    </ol>
    <div class="av-alerta"><span class="tri">${icone('triangle-alert')}</span><span><b>Erro comum:</b> abrir na pasta errada e ele não achar seu material. Feche, entre na pasta da tarefa e abra de novo. Se o plano pesar, volte na página anterior e troque para a rota grátis.</span></div>
    <div class="av-check"><b>Deu certo quando:</b><ul>
      <li>O arquivo novo está na sua pasta e abre sem erro.</li>
      <li>Preço, promessa e botão conferem com o que você vende.</li>
      <li>Você sabe pedir o próximo ajuste na mesma conversa.</li></ul></div>`;

  return `
    <ol class="av-passos">
      ${passo('Instale o Antigravity (uma linha, uma vez só)', `
        <p class="av-legenda">Abra o terminal do seu computador, cole a linha do seu sistema e aperte Enter. No Mac e no Linux:</p>
        <div class="av-terminal">curl -fsSL https://antigravity.google/cli/install.sh | bash</div>
        ${copiar('curl -fsSL https://antigravity.google/cli/install.sh | bash', 'a instalação do Mac/Linux')}
        <p class="av-legenda">No Windows, abra o PowerShell e cole esta:</p>
        <div class="av-terminal">irm https://antigravity.google/cli/install.ps1 | iex</div>
        ${copiar('irm https://antigravity.google/cli/install.ps1 | iex', 'a instalação do Windows')}
        <p class="av-legenda">Para saber que instalou, rode <b>agy --version</b>. Apareceu um número de versão, está pronto.</p>`)}
      ${passo('Abra o agente dentro da pasta da tarefa', `
        <p class="av-legenda">Separe uma pasta com o material do que você quer fazer — fotos, textos e preços da sua oferta. Abra o terminal dentro dessa pasta, rode <b>agy</b> e entre com a sua <b>conta Google pessoal</b> quando ele pedir. Ele só enxerga a pasta onde você abriu, então a pasta certa importa.</p>
        <div class="av-terminal">$ agy
<span class="dim">entre com a sua conta Google pessoal</span></div>`)}
      ${passo('Peça a tarefa, falando ou escrevendo', `
        <p class="av-legenda">Digite <b>/voice</b> para ditar o pedido pelo microfone, ou escreva o mesmo pedido. Comece por uma tarefa real sua, por exemplo:</p>
        <div class="av-terminal">“${esc(PEDIDO)}”</div>
        ${copiar(PEDIDO, 'o pedido')}
        <p class="av-legenda">Ele mostra o que vai fazer e pede permissão antes de mexer nos arquivos. Leia e aprove só o que você entendeu.</p>`)}
      ${passo('Confira o resultado e ajuste falando', `
        <p class="av-legenda">Abra o arquivo que ele criou e confira como cliente: o título está claro, o preço está certo, o botão leva para comprar? Achou erro, peça na mesma conversa: “o preço certo é R$ 97, troca e me mostra de novo”.</p>`)}
    </ol>
    <div class="av-alerta"><span class="tri">${icone('triangle-alert')}</span><span><b>Erros comuns:</b> “agy não encontrado” logo depois de instalar — feche o terminal, abra de novo e tente outra vez. Agente não acha seu material — você abriu na pasta errada. Bateu o teto semanal — confira com <b>/usage</b>; o plano B grátis é o OpenCode, em Materiais, ou você volta na semana seguinte sem perder nada.</span></div>
    <div class="av-check"><b>Deu certo quando:</b><ul>
      <li>O arquivo novo está na sua pasta e abre sem erro.</li>
      <li>Preço, promessa e botão conferem com o que você vende.</li>
      <li>Você sabe quanto já usou do grátis, com o comando /usage.</li></ul></div>`;
}

function fluxoIlha1(rota) {
  const r = ROTAS[rota];
  const logoRota = rota === 'celular' ? logo('gemini-icon.png', 'Gemini') : rota === 'pc_investindo' ? logo('claude-icon-rounded.svg', 'Claude Code') : logo('antigravity-icon.svg', 'Antigravity');
  return [
    { rotulo: 'Entender e decidir', titulo: 'Você fala o que precisa. O agente faz na sua pasta.', corpo: `
      <div class="av-fluxo">${mic}${onda(rota === 'pc_investindo' ? '#c15f3c' : '#1a73e8')}${logoRota}${seta}<span class="av-pasta">${icone('folder-open', 'grande')}</span>${seta}${paginaOferta}</div>
      <p class="av-legenda">Nesta etapa você coloca um agente para trabalhar nos seus arquivos. O exemplo aqui é uma pasta com fotos e textos virando uma <b>página de oferta pronta para vender</b> — mas a tarefa pode ser qualquer trabalho real seu. Você não precisa programar: instala uma vez, pede falando ou escrevendo, e confere o resultado antes de usar.</p>
      <h3>Primeiro, escolha como você vai fazer</h3>
      <p class="av-legenda">A escolha é pela sua situação de hoje, não pela ferramenta mais famosa. Dá para trocar depois sem refazer a etapa.</p>
      <div class="av-opcoes" role="group" aria-label="Escolha a sua situação">
        <button type="button" class="av-opcao" data-rota="celular" aria-pressed="${rota === 'celular'}">${logo('gemini-icon.png', 'Gemini')}<span><b>Só tenho celular</b><small>Conversa por voz no Gemini app e sai com o texto pronto. Não mexe em arquivo de computador.</small></span><span class="av-selo">R$ 0</span></button>
        <button type="button" class="av-opcao" data-rota="pc_gratis" aria-pressed="${rota === 'pc_gratis'}">${logo('antigravity-icon.svg', 'Antigravity')}<span><b>Tenho computador e não quero gastar</b><small>Antigravity, o agente do Google, trabalhando dentro da sua pasta de graça.</small></span><span class="av-selo">R$ 0</span></button>
        <button type="button" class="av-opcao" data-rota="pc_investindo" aria-pressed="${rota === 'pc_investindo'}">${logo('claude-icon-rounded.svg', 'Claude Code')}<span><b>Tenho computador e topo investir</b><small>Claude Code com plano pago da Anthropic, para tarefas maiores.</small></span><span class="av-selo">pago</span></button>
      </div>
      <div class="av-fatos" aria-label="O que você precisa saber da rota escolhida">
        ${fato('Sua rota', `<b>${esc(r.ferramenta)}</b>. ${esc(r.linha)}`)}
        ${fato('Você precisa de', esc(r.precisa))}
        ${fato('Quanto custa', esc(r.custa))}
        ${fato('O limite', esc(r.limite))}
        ${fato('No fim você tem', esc(r.resultado))}
      </div>
      <p class="av-dica">${icone('lightbulb')} <b>Dica de dentro:</b> peça uma tarefa real sua, não um teste inventado. É quando o arquivo sai pronto que você sente o ganho — e já fica com algo para usar.</p>` },
    { rotulo: 'Executar e conferir', titulo: `Agora é fazer: ${r.ferramenta}`, corpo: `
      <p class="av-legenda">Siga os passos na ordem. Cada um diz o que fazer, onde colar e como saber que deu certo. Se travar, o erro mais comum está no fim da página, com a saída.</p>
      ${execucaoIlha1(rota)}
      <p class="av-dica">${icone('lightbulb')} Terminou esta etapa? A próxima vantagem é <a href="#/omniroute">juntar a cota grátis de vários provedores num endereço só e medir quanto a sua conta entrega</a>.</p>` },
  ];
}

function fluxoOmni() {
  const barra = (nome, pct, valor, cor) => `<div class="av-linha-barra"><span>${nome}</span><span class="av-trilho"><i style="width:${pct}%;background:${cor}"></i></span><b>${valor}</b></div>`;
  return [
    { rotulo: 'Entender e decidir', titulo: 'Junte o grátis de cinco provedores e pare de travar no limite.', corpo: `
      <div class="av-fluxo"><span class="av-numero">30M</span>${seta}${logo('omniroute-logo.svg', 'OmniRoute', 'grande')}${seta}<span class="av-pasta">${icone('wrench', 'grande')}</span></div>
      <p class="av-legenda">Token é o pedaço de texto que a IA lê e escreve — é assim que ela cobra e limita o uso. Cada provedor libera uma cota grátis por dia, e sozinha ela acaba rápido. O <b>OmniRoute</b> é um programa gratuito que roda no seu computador, junta a cota de todos eles num endereço só e <b>troca sozinho para o próximo provedor quando um acaba</b>. Sua ferramenta continua trabalhando e você não fica trocando de conta na mão.</p>
      <h3>A conta, com as cartas na mesa</h3>
      <div class="av-barras">
        ${barra('Gemini', 41, '1,04M/dia', '#1a73e8')}${barra('Cloudflare', 29, '732 mil/dia', '#f6821f')}${barra('Groq', 24, '600 mil/dia', '#f55036')}${barra('OpenRouter', 4, '100 mil/dia', '#20211c')}${barra('SambaNova', 3, '80 mil/dia', '#ee7623')}
      </div>
      <p class="av-legenda">Somando uma conta legítima em cada provedor, o teto passa de <b>76 milhões de tokens por mês</b>. Usando só metade disso — porque nem todo dia você satura tudo — ainda passa dos <b>30 milhões</b>. A conta supõe pedido médio de 2 mil tokens: conversa e tarefa comum. Agente com contexto gigante gasta a cota em número de pedidos, e aí o ganho é menor. Isso está dito antes para você decidir sabendo.</p>
      <div class="av-fatos" aria-label="O que você precisa saber antes de montar">
        ${fato('Você precisa de', 'Computador com Node.js instalado e uma conta gratuita em cada provedor que quiser conectar. Comece com dois ou três, não precisa dos cinco no primeiro dia.')}
        ${fato('Quanto custa', 'R$ 0. O OmniRoute é gratuito e de código aberto; as cotas são os planos grátis dos próprios provedores, sem cartão.')}
        ${fato('Serve para você se', 'Você usa IA todo dia em ferramenta que aceita endereço próprio — agente, automação, chat — e vive batendo no limite do grátis.')}
        ${fato('Não serve se', 'O trabalho é com dado de cliente ou código sigiloso. No plano grátis, o provedor pode ler o que você manda. Esse trabalho fica fora desta rota.')}
      </div>
      <div class="av-alerta"><span class="tri">${icone('triangle-alert')}</span><span><b>O risco, dito na cara:</b> cota grátis muda sem aviso e modelo gratuito sai do ar. Para produção que não pode parar, tenha um plano pago de reserva. E nada de criar várias contas para multiplicar cota: isso viola os termos e derruba a sua conta.</span></div>` },
    { rotulo: 'Executar e conferir', titulo: 'Monte uma vez e confira quanto sobrou.', corpo: `
      <p class="av-legenda">São cinco passos, feitos uma vez só. Depois disso, sua ferramenta usa a cota empilhada sozinha e você só confere o painel quando quiser.</p>
      <ol class="av-passos">
        ${passo('Instale o OmniRoute no seu computador', `
          <p class="av-legenda">Abra o terminal, cole a primeira linha e aperte Enter. Depois cole a segunda para ligar o programa:</p>
          <div class="av-terminal">npm install -g omniroute
omniroute</div>
          ${copiar('npm install -g omniroute', 'a instalação')}
          <p class="av-legenda">Deu certo quando o painel abre no navegador em <b>http://localhost:20128</b>. Na primeira vez, ele pede para você criar a senha do painel — guarde essa senha.</p>`)}
        ${passo('Crie a chave grátis em cada provedor', `
          <p class="av-legenda">Chave é a senha que liga a sua conta ao OmniRoute. Crie uma em cada provedor, sempre no site oficial dele, e copie na hora — alguns só mostram a chave uma vez. Os links estão em <b>Materiais</b>, nesta mesma etapa. Comece pelo Gemini e pelo Groq, que são os que mais entregam.</p>`)}
        ${passo('Cole cada chave no painel', `
          <p class="av-legenda">No painel do OmniRoute, entre em <b>Providers → Add Provider</b>, escolha o provedor e cole a chave dele. Repita para cada um. As chaves ficam guardadas no seu computador, não na Drive e não na nuvem de ninguém.</p>`)}
        ${passo('Aponte a sua ferramenta para o OmniRoute', `
          <p class="av-legenda">Na ferramenta que você já usa, troque o endereço da IA por este e coloque o modelo como <b>auto</b> — é o auto que faz ele trocar de provedor sozinho quando um acaba:</p>
          <div class="av-terminal">Endereço: http://localhost:20128/v1
Modelo: auto</div>
          ${copiar('http://localhost:20128/v1', 'o endereço')}
          <p class="av-legenda">Se a ferramenta pedir uma chave, crie a chave do próprio OmniRoute em <b>Dashboard → API Keys</b> e cole essa.</p>`)}
        ${passo('Confira o que sobrou hoje', `
          <p class="av-legenda">No painel, a página <b>Free tiers</b> mostra quanto sobrou de cada provedor hoje. É ali que você sabe, sem chute, se ainda tem cota ou se já está perto do teto.</p>`)}
      </ol>
      <div class="av-alerta"><span class="tri">${icone('lock')}</span><span><b>Segurança obrigatória:</b> deixe o OmniRoute preso no seu computador (127.0.0.1) e exigindo chave. Porta aberta na rede é outra pessoa gastando a sua cota.</span></div>
      <div class="av-alerta"><span class="tri">${icone('triangle-alert')}</span><span><b>Erros comuns:</b> erro 429 quer dizer que um provedor bateu o limite — com o modelo em auto, ele troca sozinho; se todos baterem, espere o dia virar. Ferramenta não conecta — confira se o OmniRoute está ligado no terminal e se o endereço termina em <b>/v1</b>. Chave recusada — você copiou com espaço no começo ou no fim; cole de novo.</span></div>
      <div class="av-check"><b>Deu certo quando:</b><ul>
        <li>Sua ferramenta responde usando o endereço do OmniRoute, com modelo auto.</li>
        <li>A página Free tiers mostra a cota de cada provedor e o que já foi usado.</li>
        <li>Você sabe o que fica fora desta rota: dado de cliente e código sigiloso.</li></ul></div>` },
  ];
}

const MATERIAIS = {
  ilha1: `<div class="av-materiais">
    <section class="av-cena"><h2>Pedidos prontos para copiar</h2>
      <p class="av-legenda">Troque o exemplo pelo seu trabalho real. Pedido bom diz o que fazer, com o que fazer e o que não fazer sem perguntar.</p>
      <div class="av-terminal">${esc(PEDIDO)}</div>
      ${copiar(PEDIDO, 'o pedido da página de oferta')}
      <div class="av-terminal">Organiza os arquivos desta pasta por tipo e me mostra a lista do que você pretende mover antes de mover qualquer coisa.</div>
      ${copiar('Organiza os arquivos desta pasta por tipo e me mostra a lista do que você pretende mover antes de mover qualquer coisa.', 'o pedido de organizar a pasta')}</section>
    <section class="av-cena"><h2>Comandos e links oficiais</h2>
      <ul class="av-links">
        <li>${link('https://antigravity.google/docs/cli/overview', 'Antigravity CLI — documentação oficial do Google')}</li>
        <li>Instalar no Mac/Linux: <b>curl -fsSL https://antigravity.google/cli/install.sh | bash</b></li>
        <li>Instalar no Windows (PowerShell): <b>irm https://antigravity.google/cli/install.ps1 | iex</b></li>
        <li>Conferir a instalação: <b>agy --version</b> · Abrir o agente: <b>agy</b> · Ditar o pedido: <b>/voice</b> · Ver a cota: <b>/usage</b></li>
      </ul></section>
    <section class="av-cena"><h2>Se travar, a saída de cada erro</h2>
      <p class="av-legenda"><b>“agy não encontrado”</b> logo depois de instalar: feche o terminal, abra de novo e tente outra vez; o instalador mexe no caminho do sistema e o terminal antigo não enxerga. <b>Ele não acha seu material:</b> você abriu na pasta errada — feche, entre na pasta da tarefa e abra de novo. <b>Microfone não abre:</b> escreva o mesmo pedido; o trabalho é o mesmo. <b>Bateu o teto semanal:</b> confira com <b>/usage</b> e use o plano B grátis, o <img class="av-logo-inline" src="${A}opencode-logo.svg" alt="OpenCode">OpenCode, ou volte na semana seguinte sem perder nada.</p></section></div>`,
  omni: `<div class="av-materiais">
    <section class="av-cena"><h2>Para copiar e colar</h2>
      <div class="av-terminal">npm install -g omniroute
omniroute</div>
      ${copiar('npm install -g omniroute', 'a instalação')}
      <div class="av-terminal">Endereço: http://localhost:20128/v1
Modelo: auto
Painel: http://localhost:20128</div>
      ${copiar('http://localhost:20128/v1', 'o endereço para a sua ferramenta')}</section>
    <section class="av-cena"><h2>Onde criar cada chave grátis</h2>
      <p class="av-legenda">Sempre no site oficial do provedor, uma conta legítima por provedor. Copie a chave na hora em que ela aparece.</p>
      <ul class="av-links">
        <li>${link('https://aistudio.google.com/apikey', 'Gemini — Google AI Studio, criar chave')}</li>
        <li>${link('https://console.groq.com/keys', 'Groq — criar chave')}</li>
        <li>${link('https://openrouter.ai/keys', 'OpenRouter — criar chave (modelos com :free no nome)')}</li>
        <li>${link('https://cloud.sambanova.ai/apis', 'SambaNova — gerar chave')}</li>
        <li>${link('https://dash.cloudflare.com/profile/api-tokens', 'Cloudflare — criar token do Workers AI')} (precisa também do Account ID, que aparece no painel da Cloudflare)</li>
        <li>${link('https://github.com/cheaper-inference/OmniRoute', 'OmniRoute — projeto oficial e documentação')}</li>
      </ul></section>
    <section class="av-cena"><h2>Se travar, a saída de cada erro</h2>
      <p class="av-legenda"><b>Erro 429:</b> um provedor bateu o limite do dia; com o modelo em <b>auto</b> ele troca sozinho, e se todos baterem é esperar o dia virar. <b>Ferramenta não conecta:</b> confira se o OmniRoute está ligado no terminal e se o endereço termina em <b>/v1</b>. <b>Chave recusada:</b> quase sempre é espaço copiado junto — cole de novo, sem espaço no começo nem no fim. <b>Resposta piorou do nada:</b> o provedor da vez pode ser um modelo mais fraco; confira na página Free tiers qual está respondendo.</p></section></div>`,
};

export function fluxoHTML(tipo) {
  return `${CSS}<section class="av" data-av="${tipo}" aria-label="${tipo === 'omni' ? 'Método OmniRoute' : 'Ilha 1 refeita'}">
    <div class="av-barra" role="progressbar" aria-valuemin="0" aria-valuemax="2" aria-valuenow="1" aria-label="Progresso da etapa"><i data-av-barra style="width:50%"></i></div>
    <div class="av-abas" role="tablist" aria-label="Partes da etapa">
      <button type="button" role="tab" aria-selected="true" data-av-aba="passos">Passo a passo</button>
      <button type="button" role="tab" aria-selected="false" data-av-aba="materiais">Materiais</button>
      <button type="button" role="tab" aria-selected="false" data-av-aba="anotacoes">Anotações</button>
    </div>
    <div data-av-corpo></div>
    <nav class="av-nav"><button type="button" class="btn fantasma" data-av-voltar>Voltar</button>
      <span class="av-conta" data-av-conta></span>
      <button type="button" class="btn acao" data-av-avancar>Ir para a execução</button></nav>
  </section>`;
}

export function montarFluxo(raiz, tipo, sinal) {
  const el = raiz.querySelector(`[data-av="${tipo}"]`);
  if (!el) return;
  let rota = rotaDoPerfil();
  let i = 0; let aba = 'passos';
  const corpo = el.querySelector('[data-av-corpo]');
  const telas = () => (tipo === 'omni' ? fluxoOmni() : fluxoIlha1(rota));
  function desenhar() {
    const ts = telas();
    el.querySelector('[data-av-barra]').style.width = `${(i + 1) / ts.length * 100}%`;
    el.dataset.pagina = aba === 'passos' ? String(i + 1) : 'aba';
    el.querySelector('.av-barra').setAttribute('aria-valuenow', String(i + 1));
    el.querySelector('[data-av-conta]').textContent = aba === 'passos' ? `Página ${i + 1} de ${ts.length} · ${ts[i].rotulo}` : '';
    el.querySelector('[data-av-voltar]').disabled = aba !== 'passos' || i === 0;
    el.querySelector('[data-av-avancar]').textContent = aba !== 'passos' ? 'Voltar ao passo a passo' : i === ts.length - 1 ? 'Concluir a etapa' : 'Ir para a execução';
    el.querySelectorAll('[data-av-aba]').forEach((b) => b.setAttribute('aria-selected', String(b.dataset.avAba === aba)));
    if (aba === 'materiais') corpo.innerHTML = MATERIAIS[tipo === 'omni' ? 'omni' : 'ilha1'];
    else if (aba === 'anotacoes') {
      const salvo = C.lembrado(`anotacao-${tipo}`) || '';
      corpo.innerHTML = `<section class="av-cena"><h2>Suas anotações</h2>
        <p class="av-legenda">Anote o que funcionou, a senha do painel ou onde você parou. Fica salvo neste aparelho, só para você.</p>
        <textarea data-av-nota rows="5" style="width:100%;border:2px solid #e2def0;border-radius:14px;padding:12px;font:inherit" placeholder="O que você quer lembrar desta etapa?">${esc(salvo)}</textarea></section>`;
      corpo.querySelector('[data-av-nota]').addEventListener('input', (e) => C.lembrar(`anotacao-${tipo}`, e.target.value));
    } else {
      corpo.innerHTML = `<article class="av-cena"><h2>${esc(ts[i].titulo)}</h2>${ts[i].corpo}</article>`;
    }
  }
  el.addEventListener('click', (e) => {
    const abaBtn = e.target.closest('[data-av-aba]');
    if (abaBtn) { aba = abaBtn.dataset.avAba; desenhar(); return; }
    const op = e.target.closest('[data-rota]');
    if (op) { rota = op.dataset.rota; C.lembrar('rota-aula', rota); desenhar(); return; }
    if (e.target.closest('[data-av-voltar]')) { if (i > 0) i -= 1; desenhar(); return; }
    if (e.target.closest('[data-av-avancar]')) {
      if (aba !== 'passos') { aba = 'passos'; desenhar(); return; }
      const ts = telas();
      if (i < ts.length - 1) { i += 1; desenhar(); el.scrollIntoView({ behavior: 'smooth', block: 'start' }); }
      else {
        C.lembrar(`aula-visual-${tipo}-feita`, true);
        corpo.innerHTML = `<article class="av-cena"><h2>Etapa concluída. ${icone('party-popper')}</h2>
          <p class="av-legenda">${tipo === 'omni' ? 'Você montou a cota empilhada e sabe conferir quanto sobrou, sem chute. Daqui para frente, sua ferramenta usa o grátis de todos os provedores sozinha.' : 'Você colocou um agente para trabalhar na sua pasta, na rota da sua situação, e conferiu o resultado antes de usar. Esse é o jeito de trabalhar daqui para frente.'}</p>
          ${tipo === 'ilha1' ? `<p class="av-dica">${icone('lightbulb')} <a href="#/jornada/jarvis/4">Agora junte a cota grátis de vários provedores e meça no painel quanto a sua conta entrega</a>.</p>` : `<p class="av-dica">${icone('lightbulb')} <a href="#/jornada/jarvis/5">Segue para a próxima etapa do JARVIS</a>.</p>`}</article>`;
        el.querySelector('[data-av-barra]').style.width = '100%';
        el.querySelector('[data-av-conta]').textContent = `Página ${ts.length} de ${ts.length} · concluída`;
      }
    }
  }, { signal: sinal });
  desenhar();
}

export async function telaOmni() {
  return {
    titulo: '30 milhões de tokens de graça · OmniRoute',
    html: `<div class="pagina"><div class="pagina-corpo">
      <p><a href="#/1-minuto">← Aprenda em 1 min</a></p>
      <h1>30 milhões de tokens de graça</h1>
      <p class="mudo">Junte a cota grátis de vários provedores num lugar só, com a conta aberta e o risco dito na cara. Duas páginas: primeiro você entende e decide, depois monta e confere.</p>
      ${fluxoHTML('omni')}
    </div></div>`,
    montar: (el, sinal) => montarFluxo(el, 'omni', sinal),
  };
}
