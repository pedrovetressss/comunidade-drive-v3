# Experiência 3D · Cinematic Website

- Um mundo contínuo, não widgets: um único canvas em tela cheia hospeda as seções (intro, sobre, portfólio, encerramento); a rolagem percorre uma linha do tempo através do mundo, não move a página.
- Coreografia, não tweens: cada movimento de câmera, mudança de luz e metamorfose de partículas é marcado em quadros-chave numa linha do tempo compartilhada, percorrida pela rolagem suavizada; nada é "ao clicar, animar".
- Hero com partículas de GPU que se condensam numa figura ou no logo, com deriva por ruído e brilho aditivo; densidade por instanciamento e partículas, não por malhas pesadas.
- Direção de arte: uma metáfora só (fundo do mar, espaço profundo, dunas, dentro de uma máquina) comanda paleta, física e som; cerca de 3 cores mais um acento só nos elementos que capturam brilho; fundo quase preto, que é o que faz o bloom ler como luz.
- Tokens: pós-processamento é a identidade — bloom, godrays, grão de filme, vinheta e grade de cor por seção; uma face display para títulos enormes e uma sans limpa para o corpo, carregadas como woff2.
- Rolagem com peso: interpolação suave em torno de 0,08–0,12; movimentos rápidos somam inclinação e alongamento que decaem; som como camada do design — trilha ambiente e loops por seção com crossfade, atrás de um botão SOUND ON/OFF explícito, nunca com autoplay.
- Estrutura: roteiro de 4–6 batidas (uma frase e um evento visual por seção); texto em HTML real sobre o canvas; loader sem pop-in.
- Desempenho: 60 fps em laptop com DPR 2; 30 fps ou mais em celular com qualidade reduzida (menos partículas, sem godrays, DPR 1,5 no máximo); orçamento total de 3–4 MB na primeira pintura.
- Com movimento reduzido: desligue a deriva da câmera e a turbulência das partículas, corte seco entre seções e mantenha o conteúdo legível.
- Não copie código, shaders, modelos, fontes, áudio ou texto do site de referência — estude a técnica e crie tudo original ou licenciado.
