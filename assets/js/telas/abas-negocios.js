// Abas da área Negócios (pedido do Pedro, 14/12): Negócios é o botão do menu e, dentro,
// cada assunto tem a sua aba. A primeira é Negócios com IA; nenhuma aba repete a entrada
// nem o conteúdo das outras.
import { esc, ic } from '../ui.js?v=202612231400';

const ABAS = [
  { id: 'biblioteca', rota: '#/biblioteca', nome: 'Biblioteca', icone: 'library', acesso: 'Grátis' },
  { id: 'aprenda', rota: '#/1-minuto', nome: 'Aprenda em 1 min', icone: 'timer', acesso: 'Grátis' },
  { id: 'negocios', rota: '#/negocios', nome: 'Negócios com IA', icone: 'wallet', acesso: 'Pro' },
  { id: 'projetos', rota: '#/projetos', nome: 'Projetos prontos', icone: 'package', acesso: 'Pro' },
];

export const abasNegocios = (atual) => `<nav class="abas-negocios" aria-label="Negócios">${ABAS.map((a) =>
  `<a href="${a.rota}" data-aba-negocios="${a.id}"${a.id === atual ? ' aria-current="page"' : ''}><span class="aba-pill ${a.acesso === 'Pro' ? 'pro' : 'gratis'}">${esc(a.acesso)}</span>${ic(a.icone)}<span>${esc(a.nome)}</span></a>`).join('')}</nav>`;
