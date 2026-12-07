// Comunidade DRIVE v3 · e-mail de boas-vindas pelo Resend.
// Disparo: gatilho `boas_vindas_ao_criar_conta` em auth.users (schema-v3-boas-vindas.sql) manda { user_id } via pg_net.
// Regras: um e-mail por usuário (tabela boas_vindas_enviadas + Idempotency-Key no Resend), nunca bloqueia o cadastro
// (o gatilho é assíncrono e engole erro) e responde 200 sempre que o pedido for bem-formado.
// Segredos: RESEND_API_KEY nos secrets do Supabase. Remetente: REMETENTE_BOAS_VINDAS (opcional) ou onboarding@resend.dev.
// Até existir domínio verificado no Resend, só o e-mail dono da conta Resend recebe; os outros ficam com status "falhou: ..." na tabela.
import { createClient } from 'npm:@supabase/supabase-js@2';

const APP = 'https://pedrovetressss.github.io/comunidade-drive-v3/app/';
const REMETENTE = Deno.env.get('REMETENTE_BOAS_VINDAS') ?? 'Comunidade DRIVE <onboarding@resend.dev>';
const CHAVE = Deno.env.get('RESEND_API_KEY') ?? '';
const JANELA_DIAS = 30; // só conta criada há pouco recebe boas-vindas (evita mandar para contas antigas da v1/v2)

// Primeiro passo de hoje = 1ª etapa do mapa recomendado pelo quiz (o mesmo do resultado). Sem quiz: Comece aqui.
const PRIMEIRO_PASSO: Record<string, { mapa: string; etapa: string }> = {
  'comece-aqui': { mapa: 'Comece aqui', etapa: 'Sua primeira tarefa real feita com IA' },
  'vender-mais': { mapa: 'Vender mais: página e funil', etapa: 'O funil do seu negócio com o gargalo marcado' },
  'atendimento-automatico': { mapa: 'Atendimento e rotina no automático', etapa: 'O Claude que já conhece o seu negócio' },
  'conteudo-que-traz-cliente': { mapa: 'Conteúdo que traz cliente', etapa: 'O que já funcionou nos seus posts, em 3 conclusões' },
  'primeiro-dinheiro': { mapa: 'Primeiro dinheiro com IA', etapa: 'O jeito de ganhar o primeiro dinheiro que cabe no seu prazo' },
  'seu-software': { mapa: 'Seu software com IA', etapa: 'Sua primeira chamada de API, com a chave protegida' },
};

const sb = createClient(Deno.env.get('SUPABASE_URL')!, Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')!, {
  auth: { persistSession: false },
});

const resposta = (status: number, obj: unknown) =>
  new Response(JSON.stringify(obj), { status, headers: { 'Content-Type': 'application/json' } });

const esc = (s: string) => s.replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]!));

function html(nome: string, p: { mapa: string; etapa: string }): string {
  const ola = nome ? `Oi, ${esc(nome)}. Sua conta está pronta` : 'Sua conta está pronta';
  const item = (t: string) =>
    `<tr><td style="padding:0 0 8px;font-family:Arial,Helvetica,sans-serif;font-size:15px;line-height:1.5;color:#5b4a75;">• ${t}</td></tr>`;
  return `<!DOCTYPE html>
<html lang="pt-BR"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>Sua conta está pronta</title></head>
<body style="margin:0;padding:0;background:#F6F1FF;">
<table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="background:#F6F1FF;padding:32px 16px;">
<tr><td align="center">
<table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="max-width:480px;background:#ffffff;border-radius:20px;">
<tr><td style="background:#26004F;border-radius:20px 20px 0 0;padding:20px 32px;font-family:Arial,Helvetica,sans-serif;font-size:15px;font-weight:700;color:#ffffff;letter-spacing:.2px;">Comunidade DRIVE</td></tr>
<tr><td style="padding:32px;font-family:Arial,Helvetica,sans-serif;color:#26004F;">
<h1 style="margin:0 0 12px;font-size:22px;line-height:1.3;color:#26004F;">${ola}</h1>
<p style="margin:0 0 16px;font-size:15px;line-height:1.6;color:#5b4a75;">O que você tem a partir de hoje:</p>
<table role="presentation" cellpadding="0" cellspacing="0">
${item('6 mapas e o Comece aqui, em etapas de até 20 minutos')}
${item('16 guias, 11 projetos prontos e 12 modelos de renda com preço e fonte')}
${item('Níveis que sobem com o que você entrega, não com o tempo de tela')}
</table>
<p style="margin:20px 0 6px;font-size:13px;font-weight:700;letter-spacing:.4px;text-transform:uppercase;color:#500397;">Seu primeiro passo de hoje</p>
<p style="margin:0 0 4px;font-size:17px;line-height:1.4;font-weight:700;color:#26004F;">${esc(p.etapa)}</p>
<p style="margin:0 0 24px;font-size:14px;line-height:1.5;color:#5b4a75;">Primeira etapa do mapa ${esc(p.mapa)}. Leva até 20 minutos.</p>
<table role="presentation" cellpadding="0" cellspacing="0"><tr><td style="background:#500397;border-radius:999px;">
<a href="${APP}" style="display:inline-block;padding:14px 28px;font-family:Arial,Helvetica,sans-serif;font-size:15px;font-weight:700;color:#ffffff;text-decoration:none;">Abrir o primeiro passo</a>
</td></tr></table>
<p style="margin:24px 0 0;font-size:12px;line-height:1.5;color:#8a7ba3;word-break:break-all;">Se o botão não abrir, copie este link no navegador:<br><a href="${APP}" style="color:#500397;">${APP}</a></p>
</td></tr>
</table>
</td></tr></table>
</body></html>`;
}

function texto(nome: string, p: { mapa: string; etapa: string }): string {
  return [
    nome ? `Oi, ${nome}. Sua conta está pronta.` : 'Sua conta está pronta.',
    '',
    'O que você tem a partir de hoje:',
    '- 6 mapas e o Comece aqui, em etapas de até 20 minutos',
    '- 16 guias, 11 projetos prontos e 12 modelos de renda com preço e fonte',
    '- Níveis que sobem com o que você entrega, não com o tempo de tela',
    '',
    `Seu primeiro passo de hoje: ${p.etapa} (primeira etapa do mapa ${p.mapa}, até 20 minutos).`,
    '',
    `Abrir: ${APP}`,
  ].join('\n');
}

Deno.serve(async (req) => {
  if (req.method !== 'POST') return resposta(405, { erro: 'use POST' });
  let userId = '';
  try { userId = String((await req.json()).user_id ?? ''); } catch { return resposta(400, { erro: 'JSON inválido' }); }
  if (!/^[0-9a-f-]{36}$/i.test(userId)) return resposta(400, { erro: 'user_id inválido' });

  const { data: u, error: errU } = await sb.auth.admin.getUserById(userId);
  if (errU || !u?.user) return resposta(200, { ignorado: 'usuário não encontrado' });
  const user = u.user;
  const email = (user.email ?? '').trim().toLowerCase();
  if (!email || user.is_anonymous) return resposta(200, { ignorado: 'sem e-mail ou visitante' });
  const idadeDias = (Date.now() - new Date(user.created_at).getTime()) / 86_400_000;
  if (idadeDias > JANELA_DIAS) return resposta(200, { ignorado: 'conta antiga' });

  // trava de idempotência: só o primeiro pedido por usuário passa daqui
  const { error: errTrava } = await sb.from('boas_vindas_enviadas').insert({ user_id: userId, email, status: 'enviando' });
  if (errTrava) {
    if (errTrava.code === '23505') return resposta(200, { ignorado: 'já enviado' });
    console.error('boas_vindas_enviadas', errTrava.message);
    return resposta(200, { ignorado: 'falha ao registrar' });
  }

  const { data: perfil } = await sb.from('profiles').select('nome, trilha_recomendada').eq('id', userId).maybeSingle();
  const nome = (perfil?.nome && perfil.nome !== 'Visitante') ? String(perfil.nome).split(' ')[0] : '';
  const passo = PRIMEIRO_PASSO[String(perfil?.trilha_recomendada ?? '')] ?? PRIMEIRO_PASSO['comece-aqui'];

  let status = 'enviado';
  try {
    const r = await fetch('https://api.resend.com/emails', {
      method: 'POST',
      headers: { Authorization: `Bearer ${CHAVE}`, 'Content-Type': 'application/json', 'Idempotency-Key': `boas-vindas/${userId}` },
      body: JSON.stringify({
        from: REMETENTE, to: [email], subject: 'Sua conta na Comunidade DRIVE está pronta',
        html: html(nome, passo), text: texto(nome, passo),
      }),
    });
    if (!r.ok) status = `falhou: ${r.status} ${(await r.text()).slice(0, 180)}`;
  } catch (e) {
    status = `falhou: ${String(e).slice(0, 180)}`;
  }
  await sb.from('boas_vindas_enviadas').update({ status, atualizado_em: new Date().toISOString() }).eq('user_id', userId);
  return resposta(200, { ok: status === 'enviado', status });
});
