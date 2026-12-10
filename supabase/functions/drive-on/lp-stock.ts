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

async function jsonMagnific(url: string, chave: string): Promise<Recurso> {
  const resposta = await fetch(url, { headers: { 'x-magnific-api-key': chave, 'Accept-Language': 'pt-BR' } });
  if (!resposta.ok) throw new Error(`A busca de mídia no banco falhou (HTTP ${resposta.status}).`);
  const dados = await resposta.json();
  if (!dados || typeof dados !== 'object') throw new Error('O banco devolveu uma resposta inválida.');
  return dados as Recurso;
}

export async function buscarPacotesBancoLP(termo: string, estilo: 'parallax' | 'xray', chave: string): Promise<PacoteBancoLP[]> {
  const busca = termo.trim().slice(0, 180);
  if (busca.length < 3) throw new Error('Escreva no briefing o que a página deve mostrar para buscar no banco.');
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
    const resultado = await jsonMagnific(`${API}?${parametros}`, chave);
    return registros(resultado.data);
  }));
  const sementes = buscas.flat().slice(0, 8);
  const grupos = new Map<string, { titulo: string; ids: Set<number> }>();

  for (const semente of sementes) {
    const id = idValido(semente.id);
    if (!id) continue;
    const detalhe = await jsonMagnific(`${API}/${id}`, chave);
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
    const resultado = await jsonMagnific(`${API}?${parametros}`, chave);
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

  // Sem série suficiente: fotos parecidas pela palavra-chave, no mesmo formato
  // de pacote (serie, titulo, itens), para a pessoa escolher as imagens.
  // Reaproveita a busca por termo já feita acima, sem nova chamada ao banco.
  if (!pacotes.length) {
    const quantidadeMinima = estilo === 'parallax' ? 3 : 2;
    const vistos = new Set<number>();
    const itens = buscas.flat().flatMap((recurso) => {
      const id = idValido(recurso.id);
      const imagem = recurso.image && typeof recurso.image === 'object' ? recurso.image as Recurso : {};
      const source = imagem.source && typeof imagem.source === 'object' ? imagem.source as Recurso : {};
      const previa = typeof source.url === 'string' ? source.url : '';
      if (!id || vistos.has(id) || !previa.startsWith('https://') || !formatos(recurso).has('png')) return [];
      vistos.add(id);
      return [{ id, titulo: String(recurso.title || recurso.name || 'Imagem do banco'), previa }];
    });
    for (let i = 0; i + quantidadeMinima <= itens.length && pacotes.length < 4; i += quantidadeMinima) {
      pacotes.push({ serie: `busca:${busca}`, titulo: `Fotos parecidas com “${busca}”`, itens: itens.slice(i, i + quantidadeMinima) });
    }
  }
  return pacotes;
}

export async function baixarPNGDoBancoLP(id: number, chave: string): Promise<{ bytes: Uint8Array; serie: string }> {
  if (!Number.isSafeInteger(id) || id < 1) throw new Error('Escolha uma imagem válida do banco.');
  if (!chave) throw new Error('A busca de mídia no banco não está configurada.');
  const detalhe = await jsonMagnific(`${API}/${id}`, chave);
  const dados = detalhe.data && typeof detalhe.data === 'object' ? detalhe.data as Recurso : {};
  const relacionados = dados.related_resources && typeof dados.related_resources === 'object'
    ? dados.related_resources as Recurso
    : {};
  const serie = relacionados.same_series && typeof relacionados.same_series === 'object'
    ? relacionados.same_series as Recurso
    : {};
  if (typeof serie.url !== 'string' || !serie.url) throw new Error('As imagens escolhidas não pertencem a um conjunto relacionado.');
  if (!formatos(dados).has('png')) throw new Error('A imagem escolhida não tem versão PNG no banco.');

  const download = await jsonMagnific(`${API}/${id}/download/png`, chave);
  const opcoes = registros(download.data);
  const arquivo = opcoes.find((item) => typeof item.url === 'string');
  const url = typeof arquivo?.url === 'string' ? arquivo.url : '';
  if (!url || new URL(url).protocol !== 'https:') throw new Error('O banco não devolveu um arquivo seguro para download.');
  const resposta = await fetch(url);
  if (!resposta.ok) throw new Error(`A imagem do banco não pôde ser baixada (HTTP ${resposta.status}).`);
  const bytes = new Uint8Array(await resposta.arrayBuffer());
  if (!bytes.length || bytes.length > 3 * 1024 * 1024) throw new Error('A imagem escolhida no banco passa do limite de 3 MB.');
  return { bytes, serie: serie.url };
}
