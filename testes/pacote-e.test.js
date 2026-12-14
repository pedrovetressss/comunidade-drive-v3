// Regressões do Pacote E da revisão de 2026-12-14 (limpeza confirmada:
// itens 37, 40, 42 parcial, 43 parcial, 44 com acervo, 45 e 39 só sair da
// publicação). Rodar: bun test testes/pacote-e.test.js
import { describe, expect, test } from 'bun:test';
import { existsSync, readFileSync, readdirSync } from 'node:fs';

const raiz = new URL('../', import.meta.url);
const ler = (p) => readFileSync(new URL(p, raiz), 'utf8');
const existe = (p) => existsSync(new URL(p, raiz));
const jsDaTela = () => readdirSync(new URL('assets/js/telas/', raiz))
  .filter((n) => n.endsWith('.js'))
  .map((n) => ler(`assets/js/telas/${n}`)).join('\n');

describe('item 37: campo morto fora dos dados de projetos', () => {
  test('estrelas_total não existe mais e os projetos continuam lá', () => {
    const projetos = JSON.parse(ler('data/projetos.json'));
    expect('estrelas_total' in projetos).toBe(false);
    expect(projetos.itens.length).toBeGreaterThan(0);
  });
});

describe('item 40: funções mortas fora do servidor', () => {
  test('sanear, contatoDoBriefing, linkDoContato e baseChars saíram', () => {
    const servidor = ['briefing.ts', 'midia.ts', 'lp.ts']
      .map((n) => ler(`supabase/functions/drive-on/${n}`)).join('\n');
    expect(servidor).not.toMatch(/\bsanear\b/);
    expect(servidor).not.toMatch(/\bcontatoDoBriefing\b/);
    expect(servidor).not.toMatch(/\blinkDoContato\b/);
    expect(servidor).not.toMatch(/\bbaseChars\b/);
    expect(servidor).not.toMatch(/\bbase_chars\b/);
  });
});

describe('item 42 parcial: só o confirmado morto sai das telas', () => {
  test('indice() vazio, trio, provaDe e atualizarSaldo saíram', () => {
    const telas = jsDaTela();
    expect(telas).not.toContain('F.indice()');
    expect(telas).not.toMatch(/export function indice\(\)/);
    expect(telas).not.toMatch(/\btrio\b/);
    expect(ler('assets/js/dados.js')).not.toMatch(/\bprovaDe\b/);
    expect(ler('assets/js/app.js')).not.toMatch(/\batualizarSaldo\b/);
  });
  test('guias() e montarIndice() continuam (endereço antigo e índice real)', () => {
    expect(ler('assets/js/telas/conteudos.js')).toContain('export async function guias()');
    expect(ler('assets/js/telas/forbia.js')).toContain('export function montarIndice');
    expect(jsDaTela()).toContain('F.montarIndice(el, sinal)');
  });
});

describe('item 43 parcial: estilo morto fora, estilo vivo fica', () => {
  const mortos = ['.fb-dica', '.hoje-motion', '.hm-tela', '.fb-bonus', '.sinal-pq', '.nivel-chip'];
  const vivos = ['.faixa-zero', '.carimbo', '.ic-robo', '.pub-'];
  test('mortos fora do CSS fonte e do minificado', () => {
    for (const arquivo of ['assets/css/v3.css', 'assets/css/v3.min.css',
      'assets/css/telas/inicio.css', 'assets/css/telas/inicio.min.css']) {
      const css = ler(arquivo);
      for (const classe of mortos) expect(css).not.toContain(classe);
    }
  });
  test('vivos continuam no CSS fonte e no minificado', () => {
    for (const arquivo of ['assets/css/v3.css', 'assets/css/v3.min.css']) {
      const css = ler(arquivo);
      for (const classe of vivos) expect(css).toContain(classe);
    }
  });
  test('CSS fonte e minificado seguem com chaves fechadas', () => {
    for (const arquivo of ['assets/css/v3.css', 'assets/css/v3.min.css',
      'assets/css/telas/inicio.css', 'assets/css/telas/inicio.min.css']) {
      const css = ler(arquivo);
      expect((css.match(/\{/g) || []).length).toBe((css.match(/\}/g) || []).length);
    }
  });
  test('nivelChipHTML segue sem nenhuma chamada (só a definição existe)', () => {
    const usos = (jsDaTela().match(/nivelChipHTML/g) || []).length;
    expect(usos).toBe(1);
  });
});

describe('item 44: mídia órfã confirmada fora do repo (acervo fora dele)', () => {
  const orfas = [
    'automatizar-qualquer-processo-arte', 'chefe-de-gabinete-ia-arte',
    'clonar-ferramenta-com-ia-arte', 'designer-de-ia-orientado-por-dados-arte',
    'diagnostico-empresa-7-blocos-arte', 'entender-codigo-herdado-arte',
    'hooks-claude-code-arte', 'jarvis-gratis-stack-arte',
    'segundo-cerebro-claude-obsidian-arte', 'seo-geo-equipe-de-agentes-arte',
    'time-de-agentes-programacao-arte', 'trafego-pago-grupo-de-ofertas-arte',
  ].flatMap((n) => [`assets/midia/capas/guias/${n}.webp`, `assets/midia/capas/guias/${n}-640.webp`])
    .concat([
      'assets/midia/capas/jornadas/comece-aqui.webp',
      'assets/midia/capas/jornadas/comece-aqui-640.webp',
      'assets/midia/capas/telas/lp-projetos.webp',
      'assets/midia/capas/telas/lp-projetos-640.webp',
      'assets/midia/capas/telas/inicio-jarvis.webp',
      'assets/midia/capas/telas/inicio-jarvis-640.webp',
      'assets/midia/capas/telas/inicio-jarvis-robo.svg',
    ]);
  test('as 31 órfãs saíram e nenhuma tela/dado aponta para elas', () => {
    expect(orfas.length).toBe(31);
    for (const caminho of orfas) expect(existe(caminho)).toBe(false);
  });
  test('capas vivas vizinhas continuam no repo', () => {
    for (const caminho of [
      'assets/midia/capas/guias/grok-bot-arte.webp',
      'assets/midia/capas/guias/time-social-media-agentes-arte.webp',
      'assets/midia/capas/jornadas/jarvis.webp',
      'assets/midia/capas/telas/inicio.webp',
      'assets/midia/capas/telas/biblioteca.webp',
      'assets/midia/capas/telas/projetos-prontos.webp',
    ]) expect(existe(caminho)).toBe(true);
  });
});

describe('item 45: imagem duplicada vira um arquivo só', () => {
  test('os dois projetos apontam para o mesmo arquivo e a cópia saiu', () => {
    const projetos = JSON.parse(ler('data/projetos.json'));
    const imagens = projetos.itens.flatMap((p) => p.midia || []);
    const tvs = imagens.filter((m) => /tv/.test(m.src));
    expect(tvs.length).toBe(2);
    expect(new Set(tvs.map((m) => m.src)).size).toBe(1);
    expect(new Set(tvs.map((m) => m.src_640)).size).toBe(1);
    expect(existe(tvs[0].src)).toBe(true);
    expect(existe(tvs[0].src_640)).toBe(true);
    expect(existe('assets/midia/projetos/pulse/tv.webp')).toBe(false);
    expect(existe('assets/midia/projetos/pulse/tv-640.webp')).toBe(false);
  });
});

describe('item 39: acervo continua no repo, fora da publicação', () => {
  test('receitas e arquivos não lidos continuam guardados no repo', () => {
    for (const nome of ['modulos-lp.ts', 'icones.json', 'lp-molde.css',
      'lp-gerador.md', 'lp-livre.md', 'lp-resend.md', 'lp-playstation.md',
      'lp-follow-mouse.css', 'lp-follow-mouse.js', 'lp-xray.css', 'lp-xray.js',
      'lp-parallax.css', 'lp-parallax.js']) {
      expect(existe(`supabase/functions/drive-on/${nome}`)).toBe(true);
    }
  });
  test('o que o servidor lê de verdade é exatamente o conjunto conhecido', () => {
    // Imports transitivos a partir de index.ts + arquivos lidos com texto().
    const pasta = 'supabase/functions/drive-on/';
    const vistos = new Set();
    const fila = ['index.ts'];
    const lidos = new Set();
    while (fila.length) {
      const atual = fila.pop();
      if (vistos.has(atual)) continue;
      vistos.add(atual);
      const fonte = ler(pasta + atual);
      for (const m of fonte.matchAll(/from\s+['"]\.\/([^'"]+)['"]/g)) fila.push(m[1]);
      for (const m of fonte.matchAll(/\btexto\(['"]([^'"]+)['"]\)/g)) lidos.add(m[1]);
      for (const m of fonte.matchAll(/:\s*['"](lp-[a-z-]+\.md)['"]/g)) lidos.add(m[1]);
    }
    expect([...vistos].sort()).toEqual([
      'base.ts', 'briefing.ts', 'carrossel.ts', 'chat.ts', 'clone.ts',
      'formatos-lp.ts', 'index.ts', 'logs.ts', 'lp-formato.ts', 'lp-media.ts',
      'lp-stock.ts', 'lp.ts', 'midia.ts', 'modelos.ts', 'motion.ts', 'posts.ts',
    ]);
    expect([...lidos].sort()).toEqual([
      'carrossel.md', 'lp-apple.md', 'lp-clone.md', 'lp-follow-mouse.md',
      'lp-parallax.md', 'lp-xray.md', 'motion.md', 'persona.md', 'posts-anuncios.md',
    ]);
  });
});

describe('limites do pacote', () => {
  test('Casos reais intocado', () => {
    const casos = JSON.parse(ler('data/casos.json'));
    expect(casos.casos ?? casos.itens ?? []).toEqual([]);
  });
  test('versão ?v= única e igual à constante VERSAO no app e na landing', () => {
    // Deriva da constante em vez de número fixo: a cada publicação nova o
    // teste continua valendo, e constante divergente dos ?v= reprova.
    const versaoApp = ler('assets/js/app.js').match(/const VERSAO = '(\d{12})'/)[1];
    const arquivos = ['app/index.html', 'index.html', 'assets/js/app.js', 'assets/js/landing.js'];
    const versoes = new Set(arquivos.flatMap((a) => [...ler(a).matchAll(/\?v=(\d{12})\b/g)].map((m) => m[1])));
    expect([...versoes]).toEqual([versaoApp]);
  });
});
