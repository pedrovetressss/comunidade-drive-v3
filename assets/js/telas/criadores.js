// Criadores: pedido do Pedro (08/12) "crie uma aba 'Criadores' e nela coloque um aviso 'EM BREVE' com atmosfera misteriosa que gere curiosidade".
// Só o aviso: sem lista, sem formulário. Os cards atrás da névoa são silhuetas vazias, nada é revelado.
import { ic } from '../ui.js?v=202612081547';

export async function criadores() {
  const vulto = (n) => `<span class="cri-vulto" style="--i:${n}" aria-hidden="true"></span>`;
  return {
    titulo: 'Criadores',
    html: `<section class="cri" aria-labelledby="cri-t">
      <div class="cri-vultos" aria-hidden="true">${[0, 1, 2, 3, 4, 5].map(vulto).join('')}</div>
      <div class="cri-nevoa" aria-hidden="true"></div>
      <div class="cri-centro">
        <span class="cri-cadeado">${ic('lock')}</span>
        <h1 id="cri-t">Criadores</h1>
        <p class="cri-breve">EM BREVE</p>
        <p class="cri-linha">Ainda não dá pra ver o que tem aqui dentro.</p>
      </div>
    </section>`,
  };
}
