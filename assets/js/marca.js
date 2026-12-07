// Marca: o ÚNICO lugar com o nome, a assinatura e a logo (ARQUITETURA 3.11, C-2P).
// Para trocar o nome no futuro: edite este arquivo e troque o arquivo da logo. Nada mais.
export const MARCA = {
  nome: 'Comunidade DRIVE',
  nomeCurto: 'DRIVE',
  assinatura: '2P',                                  // só aparece junto da logo
  logo: 'assets/img/logo-2p.webp',                    // caminho a partir da raiz do site (temas escuros)
  logoClaro: 'assets/img/logo-2p-claro.webp',         // a mesma logo em roxo-noite, para o tema Claro
  logoLargura: 48, logoAltura: 29,
  favicon: 'assets/img/favicon-2p.png',
  whatsapp: 'https://wa.me/5561993384308',            // suporte (o checkout é a Cakto)
  diagnostico: 'https://pedrovetressss.github.io/metododrivev3/#diag', // "Diagnóstico gratuito" (rodapé e Perfil)
};

// Prefixo até a raiz do site: '' na landing, '../' dentro de /app/
export const raiz = () => (location.pathname.includes('/app/') ? '../' : '');

// As duas versões da logo; o CSS mostra a do tema
export const logoImg = (altura = 28) => ['logo', 'logoClaro'].map((k) => `<img class="${k === 'logo' ? 'logo-escuro' : 'logo-claro'}" src="${raiz()}${MARCA[k]}" alt="${MARCA.assinatura}" width="${MARCA.logoLargura}" height="${MARCA.logoAltura}" style="width:auto;height:${altura}px">`).join('');

export function marcaHTML({ link = '#/inicio', sub = '' } = {}) {
  return `<a class="marca-link" href="${link}" aria-label="${MARCA.nome}, início">
    ${logoImg(28)}
    <span><b>${MARCA.nome}</b>${sub ? `<small>${sub}</small>` : ''}</span></a>`;
}
