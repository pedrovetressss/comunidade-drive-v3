import { erroParaPessoa } from './briefing.ts';

export function decodificarMidia(v: unknown, tipo: 'imagem' | 'video', limite: number, rotulo: string) {
  if (v == null || v === '') return null;
  if (typeof v !== 'string') throw erroParaPessoa(`${rotulo}: arquivo inválido.`);
  const m = tipo === 'video'
    ? /^data:(video\/(?:mp4|webm));base64,([A-Za-z0-9+/]+={0,2})$/i.exec(v)
    : /^data:(image\/(?:jpeg|png|webp));base64,([A-Za-z0-9+/]+={0,2})$/i.exec(v);
  if (!m || m[2].length % 4 !== 0 || m[2].length > Math.ceil(limite / 3) * 4 + 4) {
    throw erroParaPessoa(`${rotulo}: formato ou tamanho inválido.`);
  }
  let bytes: Uint8Array;
  try { bytes = Uint8Array.from(atob(m[2]), (c) => c.charCodeAt(0)); }
  catch { throw erroParaPessoa(`${rotulo}: arquivo inválido.`); }
  if (!bytes.length || bytes.length > limite) throw erroParaPessoa(`${rotulo}: o arquivo passa do limite permitido.`);
  const mime = m[1].toLowerCase();
  const assina = tipo === 'video'
    ? mime === 'video/mp4'
      ? String.fromCharCode(...bytes.slice(4, 8)) === 'ftyp'
      : bytes[0] === 0x1a && bytes[1] === 0x45 && bytes[2] === 0xdf && bytes[3] === 0xa3
    : mime === 'image/png'
      ? bytes[0] === 0x89 && String.fromCharCode(...bytes.slice(1, 4)) === 'PNG'
      : mime === 'image/jpeg'
        ? bytes[0] === 0xff && bytes[1] === 0xd8 && bytes[2] === 0xff
        : String.fromCharCode(...bytes.slice(0, 4)) === 'RIFF' && String.fromCharCode(...bytes.slice(8, 12)) === 'WEBP';
  if (!assina) throw erroParaPessoa(`${rotulo}: o conteúdo não corresponde ao formato informado.`);
  return { data: v, mime, bytes };
}

export async function pngTemTransparencia(bytes: Uint8Array) {
  if (bytes.length < 33 || bytes[0] !== 0x89 || String.fromCharCode(...bytes.slice(1, 4)) !== 'PNG') return false;
  const view = new DataView(bytes.buffer, bytes.byteOffset, bytes.byteLength);
  let largura = 0, altura = 0, profundidade = 0, tipoCor = 0, entrelacado = 0;
  const idat: Uint8Array[] = [];
  let offset = 8;
  while (offset + 12 <= bytes.length) {
    const tamanho = view.getUint32(offset);
    if (tamanho > bytes.length - offset - 12) return false;
    const tipo = String.fromCharCode(...bytes.slice(offset + 4, offset + 8));
    const inicio = offset + 8;
    if (tipo === 'IHDR' && tamanho === 13) {
      largura = view.getUint32(inicio);
      altura = view.getUint32(inicio + 4);
      profundidade = bytes[inicio + 8];
      tipoCor = bytes[inicio + 9];
      entrelacado = bytes[inicio + 12];
    } else if (tipo === 'IDAT') {
      idat.push(bytes.slice(inicio, inicio + tamanho));
    } else if (tipo === 'IEND') break;
    offset += tamanho + 12;
  }
  if (!largura || !altura || largura > 1350 || altura > 1350 || profundidade !== 8 || tipoCor !== 6 || entrelacado !== 0 || !idat.length) return false;
  const comprimido = new Uint8Array(idat.reduce((n, parte) => n + parte.length, 0));
  let pos = 0;
  for (const parte of idat) { comprimido.set(parte, pos); pos += parte.length; }
  try {
    const stream = new Blob([comprimido]).stream().pipeThrough(new DecompressionStream('deflate'));
    const bruto = new Uint8Array(await new Response(stream).arrayBuffer());
    const bytesLinha = largura * 4;
    if (bruto.length !== (bytesLinha + 1) * altura) return false;
    let anterior = new Uint8Array(bytesLinha);
    for (let y = 0; y < altura; y++) {
      const inicio = y * (bytesLinha + 1);
      const filtro = bruto[inicio];
      const atual = bruto.slice(inicio + 1, inicio + 1 + bytesLinha);
      if (filtro > 4) return false;
      for (let i = 0; i < bytesLinha; i++) {
        const esquerda = i >= 4 ? atual[i - 4] : 0;
        const acima = anterior[i];
        const canto = i >= 4 ? anterior[i - 4] : 0;
        let previsto = 0;
        if (filtro === 1) previsto = esquerda;
        else if (filtro === 2) previsto = acima;
        else if (filtro === 3) previsto = Math.floor((esquerda + acima) / 2);
        else if (filtro === 4) {
          const p = esquerda + acima - canto;
          const a = Math.abs(p - esquerda), b = Math.abs(p - acima), c = Math.abs(p - canto);
          previsto = a <= b && a <= c ? esquerda : b <= c ? acima : canto;
        }
        atual[i] = (atual[i] + previsto) & 0xff;
        if (i % 4 === 3 && atual[i] < 255) return true;
      }
      anterior = atual;
    }
    return false;
  } catch {
    return false;
  }
}

export function dimensoesImagem(bytes: Uint8Array, mime: string): [number, number] | null {
  let dimensoes: [number, number] | null = null;
  if (mime === 'image/png' && bytes.length >= 24) {
    const view = new DataView(bytes.buffer, bytes.byteOffset, bytes.byteLength);
    dimensoes = [view.getUint32(16), view.getUint32(20)];
  } else if (mime === 'image/jpeg') {
    let i = 2;
    while (i + 7 < bytes.length) {
      if (bytes[i] !== 0xff) { i++; continue; }
      while (bytes[i] === 0xff) i++;
      const marker = bytes[i++];
      if (marker === 0xd8 || marker === 0xd9 || marker === 0x01 || (marker >= 0xd0 && marker <= 0xd7)) continue;
      const tamanho = (bytes[i] << 8) | bytes[i + 1];
      if (tamanho < 2 || i + tamanho > bytes.length) return null;
      if ([0xc0, 0xc1, 0xc2, 0xc3, 0xc5, 0xc6, 0xc7, 0xc9, 0xca, 0xcb, 0xcd, 0xce, 0xcf].includes(marker)) {
        dimensoes = [(bytes[i + 5] << 8) | bytes[i + 6], (bytes[i + 3] << 8) | bytes[i + 4]];
        break;
      }
      i += tamanho;
    }
  }
  if (!dimensoes || dimensoes[0] < 1 || dimensoes[1] < 1 || dimensoes[0] > 1350 || dimensoes[1] > 1350) return null;
  return dimensoes;
}
