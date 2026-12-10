import { describe, expect, it } from 'bun:test';
import { deflateSync } from 'node:zlib';
import { decodificarMidia, dimensoesImagem, pngTemTransparencia } from './lp-media.ts';

const dataUrl = (mime: string, bytes: Uint8Array) => `data:${mime};base64,${Buffer.from(bytes).toString('base64')}`;

function png(largura: number, altura: number, tipo: number) {
  const bytes = new Uint8Array(26);
  bytes.set([0x89, 0x50, 0x4e, 0x47], 0);
  const view = new DataView(bytes.buffer);
  view.setUint32(16, largura);
  view.setUint32(20, altura);
  bytes[25] = tipo;
  return bytes;
}

function pngRGBA(largura: number, altura: number, alpha: number) {
  const chunk = (nome: string, dados: Uint8Array) => {
    const nomeBytes = Buffer.from(nome);
    const resultado = Buffer.alloc(12 + dados.length);
    resultado.writeUInt32BE(dados.length, 0);
    nomeBytes.copy(resultado, 4);
    Buffer.from(dados).copy(resultado, 8);
    return resultado;
  };
  const cabecalho = Buffer.alloc(13);
  cabecalho.writeUInt32BE(largura, 0);
  cabecalho.writeUInt32BE(altura, 4);
  cabecalho[8] = 8;
  cabecalho[9] = 6;
  const linha = Buffer.alloc(1 + largura * 4);
  for (let x = 0; x < largura; x++) linha[1 + x * 4 + 3] = alpha;
  return new Uint8Array(Buffer.concat([
    Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]),
    chunk('IHDR', cabecalho),
    chunk('IDAT', deflateSync(linha)),
    chunk('IEND', new Uint8Array()),
  ]));
}

describe('validação dos arquivos dos estilos híbridos', () => {
  it('valida o conteúdo real e o limite do vídeo, não só a extensão do data URL', () => {
    const mp4 = new Uint8Array([0, 0, 0, 8, 0x66, 0x74, 0x79, 0x70]);
    expect(decodificarMidia(dataUrl('video/mp4', mp4), 'video', 8, 'Vídeo')?.mime).toBe('video/mp4');
    expect(() => decodificarMidia(dataUrl('video/mp4', new Uint8Array(9)), 'video', 8, 'Vídeo')).toThrow('passa do limite');
    expect(() => decodificarMidia(dataUrl('video/mp4', new Uint8Array([1, 2, 3, 4])), 'video', 8, 'Vídeo')).toThrow('não corresponde');
  });

  it('exige pixels transparentes reais e detecta dimensões do enquadramento', async () => {
    const comAlpha = png(1350, 900, 6);
    expect(await pngTemTransparencia(pngRGBA(2, 1, 0))).toBe(true);
    expect(await pngTemTransparencia(pngRGBA(2, 1, 255))).toBe(false);
    expect(dimensoesImagem(comAlpha, 'image/png')).toEqual([1350, 900]);
  });

  it('lê as dimensões JPEG usadas pelo par Raio-X', () => {
    const jpeg = new Uint8Array([0xff, 0xd8, 0xff, 0xc0, 0, 7, 8, 3, 0x84, 5, 0x46, 3]);
    expect(dimensoesImagem(jpeg, 'image/jpeg')).toEqual([1350, 900]);
  });
});
