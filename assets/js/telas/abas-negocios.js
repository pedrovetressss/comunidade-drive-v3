// Abas da área Negócios (pedido do Pedro, 14/12): Negócios é o botão do menu e, dentro,
// cada assunto tem a sua aba. A primeira é Negócios com IA; nenhuma aba repete a entrada
// nem o conteúdo das outras.
import { esc, ic } from '../ui.js?v=202612141830';

const ABAS = [
  { id: 'negocios', rota: '#/negocios', nome: 'Negócios com IA', icone: 'wallet' },
  { id: 'jornadas', rota: '#/negocios/jornadas', nome: 'Jornadas', icone: 'trophy' },
  { id: 'projetos', rota: '#/projetos', nome: 'Projetos prontos', icone: 'package' },
  { id: 'aprenda', rota: '#/1-minuto', nome: 'Aprenda em 1 min', icone: 'timer' },
  { id: 'biblioteca', rota: '#/biblioteca', nome: 'Biblioteca', icone: 'library' },
];

export const abasNegocios = (atual) => `<nav class="abas-negocios" aria-label="Negócios">${ABAS.map((a) =>
  `<a href="${a.rota}" data-aba-negocios="${a.id}"${a.id === atual ? ' aria-current="page"' : ''}>${ic(a.icone)}<span>${esc(a.nome)}</span></a>`).join('')}</nav>`;
