// Grupo 4 — Negócios com IA (12) + Projetos prontos (14), clone de teste, 22/12/2026.
// Resultado/dinheiro na frente, 2 páginas por item (entende/decide → executa/confere),
// cena própria por item, rota pelo perfil do Quiz, custo/limite/risco na cara.
// Números só da vitrine (data/negocios.json e data/projetos.json) e dos grupos 2/3 já
// conferidos; faixa é faixa do dado, procura é procura — nada vira promessa de ganho.
// Conteúdo fechado do servidor, se vier, manda nos passos/mensagem/cuidados; os passos
// padrão daqui entram só quando o servidor não entrega conteúdo (caso da prévia mockada).
// Não toca Quiz, ilha 1, OmniRoute, card aprovado, grupos 2/3, parede grátis/Pro,
// oficial nem app-previa.
import { esc } from '../ui.js?v=202612231200';
import * as C from '../conta.js?v=202612231200';
import { rotaDoPerfil } from './aula-visual.js?v=202612231200';

const A = '../assets/midia/aula-visual/';
const logo = (f, alt) => `<img class="g2-logo" src="${A}${f}" alt="${esc(alt)}" loading="lazy">`;
const icone = (n) => `<img class="g2-icone" src="${A}icones/${n}.svg" alt="" aria-hidden="true">`;
const seta = `<span class="g2-seta" aria-hidden="true">→</span>`;
const copiar = (t, r) => `<button type="button" class="av-copiar g2-copiar" data-copiar="${esc(t)}">Copiar ${esc(r)}</button>`;
const md = (s) => esc(String(s || '')).replace(/\*\*(.+?)\*\*/g, '<b>$1</b>').replace(/`([^`]+)`/g, '<b>$1</b>');
const fato = (r, t) => `<div class="av-fato"><b>${esc(r)}</b><span>${t}</span></div>`;
const cartao = (b, s, selo) => `<span class="g2-cartao"><b>${b}</b><small>${s}</small>${selo || ''}</span>`;
const ok = (t) => `<span class="ok">${t}</span>`;
const falta = (t) => `<span class="falta">${t}</span>`;
const balao = (t) => `<span class="g2-balao">${t}</span>`;
const preco = (v, s) => `<span class="g2-cartao"><span class="g2-num">${v}</span><small>${s}</small></span>`;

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
</style>`;

// CSS extra do grupo 4: só o que as cenas novas pedem, no mesmo padrão visual.
const CSS4 = `<style>
.av .g2-num{font-size:1.7rem;white-space:nowrap}.av .g2-cartao:has(.g2-num){max-width:272px}
.g4-grade{display:grid;grid-template-columns:repeat(auto-fit,minmax(104px,1fr));gap:8px;width:100%}
.g4-celula{border:2px solid #17102b;border-radius:14px;padding:10px;background:#fff;display:grid;gap:3px;align-content:start}
.g4-celula b{font-size:.95rem;line-height:1.2}.g4-celula small{color:#5c5570;line-height:1.35}
.g4-celula.destaque{background:#f2f9e2}.g4-celula.escura{background:#17102b;color:#c6f542}.g4-celula.escura small{color:#cfc8ee}
.g4-barra-linha{display:grid;grid-template-columns:96px 1fr 64px;gap:9px;align-items:center;font-size:.88rem;width:100%}
.g4-tv{border:3px solid #17102b;border-radius:16px;padding:16px;background:#17102b;color:#fff;min-width:200px;display:grid;gap:6px;text-align:center}
.g4-tv b{font-size:1.5rem;color:#c6f542}.g4-tv small{color:#cfc8ee}
.g4-funil{display:grid;gap:6px;justify-items:center;width:100%}
.g4-funil span{border:2px solid #17102b;border-radius:12px;padding:8px 14px;background:#fff;font-weight:800;text-align:center}
.g4-funil span:nth-child(1){width:96%}.g4-funil span:nth-child(2){width:76%;background:#f2f9e2}.g4-funil span:nth-child(3){width:56%;background:#17102b;color:#c6f542}
</style>`;


// ---------- Negócios com IA (12) ----------
export const NEGOCIOS4 = {
  'atendente-whatsapp': {
    titulo1: 'Mensalidade para responder o cliente que chega à noite.',
    cena: `<div class="g2-cena-fluxo">${balao('Boa noite! Vocês entregam ainda hoje?')}${seta}${cartao(logo('whatsapp.svg', 'WhatsApp') + 'API oficial', '1.000 respostas/mês grátis por número', ok('número protegido'))}${seta}${balao('Entregamos até 23h. Quer que eu monte seu pedido?')}${seta}${preco('R$ 89–199', 'por mês, faixa do dado · implantação R$ 699–999')}</div>`,
    intro: 'Você vende o atendente, não a ferramenta: uma IA que responde preço, horário, Pix e agendamento no WhatsApp do negócio, com <b>trava de humano</b> quando a conversa pede uma pessoa. Quem paga é quem vende pelo WhatsApp — delivery, loja on-line, imobiliária, clínica, prestador. A procura é real e medida: chatbot cresceu <b>+71% no freelance em 2025 (Upwork)</b> — isso é procura, não garantia de cliente.',
    ganho: 'Um cliente na faixa do dado paga <b>R$ 89–199/mês</b>, e a implantação fica entre <b>R$ 699–999</b>. Dez clientes no meio da faixa são cerca de R$ 1.400/mês recorrentes — conta sua, feita com a faixa, não promessa da Drive.',
    custo: 'API oficial no Brasil: <b>1.000 respostas/mês grátis</b> por número, depois <b>R$ 0,035 por resposta</b>; template de marketing <b>R$ 0,3217</b>. 3.000 respostas/mês ≈ <b>R$ 70 de Meta + o token da IA</b>, e ficar 24h pede servidor. Essa conta entra no preço que você cobra, dita antes.',
    risco: 'Conexão por QR no número principal do cliente pode derrubar o número dele: produção é <b>API oficial</b>, QR só em número de teste. Fora da janela de 24h, só template aprovado. E a IA erra: trava de humano e revisão das respostas na primeira semana são parte do serviço.',
    rotas: { celular: 'Monte a amostra e a proposta no celular e venda primeiro; a configuração fina você faz com o cliente do lado. Não prometa prazo que dependa de computador que você não tem.', pc_gratis: 'ZapFlow em número de teste para aprender e mostrar funcionando, sem fingir que teste é produção.', pc_investindo: 'API oficial + agente com a base do negócio e trava de humano, com a conta mensal estimada antes de ligar.' },
    passos: [
      ['Escolha um nicho e monte a amostra', 'Pegue um tipo de negócio só (delivery, clínica ou imobiliária) e monte o atendente com as perguntas reais dele: preço, horário, Pix, endereço. Amostra com a cara do nicho vende; demo genérica, não.'],
      ['Mostre funcionando, não em slide', 'Grave ou mostre ao vivo a conversa fora de horário sendo respondida. O dono precisa ver o cliente dele sendo atendido às 22h, não ouvir sobre IA.'],
      ['Aborde um a um, com a conta aberta', 'Mensagem curta para quem você conhece ou atende na sua cidade, com faixa e o que está incluído. Nada de disparo em massa: derruba número e queima a cidade.'],
      ['Feche implantação + mensalidade', 'Implantação na faixa de R$ 699–999 e mensalidade de R$ 89–199, com custo de Meta e token ditos no contrato — quem paga o quê, sem surpresa na fatura.'],
      ['Ligue, revise a primeira semana e meça', 'Leia as conversas dos primeiros dias, corrija a base e mostre ao cliente quantas conversas foram respondidas fora de horário. É esse número que renova a mensalidade.'],
    ],
    mensagem: 'Oi, [nome]! Montei um atendente de WhatsApp para [tipo de negócio] que responde preço, horário e Pix fora do horário, e chama uma pessoa quando precisa. Posso te mostrar funcionando em 2 minutos, com a sua tabela de preços? Se fizer sentido, a implantação e a mensalidade eu te passo com a conta aberta, sem surpresa.',
    erro: '<b>Erro comum:</b> vender “IA que atende tudo” e ligar por QR no número principal da loja. Venda o recorte (preço, horário, Pix, agendamento), ligue na API oficial e deixe a trava de humano visível desde a amostra.',
    check: ['A amostra responde as perguntas reais do nicho, fora de horário.', 'Preço, custo de Meta/token e trava de humano combinados antes de ligar.', 'Primeira semana de conversas revisada com o cliente.'],
    materiais: [['https://business.whatsapp.com/products/business-platform', 'WhatsApp Business Platform — API oficial da Meta'], ['https://developers.facebook.com/docs/whatsapp/pricing', 'Preço oficial por resposta/conversa'], ['#/jornada/atendimento-whatsapp', 'Jornada Atendimento no WhatsApp — a execução passo a passo'], ['#/projetos/zapflow', 'Projeto ZapFlow — a central pronta para instalar']],
  },
  'site-negocio-local': {
    titulo1: 'O site já nasce com o nome dele. Ele só diz sim ou não.',
    cena: `<div class="g2-cena-fluxo">${cartao(logo('googlemaps.svg', 'Google Maps') + 'Clínica Sorriso', '★ 4,8 · 212 avaliações', falta('sem botão de site'))}${seta}${balao('Montei uma prévia do site de vocês. Posso mandar o link?')}${seta}${cartao('clinicasorriso', 'prévia pronta, botão de WhatsApp à vista', ok('link no ar'))}${seta}${preco('R$ 500–3.000', 'a página, faixa do dado · manutenção R$ 150–400/mês')}</div>`,
    intro: 'A vantagem é inverter a venda: em vez de pedir para o dono imaginar um site, você mostra a <b>prévia pronta com nome, fotos e botão de WhatsApp dele</b>. Alvo quente tem caixa: <b>20+ avaliações, nota 4,5+, nenhum botão de site na ficha e serviço acima de R$ 300</b> — um cliente novo já paga a página. O contexto ajuda e tem fonte: <b>51% dos pequenos negócios já usam IA</b> e a barreira é não saber fazer (Sebrae).',
    ganho: 'Página na faixa de <b>R$ 500–3.000</b> e manutenção de <b>R$ 150–400/mês</b> por cliente, na faixa do dado. A manutenção é onde o negócio vira recorrente: ajuste, foto nova, horário de feriado.',
    custo: 'Começa a <b>R$ 0</b>: prévia publicada de graça e abordagem no seu número de trabalho. Domínio e hospedagem do cliente são custo dele, combinado no fechamento — nunca do seu bolso escondido.',
    risco: 'Busca automatizada no Maps pode pedir captcha e esbarra nos termos do Google; abordagem em massa derruba número. <b>Uma mensagem por vez, para alvo quente.</b> E ninguém promete quantos dos abordados fecham: quem promete taxa de fechamento está inventando.',
    rotas: { celular: 'Lista manual no Google Maps do celular + prévia no gerador da Drive. Dá para vender sem computador.', pc_gratis: 'Garimpo a R$ 0 no computador para achar alvos e montar prévias em lote.', pc_investindo: 'Domínio do cliente + agente operando busca, página e ajustes da manutenção.' },
    passos: [
      ['Monte a lista de alvos quentes', 'Na sua cidade, filtre pelo critério: 20+ avaliações, nota 4,5+, sem botão de site, serviço acima de R$ 300. Conferir cada ficha à mão leva 2–3 minutos; 20 fichas são cerca de 1 hora.'],
      ['Faça a prévia com a cara dele', 'Nome, foto real do negócio, serviço principal, preço ou “pedir orçamento” e botão de WhatsApp sempre à vista no celular. Prévia genérica com nome trocado não vende.'],
      ['Mande uma a uma, pedindo permissão', 'Mensagem curta com o nome dele e o link só depois do “pode mandar”. Quem recebe link frio apaga; quem pediu, abre.'],
      ['Feche página + manutenção', 'Preço na faixa, prazo e o que a manutenção cobre, tudo por escrito. Domínio no nome do cliente, sempre — site preso no seu nome vira refém e briga.'],
      ['Entregue rápido no celular e meça o clique', 'Confira a página num celular de verdade, com internet comum, e mostre quantos cliques no WhatsApp vieram dela. É a prova que renova a manutenção.'],
    ],
    mensagem: 'Oi, [nome]! Vi a [empresa] no Google, com [nota] e [número] avaliações, e notei que a ficha não tem botão de site. Montei uma prévia de página com o nome e o WhatsApp de vocês. Posso te mandar o link para olhar? Sem compromisso: se não gostar, apago.',
    erro: '<b>Erro comum:</b> abordar negócio sem caixa e mandar a mesma mensagem para todo mundo. Filtre pelo alvo quente, personalize a prévia e mande uma a uma.',
    check: ['Lista só com alvo quente conferido ficha a ficha.', 'Prévia com nome, foto e WhatsApp dele, rápida no celular.', 'Preço, manutenção e domínio do cliente combinados por escrito.'],
    materiais: [['https://www.google.com/maps', 'Google Maps — conferir ficha, nota e botão de site'], ['https://pages.cloudflare.com/', 'Cloudflare Pages — publicar a prévia de graça'], ['#/jornada/venda-sites-locais', 'Jornada Venda sites locais — a execução passo a passo'], ['#/projetos/garimpo', 'Projeto Garimpo — achar, montar prévia e cobrar no Pix']],
  },
  'google-maps-e-ias': {
    titulo1: 'Quem não aparece na resposta da IA perde o cliente sem saber.',
    cena: `<div class="g2-cena-fluxo">${balao('Onde tem um dentista bom aqui perto?')}${seta}${cartao(logo('google.svg', 'Google') + 'Perfil arrumado', 'categoria, fotos, horário, avaliações respondidas', ok('aparece no Maps'))}${seta}${cartao('Resposta da IA', 'nome, bairro e motivo para escolher', falta('quem não arruma, some'))}${seta}${preco('R$ 400–1.200', 'por mês o perfil, faixa do dado')}</div>`,
    intro: 'As pessoas começaram a perguntar para a IA “onde tem…”, e a resposta cita poucos negócios. O serviço é arrumar a base que alimenta Maps e IA: <b>perfil no Google completo, avaliações respondidas, site com informação clara de serviço e bairro</b>. É o presente do baú da Drive: a vitrine e a execução deste item abrem como bônus. Quem paga é quem depende de ser achado: dentista, restaurante, academia, escritório.',
    ganho: 'Perfil cuidado na faixa de <b>R$ 400–1.200/mês</b> no dado. A faixa de “GEO” de R$ 3–15 mil/mês que circula por aí é preço de agência grande para marca grande — <b>não venda isso para negócio local</b>; venda o perfil que traz ligação e rota.',
    custo: 'Começa a <b>R$ 0</b>: o perfil no Google é grátis e o ajuste é trabalho seu. Se o cliente não tem site, a página entra como serviço à parte, com preço próprio.',
    risco: 'Ninguém controla a resposta da IA: quem promete “primeiro lugar no ChatGPT” está vendendo hype. O que você controla e prova é perfil completo, avaliação respondida e informação consistente. Avaliação comprada ou falsa derruba o perfil — fora.',
    rotas: { celular: 'Perfil, fotos e respostas de avaliação pelo celular já resolvem a maior parte. Comece pelo que o cliente vê hoje.', pc_gratis: 'Auditoria completa do perfil e do site no computador, com lista do que falta antes de cobrar.', pc_investindo: 'Agente monitorando avaliações e sugerindo respostas, com seu ok antes de publicar.' },
    passos: [
      ['Audite como cliente, não como técnico', 'Busque o serviço + bairro no Maps e pergunte a uma IA. Anote: ele aparece? A foto, o horário e o telefone estão certos? É essa tela que você mostra na venda.'],
      ['Arrume o perfil inteiro', 'Categoria certa, serviços com descrição, fotos reais e recentes, horário (inclusive feriado), link de WhatsApp e área de atendimento. Perfil pela metade perde para o concorrente completo.'],
      ['Responda avaliação e peça avaliação de verdade', 'Responda todas, inclusive as ruins, com calma e solução. Peça avaliação a cliente real depois do serviço — nunca compre, nunca invente.'],
      ['Deixe o site dizível pela IA', 'Serviço, bairro, preço ou faixa e perguntas frequentes em texto claro na página. IA cita o que consegue ler; imagem bonita sem texto não vira resposta.'],
      ['Mostre o antes/depois todo mês', 'Buscas, ligações e pedidos de rota do próprio painel do Google, comparados ao mês anterior. Número do painel dele, não print seu.'],
    ],
    mensagem: 'Oi, [nome]! Busquei “[serviço] em [bairro]” no Google e perguntei a uma IA quem ela indica. A [empresa] não apareceu, e o perfil está sem [foto/serviço/horário]. Eu arrumo isso e cuido todo mês. Posso te mostrar a tela do que achei?',
    erro: '<b>Erro comum:</b> vender “SEO para IA” com promessa de posição. Venda o que você controla: perfil completo, avaliação respondida, informação clara — e prove pelo painel do Google do cliente.',
    check: ['Auditoria mostrada na tela: Maps + pergunta à IA.', 'Perfil completo e avaliações respondidas, sem avaliação falsa.', 'Relatório mensal com número do painel do cliente.'],
    materiais: [['https://www.google.com/business/', 'Google Perfil da Empresa — o perfil oficial'], ['https://support.google.com/business/', 'Ajuda oficial do Perfil da Empresa'], ['#/jornada/pagina-de-vendas', 'Jornada Página que vende — a página que a IA consegue ler']],
  },
  'criativos-carrosseis': {
    titulo1: 'A marca precisa postar quase todo dia e não tem designer.',
    cena: `<div class="g2-cena-fluxo"><span class="g2-slides"><span class="g2-slide">O erro que trava seu alcance</span><span class="g2-slide">Você faz isso toda semana</span><span class="g2-slide">Salva para não esquecer</span></span>${seta}${cartao('Na cara da marca', 'cor, fonte e voz dela, não template genérico', ok('pronto para postar'))}${seta}${preco('R$ 80–250', 'por carrossel, faixa do dado · pacote R$ 500–2.500/mês')}</div>`,
    intro: 'Você entrega posts e carrosséis feitos com IA <b>na cara da marca</b> — cor, fonte, voz e tema que o cliente dela salva. Quem paga: pequenas marcas, profissionais liberais, infoprodutores e lojas no Instagram. A vantagem não é “fazer arte com IA”, é <b>modelar a estrutura do que já salvou bem no nicho</b> e entregar no ritmo que a marca não consegue sozinha.',
    ganho: 'Carrossel na faixa de <b>R$ 80–250</b> e pacote de <b>R$ 500–2.500/mês</b> no dado. Pacote mensal é o jogo: um cliente de pacote vale mais que dez carrosséis avulsos caçados um a um.',
    custo: 'Começa a <b>R$ 0</b> com as ferramentas grátis; o custo real é seu tempo de revisão. Combine número de peças e revisões no pacote, senão o “só mais um ajuste” come a margem.',
    risco: 'Modelar estrutura não é copiar o post do concorrente: tema, exemplo e voz são da marca. Arte com cara de IA genérica desvaloriza o serviço — se parece template, o cliente sente e não renova.',
    rotas: { celular: 'Roteiro e legenda no celular, arte no gerador da Drive. Dá para entregar o primeiro pacote sem computador.', pc_gratis: 'Produção em lote no computador, com a identidade da marca salva para repetir sem refazer.', pc_investindo: 'Agente gerando variações e você só aprovando o que entra no calendário.' },
    passos: [
      ['Estude o que salva no nicho', 'Junte os carrosséis que o público da marca mais salvou e anote a estrutura: gancho, virada, fechamento. Você modela a estrutura, nunca copia o conteúdo.'],
      ['Trave a cara da marca', 'Cor, fonte, logo e tom de voz num arquivo só, aprovado pelo cliente uma vez. Sem isso, cada peça nasce com uma cara e o feed vira bagunça.'],
      ['Faça uma amostra com tema real', 'Um carrossel completo sobre a dor do cliente dela, pronto para postar. Amostra genérica de “dicas de marketing” não prova nada.'],
      ['Venda pacote, não peça avulsa', 'Quantidade de peças, revisões e prazo por escrito, na faixa do dado. Peça avulsa vira favor; pacote vira contrato.'],
      ['Entregue em lote e olhe o salvamento', 'Entregue a semana de uma vez e acompanhe salvamentos e compartilhamentos, não só curtida. É salvamento que mostra que o tema acertou.'],
    ],
    mensagem: 'Oi, [nome]! Vi que a [marca] posta [frequência] e montei um carrossel de amostra com a cara de vocês, sobre [tema que o público salva]. Posso te mandar para olhar? Se gostar, trabalho em pacote mensal com as peças da semana entregues de uma vez.',
    erro: '<b>Erro comum:</b> entregar arte bonita sobre tema que ninguém salva. Comece pela estrutura que já salvou no nicho e pela dor do cliente da marca; a arte vem depois.',
    check: ['Amostra com tema real e cara da marca aprovada.', 'Pacote com peças, revisões e prazo por escrito.', 'Salvamento acompanhado, não só curtida.'],
    materiais: [['#/jornada/carrosseis', 'Jornada Carrosséis — a execução passo a passo'], ['https://www.instagram.com/', 'Instagram — onde conferir o que salva no nicho']],
  },
  'video-curto-ugc': {
    titulo1: 'Vídeo que vende, sem estúdio e sem gravar o produto.',
    cena: `<div class="g2-cena-fluxo">${cartao('Produto da marca', 'foto e benefício em uma frase', '')}${seta}${cartao('Vídeo curto com IA', 'gancho nos primeiros segundos, vertical, legenda na cena', ok('pronto para anunciar'))}${seta}${preco('R$ 600–900', '4 Reels/mês, faixa do dado · UGC R$ 150 mediana pedida')}</div>`,
    intro: 'Você entrega vídeos curtos e anúncios feitos com IA para quem anuncia no Instagram e no TikTok: e-commerce, infoprodutores e marcas. A procura tem número: <b>vídeo com IA cresceu 329% na Upwork e anúncio UGC com IA, 265% no Fiverr (2025–2026)</b> — procura medida, não promessa de venda para o cliente. É o método da temporada Em alta, aqui como negócio permanente.',
    ganho: 'Pacote de <b>4 Reels por R$ 600–900/mês</b> e UGC a <b>R$ 150 por vídeo (mediana pedida)</b>, faixas do dado. Mediana pedida é o que pedem, não o que fecham: sua amostra com a marca dele é o que sustenta o preço.',
    custo: 'Gerador de vídeo cobra por geração e erra: retake entra na conta e no prazo, ditos antes. UGC com IA sai por cerca de <b>US$ 3–11 por clipe</b> contra US$ 150–400 de um humano — filtro barato de gancho, não substituto provado de conversão.',
    risco: 'Direito de uso de imagem, voz e música precisa estar claro na entrega. Claim de anúncio você revisa à mão. E vídeo bonito sem gancho não vende: os primeiros segundos decidem.',
    rotas: { celular: 'Roteiro, gancho e legenda no celular; geração no app. Dá para fazer a amostra e vender o pacote.', pc_gratis: 'Edição e legenda no computador com ferramenta grátis, gerador só onde precisa.', pc_investindo: 'Geração em volume com custo por clipe e retake combinados no pacote.' },
    passos: [
      ['Faça a amostra com a marca dele', 'Um vídeo curto com o produto, a cor e o benefício dele, gancho nos primeiros segundos. Amostra genérica não fecha pacote.'],
      ['Aborde um a um quem já anuncia', 'Marca que já roda anúncio entende o valor de criativo novo. Mensagem curta, amostra pronta, sem disparo em massa.'],
      ['Feche pacote com regra clara', 'Quantidade, prazo, revisões, direito de uso e o que acontece se a geração errar — por escrito, na faixa do dado.'],
      ['Entregue vertical, pronto para postar', 'Arquivo que abre no celular do cliente, legenda legível sem som e capa pensada. Entrega que pede retrabalho não renova.'],
      ['Meça e proponha o próximo lote', 'Retenção e clique do anúncio dele dizem qual gancho repetir. Você vende o próximo pacote com número, não com opinião.'],
    ],
    mensagem: 'Oi, [nome]! Fiz um vídeo curto de amostra com o [produto] de vocês, no formato de anúncio, sem precisar gravar nada. Posso te mandar para olhar? Se fizer sentido, trabalho em pacote mensal de vídeos prontos para postar e anunciar.',
    erro: '<b>Erro comum:</b> vender “vídeo viral com IA”. Venda criativo testável em pacote, com gancho, direito de uso claro e medição — viral ninguém controla.',
    check: ['Amostra com a marca dele enviada e vista.', 'Pacote, revisões e direito de uso combinados antes.', 'Entrega vertical pronta para postar, sem retrabalho.'],
    materiais: [['#/em-alta', 'Em alta — o método da temporada, com a vitrine do padrão'], ['#/temporada/metodo', 'Método Venda vídeos animados com IA, em 2 páginas'], ['#/jornada/video-e-motion', 'Jornada Vídeo e motion — a execução passo a passo']],
  },
  'automacao-empresas': {
    titulo1: 'A tarefa que mais toma tempo da empresa, cuidada pela IA.',
    cena: `<div class="g4-funil"><span>Diagnóstico: onde o tempo vaza</span><span>Automação da tarefa mais cara</span><span>Mensalidade cuidando dela</span></div><div class="g2-cena-fluxo">${preco('R$ 3–10 mil', 'diagnóstico, faixa do dado')}${preco('R$ 8–25 mil', 'implantação, faixa do dado')}${preco('R$ 800–2.500', 'por mês, faixa do dado')}</div>`,
    intro: 'Você acha a tarefa repetitiva que mais toma tempo — atendimento, financeiro, cadastro, relatório — e faz a IA cuidar dela, com humano aprovando o que importa. Quem paga: pequena e média empresa com processo manual caro. A procura tem fonte: <b>integração de IA cresceu 178% na Upwork e automação com n8n, 125% no Fiverr</b>, e o Sebrae já tem ficha de consultoria com agente de IA. Procura, não cheque assinado.',
    ganho: 'Faixas do dado: diagnóstico <b>R$ 3–10 mil</b>, implantação <b>R$ 8–25 mil</b> e <b>R$ 800–2.500/mês</b> cuidando. São faixas de quem já vende isso; seu primeiro cliente fecha pelo diagnóstico pequeno e provado, não pelo maior número da tabela.',
    custo: 'Ferramenta, servidor e token entram na conta do cliente, estimados antes. Automação que roda sozinha sem monitoramento quebra em silêncio: a mensalidade paga exatamente esse cuidado.',
    risco: 'Automatizar processo bagunçado só acelera a bagunça. Dado da empresa é dado sensível: acesso mínimo, registro do que a IA fez e humano no comando do que sai para fora. Sem isso, o primeiro erro encerra o contrato.',
    rotas: { celular: 'Diagnóstico e proposta no celular; a implantação pede computador. Venda a conversa, não prometa a entrega sem máquina.', pc_gratis: 'Primeira automação pequena e visível no computador, para provar valor antes do projeto grande.', pc_investindo: 'Agente operando a tarefa com registro, alerta de erro e revisão sua.' },
    passos: [
      ['Diagnostique com número do cliente', 'Pergunte quanto tempo a tarefa toma por semana e de quem. Tempo × custo da pessoa é a conta que justifica seu preço — sem essa conta, você vende “IA” genérica.'],
      ['Escolha uma tarefa só, a mais cara', 'Comece pela que mais vaza tempo e tem regra clara. Projeto que tenta automatizar a empresa inteira de uma vez não entrega nada.'],
      ['Mostre funcionando em escala pequena', 'Rode a automação num recorte real, com o cliente vendo o antes e o depois. Prova pequena e verdadeira fecha o projeto grande.'],
      ['Feche implantação + mensalidade de cuidado', 'Escopo, acesso a dado, o que a IA pode e não pode fazer sozinha, e a mensalidade de monitoramento — por escrito.'],
      ['Monitore e reporte o tempo economizado', 'Todo mês: quantas tarefas rodaram, quanto tempo voltou para a equipe, o que quebrou e foi corrigido. É esse relatório que sustenta a mensalidade.'],
    ],
    mensagem: 'Oi, [nome]! Trabalho automatizando a tarefa repetitiva que mais toma tempo da empresa — atendimento, cadastro, relatório. Antes de propor qualquer coisa, faço um diagnóstico curto: quanto tempo essa tarefa toma hoje e quanto isso custa. Posso te mostrar como fica numa empresa parecida com a sua?',
    erro: '<b>Erro comum:</b> vender “transformação com IA” sem tarefa, sem número e sem dono. Venda uma tarefa, com tempo medido antes e depois.',
    check: ['Tarefa escolhida com tempo e custo medidos no cliente.', 'Recorte funcionando mostrado antes do projeto grande.', 'Acesso a dado, limites da IA e monitoramento por escrito.'],
    materiais: [['https://n8n.io/', 'n8n — automação de fluxos citada na procura do dado'], ['#/jornada/atendimento-whatsapp', 'Jornada Atendimento no WhatsApp — a automação que mais vende'], ['#/projetos/central', 'Projeto Central — equipe de IA com aprovação humana']],
  },

  'freelancer-claude-code': {
    titulo1: 'Sistema sob encomenda, entregue por quem sabe pedir para o agente.',
    cena: `<div class="g2-cena-fluxo">${cartao(logo('claude-icon-rounded.svg', 'Claude') + 'Claude Code', 'agente trabalhando na pasta do projeto', '')}${seta}${cartao('Sistema funcionando', 'testado na frente do cliente, não em slide', ok('entrega provada'))}${seta}${preco('R$ 100–200', 'a hora, faixa do dado · sistema R$ 4–10 mil')}</div>`,
    intro: 'Empresas e agências precisam de software, integração e fluxo funcionando — e a busca por especialistas em Claude Code cresceu <b>938% no Fiverr no primeiro semestre de 2026</b>, segundo o dado. O que você vende não é “sei usar IA”: é <b>sistema entregue e testado</b>, com escopo fechado. Quem paga é quem tem problema concreto e prazo.',
    ganho: 'Faixas do dado: automação <b>R$ 500–1.500</b>, sistema <b>R$ 4–10 mil</b>, hora de <b>R$ 100–200</b>. Comece pela automação pequena e provada; sistema grande sem histórico seu é onde freelancer quebra.',
    custo: 'Plano da ferramenta e tempo de revisão são seus e entram no preço. Escopo aberto é custo infinito: cada “só mais uma coisinha” fora do combinado vira orçamento novo.',
    risco: 'Agente escreve código rápido e também erra rápido: teste na frente do cliente e backup antes de mexer no que funciona são inegociáveis. Dado e chave do cliente nunca vão para o seu bolso nem para repositório público.',
    rotas: { celular: 'No celular você vende, levanta requisito e mostra protótipo de tela. A construção pede computador — não feche prazo sem ele.', pc_gratis: 'Antigravity ou OpenCode a R$ 0 para construir e provar; troque de rota quando o grátis ficar pequeno.', pc_investindo: 'Claude Code com plano pago, para tarefa maior e mais longa, com custo dito no orçamento.' },
    passos: [
      ['Levante o problema em uma frase', '“Hoje vocês fazem X à mão e isso toma Y horas.” Se o cliente não consegue dizer o problema assim, o projeto ainda não existe — volte uma casa.'],
      ['Feche escopo pequeno e testável', 'Uma entrega que dá para mostrar funcionando, com o que está fora escrito também. Escopo fechado protege você e o cliente.'],
      ['Construa mostrando, não escondendo', 'Mostre o avanço em tela real a cada etapa curta. Cliente que vê andando não pede para refazer tudo no fim.'],
      ['Teste na frente dele', 'Rode o fluxo inteiro com dado de exemplo do cliente, inclusive o caso que dá errado. “Pronto” sem teste é onde a confiança morre.'],
      ['Entregue com manual curto e suporte combinado', 'Como usar, como voltar atrás se algo quebrar e quanto tempo de suporte está incluído. Depois disso, manutenção é mensalidade.'],
    ],
    mensagem: 'Oi, [nome]! Construo sistemas e automações sob encomenda com agente de IA: você me diz a tarefa que hoje é manual e eu entrego funcionando e testado na sua frente. Posso te mostrar um exemplo parecido com o que vocês precisam e passar o orçamento com escopo fechado?',
    erro: '<b>Erro comum:</b> aceitar “faz um sistema completo” sem escopo. Feche a menor entrega testável primeiro; o resto vira fase dois orçada.',
    check: ['Problema em uma frase e escopo fechado por escrito.', 'Teste completo na frente do cliente, incluindo o erro.', 'Manual curto, backup e suporte combinados.'],
    materiais: [['https://www.anthropic.com/claude-code', 'Claude Code — página oficial'], ['#/jornada/crie-seu-app', 'Jornada Crie seu app — a execução passo a passo'], ['#/projetos/cara-propria', 'Projeto Cara Própria — entrega sem cara de template']],
  },
  'prospeccao-servico': {
    titulo1: 'A empresa paga pela reunião marcada, não pela lista.',
    cena: `<div class="g4-funil"><span>Empresas com ticket alto</span><span>Conversa qualificada, um a um</span><span>Reunião na agenda do vendedor</span></div><div class="g2-cena-fluxo">${preco('R$ 300–1.200', 'por reunião, faixa do dado')}${preco('R$ 1.000–8.000', 'por mês, faixa do dado')}</div>`,
    intro: 'Você marca reuniões de venda para empresa B2B de ticket alto — agência, software, serviço para empresa — e cobra pela reunião ou por mês. Achar e qualificar contato virou tarefa que um agente faz em minutos; o que continua humano é <b>a conversa certa, um a um, sem virar spam</b>. Quem paga é quem vende caro: uma reunião boa vale muito mais que seu preço.',
    ganho: 'Faixas do dado: <b>R$ 300–1.200 por reunião</b> ou <b>R$ 1.000–8.000/mês</b>. A conta que o cliente faz: se o ticket dele é alto e uma venda paga meses do seu serviço, o preço se sustenta. Para ticket baixo, esse modelo não fecha — e dizer isso é parte da venda.',
    custo: 'Ferramenta de pesquisa e seu tempo de conversa entram na conta. Lista comprada e disparo em massa custam barato e valem menos: derrubam número, domínio e reputação do cliente.',
    risco: 'Spam queima a marca do cliente e a sua. Regra da casa: mensagem personalizada, parada no primeiro “não”, e reunião só conta se a pessoa aparecer e tiver perfil. Reunião marcada com quem não decide é número inflado que encerra contrato.',
    rotas: { celular: 'Pesquisa e conversa pelo celular já funcionam para começar com um cliente. Organize a lista e os follow-ups numa planilha simples.', pc_gratis: 'Agente pesquisando e rascunhando no computador, você aprovando cada mensagem antes de sair.', pc_investindo: 'Skill de prospecção operando a rotina diária, com você só aprovando e entrando na conversa quente.' },
    passos: [
      ['Escolha cliente de ticket alto', 'Se uma venda dele não paga seu mês com folga, não é cliente para esse modelo. Qualifique o seu cliente antes de prospectar o dele.'],
      ['Defina quem é reunião boa', 'Cargo, tamanho de empresa e problema que a pessoa precisa ter. Isso escrito evita briga sobre o que conta como reunião.'],
      ['Pesquise antes de escrever', 'Cada mensagem cita algo real da empresa abordada. Mensagem que serve para qualquer um não serve para ninguém.'],
      ['Converse um a um e pare no não', 'Primeira mensagem curta, sem empurrar venda; follow-up educado; primeiro “não” encerra. É isso que separa prospecção de spam.'],
      ['Entregue a reunião com contexto', 'Quem é, por que aceitou e qual dor citou. Vendedor que entra sabendo fecha mais — e é isso que renova seu contrato.'],
    ],
    mensagem: 'Oi, [nome]! Marco reuniões de venda para empresas que vendem [serviço de ticket alto]: pesquiso, converso um a um e entrego a reunião na agenda com o contexto da conversa. Cobro por reunião qualificada ou por mês, como preferir. Posso te mostrar como eu abordaria o seu cliente ideal?',
    erro: '<b>Erro comum:</b> vender volume de disparo. Venda reunião qualificada com contexto; volume sem perfil é o que o cliente já tentou e odiou.',
    check: ['Cliente de ticket alto e definição de reunião boa por escrito.', 'Mensagem personalizada, parada no primeiro não.', 'Reunião entregue com contexto para o vendedor.'],
    materiais: [['#/projetos/skill-prospeccao', 'Projeto Skill de prospecção — o agente que prospecta sem spam'], ['#/jornada/pagina-de-vendas', 'Jornada Página que vende — para onde a reunião aponta']],
  },
  'sistema-clinica': {
    titulo1: 'Agenda com Pix, lembrete no WhatsApp e TV que chama o paciente.',
    cena: `<div class="g2-cena-fluxo">${cartao('Paciente marca', 'pelo site, sinal no Pix', logo('pix.svg', 'Pix'))}${seta}${balao('Lembrete: sua consulta é amanhã às 9h. Confirma?')}${seta}<span class="g4-tv"><small>Recepção</small><b>Maria S. · sala 2</b><small>chamada na TV, sem gritar nome</small></span>${seta}${preco('R$ 99–697', 'por mês os concorrentes, faixa do dado')}</div>`,
    intro: 'Clínica pequena ainda agenda no papel e chama o paciente pelo nome em voz alta. O serviço junta <b>agenda com sinal no Pix, lembrete no WhatsApp e TV de recepção</b> — sistema e TV vendem juntos. Quem paga: estética, odonto, psicologia, fisioterapia. Sinal no Pix e lembrete atacam a falta, que é dinheiro perdido na agenda.',
    ganho: 'Concorrentes cobram <b>R$ 99–697/mês</b> e a TV fica em <b>R$ 19,90–24,90 por tela</b>, faixas do dado. Você não precisa ser o mais barato: precisa instalar, treinar a recepção e estar perto quando travar.',
    custo: 'Servidor, WhatsApp oficial e suporte entram na mensalidade, estimados antes. Prontuário e dado de saúde pedem cuidado redobrado: acesso por pessoa e backup testado.',
    risco: 'Dado de paciente é sensível por lei e por confiança: nada de planilha solta nem senha compartilhada. E sistema que a recepção não usa não vale nada — treinamento dela é parte da entrega, não favor.',
    rotas: { celular: 'Você vende e demonstra pelo celular; instalação e configuração pedem computador. Não prometa virada de sistema sem máquina.', pc_gratis: 'Projeto Pulse rodando no computador para demonstrar com a clínica de exemplo antes de cobrar.', pc_investindo: 'Sistema no servidor, WhatsApp oficial e TV instalada, com mensalidade de cuidado.' },
    passos: [
      ['Mostre a clínica de exemplo', 'Agenda, Pix, lembrete e TV funcionando com dado fictício. Dono de clínica compra o que vê a recepção usando, não lista de função.'],
      ['Comece pela falta, não pelo sistema inteiro', 'Sinal no Pix + lembrete no WhatsApp já mudam a agenda na primeira semana. O resto entra depois que a equipe confia.'],
      ['Treine a recepção na tela dela', 'Quem usa todo dia decide se o sistema vive. Treino curto, no balcão, com os casos reais dela.'],
      ['Instale a TV e teste com a sala cheia', 'Chamada por voz e tela legível de longe, funcionando mesmo se a internet cair. Teste no horário de pico, não na sala vazia.'],
      ['Reporte falta e retorno todo mês', 'Faltas evitadas e retornos recuperados pelo lembrete, com número da própria agenda. É isso que renova a mensalidade.'],
    ],
    mensagem: 'Oi, [nome]! Instalo um sistema para clínicas com agenda, sinal no Pix para reduzir falta, lembrete no WhatsApp e TV na recepção que chama o paciente sem gritar nome. Posso te mostrar funcionando numa clínica de exemplo, em poucos minutos?',
    erro: '<b>Erro comum:</b> vender sistema completo e largar a recepção sozinha. Comece pela falta, treine quem usa e só então expanda.',
    check: ['Demonstração com clínica de exemplo vista pelo dono.', 'Recepção treinada na tela dela, com caso real.', 'Dado de paciente com acesso por pessoa e backup testado.'],
    materiais: [['#/projetos/pulse', 'Projeto Pulse — sistema completo para clínica'], ['#/projetos/painel', 'Projeto Painel — a TV da recepção'], ['#/jornada/atendimento-whatsapp', 'Jornada Atendimento no WhatsApp — lembrete e confirmação']],
  },
  'grupo-de-ofertas': {
    titulo1: 'O robô posta a oferta com seu link. Você ganha por venda.',
    cena: `<div class="g2-cena-fluxo">${cartao('Oferta garimpada', 'preço bom de verdade, não desconto inventado', '')}${seta}${cartao('Seu link de afiliado', 'tag trocada automaticamente', ok('comissão sua'))}${seta}${balao('[produto] por R$ [preço] — link nos comentários')}${seta}${preco('7–13%', 'comissão Amazon, faixa do dado · Mercado Livre até 16%')}</div>`,
    intro: 'Um robô garimpa promoção, põe seu link de afiliado e posta no grupo; Amazon, Mercado Livre e Shopee pagam comissão sobre a venda feita pelo seu link. O trabalho que sobra para você é o que importa: <b>escolher o nicho e trazer gente</b>. Quem ganha sem grupo é quem posta para ninguém.',
    ganho: 'Comissão na faixa do dado: <b>Amazon 7–13%</b>, <b>Mercado Livre até 16%</b>; na Shopee, mínimo de R$ 10 e prazo de até 60 dias para cair, como conferido no grupo 2. Conta honesta: comissão é porcentagem de venda que aconteceu — sem grupo ativo, é zero, e ninguém pode prometer o contrário.',
    custo: 'Começa a <b>R$ 0</b> como afiliado. Anúncio para trazer gente só depois da primeira comissão, com teto pequeno — gastar antes de provar que o grupo compra é queimar dinheiro.',
    risco: 'Envio em massa sem opt-in derruba número e viola regra das plataformas: grupo é de quem entrou querendo oferta, com limite e horário respeitados. Preço “de/por” inventado destrói confiança e pode dar problema com a loja.',
    rotas: { celular: 'Grupo manual no celular para provar o nicho: você garimpa, posta e vê se compra. Robô depois da prova.', pc_gratis: 'Projeto Pega Oferta no computador garimpando e trocando a tag, com teste sem enviar primeiro.', pc_investindo: 'Robô rodando com limite, horário e relatório de qual grupo trouxe cada comissão.' },
    passos: [
      ['Escolha um nicho com compra repetida', 'Beleza, casa, pet, bebê: nicho onde a pessoa compra toda semana sustenta grupo. Nicho de compra única morre em um mês.'],
      ['Prove manual antes de automatizar', 'Poste você mesmo por alguns dias e veja clique e venda. Se manual não vende, robô só posta mais rápido para ninguém.'],
      ['Monte o grupo com opt-in claro', 'Quem entra sabe que recebe oferta, com frequência combinada. Grupo que vira spam perde gente e número.'],
      ['Automatize com limite e horário', 'Robô garimpa, troca a tag e posta respeitando limite e horário de silêncio. Teste sem enviar antes de ligar para valer.'],
      ['Olhe de onde veio cada comissão', 'Grupo que não traz comissão sai ou muda de nicho. Anúncio só com teto, depois da primeira comissão provada.'],
    ],
    mensagem: 'Oi! Criei um grupo de ofertas de [nicho]: só promoção boa de verdade, poucas por dia, sem spam. Se quiser entrar, te mando o link. E se não for para você, sem problema nenhum.',
    erro: '<b>Erro comum:</b> automatizar antes de provar o nicho e encher o grupo de oferta fraca. Pouca oferta boa, com opt-in, vale mais que robô postando o dia inteiro.',
    check: ['Nicho provado manual, com clique e venda reais.', 'Grupo com opt-in, limite e horário respeitados.', 'Comissão rastreada por grupo antes de gastar com anúncio.'],
    materiais: [['#/jornada/grupo-de-ofertas', 'Jornada Grupo de ofertas — a execução passo a passo'], ['#/projetos/pega-oferta', 'Projeto Pega Oferta — o robô do grupo']],
  },
  'agente-de-voz': {
    titulo1: 'Ligação não atendida é cliente que ligou para o concorrente.',
    cena: `<div class="g2-cena-fluxo">${cartao('Telefone tocando', 'recepção ocupada, horário de almoço, depois das 18h', falta('ninguém atende'))}${seta}${cartao('IA atende e conversa', 'entende o pedido e marca na agenda', ok('reunião marcada'))}${seta}${cartao('Você recebe o resumo', 'quem ligou, o que quer, quando ficou', '')}</div>`,
    intro: 'Clínica, imobiliária e escritório perdem dinheiro em ligação não atendida. O atendente de voz atende, conversa e marca a reunião na agenda, com resumo para a equipe. A busca por agentes de voz cresceu <b>49% no Fiverr no primeiro semestre de 2026</b>, segundo o dado — procura medida. <b>Não há faixa em reais com fonte confiável</b>, e aqui isso é dito na cara em vez de inventar preço.',
    ganho: 'Sem faixa confiável, o preço nasce do piloto: quanto vale uma reunião ou uma consulta marcada para aquele negócio, vezes as ligações que hoje se perdem. Você cobra pelo valor da ligação recuperada, provado no piloto — não por tabela copiada da internet.',
    custo: 'Telefonia e minuto de conversa custam e variam por provedor: estime com o volume real de ligações do cliente e deixe teto combinado. Piloto curto e medido antes de contrato longo.',
    risco: 'Voz de IA precisa se apresentar como assistente virtual — fingir que é gente quebra confiança e pode dar problema legal. Ligação gravada e dado pessoal pedem aviso e cuidado. E sotaque ou erro em nome próprio derruba a experiência: teste com ligação real.',
    rotas: { celular: 'Você vende e demonstra ligando para o número de teste na frente do cliente. Configuração pede computador.', pc_gratis: 'Piloto pequeno com número de teste, medindo quantas ligações viraram agendamento.', pc_investindo: 'Número oficial do negócio, agenda integrada e resumo automático para a equipe.' },
    passos: [
      ['Meça a ligação perdida', 'Pergunte quantas ligações caem sem atendimento por semana e quanto vale um cliente novo. Sem esse número, não há preço — há chute.'],
      ['Demonstre ligando, não falando sobre', 'Ligue para o atendente na frente do dono e marque um horário de verdade. Ele precisa ouvir a conversa que o cliente dele vai ouvir.'],
      ['Feche piloto curto e medido', 'Poucas semanas, teto de custo combinado e relatório de ligações atendidas e agendamentos feitos. Piloto provado vira contrato.'],
      ['Deixe a IA se apresentar', '“Sou a assistente virtual da [empresa]” logo no começo, com caminho fácil para falar com uma pessoa. Confiança vale mais que a ilusão de ser humano.'],
      ['Reporte e ajuste toda semana', 'Ligações, agendamentos e onde a conversa travou. Ajuste de roteiro com caso real é o serviço que sustenta a mensalidade.'],
    ],
    mensagem: 'Oi, [nome]! Quantas ligações a [empresa] perde por semana quando a recepção está ocupada ou fechada? Instalo um atendente de voz com IA que atende, marca na agenda e te manda o resumo. Posso te mostrar ligando para um número de teste agora?',
    erro: '<b>Erro comum:</b> inventar preço de tabela sem fonte e prometer que a IA “parece gente”. Preço nasce do piloto medido e a IA se apresenta como assistente virtual.',
    check: ['Ligação perdida medida com número do cliente.', 'Demonstração ao vivo, ligando na frente do dono.', 'Piloto com teto de custo e relatório semanal.'],
    materiais: [['#/jornada/atendimento-whatsapp', 'Jornada Atendimento no WhatsApp — o par do atendente de voz'], ['#/negocios/atendente-whatsapp', 'Negócio Atendente de WhatsApp — para vender junto']],
  },
  'produto-digital': {
    titulo1: 'Empacote o que você já usa e venda pronto, sem hora marcada.',
    cena: `<div class="g2-cena-fluxo">${cartao('O que você já usa', 'template, prompt ou fluxo que resolve seu problema', '')}${seta}${cartao('Produto empacotado', 'instrução clara, exemplo real, suporte combinado', ok('pronto para vender'))}${seta}${preco('R$ 27', 'pack de prompts, exemplo do dado')}${preco('R$ 999', 'código white label, exemplo do dado')}</div>`,
    intro: 'Profissional, criador e agência preferem comprar pronto e adaptar a passar semanas montando. Você empacota algo que já usa — template, prompt, fluxo — e vende sem trocar hora por dinheiro. Os exemplos do dado mostram os dois extremos: <b>pack de prompts a R$ 27</b> e <b>código white label a R$ 999</b>. Exemplo é exemplo, não promessa de venda.',
    ganho: 'Produto pronto vende enquanto você dorme, mas só depois de existir audiência ou canal: sem gente vendo, pack de R$ 27 vende zero. O ganho realista do começo é validar com poucas vendas de quem já te acompanha e melhorar o produto com quem comprou.',
    custo: 'Começa a <b>R$ 0</b> com página e checkout de plataforma que cobra por venda. Custo escondido é suporte: combine o que está incluído, senão produto de R$ 27 vira consultoria infinita.',
    risco: 'Vender prompt que qualquer um acha de graça queima seu nome. O que vende é o recorte provado: problema específico, exemplo real, instrução que funciona na primeira tentativa. E direito de uso claro: pode revender? pode usar em cliente?',
    rotas: { celular: 'Valide a ideia com quem te acompanha e venda a primeira versão simples pelo celular. Produto nasce da conversa, não do perfeccionismo.', pc_gratis: 'Monte o pacote no computador com exemplo, instrução e página de venda rápida.', pc_investindo: 'Versão white label para agência revender com a marca dela, preço de outro patamar.' },
    passos: [
      ['Escolha o que você já usa de verdade', 'Template ou prompt que resolveu problema seu, com resultado que você mostra. Produto inventado para vender não sobrevive ao primeiro comprador.'],
      ['Empacote para funcionar na primeira tentativa', 'Instrução curta, exemplo preenchido e o erro comum avisado. Comprador que trava no primeiro uso pede reembolso e conta para os outros.'],
      ['Defina direito de uso e suporte', 'Uso próprio, uso em cliente ou revenda: cada um tem preço. Suporte com limite escrito, desde a página de venda.'],
      ['Venda primeiro para quem já te conhece', 'Audiência pequena e quente valida preço e promessa. Anúncio para desconhecido só depois de venda provada.'],
      ['Melhore com quem comprou', 'Pergunte onde travou e atualize o pacote. Produto digital bom é versão dois do que vendeu, não lançamento perfeito.'],
    ],
    mensagem: 'Oi! Empacotei o [template/prompt] que uso para [resultado concreto], com instrução e exemplo preenchido para funcionar na primeira tentativa. Estou abrindo para poucas pessoas primeiro, para ajustar com quem usar. Quer que eu te mande os detalhes?',
    erro: '<b>Erro comum:</b> montar produto enorme para audiência que não existe. Valide pequeno, com quem já te conhece, e cresça com a versão dois.',
    check: ['Produto nascido de uso real seu, com exemplo mostrado.', 'Direito de uso e limite de suporte escritos na página.', 'Primeiras vendas para audiência quente antes de anúncio.'],
    materiais: [['#/jornada/crie-seu-app', 'Jornada Crie seu app — para virar produto maior'], ['#/negocios/freelancer-claude-code', 'Negócio Freelancer com Claude Code — o white label nasce aqui']],
  },
};


// ---------- Projetos prontos (14) ----------
export const PROJETOS4 = {
  zapflow: {
    titulo1: 'Atendimento, venda e contrato no mesmo lugar, sem mensalidade.',
    cena: `<div class="g2-cena-fluxo">${balao('Quero um orçamento para minha empresa')}${seta}${cartao(logo('whatsapp.svg', 'WhatsApp') + 'IA atende', 'conversa vira card no funil', '')}${seta}${cartao('Proposta aceita', 'vira contrato e processo com prazos', ok('cada funcionário vê só os clientes dele'))}</div>`,
    intro: 'O cliente fala no WhatsApp e a IA responde; a conversa vira card no funil, a proposta aceita vira contrato e o contrato vira processo com prazos. Várias empresas ou unidades cabem num painel só, <b>sem mensalidade</b> — é o que você vende como central de atendimento e operação para negócios. Projeto aberto do Matheus Mongarde, licença MIT, crédito na tela.',
    ganho: 'Você economiza a mensalidade de ferramenta de atendimento e vende a instalação para negócio que vive de WhatsApp. O preço do seu serviço segue a faixa do negócio Atendente de WhatsApp: implantação e cuidado mensal combinados com a conta aberta.',
    custo: 'O projeto é aberto (MIT); custo real é servidor, WhatsApp oficial e token da IA, estimados antes de ligar. “Sem mensalidade” é do software, não da operação — dizer isso evita briga.',
    risco: 'Produção é API oficial do WhatsApp; QR só em número de teste. Cada funcionário vê só os clientes dele por desenho — confira essa trava com usuário real antes de entregar.',
    rotas: { celular: 'No celular você demonstra e vende; instalar e configurar pede computador. Não feche prazo sem máquina.', pc_gratis: 'Instale e teste em número secundário, aprendendo o fluxo sem risco para número de cliente.', pc_investindo: 'API oficial, empresa configurada e equipe treinada, com mensalidade de cuidado sua.' },
    passos: [
      ['Baixe o projeto', 'No Pro, cole o prompt de instalação no seu agente (Claude Code, Codex ou Cursor) e ele faz o resto; os passos aqui servem para conferir.'],
      ['Instale e ligue', 'Suba o sistema e abra o painel. Deu certo quando você entra com seu usuário e vê o funil vazio, pronto para configurar.'],
      ['Configure a empresa', 'Nome, serviços, preços e as respostas que a IA pode dar sozinha. O que ela não sabe, ela chama uma pessoa.'],
      ['Conecte o WhatsApp de teste', 'Número secundário primeiro, conversa de teste ponta a ponta: pergunta, resposta, card no funil. Só depois o número oficial.'],
      ['Teste a trava de funcionário', 'Entre como funcionário e confira que ele vê só os clientes e tarefas dele. Essa trava é argumento de venda — prove antes de prometer.'],
    ],
    mensagem: 'Instale o ZapFlow nesta pasta seguindo o repositório oficial, sem apagar nada que já exista. No fim, me mostre: como abrir o painel, como criar a primeira empresa e como conectar um WhatsApp de teste. Pare antes de qualquer custo e me diga o que precisaria pagar.',
    erro: '<b>Erro comum:</b> conectar direto o número principal do negócio. Teste em número secundário, prove o fluxo inteiro e só então migre para a API oficial.',
    check: ['Painel aberto e empresa configurada com preços reais.', 'Conversa de teste virou card no funil.', 'Funcionário vê só os clientes dele, conferido com login real.'],
    materiais: [['https://github.com/matheusmongarde/zapflow', 'Repositório oficial do ZapFlow (MIT)'], ['#/negocios/atendente-whatsapp', 'Negócio Atendente de WhatsApp — preço e primeiro cliente']],
  },
  garimpo: {
    titulo1: 'Do negócio sem site ao Pix, num lugar só. Presente do baú.',
    cena: `<div class="g2-cena-fluxo">${cartao(logo('googlemaps.svg', 'Google Maps') + 'Sem site', '★ 4,8 · 212 avaliações', falta('sem botão de site'))}${seta}${cartao('Prévia pronta', 'com o nome dele, link rastreado', ok('quem abriu, você vê'))}${seta}${cartao(logo('pix.svg', 'Pix') + 'Cobrança', 'link ou Pix, sem sair da tela', '')}</div>`,
    intro: 'O Garimpo busca negócios no Google Maps — por exemplo, os que não têm site —, gera uma prévia para cada um, conversa no WhatsApp, mostra quem abriu a prévia e cobra por link ou Pix. É o presente do baú: abre como bônus. Projeto aberto do Matheus Mongarde, licença MIT.',
    ganho: 'Prospecção do primeiro contato ao pagamento num lugar só, para quem vende site ou serviço local na faixa de <b>R$ 500–3.000</b> a página. Quem abriu a prévia é o alvo quente de verdade: você aborda quem já demonstrou interesse.',
    custo: 'Começa a <b>R$ 0</b> no seu computador. Busca em volume pode pedir captcha e esbarra nos termos do Google: ritmo humano, lista curta e qualificada.',
    risco: 'Abordagem em massa derruba número e queima a cidade. O Garimpo organiza; quem manda é você, uma mensagem por vez, para alvo que faz sentido.',
    rotas: { celular: 'No celular você confere alvo e manda a mensagem; a busca e as prévias em lote pedem computador.', pc_gratis: 'Rota completa a R$ 0 no computador: buscar, montar prévia e abordar um a um.', pc_investindo: 'Domínio do cliente e agente ajustando a página depois do sim.' },
    passos: [
      ['Baixe e instale', 'No Pro, cole o prompt de instalação no seu agente e confira cada passo. Deu certo quando o painel abre no seu computador.'],
      ['Configure sua oferta', 'Cidade, nicho e o critério do alvo quente: 20+ avaliações, nota 4,5+, sem site, serviço acima de R$ 300.'],
      ['Ligue tudo e crie a conta', 'Conecte o que o assistente pedir, sem pular a parte de custo: o que é grátis e o que cobraria, dito antes.'],
      ['Monte as primeiras prévias', 'Prévia com nome e foto reais de cada negócio. Genérica com nome trocado não vende e você sabe disso olhando.'],
      ['Aborde quem abriu, um a um', 'Mensagem curta pedindo permissão para mandar o link. Fechou, cobra por link ou Pix na mesma tela.'],
    ],
    mensagem: 'Oi, [nome]! Vi a [empresa] no Google, com [nota] e [número] avaliações, e notei que a ficha não tem botão de site. Montei uma prévia de página com o nome e o WhatsApp de vocês. Posso te mandar o link para olhar?',
    erro: '<b>Erro comum:</b> gerar cem prévias e disparar para todo mundo. Lista curta de alvo quente, prévia caprichada e mensagem uma a uma fecham mais e não derrubam número.',
    check: ['Alvo quente conferido pelo critério, ficha a ficha.', 'Prévia com nome e foto reais, abertura rastreada.', 'Abordagem uma a uma e cobrança pronta no Pix.'],
    materiais: [['https://github.com/matheusmongarde/garimpo', 'Repositório oficial do Garimpo (MIT)'], ['#/negocios/site-negocio-local', 'Negócio Site para negócio local — preço e primeiro cliente'], ['#/jornada/venda-sites-locais', 'Jornada Venda sites locais']],
  },
  shapeiro: {
    titulo1: 'Academia sem planilha, aluno vendo o próprio progresso.',
    cena: `<div class="g4-grade"><span class="g4-celula"><b>Treino no celular</b><small>o aluno abre e executa</small></span><span class="g4-celula destaque"><b>Avaliação física</b><small>manequim 3D, 324 exercícios</small></span><span class="g4-celula"><b>Check-in</b><small>quem entrou, quando</small></span><span class="g4-celula escura"><b>Mensalidade</b><small>plano e vencimento no WhatsApp</small></span></div>`,
    intro: 'Sistema completo para academia, box e estúdio: treino no celular do aluno, avaliação física com manequim 3D e <b>324 exercícios</b>, check-in, planos e mensalidades com WhatsApp. Você vende para academia que hoje controla tudo em planilha e caderno. Projeto aberto do Matheus Mongarde, licença MIT.',
    ganho: 'O dono ganha controle de mensalidade e aluno que enxerga progresso — aluno que vê progresso renova. Você vende instalação e cuidado mensal, com preço seu combinado pelo tamanho da academia.',
    custo: 'Projeto aberto; custo é servidor e operação, estimados antes. Dado de aluno e avaliação física pedem acesso por pessoa e backup.',
    risco: 'Sistema que o professor não usa na sala morre em uma semana. Treine quem monta treino e quem cobra, na tela deles, antes de considerar entregue.',
    rotas: { celular: 'Demonstre pelo celular do aluno, que é onde o valor aparece. Instalação pede computador.', pc_gratis: 'Veja o exemplo completo no computador e monte a demonstração com dado fictício.', pc_investindo: 'Sistema no servidor da academia, equipe treinada e mensalidade de cuidado sua.' },
    passos: [
      ['Baixe e instale', 'Prompt de instalação no seu agente, conferindo passo a passo até o sistema ligar.'],
      ['Veja o exemplo inteiro', 'Entre como academia de exemplo: aluno, treino, avaliação e mensalidade. É essa tela que você mostra na venda.'],
      ['Coloque os dados de um aluno real', 'Um aluno de verdade, com treino de verdade, no celular dele. Se ele abre e entende sozinho, o sistema passou no teste que importa.'],
      ['Treine professor e recepção', 'Quem monta treino e quem cobra mensalidade, cada um na sua tela, com caso real do dia.'],
      ['Combine cuidado mensal', 'Backup, ajuste e suporte com limite escrito. Academia sem suporte volta para a planilha e culpa o sistema.'],
    ],
    mensagem: 'Oi, [nome]! Instalo um sistema para academias com treino no celular do aluno, avaliação física, check-in e controle de mensalidade com aviso no WhatsApp. Posso te mostrar funcionando com uma academia de exemplo?',
    erro: '<b>Erro comum:</b> entregar o sistema e sumir. Sem treino da equipe e cuidado mensal, a academia abandona e a indicação morre junto.',
    check: ['Exemplo completo visto: aluno, treino, avaliação, mensalidade.', 'Aluno real abrindo o treino no celular dele.', 'Equipe treinada e cuidado mensal combinado.'],
    materiais: [['https://github.com/matheusmongarde/shapeiro', 'Repositório oficial do Shapeiro (MIT)'], ['#/negocios/automacao-empresas', 'Negócio Automação para empresas — como vender sistema']],
  },
  pulse: {
    titulo1: 'Menos falta na agenda: sinal no Pix e lembrete no WhatsApp.',
    cena: `<div class="g2-cena-fluxo">${cartao('Paciente marca', 'pelo site, sinal no Pix', logo('pix.svg', 'Pix'))}${seta}${balao('Lembrete: consulta amanhã às 9h. Confirma?')}${seta}${cartao('Recepção e médico', 'caixa do dia e prontuário na tela', ok('retorno recuperado pelo CRM'))}</div>`,
    intro: 'O paciente marca pelo site e paga o sinal no Pix; a recepção vê o caixa do dia, o médico abre o prontuário e o WhatsApp responde com IA. Roda no seu computador ou servidor, <b>sem mensalidade</b> de software. Você vende para consultório e clínica pequena. Projeto aberto do Matheus Mongarde, licença MIT.',
    ganho: 'Menos falta, porque sinal no Pix e lembrete mudam o comportamento, e recuperação de retornos pelo CRM. Concorrentes cobram <b>R$ 99–697/mês</b> na faixa do dado: sua instalação com cuidado mensal compete com isso.',
    custo: 'Software aberto; servidor, WhatsApp oficial e suporte são o custo real, estimados antes. Prontuário é dado sensível: acesso por pessoa e backup testado.',
    risco: 'Dado de saúde vazado encerra o negócio e dá problema legal. Senha por pessoa, backup que você já testou restaurar e nada de prontuário em planilha solta.',
    rotas: { celular: 'Demonstre agenda e lembrete pelo celular; instalação e prontuário pedem computador.', pc_gratis: 'Clínica de exemplo completa no computador para vender sem custo.', pc_investindo: 'Servidor, WhatsApp oficial e TV de recepção juntos, com mensalidade sua.' },
    passos: [
      ['Baixe, instale e ligue', 'Prompt de instalação no agente, conferindo até a clínica de exemplo abrir.'],
      ['Veja a clínica de exemplo', 'Agenda, Pix, prontuário, financeiro e WhatsApp com dado fictício. É a demonstração de venda pronta.'],
      ['Crie a sua clínica', 'Profissionais, horários, serviços e sinal no Pix configurados com a recepção do lado.'],
      ['Teste a falta evitada', 'Marque como paciente, pague o sinal de teste e receba o lembrete. O fluxo inteiro, no celular, antes de abrir para paciente real.'],
      ['Treine recepção e combine cuidado', 'Caixa do dia, confirmação e retorno na tela de quem usa. Backup e suporte com limite escrito.'],
    ],
    mensagem: 'Oi, [nome]! Instalo um sistema para clínicas com agenda on-line, sinal no Pix para reduzir falta, lembrete no WhatsApp e prontuário na tela do médico. Posso te mostrar funcionando numa clínica de exemplo?',
    erro: '<b>Erro comum:</b> começar pelo prontuário completo. Comece pela falta: sinal no Pix e lembrete provam valor na primeira semana e abrem caminho para o resto.',
    check: ['Clínica de exemplo vista ponta a ponta.', 'Agendamento de teste com Pix e lembrete recebidos.', 'Acesso por pessoa e backup testado antes de paciente real.'],
    materiais: [['https://github.com/matheusmongarde/pulse', 'Repositório oficial do Pulse (MIT)'], ['#/negocios/sistema-clinica', 'Negócio Sistema para clínica — preço e primeiro cliente']],
  },
  rito: {
    titulo1: 'Nenhum prazo perdido: o escritório inteiro num lugar só.',
    cena: `<div class="g4-grade"><span class="g4-celula destaque"><b>Prazos</b><small>DataJud e DJEN acompanhados</small></span><span class="g4-celula"><b>Processos</b><small>clientes e andamento juntos</small></span><span class="g4-celula"><b>Financeiro</b><small>honorário e caixa do escritório</small></span><span class="g4-celula escura"><b>Site + WhatsApp</b><small>cliente novo entra organizado</small></span></div>`,
    intro: 'Sistema para advocacia: prazos e processos acompanhados via <b>DataJud/DJEN</b>, clientes, agenda, financeiro e o site do escritório, com WhatsApp integrado. Quem paga é o escritório que hoje controla prazo em planilha e medo. Projeto aberto do Matheus Mongarde, licença MIT.',
    ganho: 'Prazo perdido em advocacia custa processo e reputação; sistema que avisa antes vale mensalidade. Você vende instalação, migração dos dados e cuidado mensal para escritório pequeno e médio.',
    custo: 'Projeto aberto; servidor e operação são o custo, estimados antes. Dado de processo e cliente pede acesso por pessoa e backup sério.',
    risco: 'Confira a fonte do prazo com caso real antes de confiar: integração que atrasa sem avisar é pior que planilha. Mantenha conferência humana no começo, até o sistema provar que acerta.',
    rotas: { celular: 'Demonstre prazos e agenda pelo celular; migração e configuração pedem computador.', pc_gratis: 'Exemplo completo no computador para vender e treinar sem custo.', pc_investindo: 'Servidor do escritório, equipe treinada e cuidado mensal seu.' },
    passos: [
      ['Baixe, instale e ligue', 'Prompt de instalação no agente, conferindo até o exemplo abrir.'],
      ['Veja o exemplo', 'Prazos, processos, clientes e financeiro com dado fictício. Mostre a tela de prazos primeiro: é a dor.'],
      ['Coloque processos reais com conferência', 'Migre um recorte real e confira prazo a prazo contra a fonte oficial, com o advogado do lado.'],
      ['Treine quem controla prazo', 'Secretaria e advogado na tela deles, com o caso da semana. Sistema de prazo sem dono vira enfeite.'],
      ['Combine cuidado e backup', 'Backup testado, acesso por pessoa e suporte com limite escrito.'],
    ],
    mensagem: 'Oi, [nome]! Instalo um sistema para escritórios de advocacia com prazos acompanhados, processos, clientes e financeiro num lugar só, com WhatsApp integrado. Posso te mostrar funcionando com um escritório de exemplo?',
    erro: '<b>Erro comum:</b> migrar tudo e confiar de imediato. Recorte real conferido contra a fonte, dono do prazo definido e só então o escritório inteiro.',
    check: ['Exemplo visto, com a tela de prazos na frente.', 'Recorte real conferido prazo a prazo contra a fonte.', 'Dono do prazo, acesso por pessoa e backup testado.'],
    materiais: [['https://github.com/matheusmongarde/rito', 'Repositório oficial do Rito (MIT)'], ['#/negocios/automacao-empresas', 'Negócio Automação para empresas — como vender sistema']],
  },
  central: {
    titulo1: 'Sete IAs trabalhando. Nada sai sem o seu sim.',
    cena: `<div class="g4-grade"><span class="g4-celula"><b>Redes</b><small>planeja o conteúdo da semana</small></span><span class="g4-celula"><b>Vendas</b><small>escreve mensagem e proposta</small></span><span class="g4-celula"><b>Números</b><small>lê o mês e aponta o vazamento</small></span><span class="g4-celula escura"><b>Decisões</b><small>aprovar, ajustar ou passar</small></span></div>`,
    intro: 'Sete agentes acham sua empresa no Google Maps e comparam com os vizinhos, planejam as redes, escrevem mensagens de venda e propostas, avaliam preço e leem os números do mês. Tudo cai numa tela de <b>Decisões: nada sai sem você aprovar</b>. Você usa na sua empresa ou vende como automação para empresas. Projeto aberto do Matheus Mongarde, licença MIT.',
    ganho: 'O trabalho de marketing, venda e números da semana pronto para você só decidir — horas de volta toda semana. Para vender, entra na faixa de automação para empresas, com diagnóstico antes do preço.',
    custo: 'Projeto aberto; token e servidor são o custo, estimados pelo volume. Agente sem teto de gasto vira fatura surpresa: limite combinado desde o primeiro dia.',
    risco: 'A trava é a aprovação humana: proposta, preço e mensagem só saem com seu sim. Desligar a trava para “ganhar tempo” é como a IA manda desconto errado para o cliente errado.',
    rotas: { celular: 'Aprove ou ajuste decisões pelo celular; configurar os agentes pede computador.', pc_gratis: 'Instale e rode o onboarding com a sua empresa, a R$ 0 de software.', pc_investindo: 'Agentes operando a rotina com teto de gasto e relatório semanal.' },
    passos: [
      ['Baixe, instale e configure', 'Prompt de instalação no agente; configure sua empresa, oferta e tom de voz.'],
      ['Ligue e crie a conta', 'Siga o onboarding até a primeira tela de Decisões aparecer com trabalho real para aprovar.'],
      ['Aprove a primeira semana à mão', 'Leia cada proposta e mensagem antes do sim. Você está treinando o padrão do que pode sair com seu nome.'],
      ['Meça o tempo que voltou', 'Horas que a equipe gastava em rede, proposta e relatório, antes e depois. É o número que justifica manter e vender.'],
      ['Só então ofereça para outra empresa', 'Com seu caso provado, o diagnóstico para o cliente nasce da sua tela, não de promessa.'],
    ],
    mensagem: 'Instale a Central nesta pasta seguindo o repositório oficial e me guie no onboarding da minha empresa. No fim, me mostre a tela de Decisões com o primeiro trabalho para eu aprovar e quanto custaria rodar por mês no meu volume. Pare antes de qualquer gasto.',
    erro: '<b>Erro comum:</b> ligar os sete agentes de uma vez sem aprovar nada. Comece aprovando tudo à mão; a confiança se ganha decisão a decisão.',
    check: ['Onboarding feito e primeira decisão aprovada por você.', 'Teto de gasto combinado antes de rodar sozinho.', 'Tempo economizado medido na sua operação.'],
    materiais: [['https://github.com/matheusmongarde/central', 'Repositório oficial da Central (MIT)'], ['#/negocios/automacao-empresas', 'Negócio Automação para empresas — preço e diagnóstico']],
  },
  'skill-prospeccao': {
    titulo1: 'Prospecção diária que você só aprova, sem virar spam.',
    cena: `<div class="g2-cena-fluxo">${cartao('Pesquisa o cliente', 'quem é, o que faz, onde dói', '')}${seta}${balao('Vi que vocês [fato real]. Faz sentido conversar sobre [problema]?')}${seta}${cartao('Responde e faz follow-up', 'para no primeiro “não”', ok('sem spam'))}</div>`,
    intro: 'Uma skill que ensina seu agente a prospectar por WhatsApp, LinkedIn, e-mail e Direct: pesquisa o cliente, escreve a primeira mensagem sem empurrar venda, responde objeção e faz follow-up, <b>parando no primeiro “não”</b>. Liga direto ao negócio de marcar reuniões para outras empresas. Projeto aberto do Matheus Mongarde, licença MIT.',
    ganho: 'Prospecção todo dia sem você escrever cada mensagem do zero — e, vendendo para empresa de ticket alto, na faixa de <b>R$ 300–1.200 por reunião</b> do dado de Negócios.',
    custo: 'Skill aberta; custo é o agente que você já usa. O custo que importa é reputação: mensagem errada em volume queima seu nome e o do cliente.',
    risco: 'Automatizar abordagem sem aprovação é spam com outro nome. Você aprova a mensagem, o agente para no não e ninguém dispara em massa.',
    rotas: { celular: 'Aprove mensagens e converse pelo celular; instalar a skill pede o agente no computador.', pc_gratis: 'Skill no agente grátis, prospecção pequena e aprovada uma a uma.', pc_investindo: 'Rotina diária operando com você só aprovando e entrando na conversa quente.' },
    passos: [
      ['Baixe e instale no seu agente', 'Prompt de instalação no Pro; deu certo quando o agente reconhece a skill e pede sua oferta.'],
      ['Configure a sua oferta', 'Quem é o cliente ideal, qual problema você resolve e o que é reunião boa. Sem isso, a skill escreve mensagem genérica.'],
      ['Aprove as primeiras mensagens à mão', 'Leia pesquisa e texto de cada abordagem. Você está calibrando tom e limite antes de soltar a rotina.'],
      ['Rode pequeno e meça resposta', 'Poucas abordagens por dia, resposta e reunião contadas. Volume só depois de taxa provada.'],
      ['Entregue reunião com contexto', 'Quem aceitou, por que aceitou e qual dor citou — para você ou para o vendedor do cliente.'],
    ],
    mensagem: 'Instale a skill de prospecção no meu agente e configure com a minha oferta: [o que vendo], para [cliente ideal], com o problema [dor]. Antes de enviar qualquer mensagem, me mostre a pesquisa e o texto para eu aprovar. Pare no primeiro “não” de cada pessoa.',
    erro: '<b>Erro comum:</b> soltar a skill em volume sem aprovar mensagem. Prospecção boa é pouca, personalizada e aprovada; o resto é spam que derruba número.',
    check: ['Oferta e cliente ideal configurados na skill.', 'Primeiras mensagens aprovadas por você, uma a uma.', 'Resposta e reunião medidas antes de aumentar volume.'],
    materiais: [['https://github.com/matheusmongarde/skill-prospeccao', 'Repositório oficial da skill (MIT)'], ['#/negocios/prospeccao-servico', 'Negócio Marque reuniões — preço por reunião']],
  },

  pagecraft: {
    titulo1: 'Ajuste fino de página em minutos, sem pagar token por vírgula.',
    cena: `<div class="g2-cena-fluxo">${cartao('Sua página aberta', 'texto, cor, fonte e seções no mouse', '')}${seta}${cartao('Editar não gasta IA', 'a IA só entra se você pedir refazer um elemento', ok('custo zero no ajuste'))}${seta}${cartao('Página publicada', 'o mesmo arquivo, sem retrabalho', '')}</div>`,
    intro: 'Abre sua página no navegador para editar como no Canva: texto, cor, fonte, seções prontas, efeitos e ícones. <b>Editar não gasta nada de IA</b>; ela só entra quando você pede para refazer um elemento. Vende junto com o site para negócio local: o cliente ajusta preço e foto sem te chamar por cada vírgula. Projeto aberto do Matheus Mongarde, licença MIT.',
    ganho: 'Você economiza token e tempo em ajuste fino, e o cliente ganha autonomia sem quebrar a página. Na manutenção mensal do site, isso é margem: menos chamado pequeno, mesmo valor recebido.',
    custo: 'Projeto aberto e edição sem IA: custo de ajuste é zero. O custo é seu tempo de ensinar o cliente onde pode mexer.',
    risco: 'Cliente com mouse solto pode desmontar a página que vende. Combine o que ele edita (texto, foto, preço) e o que continua com você (estrutura e botão de WhatsApp), com backup antes.',
    rotas: { celular: 'Confira o resultado no celular, que é onde o cliente do seu cliente abre. Editar pede computador.', pc_gratis: 'Rota completa a R$ 0: instalar a skill e abrir a página no navegador.', pc_investindo: 'IA só no elemento que você mandar refazer, com custo pontual e dito antes.' },
    passos: [
      ['Baixe e instale a skill', 'Prompt de instalação no Pro; deu certo quando seu agente reconhece o PageCraft.'],
      ['Abra a sua página', 'A página real, no navegador, editável no mouse. Faça backup do arquivo antes da primeira edição.'],
      ['Ajuste texto, cor e seção', 'Mude o que o cliente pediu e confira no celular. Sem gastar IA, sem esperar geração.'],
      ['Ensine o cliente no recorte dele', 'Mostre onde ele troca preço e foto, e o que ele não mexe. Autonomia com cerca é o que renova manutenção.'],
      ['Publique e confira o botão', 'Página no ar, botão de WhatsApp clicável no celular e carregamento rápido conferidos depois da edição.'],
    ],
    mensagem: 'Instale o PageCraft e abra a página [arquivo ou link] para eu editar no mouse. Antes, faça backup do arquivo atual. Editar texto, cor e seções não deve gastar IA; só use IA se eu pedir para refazer um elemento específico.',
    erro: '<b>Erro comum:</b> gastar geração de IA para trocar uma palavra. Ajuste fino é no mouse, a custo zero; IA entra só para refazer elemento.',
    check: ['Backup feito antes da primeira edição.', 'Ajuste conferido no celular, botão de WhatsApp clicável.', 'Cliente sabe o que ele edita e o que fica com você.'],
    materiais: [['https://github.com/matheusmongarde/pagecraft', 'Repositório oficial do PageCraft (MIT)'], ['#/negocios/site-negocio-local', 'Negócio Site para negócio local — onde isso entra no pacote']],
  },
  chicote: {
    titulo1: 'Página rápida, botão de WhatsApp à vista, nota provada no celular.',
    cena: `<div class="g2-cena-fluxo">${cartao('Celular de 360px', 'internet ruim, letra legível para quem tem mais idade', '')}${seta}${cartao('Teste em navegador real', 'refaz até a nota chegar a 100 de 100', ok('régua provada'))}${seta}<span class="g4-tv"><small>Botão sempre à vista</small><b>Chamar no WhatsApp</b><small>sem rolar até o fim</small></span></div>`,
    intro: 'O Claude Code faz a página com botão de WhatsApp sempre à vista no celular, letra legível e carregamento rápido. Depois <b>testa num navegador de verdade, num celular de 360px com internet ruim, e refaz até a nota chegar a 100 de 100</b>. Você vende para pequeno negócio sem revisar item por item. Projeto aberto do Matheus Mongarde, licença MIT.',
    ganho: 'Página de negócio local que converte no celular, na faixa de <b>R$ 500–3.000</b> do negócio Site para negócio local — com a régua de qualidade provada em teste, não em promessa.',
    custo: 'Projeto aberto; custo é o agente que constrói. Página leve também economiza para o cliente: abre rápido até em internet fraca, onde o concorrente desiste de carregar.',
    risco: 'Nota 100 tirando prova, foto e preço que vendem é prejuízo, não qualidade — como corrigido no grupo 2: meta é rápida <b>e</b> vendedora. Confira o botão e o texto depois de cada rodada de otimização.',
    rotas: { celular: 'Você aprova a página no seu celular, que é o teste final. Construir e testar a régua pede computador.', pc_gratis: 'Agente grátis construindo e testando; a régua é a mesma, só muda a ferramenta.', pc_investindo: 'Claude Code operando construção e teste até a nota fechar.' },
    passos: [
      ['Baixe, instale e ligue no Claude Code', 'Prompt de instalação no Pro; deu certo quando o agente reconhece o Chicote.'],
      ['Teste a régua antes de vender', 'Rode numa página de exemplo e veja o teste em 360px com internet ruim acontecer. É a prova que você mostra ao cliente.'],
      ['Faça a página do cliente', 'Serviço, prova, preço ou orçamento e botão de WhatsApp sempre à vista, com letra legível.'],
      ['Confira nota e venda juntas', 'Nota alta com botão clicável, texto claro e foto real. Se a otimização comeu a prova que vende, volte uma casa.'],
      ['Entregue e meça o clique', 'Página no ar e cliques no WhatsApp acompanhados. É o número que renova a manutenção.'],
    ],
    mensagem: 'Use o Chicote para fazer a página de [empresa], que vende [serviço] em [bairro]. Botão de WhatsApp sempre à vista no celular, letra legível e carregamento rápido. Teste em navegador real, celular de 360px com internet ruim, e me mostre a nota e a página antes de publicar.',
    erro: '<b>Erro comum:</b> perseguir nota 100 apagando o que vende. Rápida e vendedora, nessa ordem de conferência: botão, prova, preço, nota.',
    check: ['Teste em 360px com internet ruim visto por você.', 'Botão de WhatsApp à vista e clicável no celular.', 'Prova e preço continuam na página depois da otimização.'],
    materiais: [['https://github.com/matheusmongarde/chicote', 'Repositório oficial do Chicote (MIT)'], ['#/negocios/site-negocio-local', 'Negócio Site para negócio local — preço e primeiro cliente'], ['#/jornada/pagina-de-vendas', 'Jornada Página que vende']],
  },
  'scroll-video': {
    titulo1: 'O vídeo do imóvel anda conforme a pessoa rola a página.',
    cena: `<div class="g4-grade"><span class="g4-celula"><b>Rolou pouco</b><small>fachada do imóvel</small></span><span class="g4-celula destaque"><b>Rolou mais</b><small>sala, cozinha, quarto</small></span><span class="g4-celula escura"><b>Fim da rolagem</b><small>preço e botão de WhatsApp</small></span></div>`,
    intro: 'Converte o vídeo do imóvel, do carro ou do produto numa página em que <b>o vídeo avança com a rolagem</b>, no estilo das páginas da Apple. Você pede ao Claude Code e ele converte o vídeo, monta a página e testa. Vende como landing premium para imobiliária, loja de carro e produto bonito. Projeto aberto do Matheus Mongarde, licença MIT.',
    ganho: 'Página que prende o olho para quem vende item caro: o cliente sente o imóvel antes de chamar no WhatsApp. Preço premium sobre a página comum, combinado pelo valor do item anunciado.',
    custo: 'Projeto aberto; custo é o agente e o peso do vídeo. Vídeo pesado mata o celular do visitante: conversão e compressão fazem parte da entrega, não são detalhe.',
    risco: 'Efeito bonito que demora para abrir perde o clique. Teste em celular comum com internet comum antes de entregar, e deixe caminho direto para o WhatsApp sem depender da rolagem inteira.',
    rotas: { celular: 'Aprove a página rolando no seu celular; converter vídeo e montar pede computador.', pc_gratis: 'Agente grátis convertendo e montando, com o mesmo teste final no celular.', pc_investindo: 'Claude Code operando conversão, página e teste de peso.' },
    passos: [
      ['Baixe e instale a skill', 'Prompt de instalação no Pro; deu certo quando o agente reconhece o Scroll Video.'],
      ['Veja os exemplos rolando', 'Imóvel e carro nos exemplos do projeto, no seu celular. É a demonstração que você mostra para a imobiliária.'],
      ['Escolha um vídeo bom de verdade', 'Tour contínuo, sem corte brusco, do item real do cliente. Vídeo tremido vira página tremida, efeito nenhum salva.'],
      ['Faça a página e teste o peso', 'Vídeo avançando com a rolagem, preço e botão de WhatsApp alcançáveis sem rolar tudo. Abra em internet comum.'],
      ['Entregue com o clique medido', 'Página no ar e cliques no WhatsApp acompanhados por imóvel ou carro anunciado.'],
    ],
    mensagem: 'Use o Scroll Video para transformar o vídeo [arquivo] numa página em que o vídeo avança com a rolagem, para anunciar [imóvel/carro/produto]. Preço e botão de WhatsApp alcançáveis sem rolar até o fim. Teste o peso em celular comum e me mostre antes de publicar.',
    erro: '<b>Erro comum:</b> efeito premium em página que não abre. Peso testado em internet comum e botão alcançável valem mais que a rolagem perfeita.',
    check: ['Exemplos vistos rolando no seu celular.', 'Página abre rápido em internet comum.', 'Preço e WhatsApp alcançáveis sem rolar tudo.'],
    materiais: [['https://github.com/matheusmongarde/scroll-video', 'Repositório oficial do Scroll Video (MIT)'], ['#/negocios/site-negocio-local', 'Negócio Site para negócio local — a página premium entra aqui']],
  },
  'cara-propria': {
    titulo1: 'Entrega que não parece template cobra mais pelo mesmo trabalho.',
    cena: `<div class="g2-cena-fluxo">${cartao('Site com cara de IA', 'roxo genérico, três cards iguais', falta('todo mundo reconhece'))}${seta}${cartao('Identidade própria', 'cor, fonte e ritmo da marca dele', ok('DESIGN.md no projeto'))}${seta}${cartao('Tudo segue igual', 'página nova nasce na mesma cara', '')}</div>`,
    intro: 'Faz o agente criar ou refazer sites, painéis e telas com <b>identidade visual própria</b>, sem o roxo e os três cards iguais de todo site de IA. Deixa um <b>DESIGN.md</b> no projeto para tudo seguir igual daqui para frente. Liga ao negócio Freelancer com Claude Code: visual próprio é o que separa seu preço do preço de template. Projeto aberto do Matheus Mongarde, licença MIT.',
    ganho: 'Mesmo trabalho, preço maior: cliente paga por entrega que parece da marca dele, não de gerador. E o DESIGN.md economiza seu tempo em cada tela nova do mesmo projeto.',
    custo: 'Projeto aberto; custo é o agente e seu olho na revisão. Identidade sem revisão vira só outra cara genérica com cor trocada.',
    risco: '“Sem cara de IA” não é enfeite: se a página fica bonita e lenta, ou bonita e confusa no celular, você trocou um problema por outro. Confira velocidade e botão depois do visual.',
    rotas: { celular: 'Julgue o resultado no celular, onde o cliente dele abre. Criar e refazer pede computador.', pc_gratis: 'Agente grátis aplicando a identidade e deixando o DESIGN.md no projeto.', pc_investindo: 'Claude Code refazendo o sistema inteiro na mesma identidade.' },
    passos: [
      ['Baixe e ligue no Claude Code', 'Prompt de instalação no Pro; deu certo quando o agente reconhece o Cara Própria.'],
      ['Veja o que denuncia IA', 'Os sinais que todo mundo reconhece: cor genérica, card igual, texto vazio. É o antes que você mostra ao cliente.'],
      ['Peça a identidade da marca dele', 'Cor, fonte, espaçamento e ritmo a partir da marca real, registrados no DESIGN.md do projeto.'],
      ['Refaça uma tela e compare lado a lado', 'Antes e depois na mesma tela, no celular. Cliente que vê a diferença entende o preço.'],
      ['Trave a regra para o resto do projeto', 'Tela nova nasce seguindo o DESIGN.md, sem você reexplicar a identidade toda vez.'],
    ],
    mensagem: 'Use o Cara Própria neste projeto: crie a identidade visual a partir da marca [empresa] e deixe o DESIGN.md registrado. Refaça a tela [nome] nessa identidade e me mostre o antes e depois lado a lado, conferindo velocidade e botão no celular.',
    erro: '<b>Erro comum:</b> trocar a cor e chamar de identidade. Identidade é cor, fonte, espaçamento e ritmo juntos, registrados para a próxima tela nascer igual.',
    check: ['Sinais de cara de IA identificados no antes.', 'DESIGN.md no projeto com a identidade registrada.', 'Antes/depois conferido no celular, com velocidade e botão ok.'],
    materiais: [['https://github.com/matheusmongarde/cara-propria', 'Repositório oficial do Cara Própria (MIT)'], ['#/negocios/freelancer-claude-code', 'Negócio Freelancer com Claude Code — onde o preço sobe']],
  },
  carteirada: {
    titulo1: 'Quanto sua carteira rende de verdade, sem montar planilha.',
    cena: `<div class="g4-grade"><span class="g4-celula"><b>Proventos</b><small>o que caiu, de qual papel</small></span><span class="g4-celula destaque"><b>Pregão ao vivo</b><small>sua carteira durante o dia</small></span><span class="g4-celula"><b>Imposto</b><small>o que declarar, organizado</small></span><span class="g4-celula escura"><b>Histórico</b><small>pregões passados sem planilha</small></span></div>`,
    intro: 'Acompanha sua carteira na B3: proventos, imposto, histórico de pregões, pregão ao vivo e alertas, <b>rodando no seu computador</b>. Você enxerga quanto a carteira rende de verdade, sem montar planilha. Não é recomendação de investimento — é organização do que você já tem. Projeto aberto do Matheus Mongarde, licença MIT.',
    ganho: 'Tempo e clareza: provento, imposto e rendimento num lugar só, sem caçar nota e planilha no fim do mês. Para quem investe todo mês, a organização paga o esforço de instalar.',
    custo: 'Projeto aberto rodando na sua máquina; dado da carteira fica com você. Confira de onde vêm as cotações e o que acontece se a fonte atrasar.',
    risco: 'Número na tela não é conselho de compra ou venda. Imposto continua sendo sua responsabilidade: confira o relatório com seu contador ou com a fonte oficial antes de declarar.',
    rotas: { celular: 'Você consulta o resultado; instalar e colocar seus dados pede computador, onde o sistema roda.', pc_gratis: 'Rota completa a R$ 0 de software no seu computador.', pc_investindo: 'Agente ajudando a importar histórico e conferir divergência com a corretora.' },
    passos: [
      ['Baixe, instale e ligue', 'Prompt de instalação no Pro; deu certo quando o sistema abre na sua máquina.'],
      ['Veja o exemplo', 'Carteira de exemplo com proventos, imposto e pregão. Entenda cada tela antes de colocar dado seu.'],
      ['Coloque os seus dados', 'Suas posições e histórico, conferindo o total contra o extrato da corretora. Divergência se resolve agora, não no imposto.'],
      ['Confira provento e imposto', 'Um provento conhecido e o relatório do período, comparados com a fonte oficial.'],
      ['Deixe o alerta trabalhando', 'Alerta do que importa para você, sem virar ruído diário que você aprende a ignorar.'],
    ],
    mensagem: 'Instale a Carteirada neste computador seguindo o repositório oficial e me mostre primeiro a carteira de exemplo. Depois me guie para colocar meus dados, conferindo o total contra o extrato da minha corretora. Não me recomende compra nem venda de nada.',
    erro: '<b>Erro comum:</b> confiar no número sem conferir contra a corretora. Total batendo com o extrato é o que separa organização de ilusão.',
    check: ['Exemplo visto antes de dado seu entrar.', 'Total conferido contra o extrato da corretora.', 'Provento e imposto comparados com a fonte oficial.'],
    materiais: [['https://github.com/matheusmongarde/carteirada', 'Repositório oficial da Carteirada (MIT)']],
  },
  'pega-oferta': {
    titulo1: 'O trabalho diário do grupo de ofertas sai das suas mãos.',
    cena: `<div class="g2-cena-fluxo">${cartao('Garimpa a promoção', 'preço bom de verdade, monitorado', '')}${seta}${cartao('Troca pela sua tag', 'link de afiliado automático', ok('comissão rastreada'))}${seta}${balao('Oferta no grupo, no horário combinado')}${seta}${cartao('Relatório', 'de qual grupo veio cada comissão', '')}</div>`,
    intro: 'Garimpa promoções, troca o link pela sua tag de afiliado e posta no WhatsApp, no Telegram e nas redes, <b>respeitando limite e horário</b>. Mostra de qual grupo veio cada comissão. Liga direto ao negócio Grupo de ofertas: comissão na faixa de <b>Amazon 7–13%</b> e <b>Mercado Livre até 16%</b> no dado. Projeto aberto do Matheus Mongarde, licença MIT.',
    ganho: 'O garimpo e a postagem diária saem das suas mãos; sobra para você escolher nicho e trazer gente, que é onde o dinheiro nasce. Relatório por grupo mostra onde insistir e onde parar.',
    custo: 'Projeto aberto; custo é a máquina rodando e seu tempo de curadoria. Anúncio para trazer gente só depois da primeira comissão, com teto.',
    risco: 'Limite e horário existem por motivo: envio sem opt-in e sem pausa derruba número e viola regra de plataforma. Teste sem enviar antes de ligar para valer.',
    rotas: { celular: 'Você acompanha grupo e comissão pelo celular; o robô roda no computador.', pc_gratis: 'Rota completa a R$ 0: instalar, testar sem enviar e ligar com limite.', pc_investindo: 'Monitor de preço e espelho de grupos operando com relatório semanal.' },
    passos: [
      ['Baixe, instale e ligue', 'Prompt de instalação no Pro; siga o assistente até o painel abrir.'],
      ['Configure tag, nicho e limite', 'Sua tag de afiliado, o nicho do grupo, quantas ofertas por dia e horário de silêncio.'],
      ['Teste sem enviar', 'Veja o que ele postaria, com link já trocado, sem mandar para ninguém. Confira preço e tag à mão.'],
      ['Ligue para um grupo só', 'Um grupo com opt-in primeiro, acompanhando clique e comissão. Expandir depois da prova.'],
      ['Nas próximas vezes, olhe o relatório', 'Grupo que não traz comissão muda de nicho ou fecha. Robô bom é robô medido.'],
    ],
    mensagem: 'Instale o Pega Oferta neste computador e configure com a minha tag de afiliado e o nicho [nicho], com limite de [número] ofertas por dia e silêncio à noite. Primeiro rode em teste, sem enviar nada, e me mostre as ofertas com o link já trocado para eu conferir.',
    erro: '<b>Erro comum:</b> ligar o robô em todos os grupos de uma vez. Teste sem enviar, um grupo com opt-in, comissão medida — depois expande.',
    check: ['Teste sem enviar conferido: preço e tag certos.', 'Limite, horário e opt-in respeitados no grupo ligado.', 'Comissão rastreada por grupo antes de expandir.'],
    materiais: [['https://github.com/matheusmongarde/pega-oferta', 'Repositório oficial do Pega Oferta (MIT)'], ['#/negocios/grupo-de-ofertas', 'Negócio Grupo de ofertas — comissão e primeiro grupo']],
  },
  painel: {
    titulo1: 'A TV chama o cliente. A recepção para de gritar nome.',
    cena: `<div class="g2-cena-fluxo"><span class="g4-tv"><small>Recepção</small><b>João P. · sala 1</b><small>chamada por voz e na tela</small></span>${seta}${cartao('Você publica do computador', 'fotos, vídeos e avisos na TV', ok('funciona sem internet'))}${seta}${preco('R$ 19,90–24,90', 'por tela, faixa dos concorrentes no dado')}</div>`,
    intro: 'Sua recepção chama o cliente na TV, com a voz, sem papel. Você sobe fotos, vídeos e avisos pelo computador e eles aparecem na TV, <b>mesmo se a internet cair</b>. Use na sua recepção ou venda como serviço de instalação para clínicas e lojas — concorrentes cobram <b>R$ 19,90–24,90 por tela</b> na faixa do dado. Projeto aberto do Matheus Mongarde, licença MIT.',
    ganho: 'Tira da recepção o trabalho de gritar nome e trocar cartaz, e a sala de espera vira vitrine do seu serviço. Vendido junto com o sistema de clínica, é o item que o paciente vê e comenta.',
    custo: 'Projeto aberto; custo é a TV que o cliente já tem ou compra, e seu tempo de instalação. Funcionando sem internet, não depende de plano caro para a chamada acontecer.',
    risco: 'Nome completo na TV expõe o paciente: use nome e inicial, como na cena. E teste com a sala cheia e barulhenta: chamada que ninguém ouve não resolve.',
    rotas: { celular: 'Você publica aviso e confere a TV pelo celular; instalar o painel pede computador.', pc_gratis: 'Painel rodando no computador e app na TV, a R$ 0 de software.', pc_investindo: 'Instalação completa na clínica, com conteúdo e chamada treinados com a recepção.' },
    passos: [
      ['Baixe, instale e ligue o painel', 'Prompt de instalação no Pro; deu certo quando o painel abre no computador.'],
      ['Instale o app na TV', 'App na TV da recepção, aceita no painel e publicada a primeira tela de teste.'],
      ['Aceite a TV e publique conteúdo', 'Foto, aviso e a chamada de teste aparecendo na TV, com nome e inicial, sem expor paciente.'],
      ['Teste sem internet e com sala cheia', 'Desligue a internet e confira a chamada; ouça a voz do fundo da sala. É o teste que a recepção vai fazer todo dia.'],
      ['Treine a recepção e combine cuidado', 'Chamar, publicar aviso e trocar foto na mão de quem usa. Suporte com limite escrito.'],
    ],
    mensagem: 'Oi, [nome]! Instalo uma TV de recepção que chama o paciente por voz e na tela, sem gritar nome, e mostra fotos e avisos que você publica do computador — funciona mesmo se a internet cair. Posso te mostrar funcionando?',
    erro: '<b>Erro comum:</b> testar na sala vazia e silenciosa. Sala cheia, internet desligada e nome com inicial: passou nisso, passou no dia a dia.',
    check: ['TV aceita e conteúdo publicado do computador.', 'Chamada ouvida do fundo da sala, sem internet.', 'Nome com inicial e recepção treinada.'],
    materiais: [['https://github.com/matheusmongarde/painel', 'Repositório oficial do Painel (MIT)'], ['#/negocios/sistema-clinica', 'Negócio Sistema para clínica — TV e sistema juntos']],
  },
};


// ---------- Motor: 2 páginas + Materiais + Anotações, igual ao padrão aprovado ----------
const ROTA_NOME = { celular: 'Só tenho celular', pc_gratis: 'Tenho computador e não quero gastar', pc_investindo: 'Tenho computador e topo investir' };
const itemDe = (tipo, id) => (tipo === 'negocio' ? NEGOCIOS4[id] : PROJETOS4[id]);

function telas(tipo, id, frente, servidor, rota) {
  const g = itemDe(tipo, id);
  const passosServidor = (servidor?.passos || []).filter(Boolean);
  const passos = passosServidor.length
    ? passosServidor.map((t, k) => [`Passo ${k + 1}`, t])
    : g.passos;
  const mensagem = servidor?.mensagem || g.mensagem;
  return [
    { rotulo: 'Entender e decidir', titulo: g.titulo1, corpo: `
      ${g.cena}
      ${frente ? `<p class="av-legenda"><b>${esc(frente)}</b></p>` : ''}
      <p class="av-legenda">${g.intro}</p>
      <h3>Sua rota, pelo seu perfil</h3>
      <div class="av-opcoes" role="group" aria-label="Escolha a sua situação">
        ${Object.keys(ROTA_NOME).map((r) => `<button type="button" class="av-opcao g2-rota" data-rota="${r}" aria-pressed="${rota === r}"><span><b>${ROTA_NOME[r]}</b><small>${esc(g.rotas[r])}</small></span></button>`).join('')}
      </div>
      <div class="av-fatos" aria-label="Ganho, custo e risco">
        ${fato('Você ganha', g.ganho)}${fato('Quanto custa', g.custo)}${fato('Limite e risco', g.risco)}
      </div>
      <p class="av-dica">${icone('lightbulb')} <b>Dica de dentro:</b> decida pelo número desta página, não pela promessa. Faixa é faixa do mercado no dado, procura é procura medida — quem fecha é a sua amostra na frente do cliente certo.</p>` },
    { rotulo: 'Executar e conferir', titulo: 'Agora é fazer, nesta ordem', corpo: `
      <p class="av-legenda">Siga os passos na rota que você escolheu. A mensagem ou o pedido pronto está no passo em que você usa, com botão de copiar.</p>
      <ol class="av-passos">${passos.map(([t, txt], k) => `<li class="av-passo"><div>
        <h3>${esc(t)}</h3><p class="av-legenda">${md(txt)}</p>
        ${k === Math.min(2, passos.length - 1) && mensagem ? `<div class="av-terminal">${esc(mensagem)}</div>${copiar(mensagem, tipo === 'negocio' ? 'a mensagem' : 'o pedido')}` : ''}
      </div></li>`).join('')}</ol>
      <div class="av-alerta"><span class="tri">${icone('triangle-alert')}</span><span>${g.erro}</span></div>
      <div class="av-check"><b>Deu certo quando:</b><ul>
        ${g.check.map((c) => `<li>${esc(c)}</li>`).join('')}
        <li>Você sabe quanto custou (ou que foi R$ 0) e qual é o limite desta rota.</li>
        <li>Nada foi enviado, publicado ou gasto sem o seu ok.</li></ul></div>` },
  ];
}

function materiais(tipo, id, servidor) {
  const g = itemDe(tipo, id);
  const cuidados = (servidor?.cuidados || []).filter(Boolean);
  return `<div class="av-materiais">
    <section class="av-cena"><h2>Links desta página</h2>
      <ul class="av-links">${g.materiais.map(([href, t]) => `<li><a href="${esc(href)}"${href.startsWith('http') ? ' target="_blank" rel="noopener"' : ''}>${esc(t)}</a></li>`).join('')}</ul>
      <p class="av-legenda">Número citado aqui vem da vitrine da Drive e das jornadas já conferidas. Faixa de preço é faixa do mercado no dado, não promessa de quanto você vai fechar.</p></section>
    <section class="av-cena"><h2>Para copiar e colar</h2>
      <div class="av-terminal">${esc(servidor?.mensagem || g.mensagem)}</div>${copiar(servidor?.mensagem || g.mensagem, tipo === 'negocio' ? 'a mensagem' : 'o pedido')}</section>
    ${servidor?.precisa ? `<section class="av-cena"><h2>O que você precisa</h2><p class="av-legenda">${esc(servidor.precisa)}</p></section>` : ''}
    <section class="av-cena"><h2>Se travar</h2><p class="av-legenda">${g.erro}</p>
      ${cuidados.length ? `<ul class="av-links">${cuidados.map((c) => `<li>${esc(c)}</li>`).join('')}</ul>` : ''}
      <p class="av-legenda">Volte à página 1, confira custo e rota, e só avance com o passo anterior conferido.</p></section></div>`;
}

export function fluxoGrupo4HTML(tipo, id) {
  if (!itemDe(tipo, id)) return '';
  return `${CSS}${CSS4}<section class="av" data-g4="${esc(tipo)}:${esc(id)}" aria-label="Método em duas páginas">
    <div class="av-barra" role="progressbar" aria-valuemin="0" aria-valuemax="2" aria-valuenow="1" aria-label="Progresso do método"><i data-av-barra style="width:50%"></i></div>
    <div class="av-abas" role="tablist" aria-label="Partes do método">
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

export function montarGrupo4(raiz, tipo, id, frente, servidor, sinal) {
  const el = raiz.querySelector(`[data-g4="${tipo}:${id}"]`);
  if (!el) return;
  let rota = rotaDoPerfil(); let i = 0; let aba = 'passos';
  const corpo = el.querySelector('[data-av-corpo]');
  function desenhar() {
    const ts = telas(tipo, id, frente, servidor, rota);
    el.querySelector('[data-av-barra]').style.width = `${(i + 1) / ts.length * 100}%`;
    el.dataset.pagina = aba === 'passos' ? String(i + 1) : 'aba';
    el.querySelector('.av-barra').setAttribute('aria-valuenow', String(i + 1));
    el.querySelector('[data-av-conta]').textContent = aba === 'passos' ? `Página ${i + 1} de ${ts.length} · ${ts[i].rotulo}` : '';
    el.querySelector('[data-av-voltar]').disabled = aba !== 'passos' || i === 0;
    el.querySelector('[data-av-avancar]').textContent = aba !== 'passos' ? 'Voltar ao passo a passo' : i === ts.length - 1 ? 'Concluir e seguir para as etapas' : 'Ir para a execução';
    el.querySelectorAll('[data-av-aba]').forEach((b) => b.setAttribute('aria-selected', String(b.dataset.avAba === aba)));
    if (aba === 'materiais') corpo.innerHTML = materiais(tipo, id, servidor);
    else if (aba === 'anotacoes') {
      const salvo = C.lembrado(`anotacao-g4-${tipo}-${id}`) || '';
      corpo.innerHTML = `<section class="av-cena"><h2>Suas anotações</h2>
        <p class="av-legenda">Anote preço que você vai cobrar, nome do primeiro cliente ou onde você parou. Fica salvo neste aparelho, só para você.</p>
        <textarea data-av-nota rows="5" style="width:100%;border:2px solid #e2def0;border-radius:14px;padding:12px;font:inherit" placeholder="O que você quer lembrar deste método?">${esc(salvo)}</textarea></section>`;
      corpo.querySelector('[data-av-nota]').addEventListener('input', (e) => C.lembrar(`anotacao-g4-${tipo}-${id}`, e.target.value));
    } else corpo.innerHTML = `<article class="av-cena"><h2>${esc(ts[i].titulo)}</h2>${ts[i].corpo}</article>`;
  }
  el.addEventListener('click', async (e) => {
    const cp = e.target.closest('[data-copiar]');
    if (cp) { try { await navigator.clipboard.writeText(cp.dataset.copiar); cp.textContent = 'Copiado'; } catch { cp.textContent = 'Selecione e copie'; } return; }
    const abaBtn = e.target.closest('[data-av-aba]');
    if (abaBtn) { aba = abaBtn.dataset.avAba; desenhar(); return; }
    const op = e.target.closest('[data-rota]');
    if (op) { rota = op.dataset.rota; C.lembrar('rota-aula', rota); desenhar(); return; }
    if (e.target.closest('[data-av-voltar]')) { if (i > 0) i -= 1; desenhar(); return; }
    if (e.target.closest('[data-av-avancar]')) {
      if (aba !== 'passos') { aba = 'passos'; desenhar(); return; }
      if (i < 1) { i += 1; desenhar(); el.scrollIntoView({ behavior: 'smooth', block: 'start' }); }
      else {
        C.lembrar(`grupo4-${tipo}-${id}-feita`, true);
        corpo.innerHTML = `<article class="av-cena"><h2>Você entendeu e sabe executar. ${icone('party-popper')}</h2>
          <p class="av-legenda">Agora siga para as etapas abaixo nesta página: é lá que a execução abre no Pro ou com bônus, passo a passo, com o conteúdo completo.</p>
          <p class="av-dica">${icone('lightbulb')} <b>Dica de dentro:</b> não espere estar pronto para abordar o primeiro cliente. Amostra feita e mensagem enviada valem mais que plano perfeito guardado.</p></article>`;
        el.querySelector('[data-av-barra]').style.width = '100%';
        el.querySelector('[data-av-conta]').textContent = 'Página 2 de 2 · concluída';
      }
    }
  }, { signal: sinal });
  desenhar();
}
