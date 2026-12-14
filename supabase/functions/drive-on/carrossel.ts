// Ação 'carrossel' e o rascunho da manhã do pg_cron: texto dos slides, fotos por sentido e SVG seguro.
// Importa de base.ts, modelos.ts, logs.ts, briefing.ts e midia.ts.
import { json, sb, texto } from './base.ts';
import { gerar } from './modelos.ts';
import { devolverCota, logErro, registrar } from './logs.ts';
import { baixarBytes, briefingTexto, comPrazo, contraste, mensagemParaPessoa, fotosDoBriefing, ICONES_CAR, lerBriefing, limpo, nomeNegocio, norm, paletaDoBriefing, paletaSegura, partesComFotos, semInvencao, tempoRestanteMs, type PaletaUsuario } from './briefing.ts';
import { arteBanco, b64, buscarCandidatas, embedsEmLote, escolherFotosPorSentido, linkSemMarca, semFotoRepetida } from './midia.ts';

// ---- Carrossel (parte 3.5): o método da fábrica de conteúdo (@s4yonnara): pauta → estratégia → escrita → design → aprovação ----
// O Gemini escreve o texto e descreve a arte da capa; a capa usa foto pronta do banco. Se o banco não achar nada, vale a ilustração em SVG que o Gemini desenhou.
// O site desenha os slides (o set visual, o logo e as fotos da pessoa ficam no navegador) e baixa os PNG.
const OBJETIVOS = ['Atrair seguidores', 'Ensinar', 'Vender'];
const FORMATOS_CAR = ['Lista', 'Erro x certo', 'Passo a passo', 'Mito x verdade', 'Antes e depois'];

// Texto de um slide do carrossel para o embedding: busca/título do slide
// mais um pedaço curto do texto dele, no padrão `${busca}. ${alt}` da LP.
function textoEspacoCarrossel(s: { busca: string; titulo: string; texto: string }): string {
  const partes = [s.busca || s.titulo];
  if (s.titulo && s.titulo.toLowerCase() !== partes[0].toLowerCase()) partes.push(s.titulo);
  const curto = String(s.texto || '').trim().slice(0, 120);
  if (curto) partes.push(curto);
  return partes.filter(Boolean).join('. ');
}
// Carrossel, embedding opção 1 — o mesmo mecanismo da LP, só para escolher
// as fotos do banco da capa e dos slides. As candidatas de todos os espaços
// são buscadas em paralelo e ranqueadas por sentido num lote só, com o
// `usados` compartilhado entre capa e slides para não repetir foto. Se o
// lote falhar, ou se não houver candidatas/vetores, volta EXATAMENTE ao
// caminho antigo (arteBanco por espaço) e a geração continua. Só escolhe
// foto, nunca escreve nada. Espaços sem busca e sem título ficam fora do
// embedding e valem null, como no caminho antigo.
export async function fotosCarrossel(
  capaBusca: string | null,
  slides: { busca: string; titulo: string; texto: string }[],
  prazoFinal?: number,
): Promise<{ arte: { b64: string; tipo: string; fonte: string } | null; fotos: ({ b64: string; tipo: string; fonte: string } | null)[]; fotosPor: 'embedding' | 'relevancia'; custoEmbeddingUsd: number; tokensEmbedding: number }> {
  // Item 26: o custo do embedding volta junto para entrar no registro da
  // geração, mesmo quando o caminho antigo assume depois do lote.
  let custoEmbeddingUsd = 0;
  let tokensEmbedding = 0;
  // Caminho antigo: um arteBanco por espaço, em paralelo — mas com o mesmo
  // conjunto de usados entre capa e slides (item 27: antes cada espaço
  // começava do zero e a mesma foto podia sair duas vezes).
  const antigo = async () => {
    const usadosAntigo = new Set<number>();
    const [arteBruta, ...fotosBrutas] = await Promise.all([
      capaBusca === null ? null : arteBanco(capaBusca, prazoFinal, usadosAntigo),
      ...slides.map(async (s) => (s.busca || s.titulo ? await arteBanco(String(s.busca || s.titulo), prazoFinal, usadosAntigo) : null)),
    ]);
    const [arte, ...fotos] = semFotoRepetida([arteBruta, ...fotosBrutas]);
    return { arte, fotos, fotosPor: 'relevancia' as const, custoEmbeddingUsd, tokensEmbedding };
  };
  const espacos: { busca: string; texto: string; capa: boolean; slide: number }[] = [];
  if (capaBusca) espacos.push({ busca: capaBusca, texto: capaBusca, capa: true, slide: -1 });
  slides.forEach((s, k) => {
    const busca = s.busca || s.titulo;
    if (!busca) return;
    espacos.push({ busca, texto: textoEspacoCarrossel(s), capa: false, slide: k });
  });
  if (!espacos.length) return antigo();
  const usados = new Set<number>();
  const candidatasPorEspaco = await Promise.all(espacos.map((e) => buscarCandidatas(e.busca, false, usados, undefined, prazoFinal)));
  if (!candidatasPorEspaco.some((lista) => lista.length)) return antigo();
  const textosEspacos = espacos.map((e) => e.texto);
  const textosCandidatas = candidatasPorEspaco.flatMap((lista, k) => lista.map((c) => c.texto || espacos[k].busca));
  const lote = await embedsEmLote([...textosEspacos, ...textosCandidatas], prazoFinal);
  custoEmbeddingUsd = lote.custoUsd;
  tokensEmbedding = lote.custoUsd > 0 ? lote.tokensEstimados : 0;
  const vetores = lote.vetores;
  if (!vetores || vetores.length !== textosEspacos.length + textosCandidatas.length) return antigo();
  let pos = textosEspacos.length;
  const porEspaco = candidatasPorEspaco.map((candidatas) => {
    const vetoresC = vetores.slice(pos, pos + candidatas.length);
    pos += candidatas.length;
    return { candidatas, vetores: vetoresC };
  });
  let escolhidas = escolherFotosPorSentido(vetores.slice(0, textosEspacos.length), porEspaco, usados);
  if (!escolhidas.some(Boolean)) return antigo();
  // Espaço sem escolha por sentido: primeira não usada em ordem de relevância.
  for (const c of escolhidas) if (c) usados.add(c.id);
  escolhidas = escolhidas.map((c, k) => {
    if (c) return c;
    const primeira = candidatasPorEspaco[k].find((x) => !usados.has(x.id)) || null;
    if (primeira) usados.add(primeira.id);
    return primeira;
  });
  // Baixar só as escolhidas, em paralelo — mesmo formato de retorno de hoje.
  const baixadas = await Promise.all(escolhidas.map(async (c) => {
    if (!c) return null;
    const url = await linkSemMarca(c.id, undefined, prazoFinal);
    if (!url) return null;
    try {
      const bytes = await baixarBytes(url, { limiteBytes: 3 * 1024 * 1024, prazoFinal });
      return { b64: b64(bytes), tipo: 'image/jpeg', fonte: 'banco' };
    } catch { return null; }
  }));
  let arte: { b64: string; tipo: string; fonte: string } | null = null;
  const fotos: ({ b64: string; tipo: string; fonte: string } | null)[] = slides.map(() => null);
  semFotoRepetida(baixadas).forEach((f, k) => {
    const e = espacos[k];
    if (e.capa) arte = f; else fotos[e.slide] = f;
  });
  return { arte, fotos, fotosPor: 'embedding', custoEmbeddingUsd, tokensEmbedding };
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
  const n = Math.min(8, Math.max(3, Math.round(Number(briefing?.slides) || 5)));
  const numeros = new Set((Object.values(b).join(' ').match(/\d[\d.]*(?:,\d+)?/g) || []).map((x) => x.replace(/\./g, '').split(',')[0]));
  const sistema = await texto('carrossel.md');
  const str = { type: 'string' };
  const dados = moderno ? { ...(negocioSeparado ? { negocio: b.negocio } : {}), briefing: b.briefing, tom: b.tom, objetivo, formato, slides: String(n), paleta: JSON.stringify(paleta || {}) }
    : { ...b, objetivo, formato, slides: String(n), paleta: JSON.stringify(paleta || {}) };
  const rotulos = moderno ? { ...(negocioSeparado ? { negocio: 'Negócio e cidade' } : {}), briefing: 'Briefing completo: negócio e cidade, oferta e preço se houver, público, assunto, fatos reais e ação final', tom: 'Tom', objetivo: 'Objetivo', formato: 'Formato', slides: 'Slides no miolo', paleta: 'Mapa de cores' }
    : { negocio: 'Negócio e cidade', publico: 'Público e dor', tema: 'Tema', oferta: 'Oferta e preço', prova: 'Prova', cta: 'Chamada final', tom: 'Tom', briefing_extra: 'Briefing adicional sobre o que a pessoa quer', objetivo: 'Objetivo', formato: 'Formato', slides: 'Slides no miolo', paleta: 'Mapa de cores' };
  const corpo = {
    systemInstruction: { parts: [{ text: sistema }] },
    contents: [{ role: 'user', parts: partesComFotos(`${briefingTexto({ ...dados, fotos: fotosUsuario.length ? fotosUsuario.map((f) => f.id).join(', ') : 'nenhuma' }, { ...rotulos, fotos: 'Fotos anexadas e seus índices' })}\nEm arte e em cada slide, foto_usuario deve ser o índice da imagem anexada que combina com aquele quadro, ou -1. Não repita uma foto. Escreva o carrossel.`, fotosUsuario) }],
    generationConfig: {
      temperature: 0.5, maxOutputTokens: 12000, thinkingConfig: { thinkingLevel: 'low' }, responseMimeType: 'application/json',
      responseJsonSchema: {
        type: 'object', required: ['pauta', 'titulo', 'capa', 'slides', 'final', 'legenda', 'hashtags', 'arte'], properties: {
          pauta: str, titulo: str,
          capa: { type: 'object', required: ['titulo', 'subtitulo'], properties: { titulo: str, subtitulo: str } },
          slides: { type: 'array', minItems: n, maxItems: n, items: { type: 'object', required: ['titulo', 'texto', 'icone', 'destaque', 'foto_usuario'], properties: { titulo: str, texto: str, icone: { type: 'string', enum: ICONES_CAR }, destaque: str, antes: str, foto: str, busca: str, foto_usuario: { type: 'integer', minimum: -1, maximum: 2 } } } },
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
    const slides = (d.slides || []).filter((s: Record<string, unknown>) => String(s?.titulo || '').trim() && String(s?.texto || '').trim()).slice(0, n);
    if (slides.length !== n) throw new Error(`${slides.length} de ${n} slides`);
    if (!d.capa?.titulo?.trim() || !d.final?.titulo?.trim()) throw new Error('sem capa ou final');
    const vistos = new Set<string>();
    for (const s of slides) { const k = norm(s.titulo); if (vistos.has(k)) throw new Error('slide repetido'); vistos.add(k); }
    return {
      pauta: limpo(d.pauta, 200), titulo: limpo(d.titulo, 60) || limpo(d.capa.titulo, 60),
      capa: { titulo: fix(d.capa.titulo, 90), subtitulo: fix(d.capa.subtitulo, 120) },
      slides: slides.map((s: Record<string, unknown>) => {
        const titulo = fix(String(s.titulo || '').replace(/^\s*\d+\s*[.)\-–:]\s*/, ''), 80), dest = limpo(s.destaque, 40);
        return { titulo, texto: fix(s.texto, 260), icone: ICONES_CAR.includes(String(s.icone)) ? String(s.icone) : 'sparkles',
          destaque: dest && norm(titulo).includes(norm(dest)) ? dest : '', antes: fix(s.antes, 140), foto: limpo(s.foto, 300), busca: limpo(s.busca, 60), foto_usuario: Number(s.foto_usuario) };
      }),
      final: { titulo: fix(d.final.titulo, 80), texto: fix(d.final.texto, 200), cta: fix(d.final.cta, 40) },
      legenda: semInvencao(String(d.legenda || '').replace(/[<>{}]/g, '').trim().slice(0, 900), numeros),
      hashtags: (d.hashtags || []).map((h: string) => `#${norm(String(h)).replace(/\s+/g, '')}`).filter((h: string) => h.length > 2).slice(0, 8),
      arte: { prompt: limpo(d.arte?.prompt, 400), busca: limpo(d.arte?.busca, 60) || b.negocio.split(/[,.-]/)[0], foto_usuario: Number(d.arte.foto_usuario) },
      svg: svgSeguro(d.arte?.svg),
    };
  }, falhar, anon, prazoFinal ? prazoFinal - 3000 : undefined);
  if (!g.valor) { await registrar(uid, 'carrossel', g, 0, { prazoFinal }); return null; }
  const v = g.valor as Record<string, unknown> & { arte: { prompt: string; busca: string; foto_usuario: number }; svg: string; slides: { foto_usuario: number }[] };
  // Com foto da pessoa ('minha'), a capa usa a foto dela. Sem ela: foto pronta do banco de imagens; se o banco não achar
  // nada, a ilustração em SVG que o Gemini desenhou (grátis, já veio na resposta)
  // Até 3 slides do miolo (4 com 6 ou mais) ganham foto própria do banco (a IA escolhe quais)
  const alvoFotos = n >= 6 ? 4 : 3, todos = v.slides as Record<string, unknown>[];
  const slidesFoto = todos.filter((s) => Number(s.foto_usuario) < 0 && (s.foto || s.busca)).slice(0, alvoFotos);
  // A IA marcou menos slides do que devia: os que faltam ganham foto do assunto do próprio slide, alternados
  for (const s of todos.filter((_, k) => k % 2 === 0).concat(todos)) {
    if (slidesFoto.length >= alvoFotos) break;
    if (slidesFoto.includes(s) || Number(s.foto_usuario) >= 0) continue;
    s.foto = `editorial photo, ${s.titulo}, ${b.negocio}, natural light, no text, no letters, no logo`; slidesFoto.push(s);
  }
  // Fotos do banco da capa e dos slides: embedding opção 1 (mesmo mecanismo
  // da LP); se o lote falhar, fotosCarrossel volta ao caminho antigo.
  const { arte, fotos, fotosPor, custoEmbeddingUsd, tokensEmbedding } = await fotosCarrossel(
    v.arte.foto_usuario >= 0 ? null : v.arte.busca,
    slidesFoto.map((s) => ({ busca: String(s.busca || ''), titulo: String(s.titulo || ''), texto: String(s.texto || '') })),
    prazoFinal ? prazoFinal - 5000 : undefined,
  );
  slidesFoto.forEach((s, k) => { if (fotos[k]) s.imagem = fotos[k]; });
  for (const s of v.slides as Record<string, unknown>[]) { delete s.foto; delete s.busca; }
  await registrar(uid, 'carrossel', g, (arte ? 1 : 0) + fotos.filter(Boolean).length, { custoExtraUsd: custoEmbeddingUsd, tokensExtraIn: tokensEmbedding, prazoFinal });
  return { ...v, objetivo, formato, imagem: arte, foto_usuario: v.arte.foto_usuario, paleta: paletaCarrossel(paleta), modelo: g.modelo, ms: g.ms, tentativas: g.tentativas.length, fotosPor };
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

function paletaCarrossel(p: PaletaUsuario | null) {
  if (!p) return null;
  const segura = paletaSegura(p);
  const suave = /^#[0-9a-f]{6}$/i.test(String(p.suave || '')) ? String(p.suave).toLowerCase() : segura.texto;
  const contrasteSuave = Math.min(contraste(suave, segura.fundo), contraste(suave, segura.fundo2));
  return { ...segura, suave: contrasteSuave >= 4.5 ? suave : segura.texto, preset: p.preset };
}
