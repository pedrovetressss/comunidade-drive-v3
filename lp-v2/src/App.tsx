import { useEffect, useState } from 'react'
import { ArrowRight, ArrowUpRight, BadgeCheck, Check, Gift, Play, ShieldCheck, Sparkles, Zap } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { Badge } from '@/components/ui/badge'
import { Accordion, AccordionContent, AccordionItem, AccordionTrigger } from '@/components/ui/accordion'
import { Marquee } from '@/components/magicui/marquee'

// Mesmos destinos reais da LP oficial (index.html + data/planos.json).
const APP = '../app/'
const CADASTRO = `${APP}#/cadastro`
const ENTRAR = `${APP}#/entrar`
const MENSAL = 'https://pay.cakto.com.br/iu75r45_1424472'
const ANUAL = 'https://pay.cakto.com.br/ikzz97x'
const img = (p: string) => `../assets/${p}`

function destino(h: string) {
  try { localStorage.setItem('drive-destino', JSON.stringify({ h, em: Date.now() })) } catch { /* sem armazenamento */ }
}

const wrap = 'mx-auto w-full max-w-[1180px] px-6'
const secao = 'py-16 md:py-24'
const titulo = 'text-[32px] leading-[1.08] font-extrabold md:text-5xl'
const linha = 'mt-4 max-w-[640px] text-base leading-relaxed text-muted-foreground md:text-lg'

function Cabeca({ children }: { children: React.ReactNode }) {
  return <p className="mb-4 text-xs font-bold tracking-[0.18em] text-secondary uppercase">{children}</p>
}

export default function App() {
  const [video, setVideo] = useState(false)
  useEffect(() => { document.title = 'Comunidade DRIVE · IA no seu trabalho e no seu negócio' }, [])

  const geradores = [
    { t: 'Crie sua página de vendas', d: 'Diga como quer seu site e a IA monta em 30 segundos.', capa: 'midia/capas/negocios/site-negocio-local-640.webp', cta: 'Criar minha página', href: CADASTRO, dest: '' },
    { t: 'Carrosséis automáticos com IA', d: 'Um time de IA que monta seus carrosséis virais ao vivo.', capa: 'midia/capas/guias/time-social-media-agentes-arte-640.webp', cta: 'Montar meus carrosséis', href: CADASTRO, dest: '' },
    { t: 'Sua animação pronta em segundos', d: 'A IA monta um vídeo com seu logo pronto pra você postar.', capa: 'midia/capas/guias/motion-com-ia-vocabulario-arte-640.webp', cta: 'Criar minha animação', href: CADASTRO, dest: '' },
    { t: 'Crie seu JARVIS', d: 'Seu assistente pessoal de IA no estilo do Homem de Ferro.', capa: 'midia/capas/jornadas/jarvis-640.webp', cta: 'Criar meu JARVIS', href: `${APP}#/jornada/jarvis`, dest: '#/jornada/jarvis/1' },
  ]
  const projetos = [
    { t: 'CRM de WhatsApp completo', d: 'Atendimento com IA, funil de vendas, Pix e agenda num lugar só. Sem pagar mensalidade.', capa: 'midia/capas/negocios/atendente-whatsapp-640.webp', dest: '#/projetos/zapflow' },
    { t: 'CRM completo pra clínicas', d: 'Agenda com sinal no Pix, prontuário, WhatsApp com IA e financeiro. Pronto pra instalar e vender pra consultório.', capa: 'midia/projetos/pulse/capa-640.webp', dest: '#/projetos/pulse' },
    { t: 'Ganhe comissão com grupos de ofertas', d: 'O projeto garimpa ofertas, põe seu link e posta nos grupos sozinho.', capa: 'midia/projetos/pega-oferta/capa-640.webp', dest: '#/projetos/pega-oferta' },
  ]
  const jornadas = [
    ['Agentes de IA trabalhando por você', 'Tarefas do dia a dia rodando sozinhas, com sua aprovação.', 'midia/capas/jornadas/openbot-640.webp', '#/jornada/openbot/1'],
    ['Venda sites na sua cidade', 'Ache negócio sem site, mande a prévia e receba no Pix.', 'midia/capas/jornadas/primeiro-dinheiro-640.webp', '#/jornada/venda-sites-locais/1'],
    ['Atendimento automático no WhatsApp', 'Responde, cobra no Pix e marca reunião por você.', 'midia/capas/jornadas/atendimento-automatico-640.webp', '#/jornada/atendimento-whatsapp/1'],
    ['Anúncios que vendem, com IA', 'Crie o anúncio e entenda o que está funcionando.', 'midia/capas/jornadas/anuncios-com-ia-640.webp', '#/jornada/anuncios-com-ia/1'],
    ['Seu app publicado nas lojas', 'Do zero ao Google Play e à App Store, sem programar.', 'midia/capas/jornadas/seu-software-640.webp', '#/jornada/crie-seu-app/1'],
    ['Seu jogo pronto pra compartilhar', 'Crie, teste e mande o link pra qualquer pessoa jogar.', 'midia/capas/jornadas/crie-seu-jogo-640.webp', '#/jornada/crie-seu-jogo/1'],
    ['Claude do zero ao avançado', 'Da primeira tarefa até ele criar projetos por você.', 'midia/capas/guias/kit-inicial-claude-code-arte-640.webp', '#/jornada/claude-do-zero/1'],
  ] as const
  const niveis = [
    [1, 'Aprendiz', 'Você está começando a usar IA nas suas tarefas.'],
    [2, 'Praticante', 'A IA já faz parte do seu trabalho toda semana.'],
    [3, 'Profissional', 'Uma tarefa sua roda sozinha com IA.'],
    [4, 'Especialista', 'Outras pessoas usam um sistema de IA que você fez.'],
    [5, 'Referência', 'Outras pessoas aprendem com você ou pagam pelo que você faz com IA.'],
  ] as const
  const perguntas = [
    ['Preciso saber programar?', 'Não. As jornadas usam o Claude, o ChatGPT ou o Gemini no plano grátis, e a Engenharia de IA começa do básico.'],
    ['Funciona pelo celular?', 'Sim. Você cria e avança pelo celular ou pelo PC. Alguns projetos mais avançados pedem computador.'],
    ['Preciso pagar alguma ferramenta de IA?', 'Para começar, não: dá para usar as versões grátis. Algumas ferramentas são pagas, outras têm forma gratuita de usar, e algumas coisas pedem o Claude ou o ChatGPT instalados no computador.'],
    ['O que acontece depois que eu pago?', 'A Cakto confirma o pagamento e o seu Pro liga sozinho no e-mail que você usou na compra, em poucos minutos. Use o mesmo e-mail da sua conta na Comunidade DRIVE.'],
    ['Comprei com outro e-mail. E agora?', 'Fale com o suporte no WhatsApp com o e-mail da compra e o da conta. A gente junta os dois.'],
    ['Como cancelo o mensal ou o anual?', 'Pelo link no e-mail da Cakto ou pelo suporte no WhatsApp. O Pro desliga quando a Cakto confirma o cancelamento, e a cobrança seguinte não acontece.'],
    ['Você avança mais rápido no Pro?', 'Não. Você avança com etapas concluídas, igual para todo mundo.'],
  ] as const
  const abas = [
    ['Início', 'Você diz em que a IA pode te ajudar hoje e recebe o plano do que criar.', 'inicio'],
    ['Jornada', 'As ilhas e etapas do seu nível, com recompensas e o certificado no fim.', 'jornada'],
    ['Biblioteca', 'Skills, métodos e materiais prontos pra usar quando você quiser.', 'biblioteca'],
    ['Negócios', 'Ferramentas pra site, posts, anúncios e atendimento aos seus clientes.', 'negocios'],
  ] as const

  return (
    <div className="min-h-screen bg-background text-foreground antialiased">
      <a href="#principal" className="sr-only focus:not-sr-only focus:absolute focus:z-50 focus:bg-primary focus:px-4 focus:py-2">Pular para o conteúdo</a>
      <header className="sticky top-0 z-40 border-b border-border bg-background/92 backdrop-blur">
        <div className={`${wrap} flex h-16 items-center justify-between`}>
          <a href="../" className="font-display text-xl font-extrabold tracking-tight">Drive <span className="text-secondary">AI</span></a>
          <nav className="hidden items-center gap-8 text-sm font-medium md:flex" aria-label="Seções">
            <a className="hover:text-secondary" href="#teste-agora">Teste agora</a>
            <a className="hover:text-secondary" href="#jornada">Jornada</a>
            <a className="hover:text-secondary" href="#por-dentro">Por dentro</a>
            <a className="hover:text-secondary" href="#planos">Planos</a>
          </nav>
          <Button asChild variant="outline" className="rounded-full border-foreground/25 bg-transparent font-bold"><a href={ENTRAR}>Entrar</a></Button>
        </div>
      </header>

      <main id="principal">
        {/* HERO */}
        <section data-secao="hero" className="border-b border-border">
          <div className={`${wrap} grid items-center gap-12 py-14 md:grid-cols-[1.15fr_0.85fr] md:py-24`}>
            <div>
              <Badge variant="outline" className="rounded-full border-secondary/40 px-3 py-1 text-secondary">Comunidade DRIVE</Badge>
              <h1 className="mt-6 text-[40px] leading-[1.04] font-extrabold md:text-[68px]">
                A IA cria seus conteúdos virais, sites e programas. <span className="text-secondary">Você só aprova.</span>
              </h1>
              <p className="mt-6 max-w-[560px] text-lg leading-relaxed text-muted-foreground">
                Você escolhe o que quer criar. A IA faz o trabalho enquanto você avança pelas ilhas e ganha habilidades.
              </p>
              <div className="mt-8 flex flex-wrap gap-3">
                <Button asChild size="lg" className="h-13 rounded-full px-7 text-base font-bold shadow-[var(--shadow-2)]">
                  <a href={CADASTRO}>Testar grátis agora <ArrowRight /></a>
                </Button>
                <Button asChild size="lg" variant="outline" className="h-13 rounded-full border-foreground/25 bg-transparent px-7 text-base font-bold">
                  <a href={ENTRAR}>Entrar</a>
                </Button>
              </div>
              <p className="mt-4 text-sm text-muted-foreground">Grátis e sem cartão. <a href="#planos" className="font-bold text-secondary underline underline-offset-4">Ou libere tudo no Pro.</a></p>
              <dl className="mt-12 grid max-w-[520px] grid-cols-3 divide-x divide-border border-y border-border py-5">
                {[['13', 'jornadas'], ['38', 'ilhas'], ['129', 'etapas']].map(([n, r]) => (
                  <div key={r} className="px-4 first:pl-0"><dt className="sr-only">{r}</dt><dd className="font-display text-3xl font-extrabold">{n}</dd><dd className="text-sm text-muted-foreground">{r}</dd></div>
                ))}
              </dl>
            </div>
            <div className="relative mx-auto w-full max-w-[340px]">
              <div className="overflow-hidden rounded-[2rem] border border-foreground/15 bg-noite p-2 shadow-[var(--shadow-4)]">
                <img src={img('midia/capas/telas/abas/inicio.jpg')} alt="Tela inicial do aplicativo Drive AI" className="w-full rounded-[1.6rem]" width="780" height="1688" fetchPriority="high" />
              </div>
              <p className="mt-4 text-center text-sm text-muted-foreground">O app da comunidade, no seu celular.</p>
            </div>
          </div>
        </section>

        {/* VÍDEO */}
        <section data-secao="video" className={secao} aria-labelledby="t-video">
          <div className={wrap}>
            <Cabeca>Veja funcionando</Cabeca>
            <h2 id="t-video" className={titulo}>Tudo num <span className="text-secondary">lugar só.</span></h2>
            <p className={linha}>Veja como a comunidade organiza ilhas, ferramentas e métodos pra você sair do zero sem se perder no meio de tanta IA.</p>
            <div className="mt-10 overflow-hidden rounded-3xl bg-noite shadow-[var(--shadow-3)]">
              {video ? (
                <video src={img('midia/video/drive-2-0-16x9.mp4')} poster={img('midia/video/drive-2-0-capa.webp')} controls autoPlay playsInline className="aspect-video w-full" />
              ) : (
                <button type="button" onClick={() => setVideo(true)} aria-label="Assistir ao vídeo da Comunidade DRIVE" className="group relative block w-full cursor-pointer">
                  <img src={img('midia/video/drive-2-0-capa-960.webp')} alt="" width="1920" height="1080" loading="lazy" className="arte aspect-video w-full object-cover opacity-90" />
                  <span className="absolute inset-0 grid place-items-center">
                    <span className="grid size-16 place-items-center rounded-full bg-primary text-primary-foreground transition-transform group-hover:scale-105"><Play className="ml-1 size-7" fill="currentColor" /></span>
                  </span>
                </button>
              )}
            </div>
          </div>
        </section>

        {/* TESTE AGORA */}
        <section data-secao="teste-agora" id="teste-agora" className={`${secao} bg-white`} aria-labelledby="t-teste">
          <div className={wrap}>
            <Cabeca>Ferramentas automáticas</Cabeca>
            <h2 id="t-teste" className={titulo}>Teste agora o <span className="text-secondary">poder da IA</span></h2>
            <p className={linha}>Escolhe uma automação, fala em 2 linhas o que quer e a IA monta pra você.</p>
            <div className="mt-10 grid gap-px overflow-hidden rounded-3xl border border-border bg-border sm:grid-cols-2">
              {geradores.map((g) => (
                <a key={g.t} href={g.href} onClick={() => g.dest && destino(g.dest)} className="group bg-white p-6 transition-colors hover:bg-muted/60 md:p-8">
                  <img src={img(g.capa)} alt="" loading="lazy" className="arte aspect-[16/10] w-full rounded-2xl object-cover" />
                  <h3 className="mt-6 text-xl font-bold">{g.t}</h3>
                  <p className="mt-2 leading-relaxed text-muted-foreground">{g.d}</p>
                  <span className="mt-5 inline-flex items-center gap-2 font-bold text-secondary">{g.cta} <ArrowRight className="size-4 transition-transform group-hover:translate-x-1" /></span>
                </a>
              ))}
            </div>
          </div>
          <div className="mt-14 border-y border-border py-4" aria-label="13 jornadas, 38 ilhas, 129 etapas, métodos novos, missões, bônus e prêmios">
            <Marquee className="[--duration:26s] [--gap:2.5rem]" repeat={3}>
              {['13 jornadas', '38 ilhas', '129 etapas', 'métodos novos', 'missões', 'bônus', 'prêmios'].map((x) => (
                <span key={x} className="font-display text-lg font-bold whitespace-nowrap">{x} <span className="ml-10 text-secondary">·</span></span>
              ))}
            </Marquee>
          </div>
        </section>

        {/* PROJETOS */}
        <section data-secao="projetos" className={secao} aria-labelledby="t-projetos">
          <div className={wrap}>
            <Cabeca>Projetos prontos</Cabeca>
            <h2 id="t-projetos" className={titulo}>Aqui ninguém fica só <span className="text-secondary">assistindo</span></h2>
            <p className={linha}>Você cria dentro do app, com a IA do seu lado. Estes projetos são o tipo de coisa que sai daqui, pronta pra usar no seu negócio ou vender pra um cliente.</p>
            <ol className="mt-10 grid gap-8 border-t border-border pt-8 md:grid-cols-3">
              {['Pegue um projeto pronto da lista, sem inventar nada e sem programar.', 'Cole o prompt no Claude ou ChatGPT e ele instala tudo pra você.', 'Use no seu negócio ou ofereça pra um cliente da sua cidade e cobre pelo serviço.'].map((t, i) => (
                <li key={t} className="flex gap-4"><span className="font-display text-2xl font-extrabold text-secondary">{i + 1}</span><p className="leading-relaxed font-medium">{t}</p></li>
              ))}
            </ol>
            <div className="mt-12 divide-y divide-border border-y border-border">
              {projetos.map((p) => (
                <a key={p.t} href={CADASTRO} onClick={() => destino(p.dest)} className="group grid items-center gap-5 py-6 sm:grid-cols-[220px_1fr_auto]">
                  <img src={img(p.capa)} alt="" loading="lazy" className="arte aspect-[16/10] w-full rounded-2xl object-cover sm:w-[220px]" />
                  <span><b className="font-display text-xl font-bold">{p.t}</b><span className="mt-1 block leading-relaxed text-muted-foreground">{p.d}</span></span>
                  <ArrowUpRight className="hidden size-6 text-secondary transition-transform group-hover:translate-x-1 group-hover:-translate-y-1 sm:block" />
                </a>
              ))}
            </div>
          </div>
        </section>

        {/* JORNADA */}
        <section data-secao="jornada" id="jornada" className="bg-noite text-white" aria-labelledby="t-jornada">
          <div className={`${wrap} py-16 md:py-24`}>
            <p className="mb-4 text-xs font-bold tracking-[0.18em] text-primary uppercase">O caminho</p>
            <h2 id="t-jornada" className={titulo}>Sua jornada na <span className="text-primary">Drive</span></h2>
            <p className="mt-4 max-w-[640px] text-base leading-relaxed text-lilas md:text-lg">Um mapa pra novas habilidades. Ilha por ilha, etapa por etapa, você sobe de nível.</p>
            <ol className="mt-10 grid gap-px overflow-hidden rounded-3xl bg-white/15 md:grid-cols-3" aria-label="Os três níveis da jornada">
              {[['01', 'Aprendiz'], ['02', 'Praticante a Especialista'], ['03', 'Referência']].map(([n, r]) => (
                <li key={n} className="bg-noite p-6"><span className="font-display text-3xl font-extrabold text-primary">{n}</span><span className="mt-2 block font-bold">{r}</span></li>
              ))}
            </ol>

            <div className="mt-16 border-t border-white/15 pt-10">
              <p className="text-sm font-bold tracking-[0.14em] text-lilas uppercase">01 · Nível Aprendiz</p>
              <h3 className="mt-3 text-3xl font-extrabold md:text-4xl">Escolha sua primeira ilha</h3>
              <p className="mt-3 text-lilas">15 ilhas grátis pra começar. Sem programar e com guias completos.</p>
              <ul className="mt-8 divide-y divide-white/12 border-y border-white/12">
                {jornadas.map(([t, d, capa, dest]) => (
                  <li key={t}>
                    <a href={CADASTRO} onClick={() => destino(dest)} className="group grid items-center gap-4 py-4 sm:grid-cols-[96px_1fr_auto]">
                      <img src={img(capa)} alt="" loading="lazy" className="arte aspect-[4/3] w-24 rounded-xl object-cover" />
                      <span><b className="font-display text-lg font-bold">{t}</b><span className="block text-sm text-lilas">{d}</span></span>
                      <ArrowRight className="hidden size-5 text-primary transition-transform group-hover:translate-x-1 sm:block" />
                    </a>
                  </li>
                ))}
              </ul>
            </div>

            <div className="mt-16 grid gap-10 border-t border-white/15 pt-10 lg:grid-cols-[1fr_380px]">
              <div>
                <p className="text-sm font-bold tracking-[0.14em] text-lilas uppercase">02 · Praticante a Especialista</p>
                <h3 className="mt-3 text-3xl font-extrabold md:text-4xl">Cada etapa, uma habilidade nova</h3>
                <Badge className="mt-6 rounded-full bg-primary px-3 py-1 font-bold text-primary-foreground hover:bg-primary">Season de dezembro</Badge>
                <h4 className="font-display mt-4 text-2xl font-extrabold">Motion com Claude</h4>
                <p className="mt-3 max-w-[560px] leading-relaxed text-lilas">O que está bombando sobre IA vira método na sua mão todo mês, pra você usar como quiser. Quem tem acesso recebe uma Season nova todo mês, sem pagar de novo.</p>
                <h5 className="mt-8 font-bold">Recompensas</h5>
                <ul className="mt-3 divide-y divide-white/12 border-y border-white/12">
                  {[[Zap, '3 dias de Pro grátis', 'ao terminar a primeira ilha'], [Gift, '1 conteúdo Pro pra ficar pra sempre', 'ao completar 5 etapas'], [Sparkles, '+1 uso das ferramentas automáticas por dia', 'ao completar 2 etapas']].map(([Icon, t, d]: any) => (
                    <li key={t} className="flex items-center gap-4 py-4"><Icon className="size-5 shrink-0 text-primary" /><b>{t}</b><span className="text-sm text-lilas">{d}</span></li>
                  ))}
                </ul>
                <Button asChild size="lg" className="mt-8 h-13 rounded-full px-7 text-base font-bold">
                  <a href={CADASTRO} onClick={() => destino('#/jornada/video-e-motion/1')}>Começar <ArrowRight /></a>
                </Button>
              </div>
              <a href={CADASTRO} onClick={() => destino('#/temporada/metodo')} className="group self-start">
                <img src={img('midia/temporada/metodo-640.webp')} alt="Método do mês da Season" loading="lazy" className="arte aspect-[4/5] w-full rounded-3xl object-cover" />
                <span className="mt-3 block text-sm text-lilas">O método do mês, pronto pra aplicar e vender.</span>
              </a>
            </div>

            <div className="mt-16 border-t border-white/15 pt-10">
              <p className="text-sm font-bold tracking-[0.14em] text-lilas uppercase">03 · Nível Referência</p>
              <h3 className="mt-3 text-3xl font-extrabold md:text-4xl">Chegue ao topo</h3>
              <div className="mt-10 grid items-start gap-10 lg:grid-cols-[420px_1fr]">
                <img src={img('midia/capas/jornadas/engenharia-de-ia-640.webp')} alt="Vire engenheiro de IA" loading="lazy" className="arte aspect-[4/3] w-full rounded-3xl object-cover" />
                <div>
                  <h4 className="font-display text-2xl font-extrabold md:text-3xl">Aprenda Harness <span className="text-primary">Engineering</span>{' '}
                    <Badge variant="outline" className="align-middle text-lilas">Nível avançado</Badge></h4>
                  <p className="mt-3 leading-relaxed text-lilas">Do fundamento à produção: a habilidade que separa quem usa IA de quem constrói com ela.</p>
                  <ol className="mt-6 grid gap-x-8 sm:grid-cols-2">
                    {['Fundamentos', 'Busca em documentos', 'Agentes', 'Avaliação e segurança', 'Produção', 'Especialização', 'Entrevista'].map((t, i) => (
                      <li key={t} className="flex items-baseline gap-3 border-b border-white/12 py-3"><span className="text-sm font-bold text-primary">{i + 1}</span><b>{t}</b><span className="text-sm text-lilas">{i === 0 ? 'grátis' : 'Pro'}</span></li>
                    ))}
                  </ol>
                  <Button asChild size="lg" className="mt-8 h-13 rounded-full px-7 text-base font-bold">
                    <a href={CADASTRO} onClick={() => destino('#/jornada/engenharia-de-ia/1')}>Começar agora <ArrowRight /></a>
                  </Button>
                </div>
              </div>
              <h4 className="font-display mt-16 text-3xl font-extrabold md:text-4xl">De aprendiz a <span className="text-primary">referência</span> em IA e tecnologia</h4>
              <p className="mt-3 max-w-[640px] text-lilas">Avance pelas ilhas, suba de nível e receba o Certificado Oficial Comunidade Drive com seu nome.</p>
              <ol className="mt-8 grid gap-px overflow-hidden rounded-3xl bg-white/15 sm:grid-cols-2 lg:grid-cols-5">
                {niveis.map(([n, nome, frase]) => (
                  <li key={n} className="bg-noite p-5">
                    <span className="font-display text-3xl font-extrabold text-primary">{n}</span>
                    <b className="font-display mt-3 block">{nome}</b>
                    <span className="mt-1 block text-sm leading-relaxed text-lilas">{frase}</span>
                  </li>
                ))}
              </ol>
            </div>
          </div>
        </section>

        {/* POR DENTRO */}
        <section data-secao="por-dentro" id="por-dentro" className={secao} aria-labelledby="t-dentro-app">
          <div className={wrap}>
            <p className="mb-6 text-lg font-medium text-muted-foreground">Esse é o caminho. Veja como ele é por dentro:</p>
            <Cabeca>O aplicativo</Cabeca>
            <h2 id="t-dentro-app" className={titulo}>Como é o Drive <span className="text-secondary">AI</span></h2>
            <p className={linha}>A comunidade por dentro, as abas, ilhas e as skills que você vai usar.</p>
            <div className="mt-12 grid gap-10 lg:grid-cols-[1fr_360px]">
              <ul className="divide-y divide-border border-y border-border self-start">
                {abas.map(([t, d]) => (
                  <li key={t} className="grid gap-1 py-6 sm:grid-cols-[160px_1fr] sm:gap-6">
                    <b className="font-display text-xl font-bold">{t}</b><span className="leading-relaxed text-muted-foreground">{d}</span>
                  </li>
                ))}
              </ul>
              <div className="mx-auto w-full max-w-[320px]">
                <div className="overflow-hidden rounded-[2rem] border border-foreground/15 bg-noite p-2 shadow-[var(--shadow-4)]">
                  <img src={img('midia/capas/telas/abas/jornada.jpg')} alt="Aba Jornada do aplicativo Drive, com as ilhas e o progresso" loading="lazy" className="w-full rounded-[1.6rem]" />
                </div>
              </div>
            </div>
            <div className="mt-12 grid grid-cols-2 gap-4 lg:grid-cols-4">
              {abas.map(([t, , arquivo]) => (
                <figure key={arquivo}>
                  <img src={img(`midia/capas/telas/abas/${arquivo}.jpg`)} alt={`Aba ${t} do aplicativo Drive`} loading="lazy" className="w-full rounded-2xl border border-border" />
                  <figcaption className="mt-2 text-sm font-bold">{t}</figcaption>
                </figure>
              ))}
            </div>
          </div>
        </section>

        {/* PLANOS */}
        <section data-secao="planos" id="planos" className={`${secao} bg-white`} aria-labelledby="t-planos">
          <div className={wrap}>
            <p className="mb-6 text-lg font-medium text-muted-foreground">Curtiu? O acesso é fácil.</p>
            <Cabeca>Planos</Cabeca>
            <h2 id="t-planos" className={titulo}>Comece grátis hoje, <span className="text-secondary">cancele quando quiser</span></h2>
            <div className="mt-12 grid gap-10 lg:grid-cols-[1fr_440px]">
              <div>
                <h3 className="text-2xl font-extrabold">Acesso Premium</h3>
                <ul className="mt-6 divide-y divide-border border-y border-border">
                  {['4 ferramentas de IA prontas', '38 ilhas em 13 jornadas, tudo liberado', '144 skills e ferramentas do GitHub, +8 mi de estrelas', 'Claude Code, MCP, design, vídeo e automação na biblioteca', '11 projetos prontos + 87 prompts pra copiar e usar', 'O que está bombando em IA vira método na sua mão, todo mês', 'Engenharia de IA completa + certificado oficial', 'Sem fidelidade, cancele quando quiser'].map((t) => (
                    <li key={t} className="flex items-center gap-3 py-4"><Check className="size-5 shrink-0 text-secondary" /><span className="font-medium">{t}</span></li>
                  ))}
                </ul>
                <p className="mt-6 flex items-start gap-3 leading-relaxed text-muted-foreground">
                  <ShieldCheck className="mt-0.5 size-5 shrink-0 text-secondary" />
                  7 dias de garantia. Entrou e não gostou? Peça reembolso em até 7 dias, pela Cakto e o valor volta inteiro.
                </p>
                <p className="mt-4 text-muted-foreground">Prefere começar sem pagar? <a href={CADASTRO} className="font-bold text-secondary underline underline-offset-4">Crie a conta grátis</a> — 15 ilhas liberadas, sem cartão.</p>
              </div>
              <div className="grid content-start gap-4">
                <div className="rounded-3xl bg-noite p-7 text-white shadow-[var(--shadow-3)]">
                  <div className="flex items-center justify-between"><b className="font-display text-lg">Anual</b><Badge className="bg-primary font-bold text-primary-foreground hover:bg-primary">Economiza R$ 276,90</Badge></div>
                  <p className="font-display mt-5 text-5xl font-extrabold">R$ 297,90<small className="text-lg font-bold text-lilas">/ano</small></p>
                  <p className="mt-2 text-lilas">R$ 24,83 por mês, em até 12x.</p>
                  <Button asChild size="lg" className="mt-6 h-13 w-full rounded-full text-base font-bold">
                    <a href={ANUAL} target="_blank" rel="noopener">Assinar o anual <ArrowUpRight /></a>
                  </Button>
                </div>
                <div className="rounded-3xl border border-border bg-background p-7">
                  <b className="font-display text-lg">Mensal</b>
                  <p className="font-display mt-5 text-5xl font-extrabold">R$ 47,90<small className="text-lg font-bold text-muted-foreground">/mês</small></p>
                  <p className="mt-2 text-muted-foreground">No Pix ou cartão. Cancele quando quiser.</p>
                  <Button asChild size="lg" variant="outline" className="mt-6 h-13 w-full rounded-full border-foreground/25 bg-transparent text-base font-bold">
                    <a href={MENSAL} target="_blank" rel="noopener">Assinar o mensal <ArrowUpRight /></a>
                  </Button>
                </div>
              </div>
            </div>
          </div>
        </section>

        {/* PERGUNTAS */}
        <section data-secao="perguntas" className={secao} aria-labelledby="t-perguntas">
          <div className={`${wrap} max-w-[820px]`}>
            <h2 id="t-perguntas" className={`${titulo} text-center`}><span className="text-secondary">Perguntas</span></h2>
            <p className="mt-4 text-center text-muted-foreground">O que todo mundo pergunta antes de entrar.</p>
            <Accordion type="single" collapsible className="mt-10 border-t border-border">
              {perguntas.map(([p, r], i) => (
                <AccordionItem key={p} value={`p${i}`} className="border-border">
                  <AccordionTrigger className="py-5 text-left text-base font-bold hover:no-underline md:text-lg">{p}</AccordionTrigger>
                  <AccordionContent className="pb-6 leading-relaxed text-muted-foreground">{r}</AccordionContent>
                </AccordionItem>
              ))}
            </Accordion>
          </div>
        </section>

        {/* FINAL */}
        <section data-secao="final" className="bg-secondary text-white" aria-labelledby="t-final">
          <div className={`${wrap} py-16 text-center md:py-24`}>
            <BadgeCheck className="mx-auto size-10 text-primary" />
            <h2 id="t-final" className={`${titulo} mt-6`}>Garanta seu acesso à <span className="text-primary">Drive AI</span></h2>
            <p className="mx-auto mt-4 max-w-[560px] text-lg text-white/85">Todas as ilhas, projetos e conteúdos abertos, com 7 dias de garantia.</p>
            <Button asChild size="lg" className="mt-8 h-14 rounded-full px-9 text-lg font-bold">
              <a href={MENSAL} target="_blank" rel="noopener">Garantir meu acesso <ArrowRight /></a>
            </Button>
            <p className="mt-8 flex flex-wrap justify-center gap-x-8 gap-y-2 text-sm font-medium text-white/85">
              <span>7 dias de garantia</span><span>Cancele quando quiser</span><span>Acesso imediato</span>
            </p>
          </div>
        </section>

      </main>
      <footer className="border-t border-border">
        <div className={`${wrap} flex flex-wrap items-center justify-between gap-4 py-8 text-sm text-muted-foreground`}>
          <span className="font-bold text-foreground">Comunidade DRIVE</span>
          <nav className="flex flex-wrap gap-x-6 gap-y-2" aria-label="Rodapé">
            <a className="hover:text-secondary" href="../jornada/">Jornadas, etapas e recompensas</a>
            <a className="hover:text-secondary" href="../termos.html">Termos</a>
            <a className="hover:text-secondary" href="../privacidade.html">Privacidade</a>
            <a className="hover:text-secondary" href="https://wa.me/5561993384308" target="_blank" rel="noopener">Suporte no WhatsApp</a>
          </nav>
        </div>
      </footer>
    </div>
  )
}
