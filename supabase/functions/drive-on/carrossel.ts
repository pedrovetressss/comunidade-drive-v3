// Ação 'carrossel' e o rascunho da manhã do pg_cron: texto dos slides, fotos por sentido e SVG seguro.
// Importa de base.ts, modelos.ts, logs.ts, briefing.ts e midia.ts.
import { json, sb, texto } from './base.ts';
import { gerar } from './modelos.ts';
import { devolverCota, logErro, registrar } from './logs.ts';
import { baixarBytes, briefingTexto, comPrazo, contraste, mensagemParaPessoa, fotosDoBriefing, ICONES_CAR, lerBriefing, limpo, nomeNegocio, norm, paletaDoBriefing, paletaSegura, partesComFotos, semInvencao, tempoRestanteMs, type PaletaUsuario } from './briefing.ts';
import { arteBanco } from './midia.ts';

// ---- Carrossel (parte 3.5): o método da fábrica de conteúdo (@s4yonnara): pauta → estratégia → escrita → design → aprovação ----
// O Gemini escreve o texto e descreve a arte da capa; a capa usa foto pronta do banco. Se o banco não achar nada, vale a ilustração em SVG que o Gemini desenhou.
// O site desenha os slides (o set visual, o logo e as fotos da pessoa ficam no navegador) e baixa os PNG.
const OBJETIVOS = ['Atrair seguidores', 'Ensinar', 'Vender'];
// Estilos visuais aprovados pelo Pedro: a versão boa é o padrão,
// panorâmico/editorial/bento são os desenhos 2027 e educacional é o
// template de personagens recortados com painéis de exemplo (aprovado
// em 2026-12-17; a IA preenche tag, pedido e painel de cada slide). O front manda
// briefing.estilo_visual (o formulário) ou estiloVisual, o resultado devolve os dois nomes do estilo aceito para ele
// desenhar os slides naquele desenho, e o registro grava o estilo na
// chamada. Estilo ausente ou fora da lista cai na versão boa.
export const ESTILOS_VISUAIS_CARROSSEL = ['versao-boa', 'panoramico', 'editorial', 'bento', 'educacional'] as const;
export type EstiloVisualCarrossel = typeof ESTILOS_VISUAIS_CARROSSEL[number];
export const ehEstiloVisualCarrossel = (v: unknown): v is EstiloVisualCarrossel =>
  typeof v === 'string' && (ESTILOS_VISUAIS_CARROSSEL as readonly string[]).includes(v);
const FORMATOS_CAR = ['Lista', 'Erro x certo', 'Passo a passo', 'Mito x verdade', 'Antes e depois'];

// Versão boa (e os 2027, que leem os mesmos slides): texto interno curto
// com e sem foto — o teto é único porque slide sem foto pode ganhar foto
// do banco no preenchimento e slide com foto pode ficar sem. Corte em
// fronteira de palavra, sem reticências e sem palavra partida.
export function textoCurto(s: string, max: number) {
  const t = String(s || '').replace(/\s+/g, ' ').trim();
  if (t.length <= max) return t;
  const corte = t.slice(0, max + 1);
  const espaco = corte.lastIndexOf(' ');
  return (espaco > 0 ? corte.slice(0, espaco) : t.slice(0, max)).replace(/[\s,;:—–-]+$/, '');
}
// Ícone de cada slide sem repetir no carrossel: vale o que a IA escolheu
// se for do ICONES_CAR e ainda não tiver aparecido; repetido ou fora da
// lista troca por outro do ICONES_CAR ainda livre, andando a lista a
// partir do título para a troca variar entre gerações. 'check'/'x' são os
// selos de certo/erro do desenho e 'sparkles' é o genérico: só entram se
// a IA os escolheu sem repetir, nunca como troca.
const ICONES_TROCA = ICONES_CAR.filter((i) => !['check', 'x', 'sparkles'].includes(i));
// Troca com sentido: o título do slide aponta candidatos do ICONES_CAR
// antes de qualquer sorteio, para o ícone trocado continuar contando a
// ideia do slide.
const ICONES_POR_SENTIDO: [RegExp, string[]][] = [
  [/garantia|segur|proteg|confianca/, ['shield', 'lock', 'badge-dollar-sign']],
  [/whats|mensagem|chame|contato|convers|direct/, ['message-circle', 'send', 'mail']],
  [/preco|parcela|pagamento|total|valor|custo|invest/, ['wallet', 'credit-card', 'badge-dollar-sign']],
  [/depoimento|cliente|avalia|quem ja|indicac/, ['star', 'heart', 'users']],
  [/inclu|mostre|lista|passo|etapa|como funciona/, ['list-checks', 'layers', 'package']],
  [/tempo|prazo|rapid|agenda|horario|hoje/, ['clock', 'timer', 'calendar']],
  [/erro|evite|cuidado|atencao|risco/, ['triangle-alert', 'eye', 'search']],
  [/resultado|cresca|venda|meta|lucro/, ['trending-up', 'target', 'trophy']],
  [/foto|imagem|visual|antes e depois/, ['camera', 'image', 'palette']],
  [/casa|endereco|local|bairro|cidade/, ['map-pin', 'house', 'compass']],
  [/saude|clinica|paciente|tratamento/, ['stethoscope', 'heart', 'shield']],
  [/comida|cardapio|restaurante|sabor/, ['utensils', 'coffee', 'star']],
  [/carro|entrega|frete|chega/, ['car', 'package', 'send']],
  [/curso|aprenda|aula|estud/, ['graduation-cap', 'book-open', 'lightbulb']],
  [/ideia|novidade|lancamento|novo/, ['lightbulb', 'rocket', 'zap']],
];
export function iconeSemRepetir(pedido: unknown, usados: Set<string>, indice: number, titulo = '') {
  const quero = String(pedido || '');
  if (ICONES_CAR.includes(quero) && !usados.has(quero)) { usados.add(quero); return quero; }
  const sentido = norm(titulo);
  for (const [padrao, candidatos] of ICONES_POR_SENTIDO) {
    if (!padrao.test(sentido)) continue;
    const livre = candidatos.find((c) => ICONES_CAR.includes(c) && !usados.has(c));
    if (livre) { usados.add(livre); return livre; }
  }
  let semente = indice * 7;
  for (const c of norm(titulo)) semente += c.charCodeAt(0);
  for (let k = 0; k < ICONES_TROCA.length; k++) {
    const candidato = ICONES_TROCA[(semente + k) % ICONES_TROCA.length];
    if (!usados.has(candidato)) { usados.add(candidato); return candidato; }
  }
  usados.add('sparkles');
  return 'sparkles';
}
// Selo e layout alternando por slide, para o desenho não repetir a mesma
// cara no miolo inteiro: layout gira em 3, elemento de fundo em 5 e o
// selo troca de lado e de forma a cada slide. São campos a mais no slide
// (contrato preservado): quem desenha pode usar ou ignorar, e os estilos
// Panorâmico/Editorial/Bento seguem lendo título/texto/ícone/foto como
// antes.
export const LAYOUTS_CARROSSEL = ['classico', 'espelhado', 'centrado'] as const;
export const ELEMENTOS_CARROSSEL = ['aneis', 'pontos', 'arco', 'grade', 'onda'] as const;
export function variacaoVisualSlide(indice: number) {
  const i = Math.max(0, Math.floor(indice) || 0);
  return {
    layout: LAYOUTS_CARROSSEL[i % LAYOUTS_CARROSSEL.length],
    elemento: ELEMENTOS_CARROSSEL[i % ELEMENTOS_CARROSSEL.length],
    selo: { posicao: i % 2 ? 'esquerda' : 'direita', forma: i % 2 ? 'circulo' : 'quadrado' },
  };
}

// Painel de exemplo do estilo educacional: a IA escolhe a variante e
// preenche os slots; aqui só entra o que cabe no desenho e não inventa
// número (barra só com valor que estava no briefing).
export const VARIANTES_PAINEL_EDUCACIONAL = ['barras', 'roteiro', 'cards', 'matriz'] as const;
export function limparPainelEducacional(p: unknown, numeros: Set<string>, fix: (s: unknown, max: number) => string) {
  const painel = (p && typeof p === 'object' ? p : {}) as Record<string, unknown>;
  const variante = (VARIANTES_PAINEL_EDUCACIONAL as readonly string[]).includes(String(painel.variante)) ? String(painel.variante) : '';
  if (!variante) return null;
  const linhasBrutas = Array.isArray(painel.linhas) ? painel.linhas.slice(0, 4) as Record<string, unknown>[] : [];
  const linhas = linhasBrutas.map((l) => ({
    nome: fix(l?.nome, 42),
    valor: Number(l?.valor) || 0,
    tempo: fix(l?.tempo, 16),
    texto: fix(l?.texto, 150),
    celulas: (Array.isArray(l?.celulas) ? l.celulas.slice(0, 2) : []).map((c) => fix(c, 36)),
  })).filter((l) => l.nome || l.texto);
  const cards = (Array.isArray(painel.cards) ? painel.cards.slice(0, 2) as Record<string, unknown>[] : [])
    .map((c) => ({ titulo: fix(c?.titulo, 42), texto: fix(c?.texto, 90), destaque: c?.destaque === true }))
    .filter((c) => c.titulo && c.texto);
  if (variante === 'barras') {
    const comNumero = linhas.filter((l) => l.nome && l.valor > 0 && numeros.has(String(Math.round(l.valor))));
    if (comNumero.length < 2) {
      const convertidos = linhas.filter((l) => l.nome && l.texto).slice(0, 2)
        .map((l, k) => ({ titulo: l.nome, texto: l.texto, destaque: k === 1 }));
      if (convertidos.length < 2) return null;
      return { variante: 'cards', rotulo: fix(painel.rotulo, 48), intro: '', conclusao: fix(painel.conclusao, 130), linhas: [], cards: convertidos };
    }
    return { variante, rotulo: fix(painel.rotulo, 48), intro: '', conclusao: fix(painel.conclusao, 130), linhas: comNumero, cards: [] };
  }
  if (variante === 'cards' && cards.length < 2) return null;
  if ((variante === 'roteiro' || variante === 'matriz') && linhas.length < 2) return null;
  return { variante, rotulo: fix(painel.rotulo, 48), intro: fix(painel.intro, 130), conclusao: fix(painel.conclusao, 130), linhas, cards };
}

// Fotos da capa e dos slides vêm do banco de imagens.
export async function fotosCarrossel(
  capaBusca: string | null,
  slides: { busca: string; titulo: string; texto: string }[],
  prazoFinal?: number,
): Promise<{ arte: { b64: string; tipo: string; fonte: string } | null; fotos: ({ b64: string; tipo: string; fonte: string } | null)[]; fotosPor: 'relevancia'; custoEmbeddingUsd: number; tokensEmbedding: number }> {
  // Banco de imagens, como funcionava bem: arteBanco sorteia entre as 12
  // fotos mais relevantes de cada busca. O embedding determinístico fazia
  // o mesmo briefing cair sempre nas mesmas fotos e matava a variedade.
  // Sequencial de propósito: o conjunto de usados é compartilhado e cada
  // espaço enxerga o que os anteriores já pegaram. Se uma foto repetir ou
  // o download falhar, tenta a próxima candidata em vez de deixar buraco.
  const usados = new Set<number>();
  const conteudos = new Set<string>();
  const pegar = async (busca: string | null) => {
    if (!busca) return null;
    for (let tentativa = 0; tentativa < 3; tentativa++) {
      const foto = await arteBanco(busca, prazoFinal, usados);
      if (!foto) continue;
      if (conteudos.has(foto.b64)) continue;
      conteudos.add(foto.b64);
      return foto;
    }
    return null;
  };
  const arte = await pegar(capaBusca);
  const fotos: ({ b64: string; tipo: string; fonte: string } | null)[] = [];
  for (const slide of slides) fotos.push(await pegar(slide.busca || slide.titulo || null));
  return { arte, fotos, fotosPor: 'relevancia', custoEmbeddingUsd: 0, tokensEmbedding: 0 };
}
// A ilustração em SVG que o Gemini escreve: só formas e gradientes (sem texto, imagem, link, script ou evento)
const SVG_TAGS = new Set(['svg', 'g', 'defs', 'rect', 'circle', 'ellipse', 'path', 'polygon', 'polyline', 'line', 'linearGradient', 'radialGradient', 'stop']);
const SVG_ATTR = /^(xmlns|viewBox|width|height|x|y|x1|y1|x2|y2|cx|cy|r|rx|ry|d|points|fill|stroke|stroke-width|stroke-linecap|stroke-linejoin|opacity|fill-opacity|stroke-opacity|transform|id|offset|stop-color|stop-opacity|gradientUnits|gradientTransform|fx|fy)$/;
function svgSeguro(svg: unknown) {
  const s = String(svg ?? '').trim();
  if (!/^<svg[\s>]/i.test(s) || s.length > 9000) return '';
  let ok = true;
  const limpo = s.replace(/<!--[\s\S]*?-->/g, '').replace(/<\/?([a-zA-Z]+)([^>]*)>/g, (tag, nome: string, attrs: string) => {
    if (!SVG_TAGS.has(nome)) { ok = false; return ''; }
    if (tag.startsWith('</')) return `</${nome}>`;
    const fecha = /\/\s*$/.test(attrs) ? ' /' : '';
    const bons = [...attrs.matchAll(/([a-zA-Z:-]+)\s*=\s*("[^"]*"|'[^']*')/g)]
      .filter(([, k, v]) => SVG_ATTR.test(k) && !/url\((?!#)|javascript:|data:|&/i.test(v))
      .map(([, k, v]) => ` ${k}=${v}`).join('');
    return `<${nome}${bons}${fecha}>`;
  });
  return ok || /<(rect|circle|path|ellipse|polygon)/.test(limpo) ? limpo.replace(/<svg(?![^>]*xmlns=)/, '<svg xmlns="http://www.w3.org/2000/svg"') : '';
}
export async function carrossel(uid: string, briefing: Record<string, unknown>, falhar: number, anon = false, prazoFinal?: number) {
  const fotosUsuario = fotosDoBriefing(briefing?.fotos_usuario);
  const moderno = typeof briefing?.briefing === 'string';
  const b = moderno
    ? { ...lerBriefing(briefing, [['briefing', 1200, true], ['tom', 80, true]]), negocio: nomeNegocio(briefing, 160) }
    : lerBriefing(briefing, [['negocio', 160, true], ['publico', 300, true], ['tema', 200, false], ['oferta', 240, false], ['prova', 300, false], ['cta', 80, false], ['tom', 80, false], ['briefing_extra', 400, false]]);
  const negocioSeparado = moderno && limpo(briefing.negocio, 160);
  const paleta = paletaDoBriefing(briefing?.paleta);
  const objetivo = OBJETIVOS.includes(String(briefing?.objetivo)) ? String(briefing?.objetivo) : OBJETIVOS[0];
  const formato = FORMATOS_CAR.includes(String(briefing?.formato)) ? String(briefing?.formato) : FORMATOS_CAR[0];
  const estiloPedido = ehEstiloVisualCarrossel(briefing?.estilo_visual) ? briefing.estilo_visual
    : ehEstiloVisualCarrossel(briefing?.estiloVisual) ? briefing.estiloVisual : null;
  const estiloVisualInformado = estiloPedido !== null;
  const estiloVisual: EstiloVisualCarrossel = estiloPedido ?? 'versao-boa';
  const n = Math.min(8, Math.max(3, Math.round(Number(briefing?.slides) || 5)));
  const numeros = new Set((Object.values(b).join(' ').match(/\d[\d.]*(?:,\d+)?/g) || []).map((x) => x.replace(/\./g, '').split(',')[0]));
  const sistemaBase = await texto('carrossel.md');
  const sistema = estiloVisual === 'educacional' ? sistemaBase + `
## Estilo educacional (template aprovado)
- Capa vira grade dos itens: título da capa é a pergunta/tema que reúne os itens; subtítulo curto com o recorte (ex.: "do X ao Y").
- Cada slide é UM item ensinado: titulo = nome curto do item (1–3 palavras); destaque = complemento curto do nome (versão, nível) ou vazio; tag = pílula curta de quando usar (até 5 palavras); texto = descrição de quando usar, 12–24 palavras, com a parte-chave repetida em destaque quando couber.
- pedido_rotulo: "Teu pedido" ou "Uma dúvida comum"; pedido: o pedido/dúvida real que a pessoa faria sobre aquele item, entre aspas, até 28 palavras, usando só o briefing.
- painel: exemplo concreto do item, obrigatório em todo slide. Prefira "cards" (2 cards comparando, um com destaque:true), "roteiro" (tempo + texto) ou "matriz" (nome + 2 celulas). "barras" só quando o briefing traz os valores exatos da comparação; nunca estime número para barra. rotulo curto do painel, conclusao de 1 frase quando ajudar. Varie a variante entre slides.
- busca/foto de cada slide: personagem, objeto ou produto único sobre fundo branco ou claro sólido, para recorte transparente (ex.: "personagem 3D laranja fundo branco"). Nunca cena com fundo complexo.
- Final vira resumo: titulo = pergunta de escolha; texto = convite curto; cta = "Salva esse post" ou ação do briefing.` : sistemaBase;
  const str = { type: 'string' };
  const dados = moderno ? { ...(negocioSeparado ? { negocio: b.negocio } : {}), briefing: b.briefing, tom: b.tom, objetivo, formato, slides: String(n), paleta: JSON.stringify(paleta || {}) }
    : { ...b, objetivo, formato, slides: String(n), paleta: JSON.stringify(paleta || {}) };
  const rotulos = moderno ? { ...(negocioSeparado ? { negocio: 'Negócio e cidade' } : {}), briefing: 'Briefing completo: negócio e cidade, oferta e preço se houver, público, assunto, fatos reais e ação final', tom: 'Tom', objetivo: 'Objetivo', formato: 'Formato', slides: 'Slides no miolo', paleta: 'Mapa de cores' }
    : { negocio: 'Negócio e cidade', publico: 'Público e dor', tema: 'Tema', oferta: 'Oferta e preço', prova: 'Prova', cta: 'Chamada final', tom: 'Tom', briefing_extra: 'Briefing adicional sobre o que a pessoa quer', objetivo: 'Objetivo', formato: 'Formato', slides: 'Slides no miolo', paleta: 'Mapa de cores' };
  const corpo = {
    systemInstruction: { parts: [{ text: sistema }] },
    contents: [{ role: 'user', parts: partesComFotos(`${briefingTexto({ ...dados, fotos: fotosUsuario.length ? fotosUsuario.map((f) => f.id).join(', ') : 'nenhuma' }, { ...rotulos, fotos: 'Fotos anexadas e seus índices' })}\nEm arte e em cada slide, foto_usuario deve ser o índice da imagem anexada que combina com aquele quadro, ou -1. Não repita uma foto. Texto interno curto, com e sem foto: título de slide até 6 palavras, texto até 22 palavras e antes até 12 palavras. Ícone diferente em cada slide, sem repetir ícone no carrossel. Escreva o carrossel.`, fotosUsuario) }],
    generationConfig: {
      temperature: 0.5, maxOutputTokens: 12000, thinkingConfig: { thinkingLevel: 'low' }, responseMimeType: 'application/json',
      responseJsonSchema: {
        type: 'object', required: ['pauta', 'titulo', 'capa', 'slides', 'final', 'legenda', 'hashtags', 'arte'], properties: {
          pauta: str, titulo: str,
          capa: { type: 'object', required: ['titulo', 'subtitulo'], properties: { titulo: str, subtitulo: str } },
          slides: { type: 'array', minItems: n, maxItems: n, items: { type: 'object', required: ['titulo', 'texto', 'icone', 'destaque', 'foto_usuario'], properties: { titulo: str, texto: str, icone: { type: 'string', enum: ICONES_CAR }, destaque: str, antes: str, foto: str, busca: str, foto_usuario: { type: 'integer', minimum: -1, maximum: 2 },
                tag: str, pedido_rotulo: str, pedido: str,
                painel: { type: 'object', properties: { variante: { type: 'string', enum: [...VARIANTES_PAINEL_EDUCACIONAL] }, rotulo: str, intro: str, conclusao: str,
                  linhas: { type: 'array', items: { type: 'object', properties: { nome: str, valor: { type: 'number' }, tempo: str, texto: str, celulas: { type: 'array', items: str } } } },
                  cards: { type: 'array', items: { type: 'object', properties: { titulo: str, texto: str, destaque: { type: 'boolean' } } } } } } } } },
          final: { type: 'object', required: ['titulo', 'texto', 'cta'], properties: { titulo: str, texto: str, cta: str } },
          legenda: str, hashtags: { type: 'array', minItems: 3, maxItems: 8, items: str },
          arte: { type: 'object', required: ['prompt', 'busca', 'svg', 'foto_usuario'], properties: { prompt: str, busca: str, svg: str, foto_usuario: { type: 'integer', minimum: -1, maximum: 2 } } },
        },
      },
    },
  };
  const g = await gerar('carrossel', corpo, (t) => {
    const d = JSON.parse(t);
    const indicesFoto = [d.arte?.foto_usuario, ...(d.slides || []).map((s: Record<string, unknown>) => s?.foto_usuario)];
    if (indicesFoto.some((i) => !Number.isInteger(i) || Number(i) < -1 || Number(i) >= fotosUsuario.length)) throw new Error('foto_usuario fora das imagens enviadas');
    const fotosUsadas = indicesFoto.filter((i) => Number(i) >= 0);
    if (new Set(fotosUsadas).size !== fotosUsadas.length) throw new Error('foto repetida em mais de um slide');
    const fix = (s: unknown, max: number) => semInvencao(limpo(s, max), numeros);
    // Texto interno menor que o teto antigo (título 80, texto 260, antes
    // 140): quem desenha não precisa encolher a fonte para caber, com ou
    // sem foto no slide.
    const fixCurto = (s: unknown, max: number) => textoCurto(fix(s, 600), max);
    const slides = (d.slides || []).filter((s: Record<string, unknown>) => String(s?.titulo || '').trim() && String(s?.texto || '').trim()).slice(0, n);
    if (slides.length !== n) throw new Error(`${slides.length} de ${n} slides`);
    if (!d.capa?.titulo?.trim() || !d.final?.titulo?.trim()) throw new Error('sem capa ou final');
    const vistos = new Set<string>();
    for (const s of slides) { const k = norm(s.titulo); if (vistos.has(k)) throw new Error('slide repetido'); vistos.add(k); }
    const iconesUsados = new Set<string>();
    const slidesProntos = slides.map((s: Record<string, unknown>, i: number) => {
      const titulo = fixCurto(String(s.titulo || '').replace(/^\s*\d+\s*[.)\-–:]\s*/, ''), 56), dest = limpo(s.destaque, 32);
      return { titulo, texto: fixCurto(s.texto, 175), icone: iconeSemRepetir(s.icone, iconesUsados, i, titulo),
        destaque: estiloVisual === 'educacional' ? limpo(s.destaque, 24) : dest && norm(titulo).includes(norm(dest)) ? dest : '',
        antes: fixCurto(s.antes, 100), foto: limpo(s.foto, 300), busca: limpo(s.busca, 60), foto_usuario: Number(s.foto_usuario),
        ...(estiloVisual === 'educacional' ? {
          tag: fixCurto(s.tag, 48), pedido_rotulo: fixCurto(s.pedido_rotulo, 32) || 'Teu pedido',
          pedido: fixCurto(s.pedido, 220), painel: limparPainelEducacional(s.painel, numeros, fix),
        } : {}),
        ...variacaoVisualSlide(i) };
    });
    // O selo do slide final também não repete ícone do miolo: o candidato
    // segue a chamada (contato, salvar, seguir) e cai para outro livre do
    // ICONES_CAR se já tiver aparecido.
    const ctaFinal = fixCurto(d.final.cta, 32);
    const candidatosFinal = /whats|chame|mensagem|contato/i.test(ctaFinal) ? ['message-circle', 'send', 'mail']
      : /salv/i.test(ctaFinal) ? ['star', 'flag', 'list-checks']
      : /segui|acompanhe/i.test(ctaFinal) ? ['users', 'bell', 'heart'] : ['rocket', 'target', 'flag'];
    const iconeFinal = iconeSemRepetir(candidatosFinal.find((c) => !iconesUsados.has(c)), iconesUsados, slidesProntos.length, ctaFinal);
    return {
      pauta: limpo(d.pauta, 200), titulo: limpo(d.titulo, 60) || limpo(d.capa.titulo, 60),
      capa: { titulo: fixCurto(d.capa.titulo, 72), subtitulo: fixCurto(d.capa.subtitulo, 96) },
      slides: slidesProntos,
      final: { titulo: fixCurto(d.final.titulo, 56), texto: fixCurto(d.final.texto, 140), cta: ctaFinal, icone: iconeFinal },
      legenda: semInvencao(String(d.legenda || '').replace(/[<>{}]/g, '').trim().slice(0, 900), numeros),
      hashtags: (d.hashtags || []).map((h: string) => `#${norm(String(h)).replace(/\s+/g, '')}`).filter((h: string) => h.length > 2).slice(0, 8),
      arte: { prompt: limpo(d.arte?.prompt, 400), busca: limpo(d.arte?.busca, 60) || b.negocio.split(/[,.-]/)[0], foto_usuario: Number(d.arte.foto_usuario) },
      svg: svgSeguro(d.arte?.svg),
    };
  }, falhar, anon, prazoFinal ? prazoFinal - 3000 : undefined);
  if (!g.valor) { await registrar(uid, 'carrossel', g, 0, { estilo: estiloVisual, prazoFinal }); return null; }
  const v = g.valor as Record<string, unknown> & { arte: { prompt: string; busca: string; foto_usuario: number }; svg: string; slides: { foto_usuario: number }[] };
  // Com foto da pessoa ('minha'), a capa usa a foto dela. Sem ela: foto pronta do banco de imagens; se o banco não achar
  // nada, a ilustração em SVG que o Gemini desenhou (grátis, já veio na resposta)
  // Até 3 slides do miolo (4 com 6 ou mais) ganham foto própria do banco
  // (a IA escolhe quais). Nos estilos visuais novos aprovados, foto real
  // em todos os slides quando possível: o alvo sobe para n e cada slide
  // sem foto da pessoa busca a sua no banco (slide com foto_usuario já
  // tem foto real, a da pessoa). Sem estiloVisual informado, o caminho
  // antigo não muda.
  const alvoFotos = estiloVisualInformado ? n : n >= 6 ? 4 : 3, todos = v.slides as Record<string, unknown>[];
  const slidesFoto = todos.filter((s) => Number(s.foto_usuario) < 0 && (s.foto || s.busca)).slice(0, alvoFotos);
  // A IA marcou menos slides do que devia: os que faltam ganham foto do assunto do próprio slide, alternados
  for (const s of todos.filter((_, k) => k % 2 === 0).concat(todos)) {
    if (slidesFoto.length >= alvoFotos) break;
    if (slidesFoto.includes(s) || Number(s.foto_usuario) >= 0) continue;
    s.foto = `editorial photo, ${s.titulo}, ${b.negocio}, natural light, no text, no letters, no logo`; slidesFoto.push(s);
  }
  // Fotos do banco da capa e dos slides, com variedade entre gerações.
  const { arte, fotos, fotosPor, custoEmbeddingUsd, tokensEmbedding } = await fotosCarrossel(
    v.arte.foto_usuario >= 0 || estiloVisual === 'educacional' ? null : v.arte.busca,
    slidesFoto.map((s) => ({ busca: String(s.busca || ''), titulo: String(s.titulo || ''), texto: String(s.texto || '') })),
    prazoFinal ? prazoFinal - 5000 : undefined,
  );
  slidesFoto.forEach((s, k) => { if (fotos[k]) s.imagem = fotos[k]; });
  for (const s of v.slides as Record<string, unknown>[]) { delete s.foto; delete s.busca; }
  await registrar(uid, 'carrossel', g, (arte ? 1 : 0) + fotos.filter(Boolean).length, { estilo: estiloVisual, fotosPor, custoExtraUsd: custoEmbeddingUsd, tokensExtraIn: tokensEmbedding, prazoFinal });
  // Foto do banco que não veio avisa quem gerou, em qualquer estilo: sem
  // foto a capa cai na ilustração e o slide fica só com texto/ícone.
  const fotosPedidas = (v.arte.foto_usuario >= 0 || estiloVisual === 'educacional' ? 0 : 1) + slidesFoto.length;
  const fotosVindas = (arte ? 1 : 0) + fotos.filter(Boolean).length;
  const avisoMidia = fotosVindas < fotosPedidas
    ? estiloVisual === 'educacional'
      ? `Aviso: ${fotosPedidas - fotosVindas} de ${fotosPedidas} imagens do banco não vieram nesta geração, então esses itens ficaram com ícone no lugar do personagem recortado. Gere de novo ou envie suas imagens para recortar.`
      : `Aviso: ${fotosPedidas - fotosVindas} de ${fotosPedidas} fotos do banco de imagens não vieram nesta geração, então ${arte ? 'algum slide ficou sem foto' : 'a capa ficou com a ilustração da IA e algum slide pode ter ficado sem foto'}. Gere de novo ou envie suas fotos para o carrossel sair com foto real.`
    : '';
  return { ...v, objetivo, formato, estiloVisual, estilo_visual: estiloVisual, avisoMidia, imagem: arte, foto_usuario: v.arte.foto_usuario, paleta: paletaCarrossel(paleta), modelo: g.modelo, ms: g.ms, tentativas: g.tentativas.length, fotosPor };
}

// Toda manhã com aprovação (parte 3.5): o pg_cron chama a função com o segredo, 1 pessoa por chamada; o rascunho espera o "Aprovar"
// Revisão do PR #57 (achado 2): como no handler principal, o trabalho para
// em prazoFinal e a finalização (devolver a cota, gravar a falha ou o
// rascunho pronto) corre na reserva prazoFinalizacao — sem ela, um estouro
// do orçamento cortava a devolução e a gravação de falha no meio.
// Item 25: repetir a chamada não gera de novo nem consome cota outra vez.
// Antes de qualquer cota, a linha do rascunho é conferida (dono e estado) e
// reservada com uma marca única na coluna erro: a reserva é uma escrita
// condicional (só entra se ainda estiver 'gerando' sem marca), então duas
// chamadas ao mesmo tempo reservam uma só. Toda escrita final também é
// condicional (id + dono + estado + marca) e conferida pelo retorno: se o
// rascunho pronto não gravar, a cota volta e a resposta não diz ok.
export async function carrosselManha(uid: string, id: number, prazoFinal?: number, prazoFinalizacao?: number) {
  const prazoFim = prazoFinalizacao ?? prazoFinal;
  const lerRascunho = () => comPrazo(sb.from('carrossel_rascunho_v3').select('id, user_id, status, erro').eq('id', id).maybeSingle(),
    Math.max(1, tempoRestanteMs(10000, prazoFinal)), 'rascunho da manhã')
    .catch((e: unknown) => ({ data: null, error: e }));
  const { data: linha, error: erroLeitura } = await lerRascunho();
  if (erroLeitura) {
    logErro('carrossel', 'carrossel_manha', { rascunho_id: id, erro: String((erroLeitura as { message?: string })?.message || erroLeitura).slice(0, 200) });
    return json(200, { ok: false, erro: 'rascunho não conferido' });
  }
  // Dono conferido: rascunho de outra pessoa (ou inexistente) não gera,
  // não consome cota e não é tocado.
  if (!linha || linha.user_id !== uid) return json(200, { ok: false, erro: 'rascunho não encontrado' });
  // Estado conferido: o que já saiu de 'gerando' não repete. Pronto ou
  // decidido responde ok sem cobrar; falhado responde a falha gravada.
  if (linha.status !== 'gerando') {
    return linha.status === 'falhou'
      ? json(200, { ok: false, erro: String(linha.erro || 'já tentou hoje') })
      : json(200, { ok: true, ja_pronto: true });
  }
  if (linha.erro) return json(200, { ok: false, erro: 'já está gerando' });
  // Reserva atômica: só uma chamada marca a linha; a outra enxerga zero
  // linhas alteradas e para antes da cota.
  const marca = `processando:${crypto.randomUUID()}`;
  const reserva = await comPrazo(sb.from('carrossel_rascunho_v3').update({ erro: marca })
    .eq('id', id).eq('user_id', uid).eq('status', 'gerando').is('erro', null).select('id'),
    Math.max(1, tempoRestanteMs(10000, prazoFinal)), 'reservar rascunho')
    .catch((e: unknown) => ({ data: null, error: e }));
  if (reserva.error || !reserva.data?.length) {
    if (reserva.error) logErro('carrossel', 'carrossel_manha', { rascunho_id: id, erro: String((reserva.error as { message?: string })?.message || reserva.error).slice(0, 200) });
    return json(200, { ok: false, erro: reserva.error ? 'rascunho não conferido' : 'já está gerando' });
  }
  // Escrita final conferida: só grava na linha reservada por esta chamada
  // e devolve se gravou de verdade (erro ou zero linhas = não gravou).
  const gravar = async (obj: Record<string, unknown>) => {
    const r = await comPrazo(sb.from('carrossel_rascunho_v3').update(obj)
      .eq('id', id).eq('user_id', uid).eq('status', 'gerando').eq('erro', marca).select('id'),
      Math.max(1, tempoRestanteMs(5000, prazoFim)), 'gravar rascunho')
      .catch((e: unknown) => ({ data: null, error: e }));
    if (r.error || !r.data?.length) {
      logErro('carrossel', 'carrossel_manha', { rascunho_id: id, erro: String((r.error as { message?: string })?.message || 'escrita sem linha alterada').slice(0, 200) });
      return false;
    }
    return true;
  };
  const falha = async (erro: string) => {
    await gravar({ status: 'falhou', erro: erro.slice(0, 200) });
    return json(200, { ok: false, erro });
  };
  const { data: m } = await comPrazo(sb.from('carrossel_manha_v3').select('briefing, ativo').eq('user_id', uid).single(),
    Math.max(1, tempoRestanteMs(10000, prazoFinal)), 'rascunho da manhã').catch(() => ({ data: null }));
  if (!m?.ativo) return falha('desligado');
  // Revisão do PR #57 (achado 3): timeout ou erro ao consumir a cota não é
  // "limite do dia" e não devolve no escuro (achado 1): sem certeza de que
  // o consumo entrou, devolver abateria uso legítimo. O episódio fica em
  // log estruturado para correção manual, e a falha gravada diz o que foi.
  let consumiu: { data: Record<string, unknown> | null; error: unknown };
  try {
    consumiu = await comPrazo(sb.rpc('ia_consumir_v3', { p_uid: uid, p_tipo: 'geracao_carrossel', p_delta: 1 }),
      Math.max(1, tempoRestanteMs(10000, prazoFinal)), 'cota do rascunho');
  } catch (e) {
    logErro('carrossel', 'cota', { evento_cota: 'cota_conferencia_timeout', origem: 'carrossel_manha', user_id: uid, tipo: 'geracao_carrossel', rascunho_id: id, erro: String((e as Error).message || e).slice(0, 200), decisao: 'sem_devolucao_sem_certeza' });
    return falha('cota não conferida');
  }
  if (consumiu.error || !consumiu.data) {
    logErro('carrossel', 'cota', { evento_cota: 'cota_conferencia_erro', origem: 'carrossel_manha', user_id: uid, tipo: 'geracao_carrossel', rascunho_id: id, erro: String((consumiu.error as { message?: string } | null)?.message || 'sem resposta do banco').slice(0, 200), decisao: 'sem_devolucao_sem_certeza' });
    return falha('cota não conferida');
  }
  if (!consumiu.data.permitido) return falha('limite do dia');
  try {
    const r = await carrossel(uid, m.briefing as Record<string, unknown>, 0, false, prazoFinal);
    // Item 24: devolução conferida e registrada em log se falhar.
    if (!r) { await devolverCota(uid, 'geracao_carrossel', prazoFim); return falha('IA cheia'); }
    // Item 25: rascunho que não grava não vira ok com o trabalho perdido —
    // a cota volta e a falha fica gravada para o dia seguinte não repetir.
    if (!await gravar({ status: 'rascunho', resultado: r, erro: null })) {
      await devolverCota(uid, 'geracao_carrossel', prazoFim);
      return falha('não deu para guardar o rascunho');
    }
    return json(200, { ok: true });
  } catch (e) {
    await devolverCota(uid, 'geracao_carrossel', prazoFim);
    // Item 28: detalhe no log; a falha gravada leva a mensagem da pessoa.
    logErro('carrossel', 'carrossel_manha', { rascunho_id: id, erro: String((e as Error).message || e).slice(0, 200) });
    return falha(mensagemParaPessoa(e));
  }
}

// A paleta devolvida leva todas as cores escolhidas, inclusive a
// principal: os estilos 2027 (Panorâmico/Editorial/Bento) desenham selo,
// rota e painéis com ela, e antes ela caía fora da resposta. Principal
// ausente cai no destaque já seguro, para o campo nunca vir vazio quando
// há paleta. Os ajustes de legibilidade de paletaSegura seguem valendo
// para fundo/texto/destaque; a principal escolhida vai como veio.
export function paletaCarrossel(p: PaletaUsuario | null) {
  if (!p) return null;
  const segura = paletaSegura(p);
  const suave = /^#[0-9a-f]{6}$/i.test(String(p.suave || '')) ? String(p.suave).toLowerCase() : segura.texto;
  const contrasteSuave = Math.min(contraste(suave, segura.fundo), contraste(suave, segura.fundo2));
  const principal = /^#[0-9a-f]{6}$/i.test(String(p.principal || '')) ? String(p.principal).toLowerCase() : segura.destaque;
  return { ...segura, suave: contrasteSuave >= 4.5 ? suave : segura.texto, principal, preset: p.preset };
}
