// Teste do Pacote F no navegador (itens 55, 56 e 60): endereços vindos de
// dados validados, modal com trava e retorno de foco, service worker que
// atualiza e só abre endereço próprio no clique.
// Rode: node scripts/teste_pacote_f.mjs
import assert from 'node:assert';
import { readFileSync } from 'node:fs';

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

console.log('teste_pacote_f: tudo certo (itens 55, 56 e 60)');
