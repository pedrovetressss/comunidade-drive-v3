// Carrega os JSON de site-v3/data uma vez só (as telas e a landing leem os mesmos arquivos).
import { raiz } from './marca.js?v=202612070902';

const cache = new Map();
export function json(nome) {
  if (!cache.has(nome)) {
    cache.set(nome, fetch(`${raiz()}data/${nome}.json`, { cache: 'no-cache' }).then((r) => {
      if (!r.ok) throw new Error(`Não consegui carregar ${nome}.json (${r.status}).`);
      return r.json();
    }).catch((e) => { cache.delete(nome); throw e; }));
  }
  return cache.get(nome);
}

export const mapas = () => json('mapas');
export const engenharia = () => json('engenharia');
export const guias = () => json('guias');
export const projetos = () => json('projetos');
export const biblioteca = () => json('biblioteca');
export const renda = () => json('renda');
export const aprenda = () => json('aprenda');
export const niveis = () => json('niveis');
export const quiz = () => json('quiz');
export const planos = () => json('planos');
export const conquistas = () => json('conquistas');
export const casos = () => json('casos');

// Atalhos de busca
export async function etapa(id) {
  const m = await mapas();
  for (const mp of m.mapas) { const e = (mp.etapas || []).find((x) => x.id === id); if (e) return { mapa: mp, etapa: e }; }
  return null;
}
export async function mapa(id) { return (await mapas()).mapas.find((m) => m.id === id) || null; }
export async function guia(slug) { return (await guias()).guias.find((g) => g.slug === slug) || null; }
export async function projeto(slug) { return (await projetos()).itens.find((p) => p.slug === slug) || null; }
export async function modeloRenda(id) { return (await renda()).modelos.find((m) => m.id === id) || null; }
export async function insight(id) { return (await aprenda()).cards.find((c) => c.id === id) || null; }

// O que prova cada nível: o tipo de entrega que ele exige e o alcance (você, sua rotina, um processo, outras pessoas)
export const provaDe = (niv, x) => {
  const t = niv.tipos_de_entrega.find((y) => y.id === x.tipo_exigido);
  if (!x.tipo_exigido) return 'nenhuma';
  if (x.tipo_exigido === 'qualquer') return `${x.entregas_acumuladas} entregas do seu trabalho real`;
  return `${t ? t.nome.charAt(0).toLowerCase() + t.nome.slice(1) : ''} (${x.escopo.toLowerCase()})`;
};
