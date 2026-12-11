# Transição ao Rolar · Codrops

- A costura é a borda inferior do hero: uma faixa que atravessa a emenda entre a foto do hero e a página branca, desenhada pela rolagem e parada logo depois que a página para.
- Direção de arte: cada costura encena o estúdio — tinta que escorre, franja que desfia, letras que se formam, curvas de nível, mármore, névoa, craquelado dourado, raízes que bebem as letras, grãos que se assentam, quadrados que desmoronam ou aparas que enrolam; escolha uma só por página.
- Tokens: página clara de papel com foto de hero em luz do dia; a costura usa as cores da própria foto (amostradas dela) e o branco do papel; uma face serifada editorial para o texto da página; a emenda é pintada 2 px além da borda, na cor da página, para não aparecer fio de cabelo no meio da rolagem.
- Comportamento: com progresso 0 a costura não desenha nada — nem uma borda suave no rodapé da tela ao abrir; ela cresce com a rolagem e continua enquanto qualquer parte da faixa estiver visível.
- Estrutura: hero com foto, nome do estúdio e pista de rolagem que some nos primeiros 30 px; introdução com revelação linha a linha; grade de projetos; rodapé com e-mail e créditos.
- A costura nunca desenha sobre texto: sua caixa termina 32 px antes do texto mais baixo do hero e 32 px antes do primeiro texto da página (a única exceção é a costura de raízes, que toca as letras por desenho).
- Sem WebGL 2 ou com movimento reduzido, a borda fica lisa, sem costura; sem JavaScript, o conteúdo completo continua disponível.
- Não desenhe a costura sobre o texto nem deixe linha visível no progresso 0; não invente nomes, estúdios ou projetos — use só os do briefing.
