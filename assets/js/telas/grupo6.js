
// Grupo 6 — Biblioteca (144, apoio: achar e usar rapido) + Guias (6) no
// padrao 2 paginas (clone de teste, 22/12/2026). Nada apagado: item sem
// licenca, arquivado ou com uso comercial a verificar fica, com o risco
// dito na cara. Numeros e passos so do dado da fonte (biblioteca.json /
// guias.json). Nao toca Quiz, ilha 1, OmniRoute, card aprovado, grupos
// 2-5, oficial nem app-previa.
import { esc, enderecoSeguro } from '../ui.js?v=202612220900';
import * as C from '../conta.js?v=202612220900';
import { rotaDoPerfil } from './aula-visual.js?v=202612220900';

const A = '../assets/midia/aula-visual/';
const icone = (n) => `<img class="g2-icone" src="${A}icones/${n}.svg" alt="" aria-hidden="true">`;
const seta = `<span class="g2-seta" aria-hidden="true">\u2192</span>`;
const copiar = (t, r) => `<button type="button" class="av-copiar g2-copiar" data-copiar="${esc(t)}">Copiar ${esc(r)}</button>`;
const md = (s) => esc(String(s || '')).replace(/\*\*(.+?)\*\*/g, '<b>$1</b>').replace(/`([^`]+)`/g, '<b>$1</b>')
  .replace(/\n\s*[-*] /g, '<br>\u2022 ').replace(/\n/g, '<br>');
const fato = (r, t) => `<div class="av-fato"><b>${esc(r)}</b><span>${t}</span></div>`;
const cartao = (b, s) => `<span class="g2-cartao"><b>${esc(b)}</b><small>${esc(s)}</small></span>`;
const cena3 = (c) => `<div class="g2-cena-fluxo">${c.map(([b, s], k) => (k ? seta : '') + cartao(b, s)).join('')}</div>`;
const ROTA_NOME = { celular: 'Só tenho celular', pc_grátis: 'Tenho computador e não quero gastar', pc_investindo: 'Tenho computador e topo investir' };
const rotasHTML = (rotas, rota) => `<h3>Sua rota, pelo seu perfil</h3>
  <div class="av-opcoes" role="group" aria-label="Escolha a sua situação">
  ${Object.keys(ROTA_NOME).map((r) => `<button type="button" class="av-opcao g2-rota" data-rota="${r}" aria-pressed="${rota === r}"><span><b>${ROTA_NOME[r]}</b><small>${esc(rotas[r])}</small></span></button>`).join('')}
  </div>`;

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
.av-onda i{width:5px;border-radius:99px;background:var(--av-roxo);animation:avOnda 1.1s ease-in-out infinite}
.av-onda i:nth-child(odd){height:18px}.av-onda i:nth-child(even){height:34px}.av-onda i:nth-child(5){height:44px}
@keyframes avOnda{50%{transform:scaleY(.45)}}
@media(prefers-reduced-motion:reduce){.av-onda i{animation:none}}
.av-mic{width:58px;height:58px;border-radius:50%;background:#17102b;display:grid;place-items:center}.av-mic .av-icone{width:28px;height:28px;filter:invert(1)}
.av-pasta{display:grid;place-items:center}
.av-pagina{border:2px solid #17102b;border-radius:14px;padding:14px;display:grid;gap:7px;min-width:138px;background:#fff}
.av-pagina b{font-size:1.05rem}.av-pagina>span:not(.preco):not(.botao){height:8px;border-radius:99px;background:#e6e2f2}
.av-pagina .preco{font-size:1.5rem;font-weight:900;color:#2e7d12}
.av-pagina .botao{background:var(--av-lima);border-radius:99px;text-align:center;font-weight:800;padding:7px}
.av-dica{background:#fff8d6;border:1.5px dashed #d9a400;color:#5c4300;border-radius:12px;padding:10px 13px;font-size:.92rem;line-height:1.45;margin:0}
.av-opcoes{display:grid;gap:10px}
.av-opcao{display:flex;gap:13px;align-items:center;text-align:left;width:100%;background:#fff;color:var(--av-ink);border:2px solid #e2def0;border-radius:18px;padding:14px;font:inherit;cursor:pointer}
.av-opcao[aria-pressed="true"]{border-color:#2e7d12;box-shadow:0 0 0 3px rgba(198,245,66,.55)}
.av-opcao .av-logo{width:52px;height:52px;flex:none}
.av-opcao b{display:block;font-size:1.02rem}.av-opcao small{color:var(--av-mut);line-height:1.4;display:block;margin-top:2px}
.av-selo{margin-left:auto;flex:none;background:#eef7d8;color:#2e7d12;font-weight:900;border-radius:99px;padding:5px 10px;font-size:.85rem}
.av-fatos{display:grid;gap:0;border:1.5px solid #e2def0;border-radius:16px;overflow:hidden}
.av-fato{display:grid;grid-template-columns:118px 1fr;gap:12px;padding:12px 14px;background:#fbfaff}
.av-fato+.av-fato{border-top:1px solid #e9e5f6}
.av-fato b{color:var(--av-ink);font-size:.92rem}
.av-fato span{color:var(--av-mut);line-height:1.45;font-size:.95rem}
.av-passos{display:grid;gap:14px;margin:0;padding:0;list-style:none;counter-reset:avp}
.av-passo{display:grid;grid-template-columns:34px 1fr;gap:12px;align-items:start}
.av-passo::before{counter-increment:avp;content:counter(avp);width:34px;height:34px;border-radius:50%;background:#17102b;color:var(--av-lima);font-weight:900;display:grid;place-items:center;font-size:1rem}
.av-passo>div{display:grid;gap:8px;min-width:0}
.av-passo h3{margin:5px 0 0}
.av-terminal{background:#14101f;color:#e8f5c8;border-radius:16px;padding:14px 16px;font-family:ui-monospace,Menlo,monospace;font-size:.9rem;line-height:1.6;overflow-x:auto;white-space:pre-wrap;word-break:break-word}
.av-terminal .dim{color:#9a93b8}
.av-alerta{display:flex;gap:11px;align-items:flex-start;background:#fff1f1;border:1.5px solid #e5484d;color:#6b1113;border-radius:14px;padding:12px 14px;font-size:.95rem;line-height:1.45}
.av-alerta .tri{display:grid;place-items:center;padding-top:1px}.av-alerta .tri .av-icone{width:26px;height:26px}
.av-numero{font-size:3.4rem;font-weight:950;letter-spacing:-.04em;line-height:.95}
.av-barras{display:grid;gap:9px}
.av-linha-barra{display:grid;grid-template-columns:104px 1fr 74px;gap:9px;align-items:center;font-size:.88rem}
.av-trilho{height:14px;border-radius:99px;background:#eeeaf8;overflow:hidden}
.av-trilho i{display:block;height:100%;background:var(--av-roxo);border-radius:99px}
.av-check{display:grid;gap:8px;background:#f2f9e2;border:1.5px solid #b9d97a;border-radius:14px;padding:13px 15px}
.av-check b{color:#2e5c0e}
.av-check ul{margin:0;padding-left:20px;color:#33510f;line-height:1.5}
.av-nav{display:flex;justify-content:space-between;gap:10px;align-items:center}
.av-conta{font-size:.85rem;opacity:.75;text-align:center}
.av-materiais{display:grid;gap:10px}
.av-materiais .av-cena{padding:16px}
.av-copiar{align-self:start;background:#17102b;color:#c6f542;border:2px solid #17102b;font-weight:800;border-radius:99px;padding:9px 16px;cursor:pointer}
.av-links{display:grid;gap:8px;margin:0;padding-left:20px;line-height:1.5;color:var(--av-mut)}
.av-links a{color:var(--av-roxo);font-weight:700}
@media(max-width:480px){.av-numero{font-size:2.7rem}.av-logo.grande{width:74px;height:74px}.av-linha-barra{grid-template-columns:88px 1fr 64px}.av-fato{grid-template-columns:96px 1fr}}

.g2-cena-fluxo{display:flex;align-items:stretch;justify-content:center;gap:8px;flex-wrap:wrap;padding:6px 0}
.g2-logo{width:54px;height:54px;object-fit:contain}
.g2-icone{display:inline-block;width:20px;height:20px;vertical-align:-4px}
.g2-seta{align-self:center;font-size:1.5rem;font-weight:900;color:#5b3df0}
.g2-cartao{border:2px solid #17102b;border-radius:16px;padding:12px 14px;min-width:132px;max-width:190px;background:#fff;display:grid;gap:5px;align-content:start}
.g2-cartao b{font-size:1rem;line-height:1.2}.g2-cartao small{color:#5c5570;line-height:1.4}
.g2-cartao .falta{background:#fff1f1;border:1.5px solid #e5484d;color:#6b1113;border-radius:99px;padding:3px 9px;font-weight:800;font-size:.8rem;text-align:center}
.g2-cartao .ok{background:#eef7d8;color:#2e7d12;border-radius:99px;padding:3px 9px;font-weight:800;font-size:.8rem;text-align:center}
.g2-balao{background:#dcf8c6;border-radius:14px 14px 14px 4px;padding:10px 12px;max-width:210px;font-size:.92rem;line-height:1.45;color:#12351a}
.g2-num{font-size:2.6rem;font-weight:950;letter-spacing:-.04em;line-height:1}
.g2-slides{display:flex;gap:6px}.g2-slide{width:62px;height:78px;border:2px solid #17102b;border-radius:10px;padding:7px;font-size:.68rem;font-weight:800;line-height:1.25;background:#fff}
.g2-slide:nth-child(2){background:#f2f9e2}.g2-slide:nth-child(3){background:#17102b;color:#c6f542}
.g2-copiar{align-self:start}
@media(max-width:480px){.g2-cena-fluxo{flex-direction:column;align-items:center}.g2-seta{transform:rotate(90deg);line-height:1}}
.av .g2-rota[aria-pressed="true"]{border-color:#2e7d12;box-shadow:0 0 0 3px rgba(198,245,66,.55)}

.g3-frames{display:flex;gap:6px;justify-content:center;flex-wrap:wrap}
.g3-frame{width:58px;height:74px;border:2px solid #17102b;border-radius:10px;position:relative;overflow:hidden;background:#fff8ec}
.g3-frame i{position:absolute;left:50%;width:26px;height:26px;border-radius:8px;background:#d97757;transform:translateX(-50%)}
.g3-frame small{position:absolute;bottom:3px;left:0;right:0;text-align:center;font-size:.62rem;font-weight:800;color:#5c5570}
.g3-frame:nth-child(1) i{bottom:16px}.g3-frame:nth-child(2) i{bottom:30px;transform:translateX(-50%) scale(.85,1.28)}.g3-frame:nth-child(3) i{bottom:44px}.g3-frame:nth-child(4) i{bottom:16px;transform:translateX(-50%) scale(1.25,.75)}
.g3-strip{display:flex;gap:3px;justify-content:center;flex-wrap:wrap}.g3-strip i{width:16px;height:42px;border-radius:4px;background:#5b3df0}.g3-strip i:nth-child(even){background:#c6f542}.g3-strip i.falta{background:#e5484d}
.g3-phone{width:104px;height:184px;border:3px solid #17102b;border-radius:20px;margin:auto;position:relative;background:#17102b;color:#c6f542;display:grid;place-items:center;text-align:center;padding:10px;font-weight:900;line-height:1.25}
.g3-phone small{color:#fff;font-weight:700}
.g3-paleta{display:flex;gap:8px;justify-content:center;flex-wrap:wrap}.g3-cor{width:64px;height:64px;border-radius:14px;border:2px solid #17102b;display:grid;place-items:end center;padding-bottom:5px;font-size:.62rem;font-weight:900}
.g3-grade{display:grid;grid-template-columns:repeat(3,1fr);gap:7px}.g3-grade span{border:2px solid #17102b;border-radius:10px;min-height:58px;display:grid;place-items:center;font-weight:900;background:#f2f9e2;padding:6px;text-align:center}.g3-grade span:nth-child(2){background:#fff8d6}.g3-grade span:nth-child(3){background:#17102b;color:#c6f542}
.g3-linha-tempo{display:grid;gap:7px}.g3-trilha{display:flex;gap:4px}.g3-trilha i{height:26px;border-radius:6px;background:#5b3df0;flex:1}.g3-trilha i.corte{background:#e6e2f2;flex:.35}.g3-trilha i.som{background:#c6f542}.g3-trilha i.leg{background:#17102b}
.g3-split{display:grid;grid-template-columns:1fr 1fr;gap:8px}.g3-split span{border:2px solid #17102b;border-radius:14px;padding:12px;min-height:92px;display:grid;place-content:center;text-align:center;font-weight:900;line-height:1.3}.g3-split span:first-child{background:#17102b;color:#fff}.g3-split span:last-child{background:#f2f9e2}
.g3-onda{display:flex;gap:3px;align-items:center;justify-content:center;height:52px}.g3-onda i{width:5px;border-radius:99px;background:#5b3df0}.g3-onda i:nth-child(odd){height:20px}.g3-onda i:nth-child(even){height:40px}.g3-onda i:nth-child(5){height:52px}
 .g5-fileira{display:flex;gap:8px;justify-content:center;flex-wrap:wrap}
.g5-chip{border:2px solid #17102b;border-radius:99px;padding:8px 14px;font-weight:900;background:#f2f9e2}
.g5-chip:nth-child(2){background:#fff8d6}.g5-chip:nth-child(3){background:#17102b;color:#c6f542}
</style>`;

// ---------- Guias: curadoria dos 6 (ganho/custo vem do dado do guia) ----------
const GUIAS6 = {
  'raspagem-web-para-ia': { t: 'Preço do concorrente na sua planilha, sem abrir site por site.',
    cena: [['Site do concorrente', 'página de preços'], ['Firecrawl lê', 'texto limpo, sem menu'], ['Sua planilha', 'quem cobra menos e onde você está']],
    risco: 'Preço em imagem ou atrás de botão pode não vir: confira 2 ou 3 linhas na mão antes de decidir qualquer preço seu.',
    erro: '<b>Erro comum:</b> mandar a página inteira para a IA e confiar sem conferir. Peça só plano e preço, e confira o arquivo salvo contra o site.',
    dica: 'quem sabe o preço de todo mundo precifica com vantagem: rode de novo toda semana e receba o aviso quando mudar.',
    cel: 'No celular você lê a planilha pronta e decide. O limite é claro: ler os sites e montar a planilha roda no computador.' },
  'economia-de-tokens': { t: 'O mesmo limite do Claude durando mais, sem pagar plano maior.',
    cena: [['/usage', 'para onde foi seu uso'], ['Corte o desperdício', 'contexto, MCP e modelo certos'], ['Limite rendendo', 'mais trabalho no mesmo plano']],
    risco: 'Não aumenta o limite do plano: faz o mesmo limite render mais. Se o trabalho é maior que o plano, o teto continua existindo.',
    erro: '<b>Erro comum:</b> deixar a mesma sessão aberta o dia todo trocando de assunto. Limpe entre tarefas e use o modelo certo para cada uma.',
    dica: 'token economizado é dinheiro que fica: meça antes e depois com o /usage, senão é achismo.',
    cel: 'No celular você acompanha o uso. O limite é claro: os comandos de economia rodam no Claude Code, no computador.' },
  'grok-bot': { t: 'Quem espera resposta no seu WhatsApp, numa lista só — e nada sai sem seu ok.',
    cena: [['Centenas de grupos', 'quem espera no meio'], ['Grok Bot lê', 'nome, há quanto tempo, o que pediu'], ['Você aprova', 'só envia o texto exato']],
    risco: 'Nunca em lote e nada sem você aprovar o texto exato. Disparo para lista bloqueia número denunciado como spam; massa é API oficial.',
    erro: '<b>Erro comum:</b> pedir envio em massa ou esquecer o celular desligado. Um a um, com sua aprovação, e o aparelho ligado.',
    dica: 'cliente esperando é venda esfriando: a lista da manhã, todo dia, vale mais que qualquer automação de disparo.',
    cel: 'Esta rota nasce no celular: o WhatsApp é o seu, ligado por QR Code, e você aprova cada resposta na tela.' },
  'muse': { t: 'A IA da Meta fazendo tarefa real de graça: preço, planilha, app e rotina sozinha.',
    cena: [['Você pede', 'preço, cardápio, planilha'], ['Muse faz', 'pesquisa e monta'], ['Rotina sozinha', 'repete todo dia ou semana']],
    risco: 'Não compra, não publica e não reserva sem a sua ordem. Preço que ele traz é estimativa: confira antes de gastar.',
    erro: '<b>Erro comum:</b> pedir sem dizer onde parar. Termine sempre com “não compre nada” ou “pare antes de confirmar”.',
    dica: 'grátis com limite semanal: gaste a cota no que economiza tempo de verdade, não em conversa solta.',
    cel: 'Feito para o celular: app, site ou WhatsApp, sem computador. É a rota de quem só tem o aparelho na mão.' },
  'nota-fiscal-automatica': { t: 'Cada venda aprovada vira nota fiscal sozinha, sem abrir o portal da prefeitura.',
    cena: [['Venda aprovada', 'Hotmart, Kiwify, Stripe ou Pix'], ['Corvo emite', 'NFS-e com PDF e XML'], ['Cliente recebe', 'nota por e-mail, reembolso cancela']],
    risco: 'Sem certificado A1 da empresa não emite. Venda sem CPF ou CNPJ fica pendente, e nota de mercadoria ainda é só teste.',
    erro: '<b>Erro comum:</b> ligar produção sem testar, ou checkout sem CPF travando a venda em pendentes. Teste primeiro, com nota de teste.',
    dica: 'nota esquecida vira problema com o fisco e com o cliente: automatizar isso é tirar um risco, não só um clique.',
    cel: 'No celular você acompanha as notas emitidas. O limite é claro: certificado, conta e conexão se configuram no computador.' },
  'seguranca-do-app': { t: 'As falhas do seu app achadas e corrigidas antes de alguém explorar.',
    cena: [['Seu código', 'pasta do app'], ['Revisão de segurança', 'falha com arquivo e linha'], ['Correção sua', 'você lê e aplica']],
    risco: 'Lê o código da pasta, não testa o site no ar, e não promete achar tudo. Rode de novo a cada mudança grande.',
    erro: '<b>Erro comum:</b> aplicar todas as correções de uma vez sem ler. Uma por uma, conferindo o que mudou.',
    dica: 'app vazando dado de cliente mata o negócio num dia: revisar antes de publicar é o seguro mais barato que existe.',
    cel: 'No celular você lê a lista de falhas. O limite é claro: a revisão roda no código, no computador.' },
};

function telasGuia(g, fechado, rota) {
  const c = GUIAS6[g.slug] || { t: g.titulo, cena: [[g.titulo, ''], ['Passo a passo', 'na ordem'], ['Resultado', g.primeiro_resultado || '']],
    risco: (g.nao_faz || []).join(' '), erro: '<b>Erro comum:</b> pular a conferência de cada passo.', dica: 'um passo conferido por vez vale mais que correr até o fim.', cel: null };
  const rotas = { celular: c.cel || 'No celular você prepara e acompanha; a execução roda no computador.',
    pc_grátis: 'Antigravity (agy) grátis, com cota semanal, na pasta do projeto. Você confere cada entrega antes de aceitar.',
    pc_investindo: 'Claude Code no plano pago, para sessões maiores sem parar no teto do grátis.' };
  const passos = (g.passos || []).map((p) => `<li class="av-passo"><div>
      <h3>${esc(p.titulo)}</h3><p class="av-legenda">${md(p.texto)}</p>
      ${p.comando ? `<div class="av-terminal">${esc(p.comando)}</div>${copiar(p.comando, 'o comando')}` : ''}
      ${(p.prompts || []).map((x) => `<div class="av-terminal">${esc(x.texto)}</div>${copiar(x.texto, 'o pedido')}`).join('')}
      ${p.como_saber ? `<p class="av-legenda"><b>Deu certo quando:</b> ${md(p.como_saber)}</p>` : ''}
    </div></li>`).join('');
  return [
    { rotulo: 'Entender e decidir', titulo: c.t, corpo: `
      ${cena3(c.cena)}
      <p class="av-legenda">${md(g.objetivo || g.ganho || '')}</p>
      ${g.primeiro_resultado ? `<p class="av-legenda"><b>Primeiro resultado:</b> ${esc(g.primeiro_resultado)}</p>` : ''}
      ${(g.faz_por_voce || []).length ? `<div class="av-check"><b>O que faz por você:</b><ul>${g.faz_por_voce.map((x) => `<li>${esc(x)}</li>`).join('')}</ul></div>` : ''}
      ${rotasHTML(rotas, rota)}
      <div class="av-fatos" aria-label="Ganho, custo e risco">
        ${fato('Você ganha', esc(g.ganho || ''))}
        ${fato('Quanto custa', esc(g.precisa?.custo || 'Veja em Materiais o que você precisa ter.'))}
        ${fato('Limite e risco', esc(c.risco))}
      </div>
      <p class="av-dica">${icone('lightbulb')} <b>Dica de dentro:</b> ${esc(c.dica)}</p>` },
    { rotulo: 'Executar e conferir', titulo: `Agora é fazer: ${g.titulo}`, corpo: fechado
      ? `<p class="av-legenda">${fechado === 'pro' ? 'A execução deste guia é Pro.' : 'Não deu para conferir o seu acesso agora; a execução abre assim que o servidor responder.'} A página 1 já diz o ganho, o custo e o risco para você decidir sem chute.</p>`
      : `<p class="av-legenda">Siga os passos na ordem, na rota que você escolheu. Cada comando e pedido tem botão de copiar, e cada passo diz como saber que deu certo.</p>
      <ol class="av-passos">${passos}</ol>
      <div class="av-alerta"><span class="tri">${icone('triangle-alert')}</span><span>${c.erro}</span></div>
      <div class="av-check"><b>Deu certo quando:</b><ul>
        <li>${md(g.resultado_esperado || g.primeiro_resultado || 'O resultado deste guia está pronto e conferido por você.')}</li>
        <li>Você conferiu o resultado com os próprios olhos, onde ele vai ser usado.</li>
        <li>Você sabe quanto custou (ou que foi R$ 0) e qual é o limite desta rota.</li></ul></div>` },
  ];
}

function materiaisGuia(g, rel, fechado) {
  const antes = (g.antes_de_comecar || []).map((a) => `<h3>${esc(a.titulo || '')}</h3><p class="av-legenda">${md(a.md)}</p>`).join('');
  const depois = (g.depois || []).map((a) => `<h3>${esc(a.titulo || '')}</h3><p class="av-legenda">${md(a.md)}</p>`).join('');
  const copiaveis = fechado ? [] : (g.passos || []).flatMap((p) => [p.comando, ...(p.prompts || []).map((x) => x.texto)].filter(Boolean));
  return `<div class="av-materiais">
    ${antes ? `<section class="av-cena"><h2>Entenda em 1 min</h2>${antes}</section>` : ''}
    ${g.precisa ? `<section class="av-cena"><h2>O que você precisa</h2><p class="av-legenda">${md(g.precisa.contas_md || '')}</p>${g.precisa.custo ? `<p class="av-legenda"><b>Custo:</b> ${esc(g.precisa.custo)}</p>` : ''}</section>` : ''}
    ${copiaveis.length ? `<section class="av-cena"><h2>Para copiar e colar</h2>${copiaveis.map((t) => `<div class="av-terminal">${esc(t)}</div>${copiar(t, 'isto')}`).join('')}</section>` : ''}
    ${g.boas_praticas_md ? `<section class="av-cena"><h2>${esc(g.boas_praticas_titulo || 'Boas práticas')}</h2><p class="av-legenda">${md(g.boas_praticas_md)}</p></section>` : ''}
    ${depois ? `<section class="av-cena"><h2>Vá além</h2>${depois}</section>` : ''}
    ${rel ? `<section class="av-cena"><h2>Relacionados</h2>${rel}</section>` : ''}
  </div>`;
}

// ---------- Biblioteca: cada item vira decisao rapida, sem apagar nada ----------
export const DESTAQUES = ['cheaper-inference-omniroute', 'firecrawl-firecrawl', 'browser-use-browser-use',
  'coreyhaines31-marketingskills', 'microsoft-markitdown', 'career-ops-hq-career-ops'];
const DICA_CAT = {
  'Conecte o Claude a outros apps (MCP)': 'conector bom é o que liga a IA onde o dinheiro já passa: cliente, planilha e venda, não enfeite.',
  'Programação com IA e Claude Code': 'skill boa ensina um jeito uma vez e cobra em toda sessão: instale uma, prove numa tarefa real, depois a próxima.',
  'Jarvis e assistentes': 'assistente bom é o que você usa todo dia com trava provada, não o que tem mais recurso.',
  'Visual de sites e apps (design system)': 'visual que vende é página que o cliente entende e clica: prove no celular, não no print bonito.',
  'Carrosséis, imagens e vídeos': 'criativo bom se mede em salvamento e venda, não em like: um formato provado vale dez efeitos.',
  'Páginas de vendas e marketing': 'copy boa nasce do que o cliente já fala: prove na página real, com número de clique e venda.',
  'Automação e workflows': 'automação boa começa numa tarefa chata e repetida, com seu ok antes de sair qualquer coisa.',
  'IA que lembra mais e gasta menos (RAG)': 'memória e token baratos são margem: meça o custo antes e depois, senão é achismo.',
  'Puxe dados de sites (APIs e scraping)': 'dado do concorrente e do mercado é vantagem: confira a fonte antes de decidir preço ou oferta.',
  'Jogos': 'jogo bom se prova jogando: mudou, testou, jogou de novo.',
  'Conteúdo viral e social': 'conteúdo bom se mede em salvamento e seguidor que compra, não em visualização solta.',
  'Utilidades': 'utilidade boa some do caminho: resolve em minutos e você esquece que ela existe.',
};
const custoFerramenta = (f) => f.tipo === 'site'
  ? 'Site/serviço: confira o plano na página oficial antes de criar conta. O prompt abaixo manda parar antes de qualquer custo.'
  : `<b>R$ 0</b> para baixar e rodar o código${f.licenca && !['—', 'Sem licença', 'Não identificada'].includes(f.licenca) ? ` (licença ${esc(f.licenca)})` : ''}. Conta, chave de API ou servidor que a ferramenta pedir é custo seu, dito antes pelo prompt.`;
const riscoFerramenta = (f) => {
  const r = [];
  if (f.arquivado) r.push('Repositório arquivado: não recebe atualização. Use sabendo disso, ou prefira alternativa viva da mesma categoria.');
  if (f.licenca === 'Sem licença') r.push('Sem licença no repositório: por padrão, sem permissão de uso comercial. Estude e teste; para vender com ele, peça permissão ao autor.');
  else if (f.licenca === 'Não identificada') r.push('Licença não identificada no dado: confira no repositório antes de usar em trabalho vendido.');
  else if (f.uso_comercial === 'verificar') r.push(`Licença ${esc(f.licenca || '')} com condições: confira os termos antes de usar em trabalho vendido.`);
  else if (f.uso_comercial === 'não') r.push('Uso comercial não liberado pela licença: teste e aprenda, não venda com ele sem permissão.');
  if (!r.length) r.push('Código de terceiro roda na sua máquina: leia o que o agente vai instalar e pare antes de colar chave ou apagar arquivo.');
  return r.join(' ');
};
const seloFerramenta = (f) => f.arquivado ? 'Arquivado' : f.licenca === 'Sem licença' ? 'Sem licença'
  : f.uso_comercial === 'verificar' ? 'Licença: verificar' : f.uso_comercial === 'não' ? 'Uso comercial: não'
  : f.licenca && f.licenca !== '—' ? f.licenca : 'Conferir plano';

function telasFerramenta(f, rota) {
  const rotas = { celular: 'No celular você decide se serve e copia o prompt para depois. O limite é claro: instalar e rodar ferramenta da Biblioteca é no computador.',
    pc_grátis: 'Antigravity (agy) grátis, com cota semanal: cole o prompt na pasta do projeto e confira cada passo da instalação.',
    pc_investindo: 'Claude Code no plano pago: cole o prompt e deixe ele instalar e provar o primeiro uso com você olhando.' };
  const passos = (f.passos || []).map((p) => `<li class="av-passo"><div>
      <h3>${esc(p.titulo)}</h3>${p.texto ? `<p class="av-legenda">${md(p.texto)}</p>` : ''}
      ${p.acao?.tipo === 'link' ? `<p class="av-legenda"><a href="${esc(enderecoSeguro(p.acao.url))}" target="_blank" rel="noopener">Abrir a página oficial</a></p>` : ''}
      ${p.acao?.tipo === 'copiar_prompt' ? copiar(f.prompt_primeiro_uso || '', 'o prompt') : ''}
      ${p.como_saber ? `<p class="av-legenda"><b>Deu certo quando:</b> ${md(p.como_saber)}</p>` : ''}
    </div></li>`).join('');
  return [
    { rotulo: 'Entender e decidir', titulo: f.nome_curto || f.nome, corpo: `
      ${cena3([[f.categoria, f.nivel || ''], ['Para que serve', 'uso real, abaixo'], ['Primeiro uso', 'uma tarefa sua, provada']])}
      <p class="av-legenda"><b>Para que serve:</b> ${esc(f.o_que_e || '')}</p>
      ${f.como_a_comunidade_usa ? `<p class="av-legenda"><b>Quando usar:</b> ${esc(f.como_a_comunidade_usa)}</p>` : ''}
      ${rotasHTML(rotas, rota)}
      <div class="av-fatos" aria-label="Ganho, custo e risco">
        ${fato('Você ganha', esc(f.como_a_comunidade_usa || f.o_que_e || ''))}
        ${fato('Quanto custa', custoFerramenta(f))}
        ${fato('Licença e risco', esc(riscoFerramenta(f)))}
      </div>
      <p class="av-dica">${icone('lightbulb')} <b>Dica de dentro:</b> ${esc(DICA_CAT[f.categoria] || 'prove numa tarefa real pequena antes de confiar no trabalho grande.')}</p>` },
    { rotulo: 'Executar e conferir', titulo: `Agora é usar: ${f.nome_curto || f.nome}`, corpo: `
      <p class="av-legenda">Três passos e o primeiro uso é uma tarefa real sua, não demo. O prompt já manda o agente parar antes de custo, chave ou apagar arquivo.</p>
      <ol class="av-passos">${passos}</ol>
      ${f.prompt_primeiro_uso ? `<div class="av-terminal">${esc(f.prompt_primeiro_uso)}</div>${copiar(f.prompt_primeiro_uso, 'o prompt')}` : ''}
      <div class="av-alerta"><span class="tri">${icone('triangle-alert')}</span><span><b>Erro comum:</b> instalar sem ler custo e licença, e testar em demo em vez de tarefa real. Confira a página 1 e troque o exemplo do prompt pelo seu trabalho.</span></div>
      <div class="av-check"><b>Deu certo quando:</b><ul>
        <li>A ferramenta executou uma tarefa real sua e você conferiu o resultado com os próprios olhos.</li>
        <li>Você sabe quanto custou (ou que foi R$ 0) e se a licença libera o seu uso.</li>
        <li>Você sabe quando ela não serve, e qual é a próxima da categoria para comparar.</li></ul></div>` },
  ];
}

function materiaisFerramenta(f) {
  const links = [f.acao, f.acao_2, f.url && { rotulo: 'Página oficial', url: f.url }, f.homepage && { rotulo: 'Site da ferramenta', url: f.homepage }]
    .filter((a, k, l) => a?.url && l.findIndex((b) => b?.url === a.url) === k);
  const detalhes = [['Categoria', f.categoria], ['Nível', f.nivel], ['Licença', f.licenca], ['Uso comercial', f.uso_comercial],
    ['Linguagem', f.linguagem], ['Atualizado', f.ultima_atualizacao], ['No GitHub', f.estrelas ? `${new Intl.NumberFormat('pt-BR').format(f.estrelas)} estrelas` : '']]
    .filter(([, v]) => v && v !== '—');
  return `<div class="av-materiais">
    <section class="av-cena"><h2>Links oficiais</h2>
      <ul class="av-links">${links.map((a) => `<li><a href="${esc(enderecoSeguro(a.url))}" target="_blank" rel="noopener">${esc(a.rotulo || 'Abrir')}</a></li>`).join('')}</ul></section>
    ${f.prompt_primeiro_uso ? `<section class="av-cena"><h2>Prompt para instalar e usar</h2><div class="av-terminal">${esc(f.prompt_primeiro_uso)}</div>${copiar(f.prompt_primeiro_uso, 'o prompt')}</section>` : ''}
    <section class="av-cena"><h2>Detalhes para decidir</h2>
      <div class="av-fatos">${detalhes.map(([k, v]) => fato(k, esc(v))).join('')}</div>
      <p class="av-legenda"><b>Licença e risco:</b> ${esc(riscoFerramenta(f))}</p></section>
  </div>`;
}

export const seloBiblioteca = seloFerramenta;

// ---------- Motor comum: barra continua, abas, 2 paginas ----------
function fluxoHTML(id, rotulo) {
  return `${CSS}<section class="av" data-g6="${esc(id)}" aria-label="${esc(rotulo)}">
    <div class="av-barra" role="progressbar" aria-valuemin="0" aria-valuemax="2" aria-valuenow="1" aria-label="Progresso"><i data-av-barra style="width:50%"></i></div>
    <div class="av-abas" role="tablist" aria-label="Partes">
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
export const fluxoGuiaHTML = (g) => fluxoHTML(`guia-${g.slug}`, g.titulo);
export const fluxoFerramentaHTML = (f) => fluxoHTML(`bib-${f.slug}`, f.nome_curto || f.nome);

function montar(raiz, id, telasFn, materiaisFn, fimHTML, sinal) {
  const el = raiz.querySelector(`[data-g6="${id}"]`);
  if (!el) return;
  let rota = rotaDoPerfil(); let i = 0; let aba = 'passos';
  const corpo = el.querySelector('[data-av-corpo]');
  function desenhar() {
    const ts = telasFn(rota);
    el.querySelector('[data-av-barra]').style.width = `${(i + 1) / ts.length * 100}%`;
    el.dataset.pagina = aba === 'passos' ? String(i + 1) : 'aba';
    el.querySelector('.av-barra').setAttribute('aria-valuenow', String(i + 1));
    el.querySelector('[data-av-conta]').textContent = aba === 'passos' ? `Página ${i + 1} de ${ts.length} \u00b7 ${ts[i].rotulo}` : '';
    el.querySelector('[data-av-voltar]').disabled = aba !== 'passos' || i === 0;
    el.querySelector('[data-av-avancar]').textContent = aba !== 'passos' ? 'Voltar ao passo a passo' : i === ts.length - 1 ? 'Concluir' : 'Ir para a execução';
    el.querySelectorAll('[data-av-aba]').forEach((b) => b.setAttribute('aria-selected', String(b.dataset.avAba === aba)));
    if (aba === 'materiais') corpo.innerHTML = materiaisFn();
    else if (aba === 'anotacoes') {
      const salvo = C.lembrado(`anotacao-g6-${id}`) || '';
      corpo.innerHTML = `<section class="av-cena"><h2>Suas anotações</h2>
        <p class="av-legenda">Anote custo, licença, pasta ou onde você parou. Fica salvo neste aparelho, só para você.</p>
        <textarea data-av-nota rows="5" style="width:100%;border:2px solid #e2def0;border-radius:14px;padding:12px;font:inherit" placeholder="O que você quer lembrar?">${esc(salvo)}</textarea></section>`;
      corpo.querySelector('[data-av-nota]').addEventListener('input', (e) => C.lembrar(`anotacao-g6-${id}`, e.target.value));
    } else corpo.innerHTML = `<article class="av-cena"><h2>${esc(ts[i].titulo)}</h2>${ts[i].corpo}</article>`;
  }
  el.addEventListener('click', async (e) => {
    const cp = e.target.closest('[data-copiar]');
    if (cp && !cp.dataset.copiar.startsWith('#')) { try { await navigator.clipboard.writeText(cp.dataset.copiar); cp.textContent = 'Copiado'; } catch { cp.textContent = 'Selecione e copie'; } return; }
    const abaBtn = e.target.closest('[data-av-aba]');
    if (abaBtn) { aba = abaBtn.dataset.avAba; desenhar(); return; }
    const op = e.target.closest('[data-rota]');
    if (op) { rota = op.dataset.rota; C.lembrar('rota-aula', rota); desenhar(); return; }
    if (e.target.closest('[data-av-voltar]')) { if (i > 0) i -= 1; desenhar(); return; }
    if (e.target.closest('[data-av-avancar]')) {
      if (aba !== 'passos') { aba = 'passos'; desenhar(); return; }
      if (i < 1) { i += 1; desenhar(); el.scrollIntoView({ behavior: 'smooth', block: 'start' }); }
      else {
        C.lembrar(`grupo6-${id}-feita`, true);
        corpo.innerHTML = fimHTML;
        el.querySelector('[data-av-barra]').style.width = '100%';
        el.querySelector('[data-av-conta]').textContent = 'Página 2 de 2 \u00b7 concluída';
      }
    }
  }, { signal: sinal });
  desenhar();
}
export function montarGuia(raiz, g, fechado, rel, sinal) {
  montar(raiz, `guia-${g.slug}`, (rota) => telasGuia(g, fechado, rota), () => materiaisGuia(g, rel, fechado),
    `<article class="av-cena"><h2>Guia concluído. ${icone('party-popper')}</h2>
      <p class="av-legenda">${esc(g.primeiro_resultado || g.ganho || '')} Você fez na rota da sua situação, com custo e limite ditos antes.</p>
      <p class="av-dica">${icone('lightbulb')} <a href="#/biblioteca">Voltar à Biblioteca e pegar a próxima ferramenta</a>.</p></article>`, sinal);
}
export function montarFerramenta(raiz, f, sinal) {
  montar(raiz, `bib-${f.slug}`, (rota) => telasFerramenta(f, rota), () => materiaisFerramenta(f),
    `<article class="av-cena"><h2>Primeiro uso provado. ${icone('party-popper')}</h2>
      <p class="av-legenda">${esc(f.o_que_e || '')} Se serviu, salve a ferramenta; se não serviu, a categoria tem a próxima para comparar.</p>
      <p class="av-dica">${icone('lightbulb')} <a href="#/biblioteca">Voltar à Biblioteca</a> e filtrar pela categoria ${esc(f.categoria)}.</p></article>`, sinal);
}
