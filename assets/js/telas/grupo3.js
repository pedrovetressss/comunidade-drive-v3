// Grupo 3 — Em alta/Season + vídeos/motion (clone de teste, 22/12/2026).
// Cena própria por etapa, 2 páginas por método, rota pelo perfil do Quiz,
// custo/limite/risco na cara, passos-fonte reais na página 2.
// Números só da fonte da etapa ou do dado de Negócios; nada de promessa.
// Não toca Quiz, ilha 1, OmniRoute, card aprovado, oficial nem app-previa.
import { esc } from '../ui.js?v=202612232100';
import * as C from '../conta.js?v=202612232100';
import { rotaDoPerfil } from './aula-visual.js?v=202612232100';

const A = '../assets/midia/aula-visual/';
const logo = (f, alt) => `<img class="g2-logo" src="${A}${f}" alt="${esc(alt)}" loading="lazy">`;
const icone = (n) => `<img class="g2-icone" src="${A}icones/${n}.svg" alt="" aria-hidden="true">`;
const seta = `<span class="g2-seta" aria-hidden="true">→</span>`;
const copiar = (t, r) => `<button type="button" class="av-copiar g2-copiar" data-copiar="${esc(t)}">Copiar ${esc(r)}</button>`;
const md = (s) => esc(String(s || '')).replace(/\*\*(.+?)\*\*/g, '<b>$1</b>').replace(/`([^`]+)`/g, '<b>$1</b>');
const fato = (r, t) => `<div class="av-fato"><b>${esc(r)}</b><span>${t}</span></div>`;
const cartao = (b, s, selo) => `<span class="g2-cartao"><b>${b}</b><small>${s}</small>${selo || ''}</span>`;
const ok = (t) => `<span class="ok">${t}</span>`;
const falta = (t) => `<span class="falta">${t}</span>`;

const CSS = `<style>
.av{--av-ink:#17102b;--av-mut:#5c5570;--av-lima:#c6f542;--av-roxo:#5b3df0;display:grid;gap:14px}
.av-barra{height:6px;border-radius:99px;background:rgba(127,120,160,.28);overflow:hidden}
.av-barra i{display:block;height:100%;border-radius:99px;background:var(--av-lima);transition:width .35s ease}
.av-abas{display:flex;gap:6px;flex-wrap:wrap}
.av-abas button{border:1px solid rgba(127,120,160,.35);background:transparent;color:inherit;border-radius:99px;padding:7px 13px;font:inherit;font-size:.85rem;cursor:pointer}
.av-abas button[aria-selected="true"]{background:var(--av-lima);color:#17102b;border-color:transparent;font-weight:700}
.av-cena{background:#fff;color:var(--av-ink);border-radius:22px;padding:22px 18px;display:grid;gap:16px;box-shadow:0 18px 40px rgba(10,4,40,.28)}
.av-cena h2{color:var(--av-ink);margin:0;font-size:1.55rem;line-height:1.12;letter-spacing:-.02em}
.av-cena h3{color:var(--av-ink);margin:4px 0 0;font-size:1.08rem;line-height:1.25}
.av-legenda{margin:0;color:var(--av-mut);font-size:1rem;line-height:1.5}
.av-legenda b{color:var(--av-ink)}
.av-fluxo{display:flex;align-items:center;justify-content:center;gap:10px;flex-wrap:wrap;padding:8px 0}
.av-logo{width:64px;height:64px;object-fit:contain}
.av-logo.grande{width:92px;height:92px}
.av-icone{display:inline-block;width:22px;height:22px;flex:none;vertical-align:-4px}.av-icone.seta{width:30px;height:30px}.av-icone.grande{width:56px;height:56px}.av-dica .av-icone,.av-alerta .av-icone{width:20px;height:20px;margin-right:2px}.av-logo-inline{display:inline-block;width:24px;height:30px;object-fit:contain;vertical-align:-8px;margin-right:6px}
.av-onda{display:inline-flex;gap:3px;align-items:center;height:44px}
.av-onda i{width:5px;border-radius:99px;background:var(--av-roxo);animation:avOnda 1.1s ease-in-out infinite}
.av-onda i:nth-child(odd){height:18px}.av-onda i:nth-child(even){height:34px}.av-onda i:nth-child(5){height:44px}
@keyframes avOnda{50%{transform:scaleY(.45)}}
@media(prefers-reduced-motion:reduce){.av-onda i{animation:none}}
.av-mic{width:58px;height:58px;border-radius:50%;background:#17102b;display:grid;place-items:center}.av-mic .av-icone{width:28px;height:28px;filter:invert(1)}
.av-pasta{display:grid;place-items:center}
.av-pagina{border:2px solid #17102b;border-radius:14px;padding:14px;display:grid;gap:7px;min-width:138px;background:#fff}
.av-pagina b{font-size:1.05rem}.av-pagina>span:not(.preco):not(.botao){height:8px;border-radius:99px;background:#e6e2f2}
.av-pagina .preco{font-size:1.5rem;font-weight:900;color:#2e7d12}
.av-pagina .botao{background:var(--av-lima);border-radius:99px;text-align:center;font-weight:800;padding:7px}
.av-dica{background:#fff8d6;border:1.5px dashed #d9a400;color:#5c4300;border-radius:12px;padding:10px 13px;font-size:.92rem;line-height:1.45;margin:0}
.av-opcoes{display:grid;gap:10px}
.av-opcao{display:flex;gap:13px;align-items:center;text-align:left;width:100%;background:#fff;color:var(--av-ink);border:2px solid #e2def0;border-radius:18px;padding:14px;font:inherit;cursor:pointer}
.av-opcao[aria-pressed="true"]{border-color:#2e7d12;box-shadow:0 0 0 3px rgba(198,245,66,.55)}
.av-opcao .av-logo{width:52px;height:52px;flex:none}
.av-opcao b{display:block;font-size:1.02rem}.av-opcao small{color:var(--av-mut);line-height:1.4;display:block;margin-top:2px}
.av-selo{margin-left:auto;flex:none;background:#eef7d8;color:#2e7d12;font-weight:900;border-radius:99px;padding:5px 10px;font-size:.85rem}
.av-fatos{display:grid;gap:0;border:1.5px solid #e2def0;border-radius:16px;overflow:hidden}
.av-fato{display:grid;grid-template-columns:118px 1fr;gap:12px;padding:12px 14px;background:#fbfaff}
.av-fato+.av-fato{border-top:1px solid #e9e5f6}
.av-fato b{color:var(--av-ink);font-size:.92rem}
.av-fato span{color:var(--av-mut);line-height:1.45;font-size:.95rem}
.av-passos{display:grid;gap:14px;margin:0;padding:0;list-style:none;counter-reset:avp}
.av-passo{display:grid;grid-template-columns:34px 1fr;gap:12px;align-items:start}
.av-passo::before{counter-increment:avp;content:counter(avp);width:34px;height:34px;border-radius:50%;background:#17102b;color:var(--av-lima);font-weight:900;display:grid;place-items:center;font-size:1rem}
.av-passo>div{display:grid;gap:8px;min-width:0}
.av-passo h3{margin:5px 0 0}
.av-terminal{background:#14101f;color:#e8f5c8;border-radius:16px;padding:14px 16px;font-family:ui-monospace,Menlo,monospace;font-size:.9rem;line-height:1.6;overflow-x:auto;white-space:pre-wrap;word-break:break-word}
.av-terminal .dim{color:#9a93b8}
.av-alerta{display:flex;gap:11px;align-items:flex-start;background:#fff1f1;border:1.5px solid #e5484d;color:#6b1113;border-radius:14px;padding:12px 14px;font-size:.95rem;line-height:1.45}
.av-alerta .tri{display:grid;place-items:center;padding-top:1px}.av-alerta .tri .av-icone{width:26px;height:26px}
.av-numero{font-size:3.4rem;font-weight:950;letter-spacing:-.04em;line-height:.95}
.av-barras{display:grid;gap:9px}
.av-linha-barra{display:grid;grid-template-columns:104px 1fr 74px;gap:9px;align-items:center;font-size:.88rem}
.av-trilho{height:14px;border-radius:99px;background:#eeeaf8;overflow:hidden}
.av-trilho i{display:block;height:100%;background:var(--av-roxo);border-radius:99px}
.av-check{display:grid;gap:8px;background:#f2f9e2;border:1.5px solid #b9d97a;border-radius:14px;padding:13px 15px}
.av-check b{color:#2e5c0e}
.av-check ul{margin:0;padding-left:20px;color:#33510f;line-height:1.5}
.av-nav{display:flex;justify-content:space-between;gap:10px;align-items:center}
.av-conta{font-size:.85rem;opacity:.75;text-align:center}
.av-materiais{display:grid;gap:10px}
.av-materiais .av-cena{padding:16px}
.av-copiar{align-self:start;background:#17102b;color:#c6f542;border:2px solid #17102b;font-weight:800;border-radius:99px;padding:9px 16px;cursor:pointer}
.av-links{display:grid;gap:8px;margin:0;padding-left:20px;line-height:1.5;color:var(--av-mut)}
.av-links a{color:var(--av-roxo);font-weight:700}
@media(max-width:480px){.av-numero{font-size:2.7rem}.av-logo.grande{width:74px;height:74px}.av-linha-barra{grid-template-columns:88px 1fr 64px}.av-fato{grid-template-columns:96px 1fr}}

.g2-cena-fluxo{display:flex;align-items:stretch;justify-content:center;gap:8px;flex-wrap:wrap;padding:6px 0}
.g2-logo{width:54px;height:54px;object-fit:contain}
.g2-icone{display:inline-block;width:20px;height:20px;vertical-align:-4px}
.g2-seta{align-self:center;font-size:1.5rem;font-weight:900;color:#5b3df0}
.g2-cartao{border:2px solid #17102b;border-radius:16px;padding:12px 14px;min-width:132px;max-width:190px;background:#fff;display:grid;gap:5px;align-content:start}
.g2-cartao b{font-size:1rem;line-height:1.2}.g2-cartao small{color:#5c5570;line-height:1.4}
.g2-cartao .falta{background:#fff1f1;border:1.5px solid #e5484d;color:#6b1113;border-radius:99px;padding:3px 9px;font-weight:800;font-size:.8rem;text-align:center}
.g2-cartao .ok{background:#eef7d8;color:#2e7d12;border-radius:99px;padding:3px 9px;font-weight:800;font-size:.8rem;text-align:center}
.g2-balao{background:#dcf8c6;border-radius:14px 14px 14px 4px;padding:10px 12px;max-width:210px;font-size:.92rem;line-height:1.45;color:#12351a}
.g2-num{font-size:2.6rem;font-weight:950;letter-spacing:-.04em;line-height:1}
.g2-slides{display:flex;gap:6px}.g2-slide{width:62px;height:78px;border:2px solid #17102b;border-radius:10px;padding:7px;font-size:.68rem;font-weight:800;line-height:1.25;background:#fff}
.g2-slide:nth-child(2){background:#f2f9e2}.g2-slide:nth-child(3){background:#17102b;color:#c6f542}
.g2-copiar{align-self:start}
@media(max-width:480px){.g2-cena-fluxo{flex-direction:column;align-items:center}.g2-seta{transform:rotate(90deg);line-height:1}}
.av .g2-rota[aria-pressed="true"]{border-color:#2e7d12;box-shadow:0 0 0 3px rgba(198,245,66,.55)}

.g3-frames{display:flex;gap:6px;justify-content:center;flex-wrap:wrap}
.g3-frame{width:58px;height:74px;border:2px solid #17102b;border-radius:10px;position:relative;overflow:hidden;background:#fff8ec}
.g3-frame i{position:absolute;left:50%;width:26px;height:26px;border-radius:8px;background:#d97757;transform:translateX(-50%)}
.g3-frame small{position:absolute;bottom:3px;left:0;right:0;text-align:center;font-size:.62rem;font-weight:800;color:#5c5570}
.g3-frame:nth-child(1) i{bottom:16px}.g3-frame:nth-child(2) i{bottom:30px;transform:translateX(-50%) scale(.85,1.28)}.g3-frame:nth-child(3) i{bottom:44px}.g3-frame:nth-child(4) i{bottom:16px;transform:translateX(-50%) scale(1.25,.75)}
.g3-strip{display:flex;gap:3px;justify-content:center;flex-wrap:wrap}.g3-strip i{width:16px;height:42px;border-radius:4px;background:#5b3df0}.g3-strip i:nth-child(even){background:#c6f542}.g3-strip i.falta{background:#e5484d}
.g3-phone{width:104px;height:184px;border:3px solid #17102b;border-radius:20px;margin:auto;position:relative;background:#17102b;color:#c6f542;display:grid;place-items:center;text-align:center;padding:10px;font-weight:900;line-height:1.25}
.g3-phone small{color:#fff;font-weight:700}
.g3-paleta{display:flex;gap:8px;justify-content:center;flex-wrap:wrap}.g3-cor{width:64px;height:64px;border-radius:14px;border:2px solid #17102b;display:grid;place-items:end center;padding-bottom:5px;font-size:.62rem;font-weight:900}
.g3-grade{display:grid;grid-template-columns:repeat(3,1fr);gap:7px}.g3-grade span{border:2px solid #17102b;border-radius:10px;min-height:58px;display:grid;place-items:center;font-weight:900;background:#f2f9e2;padding:6px;text-align:center}.g3-grade span:nth-child(2){background:#fff8d6}.g3-grade span:nth-child(3){background:#17102b;color:#c6f542}
.g3-linha-tempo{display:grid;gap:7px}.g3-trilha{display:flex;gap:4px}.g3-trilha i{height:26px;border-radius:6px;background:#5b3df0;flex:1}.g3-trilha i.corte{background:#e6e2f2;flex:.35}.g3-trilha i.som{background:#c6f542}.g3-trilha i.leg{background:#17102b}
.g3-split{display:grid;grid-template-columns:1fr 1fr;gap:8px}.g3-split span{border:2px solid #17102b;border-radius:14px;padding:12px;min-height:92px;display:grid;place-content:center;text-align:center;font-weight:900;line-height:1.3}.g3-split span:first-child{background:#17102b;color:#fff}.g3-split span:last-child{background:#f2f9e2}
.g3-onda{display:flex;gap:3px;align-items:center;justify-content:center;height:52px}.g3-onda i{width:5px;border-radius:99px;background:#5b3df0}.g3-onda i:nth-child(odd){height:20px}.g3-onda i:nth-child(even){height:40px}.g3-onda i:nth-child(5){height:52px}
</style>`;

// Rota honesta: motion por código, Blender e edição de takes precisam de
// computador. No celular a rota é gerador/roteiro/referência, com limite dito.
const R = {
  celular: 'No celular você usa o gerador de vídeo da Drive e prepara roteiro, referência e textos. O limite é claro: loop por código, Blender e edição de takes rodam no computador.',
  pc_gratis: 'Antigravity (agy) grátis, com cota semanal, na pasta do vídeo. Você confere cada quadro antes de aceitar.',
  pc_investindo: 'Claude Code no plano pago, para sessões maiores e render sem parar no teto do grátis.',
};
const MAT = {
  agente: [['https://claude.ai/', 'Claude — conta e plano'], ['https://antigravity.google/', 'Antigravity — agente grátis com cota semanal']],
  ffmpeg: [['https://ffmpeg.org/download.html', 'FFmpeg — download oficial']],
  blender: [['https://www.blender.org/download/', 'Blender — download oficial, grátis'], ['https://github.com/EL4CTEO/blender-skills', 'blender-skills — as 28 skills da fonte'], ['https://nodejs.org/', 'Node — download oficial']],
};

export const GRUPO3 = {
  'video-e-motion-1-1': {
    titulo1: 'Animação boa não é adjetivo. É número em cada quadro.',
    intro: 'Pedir “uma animação bonita” devolve qualquer coisa. Aqui o pedido já nasce com <b>8 segundos, 480 quadros, 60 fps e batida de 120 BPM</b>, e cada quadro é desenhado só a partir do tempo pelo contrato <b>renderAt(t)</b>. É isso que deixa o agente abrir qualquer quadro, conferir e corrigir — em vez de você torcer para o vídeo sair certo.',
    cena: `<div class="g3-frames" aria-label="Quatro quadros do loop: agacha, salta, sobe e pousa">${['agacha', 'salta', 'sobe', 'pousa'].map((t) => `<span class="g3-frame"><i></i><small>${t}</small></span>`).join('')}</div><div class="g2-cena-fluxo">${cartao('120 BPM', 'um pouso a cada 2 batidas')}${seta}${cartao('480 quadros', 'o quadro 479 emenda no 0', ok('loop sem salto'))}</div>`,
    ganho: 'Um loop rodando no navegador e o vocabulário para pedir ajuste com nome e número: efeito, mola, câmera e cor — sem recomeçar do zero a cada vídeo.',
    custo: 'Começa a <b>R$ 0</b> com o Antigravity e a cota semanal dele. Claude Code é plano pago da Anthropic; a Drive não vende a ferramenta.',
    risco: 'Precisa de computador e terminal. O esforço máximo do agente custa umas 3 vezes mais e, na fonte, não fica melhor: o ponto certo é o <b>High</b>.',
    erro: '<b>Erro comum:</b> pedir “mais premium” ou “mais suave”. Troque o adjetivo por número: nome do efeito, segundo exato e o que não mudar.',
    materiais: MAT.agente,
  },
  'video-e-motion-1-2': {
    titulo1: 'Gravar a tela perde quadro. Renderizar, não.',
    intro: 'O vídeo sai <b>quadro a quadro</b>: um navegador invisível chama o renderAt para cada um dos <b>480 quadros</b> e entrega a imagem ao ffmpeg. Depois você confere com ferramenta se algum trecho congelou e olha a emenda do loop com o olho. É a diferença entre arquivo para vender e gravação de tela tremida.',
    cena: `<div class="g3-strip" aria-label="Tira de quadros do render">${'<i></i>'.repeat(18)}</div><div class="g2-cena-fluxo">${cartao('480 quadros', 'um a um, sem pular')}${seta}${cartao('film.mp4', '8 segundos, 60 fps', ok('sem congelar'))}</div>`,
    ganho: 'MP4 conferido por ferramenta e pela emenda — o mesmo arquivo que você posta ou entrega para um cliente, sem refazer a animação.',
    custo: '<b>R$ 0</b> de ferramenta: Playwright, ffmpeg e o agente da sua rota. O custo é tempo de computador durante o render.',
    risco: 'Servidor local desligado ou pasta errada para o render no meio. Deixe o terminal do servidor aberto e rode tudo na mesma pasta do loop.',
    erro: '<b>Erro comum:</b> gravar a tela do navegador. Se aparecer <b>freeze_start</b> na checagem, cole o pedido pronto no agente e renderize de novo.',
    materiais: MAT.ffmpeg,
  },
  'video-e-motion-1-3': {
    titulo1: 'Vídeo certo no formato errado a rede estraga.',
    intro: 'A exportação trava o que o TikTok e o Reels aceitam sem comprimir até borrar: <b>H.264, até 60 fps, som AAC e faststart</b> para tocar antes de baixar inteiro. Na vertical são <b>1080×1920</b>, com o personagem ainda legível. Volume também tem número: <b>-14 LUFS, pico até -2 dBTP</b>, medido no arquivo final.',
    cena: `<div class="g2-cena-fluxo"><span class="g3-phone">1080×1920<small>em pé, tela cheia</small></span>${seta}${cartao('-14 LUFS', 'pico até -2 dBTP', ok('pronto para postar'))}</div>`,
    ganho: 'Dois arquivos prontos, deitado e em pé, que abrem no celular sem perder qualidade — prontos para postar ou entregar.',
    custo: '<b>R$ 0</b>: a conversão é um comando de ffmpeg na pasta do loop.',
    risco: 'Medir o volume antes da conversão engana, porque o AAC muda o volume. Meça sempre no arquivo final, depois de converter.',
    erro: '<b>Erro comum:</b> só girar o vídeo deitado e chamar de vertical. Reenquadre cada plano para a vertical e confira o tamanho do personagem no celular.',
    materiais: MAT.ffmpeg,
  },
  'video-e-motion-1-4': {
    titulo1: 'Troque a marca. Mantenha os números que fazem o vídeo bom.',
    intro: 'O prompt vira molde: você troca <b>cores em hex, fonte e o que aparece</b> e mantém batida, câmera e mola. A mola tem régua: <b>1.0</b> pousa sem quicar para texto e tela, <b>0.8</b> quica uma vez para produto e logo, <b>0.5</b> quica duas para personagem. É assim que o segundo vídeo da marca sai sem reinventar o primeiro.',
    cena: `<div class="g3-paleta" aria-label="Bloco da marca: fundo, texto e cor de destaque"><span class="g3-cor" style="background:#fff8ec">FUNDO</span><span class="g3-cor" style="background:#17102b;color:#fff">TEXTO</span><span class="g3-cor" style="background:#d97757">MARCA</span></div><div class="g2-cena-fluxo">${cartao('mola 0.8', 'logo cai e assenta na batida')}${seta}${cartao('MP4 da marca', 'mesmo molde, próximo vídeo', ok('reutilizável'))}</div>`,
    ganho: 'Um loop com a sua cara e o prompt preenchido guardado como base: o próximo vídeo troca o bloco da marca, não o método.',
    custo: 'Mesma rota da primeira etapa: <b>R$ 0</b> no Antigravity ou o plano pago que você já tem.',
    risco: 'Logo, fonte e mascote de cliente só entram com direito de uso combinado. Texto cortado na borda e zoom para fingir energia têm frase pronta de correção na página 2.',
    erro: '<b>Erro comum:</b> mudar cor, fonte, batida e câmera tudo de uma vez e perder o que funcionava. Troque a marca, mantenha os números.',
    materiais: MAT.agente,
  },
  'video-e-motion-2-1': {
    titulo1: 'Mascote 3D caro é o que anima antes de aprovar.',
    intro: 'O Blender é <b>grátis</b> e as <b>28 skills</b> ensinam o agente a modelar por Python, sem você abrir o Blender. A economia está na ordem: primeiro <b>uma imagem parada</b> ao lado da referência, reconhecível só pela silhueta. Só depois de aprovar é que anima — corrigir forma em imagem custa minutos, em render custa horas.',
    cena: `<div class="g2-cena-fluxo">${cartao('Referência', 'forma e cores oficiais')}${seta}${cartao('Imagem parada', 'silhueta reconhecível', ok('aprovar antes'))}${seta}${cartao('Animação', 'só depois do seu ok', falta('não pule'))}</div>`,
    ganho: 'Personagem 3D aprovado em imagem, com forma e cores oficiais — a base que depois vira vídeo, capa e anúncio da marca.',
    custo: 'Blender e Node são <b>grátis</b>. O gasto possível é o plano do agente e, se você quiser, render alugado depois — dito antes, nunca escondido.',
    risco: 'Precisa de computador com fôlego para 3D. Personagem de cliente ou de terceiros só com direito de uso; “parecido” não é autorização.',
    erro: '<b>Erro comum:</b> pedir “um vídeo premium” direto. Peça a análise da referência, aprove a imagem parada e ajuste um pedido por linha, dizendo o que não mudar.',
    materiais: MAT.blender,
  },
  'video-e-motion-2-2': {
    titulo1: 'Veja todos os momentos de uma vez. Corrija na prévia, não no render.',
    intro: 'Antes de gastar horas renderizando, você recebe a <b>prévia leve de 25 segundos com todos os momentos lado a lado</b>: roteiro com tempo, direção de cada plano e texto dentro da cena. Câmera tem motivo — colar e recuar dá curiosidade, girar devagar dá profundidade, aproximar dá pressão.',
    cena: `<div class="g3-grade" aria-label="Grade da prévia com os momentos do vídeo"><span>abre</span><span>produto</span><span>logo</span><span>texto</span><span>giro</span><span>fecha</span></div><div class="g2-cena-fluxo">${cartao('Prévia de 25 s', 'todos os momentos juntos', ok('corrigir aqui'))}</div>`,
    ganho: 'Você aprova ritmo, câmera e texto olhando o filme inteiro de uma vez — e o render final só roda com a direção fechada.',
    custo: '<b>R$ 0</b> além da rota do agente: a prévia é leve de propósito, para não pagar render em cima de erro.',
    risco: 'Texto colado por cima da cena quebra o filme. Cartão de texto entra dentro da cena, no espaço livre, sem cobrir o personagem.',
    erro: '<b>Erro comum:</b> aprovar plano a plano solto e descobrir no fim que o ritmo não fecha. Aprove na grade, com print e um pedido por linha.',
    materiais: MAT.blender,
  },
  'video-e-motion-2-3': {
    titulo1: '750 quadros depois, o vídeo final tem logo, som e revisão.',
    intro: 'Um vídeo de <b>25 segundos a 30 fps tem 750 quadros</b> e pode levar horas no seu computador com o Cycles do Blender, que é grátis. Na fonte, o render foi dividido entre placas alugadas e o som veio de ferramentas pagas; aqui a rota grátis é <b>render local e som gerado por código</b>, com o custo de tempo dito na cara.',
    cena: `<div class="g3-onda" aria-label="Onda do som do vídeo">${'<i></i>'.repeat(11)}</div><div class="g2-cena-fluxo">${cartao('750 quadros', '25 s a 30 fps')}${seta}${cartao('MP4 Full HD', 'logo de vidro e som no volume', ok('revisado quadro a quadro'))}</div>`,
    ganho: 'O arquivo final da marca, com logo e som, revisado antes de entregar — o vídeo que você posta, anuncia ou vende.',
    custo: 'Render local e som por código: <b>R$ 0</b>, pagando em horas de computador. Placa alugada, voz e música pagas são atalhos opcionais, com preço conferido antes.',
    risco: 'Computador fraco transforma 750 quadros em espera longa. Deixe rodando, não feche o Blender no meio e confira licença de música e voz antes de usar em cliente.',
    erro: '<b>Erro comum:</b> receber o MP4 sem revisar os quadros. Mande o agente revisar antes e confira logo, texto e volume no arquivo final.',
    materiais: MAT.blender,
  },
  'video-e-motion-3-1': {
    titulo1: 'Você grava os takes. A IA corta, legenda e monta.',
    intro: 'A skill de edição transcreve com o tempo de cada palavra, corta na primeira palavra, <b>encurta silêncios acima de 0,30 segundo</b>, alterna o zoom a cada corte e põe print e texto na palavra em que você cita. Você aprova a tabela uma vez e ela vai até o fim, sem revisão no meio.',
    cena: `<div class="g3-linha-tempo" aria-label="Linha do tempo: takes cortados, legenda e som"><span class="g3-trilha"><i></i><i class="corte"></i><i></i><i class="corte"></i><i></i><i></i></span><span class="g3-trilha"><i class="leg"></i><i class="leg"></i><i class="leg"></i></span><span class="g3-trilha"><i class="som"></i><i class="som"></i><i class="som"></i><i class="som"></i></span></div><div class="g2-cena-fluxo">${cartao('Seus takes', 'gravados do seu jeito')}${seta}${cartao('MP4 editado', 'cortado, legendado e com som', ok('tabela aprovada por você'))}</div>`,
    ganho: 'Um vídeo editado a partir do que você já gravou, sem abrir editor — e a tabela aprovada vira o seu padrão para os próximos.',
    custo: 'Ferramentas da etapa são <b>grátis</b> na rota do computador. Transcrição roda local; no Windows entra o faster-whisper, porque o da fonte só roda em Mac com chip Apple.',
    risco: 'Precisa de computador e dos takes numa pasta. Áudio original é seu: confira legenda e corte antes de postar, principalmente nome, número e preço falados.',
    erro: '<b>Erro comum:</b> aprovar a tabela sem ler. É nela que você trava corte, legenda e o que não pode sair — depois ela executa sem parar.',
    materiais: [...MAT.ffmpeg, ['https://github.com/gabrielgreco1/skills', 'Skills da fonte — diretor-de-edicao']],
  },
  'video-e-motion-3-2': {
    titulo1: 'Estilo se mede. Não se copia no olho.',
    intro: 'Você escolhe de <b>1 a 3 vídeos de referência</b> do mesmo formato, de preferência um com bem mais views que a média do perfil — é ali que a edição está funcionando. O agente baixa, mede os cortes e monta a <b>tabela segundo a segundo</b> com as metas de ritmo. Depois isso vira uma skill sua, para todo vídeo sair no mesmo estilo.',
    cena: `<div class="g3-split" aria-label="Referência em cima, seu vídeo embaixo"><span>REFERÊNCIA<br>ritmo medido</span><span>SEU VÍDEO<br>mesmo ritmo</span></div><div class="g2-cena-fluxo">${cartao('Tabela de ritmo', 'duração dos planos e cortes')}${seta}${cartao('Sua skill', 'estilo reutilizável', ok('conferir lado a lado'))}</div>`,
    ganho: 'Seu vídeo com o ritmo que já provou funcionar no seu formato — e o estilo guardado para repetir sem medir tudo de novo.',
    custo: 'Rota do computador, <b>R$ 0</b> além do agente. Modelo mais forte analisa a referência uma vez; o mais leve cria os vídeos depois.',
    risco: 'Modelar ritmo não é copiar conteúdo, marca, música ou fala de ninguém. Referência de outro formato ou duração ensina o ritmo errado.',
    erro: '<b>Erro comum:</b> escolher a referência só porque viralizou, em outro formato. Mesmo formato, duração parecida e views acima da média do perfil.',
    materiais: [['https://github.com/gabrielgreco1/skills', 'Skills da fonte — referências do diretor-de-edicao']],
  },
  'video-e-motion-3-3': {
    titulo1: 'Tema vira vídeo explicativo, com fonte em cada número.',
    intro: 'A skill de motion faz o vídeo inteiro por código: <b>foto real, 3D, legenda palavra por palavra, narração e sons</b>. Ela pesquisa uma fonte para cada número, escreve o roteiro começando pela narração e mostra as <b>imagens-modelo do visual</b> para você aprovar antes do render — depois é que fica caro mudar.',
    cena: `<div class="g3-grade" aria-label="Imagens-modelo do visual para aprovar"><span>gancho</span><span>número<br>com fonte</span><span>fecha</span></div><div class="g2-cena-fluxo">${cartao('Narração grátis', 'edge-tts, voz em português')}${seta}${cartao('MP4 em 60 fps', 'render pesado, prioridade baixa', ok('visual aprovado antes'))}</div>`,
    ganho: 'Um vídeo explicativo sobre o seu tema, pronto para postar ou entregar, com número que você consegue defender porque tem fonte.',
    custo: 'Narração pelo <b>edge-tts é grátis</b>; ElevenLabs é opcional e pago. O render pesa no computador por um tempo e apaga os quadros ao terminar.',
    risco: 'Aprovar depois do render é o caminho caro. Número sem fonte não entra, e foto de terceiros só com direito de uso.',
    erro: '<b>Erro comum:</b> mandar renderizar sem aprovar as imagens-modelo. Aprove o visual primeiro; mudar texto depois é barato, mudar cena renderizada não é.',
    materiais: [['https://github.com/gabrielgreco1/skills', 'Skills da fonte — motion-designer'], ...MAT.ffmpeg],
  },
};
export const ehGrupo3 = (jornadaId) => jornadaId === 'video-e-motion';

const ROTA_NOME = { celular: 'Só tenho celular', pc_gratis: 'Tenho computador e não quero gastar', pc_investindo: 'Tenho computador e topo investir' };

function telas(j, m, rota) {
  const g = GRUPO3[m.id];
  const c = m.conteudo || {};
  const passos = (c.passos || []).map((p, k) => `<li class="av-passo"><div>
      <h3>Passo ${k + 1}</h3><p class="av-legenda">${md(p.texto)}</p>
      ${p.comando ? `<div class="av-terminal">${esc(p.comando)}</div>${copiar(p.comando, 'o comando')}` : ''}
      ${p.prompt ? `<div class="av-terminal">${esc(p.prompt)}</div>${copiar(p.prompt, 'o pedido')}` : ''}
      ${p.como_saber ? `<p class="av-legenda"><b>Deu certo quando:</b> ${md(p.como_saber)}</p>` : ''}
    </div></li>`).join('');
  return [
    { rotulo: 'Entender e decidir', titulo: g.titulo1, corpo: `
      ${g.cena}
      <p class="av-legenda">${g.intro}</p>
      <h3>Esta etapa: ${esc(m.titulo)}</h3>
      <p class="av-legenda">${md(m.resultado || '')}</p>
      <h3>Sua rota, pelo seu perfil</h3>
      <div class="av-opcoes" role="group" aria-label="Escolha a sua situação">
        ${Object.keys(ROTA_NOME).map((r) => `<button type="button" class="av-opcao g2-rota" data-rota="${r}" aria-pressed="${rota === r}"><span><b>${ROTA_NOME[r]}</b><small>${esc(R[r])}</small></span></button>`).join('')}
      </div>
      <div class="av-fatos" aria-label="Ganho, custo e risco">
        ${fato('Você ganha', g.ganho)}${fato('Quanto custa', g.custo)}${fato('Limite e risco', g.risco)}
      </div>
      <p class="av-dica">${icone('lightbulb')} <b>Dica de dentro:</b> em vídeo, aprove o barato antes do caro — imagem parada, prévia e imagens-modelo existem para o render final não virar retrabalho.</p>` },
    { rotulo: 'Executar e conferir', titulo: `Agora é fazer: ${m.titulo}`, corpo: `
      <p class="av-legenda">Siga os passos na ordem, na rota que você escolheu. Cada comando e pedido tem botão de copiar, e cada passo diz como saber que deu certo.</p>
      <ol class="av-passos">${passos || '<li class="av-passo"><div><p class="av-legenda">Execute o resultado desta etapa e confira pelo checklist abaixo.</p></div></li>'}</ol>
      <div class="av-alerta"><span class="tri">${icone('triangle-alert')}</span><span>${g.erro}</span></div>
      <div class="av-check"><b>Deu certo quando:</b><ul>
        <li>${md(c.como_saber || m.resultado || 'O resultado desta etapa está pronto e conferido por você.')}</li>
        <li>Você assistiu ao arquivo final inteiro, no celular, antes de postar ou entregar.</li>
        <li>Você sabe quanto custou (ou que foi R$ 0) e qual é o limite desta rota.</li></ul></div>` },
  ];
}

function materiais(j, m) {
  const g = GRUPO3[m.id];
  const c = m.conteudo || {};
  const copiaveis = (c.passos || []).flatMap((p) => [p.comando, p.prompt].filter(Boolean));
  return `<div class="av-materiais">
    <section class="av-cena"><h2>Links oficiais desta etapa</h2>
      <ul class="av-links">${g.materiais.map(([href, t]) => `<li><a href="${href}" target="_blank" rel="noopener">${esc(t)}</a></li>`).join('')}</ul>
      ${m.fonte ? `<p class="av-legenda"><b>Fonte desta etapa:</b> ${esc(m.fonte)}</p>` : ''}</section>
    ${copiaveis.length ? `<section class="av-cena"><h2>Para copiar e colar</h2>${copiaveis.map((t) => `<div class="av-terminal">${esc(t)}</div>${copiar(t, 'isto')}`).join('')}</section>` : ''}
    <section class="av-cena"><h2>Se travar</h2><p class="av-legenda">${g.erro} Volte à página 1, confira custo e rota, e só avance com o passo anterior conferido.</p></section></div>`;
}

export function fluxoGrupo3HTML(j, m) {
  return `${CSS}<section class="av" data-g3="${esc(m.id)}" aria-label="${esc(m.titulo)}">
    <div class="av-barra" role="progressbar" aria-valuemin="0" aria-valuemax="2" aria-valuenow="1" aria-label="Progresso da etapa"><i data-av-barra style="width:50%"></i></div>
    <div class="av-abas" role="tablist" aria-label="Partes da etapa">
      <button type="button" role="tab" aria-selected="true" data-av-aba="passos">Passo a passo</button>
      <button type="button" role="tab" aria-selected="false" data-av-aba="materiais">Materiais</button>
      <button type="button" role="tab" aria-selected="false" data-av-aba="anotacoes">Anotações</button>
    </div>
    <div data-av-corpo></div>
    <nav class="av-nav"><button type="button" class="btn fantasma" data-av-voltar>Voltar</button>
      <span class="av-conta" data-av-conta></span>
      <button type="button" class="btn acao" data-av-avancar>Ir para a execução</button></nav>
  </section>`;
}

export function montarGrupo3(raiz, j, m, sinal) {
  const el = raiz.querySelector(`[data-g3="${m.id}"]`);
  if (!el) return;
  let rota = rotaDoPerfil(); let i = 0; let aba = 'passos';
  const corpo = el.querySelector('[data-av-corpo]');
  function desenhar() {
    const ts = telas(j, m, rota);
    el.querySelector('[data-av-barra]').style.width = `${(i + 1) / ts.length * 100}%`;
    el.dataset.pagina = aba === 'passos' ? String(i + 1) : 'aba';
    el.querySelector('.av-barra').setAttribute('aria-valuenow', String(i + 1));
    el.querySelector('[data-av-conta]').textContent = aba === 'passos' ? `Página ${i + 1} de ${ts.length} · ${ts[i].rotulo}` : '';
    el.querySelector('[data-av-voltar]').disabled = aba !== 'passos' || i === 0;
    el.querySelector('[data-av-avancar]').textContent = aba !== 'passos' ? 'Voltar ao passo a passo' : i === ts.length - 1 ? 'Concluir a etapa' : 'Ir para a execução';
    el.querySelectorAll('[data-av-aba]').forEach((b) => b.setAttribute('aria-selected', String(b.dataset.avAba === aba)));
    if (aba === 'materiais') corpo.innerHTML = materiais(j, m);
    else if (aba === 'anotacoes') {
      const salvo = C.lembrado(`anotacao-${m.id}`) || '';
      corpo.innerHTML = `<section class="av-cena"><h2>Suas anotações</h2>
        <p class="av-legenda">Anote pasta, comando, tempo de render ou onde você parou. Fica salvo neste aparelho, só para você.</p>
        <textarea data-av-nota rows="5" style="width:100%;border:2px solid #e2def0;border-radius:14px;padding:12px;font:inherit" placeholder="O que você quer lembrar desta etapa?">${esc(salvo)}</textarea></section>`;
      corpo.querySelector('[data-av-nota]').addEventListener('input', (e) => C.lembrar(`anotacao-${m.id}`, e.target.value));
    } else corpo.innerHTML = `<article class="av-cena"><h2>${esc(ts[i].titulo)}</h2>${ts[i].corpo}</article>`;
  }
  el.addEventListener('click', async (e) => {
    const cp = e.target.closest('[data-copiar]');
    if (cp) { try { await navigator.clipboard.writeText(cp.dataset.copiar); cp.textContent = 'Copiado'; } catch { cp.textContent = 'Selecione e copie'; } return; }
    const abaBtn = e.target.closest('[data-av-aba]');
    if (abaBtn) { aba = abaBtn.dataset.avAba; desenhar(); return; }
    const op = e.target.closest('[data-rota]');
    if (op) { rota = op.dataset.rota; C.lembrar('rota-aula', rota); desenhar(); return; }
    if (e.target.closest('[data-av-voltar]')) { if (i > 0) i -= 1; desenhar(); return; }
    if (e.target.closest('[data-av-avancar]')) {
      if (aba !== 'passos') { aba = 'passos'; desenhar(); return; }
      if (i < 1) { i += 1; desenhar(); el.scrollIntoView({ behavior: 'smooth', block: 'start' }); }
      else {
        C.lembrar(`grupo3-${m.id}-feita`, true);
        corpo.innerHTML = `<article class="av-cena"><h2>Etapa concluída. ${icone('party-popper')}</h2>
          <p class="av-legenda">${md(m.resultado || '')} Você fez na rota da sua situação, com custo e limite ditos antes — esse é o padrão daqui para frente.</p>
          <p class="av-dica">${icone('lightbulb')} <a href="#/jornada/${esc(j.id)}">Voltar ao mapa da jornada e seguir para a próxima etapa</a>.</p></article>`;
        el.querySelector('[data-av-barra]').style.width = '100%';
        el.querySelector('[data-av-conta]').textContent = 'Página 2 de 2 · concluída';
      }
    }
  }, { signal: sinal });
  desenhar();
}

// ---------- Em alta: vitrine do padrão + método de venda ----------
// Faixa e crescimento vêm do dado público de Negócios (video-curto-ugc);
// são faixa sugerida/mediana pedida, nunca promessa de venda.
export function vitrineEmAltaHTML(n) {
  const faixa = n?.faixa || '4 Reels R$ 600–900/mês · UGC R$ 150 por vídeo (mediana pedida)';
  const cresce = n?.por_que_cresce || 'Vídeo com IA cresceu 329% na Upwork e anúncio UGC com IA, 265% no Fiverr (2025–2026).';
  const quem = n?.quem_paga || 'E-commerce, infoprodutores e marcas que anunciam no Instagram e no TikTok.';
  return `${CSS}<section class="av" data-g3-vitrine aria-label="Vitrine do método do mês">
    <article class="av-cena">
      <h2>O vídeo que você aprende aqui já nasce vendável.</h2>
      <div class="g3-frames" aria-label="Loop animado virando entrega para cliente">${['agacha', 'salta', 'sobe', 'pousa'].map((t) => `<span class="g3-frame"><i></i><small>${t}</small></span>`).join('')}</div>
      <div class="g2-cena-fluxo">${cartao('Loop da marca', 'com o nome e as cores do cliente')}${seta}<span class="g2-balao">Montei um vídeo animado com a marca de vocês. Posso te mandar para olhar?</span>${seta}${cartao('Pacote mensal', 'vídeos prontos para postar', ok('amostra antes da proposta'))}</div>
      <p class="av-legenda">A vantagem da temporada é a mesma da venda de sites: <b>mostrar pronto, com a marca dele, antes de pedir qualquer compromisso</b>. Quem paga é quem já anuncia e precisa de vídeo toda semana: ${esc(quem)}</p>
      <div class="av-fatos" aria-label="Preço, demanda e risco">
        ${fato('Quanto cobrar', `<b>${esc(faixa)}</b>. É faixa sugerida e mediana pedida no mercado, não promessa: o seu preço fecha na conversa, com escopo e prazo combinados.`)}
        ${fato('Por que agora', `${esc(cresce)} Crescimento de procura não é garantia de cliente; é o motivo de a temporada ser este tema.`)}
        ${fato('Limite e risco', 'Amostra usa só marca, logo e foto com direito de uso. Abordagem é uma a uma, no seu número de trabalho — nada de disparo em massa.')}
      </div>
      <p class="av-dica">${icone('lightbulb')} <b>Dica de dentro:</b> termine a ilha grátis, faça o vídeo da sua própria marca e use esse arquivo como amostra. Portfólio inventado não vende; vídeo pronto com nome dele, sim.</p>
      <div class="av-nav"><a class="btn fantasma" href="#/jornada/video-e-motion/1">Começar pela ilha grátis</a><a class="btn acao" href="#/temporada/metodo">Abrir o método de venda</a></div>
    </article></section>`;
}

const MENSAGEM_VENDA = 'Oi, [NOME]! Eu faço vídeos animados curtos para marcas que anunciam. Montei uma amostra com a marca de vocês, sem compromisso. Posso te mandar o vídeo para você olhar? Se gostar, te passo o pacote do mês com preço fechado.';

export function metodoVendaHTML({ titulo, linha, n, precos, passosServidor, cuidados, oferta }) {
  const faixa = n?.faixa || '4 Reels R$ 600–900/mês · UGC R$ 150 por vídeo (mediana pedida)';
  const quem = n?.quem_paga || 'E-commerce, infoprodutores e marcas que anunciam no Instagram e no TikTok.';
  const cresce = n?.por_que_cresce || 'Vídeo com IA cresceu 329% na Upwork e anúncio UGC com IA, 265% no Fiverr (2025–2026).';
  const passos = (passosServidor && passosServidor.length) ? passosServidor : [
    { titulo: 'Faça a amostra com a marca dele', texto: 'Escolha uma marca que já anuncia e precisa de vídeo toda semana. Faça um loop curto com nome, cores e produto dela, usando o molde da etapa do vídeo da marca. Amostra pronta vale mais que proposta bonita.' },
    { titulo: 'Mande uma mensagem por vez', texto: 'Abordagem individual, no seu número de trabalho, oferecendo olhar a amostra sem compromisso. Nada de disparo em massa: além de queimar o número, ninguém responde robô.' },
    { titulo: 'Feche pacote, não vídeo solto', texto: `Ofereça o mês fechado na faixa de referência (${faixa}), com quantidade, prazo e revisões combinados antes. Vídeo solto vira favor; pacote vira renda.` },
    { titulo: 'Entregue pronto para postar', texto: 'Arquivo vertical 1080×1920, legenda legível no celular, volume conferido no arquivo final e nome do arquivo claro. Cliente que posta sem retrabalho renova.' },
    { titulo: 'Meça e renove com número', texto: 'Acompanhe o que o cliente postou e o que voltou de conversa e venda. Renovação se vende com o resultado do mês, não com promessa do próximo.' },
  ];
  return `${CSS}<section class="av" data-g3-metodo aria-label="${esc(titulo)}">
    <div class="av-barra" role="progressbar" aria-valuemin="0" aria-valuemax="2" aria-valuenow="1" aria-label="Progresso do método"><i data-g3m-barra style="width:50%"></i></div>
    <div data-g3m-corpo>
    <article class="av-cena" data-g3m-pagina="1">
      <h2>${esc(titulo)}</h2>
      <p class="av-legenda">${esc(linha || '')}</p>
      <div class="g2-cena-fluxo">${cartao('Amostra pronta', 'com a marca do cliente')}${seta}<span class="g2-balao">Posso te mandar o vídeo para olhar?</span>${seta}${cartao('Pacote mensal', 'preço e prazo fechados', ok('sem promessa vazia'))}</div>
      ${oferta ? `<p class="av-legenda">${esc(oferta)}</p>` : ''}
      <div class="av-fatos" aria-label="Oferta, preço e risco">
        ${fato('Para quem vender', esc(quem))}
        ${fato('Quanto cobrar', `<b>${esc(faixa)}</b>. Faixa sugerida e mediana pedida, não garantia: feche escopo, prazo e revisões antes de começar.`)}
        ${fato('Por que agora', esc(cresce))}
        ${fato('Limite e risco', 'Só use marca, logo, foto e música com direito de uso. Abordagem uma a uma; crescimento de mercado não promete cliente para ninguém.')}
      </div>
      ${precos?.length ? `<ul class="av-links">${precos.map((f) => `<li>${esc(f.texto)} <span>${f.url ? `<a href="${esc(f.url)}" target="_blank" rel="noopener">${esc(f.fonte || 'fonte')}</a>` : esc(f.fonte || '')}${f.data ? `, ${esc(f.data)}` : ''}</span></li>`).join('')}</ul>` : ''}
      <p class="av-dica">${icone('lightbulb')} <b>Dica de dentro:</b> a amostra é o seu vendedor. Gaste o tempo nela, não em apresentação sobre você.</p>
    </article>
    <article class="av-cena" data-g3m-pagina="2" hidden>
      <h2>Do zero ao primeiro cliente</h2>
      <ol class="av-passos">${passos.map((x) => `<li class="av-passo"><div><h3>${esc(x.titulo)}</h3><p class="av-legenda">${esc(x.texto)}</p>${x.prompt ? `<div class="av-terminal">${esc(x.prompt)}</div>${copiar(x.prompt, 'o pedido')}` : ''}${x.link ? `<p><a class="btn pequeno" href="${esc(x.link.href)}">${esc(x.link.rotulo)}</a></p>` : ''}</div></li>`).join('')}</ol>
      <h3>A primeira mensagem, para copiar</h3>
      <div class="av-terminal">${esc(MENSAGEM_VENDA)}</div>${copiar(MENSAGEM_VENDA, 'a mensagem')}
      <div class="av-alerta"><span class="tri">${icone('triangle-alert')}</span><span><b>Erro comum:</b> mandar preço antes de a pessoa ver a amostra, ou disparar a mesma mensagem para todo mundo. Amostra primeiro, uma conversa por vez, pacote depois do sim.</span></div>
      ${cuidados?.length ? `<div class="av-check"><b>Cuidados:</b><ul>${cuidados.map((c) => `<li>${esc(typeof c === 'string' ? c : c.texto || '')}</li>`).join('')}</ul></div>` : ''}
      <div class="av-check"><b>Deu certo quando:</b><ul>
        <li>A amostra com a marca dele foi enviada e vista.</li>
        <li>Pacote, preço, prazo e revisões ficaram combinados antes da produção.</li>
        <li>A entrega abriu no celular do cliente, pronta para postar, sem retrabalho.</li></ul></div>
    </article>
    </div>
    <nav class="av-nav"><button type="button" class="btn fantasma" data-g3m-voltar disabled>Voltar</button>
      <span class="av-conta" data-g3m-conta>Página 1 de 2 · Entender e decidir</span>
      <button type="button" class="btn acao" data-g3m-avancar>Ir para a execução</button></nav>
  </section>`;
}

export function montarMetodoVenda(raiz, sinal) {
  const el = raiz.querySelector('[data-g3-metodo]');
  if (!el) return;
  let i = 0;
  const desenhar = () => {
    el.querySelectorAll('[data-g3m-pagina]').forEach((p, k) => { p.hidden = k !== i; });
    el.querySelector('[data-g3m-barra]').style.width = `${(i + 1) * 50}%`;
    el.querySelector('.av-barra').setAttribute('aria-valuenow', String(i + 1));
    el.querySelector('[data-g3m-conta]').textContent = i === 0 ? 'Página 1 de 2 · Entender e decidir' : 'Página 2 de 2 · Executar e conferir';
    el.querySelector('[data-g3m-voltar]').disabled = i === 0;
    el.querySelector('[data-g3m-avancar]').textContent = i === 0 ? 'Ir para a execução' : 'Voltar ao mapa do Em alta';
  };
  el.addEventListener('click', async (e) => {
    const cp = e.target.closest('[data-copiar]');
    if (cp) { try { await navigator.clipboard.writeText(cp.dataset.copiar); cp.textContent = 'Copiado'; } catch { cp.textContent = 'Selecione e copie'; } return; }
    if (e.target.closest('[data-g3m-voltar]')) { i = 0; desenhar(); return; }
    if (e.target.closest('[data-g3m-avancar]')) {
      if (i === 0) { i = 1; desenhar(); el.scrollIntoView({ behavior: 'smooth', block: 'start' }); }
      else location.hash = '#/em-alta';
    }
  }, { signal: sinal });
  desenhar();
}
