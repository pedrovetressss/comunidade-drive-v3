// Conta e estado do membro na v3: login, perfil, progresso, entregas, badges e limite do dia.
// Tudo que muda nível, badge ou sequência passa por funções do servidor (schema-v3.sql); o navegador só lê.
import { sb } from './supabase.js?v=202612080200';

export const E = {
  usuario: null,
  perfil: null,
  feitos: new Set(),       // "etapa:vender-mais-4", "guia:slug", "projeto:slug", "eng_etapa:e04"
  entregas: [],            // mais recentes primeiro
  badges: new Map(),       // id -> data
  acessos: { usados: 0, limite: 3, refs: [] },
  verComo: null,           // admin: "ver como nível X"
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
    [/anonymous sign-ins are disabled/i, 'O modo de explorar sem cadastro está desligado agora. Crie a sua conta grátis.'],
    [/same password|different from the old/i, 'A nova senha precisa ser diferente da anterior.'],
    [/ENTREGA_VAZIA/, 'Falta o link ou o print, e as 3 linhas. É o mínimo para registrar.'],
    [/ENTREGA_REPETIDA/, 'Você já registrou essa entrega. Mande outra coisa que você fez.'],
    [/failed to fetch|network/i, 'Sem conexão com o servidor. Confira a internet e tente de novo.'],
  ];
  const achou = regras.find(([re]) => re.test(m));
  return new Error(achou ? achou[1] : m.replace(/^.*?ERROR:\s*/, '') || 'Não deu certo. Tente de novo.');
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
export async function explorar() {
  const { error } = await sb.auth.signInAnonymously({ options: { data: { nome: 'Visitante' } } });
  if (error) throw traduzir(error);
}
export async function sair() { await sb.auth.signOut(); }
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
  await sb.from('profiles').update({ nome: nome.trim() }).eq('id', E.usuario.id);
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
  if (!usuario) { Object.assign(E, { perfil: null, feitos: new Set(), entregas: [], badges: new Map() }); return; }
  const [perfil, feitos, entregas, badges, acessos] = await Promise.all([
    sb.from('profiles').select('*').eq('id', usuario.id).single(),
    sb.from('progresso_v3').select('tipo,ref,feito_em'),
    sb.from('entregas').select('*').order('criada_em', { ascending: false }),
    sb.from('badges').select('badge,ganho_em'),
    sb.rpc('acessos_hoje_v3'),
  ]);
  E.perfil = ler(perfil, 'o perfil');
  E.feitos = new Set(ler(feitos, 'o progresso').map((f) => `${f.tipo}:${f.ref}`));
  E.entregas = ler(entregas, 'as entregas');
  E.badges = new Map(ler(badges, 'as badges').map((b) => [b.badge, b.ganho_em]));
  E.acessos = ler(acessos, 'os acessos do dia');
  try { const v = Number(localStorage.getItem('drive-ver-como')); E.verComo = E.perfil.is_admin && v >= 1 && v <= 5 ? v : null; } catch { E.verComo = null; }
}
export const recarregar = () => carregar(E.usuario);

export const logado = () => Boolean(E.usuario);
export const visitante = () => Boolean(E.usuario?.is_anonymous || E.perfil?.visitante);
export const admin = () => Boolean(E.perfil?.is_admin);
export const pro = () => E.perfil?.plano === 'pro' || admin();
export const feito = (tipo, ref) => E.feitos.has(`${tipo}:${ref}`);
// Nível usado nas telas (o admin pode simular outro nível; o real não muda)
export const nivel = () => E.verComo || E.perfil?.nivel || 1;
export const nivelReal = () => E.perfil?.nivel || 1;
export function verComo(n) {
  E.verComo = n || null;
  try { if (n) localStorage.setItem('drive-ver-como', String(n)); else localStorage.removeItem('drive-ver-como'); } catch { /* sem armazenamento */ }
}
export const abertoHoje = (tipo, ref) => (E.acessos.refs || []).includes(`${tipo}:${ref}`);
export const saldo = () => Math.max(0, (E.acessos.limite || 3) - (E.acessos.usados || 0));

// ---------- Ações (servidor) ----------
async function rpc(nome, args) {
  const { data, error } = await sb.rpc(nome, args);
  if (error) throw traduzir(error);
  return data;
}
export async function abrir(tipo, ref) {
  const r = await rpc('registrar_acesso_v3', { p_tipo: tipo, p_ref: ref });
  E.acessos = await rpc('acessos_hoje_v3');
  return r;
}
export async function concluir(tipo, ref) {
  const r = await rpc('concluir_v3', { p_tipo: tipo, p_ref: ref });
  await recarregar();
  return r;
}
export async function enviarPrint(arquivo) {
  if (!arquivo) return null;
  if (arquivo.size > 5 * 1024 * 1024) throw new Error('O print passa de 5 MB. Mande um menor.');
  if (!/^image\/(png|jpeg|webp)$/.test(arquivo.type)) throw new Error('O print precisa ser PNG, JPG ou WebP.');
  const ext = arquivo.type.split('/')[1].replace('jpeg', 'jpg');
  const caminho = `${E.usuario.id}/${Date.now()}.${ext}`;
  const { error } = await sb.storage.from('entregas').upload(caminho, arquivo, { contentType: arquivo.type, upsert: false });
  if (error) throw new Error(`Não consegui enviar o print: ${error.message}`);
  return caminho;
}
export async function registrarEntrega({ refTipo, ref, tipo, link, print, fiz, iaFez, conferi }) {
  const r = await rpc('registrar_entrega', {
    p_ref_tipo: refTipo, p_ref: ref || '', p_tipo: tipo || 'qualquer', p_link: link || null, p_print: print || null,
    p_fiz: fiz, p_ia_fez: iaFez, p_conferi: conferi,
  });
  await recarregar();
  return r;
}
export async function linkDoPrint(caminho) {
  const { data } = await sb.storage.from('entregas').createSignedUrl(caminho, 3600);
  return data?.signedUrl || null;
}
export async function salvarQuiz(respostas) {
  const r = await rpc('salvar_quiz_v3', { p: respostas });
  await recarregar();
  return r;
}
export const ranking = (periodo, aba) => rpc('ranking_v3', { p_periodo: periodo, p_aba: aba });

// Sequência ainda viva (estudou hoje ou ontem, ou os escudos cobrem os dias perdidos)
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
