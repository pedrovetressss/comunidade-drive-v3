import { useEffect, useRef, useState } from 'react'
import {
  ArrowRight, ArrowUpRight, BadgeCheck, Bot, Check, Clapperboard, Gift, Globe,
  LayoutGrid, Megaphone, Play, ShieldCheck, ShoppingBag, Smartphone, Sparkles,
  Store, TerminalSquare, Trophy, Zap,
} from 'lucide-react'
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
const secao = 'py-16 md:py-28'
const titulo = 'text-[34px] leading-[1.05] font-extrabold md:text-[52px]'
const linha = 'mt-5 max-w-[620px] text-base leading-relaxed text-muted-foreground md:text-lg'

function Cabeca({ children, claro = false }: { children: React.ReactNode; claro?: boolean }) {
  return (
    <p className={`mb-5 flex items-center gap-3 text-xs font-bold tracking-[0.18em] uppercase ${claro ? 'text-primary' : 'text-secondary'}`}>
      <span className={`h-px w-8 ${claro ? 'bg-primary' : 'bg-secondary'}`} aria-hidden />{children}
    </p>
  )
}

/* Entrada suave ao rolar, uma vez, respeitando reduced-motion via CSS. */
function Reveal({ children, className = '', atraso = 0 }: { children: React.ReactNode; className?: string; atraso?: number }) {
  const ref = useRef<HTMLDivElement>(null)
  const [visivel, setVisivel] = useState(false)
  useEffect(() => {
    const el = ref.current
    if (!el) return
    const io = new IntersectionObserver(([e]) => { if (e.isIntersecting) { setVisivel(true); io.disconnect() } }, { threshold: 0.12 })
    io.observe(el)
    return () => io.disconnect()
  }, [])
  return (
    <div ref={ref} style={{ transitionDelay: `${atraso}ms` }}
      className={`reveal ${visivel ? 'reveal-on' : ''} ${className}`}>{children}</div>
  )
}

/* Mini-interface desenhada de cada gerador: prova do resultado sem arte teen. */
function MockGerador({ tipo }: { tipo: string }) {
  if (tipo === 'pagina') return (
    <div className="mock" aria-hidden>
      <div className="mock-barra"><Globe className="size-3.5" /><span>suaempresa.com.br</span></div>
      <div className="p-5">
        <p className="font-display text-lg leading-tight font-extrabold">Sua empresa, pronta pra vender</p>
        <p className="mt-1.5 text-sm text-muted-foreground">Página no ar hoje, com botão de pedido direto.</p>
        <div className="mt-5 inline-flex items-center gap-2 rounded-full bg-primary px-3 py-1.5 text-xs font-bold text-primary-foreground">Pedir pelo WhatsApp <ArrowRight className="size-3" /></div>
      </div>
    </div>
  )
  if (tipo === 'carrossel') return (
    <div className="mock flex items-end justify-center gap-3 p-5" aria-hidden>
      {['O erro que trava suas vendas', 'A virada em 3 passos', 'Salva pra aplicar hoje'].map((t, i) => (
        <div key={t} className={`flex w-[30%] flex-col rounded-xl p-3 ${i === 1 ? 'bg-secondary text-white' : 'bg-muted'}`} style={{ height: `${104 + i * 18}px` }}>
          <p className="font-display text-[13px] leading-tight font-extrabold">{t}</p>
          <span className={`mt-auto text-[10px] font-bold ${i === 1 ? 'text-primary' : 'text-muted-foreground'}`}>{i + 1}/3</span>
        </div>
      ))}
    </div>
  )
  if (tipo === 'animacao') return (
    <div className="mock p-5" aria-hidden>
      <div className="relative grid aspect-[16/7] place-items-center overflow-hidden rounded-xl bg-noite text-center">
        <div>
          <p className="font-display text-xl font-extrabold text-white">SUA <span className="text-primary">MARCA</span></p>
          <p className="mt-1 text-xs font-bold tracking-[0.2em] text-lilas uppercase">animação pronta pra postar</p>
        </div>
        <span className="absolute right-3 bottom-3 grid size-10 place-items-center rounded-full bg-primary text-primary-foreground"><Play className="ml-0.5 size-4" fill="currentColor" /></span>
      </div>
      <div className="mt-4 flex items-center gap-2">
        <span className="h-2 flex-[3] rounded bg-secondary" /><span className="h-2 flex-[2] rounded bg-noite/20" /><span className="h-2 flex-1 rounded bg-primary" />
      </div>
      <p className="mt-2 text-[11px] font-bold text-muted-foreground">logo · texto · chamada final</p>
    </div>
  )
  return (
    <div className="mock space-y-3 p-5" aria-hidden>
      <div className="max-w-[80%] rounded-2xl rounded-bl-md bg-muted px-4 py-2.5 text-sm font-medium">Organiza meus pedidos de hoje?</div>
      <div className="ml-auto max-w-[85%] rounded-2xl rounded-br-md bg-secondary px-4 py-2.5 text-sm font-medium text-white">
        Pronto: 12 pedidos separados por cliente, com o resumo pra você aprovar. <Check className="inline size-4 text-primary" />
      </div>
    </div>
  )
}

export default function App() {
  const [video, setVideo] = useState(false)
  const [aba, setAba] = useState(1)
  useEffect(() => { document.title = 'Comunidade DRIVE · IA no seu trabalho e no seu negócio' }, [])

  const geradores = [
    { tipo: 'pagina', Icon: Store, t: 'Crie sua página de vendas', d: 'Diga como quer seu site e a IA monta em 30 segundos.', cta: 'Criar minha página', href: CADASTRO, dest: '' },
    { tipo: 'carrossel', Icon: LayoutGrid, t: 'Carrosséis automáticos com IA', d: 'Um time de IA que monta seus carrosséis virais ao vivo.', cta: 'Montar meus carrosséis', href: CADASTRO, dest: '' },
    { tipo: 'animacao', Icon: Clapperboard, t: 'Sua animação pronta em segundos', d: 'A IA monta um vídeo com seu logo pronto pra você postar.', cta: 'Criar minha animação', href: CADASTRO, dest: '' },
    { tipo: 'jarvis', Icon: Bot, t: 'Crie seu JARVIS', d: 'Seu assistente pessoal de IA no estilo do Homem de Ferro.', cta: 'Criar meu JARVIS', href: `${APP}#/jornada/jarvis`, dest: '#/jornada/jarvis/1' },
  ]
  const projetos = [
    { t: 'CRM de WhatsApp completo', d: 'Atendimento com IA, funil de vendas, Pix e agenda num lugar só. Sem pagar mensalidade.', capa: 'midia/capas/negocios/atendente-whatsapp-640.webp', dest: '#/projetos/zapflow' },
    { t: 'CRM completo pra clínicas', d: 'Agenda com sinal no Pix, prontuário, WhatsApp com IA e financeiro. Pronto pra instalar e vender pra consultório.', capa: 'midia/projetos/pulse/capa-640.webp', dest: '#/projetos/pulse' },
    { t: 'Ganhe comissão com grupos de ofertas', d: 'O projeto garimpa ofertas, põe seu link e posta nos grupos sozinho.', capa: 'midia/projetos/pega-oferta/capa-640.webp', dest: '#/projetos/pega-oferta' },
  ]
  const jornadas = [
    [Bot, 'Agentes de IA trabalhando por você', 'Tarefas do dia a dia rodando sozinhas, com sua aprovação.', '#/jornada/openbot/1'],
    [Store, 'Venda sites na sua cidade', 'Ache negócio sem site, mande a prévia e receba no Pix.', '#/jornada/venda-sites-locais/1'],
    [Zap, 'Atendimento automático no WhatsApp', 'Responde, cobra no Pix e marca reunião por você.', '#/jornada/atendimento-whatsapp/1'],
    [Megaphone, 'Anúncios que vendem, com IA', 'Crie o anúncio e entenda o que está funcionando.', '#/jornada/anuncios-com-ia/1'],
    [Smartphone, 'Seu app publicado nas lojas', 'Do zero ao Google Play e à App Store, sem programar.', '#/jornada/crie-seu-app/1'],
    [ShoppingBag, 'Seu jogo pronto pra compartilhar', 'Crie, teste e mande o link pra qualquer pessoa jogar.', '#/jornada/crie-seu-jogo/1'],
    [TerminalSquare, 'Claude do zero ao avançado', 'Da primeira tarefa até ele criar projetos por você.', '#/jornada/claude-do-zero/1'],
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
    <div className="min-h-screen bg-background pb-20 text-foreground antialiased md:pb-0">
      <a href="#principal" className="sr-only focus:not-sr-only focus:absolute focus:z-50 focus:bg-primary focus:px-4 focus:py-2">Pular para o conteúdo</a>
      <header className="sticky top-0 z-40 border-b border-border bg-background/92 backdrop-blur">
        <div className={`${wrap} flex h-16 items-center justify-between gap-4`}>
          <a href="../" className="font-display text-xl font-extrabold tracking-tight">Drive <span className="text-secondary">AI</span></a>
          <nav className="hidden items-center gap-8 text-sm font-medium md:flex" aria-label="Seções">
            <a className="hover:text-secondary" href="#teste-agora">Teste agora</a>
            <a className="hover:text-secondary" href="#jornada">Jornada</a>
            <a className="hover:text-secondary" href="#por-dentro">Por dentro</a>
            <a className="hover:text-secondary" href="#planos">Planos</a>
          </nav>
          <div className="flex items-center gap-2">
            <Button asChild variant="ghost" className="rounded-full font-bold"><a href={ENTRAR}>Entrar</a></Button>
            <Button asChild className="rounded-full font-bold"><a href={CADASTRO}>Testar grátis</a></Button>
          </div>
        </div>
      </header>

      <main id="principal">
        {/* HERO */}
        <section data-secao="hero" className="hero-fundo border-b border-border">
          <div className={`${wrap} grid items-center gap-14 py-14 md:grid-cols-[1.12fr_0.88fr] md:py-24`}>
            <Reveal>
              <Badge variant="outline" className="rounded-full border-secondary/40 bg-white/60 px-3 py-1 text-secondary">Comunidade DRIVE</Badge>
              <h1 className="mt-6 text-[42px] leading-[1.02] font-extrabold md:text-[72px]">
                A IA cria seus conteúdos virais, sites e programas. <span className="text-secondary">Você só aprova.</span>
              </h1>
              <p className="mt-6 max-w-[540px] text-lg leading-relaxed text-muted-foreground md:text-xl">
                Você escolhe o que quer criar. A IA faz o trabalho enquanto você avança pelas ilhas e ganha habilidades.
              </p>
              <div className="mt-9 flex flex-wrap gap-3">
                <Button asChild size="lg" className="h-14 rounded-full px-8 text-base font-bold shadow-[var(--shadow-2)]">
                  <a href={CADASTRO}>Testar grátis agora <ArrowRight /></a>
                </Button>
                <Button asChild size="lg" variant="outline" className="h-14 rounded-full border-foreground/25 bg-white/60 px-8 text-base font-bold">
                  <a href={ENTRAR}>Entrar</a>
                </Button>
              </div>
              <p className="mt-4 flex items-center gap-2 text-sm text-muted-foreground">
                <ShieldCheck className="size-4 text-secondary" /> Grátis e sem cartão.
                <a href="#planos" className="font-bold text-secondary underline underline-offset-4">Ou libere tudo no Pro.</a>
              </p>
              <dl className="mt-12 grid max-w-[540px] grid-cols-3 divide-x divide-border border-y border-border py-6">
                {[['13', 'jornadas'], ['38', 'ilhas'], ['129', 'etapas']].map(([n, r]) => (
                  <div key={r} className="px-5 first:pl-0"><dt className="sr-only">{r}</dt><dd className="font-display text-4xl font-extrabold">{n}</dd><dd className="mt-1 text-sm font-medium text-muted-foreground">{r}</dd></div>
                ))}
              </dl>
            </Reveal>
            <Reveal atraso={120} className="relative mx-auto w-full max-w-[350px]">
              <div className="absolute inset-x-6 top-10 bottom-14 rounded-[2.5rem] bg-secondary/12" aria-hidden />
              <div className="relative overflow-hidden rounded-[2rem] border border-foreground/15 bg-noite p-2 shadow-[var(--shadow-4)]">
                <img src={img('midia/capas/telas/abas/inicio.jpg')} alt="Tela inicial do aplicativo Drive AI" className="w-full rounded-[1.6rem]" width="780" height="1688" fetchPriority="high" />
              </div>
              <p className="relative mt-5 text-center text-sm font-medium text-muted-foreground">O app da comunidade, no seu celular.</p>
            </Reveal>
          </div>
        </section>

        {/* VÍDEO */}
        <section data-secao="video" className={secao} aria-labelledby="t-video">
          <div className={wrap}>
            <Reveal>
              <div className="grid items-end gap-6 md:grid-cols-[1fr_auto]">
                <div>
                  <Cabeca>Veja funcionando</Cabeca>
                  <h2 id="t-video" className={titulo}>Tudo num <span className="text-secondary">lugar só.</span></h2>
                  <p className={linha}>Veja como a comunidade organiza ilhas, ferramentas e métodos pra você sair do zero sem se perder no meio de tanta IA.</p>
                </div>
              </div>
            </Reveal>
            <Reveal atraso={100}>
              <div className="mt-10 overflow-hidden rounded-[1.75rem] border border-foreground/10 bg-noite shadow-[var(--shadow-4)]">
                {video ? (
                  <video src={img('midia/video/drive-2-0-16x9.mp4')} poster={img('midia/video/drive-2-0-capa.webp')} controls autoPlay playsInline className="aspect-video w-full" />
                ) : (
                  <button type="button" onClick={() => setVideo(true)} aria-label="Assistir ao vídeo da Comunidade DRIVE" className="group relative block w-full cursor-pointer">
                    <img src={img('midia/video/drive-2-0-capa-960.webp')} alt="" width="1920" height="1080" loading="lazy" className="arte aspect-[4/3] w-full object-cover opacity-90 sm:aspect-video transition-opacity group-hover:opacity-100" />
                    <span className="absolute inset-0 grid place-items-center bg-noite/15">
                      <span className="flex items-center gap-3 rounded-full bg-primary py-2 pr-6 pl-2 font-bold text-primary-foreground shadow-[var(--shadow-3)] transition-transform group-hover:scale-[1.04]">
                        <span className="grid size-11 place-items-center rounded-full bg-noite text-primary"><Play className="ml-0.5 size-5" fill="currentColor" /></span>
                        Assistir
                      </span>
                    </span>
                  </button>
                )}
              </div>
            </Reveal>
          </div>
        </section>

        {/* TESTE AGORA */}
        <section data-secao="teste-agora" id="teste-agora" className={`${secao} border-y border-border bg-white`} aria-labelledby="t-teste">
          <div className={wrap}>
            <Reveal>
              <Cabeca>Ferramentas automáticas</Cabeca>
              <h2 id="t-teste" className={titulo}>Teste agora o <span className="text-secondary">poder da IA</span></h2>
              <p className={linha}>Escolhe uma automação, fala em 2 linhas o que quer e a IA monta pra você.</p>
            </Reveal>
            <div className="mt-12 grid gap-5 sm:grid-cols-2">
              {geradores.map((g, i) => (
                <Reveal key={g.t} atraso={i * 70}>
                  <a href={g.href} onClick={() => g.dest && destino(g.dest)}
                    className="group flex h-full flex-col rounded-[1.75rem] border border-border bg-background p-6 transition-all hover:-translate-y-1 hover:border-secondary/40 hover:shadow-[var(--shadow-3)] md:p-7">
                    <MockGerador tipo={g.tipo} />
                    <h3 className="mt-6 flex items-center gap-2.5 text-xl font-bold">
                      <span className="grid size-9 shrink-0 place-items-center rounded-xl bg-muted text-secondary"><g.Icon className="size-5" /></span>{g.t}
                    </h3>
                    <p className="mt-2.5 leading-relaxed text-muted-foreground">{g.d}</p>
                    <span className="mt-auto inline-flex items-center gap-2 pt-6 font-bold text-secondary">{g.cta} <ArrowRight className="size-4 transition-transform group-hover:translate-x-1" /></span>
                  </a>
                </Reveal>
              ))}
            </div>
          </div>
          <div className="mt-16 border-y border-border py-4" aria-label="13 jornadas, 38 ilhas, 129 etapas, métodos novos, missões, bônus e prêmios">
            <Marquee className="[--duration:26s] [--gap:2.5rem]" repeat={3}>
              {['13 jornadas', '38 ilhas', '129 etapas', 'métodos novos', 'missões', 'bônus', 'prêmios'].map((x) => (
                <span key={x} className="font-display text-lg font-bold whitespace-nowrap">{x} <span className="ml-10 font-extrabold text-secondary">/</span></span>
              ))}
            </Marquee>
          </div>
        </section>

        {/* PROJETOS */}
        <section data-secao="projetos" className={secao} aria-labelledby="t-projetos">
          <div className={wrap}>
            <Reveal>
              <Cabeca>Projetos prontos</Cabeca>
              <h2 id="t-projetos" className={titulo}>Aqui ninguém fica só <span className="text-secondary">assistindo</span></h2>
              <p className={linha}>Você cria dentro do app, com a IA do seu lado. Estes projetos são o tipo de coisa que sai daqui, pronta pra usar no seu negócio ou vender pra um cliente.</p>
            </Reveal>
            <Reveal atraso={80}>
              <ol className="mt-12 grid gap-px overflow-hidden rounded-[1.75rem] border border-border bg-border md:grid-cols-3">
                {['Pegue um projeto pronto da lista, sem inventar nada e sem programar.', 'Cole o prompt no Claude ou ChatGPT e ele instala tudo pra você.', 'Use no seu negócio ou ofereça pra um cliente da sua cidade e cobre pelo serviço.'].map((t, i) => (
                  <li key={t} className="bg-muted/70 p-6 md:p-7">
                    <span className="font-display text-3xl font-extrabold text-secondary">{i + 1}</span>
                    <p className="mt-3 leading-relaxed font-medium">{t}</p>
                  </li>
                ))}
              </ol>
            </Reveal>
            <div className="mt-6 grid gap-5 lg:grid-cols-3">
              {projetos.map((p, i) => (
                <Reveal key={p.t} atraso={i * 70}>
                  <a href={CADASTRO} onClick={() => destino(p.dest)}
                    className="group flex h-full flex-col overflow-hidden rounded-[1.75rem] border border-border bg-white transition-all hover:-translate-y-1 hover:border-secondary/40 hover:shadow-[var(--shadow-3)]">
                    <span className="relative block overflow-hidden">
                      <img src={img(p.capa)} alt="" loading="lazy" className="arte aspect-[16/9] w-full object-cover transition-transform duration-500 group-hover:scale-[1.03]" />
                      <span className="absolute right-4 bottom-4 grid size-10 place-items-center rounded-full bg-white font-bold text-secondary shadow-[var(--shadow-2)] transition-transform group-hover:translate-x-0.5 group-hover:-translate-y-0.5">
                        <ArrowUpRight className="size-5" />
                      </span>
                    </span>
                    <span className="flex flex-1 flex-col p-6">
                      <b className="font-display text-xl leading-snug font-bold">{p.t}</b>
                      <span className="mt-2 leading-relaxed text-muted-foreground">{p.d}</span>
                    </span>
                  </a>
                </Reveal>
              ))}
            </div>
          </div>
        </section>

        {/* JORNADA */}
        <section data-secao="jornada" id="jornada" className="bg-noite text-white" aria-labelledby="t-jornada">
          <div className={`${wrap} py-16 md:py-28`}>
            <Reveal>
              <Cabeca claro>O caminho</Cabeca>
              <h2 id="t-jornada" className={titulo}>Sua jornada na <span className="text-primary">Drive</span></h2>
              <p className="mt-5 max-w-[620px] text-base leading-relaxed text-lilas md:text-lg">Um mapa pra novas habilidades. Ilha por ilha, etapa por etapa, você sobe de nível.</p>
              <ol className="mt-12 grid gap-px overflow-hidden rounded-[1.75rem] bg-white/15 md:grid-cols-3" aria-label="Os três níveis da jornada">
                {[['01', 'Aprendiz', 'Nível 1 · primeiras ilhas, sem programar'], ['02', 'Praticante a Especialista', 'Níveis 2 a 4 · método novo todo mês'], ['03', 'Referência', 'Nível 5 · Harness Engineering e certificado']].map(([n, r, d]) => (
                  <li key={n} className="bg-noite p-6 md:p-7">
                    <span className="font-display text-4xl font-extrabold text-primary">{n}</span>
                    <span className="mt-3 block text-lg font-bold">{r}</span>
                    <span className="mt-1 block text-sm text-lilas">{d}</span>
                  </li>
                ))}
              </ol>
            </Reveal>

            <div className="mt-20 border-t border-white/15 pt-12">
              <Reveal>
                <p className="text-sm font-bold tracking-[0.14em] text-lilas uppercase">01 · Nível Aprendiz</p>
                <h3 className="mt-3 text-3xl font-extrabold md:text-4xl">Escolha sua primeira ilha</h3>
                <p className="mt-3 text-lilas">15 ilhas grátis pra começar. Sem programar e com guias completos.</p>
              </Reveal>
              <ul className="mt-10 grid gap-px overflow-hidden rounded-[1.75rem] bg-white/15 md:grid-cols-2">
                {jornadas.map(([Icon, t, d, dest]) => (
                  <li key={t} className="bg-noite">
                    <a href={CADASTRO} onClick={() => destino(dest)} className="group flex h-full items-start gap-4 p-6 transition-colors hover:bg-white/5">
                      <span className="grid size-11 shrink-0 place-items-center rounded-2xl bg-white/8 text-primary"><Icon className="size-5" /></span>
                      <span className="flex-1">
                        <b className="font-display block text-lg leading-snug font-bold">{t}</b>
                        <span className="mt-1 block text-sm leading-relaxed text-lilas">{d}</span>
                      </span>
                      <ArrowRight className="mt-1 size-5 shrink-0 text-primary transition-transform group-hover:translate-x-1" />
                    </a>
                  </li>
                ))}
                <li className="bg-secondary/40">
                  <a href={CADASTRO} className="group flex h-full items-center gap-4 p-6">
                    <span className="grid size-11 shrink-0 place-items-center rounded-2xl bg-primary text-primary-foreground"><Sparkles className="size-5" /></span>
                    <span className="flex-1">
                      <b className="font-display block text-lg font-bold">E mais ilhas dentro do app</b>
                      <span className="mt-1 block text-sm text-lilas">38 ilhas em 13 jornadas, no seu ritmo.</span>
                    </span>
                    <ArrowRight className="size-5 shrink-0 text-primary transition-transform group-hover:translate-x-1" />
                  </a>
                </li>
              </ul>
            </div>

            <div className="mt-20 grid gap-12 border-t border-white/15 pt-12 lg:grid-cols-[1fr_400px]">
              <Reveal>
                <p className="text-sm font-bold tracking-[0.14em] text-lilas uppercase">02 · Praticante a Especialista</p>
                <h3 className="mt-3 text-3xl font-extrabold md:text-4xl">Cada etapa, uma habilidade nova</h3>
                <Badge className="mt-7 rounded-full bg-primary px-3 py-1 font-bold text-primary-foreground hover:bg-primary">Season de dezembro</Badge>
                <h4 className="font-display mt-4 text-3xl font-extrabold">Motion com Claude</h4>
                <p className="mt-3 max-w-[560px] leading-relaxed text-lilas">O que está bombando sobre IA vira método na sua mão todo mês, pra você usar como quiser. Quem tem acesso recebe uma Season nova todo mês, sem pagar de novo.</p>
                <h5 className="mt-9 font-bold">Recompensas</h5>
                <ul className="mt-3 divide-y divide-white/12 border-y border-white/12">
                  {[[Zap, '3 dias de Pro grátis', 'ao terminar a primeira ilha'], [Gift, '1 conteúdo Pro pra ficar pra sempre', 'ao completar 5 etapas'], [Sparkles, '+1 uso das ferramentas automáticas por dia', 'ao completar 2 etapas']].map(([Icon, t, d]: any) => (
                    <li key={t} className="flex flex-wrap items-center gap-x-4 gap-y-1 py-4">
                      <span className="grid size-9 shrink-0 place-items-center rounded-xl bg-white/8 text-primary"><Icon className="size-4.5" /></span>
                      <b>{t}</b><span className="text-sm text-lilas">{d}</span>
                    </li>
                  ))}
                </ul>
                <Button asChild size="lg" className="mt-9 h-14 rounded-full px-8 text-base font-bold">
                  <a href={CADASTRO} onClick={() => destino('#/jornada/video-e-motion/1')}>Começar <ArrowRight /></a>
                </Button>
              </Reveal>
              <Reveal atraso={100}>
                <a href={CADASTRO} onClick={() => destino('#/temporada/metodo')} className="group block">
                  <span className="relative block overflow-hidden rounded-[1.75rem]">
                    <img src={img('midia/temporada/metodo-640.webp')} alt="Método do mês da Season" loading="lazy" className="arte aspect-[4/5] w-full object-cover transition-transform duration-500 group-hover:scale-[1.03] lg:aspect-[4/4.4]" />
                    <span className="absolute right-4 bottom-4 rounded-full bg-noite/85 px-3.5 py-1.5 text-sm font-bold text-primary backdrop-blur">Método do mês</span>
                  </span>
                  <span className="mt-3 block text-sm text-lilas">Pronto pra aplicar e vender.</span>
                </a>
              </Reveal>
            </div>

            <div className="mt-20 border-t border-white/15 pt-12">
              <Reveal>
                <p className="text-sm font-bold tracking-[0.14em] text-lilas uppercase">03 · Nível Referência</p>
                <h3 className="mt-3 text-3xl font-extrabold md:text-4xl">Chegue ao topo</h3>
              </Reveal>
              <div className="mt-10 grid items-start gap-10 lg:grid-cols-[440px_1fr]">
                <Reveal>
                  <div className="overflow-hidden rounded-[1.75rem] border border-white/15 bg-white/5">
                    <div className="flex items-center justify-between border-b border-white/12 px-5 py-3.5">
                      <span className="flex items-center gap-2 text-sm font-bold"><TerminalSquare className="size-4 text-primary" /> harness</span>
                      <Badge variant="outline" className="text-lilas">Nível avançado</Badge>
                    </div>
                    <div className="space-y-3 p-5 font-mono text-[13px] leading-relaxed" aria-hidden>
                      <p><span className="text-primary">$</span> <span className="text-white">agente --tarefa "organizar pedidos"</span></p>
                      <p className="text-lilas">busca nos documentos… ok</p>
                      <p className="text-lilas">avalia o resultado… ok</p>
                      <p><span className="text-primary">✓</span> <span className="text-white">pronto pra sua aprovação</span></p>
                    </div>
                    <div className="flex items-center gap-3 border-t border-white/12 px-5 py-4">
                      <Trophy className="size-5 shrink-0 text-primary" />
                      <p className="text-sm leading-relaxed text-lilas">No fim, o <b className="text-white">Certificado Oficial Comunidade Drive</b> com seu nome.</p>
                    </div>
                  </div>
                </Reveal>
                <Reveal atraso={80}>
                  <h4 className="font-display text-3xl font-extrabold">Aprenda Harness <span className="text-primary">Engineering</span></h4>
                  <p className="mt-3 max-w-[560px] leading-relaxed text-lilas">Do fundamento à produção: a habilidade que separa quem usa IA de quem constrói com ela.</p>
                  <ol className="mt-7 grid gap-x-10 sm:grid-cols-2">
                    {['Fundamentos', 'Busca em documentos', 'Agentes', 'Avaliação e segurança', 'Produção', 'Especialização', 'Entrevista'].map((t, i) => (
                      <li key={t} className="flex items-baseline gap-3 border-b border-white/12 py-3.5">
                        <span className="font-display text-base font-extrabold text-primary">{i + 1}</span><b>{t}</b>
                        <span className={`ml-auto rounded-full px-2 py-0.5 text-xs font-bold ${i === 0 ? 'bg-primary text-primary-foreground' : 'bg-white/10 text-lilas'}`}>{i === 0 ? 'grátis' : 'Pro'}</span>
                      </li>
                    ))}
                  </ol>
                  <Button asChild size="lg" className="mt-9 h-14 rounded-full px-8 text-base font-bold">
                    <a href={CADASTRO} onClick={() => destino('#/jornada/engenharia-de-ia/1')}>Começar agora <ArrowRight /></a>
                  </Button>
                </Reveal>
              </div>

              <Reveal>
                <h4 className="font-display mt-20 text-3xl font-extrabold md:text-4xl">De aprendiz a <span className="text-primary">referência</span> em IA e tecnologia</h4>
                <p className="mt-3 max-w-[640px] text-lilas">Avance pelas ilhas, suba de nível e receba o Certificado Oficial Comunidade Drive com seu nome.</p>
              </Reveal>
              <ol className="mt-10 grid gap-8 sm:grid-cols-2 lg:grid-cols-5 lg:gap-5">
                {niveis.map(([n, nome, frase], i) => (
                  <li key={n} className="relative pt-6">
                    <span className="absolute inset-x-0 top-0 h-1.5 overflow-hidden rounded-full bg-white/15" aria-hidden>
                      <span className="block h-full rounded-full bg-primary" style={{ width: `${(i + 1) * 20}%` }} />
                    </span>
                    <span className="font-display text-4xl font-extrabold text-primary">{n}</span>
                    <b className="font-display mt-2 block text-lg">{nome}</b>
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
            <Reveal>
              <p className="mb-8 text-lg font-medium text-muted-foreground">Esse é o caminho. Veja como ele é por dentro:</p>
              <Cabeca>O aplicativo</Cabeca>
              <h2 id="t-dentro-app" className={titulo}>Como é o Drive <span className="text-secondary">AI</span></h2>
              <p className={linha}>A comunidade por dentro, as abas, ilhas e as skills que você vai usar.</p>
            </Reveal>
            <div className="mt-14 flex flex-col items-start gap-10 lg:grid lg:grid-cols-[1fr_370px] lg:gap-12">
              <Reveal className="order-2 w-full lg:order-1">
                <div role="tablist" aria-label="Abas do aplicativo" className="divide-y divide-border border-y border-border">
                  {abas.map(([t, d], i) => (
                    <button key={t} role="tab" aria-selected={aba === i} onClick={() => setAba(i)}
                      className={`grid w-full cursor-pointer gap-1 py-6 text-left transition-colors sm:grid-cols-[170px_1fr_auto] sm:items-center sm:gap-6 ${aba === i ? '' : 'opacity-55 hover:opacity-85'}`}>
                      <b className={`font-display flex items-center gap-2.5 text-xl font-bold ${aba === i ? 'text-secondary' : ''}`}>
                        <span className={`h-2.5 w-2.5 rounded-full ${aba === i ? 'bg-primary ring-2 ring-secondary/30' : 'bg-border'}`} aria-hidden />{t}
                      </b>
                      <span className="leading-relaxed text-muted-foreground">{d}</span>
                      <ArrowRight className={`hidden size-5 text-secondary transition-transform sm:block ${aba === i ? 'translate-x-1' : ''}`} />
                    </button>
                  ))}
                </div>
                <p className="mt-6 text-sm font-medium text-muted-foreground">Toque numa aba pra ver a tela dela.</p>
                <Button asChild size="lg" className="mt-5 h-13 rounded-full px-7 text-base font-bold">
                  <a href={CADASTRO}>Criar conta grátis <ArrowRight /></a>
                </Button>
              </Reveal>
              <Reveal atraso={100} className="relative order-1 mx-auto w-full max-w-[340px] lg:order-2">
                <div className="mb-5 flex flex-wrap justify-center gap-2 lg:hidden" role="tablist" aria-label="Abas do aplicativo">
                  {abas.map(([t], i) => (
                    <button key={t} role="tab" aria-selected={aba === i} onClick={() => setAba(i)}
                      className={`cursor-pointer rounded-full px-4 py-2 text-sm font-bold ${aba === i ? 'bg-secondary text-white' : 'border border-border bg-white text-muted-foreground'}`}>{t}</button>
                  ))}
                </div>
                <div className="absolute inset-x-6 top-10 bottom-14 rounded-[2.5rem] bg-secondary/12" aria-hidden />
                <div className="relative overflow-hidden rounded-[2rem] border border-foreground/15 bg-noite p-2 shadow-[var(--shadow-4)]">
                  <img key={abas[aba][2]} src={img(`midia/capas/telas/abas/${abas[aba][2]}.jpg`)}
                    alt={`Aba ${abas[aba][0]} do aplicativo Drive`} loading="lazy" className="aba-troca w-full rounded-[1.6rem]" />
                </div>
                <p className="relative mt-5 text-center text-sm font-bold">Aba {abas[aba][0]}</p>
              </Reveal>
            </div>
          </div>
        </section>

        {/* PLANOS */}
        <section data-secao="planos" id="planos" className={`${secao} border-y border-border bg-white`} aria-labelledby="t-planos">
          <div className={wrap}>
            <Reveal>
              <p className="mb-8 text-lg font-medium text-muted-foreground">Curtiu? O acesso é fácil.</p>
              <Cabeca>Planos</Cabeca>
              <h2 id="t-planos" className={titulo}>Comece grátis hoje, <span className="text-secondary">cancele quando quiser</span></h2>
            </Reveal>
            <div className="mt-14 grid gap-12 lg:grid-cols-[1fr_440px]">
              <Reveal>
                <h3 className="text-2xl font-extrabold">Acesso Premium</h3>
                <ul className="mt-7 grid gap-x-8 sm:grid-cols-2">
                  {['4 ferramentas de IA prontas', '38 ilhas em 13 jornadas, tudo liberado', '144 skills e ferramentas do GitHub, +8 mi de estrelas', 'Claude Code, MCP, design, vídeo e automação na biblioteca', '11 projetos prontos + 87 prompts pra copiar e usar', 'O que está bombando em IA vira método na sua mão, todo mês', 'Engenharia de IA completa + certificado oficial', 'Sem fidelidade, cancele quando quiser'].map((t) => (
                    <li key={t} className="flex items-start gap-3 border-b border-border py-4">
                      <span className="mt-0.5 grid size-6 shrink-0 place-items-center rounded-full bg-muted text-secondary"><Check className="size-3.5" /></span>
                      <span className="font-medium">{t}</span>
                    </li>
                  ))}
                </ul>
                <div className="mt-8 flex items-start gap-4 rounded-[1.5rem] bg-muted/70 p-6">
                  <ShieldCheck className="mt-0.5 size-7 shrink-0 text-secondary" />
                  <p className="leading-relaxed">
                    <b>7 dias de garantia.</b> Entrou e não gostou? Peça reembolso em até 7 dias, pela Cakto e o valor volta inteiro.
                  </p>
                </div>
                <p className="mt-6 text-muted-foreground">Prefere começar sem pagar? <a href={CADASTRO} className="font-bold text-secondary underline underline-offset-4">Crie a conta grátis</a> — 15 ilhas liberadas, sem cartão.</p>
              </Reveal>
              <Reveal atraso={100}>
                <div className="grid content-start gap-5">
                  <div className="relative rounded-[1.75rem] bg-noite p-7 text-white shadow-[var(--shadow-4)] ring-2 ring-primary md:p-8">
                    <div className="flex items-center justify-between gap-3">
                      <b className="font-display text-lg">Anual</b>
                      <Badge className="bg-primary font-bold text-primary-foreground hover:bg-primary">Economiza R$ 276,90</Badge>
                    </div>
                    <p className="font-display mt-6 text-[52px] leading-none font-extrabold">R$ 297,90<small className="text-lg font-bold text-lilas">/ano</small></p>
                    <p className="mt-3 text-lilas">R$ 24,83 por mês, em até 12x.</p>
                    <Button asChild size="lg" className="mt-7 h-14 w-full rounded-full text-base font-bold">
                      <a href={ANUAL} target="_blank" rel="noopener">Assinar o anual <ArrowUpRight /></a>
                    </Button>
                    <p className="mt-4 flex items-center justify-center gap-2 text-sm text-lilas"><ShieldCheck className="size-4 text-primary" /> 7 dias de garantia</p>
                  </div>
                  <div className="rounded-[1.75rem] border border-border bg-background p-7 md:p-8">
                    <b className="font-display text-lg">Mensal</b>
                    <p className="font-display mt-6 text-[52px] leading-none font-extrabold">R$ 47,90<small className="text-lg font-bold text-muted-foreground">/mês</small></p>
                    <p className="mt-3 text-muted-foreground">No Pix ou cartão. Cancele quando quiser.</p>
                    <Button asChild size="lg" variant="outline" className="mt-7 h-14 w-full rounded-full border-foreground/25 bg-transparent text-base font-bold">
                      <a href={MENSAL} target="_blank" rel="noopener">Assinar o mensal <ArrowUpRight /></a>
                    </Button>
                  </div>
                </div>
              </Reveal>
            </div>
          </div>
        </section>

        {/* PERGUNTAS */}
        <section data-secao="perguntas" className={secao} aria-labelledby="t-perguntas">
          <div className={`${wrap} grid gap-10 lg:grid-cols-[380px_1fr] lg:gap-16`}>
            <Reveal>
              <div className="lg:sticky lg:top-28">
                <Cabeca>Antes de entrar</Cabeca>
                <h2 id="t-perguntas" className={titulo}><span className="text-secondary">Perguntas</span></h2>
                <p className="mt-5 leading-relaxed text-muted-foreground">O que todo mundo pergunta antes de entrar.</p>
                <Button asChild size="lg" className="mt-8 h-13 rounded-full px-7 text-base font-bold">
                  <a href={CADASTRO}>Testar grátis agora <ArrowRight /></a>
                </Button>
              </div>
            </Reveal>
            <Reveal atraso={80}>
              <Accordion type="single" collapsible className="border-t border-border">
                {perguntas.map(([p, r], i) => (
                  <AccordionItem key={p} value={`p${i}`} className="border-border">
                    <AccordionTrigger className="py-6 text-left text-base font-bold hover:no-underline md:text-lg">{p}</AccordionTrigger>
                    <AccordionContent className="max-w-[640px] pb-7 leading-relaxed text-muted-foreground">{r}</AccordionContent>
                  </AccordionItem>
                ))}
              </Accordion>
            </Reveal>
          </div>
        </section>

        {/* FINAL */}
        <section data-secao="final" className="bg-noite text-white" aria-labelledby="t-final">
          <div className={`${wrap} py-20 text-center md:py-28`}>
            <Reveal>
              <span className="mx-auto grid size-16 place-items-center rounded-full bg-white/8">
                <BadgeCheck className="size-9 text-primary" />
              </span>
              <h2 id="t-final" className="mx-auto mt-8 max-w-[820px] text-[38px] leading-[1.05] font-extrabold md:text-[60px]">
                Garanta seu acesso à <span className="text-primary">Drive AI</span>
              </h2>
              <p className="mx-auto mt-5 max-w-[560px] text-lg text-lilas">Todas as ilhas, projetos e conteúdos abertos, com 7 dias de garantia.</p>
              <div className="mt-10 flex flex-wrap justify-center gap-3">
                <Button asChild size="lg" className="h-14 rounded-full px-9 text-lg font-bold">
                  <a href={MENSAL} target="_blank" rel="noopener">Garantir meu acesso <ArrowRight /></a>
                </Button>
                <Button asChild size="lg" variant="outline" className="h-14 rounded-full border-white/30 bg-transparent px-9 text-lg font-bold text-white hover:bg-white/10 hover:text-white">
                  <a href={CADASTRO}>Começar grátis</a>
                </Button>
              </div>
              <dl className="mx-auto mt-14 grid max-w-[640px] grid-cols-3 divide-x divide-white/15 border-y border-white/15 py-6">
                {[['13', 'jornadas'], ['38', 'ilhas'], ['129', 'etapas']].map(([n, r]) => (
                  <div key={r} className="px-4"><dt className="sr-only">{r}</dt><dd className="font-display text-3xl font-extrabold text-primary">{n}</dd><dd className="mt-1 text-sm text-lilas">{r}</dd></div>
                ))}
              </dl>
              <p className="mt-8 flex flex-wrap justify-center gap-x-8 gap-y-2 text-sm font-medium text-lilas">
                <span>7 dias de garantia</span><span>Cancele quando quiser</span><span>Acesso imediato</span>
              </p>
            </Reveal>
          </div>
        </section>
      </main>

      <footer className="border-t border-border">
        <div className={`${wrap} flex flex-wrap items-center justify-between gap-4 py-8 text-sm text-muted-foreground`}>
          <span className="font-display font-extrabold text-foreground">Drive <span className="text-secondary">AI</span> <span className="ml-2 font-sans font-medium text-muted-foreground">Comunidade DRIVE</span></span>
          <nav className="flex flex-wrap gap-x-6 gap-y-2" aria-label="Rodapé">
            <a className="hover:text-secondary" href="../jornada/">Jornadas, etapas e recompensas</a>
            <a className="hover:text-secondary" href="../termos.html">Termos</a>
            <a className="hover:text-secondary" href="../privacidade.html">Privacidade</a>
            <a className="hover:text-secondary" href="https://wa.me/5561993384308" target="_blank" rel="noopener">Suporte no WhatsApp</a>
          </nav>
        </div>
      </footer>

      {/* Ação fixa no mobile: testar sem caçar botão */}
      <div className="fixed inset-x-0 bottom-0 z-40 border-t border-border bg-background/95 px-4 pt-3 backdrop-blur md:hidden"
        style={{ paddingBottom: 'max(0.75rem, env(safe-area-inset-bottom))' }}>
        <div className="flex gap-2">
          <Button asChild size="lg" className="h-12 flex-1 rounded-full text-base font-bold">
            <a href={CADASTRO}>Testar grátis agora <ArrowRight /></a>
          </Button>
          <Button asChild size="lg" variant="outline" className="h-12 rounded-full border-foreground/25 bg-transparent px-5 text-base font-bold">
            <a href={ENTRAR}>Entrar</a>
          </Button>
        </div>
      </div>
    </div>
  )
}
