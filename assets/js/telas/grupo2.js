// Grupo 2 — dinheiro direto (clone de teste, 22/12/2026). Vereditos da
// etapa-03-grupo2 aplicados: 2 páginas por etapa, cena própria por jornada,
// rota pelo perfil do Quiz, custo/limite/risco na cara, passos-fonte reais
// da etapa na página 2. Não toca Quiz, ilha 1, OmniRoute nem card aprovado.
import { esc } from '../ui.js?v=202612232100';
import * as C from '../conta.js?v=202612232100';
import { rotaDoPerfil } from './aula-visual.js?v=202612232100';

const A = '../assets/midia/aula-visual/';
const logo = (f, alt) => `<img class="g2-logo" src="${A}${f}" alt="${esc(alt)}" loading="lazy">`;
const icone = (n) => `<img class="g2-icone" src="${A}icones/${n}.svg" alt="" aria-hidden="true">`;
const seta = `<span class="g2-seta" aria-hidden="true">→</span>`;
const copiar = (t, r) => `<button type="button" class="av-copiar g2-copiar" data-copiar="${esc(t)}">Copiar ${esc(r)}</button>`;
const md = (s) => esc(String(s || '')).replace(/\*\*(.+?)\*\*/g, '<b>$1</b>').replace(/`([^`]+)`/g, '<b>$1</b>');
const fato = (r, t) => `<div class="av-fato"><b>${esc(r)}</b><span>${t}</span></div>`;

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

// Conteúdo por jornada: veredito, cena, números conferíveis e rota por perfil.
export const GRUPO2 = {
  'venda-sites-locais': {
    titulo1: 'Você não vende promessa. O site já nasce com o nome dele.',
    intro: 'A vantagem aqui é inverter a venda: em vez de pedir para o dono do negócio imaginar um site, você mostra a <b>prévia pronta com o nome, as fotos e o botão de WhatsApp dele</b>. Ele só precisa olhar e dizer sim ou não. Quem você procura tem caixa para pagar: <b>20+ avaliações, nota 4,5 ou mais, nenhum botão de site na ficha e serviço acima de R$ 300</b> — um cliente novo já paga o site que você vende.',
    cena: `<div class="g2-cena-fluxo"><span class="g2-cartao">${logo('googlemaps.svg', 'Google Maps')}<b>Clínica Sorriso</b><small>★ 4,8 · 212 avaliações</small><span class="falta">sem botão de site</span></span>${seta}<span class="g2-balao">Oi! Montei uma prévia do site de vocês. Posso te mandar o link para olhar?</span>${seta}<span class="g2-cartao"><b>clinicasorriso</b><small>prévia pronta, com o nome dele</small><span class="ok">link no ar</span></span>${seta}<span class="g2-cartao">${logo('pix.svg', 'Pix')}<b>Pix</b><small>fechou, pagou, você entrega</small></span></div>`,
    ganho: '20 alvos quentes da sua cidade, a prévia de cada um pronta e a primeira mensagem enviada uma a uma. À mão, conferir cada ficha leva 2–3 minutos: 20 fichas são cerca de 1 hora.',
    custo: 'Começa a <b>R$ 0</b>. Domínio e hospedagem do cliente são custo dele, combinado no fechamento — nunca do seu bolso escondido.',
    risco: 'Busca automatizada no Maps pode pedir captcha e esbarra nos termos do Google. Abordagem em massa derruba número no WhatsApp: <b>uma mensagem por vez, no seu número de trabalho, para quem faz sentido</b>. Ninguém promete quantos dos 20 fecham.',
    rotas: { celular: 'Lista manual no Google Maps do celular + prévia no gerador da Drive. Sem instalar nada.', pc_gratis: 'Garimpo a R$ 0 no computador para achar e montar as prévias em lote.', pc_investindo: 'Domínio do cliente + agente operando a busca e os ajustes.' },
    erro: '<b>Erro comum:</b> abordar negócio sem caixa (pouca avaliação, serviço barato) e mandar a mesma mensagem para todo mundo de uma vez. Filtre pelo alvo quente e mande uma a uma, com o nome dele na prévia.',
    materiais: [['https://www.google.com/maps', 'Google Maps — onde conferir a ficha e o botão de site'], ['https://pages.cloudflare.com/', 'Cloudflare Pages — publicar a prévia de graça'], ['https://business.whatsapp.com/', 'WhatsApp Business — catálogo e respostas rápidas no número de trabalho']],
  },
  'atendimento-whatsapp': {
    titulo1: 'Quase metade das mensagens chega quando você já fechou.',
    intro: 'Num estudo com cerca de 14 mil conversas reais, <b>46% das mensagens chegaram fora do horário comercial</b>. É essa demanda da noite que a IA atende: preço, horário, Pix e agendamento, com <b>trava de humano</b> quando a conversa pede uma pessoa. A rota principal aqui é a <b>API oficial do WhatsApp</b> — conexão por QR no número do negócio é só para testar em número secundário, porque o risco de bloqueio é real e o próprio ZapFlow manda usar a oficial em produção.',
    cena: `<div class="g2-cena-fluxo"><span class="g2-balao">Boa noite! Vocês têm horário amanhã cedo?</span>${seta}<span class="g2-cartao">${logo('whatsapp.svg', 'WhatsApp')}<b>API oficial</b><small>1.000 respostas/mês grátis por número</small><span class="ok">número protegido</span></span>${seta}<span class="g2-balao">Tenho 9h ou 10h30. Reservo qual para você?</span></div>`,
    ganho: 'Atendente respondendo preço, horário e Pix fora do horário, com a conta mensal estimada <b>antes</b> de ligar — sem descobrir o custo na fatura.',
    custo: 'API oficial no Brasil: <b>1.000 respostas/mês grátis</b> por número, depois <b>R$ 0,035 por resposta</b>; template de marketing <b>R$ 0,3217</b>. Conta que você sente: 3.000 respostas/mês ≈ <b>R$ 70 de Meta + o token da IA</b>. Fora da janela de 24h, só template aprovado.',
    risco: 'QR/Baileys no número principal pode derrubar o número do negócio. Chave de IA é paga por você (BYOK) e ficar 24h pede servidor — isso entra na conta, não fica escondido atrás do “grátis”.',
    rotas: { celular: 'Respostas rápidas + catálogo no WhatsApp Business enquanto você configura a oficial. Já atende a noite de hoje.', pc_gratis: 'ZapFlow em número de teste para aprender o fluxo, sem fingir que é produção.', pc_investindo: 'API oficial + agente com a base do seu negócio e trava de humano.' },
    erro: '<b>Erro comum:</b> ligar a automação por QR no número principal da loja. Teste em número secundário; produção é API oficial. E confira a janela de 24h antes de mandar promoção: fora dela, só template aprovado.',
    materiais: [['https://business.whatsapp.com/products/business-platform', 'WhatsApp Business Platform — API oficial da Meta'], ['https://developers.facebook.com/docs/whatsapp/pricing', 'Preço oficial por conversa/resposta'], ['https://business.whatsapp.com/', 'WhatsApp Business — respostas rápidas e catálogo']],
  },
  'anuncios-com-ia': {
    titulo1: 'Leia a conta, mate o anúncio que gasta sem vender, teste com teto.',
    intro: 'A vantagem é a conexão <b>oficial da Meta</b>: o Claude lê sua conta de anúncios, aponta onde o dinheiro vaza e ajusta com o seu ok — campanha nova nasce pausada, a trava já vem de fábrica. Criativo novo não nasce do chute: <b>modele o anúncio vencedor que já está público na Biblioteca de Anúncios</b>, faça casca nova só em criativo com <b>50+ vendas, ROAS 2+ e CTR acima de 1%</b>, e teste com <b>teto de 1/3 do ticket por 2 dias</b> antes de escalar.',
    cena: `<div class="g2-cena-fluxo"><span class="g2-cartao">${logo('claude-icon-rounded.svg', 'Claude')}<b>Sua conta lida</b><small>gasto, venda e CTR por anúncio</small></span>${seta}<span class="g2-cartao"><b>Anúncio que gasta</b><small>sem venda no período</small><span class="falta">pausar</span></span>${seta}<span class="g2-cartao"><b>5 criativos diferentes</b><small>ganchos de verdade, não legenda trocada</small><span class="ok">teto: 1/3 do ticket</span></span></div>`,
    ganho: 'Você para o vazamento primeiro e sobe 5 criativos genuinamente diferentes com regra de teste e teto de gasto definidos antes de gastar.',
    custo: 'Ler a conta pela conexão oficial é <b>grátis</b> (beta aberto desde 29/04/2026, liberado conta a conta — pode ainda não estar na sua, e isso você confere no primeiro passo). UGC com IA custa cerca de <b>US$ 3–11 por clipe</b> contra US$ 150–400 de um humano: é filtro barato de gancho, não substituto provado de conversão.',
    risco: 'Variação parecida conta como um criativo só no Andromeda: trocar só a legenda não compra alcance novo. Claim de anúncio você revisa à mão, sempre.',
    rotas: { celular: 'Biblioteca de Anúncios + roteiro e ganchos no app. Você já sai com o que testar.', pc_gratis: 'Leitura da conta + anúncios estáticos no computador, sem gastar com ferramenta.', pc_investindo: 'UGC em volume, com custo por clipe e retake ditos antes.' },
    erro: '<b>Erro comum:</b> subir 10 variações quase iguais e deixar rodando sem teto. Diferente de verdade, teto de 1/3 do ticket, 2 dias, critério de venda — depois escala o vencedor.',
    materiais: [['https://www.facebook.com/ads/library', 'Biblioteca de Anúncios da Meta — o gabarito público'], ['https://business.facebook.com/', 'Gerenciador de Anúncios da Meta'], ['https://claude.ai/', 'Claude — onde conectar a conta']],
  },
  'grupo-de-ofertas': {
    titulo1: 'Comissão só existe quando alguém compra pelo seu link.',
    intro: 'Aqui a promessa muda: <b>nada de “postando sozinho sem tomar ban”</b> — os termos do WhatsApp proíbem mensagem automática em massa fora do autorizado e nenhuma ferramenta garante número vivo. O método honesto é grupo de <b>quem pediu para entrar</b>, oferta escolhida a dedo com o seu link, mensagem pronta e <b>envio seu</b>. A conta é aberta: membros × cliques × conversão × ticket × taxa, menos cancelamento.',
    cena: `<div class="g2-cena-fluxo"><span class="g2-cartao">${logo('whatsapp.svg', 'WhatsApp')}<b>Grupo com opt-in</b><small>teto de 1.024 membros</small><span class="ok">quem pediu para entrar</span></span>${seta}<span class="g2-balao">Achado de hoje com o meu link de afiliado 👇</span>${seta}<span class="g2-cartao">${logo('pix.svg', 'Pix')}<b>Comissão</b><small>só quando compra pelo link</small></span></div>`,
    ganho: 'Rotina de 3 ofertas boas por dia para um grupo que pediu para estar lá — e a fórmula aberta para você saber se está ganhando antes de gastar com tráfego.',
    custo: 'Começa a <b>R$ 0</b>. Amazon paga <b>7–13%</b> por categoria; Shopee paga por produto, com <b>mínimo de R$ 10</b> para receber e primeiras comissões podendo levar <b>até 60 dias</b>. Anúncio para encher o grupo só entra depois da primeira comissão cair.',
    risco: 'Número dedicado com automação continua tendo risco de bloqueio — dito na cara, nunca “sem ban”. Tráfego pago antes da comissão provada é gasto, não investimento.',
    rotas: { celular: 'Rotina manual de 3 ofertas/dia no celular já é a rota inteira.', pc_gratis: 'Coleta e mensagem prontas no computador; o envio continua seu.', pc_investindo: 'Páginas de entrada e anúncio — só depois da primeira comissão, com custo dito antes.' },
    erro: '<b>Erro comum:</b> encher o grupo com anúncio antes de provar que o grupo compra. Primeiro comissão com gente de graça; depois, e só depois, tráfego.',
    materiais: [['https://associados.amazon.com.br/', 'Amazon Associados — comissão por categoria'], ['https://affiliate.shopee.com.br/', 'Shopee Afiliados — regras e prazos'], ['https://business.whatsapp.com/', 'WhatsApp Business — grupo e listas com opt-in']],
  },
  'pagina-de-vendas': {
    titulo1: 'Página sem visita não vende. Página lenta perde quem chegou.',
    intro: 'O método monta a página com <b>uma frase de oferta, prova real e botão de WhatsApp na primeira tela</b> — e diz de onde vem o visitante: anúncio, Maps, WhatsApp ou orgânico. Velocidade importa sem virar fetiche: <b>53% das visitas no celular são abandonadas se a página passa de 3 segundos</b> (Google/DoubleClick). A meta honesta é <b>90+ no celular e conteúdo principal até 2,5s</b>, não nota 100 a qualquer custo.',
    cena: `<div class="g2-cena-fluxo"><span class="g2-cartao"><b>Uma frase de oferta</b><small>o que é, para quem, quanto custa</small></span>${seta}<span class="g2-cartao"><b>Página no celular</b><small>prova real + preço</small><span class="ok">WhatsApp na 1ª tela</span></span>${seta}<span class="g2-cartao"><span class="g2-num">90+</span><small>no celular, medida de verdade</small></span></div>`,
    ganho: 'Link no ar que você manda no WhatsApp, põe no Maps e usa no anúncio — medido no celular de verdade, não só no teste bonito.',
    custo: 'Publicar começa a <b>R$ 0</b>. Domínio próprio é o primeiro gasto, opcional, quando a página já recebe visita.',
    risco: 'Nota 100 não é sinônimo de venda, e 0,1s mais rápido associou +8,4% de conversão em marcas grandes de varejo (Deloitte/Google) — direção provada, não promessa para negócio local.',
    rotas: { celular: 'Gerador da Drive no celular: frase, prova e botão, link no ar.', pc_gratis: 'Agente monta e publica de graça a partir da sua ficha.', pc_investindo: 'Domínio próprio + teste de duas versões da oferta.' },
    erro: '<b>Erro comum:</b> caçar nota 100 tirando prova e imagem que vendem. 90+ com oferta clara e botão visível vende mais que 100 vazio.',
    materiais: [['https://pagespeed.web.dev/', 'PageSpeed Insights — medir no celular'], ['https://pages.github.com/', 'GitHub Pages — publicar de graça'], ['https://business.whatsapp.com/', 'WhatsApp Business — link direto para conversa']],
  },
  'carrosseis': {
    titulo1: 'Carrossel é formato de consulta: ele faz a pessoa salvar e voltar.',
    intro: 'Em 21,3 milhões de posts (Socialinsider, out/2025–mar/2026), o carrossel teve a <b>maior mediana de salvamentos: 37</b>, contra 35 de Reels e 10 de imagem, e a maior taxa de engajamento, <b>0,55%</b>. Reels ganha em comentários e envios. Ou seja: carrossel não é máquina de alcance, é <b>conteúdo que a pessoa guarda</b> — e o método aqui é 1 carrossel salvável por semana a partir da <b>dor que seu cliente já te pergunta</b>, ligando salvamento a conversa no WhatsApp. Automação da manhã sai do centro; modelar estrutura não é copiar o post do concorrente.',
    cena: `<div class="g2-cena-fluxo"><span class="g2-slides"><span class="g2-slide">O erro que te custa cliente</span><span class="g2-slide">Passo 1 · 2 · 3</span><span class="g2-slide">Chama no WhatsApp</span></span>${seta}<span class="g2-cartao"><span class="g2-num">37</span><small>salvamentos (mediana) por carrossel</small><span class="ok">salvou, voltou, chamou</span></span></div>`,
    ganho: 'Um carrossel por semana que responde a pergunta real do seu cliente — gancho, passo a passo e chamada para o WhatsApp — medindo salvamentos que viram conversa.',
    custo: 'Começa a <b>R$ 0</b> com texto e arte no app. Volume e agendamento são a rota de quem investe, com custo das ferramentas dito antes — sem empilhar 6 ferramentas para postar.',
    risco: 'Copiar o viral do concorrente não é método e publicação automática tem termo e limite da plataforma. Postagem final é sua, com o seu ok.',
    rotas: { celular: 'Texto e arte no app, postagem sua. Rota inteira no celular.', pc_gratis: 'Pesquisa de tema + rascunho assistido no computador.', pc_investindo: 'Volume e agendamento, custo dito antes.' },
    erro: '<b>Erro comum:</b> medir carrossel por alcance e desistir. Meça salvamento e conversa gerada — é para isso que o formato serve.',
    materiais: [['https://www.socialinsider.io/social-media-benchmarks/instagram-engagement-report', 'Socialinsider — benchmark de 21,3 milhões de posts'], ['https://business.whatsapp.com/', 'WhatsApp Business — para onde o carrossel chama']],
  },
};
export const ehGrupo2 = (jornadaId) => Object.hasOwn(GRUPO2, jornadaId);

// Correção pontual por etapa onde o título/passos antigos prometiam demais.
const CORRECAO = {
  'grupo-de-ofertas-1-3': 'Nesta etapa a promessa antiga (“sem tomar ban”) foi substituída: envio seu, grupo com opt-in e risco dito na cara. Automação em número dedicado não garante número vivo.',
  'pagina-de-vendas-3-2': 'Meta corrigida: 90+ no celular e conteúdo principal até 2,5s. Nota 100 tirando prova que vende é prejuízo, não qualidade.',
  'carrosseis-1-1': 'Modelar a estrutura do que salvou bem não é copiar o post: tema, exemplos e voz são seus, a partir da dor do seu cliente.',
  'atendimento-whatsapp-1-1': 'Rota principal corrigida para a API oficial. QR só em número de teste, nunca no número principal do negócio.',
  'venda-sites-locais-1-4': 'Abordagem uma a uma, no número de trabalho, para alvo quente. Mensagem em massa derruba número e queima a cidade.',
  'anuncios-com-ia-2-3': 'Os 5 precisam ser diferentes de verdade: variação parecida conta como um criativo só no Andromeda. Teste com teto de 1/3 do ticket por 2 dias.',
};

const ROTA_NOME = { celular: 'Só tenho celular', pc_gratis: 'Tenho computador e não quero gastar', pc_investindo: 'Tenho computador e topo investir' };

function telas(j, m, rota) {
  const g = GRUPO2[j.id];
  const c = m.conteudo || {};
  const correcao = CORRECAO[m.id];
  const passos = (c.passos || []).map((p, k) => `<li class="av-passo"><div>
      <h3>Passo ${k + 1}</h3><p class="av-legenda">${md(p.texto)}</p>
      ${p.comando ? `<div class="av-terminal">${esc(p.comando)}</div>${copiar(p.comando, 'o comando')}` : ''}
      ${p.prompt ? `<div class="av-terminal">${esc(p.prompt)}</div>${copiar(p.prompt, 'o pedido')}` : ''}
      ${p.como_saber ? `<p class="av-legenda"><b>Deu certo quando:</b> ${md(p.como_saber)}</p>` : ''}
    </div></li>`).join('');
  return [
    { rotulo: 'Entender e decidir', titulo: g.titulo1, corpo: `
      ${g.cena}
      <p class="av-legenda">${g.intro}</p>
      <h3>Esta etapa: ${esc(m.titulo)}</h3>
      <p class="av-legenda">${md(m.resultado || '')}</p>
      ${correcao ? `<div class="av-alerta"><span class="tri">${icone('triangle-alert')}</span><span><b>Correção aplicada:</b> ${esc(correcao)}</span></div>` : ''}
      <h3>Sua rota, pelo seu perfil</h3>
      <div class="av-opcoes" role="group" aria-label="Escolha a sua situação">
        ${Object.keys(ROTA_NOME).map((r) => `<button type="button" class="av-opcao g2-rota" data-rota="${r}" aria-pressed="${rota === r}"><span><b>${ROTA_NOME[r]}</b><small>${esc(g.rotas[r])}</small></span></button>`).join('')}
      </div>
      <div class="av-fatos" aria-label="Ganho, custo e risco">
        ${fato('Você ganha', g.ganho)}${fato('Quanto custa', g.custo)}${fato('Limite e risco', g.risco)}
      </div>
      <p class="av-dica">${icone('lightbulb')} <b>Dica de dentro:</b> decida pelo número desta página, não pela promessa. Se o custo ou o risco não fecha para você hoje, troque a rota acima — a etapa continua a mesma.</p>` },
    { rotulo: 'Executar e conferir', titulo: `Agora é fazer: ${m.titulo}`, corpo: `
      <p class="av-legenda">Siga os passos na ordem, na rota que você escolheu. Cada comando e pedido tem botão de copiar, e cada passo diz como saber que deu certo.</p>
      <ol class="av-passos">${passos || '<li class="av-passo"><div><p class="av-legenda">Execute o resultado desta etapa e confira pelo checklist abaixo.</p></div></li>'}</ol>
      <div class="av-alerta"><span class="tri">${icone('triangle-alert')}</span><span>${g.erro}</span></div>
      <div class="av-check"><b>Deu certo quando:</b><ul>
        <li>${md(c.como_saber || m.resultado || 'O resultado desta etapa está pronto e conferido por você.')}</li>
        <li>Você sabe quanto custou (ou que foi R$ 0) e qual é o limite desta rota.</li>
        <li>Nada foi enviado, publicado ou gasto sem o seu ok.</li></ul></div>` },
  ];
}

function materiais(j, m) {
  const g = GRUPO2[j.id];
  const c = m.conteudo || {};
  const copiaveis = (c.passos || []).flatMap((p) => [p.comando, p.prompt].filter(Boolean));
  return `<div class="av-materiais">
    <section class="av-cena"><h2>Links oficiais desta jornada</h2>
      <ul class="av-links">${g.materiais.map(([href, t]) => `<li><a href="${href}" target="_blank" rel="noopener">${esc(t)}</a></li>`).join('')}</ul>
      ${m.fonte ? `<p class="av-legenda"><b>Fonte desta etapa:</b> ${esc(m.fonte)}</p>` : ''}</section>
    ${copiaveis.length ? `<section class="av-cena"><h2>Para copiar e colar</h2>${copiaveis.map((t) => `<div class="av-terminal">${esc(t)}</div>${copiar(t, 'isto')}`).join('')}</section>` : ''}
    <section class="av-cena"><h2>Se travar</h2><p class="av-legenda">${g.erro} Volte à página 1, confira custo e rota, e só avance com o passo anterior conferido.</p></section></div>`;
}

export function fluxoGrupo2HTML(j, m) {
  return `${CSS}<section class="av" data-g2="${esc(m.id)}" aria-label="${esc(m.titulo)}">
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

export function montarGrupo2(raiz, j, m, sinal) {
  const el = raiz.querySelector(`[data-g2="${m.id}"]`);
  if (!el) return;
  let rota = rotaDoPerfil(); let i = 0; let aba = 'passos';
  const corpo = el.querySelector('[data-av-corpo]');
  function desenhar() {
    const ts = telas(j, m, rota);
    el.querySelector('[data-av-barra]').style.width = `${(i + 1) / ts.length * 100}%`;
    el.dataset.pagina = aba === 'passos' ? String(i + 1) : 'aba';
    el.querySelector('.av-barra').setAttribute('aria-valuenow', String(i + 1));
    el.querySelector('[data-av-conta]').textContent = aba === 'passos' ? `Página ${i + 1} de ${ts.length} · ${ts[i].rotulo}` : '';
    el.querySelector('[data-av-voltar]').disabled = aba !== 'passos' || i === 0;
    el.querySelector('[data-av-avancar]').textContent = aba !== 'passos' ? 'Voltar ao passo a passo' : i === ts.length - 1 ? 'Concluir a etapa' : 'Ir para a execução';
    el.querySelectorAll('[data-av-aba]').forEach((b) => b.setAttribute('aria-selected', String(b.dataset.avAba === aba)));
    if (aba === 'materiais') corpo.innerHTML = materiais(j, m);
    else if (aba === 'anotacoes') {
      const salvo = C.lembrado(`anotacao-${m.id}`) || '';
      corpo.innerHTML = `<section class="av-cena"><h2>Suas anotações</h2>
        <p class="av-legenda">Anote preço, link, número ou onde você parou. Fica salvo neste aparelho, só para você.</p>
        <textarea data-av-nota rows="5" style="width:100%;border:2px solid #e2def0;border-radius:14px;padding:12px;font:inherit" placeholder="O que você quer lembrar desta etapa?">${esc(salvo)}</textarea></section>`;
      corpo.querySelector('[data-av-nota]').addEventListener('input', (e) => C.lembrar(`anotacao-${m.id}`, e.target.value));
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
        C.lembrar(`grupo2-${m.id}-feita`, true);
        corpo.innerHTML = `<article class="av-cena"><h2>Etapa concluída. ${icone('party-popper')}</h2>
          <p class="av-legenda">${md(m.resultado || '')} Você fez na rota da sua situação, com custo e risco ditos antes — esse é o padrão daqui para frente.</p>
          <p class="av-dica">${icone('lightbulb')} <a href="#/jornada/${esc(j.id)}">Voltar ao mapa da jornada e seguir para a próxima etapa</a>.</p></article>`;
        el.querySelector('[data-av-barra]').style.width = '100%';
        el.querySelector('[data-av-conta]').textContent = 'Página 2 de 2 · concluída';
      }
    }
  }, { signal: sinal });
  desenhar();
}
