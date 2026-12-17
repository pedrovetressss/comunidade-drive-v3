# Design system da LP 2.0 (teste) da Comunidade Drive

Cara nova da landing page, em rota de teste `/v2-teste/`, sem substituir a
oficial. Stack: React + Vite + Tailwind CSS v4 + shadcn/ui + Magic UI.
Copy, ordem das seções, preços, garantia e links reais são os da oficial
(`index.html`, `assets/js/landing.js`, `data/planos.json`).

## 1. Tema e atmosfera

Editorial claro, de empresário: papel quente, tinta noite, roxo da marca
como cor de título e ação secundária, lima só no botão principal e no
destaque sobre fundo escuro. Sem aurora, sem gradiente roxo-azulado, sem
card dentro de card, sem emoji, sem linha lateral vertical, sem pontinhos
decorativos, sem WhatsApp flutuante. As artes atuais entram menores, em
lista e grade com divisória, com tratamento `saturate(0.82) contrast(1.04)`
para perder o clima teen/gamer; a arte grande do hero saiu e entrou a tela
real do app.

## 2. Cores e papéis

| Token | Valor | Papel |
| --- | --- | --- |
| `--background` | `#faf8f4` | papel da página |
| `--foreground` | `#1b0039` | tinta (noite da marca) |
| `--secondary` | `#500397` | roxo da marca: título em destaque, links |
| `--primary` | `#dfff3f` | lima da marca: só ação principal |
| `--muted-foreground` | `#4c3a66` | texto de apoio |
| `--border` | `#e0d4f2` | divisória |
| `--noite` | `#160338` | fundo da jornada e do plano anual |
| `--lilas` | `#d9c6ff` | apoio sobre noite |

Contraste medido com chroma.js (`npm run cores`, `tools/auditoria-cores.mjs`):
tinta/papel 17,91:1, apoio/papel 9,41:1, roxo/papel 10,99:1,
noite/lima 16,74:1, branco/roxo 11,66:1, branco/noite 19,02:1,
lilás/noite 12,20:1, lima/noite 16,77:1 — todos AAA.

## 3. Tipografia

Bricolage Grotesque 700/800 nos títulos, DM Sans no texto — os mesmos
arquivos woff2 da oficial, copiados para `public/fonts/`. Hero 68px
desktop / 40px mobile; título de seção 48/32; corpo 16–18px.

## 4. Componentes

shadcn/ui copiado para o projeto pelo CLI oficial (`button`, `badge`,
`accordion`, `separator` em `src/components/ui/`), tema em variáveis CSS
no formato que o tweakcn exporta. Magic UI: `marquee` em
`src/components/magicui/`, instalado pelo registry `@magicui` — é a faixa
de números (13 jornadas · 38 ilhas · 129 etapas…). Ícones Lucide
(`lucide-react`), traço padrão, `currentColor`, zero emoji. Um nível de
superfície por seção: dentro de grade, divisória fina, não outro card.

## 5. Layout

Container 1180px, respiro lateral 24px. Seção 96px desktop / 64px mobile.
Leitura à esquerda; centro só no objeto (final, perguntas). Espaçamento na
escala de 4 do Tailwind; sombra e raio vindos do Open Props
(`--shadow-2/3/4`, importado em `src/index.css` junto de sizes, borders e
easings).

## 6. Profundidade

Plano, com divisória. Sombra só no objeto que flutua de verdade: celular
do hero, vídeo, plano anual, botão principal.

## 7. Faça / não faça

Faça: lima só na ação; roxo no destaque de título; lista com divisória;
arte com tratamento dessaturado; número grande como prova (13/38/129).
Não faça: gradiente roxo-azulado, aurora, card dentro de card, ícone em
caixa arredondada sobre título, estrela decorativa, selo neon competindo
com o botão, linha lateral vertical, pontinhos, WhatsApp flutuante.

## 8. Responsivo

Mobile primeiro: 390px sem rolagem horizontal (medido: 0px), grade vira
lista, hero empilha texto → botões → números → celular. Desktop 1440px
sem rolagem horizontal (medido: 0px). `prefers-reduced-motion` para a
faixa de números.

## 9. Registro das ferramentas (auditoria e execução, 2026-12-17)

Cada ferramenta foi auditada antes (README/licença/scripts no npm ou no
GitHub) e instalada com `--ignore-scripts`. Nada de `curl | bash`.

1. **Dembrandt 0.48.0** (MIT, CLI que renderiza o site com Playwright e
   extrai tokens do DOM). Instalado como devDependency e **executado**
   contra a LP oficial servida localmente (o mesmo código do ar), via
   Chromium da máquina por CDP (`BROWSER_CDP_ENDPOINT`), com `--wcag
   --save-output`. Saída: 9 cores, 53 variáveis de cor, 26 estilos de
   texto, 15 breakpoints; pares WCAG AAA (branco/fundo 20,66:1,
   lilás/fundo 13,25:1, noite/lima 15,49:1); confirmou os vícios da
   oficial (gradientes radiais em série, dois limas `#c8f31d` e
   `#dfff3f`). Na primeira tentativa o download do Chromium próprio
   estourou o timeout de 30s do CDN do Playwright; por isso o CDP.
2. **tweakcn** (editor visual de tema shadcn/ui, Apache-2.0, app Next.js
   hospedado). Não instalável como biblioteca: o pacote npm `tweakcn`
   é de outro autor (atalho de `shadcn-vue`) e **não** foi instalado.
   O que entrou de verdade: o tema da 2.0 está escrito no formato de
   variáveis CSS que o tweakcn exporta para shadcn/ui (`:root` em
   `src/index.css`), pronto para colar no editor e ajustar visualmente.
3. **Impeccable 4.13.16** (Apache-2.0, detector de vícios de IA).
   Instalado e **executado**: `impeccable detect src/App.tsx
   src/index.css` — 2 arquivos varridos, nenhum achado (o próprio
   detector avisa que regras de página parseada não rodam em arquivo).
   O scan por URL não subiu nesta máquina: ele lança o Chromium sem as
   flags que este ambiente exige (`Hatch WebGL domain policy is
   required for browser startup`), mesmo com `IMPECCABLE_BROWSER`
   apontado. Registrado como limite, não como aprovação.
4. **awesome-design-md** (VoltAgent, MIT; coleção de `DESIGN.md` de
   marcas reais). Clonado raso só para leitura de estrutura: este
   documento segue as 9 seções do formato. Nenhum arquivo, token ou
   identidade de marca de terceiro foi copiado.
5. **shadcn/ui** (MIT). CLI oficial 4.24.1 instalado e **executado**:
   `shadcn add button badge accordion separator` criou os 4 componentes
   em `src/components/ui/` e instalou as dependências Radix.
6. **Magic UI** (MIT, registry). **Executado** via
   `shadcn add @magicui/marquee`: criou o componente (movido para
   `src/components/magicui/marquee.tsx`); a atualização automática do
   CSS falhou porque `src/index.css` ainda não existia, então os
   keyframes do marquee foram escritos à mão no tema. É a faixa de
   números da seção Teste agora.
7. **Open Props 1.7.23** (MIT). Instalado e **usado de verdade**:
   `sizes`, `shadows`, `borders` e `easings` importados em
   `src/index.css`; as sombras da página são `var(--shadow-2/3/4)`.
8. **Lucide** (`lucide-react` 1.93.0, ISC). Instalado e usado em todos
   os ícones da página (seta, check, escudo, play, recompensas).
9. **chroma.js 3.3.0** (BSD-3/Apache-2.0). Instalado e **executado** em
   `tools/auditoria-cores.mjs` (`npm run cores`): contraste WCAG de
   todos os pares (seção 2) e escala LCH do roxo
   `#f6f1ff #a281cf #500397 #2f0966 #160338`.
10. **Leonardo** (`@adobe/leonardo-contrast-colors` 1.1.0, Apache-2.0 —
    o pacote oficial da Adobe, não só a ferramenta web). Instalado e
    **executado** no mesmo script: roxo por contraste alvo sobre o
    papel — 3:1 `#a57eca`, 4,5:1 `#8c59bb`, 7:1 `#7132ab`,
    10:1 `#560c9b`. O roxo da marca `#500397` mede 10,99:1, acima do
    alvo de 10:1, e foi mantido.

## Como rebuildar e publicar

```bash
cd lp-v2
npm install --ignore-scripts
npm run build        # gera ../v2-teste/ (base /comunidade-drive-v3/v2-teste/)
npm run cores        # auditoria de contraste
```

O build publicado fica versionado em `v2-teste/` na raiz do repo, porque o
GitHub Pages serve o repo como está. Mudou o fonte em `lp-v2/`, rode o
build e commite os dois juntos. Prints por seção:
`node tools/prints.mjs <url> <destino>` (Chromium com remote-debugging
em 127.0.0.1:9223).
