// Salvos (Ajustes 3, 1.4): o que a pessoa guardou com o marcador no canto dos cards, o mais novo primeiro.
// A lista vem do banco (salvos_v3, cada um vê só os seus); tirar daqui também tira do card.
import { esc, enderecoSeguro, ic, data } from '../ui.js?v=202612141519';
import * as C from '../conta.js?v=202612141519';
import { botaoSalvar } from './forbia.js?v=202612141519';
import { render } from '../app.js?v=202612141519';
import { cssDaTela } from '../ui.js?v=202612141519';
await cssDaTela(import.meta.url);

const TIPOS = {
  jornada: ['map', 'Jornada'], missao: ['list-checks', 'Missão'],
  guia: ['book-open', 'Guia'], projeto: ['package', 'Projeto pronto'], ferramenta: ['library', 'Ferramenta da Biblioteca'],
  negocio: ['wallet', 'Negócios com IA'], insight: ['timer', 'Aprenda em 1 min'],
};

export async function salvos() {
  const lista = C.E.salvos || [];
  const linha = (s) => {
    const [icone, rotulo] = TIPOS[s.tipo] || ['bookmark', 'Conteúdo'];
    return `<li class="card salvo-linha"><a href="${esc(enderecoSeguro(s.href, { interno: true }))}">${ic(icone, 'g')}<span><b>${esc(s.titulo)}</b><small>${esc(rotulo)} · salvo em ${esc(data(s.criado_em))}</small></span>${ic('chevron-right')}</a>
      ${botaoSalvar(s)}</li>`;
  };
  return {
    titulo: 'Salvos',
    classe: 'estreito',
    html: `<header class="cab"><h1>Salvos</h1><p>${lista.length ? `${lista.length} ${lista.length === 1 ? 'conteúdo guardado' : 'conteúdos guardados'} para abrir depois.` : 'O que você guardar com o marcador no canto dos cards aparece aqui.'}</p></header>
      ${C.E.salvosErro ? `<div class="card vazio">${ic('triangle-alert', 'g')}<h2>Não carregou</h2><p>Não deu para buscar os seus salvos agora. Confira a conexão e tente de novo.</p><button class="btn" data-salvos-denovo>${ic('refresh-cw')}Tentar de novo</button></div>`
    : lista.length ? `<ul class="salvos">${lista.map(linha).join('')}</ul>`
    : `<div class="card vazio">${ic('bookmark', 'g')}<h2>Nada salvo ainda</h2><p>Toque no marcador no canto de uma jornada, projeto, conteúdo ou dica para guardar aqui.</p><a class="btn acao" href="#/jornada">Ver as jornadas</a></div>`}`,
    montar: (el) => {
      el.querySelector('[data-salvos-denovo]')?.addEventListener('click', async (e) => {
        e.currentTarget.disabled = true;
        try { await C.recarregar(); } catch (erro) { console.error(erro); }
        render();
      });
    },
  };
}
