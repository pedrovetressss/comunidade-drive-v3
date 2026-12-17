// Produto hero com arco começo/meio/fim (correção de 2026-12-17): o template
// lê as cenas do servidor (abertura, cena por frase, encerramento) em vez de
// só trocar a frase embaixo do mesmo cartão. Rodar: bun test testes/produto-hero.test.js
import { describe, expect, test } from 'bun:test';
import { montarHTML } from '../assets/js/motion.js';

const resultado = {
  titulo: 'Brasa & Pão', formato: '9:16', w: 1080, h: 1920, fps: 30, duracao: 12,
  template: 'produto-hero',
  paleta: { fundo: '#1b0039', fundo2: '#3a0b78', texto: '#ffffff', destaque: '#dfff3f' },
  textos: ['Smash duplo na chapa', 'Cheddar e bacon da casa', 'Combo por R$ 39,90', 'Peça pelo WhatsApp'],
  cenas: [
    { inicio: 0, fim: 1.2, frase: -1, cena: 'abertura' },
    { inicio: 1.2, fim: 4, frase: 0, cena: 'produto', icone: 'flame', foto_usuario: -1 },
    { inicio: 4, fim: 6.5, frase: 1, cena: 'cartao', icone: 'sparkles', foto_usuario: -1 },
    { inicio: 6.5, fim: 9, frase: 2, cena: 'numero', icone: 'wallet', foto_usuario: -1 },
    { inicio: 9, fim: 12, frase: 3, cena: 'encerramento' },
  ],
};

const dadosDoHTML = (html) => JSON.parse(html.match(/window\.__M=(\{.*?\});<\/script>/s)[1]);

describe('Produto hero: arco a partir das cenas do servidor', () => {
  test('cenas viajam para o template com tipo, ícone e foto de cada frase', () => {
    const d = dadosDoHTML(montarHTML(resultado, '', {}));
    expect(d.cenas.map((c) => c.cena)).toEqual(['abertura', 'produto', 'cartao', 'numero', 'encerramento']);
    expect(d.cenas.filter((c) => c.icone && c.iconeClaro)).toHaveLength(3);
    expect(d.textos).toEqual(resultado.textos);
    expect(d.paleta).toEqual(resultado.paleta);
  });

  test('HTML tem abertura com gancho, meio por tipo de cena e lockup final próprio', () => {
    const html = montarHTML(resultado, '', {});
    expect(html).toContain('titulo-abertura');
    expect(html).toContain('lockup');
    expect(html).toContain('cta-final');
    expect(html).toContain('anel-numero');
    expect(html).toContain('passo-num');
    // A chamada não é mais só a última frase virando pílula no mesmo palco
    expect(html).not.toContain('frase cta');
  });

  test('foto da pessoa entra na camada da cena dela, não em todas', () => {
    const foto = 'data:image/png;base64,iVBORw0KGgo=';
    const comFoto = { ...resultado, cenas: resultado.cenas.map((c, i) => (i === 2 ? { ...c, foto_usuario: 0 } : c)) };
    const d = dadosDoHTML(montarHTML(comFoto, '', { imagens: [foto] }));
    expect(d.cenas[2].foto).toBe(foto);
    expect(d.cenas[1].foto).toBeNull();
  });

  test('sem cenas do servidor o arco ainda monta (resultado antigo)', () => {
    const html = montarHTML({ ...resultado, cenas: [] }, '', {});
    expect(html).toContain('lockup');
    expect(dadosDoHTML(html).cenas).toEqual([]);
  });

  test('motor clássico intocado: sem template, segue canvas sem lockup', () => {
    const html = montarHTML({ ...resultado, template: 'motor' }, '', {});
    expect(html).toContain('<canvas');
    expect(html).not.toContain('lockup');
  });
});
