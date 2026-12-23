// Grupo 7 — Engenharia de IA por estudo (clone de teste, 22/12/2026).
// Profundidade onde há vantagem real (RAG, agentes, avaliação, produção),
// repetido agrupado sem inflar: 286 sessões em 23 etapas, 151 módulos + 14
// projetos, cada módulo numa etapa só. Cena própria por etapa, 2 páginas,
// rota pelo perfil do Quiz, ganho/custo/limite/peso na cara, módulos do
// estudo (engenharia.json) como passos da página 2 com tópicos e prompt do
// tutor copiável. Não toca Quiz, ilha 1, OmniRoute, card aprovado, grupos
// 2-6, oficial nem app-previa.
import { esc } from '../ui.js?v=202612221000';
import * as C from '../conta.js?v=202612221000';
import { rotaDoPerfil } from './aula-visual.js?v=202612221000';

const A = '../assets/midia/aula-visual/';
const icone = (n) => `<img class="g2-icone" src="${A}icones/${n}.svg" alt="" aria-hidden="true">`;
const seta = `<span class="g2-seta" aria-hidden="true">\u2192</span>`;
const copiar = (t, r) => `<button type="button" class="av-copiar g2-copiar" data-copiar="${esc(t)}">Copiar ${esc(r)}</button>`;
const fato = (r, t) => `<div class="av-fato"><b>${esc(r)}</b><span>${t}</span></div>`;
const cartao = (b, s) => `<span class="g2-cartao"><b>${esc(b)}</b><small>${esc(s)}</small></span>`;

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

.g7-chip{display:inline-block;vertical-align:2px;margin-left:6px;border:2px solid #17102b;border-radius:99px;padding:3px 10px;font-size:.78rem;font-weight:900;background:#f2f9e2;white-space:nowrap}
.g7-peso{display:grid;gap:8px}
.g7-topicos{border:1.5px solid #e2def0;border-radius:14px;padding:10px 14px;background:#fbfaff}
.g7-topicos summary{cursor:pointer;font-weight:800;color:#17102b}
.g7-topicos ul{margin:10px 0 4px;padding-left:20px;color:#5c5570;line-height:1.5;display:grid;gap:6px}
.g7-faixa{background:#fff;color:#17102b;border-radius:22px;padding:20px 18px;display:grid;gap:12px;box-shadow:0 18px 40px rgba(10,4,40,.28);margin:18px 0}
.g7-faixa h2{color:#17102b;margin:0;font-size:1.35rem;line-height:1.15}
.g7-faixa p{margin:0;color:#5c5570;line-height:1.5}.g7-faixa b{color:#17102b}
.g7-faixa .g2-cena-fluxo{justify-content:flex-start}
</style>
`;

const MAT = {
  base: [['https://www.python.org/downloads/', 'Python — download oficial'], ['https://fastapi.tiangolo.com/', 'FastAPI — documentação oficial'], ['https://www.postgresql.org/download/', 'PostgreSQL — download oficial'], ['https://docs.docker.com/get-started/', 'Docker — guia oficial'], ['https://git-scm.com/downloads', 'Git — download oficial']],
  modelo: [['https://aistudio.google.com/', 'Google AI Studio — chave grátis do Gemini'], ['https://docs.anthropic.com/', 'Anthropic — documentação oficial'], ['https://platform.openai.com/docs', 'OpenAI — documentação oficial']],
  agentes: [['https://python.langchain.com/docs/introduction/', 'LangChain — documentação oficial'], ['https://langchain-ai.github.io/langgraph/', 'LangGraph — documentação oficial'], ['https://modelcontextprotocol.io/', 'MCP — site oficial do protocolo']],
  rag: [['https://qdrant.tech/documentation/', 'Qdrant — documentação oficial do banco vetorial'], ['https://aistudio.google.com/', 'Google AI Studio — chave grátis do Gemini']],
  seguranca: [['https://owasp.org/www-project-top-10-for-large-language-model-applications/', 'OWASP — Top 10 de riscos em apps de LLM']],
  producao: [['https://docs.github.com/en/actions', 'GitHub Actions — documentação oficial'], ['https://docs.docker.com/get-started/', 'Docker — guia oficial']],
  nuvem: [['https://aws.amazon.com/bedrock/', 'Amazon Bedrock — página oficial'], ['https://cloud.google.com/vertex-ai', 'Vertex AI — página oficial'], ['https://azure.microsoft.com/pt-br/products/ai-foundry', 'Azure AI Foundry — página oficial']],
  ajuste: [['https://huggingface.co/docs/peft', 'PEFT/LoRA — documentação oficial'], ['https://colab.research.google.com/', 'Google Colab — GPU grátis para modelo pequeno']],
  mostrar: [['https://github.com/', 'GitHub — onde o projeto fica aberto para mostrar'], ['https://modelcontextprotocol.io/', 'MCP — site oficial do protocolo']],
};
const ROTA_PC = {
  pc_gratis: 'Computador com Antigravity (agy) grátis e chave grátis do Gemini quando a etapa chamar modelo. Você roda o código, lê o erro e confere o resultado antes de aceitar.',
  pc_investindo: 'Computador com Claude Code no plano pago e a chave do modelo que você escolher. Sessão maior, sem parar no teto do grátis; o custo por uso continua dito na etapa.',
};
const CEL = 'No celular você estuda o conceito, usa o prompt do tutor e anota a decisão. O limite é claro: código, servidor e teste rodam no computador.';
const CEL_CARREIRA = 'No celular esta etapa anda de verdade: você treina a resposta em voz alta, grava e anota onde travou. O computador só entra para rever o projeto.';
const ROTA_NOME = { celular: 'Só tenho celular', pc_gratis: 'Tenho computador e não quero gastar', pc_investindo: 'Tenho computador e topo investir' };

// Cena, vantagem, risco, erro e dica próprios por etapa. Custo, peso, módulos,
// tópicos e testes vêm de engenharia.json (fonte do estudo), sem número inventado.
const G7 = {
'engenharia-de-ia-1-1':{mat:'base',t:'Sem base, a IA vira muleta que quebra',cena:[['API sua','FastAPI + PostgreSQL'],['README claro','outra pessoa roda'],['Docker','sobe igual em qualquer máquina']],intro:'Aqui não tem LLM ainda, e é de propósito: quem não entrega um serviço comum não sustenta um sistema de IA em produção. É a base que a vaga testa primeiro e onde mora a maioria dos incidentes.',ganho:'Você passa a construir, depurar e publicar software de verdade — a habilidade que separa quem usa IA de quem cobra para construir com ela.',risco:'É a etapa mais longa dos Fundamentos (22 sessões do estudo). Pular ela cobra juros em todas as outras.',erro:'Erro comum: pedir para a IA escrever o serviço inteiro e não saber explicar nenhuma parte. Saída: um arquivo por vez, teste rodando e você explicando o que cada parte faz.',dica:'o teste de verdade é outra pessoa clonar e rodar só com o README, sem você do lado.'},
'engenharia-de-ia-1-2':{mat:'modelo',t:'Entenda por que a resposta muda',cena:[['Temperatura 0','resposta estável'],['Temperatura 1','resposta variada'],['5 respostas','comparadas lado a lado']],intro:'Token, atenção, temperatura e limite de contexto explicam custo, demora e alucinação. Sem esse modelo mental, cada resposta estranha vira chute e cada conta vira surpresa.',ganho:'Você escolhe modelo e parâmetro pela tarefa e pelo bolso, em vez de pagar o modelo mais caro para tudo.',risco:'Conceito sem teste não fixa. Cada módulo pede um experimento curto no modelo, não decoreba de número.',erro:'Erro comum: decorar ranking de modelo. Saída: montar lista curta pelo ranking e decidir com teste seu, na sua tarefa.',dica:'conte os tokens do mesmo texto em português e em inglês: a diferença aparece na conta.'},
'engenharia-de-ia-1-3':{mat:'modelo',t:'Do chat solto ao software confiável',cena:[['Streaming','resposta aos poucos'],['Ferramenta sua','o modelo chama a função'],['Erro tratado','timeout e 429 sem cair']],intro:'Chamar a API é fácil; difícil é saída estruturada validada, ferramenta com argumento certo, nova tentativa e registro de custo. É o centro do trabalho diário de quem constrói com IA.',ganho:'Seu app aguenta uso real: responde rápido, não quebra no primeiro erro e você sabe quanto cada pedido custou.',risco:'Chave de API no front-end vaza e a conta é sua. Chave só no servidor, desde o primeiro teste.',erro:'Erro comum: confiar no texto livre do modelo onde o programa precisa de dado. Saída: saída estruturada com schema e conserto automático quando vier fora do formato.',dica:'registre tokens e demora em todo pedido; sem log, você não acha onde o fluxo falhou nem quanto gastou.'},
'engenharia-de-ia-1-4':{mat:'modelo',t:'Prompt bom se mede, não se acha',cena:[['Versão A','prompt de hoje'],['20 exemplos','mesmos casos'],['Versão B','nota maior vence']],intro:'Engenharia de prompt pesa pouco na entrevista e muito no dia a dia: uma instrução melhor resolve em minutos o que código levaria horas. O salto é trocar impressão por medição.',ganho:'Você melhora comportamento sem trocar de modelo nem pagar mais por pedido, e prova a melhora com número.',risco:'Prompt sozinho não protege contra instrução escondida no texto do usuário. Isso se trata na etapa de segurança.',erro:'Erro comum: mudar cinco coisas e comemorar uma resposta boa. Saída: uma mudança por versão, mesmos 20 exemplos, nota comparada.',dica:'guarde os exemplos de teste junto do prompt; eles valem mais que o prompt.'},
'engenharia-de-ia-2-1':{mat:'rag',t:'A IA respondendo com os seus documentos',cena:[['Documentos reais','limpos e cortados'],['Embeddings','busca por sentido'],['Resposta','com o trecho achado']],intro:'RAG é o tema mais pedido nas vagas e o que a empresa mais compra: responder com o dado dela, não com o que o modelo decorou. Aqui você monta a base do zero, sem framework escondendo a mecânica.',ganho:'É o serviço que negócio local e empresa pagam: atendimento e busca interna sobre documento próprio.',risco:'Documento bagunçado gera resposta bagunçada. A qualidade nasce na ingestão e no corte, não no modelo.',erro:'Erro comum: culpar o modelo quando a busca trouxe o trecho errado. Saída: olhar primeiro o que a busca retornou.',dica:'faça 10 perguntas cuja resposta você sabe e conte quantas vieram com a fonte certa.'},
'engenharia-de-ia-2-2':{mat:'rag',t:'Busca que acha por palavra e por sentido',cena:[['Palavra exata','código, nome, SKU'],['Sentido','pergunta com outras palavras'],['Híbrida','as duas juntas']],intro:'Busca só vetorial erra o óbvio: código de produto, nome próprio e número. Juntar busca esparsa com densa é o ajuste que mais conserta RAG que “quase acerta”.',ganho:'Menos resposta errada por trecho errado — o defeito que faz cliente cancelar sistema de IA.',risco:'Híbrida sem medição vira enfeite. Compare no mesmo conjunto de perguntas antes de manter.',erro:'Erro comum: usar busca vetorial para tudo. Saída: escolher densa, esparsa ou híbrida pelo tipo de pergunta.',dica:'guarde fonte e data de cada pedaço; documento velho respondendo como novo é erro silencioso.'},
'engenharia-de-ia-2-3':{mat:'rag',t:'App de RAG que cita e sabe dizer “não sei”',cena:[['Pergunta','do usuário'],['Citação','fonte ao lado da resposta'],['Sem evidência','“não sei”, sem inventar']],intro:'Reranking, pergunta transformada e citação transformam demo em produto: a resposta mostra de onde veio e admite quando não sabe. É isso que empresa compra e entrevista cobra.',ganho:'Um app publicável e demonstrável, com a confiança que atendimento e documento interno exigem.',risco:'Citação não garante verdade: garante rastreio. A nota do sistema se mede na ilha de avaliação.',erro:'Erro comum: mandar mais trechos para “melhorar”. Saída: reranking para mandar trecho melhor, não mais trecho.',dica:'resposta sem fonte em pergunta importante é defeito, não detalhe de formatação.'},
'engenharia-de-ia-3-1':{mat:'agentes',t:'Agente que usa ferramenta e se recupera',cena:[['Tarefa','precisa de 3 ferramentas'],['Uma cai','erro no meio'],['Recuperação','ele tenta outro caminho']],intro:'Agente é o modelo decidindo o próximo passo com ferramenta, estado e limite. Tema quente em vaga e em produto — desde que não trave no primeiro erro.',ganho:'Você constrói o que roda sozinho com controle: o salto de “chat que responde” para “sistema que faz”.',risco:'Sem limite de passos, agente entra em loop e queima cota. Limite e aprovação humana desde o começo.',erro:'Erro comum: agente para tarefa que um fluxo fixo resolve melhor e mais barato. Saída: saber quando não fazer agente.',dica:'desligue uma ferramenta de propósito e leia o rastro: é aí que você vê se ele se recupera.'},
'engenharia-de-ia-3-2':{mat:'agentes',t:'Protótipo não é produção',cena:[['Limites','passos, custo, acesso'],['Rastro','cada decisão registrada'],['Recuperação','falha sem perder tudo']],intro:'Vários agentes, LangGraph, ambiente isolado e confiabilidade: a parte que separa a demo bonita do sistema que aguenta usuário de verdade.',ganho:'Um agente que você pode deixar rodando para cliente sem medo de loop, vazamento ou ação sem aprovação.',risco:'Ação que envia, paga ou apaga nunca sem aprovação humana, mesmo com o agente “confiável”.',erro:'Erro comum: somar agente para parecer avançado. Saída: um agente bem limitado vence três brigando.',dica:'leia o rastro inteiro de uma tarefa real antes de confiar no resumo que o agente conta.'},
'engenharia-de-ia-3-3':{mat:'agentes',t:'Contexto é orçamento, não depósito',cena:[['Janela cheia','qualidade cai e custo sobe'],['Compactação','fica só o que decide'],['Estado fora','tarefa longa sem esquecer']],intro:'Engenharia de contexto decide o que entra, o que comprime e o que sai da janela. É o que mantém qualidade e custo sob controle quando a tarefa fica longa.',ganho:'Tarefa longa mais barata e mais certa: menos token pago por lixo que não muda a decisão.',risco:'Compactar demais apaga a decisão importante. Meça antes e depois, não confie na sensação.',erro:'Erro comum: jogar histórico inteiro e resultado bruto de ferramenta na janela. Saída: filtrar antes de entrar.',dica:'o menor contexto que resolve a decisão de agora é o contexto certo.'},
'engenharia-de-ia-4-1':{mat:'modelo',t:'“Como você sabe que funciona?”',cena:[['Conjunto de testes','casos reais, inclusive difíceis'],['Nota por versão','comparação justa'],['Regressão','piorou, não publica']],intro:'Avaliação pesa 10 no dia a dia porque é ela que responde se a mudança melhorou ou só pareceu. Sem suíte, cada ajuste de prompt é uma aposta.',ganho:'Você muda prompt, modelo e busca sem medo: a nota avisa antes do cliente perceber.',risco:'LLM como juiz erra também. Confira na mão uma amostra das notas dele.',erro:'Erro comum: testar só caso fácil e bonito. Saída: caso real, caso de borda e falha conhecida no conjunto.',dica:'mesmo conjunto de testes para comparar versões; trocar o teste junto invalida a comparação.'},
'engenharia-de-ia-4-2':{mat:'rag',t:'Meça o RAG antes de mexer nele',cena:[['Busca','achou o trecho certo?'],['Resposta','usou o trecho sem inventar?'],['Nota','antes e depois do ajuste']],intro:'RAG falha em dois lugares diferentes: buscar errado e responder errado com o trecho certo. Medir separado diz onde consertar, em vez de trocar tudo no escuro.',ganho:'Você para de gastar tempo e cota no ajuste errado e mostra número para cliente e entrevista.',risco:'Nota alta em pergunta fácil esconde falha real. O conjunto precisa das perguntas que o usuário faz.',erro:'Erro comum: trocar modelo quando o problema era o corte do documento. Saída: medir busca e resposta separadas.',dica:'anote a nota antes de qualquer mudança; sem o antes, o depois não prova nada.'},
'engenharia-de-ia-4-3':{mat:'seguranca',t:'Ataque o seu app antes de alguém fazer',cena:[['Instrução escondida','dentro do documento'],['Agente','tentando obedecer'],['Defesa em camadas','dado não é ordem']],intro:'Prompt injection, vazamento e ferramenta com acesso demais são os riscos próprios de app de IA. Aqui você ataca o seu sistema e põe defesa em camadas, testando de novo.',ganho:'Um app que pode tocar dado e ferramenta de cliente sem obedecer documento malicioso.',risco:'Os testes são no seu app. Atacar sistema dos outros não é o conteúdo nem o caminho.',erro:'Erro comum: confiar só no prompt de sistema para proteger. Saída: menor acesso possível, aprovação em ação perigosa e defesa fora do prompt.',dica:'texto que vem de fora é dado, nunca ordem — essa frase organiza todas as defesas.'},
'engenharia-de-ia-5-1':{mat:'producao',t:'Desenhe antes de construir caro',cena:[['Problema','produto e usuário'],['Arquitetura','modelo, cache, contexto'],['Custo','para 1.000 usuários']],intro:'Desenho de sistema é defender cada escolha em qualidade, demora, custo e confiabilidade. É a conversa que separa quem monta demo de quem assina sistema.',ganho:'Você estima custo antes de gastar e sabe dizer quando complicaria — em cliente e em entrevista.',risco:'Desenho bonito sem número é opinião. Toda escolha carrega a troca que ela custa.',erro:'Erro comum: começar pela arquitetura mais complexa. Saída: começar simples e dizer o gatilho para complicar.',dica:'peça a alguém para achar o ponto fraco do seu documento; é o teste mais barato que existe.'},
'engenharia-de-ia-5-2':{mat:'producao',t:'Produção é operar, não só publicar',cena:[['Avaliação','portão de publicação'],['CI/CD','sobe sozinho, com trava'],['Monitoramento','quebrou, volta em minutos']],intro:'LLMOps junta versão de prompt, avaliação a cada mudança, container, publicação e monitoramento. É o que mantém o sistema bom depois que chegam usuários.',ganho:'Você publica sem medo e volta atrás rápido: menos incidente, menos retrabalho, cliente tranquilo.',risco:'Nuvem cobra pelo uso depois do nível grátis. Alerta de gasto antes de publicar, sempre.',erro:'Erro comum: publicar versão pior porque ninguém mediu. Saída: avaliação como portão, não como relatório.',dica:'desligue o que não usa no fim do estudo; nuvem esquecida cobra todo mês.'},
'engenharia-de-ia-5-3':{mat:'nuvem',t:'A plataforma que a empresa já compra',cena:[['Bedrock, Vertex, Azure','compare de verdade'],['Fazer ou comprar','peça por peça'],['Portabilidade','sem ficar preso']],intro:'Empresa grande compra plataforma gerenciada. Saber publicar nela, comparar custo e demora e não prender o app num recurso só dela é habilidade vendável.',ganho:'Você entra na conversa de quem decide orçamento de nuvem, com comparação medida e não torcida.',risco:'Crédito grátis acaba e a conta continua. Alerta de gasto em toda conta de nuvem.',erro:'Erro comum: escolher nuvem por fama. Saída: rodar o mesmo pedido em duas e comparar custo e demora.',dica:'liste o que precisaria mudar para migrar; se a lista assusta, você já está preso.'},
'engenharia-de-ia-6-1':{mat:'modelo',t:'Quando a tarefa não é só texto',cena:[['Imagem','nota, documento, gráfico'],['Voz','fala em tempo real'],['App no ar','lê ou fala, publicado']],intro:'Multimodal pesa menos na entrevista e resolve problema real: documento fotografado, áudio de cliente, busca entre imagem e texto. Aqui você publica um app assim.',ganho:'Você atende caso que texto não resolve, sabendo onde cada modalidade falha antes de prometer.',risco:'Imagem e áudio custam mais que texto e erram de outro jeito. Confira o que o modelo leu antes de usar.',erro:'Erro comum: confiar na leitura da imagem sem conferir campo a campo. Saída: medir acerto em 10 documentos reais.',dica:'voz de IA se avisa que é IA; confiança também é recurso do produto.'},
'engenharia-de-ia-6-2':{mat:'ajuste',t:'Ajuste só quando vencer o melhor prompt',cena:[['Prompt e busca','esgotados, com medição'],['LoRA','treino pequeno e barato'],['Comparação','mesmo conjunto de testes']],intro:'Fine-tuning pesa pouco no dia a dia e custa dado, treino e operação. A etapa ensina o critério: ajustar só quando prompt, busca e orquestração esgotaram de forma medida.',ganho:'Você não queima GPU nem semana de trabalho onde um prompt melhor resolvia de graça.',risco:'GPU grátis do Colab serve para modelo pequeno; maior pede GPU paga. Calcule antes de treinar.',erro:'Erro comum: começar pelo ajuste. Saída: provar primeiro que prompt e busca não bastam.',dica:'dado limpo vale mais que dado demais, e versão do dado se guarda junto do treino.'},
'engenharia-de-ia-6-3':{mat:'mostrar',t:'Sua ferramenta dentro do Claude',cena:[['Ferramenta sua','sistema ou dado real'],['Servidor MCP','a tomada padrão'],['Claude usando','sem você colar nada']],intro:'MCP é a tomada que liga o modelo às suas ferramentas. Construir um servidor para uma ferramenta real é projeto curto, demonstrável e muito pedido.',ganho:'Um projeto que mostra, em minutos, que você constrói integração de verdade — para vaga e para cliente.',risco:'Ferramenta exposta é acesso exposto: menor permissão possível e nada de segredo no código.',erro:'Erro comum: MCP de brinquedo, sem sistema real atrás. Saída: uma ferramenta que você ou um cliente usa.',dica:'projeto pequeno e terminado vale mais que grande e parado; README com problema, decisão e número.'},
'engenharia-de-ia-6-4':{mat:'mostrar',t:'Projeto bom que nunca vira dinheiro',cena:[['Projeto seu','já publicado e medido'],['Oferta com preço','para quem tem o problema'],['10 abordagens','uma a uma, sem spam']],intro:'Esta etapa junta tudo: escolher um projeto, montar oferta com preço e abordar empresas com esse problema. É onde a engenharia encontra o caixa.',ganho:'A chance de o estudo virar primeiro cliente, com prova aberta em vez de promessa.',risco:'Abordagem em massa queima seu nome. Dez empresas certas, uma a uma, com o problema delas na frase.',erro:'Erro comum: mostrar tecnologia em vez de problema resolvido. Saída: oferta pelo resultado e pelo número medido.',dica:'grave 2 minutos explicando uma decisão do projeto; quem explica bem, vende bem.'},
'engenharia-de-ia-7-1':{mat:'rag',cel:CEL_CARREIRA,t:'Cenário real, resposta treinada',cena:[['“O RAG piorou”','cenário de produção'],['Sua resposta','causa, medida, conserto'],['Gravada','para ouvir onde trava']],intro:'Carreira é opcional e não ensina conceito novo: converte o que você construiu em resposta de entrevista, começando pelos cenários de RAG e agentes.',ganho:'Você para de travar em pergunta técnica porque já respondeu ela em voz alta, com caso seu.',risco:'Decorar resposta pronta quebra na primeira pergunta seguinte. Responda com caso real e número.',erro:'Erro comum: responder teoria sem decisão. Saída: problema, troca que você fez e número que provou.',dica:'explique um projeto seu em 2 minutos, cronometrado; se passar disso, ainda não está claro.'},
'engenharia-de-ia-7-2':{mat:'producao',cel:CEL_CARREIRA,t:'Defenda o desenho sob pressão',cena:[['Problema novo','na hora'],['Desenho','simples primeiro'],['Trocas','custo, demora, qualidade']],intro:'Entrevista de desenho de sistema cobra o documento da ilha de Produção em voz alta: começar simples, estimar custo e dizer quando complicaria.',ganho:'Você defende decisão como engenheiro, não como quem decorou arquitetura da internet.',risco:'Desenho complexo demais no começo é o erro que mais derruba candidato bom.',erro:'Erro comum: pular requisito e custo. Saída: perguntar usuário, volume e orçamento antes de desenhar.',dica:'toda escolha com a troca que ela custa; essa frase organiza a resposta inteira.'},
'engenharia-de-ia-7-3':{mat:'mostrar',cel:CEL_CARREIRA,t:'Rodada completa, sem surpresa',cena:[['Simulação inteira','do começo ao fim'],['3 perguntas fracas','anotadas'],['Repetir','só onde travou']],intro:'A rodada completa junta estratégia, cenário, desenho e defesa dos seus projetos. O produto da etapa é a lista das suas 3 perguntas mais fracas.',ganho:'Você chega na entrevista real já tendo errado aqui, onde errar é grátis.',risco:'Simulação sem anotar fraqueza vira só sensação. Anote, treine o ponto e repita.',erro:'Erro comum: estudar conceito novo na véspera. Saída: treinar defesa do que você já construiu.',dica:'atualizado sem correr atrás de modinha: saiba o que mudou e o que continua igual.'},
};

export const ehGrupo7 = (jornadaId) => jornadaId === 'engenharia-de-ia';

function dados(eng, m) {
  const e = eng.estudos.find((x) => x.id === m.estudo);
  const modulos = e ? e.modulos.filter((x) => (m.modulos || []).includes(x.id)) : [];
  return { e, modulos, sessoes: modulos.reduce((a, x) => a + (x.sessoes || 0), 0) };
}
function promptModulo(eng, m, x) {
  if (x.tipo !== 'modulo') return `Quero construir o projeto "${x.titulo}" da etapa ${m.numero} (${m.titulo}). O que ele precisa ter: ${x.grupos.flatMap((g) => g.itens.map((i) => i.titulo)).join('; ')}. No fim eu preciso conseguir: ${x.resultado}. Me ajude a planejar em passos pequenos, um por vez, e espere eu terminar cada passo antes de seguir. Não escreva o projeto inteiro por mim: revise o que eu fizer e aponte o que falta.`;
  return eng.prompt_tutor.texto.replace('{missao}', `${m.numero} · ${m.titulo}`).replace('{modulo}', `${x.id} · ${x.titulo}`)
    .replace('{topicos}', x.grupos.flatMap((g) => g.itens.map((i) => i.titulo)).join('; ')).replace('{resultado}', x.resultado);
}

function telas(j, m, eng, rota) {
  const g = G7[m.id]; const { e, modulos, sessoes } = dados(eng, m);
  const rotas = { celular: g.cel || CEL, ...ROTA_PC };
  const cena = `<div class="g2-cena-fluxo">${g.cena.map(([b, s], k) => (k ? seta : '') + cartao(b, s)).join('')}</div>`;
  const passos = modulos.map((x) => `<li class="av-passo"><div>
      <h3>${x.tipo === 'projeto' ? 'Projeto: ' : ''}${esc(x.titulo)} <span class="g7-chip">${x.sessoes}&nbsp;${x.sessoes === 1 ? 'sessão' : 'sessões'}</span></h3>
      <p class="av-legenda"><b>No fim deste módulo:</b> ${esc(x.resultado)}</p>
      ${x.modelo_mental ? `<p class="av-legenda">${esc(x.modelo_mental)}</p>` : ''}
      <details class="g7-topicos"><summary>Os ${x.grupos.reduce((a, gr) => a + gr.itens.length, 0)} tópicos deste módulo</summary>
        ${x.grupos.map((gr) => `${gr.titulo ? `<h4>${esc(gr.titulo)}</h4>` : ''}<ul>${gr.itens.map((i) => `<li><b>${esc(i.titulo)}:</b> ${esc(i.texto)}</li>`).join('')}</ul>`).join('')}</details>
      ${x.tente ? `<p class="av-legenda"><b>Tente:</b> ${esc(x.tente)}</p>` : ''}
      ${copiar(promptModulo(eng, m, x), x.tipo === 'projeto' ? 'o pedido do projeto' : 'o prompt do tutor')}
    </div></li>`).join('');
  const testes = m.abre_estudo && e ? e.primeiros_testes : [];
  return [
    { rotulo: 'Entender e decidir', titulo: g.t, corpo: `
      ${cena}
      <p class="av-legenda">${g.intro}</p>
      <h3>Esta etapa: ${esc(m.titulo)}</h3>
      <p class="av-legenda">Você entrega <b>${esc(m.resultado || '')}</b> — ${modulos.length} ${modulos.length === 1 ? 'módulo' : 'módulos'} do estudo ${esc(e ? e.titulo : '')}, ${sessoes} ${sessoes === 1 ? 'sessão' : 'sessões'} no seu ritmo, sem repetir módulo de outra etapa.</p>
      <h3>Sua rota, pelo seu perfil</h3>
      <div class="av-opcoes" role="group" aria-label="Escolha a sua situação">
        ${Object.keys(ROTA_NOME).map((r) => `<button type="button" class="av-opcao g2-rota" data-rota="${r}" aria-pressed="${String(rota === r)}"><span><b>${ROTA_NOME[r]}</b><small>${rotas[r]}</small></span>${rota === r ? '<span class="av-selo">Sua rota</span>' : ''}</button>`).join('')}
      </div>
      <div class="av-fatos" aria-label="Ganho, custo, limite e peso">
        ${fato('Você ganha', g.ganho)}${fato('Quanto custa', esc(e ? e.precisa.custo : 'R$ 0'))}${fato('Limite e risco', g.risco)}
        ${e ? fato('Quanto pesa', `Entrevista <b>${e.peso.entrevista.nota}/10</b> · dia a dia <b>${e.peso.trabalho.nota}/10</b> no estudo ${esc(e.titulo)}. O porquê de cada nota está em Materiais.`) : ''}
      </div>
      <p class="av-dica">${icone('lightbulb')} <b>Dica de dentro:</b> ${g.dica}</p>` },
    { rotulo: 'Executar e conferir', titulo: `Agora é fazer: ${m.titulo}`, corpo: `
      <p class="av-legenda">Os módulos já vêm agrupados nesta etapa, na ordem. Em cada um: leia os tópicos, copie o prompt do tutor, responda a pergunta dele e faça o exercício. Só avance com o módulo anterior conferido.</p>
      <ol class="av-passos">${passos}</ol>
      <div class="av-alerta"><span class="tri">${icone('triangle-alert')}</span><span>${g.erro}</span></div>
      <div class="av-check"><b>Deu certo quando:</b><ul>
        <li>Você entregou: ${esc(m.resultado || 'o resultado desta etapa')}.</li>
        ${testes.map((t) => `<li>${esc(t)}</li>`).join('')}
        <li>Você sabe dizer quanto custou (ou que foi R$ 0) e qual é o limite desta rota.</li></ul></div>` },
  ];
}

function materiais(j, m, eng) {
  const g = G7[m.id]; const { e, modulos } = dados(eng, m);
  return `<div class="av-materiais">
    <section class="av-cena"><h2>Links oficiais desta etapa</h2>
      <ul class="av-links">${(MAT[g.mat] || MAT.modelo).map(([href, t]) => `<li><a href="${href}" target="_blank" rel="noopener">${esc(t)}</a></li>`).join('')}</ul>
      <p class="av-legenda"><b>Fonte:</b> ${esc(eng.credito)}. Os módulos desta etapa são ${modulos.map((x) => esc(x.id)).join(', ')} do estudo ${esc(e ? e.titulo : '')}.</p></section>
    ${e ? `<section class="av-cena"><h2>O estudo por trás da etapa</h2>
      <p class="av-legenda">${esc(e.resumo)}</p>
      <p class="av-legenda"><b>Faz por você:</b> ${e.faz_por_voce.map(esc).join(' ')}</p>
      <p class="av-legenda"><b>Não faz:</b> ${e.nao_faz.map(esc).join(' ')}</p>
      <div class="g7-peso">
        <div class="av-linha-barra"><span>Entrevista</span><span class="av-trilho"><i style="width:${e.peso.entrevista.nota * 10}%"></i></span><b>${e.peso.entrevista.nota}/10</b></div>
        <div class="av-linha-barra"><span>Dia a dia</span><span class="av-trilho"><i style="width:${e.peso.trabalho.nota * 10}%"></i></span><b>${e.peso.trabalho.nota}/10</b></div>
      </div>
      <p class="av-legenda"><b>Por que pesa na entrevista:</b> ${esc(e.peso.entrevista.porque)}</p>
      <p class="av-legenda"><b>Por que pesa no dia a dia:</b> ${esc(e.peso.trabalho.porque)}</p>
      <p class="av-legenda"><b>Antes:</b> ${esc(e.pre)} <b>Custo:</b> ${esc(e.precisa.custo)}.</p>
      <p class="av-legenda"><b>Boas práticas:</b> ${e.boas_praticas.map(esc).join(' ')}</p></section>` : ''}
    <section class="av-cena"><h2>Como usar o prompt do tutor</h2>
      <p class="av-legenda">${esc(eng.prompt_tutor.como_usar)} Cole no Claude, no Gemini ou no ChatGPT, responda a pergunta de cada tópico e só peça o exercício no fim do módulo.</p></section>
    <section class="av-cena"><h2>Se travar</h2><p class="av-legenda">${g.erro} Volte à página 1, confira custo e rota, e só avance com o módulo anterior conferido.</p></section></div>`;
}

// Faixa da página da jornada: onde está a profundidade, o que foi agrupado e
// o que ficou enxuto de propósito. Números do dado (engenharia.json/jornadas.json).
export function faixaGrupo7HTML() {
  return `${CSS}<section class="g7-faixa" data-g7-faixa aria-label="Como esta jornada está organizada">
    <h2>Profundidade onde há vantagem, sem inflar</h2>
    <div class="g2-cena-fluxo">${cartao('286 sessões', 'em 23 etapas, sem módulo repetido')}${seta}${cartao('151 módulos + 14 projetos', 'cada um numa etapa só')}${seta}${cartao('Certificado', 'ilhas 1 a 6, no Pro')}</div>
    <p><b>Onde aprofundar:</b> busca em documentos, agentes, avaliação e produção — é onde estão o peso de entrevista e o serviço que empresa paga. Cada etapa diz a nota dos dois pesos antes de você investir tempo.</p>
    <p><b>O que ficou enxuto:</b> fundamentos agrupados sem repetir o Claude do zero, fine-tuning só quando vencer o melhor prompt medido, multimodal com o peso menor dito na cara e carreira como ilha opcional, fora do certificado.</p>
    <p><b>Custo dito antes:</b> R$ 0 nas ilhas 1 a 4 com a chave grátis do Gemini; nuvem e GPU cobram pelo uso nas ilhas 5 e 6, com alerta de gasto como parte da etapa.</p>
  </section>`;
}

export function fluxoGrupo7HTML(j, m) {
  return `${CSS}<section class="av" data-g7="${esc(m.id)}" aria-label="${esc(m.titulo)}">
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

export function montarGrupo7(raiz, j, m, eng, sinal) {
  const el = raiz.querySelector(`[data-g7="${m.id}"]`);
  if (!el || !eng) return;
  let rota = rotaDoPerfil(); let i = 0; let aba = 'passos';
  const corpo = el.querySelector('[data-av-corpo]');
  function desenhar() {
    const ts = telas(j, m, eng, rota);
    el.querySelector('[data-av-barra]').style.width = `${(i + 1) / ts.length * 100}%`;
    el.dataset.pagina = aba === 'passos' ? String(i + 1) : 'aba';
    el.querySelector('.av-barra').setAttribute('aria-valuenow', String(i + 1));
    el.querySelector('[data-av-conta]').textContent = aba === 'passos' ? `Página ${i + 1} de ${ts.length} · ${ts[i].rotulo}` : '';
    el.querySelector('[data-av-voltar]').disabled = aba !== 'passos' || i === 0;
    el.querySelector('[data-av-avancar]').textContent = aba !== 'passos' ? 'Voltar ao passo a passo' : i === ts.length - 1 ? 'Concluir a etapa' : 'Ir para a execução';
    el.querySelectorAll('[data-av-aba]').forEach((b) => b.setAttribute('aria-selected', String(b.dataset.avAba === aba)));
    if (aba === 'materiais') corpo.innerHTML = materiais(j, m, eng);
    else if (aba === 'anotacoes') {
      const salvo = C.lembrado(`anotacao-${m.id}`) || '';
      corpo.innerHTML = `<section class="av-cena"><h2>Suas anotações</h2>
        <p class="av-legenda">Anote módulo onde parou, custo, nota do teste ou a decisão que você tomou. Fica salvo neste aparelho, só para você.</p>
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
        C.lembrar(`grupo7-${m.id}-feita`, true);
        corpo.innerHTML = `<article class="av-cena"><h2>Etapa concluída. ${icone('party-popper')}</h2>
          <p class="av-legenda">Você entregou ${esc(m.resultado || 'o resultado desta etapa')}, com custo, peso e limite ditos antes. Guarde o número que provou e siga para a próxima etapa.</p>
          <p class="av-dica">${icone('lightbulb')} <a href="#/jornada/${esc(j.id)}">Voltar ao mapa da jornada e seguir para a próxima etapa</a>.</p></article>`;
        el.querySelector('[data-av-barra]').style.width = '100%';
        el.querySelector('[data-av-conta]').textContent = 'Página 2 de 2 · concluída';
      }
    }
  }, { signal: sinal });
  desenhar();
}
