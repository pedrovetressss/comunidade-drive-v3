// Teste do Pacote F no navegador (itens 55, 56 e 60): endereços vindos de
// dados validados, modal com trava e retorno de foco, service worker que
// atualiza e só abre endereço próprio no clique.
// Rode: node scripts/teste_pacote_f.mjs
import assert from 'node:assert';
import { execFileSync, spawnSync } from 'node:child_process';
import { copyFileSync, mkdirSync, mkdtempSync, readdirSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';

// ---- Item 55: endereço seguro ----
const { enderecoSeguro } = await import('../assets/js/endereco.js');
assert.equal(enderecoSeguro('#/jornada/claude-do-zero'), '#/jornada/claude-do-zero');
assert.equal(enderecoSeguro('https://pay.cakto.com.br/abc'), 'https://pay.cakto.com.br/abc');
assert.equal(enderecoSeguro('https://wa.me/5561993384308'), 'https://wa.me/5561993384308');
assert.equal(enderecoSeguro('javascript:alert(1)'), '#');
assert.equal(enderecoSeguro('JaVaScRiPt:alert(1)'), '#');
assert.equal(enderecoSeguro('data:text/html,<script>alert(1)</script>'), '#');
assert.equal(enderecoSeguro('//mau.exemplo/x'), '#');
assert.equal(enderecoSeguro('http://exemplo.com/x'), '#', 'externo só https');
assert.equal(enderecoSeguro(''), '#');
assert.equal(enderecoSeguro(null), '#');
assert.equal(enderecoSeguro('  https://exemplo.com  '), 'https://exemplo.com');
assert.equal(enderecoSeguro('#/salvos', { interno: true }), '#/salvos');
assert.equal(enderecoSeguro('https://exemplo.com', { interno: true }), '#', 'salvo só abre dentro do app');

// As telas do item 55 usam a validação (não entra endereço cru de dado).
for (const [arquivo, trecho] of [
  ['assets/js/telas/conteudos.js', 'enderecoSeguro(p.negocio.link)'],
  ['assets/js/telas/conteudos.js', 'enderecoSeguro(dt.repositorio)'],
  ['assets/js/telas/conteudos.js', 'enderecoSeguro(p.acao.url)'],
  ['assets/js/telas/forbia.js', 'enderecoSeguro(href)'],
  ['assets/js/telas/forbia.js', 'enderecoSeguro(a.url)'],
  ['assets/js/telas/jornada.js', 'enderecoSeguro(i.href'],
  ['assets/js/telas/salvos.js', 'enderecoSeguro(s.href'],
  ['assets/js/telas/planos.js', 'enderecoSeguro(o.checkout)'],
  ['assets/js/telas/planos.js', 'enderecoSeguro(p.suporte.whatsapp)'],
]) {
  assert.ok(readFileSync(new URL(`../${arquivo}`, import.meta.url), 'utf8').includes(trecho), `${arquivo} sem ${trecho}`);
}

// Nenhum endereço de dado pode virar '#': varre todos os data/*.json nos
// campos que viram link na tela (revisão do PR #61: graphify.com sem https
// e langflow em http caíam no '#').
{
  const campos = new Set(['url', 'href', 'link', 'homepage', 'repositorio', 'checkout', 'whatsapp']);
  const ruins = [];
  const andar = (valor, caminho, arquivo) => {
    if (Array.isArray(valor)) { valor.forEach((v, i) => andar(v, `${caminho}[${i}]`, arquivo)); return; }
    if (valor && typeof valor === 'object') {
      for (const [k, v] of Object.entries(valor)) {
        if (campos.has(k) && typeof v === 'string' && v.trim() && enderecoSeguro(v) === '#') {
          ruins.push(`${arquivo} ${caminho}.${k} = ${v}`);
        }
        andar(v, `${caminho}.${k}`, arquivo);
      }
    }
  };
  for (const nome of readdirSync(new URL('../data/', import.meta.url)).filter((n) => n.endsWith('.json'))) {
    andar(JSON.parse(readFileSync(new URL(`../data/${nome}`, import.meta.url), 'utf8')), '', nome);
  }
  assert.deepEqual(ruins, [], `endereços de dado virando '#':\n${ruins.join('\n')}`);
}

// ---- Item 56: modal com trava e retorno de foco (DOM mínimo simulado) ----
class El {
  constructor(tag) {
    this.tagName = tag.toUpperCase(); this.children = []; this.className = '';
    this.dataset = {}; this.attrs = {}; this.listeners = {}; this.isConnected = false;
    this.parent = null; this._innerHTML = '';
  }
  set innerHTML(v) { this._innerHTML = v; }
  get innerHTML() { return this._innerHTML; }
  setAttribute(k, v) { this.attrs[k] = v; }
  append(...filhos) { for (const f of filhos) { f.parent = this; f.isConnected = true; this.children.push(f); } }
  remove() { this.isConnected = false; if (this.parent) this.parent.children = this.parent.children.filter((c) => c !== this); }
  addEventListener(tipo, fn) { (this.listeners[tipo] ||= []).push(fn); }
  removeEventListener(tipo, fn) { this.listeners[tipo] = (this.listeners[tipo] || []).filter((f) => f !== fn); }
  querySelectorAll(sel) { return this._botoes || []; }
  querySelector(sel) { return (this._botoes || [])[0] || null; }
  closest() { return null; }
  focus() { documento.activeElement = this; }
}
const documento = new El('#document');
documento.body = new El('body');
documento.createElement = (tag) => new El(tag);
documento.activeElement = null;
globalThis.document = documento;
globalThis.location = { pathname: '/app/' };
globalThis.localStorage = { getItem: () => null, setItem: () => {} };

const { modal } = await import('../assets/js/ui.js');
// Botão que abriu o modal (é para ele que o foco volta).
const abrir = new El('button'); documento.body.append(abrir); abrir.focus();
// Os botões de dentro do modal: o stub devolve dois focáveis.
const b1 = new El('button'); const b2 = new El('button');
const criarOriginal = documento.createElement;
documento.createElement = (tag) => { const el = criarOriginal(tag); el._botoes = [b1, b2]; return el; };
let fechou = 0;
const fechar = modal('<p>oi</p>', { aoFechar: () => { fechou++; } });
assert.equal(documento.activeElement, b1, 'foco entra no modal');
const tecla = (key, shiftKey = false) => {
  const e = { key, shiftKey, preventDefault() { this.evitou = true; } };
  for (const fn of documento.listeners.keydown || []) fn(e);
  return e;
};
// Tab no último volta para o primeiro; Shift+Tab no primeiro vai para o último.
b2.focus();
assert.equal(tecla('Tab').evitou, true);
assert.equal(documento.activeElement, b1, 'Tab preso dentro do modal');
assert.equal(tecla('Tab', true).evitou, true);
assert.equal(documento.activeElement, b2, 'Shift+Tab preso dentro do modal');
tecla('Escape');
assert.equal(fechou, 1);
assert.equal(documento.activeElement, abrir, 'foco volta para quem abriu');
// Fechar duas vezes não chama aoFechar de novo nem trava.
fechar();
assert.equal(fechou, 1);

// ---- Item 60: service worker atualiza e clique só abre endereço próprio ----
const sw = readFileSync(new URL('../app/sw.js', import.meta.url), 'utf8');
assert.ok(sw.includes('skipWaiting'), 'sw sem skipWaiting');
assert.ok(sw.includes('clients.claim'), 'sw sem clients.claim');
assert.ok(sw.includes('registration.scope'), 'sw sem conferir o próprio endereço');
assert.ok(!/openWindow\(url\)/.test(sw) || sw.includes('startsWith'), 'clique aceita qualquer endereço');

// ---- Publicação (revisão do PR #61): versão única, troca de todas as
// versões ?v=AAAAMMDDHHMM e da constante VERSAO sem fixar o ano, e
// conferência que acusa divergência, inclusive só da constante.
{
  const ler = (rel) => readFileSync(new URL(`../${rel}`, import.meta.url), 'utf8');
  // Landing, app e módulos com uma versão só (tokens/v3 da landing incluídos).
  const versoes = new Set();
  const arquivos = ['index.html', 'app/index.html'];
  const varrerJs = (dir) => {
    for (const nome of readdirSync(new URL(`../${dir}`, import.meta.url), { withFileTypes: true })) {
      if (nome.isDirectory()) varrerJs(`${dir}/${nome.name}`);
      else if (nome.name.endsWith('.js')) arquivos.push(`${dir}/${nome.name}`);
    }
  };
  varrerJs('assets/js');
  for (const rel of arquivos) for (const m of ler(rel).matchAll(/\?v=(\d{12})\b/g)) versoes.add(m[1]);
  assert.equal(versoes.size, 1, `versões divergentes na landing/app/módulos: ${[...versoes].join(', ')}`);
  const versao = [...versoes][0];

  // endereco.js entra no modulepreload do app, como os outros módulos do shell.
  assert.ok(ler('app/index.html').includes(`modulepreload" href="../assets/js/endereco.js?v=${versao}"`),
    'app/index.html sem modulepreload de endereco.js na versão atual');

  // README sem promessa falsa nem arquivo que não existe; .gitignore cobre
  // secrets.json, segredo e token sem pegar tokens.css.
  const readme = ler('README.md');
  assert.ok(!readme.includes('lp-clone-site.md'), 'README ainda cita lp-clone-site.md');
  assert.ok(!readme.includes('clone novo publica'), 'README promete publicação só com o clone');
  const gitignore = ler('.gitignore');
  for (const padrao of ['secrets.json', '*segredo*', '*token*.txt', '*token*.json']) {
    assert.ok(gitignore.split('\n').includes(padrao), `.gitignore sem ${padrao}`);
  }

  // versao.py + conferir_publicacao.py numa cópia mínima: versões de anos
  // diferentes divergem, a conferência acusa, e a troca iguala todas.
  const tmp = mkdtempSync(join(tmpdir(), 'pacote-f-'));
  try {
    for (const dir of ['scripts', 'app', 'assets/js', 'data', 'jornada', 'supabase/functions/drive-on']) {
      mkdirSync(join(tmp, dir), { recursive: true });
    }
    for (const nome of ['versao.py', 'conferir_publicacao.py', 'build_publicas.py', 'build_resumo_landing.py']) {
      copyFileSync(new URL(`../scripts/${nome}`, import.meta.url), join(tmp, 'scripts', nome));
    }
    writeFileSync(join(tmp, '.gitignore'), gitignore);
    writeFileSync(join(tmp, 'scripts/deploy-drive-on.txt'), 'index.ts\n');
    writeFileSync(join(tmp, 'supabase/functions/drive-on/index.ts'), '// mínimo\n');
    writeFileSync(join(tmp, 'data/minimo.json'), '{}\n');
    // Fontes mínimas do resumo da landing (item 29), para a conferência
    // de publicação rodar inteira na cópia.
    const jornadaMinima = (id, extra = {}) => ({ id, titulo: id, subtitulo: 's', linha: 'l', capa: 'c.webp', ilhas: [{ titulo: 'Ilha', pro: false, missoes: [{}] }], ...extra });
    writeFileSync(join(tmp, 'data/jornadas.json'), JSON.stringify({ jornadas: [
      jornadaMinima('carrosseis'), jornadaMinima('video-e-motion'),
      jornadaMinima('curso-x', { curso: true }), jornadaMinima('normal'),
    ] }));
    writeFileSync(join(tmp, 'data/projetos.json'), JSON.stringify({ itens: [] }));
    writeFileSync(join(tmp, 'data/negocios.json'), JSON.stringify({ modelos: [] }));
    writeFileSync(join(tmp, 'data/niveis.json'), JSON.stringify({ niveis: [] }));
    writeFileSync(join(tmp, 'data/casos.json'), JSON.stringify({ casos: [] }));
    writeFileSync(join(tmp, 'data/biblioteca.json'), JSON.stringify({ itens: [{ estrelas: 5 }] }));
    writeFileSync(join(tmp, 'data/planos.json'), JSON.stringify({ linha: 'planos' }));
    writeFileSync(join(tmp, 'data/temporadas.json'), JSON.stringify({
      premios: { gratis: [], pro: [{ id: 'metodo', titulo: 'Método', texto: 'texto' }] },
      temporadas: [{ id: '2026-12', titulo: 'Season mínima', jornada: 'normal', inicio: '2026-12-01', fim: '2027-01-01' }],
    }));
    execFileSync('python3', ['scripts/build_resumo_landing.py'], { cwd: tmp, encoding: 'utf8' });
    writeFileSync(join(tmp, 'sitemap.xml'),
      '<urlset><url><loc>https://pedrovetressss.github.io/comunidade-drive-v3/</loc></url>'
      + '<url><loc>https://pedrovetressss.github.io/comunidade-drive-v3/jornada/</loc></url></urlset>\n');
    writeFileSync(join(tmp, 'index.html'),
      '<link href="assets/css/tokens.min.css?v=202612110300">'
      + '<link href="assets/css/v3.min.css?v=202612110300">'
      + '<script src="assets/js/landing.js?v=202612142100"></script>'
      + '<img src="assets/midia/landing.webp?v=3">\n');
    writeFileSync(join(tmp, 'app/index.html'), '<script src="../assets/js/app.js?v=202712010000"></script>\n');
    writeFileSync(join(tmp, 'assets/js/x.js'), "import './y.js?v=202501010000';\n");
    writeFileSync(join(tmp, 'assets/js/app.js'),
      "const VERSAO = '202612142000';\nimport './y.js?v=202612142000';\n");
    // Páginas públicas na versão velha (item 12): termos, privacidade e
    // jornada/** também entram na troca e na conferência.
    writeFileSync(join(tmp, 'termos.html'), '<link href="assets/css/tokens.min.css?v=202612110027">\n');
    writeFileSync(join(tmp, 'privacidade.html'), '<link href="assets/css/tokens.min.css?v=202612110027">\n');
    writeFileSync(join(tmp, 'jornada/index.html'), '<link href="../assets/css/v3.min.css?v=202612110027">\n');

    const divergente = spawnSync('python3', ['scripts/conferir_publicacao.py'], { cwd: tmp, encoding: 'utf8' });
    assert.equal(divergente.status, 1, 'conferir_publicacao aceitou versões divergentes');
    assert.match(divergente.stdout, /vers/i, 'conferência não nomeou a divergência de versão');

    execFileSync('python3', ['scripts/versao.py', '202801020304', '--so-versao'], { cwd: tmp, encoding: 'utf8' });
    const indice = readFileSync(join(tmp, 'index.html'), 'utf8');
    assert.ok(!indice.includes('202612110300') && !indice.includes('202612142100'), 'landing ficou com versão antiga');
    assert.equal((indice.match(/\?v=202801020304\b/g) || []).length, 3, 'tokens/v3/landing não atualizaram juntos');
    assert.ok(indice.includes('landing.webp?v=3'), 'versão curta de mídia foi mexida');
    assert.ok(readFileSync(join(tmp, 'app/index.html'), 'utf8').includes('?v=202801020304'), 'versão de outro ano não trocou');
    assert.ok(readFileSync(join(tmp, 'assets/js/x.js'), 'utf8').includes('?v=202801020304'), 'versão antiga de módulo não trocou');
    assert.ok(readFileSync(join(tmp, 'assets/js/app.js'), 'utf8').includes("const VERSAO = '202801020304'"),
      'constante VERSAO não trocou junto com os ?v=');
    for (const pagina of ['termos.html', 'privacidade.html', 'jornada/index.html']) {
      assert.ok(readFileSync(join(tmp, pagina), 'utf8').includes('?v=202801020304'),
        `${pagina} ficou na versão velha`);
    }

    const certo = spawnSync('python3', ['scripts/conferir_publicacao.py'], { cwd: tmp, encoding: 'utf8' });
    assert.equal(certo.status, 0, `conferir_publicacao reprovou cópia certa:\n${certo.stdout}${certo.stderr}`);

    // Só a constante divergente também reprova, nomeando a constante.
    writeFileSync(join(tmp, 'assets/js/app.js'),
      "const VERSAO = '202612142000';\nimport './y.js?v=202801020304';\n");
    const soConstante = spawnSync('python3', ['scripts/conferir_publicacao.py'], { cwd: tmp, encoding: 'utf8' });
    assert.equal(soConstante.status, 1, 'conferir_publicacao aceitou constante VERSAO divergente');
    assert.match(soConstante.stdout, /constante VERSAO/, 'conferência não nomeou a constante divergente');
  } finally {
    rmSync(tmp, { recursive: true, force: true });
  }
}

console.log('teste_pacote_f: tudo certo (itens 55, 56 e 60)');
