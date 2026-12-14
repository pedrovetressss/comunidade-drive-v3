// Formatos premium de LP (decisão do Pedro): Apple grátis; xray,
// follow-mouse e parallax Pro, cada um com o efeito-identidade embutido no
// HTML pronto. A IA escreve só os textos dos espaços [data-texto], a partir
// do briefing e da receita daquele estilo; estrutura, CSS, ordem das seções
// e efeito não mudam. O servidor monta o HTML final a partir do formato
// aprovado (formatos-lp.ts, gerado de gerar-formatos-lp.mjs), preenche
// cores, links de WhatsApp/Instagram e fotos. O botão de WhatsApp já nasce
// no formato — ninguém mais caça botão em HTML gerado.
import { FORMATOS_LP } from './formatos-lp.ts';

export const ESTILOS_FORMATO = ['apple', 'xray', 'follow-mouse', 'parallax'] as const;
export type EstiloFormato = typeof ESTILOS_FORMATO[number];
export const ehEstiloFormato = (v: unknown): v is EstiloFormato =>
  typeof v === 'string' && (ESTILOS_FORMATO as readonly string[]).includes(v);

const esc = (t: string) => String(t || '').replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c] as string));

// Limite de cada espaço: o tamanho do exemplo aprovado com folga, com piso
// para espaços curtos (valor de fato, eyebrow) e teto para texto corrido.
// Texto maior que isso quebra o desenho do formato, então a validação
// rejeita e o roteamento tenta o próximo modelo.
function limiteTexto(nome: string, exemplo: string): number {
  const base = Math.ceil(exemplo.trim().length * 1.7);
  if (nome === 'garantia-valor') return Math.max(24, base);
  if (nome.endsWith('-valor')) return Math.max(18, base);
  if (nome.endsWith('-eyebrow')) return Math.max(28, base);
  if (nome.endsWith('-titulo') || nome === 'marca') return Math.min(90, Math.max(48, base));
  if (nome.endsWith('-pergunta')) return Math.min(90, Math.max(56, base));
  return Math.min(320, Math.max(140, base));
}

export type EspacoTexto = { nome: string; limite: number };
// Espaços [data-texto] do formato, na ordem da página, sem repetir nome.
// `instagram-arroba` fica fora: quem preenche é o servidor, com o Instagram
// configurado pelo usuário — a IA não inventa arroba.
const cacheEspacos = new Map<string, EspacoTexto[]>();
export function espacosTexto(estilo: string): EspacoTexto[] {
  const achou = cacheEspacos.get(estilo);
  if (achou) return achou;
  const html = FORMATOS_LP[estilo] || '';
  const vistos = new Set<string>();
  const espacos: EspacoTexto[] = [];
  for (const m of html.matchAll(/data-texto="([^"]+)"[^>]*>([^<]*)</g)) {
    const [, nome, exemplo] = m;
    if (nome === 'instagram-arroba' || vistos.has(nome)) continue;
    vistos.add(nome);
    espacos.push({ nome, limite: limiteTexto(nome, exemplo) });
  }
  cacheEspacos.set(estilo, espacos);
  return espacos;
}

// Espaços [data-foto] do formato (ambientes, chamada final e a mídia do
// efeito: hero-base/hero-revelada, hero-fundo/meio/frente). O herói do
// follow-mouse é vídeo ([data-video]), não foto.
export function espacosFoto(estilo: string): string[] {
  const html = FORMATOS_LP[estilo] || '';
  const corpo = html.slice(html.indexOf('<body'));
  return [...new Set([...corpo.matchAll(/data-foto="([^"]+)"/g)].map((m) => m[1]))];
}

// O par da garantia é opcional: briefing sem garantia não pode ganhar uma
// inventada, então a IA omite os dois espaços e a seção sai da página.
// Um só dos dois é erro (valor sem explicação, ou explicação sem valor).
export const ESPACOS_GARANTIA = ['garantia-valor', 'garantia-texto'] as const;

// Validação nova da geração: JSON dos espaços, texto não vazio e dentro do
// limite de cada espaço. Reparo local seguro antes de rejeitar: HTML é
// tirado do texto e texto corrido longo é cortado em limite de palavra com
// reticência — título, pergunta, marca e valor não são cortados (cortar
// quebraria o sentido), esses rejeitam. O erro nomeia todos os campos
// rejeitados, para a tentativa gravada no log dizer o que o modelo errou.
export function validarTextosFormato(texto: string, estilo: string): Record<string, string> {
  let dados: unknown;
  try { dados = JSON.parse(texto); } catch { throw new Error('textos fora do formato JSON'); }
  if (!dados || typeof dados !== 'object' || Array.isArray(dados)) throw new Error('textos fora do formato JSON');
  const bruto = dados as Record<string, unknown>;
  const limpo = (nome: string) => typeof bruto[nome] === 'string'
    ? (bruto[nome] as string).replace(/<[^>]*>/g, ' ').replace(/[<>]/g, '').replace(/\s+/g, ' ').trim()
    : '';
  const textos: Record<string, string> = {};
  const erros: string[] = [];
  const garantiaPresente = ESPACOS_GARANTIA.filter((nome) => limpo(nome));
  if (garantiaPresente.length === 1) {
    const faltando = ESPACOS_GARANTIA.find((nome) => !limpo(nome))!;
    erros.push(`texto faltando ou vazio: ${faltando} (garantia vem em par ou não vem)`);
  }
  for (const { nome, limite } of espacosTexto(estilo)) {
    if ((ESPACOS_GARANTIA as readonly string[]).includes(nome) && garantiaPresente.length === 0) continue;
    let valor = limpo(nome);
    if (!valor) { erros.push(`texto faltando ou vazio: ${nome}`); continue; }
    if (valor.length > limite) {
      const critico = nome === 'marca' || /-(titulo|pergunta|valor)$/.test(nome);
      if (critico) { erros.push(`texto acima do limite (${limite}): ${nome}`); continue; }
      const corte = valor.slice(0, limite - 1);
      const espaco = corte.lastIndexOf(' ');
      valor = `${(espaco > limite * 0.5 ? corte.slice(0, espaco) : corte).replace(/[\s,;:]+$/, '')}…`;
    }
    textos[nome] = valor;
  }
  if (erros.length) throw new Error(erros.join('; '));
  return textos;
}

// Schema da resposta: um objeto só com os espaços daquele estilo. O par da
// garantia fica fora do `required` — omitir é a resposta certa quando o
// briefing não traz garantia.
export function schemaTextosFormato(estilo: string) {
  const espacos = espacosTexto(estilo);
  return {
    type: 'object',
    required: espacos.map((e) => e.nome).filter((nome) => !(ESPACOS_GARANTIA as readonly string[]).includes(nome)),
    properties: Object.fromEntries(espacos.map((e) => [e.nome, { type: 'string', maxLength: e.limite }])),
  };
}

// Receita longa de análise de design (a Apple tem ~37 mil caracteres de
// cor, espaçamento e componente) não ajuda quem só escreve texto — a
// estrutura já nasce pronta no formato. Para a chamada de textos vai só a
// parte textual e de tom: a descrição, o Overview e os princípios de
// tipografia, do jeito que estão escritos na receita, sem inventar resumo.
// Receita curta (os Pro têm ~500 caracteres) vai inteira.
export function receitaTextual(receita: string): string {
  if (!receita || receita.length <= 4000) return receita;
  const secao = (titulo: string) => {
    const m = new RegExp(`^(#{2,3}) ${titulo}\\n[\\s\\S]*?(?=^#{2,3} |(?![\\s\\S]))`, 'm').exec(receita);
    return m ? m[0].trim() : '';
  };
  const descricao = /^description: (.+)$/m.exec(receita)?.[1]?.trim() || '';
  const partes = [descricao, secao('Overview'), secao('Principles')].filter(Boolean);
  return partes.length ? partes.join('\n\n') : receita;
}

// Instrução da chamada só de textos: receita daquele estilo (e só dele),
// briefing, lista de espaços com limite e as travas contra fato inventado.
export function instrucaoTextosFormato(estilo: string, receita: string, briefing: string): string {
  const lista = espacosTexto(estilo).map((e) => `- ${e.nome} (máx. ${e.limite} caracteres)`).join('\n');
  return [
    'Você escreve só os textos de uma página de vendas que já existe pronta.',
    'A estrutura, o visual e o efeito da página são fixos: sua única tarefa é preencher cada espaço de texto abaixo, em português brasileiro, a partir do briefing.',
    '',
    'Regras que não podem ser quebradas:',
    '- Não invente fato, preço, prazo, garantia, número, prova, depoimento nem avaliação. Preço e prova só entram se estiverem no briefing, do jeito que estão lá.',
    '- Garantia só existe se o briefing traz garantia: nesse caso preencha garantia-valor e garantia-texto com o que está lá. Sem garantia no briefing, omita os dois espaços do JSON — a seção sai da página em vez de inventar uma.',
    '- Se o briefing não traz um dado que outro espaço pede (ex.: prazo), escreva uma frase verdadeira e genérica sobre o trabalho, sem número nem promessa nova.',
    '- Cada texto respeita o limite de caracteres do espaço, mirando bem abaixo dele. Título é curto e direto; texto corrido é uma ou duas frases.',
    '- Sem HTML, sem emoji, sem caixa alta gritada, sem repetir a mesma frase em espaços diferentes.',
    '- A marca é o nome do negócio como está no briefing.',
    '- As perguntas frequentes são dúvidas reais de quem vai comprar; as respostas usam só o briefing.',
    '',
    receita ? `## Receita deste estilo (só ela vale para esta página)\n${receitaTextual(receita)}\n` : '',
    `## Briefing\n${briefing}`,
    '',
    '## Espaços de texto para preencher (responda um JSON com exatamente estas chaves)',
    lista,
  ].filter((linha) => linha !== '').join('\n');
}

// Guarda contra número inventado nos textos da LP: prazo (dias, horas,
// semanas, meses, anos, minutos — em algarismo, por extenso ou abreviado:
// 24h, 48hs, 30d, 15min) só fica se o mesmo número com a mesma unidade está
// no briefing, com a unidade normalizada dos dois lados ("24h" no briefing
// sustenta "24 horas" no texto, e o contrário também); preço, porcentagem
// (50% ou 50 por cento) e quantidade (1000, mil ou cem clientes) seguem a
// mesma regra de número + unidade. O que não veio do briefing vira
// [preencha: …], que a tela de entrega aponta para a pessoa trocar por um
// dado real antes de publicar.
const NUMEROS_POR_EXTENSO: Record<string, string> = {
  um: '1', uma: '1', dois: '2', duas: '2', 'três': '3', tres: '3', quatro: '4', cinco: '5',
  seis: '6', sete: '7', oito: '8', nove: '9', dez: '10', quinze: '15', vinte: '20',
  trinta: '30', quarenta: '40', cinquenta: '50', sessenta: '60', noventa: '90', cem: '100',
  mil: '1000',
};
const NUMERO_EXTENSO = Object.keys(NUMEROS_POR_EXTENSO).join('|');
const NUMERO = `\\d[\\d.]*(?:,\\d+)?|${NUMERO_EXTENSO}`;
// Unidade de prazo normalizada: abreviado e por extenso viram a mesma chave.
const UNIDADES_PRAZO: Record<string, string> = {
  dia: 'dia', dias: 'dia', d: 'dia',
  hora: 'hora', horas: 'hora', h: 'hora', hs: 'hora', hr: 'hora', hrs: 'hora',
  semana: 'semana', semanas: 'semana',
  mes: 'mes', 'mês': 'mes', meses: 'mes',
  ano: 'ano', anos: 'ano',
  minuto: 'minuto', minutos: 'minuto', min: 'minuto', mins: 'minuto',
};
const UNIDADE_PRAZO = (u: string) => UNIDADES_PRAZO[u.toLowerCase()] || u.toLowerCase();
const RE_PRAZO = new RegExp(
  `\\b(${NUMERO})\\s?(dias?|horas?|semanas?|mes|mês|meses|anos?|minutos?|mins?|hrs?|hs|h|d)\\b`,
  'gi',
);
export function semNumeroInventado(texto: string, briefing: string): string {
  const numeroDe = (n: string) => NUMEROS_POR_EXTENSO[n.toLowerCase()] || n.replace(/\./g, '').split(',')[0];
  // D maiúsculo sozinho é dimensão (efeito 3D), não prazo: dia abreviado é
  // o d minúsculo (30d). Sem isso, texto com 3D viraria [preencha: prazo].
  const ehPrazo = (unidade: string) => unidade !== 'D';
  const prazosBriefing = new Set<string>();
  for (const m of briefing.matchAll(RE_PRAZO)) {
    if (ehPrazo(m[2])) prazosBriefing.add(`${numeroDe(m[1])}|${UNIDADE_PRAZO(m[2])}`);
  }
  const semPrazoInventado = texto.replace(RE_PRAZO, (m, n: string, unidade: string) =>
    !ehPrazo(unidade) || prazosBriefing.has(`${numeroDe(n)}|${UNIDADE_PRAZO(unidade)}`) ? m : '[preencha: prazo real]');
  // Preço, porcentagem e quantidade também casam número + unidade: "30
  // clientes" não se apoia no "30 dias" do briefing. Porcentagem aceita
  // "50%" e "50 por cento" (algarismo ou extenso) como o mesmo fato, e
  // quantidade aceita algarismo ou extenso com o valor normalizado: mil,
  // 1 mil e 1000 clientes são a mesma chave.
  const UNIDADES_QUANTIDADE = 'clientes|alunos|pessoas|vendas|pedidos|seguidores|avalia[çc][õo]es|estrelas|pacientes|unidades|kg|reais';
  const reOutros = new RegExp(
    `R\\$\\s?(\\d[\\d.]*(?:,\\d+)?)` +
    `|\\b(${NUMERO})(?:\\s?%|\\s+por\\s+cento\\b)` +
    `|\\b(\\d[\\d.]*(?:,\\d+)?)\\s?(mil\\s+)?(${UNIDADES_QUANTIDADE})\\b` +
    `|\\b(${NUMERO_EXTENSO})\\s+(mil\\s+)?(${UNIDADES_QUANTIDADE})\\b`,
    'gi',
  );
  const chaveOutro = (m: RegExpMatchArray) => {
    if (m[1]) return `${numeroDe(m[1])}|r$`;
    if (m[2]) return `${numeroDe(m[2])}|%`;
    const valor = Number(numeroDe(m[3] || m[6])) * (m[4] || m[7] ? 1000 : 1);
    const unidade = (m[5] || m[8]).toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/s$/, '');
    return `${valor}|${unidade}`;
  };
  const outrosBriefing = new Set([...briefing.matchAll(reOutros)].map(chaveOutro));
  return semPrazoInventado.replace(reOutros, (m, ...grupos: unknown[]) => {
    const casamento = [m, ...grupos.slice(0, 8)] as unknown as RegExpMatchArray;
    return outrosBriefing.has(chaveOutro(casamento)) ? m : '[preencha: número real]';
  });
}

// Busca de foto do banco por espaço: cada espaço busca com o termo dele
// (nome do ambiente + título que a IA escreveu para ele), não quatro
// buscas idênticas com o título do herói.
export function termoBuscaFoto(negocio: string, nome: string, textos: Record<string, string>): string {
  const titulo = nome === 'hero' ? textos['hero-titulo'] : textos[`${nome}-titulo`] || textos['hero-titulo'];
  const ambiente = nome === 'hero' || nome === 'final' ? '' : nome;
  return `${negocio} ${ambiente} ${titulo || ''}`.replace(/\s+/g, ' ').trim().slice(0, 120);
}

// candidatas_total do log: candidatas únicas entre os espaços. Somar as
// listas contava a mesma foto uma vez por espaço e inflava o número.
export function contarCandidatasUnicas(listas: { id: number }[][]): number {
  return new Set(listas.flatMap((lista) => lista.map((c) => c.id))).size;
}

// Mídia do efeito incompleta degrada a página (o efeito nasce da foto, ou
// o herói fica estático) — quem gerou precisa saber, não só o log. Devolve
// o aviso para a tela de entrega, ou '' quando a mídia veio completa.
export function avisoMidiaParcial(
  estilo: string,
  midia: { xray?: Record<string, unknown>; parallax?: Record<string, unknown>; video?: string; midiaBancoErro?: string | null },
): string {
  if (estilo === 'xray' && !(midia.xray?.base && midia.xray?.revelacao)) {
    return 'Aviso: sem o par alinhado completo (imagem base e revelada), a lanterna do Raio-X nasce da sua foto — a versão escura dela embaixo e a cor cheia revelada pela lente. Para o efeito cheio, envie as duas imagens do mesmo objeto ou escolha um conjunto do banco e gere de novo.';
  }
  if (estilo === 'parallax' && !(midia.parallax?.fundo && midia.parallax?.meio && midia.parallax?.frente)) {
    return 'Aviso: sem as três camadas alinhadas (fundo, meio e frente), as camadas da paisagem nascem da sua foto. Para o efeito cheio, envie o conjunto com transparência ou escolha um conjunto do banco e gere de novo.';
  }
  if (estilo === 'follow-mouse' && !midia.video) {
    return 'Aviso: sem vídeo, o herói ficou na foto estática, sem o efeito do mouse. Envie um vídeo curto MP4 ou WebM e gere de novo para o cursor controlar o tempo dele.';
  }
  if (midia.midiaBancoErro) {
    return 'Aviso: a mídia do banco não pôde ser baixada nesta geração, então o efeito nasceu da foto da página.';
  }
  return '';
}

export type MontagemFormato = {
  textos: Record<string, string>;
  whatsapp: string;
  instagram: string;
  instagramArroba: string;
  corUsuario: string;
  corUsuarioClara: string;
  fotos: Record<string, string>;
  video?: string;
  poster?: string;
  titulo: string;
  descricao: string;
};

// Monta o HTML final: formato aprovado + textos da IA + configuração do
// usuário (cores, WhatsApp com mensagem pronta, Instagram) + fotos.
// Link sem destino não fica na página: botão de WhatsApp/Instagram só
// existe se o usuário configurou o contato.
export function montarFormatoLP(estilo: string, m: MontagemFormato): string {
  let html = FORMATOS_LP[estilo];
  if (!html) throw new Error('Escolha um estilo de página válido.');
  // O comentário de cabeçalho do arquivo aprovado descreve o exemplo de
  // teste; não vai para a página do usuário.
  html = html.replace(/<!--[\s\S]*?-->/g, '');
  html = html.replace(/<style>[\s\S]*?<\/style>/g, (estiloCss) => estiloCss.replace(/\/\*[\s\S]*?\*\//g, ''));
  // Restos do exemplo aprovado que não são espaço [data-texto]: o rodapé
  // que marca a página como teste sai inteiro, e o botão fixo que promete
  // "Orçamento em 2 horas" vira texto do formato sem prazo inventado.
  // Isto roda antes de entrar o texto da IA: prazo que está no briefing e
  // a IA escreve num espaço continua valendo.
  html = html.replace(/<p>Exemplo de teste:[^<]*<\/p>/g, '');
  html = html.replaceAll('Orçamento em 2 horas', 'Pedir orçamento');
  // Sem garantia nos textos (briefing sem garantia), a seção sai inteira
  // em vez de entregar o "5 anos" do exemplo.
  if (!m.textos['garantia-valor']) {
    html = html.replace(/<section class="garantia"[^>]*>[\s\S]*?<\/section>/i, '');
  }
  // Substituição sempre por função: texto com $& ou $' (marca "Loja $&")
  // entra literal, sem o replace interpretar o $ como referência ao trecho
  // casado e quebrar título, descrição, alt ou link.
  html = html.replace(/<title>[\s\S]*?<\/title>/, () => `<title>${esc(m.titulo)}</title>`);
  html = html.replace(/(<meta name="description" content=")[^"]*(")/, (_todo, abre, fecha) => `${abre}${esc(m.descricao)}${fecha}`);
  if (/^#[0-9a-f]{6}$/i.test(m.corUsuario)) html = html.replace(/--cor-usuario:#[0-9a-f]{6}/i, () => `--cor-usuario:${m.corUsuario.toLowerCase()}`);
  if (/^#[0-9a-f]{6}$/i.test(m.corUsuarioClara)) html = html.replace(/--cor-usuario-clara:#[0-9a-f]{6}/i, () => `--cor-usuario-clara:${m.corUsuarioClara.toLowerCase()}`);

  // Textos da IA (todas as ocorrências do nome; `marca` aparece 2×). O
  // conteúdo pode ter tag interna — `garantia-valor` nasce `5 <em>anos</em>`
  // no formato aprovado — então o casamento aceita marcação até o fecha da
  // própria tag, em vez de exigir texto puro e deixar o exemplo na página.
  html = html.replace(/(<([a-z0-9]+)\b[^>]*\bdata-texto="([^"]+)"[^>]*>)[\s\S]*?(<\/\2>)/gi,
    (todo, abre, _tag, nome, fecha) => (m.textos[nome] ? `${abre}${esc(m.textos[nome])}${fecha}` : todo));
  // Arroba do Instagram: configuração do servidor, não texto da IA.
  html = html.replace(/(<([a-z0-9]+)\b[^>]*\bdata-texto="instagram-arroba"[^>]*>)[\s\S]*?(<\/\2>)/gi,
    (_todo, abre, _tag, fecha) => (m.instagramArroba ? `${abre}${esc(m.instagramArroba)}${fecha}` : ''));

  // Links de configuração: preenche o destino ou tira o botão sem destino.
  html = html.replace(/<a\b[^>]*\bdata-config="(whatsapp|instagram)"[^>]*>[\s\S]*?<\/a>/gi, (ancora, qual) => {
    const destino = qual === 'whatsapp' ? m.whatsapp : m.instagram;
    if (!destino) return '';
    let saida = ancora.replace(/href="[^"]*"/, () => `href="${esc(destino)}"`);
    if (qual === 'instagram' && m.instagramArroba) {
      saida = saida.replace(/aria-label="Instagram"/, () => `aria-label="Instagram ${esc(m.instagramArroba)}"`);
    }
    return saida;
  });
  // Sem nenhum contato, a barra fixa mobile sai inteira (não fica uma
  // faixa vazia grudada no rodapé da tela) e o rodapé não fica com o
  // separador "·" solto entre links que não existem.
  if (!m.whatsapp && !m.instagram) {
    html = html.replace(/<div class="barra-fixa">[\s\S]*?<\/div>/i, '');
  }
  html = html
    .replace(/<br>\s*·\s*(?=<a\b)/g, '<br>')
    .replace(/\s·\s*(<\/p>)/g, '$1')
    .replace(/<br>\s*(<\/p>)/g, '$1');

  // Fotos: figure[data-foto] guarda o <img>; nos efeitos o próprio <img>
  // carrega o data-foto. Sem foto para o espaço, o espaço sai inteiro em
  // vez de mostrar imagem quebrada ou do exemplo. O alt nasce do título
  // real do espaço — o alt do exemplo não fica na página entregue.
  const altDe = (nome: string) => esc(m.textos[`${nome}-titulo`] || m.textos['hero-titulo'] || m.titulo);
  html = html.replace(/<figure\b[^>]*\bdata-foto="([^"]+)"[^>]*>[\s\S]*?<\/figure>/gi, (figura, nome) => {
    const src = m.fotos[nome];
    if (!src) return '';
    return figura
      .replace(/(<img\b[^>]*\bsrc=")[^"]*(")/i, (_todo, abre, fecha) => `${abre}${esc(src)}${fecha}`)
      .replace(/(<img\b[^>]*\balt=")[^"]*(")/i, (_todo, abre, fecha) => `${abre}${altDe(nome)}${fecha}`);
  });
  html = html.replace(/<img\b[^>]*\bdata-foto="([^"]+)"[^>]*>/gi, (img, nome) => {
    const src = m.fotos[nome];
    if (!src) return '';
    let saida = img.replace(/\ssrc="[^"]*"/i, () => ` src="${esc(src)}"`);
    if (!/aria-hidden="true"/i.test(saida)) {
      saida = saida.replace(/\balt="[^"]*"/i, () => `alt="${altDe(nome)}"`);
    }
    return saida;
  });

  // Follow the Mouse: vídeo do usuário com poster. Sem vídeo, o herói
  // degrada para a foto estática cobrindo o palco inteiro (object-fit
  // cover, como o vídeo) — e a dica de mouse e a barra de progresso do
  // vídeo saem junto, para a página não prometer um efeito que não tem.
  if (estilo === 'follow-mouse') {
    if (m.video) {
      html = html.replace(/<video\b[^>]*\bdata-video="hero-video"[^>]*>/i, (video) => video
        .replace(/\ssrc="[^"]*"/i, () => ` src="${esc(m.video!)}"`)
        .replace(/\sposter="[^"]*"/i, () => (m.poster ? ` poster="${esc(m.poster)}"` : ''))
        .replace(/\saria-label="[^"]*"/i, () => ` aria-label="${altDe('hero')}"`));
    } else {
      const fotoHeroi = m.poster || m.fotos.hero || '';
      html = html.replace(/<video\b[^>]*\bdata-video="hero-video"[^>]*>(?:[\s\S]*?<\/video>)?/i,
        () => (fotoHeroi
          ? `<img class="hero-foto-estatica" style="display:block;width:100%;height:100%;object-fit:cover" src="${esc(fotoHeroi)}" alt="${altDe('hero')}">`
          : ''));
      html = html
        .replace(/<p class="efeito-dica"[^>]*>[\s\S]*?<\/p>/i, '')
        .replace(/<div class="video-progresso"[^>]*>[\s\S]*?<\/div>/i, '');
    }
  }

  // Trava final: nada do exemplo de teste pode sobrar na página entregue.
  for (const resto of ['fotos-teste/', 'midia-teste/', 'exemplo.teste', '5511999999999', 'Exemplo de teste:']) {
    const pos = html.indexOf(resto);
    if (pos >= 0) throw new Error(`formato montado com resto do exemplo: ${resto} em …${html.slice(Math.max(0, pos - 60), pos + 60)}…`);
  }
  return html;
}
