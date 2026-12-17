// Marca: o ÚNICO lugar com o nome, a assinatura e a logo (ARQUITETURA 3.11, C-2P).
// Para trocar o nome no futuro: edite este arquivo e troque o arquivo da logo. Nada mais.
export const MARCA = {
  nome: 'Drive AI',
  nomeCurto: 'Drive AI',
  assinatura: '2P',                                  // só aparece junto da logo
  logo: 'assets/img/logo-2p.webp',                    // caminho a partir da raiz do site (temas escuros)
  logoClaro: 'assets/img/logo-2p-claro.webp',         // a mesma logo em roxo-noite, para o tema Claro
  logoLargura: 252, logoAltura: 165,                  // tamanho real do arquivo (a proporção certa); o -110.webp é a versão leve
  favicon: 'assets/img/favicon-2p.png',
  whatsapp: 'https://wa.me/5561993384308',            // suporte (o checkout é a Cakto)
};

// Prefixo até a raiz do site: '' na landing, '../' dentro de /app/
export const raiz = () => (location.pathname.includes('/app/') ? '../' : '');

// As duas versões da logo; o CSS mostra a do tema
export const logoImg = (altura = 28) => ['logo', 'logoClaro'].map((k) => `<img class="${k === 'logo' ? 'logo-escuro' : 'logo-claro'}" src="${raiz()}${MARCA[k]}" srcset="${raiz()}${MARCA[k].replace('.webp', '-110.webp')} 110w, ${raiz()}${MARCA[k]} 252w" sizes="${Math.round(altura * 252 / 165)}px" alt="${MARCA.assinatura}" width="${MARCA.logoLargura}" height="${MARCA.logoAltura}" style="width:auto;height:${altura}px">`).join('');

export function marcaHTML({ link = '#/inicio', sub = '' } = {}) {
  // Drive AI sem logo 2P (pedido do Pedro, 17/12): só o nome, na fonte de título
  return `<a class="marca-link" href="${link}" aria-label="${MARCA.nome}, início">
    <span><b>${MARCA.nome}</b>${sub ? `<small>${sub}</small>` : ''}</span></a>`;
}
