// Briefing e utilitários compartilhados entre os geradores: leitura e limpeza dos campos, paleta,
// fotos do usuário, links de contato, escape de atributo, ícones e a trava contra número inventado.
// Não importa de nenhum módulo do projeto.

// Briefing: só texto, cada campo com teto. Nada do navegador vira instrução (vai entre <briefing> como dado).
export function limpo(v: unknown, max: number) { return String(v ?? '').replace(/[<>{}]/g, '').replace(/\s+/g, ' ').trim().slice(0, max); }
export function nomeNegocio(b: Record<string, unknown>, max: number) {
  const origem = String(b.negocio || b.briefing || '');
  const nome = origem.match(/(?:neg[oó]cio(?:\s+e\s+cidade)?|empresa|marca)\s*:\s*([^\n.;]+)/i)?.[1] || origem;
  return limpo(nome, max);
}
export function lerBriefing(b: Record<string, unknown>, campos: [string, number, boolean][]) {
  const out: Record<string, string> = {};
  for (const [k, max, obrig] of campos) {
    out[k] = limpo(b?.[k], max);
    if (obrig && out[k].length < 2) throw new Error(`Preencha o campo "${k}".`);
  }
  return out;
}
export const briefingTexto = (b: Record<string, string | undefined>, rotulos: Record<string, string | undefined>) =>
  `<briefing>\n${Object.entries(rotulos).map(([k, r]) => `${r}: ${b[k] || '(não informado)'}`).join('\n')}\n</briefing>`;
type FotoUsuario = { id: number; mime_type: string; data: string };
type ParteGemini = { text: string } | { inline_data: { mime_type: string; data: string } };
export type PaletaUsuario = { preset?: string; fundo?: string; fundo2?: string; texto?: string; suave?: string; principal?: string; destaque?: string };
export function paletaDoBriefing(v: unknown): PaletaUsuario | null {
  if (v == null) return null;
  if (typeof v === 'string') {
    try { v = JSON.parse(v); } catch { throw new Error('Revise o mapa de cores.'); }
  }
  if (typeof v !== 'object' || Array.isArray(v)) throw new Error('Revise o mapa de cores.');
  const p = v as Record<string, unknown>, out: PaletaUsuario = {};
  const chaves = ['fundo', 'fundo2', 'texto', 'suave', 'principal', 'destaque'] as const;
  for (const k of chaves) {
    if (p[k] === undefined) continue;
    const c = String(p[k]);
    if (!/^#[0-9a-f]{6}$/i.test(c)) throw new Error('Revise o mapa de cores.');
    out[k] = c.toLowerCase();
  }
  out.preset = typeof p.preset === 'string' ? p.preset : undefined;
  return out.fundo || out.principal ? out : null;
}
export function fotosDoBriefing(v: unknown): FotoUsuario[] {
  if (v == null) return [];
  if (!Array.isArray(v) || v.length > 3) throw new Error('Envie no máximo 3 fotos.');
  return v.map((item, id) => {
    const m = /^data:(image\/(?:jpeg|png|webp));base64,([A-Za-z0-9+/=]+)$/.exec(String(item));
    if (!m || m[2].length > 1200000) throw new Error(`A foto ${id + 1} não pôde ser lida. Tente uma imagem menor.`);
    return { id, mime_type: m[1], data: m[2] };
  });
}
export function partesComFotos(texto: string, fotos: FotoUsuario[]): ParteGemini[] {
  return [{ text: texto }, ...fotos.flatMap((f) => [
    { text: `Foto enviada ${f.id}. Analise esta imagem para escolher onde ela combina.` },
    { inline_data: { mime_type: f.mime_type, data: f.data } },
  ])];
}

// ---- Página de vendas ----
export function whatsappLink(numero: string, oferta: string, tipo = 'landing-page') {
  let d = numero.replace(/\D/g, '');
  if (d.length === 10 || d.length === 11) d = '55' + d;
  if (d.length < 12 || d.length > 13) throw new Error('Confira o WhatsApp: use DDD e número, como (62) 99999-1234.');
  if (tipo === 'cardapio') return `https://wa.me/${d}?text=${encodeURIComponent('Olá! Vi o cardápio e quero fazer um pedido.')}`;
  if (tipo === 'perfil-pessoal') return `https://wa.me/${d}?text=${encodeURIComponent('Olá! Vi seu perfil e quero saber mais.')}`;
  const assunto = oferta ? ` sobre ${oferta.split(/[.,;]/)[0].slice(0, 80)}` : '';
  const msg = `Olá! Vi a página e quero saber mais${assunto}.`;
  return `https://wa.me/${d}?text=${encodeURIComponent(msg)}`;
}
// Contato que não é WhatsApp: primeira URL ou e-mail no texto do briefing.
function contatoDoBriefing(texto: string): string {
  const email = /[A-Za-z0-9._%+-]+@[A-Za-z0-9.-]+\.[A-Za-z]{2,}/.exec(texto);
  const url = /https?:\/\/[^\s<>"')\]]+/.exec(texto);
  const achados = [email, url].filter((m): m is RegExpExecArray => Boolean(m));
  if (!achados.length) return '';
  achados.sort((a, b) => a.index - b.index);
  return achados[0][0].replace(/[.,;)]+$/, '');
}
function linkDoContato(contato: string): string {
  return contato.includes('@') ? `mailto:${contato}` : contato;
}
export function instagramLink(perfil: string) {
  const raw = limpo(perfil, 120);
  if (!raw) return '';
  const instagramUrl = /^(?:https?:\/\/)?(?:www\.)?instagram\.com(?:\/|$)/i.test(raw);
  let nome = raw.replace(/^@/, '');
  if (instagramUrl) {
    const url = new URL(/^[a-z]+:\/\//i.test(raw) ? raw : `https://${raw}`);
    const partes = url.pathname.split('/').filter(Boolean);
    nome = partes.length === 1 ? partes[0] : '';
  }
  if (!/^[a-zA-Z0-9._]{1,30}$/.test(nome)) throw new Error('Confira o Instagram: use @seuperfil ou instagram.com/seuperfil.');
  return `https://www.instagram.com/${nome}/`;
}

export const norm = (s: string) => s.toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, '').replace(/[^a-z0-9 ]/g, ' ').replace(/\s+/g, ' ').trim();
// Número que não veio do briefing (preço, %, quantidade de clientes…) vira [preencha: …]. Lista de "3 erros" e afins fica.
export function semInvencao(s: string, numerosBriefing: Set<string>) {
  const re = /(R\$\s?\d[\d.]*(?:,\d+)?|\d[\d.]*(?:,\d+)?\s?%|\d[\d.]*(?:,\d+)?\s?(?:mil\s)?(?:clientes|alunos|pessoas|vendas|pedidos|seguidores|anos|avalia[çc][õo]es|estrelas|pacientes|unidades|kg|reais))/gi;
  return s.replace(re, (m) => {
    const n = (m.match(/\d[\d.]*(?:,\d+)?/) || [''])[0].replace(/\./g, '').split(',')[0];
    return numerosBriefing.has(n) ? m : '[preencha: número real]';
  });
}

// Os ícones que o site desenha nos slides (Lucide, os mesmos de assets/js/icones.js)
export const ICONES_CAR = ['check', 'x', 'target', 'trending-up', 'clock', 'timer', 'wallet', 'badge-dollar-sign', 'credit-card', 'users', 'user', 'message-circle',
  'send', 'mail', 'map-pin', 'house', 'briefcase', 'gift', 'star', 'trophy', 'flame', 'sparkles', 'shield', 'lock', 'eye', 'search', 'list-checks',
  'triangle-alert', 'circle-help', 'book-open', 'graduation-cap', 'palette', 'image', 'play', 'package', 'layers', 'cog', 'cpu', 'compass', 'flag',
  'magnet', 'gauge', 'footprints', 'mountain', 'bell', 'calendar', 'heart', 'smartphone', 'camera', 'shopping-cart', 'coffee', 'dumbbell', 'scissors', 'utensils', 'stethoscope', 'car', 'lightbulb', 'rocket', 'zap'];

// Contraste (WCAG) para o texto aparecer no celular, mesmo com a paleta que a IA escolheu
const lum = (h: string) => { const v = [1, 3, 5].map((i) => parseInt(h.slice(i, i + 2), 16) / 255).map((x) => (x <= 0.03928 ? x / 12.92 : ((x + 0.055) / 1.055) ** 2.4)); return 0.2126 * v[0] + 0.7152 * v[1] + 0.0722 * v[2]; };
export const contraste = (a: string, b: string) => { const [x, y] = [lum(a), lum(b)].sort((m, n) => n - m); return (x + 0.05) / (y + 0.05); };
export function paletaSegura(p: PaletaUsuario | Record<string, unknown>) {
  const hex = (v: unknown, padrao: string) => { const s = String(v || '').trim(); return /^#[0-9a-f]{6}$/i.test(s) ? s.toLowerCase() : /^#[0-9a-f]{3}$/i.test(s) ? `#${s.slice(1).split('').map((c) => c + c).join('')}`.toLowerCase() : padrao; };
  const r = { fundo: hex(p?.fundo, '#1b0039'), fundo2: hex(p?.fundo2, '#4a0f8f'), texto: hex(p?.texto, '#ffffff'), destaque: hex(p?.destaque, '#dfff3f') };
  // Os 2 fundos da mesma família (um escuro e outro claro não deixam o texto aparecer nos dois): o 2º vira o 1º um pouco mais claro ou escuro
  if (contraste(r.fundo, r.fundo2) > 1.8) {
    const escuro0 = lum(r.fundo) < 0.2;
    r.fundo2 = `#${[1, 3, 5].map((i) => parseInt(r.fundo.slice(i, i + 2), 16)).map((x) => Math.round(escuro0 ? x + (255 - x) * 0.16 : x * 0.9).toString(16).padStart(2, '0')).join('')}`;
  }
  const pior = (c: string) => Math.min(contraste(c, r.fundo), contraste(c, r.fundo2));
  if (pior(r.texto) < 4.5) r.texto = pior('#ffffff') >= pior('#111111') ? '#ffffff' : '#111111';
  if (pior(r.destaque) < 3) {
    const escuro = lum(r.fundo) < 0.25;
    for (let k = 1; k <= 10 && pior(r.destaque) < 3; k++) {
      const v = [1, 3, 5].map((i) => parseInt(r.destaque.slice(i, i + 2), 16)).map((x) => Math.round(escuro ? x + (255 - x) * 0.15 : x * 0.85));
      r.destaque = `#${v.map((x) => x.toString(16).padStart(2, '0')).join('')}`;
    }
  }
  return r;
}
