// Base da função drive-on: segredos do ambiente, cliente do Supabase, CORS, resposta JSON,
// quem é anônimo e a leitura em cache dos arquivos de instrução (.md). Não importa de nenhum módulo do projeto.
import { createClient } from 'npm:@supabase/supabase-js@2';

export const GEMINI = Deno.env.get('GEMINI_API_KEY') ?? '';
export const MAGNIFIC = Deno.env.get('MAGNIFIC_API_KEY') ?? Deno.env.get('FREEPIK_API_KEY') ?? '';
export const sb = createClient(Deno.env.get('SUPABASE_URL')!, Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')!, { auth: { persistSession: false } });

// O que o anônimo pode gerar (o resto — chat, posts, clone, lp-assets — pede conta grátis).
export const ACOES_ANONIMO = ['lp', 'carrossel', 'motion'];
// O JWT anônimo carrega is_anonymous=true (e provider 'anonymous' no app_metadata).
export function usuarioAnonimo(u: unknown): boolean {
  const x = u as { is_anonymous?: unknown; app_metadata?: { provider?: unknown } } | null | undefined;
  return x?.is_anonymous === true || x?.app_metadata?.provider === 'anonymous';
}
// US$ por 1 milhão de tokens (entrada, saída com raciocínio, entrada em cache), tabela do Google AI Studio de 07/12/2026

export const CORS = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
  'Access-Control-Allow-Methods': 'POST, OPTIONS',
};
export const json = (status: number, obj: unknown) => new Response(JSON.stringify(obj), { status, headers: { ...CORS, 'Content-Type': 'application/json' } });

const textos: Record<string, string> = {};
export async function texto(nome: string) {
  if (!textos[nome]) textos[nome] = await Deno.readTextFile(new URL(`./${nome}`, import.meta.url));
  return textos[nome];
}
