// Ação 'chat': perfil de quem conversa (nível, quiz e etapas) e a conversa com a persona.
// Importa de base.ts, modelos.ts e logs.ts.
import { sb, texto } from './base.ts';
import { gerar } from './modelos.ts';
import { logErro, registrar } from './logs.ts';
import { comPrazo, erroDePrazo, tempoRestanteMs } from './briefing.ts';

export const MAX_MSG = 2000;             // caracteres por mensagem do chat
const TETO_HISTORICO = 12000;     // ~3.000 tokens de conversa anterior (4 caracteres por token)
// Revisão do PR #57 (achado 5): o teto de 25 s do chat conta desde a
// entrada da função (sessão, corpo, cota e perfil entram na conta), não
// desde o início do gerar() — quem espera é a pessoa, desde o clique.
export const TETO_CHAT_MS = 25000;
export function prazoChat(t0: number, prazoFinal: number): number {
  return Math.min(prazoFinal, t0 + TETO_CHAT_MS);
}

// ---------- Perfil de quem conversa (nível, quiz e etapas feitas) ----------
const NIVEIS = ['Aprendiz', 'Praticante', 'Profissional', 'Especialista', 'Referência'];
const QUIZ: Record<string, [string, Record<string, string>]> = {
  p1: ['Já fez com IA', { resumir: 'resumir texto ou reunião', mensagem: 'mensagem para cliente', planilha: 'planilha ou relatório', pagina: 'página ou app', automatico: 'tarefa rodando sozinha', nenhuma: 'nada ainda' }],
  p2: ['Quer em 30 dias', { vendas: 'mais clientes e vendas', automatico: 'atendimento e rotina no automático', conteudo: 'conteúdo que traz cliente', dinheiro: 'o primeiro dinheiro com IA', software: 'um software ou app próprio', fundo: 'construir sistemas de IA a fundo' }],
  p3: ['Situação', { negocio: 'tem negócio próprio', empresa: 'trabalha em uma empresa', sem_fixo: 'sem trabalho fixo', estudando: 'estudando' }],
  p4: ['Última vez com IA', { nao_usei: 'não usou, não sabia por onde começar', generica: 'resposta genérica, refez na mão', travou: 'travou num erro e parou', sem_retorno: 'funcionou, mas não virou dinheiro nem tempo' }],
  p5: ['Tempo por semana', { pouco: 'até 30 min', medio: '1 a 2 horas', muito: '3 horas ou mais' }],
};
async function perfilTexto(uid: string, pro: boolean, prazoFinal?: number) {
  const ms = Math.max(1, tempoRestanteMs(10000, prazoFinal));
  const [{ data: p }, { data: feitos }] = await Promise.all([
    comPrazo(sb.from('profiles').select('nome,nivel,plano,visitante,quiz_v3,is_admin').eq('id', uid).single(), ms, 'perfil do chat'),
    comPrazo(sb.from('progresso_v3').select('tipo,ref,feito_em').eq('user_id', uid).order('feito_em', { ascending: false }).limit(200), ms, 'progresso do chat'),
  ]);
  const q = (p?.quiz_v3 || {}) as Record<string, unknown>;
  // Item 33: nível fora de 1–5 (dado velho ou quebrado) entra na faixa em
  // vez de virar "undefined" na instrução da IA.
  const nivel = Math.min(5, Math.max(1, Math.round(Number(p?.nivel) || 1)));
  const linhas = [
    `- Nome: ${String(p?.nome || '').split(/\s+/)[0] || 'não informado'}${p?.visitante ? ' (visitante, ainda sem conta)' : ''}`,
    `- Nível ${nivel}: ${NIVEIS[nivel - 1]}. Plano: ${pro ? 'Pro' : 'Free'}.`,
  ];
  const resp = Object.entries(QUIZ).map(([id, [rot, ops]]) => {
    const v = q[id]; if (!v) return '';
    const lista = (Array.isArray(v) ? v : [v]).map((x) => ops[String(x)] || String(x)).join(', ');
    return `${rot}: ${lista}`;
  }).filter(Boolean);
  linhas.push(resp.length ? `- Quiz: ${resp.join(' · ')}` : '- Quiz: não respondeu.');
  const etapas = (feitos || []).filter((f) => f.tipo === 'etapa' || f.tipo === 'eng_etapa');
  const outros = (feitos || []).filter((f) => f.tipo !== 'etapa' && f.tipo !== 'eng_etapa');
  linhas.push(`- Etapas concluídas: ${etapas.length}${etapas.length ? ` (mais recentes: ${etapas.slice(0, 12).map((f) => f.ref).join(', ')})` : ''}.`);
  if (outros.length) linhas.push(`- Também concluiu: ${outros.slice(0, 10).map((f) => `${f.tipo} ${f.ref}`).join(', ')}.`);
  linhas.push(`- Hoje: ${new Date().toLocaleDateString('pt-BR', { timeZone: 'America/Sao_Paulo', weekday: 'long', day: '2-digit', month: 'long', year: 'numeric' })}.`);
  return linhas.join('\n');
}

// ---------- Ações ----------
export async function chat(uid: string, msg: string, uso: Record<string, unknown>, falhar: number, prazoFinal?: number) {
  const [persona, perfil, historico] = await Promise.all([
    texto('persona.md'), perfilTexto(uid, Boolean(uso.pro), prazoFinal),
    comPrazo(sb.from('chat_v3').select('papel,texto').eq('user_id', uid).order('criado_em', { ascending: false }).order('id', { ascending: false }).limit(20),
      Math.max(1, tempoRestanteMs(10000, prazoFinal)), 'histórico do chat')
      .catch((e: unknown) => ({ data: null, error: e })),
  ]);
  // Item 33: histórico que não leu não finge conversa nova em silêncio —
  // registra e avisa a pessoa junto da resposta.
  const hist = historico.data;
  let aviso = '';
  if (historico.error) {
    logErro('chat', 'chat_historico', { user_id: uid, erro: String((historico.error as { message?: string })?.message || historico.error).slice(0, 200) });
    aviso = 'Não deu para carregar o histórico desta conversa agora; a IA respondeu sem ele.';
  }
  // últimas mensagens, até o teto de ~3.000 tokens, na ordem certa
  const anteriores: { role: string; parts: { text: string }[] }[] = [];
  let soma = 0;
  for (const h of hist || []) {
    soma += h.texto.length; if (soma > TETO_HISTORICO) break;
    anteriores.unshift({ role: h.papel, parts: [{ text: h.texto }] });
  }
  while (anteriores.length && anteriores[0].role !== 'user') anteriores.shift();
  const corpo = {
    systemInstruction: { parts: [{ text: `${persona}\n\n## Perfil de quem está conversando agora\n${perfil}` }] },
    contents: [...anteriores, { role: 'user', parts: [{ text: msg }] }],
    generationConfig: { temperature: 0.8, maxOutputTokens: 1500, thinkingConfig: { thinkingLevel: 'low' } },
  };
  const g = await gerar('chat', corpo, (t) => t.trim(), falhar, false, prazoFinal ? prazoFinal - 2000 : undefined);
  if (!g.valor) { await registrar(uid, 'chat', g, 0, { prazoFinal }); return null; }
  // Parte 3D: o registro e as 2 mensagens vão juntos (1 ida ao banco a menos antes da resposta); a ordem sai do id
  // Item 33: salvar falhando tenta uma vez de novo e, se não salvar mesmo,
  // registra e avisa — a conversa não some em silêncio.
  const salvarConversa = () => comPrazo(sb.from('chat_v3').insert([{ user_id: uid, papel: 'user', texto: msg }, { user_id: uid, papel: 'model', texto: String(g.valor).slice(0, 20000), modelo: g.modelo }]).select('id'),
    Math.max(1, tempoRestanteMs(5000, prazoFinal)), 'salvar conversa')
    .catch((e: unknown) => ({ data: null, error: e }));
  const [, primeira] = await Promise.all([registrar(uid, 'chat', g, 0, { prazoFinal }), salvarConversa()]);
  let salvos = primeira.data;
  // Timeout não repete: sem saber se a escrita entrou, repetir duplicaria.
  if ((primeira.error || !salvos?.length) && !erroDePrazo(primeira.error)) {
    const segunda = await salvarConversa();
    salvos = segunda.data;
    if (segunda.error || !salvos?.length) {
      logErro('chat', 'chat_salvar', { user_id: uid, erro: String((segunda.error as { message?: string })?.message || 'sem linhas salvas').slice(0, 200) });
      aviso = aviso || 'Esta conversa não ficou salva no histórico.';
    }
  } else if (primeira.error || !salvos?.length) {
    logErro('chat', 'chat_salvar', { user_id: uid, erro: String((primeira.error as { message?: string })?.message || 'sem linhas salvas').slice(0, 200) });
    aviso = aviso || 'Esta conversa não ficou salva no histórico.';
  }
  return { resposta: g.valor, modelo: g.modelo, ms: g.ms, tentativas: g.tentativas.length, id: salvos?.[1]?.id, ...(aviso ? { aviso } : {}) };
}
