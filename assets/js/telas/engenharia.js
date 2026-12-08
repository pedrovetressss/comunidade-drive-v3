// Mapa de Engenharia de IA (ARQUITETURA 3.9): 7 fases, 16 etapas. Free: a fase abre pelo nível; Pro: todas na hora (Ajustes 3, 1.1).
// Fase trancada aparece com cadeado, o selo Premium, o nome, o que ela ensina e a linha "Abre agora no Pro, ou quando você for X".
import { esc, ic, img, v640, selo } from '../ui.js?v=202612072334';
import * as C from '../conta.js?v=202612072334';
import * as D from '../dados.js?v=202612072334';
import * as F from './forbia.js?v=202612072334';
import { cardRenda } from './mapas.js?v=202612072334';

const aberta = (fase) => C.faseAberta(fase);
// Selo Premium junto do cadeado (pedido do Pedro: "coloque 'premium' junto dos cadeados")
export const premium = (classe = '') => `<span class="selo-premium ${classe}">Premium</span>`;

async function trava(eng, fase) {
  const niv = await D.niveis();
  const alvo = niv.niveis[fase.abre_no_nivel - 1];
  const faltam = Math.max(0, alvo.etapas_acumuladas - C.etapasFeitas());
  const txt = eng.trava.texto.replace('{nivel}', alvo.nome).replace('{faltam}', String(faltam)).replace('Faltam 1 etapas', 'Falta 1 etapa');
  return faltam ? txt : `Abre agora no Pro, ou quando você for ${alvo.nome}.`;
}

// Linha do certificado do curso no bloco de progresso: quanto falta das fases 1 a 6
async function linhaCertificado(eng) {
  const cfg = (await D.niveis()).certificado.engenharia;
  const ids = eng.fases.filter((f) => cfg.fases.includes(f.n)).flatMap((f) => f.etapas);
  const k = ids.filter((id) => C.feito('eng_etapa', id)).length;
  return `<p class="linha-cert">${selo('Certificado · Curso completo', 'selo-linha')}<span><b>Certificado do curso:</b> ${k === ids.length ? 'pronto para emitir.' : `sai quando você concluir as fases 1 a 6 (${k} de ${ids.length} etapas).`} <a href="#/certificado/engenharia">Ver o certificado</a></span></p>`;
}

export function promptTutor(eng, etapa, modulo) {
  const topicos = modulo.grupos.flatMap((g) => g.itens.map((i) => i.titulo)).join('; ');
  return eng.prompt_tutor.texto.replace('{etapa}', `${etapa.numero} · ${etapa.titulo}`).replace('{modulo}', `${modulo.id} · ${modulo.titulo}`)
    .replace('{topicos}', topicos).replace('{resultado}', modulo.resultado);
}

export async function mapa() {
  const [eng, m] = await Promise.all([D.engenharia(), D.mapas()]);
  const meta = m.mapas.find((x) => x.id === 'engenharia-de-ia');
  const etapaDe = (id) => eng.etapas.find((e) => e.id === id);
  const feitas = eng.etapas.filter((e) => C.feito('eng_etapa', e.id)).length;
  const e0 = etapaDe(eng.acao.etapa);
  const prox = eng.etapas.find((e) => !C.feito('eng_etapa', e.id) && aberta(eng.fases[e.fase - 1]));
  const modTutor = e0.modulos.find((x) => x.tipo === 'modulo');
  const fases = [];
  for (const f of eng.fases) {
    const ab = aberta(f);
    const lista = f.etapas.map(etapaDe);
    if (ab) {
      fases.push(`<section class="card pad" style="display:grid;gap:14px" aria-labelledby="fase-${f.n}">
        <div class="largo" style="box-shadow:none;border:0;background:none;gap:20px"><div class="midia chanfro" style="min-height:0;aspect-ratio:16/9">${img(f.capa, v640(f.capa), `Fase ${f.n}: ${f.nome}`)}</div>
        <div style="display:grid;gap:8px;align-content:center"><span class="rotulo">Fase ${f.n}${f.opcional ? ' · opcional' : ''} · ${f.sessoes} sessões · abre no nível ${f.abre_no_nivel} (${esc(f.nome_do_nivel)})</span>
        <h2 id="fase-${f.n}">${esc(f.nome)}</h2><p class="mudo">${esc(f.por_que)}</p>${f.n === 1 ? `<p class="fraco">${ic('info', 'p')} ${esc(eng.aviso_fase_1)}</p>` : ''}</div></div>
        <ol class="etapas">${lista.map((e) => { const fe = C.feito('eng_etapa', e.id); const pr = prox && prox.id === e.id;
          return `<li class="etapa salvavel-linha ${fe ? 'feita' : ''} ${pr ? 'proxima' : ''}"><a href="#/engenharia/${e.id}"><span class="n">${fe ? ic('check') : e.numero}</span>
          <span><b>${esc(e.titulo)}</b><small>${e.sessoes} sessões · ${e.modulos.length} módulos${pr ? ' · próxima' : ''}</small><span class="saber">${esc(e.resumo)}</span>${F.estrelas()}</span>${ic('chevron-right')}</a>
          ${F.botaoSalvar({ tipo: 'eng_etapa', ref: e.id, titulo: e.titulo, href: `#/engenharia/${e.id}` })}</li>`; }).join('')}</ol></section>`);
    } else {
      fases.push(`<section class="card fase-trancada" aria-labelledby="fase-${f.n}">
        <div class="midia" style="position:relative">${img(f.capa, v640(f.capa), '')}<span class="cadeado">${ic('lock')}${premium()}</span></div>
        <div style="display:grid;gap:6px"><span class="rotulo">${ic('lock', 'p')} Fase ${f.n}${f.opcional ? ' · opcional' : ''} · trancada</span>
          <h2 id="fase-${f.n}" style="font-size:1.25rem">${esc(f.nome)}</h2>
          <p class="mudo">${esc(f.por_que)}</p>
          <p class="fraco"><b>O que ela ensina:</b> ${lista.map((e) => esc(e.titulo)).join(' · ')}</p>
          <p>${esc(await trava(eng, f))} <a href="#/planos" style="white-space:nowrap">Ver o Pro</a> · <a href="${eng.trava.link}" style="white-space:nowrap">${esc(eng.trava.link_texto)}</a></p></div></section>`);
    }
  }
  const renda = await cardRenda(meta.renda, 'Se quiser vender isso como serviço');
  return {
    titulo: eng.titulo,
    html: `<div class="pagina"><div class="pagina-corpo">
      ${F.capa({ voltarHTML: F.voltar('#/mapas', 'Mapas'), titulo: eng.titulo, objetivo: eng.intro,
        midia: img(eng.capa, v640(eng.capa), eng.titulo, { eager: true }),
        meta: [`<span class="etiqueta">${esc(eng.selo)} · com certificado</span>`, F.metaItem('layers', `${eng.totais.etapas} etapas em 7 fases`), F.metaItem('clock', `${eng.totais.sessoes} sessões de estudo de cerca de 1 hora`)],
        acoes: `<a class="btn acao" href="#/engenharia/${(prox || e0).id}">${feitas ? `Continuar na etapa ${(prox || e0).numero}` : esc(eng.acao.rotulo)}${ic('arrow-right')}</a>${F.botaoCopiarLink()}` })}
      ${F.bloco('progresso', `<p><b>${feitas} de ${eng.etapas.length} etapas</b> · seu nível: ${C.nivel()}</p>${F.barra(feitas, eng.etapas.length)}<p class="fraco">${esc(eng.ordem_recomendada)}</p>${await linhaCertificado(eng)}`)}
      ${F.bloco('passo_a_passo', `<div style="display:grid;gap:16px">${fases.join('')}</div>`, 'As 7 fases')}
      ${F.recolhe('Mais sobre o curso', `${F.bloco('demo', F.demo(eng.demo))}
      ${F.bloco('prompt_pronto', `${F.prompt({ grande: true, texto: promptTutor(eng, e0, modTutor), resultado: eng.prompt_pronto.resultado_esperado, rotulo: 'Prompt do tutor (cada módulo tem o seu)' })}
        <p class="fraco">${esc(eng.sessao)}</p>`)}
      ${F.resumo({ faz: eng.faz_por_voce, naoFaz: eng.nao_faz, precisa: F.precisaDL(eng.precisa), testes: eng.primeiros_testes })}
      ${F.bloco('boas_praticas', `<ul>${eng.boas_praticas.map((x) => `<li>${esc(x)}</li>`).join('')}</ul>`)}
      ${renda ? F.bloco('renda', renda) : ''}`)}
      <p class="fb-aviso">${esc(eng.credito)}.</p>
    </div></div>`,
  };
}

export async function etapa(id) {
  const eng = await D.engenharia();
  const e = eng.etapas.find((x) => x.id === id);
  if (!e) return null;
  const fase = eng.fases[e.fase - 1];
  if (!aberta(fase)) {
    return { titulo: e.titulo, html: `${F.voltar('#/engenharia', 'Mapa de Engenharia de IA')}
      <div class="card porta">${ic('lock', 'g')}<span class="rotulo">Fase ${fase.n} · ${esc(fase.nome)} ${premium('pequeno')}</span><h1 style="font-size:1.75rem">${esc(e.titulo)}</h1>
      <p class="mudo">${esc(e.resumo)}</p><p>${esc(await trava(eng, fase))}</p>
      <div class="acoes"><a class="btn acao" href="#/planos">Abrir agora no Pro</a><a class="btn" href="#/nivel">Ver seu nível</a><a class="btn fantasma" href="#/engenharia">Voltar ao mapa</a></div></div>` };
  }
  C.lembrar('ultimo', { href: `#/engenharia/${e.id}`, titulo: e.titulo, mapa: eng.titulo });
  const idx = eng.etapas.indexOf(e);
  const ant = eng.etapas[idx - 1]; const seg = eng.etapas[idx + 1];
  const mod1 = e.modulos.find((m) => m.id === e.acao?.modulo) || e.modulos[0];
  const modulos = e.modulos.map((m, k) => {
    const topicos = m.grupos.map((g) => `${g.titulo ? `<h4>${esc(g.titulo)}</h4>` : ''}<ul>${g.itens.map((i) => `<li><b>${esc(i.titulo)}:</b> ${esc(i.texto)}</li>`).join('')}</ul>`).join('');
    const pt = m.tipo === 'modulo' ? promptTutor(eng, e, m) : `Quero construir o projeto "${m.titulo}" da etapa ${e.numero} (${e.titulo}). O que ele precisa ter: ${m.grupos.flatMap((g) => g.itens.map((i) => i.titulo)).join('; ')}. No fim eu preciso conseguir: ${m.resultado}. Me ajude a planejar em passos pequenos, um por vez, e espere eu terminar cada passo antes de seguir. Não escreva o projeto inteiro por mim: revise o que eu fizer e aponte o que falta.`;
    return `<li class="passo" id="m-${esc(m.id)}"><span class="passo-n">${k + 1}</span><div class="passo-txt">
      <h3>${m.tipo === 'projeto' ? `${ic('folder-check', 'p')} Projeto: ` : ''}${esc(m.titulo)}</h3>
      <p class="fraco">${esc(m.id)} · ${m.sessoes} ${m.sessoes === 1 ? 'sessão' : 'sessões'}</p>
      ${m.modelo_mental ? `<p>${esc(m.modelo_mental)}</p>` : ''}
      ${F.recolhe(`Os ${m.grupos.reduce((a, g) => a + g.itens.length, 0)} tópicos`, topicos)}
      ${m.tente ? `<p><b>Tente:</b> ${esc(m.tente)}</p>` : ''}
      <div class="acoes"><button class="btn pequeno" data-copiar="${esc(pt)}">${ic('copy')}Copiar</button></div>
      ${F.comoSaber(m.como_saber)}</div></li>`;
  }).join('');
  const peso = (k) => `<div><dt>${esc(eng.peso_legenda[k])}</dt><dd><b>${e.peso[k].nota}/10</b> · ${esc(e.peso[k].porque)}</dd></div>`;
  return {
    titulo: `${e.titulo} · Engenharia de IA`,
    html: `<div class="pagina"><div class="pagina-corpo">
      ${F.capa({ voltarHTML: F.voltar('#/engenharia', `Engenharia de IA · fase ${fase.n} de 7: ${fase.nome}`), titulo: `Etapa ${e.numero} · ${e.titulo}`, objetivo: e.resumo,
        midia: img(e.capa, v640(e.capa), e.titulo, { eager: true }),
        meta: [F.metaItem('clock', `${e.sessoes} sessões de cerca de 1 hora`), F.metaItem('layers', `${e.modulos.length} módulos`), C.feito('eng_etapa', e.id) ? F.metaItem('circle-check', 'Concluída') : ''],
        acoes: `<a class="btn" href="#m-${esc(mod1.id)}" data-ir="m-${esc(mod1.id)}">${ic('chevron-down')}${esc(e.acao?.rotulo || 'Começar o módulo 1')}</a>${F.botaoPDF()}${F.botaoCopiarLink()}` })}
      <div class="indice-movel"></div>
      ${F.bloco('demo', F.demo(e.demo))}
      ${F.bloco('prompt_pronto', F.prompt({ grande: true, texto: promptTutor(eng, e, mod1.tipo === 'modulo' ? mod1 : e.modulos[0]), resultado: e.prompt_pronto.resultado_esperado, rotulo: 'Prompt do tutor, já preenchido com o módulo 1' }))}
      ${F.resumo({ faz: e.faz_por_voce, naoFaz: e.nao_faz, precisa: F.precisaDL(e.precisa), testes: e.primeiros_testes })}
      ${F.recolhe('Quanto pesa', `<dl class="precisa">${peso('entrevista')}${peso('trabalho')}<div><dt>Antes</dt><dd>${esc(e.pre)}</dd></div></dl>`)}
      ${F.bloco('passo_a_passo', `<ol class="passos">${modulos}</ol>${F.deuCerto({ tipo: 'eng_etapa', ref: e.id, titulo: e.titulo, proxima: seg ? { href: `#/engenharia/${seg.id}`, rotulo: `Próxima etapa: ${seg.numero}`, titulo: `etapa ${seg.numero}, ${seg.titulo}` }
        : { href: '#/engenharia', rotulo: 'Voltar ao Mapa de Engenharia', titulo: 'ver as fases e o certificado no Mapa de Engenharia' } })}`, 'Os módulos')}
      ${F.praticas(e.boas_praticas)}
      <nav class="acoes" style="justify-content:space-between;margin-top:32px" aria-label="Etapas">
        ${ant ? `<a class="btn fantasma" href="#/engenharia/${ant.id}">${ic('arrow-left')}Etapa ${ant.numero}</a>` : '<span></span>'}
        ${seg ? '' : '<a class="btn fantasma" href="#/engenharia">Voltar ao mapa</a>'}</nav>
      ${await F.dicaDe('eng_etapa', e.id)}
      <p class="fb-aviso">${esc(eng.credito)}.</p>
    </div>${F.indice()}</div>`,
    montar: (el) => F.montarIndice(el),
  };
}
