// GERADO por gerar-formatos-lp.mjs — não editar na mão.
// Registro leve dos formatos premium aprovados pelo Pedro (LP Apple
// grátis; xray, follow-mouse e parallax Pro com o efeito-identidade
// embutido; cardápio grátis com GSAP+Motion; perfil de expert Pro).
// Item 65: este arquivo é o único que entra na partida da função — só os
// hashes e o carregador. O HTML de cada estilo mora em
// formato-<estilo>.ts e só é importado quando aquele estilo é o
// escolhido; chat, posts, motion e clone não pagam os 444 KB dos formatos.
// Para atualizar: aprovar o formato novo e rodar o gerador de novo.
export const HASHES_FORMATOS_LP: Record<string, string> = {
  "apple": 'a6e839f5856ec46fdbe7fbadd3c3a56c43e3eb80548348c230c5e58654c87066',
  "xray": '9be5e3079b2502982af46b9307c028de4d929f19d4efba93371c39be4317559b',
  "follow-mouse": 'e5842ff9f0efca577b0c478ad7c6aaab435681bd848f8c27a19b67f7b31ed66f',
  "parallax": 'caa6cc881f36af99367c9e87e5c1f4f0197ead8e9e34324531ca2fc36345b932',
  "cardapio": '169237a61c5e7cc08a11e7ef5228fb2a5c62ebe6f88d5506ae9cfccb217585f0',
  "perfil-expert": '2f059f1f6bf57476cb4f149baf40adbab8b2def8f486fb666992ce020d470abb',
};

const CARREGADORES: Record<string, () => Promise<{ FORMATO: string }>> = {
  "apple": () => import('./formato-apple.ts'),
  "xray": () => import('./formato-xray.ts'),
  "follow-mouse": () => import('./formato-follow-mouse.ts'),
  "parallax": () => import('./formato-parallax.ts'),
  "cardapio": () => import('./formato-cardapio.ts'),
  "perfil-expert": () => import('./formato-perfil-expert.ts'),
};

export async function carregarFormato(estilo: string): Promise<string> {
  const carregar = CARREGADORES[estilo];
  if (!carregar) throw new Error('Escolha um estilo de página válido.');
  return (await carregar()).FORMATO;
}
