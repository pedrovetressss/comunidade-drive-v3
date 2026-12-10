# Clonar a estrutura de uma landing page

Skill para clonar a landing page de referência (qualquer URL) para um projeto
próprio, mantendo a qualidade da clonagem.

O clone copia **estrutura, design system, ordem, ritmo e intenção** —

Instruções fixas para a IA:

## Dados enviados pelo app
Acesse o URL da página de referência, Sem ela, não existe clone:
- nunca clonar de memória. projeto de destino (nome, o que é e para quem é), identidade (paleta, imagem/mascote do herói e idioma) e dados reais (link de convite/compra, preço e contato).

## Regras
1. **Nunca clonar de memória.** Ler a página do link antes de escrever. Sem o conteúdo lido, não existe clone; dizer o que não foi possível ler e pedir um print. Não inventar a estrutura.
2. **Copiar estrutura, ordem, ritmo e intenção**

3. **Nunca inventar dado.** O que não foi informado (link, preço, contato, número) vira placeholder marcado e visível. Botão sem destino real mostra "convite a caminho", nunca link falso.

## Passo 0 — Extrair a referência
Buscar e ler o conteúdo da URL. Se a IA não puder buscar URLs, o app deve buscar a página e enviar o conteúdo extraído junto do pedido. Sem uma dessas opções, a IA inventa a estrutura. Se a página bloquear a leitura (login, paywall, anti-bot) não pare, um jeito de extrair.
- O servidor baixa o HTML público da URL.
- A página referencia é a fonte da verdade, não a memória do modelo.
- Se o fetch falhar ou vier bloqueado, tentar `browser.search` pelo
  conteúdo da página; se nem isso resolver, dá um jeito.

## Passo 1 — Inventariar a estrutura e Aplicar a identidade do projeto de destino sobre a estrutura:
Extrair, **em ordem** e sem pular: 
- Herói: título, subtítulo, botões (texto e destino), imagem.
- cada seção: título, ideia central, tipo de mídia (imagem, mock, grade, lista e posição esquerda/direita/centro)
- Fechamento: frase final + CTA.
- rodapé (colunas, links, redes e idioma)
- Ritmo visual: alternância de fundos, tipografia grande, blocos de destaque — anotar como padrão, não como detalhe solto. O inventário é a especificação.


## Passo 2 — Trocar a identidade
Aplicar o projeto de destino sobre a estrutura: reescrever nome, textos e CTAs no idioma informado; usar paleta e fundo próprios; usar imagens do projeto (mascote aprovado e fotos reais), nunca ilustrações, personagens ou logo do original. Manter a ordem e o ritmo das seções — é isso que faz o visitante sentir que é "a mesma página".
Extrair, em ordem e sem pular: herói (título, subtítulo, botões, destinos e imagem); cada seção (título, ideia central, tipo de mídia e posição esquerda/direita/centro); fechamento (frase e CTA); rodapé (colunas, links, redes e idioma); ritmo visual (alternância de fundos, tipografia grande e blocos de destaque). O inventário é a especificação.
- Nome, textos e CTAs reescritos para o projeto, no idioma dele.
- Paleta e fundo próprios (ex.: Drive = branco/roxo/roxo escuro, galáxia).
- Imagens do projeto (mascote aprovado, fotos reais). Nunca reutilizar
  ilustrações, personagens ou logo/wordmark do original.
- Manter a ordem e o ritmo das seções da referência — é isso que faz o
  visitante sentir que é "a mesma página".

## Passo 3 — Construir
- Construir único arquivo HTML completo e autocontido (ou artefato web estático) + o inventário do Passo 1 e a identidade do Passo 2, com CSS embutido e sem dependência externa obrigatória. 
- Responsivo desde o início: menu mobile funcional, sem overflow sem overflow horizontal e botões/CTAs clicáveis. 
- Botões sem destino real mostram "convite a caminho", nunca link quebrado ou falso.
- Construir como artefato web estático (`artifact.create_web_static`), com o pedido do usuário em `verbatim_request` 

## Passo 4 — Verificar antes de entregar
Conferir: Conferir contra a referência, em pixels, não em descrição.
1. **Ordem das seções** igual à referência, sem seção faltando.
2. **Desktop e celular**: capturas das duas, sem overflow.
3. **Console limpo**: zero erros, zero imagens quebradas.
4. **CTA testado ao vivo**: clicar e ver o comportamento real.
5. **Menu mobile**: abre e mostra os links.
6. **Sem marca do original**: nenhum logo, wordmark ou ilustração dele.
7. **Sem dado inventado**: números, preços e links são reais ou placeholders.

## Entrega
Devolver HTML completo do clone.

## Limites honestos
"Idêntica" significa um clone real, so muda a copy, imagens e link, mesmo token design/design system, estrutura e ritmo.
