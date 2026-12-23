// Jornadas refeitas no flow alinhado: cena visual integrada, legenda curta,
// essencial na tela (problema, ganho, como faz, custo, limite). Sem status interno.
import { esc } from '../ui.js?v=202612232200';
import * as C from '../conta.js?v=202612232200';
import * as D from '../dados.js?v=202612232200';
const A = '../assets/midia/aula-visual/';
let cache = null;
export async function carregarJornadasNovas() {
  if (!cache) {
    const [d, design] = await Promise.all([D.json('jornadas-novas'), D.json('cenas-metodos').catch(() => ({ cenas: [] }))]);
    const cenas = new Map((design.cenas || []).map((c) => [c.id, c]));
    cache = new Map();
    for (const j of d.jornadas) for (const i of j.ilhas) for (const m of i.missoes) {
      if (cenas.has(m.id)) m.design = cenas.get(m.id);
      cache.set(m.id, m);
    }
  }
  return cache;
}
export const ehJornadaNova = (id) => id !== 'claude-do-zero';
const logoNome = (f) => ({ 'claude-icon-rounded.svg':'Claude','gemini-icon.png':'Gemini','meta.svg':'Meta','googlemaps.svg':'Google Maps','supabase.svg':'Supabase','cloudflare.svg':'Cloudflare','github.png':'GitHub','opencode-logo.svg':'OpenCode','higgsfield.png':'Higgsfield','google.svg':'Google','omniroute-logo.svg':'OmniRoute','obsidian.svg':'Obsidian','telegram.svg':'Telegram','expo.png':'Expo','openbot.png':'OpenBot','antigravity-icon.svg':'Antigravity','remotion.png':'Remotion','stripe.svg':'Stripe','whatsapp.svg':'WhatsApp','pix.svg':'Pix','antigravity-icon.png':'Antigravity','omniroute-logo.png':'OmniRoute' }[f] || '');

// Cor da cena = cor do elemento integrado nela (logo oficial/objeto/resultado).
// Drive (lima/roxo) fica so na estrutura: barra, aba ativa, numero do passo.
const COR_LOGO = {
  'claude-icon-rounded.svg':['#c15f3c','#faf0eb','#8a3b22'],       // Claude: argila Anthropic
  'gemini-icon.png':['#1a73e8','#e8f0fe','#174ea6'],                // Gemini: azul Google
  'antigravity-icon.svg':['#4285f4','#e8f0fe','#1a56c4'],           // Antigravity: azul Google
  'meta.svg':['#0082fb','#e5f2ff','#0057b8'],                       // Meta: azul
  'googlemaps.svg':['#ea4335','#fce8e6','#a50e0e'],                 // Maps: vermelho do pin
  'supabase.svg':['#1f9d63','#e6f7ef','#116b42'],                   // Supabase: verde da marca
  'cloudflare.svg':['#f6821f','#fef0e0','#9a4a00'],                 // Cloudflare: laranja
  'github.png':['#24292f','#eef0f2','#24292f'],                     // GitHub: preto
  'opencode-logo.svg':['#111111','#f0f0f0','#111111'],              // OpenCode: preto/branco
  'higgsfield.png':['#86b800','#f7ffe0','#4a6600'],                 // Higgsfield: lima proprio dele
  'google.svg':['#4285f4','#e8f0fe','#1a56c4'],
  'omniroute-logo.svg':['#20211c','#f0f0ea','#20211c'],             // OmniRoute: preto do icone
  'obsidian.svg':['#7c3aed','#f1eafd','#5b21b6'],                   // Obsidian: roxo da marca
  'telegram.svg':['#229ed9','#e5f4fb','#14719e'],                   // Telegram: azul
  'expo.png':['#000014','#ececf1','#000014'],                       // Expo: preto azulado
  'openbot.png':['#9333ea','#f6efff','#6b21a8'],                    // OpenBot: lilas do icone
  'remotion.png':['#0b84f3','#e6f2fe','#075ea8'],                   // Remotion: azul
  'stripe.svg':['#635bff','#efeeff','#4338ca'],                     // Stripe: roxo da marca
  'whatsapp.svg':['#128c4a','#e6f7ee','#075e54'],
  'pix.svg':['#0e9f8a','#e4f6f2','#0b6e5f'],
  'antigravity-icon.png':['#4285f4','#e8f0fe','#1a56c4'],
  'omniroute-logo.png':['#20211c','#f0f0ea','#20211c'],
};
const COR_TEMA = [ // objeto/resultado da cena, quando nao ha logo mandando
  [/whatsapp/i,['#128c4a','#e6f7ee','#075e54']],
  [/\bpix\b/i,['#0e9f8a','#e4f6f2','#0b6e5f']],
  [/an[uú]ncio|meta|criativo/i,['#0082fb','#e5f2ff','#0057b8']],
  [/maps|local|bairro|rua/i,['#ea4335','#fce8e6','#a50e0e']],
  [/v[ií]deo|filme|motion|reels|take/i,['#e11d48','#fff0f3','#9f1239']],
  [/jogo|game/i,['#ea580c','#fff3e8','#9a3412']],
  [/crm|lead|cliente/i,['#2563eb','#e8effe','#1e40af']],
  [/comiss[aã]o|dinheiro|pre[cç]o|venda|cobr|fatura|receita/i,['#1e7a34','#eaf6ec','#14532d']],
  [/scraping|pesquisa|lista|garimpo/i,['#0891b2','#e6f6fa','#155e75']],
  [/contrato|documento|proposta/i,['#b45309','#fdf3e3','#92400e']],
  [/agenda|calend[aá]rio|hor[aá]rio/i,['#dc2626','#fdecec','#991b1b']],
  [/loja|produto|oferta|grupo/i,['#ea580c','#fff3e8','#9a3412']],
  [/automa|rotina|plant[aã]o/i,['#d97706','#fdf4e0','#92400e']],
  [/site|p[aá]gina|landing/i,['#0369a1','#e6f3fa','#075985']],
  [/app|celular/i,['#111827','#eef0f3','#111827']],
];
const COR_TIPO = {fluxo:['#0369a1','#e6f3fa','#075985'],chat:['#0284c7','#e8f6fc','#075985'],automacao:['#d97706','#fdf4e0','#92400e'],video:['#e11d48','#fff0f3','#9f1239'],loja:['#ea580c','#fff3e8','#9a3412'],funil:['#ea580c','#fff3e8','#9a3412'],grade:['#475569','#eef1f5','#334155'],'antes-depois':['#0f766e','#e6f5f2','#115e59'],numero:['#b45309','#fdf3e3','#92400e'],mapa:['#ea4335','#fce8e6','#a50e0e'],documento:['#b45309','#fdf3e3','#92400e'],calendario:['#dc2626','#fdecec','#991b1b']};

const COR_JORNADA = [ // contexto da jornada quando a cena nao tem logo mandando
  [/^atendimento-whatsapp/,['#128c4a','#e6f7ee','#075e54']],
  [/^anuncios-com-ia/,['#0082fb','#e5f2ff','#0057b8']],
  [/^video-e-motion/,['#e11d48','#fff0f3','#9f1239']],
  [/^carrosseis/,['#e1306c','#fdeef4','#9d174d']],       // Instagram
  [/^venda-sites-locais/,['#ea4335','#fce8e6','#a50e0e']], // Maps/local
  [/^grupo-de-ofertas/,['#ea580c','#fff3e8','#9a3412']],
  [/^crie-seu-jogo/,['#ea580c','#fff3e8','#9a3412']],
  [/^pagina-de-vendas/,['#0369a1','#e6f3fa','#075985']],
  [/^engenharia-de-ia/,['#334155','#eef1f5','#1e293b']],
];
function corCena(m) {
  const els = m.cena.elementos || [];
  const logos = els.map((e) => e.logo).filter(Boolean);
  const principal = logos.find((l) => l !== 'claude-icon-rounded.svg');
  if (principal && COR_LOGO[principal]) return COR_LOGO[principal];
  for (const [re, cor] of COR_JORNADA) if (re.test(m.id || '')) return cor;
  if (logos[0] && COR_LOGO[logos[0]]) return COR_LOGO[logos[0]];
  const texto = `${m.titulo} ${els.map((e) => e.rotulo).join(' ')} ${m.cena.resultadoVisual || ''}`;
  for (const [re, cor] of COR_TEMA) if (re.test(texto)) return cor;
  return COR_TIPO[m.cena.tipo] || COR_TIPO.fluxo;
}
const no = (e, k) => `<figure class="jn-no" style="--d:${k * 130}ms">${e.logo ? `<img class="jn-logo" src="${A}${esc(e.logo)}" alt="${esc(logoNome(e.logo))}" loading="lazy">` : `<img class="jn-ic" src="${A}icones/${esc(e.icone || 'sparkles')}.svg" alt="" aria-hidden="true">`}<figcaption>${esc(e.rotulo)}${e.logo && logoNome(e.logo) && !e.rotulo.toLowerCase().includes(logoNome(e.logo).toLowerCase()) ? `<small>${esc(logoNome(e.logo))}</small>` : ''}</figcaption></figure>`;
const cena = (m) => {
  if (m.design) return cenaMetodo(m);
  const els = m.cena.elementos || [];
  const setas = ['fluxo','chat','automacao','video','loja','funil'].includes(m.cena.tipo);
  const corpo = els.map((e, k) => `${k && setas ? '<span class="jn-seta" aria-hidden="true">→</span>' : ''}${no(e, k)}`).join('');
  const [cena, tint, ink] = corCena(m);
  return `<div class="jn-cena jn-${esc(m.cena.tipo)}" style="--cena:${cena};--cena-tint:${tint};--cena-ink:${ink}" aria-label="Cena da etapa"><div class="jn-nos">${corpo}</div>
    <div class="jn-resultado"><img src="${A}icones/badge-check.svg" alt="" aria-hidden="true"><span><small>Resultado</small><b>${esc(m.cena.resultadoVisual)}</b></span></div></div>`;
};

const LOGO_SPEC = { WhatsApp:'whatsapp.svg', Claude:'claude-icon-rounded.svg', Meta:'meta.svg', OpenBot:'openbot.png', Expo:'expo.png', Obsidian:'obsidian.svg', Google:'google.svg', GitHub:'github.png', 'Google Maps':'googlemaps.svg', OmniRoute:'omniroute-logo.svg', Gemini:'gemini-icon.png', Higgsfield:'higgsfield.png', Cloudflare:'cloudflare.svg', Pix:'pix.svg', Supabase:'supabase.svg', Antigravity:'antigravity-icon.svg', OpenCode:'opencode-logo.svg', Telegram:'telegram.svg', Stripe:'stripe.svg', Remotion:'remotion.png', Instagram:'instagram.svg', TikTok:'tiktok.svg', YouTube:'youtube.svg', X:'x.svg', Reddit:'reddit.svg', Shopee:'shopee.svg', Pexels:'pexels.svg', Netlify:'netlify.svg', Umami:'umami.svg' };
const logoSpec = (nome) => {
  if (!nome || /nenhum|sem logo/i.test(nome)) return '';
  const f = LOGO_SPEC[nome];
  return f ? `<img class="jm-logo" src="${A}${f}" alt="${esc(nome)}">` : '';
};
const prop = (e) => `<span class="jm-prop">${e.logo ? `<img src="${A}${esc(e.logo)}" alt="${esc(logoNome(e.logo))}">` : `<img src="${A}icones/${esc(e.icone || 'sparkles')}.svg" alt="" aria-hidden="true">`}<b>${esc(e.rotulo)}</b></span>`;
function cenaMetodo(m) {
  const d = m.design;
  const els = [...new Map((m.cena.elementos || []).map((e) => [`${e.logo || e.icone}|${e.rotulo}`, e])).values()];
  let [cena, tint, ink] = corCena(m);
  if (d.logoPrincipal === 'Instagram') [cena, tint, ink] = ['#e1306c', '#fdeef4', '#9d174d'];
  if (/^#[0-9a-f]{6}$/i.test(d.corAssunto || '')) cena = d.corAssunto;
  const logo = logoSpec(d.logoPrincipal);
  const textoCena = `${m.titulo} ${d.objetoHeroi} ${d.entrada} ${d.resultadoVisivel}`.toLowerCase();
  const variante = /imagem|foto|vaga/.test(textoCena) ? 1 : /celular|link público|fora do wi-fi/.test(textoCena) ? 2 : 0;
  const cap = (t) => esc(t.charAt(0).toUpperCase() + t.slice(1));
  const icone = (e) => e.logo
    ? `<img src="${A}${esc(e.logo)}" alt="${esc(logoNome(e.logo))}">`
    : `<img src="${A}icones/${esc(e.icone || 'sparkles')}.svg" alt="" aria-hidden="true">`;
  const no = (e, k) => `<span class="jm-no" style="--d:${k * 0.14}s">${icone(e)}<b>${esc(e.rotulo)}</b></span>`;
  const props = `<div class="jm-props">${els.map(prop).join('')}</div>`;
  const entrada = `<span class="jm-chip jm-chip-entrada">${cap(d.entrada)}</span>`;
  const resultado = `<span class="jm-chip jm-chip-resultado">${cap(d.resultadoVisivel)}</span>`;
  const fluxo = `<div class="jm-fluxo">${entrada}${els.map((e, k) => `<span class="jm-seta" aria-hidden="true">↓</span>${no(e, k)}`).join('')}<span class="jm-seta" aria-hidden="true">↓</span>${resultado}</div>`;
  const barras = `<div class="jm-barras">${els.map((e, k) => `<span class="jm-barra" style="--w:${94 - k * 15}%;--d:${k * 0.13}s">${icone(e)}<b>${esc(e.rotulo)}</b></span>`).join('')}</div>${resultado}`;
  const comparacao = `<div class="jm-vs"><div class="jm-lado jm-lado-a"><small>Antes</small><p>${cap(d.entrada)}</p>${els.slice(0, 2).map(prop).join('')}</div><span class="jm-vs-selo">×</span><div class="jm-lado jm-lado-b"><small>Depois</small><p>${cap(d.resultadoVisivel)}</p>${els.slice(2).map(prop).join('')}</div></div>`;
  const conversa = `<div class="jm-fone jm-chat">${entrada}${els.map((e, k) => `<span class="jm-balao${k % 2 ? ' jm-balao-eu' : ''}" style="--d:${k * 0.16}s">${icone(e)}<b>${esc(e.rotulo)}</b></span>`).join('')}${resultado}</div>`;
  const tela = (extra = '') => `<div class="jm-tela ${extra}"><span class="jm-tela-top"><i></i><i></i><i></i><em>${cap(d.entrada)}</em></span><span class="jm-tela-hero"></span><span class="jm-tela-linha larga"></span><span class="jm-tela-linha"></span>${props}<span class="jm-tela-botao"></span></div>${resultado}`;
  const documento = `<div class="jm-papel">${entrada}${els.map((e, k) => `<span class="jm-linha-doc" style="--d:${k * 0.13}s"><i>${k + 1}</i>${icone(e)}<b>${esc(e.rotulo)}</b><em>✓</em></span>`).join('')}${resultado}</div>`;
  const calendario = `<div class="jm-cal">${entrada}<div class="jm-grade">${Array.from({ length: 7 }, (_, k) => `<span class="${els[k % els.length] && k < els.length ? 'jm-dia-ativo' : ''}">${k + 1}</span>`).join('')}</div>${props}${resultado}</div>`;
  const mapa = `<div class="jm-mapa">${entrada}${els.map((e, k) => `<span class="jm-pino jm-pino-${k}" style="--d:${k * 0.18}s">${icone(e)}<b>${esc(e.rotulo)}</b></span>`).join('')}${resultado}</div>`;
  const fila = `<div class="jm-fila">${entrada}${els.map((e, k) => `<span class="jm-tarefa" style="--d:${k * 0.14}s">${icone(e)}<b>${esc(e.rotulo)}</b><em>${k === els.length - 1 ? 'pronto' : 'rodando'}</em></span>`).join('')}${resultado}</div>`;
  const trava = `<div class="jm-trava-cena"><span class="jm-cadeado" aria-hidden="true"></span>${props}${resultado}</div>`;
  const video = `<div class="jm-player"><span class="jm-play" aria-hidden="true"></span>${props}<span class="jm-timeline"><i></i></span></div>${resultado}`;
  const carrossel = `<div class="jm-slides">${els.map((e, k) => `<span class="jm-slide" style="--d:${k * 0.14}s"><small>${k + 1}/${els.length}</small>${icone(e)}<b>${esc(e.rotulo)}</b></span>`).join('')}</div>${resultado}`;
  const painel = `<div class="jm-painel">${entrada}<div class="jm-grafico">${els.map((e, k) => `<span style="--h:${42 + ((k * 23) % 48)}%;--d:${k * 0.12}s"><i></i><b>${esc(e.rotulo)}</b></span>`).join('')}</div>${resultado}</div>`;
  const terminal = `<div class="jm-terminal"><span class="jm-tela-top"><i></i><i></i><i></i></span>${els.map((e, k) => `<span class="jm-cmd" style="--d:${k * 0.16}s"><em>›</em>${icone(e)}<b>${esc(e.rotulo)}</b></span>`).join('')}${resultado}</div>`;

  const MARCAS = [['WhatsApp','whatsapp.svg',/whatsapp/i],['Instagram','instagram.svg',/instagram/i],['TikTok','tiktok.svg',/tiktok/i],['YouTube','youtube.svg',/youtube/i],['Reddit','reddit.svg',/reddit/i],['X','x.svg',/(?:reddit,\s*x|no x\b|do x\b)/i],['Meta','meta.svg',/\bmeta\b/i],['Claude','claude-icon-rounded.svg',/claude/i],['Gemini','gemini-icon.png',/gemini/i],['GitHub','github.png',/github/i],['Google Maps','googlemaps.svg',/google maps|\bmaps\b/i],['Google','google.svg',/\bgoogle\b/i],['Expo','expo.png',/\bexpo\b/i],['Supabase','supabase.svg',/supabase/i],['Cloudflare','cloudflare.svg',/cloudflare/i],['Obsidian','obsidian.svg',/obsidian/i],['OpenBot','openbot.png',/openbot/i],['Higgsfield','higgsfield.png',/higgsfield/i],['Remotion','remotion.png',/remotion/i],['Telegram','telegram.svg',/telegram/i],['Shopee','shopee.svg',/shopee/i],['Pexels','pexels.svg',/pexels/i],['Netlify','netlify.svg',/netlify/i],['Umami','umami.svg',/umami/i],['Pix','pix.svg',/\bpix\b/i],['Stripe','stripe.svg',/stripe/i],['Antigravity','antigravity-icon.svg',/antigravity/i],['OpenCode','opencode-logo.svg',/opencode/i],['OmniRoute','omniroute-logo.svg',/omniroute/i]];
  const textoMarcas = `${m.titulo} ${d.objetoHeroi} ${d.entrada} ${d.transformacao} ${d.resultadoVisivel} ${els.map((e)=>e.rotulo).join(' ')} ${m.legenda || ''}`;
  const EXEMPLOS = [['ZapFlow',/zapflow/i],['Mercado Livre',/mercado livre/i],['Amazon',/amazon/i],['Canva',/canva/i],['Last30Days',/last30days/i],['PageSpeed',/pagespeed|lighthouse/i]];
  const marcas = MARCAS.filter(([nome, , re]) => nome !== d.logoPrincipal && re.test(textoMarcas)).slice(0, 5);
  const exemplos = EXEMPLOS.filter(([, re]) => re.test(textoMarcas)).slice(0, 3);
  const faixaMarcas = (marcas.length || exemplos.length) ? `<div class="jm-marcas" aria-label="Ferramentas e exemplos citados nesta etapa">${marcas.map(([nome, arquivo]) => `<span><img src="${A}${arquivo}" alt="${esc(nome)}"><b>${esc(nome)}</b></span>`).join('')}${exemplos.map(([nome]) => `<span><b>${esc(nome)}</b></span>`).join('')}</div>` : '';
  const gramatica = {
    conversa: () => conversa, navegador: () => tela(variante === 1 ? 'jm-tela-imagens' : variante === 2 ? 'jm-tela-fone' : ''),
    painel: () => (variante === 0 ? painel : fluxo), documento: () => documento,
    calendario: () => calendario, mapa: () => mapa, funil: () => barras,
    video: () => video, carrossel: () => carrossel, loja: () => tela('jm-tela-loja'),
    app: () => conversa, jogo: () => painel, 'fila-bots': () => fila,
    cofre: () => trava, numero: () => (variante === 1 ? painel : barras),
    'antes-depois': () => comparacao, trava: () => trava, terminal: () => terminal,
  };
  const cenaHtml = (gramatica[d.composicao] || (() => fluxo))();
  const tratamento = ['painel','numero','funil','video','jogo','terminal'].includes(d.composicao) ? 'escuro' : ['antes-depois','documento'].includes(d.composicao) ? 'editorial' : ['conversa','app','carrossel'].includes(d.composicao) ? 'dispositivo' : ['navegador','loja'].includes(d.composicao) ? 'tela' : 'canvas';
  return `<div class="jn-cena jn-metodo jm-${esc(d.composicao)} jm-v${variante} jm-trat-${tratamento}" style="--cena:${cena};--cena-tint:${tint};--cena-ink:${ink}" aria-label="Cena do método">
    <div class="jm-top">${logo}<span>${cap(d.objetoHeroi)}</span></div>
    <div class="jm-palco">${cenaHtml}</div>${faixaMarcas}
  </div>`;
}

const fato = (r, t, aberto) => `<details class="jn-fato"${aberto ? ' open' : ''}><summary>${esc(r)}</summary><span>${esc(t)}</span></details>`;
const copiar = (t) => `<button type="button" class="jn-copiar" data-copiar="${esc(t)}">Copiar</button>`;
const CSS = `<style>
.jn{--ink:#17102b;--mut:#5c5570;--lima:#c6f542;--roxo:#5b3df0;display:grid;gap:14px}
.jn-barra{height:6px;border-radius:99px;background:rgba(127,120,160,.28);overflow:hidden}.jn-barra i{display:block;height:100%;background:var(--lima);border-radius:99px;transition:width .35s ease}
.jn-abas{display:flex;gap:6px;flex-wrap:wrap}.jn-abas button{border:1px solid rgba(127,120,160,.35);background:transparent;color:inherit;border-radius:99px;padding:7px 13px;font:inherit;font-size:.85rem;cursor:pointer}
.jn-abas button[aria-selected="true"]{background:var(--lima);color:#17102b;border-color:transparent;font-weight:700}
.jn-card{background:#fff;color:var(--ink);border-radius:22px;padding:18px 16px;display:grid;gap:13px;box-shadow:0 18px 40px rgba(10,4,40,.28)}
.jn-card h2{color:var(--ink);margin:0;font-size:1.42rem;line-height:1.12;letter-spacing:-.02em;max-width:20ch}
.jn-legenda{margin:0;color:var(--mut);line-height:1.45;max-width:58ch}
.jn-cena{position:relative;overflow:hidden;border-radius:22px;padding:16px 14px;background:var(--cena-tint);background:radial-gradient(120% 90% at 88% -10%,color-mix(in srgb,var(--cena) 18%,transparent),transparent 55%),linear-gradient(160deg,#fff,var(--cena-tint));border:1px solid color-mix(in srgb,var(--cena) 28%,#fff);display:grid;gap:14px}
.jn-nos{display:flex;flex-wrap:wrap;align-items:stretch;justify-content:center;gap:10px}
.jn-grade .jn-nos,.jn-calendario .jn-nos{display:grid;grid-template-columns:repeat(auto-fit,minmax(104px,1fr))}
.jn-antes-depois .jn-nos{display:grid;grid-template-columns:1fr 1fr}
.jn-antes-depois .jn-no:first-child{opacity:.62;filter:saturate(.4)}
.jn-antes-depois .jn-no:last-child{border-color:var(--cena);background:var(--cena-tint)}
.jn-numero .jn-no:first-child{background:#17102b;color:#fff}.jn-numero .jn-no:first-child figcaption{color:#fff}.jn-numero .jn-ic{filter:none}
.jn-mapa .jn-nos{background-image:linear-gradient(90deg,color-mix(in srgb,var(--cena) 16%,transparent) 1px,transparent 1px),linear-gradient(color-mix(in srgb,var(--cena) 16%,transparent) 1px,transparent 1px);background-size:34px 34px;border-radius:16px;padding:14px}
.jn-funil .jn-no{flex:1 1 100px}.jn-funil .jn-no:last-child{background:var(--cena-tint);border-color:var(--cena)}
.jn-no{margin:0;flex:1 1 104px;max-width:190px;background:#fff;border:2px solid #17102b;border-radius:18px;padding:13px 10px;display:grid;justify-items:center;align-content:center;gap:8px;text-align:center;box-shadow:0 12px 26px rgba(23,16,43,.12);animation:jn-rise .65s cubic-bezier(.22,1,.36,1) both;animation-delay:var(--d,0ms)}
.jn-no figcaption{font-weight:850;font-size:.86rem;line-height:1.3;display:grid;gap:2px;overflow-wrap:break-word;min-width:0}.jn-no small{color:var(--mut);font-weight:700}
.jn-logo{height:52px;max-width:82px;object-fit:contain}.jn-ic{width:40px;height:40px}
.jn-seta{align-self:center;font-weight:950;font-size:1.2rem;color:var(--cena);animation:jn-nudge 1.6s ease-in-out infinite}
.jn-resultado{display:flex;gap:11px;align-items:flex-start;background:#fff;border:1.5px solid color-mix(in srgb,var(--cena) 45%,#fff);border-radius:16px;padding:12px 14px;animation:jn-rise .65s .45s cubic-bezier(.22,1,.36,1) both}
.jn-resultado img{width:26px;height:26px;flex:none}.jn-resultado span{display:grid;gap:2px}.jn-resultado small{text-transform:uppercase;letter-spacing:.06em;font-weight:900;color:var(--cena-ink);font-size:.68rem}.jn-resultado b{line-height:1.4}
@keyframes jn-rise{from{opacity:0;transform:translateY(14px) scale(.98)}to{opacity:1;transform:none}}
@keyframes jn-nudge{50%{transform:translateX(4px)}}
.jn-fatos{display:grid;border:1.5px solid #e5e5e5;border-radius:16px;overflow:hidden}
.jn-fato{display:grid;grid-template-columns:104px 1fr;gap:10px;padding:10px 12px;background:#fafafa}.jn-fato+.jn-fato{border-top:1px solid #ececec}
.jn-fato span{color:var(--mut);line-height:1.45}
.jn-dica{background:#fff8d6;border:1.5px dashed #d9a400;color:#5c4300;border-radius:12px;padding:10px 12px;line-height:1.45;margin:0}
.jn-passos{display:grid;gap:14px;margin:0;padding:0;list-style:none;counter-reset:jnp}
.jn-passo{display:grid;grid-template-columns:34px 1fr;gap:12px}.jn-passo::before{counter-increment:jnp;content:counter(jnp);width:34px;height:34px;border-radius:50%;background:#17102b;color:var(--lima);font-weight:900;display:grid;place-items:center}
.jn-passo>div{display:grid;gap:8px;min-width:0}.jn-passo h3{margin:5px 0 0;color:var(--ink)}
.jn-terminal{background:#14101f;color:#f5f5f4;border-radius:16px;padding:14px 16px;font-family:ui-monospace,Menlo,monospace;font-size:.88rem;line-height:1.6;overflow-x:auto;white-space:pre-wrap;word-break:break-word}
.jn-copiar{justify-self:start;background:#17102b;color:#c6f542;border:2px solid #17102b;font-weight:800;border-radius:99px;padding:9px 16px;cursor:pointer}
.jn-alerta{display:flex;gap:11px;background:#fff1f1;border:1.5px solid #e5484d;color:#6b1113;border-radius:14px;padding:12px 14px;line-height:1.45}
.jn-alerta img{width:24px;height:24px;flex:none}
.jn-check{background:#f2f9e2;border:1.5px solid #b9d97a;border-radius:14px;padding:13px 15px}.jn-check ul{margin:0;padding-left:20px;line-height:1.5}
.jn-nav{display:flex;justify-content:space-between;gap:10px;align-items:center}.jn-conta{font-size:.85rem;opacity:.75;text-align:center}
.jn-links{display:grid;gap:8px;margin:0;padding-left:20px;line-height:1.5}.jn-links a{color:var(--ink);font-weight:700;text-decoration-color:var(--lima);text-underline-offset:3px}
.jn-nota{width:100%;border:2px solid #e5e5e5;border-radius:14px;padding:12px;font:inherit;box-sizing:border-box}
@media(max-width:480px){.jn-fato{grid-template-columns:88px 1fr}.jn-no{flex-basis:92px;min-width:0}.jn-seta{display:none}}

.jm-marcas{display:flex;flex-wrap:wrap;gap:8px}
.jm-marcas span{display:flex;align-items:center;gap:7px;background:#fff;border:1px solid color-mix(in srgb,var(--cena) 28%,#fff);border-radius:99px;padding:6px 11px 6px 7px;font-size:.78rem}
.jm-marcas img{width:26px;height:26px;object-fit:contain}
.jn-metodo .jm-chip{font-size:.76rem;padding:6px 11px}

/* Etapa em 3–4 telas mobile: conteúdo inteiro, modelado para caber.
   Fatos em grade, execução em sequência abrível passo a passo. */
.jn-card{gap:11px;padding:16px 15px}
.jn-fatos{display:grid;grid-template-columns:1fr 1fr;gap:9px}
.jn-fato{background:#f7f6fb;border-radius:14px;padding:11px 12px;display:grid;gap:5px;align-content:start}
.jn-fato b{font-size:.72rem;text-transform:uppercase;letter-spacing:.06em;color:var(--mut)}
.jn-fato span{font-size:.88rem;line-height:1.42}
.jn-dica{font-size:.88rem;line-height:1.42}
.jn-passos{gap:10px}
.jn-passo details{background:#f7f6fb;border-radius:14px;padding:11px 13px;display:grid;gap:8px}
.jn-passo summary{font-weight:700;font-size:.98rem;line-height:1.35;cursor:pointer;list-style:none}
.jn-passo summary::-webkit-details-marker{display:none}
.jn-passo summary::after{content:"＋";float:right;color:var(--mut);font-weight:800}
.jn-passo details[open] summary::after{content:"−"}
.jn-passo .jn-legenda{font-size:.9rem;line-height:1.45;margin-top:8px}
.jn-terminal{font-size:.8rem;line-height:1.5;padding:11px 12px;margin-top:8px;max-height:220px;overflow:auto}
.jn-alerta,.jn-check{font-size:.88rem;line-height:1.42;padding:11px 13px}
.jn-check ul{line-height:1.42}
@media(max-width:480px){.jn-fatos{grid-template-columns:1fr 1fr}}
@media(prefers-reduced-motion:reduce){.jn *{animation:none!important;transition:none!important}}

/* Tipografia padrao unica (Pedro 22/12): Bricolage 800 so titulo/resultado;
   DM Sans 400/500/700 no resto. Sem peso sintetizado grosso. */
.jn{font-family:var(--drive-font-body)}
.jn-card h2{font-family:var(--drive-font-display);font-weight:800;font-size:1.375rem;line-height:1.15}
.jn-legenda{font-size:.97rem;line-height:1.5;font-weight:400}.jn-legenda b{font-weight:700}
.jn-no figcaption{font-weight:500;font-size:.86rem}.jn-no small{font-weight:500;font-size:.75rem}
.jn-resultado small{font-weight:700}.jn-resultado b{font-weight:500}
.jn-fato b{font-weight:700;font-size:.88rem}.jn-fato span{font-size:.94rem}
.jn-dica{font-size:.92rem}.jn-dica b{font-weight:700}
.jn-passo h3{font-family:var(--drive-font-body);font-weight:700;font-size:1.0625rem}
.jn-passo::before{font-weight:700}.jn-copiar{font-weight:700}.jn-links a{font-weight:500}
.jn-abas button[aria-selected="true"]{font-weight:700}
.jn-seta{font-weight:700}.jn-check b{font-weight:700}.jn-alerta b{font-weight:700}
/* Sem molde de cards: cena e respiro de cor, elemento solto com rotulo,
   resultado e fatos em linhas. Card so onde ele e o elemento (grade,
   antes/depois, documento, video). */
.jn-cena{border:0;border-radius:20px;padding:18px 12px 14px}
.jn-no{background:transparent;border:0;box-shadow:none;border-radius:0;padding:6px 4px}
.jn-no .jn-ic{width:44px;height:44px;padding:11px;box-sizing:border-box;background:#fff;border-radius:50%;box-shadow:0 6px 16px rgba(23,16,43,.10)}
.jn-logo{height:48px}
.jn-resultado{background:transparent;border:0;border-top:1px solid color-mix(in srgb,var(--cena) 35%,#fff);border-radius:0;padding:12px 4px 2px}
.jn-fatos{border:0;border-radius:0;overflow:visible}
.jn-fato{background:transparent;padding:9px 2px}.jn-fato+.jn-fato{border-top:1px solid #ececec}
.jn-grade .jn-no,.jn-calendario .jn-no{background:#fff;border:1px solid color-mix(in srgb,var(--cena) 22%,#fff);border-radius:14px;padding:12px 8px}
.jn-grade .jn-no .jn-ic,.jn-calendario .jn-no .jn-ic{background:var(--cena-tint);box-shadow:none}
.jn-antes-depois .jn-no{background:#fff;border:1px solid #e5e5e5;border-radius:16px;padding:14px 10px}
.jn-antes-depois .jn-no:last-child{border-color:var(--cena)}
.jn-documento .jn-no{background:#fff;border:0;border-top:3px solid var(--cena);border-radius:6px 14px 14px 6px;box-shadow:4px 4px 0 color-mix(in srgb,var(--cena) 18%,#fff);padding:14px 10px}
.jn-video .jn-no{background:linear-gradient(160deg,#2a1b52,#17102b);border-radius:16px;padding:16px 10px;color:#fff}
.jn-video .jn-no .jn-ic{background:transparent;box-shadow:none;filter:invert(1)}
.jn-video .jn-no small{color:#cfc9e8}
.jn-numero .jn-no:first-child{background:transparent;color:var(--ink)}
.jn-numero .jn-no:first-child figcaption{font-family:var(--drive-font-display);font-weight:800;font-size:1.05rem;color:var(--cena-ink)}
.jn-mapa .jn-no{background:#fff;border:1px solid color-mix(in srgb,var(--cena) 30%,#fff);border-radius:99px;padding:8px 12px;flex:none}
.jn-mapa .jn-no .jn-ic{width:30px;height:30px;padding:6px;box-shadow:none;background:var(--cena-tint)}
.jn-funil .jn-nos{display:grid;justify-items:center;gap:6px}
.jn-funil .jn-no{width:min(100%,320px);max-width:none;grid-template-columns:auto 1fr;justify-items:start;align-items:center;text-align:left;background:color-mix(in srgb,var(--cena) 14%,#fff);border-radius:12px;padding:8px 14px}
.jn-funil .jn-no .jn-ic{width:36px;height:36px;padding:8px}
.jn-funil .jn-no:nth-child(2){width:min(88%,282px);background:color-mix(in srgb,var(--cena) 24%,#fff)}
.jn-funil .jn-no:nth-child(3){width:min(76%,244px);background:color-mix(in srgb,var(--cena) 36%,#fff)}
.jn-funil .jn-no:nth-child(4){width:min(64%,206px);background:color-mix(in srgb,var(--cena) 48%,#fff)}
.jn-loja .jn-nos{display:grid}
.jn-loja .jn-no{max-width:none;grid-template-columns:auto 1fr;justify-items:start;align-items:center;text-align:left;border-bottom:1px dashed color-mix(in srgb,var(--cena) 35%,#fff);padding:10px 6px}
.jn-chat .jn-nos{justify-content:space-between}
.jn-chat .jn-no{flex:1 1 92px}

/* Cena do método — referência aprovada Claude/JARVIS/OmniRoute.
   Consistência: tipografia, card, logo e cor do assunto.
   Criatividade: gramática visual do método — fluxo com setas, A×B,
   gráfico, conversa, tela, documento, calendário, mapa, fila, player.
   AARRR/template/vitória são princípio de construção, nunca selo na tela. */
.jn-metodo{gap:10px;padding:15px 14px}
.jm-top{display:flex;align-items:center;gap:10px;font-weight:700;line-height:1.3;color:var(--ink);font-size:.95rem}
.jm-logo{width:40px;height:40px;object-fit:contain;flex:none}
.jm-instagram{width:40px;height:40px;flex:none;border-radius:12px;background:linear-gradient(45deg,#feda75,#fa7e1e,#d62976,#962fbf,#4f5bd5);position:relative}
.jm-instagram::before{content:"";position:absolute;inset:9px;border:3px solid #fff;border-radius:8px}
.jm-instagram::after{content:"";position:absolute;width:11px;height:11px;border:3px solid #fff;border-radius:50%;left:11px;top:11px;box-shadow:12px -6px 0 -5px #fff}
.jm-palco{display:grid;justify-items:center;gap:10px}
.jm-chip{max-width:94%;background:#fff;border:1px solid color-mix(in srgb,var(--cena) 30%,#fff);border-radius:99px;padding:7px 12px;font-size:.78rem;line-height:1.3;text-align:center;box-shadow:0 8px 20px rgba(23,16,43,.10);animation:jn-rise .55s cubic-bezier(.22,1,.36,1) both}
.jm-chip-resultado{border-color:var(--cena);background:color-mix(in srgb,var(--cena) 12%,#fff);font-weight:700;animation-delay:.32s}
.jm-props{display:flex;flex-wrap:wrap;gap:7px}
.jm-prop{display:flex;align-items:center;gap:6px;background:var(--cena-tint);border-radius:99px;padding:5px 9px 5px 6px;font-size:.74rem;line-height:1.25}
.jm-prop img,.jm-no img,.jm-balao img,.jm-linha-doc img,.jm-tarefa img,.jm-cmd img,.jm-slide img,.jm-pino img{width:22px;height:22px;object-fit:contain;flex:none}
@keyframes jm-pop{from{opacity:0;transform:translateY(12px) scale(.98)}to{opacity:1;transform:none}}
@keyframes jm-entra{from{opacity:0;transform:translateY(10px)}to{opacity:1;transform:none}}
/* fluxo: sequência com setas, nós alternando lado */
.jm-fluxo{display:grid;justify-items:center;gap:5px;width:100%}
.jm-seta{color:var(--cena);font-weight:900;line-height:1;animation:jm-desce 1.5s ease-in-out infinite}
@keyframes jm-desce{50%{transform:translateY(3px)}}
.jm-no{display:flex;align-items:center;gap:8px;background:#fff;border:2px solid var(--ink);border-radius:16px;padding:9px 13px;font-size:.84rem;line-height:1.3;box-shadow:0 10px 22px rgba(23,16,43,.12);animation:jm-entra .5s var(--d,0s) cubic-bezier(.22,1,.36,1) both;max-width:92%}
.jm-fluxo .jm-no:nth-of-type(odd){margin-right:34px}
.jm-fluxo .jm-no:nth-of-type(even){margin-left:34px}
/* A versus B */
.jm-vs{display:grid;grid-template-columns:1fr auto 1fr;align-items:stretch;gap:8px;width:100%}
.jm-lado{background:#fff;border-radius:18px;padding:12px;display:grid;gap:8px;align-content:start;animation:jm-entra .55s cubic-bezier(.22,1,.36,1) both}
.jm-lado-a{opacity:.78;filter:saturate(.45);border:1px solid #ddd9ea}
.jm-lado-b{border:2px solid var(--cena);background:color-mix(in srgb,var(--cena) 9%,#fff);animation-delay:.18s}
.jm-lado small{text-transform:uppercase;letter-spacing:.07em;font-size:.64rem;font-weight:800;color:var(--cena-ink)}
.jm-lado p{margin:0;font-size:.84rem;line-height:1.4;font-weight:600}
.jm-vs-selo{align-self:center;width:34px;height:34px;border-radius:50%;background:var(--ink);color:#fff;display:grid;place-items:center;font-weight:900;animation:jm-pop .5s .1s both}
/* gráfico de barras / funil */
.jm-barras{width:min(100%,308px);background:var(--ink);border-radius:22px;padding:18px 16px;display:grid;gap:10px;box-shadow:0 16px 32px rgba(23,16,43,.18);animation:jm-pop .6s .08s both}
.jm-barra{display:flex;align-items:center;gap:8px;width:var(--w);min-width:62%;background:color-mix(in srgb,var(--cena) 72%,#fff);border-radius:10px;padding:8px 10px;color:#17102b;font-size:.76rem;line-height:1.25;transform-origin:left;animation:jm-cresce .7s var(--d,0s) cubic-bezier(.22,1,.36,1) both}
.jm-barra img{width:20px;height:20px;object-fit:contain}
@keyframes jm-cresce{from{transform:scaleX(.25);opacity:.4}to{transform:none;opacity:1}}
.jm-funil .jm-barra{margin-inline:auto;text-align:center;justify-content:center}
/* painel com gráfico de colunas */
.jm-painel{display:grid;justify-items:center;gap:10px;width:100%}
.jm-grafico{width:min(100%,308px);background:#fff;border:2px solid var(--ink);border-radius:22px;padding:18px 14px 12px;display:flex;align-items:flex-end;gap:10px;min-height:168px;box-shadow:0 16px 32px rgba(23,16,43,.14)}
.jm-grafico span{flex:1;display:grid;justify-items:center;gap:7px;font-size:.68rem;line-height:1.25;text-align:center}
.jm-grafico i{display:block;width:100%;height:var(--h);min-height:34px;border-radius:10px 10px 4px 4px;background:linear-gradient(180deg,var(--cena),color-mix(in srgb,var(--cena) 45%,#fff));transform-origin:bottom;animation:jm-sobe .75s var(--d,0s) cubic-bezier(.22,1,.36,1) both}
@keyframes jm-sobe{from{transform:scaleY(.15);opacity:.4}to{transform:none;opacity:1}}
/* conversa / app no celular */
.jm-fone{width:min(88%,272px);background:#fff;border:2px solid var(--ink);border-radius:32px;padding:16px 14px;display:grid;gap:9px;box-shadow:0 16px 32px rgba(23,16,43,.16);animation:jm-pop .6s .08s both}
.jm-fone .jm-chip{justify-self:center}
.jm-balao{display:flex;align-items:center;gap:8px;background:var(--cena-tint);border-radius:18px 18px 18px 5px;padding:9px 12px;font-size:.82rem;line-height:1.35;max-width:92%;animation:jm-entra .5s var(--d,0s) both}
.jm-balao-eu{justify-self:end;background:color-mix(in srgb,var(--cena) 26%,#fff);border-radius:18px 18px 5px 18px}
/* navegador / loja / tela */
.jm-tela{width:min(100%,308px);background:#fff;border:2px solid var(--ink);border-radius:22px;padding:12px;display:grid;gap:9px;box-shadow:0 16px 32px rgba(23,16,43,.16);animation:jm-pop .6s .08s both}
.jm-tela-top{display:flex;align-items:center;gap:5px;font-size:.72rem;color:var(--mut)}
.jm-tela-top i{width:8px;height:8px;border-radius:50%;background:color-mix(in srgb,var(--cena) 55%,#ddd);flex:none}
.jm-tela-top em{font-style:normal;white-space:nowrap;overflow:hidden;text-overflow:ellipsis;background:#f3f1f8;border-radius:99px;padding:4px 9px;margin-left:4px}
.jm-tela-hero{display:block;height:58px;border-radius:14px;background:linear-gradient(135deg,var(--cena),color-mix(in srgb,var(--cena) 45%,#fff));position:relative;overflow:hidden}
.jm-tela-hero::after{content:"";position:absolute;inset:auto -20% -55% 35%;height:90px;border-radius:50%;background:rgba(255,255,255,.28);animation:jm-flutua 3.2s ease-in-out infinite}
@keyframes jm-flutua{50%{transform:translate(-8px,-6px)}}
.jm-tela-imagens .jm-tela-hero{height:92px;background:repeating-linear-gradient(90deg,var(--cena) 0 62px,color-mix(in srgb,var(--cena) 45%,#fff) 63px 124px)}
.jm-tela-fone{width:min(76%,238px);border-radius:30px}
.jm-tela-fone .jm-tela-hero{height:96px}
.jm-tela-loja .jm-tela-hero{height:76px}
.jm-tela-linha{display:block;height:9px;width:58%;border-radius:99px;background:#e7e4ef}
.jm-tela-linha.larga{width:86%}
.jm-tela-botao{display:block;height:30px;width:46%;border-radius:99px;background:var(--cena)}
/* documento / ficha / capítulos */
.jm-papel{width:min(100%,308px);background:#fff;border:1px solid #e2def0;border-radius:8px 24px 8px 8px;padding:16px 14px;display:grid;gap:9px;justify-items:center;box-shadow:0 16px 32px rgba(23,16,43,.13);transform:rotate(-.6deg);animation:jm-pop .6s .08s both}
.jm-linha-doc{display:flex;align-items:center;gap:9px;width:100%;border-bottom:1px dashed #e7e4ef;padding:8px 2px;font-size:.84rem;line-height:1.35;animation:jm-entra .5s var(--d,0s) both}
.jm-linha-doc i{width:24px;height:24px;border-radius:50%;background:var(--cena);color:#fff;display:grid;place-items:center;font-style:normal;font-size:.72rem;font-weight:800;flex:none}
.jm-linha-doc b{flex:1}
.jm-linha-doc em{color:var(--cena);font-style:normal;font-weight:900}
/* calendário */
.jm-cal{display:grid;justify-items:center;gap:10px;width:100%}
.jm-grade{width:min(100%,308px);background:#fff;border:2px solid var(--ink);border-radius:20px;padding:14px;display:grid;grid-template-columns:repeat(7,1fr);gap:7px;box-shadow:0 16px 32px rgba(23,16,43,.13)}
.jm-grade span{aspect-ratio:1;display:grid;place-items:center;border-radius:10px;background:#f3f1f8;font-size:.74rem;color:var(--mut)}
.jm-grade .jm-dia-ativo{background:var(--cena);color:#fff;font-weight:800;animation:jm-pop .5s both}
/* mapa */
.jm-mapa{position:relative;width:min(100%,308px);min-height:236px;border-radius:22px;border:2px solid var(--ink);background:linear-gradient(90deg,color-mix(in srgb,var(--cena) 16%,transparent) 1px,transparent 1px),linear-gradient(color-mix(in srgb,var(--cena) 16%,transparent) 1px,transparent 1px),#fff;background-size:34px 34px;box-shadow:0 16px 32px rgba(23,16,43,.13);display:grid;justify-items:center;align-content:space-between;padding:14px;gap:10px}
.jm-pino{display:flex;align-items:center;gap:7px;background:#fff;border:2px solid var(--cena);border-radius:99px;padding:6px 11px 6px 7px;font-size:.76rem;box-shadow:0 10px 20px rgba(23,16,43,.14);animation:jm-pulso 2.4s var(--d,0s) ease-in-out infinite}
.jm-pino-0{align-self:start;justify-self:start}.jm-pino-1{justify-self:end}.jm-pino-2{justify-self:center}.jm-pino-3{justify-self:start}
@keyframes jm-pulso{50%{transform:translateY(-4px)}}
/* fila de bots / tarefas */
.jm-fila{display:grid;justify-items:center;gap:9px;width:100%}
.jm-tarefa{display:flex;align-items:center;gap:9px;width:min(100%,308px);background:#fff;border:1px solid #e2def0;border-left:6px solid var(--cena);border-radius:14px;padding:10px 12px;font-size:.83rem;line-height:1.35;animation:jm-entra .5s var(--d,0s) both}
.jm-tarefa b{flex:1}
.jm-tarefa em{font-style:normal;font-size:.68rem;font-weight:800;text-transform:uppercase;letter-spacing:.05em;color:var(--cena-ink);background:var(--cena-tint);border-radius:99px;padding:4px 8px}
/* trava / cofre */
.jm-trava-cena{display:grid;justify-items:center;gap:12px;width:min(100%,308px);background:color-mix(in srgb,var(--cena) 8%,#fff);border:2px dashed var(--cena);border-radius:24px;padding:20px 16px;animation:jm-pop .6s .08s both}
.jm-cadeado{width:54px;height:44px;border-radius:12px;background:var(--ink);position:relative}
.jm-cadeado::before{content:"";position:absolute;left:13px;top:-24px;width:22px;height:28px;border:6px solid var(--ink);border-bottom:0;border-radius:18px 18px 0 0}
.jm-cadeado::after{content:"";position:absolute;left:23px;top:14px;width:8px;height:14px;border-radius:99px;background:#c6f542}
/* vídeo / player */
.jm-player{width:min(100%,308px);background:linear-gradient(165deg,#2a1b52,#17102b);border-radius:22px;padding:20px 16px 14px;display:grid;justify-items:center;gap:14px;color:#fff;box-shadow:0 16px 32px rgba(23,16,43,.2);animation:jm-pop .6s .08s both}
.jm-play{width:58px;height:58px;border-radius:50%;background:var(--cena);position:relative;animation:jm-pulso 2.2s ease-in-out infinite}
.jm-play::after{content:"";position:absolute;left:23px;top:17px;border-left:16px solid #fff;border-top:12px solid transparent;border-bottom:12px solid transparent}
.jm-player .jm-prop{background:rgba(255,255,255,.14);color:#fff}
.jm-timeline{display:block;width:100%;height:6px;border-radius:99px;background:rgba(255,255,255,.22);overflow:hidden}
.jm-timeline i{display:block;height:100%;width:62%;border-radius:99px;background:var(--cena);animation:jm-cresce 1.2s .2s both;transform-origin:left}
/* carrossel */
.jm-slides{display:flex;gap:10px;width:100%;overflow:hidden;justify-content:center}
.jm-slide{flex:0 0 31%;background:#fff;border:2px solid var(--ink);border-radius:18px;padding:14px 10px;display:grid;justify-items:center;gap:9px;text-align:center;font-size:.76rem;line-height:1.35;box-shadow:0 12px 24px rgba(23,16,43,.13);animation:jm-entra .55s var(--d,0s) both}
.jm-slide:nth-child(2){transform:translateY(10px) rotate(1.5deg);border-color:var(--cena)}
.jm-slide small{font-weight:800;color:var(--cena-ink)}
.jm-slide img{width:34px;height:34px}
/* terminal */
.jm-terminal{width:min(100%,308px);background:#17102b;color:#fff;border-radius:20px;padding:14px;display:grid;gap:10px;justify-items:start;box-shadow:0 16px 32px rgba(23,16,43,.2);animation:jm-pop .6s .08s both}
.jm-terminal .jm-tela-top em{display:none}
.jm-cmd{display:flex;align-items:center;gap:8px;font-size:.83rem;line-height:1.35;animation:jm-entra .5s var(--d,0s) both}
.jm-cmd em{color:#c6f542;font-style:normal;font-weight:900}
.jm-terminal .jm-chip{justify-self:center}

.jm-marcas{display:flex;flex-wrap:wrap;gap:8px}
.jm-marcas span{display:flex;align-items:center;gap:7px;background:#fff;border:1px solid color-mix(in srgb,var(--cena) 28%,#fff);border-radius:99px;padding:6px 11px 6px 7px;font-size:.78rem}
.jm-marcas img{width:26px;height:26px;object-fit:contain}
.jn-metodo .jm-chip{font-size:.76rem;padding:6px 11px}

/* Etapa em 3–4 telas mobile: conteúdo inteiro, modelado para caber.
   Fatos em grade, execução em sequência abrível passo a passo. */
.jn-card{gap:11px;padding:16px 15px}
.jn-fatos{display:grid;grid-template-columns:1fr 1fr;gap:9px}
.jn-fato{background:#f7f6fb;border-radius:14px;padding:11px 12px;display:grid;gap:5px;align-content:start}
.jn-fato b{font-size:.72rem;text-transform:uppercase;letter-spacing:.06em;color:var(--mut)}
.jn-fato span{font-size:.88rem;line-height:1.42}
.jn-dica{font-size:.88rem;line-height:1.42}
.jn-passos{gap:10px}
.jn-passo details{background:#f7f6fb;border-radius:14px;padding:11px 13px;display:grid;gap:8px}
.jn-passo summary{font-weight:700;font-size:.98rem;line-height:1.35;cursor:pointer;list-style:none}
.jn-passo summary::-webkit-details-marker{display:none}
.jn-passo summary::after{content:"＋";float:right;color:var(--mut);font-weight:800}
.jn-passo details[open] summary::after{content:"−"}
.jn-passo .jn-legenda{font-size:.9rem;line-height:1.45;margin-top:8px}
.jn-terminal{font-size:.8rem;line-height:1.5;padding:11px 12px;margin-top:8px;max-height:220px;overflow:auto}
.jn-alerta,.jn-check{font-size:.88rem;line-height:1.42;padding:11px 13px}
.jn-check ul{line-height:1.42}
@media(max-width:480px){.jn-fatos{grid-template-columns:1fr 1fr}}
@media(prefers-reduced-motion:reduce){.jn-metodo *{animation:none!important}}
.jn-fatos{grid-template-columns:1fr!important}.jn-fato{grid-template-columns:1fr!important;background:#f7f6fb!important;border:0!important}.jn-fato span{font-size:.88rem!important}.jn-fato b{font-size:.72rem!important}

.jn-fato summary,.jn-dica summary,.jn-alerta summary,.jn-check summary{font-weight:800;cursor:pointer;list-style:none}
.jn-fato summary::-webkit-details-marker,.jn-dica summary::-webkit-details-marker,.jn-alerta summary::-webkit-details-marker,.jn-check summary::-webkit-details-marker{display:none}
.jn-fato summary::after,.jn-dica summary::after,.jn-alerta summary::after,.jn-check summary::after{content:"＋";float:right;opacity:.55}
.jn-fato[open] summary::after,.jn-dica[open] summary::after,.jn-alerta[open] summary::after,.jn-check[open] summary::after{content:"−"}
.jn-fato span,.jn-dica span,.jn-alerta span{display:block;margin-top:7px}
.jn-alerta{display:block}

/* Respiro aprovado por Pedro: cena menos apertada, hierarquia mais limpa. */
.jn-card{padding:20px 18px;gap:15px}
.jn-metodo{padding:20px 18px;gap:16px}
.jm-top{gap:12px;line-height:1.38}
.jm-palco{gap:14px}
.jm-chip{padding:8px 14px;line-height:1.38}
.jm-props{gap:9px}
.jm-prop{padding:7px 11px 7px 8px}
.jm-marcas{gap:9px;margin-top:2px}
.jm-marcas span{padding:7px 12px 7px 8px}
.jm-fluxo{gap:7px}
.jm-no{padding:11px 15px}
.jm-tela,.jm-papel,.jm-barras,.jm-grafico,.jm-player,.jm-terminal{padding:16px}
.jm-fone{padding:18px 16px;gap:11px}
.jm-balao{padding:11px 14px}
.jm-lado{padding:15px;gap:10px}
.jm-tarefa{padding:12px 14px}
.jn-fato{padding:13px 14px}
.jn-passo details{padding:13px 15px}
.jn-nav{margin-top:14px}

/* Revisão etapa por etapa: sem corte horizontal, contraste real, sem vazio. */
.jn-metodo,.jm-palco,.jm-vs,.jm-fluxo,.jm-fila,.jm-cal,.jm-painel{width:100%;min-width:0;box-sizing:border-box}
.jm-tela,.jm-papel,.jm-barras,.jm-grafico,.jm-player,.jm-terminal,.jm-mapa,.jm-trava-cena,.jm-grade{width:min(100%,300px);box-sizing:border-box}
.jm-vs{grid-template-columns:minmax(0,1fr) auto minmax(0,1fr)}
.jm-lado{min-width:0}.jm-lado p{overflow-wrap:anywhere}
.jm-slides{width:100%}.jm-slide{flex:1 1 0;min-width:0}
.jm-prop{background:#fff;border:1px solid color-mix(in srgb,var(--cena) 35%,#fff);color:var(--ink)}
.jm-balao{background:#fff;border:1px solid color-mix(in srgb,var(--cena) 30%,#fff);color:var(--ink)}
.jm-balao-eu{background:color-mix(in srgb,var(--cena) 18%,#fff)}
.jm-barra{background:var(--cena);color:#fff}
.jm-barra b{color:#fff}
.jm-grafico span{font-size:.74rem;color:var(--ink)}
.jm-fone{min-height:252px;align-content:space-between}
.jm-player .jm-prop{background:#fff;color:var(--ink)}
.jm-linha-doc{color:var(--ink)}
.jm-tarefa{color:var(--ink)}
.jm-grade{grid-template-columns:repeat(7,1fr)}
.jm-top span{min-width:0;overflow-wrap:anywhere}
.jm-tela{width:min(100%,292px)}.jm-grafico{width:min(100%,292px)}.jm-grafico span{overflow-wrap:anywhere}

/* Taste v2 — hierarquia de cor e variação de tratamento por método.
   Consistência: tipografia, bordas, logo nomeada, resultado em barra.
   Variação: escuro, editorial, dispositivo, tela e canvas conforme o método. */
.jn-metodo{border-radius:24px}
.jm-top{font-family:var(--drive-font-display);font-size:1.06rem;letter-spacing:-.01em}
.jm-logo{width:52px;height:52px}
.jm-chip-resultado{width:100%;border-radius:14px;background:var(--cena);color:#fff;border:0;padding:11px 14px;font-size:.86rem}
.jm-chip-entrada{background:transparent;border:0;box-shadow:none;color:var(--mut);font-size:.78rem;padding:2px 6px}
.jm-trat-escuro{background:#17102b;color:#fff}
.jm-trat-escuro .jm-top{color:#fff}
.jm-trat-escuro .jm-chip-entrada{color:#cfc9e8}
.jm-trat-escuro .jm-marcas span{background:rgba(255,255,255,.1);color:#fff;border-color:rgba(255,255,255,.18)}
.jm-trat-editorial{background:#fff;border-left:8px solid var(--cena)}
.jm-trat-dispositivo{background:linear-gradient(180deg,var(--cena-tint),#fff 78%)}
.jm-trat-tela{background:#f4f4f6}
.jm-trat-canvas{background:#fff;background-image:radial-gradient(color-mix(in srgb,var(--cena) 22%,#fff) 1.2px,transparent 1.3px);background-size:18px 18px}
.jm-trat-editorial .jm-papel{box-shadow:none;border:0;padding:4px 2px;transform:none;width:100%}
.jm-trat-editorial .jm-lado-a{background:#f4f4f6}
.jm-trat-tela .jm-tela{border:1px solid #d9d9e2;box-shadow:0 18px 36px rgba(23,16,43,.14)}
.jm-trat-dispositivo .jm-fone{border-width:3px}
.jm-trat-escuro .jm-barras,.jm-trat-escuro .jm-player{background:transparent;box-shadow:none;padding:4px 0;width:100%}
.jm-trat-escuro .jm-grafico{background:rgba(255,255,255,.07);border-color:rgba(255,255,255,.16);color:#fff;width:100%}
.jm-trat-escuro .jm-grafico span{color:#fff}
.jm-marcas span{font-weight:700}

/* Design real: barra do app/ferramenta dentro da cena, com logo original. */
.jm-real{width:min(100%,300px);display:flex;align-items:center;gap:6px;padding:9px 12px;border-radius:14px;background:#fff;border:1px solid #e3e3ea;box-shadow:0 8px 20px rgba(23,16,43,.08);color:var(--ink)}
.jm-real span{display:flex;align-items:center;gap:9px;margin-right:auto;font-size:.86rem}
.jm-real img{width:24px;height:24px;object-fit:contain}
.jm-real i{width:7px;height:7px;border-radius:50%;background:var(--cena);opacity:.55}
.jm-trat-escuro .jm-real{background:rgba(255,255,255,.08);border-color:rgba(255,255,255,.16);color:#fff}
</style>`;
function telas(m) {
  const passo = (p, k) => `<li class="jn-passo"><details><summary>${esc(p.titulo)}</summary><p class="jn-legenda">${esc(p.texto)}</p>${p.copiar ? `<div class="jn-terminal">${esc(p.copiar)}</div>${copiar(p.copiar)}` : ''}</details></li>`;
  const fecho = `<details class="jn-alerta"><summary>Erro que trava</summary><span><img src="${A}icones/triangle-alert.svg" alt="" aria-hidden="true">${esc(m.erro)}</span></details>
      <details class="jn-check" open><summary>Deu certo quando</summary><ul>${m.check.map((x) => `<li>${esc(x)}</li>`).join('')}</ul></details>`;
  const telasBase = [
    { rotulo: 'Ver o método', titulo: m.titulo, corpo: `${cena(m)}<p class="jn-legenda">${esc(m.legenda)}</p>` },
    { rotulo: 'Entender o ganho', titulo: 'Por que isso resolve', corpo: `<div class="jn-fatos">${fato('Problema', m.problema, true)}${fato('Você ganha', m.ganho)}${fato('Quanto custa', m.custo)}${fato('O limite', m.limite)}</div>
      <details class="jn-dica"><summary>Dica de dentro</summary><span>${esc(m.dica)}</span></details>` },
  ];
  if (m.passos.length <= 3) {
    telasBase.push({ rotulo: 'Executar e conferir', titulo: `Agora é fazer: ${m.titulo}`, corpo: `<p class="jn-legenda">Na ordem. Copie, cole, confira.</p><ol class="jn-passos">${m.passos.map((p,k)=>passo(p,k)).join('')}</ol>${fecho}` });
  } else {
    const meio = Math.ceil(m.passos.length / 2);
    telasBase.push({ rotulo: 'Executar · parte 1', titulo: `Agora é fazer: ${m.titulo}`, corpo: `<p class="jn-legenda">Na ordem. Copie, cole, confira.</p><ol class="jn-passos">${m.passos.slice(0, meio).map((p,k)=>passo(p,k)).join('')}</ol>` });
    telasBase.push({ rotulo: 'Executar · parte 2', titulo: 'Terminar e conferir', corpo: `<ol class="jn-passos" start="${meio + 1}">${m.passos.slice(meio).map((p,k)=>passo(p,k)).join('')}</ol>${fecho}` });
  }
  return telasBase;
}
function materiais(m) {
  const links = (m.materiais || []).filter((x) => x.url);
  const textos = (m.materiais || []).filter((x) => x.texto);
  const copiaveis = m.passos.map((p) => p.copiar).filter(Boolean);
  return `<div style="display:grid;gap:10px">
    ${links.length ? `<section class="jn-card"><h2>Links desta etapa</h2><ul class="jn-links">${links.map((x) => `<li><a href="${esc(x.url)}" target="_blank" rel="noopener">${esc(x.titulo)}</a></li>`).join('')}</ul></section>` : ''}
    ${textos.map((x) => `<section class="jn-card"><h2>${esc(x.titulo)}</h2><p class="jn-legenda">${esc(x.texto)}</p></section>`).join('')}
    ${copiaveis.length ? `<section class="jn-card"><h2>Para copiar e colar</h2>${copiaveis.map((t) => `<div class="jn-terminal">${esc(t)}</div>${copiar(t)}`).join('')}</section>` : ''}
  </div>`;
}
export function fluxoJornadaNovaHTML(j, m) {
  return `${CSS}<section class="jn" data-jn="${esc(m.id)}" aria-label="${esc(m.titulo)}">
    <div class="jn-barra" role="progressbar" aria-valuemin="0" aria-valuemax="2" aria-valuenow="1" aria-label="Progresso da etapa"><i data-jn-barra style="width:50%"></i></div>
    <div class="jn-abas" role="tablist" aria-label="Partes da etapa">
      <button type="button" role="tab" aria-selected="true" data-jn-aba="passos">Passo a passo</button>
      <button type="button" role="tab" aria-selected="false" data-jn-aba="materiais">Materiais</button>
      <button type="button" role="tab" aria-selected="false" data-jn-aba="anotacoes">Anotações</button></div>
    <div data-jn-corpo></div>
    <nav class="jn-nav"><button type="button" class="btn fantasma" data-jn-voltar>Voltar</button><span class="jn-conta" data-jn-conta></span>
    <button type="button" class="btn acao" data-jn-avancar>Ir para a execução</button></nav></section>`;
}
export function montarJornadaNova(raiz, j, m, spec, sinal) {
  const el = raiz.querySelector(`[data-jn="${m.id}"]`); if (!el || !spec) return;
  let i = 0; let aba = 'passos';
  const corpo = el.querySelector('[data-jn-corpo]');
  function desenhar() {
    const ts = telas(spec);
    el.querySelector('[data-jn-barra]').style.width = `${(i + 1) / ts.length * 100}%`;
    el.dataset.pagina = aba === 'passos' ? String(i + 1) : 'aba';
    el.querySelector('.jn-barra').setAttribute('aria-valuenow', String(i + 1));
    el.querySelector('[data-jn-conta]').textContent = aba === 'passos' ? `Página ${i + 1} de ${ts.length} · ${ts[i].rotulo}` : '';
    el.querySelector('[data-jn-voltar]').disabled = aba !== 'passos' || i === 0;
    const avancar = el.querySelector('[data-jn-avancar]');
    avancar.style.display = aba === 'passos' && i === ts.length - 1 ? 'none' : '';
    avancar.textContent = aba !== 'passos' ? 'Voltar ao passo a passo' : (i === 0 ? 'Ver o ganho' : i === 1 ? 'Ir para a execução' : 'Continuar');
    el.querySelectorAll('[data-jn-aba]').forEach((b) => b.setAttribute('aria-selected', String(b.dataset.jnAba === aba)));
    if (aba === 'materiais') corpo.innerHTML = materiais(spec);
    else if (aba === 'anotacoes') {
      corpo.innerHTML = `<section class="jn-card"><h2>Suas anotações</h2><p class="jn-legenda">Anote custo, link ou onde parou. Fica salvo neste aparelho, só para você.</p><textarea class="jn-nota" data-jn-nota rows="5">${esc(C.lembrado(`anotacao-${m.id}`) || '')}</textarea></section>`;
      corpo.querySelector('[data-jn-nota]').addEventListener('input', (e) => C.lembrar(`anotacao-${m.id}`, e.target.value));
    } else corpo.innerHTML = `<article class="jn-card"><h2>${esc(ts[i].titulo)}</h2>${ts[i].corpo}</article>`;
  }
  el.addEventListener('click', async (e) => {
    const cp = e.target.closest('[data-copiar]');
    if (cp) { try { await navigator.clipboard.writeText(cp.dataset.copiar); cp.textContent = 'Copiado'; } catch { cp.textContent = 'Selecione e copie'; } return; }
    const abaBtn = e.target.closest('[data-jn-aba]'); if (abaBtn) { aba = abaBtn.dataset.jnAba; desenhar(); return; }
    if (e.target.closest('[data-jn-voltar]')) { if (i > 0) i -= 1; desenhar(); return; }
    if (e.target.closest('[data-jn-avancar]')) {
      if (aba !== 'passos') { aba = 'passos'; desenhar(); return; }
      if (i < telas(spec).length - 1) { i += 1; desenhar(); el.scrollIntoView({ behavior: 'smooth', block: 'start' }); }
    }
  }, { signal: sinal });
  desenhar();
}
