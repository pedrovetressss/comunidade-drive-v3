// Ação 'motion': cenas da biblioteca do motor do site, tempos e paleta segura.
// Importa de base.ts, modelos.ts, logs.ts, briefing.ts e midia.ts.
import { texto } from './base.ts';
import { gerar } from './modelos.ts';
import { registrar } from './logs.ts';
import { briefingTexto, erroParaPessoa, fotosDoBriefing, ICONES_CAR, lerBriefing, limpo, nomeNegocio, paletaDoBriefing, paletaSegura, partesComFotos, semInvencao } from './briefing.ts';
import { arteBanco, semFotoRepetida } from './midia.ts';

// ---- Animação em motion (Parte 3C) ----
// O Gemini escreve as frases a partir do briefing (ou preserva as exatas) e escolhe as cenas; o motor do site desenha e o navegador grava.
const FORMATOS: Record<string, [number, number, string]> = { '9:16': [1080, 1920, 'Reels/Stories 9:16'], '1:1': [1080, 1080, 'Feed 1:1'], '16:9': [1920, 1080, 'Horizontal 16:9'] };
const ESTILOS = ['Texto cinético', 'Dados e números', 'Revelação de produto', 'Antes e depois', 'Passo a passo'];
const TRANSICOES = ['corte', 'fade', 'deslizar', 'zoom', 'cortina', 'chicote', 'circulo'];
// Parte 3.5: a IA escolhe a cena da biblioteca fixa do motor (assets/js/motion.js, BIB); ninguém mais escreve código de cena
const CENAS = ['manchete', 'numero', 'cartao', 'produto', 'passo'];
const EFEITOS_MANCHETE = ['slide up', 'split text', 'kinetic typography', 'blur in', 'mask reveal', 'typewriter', 'zoom punch', 'scale in'];

// Tempo de cada cena: sem buraco, até a duração pedida, e com tempo de leitura (0,9 s + 0,3 s por palavra)
function ajustarTempos(cenas: { inicio: number; fim: number; frase: number }[], dur: number, textos: string[]) {
  const n = cenas.length;
  let d = cenas.map((c) => Math.max(0.3, Number(c.fim) - Number(c.inicio) || 1));
  const precisa = cenas.map((c, i) => {
    const w = (textos[c.frase] || '').split(/\s+/).filter(Boolean).length;
    return i === n - 1 ? Math.max(2, 1 + 0.25 * w) : w ? Math.min(4.5, Math.max(1.5, 0.9 + 0.3 * w)) : 1;
  });
  const soma = (a: number[]) => a.reduce((x, y) => x + y, 0);
  if (soma(precisa) >= dur) d = precisa.map((x) => (x * dur) / soma(precisa));
  else {
    const fixo = new Array(n).fill(false);
    for (let it = 0; it < 8; it++) {
      const livres = d.map((_, i) => i).filter((i) => !fixo[i]);
      const resto = dur - soma(d.filter((_, i) => fixo[i]));
      const sl = soma(livres.map((i) => d[i])) || 1;
      livres.forEach((i) => { d[i] = (d[i] * resto) / sl; });
      let mudou = false;
      for (const i of livres) if (d[i] < precisa[i] - 1e-6) { d[i] = precisa[i]; fixo[i] = true; mudou = true; }
      if (!mudou) break;
    }
  }
  const k = dur / soma(d); let t = 0;
  cenas.forEach((c, i) => { c.inicio = Math.round(t * 100) / 100; t += d[i] * k; c.fim = i === n - 1 ? dur : Math.round(t * 100) / 100; });
}
export async function motion(uid: string, briefing: Record<string, unknown>, falhar: number, anon = false, prazoFinal?: number) {
  const fotosUsuario = fotosDoBriefing(briefing?.fotos_usuario);
  const moderno = typeof briefing?.briefing === 'string';
  const b = moderno
    ? { ...lerBriefing(briefing, [['briefing', 1200, true], ['cta', 60, true], ['tom', 80, true]]), negocio: nomeNegocio(briefing, 200) }
    : lerBriefing(briefing, [['negocio', 200, true], ['cores', 80, false], ['cta', 60, true], ['briefing_extra', 400, false]]);
  const negocioSeparado = moderno && limpo(briefing.negocio, 200);
  const numeros = new Set((Object.values(b).join(' ').match(/\d[\d.]*(?:,\d+)?/g) || []).map((n) => n.replace(/\./g, '').split(',')[0]));
  const linhasFrases = String(briefing?.frases ?? '').split(/\r?\n/).map((f) => f.trim()).filter(Boolean);
  if (linhasFrases.length > 5) throw erroParaPessoa('Use no máximo 5 frases exatas.');
  if (linhasFrases.some((f) => f.length > 80 || limpo(f, 80).length < 2)) throw erroParaPessoa('Cada frase exata deve ter de 2 a 80 caracteres.');
  const frasesManuais = linhasFrases.map((f) => limpo(f, 80));
  const formato = FORMATOS[String(briefing?.formato)] ? String(briefing?.formato) : '9:16';
  const [w, h, rotFormato] = FORMATOS[formato];
  const duracao = Math.min(20, Math.max(6, Math.round(Number(briefing?.duracao) || 12)));
  const quantidadeFrases = frasesManuais.length || Math.min(5, Math.max(3, Math.round(duracao / 3)));
  const estilo = ESTILOS.includes(String(briefing?.estilo)) ? String(briefing?.estilo) : ESTILOS[0];
  // Piloto HTML "Produto hero": template determinístico do site, com slots
  // só de texto e as cores escolhidas. A IA continua escrevendo só as
  // frases/chamada (e as cenas do motor clássico, que segue intacto como
  // caminho padrão); o servidor só valida e devolve o modelo escolhido.
  const template = briefing?.template === 'produto-hero' ? 'produto-hero' : 'motor';
  const paletaEscolhida = paletaDoBriefing(briefing?.paleta);
  const ctaDoUsuario = b.cta === 'Use a chamada do briefing' ? '' : b.cta;
  let frases = frasesManuais;
  let ctaFinal = ctaDoUsuario;
  const sistema = await texto('motion.md');
  const dados = moderno
    ? { ...(negocioSeparado ? { negocio: b.negocio } : {}), briefing: b.briefing, tom: b.tom, cta: b.cta, formato: `${rotFormato} (${w}×${h})`, duracao: `${duracao} segundos`, estilo }
    : { ...b, formato: `${rotFormato} (${w}×${h})`, duracao: `${duracao} segundos`, estilo };
  const rotulos = moderno
    ? { ...(negocioSeparado ? { negocio: 'Negócio e cidade' } : {}), briefing: 'Briefing completo: negócio e cidade, o que anunciar, para quem, oferta e resultado real', tom: 'Tom', cta: 'Chamada final', formato: 'Formato', duracao: 'Duração', estilo: 'Estilo' }
    : { negocio: 'Negócio e o que o vídeo anuncia', cores: 'Cores da marca', cta: 'Chamada final', briefing_extra: 'Briefing adicional sobre o que a pessoa quer', formato: 'Formato', duracao: 'Duração', estilo: 'Estilo' };
  const textoFrases = frasesManuais.length
    ? `<frases exatas>\n${frasesManuais.map((t, i) => `${i}: ${t}`).join('\n')}\n</frases exatas>\nUse essas frases sem reescrever.`
    : `Escreva exatamente ${quantidadeFrases} frases curtas para aparecer na tela, baseadas no briefing.`;
  const corpo = {
    systemInstruction: { parts: [{ text: sistema }] },
    contents: [{ role: 'user', parts: partesComFotos(`${briefingTexto({ ...dados, fotos: fotosUsuario.length ? fotosUsuario.map((f) => f.id).join(', ') : 'nenhuma' }, { ...rotulos, fotos: 'Fotos anexadas e seus índices' })}\n${textoFrases}\nEscolha as cenas e indique foto_usuario (índice da foto anexada; -1 se nenhuma se encaixar). Não invente dados.`, fotosUsuario) }],
    generationConfig: {
      temperature: 0.5, maxOutputTokens: 3000, thinkingConfig: { thinkingLevel: 'low' }, responseMimeType: 'application/json',
      responseJsonSchema: {
        type: 'object', required: ['titulo', 'frases', 'cta', 'paleta', 'cenas'], properties: {
          titulo: { type: 'string' },
          frases: { type: 'array', minItems: quantidadeFrases, maxItems: quantidadeFrases, items: { type: 'string' } },
          cta: { type: 'string' },
          paleta: { type: 'object', required: ['fundo', 'fundo2', 'texto', 'destaque'], properties: { fundo: { type: 'string' }, fundo2: { type: 'string' }, texto: { type: 'string' }, destaque: { type: 'string' } } },
          cenas: { type: 'array', minItems: quantidadeFrases, maxItems: quantidadeFrases, items: { type: 'object', required: ['frase', 'cena', 'efeito', 'transicao', 'icone', 'foto_usuario'], properties: {
            frase: { type: 'integer' }, cena: { type: 'string', enum: CENAS }, efeito: { type: 'string', enum: EFEITOS_MANCHETE }, transicao: { type: 'string', enum: TRANSICOES },
            icone: { type: 'string', enum: ICONES_CAR }, foto: { type: 'string' }, foto_usuario: { type: 'integer', minimum: -1, maximum: 2 } } } },
        },
      },
    },
  };
  const g = await gerar('motion', corpo, (t) => {
    const d = JSON.parse(t);
    if (!Array.isArray(d.frases) || d.frases.length !== quantidadeFrases) throw new Error('quantidade de frases diferente do pedido');
    if (!Array.isArray(d.cenas) || d.cenas.length !== quantidadeFrases) throw new Error('quantidade de cenas diferente das frases');
    if (d.cenas.some((c: Record<string, unknown>) => !Number.isInteger(c.foto_usuario) || Number(c.foto_usuario) < -1 || Number(c.foto_usuario) >= fotosUsuario.length)) throw new Error('foto_usuario fora das imagens enviadas');
    const fotosUsadas = d.cenas.map((c: Record<string, unknown>) => Number(c.foto_usuario)).filter((i: number) => i >= 0);
    if (new Set(fotosUsadas).size !== fotosUsadas.length) throw new Error('foto repetida em mais de uma cena');
    frases = frasesManuais.length ? frasesManuais : d.frases.map((f: unknown) => semInvencao(limpo(f, 80), numeros));
    ctaFinal = ctaDoUsuario || semInvencao(limpo(d.cta, 60), numeros);
    if (frases.some((f) => f.length < 2) || ctaFinal.length < 2) throw new Error('frases ou chamada final vazias');
    const textos = [...frases, ctaFinal];
    // O miolo: 1 cena por frase, na ordem, com a cena da biblioteca que a IA escolheu (a que faltar vira "manchete")
    const porFrase = new Map<number, Record<string, unknown>>();
    for (const c of d.cenas) if (Number.isInteger(c?.frase) && c.frase >= 0 && c.frase < frases.length && !porFrase.has(c.frase)) porFrase.set(c.frase, c);
    const motivos = frases.map((_, k) => k).filter((k) => !porFrase.has(k)).map((k) => `frase ${k} sem cena: manchete`);
    const cenas = [
      { inicio: 0, fim: 0, frase: -1, cena: 'abertura', efeito: 'fade in', transicao: 'corte' },
      ...frases.map((_, k) => {
        const c = porFrase.get(k) || {};
        return { inicio: 0, fim: 0, frase: k, cena: CENAS.includes(String(c.cena)) ? String(c.cena) : 'manchete',
          efeito: EFEITOS_MANCHETE.includes(String(c.efeito)) ? String(c.efeito) : 'slide up', transicao: TRANSICOES.includes(String(c.transicao)) ? String(c.transicao) : 'cortina',
          icone: ICONES_CAR.includes(String(c.icone)) ? String(c.icone) : 'sparkles', foto: limpo(c.foto, 300), foto_usuario: Number(c.foto_usuario) };
      }),
      { inicio: 0, fim: 0, frase: textos.length - 1, cena: 'encerramento', efeito: 'spring', transicao: 'deslizar' },
    ];
    cenas[1].transicao = 'corte';
    // Tempos do HyperFrames: abertura curta (1,5 s ou 10%), encerramento de pelo menos 3 s, o miolo com tempo de leitura
    const abre = Math.min(1.5, duracao * 0.1), fecha = Math.max(3, duracao * 0.22);
    const miolo = cenas.slice(1, -1);
    ajustarTempos(miolo, duracao - abre - fecha, textos);
    cenas[0].fim = Math.round(abre * 100) / 100;
    miolo.forEach((c) => { c.inicio = Math.round((c.inicio + abre) * 100) / 100; c.fim = Math.round((c.fim + abre) * 100) / 100; });
    const ult = cenas[cenas.length - 1]; ult.inicio = miolo[miolo.length - 1].fim; ult.fim = duracao;
    return { titulo: limpo(d.titulo, 60) || b.negocio.slice(0, 60), frases, cta: ctaFinal, paleta: paletaSegura({ ...(d.paleta || {}), ...(paletaEscolhida || {}) }), cenas, motivos };
  }, falhar, anon, prazoFinal ? prazoFinal - 3000 : undefined);
  if (!g.valor) { await registrar(uid, 'motion', g, 0, { prazoFinal }); return null; }
  const v = g.valor as { titulo: string; frases: string[]; cta: string; paleta: Record<string, string>; cenas: Record<string, unknown>[]; motivos: string[] };
  const textos = [...v.frases, v.cta];
  // Até 2 cenas ganham foto do banco (a IA escolhe quais); a cena "produto" usa a foto da pessoa quando ela enviou
  const podeFoto = (c: Record<string, unknown>) => ['manchete', 'cartao', 'produto'].includes(String(c.cena)) && Number(c.foto_usuario) < 0;
  const comFoto = v.cenas.filter((c) => c.foto && podeFoto(c)).slice(0, 2);
  // A IA não marcou as 2: as primeiras cenas que podem ter foto ganham uma do assunto da própria frase
  for (const c of v.cenas) {
    if (comFoto.length >= 2) break;
    if (comFoto.includes(c) || !podeFoto(c)) continue;
    c.foto = `editorial photo, ${textos[Number(c.frase)] || ''}, ${b.negocio}, natural light, vertical, no text, no letters, no logo`; comFoto.push(c);
  }
  // Item 27: as cenas dividem o conjunto de usados e o conteúdo baixado é
  // conferido — a mesma foto não sai em duas cenas.
  const usadosFoto = new Set<number>();
  const fotos = semFotoRepetida(await Promise.all(comFoto.map((c) => arteBanco(textos[Number(c.frase)] || b.negocio, prazoFinal ? prazoFinal - 5000 : undefined, usadosFoto))));
  comFoto.forEach((c, k) => { if (fotos[k]) c.imagem = fotos[k]; });
  for (const c of v.cenas) delete c.foto;
  await registrar(uid, 'motion', g, fotos.filter(Boolean).length, { prazoFinal });
  return { titulo: v.titulo, formato, w, h, fps: 30, duracao, estilo, template, paleta: v.paleta, textos, cenas: v.cenas, trocadas: v.motivos, biblioteca: true,
    modelo: g.modelo, ms: g.ms, tentativas: g.tentativas.length };
}
