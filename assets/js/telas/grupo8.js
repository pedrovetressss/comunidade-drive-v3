// Grupo 8 — Aprenda em 1 min em 2 páginas por card (clone de teste,
// 22/12/2026). Os 8 termos e as 14 dicas ganham cena própria, ganho, custo
// e limite na cara, rota pelo perfil do Quiz, execução com pedido copiável,
// erro comum, checklist, Materiais e Anotações. O card do OmniRoute é o
// aprovado 9/10 e não entra aqui. Não toca Quiz, ilha 1, grupos 2-7,
// oficial nem app-previa.
import { esc } from '../ui.js?v=202612221000';
import * as C from '../conta.js?v=202612221000';
import * as D from '../dados.js?v=202612221000';
import { rotaDoPerfil } from './aula-visual.js?v=202612221000';

const A = '../assets/midia/aula-visual/';
const icone = (n) => `<img class="g2-icone" src="${A}icones/${n}.svg" alt="" aria-hidden="true">`;
const seta = `<span class="g2-seta" aria-hidden="true">\u2192</span>`;
const cartao = (b, s) => `<span class="g2-cartao"><b>${esc(b)}</b><small>${esc(s)}</small></span>`;
const fato = (r, t) => `<div class="av-fato"><b>${esc(r)}</b><span>${esc(t)}</span></div>`;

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

// cena: fluxo próprio do card · ganho/custo/limite: decisão · passos/erro/
// checklist: execução · links: fonte oficial. O texto do card (ruim, bom,
// por que, bastidores) vem do aprenda.json e não é duplicado aqui.
const G8 = {
'base-llm':{cena:[['Você escreve','a pergunta, com o contexto'],['O LLM prevê','a continuação mais provável'],['Você confere','fato, número e data antes de usar']],ganho:'Entender o que a IA é evita pagar por promessa: ela escreve bem, mas não sabe o que não entrou na conversa nem o que veio depois do treino.',custo:'R$ 0 para entender e testar no plano grátis de qualquer IA.',limite:'Sem fonte na conversa, resposta confiante pode estar inventada. Fato que vale dinheiro pede conferência fora dela.',passos:[['Pergunte com contexto','Diga quem você é, o que quer e o formato da resposta. Pedido vago devolve a média da internet.'],['Peça a fonte','Quando a resposta trouxer número ou fato, peça de onde veio e confira num lugar oficial.'],['Teste o limite','Pergunte algo de hoje. Se ela responder sem pesquisar, você viu o corte do treino ao vivo.']],erro:'Tratar fluência como verdade. Texto bonito e fato errado saem com a mesma confiança.',check:['Sei explicar LLM sem usar a palavra inteligência','Peço fonte quando o fato vale dinheiro','Confiro número e data fora da IA'],links:[['https://www.anthropic.com/claude','Claude — página oficial'],['https://ai.google.dev/gemini-api/docs','Gemini — documentação oficial']],copiar:'Explique para um dono de loja, em 5 linhas, o que é um LLM, o que ele não sabe e um exemplo de quando ele inventa. Sem termo técnico sem explicar.'},
'base-open-source':{cena:[['Autor publica','código aberto no GitHub'],['Você usa e adapta','sem pagar licença do programa'],['Você confere','licença, manutenção e custo de rodar']],ganho:'Programa pronto de graça no lugar de assinar ferramenta: site, automação e sistema interno começam do que já funciona.',custo:'R$ 0 de licença na maioria. Rodar pode custar servidor, e adaptar custa seu tempo ou o do agente.',limite:'Aberto não quer dizer mantido nem seguro. Projeto abandonado e licença restritiva existem e estão escritos no repositório.',passos:[['Ache no GitHub','Busque o problema, não a marca. Olhe estrelas, última atualização e quantas pessoas usam.'],['Leia a licença','MIT e Apache permitem uso comercial com crédito. Outras pedem cuidado: leia antes de vender em cima.'],['Rode pequeno','Instale numa pasta separada, teste com dado de exemplo e só depois ponha dado real.']],erro:'Baixar o primeiro resultado e pôr dado de cliente. Sem olhar manutenção e licença, o grátis vira retrabalho.',check:['Confira licença antes de usar comercialmente','Projeto teve atualização recente','Testei com dado de exemplo primeiro'],links:[['https://github.com/','GitHub — onde o código aberto fica'],['https://choosealicense.com/','Choose a License — o que cada licença permite']],copiar:'Quero resolver [problema] com código aberto. Liste 3 projetos do GitHub, com licença, última atualização, o que custa rodar e o risco de cada um. Não instale nada ainda.'},
'base-cli':{cena:[['Terminal aberto','na pasta do projeto'],['IA lê os arquivos','e edita direto no lugar'],['Você confere','o que mudou, arquivo por arquivo']],ganho:'É o salto de copiar e colar para a IA trabalhar no projeto de verdade: página, sistema e automação saem em minutos, não em tarde de cola.',custo:'Tem rota grátis no computador (Antigravity, OpenCode). Claude Code pede plano pago. A cota do grátis acaba no meio de tarefa grande.',limite:'Precisa de computador. No celular, o app da IA conversa e escreve, mas não mexe nos seus arquivos.',celular:'Só celular: use o app do Muse ou do Gemini para planejar e escrever. Editar arquivo de projeto pede computador; não finja que o chat fez isso.',passos:[['Abra na pasta certa','A IA só enxerga a pasta onde foi aberta. Pasta errada, trabalho no lugar errado.'],['Peça uma parte por vez','Uma tela ou uma correção, com o pronto definido. Depois confira antes da próxima.'],['Confira a mudança','Peça a lista do que mudou e abra o resultado. Aceitar sem olhar é como assinar sem ler.']],erro:'Abrir na pasta errada ou pedir o projeto inteiro. O erro se espalha e ninguém sabe onde começou.',check:['Abri na pasta do projeto','Pedi uma parte com pronto definido','Vi a lista do que mudou'],links:[['https://docs.anthropic.com/en/docs/claude-code','Claude Code — documentação oficial'],['https://opencode.ai/','OpenCode — site oficial']],copiar:'Você está na pasta do meu projeto. Primeiro liste os arquivos e me diga em 3 linhas o que este projeto é. Não mude nada ainda.'},
'base-mcp':{cena:[['Sua ferramenta','Drive, Gmail, planilha'],['Conector MCP','a tomada padrão'],['IA lê e mexe','no dado real, com sua permissão']],ganho:'A IA para de trabalhar com o que você colou e passa a ler a planilha, o e-mail e o arquivo de verdade. É onde o tempo economizado aparece.',custo:'O protocolo é aberto e grátis. Alguns conectores pedem conta da ferramenta; o custo é o dela, dito antes de ligar.',limite:'Quem liga, autoriza. Conector com permissão de apagar apaga. Comece só leitura e libere escrita onde faz sentido.',celular:'Só celular: conectores aparecem nos apps de algumas IAs, mas ligar e controlar permissão é bem mais claro no computador.',passos:[['Escolha uma ferramenta','Comece pela que você abre todo dia: planilha, Drive ou e-mail. Uma de cada vez.'],['Ligue só leitura','Autorize ler primeiro. Teste com uma pergunta cuja resposta você já sabe.'],['Libere escrita com regra','Só depois, e diga o que ela nunca faz sem perguntar: apagar, enviar, cobrar.']],erro:'Ligar tudo com permissão total no primeiro dia. Um pedido mal entendido mexe onde não devia.',check:['Comecei com uma ferramenta só','Teste com resposta que eu já sabia','Escrita tem regra do que nunca faz sozinha'],links:[['https://modelcontextprotocol.io/','MCP — site oficial do protocolo']],copiar:'Quero ligar você na minha [ferramenta] só para ler. Antes de qualquer permissão, liste o que você conseguiria ver, o que conseguiria mudar e o que eu devo deixar desligado.'},
'base-api':{cena:[['Seu site ou planilha','faz o pedido sozinho'],['API responde','texto, dado ou ação'],['Cliente recebe','sem você copiar e colar']],ganho:'É o que transforma IA de conversa em funcionário do sistema: responde, classifica e gera dentro do seu processo, toda vez igual.',custo:'API cobra por uso, por token. Tarefa pequena custa centavos; volume sem teto vira conta. Ponha limite de gasto na conta.',limite:'Chave de API é senha do seu bolso. Chave no site público é chave de todo mundo.',celular:'Só celular: dá para entender e planejar. Ligar API em sistema pede computador ou quem monte para você.',passos:[['Defina a tarefa','Uma tarefa repetida e conferível: classificar mensagem, resumir pedido, gerar resposta padrão.'],['Ponha teto de gasto','Antes da primeira chamada, limite mensal na conta do provedor. Sem teto, sem teste.'],['Guarde a chave fora do site','Chave fica no servidor, nunca no código que o visitante baixa.']],erro:'Colar a chave no HTML da página para funcionar rápido. Qualquer pessoa copia e gasta na sua conta.',check:['Tarefa é repetida e conferível','Teto de gasto ligado antes do teste','Chave fora do código público'],links:[['https://platform.openai.com/docs','OpenAI — documentação oficial da API'],['https://ai.google.dev/gemini-api/docs','Gemini — documentação oficial da API']],copiar:'Quero usar API de IA para [tarefa repetida]. Liste o que entra, o que sai, o custo estimado por 1.000 chamadas e onde a chave fica guardada. Sem código ainda.'},
'base-agente':{cena:[['Você dá a meta','e as regras do jogo'],['Agente executa','passo a passo com ferramentas'],['Você aprova','o que sai para o mundo']],ganho:'Chat responde; agente entrega: pesquisa, monta, testa e volta com o resultado. É a diferença entre conselho e trabalho feito.',custo:'Rota grátis existe no computador e nos apps. Agente rodando muito gasta cota ou crédito por uso, dito antes.',limite:'Agente sem regra gasta, apaga e envia. Autonomia sem aprovação é risco, não vantagem.',passos:[['Dê meta e limite','O que entregar, até quando, o que nunca fazer sem perguntar e quanto pode gastar.'],['Peça o plano','Antes de executar, ele lista os passos. Erro no plano custa 1 minuto; no resultado, uma tarde.'],['Aprove a saída','Confira o entregue antes de publicar, enviar ou cobrar. A assinatura continua sua.']],erro:'Dar acesso total e meta vaga. Ele escolhe o caminho mais provável, não o seu.',check:['Meta, limite e gasto ditos antes','Vi o plano antes da execução','Aprovei antes de sair para o mundo'],links:[['https://www.anthropic.com/engineering/building-effective-agents','Anthropic — como agentes eficazes são montados']],copiar:'Meta: [resultado]. Regras: nunca [apagar/enviar/cobrar] sem me perguntar, gasto máximo [valor]. Primeiro me mostre o plano em passos curtos. Não execute ainda.'},
'base-langgraph':{cena:[['Passo 1','lê e classifica'],['Passo 2','decide o caminho'],['Passo 3','executa e registra']],ganho:'Agente em passos controlados, em vez de um prompt gigante que ninguém sabe onde quebrou. É o kit de quem vende automação séria.',custo:'Biblioteca aberta, R$ 0. O custo é o modelo que roda em cada passo e o tempo de montar direito.',limite:'Para tarefa simples, é canhão para matar mosquito. Prompt direto resolve; grafo entra quando há decisão e retorno.',celular:'Só celular: entenda o conceito aqui. Montar grafo pede computador e código.',passos:[['Desenhe os passos','No papel: o que entra, quem decide, onde pode voltar. Sem desenho, sem código.'],['Um passo, um teste','Cada nó testado sozinho com entrada de exemplo antes de ligar no próximo.'],['Registre cada decisão','Log do caminho que o agente tomou. Sem registro, erro vira mistério.']],erro:'Começar pelo framework antes do desenho. Você ganha código bonito e processo confuso.',check:['Passos desenhados antes do código','Cada passo testado sozinho','Decisão do agente fica registrada'],links:[['https://langchain-ai.github.io/langgraph/','LangGraph — documentação oficial'],['https://python.langchain.com/docs/introduction/','LangChain — documentação oficial']],copiar:'Quero montar um agente que [tarefa]. Desenhe os passos como um grafo simples: entrada, decisão, caminho de volta e onde registro o que ele fez. Sem código ainda.'},
'base-tokens':{cena:[['Texto entra','quebrado em pedaços'],['Cada pedaço conta','limite e preço'],['Texto sai','e também gasta']],ganho:'Quem entende token para de queimar cota: conversa enxuta, documento cortado e modelo certo para cada tarefa.',custo:'É a unidade da cobrança por uso. Em português, a mesma frase costuma gastar mais token que em inglês.',limite:'Janela de contexto tem teto. Passou dele, o começo da conversa perde força ou some.',passos:[['Corte o que não decide','Cole só o trecho que importa, não o documento inteiro. Menos token, resposta mais focada.'],['Resuma e recomece','Conversa longa vira resumo de 10 linhas numa conversa nova, com as regras no topo.'],['Modelo certo por tarefa','Tarefa simples em modelo barato; modelo forte só onde o erro custa caro.']],erro:'Colar tudo sempre, por segurança. Você paga mais e a IA presta menos atenção no que importa.',check:['Colo só o trecho que decide','Conversa longa vira resumo','Modelo forte só onde erro custa caro'],links:[['https://platform.openai.com/tokenizer','OpenAI — contador oficial de tokens']],copiar:'Resuma o que decidimos, o que está pronto, o que falta e as regras que passei, em 10 linhas. Vou colar numa conversa nova.'},
'texto-na-imagem':{cena:[['Gerador desenha','a cena sem texto'],['Espaço vazio','onde a palavra entra'],['Editor escreve','texto exato, trocável']],ganho:'Banner e capa sem letra torta e sem gastar 10 gerações: preço e data trocam em segundos, sem gerar imagem nova.',custo:'R$ 0 a mais: editor grátis resolve. O que economiza é geração e retrabalho.',limite:'Gerador novo acerta palavra curta às vezes. Promoção, preço e data não são lugar de apostar.',passos:[['Peça a cena sem texto','Foto, fundo e espaço vazio onde o texto vai. Diga o lado do espaço.'],['Escreva no editor','Canva, Figma ou HTML: texto de verdade, com acento e preço certos.'],['Guarde o modelo','Mesma arte, troque só preço e data na próxima campanha.']],erro:'Pedir a arte pronta com texto e corrigir geração por geração. Cada tentativa é cota queimada.',check:['Imagem gerada sem nenhum texto','Palavra escrita no editor, conferida','Modelo guardado para trocar o preço'],links:[['https://www.canva.com/','Canva — editor oficial']],copiar:''},
'prompt-ruim-bom':{cena:[['Seu post real','o exemplo do seu jeito'],['Pedido fechado','preço, dia, público, limite'],['Legenda sua','sem cara de IA']],ganho:'Legenda que parece sua vende mais que texto genérico: o cliente reconhece a loja, não o robô.',custo:'R$ 0. O investimento é colar um post seu de exemplo.',limite:'Exemplo ruim, saída ruim. Cole o post que você mais gostou de ter feito.',passos:[['Cole um post seu','Um só, o melhor. Ele pesa mais que qualquer adjetivo de tom.'],['Feche o pedido','Produto, preço, dia, público e tamanho. Fato fechado não vira chute.'],['Diga o que não quer','Sem descubra, no máximo 1 emoji: corta o vício que denuncia IA.']],erro:'Pedir tom descontraído sem exemplo. Ela devolve a média da internet com emoji.',check:['Colei um post meu de exemplo','Preço, dia e público no pedido','Disse o que não quero no texto'],links:[],copiar:''},
'entenda-antes-de-pedir':{cena:[['Transcrição aberta','o conteúdo de verdade'],['Colada na conversa','agora ela sabe'],['Resumo com minuto','você confere em segundos']],ganho:'Resumo que você pode usar para decidir, não texto bonito inventado a partir do título.',custo:'R$ 0. Custa 1 minuto abrindo a transcrição no YouTube.',limite:'Vídeo sem transcrição pede outro caminho: baixar o áudio e transcrever, ou assistir o trecho que importa.',passos:[['Abra a transcrição','Na descrição do vídeo, Mostrar transcrição. Copie tudo.'],['Cole e feche o pedido','Resuma só da transcrição, em pontos, com o minuto de cada um.'],['Confira um ponto','Abra o vídeo no minuto citado. Bateu, o resto merece confiança.']],erro:'Mandar só o link e confiar. Ela lê título e descrição e completa o resto com probabilidade.',check:['Transcrição colada na conversa','Resumo só do que foi colado','Conferi um minuto no vídeo'],links:[['https://support.google.com/youtube/answer/100078','YouTube — ajuda oficial sobre transcrições']],copiar:''},
'formula-planilha':{cena:[['Seu Excel','idioma e separador ditos'],['Colunas nomeadas','onde cada dado mora'],['Fórmula certa','funciona na primeira colada']],ganho:'Planilha que soma certo sem tarde de erro: preço, venda e estoque conferidos na hora.',custo:'R$ 0. Custa dizer programa, idioma e onde estão os dados.',limite:'Fórmula certa com dado sujo continua errada. Data como texto e valor com espaço quebram qualquer soma.',passos:[['Diga programa e idioma','Excel em português, Google Planilhas: nome de função e separador mudam.'],['Mostre onde mora o dado','Coluna A data, coluna B valor, resultado na E2. Sem endereço, ela chuta.'],['Confira com soma manual','Some 3 linhas na mão e compare. Bateu, a fórmula merece confiança.']],erro:'Pedir a fórmula sem dizer o idioma. Vem em inglês, com vírgula, e o Excel mostra erro.',check:['Programa e idioma ditos','Colunas e célula do resultado ditas','Conferi com soma manual de 3 linhas'],links:[['https://support.microsoft.com/pt-br/excel','Microsoft — ajuda oficial do Excel']],copiar:''},
'cliente-chato':{cena:[['Papel crítico','investidor que viu fechar'],['5 motivos','para dar errado'],['Teste barato','antes de gastar']],ganho:'Você descobre o problema por teste de uma semana, não depois de assinar aluguel e comprar estoque.',custo:'R$ 0 para a crítica. O teste barato é o que separa ideia de aposta.',limite:'Crítica de IA não substitui cliente real. Ela aponta risco; quem valida é gente pagando.',passos:[['Troque o papel','Investidor cético, cliente chato, concorrente: papel muda a resposta.'],['Peça motivos fechados','5 motivos para dar errado, não o que você acha. Número fecha o pedido.'],['Teste um por semana','Cada risco vira um teste barato com resultado que você vê.']],erro:'Perguntar o que acha da ideia. Pergunta aberta devolve elogio, não ajuda.',check:['Papel crítico definido','Motivos em número fechado','Um teste barato rodando esta semana'],links:[],copiar:''},
'clonar-pagina':{cena:[['Página salva','arquivos completos'],['Estrutura copiada','seções e espaçamento reais'],['Seu conteúdo','texto, foto e marca seus']],ganho:'Página com desenho provado em horas, sem pagar template nem começar do zero no escuro.',custo:'Rota grátis no computador resolve. Publicar pode ser grátis arrastando a pasta.',limite:'Estrutura é referência; texto, foto e marca dos outros não se copia. E página salva não traz o sistema por trás dela.',celular:'Só celular: salvar página completa e recriar pede computador. No celular, guarde a referência e monte quando tiver acesso a um.',passos:[['Salve a página completa','Ctrl+S, Página completa: HTML, CSS e imagens vêm juntos.'],['Recrie num arquivo só','Index.html com CSS dentro, mesma estrutura, seu conteúdo.'],['Confira no celular','Abra no telefone antes de publicar. É onde o cliente vai ver.']],erro:'Mandar só o link. Pelo link ela lê texto, inventa o desenho e devolve página genérica.',check:['Página salva completa na pasta','Conteúdo trocado pelo meu','Conferi aberta no celular'],links:[['https://www.netlify.com/','Netlify — publicar arrastando a pasta']],copiar:''},
'contexto-demais':{cena:[['Cláusula achada','trecho exato entre aspas'],['Página dita','você abre e confere'],['Não achei','resposta permitida']],ganho:'Multa, prazo e condição conferidos em 10 segundos, sem ler 80 páginas nem confiar em chute.',custo:'R$ 0 a mais. Custa pedir trecho e página, não resumo.',limite:'Documento escaneado como foto pode não ser lido. Se ela não citar trecho, não confie.',passos:[['Peça trecho e página','Cópia exata entre aspas, com a página. Isso obriga achar a fonte.'],['Permita não achei','Sem essa saída, ela completa com contrato parecido e escreve com certeza.'],['Confira na página','Abra o PDF na página citada e leia as 3 linhas.']],erro:'Perguntar direto e aceitar o valor. Em documento grande, o meio recebe menos atenção e cláusula parecida se mistura.',check:['Trecho exato entre aspas','Página citada e conferida','Não achei era resposta permitida'],links:[],copiar:''},
'pedir-tudo-loop':{cena:[['Parte 1 só','uma tela funcionando'],['Pronto definido','o que você vai ver'],['Próxima parte','em cima do que funciona']],ganho:'App e página saem sem loop de correção comendo crédito: erro pequeno, com endereço só.',custo:'Menos crédito queimado em correção. Parte por vez é a economia.',limite:'Parte pequena demais também atrasa. O tamanho certo é uma tela ou uma função conferível.',passos:[['Corte em partes','Login, cardápio e pagamento são 3 entregas, não um pedido.'],['Defina o pronto','Pronto quer dizer: vejo produtos e preço no celular. Pare aí e me mostre.'],['Só avance conferido','Parte aprovada vira base. A próxima não quebra o que já funciona.']],erro:'Pedir o app inteiro e clicar corrigir em loop. Quatro partes quebram juntas e ninguém sabe a causa.',check:['Uma parte por pedido','Pronto definido antes de começar','Parte conferida antes da próxima'],links:[],copiar:''},
'peca-a-prova':{cena:[['Teste rodado','não só escrito'],['Prova mostrada','print, link, e-mail'],['Sem teste dito','o que ficou faltando']],ganho:'Você descobre que não funciona antes do cliente. Pronto sem prova é só a palavra mais provável.',custo:'R$ 0. Custa pedir a prova em vez de aceitar o sim.',limite:'Agente sem acesso ao sistema não testa tudo. O honesto é dizer o que ficou sem testar.',passos:[['Peça o teste agora','Preencha, clique, envie: ação real, não descrição.'],['Exija a prova','Print da tela, e-mail que chegou, link abrindo. Sem prova, sem pronto.'],['Liste o não testado','O que não deu para testar fica escrito, para você conferir.']],erro:'Perguntar se já está funcionando. A resposta sim é o fim mais provável do texto.',check:['Teste rodado de verdade','Prova vista por mim','Não testado ficou listado'],links:[],copiar:''},
'resuma-e-recomece':{cena:[['Resumo de 10 linhas','decisão, pronto, falta, regra'],['Conversa nova','limpa e rápida'],['Regra no topo','de volta valendo']],ganho:'Resposta rápida e regra respeitada de novo, sem pagar token relendo horas de conversa.',custo:'Economiza cota: conversa nova lê 10 linhas, não o histórico inteiro.',limite:'Resumo perde detalhe fino. Decisão importante fica também anotada fora da conversa.',passos:[['Peça o resumo fechado','Decidido, pronto, falta e regras, em 10 linhas.'],['Cole na conversa nova','Primeira mensagem, antes do pedido novo.'],['Confira a regra','Peça para repetir a regra principal. Repetiu certo, pode seguir.']],erro:'Seguir na mesma conversa desde segunda. O começo perde força e o erro corrigido volta.',check:['Resumo em 10 linhas colado','Conversa nova começada','Regra principal repetida certo'],links:[],copiar:''},
'corrija-com-o-erro':{cena:[['Print do problema','o que você vê'],['Erro do console','arquivo e linha'],['Correção pequena','só isso, sem mexer no resto']],ganho:'Correção no lugar certo na primeira, sem quebrar o que estava bom a cada arruma.',custo:'Menos tentativa, menos crédito. Erro colado é o atalho.',limite:'Erro sem passo que causa ainda é chute. Diga o clique exato que dispara o problema.',celular:'Só celular: print você manda fácil. Console do navegador pede computador; no celular, descreva o toque exato e o que aparece.',passos:[['Cole print e erro','F12, aba Console: copie a mensagem vermelha inteira.'],['Diga o passo que causa','Clico sem escolher horário e o botão dá este erro.'],['Peça só isso','Corrija só isso, sem mexer no resto, e me diga como conferir.']],erro:'Escrever não funcionou, arruma. Ela chuta uma causa por vez e mexe no que estava bom.',check:['Print e erro colados','Passo que causa dito','Correção limitada a um ponto'],links:[],copiar:''},
'salve-antes-de-mudar':{cena:[['Commit antes','ponto de salvamento'],['Mudança grande','sem medo de testar'],['Voltou em 1 comando','se ficou pior']],ganho:'Você deixa o agente arriscar layout e função sem perder a versão que vendia ontem.',custo:'R$ 0: Git é grátis e o commit leva segundos.',limite:'Commit salva arquivo, não banco de dados nem conta externa. Dado real pede cópia própria.',celular:'Só celular: commit é coisa de computador. No celular, não autorize mudança grande em projeto que você não pode desfazer.',passos:[['Commit com mensagem clara','Antes do layout novo: você sabe o que aquele ponto guarda.'],['Mudança depois do ponto','Só então o agente refaz. Antes e depois existem separados.'],['Compare e decida','Piorou, volta para o commit. Melhorou, novo commit fecha o ciclo.']],erro:'Refazer o layout inteiro sem salvamento. Ficou pior e a versão de ontem não existe mais.',check:['Commit feito antes da mudança','Mensagem diz o que o ponto guarda','Sei o comando para voltar'],links:[['https://git-scm.com/downloads','Git — download oficial']],copiar:''},
'regras-num-arquivo':{cena:[['Arquivo de regras','empresa, tom, preço, nunca'],['Conversa nova','já começa sabendo'],['Preço mudou','troca num lugar só']],ganho:'Toda conversa nasce com preço atual e tom certo. Você para de explicar tudo de novo e de errar preço velho.',custo:'R$ 0. Custa 15 minutos montando os 4 blocos uma vez.',limite:'Regra escrita não é regra seguida sempre. Preço e promessa continuam conferidos antes de enviar ao cliente.',passos:[['Monte os 4 blocos','O que a empresa faz, tom de voz, tabela atual e lista nunca faça.'],['Ponha onde ela lê sozinha','Projeto no Claude ou ChatGPT, CLAUDE.md no Claude Code.'],['Atualize num lugar só','Preço mudou, arquivo muda. Nada de caçar conversa antiga.']],erro:'Explicar de novo em toda conversa. Um dia você esquece o preço novo e ela usa o antigo.',check:['4 blocos escritos uma vez','Arquivo lido no começo da conversa','Preço atualizado num lugar só'],links:[['https://docs.anthropic.com/en/docs/claude-code/memory','Claude Code — memória e CLAUDE.md, documentação oficial']],copiar:''},
'plano-antes-do-codigo':{cena:[['Plano curto','arquivos e mudanças listados'],['Risco visível','antes de virar código'],['Você aprova','só então ele mexe']],ganho:'Erro achado no plano custa 1 minuto. O mesmo erro em 300 linhas custa uma tarde e pode expor chave secreta.',custo:'R$ 0. O modo de plano já vem no agente.',limite:'Plano bom não garante código bom. A prova continua sendo testar o entregue.',celular:'Só celular: plano você aprova de qualquer lugar. Executar mudança em sistema pede computador e conferência.',passos:[['Peça o plano primeiro','Arquivos que vai criar ou mudar, o que cada mudança faz, o que pode quebrar.'],['Procure o risco','Chave secreta, apagar dado, mexer no que funciona: aparece em linguagem simples.'],['Aprove por escrito','Só depois do sim ele escreve código. Sem sim, sem mudança.']],erro:'Deixar conectar direto no banco. Ele decide sozinho onde guardar cada coisa, inclusive a chave.',check:['Plano listado antes do código','Risco procurado no plano','Aprovação dada por escrito'],links:[['https://docs.anthropic.com/en/docs/claude-code','Claude Code — documentação oficial']],copiar:''},
};

const ROTA = {
  celular: 'No celular, faça no app do Muse ou do Gemini, com o pedido copiável da página 2. O que pede computador está dito no limite, sem fingir que o chat fez.',
  pc_gratis: 'No computador sem gastar, use Antigravity ou OpenCode e o plano grátis da IA. A cota acaba em tarefa grande: parte por vez, conferindo cada uma.',
  pc_investindo: 'No computador investindo, Claude Code ou o plano pago da sua IA: sessão maior e menos teto. O limite do card continua valendo igual.',
};
const rotaBtn = (id, t, s, atual) => `<button type="button" class="av-opcao g2-rota" data-rota="${id}" aria-pressed="${atual === id}"><span><b>${t}</b><small>${s}</small></span></button>`;

export async function aprendaDetalhe(id) {
  const a = await D.aprenda();
  const c = a.cards.find((x) => x.id === id);
  if (!c || c.visual === 'omniroute') return { titulo: a.titulo, html: `<div class="card vazio"><h2>Card não encontrado</h2><p><a href="#/1-minuto">Voltar ao Aprenda em 1 min</a></p></div>` };
  const g = G8[c.id];
  const n = a.cards.indexOf(c) + 1;
  return {
    titulo: c.titulo,
    html: `${CSS}<p><a href="#/1-minuto">\u2190 Aprenda em 1 min</a> <span class="fraco">· card ${n} de ${a.cards.length} · ${esc(c.nivel)} · grátis</span></p>
    <section class="av" data-g8="${esc(c.id)}" aria-label="${esc(c.titulo)}">
    <div class="av-barra" role="progressbar" aria-valuemin="0" aria-valuemax="2" aria-valuenow="1" aria-label="Progresso do card"><i data-av-barra style="width:50%"></i></div>
    <div class="av-abas" role="tablist" aria-label="Partes do card">
      <button type="button" role="tab" aria-selected="true" data-av-aba="passos">Passo a passo</button>
      <button type="button" role="tab" aria-selected="false" data-av-aba="materiais">Materiais</button>
      <button type="button" role="tab" aria-selected="false" data-av-aba="anotacoes">Anotações</button>
    </div>
    <div data-av-corpo></div>
    <nav class="av-nav"><button type="button" class="btn fantasma" data-av-voltar>Voltar</button>
      <span class="av-conta" data-av-conta></span>
      <button type="button" class="btn acao" data-av-avancar>Ir para a execução</button></nav>
    </section>`,
    montar: (el, sinal) => montar(el, c, g, sinal),
  };
}

function telas(c, g, rota) {
  const cena = `<div class="g2-cena-fluxo">${g.cena.map(([b, s], i) => `${i ? seta : ''}${cartao(b, s)}`).join('')}</div>`;
  const abertura = c.base
    ? `<p class="av-legenda"><b>O que é:</b> ${esc(c.o_que_e)}</p><p class="av-legenda"><b>Pensa assim:</b> ${esc(c.pensa_assim)}</p>`
    : `<p class="av-legenda"><b>Do jeito errado:</b> ${esc(c.ruim.texto)} <b>Volta:</b> ${esc(c.ruim.resultado)}</p>
       <p class="av-legenda"><b>Do jeito certo, volta:</b> ${esc(c.bom.resultado)}</p>
       <p class="av-legenda"><b>Por que funciona:</b> ${esc(c.por_que)}</p>`;
  const p1 = `<article class="av-cena"><h2>${esc(c.titulo)}</h2>${cena}${abertura}
    <div class="av-fatos">${fato('Você ganha', g.ganho)}${fato('Quanto custa', g.custo)}${fato('Limite e risco', g.limite)}</div>
    <h3>Sua rota, pelo seu perfil do Quiz</h3>
    <div class="av-opcoes">${rotaBtn('celular', 'Só celular', 'App do Muse ou do Gemini', rota)}${rotaBtn('pc_gratis', 'Computador, sem gastar', 'Antigravity ou OpenCode, plano grátis', rota)}${rotaBtn('pc_investindo', 'Computador, investindo', 'Claude Code ou plano pago', rota)}</div>
    <p class="av-dica">${icone('lightbulb')} ${esc(rota === 'celular' && g.celular ? g.celular : ROTA[rota])}</p></article>`;
  const pedido = c.base ? g.copiar : c.bom.texto;
  const p2 = `<article class="av-cena"><h2>Execute e confira</h2>
    <ol class="av-passos">${g.passos.map(([t, x]) => `<li class="av-passo"><div><h3>${esc(t)}</h3><p class="av-legenda">${esc(x)}</p></div></li>`).join('')}</ol>
    <div class="av-terminal">${esc(pedido)}</div>
    <button type="button" class="av-copiar" data-copiar="${esc(pedido)}">Copiar o pedido</button>
    <p class="av-alerta"><span class="tri">${icone('triangle-alert')}</span><span><b>Erro comum:</b> ${esc(g.erro)}</span></p>
    <div class="av-check"><b>Deu certo quando</b><ul>${g.check.map((x) => `<li>${esc(x)}</li>`).join('')}</ul></div></article>`;
  return [{ rotulo: 'entende e decide', corpo: p1 }, { rotulo: 'executa e confere', corpo: p2 }];
}

function materiais(c, g) {
  const bast = c.por_tras?.length ? `<section class="av-cena"><h2>Bastidores da IA</h2>${c.por_tras.map((x) => `<p class="av-legenda">${esc(x)}</p>`).join('')}</section>` : '';
  const links = g.links.length ? `<section class="av-cena"><h2>Links oficiais</h2><ul class="av-links">${g.links.map(([u, t]) => `<li><a href="${esc(u)}" target="_blank" rel="noopener">${esc(t)}</a></li>`).join('')}</ul></section>` : '';
  return `<div class="av-materiais">${links}${bast}
    <section class="av-cena"><h2>Resumo para guardar</h2>
    <p class="av-legenda"><b>Ganho:</b> ${esc(g.ganho)}</p>
    <p class="av-legenda"><b>Custo:</b> ${esc(g.custo)} <b>Limite:</b> ${esc(g.limite)}</p>
    <p class="av-legenda"><b>Erro comum:</b> ${esc(g.erro)}</p></section></div>`;
}

function montar(raiz, c, g, sinal) {
  const el = raiz.querySelector(`[data-g8="${c.id}"]`);
  if (!el || !g) return;
  let rota = rotaDoPerfil(); let i = 0; let aba = 'passos';
  const corpo = el.querySelector('[data-av-corpo]');
  function desenhar() {
    const ts = telas(c, g, rota);
    el.querySelector('[data-av-barra]').style.width = `${(i + 1) / ts.length * 100}%`;
    el.dataset.pagina = aba === 'passos' ? String(i + 1) : 'aba';
    el.querySelector('.av-barra').setAttribute('aria-valuenow', String(i + 1));
    el.querySelector('[data-av-conta]').textContent = aba === 'passos' ? `Página ${i + 1} de ${ts.length} · ${ts[i].rotulo}` : '';
    el.querySelector('[data-av-voltar]').disabled = aba !== 'passos' || i === 0;
    el.querySelector('[data-av-avancar]').textContent = aba !== 'passos' ? 'Voltar ao passo a passo' : i === ts.length - 1 ? 'Concluir o card' : 'Ir para a execução';
    el.querySelectorAll('[data-av-aba]').forEach((b) => b.setAttribute('aria-selected', String(b.dataset.avAba === aba)));
    if (aba === 'materiais') corpo.innerHTML = materiais(c, g);
    else if (aba === 'anotacoes') {
      const salvo = C.lembrado(`anotacao-aprenda-${c.id}`) || '';
      corpo.innerHTML = `<section class="av-cena"><h2>Suas anotações</h2>
        <p class="av-legenda">Anote o que funcionou no seu caso e o número que provou. Fica salvo neste aparelho, só para você.</p>
        <textarea data-av-nota rows="5" style="width:100%;border:2px solid #e2def0;border-radius:14px;padding:12px;font:inherit" placeholder="O que você quer lembrar deste card?">${esc(salvo)}</textarea></section>`;
      corpo.querySelector('[data-av-nota]').addEventListener('input', (e) => C.lembrar(`anotacao-aprenda-${c.id}`, e.target.value));
    } else corpo.innerHTML = ts[i].corpo;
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
        C.lembrar(`grupo8-${c.id}-feita`, true);
        corpo.innerHTML = `<article class="av-cena"><h2>Card concluído. ${icone('party-popper')}</h2>
          <p class="av-legenda">Você entendeu o ganho, o custo e o limite, e tem o pedido copiável para executar. Guarde o resultado que provou e siga para o próximo card.</p>
          <p class="av-dica">${icone('lightbulb')} <a href="#/1-minuto">Voltar aos 23 cards do Aprenda em 1 min</a>.</p></article>`;
        el.querySelector('[data-av-barra]').style.width = '100%';
        el.querySelector('[data-av-conta]').textContent = 'Página 2 de 2 · concluída';
      }
    }
  }, { signal: sinal });
  desenhar();
}
