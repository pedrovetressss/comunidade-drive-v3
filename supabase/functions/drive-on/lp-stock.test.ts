import { describe, expect, it } from 'bun:test';
import { buscarPacotesBancoLP, baixarPNGDoBancoLP } from './lp-stock.ts';

const resposta = (dados: unknown) => new Response(JSON.stringify(dados), {
  status: 200,
  headers: { 'Content-Type': 'application/json' },
});

describe('busca de conjuntos de mídia no banco', () => {
  it('retorna apenas séries com PNG suficiente para o efeito escolhido', async () => {
    const original = globalThis.fetch;
    globalThis.fetch = async (input) => {
      const url = new URL(String(input));
      if (url.pathname === '/v1/resources' && url.searchParams.has('term')) {
        return resposta({ data: [{ id: 1, title: 'Paisagem em camadas' }] });
      }
      if (url.pathname === '/v1/resources/1') {
        return resposta({ data: { name: 'Paisagem', related_resources: {
          same_series: { url: 'https://www.freepik.com/serie/101', items: [{ id: 1 }, { id: 2 }, { id: 3 }] },
        } } });
      }
      if (url.pathname === '/v1/resources') {
        return resposta({ data: [1, 2, 3].map((id) => ({
          id, title: `Camada ${id}`, image: { source: { url: `https://img.freepik.com/layer-${id}.png` } },
          meta: { available_formats: { png: { total: 1 } } },
        })) });
      }
      throw new Error(`Pedido inesperado: ${url}`);
    };
    try {
      const pacotes = await buscarPacotesBancoLP('montanhas, colina e trilheiro', 'parallax', 'chave-teste');
      expect(pacotes).toHaveLength(1);
      expect(pacotes[0].itens.map((item) => item.id)).toEqual([1, 2, 3]);
    } finally {
      globalThis.fetch = original;
    }
  });

  it('baixa somente PNG e devolve a série para validação do conjunto', async () => {
    const original = globalThis.fetch;
    const bytes = new Uint8Array([0x89, 0x50, 0x4e, 0x47]);
    globalThis.fetch = async (input) => {
      const url = new URL(String(input));
      if (url.pathname === '/v1/resources/7') {
        return resposta({ data: { meta: { available_formats: { png: { total: 1 } } }, related_resources: {
          same_series: { url: 'https://www.freepik.com/serie/707' },
        } } });
      }
      if (url.pathname === '/v1/resources/7/download/png') {
        return resposta({ data: [{ url: 'https://downloads.freepik.com/item.png' }] });
      }
      if (url.hostname === 'downloads.freepik.com') return new Response(bytes);
      throw new Error(`Pedido inesperado: ${url}`);
    };
    try {
      const arquivo = await baixarPNGDoBancoLP(7, 'chave-teste');
      expect([...arquivo.bytes]).toEqual([...bytes]);
      expect(arquivo.serie).toBe('https://www.freepik.com/serie/707');
    } finally {
      globalThis.fetch = original;
    }
  });
});
