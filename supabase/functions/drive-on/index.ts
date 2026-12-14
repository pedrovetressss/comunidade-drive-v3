// Comunidade DRIVE v3 · DRIVE AI.
// Uma função, 6 ações: 'chat' (persona.md), 'lp' (formato premium pronto + textos da IA + banco de imagens do Magnific), 'clone-site' (lp-clone.md),
// 'posts' (posts-anuncios.md),
// 'motion' (motion.md: a IA escolhe as cenas da biblioteca do motor do site, que o navegador grava em vídeo) e 'carrossel'
// (carrossel.md: o texto dos slides; a arte da capa sai do banco de imagens e, se o banco não achar nada, da ilustração em SVG que o Gemini desenhou).
// O pg_cron também chama a função, com o segredo CARROSSEL_MANHA_SEGREDO, para o rascunho de carrossel de toda manhã.
// Regras do servidor:
// - exige sessão (visitante também) e confere mensagens e cotas de geração no banco antes de chamar a IA;
// - anônimo (login anônimo do Supabase, sem cadastro): só os 3 geradores (lp, carrossel, motion), com a MESMA
//   cota do grátis (1/dia por tipo, conferida no RPC ia_consumir_v3) e SÓ os modelos leves (ORDEM_ANON) —
//   nunca o 3.8 nem o 3.6 Flash, que têm só 20/dia no nível grátis. O chat, os posts, o clone e o lp-assets
//   continuam exigindo conta. O logado não muda nada: mesma ordem de modelos, mesma cota.
// - 1 chamada ao Gemini por pedido. Só se a chamada cair entra o fallback (Parte 3D): 6 s sem nenhum pedaço da resposta,
//   ou um erro que volta na hora (429, 503, 500, rede), e o próximo modelo da lista é chamado na hora (a pessoa não reenvia nada);
//   o modelo que caiu descansa 60 s, para a próxima pessoa não pagar a mesma espera;
// - as instruções ficam no servidor: o navegador manda só o texto ou o briefing, e o histórico vem do banco.
// Segredos: GEMINI_API_KEY, MAGNIFIC_API_KEY (o nome antigo FREEPIK_API_KEY ainda funciona como reserva) e CARROSSEL_MANHA_SEGREDO (secrets do Supabase). Nunca vão para o navegador nem para o log.
// Mapa dos módulos (o código foi fatiado do monólito sem mudar comportamento; cada módulo é um
// arquivo .ts nesta pasta e todos entram na lista de deploy da função):
// - base.ts: segredos, cliente do Supabase, CORS, JSON, anônimo e leitura dos .md de instrução;
// - modelos.ts: ordem/preço dos modelos do Gemini, chamada com fallback e custo;
// - logs.ts: log da LP, prompt/resposta, progresso e registro da chamada;
// - briefing.ts: leitura do briefing e utilitários compartilhados entre os geradores;
// - midia.ts: banco de imagens/vídeo, candidatas, embeddings e escolha de foto por sentido;
// - chat.ts, lp.ts, clone.ts, posts.ts, carrossel.ts, motion.ts: uma ação por arquivo;
// - lp-formato.ts, formatos-lp.ts, lp-media.ts, lp-stock.ts, modulos-lp.ts: módulos da LP que já existiam.
// Dependência só para baixo nessa lista: base e briefing não importam de ninguém do projeto,
// modelos importa base, logs importa base+modelos, midia importa base, e as ações importam dos anteriores.
// Este index.ts só roteia: sessão, cotas e a chamada da ação. Os re-exports abaixo mantêm os nomes
// que os testes importam de './index.ts'.
import { ACOES_ANONIMO, CORS, json, MAGNIFIC, sb, usuarioAnonimo } from './base.ts';
import { logErroLP, progressoIdValido, registrarProgressoLP } from './logs.ts';
import { chat, MAX_MSG } from './chat.ts';
import { lp, prepararBriefingLP } from './lp.ts';
import { clonarSite } from './clone.ts';
import { posts } from './posts.ts';
import { carrossel, carrosselManha } from './carrossel.ts';
import { motion } from './motion.ts';
import { buscarPacotesBancoLP } from './lp-stock.ts';
export { ACOES_ANONIMO, usuarioAnonimo } from './base.ts';
export { gerar, MODELOS, ORDEM_ANON } from './modelos.ts';
export { cortarTextoLog, ETAPAS_PROGRESSO_LP, linhaLogLP, LIMITE_TEXTO_LOG, logErroLP, logLP, progressoIdValido, registrar, registrarProgressoLP, registrarPromptResposta, sha256Hex, textoPromptSemFotos, type EtapaProgressoLP } from './logs.ts';
export { buscarCandidatas, cosseno, embedsEmLote, escolherFotosPorSentido, linkSemMarca } from './midia.ts';
export { lp, prepararMidiaBancoLP, receitaEstilo } from './lp.ts';
export { fotosCarrossel } from './carrossel.ts';

// ---------- Entrada ----------
Deno.serve(async (req) => {
  if (req.method === 'OPTIONS') return new Response('ok', { headers: CORS });
  if (req.method !== 'POST') return json(405, { erro: 'Use POST.' });
  const t0 = Date.now(); // ms_funcao: tempo dentro da função, da entrada à resposta (Parte 3D)
  // Rascunho da manhã: só o pg_cron, com o segredo do Vault (o mesmo valor do secret CARROSSEL_MANHA_SEGREDO)
  const segredo = Deno.env.get('CARROSSEL_MANHA_SEGREDO') ?? '';
  if (segredo && req.headers.get('x-drive-cron') === segredo) {
    const c = await req.json().catch(() => ({}));
    if (c?.acao !== 'carrossel-manha' || !c?.uid || !Number.isInteger(c?.id)) return json(400, { erro: 'Pedido inválido.' });
    return carrosselManha(String(c.uid), c.id);
  }
  const jwt = (req.headers.get('Authorization') || '').replace(/^Bearer\s+/i, '');
  const { data: u } = jwt ? await sb.auth.getUser(jwt) : { data: { user: null } };
  const uid = u?.user?.id;
  if (!uid) return json(401, { erro: 'Sessão expirada. Entre de novo.' });
  // Login anônimo do Supabase (sem cadastro): usuário real, JWT com is_anonymous=true.
  const anon = usuarioAnonimo(u?.user);
  let corpo: Record<string, unknown>;
  try { corpo = await req.json(); } catch { return json(400, { erro: 'Pedido inválido.' }); }
  const acao = String(corpo.acao || '');
  // Fase 4: id da geração para o progresso na tela (só a LP usa). Sem id
  // válido, a geração continua igual e o app mostra o texto fixo de antes.
  const progressoId = acao === 'lp' && progressoIdValido(corpo.progresso_id) ? String(corpo.progresso_id) : null;
  if (!['chat', 'lp', 'lp-assets', 'clone-site', 'posts', 'motion', 'carrossel'].includes(acao)) return json(400, { erro: 'Ação inválida.' });
  // Anônimo: só os 3 geradores, com a cota do grátis (1/dia por tipo, conferida no RPC abaixo) e só os modelos
  // leves (a trava está em gerar()). Chat, posts, clone e lp-assets pedem conta grátis.
  if (anon && !ACOES_ANONIMO.includes(acao)) return json(403, { erro: 'Crie uma conta grátis para usar o chat e os posts.' });
  if (acao === 'lp-assets') {
    const b = corpo.briefing && typeof corpo.briefing === 'object' && !Array.isArray(corpo.briefing)
      ? corpo.briefing as Record<string, unknown> : {};
    const estilo = String(b.estilo || '');
    if (estilo !== 'parallax' && estilo !== 'xray') return json(400, { erro: 'Escolha Paisagem em Camadas ou Raio-X para buscar mídia.' });
    const { data: perfil, error } = await sb.from('profiles').select('plano,is_admin,pro_ate').eq('id', uid).single();
    if (error || !perfil) return json(500, { erro: 'Não foi possível conferir o acesso Pro agora. Tente de novo.' });
    const proAte = Date.parse(String(perfil.pro_ate || ''));
    if (!perfil.is_admin && perfil.plano !== 'pro' && !(proAte > Date.now())) return json(403, { erro: 'Este estilo é Pro.' });
    try {
      const pacotes = await buscarPacotesBancoLP(String(b.termo || ''), estilo, MAGNIFIC);
      return json(200, { ok: true, pacotes });
    } catch (e) {
      return json(200, { ok: false, erro: String((e as Error).message || e).slice(0, 200) });
    }
  }
  let briefingLP: Record<string, unknown> | null = null;
  if (acao === 'lp') {
    try {
      await registrarProgressoLP(uid, progressoId, 'validando');
      briefingLP = await prepararBriefingLP(uid, corpo.briefing as Record<string, unknown>);
    } catch (e) {
      const msg = String((e as Error).message || e).slice(0, 200);
      logErroLP('validando', { progresso_id: progressoId, erro: msg });
      await registrarProgressoLP(uid, progressoId, 'erro', msg);
      return json(200, { ok: false, motivo: 'dados', erro: msg });
    }
  }
  if (acao === 'clone-site') {
    const { data: perfil } = await sb.from('profiles').select('is_admin').eq('id', uid).single();
    if (!perfil?.is_admin) return json(403, { erro: 'Clonar Site está disponível apenas na conta de administrador.' });
  }

  // Teste do fallback: só a conta de administrador pode forçar a queda do principal (true ou 1) ou dos N primeiros (2, 3)
  let falhar = 0;
  if (corpo.forcar_falha) {
    const { data: p } = await sb.from('profiles').select('is_admin').eq('id', uid).single();
    if (p?.is_admin) falhar = corpo.forcar_falha === true ? 1 : Math.min(3, Math.max(0, Math.round(Number(corpo.forcar_falha)) || 0));
  }

  const tipoLimite = acao === 'chat' ? 'mensagem' : acao === 'posts' ? null : acao === 'clone-site' ? 'geracao_lp' : `geracao_${acao}`;
  let msg = '';
  if (acao === 'chat') {
    msg = String(corpo.texto ?? '').replace(/\u0000/g, '').trim();
    if (!msg) return json(400, { erro: 'Escreva a sua mensagem.' });
    if (msg.length > MAX_MSG) return json(400, { erro: `A mensagem passou de ${MAX_MSG} caracteres. Corte um pouco e mande de novo.` });
  }
  let uso: Record<string, unknown> | null = null;
  if (tipoLimite) {
    const { data, error } = await sb.rpc('ia_consumir_v3', { p_uid: uid, p_tipo: tipoLimite, p_delta: 1 });
    if (error) return json(500, { erro: 'Não deu para conferir o seu limite agora. Tente de novo.' });
    if (!data) return json(500, { erro: 'Não deu para conferir o seu limite agora. Tente de novo.' });
    uso = data;
    if (!uso) return json(500, { erro: 'Não deu para conferir o seu limite agora. Tente de novo.' });
    if (!uso.permitido) return json(200, { ok: false, motivo: 'limite', uso });
  }

  try {
    let r: Record<string, unknown> | null;
    if (acao === 'chat') {
      if (!uso) return json(500, { erro: 'Não deu para conferir o seu limite agora. Tente de novo.' });
      r = await chat(uid, msg, uso, falhar);
    } else if (acao === 'lp') r = await lp(uid, briefingLP!, falhar, progressoId, anon);
    else if (acao === 'clone-site') r = await clonarSite(uid, corpo.briefing as Record<string, unknown>, falhar);
    else if (acao === 'motion') r = await motion(uid, corpo.briefing as Record<string, unknown>, falhar, anon);
    else if (acao === 'carrossel') r = await carrossel(uid, corpo.briefing as Record<string, unknown>, falhar, anon);
    else r = await posts(uid, corpo.briefing as Record<string, unknown>, falhar);
    if (!r) {
      await registrarProgressoLP(uid, progressoId, 'erro');
      const volta = tipoLimite ? await sb.rpc('ia_consumir_v3', { p_uid: uid, p_tipo: tipoLimite, p_delta: -1 }) : null;
      const usoFinal = volta?.data || uso;
      return json(200, { ok: false, motivo: 'fora', ...(usoFinal ? { uso: usoFinal } : {}), erro: 'A IA está cheia agora. Não contou no seu limite.', ms_funcao: Date.now() - t0 });
    }
    return json(200, { ok: true, ...(uso ? { uso } : {}), ...r, ms_funcao: Date.now() - t0 });
  } catch (e) {
    const msg = String((e as Error).message || e).slice(0, 200);
    logErroLP('lp', { progresso_id: progressoId, erro: msg });
    await registrarProgressoLP(uid, progressoId, 'erro', msg);
    const volta = tipoLimite ? await sb.rpc('ia_consumir_v3', { p_uid: uid, p_tipo: tipoLimite, p_delta: -1 }) : null;
    const usoFinal = volta?.data || uso;
    return json(200, { ok: false, motivo: 'dados', ...(usoFinal ? { uso: usoFinal } : {}), erro: msg });
  }
});
