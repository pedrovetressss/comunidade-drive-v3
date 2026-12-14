// Gera formatos-lp.ts a partir dos formatos aprovados pelo Pedro.
//
// Por que embutir: o deploy da função drive-on (helper supabase.py) manda
// RUNTIME_FILES + static_patterns ["*.md", "*.css", "*.js", "*.json"] —
// .html não entra. O formato aprovado vira string num módulo .ts, como já
// acontece com modulos-lp.ts. A cópia é fiel: o sha256 de cada arquivo de
// origem vai no cabeçalho do módulo gerado, para conferir sem abrir os dois.
//
// Uso: node gerar-formatos-lp.mjs [pasta-dos-formatos]
// Padrão: ../../../../formatos-lp (a pasta de julgamento, fora do repo).
import { createHash } from 'node:crypto';
import { readFileSync, writeFileSync } from 'node:fs';
import { dirname, join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

const aqui = dirname(fileURLToPath(import.meta.url));
const origem = resolve(process.argv[2] || join(aqui, '../../../../formatos-lp'));
const ESTILOS = ['apple', 'xray', 'follow-mouse', 'parallax', 'cardapio', 'perfil-expert'];

const partes = [];
const hashes = [];
for (const estilo of ESTILOS) {
  const arquivo = join(origem, `formato-${estilo}.html`);
  const html = readFileSync(arquivo, 'utf8');
  const sha = createHash('sha256').update(html).digest('hex');
  hashes.push(`// - formato-${estilo}.html  sha256:${sha}  (${html.length} caracteres)`);
  partes.push(`  ${JSON.stringify(estilo)}: ${JSON.stringify(html)},`);
}

const modulo = `// GERADO por gerar-formatos-lp.mjs — não editar na mão.
// Formatos premium aprovados pelo Pedro (LP Apple grátis; xray,
// follow-mouse e parallax Pro com o efeito-identidade embutido;
// cardápio grátis com GSAP+Motion; perfil de expert Pro).
// Cópia fiel dos arquivos de origem:
${hashes.join('\n')}
// Para atualizar: aprovar o formato novo e rodar o gerador de novo.
export const FORMATOS_LP: Record<string, string> = {
${partes.join('\n')}
};
`;

writeFileSync(join(aqui, 'formatos-lp.ts'), modulo);
console.log(`formatos-lp.ts gerado de ${origem} (${modulo.length} caracteres)`);
