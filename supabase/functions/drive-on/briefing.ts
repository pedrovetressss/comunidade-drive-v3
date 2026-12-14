// Briefing e utilitários compartilhados entre os geradores: leitura e limpeza dos campos, paleta,
// fotos do usuário, links de contato, escape de atributo, ícones, a trava contra número inventado
// e os utilitários de prazo/rede do Pacote B (orçamento de tempo, download único, corpo com limite).
// Não importa de nenhum módulo do projeto — por isso os utilitários de rede moram aqui: qualquer
// módulo (inclusive lp-stock.ts, que não importa base.ts) pode usá-los sem ciclo e sem arquivo novo
// fora da lista de deploy.

// Item 28: só mensagem marcada com erroParaPessoa chega à tela da pessoa.
// Erro interno (formato, banco, modelo) vira mensagem amigável na resposta
// do handler (index.ts) e o detalhe fica no log — nunca o contrário.
export class ErroParaPessoa extends Error {}
export const erroParaPessoa = (mensagem: string) => new ErroParaPessoa(mensagem);
export function mensagemParaPessoa(erro: unknown, padrao = 'Não deu certo agora. Tente de novo em instantes.'): string {
  return erro instanceof ErroParaPessoa ? erro.message : padrao;
}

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
    if (obrig && out[k].length < 2) throw erroParaPessoa(`Preencha o campo "${k}".`);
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
    try { v = JSON.parse(v); } catch { throw erroParaPessoa('Revise o mapa de cores.'); }
  }
  if (typeof v !== 'object' || Array.isArray(v)) throw erroParaPessoa('Revise o mapa de cores.');
  const p = v as Record<string, unknown>, out: PaletaUsuario = {};
  const chaves = ['fundo', 'fundo2', 'texto', 'suave', 'principal', 'destaque'] as const;
  for (const k of chaves) {
    if (p[k] === undefined) continue;
    const c = String(p[k]);
    if (!/^#[0-9a-f]{6}$/i.test(c)) throw erroParaPessoa('Revise o mapa de cores.');
    out[k] = c.toLowerCase();
  }
  out.preset = typeof p.preset === 'string' ? p.preset : undefined;
  return out.fundo || out.principal ? out : null;
}
export function fotosDoBriefing(v: unknown): FotoUsuario[] {
  if (v == null) return [];
  if (!Array.isArray(v) || v.length > 3) throw erroParaPessoa('Envie no máximo 3 fotos.');
  return v.map((item, id) => {
    const m = /^data:(image\/(?:jpeg|png|webp));base64,([A-Za-z0-9+/=]+)$/.exec(String(item));
    if (!m || m[2].length > 1200000) throw erroParaPessoa(`A foto ${id + 1} não pôde ser lida. Tente uma imagem menor.`);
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
  if (d.length < 12 || d.length > 13) throw erroParaPessoa('Confira o WhatsApp: use DDD e número, como (62) 99999-1234.');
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
  if (!/^[a-zA-Z0-9._]{1,30}$/.test(nome)) throw erroParaPessoa('Confira o Instagram: use @seuperfil ou instagram.com/seuperfil.');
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

// ---------- Prazo e rede (Pacote B, itens 8, 9, 10, 22 e 23) ----------
// Orçamento único da função: a plataforma mata em 150 s; o trabalho para
// aos 135 s desde a entrada, sobrando 15 s para devolver a cota, gravar o
// progresso em erro e responder — em vez de a cota sumir com a função morta.
export const ORCAMENTO_FUNCAO_MS = 135000;
// Teto do corpo do pedido: a LP aceita até 6 MB de arquivos (base64 ≈ 8 MB
// de texto) mais o briefing; 10 MB cobre o maior pedido legítimo e barra o
// resto antes de entrar inteiro na memória.
export const LIMITE_CORPO_BYTES = 10 * 1024 * 1024;

// Quanto tempo uma etapa pode gastar: o menor entre o teto dela e o que
// resta do orçamento único (prazoFinal é um instante em ms, Date.now()).
export function tempoRestanteMs(tetoMs: number, prazoFinal?: number): number {
  if (!prazoFinal) return tetoMs;
  return Math.min(tetoMs, prazoFinal - Date.now());
}
export function erroDePrazo(e: unknown): boolean {
  return /^(prazo|abortado: prazo)/.test(String((e as Error)?.message || e));
}
// Espera uma promessa com prazo: se estourar, rejeita com erro de prazo.
// A operação de fundo pode continuar (não dá para cancelar uma chamada ao
// banco já enviada), mas quem espera não fica preso nela.
export async function comPrazo<T>(promessa: PromiseLike<T>, ms: number, rotulo: string): Promise<T> {
  if (ms <= 0) throw new Error(`prazo: ${rotulo}`);
  let timer: ReturnType<typeof setTimeout> | undefined;
  try {
    return await Promise.race([
      Promise.resolve(promessa),
      new Promise<never>((_ok, rejeita) => { timer = setTimeout(() => rejeita(new Error(`prazo: ${rotulo}`)), ms); }),
    ]);
  } finally { clearTimeout(timer); }
}
// fetch com prazo cobrindo também a leitura do corpo: `usar` recebe a
// resposta e lê o que precisa dentro do mesmo relógio. Sem isso, um corpo
// que trava depois dos cabeçalhos segurava a geração do mesmo jeito.
export async function fetchComPrazo<T>(
  url: string,
  init: RequestInit,
  opcoes: { tetoMs: number; prazoFinal?: number; rotulo: string },
  usar: (r: Response) => Promise<T>,
): Promise<T> {
  const ms = tempoRestanteMs(opcoes.tetoMs, opcoes.prazoFinal);
  if (ms <= 0) throw new Error(`prazo: ${opcoes.rotulo}`);
  const ctrl = new AbortController();
  const timer = setTimeout(() => ctrl.abort('prazo'), ms);
  try {
    const r = await fetch(url, { ...init, signal: ctrl.signal });
    return await usar(r);
  } catch (e) {
    if (ctrl.signal.aborted) throw new Error(`prazo: ${opcoes.rotulo}`);
    throw e;
  } finally { clearTimeout(timer); }
}
// Download único de arquivo do banco de imagens (item 10): só https (no
// endereço pedido e no endereço final, depois de redirecionar), com prazo e
// teto de bytes conferido durante a leitura — arquivo gigante é cortado no
// meio, sem entrar inteiro na memória. Erros: 'download sem https',
// 'download grande demais', 'download HTTP <status>' (com status_http) e
// erro de prazo; quem chama decide a mensagem da tela.
export async function baixarBytes(
  url: string,
  opcoes: { limiteBytes: number; tetoMs?: number; prazoFinal?: number },
): Promise<Uint8Array> {
  let endereco: URL;
  try { endereco = new URL(url); } catch { throw new Error('download sem https'); }
  if (endereco.protocol !== 'https:') throw new Error('download sem https');
  return fetchComPrazo(url, {}, { tetoMs: opcoes.tetoMs ?? 15000, prazoFinal: opcoes.prazoFinal, rotulo: 'download' }, async (r) => {
    if (r.url && new URL(r.url).protocol !== 'https:') throw new Error('download sem https');
    if (!r.ok) {
      const erro = new Error(`download HTTP ${r.status}`) as Error & { status_http?: number };
      erro.status_http = r.status;
      throw erro;
    }
    const declarado = Number(r.headers.get('content-length'));
    if (Number.isFinite(declarado) && declarado > opcoes.limiteBytes) throw new Error('download grande demais');
    if (!r.body) {
      const bytes = new Uint8Array(await r.arrayBuffer());
      if (bytes.length > opcoes.limiteBytes) throw new Error('download grande demais');
      return bytes;
    }
    const leitor = r.body.getReader();
    const partes: Uint8Array[] = [];
    let total = 0;
    for (;;) {
      const { value, done } = await leitor.read();
      if (done) break;
      total += value.length;
      if (total > opcoes.limiteBytes) {
        await leitor.cancel().catch(() => {});
        throw new Error('download grande demais');
      }
      partes.push(value);
    }
    const bytes = new Uint8Array(total);
    let pos = 0;
    for (const parte of partes) { bytes.set(parte, pos); pos += parte.length; }
    return bytes;
  });
}
// Leitura do corpo do pedido com limite de tamanho (item 23): lê em pedaços
// e recusa assim que passar do limite, sem montar o JSON gigante na memória.
// Corpo grande lança erro com `corpoGrande: true`; JSON inválido lança o
// erro de leitura de sempre, para o handler responder como antes.
// Revisão do PR #57 (achado 4): a leitura também corre dentro do prazo
// restante do orçamento (prazoFinal) — corpo que trava no meio do envio não
// segura a função além do orçamento; estourado o prazo, a leitura é
// cancelada e lança erro de prazo para o handler responder 408.
export async function lerCorpoJson(req: Request, limiteBytes: number, prazoFinal?: number): Promise<Record<string, unknown>> {
  const grande = () => {
    const erro = new Error('corpo grande demais') as Error & { corpoGrande?: boolean };
    erro.corpoGrande = true;
    return erro;
  };
  const declarado = Number(req.headers.get('content-length'));
  if (Number.isFinite(declarado) && declarado > limiteBytes) throw grande();
  if (!req.body) throw new Error('pedido sem corpo');
  const leitor = req.body.getReader();
  const partes: Uint8Array[] = [];
  let total = 0;
  for (;;) {
    let pedaco: ReadableStreamReadResult<Uint8Array>;
    try {
      pedaco = prazoFinal
        ? await comPrazo(leitor.read(), prazoFinal - Date.now(), 'leitura do corpo')
        : await leitor.read();
    } catch (e) {
      if (erroDePrazo(e)) await leitor.cancel().catch(() => {});
      throw e;
    }
    const { value, done } = pedaco;
    if (done) break;
    total += value.length;
    if (total > limiteBytes) {
      await leitor.cancel().catch(() => {});
      throw grande();
    }
    partes.push(value);
  }
  const bytes = new Uint8Array(total);
  let pos = 0;
  for (const parte of partes) { bytes.set(parte, pos); pos += parte.length; }
  const dados = JSON.parse(new TextDecoder().decode(bytes)) as unknown;
  if (!dados || typeof dados !== 'object' || Array.isArray(dados)) throw new Error('pedido inválido');
  return dados as Record<string, unknown>;
}
