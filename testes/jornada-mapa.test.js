// Mapa da Jornada (17/12): tronco Jarvis em 5 níveis + ramificação por
// intenção do quiz, usando só as 13 jornadas reais, uma vez cada. A ordem é
// apresentação personalizada; ids e progresso não mudam.
import { describe, expect, test } from 'bun:test';
import { readFileSync } from 'node:fs';
import {
  NIVEIS_DO_MAPA, RAMO_DA_JORNADA, blocosDoMapa, ordemDoMapa, intencaoDoQuiz, candidatosDepois,
} from '../assets/js/telas/jornada-mapa.js';

const raiz = new URL('../', import.meta.url);
const jornadas = JSON.parse(readFileSync(new URL('data/jornadas.json', raiz), 'utf8')).jornadas;
const idsReais = jornadas.map((j) => j.id).sort();
const intencoes = [null, 'empresario', 'criador', 'carreira'];
const pos = (intencao, id) => ordemDoMapa(intencao).indexOf(id);

describe('mapa da Jornada: tronco + ramificação', () => {
  test('as 13 jornadas aparecem uma vez só, em qualquer intenção', () => {
    expect(idsReais.length).toBe(13);
    for (const intencao of intencoes) {
      const ordem = ordemDoMapa(intencao);
      expect(ordem.length).toBe(13);
      expect([...ordem].sort()).toEqual(idsReais);
    }
  });

  test('tronco Jarvis: nível 1 abre, jarvis antes de openbot, Engenharia fecha', () => {
    for (const intencao of intencoes) {
      expect(ordemDoMapa(intencao)[0]).toBe('claude-do-zero');
      expect(pos(intencao, 'jarvis')).toBeLessThan(pos(intencao, 'openbot'));
      expect(ordemDoMapa(intencao).at(-1)).toBe('engenharia-de-ia');
      expect(blocosDoMapa(intencao).map((b) => b.nivel).filter(Boolean)).toEqual([1, 2, 3, 4, 5]);
    }
    expect(NIVEIS_DO_MAPA.map((n) => n.nome)).toEqual(
      ['Aprendiz', 'Praticante', 'Profissional', 'Especialista', 'Referência']);
    for (const n of NIVEIS_DO_MAPA) expect(n.criterio.length).toBeGreaterThan(20);
  });

  test('empresário: página e atendimento depois do nível 1; resto depois do nível 3', () => {
    expect(ordemDoMapa('empresario').slice(1, 3)).toEqual(['pagina-de-vendas', 'atendimento-whatsapp']);
    const depois = ['anuncios-com-ia', 'venda-sites-locais', 'grupo-de-ofertas'];
    for (const id of depois) expect(pos('empresario', id)).toBeGreaterThan(pos('empresario', 'openbot'));
    expect(depois.map((id) => pos('empresario', id))).toEqual(
      [...depois].sort((a, b) => pos('empresario', a) - pos('empresario', b)).map((id) => pos('empresario', id)));
    // o que não é do ramo fecha no nível 4, sem sumir
    expect(pos('empresario', 'carrosseis')).toBeGreaterThan(pos('empresario', 'grupo-de-ofertas'));
  });

  test('criador: carrosséis depois do nível 1; edição e Motion Pro depois do nível 2', () => {
    expect(ordemDoMapa('criador')[1]).toBe('carrosseis');
    expect(pos('criador', 'video-e-motion')).toBeGreaterThan(pos('criador', 'jarvis'));
    expect(pos('criador', 'video-e-motion')).toBeLessThan(pos('criador', 'openbot'));
    expect(RAMO_DA_JORNADA['video-e-motion']).toBe('Edição e Motion Pro');
  });

  test('carreira: app e jogo depois do nível 3, separados de criador', () => {
    expect(pos('carreira', 'crie-seu-app')).toBeGreaterThan(pos('carreira', 'openbot'));
    expect(pos('carreira', 'crie-seu-jogo')).toBe(pos('carreira', 'crie-seu-app') + 1);
    expect(pos('carreira', 'carrosseis')).toBeGreaterThan(pos('carreira', 'crie-seu-jogo'));
    expect(RAMO_DA_JORNADA['crie-seu-app']).toBe('Carreira');
  });

  test('intenção sai do quiz: p2 manda, p3 e trilha_recomendada completam', () => {
    expect(intencaoDoQuiz({ quiz_v3: { p2: 'vendas', p3: 'empresa' } })).toBe('empresario');
    expect(intencaoDoQuiz({ quiz_v3: { p2: 'automatico' } })).toBe('empresario');
    expect(intencaoDoQuiz({ quiz_v3: { p2: 'dinheiro' } })).toBe('empresario');
    expect(intencaoDoQuiz({ quiz_v3: { p2: 'conteudo' } })).toBe('criador');
    expect(intencaoDoQuiz({ quiz_v3: { p2: 'software' } })).toBe('carreira');
    expect(intencaoDoQuiz({ quiz_v3: { p2: 'fundo' } })).toBe('carreira');
    expect(intencaoDoQuiz({ quiz_v3: { p3: 'negocio' } })).toBe('empresario');
    expect(intencaoDoQuiz({ quiz_v3: { p3: 'sem_fixo' } })).toBe('carreira');
    expect(intencaoDoQuiz({ quiz_v3: { p3: 'estudando' } })).toBe('carreira');
    expect(intencaoDoQuiz({ quiz_v3: { p3: 'empresa' } })).toBe('carreira');
    expect(intencaoDoQuiz({ trilha_recomendada: 'carrosseis' })).toBe('criador');
    expect(intencaoDoQuiz({})).toBeNull();
    expect(intencaoDoQuiz(null)).toBeNull();
  });

  test('depois da jornada segue o tronco até a jornada do quiz/ramo', () => {
    const empresario = { quiz_v3: { p2: 'vendas' }, trilha_recomendada: 'pagina-de-vendas' };
    expect(candidatosDepois('claude-do-zero', empresario).slice(0, 2)).toEqual(['jarvis', 'openbot']);
    expect(candidatosDepois('jarvis', empresario)[0]).toBe('openbot');
    expect(candidatosDepois('openbot', empresario)[0]).toBe('pagina-de-vendas');
    expect(candidatosDepois('pagina-de-vendas', empresario)).toEqual([]);
    expect(candidatosDepois('engenharia-de-ia', empresario)).toEqual([]);
  });

  test('marcos no caminho: design e títulos anteriores ao PR #239, sem duplicação', () => {
    const tela = readFileSync(new URL('assets/js/telas/jornada.js', raiz), 'utf8');
    // Pedro não autorizou mudar design/títulos: marcos novos do #239 fora
    expect(tela).not.toContain('marco-criterio');
    expect(tela).not.toContain('marco-acesso');
    expect(tela).not.toContain('marco-ramo');
    expect(tela).not.toContain('Segurança antes da equipe');
    expect(tela).toContain('Todas as ilhas num caminho só, do Aprendiz à Referência. Toque na ilha para entrar na etapa.');
    expect(tela).toContain('<h2>Nível ${esc(nivel.nome)}</h2>');
    // nenhuma ilha parcial/vaga da revisão entra como jornada nova
    for (const fora of ['hooks', 'meio-do-funil', 'portfolio', 'recepcionista', 'metodo-do-mes']) {
      expect(idsReais).not.toContain(fora);
    }
  });
});
