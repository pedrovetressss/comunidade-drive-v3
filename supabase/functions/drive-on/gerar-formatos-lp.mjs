// Gera os módulos dos formatos aprovados pelo Pedro, um por estilo.
//
// Por que embutir: o deploy da função drive-on (helper supabase.py) manda
// RUNTIME_FILES + static_patterns ["*.md", "*.css", "*.js", "*.json"] —
// .html não entra. O formato aprovado vira string num módulo .ts.
// Item 65: antes os formatos moravam num módulo só de 444 KB, carregado
// em toda partida da função (chat, posts, motion e clone pagavam o peso
// sem usar). Agora cada estilo é um arquivo formato-<estilo>.ts e o
// registro formatos-lp.ts só traz os hashes e o import dinâmico do estilo
// escolhido. A cópia é fiel: o sha256 de cada arquivo de origem vai no
// cabeçalho do módulo do estilo e no registro, e o teste pacote-g.test.ts
// confere o hash do HTML embutido contra o registro.
//
// Uso: node gerar-formatos-lp.mjs [pasta-dos-formatos]
// Padrão: ../../../../formatos-lp (a pasta de julgamento, fora do repo).
import { createHash } from 'node:crypto';
import { readFileSync, writeFileSync } from 'node:fs';
import { dirname, join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

const aqui = dirname(fileURLToPath(import.meta.url));
const origem = resolve(process.argv[2] || join(aqui, '../../../../formatos-lp'));
const ESTILOS = ['apple', 'xray', 'follow-mouse', 'parallax', 'cardapio', 'perfil-expert', 'veltra', 'popcorn', 'sillage'];

const hashes = {};
for (const estilo of ESTILOS) {
  const arquivo = join(origem, `formato-${estilo}.html`);
  const html = readFileSync(arquivo, 'utf8');
  const sha = createHash('sha256').update(html).digest('hex');
  hashes[estilo] = sha;
  const modulo = `// GERADO por gerar-formatos-lp.mjs — não editar na mão.
// Formato premium aprovado pelo Pedro, estilo ${estilo}.
// Cópia fiel de formato-${estilo}.html (sha256:${sha}, ${html.length} caracteres).
// Carregado só quando este estilo é o escolhido (item 65).
export const FORMATO = ${JSON.stringify(html)};
`;
  writeFileSync(join(aqui, `formato-${estilo}.ts`), modulo);
  console.log(`formato-${estilo}.ts gerado (${modulo.length} caracteres, sha256:${sha.slice(0, 12)}…)`);
}

const registro = `// GERADO por gerar-formatos-lp.mjs — não editar na mão.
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
${ESTILOS.map((estilo) => `  ${JSON.stringify(estilo)}: '${hashes[estilo]}',`).join('\n')}
};

const CARREGADORES: Record<string, () => Promise<{ FORMATO: string }>> = {
${ESTILOS.map((estilo) => `  ${JSON.stringify(estilo)}: () => import('./formato-${estilo}.ts'),`).join('\n')}
};

export async function carregarFormato(estilo: string): Promise<string> {
  const carregar = CARREGADORES[estilo];
  if (!carregar) throw new Error('Escolha um estilo de página válido.');
  return (await carregar()).FORMATO;
}
`;
writeFileSync(join(aqui, 'formatos-lp.ts'), registro);
console.log(`formatos-lp.ts gerado de ${origem} (${registro.length} caracteres)`);
