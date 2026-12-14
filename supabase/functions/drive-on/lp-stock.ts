// Conjuntos de mídia do banco para os estilos Pro da LP (parallax/xray).
// Pacote B: chamadas ao Magnific com prazo de 8 s (item 22) e download do
// PNG pelo download único com teto e https (item 10), sempre dentro do
// orçamento único da função (item 9).
import { baixarBytes, erroDePrazo, erroParaPessoa, fetchComPrazo } from './briefing.ts';

type Recurso = Record<string, unknown>;

export type ItemBancoLP = {
  id: number;
  titulo: string;
  previa: string;
};

export type PacoteBancoLP = {
  serie: string;
  titulo: string;
  itens: ItemBancoLP[];
};

const API = 'https://api.magnific.com/v1/resources';

function registros(valor: unknown): Recurso[] {
  return Array.isArray(valor) ? valor.filter((item): item is Recurso => !!item && typeof item === 'object') : [];
}

function idValido(valor: unknown): number | null {
  const id = Number(valor);
  return Number.isSafeInteger(id) && id > 0 ? id : null;
}

function formatos(recurso: Recurso): Set<string> {
  const meta = recurso.meta && typeof recurso.meta === 'object' ? recurso.meta as Recurso : {};
  const disponiveis = meta.available_formats && typeof meta.available_formats === 'object'
    ? meta.available_formats as Recurso
    : recurso.available_formats && typeof recurso.available_formats === 'object'
      ? recurso.available_formats as Recurso
      : {};
  return new Set(Object.keys(disponiveis).map((formato) => formato.toLowerCase()));
}

async function jsonMagnific(url: string, chave: string, prazoFinal?: number): Promise<Recurso> {
  try {
    return await fetchComPrazo(url, { headers: { 'x-magnific-api-key': chave, 'Accept-Language': 'pt-BR' } },
      { tetoMs: 8000, prazoFinal, rotulo: 'busca de mídia' }, async (resposta) => {
        if (!resposta.ok) throw new Error(`A busca de mídia no banco falhou (HTTP ${resposta.status}).`);
        const dados = await resposta.json();
        if (!dados || typeof dados !== 'object') throw new Error('O banco devolveu uma resposta inválida.');
        return dados as Recurso;
      });
  } catch (e) {
    if (erroDePrazo(e)) throw erroParaPessoa('A busca de mídia no banco demorou demais. Tente de novo.');
    throw e;
  }
}

export async function buscarPacotesBancoLP(termo: string, estilo: 'parallax' | 'xray', chave: string, prazoFinal?: number): Promise<PacoteBancoLP[]> {
  const busca = termo.trim().slice(0, 180);
  if (busca.length < 3) throw erroParaPessoa('Escreva no briefing o que a página deve mostrar para buscar no banco.');
  if (!chave) throw new Error('A busca de mídia no banco não está configurada.');

  const tipos = estilo === 'parallax' ? ['vector'] : ['photo', 'vector'];
  const buscas = await Promise.all(tipos.map(async (tipo) => {
    const parametros = new URLSearchParams({
      term: busca,
      limit: '12',
      order: 'relevance',
      'filters[license][freemium]': '1',
    });
    parametros.set(`filters[content_type][${tipo}]`, '1');
    const resultado = await jsonMagnific(`${API}?${parametros}`, chave, prazoFinal);
    return registros(resultado.data);
  }));
  const sementes = buscas.flat().slice(0, 8);
  const grupos = new Map<string, { titulo: string; ids: Set<number> }>();

  for (const semente of sementes) {
    const id = idValido(semente.id);
    if (!id) continue;
    const detalhe = await jsonMagnific(`${API}/${id}`, chave, prazoFinal);
    const dados = detalhe.data && typeof detalhe.data === 'object' ? detalhe.data as Recurso : {};
    const relacionados = dados.related_resources && typeof dados.related_resources === 'object'
      ? dados.related_resources as Recurso
      : {};
    const serie = relacionados.same_series && typeof relacionados.same_series === 'object'
      ? relacionados.same_series as Recurso
      : {};
    const urlSerie = typeof serie.url === 'string' ? serie.url : '';
    const itens = registros(serie.items);
    if (!urlSerie || !itens.length) continue;
    let grupo = grupos.get(urlSerie);
    if (!grupo) {
      grupo = { titulo: String(dados.name || semente.title || 'Imagens relacionadas'), ids: new Set<number>() };
      grupos.set(urlSerie, grupo);
    }
    grupo.ids.add(id);
    for (const item of itens) {
      const itemId = idValido(item.id);
      if (itemId) grupo.ids.add(itemId);
    }
  }

  const pacotes: PacoteBancoLP[] = [];
  for (const [serie, grupo] of grupos) {
    if (pacotes.length >= 4) break;
    const ids = [...grupo.ids].slice(0, 12);
    const parametros = new URLSearchParams({ 'filters[ids]': ids.join(',') });
    const resultado = await jsonMagnific(`${API}?${parametros}`, chave, prazoFinal);
    const itens = registros(resultado.data).flatMap((recurso) => {
      const id = idValido(recurso.id);
      const imagem = recurso.image && typeof recurso.image === 'object' ? recurso.image as Recurso : {};
      const source = imagem.source && typeof imagem.source === 'object' ? imagem.source as Recurso : {};
      const previa = typeof source.url === 'string' ? source.url : '';
      if (!id || !previa.startsWith('https://') || !formatos(recurso).has('png')) return [];
      return [{ id, titulo: String(recurso.title || recurso.name || 'Imagem do banco'), previa }];
    });
    const quantidadeMinima = estilo === 'parallax' ? 3 : 2;
    if (itens.length >= quantidadeMinima) pacotes.push({ serie, titulo: grupo.titulo, itens });
  }

  return pacotes;
}

export async function baixarPNGDoBancoLP(id: number, chave: string, prazoFinal?: number): Promise<{ bytes: Uint8Array; serie: string }> {
  if (!Number.isSafeInteger(id) || id < 1) throw erroParaPessoa('Escolha uma imagem válida do banco.');
  if (!chave) throw new Error('A busca de mídia no banco não está configurada.');
  const detalhe = await jsonMagnific(`${API}/${id}`, chave, prazoFinal);
  const dados = detalhe.data && typeof detalhe.data === 'object' ? detalhe.data as Recurso : {};
  const relacionados = dados.related_resources && typeof dados.related_resources === 'object'
    ? dados.related_resources as Recurso
    : {};
  const serie = relacionados.same_series && typeof relacionados.same_series === 'object'
    ? relacionados.same_series as Recurso
    : {};
  if (typeof serie.url !== 'string' || !serie.url) throw erroParaPessoa('As imagens escolhidas não pertencem a um conjunto relacionado.');
  if (!formatos(dados).has('png')) throw new Error('A imagem escolhida não tem versão PNG no banco.');

  const download = await jsonMagnific(`${API}/${id}/download/png`, chave, prazoFinal);
  const opcoes = registros(download.data);
  const arquivo = opcoes.find((item) => typeof item.url === 'string');
  const url = typeof arquivo?.url === 'string' ? arquivo.url : '';
  if (!url || new URL(url).protocol !== 'https:') throw new Error('O banco não devolveu um arquivo seguro para download.');
  let bytes: Uint8Array;
  try {
    bytes = await baixarBytes(url, { limiteBytes: 3 * 1024 * 1024, prazoFinal });
  } catch (e) {
    const status = (e as { status_http?: number }).status_http;
    if (status) throw new Error(`A imagem do banco não pôde ser baixada (HTTP ${status}).`);
    if (/grande demais/.test(String((e as Error).message))) throw erroParaPessoa('A imagem escolhida no banco passa do limite de 3 MB.');
    if (erroDePrazo(e)) throw erroParaPessoa('A imagem do banco demorou demais para baixar. Tente de novo.');
    throw e;
  }
  if (!bytes.length) throw erroParaPessoa('A imagem escolhida no banco passa do limite de 3 MB.');
  return { bytes, serie: serie.url };
}
