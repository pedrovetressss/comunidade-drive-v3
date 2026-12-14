// Busca das listas (Biblioteca e modelos de Negócios com IA) contra os dados reais.
// Rodar: bun test testes/busca.test.js
import { describe, expect, test } from 'bun:test';
import { readFileSync } from 'node:fs';
import { combinaBusca, textoBiblioteca, textoModelo } from '../assets/js/busca.js';

const biblioteca = JSON.parse(readFileSync(new URL('../data/biblioteca.json', import.meta.url), 'utf8'));
const negocios = JSON.parse(readFileSync(new URL('../data/negocios.json', import.meta.url), 'utf8'));
const nomeTipo = Object.fromEntries(negocios.filtros.map((f) => [f.id, f.nome]));

const buscarBiblioteca = (termo) => biblioteca.itens.filter((x) => combinaBusca(textoBiblioteca(x), termo));
const buscarModelos = (termo) => negocios.modelos.filter((m) => combinaBusca(textoModelo(m, nomeTipo), termo));

describe('busca da Biblioteca', () => {
  test('acha pelo nome real do repositório, não só pelo nome curto do card', () => {
    expect(buscarBiblioteca('opencode').map((x) => x.slug)).toContain('anomalyco-opencode');
    expect(buscarBiblioteca('browser-use').map((x) => x.slug)).toContain('browser-use-browser-use');
    expect(buscarBiblioteca('nousresearch').map((x) => x.slug)).toContain('nousresearch-hermes-agent');
    expect(buscarBiblioteca('comfyui').map((x) => x.slug)).toContain('comfy-org-comfyui');
    expect(buscarBiblioteca('humanizer').map((x) => x.slug)).toContain('blader-humanizer');
  });

  test('acha sem acento o que está escrito com acento', () => {
    expect(buscarBiblioteca('automacao').length).toBeGreaterThan(0);
    expect(buscarBiblioteca('video').length).toBeGreaterThan(0);
    expect(buscarBiblioteca('memoria').length).toBeGreaterThan(0);
  });

  test('acha no singular o que está no plural (e o contrário)', () => {
    expect(buscarBiblioteca('carrossel').length).toBeGreaterThan(0);
    expect(buscarBiblioteca('agentes').length).toBeGreaterThan(0);
    expect(buscarBiblioteca('skills').length).toBeGreaterThan(0);
  });

  test('acha por categoria e por termo comum', () => {
    expect(buscarBiblioteca('whatsapp').length).toBeGreaterThan(0);
    expect(buscarBiblioteca('claude code').length).toBeGreaterThan(0);
    expect(buscarBiblioteca('code claude').length).toBeGreaterThan(0);
    expect(buscarBiblioteca('mcp').length).toBeGreaterThan(0);
  });

  test('busca vazia mostra tudo e termo inventado não mostra nada', () => {
    expect(buscarBiblioteca('').length).toBe(biblioteca.itens.length);
    expect(buscarBiblioteca('xablauinexistente').length).toBe(0);
  });
});

describe('busca dos modelos de Negócios com IA', () => {
  test('acha pelo nome, sem acento e pelo tipo', () => {
    expect(buscarModelos('whatsapp').map((m) => m.id)).toContain('atendente-whatsapp');
    expect(buscarModelos('clinica').map((m) => m.id)).toContain('sistema-clinica');
    expect(buscarModelos('video').map((m) => m.id)).toContain('video-curto-ugc');
    expect(buscarModelos('mensalidade').length).toBe(9);
    expect(buscarModelos('site').map((m) => m.id)).toContain('site-negocio-local');
  });
});
