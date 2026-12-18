// Conta e estado do membro na v3: login, perfil, progresso, medalhas e limite do dia.
// Tudo que muda nível, badge ou sequência passa por funções do servidor (schema-v3.sql); o navegador só lê.
import { sb } from './supabase.js?v=202612180607';
import { evento } from './uso.js?v=202612180607';

export const E = {
  usuario: null,
  perfil: null,
  feitos: new Set(),       // "missao:jarvis-1-2", "guia:slug", "projeto:slug"
  badges: new Map(),       // id -> data
  acessos: { refs: [], liberados: [], baus: [] },
  uso: null,               // ia_uso_hoje_v3 (criações, mensagens e posts restantes de hoje)
  feitosEm: {},            // "missao:id" -> feito_em (ritmo da semana no Início)
  verComo: null,           // admin: "ver como nível X"
  salvos: [],              // Ajustes 3 (1.4): { tipo, ref, titulo, href, criado_em }, o mais novo primeiro
  salvosErro: false,       // a lista de salvos falhou ao carregar: a tela avisa em vez de dizer "nada salvo" (item 54)
};

function traduzir(erro) {
  const m = String(erro?.message || erro || '');
  const regras = [
    [/invalid login credentials/i, 'E-mail ou senha incorretos.'],
    [/already registered|already been registered|user already exists/i, 'Este e-mail já tem conta. Entre ou recupere a senha.'],
    [/password should be at least|password is too short|weak password/i, 'A senha precisa ter pelo menos 8 caracteres.'],
    [/email.*invalid|invalid.*email|unable to validate email/i, 'Confira o e-mail: ele parece inválido.'],
    [/rate limit|too many|security purposes/i, 'Muitas tentativas seguidas. Espere um minuto e tente de novo.'],
    [/email not confirmed/i, 'Confirme o e-mail pelo link que enviamos antes de entrar.'],
    [/same password|different from the old/i, 'A nova senha precisa ser diferente da anterior.'],
    [/failed to fetch|network/i, 'Sem conexão com o servidor. Confira a internet e tente de novo.'],
  ];
  const achou = regras.find(([re]) => re.test(m));
  if (achou) return new Error(achou[1]);
  // Item 28: mensagem que não sabemos traduzir é detalhe interno — fica no
  // registro, e para a tela vai a mensagem amigável.
  console.error('Erro do servidor sem tradução:', m);
  return new Error('Não deu certo agora. Tente de novo em instantes.');
}

// ---------- Login ----------
export async function sessao() { return (await sb.auth.getSession()).data.session; }
export const aoMudar = (cb) => sb.auth.onAuthStateChange((ev, s) => cb(ev, s));
export async function entrar(email, senha) {
  const { error } = await sb.auth.signInWithPassword({ email: email.trim(), password: senha });
  if (error) throw traduzir(error);
}
export async function cadastrar(nome, email, senha) {
  const { data, error } = await sb.auth.signUp({ email: email.trim(), password: senha, options: { data: { nome: nome.trim() } } });
  if (error) throw traduzir(error);
  if (data.user && Array.isArray(data.user.identities) && data.user.identities.length === 0) throw new Error('Este e-mail já tem conta. Entre ou recupere a senha.');
  return { confirmado: Boolean(data.session) };
}
// Visitante gera sem senha: sessão anônima com a cota do grátis (mesmo caminho da LP)
export async function entrarVisitante() {
  const { data, error } = await sb.auth.signInAnonymously();
  if (error || !data.session) throw traduzir(error || new Error('Não deu para começar sem cadastro agora.'));
  await carregar(data.session.user);
  return data.session;
}
export async function sair() {
  const { error } = await sb.auth.signOut();
  if (error) throw traduzir(error);
}
export async function esqueci(email) {
  const volta = new URL('./?recuperar=1', location.href.split('#')[0].split('?')[0]).href;
  const { error } = await sb.auth.resetPasswordForEmail(email.trim(), { redirectTo: volta });
  if (error) throw traduzir(error);
}
export async function novaSenha(senha) {
  const { error } = await sb.auth.updateUser({ password: senha });
  if (error) throw traduzir(error);
}
// Visitante vira conta com e-mail e senha, mantendo o que já fez
export async function criarContaDoVisitante(nome, email, senha) {
  const p1 = await sb.auth.updateUser({ email: email.trim(), data: { nome: nome.trim() } });
  if (p1.error) throw traduzir(p1.error);
  const p2 = await sb.auth.updateUser({ password: senha });
  if (p2.error) throw traduzir(p2.error);
  const { error } = await sb.from('profiles').update({ nome: nome.trim() }).eq('id', E.usuario.id);
  if (error) console.error('Conta criada, mas o nome não salvou no perfil:', error);
}
export async function salvarNome(nome) {
  const { error } = await sb.from('profiles').update({ nome: nome.trim().slice(0, 60) }).eq('id', E.usuario.id);
  if (error) throw traduzir(error);
  E.perfil.nome = nome.trim().slice(0, 60);
}

// ---------- Estado ----------
function ler({ data, error }, oque) { if (error) throw new Error(`Falha ao carregar ${oque}: ${error.message}`); return data; }

export async function carregar(usuario) {
  E.usuario = usuario || null;
  if (!usuario) { Object.assign(E, { perfil: null, feitos: new Set(), feitosEm: {}, badges: new Map(), salvos: [], salvosErro: false, uso: null }); return; }
  const [perfil, feitos, badges, acessos, salvos] = await Promise.all([
    sb.from('profiles').select('*').eq('id', usuario.id).single(),
    sb.from('progresso_v3').select('tipo,ref,feito_em'),
    sb.from('badges').select('badge,ganho_em'),
    sb.rpc('acessos_hoje_v3'),
    sb.from('salvos_v3').select('tipo,ref,titulo,href,criado_em').order('criado_em', { ascending: false }),
  ]);
  E.perfil = ler(perfil, 'o perfil');
  const listaFeitos = ler(feitos, 'o progresso');
  E.feitos = new Set(listaFeitos.map((f) => `${f.tipo}:${f.ref}`));
  E.feitosEm = Object.fromEntries(listaFeitos.map((f) => [`${f.tipo}:${f.ref}`, f.feito_em]));
  E.badges = new Map(ler(badges, 'as badges').map((b) => [b.badge, b.ganho_em]));
  E.acessos = ler(acessos, 'os acessos do dia');
  // Sem a lista de salvos, o resto do app segue — mas a falha fica marcada
  // e registrada, para a tela de Salvos não mentir "nada salvo" (item 54).
  E.salvosErro = Boolean(salvos.error);
  if (salvos.error) console.error('Não deu para carregar os salvos:', salvos.error);
  E.salvos = salvos.error ? [] : salvos.data;
  rpcUso().catch((erro) => console.warn('Não deu para ler o uso de IA de hoje.', erro));
  try { const v = Number(localStorage.getItem('drive-ver-como')); E.verComo = E.perfil.is_admin && v >= 1 && v <= 5 ? v : null; } catch { E.verComo = null; }
}
export const recarregar = () => carregar(E.usuario);

export const logado = () => Boolean(E.usuario);
export const visitante = () => Boolean(E.usuario?.is_anonymous || E.perfil?.visitante);
export const admin = () => Boolean(E.perfil?.is_admin);
// Pro por 24 h (sinal VERMELHO): vale enquanto pro_ate estiver no futuro; o servidor confere o mesmo (registrar_acesso_v3)
export const proAte = () => { const t = Date.parse(E.perfil?.pro_ate || ''); return t > Date.now() ? new Date(t) : null; };
export const proTemporario = () => E.perfil?.plano !== 'pro' && !admin() && Boolean(proAte());
export const pro = () => E.perfil?.plano === 'pro' || admin() || Boolean(proAte());
// Ilha aberta (parte 3.3): a grátis, ou a Pro para quem é Pro ou liberou no baú (o nível é só título)
export const ilhaAberta = (i) => !i.pro || pro() || liberado('ilha', i.id);
export const feito = (tipo, ref) => E.feitos.has(`${tipo}:${ref}`);
// Missões concluídas, em todas as jornadas: é o que faz o nível subir (atualizar_nivel_v3 no servidor)
export const missoesFeitas = () => [...E.feitos].filter((x) => /^(missao|missao_antiga):/.test(x)).length;
// Nível usado nas telas (o admin pode simular outro nível; o real não muda)
export const nivel = () => E.verComo || E.perfil?.nivel || 1;
export const nivelReal = () => E.perfil?.nivel || 1;
export function verComo(n) {
  E.verComo = n || null;
  try { if (n) localStorage.setItem('drive-ver-como', String(n)); else localStorage.removeItem('drive-ver-como'); } catch { /* sem armazenamento */ }
}
// Baú (parte 3.3): o que ele liberou para sempre (ilha, guia ou projeto) e as ilhas cujo baú já foi aberto
export const liberado = (tipo, ref) => (E.acessos.liberados || []).includes(`${tipo}:${ref}`);
export const bauAberto = (ilha) => (E.acessos.baus || []).includes(ilha);
export const premiado = (premio) => (E.acessos.premios || []).includes(premio);
export const primeiraSemana = () => Date.now() - Date.parse(E.perfil?.criado_em || 0) < 7 * 86400000;
// Pro pago × Pro temporário: quem está nos 3 dias/24 h continua abrindo baú
// (o prêmio fica para sempre); só o Pro pago não precisa de baú.
export const proPago = () => E.perfil?.plano === 'pro' || admin();
// Créditos do baú (acessos_hoje_v3): comum = ilha grátis conquistada, especial
// = marcos de começo/meio/fim da Jornada. Sem o campo (backend antigo), zero.
export const creditosBau = () => E.acessos?.creditos_bau || { comum: 0, especial: 0, marcos_disponiveis: [], marcos_usados: [], proximo_marco: null, pendente_prova: false };
export const premiosConquistados = () => E.acessos?.premios_conquistados || [];
// Prêmio guardado do visitante: resgatar sem conta leva ao Perfil e volta ao
// Em alta depois de criar a conta (o prêmio não se perde no caminho).
const PREMIO_PENDENTE = 'drive-premio-pendente';
export function guardarPremioPendente(premio) { try { localStorage.setItem(PREMIO_PENDENTE, JSON.stringify({ premio, em: Date.now() })); } catch { /* sem armazenamento */ } }
export function premioPendente() {
  try { const d = JSON.parse(localStorage.getItem(PREMIO_PENDENTE) || 'null'); return d && Date.now() - d.em < 7 * 86400000 ? d.premio : null; } catch { return null; }
}
export function limparPremioPendente() { try { localStorage.removeItem(PREMIO_PENDENTE); } catch { /* sem armazenamento */ } }

// ---------- Ações (servidor) ----------
async function rpc(nome, args) {
  const { data, error } = await sb.rpc(nome, args);
  if (error) throw traduzir(error);
  return data;
}
export async function abrir(tipo, ref) {
  const r = await rpc('registrar_acesso_v3', { p_tipo: tipo, p_ref: ref });
  if (r?.permitido) evento('abriu', `${tipo}:${ref}`);
  else if (r?.motivo === 'pro') evento('bateu_limite', `${tipo}:${ref}`);
  // O veredito volta já (a tela espera por ele para abrir ou fechar); a
  // lista de acessos do dia atualiza em segundo plano, sem segurar a tela.
  rpc('acessos_hoje_v3').then((a) => { E.acessos = a; })
    .catch((erro) => console.warn('Não deu para atualizar os acessos do dia.', erro));
  return r;
}
export async function abrirBau(ilha, escolhas) {
  const r = await rpc('abrir_bau_v3', { p_ilha: ilha, p_escolhas: escolhas });
  E.acessos = await rpc('acessos_hoje_v3');
  return r;
}
// Prêmio da temporada ou da sequência (schema-v3-temporada.sql): o servidor confere se a pessoa ganhou e entrega
export async function resgatarPremio(premio, escolha = null) {
  const r = await rpc('resgatar_premio_v3', { p_premio: premio, p_escolha: escolha });
  await recarregar();
  return r;
}
// ---------- Contrato do pacote aprovado (backend novo; fallback gracioso) ----------
async function rpcUso() {
  const { data, error } = await sb.rpc('ia_uso_hoje_v3');
  if (error) throw error;
  E.uso = data;
  return data;
}
export const usoHoje = () => rpcUso().catch((erro) => { console.warn('Não deu para ler o uso de IA de hoje.', erro); return E.uso; });
// Baú por classe: as opções vêm do servidor (opcoes_bau_v3); sem a função
// nova, quem chama cai para as opções dos dados (bau.js).
export const opcoesBau = (classe, marco = null) => rpc('opcoes_bau_v3', { p_classe: classe, p_marco: marco });
export async function abrirBauClasse(classe, escolha, marco = null) {
  const r = await rpc('abrir_bau_v3', { p_classe: classe, p_escolha: escolha, p_marco: marco });
  E.acessos = await rpc('acessos_hoje_v3');
  return r;
}
// Depois de gerar no Agente, a prova libera os créditos que estavam pendentes.
export async function reivindicarCreditosBau() {
  const r = await rpc('reivindicar_creditos_bau_v3');
  if (r?.creditos_bau) E.acessos = { ...E.acessos, creditos_bau: r.creditos_bau };
  return r;
}
// Execução fechada (negócio, projeto, método da temporada): vitrine é aberta,
// o passo a passo só vem do servidor para Pro ou quem liberou no baú.
export async function conteudoFechado(tipo, ref) {
  try { return await rpc('conteudo_fechado_v3', { p_tipo: tipo, p_ref: ref }); }
  catch (erro) { console.warn('Não deu para conferir o conteúdo fechado.', erro); return { permitido: false, motivo: 'erro' }; }
}
// Certificado emitido pelo servidor, com código verificável sem conta.
export const emitirCertificado = (tipo) => rpc('emitir_certificado_v3', { p_tipo: tipo });
export async function verificarCertificado(codigo) {
  const { data, error } = await sb.rpc('verificar_certificado_v3', { p_codigo: codigo });
  if (error) throw traduzir(error);
  return data;
}
export async function concluir(tipo, ref) {
  const r = await rpc('concluir_v3', { p_tipo: tipo, p_ref: ref });
  evento('concluiu', `${tipo}:${ref}`);
  await recarregar();
  return r;
}
export async function salvarQuiz(respostas) {
  const r = await rpc('salvar_quiz_v3', { p: respostas });
  await recarregar();
  return r;
}

// Primeira geração já feita (qualquer dia): o sinal verde só aparece depois dela e do cadastro (Pedro, 18/12)
export async function jaGerou() {
  const { data, error } = await sb.from('ia_uso_v3').select('geracoes').gt('geracoes', 0).limit(1);
  if (error) { console.warn('Não deu para conferir a primeira geração:', error); return false; }
  return data.length > 0;
}

// Sinais (final-sinais.sql): o servidor decide a cor e a oferta; o resgate do Pro por 24 h confere tudo no servidor
export const sinal = (momento) => rpc('sinal_v3', { p_momento: momento });
// Link do preço especial (final-aj2-riscos.sql): só sai depois do clique, para o dono, enquanto a oferta vale.
// O e-mail da conta vai preenchido no checkout (a Cakto aceita ?email=, mas não trava o campo).
export async function sinalLink(oferta) {
  const r = await rpc('sinal_link_v3', { p_oferta: oferta });
  const email = E.usuario?.is_anonymous ? '' : (E.usuario?.email || '');
  return email ? `${r.link}${r.link.includes('?') ? '&' : '?'}email=${encodeURIComponent(email)}` : r.link;
}
export async function resgatarSinal(oferta, variante) {
  const r = await rpc('resgatar_sinal', { p_oferta: oferta, p_variante: variante });
  await recarregar();
  return r;
}

// Sequência ainda viva (estudou hoje ou ontem, ou as folgas cobrem os dias perdidos)
export function sequencia(p = E.perfil) {
  if (!p?.ultimo_dia_streak || !p.streak) return 0;
  const hoje = new Date(new Date().toLocaleString('en-US', { timeZone: 'America/Sao_Paulo' }));
  hoje.setHours(12, 0, 0, 0);
  const dias = Math.round((hoje - new Date(`${p.ultimo_dia_streak}T12:00:00`)) / 86400000);
  return dias <= 1 + (p.escudos || 0) ? p.streak : 0;
}

// Lembretes locais por usuário (último conteúdo aberto, primeiro passo do plano)
const chave = (k) => `drive3-${k}-${E.usuario?.id || 'anon'}`;
export const lembrar = (k, v) => { try { localStorage.setItem(chave(k), JSON.stringify(v)); } catch { /* sem armazenamento */ } };
export const lembrado = (k) => { try { return JSON.parse(localStorage.getItem(chave(k)) || 'null'); } catch { return null; } };

// ---------- Salvos (Ajustes 3, 1.4): a lista fica no banco (salvos_v3, cada um vê só os seus) ----------
export const salvo = (tipo, ref) => E.salvos.some((s) => s.tipo === tipo && s.ref === ref);
export async function salvar({ tipo, ref, titulo, href }) {
  const item = { tipo, ref: String(ref).slice(0, 120), titulo: String(titulo).slice(0, 200), href };
  const { error } = await sb.from('salvos_v3').insert(item);
  if (error && error.code !== '23505') throw traduzir(error); // 23505: já estava salvo
  if (!salvo(tipo, ref)) E.salvos.unshift({ ...item, criado_em: new Date().toISOString() });
}
export async function tirarSalvo(tipo, ref) {
  const { error } = await sb.from('salvos_v3').delete().eq('tipo', tipo).eq('ref', ref);
  if (error) throw traduzir(error);
  E.salvos = E.salvos.filter((s) => !(s.tipo === tipo && s.ref === ref));
}
