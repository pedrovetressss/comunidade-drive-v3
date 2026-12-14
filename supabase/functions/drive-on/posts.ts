// Ação 'posts': posts e anúncios a partir do briefing.
// Importa de base.ts, modelos.ts, logs.ts e briefing.ts.
import { texto } from './base.ts';
import { gerar } from './modelos.ts';
import { registrar } from './logs.ts';
import { briefingTexto, lerBriefing, norm, semInvencao } from './briefing.ts';

// ---- Posts e anúncios ----
const ANGULOS = ['dor', 'desejo', 'prova', 'objeção', 'oferta'];

export async function posts(uid: string, briefing: Record<string, unknown>, falhar: number, prazoFinal?: number) {
  const moderno = typeof briefing?.briefing === 'string';
  const b = moderno
    ? lerBriefing(briefing, [['briefing', 1200, true], ['rede', 60, true], ['tom', 80, true]])
    : lerBriefing(briefing, [['negocio', 160, true], ['oferta', 240, true], ['publico', 300, true], ['diferencial', 240, true], ['rede', 60, true], ['tom', 80, true], ['prova', 300, false]]);
  const numeros = new Set((Object.values(b).join(' ').match(/\d[\d.]*(?:,\d+)?/g) || []).map((n) => n.replace(/\./g, '').split(',')[0]));
  const sistema = await texto('posts-anuncios.md');
  const str = { type: 'string' };
  const rotulos = moderno
    ? { briefing: 'Briefing completo: negócio e cidade, oferta e preço, público, diferencial, prova real e ação desejada', rede: 'Rede', tom: 'Tom' }
    : { negocio: 'Negócio e nicho', oferta: 'Oferta e preço', publico: 'Público e dor', diferencial: 'Diferencial', rede: 'Rede', tom: 'Tom', prova: 'Prova' };
  const corpo = {
    systemInstruction: { parts: [{ text: sistema }] },
    contents: [{ role: 'user', parts: [{ text: `${briefingTexto(b, rotulos)}\nGere os 10 ganchos e os 5 anúncios.` }] }],
    generationConfig: {
      temperature: 0.35, maxOutputTokens: 8000, thinkingConfig: { thinkingLevel: 'low' }, responseMimeType: 'application/json',
      responseJsonSchema: {
        type: 'object', required: ['ganchos', 'anuncios'], properties: {
          ganchos: { type: 'array', minItems: 10, maxItems: 10, items: { type: 'object', required: ['formato', 'gancho', 'primeira_frase'], properties: { formato: str, gancho: str, primeira_frase: str } } },
          anuncios: { type: 'array', minItems: 5, maxItems: 5, items: { type: 'object', required: ['angulo', 'titulo', 'texto', 'cta'], properties: { angulo: { type: 'string', enum: ANGULOS }, titulo: str, texto: str, cta: str } } },
        },
      },
    },
  };
  const g = await gerar('posts', corpo, (t) => {
    const d = JSON.parse(t);
    const gs = (d.ganchos || []).filter((x: Record<string, string>) => x?.formato?.trim() && x?.gancho?.trim() && x?.primeira_frase?.trim());
    if (gs.length < 10) throw new Error(`${gs.length} ganchos`);
    const an = (d.anuncios || []).map((a: Record<string, string>) => ({ ...a, angulo: norm(a.angulo || '') === 'objecao' ? 'objeção' : norm(a.angulo || '') }));
    const porAngulo = ANGULOS.map((ang) => an.find((a: Record<string, string>) => a.angulo === ang && a.titulo?.trim() && a.texto?.trim()));
    if (porAngulo.some((a) => !a)) throw new Error('falta ângulo');
    const vistos = new Set<string>();
    for (const x of [...gs.slice(0, 10).map((x: Record<string, string>) => x.gancho), ...gs.slice(0, 10).map((x: Record<string, string>) => x.primeira_frase), ...porAngulo.map((a) => a.texto)]) {
      const k = norm(x); if (vistos.has(k)) throw new Error('item repetido'); vistos.add(k);
    }
    const fix = (s: string) => semInvencao(String(s).trim(), numeros);
    return {
      ganchos: gs.slice(0, 10).map((x: Record<string, string>) => ({ formato: fix(x.formato), gancho: fix(x.gancho), primeira_frase: fix(x.primeira_frase) })),
      anuncios: porAngulo.map((a) => ({ angulo: a.angulo, titulo: fix(a.titulo), texto: fix(a.texto), cta: fix(a.cta || 'Chamar no WhatsApp') })),
    };
  }, falhar, false, prazoFinal ? prazoFinal - 2000 : undefined);
  await registrar(uid, 'posts', g, 0, { prazoFinal });
  if (!g.valor) return null;
  return { ...(g.valor as object), modelo: g.modelo, ms: g.ms, tentativas: g.tentativas.length };
}
