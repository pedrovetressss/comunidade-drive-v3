# Galeria em Túnel 3D · Codrops

- Um corredor de imagens em duas paredes: a rolagem carrega as imagens ao longo dele, sem fim — o giro é contínuo e volta ao início sem salto.
- A câmera voa pelo túnel: as imagens se espalham ao redor de um caminho cujo meio fica livre; o caminho sai reto da câmera e se curva para o lado do ponteiro; segurar o ponteiro voa rápido para frente, com as imagens estriando em direção ao ponto de fuga.
- Direção de arte: galeria branca ou escura com as imagens como protagonistas; moldura discreta com título, créditos e variações em vidro fosco; no celular, a inclinação do aparelho move o ponto de vista.
- Tokens: uma só face tipográfica; fundo escuro com texto claro, ou galeria branca com texto escuro sobre vidro; imagens em WebP 960×1200; espaçamento e curva do túnel ajustáveis por painel de configurações, com os valores alterados guardados no link da página.
- Estrutura: moldura fixa (título, links, variações, crédito); canvas do corredor em tela cheia; 40 imagens por página, em seleção e ordem próprias; indicador de rolagem que some após os primeiros pixels; painel de ajustes no canto superior direito.
- Chegada suave ao abrir: a câmera desliza até o lugar (cerca de 2,4 s) e o ponteiro inicial molda o corredor, até o primeiro movimento real assumir.
- Sem WebGL 2, as imagens ficam numa grade plana comum; com movimento reduzido, o corredor segue a rolagem sem suavização extra.
- Não importe as bibliotecas de animação e rolagem — elas chegam como globais vendadas; não carregue a página por `file://` (módulos não abrem); não edite as bibliotecas vendadas.
