// A estrutura do mapa da Jornada (mapa de execução aprovado, 17/12): tronco
// Jarvis em 5 níveis, com a ramificação da intenção do quiz entrando no ponto
// certo do caminho. Só apresentação: ids, etapas, progresso, desbloqueio e a
// ordem interna de cada jornada não mudam; nenhuma jornada nova entra aqui,
// só as 13 que já existem, uma vez cada. Módulo puro (sem DOM nem conta),
// para o teste conferir a ordem sem abrir o app.

// Critério de subida por entrega, visível no marco de cada nível
export const NIVEIS_DO_MAPA = [
  { n: 1, nome: 'Aprendiz', criterio: 'Sobe de nível quando: tarefa real resolvida + primeira entrega.' },
  { n: 2, nome: 'Praticante', criterio: 'Sobe de nível quando: o Jarvis responde das suas notas.' },
  { n: 3, nome: 'Profissional', criterio: 'Sobe de nível quando: uma automação roda com a sua aprovação.' },
  { n: 4, nome: 'Especialista', criterio: 'Sobe de nível quando: o sistema do seu negócio está no ar e sendo usado.' },
  { n: 5, nome: 'Referência', criterio: 'Fecha quando: Engenharia concluída + sistema em produção mostrado.' },
];

// A ramificação nomeada no marco de cada jornada
export const RAMO_DA_JORNADA = {
  'claude-do-zero': 'Tronco Jarvis',
  jarvis: 'Tronco Jarvis',
  openbot: 'Tronco Jarvis',
  'engenharia-de-ia': 'Tronco Jarvis',
  'pagina-de-vendas': 'Empresário',
  'atendimento-whatsapp': 'Empresário',
  'anuncios-com-ia': 'Empresário',
  'venda-sites-locais': 'Empresário',
  'grupo-de-ofertas': 'Empresário',
  carrosseis: 'Criador',
  'video-e-motion': 'Edição e Motion Pro',
  'crie-seu-app': 'Carreira',
  'crie-seu-jogo': 'Carreira',
};

// O tronco: a jornada de cada nível (o nível 4 é o sistema do negócio, com as
// jornadas restantes do ramo; o 5 é a Engenharia destrinchada como já está)
const TRONCO = { 1: 'claude-do-zero', 2: 'jarvis', 3: 'openbot', 5: 'engenharia-de-ia' };

// Onde cada ramificação entra no caminho, pelo ponto definido no mapa:
// empresário logo depois do nível 1 (e o resto depois do 3), criador depois
// do 1 com edição/Motion depois do 2, carreira depois do 3, separada de criador
const RAMOS = {
  empresario: {
    nome: 'Empresário',
    depoisDoNivel1: ['pagina-de-vendas', 'atendimento-whatsapp'],
    depoisDoNivel3: ['anuncios-com-ia', 'venda-sites-locais', 'grupo-de-ofertas'],
  },
  criador: {
    nome: 'Criador',
    depoisDoNivel1: ['carrosseis'],
    depoisDoNivel2: ['video-e-motion'],
  },
  carreira: {
    nome: 'Carreira',
    depoisDoNivel3: ['crie-seu-app', 'crie-seu-jogo'],
  },
};

// As jornadas de ramificação na ordem em que fecham o nível 4 quando não
// entraram antes pelo ramo da pessoa
const ORDEM_DOS_RAMOS = [
  'pagina-de-vendas', 'atendimento-whatsapp', 'anuncios-com-ia', 'venda-sites-locais',
  'grupo-de-ofertas', 'carrosseis', 'video-e-motion', 'crie-seu-app', 'crie-seu-jogo',
];

// A intenção do quiz: p2 (o que a pessoa quer ter) manda; sem p2, vale a
// situação do p3; sem os dois, a jornada recomendada pelo quiz aponta o ramo
export function intencaoDoQuiz(perfil) {
  const q = perfil?.quiz_v3 || {};
  if (['vendas', 'automatico', 'dinheiro'].includes(q.p2)) return 'empresario';
  if (q.p2 === 'conteudo') return 'criador';
  if (['software', 'fundo'].includes(q.p2)) return 'carreira';
  if (q.p3 === 'negocio') return 'empresario';
  if (['sem_fixo', 'estudando', 'empresa'].includes(q.p3)) return 'carreira';
  const ramo = RAMO_DA_JORNADA[perfil?.trilha_recomendada];
  if (ramo === 'Empresário') return 'empresario';
  if (ramo === 'Criador' || ramo === 'Edição e Motion Pro') return 'criador';
  if (ramo === 'Carreira') return 'carreira';
  return null;
}

// Os blocos do caminho único, na ordem de apresentação para a intenção:
// bloco com nível ganha o marco do nível; bloco de ramificação entra entre
// os níveis, com o ramo nomeado no marco de cada jornada
export function blocosDoMapa(intencao) {
  const ramo = RAMOS[intencao] || {};
  const colocadas = new Set([
    ...Object.values(TRONCO),
    ...(ramo.depoisDoNivel1 || []),
    ...(ramo.depoisDoNivel2 || []),
    ...(ramo.depoisDoNivel3 || []),
  ]);
  const restantes = ORDEM_DOS_RAMOS.filter((id) => !colocadas.has(id));
  const blocos = [{ nivel: 1, jornadas: [TRONCO[1]] }];
  if (ramo.depoisDoNivel1) blocos.push({ nivel: null, jornadas: [...ramo.depoisDoNivel1] });
  blocos.push({ nivel: 2, jornadas: [TRONCO[2]] });
  if (ramo.depoisDoNivel2) blocos.push({ nivel: null, jornadas: [...ramo.depoisDoNivel2] });
  blocos.push({ nivel: 3, jornadas: [TRONCO[3]] });
  if (ramo.depoisDoNivel3) blocos.push({ nivel: null, jornadas: [...ramo.depoisDoNivel3] });
  blocos.push({ nivel: 4, jornadas: restantes });
  blocos.push({ nivel: 5, jornadas: [TRONCO[5]] });
  return blocos;
}

export const ordemDoMapa = (intencao) => blocosDoMapa(intencao).flatMap((b) => b.jornadas);

// O que vem depois de concluir uma jornada do tronco, em ordem de preferência:
// claude-do-zero → jarvis → openbot → a jornada do quiz/ramo → escolher.
// Jornada fora do tronco não aponta próxima: volta ao mapa e a pessoa escolhe.
export function candidatosDepois(jornadaId, perfil) {
  const intencao = intencaoDoQuiz(perfil);
  const doRamo = ordemDoMapa(intencao).filter((id) => RAMO_DA_JORNADA[id] !== 'Tronco Jarvis');
  const quiz = perfil?.trilha_recomendada;
  const ramo = [...(quiz && RAMO_DA_JORNADA[quiz] !== 'Tronco Jarvis' ? [quiz] : []),
    ...doRamo.filter((id) => id !== quiz)];
  if (jornadaId === 'claude-do-zero') return ['jarvis', 'openbot', ...ramo];
  if (jornadaId === 'jarvis') return ['openbot', ...ramo];
  if (jornadaId === 'openbot') return ramo;
  return [];
}
