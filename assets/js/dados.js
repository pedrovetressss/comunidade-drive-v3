// Carrega os JSON de site-v3/data uma vez só (as telas e a landing leem os mesmos arquivos).
import { raiz } from './marca.js?v=202612141830';

// A versão é a mesma do ?v= dos módulos: quando ela muda (deploy), o endereço do JSON muda e o
// navegador baixa o novo; enquanto ela não muda, vale o cache HTTP do GitHub Pages (max-age=600 + ETag),
// então revisitar o app dentro da janela não baixa o JSON de novo — antes, cache:'no-cache' obrigava
// a revalidar cada JSON no primeiro uso de cada sessão.
// Além do cache HTTP, os JSONs ficam guardados na Cache API com a versão do deploy: o GitHub Pages
// não deixa subir o max-age de 600 s pelo repo, mas a Cache API vale enquanto a versão for a mesma,
// então o app aberto várias vezes ao dia não baixa os 1,2 MB de JSON de novo a cada 10 minutos.
const V = new URL(import.meta.url).searchParams.get('v');
const CACHE_NOME = `drive-dados-${V || '1'}`;
const cache = new Map();
export function json(nome) {
  if (!cache.has(nome)) {
    cache.set(nome, (async () => {
      const url = new URL(`${raiz()}data/${nome}.json${V ? `?v=${V}` : ''}`, location.href).href;
      if ('caches' in window) {
        try {
          const c = await caches.open(CACHE_NOME);
          const hit = await c.match(url);
          if (hit) {
            try {
              const guardado = await hit.json();
              if (guardado && typeof guardado === 'object') return guardado;
              throw new Error('cache vazio');
            } catch (erro) {
              // Item 20: cópia guardada corrompida não pode repetir o erro
              // em toda visita — apaga a entrada e busca da rede agora.
              console.warn(`Cache de ${nome}.json corrompido; buscando de novo.`, erro);
              await c.delete(url).catch(() => {});
            }
          }
        } catch (erro) { console.warn('Sem Cache API: segue para o fetch direto.', erro); }
      }
      const r = await fetch(url);
      if (!r.ok) throw new Error(`Não consegui carregar ${nome}.json (${r.status}).`);
      const copia = r.clone();
      const dados = await r.json(); // só guarda depois de conferir que abre
      if (!dados || typeof dados !== 'object') throw new Error(`Não consegui carregar ${nome}.json.`);
      if ('caches' in window) {
        try {
          const c = await caches.open(CACHE_NOME);
          c.put(url, copia).catch((erro) => console.warn(`Não deu para guardar ${nome}.json no cache.`, erro));
          // limpa os caches de deploys antigos, para não acumular 1,2 MB por versão
          caches.keys().then((nomes) => nomes.forEach((n) => { if (n.startsWith('drive-dados-') && n !== CACHE_NOME) caches.delete(n); }))
            .catch((erro) => console.warn('Não deu para limpar caches antigos.', erro));
        } catch (erro) { console.warn('Sem Cache API: o JSON já veio, só não fica guardado.', erro); }
      }
      return dados;
    })().catch((e) => { cache.delete(nome); throw e; }));
  }
  return cache.get(nome);
}

// Jornada → ilha → missão (jornadas.json, gerado por build_jornadas.py). Cada missão já traz o número dela na jornada e a ilha.
// A Engenharia é uma jornada como as outras; engenharia.json guarda o estudo (módulos do roadmap) das missões dela.
export const jornadas = () => json('jornadas');
export const engenharia = () => json('engenharia');
export const missoesDe = (j) => j.ilhas.flatMap((i) => i.missoes);
export const ilhaDe = (j, m) => j.ilhas.find((i) => i.id === m.ilha);
export const guias = () => json('guias');
export const projetos = () => json('projetos');
export const biblioteca = () => json('biblioteca');
export const negocios = () => json('negocios');
export const aprenda = () => json('aprenda');
export const niveis = () => json('niveis');
export const quiz = () => json('quiz');
export const planos = () => json('planos');
export const conquistas = () => json('conquistas');
export const casos = () => json('casos');
export const temporadas = () => json('temporadas'); // gerado por build_jornadas.py a partir de _conteudo/temporadas.json
export const ofertas = () => json('ofertas');

// Atalhos de busca
export async function jornada(id) { return (await jornadas()).jornadas.find((j) => j.id === id) || null; }
export async function missao(id) {
  for (const j of (await jornadas()).jornadas) { const m = missoesDe(j).find((x) => x.id === id); if (m) return { jornada: j, missao: m }; }
  return null;
}
export async function guia(slug) { return (await guias()).guias.find((g) => g.slug === slug) || null; }
export async function projeto(slug) { return (await projetos()).itens.find((p) => p.slug === slug) || null; }
export async function modeloNegocio(id) { return (await negocios()).modelos.find((m) => m.id === id) || null; }
export async function insight(id) { return (await aprenda()).cards.find((c) => c.id === id) || null; }

// O que leva a cada título: missões concluídas, em qualquer jornada
export const provaDe = (niv, x) => (x.missoes_acumuladas ? `${x.missoes_acumuladas} missões concluídas` : 'é onde todo mundo começa');
