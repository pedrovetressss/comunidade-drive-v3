// Pacote aprovado 2026-12-18 07:23 (frontend): parede grátis/Pro com números
// certos, vocabulário etapa/ilha/temporada, card da temporada, geradores do
// app pedindo conta, certificado emitido pelo servidor e vitrine sem execução.
// Rodar: bun test testes/pacote-aprovado-0723.test.js
import { describe, expect, test } from 'bun:test';
import { readFileSync } from 'node:fs';
import { join } from 'node:path';

const raiz = new URL('..', import.meta.url).pathname;
const ler = (p) => readFileSync(join(raiz, p), 'utf8');
const json = (p) => JSON.parse(ler(p));

describe('copy e números certos (app, LP e dados)', () => {
  const planos = json('data/planos.json');
  test('Pro 30 criações, chat 8x100, posts 8x30 declarado, grátis 3+bônus', () => {
    const tudo = JSON.stringify(planos);
    expect(tudo).toContain('30 criações');
    expect(tudo).toContain('100 mensagens');
    expect(tudo).toContain('8 mensagens');
    expect(tudo).toContain('até 8');
    expect(tudo).toContain('liberado no grátis');
    expect(tudo).toContain('3 criações');
    expect(tudo).not.toContain('sem limite');
    expect(tudo).not.toContain('87 prompts');
    expect(tudo).toContain('199 prompts');
  });
  test('itens Pro são o fechamento real, sem repetir a biblioteca grátis', () => {
    const itens = planos.pro.itens.map((x) => `${x.titulo} ${x.texto}`).join(' ');
    expect(itens).toContain('fechamento');
    expect(itens).toContain('7 estilos');
    expect(itens).toContain('toda manhã');
    expect(itens).toContain('Método da temporada');
    expect(itens).not.toContain('1K skills');
    expect(itens).not.toContain('4 ferramentas');
    expect(planos.free.itens.join(' ')).toContain('144 ferramentas');
    const comp = JSON.stringify(planos.comparativo);
    expect(comp).toContain('PDF de etapas e guias');
    expect(comp).not.toContain('PDF de etapas, projetos');
  });
  test('nenhuma tela vende "sem limite" nem certificado oficial', () => {
    for (const p of ['assets/js/app.js', 'assets/js/landing.js', 'index.html',
      'assets/js/telas/ia.js', 'assets/js/telas/forbia.js', 'assets/js/telas/perfil.js',
      'assets/js/telas/planos.js', 'assets/js/telas/nivel.js', 'data/ofertas.json']) {
      const s = ler(p);
      expect(s, p).not.toContain('sem limite');
      expect(s.toLowerCase(), p).not.toContain('certificado oficial');
    }
  });
});

describe('vocabulário único etapa/ilha/temporada', () => {
  test('sem Season, Passe, fase ou missão visíveis na LP e nas telas-chave', () => {
    for (const p of ['index.html', 'assets/js/telas/temporada.js', 'assets/js/telas/inicio.js']) {
      const visivel = ler(p).split('\n').filter((l) => !l.trim().startsWith('//')).join('\n');
      expect(visivel, p).not.toMatch(/Season|Passe Pro/);
    }
    expect(ler('index.html')).toContain('Temporada de dezembro');
    const conquistas = JSON.stringify(json('data/conquistas.json'));
    expect(conquistas).not.toMatch(/\bfases\b/);
    expect(conquistas).toContain('Primeira ilha');
    const temporadas = JSON.stringify(json('data/temporadas.json'));
    expect(temporadas).not.toMatch(/\bfase\b/);
  });
  test('rotas antigas continuam existindo', () => {
    const app = ler('assets/js/app.js');
    expect(app).toContain('#\\/season');
    expect(app).toContain('#\\/temporada\\/metodo');
    expect(app).toContain('#\\/em-alta');
  });
});

describe('card da temporada e um próximo passo no Início', () => {
  const inicio = ler('assets/js/telas/inicio.js');
  const temporada = ler('assets/js/telas/temporada.js');
  test('card com selo, próximo prêmio e toque para o Em alta', () => {
    expect(temporada).toContain('cardTemporadaInicio');
    expect(temporada).toContain('Em alta ·');
    expect(temporada).toContain('Próximo prêmio');
    expect(temporada).toContain('href="#/em-alta"');
    expect(inicio).toContain('cardTemporadaInicio');
  });
  test('4 cards grandes das ferramentas no topo para todo mundo (Pedro, 18/12)', () => {
    expect(inicio).toContain('${grade}${comecou ? `${caminho}');
    expect(inicio).not.toContain('ini-atalhos');
    expect(inicio).not.toContain('hj-titulo">${esc(d.titulo)}</b><small class="hj-jornada">');
    expect(inicio).toContain('faixaVisitante');
    expect(inicio).toContain('restantes_criacoes');
  });
  test('ritmo do quiz 1/4/8 com andamento da semana', () => {
    expect(inicio).toContain('ritmoSemana');
    expect(inicio).toContain('Semana cumprida');
    expect(inicio).toContain('feitosEm');
    expect(ler('assets/js/conta.js')).toContain('feito_em');
  });
});

describe('visitante e parede', () => {
  test('app pede conta nos geradores e no Agente; LP mantém 1 criação com origem lp', () => {
    const ia = ler('assets/js/telas/ia.js');
    expect(ia).toContain('portaVisitante');
    expect(ia).toContain("origem: 'app'");
    const landing = ler('assets/js/landing.js');
    expect(landing).toContain("origem: 'lp'");
    expect(landing).toContain('1 criação grátis sem conta');
  });
  test('resgate do visitante guarda o prêmio e volta ao Em alta; assinar pede conta antes', () => {
    expect(ler('assets/js/telas/temporada.js')).toContain('guardarPremioPendente');
    expect(ler('assets/js/telas/perfil.js')).toContain("location.hash = '#/em-alta'");
    expect(ler('assets/js/telas/planos.js')).toContain('data-plano-conta');
    expect(ler('assets/js/telas/planos.js')).toContain('?email=');
    expect(ler('assets/js/landing.js')).toContain('prepararCheckout');
  });
  test('Agente vazio nomeia geradores, exemplos preenchem e avisa que apaga', () => {
    const ia = ler('assets/js/telas/ia.js');
    expect(ia).toContain('EXEMPLOS_CHAT');
    expect(ia).toContain('data-exemplo');
    expect(ia).toContain('A conversa apaga quando você sai');
    expect(ia).toContain('ia-mais-btn'); // o "+" continua
  });
});

describe('baú por classe e prêmio com prova', () => {
  test('opções do servidor, comum sem dobro, especial com Engenharia só no fim', () => {
    const bau = ler('assets/js/telas/bau.js');
    expect(bau).toContain('opcoesBau');
    expect(bau).toContain('abrirBauClasse');
    expect(bau).not.toContain('primeiraSemana');
    expect(bau).toContain('Engenharia de IA entra nas opções só no marco do fim');
    expect(ler('assets/js/conta.js')).toContain('opcoes_bau_v3');
    expect(ler('assets/js/conta.js')).toContain('reivindicar_creditos_bau_v3');
  });
  test('Pro temporário abre baú; só o Pro pago fica fora', () => {
    for (const p of ['assets/js/telas/bau.js', 'assets/js/telas/temporada.js', 'assets/js/telas/jornada.js']) {
      expect(ler(p), p).toContain('proPago()');
    }
    expect(ler('assets/js/conta.js')).toContain('export const proPago');
  });
  test('pendente_prova explica a criação no Agente, sem print/link', () => {
    const bau = ler('assets/js/telas/bau.js');
    expect(bau).toContain('explicarPendenteProva');
    expect(bau).toContain('uma criação conferida no Agente');
    expect(bau).toContain('sem print e sem link');
    expect(ler('assets/js/telas/ia.js')).toContain('reivindicarCreditosBau');
    expect(ler('assets/js/app.js')).toContain('pendente_prova');
  });
  test('Em alta escreve a escada e indica a 5ª etapa mais leve', () => {
    const t = ler('assets/js/telas/temporada.js');
    expect(t).toContain('etapas da ilha grátis → 3 dias de Pro → +1 etapa Pro');
    expect(t).toContain('etapaProMaisLeve');
    expect(t).toContain('proximaEtapaTemporada');
    // recompensas grátis antes do bloco Pro
    expect(t.indexOf('${gratis}${pro}')).toBeGreaterThan(-1);
  });
});

describe('certificado pelo servidor e verificação pública', () => {
  test('emite quando elegível, folha com código e URL, prévia não baixa', () => {
    const nivel = ler('assets/js/telas/nivel.js');
    expect(nivel).toContain('emitirCertificado');
    expect(nivel).toContain('Código de verificação');
    expect(nivel).toContain('abasCert(\'drive\', Boolean(emitido))');
    expect(nivel).toContain('não baixa como certificado emitido');
    expect(ler('assets/js/conta.js')).toContain('emitir_certificado_v3');
    expect(ler('assets/js/conta.js')).toContain('verificar_certificado_v3');
  });
  test('rota pública #/verificar com entrada manual', () => {
    expect(ler('assets/js/app.js')).toContain('#\\/verificar');
    const nivel = ler('assets/js/telas/nivel.js');
    expect(nivel).toContain('export async function verificar');
    expect(nivel).toContain('f-verificar');
    expect(nivel).toContain('Não precisa de conta');
  });
});

describe('vitrine aberta, execução fechada', () => {
  test('negocios.json só tem campos de vitrine', () => {
    const n = json('data/negocios.json');
    const permitidos = new Set(['id', 'ordem', 'nome', 'linha', 'capa', 'tipos', 'faixa', 'quem_paga', 'por_que_cresce', 'jornada']);
    for (const m of n.modelos) for (const k of Object.keys(m)) expect(permitidos.has(k), `${m.id}.${k}`).toBe(true);
  });
  test('projetos.json sem passos de execução nem prompt', () => {
    const p = json('data/projetos.json');
    for (const x of p.itens) {
      expect(x.passos, x.slug).toBeUndefined();
      expect(x.primeiro_passo, x.slug).toBeUndefined();
      expect(x.etapas.length, x.slug).toBeGreaterThan(0);
    }
  });
  test('execução vem de conteudo_fechado_v3 nos três lugares', () => {
    expect(ler('assets/js/conta.js')).toContain('conteudo_fechado_v3');
    expect(ler('assets/js/telas/negocios.js')).toContain("conteudoFechado('negocio'");
    expect(ler('assets/js/telas/conteudos.js')).toContain("conteudoFechado('projeto'");
    expect(ler('assets/js/telas/temporada.js')).toContain("conteudoFechado('metodo'");
    const t = json('data/temporadas.json');
    for (const s of t.temporadas) {
      expect(s.metodo.passos).toBeUndefined();
      expect(s.metodo.precos).toBeUndefined();
    }
  });
});

describe('selo precisa de computador/conta externa', () => {
  test('etapas pesadas e de custo/espera têm selo e alternativa no celular', () => {
    const j = json('data/jornadas.json').jornadas;
    const missoes = Object.fromEntries(j.flatMap((x) => x.ilhas.flatMap((i) => i.missoes.map((m) => [m.id, m]))));
    for (const id of ['jarvis-1-1', 'video-e-motion-1-1', 'venda-sites-locais-1-1', 'atendimento-whatsapp-1-1',
      'grupo-de-ofertas-1-1', 'crie-seu-app-1-1', 'crie-seu-jogo-1-1', 'carrosseis-1-1', 'engenharia-de-ia-1-1',
      'crie-seu-app-2-2', 'crie-seu-app-2-4', 'anuncios-com-ia-3-2', 'openbot-3-3', 'atendimento-whatsapp-2-4']) {
      expect(missoes[id].precisa_de, id).toBeTruthy();
      expect(missoes[id].alternativa_celular.texto, id).toBeTruthy();
    }
    expect(ler('assets/js/telas/jornada.js')).toContain('seloPrecisa(m)');
    expect(ler('assets/js/telas/quiz.js')).toContain('precisa_de');
  });
});
