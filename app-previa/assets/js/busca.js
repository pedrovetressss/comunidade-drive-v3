// Busca das listas (Biblioteca e modelos de Negócios com IA).
//
// Antes, a Biblioteca montava o texto de busca só com nome curto + o que é + categoria e
// comparava a frase digitada inteira, com acento: buscar o nome real da ferramenta
// ("opencode", "browser-use", "nousresearch") ou sem acento ("automacao", "video",
// "carrossel") voltava vazio, mesmo com a ferramenta na lista. Agora o texto inclui o nome
// real e o endereço (slug), e a comparação tira acento, separa as palavras
// (todas precisam aparecer, em qualquer ordem) e trata singular/plural.

const raiz = (palavra) => {
  if (palavra.length > 4 && palavra.endsWith('oes')) return `${palavra.slice(0, -3)}ao`;
  if (palavra.length > 4 && palavra.endsWith('eis')) return `${palavra.slice(0, -3)}el`;
  if (palavra.length > 4 && palavra.endsWith('ais')) return `${palavra.slice(0, -3)}al`;
  if (palavra.length > 3 && palavra.endsWith('s')) return palavra.slice(0, -1);
  return palavra;
};

export const normalizarBusca = (s) => String(s ?? '')
  .toLowerCase()
  .normalize('NFD')
  .replace(/[̀-ͯ]/g, '')
  .replace(/[^a-z0-9]+/g, ' ')
  .trim()
  .split(' ')
  .filter(Boolean)
  .map(raiz)
  .join(' ');

export const textoDeBusca = (partes) => normalizarBusca(partes.flat(Infinity).filter(Boolean).join(' '));

// Item 64: pedaço de palavra não casa mais — "ia" achava "mídia" e "c#"
// (que vira "c") achava qualquer palavra com c. Agora cada palavra da
// consulta precisa ser a palavra inteira do texto ou o começo dela
// (prefixo de 3+ letras, para quem ainda está digitando: "autom" acha
// "automação"). Acento, plural e nome real seguem como antes, porque a
// normalização e a raiz são as mesmas dos dois lados.
export function combinaBusca(texto, consulta) {
  const palavrasTexto = texto.split(' ').filter(Boolean);
  const palavras = normalizarBusca(consulta).split(' ').filter(Boolean);
  return palavras.every((p) => palavrasTexto.some((t) => t === p || (p.length >= 3 && t.startsWith(p))));
}

// Biblioteca: nome curto do card, nome real do repositório, slug, o que é, categoria e
// como a comunidade usa. Os tópicos do GitHub ficam de fora: alargavam demais o resultado
// ("claude code" ia de 25 para 51, metade da Biblioteca).
export const textoBiblioteca = (x) => textoDeBusca([
  x.nome_curto, x.nome, x.slug, x.o_que_e, x.categoria, x.como_a_comunidade_usa,
]);

// Modelos de Negócios com IA: nome, id, linha do card e os tipos (Serviço por projeto,
// Mensalidade, Produto ou comissão).
export const textoModelo = (m, nomeTipo = {}) => textoDeBusca([
  m.nome, m.id, m.linha, m.tipos.map((t) => nomeTipo[t] || t),
]);
