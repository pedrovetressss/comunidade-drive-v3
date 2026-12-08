// Salvos (Ajustes 3, 1.4): o que a pessoa guardou com o marcador no canto dos cards, o mais novo primeiro.
// A lista vem do banco (salvos_v3, cada um vê só os seus); tirar daqui também tira do card.
import { esc, ic, data } from '../ui.js?v=202612080327';
import * as C from '../conta.js?v=202612080327';
import { botaoSalvar } from './forbia.js?v=202612080327';

const TIPOS = {
  mapa: ['map', 'Mapa'], etapa: ['list-checks', 'Etapa'], eng_etapa: ['graduation-cap', 'Etapa da Engenharia de IA'], engenharia: ['graduation-cap', 'Curso'],
  guia: ['book-open', 'Guia'], projeto: ['package', 'Projeto pronto'], ferramenta: ['library', 'Ferramenta da Biblioteca'],
  renda: ['wallet', 'Renda com IA'], insight: ['timer', 'Aprenda em 1 min'],
};

export async function salvos() {
  const lista = C.E.salvos || [];
  const linha = (s) => {
    const [icone, rotulo] = TIPOS[s.tipo] || ['bookmark', 'Conteúdo'];
    return `<li class="card salvo-linha"><a href="${esc(s.href)}">${ic(icone, 'g')}<span><b>${esc(s.titulo)}</b><small>${esc(rotulo)} · salvo em ${esc(data(s.criado_em))}</small></span>${ic('chevron-right')}</a>
      ${botaoSalvar(s)}</li>`;
  };
  return {
    titulo: 'Salvos',
    classe: 'estreito',
    html: `<header class="cab"><h1>Salvos</h1><p>${lista.length ? `${lista.length} ${lista.length === 1 ? 'conteúdo guardado' : 'conteúdos guardados'} para abrir depois.` : 'O que você guardar com o marcador no canto dos cards aparece aqui.'}</p></header>
      ${lista.length ? `<ul class="salvos">${lista.map(linha).join('')}</ul>`
    : `<div class="card vazio">${ic('bookmark', 'g')}<h2>Nada salvo ainda</h2><p>Toque no marcador no canto de um mapa, guia, projeto ou insight para guardar aqui.</p><a class="btn acao" href="#/mapas">Ver os mapas</a></div>`}`,
  };
}
