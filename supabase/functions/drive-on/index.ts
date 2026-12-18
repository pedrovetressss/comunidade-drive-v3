// Comunidade DRIVE v3 · DRIVE AI.
// Uma função, 6 ações: 'chat' (persona.md), 'lp' (formato premium pronto + textos da IA + banco de imagens do Magnific), 'clone-site' (lp-clone.md),
// 'posts' (posts-anuncios.md),
// 'motion' (motion.md: a IA escolhe as cenas da biblioteca do motor do site, que o navegador grava em vídeo) e 'carrossel'
// (carrossel.md: o texto dos slides; a arte da capa sai do banco de imagens e, se o banco não achar nada, da ilustração em SVG que o Gemini desenhou).
// O pg_cron também chama a função, com o segredo CARROSSEL_MANHA_SEGREDO, para o rascunho de carrossel de toda manhã.
// Regras do servidor:
// - exige sessão (visitante também) e confere mensagens e cotas de geração no banco antes de chamar a IA;
// - anônimo (login anônimo do Supabase, sem cadastro): só os 3 geradores (lp, carrossel, motion), só
//   vindos da landing (origem='lp' no corpo) e só 1 criação NA VIDA (soma de todos os dias, conferida
//   no RPC ia_consumir_v3), e SÓ os modelos leves (ORDEM_ANON) —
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
// - lp-formato.ts, formatos-lp.ts, lp-media.ts, lp-stock.ts: módulos da LP.
// Arquivos de acervo nesta pasta (receitas antigas, modulos-lp.ts, icones.json,
// lp-molde.css e efeitos) ficam no repo, fora da lista de deploy: ninguém os lê.
// Dependência só para baixo nessa lista: base e briefing não importam de ninguém do projeto,
// modelos importa base, logs importa base+modelos, midia importa base, e as ações importam dos anteriores.
// Este index.ts só roteia: sessão, cotas e a chamada da ação. Os re-exports abaixo mantêm os nomes
// que os testes importam de './index.ts'.
import { ACOES_ANONIMO, comCorsDoPedido, corsPara, json, MAGNIFIC, sb, SEGREDO_CRON, segredoConfere, usuarioAnonimo } from './base.ts';
import { devolverCota, logErro, logErroLP, progressoIdValido, registrarProgressoLP } from './logs.ts';
import { comPrazo, erroDePrazo, lerCorpoJson, LIMITE_CORPO_BYTES, mensagemParaPessoa, ORCAMENTO_FUNCAO_MS, tempoRestanteMs } from './briefing.ts';
import { chat, MAX_MSG, prazoChat } from './chat.ts';
import { lp, prepararBriefingLP } from './lp.ts';
import { clonarSite } from './clone.ts';
import { posts } from './posts.ts';
import { carrossel, carrosselManha } from './carrossel.ts';
import { motion } from './motion.ts';
import { buscarPacotesBancoLP } from './lp-stock.ts';
export { ACOES_ANONIMO, usuarioAnonimo } from './base.ts';
export { gerar, MODELOS, ORDEM_ANON } from './modelos.ts';
export { cortarTextoLog, devolverCota, ETAPAS_PROGRESSO_LP, linhaLogLP, LIMITE_TEXTO_LOG, logErro, logErroLP, logLP, progressoIdValido, registrar, registrarProgressoLP, registrarPromptResposta, sha256Hex, textoPromptSemFotos, type EtapaProgressoLP } from './logs.ts';
export { baixarBytes, erroParaPessoa, lerCorpoJson, LIMITE_CORPO_BYTES, mensagemParaPessoa, ORCAMENTO_FUNCAO_MS } from './briefing.ts';
export { arteBanco, buscarCandidatas, cosseno, embedsEmLote, escolherFotosPorSentido, linkSemMarca } from './midia.ts';
export { lp, prepararMidiaBancoLP, receitaEstilo } from './lp.ts';
export { carrosselManha, fotosCarrossel } from './carrossel.ts';
export { chat, prazoChat, TETO_CHAT_MS } from './chat.ts';

// ---------- Entrada ----------
// Item 9: orçamento único de tempo desde a entrada da função. O trabalho
// (validação, cota, IA, fotos, registros) para em ORCAMENTO_FUNCAO_MS
// (135 s); os 15 s restantes até o teto da plataforma (150 s) são a reserva
// para devolver a cota, gravar o progresso em erro e responder. Antes, o
// prazo de 140 s começava dentro de gerar() e o que vinha antes/depois
// podia estourar os 150 s com a cota consumida e o progresso parado.
// `atender` é exportado para o teste provar o estouro com orçamento curto;
// em produção, o Deno.serve chama sem o segundo argumento.
export async function atender(req: Request, orcamentoMs: number = ORCAMENTO_FUNCAO_MS): Promise<Response> {
  // Item 60: o CORS da resposta é o da origem deste pedido (app/landing no
  // GitHub Pages ou servidor local), nunca `*` para qualquer site.
  return comCorsDoPedido(req, () => atenderInterno(req, orcamentoMs));
}
async function atenderInterno(req: Request, orcamentoMs: number): Promise<Response> {
  if (req.method === 'OPTIONS') return new Response('ok', { headers: corsPara(req) });
  if (req.method !== 'POST') return json(405, { erro: 'Use POST.' });
  const t0 = Date.now(); // ms_funcao: tempo dentro da função, da entrada à resposta (Parte 3D)
  const prazoFinal = t0 + orcamentoMs;
  const prazoFinalizacao = t0 + orcamentoMs + 10000; // reserva: devolução + progresso + resposta
  const restante = (tetoMs: number) => Math.max(1, tempoRestanteMs(tetoMs, prazoFinal));
  // Rascunho da manhã: só o pg_cron, com o segredo do Vault (o mesmo valor do secret CARROSSEL_MANHA_SEGREDO)
  const segredo = SEGREDO_CRON;
  // Item 60: segredo do cron comparado em tempo constante; o dono do
  // rascunho é conferido dentro de carrosselManha (item 25).
  if (segredoConfere(req.headers.get('x-drive-cron') ?? '', segredo)) {
    let c: Record<string, unknown>;
    try { c = await lerCorpoJson(req, 64 * 1024, prazoFinal); } catch (e) {
      if ((e as { corpoGrande?: boolean }).corpoGrande) return json(413, { erro: 'Pedido grande demais.' });
      if (erroDePrazo(e)) return json(408, { erro: 'O pedido demorou demais para chegar. Tente de novo.' });
      c = {};
    }
    if (c?.acao !== 'carrossel-manha' || !c?.uid || !Number.isInteger(c?.id)) return json(400, { erro: 'Pedido inválido.' });
    // Revisão do PR #57 (achado 2): o cron recebe também a reserva de
    // finalização, como o handler principal.
    return carrosselManha(String(c.uid), c.id as number, prazoFinal, prazoFinalizacao);
  }
  const jwt = (req.headers.get('Authorization') || '').replace(/^Bearer\s+/i, '');
  let u: { user: { id: string } | null } | null = null;
  try {
    const r = jwt ? await comPrazo(sb.auth.getUser(jwt), restante(10000), 'sessão') : { data: { user: null } };
    u = r.data as { user: { id: string } | null };
  } catch {
    return json(500, { erro: 'Não foi possível conferir a sessão agora. Tente de novo.' });
  }
  const uid = u?.user?.id;
  if (!uid) return json(401, { erro: 'Sessão expirada. Entre de novo.' });
  // Login anônimo do Supabase (sem cadastro): usuário real, JWT com is_anonymous=true.
  const anon = usuarioAnonimo(u?.user);
  // Item 23: corpo com limite de tamanho, lido em pedaços — pedido gigante
  // é recusado antes de entrar inteiro na memória.
  let corpo: Record<string, unknown>;
  try { corpo = await lerCorpoJson(req, LIMITE_CORPO_BYTES, prazoFinal); } catch (e) {
    if ((e as { corpoGrande?: boolean }).corpoGrande) return json(413, { erro: 'Pedido grande demais. Reduza os arquivos e tente de novo.' });
    // Revisão do PR #57 (achado 4): corpo que trava no envio cai pelo
    // orçamento, sem segurar a função nem consumir cota.
    if (erroDePrazo(e)) return json(408, { erro: 'O pedido demorou demais para chegar. Tente de novo.' });
    return json(400, { erro: 'Pedido inválido.' });
  }
  const acao = String(corpo.acao || '');
  // Fase 4: id da geração para o progresso na tela (só a LP usa). Sem id
  // válido, a geração continua igual e o app mostra o texto fixo de antes.
  const progressoId = acao === 'lp' && progressoIdValido(corpo.progresso_id) ? String(corpo.progresso_id) : null;
  if (!['chat', 'lp', 'lp-assets', 'clone-site', 'posts', 'motion', 'carrossel'].includes(acao)) return json(400, { erro: 'Ação inválida.' });
  // Anônimo: só os 3 geradores, só com origem='lp' (a landing) e só 1 criação na vida
  // (cota no RPC abaixo); modelos leves (a trava está em gerar()). Chat, posts, clone e
  // lp-assets pedem conta grátis.
  if (anon && !ACOES_ANONIMO.includes(acao)) return json(403, { erro: 'Crie uma conta grátis para usar o chat e os posts.' });
  if (anon && corpo.origem !== 'lp') {
    return json(403, { ok: false, motivo: 'conta', erro: 'Crie sua conta grátis para gerar.' });
  }
  if (acao === 'lp-assets') {
    const b = corpo.briefing && typeof corpo.briefing === 'object' && !Array.isArray(corpo.briefing)
      ? corpo.briefing as Record<string, unknown> : {};
    const estilo = String(b.estilo || '');
    if (estilo !== 'parallax' && estilo !== 'xray') return json(400, { erro: 'Escolha Paisagem em Camadas ou Raio-X para buscar mídia.' });
    const { data: perfil, error } = await comPrazo(sb.from('profiles').select('plano,is_admin,pro_ate').eq('id', uid).single(), restante(10000), 'conferência Pro')
      .catch(() => ({ data: null, error: { message: 'prazo' } }));
    if (error || !perfil) return json(500, { erro: 'Não foi possível conferir o acesso Pro agora. Tente de novo.' });
    const proAte = Date.parse(String(perfil.pro_ate || ''));
    if (!perfil.is_admin && perfil.plano !== 'pro' && !(proAte > Date.now())) return json(403, { erro: 'Este estilo é Pro.' });
    try {
      const pacotes = await buscarPacotesBancoLP(String(b.termo || ''), estilo, MAGNIFIC, prazoFinal);
      return json(200, { ok: true, pacotes });
    } catch (e) {
      // Item 28: o detalhe interno fica no log; para a tela vai só a
      // mensagem escrita para a pessoa (ou a genérica).
      logErroLP('lp-assets', { estilo, erro: String((e as Error).message || e).slice(0, 200) });
      return json(200, { ok: false, erro: mensagemParaPessoa(e, 'Não deu para buscar a mídia no banco agora. Tente de novo.') });
    }
  }
  let briefingLP: Record<string, unknown> | null = null;
  if (acao === 'lp') {
    try {
      await registrarProgressoLP(uid, progressoId, 'validando', undefined, prazoFinal);
      briefingLP = await prepararBriefingLP(uid, corpo.briefing as Record<string, unknown>, prazoFinal);
    } catch (e) {
      const detalhe = String((e as Error).message || e).slice(0, 200);
      const msg = mensagemParaPessoa(e, 'Revise os dados da página e tente de novo.');
      logErroLP('validando', { progresso_id: progressoId, erro: detalhe });
      await registrarProgressoLP(uid, progressoId, 'erro', msg, prazoFinalizacao);
      return json(200, { ok: false, motivo: 'dados', erro: msg });
    }
  }
  if (acao === 'clone-site') {
    const { data: perfil } = await comPrazo(sb.from('profiles').select('is_admin').eq('id', uid).single(), restante(10000), 'conferência de administrador')
      .catch(() => ({ data: null }));
    if (!perfil?.is_admin) return json(403, { erro: 'Clonar Site está disponível apenas na conta de administrador.' });
  }

  // Teste do fallback: só a conta de administrador pode forçar a queda do principal (true ou 1) ou dos N primeiros (2, 3)
  let falhar = 0;
  if (corpo.forcar_falha) {
    const { data: p } = await comPrazo(sb.from('profiles').select('is_admin').eq('id', uid).single(), restante(10000), 'conferência de administrador')
      .catch(() => ({ data: null }));
    if (p?.is_admin) falhar = corpo.forcar_falha === true ? 1 : Math.min(3, Math.max(0, Math.round(Number(corpo.forcar_falha)) || 0));
  }

  // Cota (pacote aprovado): criações somam página/cardápio/perfil/carrossel/motion
  // (grátis 3/dia + bônus, Pro 30/dia, anônimo 1 na vida); posts têm teto próprio
  // (8 grátis / 30 Pro) sem consumir criação; chat 8 grátis / 100 Pro. O clone
  // conta como página. Os contadores por tipo seguem no uso para a tela mostrar.
  const estiloLP = String(briefingLP?.estilo || '');
  const tipoLimite = acao === 'chat' ? 'mensagem'
    : acao === 'posts' ? 'posts'
    : acao === 'clone-site' ? 'geracao_pagina'
    : acao === 'lp' ? (estiloLP === 'cardapio' ? 'geracao_cardapio' : estiloLP === 'perfil-expert' ? 'geracao_perfil' : 'geracao_pagina')
    : `geracao_${acao}`;
  let msg = '';
  if (acao === 'chat') {
    msg = String(corpo.texto ?? '').replace(/\u0000/g, '').trim();
    if (!msg) return json(400, { erro: 'Escreva a sua mensagem.' });
    if (msg.length > MAX_MSG) return json(400, { erro: `A mensagem passou de ${MAX_MSG} caracteres. Corte um pouco e mande de novo.` });
  }
  let uso: Record<string, unknown> | null = null;
  if (tipoLimite) {
    let consumiu: { data: Record<string, unknown> | null; error: unknown };
    try {
      consumiu = await comPrazo(sb.rpc('ia_consumir_v3', { p_uid: uid, p_tipo: tipoLimite, p_delta: 1 }), restante(15000), 'conferência de limite');
    } catch (e) {
      // Revisão do PR #57 (achado 1): a conferência travou e não há certeza
      // de que o consumo entrou no banco — o RPC não tem chave de
      // idempotência nem marca por pedido, então conferir o uso depois não
      // distingue este consumo de um uso legítimo simultâneo. Devolver no
      // escuro poderia abater uso legítimo e liberar geração extra. Sem
      // caminho seguro de conferência, não devolve: o episódio fica em log
      // estruturado (usuário, tipo, ação) para correção manual, aceitando a
      // perda registrada em vez de criar crédito sem certeza.
      logErro(acao, 'cota', { evento_cota: 'cota_conferencia_timeout', user_id: uid, tipo: tipoLimite, acao, erro: String((e as Error).message || e).slice(0, 200), decisao: 'sem_devolucao_sem_certeza' });
      return json(500, { erro: 'Não deu para conferir o seu limite agora. Tente de novo.' });
    }
    if (consumiu.error || !consumiu.data) return json(500, { erro: 'Não deu para conferir o seu limite agora. Tente de novo.' });
    uso = consumiu.data;
    if (!uso.permitido) return json(200, { ok: false, motivo: 'limite', uso });
  }

  try {
    const executar = async (): Promise<Record<string, unknown> | null> => {
      if (acao === 'chat') {
        if (!uso) return null;
        // Revisão do PR #57 (achado 5): teto de 25 s desde a entrada.
        return chat(uid, msg, uso, falhar, prazoChat(t0, prazoFinal));
      }
      if (acao === 'lp') return lp(uid, briefingLP!, falhar, progressoId, anon, prazoFinal);
      if (acao === 'clone-site') return clonarSite(uid, corpo.briefing as Record<string, unknown>, falhar, prazoFinal);
      if (acao === 'motion') return motion(uid, corpo.briefing as Record<string, unknown>, falhar, anon, prazoFinal);
      if (acao === 'carrossel') return carrossel(uid, corpo.briefing as Record<string, unknown>, falhar, anon, prazoFinal);
      return posts(uid, corpo.briefing as Record<string, unknown>, falhar, prazoFinal);
    };
    // A ação inteira corre contra o orçamento: se algo travar fora dos
    // relógios internos (uma chamada ao banco, por exemplo), o handler ainda
    // responde, devolve a cota e fecha o progresso em erro dentro da reserva.
    const r = await comPrazo(executar(), Math.max(1, prazoFinal - Date.now()), 'geração');
    if (!r) {
      await registrarProgressoLP(uid, progressoId, 'erro', undefined, prazoFinalizacao);
      const usoFinal = (tipoLimite ? await devolverCota(uid, tipoLimite, prazoFinalizacao) : null) || uso;
      return json(200, { ok: false, motivo: 'fora', ...(usoFinal ? { uso: usoFinal } : {}), erro: 'A IA está cheia agora. Não contou no seu limite.', ms_funcao: Date.now() - t0 });
    }
    // Prova + sequência: sucesso de lp/carrossel/motion/posts grava a prova e o dia
    // (chat e clone não contam). p_ref é o id do pedido do front (idempotente no
    // banco); sem ele, um id novo por sucesso. Falha aqui nunca derruba a resposta.
    let dia: unknown;
    if (['lp', 'carrossel', 'motion', 'posts'].includes(acao)) {
      const pedidoId = typeof corpo.pedido === 'string' && corpo.pedido.length >= 1 && corpo.pedido.length <= 120
        ? corpo.pedido : crypto.randomUUID();
      try {
        const prova = await comPrazo(
          sb.rpc('registrar_prova_geracao_v3', { p_uid: uid, p_acao: acao, p_ref: pedidoId }),
          restante(10000), 'prova de geração');
        if (prova.error) logErro(acao, 'prova', { erro: String((prova.error as { message?: string }).message || prova.error).slice(0, 200) });
        else dia = (prova.data as { dia?: unknown } | null)?.dia;
      } catch (e) {
        logErro(acao, 'prova', { erro: String((e as Error).message || e).slice(0, 200) });
      }
    }
    return json(200, { ok: true, ...(uso ? { uso } : {}), ...r, ...(dia ? { dia } : {}), ms_funcao: Date.now() - t0 });
  } catch (e) {
    // Item 28: detalhe interno só no log; progresso e resposta levam a
    // mensagem escrita para a pessoa (ou a genérica).
    const detalhe = String((e as Error).message || e).slice(0, 200);
    const msgPessoa = mensagemParaPessoa(e);
    logErro(acao, acao, { progresso_id: progressoId, erro: detalhe });
    await registrarProgressoLP(uid, progressoId, 'erro', msgPessoa, prazoFinalizacao);
    const usoFinal = (tipoLimite ? await devolverCota(uid, tipoLimite, prazoFinalizacao) : null) || uso;
    // Estouro do orçamento: mesma resposta de "IA cheia, não contou" — a
    // cota já foi devolvida acima e o progresso já fechou em erro.
    if (erroDePrazo(e)) {
      return json(200, { ok: false, motivo: 'fora', ...(usoFinal ? { uso: usoFinal } : {}), erro: 'A IA está cheia agora. Não contou no seu limite.', ms_funcao: Date.now() - t0 });
    }
    return json(200, { ok: false, motivo: 'dados', ...(usoFinal ? { uso: usoFinal } : {}), erro: msgPessoa });
  }
}
Deno.serve((req) => atender(req));
