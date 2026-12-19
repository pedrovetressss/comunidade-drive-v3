# Design system da LP da Comunidade Drive

Documento do sistema visual da landing page, extraído da página publicada
(PR #215) e aplicado na prévia de 2026-12-17. Implementação:
`assets/css/tema-drive.css`, carregado depois de `landing-v3.min.css`.
Identidade, copy e ordem das seções não mudam; o sistema organiza o que
já existe.

## Tokens extraídos da LP atual

- Fontes: Bricolage Grotesque 700/800 nos títulos, DM Sans 400/500/700
  no texto, servidas pelo próprio site (`assets/css/tokens.css`).
- Cores de marca: roxo `#500397`, noite `#26004F`, tela `#1b0039`,
  lilás `#C9A8FF`, gelo `#F6F1FF`, lima `#dfff3f`.
- Escala tipográfica desktop aprovada: 72/48/32/20/18/16/15/12, botão 17.
- Container: 1180px, respiro lateral 24px; unidade da jornada 1120px.
- Ícones: Tabler outline, um conjunto só (`assets/js/icones.js`).

## Vícios de "cara de IA" encontrados na auditoria

1. Fundo com aurora radial roxo-azulada fixa atrás da página inteira,
   mais gradiente roxo-azulado no painel "Por dentro".
2. Três limas diferentes na mesma página: `#c8f31d` (36 usos),
   `#dfff3f` (token da marca) e `#c8f53c` (play do vídeo).
3. Card dentro de card: unidade da jornada com cards de jornada dentro,
   planos com card externo e cards de preço dentro, degraus de nível
   em caixa dentro da unidade, recompensas em bloco dentro do painel.
4. Raio sem escala: 999, 44, 34, 28, 24, 18, 16, 14, 12, 10 na mesma página.
5. Espaçamento fora da escala de 4 em vários pontos (7px, 10px, 14px,
   18px, 22px, 26px, 30px).
6. Selo da Season com estrela decorativa e bloco lima neon; tags e
   selos competindo com o botão principal.
7. Superfícies roxas quase iguais sem função distinta (`#200548`,
   `#150036`, `#1d0450`, `#0d0226`, `#16002e`).

## Sistema aplicado

### Cor (paleta derivada da principal `#500397`, sem azul novo)

| Token | Valor | Uso |
| --- | --- | --- |
| `--tema-fundo` | `#0b021d` | fundo da página, sólido |
| `--tema-painel` | `#12022e` | unidade da jornada, por dentro |
| `--tema-superficie` | `#160338` | card |
| `--tema-superficie-2` | `#1e0550` | hover/destaque |
| `--tema-roxo` | `#500397` | primária, cabeça do nível 2 |
| `--tema-noite` | `#1b0039` | texto sobre lima, cabeça do nível 3 |
| `--tema-lima` | `#dfff3f` | ação e destaque, um só |
| `--tema-texto` | `#ffffff` | título e texto forte |
| `--tema-texto-2` | `#d9c6ff` | texto de apoio |
| `--tema-texto-3` | `#c4aef2` | legenda e meta |
| `--tema-borda` | lilás 16% | divisória e contorno de card |

Contraste conferido (WCAG): branco/fundo 20,2:1; apoio/fundo 13,0:1;
legenda/fundo 10,3:1; lima/fundo 17,8:1; noite/lima 16,7:1;
branco/roxo 11,7:1; apoio/card 12,2:1. Todos acima de AA.

### Espaçamento, raio, ícone

- Espaçamento só na escala de 4: 4, 8, 12, 16, 20, 24, 32, 40, 48, 64, 96.
  Seção: 96px desktop, 64px mobile. Grupo: 32px. Item: 16px.
- Raio só em três tamanhos e pílula: 12 (botão de card, miniatura),
  16 (card), 24 (painel, vídeo, unidade), 999 (hero, final, selo).
- Ícone Tabler outline, traço 1,75, sem emoji nem glifo decorativo.
- Lima só na ação principal e no destaque de título; selo e tag são
  contorno fino, não bloco neon.
- Um nível de card por seção: dentro de painel, item é linha de lista
  com divisória, não outro card.

## O que não muda

Copy, ordem das seções, hero como gancho, artes, glossário aprovado
(jornada, ilha, etapa, método do mês, recompensa, progresso,
certificado), sem linha lateral vertical, sem pontinhos, sem botão
de WhatsApp. Única alteração de texto visível: saiu a estrela
decorativa do selo "Season de dezembro".

## Registro das ferramentas do método (2026-12-17)

README/docs oficiais das 10 ferramentas foram lidos antes de aplicar.
Nenhuma ferramenta de terceiro foi instalada ou executada nesta prévia:
a LP é HTML/CSS/JS vanilla, sem React/Tailwind, e rodar script de
terceiro exige auditoria de segurança própria. O que entrou foi o
princípio de cada uma, adaptado; abaixo, o que é referência adaptada
e o motivo, sem inventar uso que não aconteceu.

1. **Dembrandt** (CLI/MCP que renderiza o site com Playwright e extrai
   tokens de cor, fonte, espaçamento, raio e sombra do DOM). Não
   executado: instalar via npm baixa Chromium e roda código de
   terceiro. Adaptado: a extração foi feita do código e da página
   renderizada da LP, e os tokens reais estão documentados acima.
2. **tweakcn** (editor visual de tema shadcn/ui: variáveis CSS de
   cor, fonte, raio e sombra com prévia ao vivo). Não usado: ele
   gera tema para projeto shadcn/React. Adaptado: uma camada única
   de tema em variáveis CSS (`tema-drive.css`) sobre os componentes
   existentes, que é o mesmo princípio.
3. **Impeccable** (skill/vocabulário de design para agentes, com
   detector de vícios de IA: gradiente roxo-azulado, card dentro de
   card, ícone em caixa arredondada, padding apertado). Não
   instalado nem rodado. Adaptado: a lista de vícios virou a
   auditoria seção por seção registrada acima.
4. **awesome-design-md** (coleção de `DESIGN.md` que documentam o
   sistema visual de marcas reais para o agente seguir). Nenhum
   arquivo copiado: são extrações de terceiros, sem licença para
   clonar marca. Adaptado: este documento é o `DESIGN.md` próprio
   da Drive, com tokens, regras e proibições.
5. **shadcn/ui** (componentes copiados para dentro do projeto, tema
   em variáveis CSS; exige React + Tailwind). Não instalado:
   migrar a LP vanilla para React/Tailwind numa prévia é risco e
   peso sem necessidade. Adaptado: componente refinado, um raio,
   um espaçamento, foco visível acessível.
6. **Magic UI** (componentes animados React/Tailwind/shadcn, via
   registry: marquee, bento, shimmer button; exige React 18/19,
   Tailwind e pacote Motion). Não instalado pelo mesmo motivo.
   Adaptado: só o refinamento sem poluição — a LP já tem marquee
   de números e movimento próprio; nenhum efeito novo entrou.
7. **Open Props** (variáveis CSS prontas de tamanho, cor, sombra,
   raio e tipografia, sem build; `npm install open-props` ou CDN).
   Não importado: trazer a biblioteca inteira para usar meia dúzia
   de valores é peso morto, e CDN é dependência externa nova.
   Adaptado: tokens nomeados em `:root`, escala de espaçamento e
   raio fechada, no mesmo espírito.
8. **Lucide** (ícones de traço 24x24, stroke 2, pontas redondas,
   `currentColor`). Não instalado: a LP já usa Tabler outline, que
   é o mesmo desenho (24x24, traço, ponta redonda); trocar o
   conjunto seria churn sem ganho visual. Adaptado: traço único
   1,75 em todos os ícones da LP, zero emoji.
9. **chroma.js** (biblioteca JS de cor: escalas em LCH/Lab, mistura,
   `chroma.contrast()` WCAG). Não instalada nem executada.
   Adaptado: paleta derivada da cor principal e contraste WCAG
   calculado e registrado acima, todos acima de AA.
10. **Leonardo** (Adobe; gera paleta por razão de contraste alvo a
    partir de cores-chave, pacote `@adobe/leonardo-contrast-colors`).
    Não instalado nem executado. Adaptado: o critério — cada cor de
    texto escolhida pelo contraste contra o fundo onde ela vive,
    não pelo olho.

## Pacote aprovado aplicado (2026-12-17)

Itens aprovados pelo Pedro a partir da LP 2.0 teste (`/v2-teste/`),
adaptados à identidade escura da oficial. Implementação na camada
`assets/css/tema-drive.css` (carregada minificada, depois de
`landing-v3.min.css`), nomes no HTML/JS/`data/planos.json`.

- **Item 1 mantido:** um lima só (`--tema-lima`) e fundo sólido
  (`--tema-fundo`), sem reverter o PR #216.
- **Item 2, sem card dentro de card:** dentro de painel/unidade, item
  é linha de lista com divisória (`--tema-borda`), nunca outro card.
  Vale para minimapa dos 3 níveis, jornadas do nível 1, recompensas
  e método da Season, etapas do Harness, degraus dos níveis e itens
  dos planos. Card só num nível: geradores, projetos, mensal/anual
  dos planos e o painel da unidade/por dentro.
- **Item 5, ação fixa na rolagem:** barra fixa embaixo
  (`.lp-acao-fixa`, pílula no desktop, largura total no mobile com
  `safe-area-inset-bottom`), com "Testar grátis agora" + "Entrar".
  Sem CTA no topo: o topo segue só marca + Entrar e some ao rolar.
  A barra só aparece onde falta saída: some quando hero, planos,
  perguntas ou final estão na tela e quando o gerador está aberto
  (IntersectionObserver + MutationObserver em `landing.js`).
- **Item 6, marquee e ícones:** faixa de números sem pontinhos,
  item em Bricolage com barra `/` lima entre itens, divisória em
  cima e embaixo, pausa com `prefers-reduced-motion`. Ícone num
  conjunto só (Tabler outline) e num traço só: `stroke-width: 1.75`
  em `svg.ic` (a regra antiga `.ic svg` não pegava, `.ic` é o svg).
  Sem glifo de texto como ícone (garantias do final sem "✓").
- **Item 7, sistema documentado:** este documento + tokens em
  `:root` de `tema-drive.css`. Contraste conferido de novo para os
  pares do pacote (WCAG, cálculo a partir dos hex dos tokens):
  branco/painel 19,6:1; lima/painel 17,2:1; noite/lima 16,7:1;
  apoio/painel 12,5:1; apoio/card 12,2:1; legenda/painel 9,9:1;
  branco/roxo 11,7:1. Todos acima de AA (4,5:1 texto, 3:1 grande).
- **Item 9, perguntas:** título fixo (`position: sticky`) na coluna
  da esquerda no desktop (380px + lista), com subtítulo e CTA
  "Testar grátis agora" ao lado da lista; no mobile, título,
  subtítulo e CTA empilham antes da lista. Lista com divisória em
  cima e entre itens.
- **Item 11, nomes:** comunidade/app é **Drive AI**; o nome do
  acesso é **Acesso Pro** (nunca "Pro" solto nem "Acesso Premium"
  na LP). Aplicado em título/OG/descrição, hero, vídeo, jornada,
  por dentro, rodapé, recompensas, selos das etapas do Harness,
  oferta pós-geração, limite do gerador, nome e perguntas dos
  planos (`data/planos.json` + resumo regenerado). O certificado virou "Certificado Oficial Drive AI" por
  decisão do Pedro em 2026-12-17. Textos só do app em
  `planos.json` (linha, comparativo, bem-vindo) e `MARCA.nome`
  ficaram fora: o pacote é da LP oficial.

Rejeitados e não aplicados: abas interativas no por dentro,
mini-interface nos geradores, planos em 2 colunas, final com
2 CTAs, capa nova do vídeo, fundo claro editorial, gerador levando
ao cadastro (gerar inline continua) e tirar a arte do hero.
Sem linha lateral, sem pontinhos, sem WhatsApp flutuante.

## App inteiro nos modos Claro e Escuro (2026-12-18)

Pedro aprovou o piloto de Início, Jornada e Negócios e mandou aplicar no
app inteiro. Implementação: camada final de `assets/css/v3.css`, escopada
em `html[data-tema="claro"|"escuro"] body:not(.lp)`, mais ajustes pontuais
nos CSS de cada tela. LP e tema Marca não mudam.

- Claro: fundo `#f2f2f5`, card branco, ação roxa e ativo do menu em roxo
  bem claro com texto/ícone roxos.
- Escuro: fundo `#0f0f13`, card `#1a1a21`, ação e ativo do menu em lima
  com texto noite.
- Componentes grandes, raio 20–28 nos cards, sombra macia, botões em
  pílula, filtros/abas segmentados e menu inferior flutuante no mobile.
- Os 4 cards grandes das ferramentas no Início ficam como antes do piloto;
  só o design ao redor muda. Subtítulo da jornada no card da etapa saiu.
- Função, copy, rotas, progresso e gamificação não mudam nesta camada.
