// Marca: o ÚNICO lugar com o nome e o favicon.
// Para trocar o nome no futuro: edite este arquivo. Nada mais.
export const MARCA = {
  nome: 'Drive AI',
  nomeCurto: 'Drive AI',
  favicon: 'assets/img/favicon-drive-ai.png',
  whatsapp: 'https://wa.me/5561993384308',            // suporte (o checkout é a Cakto)
};

// Prefixo até a raiz do site: '' na landing, '../' dentro de /app/
export const raiz = () => (location.pathname.includes('/app/') ? '../' : '');

export function marcaHTML({ link = '#/inicio', sub = '' } = {}) {
  // Drive AI: só o nome, na fonte de título, sem logo
  return `<a class="marca-link" href="${link}" aria-label="${MARCA.nome}, início">
    <span><b>${MARCA.nome}</b>${sub ? `<small>${sub}</small>` : ''}</span></a>`;
}
