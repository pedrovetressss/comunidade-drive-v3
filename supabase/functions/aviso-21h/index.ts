// Comunidade DRIVE v3 · aviso das 21h pela notificação do navegador (parte 3.3, lote 4).
// Disparo: pg_cron 'aviso-21h' (schema-v3-aviso-21h.sql) todo dia às 21h de Brasília, com AVISO_21H_SEGREDO no Authorization.
// Deploy com --no-verify-jwt: quem confere o pedido é o segredo.
// Manda 1 push para cada aparelho de quem tem sequência e ainda não fez missão hoje. Inscrição que o navegador
// já descartou (404/410) é apagada. Secrets: AVISO_21H_SEGREDO, VAPID_PUBLIC_KEY, VAPID_PRIVATE_KEY, VAPID_SUBJECT (no .env).
import { createClient } from 'npm:@supabase/supabase-js@2';
import webpush from 'npm:web-push@3.6.7';

const SEGREDO = Deno.env.get('AVISO_21H_SEGREDO') ?? '';
const sb = createClient(Deno.env.get('SUPABASE_URL')!, Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')!, { auth: { persistSession: false } });
webpush.setVapidDetails(Deno.env.get('VAPID_SUBJECT')!, Deno.env.get('VAPID_PUBLIC_KEY')!, Deno.env.get('VAPID_PRIVATE_KEY')!);

const resposta = (status: number, obj: unknown) =>
  new Response(JSON.stringify(obj), { status, headers: { 'Content-Type': 'application/json' } });

Deno.serve(async (req) => {
  if (!SEGREDO || req.headers.get('Authorization') !== `Bearer ${SEGREDO}`) return resposta(401, { erro: 'sem permissão' });
  const { data, error } = await sb.rpc('aviso_21h_lista_v3');
  if (error) return resposta(500, { erro: error.message });
  let enviados = 0; let apagados = 0; let falhas = 0;
  for (const s of data ?? []) {
    const n = Number(s.streak) || 1;
    const corpo = JSON.stringify({
      titulo: `Sua sequência de ${n} ${n === 1 ? 'dia' : 'dias'} acaba à meia-noite`,
      corpo: 'Faça 1 missão hoje para manter. Toque para abrir a sua próxima missão.',
      url: './#/inicio',
    });
    try {
      await webpush.sendNotification({ endpoint: s.endpoint, keys: { p256dh: s.p256dh, auth: s.auth } }, corpo, { TTL: 3 * 3600, urgency: 'normal' });
      enviados++;
    } catch (e) {
      const st = (e as { statusCode?: number }).statusCode;
      if (st === 404 || st === 410) { await sb.from('push_v3').delete().eq('endpoint', s.endpoint); apagados++; } else falhas++;
    }
  }
  return resposta(200, { enviados, apagados, falhas });
});
