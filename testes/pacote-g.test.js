// Pacote G da revisão de 2026-12-14 (itens 12, 29, 61, 64 e 71 na frente):
// versão única também nas páginas públicas, landing leve, busca sem ruído,
// testes a cada PR e pontuais seguros. Rodar: bun test testes/pacote-g.test.js
import { describe, expect, test } from 'bun:test';
import { existsSync, readFileSync, readdirSync, statSync } from 'node:fs';
import { join } from 'node:path';
import { combinaBusca, textoBiblioteca, textoDeBusca } from '../assets/js/busca.js';

const raiz = new URL('..', import.meta.url).pathname;
const ler = (p) => readFileSync(join(raiz, p), 'utf8');
const json = (p) => JSON.parse(ler(p));
const htmlsPublicas = () => {
  const saida = [];
  const andar = (dir) => {
    for (const nome of readdirSync(join(raiz, dir), { withFileTypes: true })) {
      const caminho = `${dir}/${nome.name}`;
      if (nome.isDirectory()) andar(caminho);
      else if (nome.name.endsWith('.html')) saida.push(caminho);
    }
  };
  andar('jornada');
  return saida;
};

describe('item 12: versão única na landing, no app e nas páginas públicas', () => {
  test('nenhum HTML/JS fica numa versão ?v= antiga (cache de um não apaga o do outro)', () => {
    const arquivos = ['index.html', 'app/index.html', 'termos.html', 'privacidade.html', ...htmlsPublicas()];
    const js = [];
    const andarJs = (dir) => {
      for (const nome of readdirSync(join(raiz, dir), { withFileTypes: true })) {
        const caminho = `${dir}/${nome.name}`;
        if (nome.isDirectory()) andarJs(caminho);
        else if (nome.name.endsWith('.js')) js.push(caminho);
      }
    };
    andarJs('assets/js');
    const versoes = new Set();
    for (const arquivo of [...arquivos, ...js]) {
      for (const v of ler(arquivo).matchAll(/\?v=(\d{12})\b/g)) versoes.add(v[1]);
    }
    const constante = ler('assets/js/app.js').match(/const VERSAO = '(\d{12})'/)[1];
    versoes.add(constante);
    expect([...versoes]).toHaveLength(1);
  });

  test('versao.py troca também termos, privacidade e jornada/** (não só landing/app)', () => {
    const fonte = ler('scripts/versao.py');
    expect(fonte).toContain('termos.html');
    expect(fonte).toContain('privacidade.html');
    expect(fonte).toContain('jornada');
  });
});

describe('item 29: landing leve, sem baixar os JSON grandes para resumos', () => {
  test('resumo-landing.json é leve e traz o total de estrelas já somado, igual ao da Biblioteca', () => {
    const caminho = join(raiz, 'data/resumo-landing.json');
    expect(existsSync(caminho)).toBe(true);
    expect(statSync(caminho).size).toBeLessThan(30 * 1024);
    const resumo = json('data/resumo-landing.json');
    const biblioteca = json('data/biblioteca.json');
    const total = biblioteca.itens.reduce((t, x) => t + (x.estrelas || 0), 0);
    expect(resumo.estrelas_total).toBe(total);
    // O selo mostra o mesmo número de antes: milhões inteiros do total.
    expect(Math.floor(resumo.estrelas_total / 1e6)).toBe(Math.floor(total / 1e6));
  });

  test('resumo confere com as fontes: jornadas, projetos, negócios, níveis, casos e planos', () => {
    const resumo = json('data/resumo-landing.json');
    const { jornadas } = json('data/jornadas.json');
    const fora = ['jarvis', 'pagina-de-vendas', 'carrosseis', 'video-e-motion', 'grupo-de-ofertas'];
    const esperadas = jornadas.filter((x) => !x.curso && !fora.includes(x.id));
    expect(resumo.jornadas.map((x) => x.id)).toEqual(esperadas.map((x) => x.id));
    for (const [i, x] of esperadas.entries()) {
      expect(resumo.jornadas[i].titulo).toBe(x.titulo);
      expect(resumo.jornadas[i].subtitulo).toBe(x.subtitulo);
      expect(resumo.jornadas[i].capa).toBe(x.capa);
      expect(resumo.jornadas[i].missoes).toBe(x.ilhas.flatMap((ilha) => ilha.missoes).length);
    }
    const curso = jornadas.find((x) => x.curso);
    expect(resumo.curso.titulo).toBe(curso.titulo);
    expect(resumo.curso.subtitulo).toBe(curso.subtitulo);
    expect(resumo.curso.linha).toBe(curso.linha);
    expect(resumo.curso.capa).toBe(curso.capa);
    expect(resumo.curso.ilhas).toEqual(curso.ilhas.map((i) => ({ titulo: i.titulo, pro: Boolean(i.pro) })));
    expect(resumo.geradores.carrosseis.titulo).toBe(jornadas.find((x) => x.id === 'carrosseis').titulo);
    expect(resumo.geradores.video.capa).toBe(jornadas.find((x) => x.id === 'video-e-motion').capa);

    const projetos = json('data/projetos.json');
    const comVideo = projetos.itens.filter((x) => x.midia.some((m) => m.tipo === 'video'));
    const lista = [...comVideo, ...projetos.itens.filter((x) => !comVideo.includes(x) && x.midia.length)].slice(0, 6);
    expect(resumo.projetos.map((x) => x.slug)).toEqual(lista.map((x) => x.slug));
    for (const [i, x] of lista.entries()) {
      expect(resumo.projetos[i].titulo).toBe(x.titulo);
      expect(resumo.projetos[i].linha).toBe(x.linha);
    }

    const negocios = json('data/negocios.json');
    const modelos = [...negocios.modelos].sort((a, b) => a.ordem - b.ordem).slice(0, 4);
    expect(resumo.negocios.map((x) => x.id)).toEqual(modelos.map((x) => x.id));

    expect(resumo.niveis).toEqual(json('data/niveis.json').niveis.map((x) => ({
      n: x.n, nome: x.nome, frase: x.frase, capa: x.capa,
    })));
    expect(resumo.casos).toEqual(json('data/casos.json').casos.map((c) => ({
      titulo: c.titulo || '', resultado: c.resultado || '',
    })));
    expect(resumo.planos).toEqual(json('data/planos.json'));
  });

  test('landing lê só o resumo; os JSON grandes ficam para o app', () => {
    const landing = ler('assets/js/landing.js');
    expect(landing).toContain('resumoLanding');
    for (const grande of ['D.biblioteca()', 'D.jornadas()', 'D.projetos()', 'D.negocios()', 'D.niveis()', 'D.casos()', 'D.planos()']) {
      expect(landing).not.toContain(grande);
    }
    expect(ler('assets/js/dados.js')).toContain("json('resumo-landing')");
    // O gerador e a conferência mantêm o resumo igual às fontes.
    expect(existsSync(join(raiz, 'scripts/build_resumo_landing.py'))).toBe(true);
    expect(ler('scripts/conferir_publicacao.py')).toContain('resumo');
  });
});

describe('item 64: busca sem ruído de pedaço de palavra', () => {
  test('"ia" não acha "mídia" e "c#" não acha qualquer palavra com c', () => {
    expect(combinaBusca(textoDeBusca(['mídia social']), 'ia')).toBe(false);
    expect(combinaBusca(textoDeBusca(['IA generativa']), 'ia')).toBe(true);
    expect(combinaBusca(textoDeBusca(['claude code']), 'c#')).toBe(false);
    expect(combinaBusca(textoDeBusca(['C# para jogos']), 'c#')).toBe(true);
    expect(combinaBusca(textoDeBusca(['mídia']), 'dia')).toBe(false);
  });

  test('prefixo, acento, plural e nome real continuam achando', () => {
    expect(combinaBusca(textoDeBusca(['automação de atendimento']), 'autom')).toBe(true);
    expect(combinaBusca(textoDeBusca(['automação']), 'automacao')).toBe(true);
    expect(combinaBusca(textoDeBusca(['agentes de IA']), 'agente')).toBe(true);
    expect(combinaBusca(textoDeBusca(['carrosséis virais']), 'carrossel')).toBe(true);
    const biblioteca = json('data/biblioteca.json');
    const buscar = (termo) => biblioteca.itens.filter((x) => combinaBusca(textoBiblioteca(x), termo));
    expect(buscar('opencode').map((x) => x.slug)).toContain('anomalyco-opencode');
    expect(buscar('browser-use').map((x) => x.slug)).toContain('browser-use-browser-use');
    expect(buscar('nousresearch').map((x) => x.slug)).toContain('nousresearch-hermes-agent');
    expect(buscar('whatsapp').length).toBeGreaterThan(0);
    expect(buscar('claude code').length).toBeGreaterThan(0);
    // "ia" como palavra inteira: bem menos que o ruído antigo (pedaço de mídia etc.).
    const comIa = buscar('ia');
    expect(comIa.length).toBeGreaterThan(0);
    expect(comIa.length).toBeLessThan(biblioteca.itens.length);
    for (const x of comIa) {
      expect(textoBiblioteca(x).split(' ')).toContain('ia');
    }
  });
});

describe('item 61: forma documentada de rodar tudo, a cada PR', () => {
  test('scripts/testar.sh roda frente, função, publicação e pacote F', () => {
    const caminho = join(raiz, 'scripts/testar.sh');
    expect(existsSync(caminho)).toBe(true);
    const fonte = readFileSync(caminho, 'utf8');
    expect(fonte).toContain('bun test testes/');
    expect(fonte).toContain('bun test --isolate');
    expect(fonte).toContain('conferir_publicacao.py');
    expect(fonte).toContain('teste_pacote_f.mjs');
  });

  test('CI a cada PR está documentado com o mesmo script, sem conta nova', () => {
    // O arquivo .github/workflows/testes.yml não entrou neste PR: o login
    // atual do GitHub não tem o escopo `workflow` para criar workflow por
    // push (o GitHub recusou). O passo que falta está nomeado no README e
    // no corpo do PR; o comando que o CI roda é este mesmo testar.sh.
    const readme = ler('README.md');
    expect(readme).toContain('.github/workflows/testes.yml');
    expect(readme).toContain('pull_request');
    expect(readme).toContain('bash scripts/testar.sh');
  });

  test('README documenta o comando único e os comandos que existem', () => {
    const readme = ler('README.md');
    expect(readme).toContain('scripts/testar.sh');
    expect(readme).toContain('build_resumo_landing.py');
    for (const comando of readme.matchAll(/scripts\/([\w.-]+)/g)) {
      expect(existsSync(join(raiz, 'scripts', comando[1]))).toBe(true);
    }
  });
});

describe('item 71: pontuais seguros, sem mudar design nem texto', () => {
  test('imagens nascem com dimensões (layout não pula)', () => {
    const ui = ler('assets/js/ui.js');
    expect(ui).toContain('width="1600" height="900"');
    expect(ui).toContain('width="640" height="640"');
    expect(ler('index.html')).toContain('width="2752" height="1536"');
  });

  test('esfera reduz pontos em tela pequena, mantendo o teto no desktop', () => {
    const esfera = ler('assets/js/esfera.js');
    expect(esfera).not.toContain('const N = 2400;');
    expect(esfera).toContain('Math.min(2400');
  });

  test('medalhas calculam em paralelo, na mesma ordem', () => {
    const conquistas = ler('assets/js/telas/conquistas.js');
    expect(conquistas).toContain('Promise.all');
    expect(conquistas).not.toContain('const p = await progressoBadge(b);');
  });

  test('topo monta só na caixa visível (celular ou desktop), não nas duas', () => {
    const topo = ler('assets/js/topo.js');
    expect(topo).toContain("matchMedia('(max-width: 900px)')");
    expect(topo).not.toContain('caixas.forEach((c) => {\n    const aberto');
  });

  test('termos e privacidade usam a fonte local que já existe, sem Google Fonts', () => {
    for (const pagina of ['termos.html', 'privacidade.html']) {
      const fonte = ler(pagina);
      expect(fonte).not.toContain('fonts.googleapis.com');
      expect(fonte).not.toContain('fonts.gstatic.com');
      expect(fonte).toContain('tokens.min.css');
    }
  });

  test('sitemap atual (lastmod de 2026-12-14 em diante)', () => {
    const datas = [...ler('sitemap.xml').matchAll(/<lastmod>([\d-]+)<\/lastmod>/g)].map((m) => m[1]);
    expect(datas.length).toBeGreaterThan(100);
    for (const data of datas) expect(data >= '2026-12-14').toBe(true);
  });
});
