// GERADO por gerar-formatos-lp.mjs — não editar na mão.
// Registro leve dos formatos premium aprovados pelo Pedro (LP Apple
// grátis; xray, follow-mouse, parallax, veltra, popcorn e sillage Pro
// com a identidade embutida; cardápio preto giz grátis com GSAP+Motion;
// perfil de expert Pro).
// Item 65: este arquivo é o único que entra na partida da função — só os
// hashes e o carregador. O HTML de cada estilo mora em
// formato-<estilo>.ts e só é importado quando aquele estilo é o
// escolhido; chat, posts, motion e clone não pagam os 444 KB dos formatos.
// Para atualizar: aprovar o formato novo e rodar o gerador de novo.
export const HASHES_FORMATOS_LP: Record<string, string> = {
  "apple": 'a333aec9d793c11cad8ad100841842da9c357f00406aebc0229d5b59295ef0a8',
  "xray": '9be5e3079b2502982af46b9307c028de4d929f19d4efba93371c39be4317559b',
  "follow-mouse": 'e5842ff9f0efca577b0c478ad7c6aaab435681bd848f8c27a19b67f7b31ed66f',
  "parallax": 'caa6cc881f36af99367c9e87e5c1f4f0197ead8e9e34324531ca2fc36345b932',
  "cardapio": '74c1ff4573b20d1a556b0fcd8480874da6e6894cdc7aa9d19afd7898afefe15e',
  "perfil-expert": '2f059f1f6bf57476cb4f149baf40adbab8b2def8f486fb666992ce020d470abb',
  "veltra": '76852460ba5f559822234b9558298694dcd3e4fee5956b8d071ba0059c3ada92',
  "popcorn": '5081b33186b79a038212239ce4472c02a7a4fc180cd3dc722b292d42561c9453',
  "sillage": '0cfc744544ee6dadafc1f5528e0ff200069e3058d0ee2af9ba877204caf899d3',
};

const CARREGADORES: Record<string, () => Promise<{ FORMATO: string }>> = {
  "apple": () => import('./formato-apple.ts'),
  "xray": () => import('./formato-xray.ts'),
  "follow-mouse": () => import('./formato-follow-mouse.ts'),
  "parallax": () => import('./formato-parallax.ts'),
  "cardapio": () => import('./formato-cardapio.ts'),
  "perfil-expert": () => import('./formato-perfil-expert.ts'),
  "veltra": () => import('./formato-veltra.ts'),
  "popcorn": () => import('./formato-popcorn.ts'),
  "sillage": () => import('./formato-sillage.ts'),
};

export async function carregarFormato(estilo: string): Promise<string> {
  const carregar = CARREGADORES[estilo];
  if (!carregar) throw new Error('Escolha um estilo de página válido.');
  return (await carregar()).FORMATO;
}
