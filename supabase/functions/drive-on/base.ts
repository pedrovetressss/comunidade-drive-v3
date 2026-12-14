// Base da função drive-on: segredos do ambiente, cliente do Supabase, CORS, resposta JSON,
// quem é anônimo e a leitura em cache dos arquivos de instrução (.md). Não importa de nenhum módulo do projeto.
import { createClient } from 'npm:@supabase/supabase-js@2';
import { AsyncLocalStorage } from 'node:async_hooks';

// Item 60: chave ausente falha rápido, nomeando o que falta (nunca o valor).
// Antes, GEMINI vazio só aparecia como erro de geração depois da cota, e
// SUPABASE_URL ausente derrubava com mensagem crua do cliente. MAGNIFIC é
// opcional de propósito: sem ele a LP ainda gera com os textos e as fotos
// caem no caminho sem banco — mas o aviso fica no log desde a partida.
export function chavesFaltando(get: (nome: string) => string | undefined): string[] {
  return ['SUPABASE_URL', 'SUPABASE_SERVICE_ROLE_KEY', 'GEMINI_API_KEY'].filter((nome) => !get(nome));
}
const faltando = chavesFaltando((nome) => Deno.env.get(nome));
if (faltando.length) throw new Error(`Configuração ausente na função drive-on: ${faltando.join(', ')}`);
export const GEMINI = Deno.env.get('GEMINI_API_KEY') ?? '';
export const MAGNIFIC = Deno.env.get('MAGNIFIC_API_KEY') ?? Deno.env.get('FREEPIK_API_KEY') ?? '';
if (!MAGNIFIC) console.error(JSON.stringify({ evento: 'config_ausente', nivel: 'erro', chave: 'MAGNIFIC_API_KEY' }));
// Sem o segredo do cron o rascunho da manhã nunca entra — e antes isso era
// silencioso. Mesmo aviso nomeando a chave (nunca o valor).
export const SEGREDO_CRON = Deno.env.get('CARROSSEL_MANHA_SEGREDO') ?? '';
if (!SEGREDO_CRON) console.error(JSON.stringify({ evento: 'config_ausente', nivel: 'erro', chave: 'CARROSSEL_MANHA_SEGREDO' }));
export const sb = createClient(Deno.env.get('SUPABASE_URL')!, Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')!, { auth: { persistSession: false } });

// Item 60: comparação de segredo em tempo constante. O `===` antigo parava
// no primeiro caractere diferente, vazando pelo tempo de resposta quantos
// caracteres estavam certos. Aqui os dois lados viram hash do mesmo tamanho
// e a comparação percorre tudo; segredo vazio nunca confere.
export function segredoConfere(recebido: string, esperado: string): boolean {
  if (!recebido || !esperado) return false;
  const a = new TextEncoder().encode(recebido);
  const b = new TextEncoder().encode(esperado);
  let dif = a.length ^ b.length;
  const n = Math.max(a.length, b.length);
  for (let i = 0; i < n; i++) dif |= (a[i % a.length] ?? 0) ^ (b[i % b.length] ?? 0);
  return dif === 0;
}

// O que o anônimo pode gerar (o resto — chat, posts, clone, lp-assets — pede conta grátis).
export const ACOES_ANONIMO = ['lp', 'carrossel', 'motion'];
// O JWT anônimo carrega is_anonymous=true (e provider 'anonymous' no app_metadata).
export function usuarioAnonimo(u: unknown): boolean {
  const x = u as { is_anonymous?: unknown; app_metadata?: { provider?: unknown } } | null | undefined;
  return x?.is_anonymous === true || x?.app_metadata?.provider === 'anonymous';
}

// Item 60: CORS só das origens que usam a função de verdade — a landing e o
// app no GitHub Pages e o servidor local de teste (127.0.0.1/localhost,
// qualquer porta). Antes era `*`: qualquer site podia chamar a função do
// navegador da pessoa (o token ainda protegia, mas a porta ficava aberta à
// toa). Pedido sem Origin (pg_cron, ferramenta) não recebe o cabeçalho e
// continua funcionando igual, porque CORS só vale para navegador.
const ORIGENS_REAIS = new Set(['https://pedrovetressss.github.io']);
export function origemPermitida(origem: string | null): string | null {
  if (!origem) return null;
  if (ORIGENS_REAIS.has(origem)) return origem;
  try {
    const u = new URL(origem);
    if ((u.protocol === 'http:' || u.protocol === 'https:')
      && (u.hostname === '127.0.0.1' || u.hostname === 'localhost')) return origem;
  } catch { /* origem inválida não entra */ }
  return null;
}
export function corsPara(req: Request): Record<string, string> {
  const origem = origemPermitida(req.headers.get('Origin'));
  return {
    ...(origem ? { 'Access-Control-Allow-Origin': origem, Vary: 'Origin' } : {}),
    'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type, x-drive-cron',
    'Access-Control-Allow-Methods': 'POST, OPTIONS',
  };
}
// A origem do pedido atual viaja com a execução (sem misturar pedidos ao
// mesmo tempo) para `json()` responder com o CORS certo sem mudar a
// assinatura de todos os lugares que respondem.
const contextoCors = new AsyncLocalStorage<Record<string, string>>();
export function comCorsDoPedido<T>(req: Request, trabalho: () => Promise<T>): Promise<T> {
  return contextoCors.run(corsPara(req), trabalho);
}
export const CORS = {
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type, x-drive-cron',
  'Access-Control-Allow-Methods': 'POST, OPTIONS',
};
export const json = (status: number, obj: unknown) => new Response(JSON.stringify(obj), {
  status,
  headers: { ...(contextoCors.getStore() ?? CORS), 'Content-Type': 'application/json' },
});

const textos: Record<string, string> = {};
export async function texto(nome: string) {
  if (!textos[nome]) textos[nome] = await Deno.readTextFile(new URL(`./${nome}`, import.meta.url));
  return textos[nome];
}
