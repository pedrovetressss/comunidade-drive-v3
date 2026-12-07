// Comunidade DRIVE v3 · webhook da Cakto → liga e desliga o Pro pelo e-mail da compra.
// Segredo: CAKTO_WEBHOOK_SECRET nos secrets do Supabase (nunca no repositório).
// Assinatura: X-Cakto-Signature = "v1=" + HMAC-SHA256(secret, `${X-Cakto-Timestamp}.${corpo cru}`), tolerância de 5 min.
// Sem esses headers, aceita só se o campo `secret` do corpo for igual ao segredo (o teste do painel manda os dois).
// Responde 2xx rápido: a Cakto não reenvia sozinha depois de erro.
import { createClient } from 'npm:@supabase/supabase-js@2';

const ATIVA = new Set(['purchase_approved', 'subscription_renewed', 'subscription_late_recovered', 'subscription_resumed']);
const DESATIVA = new Set(['subscription_canceled', 'refund', 'chargeback']);
const TOLERANCIA_S = 300;

const SEGREDO = Deno.env.get('CAKTO_WEBHOOK_SECRET') ?? '';
const sb = createClient(Deno.env.get('SUPABASE_URL')!, Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')!, {
  auth: { persistSession: false },
});

function iguais(a: string, b: string): boolean {
  if (a.length !== b.length) return false;
  let r = 0;
  for (let i = 0; i < a.length; i++) r |= a.charCodeAt(i) ^ b.charCodeAt(i);
  return r === 0;
}

async function hmacHex(chave: string, msg: string): Promise<string> {
  const k = await crypto.subtle.importKey('raw', new TextEncoder().encode(chave), { name: 'HMAC', hash: 'SHA-256' }, false, ['sign']);
  const sig = await crypto.subtle.sign('HMAC', k, new TextEncoder().encode(msg));
  return [...new Uint8Array(sig)].map((b) => b.toString(16).padStart(2, '0')).join('');
}

async function autentico(req: Request, cru: string, corpo: Record<string, unknown>): Promise<boolean> {
  if (!SEGREDO) return false;
  const assinatura = req.headers.get('x-cakto-signature');
  const ts = req.headers.get('x-cakto-timestamp');
  if (assinatura && ts) {
    const agora = Math.floor(Date.now() / 1000);
    if (!/^\d+$/.test(ts) || Math.abs(agora - Number(ts)) > TOLERANCIA_S) return false;
    const esperado = 'v1=' + (await hmacHex(SEGREDO, `${ts}.${cru}`));
    return iguais(assinatura.trim(), esperado);
  }
  return typeof corpo.secret === 'string' && iguais(corpo.secret, SEGREDO);
}

const resposta = (status: number, obj: unknown) =>
  new Response(JSON.stringify(obj), { status, headers: { 'Content-Type': 'application/json' } });

Deno.serve(async (req) => {
  if (req.method !== 'POST') return resposta(405, { erro: 'use POST' });
  const cru = await req.text();
  let corpo: Record<string, unknown>;
  try { corpo = JSON.parse(cru); } catch { return resposta(400, { erro: 'JSON inválido' }); }
  if (!(await autentico(req, cru, corpo))) return resposta(401, { erro: 'assinatura inválida' });

  const evento = String(corpo.event ?? '');
  const lista = Array.isArray(corpo.data) ? corpo.data : [corpo.data];
  const feitos: unknown[] = [];

  for (const d of lista as Record<string, any>[]) {
    if (!d || typeof d !== 'object') continue;
    const email = String(d.customer?.email ?? d.customerEmail ?? '').trim().toLowerCase();
    const pedido = String(d.id ?? d.refId ?? '');
    const oferta = d.offer ?? {};
    if (!pedido) { feitos.push({ ignorado: 'sem id de pedido' }); continue; }

    // registro mínimo e deduplicação (pedido + evento)
    const { error: errEv } = await sb.from('cakto_eventos').insert({
      pedido_id: pedido, evento, email: email || null,
      oferta_id: oferta.id ? String(oferta.id) : null, oferta_nome: oferta.name ?? null, status: d.status ?? null,
    });
    if (errEv) {
      if (errEv.code === '23505') { feitos.push({ pedido, duplicado: true }); continue; }
      console.error('cakto_eventos', errEv.message);
      return resposta(500, { erro: 'falha ao registrar' });
    }

    if (!email || (!ATIVA.has(evento) && !DESATIVA.has(evento))) { feitos.push({ pedido, evento, registrado: true }); continue; }

    const ativo = ATIVA.has(evento);
    const { error: errAs } = await sb.from('assinaturas_pro').upsert({
      email, ativo, oferta: oferta.name ?? null, ultimo_evento: evento, pedido_id: pedido, atualizado_em: new Date().toISOString(),
    });
    if (errAs) { console.error('assinaturas_pro', errAs.message); return resposta(500, { erro: 'falha ao gravar' }); }
    const { data: contas, error: errAp } = await sb.rpc('aplicar_pro_por_email', { p_email: email });
    if (errAp) console.error('aplicar_pro_por_email', errAp.message);
    feitos.push({ pedido, evento, pro: ativo, contas_atualizadas: contas ?? 0 });
  }
  return resposta(200, { ok: true, evento, feitos });
});
