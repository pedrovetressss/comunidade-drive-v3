// Ação 'lp': estilos e receitas, pacote de mídia do banco e a geração da página de vendas.
// Importa de base.ts, modelos.ts, logs.ts, briefing.ts, midia.ts e dos módulos lp-*.ts.
import { MAGNIFIC, sb, texto } from './base.ts';
import { gerar } from './modelos.ts';
import { cortarTextoLog, logErroLP, logLP, registrar, registrarProgressoLP, registrarPromptResposta, sha256Hex, textoPromptSemFotos, type EtapaProgressoLP } from './logs.ts';
import { baixarBytes, comPrazo, erroParaPessoa, fotosDoBriefing, instagramLink, lerBriefing, limpo, nomeNegocio, paletaDoBriefing, tempoRestanteMs, whatsappLink } from './briefing.ts';
import { b64, buscarCandidatas, buscarVideo, embedsEmLote, escolherFotosPorSentido, linkSemMarca, type CandidataFoto } from './midia.ts';
import { decodificarMidia, dimensoesImagem, pngTemTransparencia } from './lp-media.ts';
import { baixarPNGDoBancoLP } from './lp-stock.ts';
import { avisoMidiaParcial, contarCandidatasUnicas, ehEstiloFormato, espacosFoto, garantirFormato, instrucaoTextosFormato, montarFormatoLP, receitaTextual, schemaTextosFormato, semNumeroInventado, termoBuscaFoto, tipoDoFormato, validarTextosFormato, type EstiloFormato } from './lp-formato.ts';

// ---- Página de vendas: o documento sai do molde ----

type EstiloLP = { nome: string; instrucao: string; layout: string; efeitos: string[]; fundo: string; alternado: string; texto: string; mutado: string; card: string; borda: string; raio: string; fonte: string; display: string; sombra: string };
const estiloLP = (nome: string, instrucao: string, cores: [string, string, string, string, string, string], raio: string, fonte: string, layout: string, efeitos: string[] = [], sombra = '0 10px 30px rgba(0,0,0,.08)', display = fonte): EstiloLP => ({
  nome, instrucao, layout, efeitos, fundo: cores[0], alternado: cores[1], texto: cores[2], mutado: cores[3], card: cores[4], borda: cores[5],
  raio, fonte, display, sombra,
});
const ESTILOS_LP: Record<string, EstiloLP> = {
  apple: estiloLP('Minimalista Premium · Apple', 'Galeria de produto: muito espaço, título grande e leve, foto protagonista, um único destaque de cor, sem sombras decorativas.', ['#ffffff', '#f5f5f7', '#1d1d1f', '#6e6e73', '#ffffff', '#e0e0e0'], '8px', 'system-ui,-apple-system,"Segoe UI",sans-serif', 'gallery', [], 'none'),
  'follow-mouse': estiloLP('Follow the Mouse · Pixel Perfect', 'Vídeo real de um personagem controlado pelo deslocamento horizontal do cursor, sem autoplay; começa no meio e fica estático no toque e com movimento reduzido.', ['#0b0d12', '#141820', '#f5f6f8', '#aeb3be', '#11151c', 'rgba(255,255,255,.12)'], '14px', 'system-ui,-apple-system,"Segoe UI",sans-serif', 'cinematic'),
  xray: estiloLP('Lanterna de Raio-X · Pixel Perfect', 'Duas imagens distintas e alinhadas: uma base e uma revelação real sobreposta por uma máscara radial suave, controlada por mouse ou toque.', ['#10131a', '#191e28', '#f7f8fb', '#b4bac5', '#151a22', 'rgba(255,255,255,.12)'], '16px', 'Inter,system-ui,sans-serif', 'cinematic'),
  cardapio: estiloLP('Cardápio Preto Giz · Motion e GSAP', 'Cardápio premium pronto em quadro-negro: fundo preto total, escrita em giz, destaque âmbar do mais pedido, categorias com preço legível e pedido por item no WhatsApp, com GSAP e Motion embutidos.', ['#000000', '#000000', '#f7f3e8', '#cfc8b8', '#0a0a0a', 'rgba(247,243,232,.22)'], '18px', '"Cabin Sketch",Georgia,serif', 'cardapio'),
  'perfil-expert': estiloLP('Perfil de Expert · Pro', 'Perfil pessoal premium pronto: foto protagonista, autoridade só com fato do briefing, oferta, método em caderno de trabalho e chamada para WhatsApp/Instagram.', ['#faf7ff', '#f1eaff', '#24103d', '#6b5a8a', '#ffffff', '#ddd0f5'], '18px', 'Georgia,serif', 'perfil'),
  parallax: estiloLP('Paisagem em Camadas 3D · Pixel Perfect', 'Camadas separadas e alinhadas em fundo, meio e frente, com transparência preservada e parallax amortecido; texto e CTA ficam imóveis e legíveis.', ['#10191a', '#182526', '#f5f8f5', '#b1c0b9', '#172221', 'rgba(255,255,255,.12)'], '18px', 'system-ui,-apple-system,"Segoe UI",sans-serif', 'cinematic', ['reveal']),
  veltra: estiloLP('Veltra · Campanha Esportiva Pro', 'Campanha esportiva pronta: foto protagonista em tela cheia, tipografia condensada inclinada de outdoor, laranja racing sobre grafite e branco, energia de pista sem poluir a oferta.', ['#fffefb', '#eeede9', '#151412', '#635d58', '#ffffff', '#e3e0d8'], '10px', 'Barlow,system-ui,sans-serif', 'veltra', [], '0 10px 30px rgba(21,20,18,.12)', '"Barlow Condensed",Barlow,sans-serif'),
  popcorn: estiloLP('Popcorn · Loja Divertida Pro', 'Loja divertida pronta: vermelho cereja de fundo, letra gorda inclinada, foto protagonista gigante e clima de balcão de pipoca, com amarelo e creme nos destaques.', ['#d8132b', '#fff3cf', '#33060c', '#8e0d12', '#fff6dc', '#ffd23c'], '20px', '"Hind Madurai",system-ui,sans-serif', 'popcorn', [], '0 10px 30px rgba(51,6,12,.18)', 'Lemon,Georgia,serif'),
  sillage: estiloLP('Sillage · Editorial Pro', 'Editorial premium pronto: preto e branco com cinzas, tipografia grande de revista, foto protagonista e respiro de agência criativa de luxo, beleza e moda.', ['#ffffff', '#0b0b0b', '#0b0b0b', '#676767', '#ffffff', '#cfcfcf'], '4px', '"Instrument Sans",system-ui,sans-serif', 'sillage', [], 'none', '"Mozilla Headline","Instrument Sans",sans-serif'),
};
const ESTILOS_PRO_LP = new Set(['follow-mouse', 'parallax', 'xray', 'perfil-expert', 'veltra', 'popcorn', 'sillage']);
// Receita de cada estilo (Fase 2): só o arquivo do estilo escolhido entra no
// contexto da IA, nunca os outros. Arquivo ausente no deploy = sem receita
// (a instrução do formato segue sem receita), sem quebrar a geração.
const RECEITAS_LP: Record<string, string> = {
  apple: 'lp-apple.md',
  'follow-mouse': 'lp-follow-mouse.md',
  xray: 'lp-xray.md',
  parallax: 'lp-parallax.md',
};
export async function receitaEstilo(estilo: string): Promise<{ texto: string; arquivo: string | null; achou: boolean; chars: number }> {
  const arquivo = RECEITAS_LP[estilo] ?? null;
  if (!arquivo) return { texto: '', arquivo: null, achou: false, chars: 0 };
  try {
    const textoReceita = await texto(arquivo);
    return { texto: textoReceita, arquivo, achou: true, chars: textoReceita.length };
  } catch { return { texto: '', arquivo, achou: false, chars: 0 }; }
}
function idsPacoteBanco(valor: unknown, campos: string[]) {
  if (valor == null) return null;
  if (typeof valor !== 'object' || Array.isArray(valor)) throw erroParaPessoa('Escolha um conjunto de mídia válido no banco.');
  const pacote = valor as Record<string, unknown>;
  const ids = campos.map((campo) => {
    const id = Number(pacote[campo]);
    if (!Number.isSafeInteger(id) || id < 1) throw erroParaPessoa('Escolha todos os arquivos do conjunto no banco.');
    return id;
  });
  if (new Set(ids).size !== ids.length) throw erroParaPessoa('Escolha arquivos diferentes para cada parte do efeito.');
  return ids;
}

async function resolverPacoteBanco(briefing: Record<string, unknown>, estilo: string, prazoFinal?: number) {
  const campos = estilo === 'parallax' ? ['fundo', 'meio', 'frente'] : ['base', 'revelacao'];
  const chave = estilo === 'parallax' ? 'parallax_banco' : 'xray_banco';
  const chaveUpload = estilo === 'parallax' ? 'parallax_usuario' : 'xray_usuario';
  const ids = idsPacoteBanco(briefing[chave], campos);
  if (!ids) return briefing;
  const uploads = briefing[chaveUpload] && typeof briefing[chaveUpload] === 'object'
    ? briefing[chaveUpload] as Record<string, unknown>
    : {};
  if (Object.values(uploads).some((item) => typeof item === 'string' && item.startsWith('data:image/'))) {
    throw erroParaPessoa('Use o conjunto completo do banco ou envie os arquivos do efeito; não misture os dois.');
  }
  const arquivos = await Promise.all(ids.map((id) => baixarPNGDoBancoLP(id, MAGNIFIC, prazoFinal)));
  if (new Set(arquivos.map((arquivo) => arquivo.serie.replace(/\/$/, ''))).size !== 1) {
    throw erroParaPessoa('As imagens escolhidas não pertencem à mesma série do banco.');
  }
  const midias = Object.fromEntries(campos.map((campo, i) => [campo, `data:image/png;base64,${b64(arquivos[i].bytes)}`]));
  return { ...briefing, [chaveUpload]: midias, [chave]: null };
}

export async function prepararBriefingLP(uid: string, briefing: Record<string, unknown>, prazoFinal?: number) {
  if (!briefing || typeof briefing !== 'object' || Array.isArray(briefing)) throw erroParaPessoa('Revise os dados da página.');
  const estilo = briefing.estilo === undefined ? 'apple' : String(briefing.estilo);
  if (!ehEstiloFormato(estilo)) throw erroParaPessoa('Escolha um dos formatos: Apple e cardápio (grátis) ou um dos Pro.');
  if (ESTILOS_PRO_LP.has(estilo)) {
    const { data: perfil, error } = await comPrazo(sb.from('profiles').select('plano,is_admin,pro_ate').eq('id', uid).single(),
      Math.max(1, tempoRestanteMs(10000, prazoFinal)), 'conferência Pro').catch(() => ({ data: null, error: { code: 'prazo' } }));
    // Sem linha de perfil (anônimo, sem cadastro): não é Pro — e o estilo Pro não abre para ele.
    if (error && error.code === 'PGRST116') throw erroParaPessoa('Este estilo é Pro.');
    if (error || !perfil) throw erroParaPessoa('Não foi possível conferir o acesso Pro agora. Tente de novo.');
    const proAte = Date.parse(String(perfil.pro_ate || ''));
    if (!perfil.is_admin && perfil.plano !== 'pro' && !(proAte > Date.now())) throw erroParaPessoa('Este estilo é Pro.');
  }

  // Fase 4: o download do conjunto do banco (parallax/xray) e a busca do vídeo
  // (follow-mouse) saíram daqui para `prepararMidiaBancoLP`, que roda em
  // paralelo com a IA dentro de lp(). Aqui fica só a validação barata e
  // sequencial: os ids do conjunto precisam ser válidos e não podem vir
  // misturados com arquivos enviados. A conferência das camadas baixadas
  // (transparência, tamanho, total de 6 MB) acontece lá, no passo adiado.
  if (estilo === 'parallax' || estilo === 'xray') {
    const campos = estilo === 'parallax' ? ['fundo', 'meio', 'frente'] : ['base', 'revelacao'];
    const chave = estilo === 'parallax' ? 'parallax_banco' : 'xray_banco';
    const chaveUpload = estilo === 'parallax' ? 'parallax_usuario' : 'xray_usuario';
    const banco = idsPacoteBanco(briefing[chave], campos);
    const uploads = briefing[chaveUpload] && typeof briefing[chaveUpload] === 'object'
      ? briefing[chaveUpload] as Record<string, unknown>
      : {};
    if (banco && Object.values(uploads).some((item) => typeof item === 'string' && item.startsWith('data:image/'))) {
      throw erroParaPessoa('Use o conjunto completo do banco ou envie os arquivos do efeito; não misture os dois.');
    }
  }
  const fotos = fotosDoBriefing(briefing.fotos_usuario);
  const imagens: { campo: string; valor: unknown; limite: number }[] = [
    { campo: 'poster', valor: briefing.poster_usuario, limite: 1 * 1024 * 1024 },
    ...['fundo', 'meio', 'frente'].map((campo) => ({ campo: `parallax_${campo}`, valor: (briefing.parallax_usuario as Record<string, unknown> | undefined)?.[campo], limite: 3 * 1024 * 1024 })),
    ...['base', 'revelacao'].map((campo) => ({ campo: `xray_${campo}`, valor: (briefing.xray_usuario as Record<string, unknown> | undefined)?.[campo], limite: 3 * 1024 * 1024 })),
  ];
  const lidas = new Map<string, ReturnType<typeof decodificarMidia>>();
  let total = fotos.reduce((n, foto) => n + foto.data.length, 0);
  for (const imagem of imagens) {
    if (imagem.valor == null || imagem.valor === '') continue;
    const arquivo = decodificarMidia(imagem.valor, 'imagem', imagem.limite, imagem.campo.replace('_', ' '));
    if (!arquivo) continue;
    total += arquivo.data.length;
    lidas.set(imagem.campo, arquivo);
  }
  const video = decodificarMidia(briefing.video_usuario, 'video', 2.5 * 1024 * 1024, 'Vídeo');
  if (video) total += video.data.length;
  if (total > 6 * 1024 * 1024) throw erroParaPessoa('Os arquivos passam de 6 MB juntos. Reduza ou remova algum antes de criar a página.');
  // Fase 4: a busca do vídeo no banco (follow-mouse sem vídeo enviado) roda em
  // paralelo com a IA em `prepararMidiaBancoLP`. Se o banco não achar vídeo,
  // o erro aparece depois da IA — a cota do dia é devolvida pelo handler.
  if (briefing.poster_usuario && !video) throw erroParaPessoa('Envie o vídeo correspondente ao pôster.');
  // Par/camadas enviados são conferidos quando existem (mesmo enquadramento,
  // transparência); a ausência não barra mais a geração — lp() deriva o
  // efeito da mesma foto e registra a degradação, como na prova aprovada.
  if (estilo === 'parallax' && !idsPacoteBanco(briefing.parallax_banco, ['fundo', 'meio', 'frente'])) {
    const fundo = lidas.get('parallax_fundo'), meio = lidas.get('parallax_meio'), frente = lidas.get('parallax_frente');
    if (fundo && meio && frente) {
      if (meio.mime !== 'image/png' || frente.mime !== 'image/png' || !await pngTemTransparencia(meio.bytes) || !await pngTemTransparencia(frente.bytes)) {
        throw erroParaPessoa('As camadas do meio e da frente precisam ser PNG com transparência real.');
      }
      const tamanhos = [fundo, meio, frente].map((arquivo) => dimensoesImagem(arquivo.bytes, arquivo.mime));
      if (tamanhos.some((t) => !t) || tamanhos.some((t) => t![0] !== tamanhos[0]![0] || t![1] !== tamanhos[0]![1])) {
        throw erroParaPessoa('As três camadas precisam ter o mesmo tamanho e enquadramento.');
      }
    }
  }
  if (estilo === 'xray' && !idsPacoteBanco(briefing.xray_banco, ['base', 'revelacao'])) {
    const base = lidas.get('xray_base'), revelacao = lidas.get('xray_revelacao');
    if (base && revelacao) {
      if (base.data === revelacao.data) throw erroParaPessoa('A imagem revelada precisa ser diferente da imagem base.');
      const tamanhoBase = dimensoesImagem(base.bytes, base.mime), tamanhoRevelacao = dimensoesImagem(revelacao.bytes, revelacao.mime);
      if (!tamanhoBase || !tamanhoRevelacao || tamanhoBase[0] !== tamanhoRevelacao[0] || tamanhoBase[1] !== tamanhoRevelacao[1]) {
        throw erroParaPessoa('As duas imagens do Raio-X precisam ter o mesmo tamanho e enquadramento.');
      }
    }
  }

  return { ...briefing, estilo };
}

// Fase 4 (item 12): a parte da mídia que precisa de rede — baixar o conjunto
// do banco (parallax/xray) ou buscar o vídeo (follow-mouse sem vídeo enviado).
// Só depende do briefing, nunca da resposta da IA, então lp() dispara esta
// função antes de chamar a IA e só espera o resultado depois que a IA
// responde. Se a mídia falhar, a geração já aconteceu: o erro é o mesmo de
// antes e a cota do dia é devolvida pelo handler — o que se perde é a chamada
// à IA, não o limite do usuário. As conferências locais (transparência,
// tamanho, total de 6 MB) são as mesmas de prepararBriefingLP, aplicadas
// aqui às camadas que vieram do banco.
export async function prepararMidiaBancoLP(briefing: Record<string, unknown>, prazoFinal?: number): Promise<Record<string, unknown>> {
  const estilo = String(briefing.estilo || 'apple');
  if (estilo === 'parallax' || estilo === 'xray') {
    const campos = estilo === 'parallax' ? ['fundo', 'meio', 'frente'] : ['base', 'revelacao'];
    const chave = estilo === 'parallax' ? 'parallax_banco' : 'xray_banco';
    if (!idsPacoteBanco(briefing[chave], campos)) return briefing;
    const resolvido = await resolverPacoteBanco(briefing, estilo, prazoFinal);
    await conferirPacoteBanco(resolvido, estilo);
    return resolvido;
  }
  if (estilo === 'follow-mouse' && !briefing.video_usuario) {
    const termo = limpo([briefing.briefing, briefing.oferta, briefing.negocio].filter(Boolean).join(' '), 300);
    if (!termo) throw erroParaPessoa('Descreva no briefing o vídeo que a página deve buscar no banco.');
    const encontrado = await buscarVideo(termo, prazoFinal);
    if (!encontrado) throw erroParaPessoa('O banco conectado não encontrou um vídeo compatível. Envie um vídeo MP4 ou WebM para usar este estilo.');
    return { ...briefing, video_usuario: encontrado.video, poster_usuario: null };
  }
  return briefing;
}

async function conferirPacoteBanco(resolvido: Record<string, unknown>, estilo: 'parallax' | 'xray') {
  const campos = estilo === 'parallax' ? ['fundo', 'meio', 'frente'] : ['base', 'revelacao'];
  const chave = estilo === 'parallax' ? 'parallax_usuario' : 'xray_usuario';
  const camadas = resolvido[chave] as Record<string, unknown> | undefined;
  const arquivos = campos.map((campo) => decodificarMidia(camadas?.[campo], 'imagem', 3 * 1024 * 1024, `Camada ${campo}`));
  if (arquivos.some((a) => !a)) {
    throw erroParaPessoa(estilo === 'parallax'
      ? 'Envie as três camadas da paisagem. O banco não garante um conjunto alinhado e com transparência.'
      : 'Envie as imagens base e revelada. O banco não garante um par alinhado do mesmo objeto.');
  }
  // O teto de 6 MB é o total que vai para a IA: fotos + pôster + vídeo +
  // camadas do banco. Antes da Fase 4 o prepararBriefingLP somava tudo
  // junto; aqui o pôster e o vídeo já foram validados lá, mas as camadas
  // só existem depois do download — sem somá-los aqui, fotos 2 MB +
  // pôster 1 MB + vídeo 2,5 MB + camadas 2 MB passavam nas duas checagens.
  const poster = decodificarMidia(resolvido.poster_usuario, 'imagem', 1 * 1024 * 1024, 'Pôster');
  const video = decodificarMidia(resolvido.video_usuario, 'video', 2.5 * 1024 * 1024, 'Vídeo');
  const total = fotosDoBriefing(resolvido.fotos_usuario).reduce((n, f) => n + f.data.length, 0)
    + arquivos.reduce((n, a) => n + (a?.data.length || 0), 0)
    + (poster?.data.length || 0) + (video?.data.length || 0);
  if (total > 6 * 1024 * 1024) throw erroParaPessoa('Os arquivos passam de 6 MB juntos. Reduza ou remova algum antes de criar a página.');
  if (estilo === 'parallax') {
    const meio = arquivos[1] as { data: string; mime: string; bytes: Uint8Array };
    const frente = arquivos[2] as { data: string; mime: string; bytes: Uint8Array };
    if (meio.mime !== 'image/png' || frente.mime !== 'image/png' || !await pngTemTransparencia(meio.bytes) || !await pngTemTransparencia(frente.bytes)) {
      throw erroParaPessoa('As camadas do meio e da frente precisam ser PNG com transparência real.');
    }
    const tamanhos = arquivos.map((a) => dimensoesImagem(a!.bytes, a!.mime));
    if (tamanhos.some((t) => !t) || tamanhos.some((t) => t![0] !== tamanhos[0]![0] || t![1] !== tamanhos[0]![1])) {
      throw erroParaPessoa('As três camadas precisam ter o mesmo tamanho e enquadramento.');
    }
  } else {
    const [base, revelacao] = arquivos as { data: string; mime: string; bytes: Uint8Array }[];
    if (base.data === revelacao.data) throw erroParaPessoa('A imagem revelada precisa ser diferente da imagem base.');
    const tamanhoBase = dimensoesImagem(base.bytes, base.mime), tamanhoRevelacao = dimensoesImagem(revelacao.bytes, revelacao.mime);
    if (!tamanhoBase || !tamanhoRevelacao || tamanhoBase[0] !== tamanhoRevelacao[0] || tamanhoBase[1] !== tamanhoRevelacao[1]) {
      throw erroParaPessoa('As duas imagens do Raio-X precisam ter o mesmo tamanho e enquadramento.');
    }
  }
}
export async function lp(uid: string, briefing: Record<string, unknown>, falhar: number, progressoId: string | null = null, anon = false, prazoFinal?: number) {
  const t0LP = Date.now();
  const etapasMs: Record<string, number> = {};
  // F9: 'validando' é emitido pelo handler, antes de lp() — semeia 0, o
  // valor honesto de "início da geração" (ver histórico da Task 11).
  etapasMs['validando'] = 0;
  const progresso = (etapa: EtapaProgressoLP) => {
    etapasMs[etapa] = Date.now() - t0LP;
    logLP('lp_etapa', { progresso_id: progressoId, etapa, ms_desde_inicio: etapasMs[etapa] });
    return registrarProgressoLP(uid, progressoId, etapa, undefined, prazoFinal);
  };
  await progresso('preparando');
  const fotosUsuario = fotosDoBriefing(briefing?.fotos_usuario);
  const moderno = typeof briefing?.briefing === 'string';
  // Formato premium pronto (decisão do Pedro): LP Apple grátis; xray,
  // follow-mouse, parallax, veltra, popcorn e sillage Pro com a
  // identidade embutida; cardápio preto giz grátis; perfil de expert
  // Pro. Estilo fora dos 9 não gera
  // mais — prepararBriefingLP já barra no handler; aqui o fallback é o
  // Apple, nunca um estilo removido da oferta.
  const estilo: EstiloFormato = ehEstiloFormato(briefing?.estilo) ? briefing.estilo : 'apple';
  const tipoFormato = tipoDoFormato(estilo);
  // Cardápio precisa listar itens e preços; perfil, oferta e método:
  // briefing maior que o da LP, sem afrouxar os outros geradores.
  const maxBriefing = estilo === 'cardapio' ? 3000 : estilo === 'perfil-expert' ? 2000 : 1200;
  const b = moderno
    ? { ...lerBriefing(briefing, [['briefing', maxBriefing, true], ['whatsapp', 30, false], ['instagram', 120, false], ['tom', 80, true]]), negocio: nomeNegocio(briefing, 160) }
    : lerBriefing(briefing, [['negocio', 160, true], ['oferta', 240, true], ['publico', 240, true], ['diferencial', 240, true], ['prova', 300, false], ['whatsapp', 30, false], ['tom', 80, true]]);
  const efeito = estilo; // o efeito é a identidade do formato, não um seletor solto
  const configEstilo = ESTILOS_LP[estilo];
  const paleta = paletaDoBriefing(briefing?.paleta);
  // Cores do usuário: principal vira --cor-usuario, destaque vira
  // --cor-usuario-clara. Preset "cores do estilo" (sem principal) mantém
  // as cores que nascem no formato.
  const corUsuario = paleta?.principal || (estilo === 'apple' ? '#0066cc' : '');
  const corUsuarioClara = paleta?.destaque || (estilo === 'apple' ? '#2997ff' : '');
  const link = b.whatsapp ? whatsappLink(b.whatsapp, moderno ? b.briefing : b.oferta || '', tipoFormato) : '';
  const instagram = moderno ? instagramLink(b.instagram) : '';
  const instagramArroba = instagram ? `@${instagram.replace(/\/$/, '').split('/').pop()}` : '';
  const briefingTextoIA = moderno
    ? `Negócio: ${b.negocio}\nBriefing completo: ${b.briefing}\nTom dos textos: ${b.tom}`
    : `Negócio e cidade: ${b.negocio}\nOferta e preço: ${b.oferta}\nPara quem: ${b.publico}\nDiferencial: ${b.diferencial}\nProva: ${b.prova || '(não informada)'}\nTom dos textos: ${b.tom}`;
  // Mídia do banco (conjunto parallax/xray, vídeo do follow-mouse) baixa em
  // paralelo com a IA. Se falhar, a geração degrada com honestidade (foto
  // derivada / herói estático) em vez de quebrar a página — o erro fica no
  // log, não na tela de quem só quer a página pronta.
  // Item 9: as fotos e a mídia do banco trabalham até 8 s antes do fim do
  // orçamento; a reserva é para montar a página, registrar e responder.
  const prazoFotos = prazoFinal ? prazoFinal - 8000 : undefined;
  let midiaBancoErro: string | null = null;
  const midiaBanco = prepararMidiaBancoLP(briefing, prazoFotos).catch((e) => {
    midiaBancoErro = String((e as Error).message || e).slice(0, 200);
    logErroLP('midia_banco', { progresso_id: progressoId, estilo, erro: midiaBancoErro });
    return briefing;
  });
  // Item 65: só o formato deste estilo entra na memória, agora que ele foi
  // escolhido — os outros não pesam nesta geração nem nas outras ações.
  const [receitaInfo] = await Promise.all([receitaEstilo(estilo), garantirFormato(estilo)]);
  let embeddingOk = false;
  let embeddingMotivo: string | null = null;
  let embeddingMs = 0;
  let custoEmbeddingUsd = 0;
  let tokensEmbedding = 0;
  let candidatasTotal = 0;
  let espacosSemCandidata = 0;
  let linksNulos = 0;
  let downloadsFalhados = 0;
  // Motivo+status de cada falha do banco (busca/link/download), para o log
  // dizer por que a foto sumiu — sem chave e sem link de download.
  const falhasBanco: { etapa: string; espaco: string; motivo: string; status: number | null }[] = [];
  // Chamada só de textos: a IA recebe a receita só deste estilo + briefing
  // + limites dos espaços, e devolve o JSON dos [data-texto]. Temperatura
  // menor e teto curto: texto de espaço nomeado não é página livre.
  // Receita longa de design entra só na parte textual e de tom (a Apple
  // cai de ~37 mil para ~4 mil caracteres); receita_chars no log é o
  // tamanho do que foi enviado, não o do arquivo.
  const receitaCharsEnviada = receitaTextual(receitaInfo.texto).length;
  const sistema = instrucaoTextosFormato(estilo, receitaInfo.texto, briefingTextoIA);
  const corpo = {
    systemInstruction: { parts: [{ text: sistema }] },
    contents: [{ role: 'user', parts: [{ text: 'Preencha os espaços de texto da página a partir do briefing. Responda só o JSON.' }] }],
    generationConfig: {
      temperature: 0.7, maxOutputTokens: estilo === 'cardapio' ? 7000 : estilo === 'perfil-expert' ? 5500 : 4000, thinkingConfig: { thinkingLevel: 'low' }, responseMimeType: 'application/json',
      responseJsonSchema: schemaTextosFormato(estilo),
    },
  };
  const { sistema: sistemaPrompt, usuario: usuarioPrompt } = textoPromptSemFotos(corpo);
  const promptTexto = cortarTextoLog(`${sistemaPrompt}\n---\n${usuarioPrompt}`);
  await progresso('escrevendo');
  const g = await gerar('lp', corpo, (t) => validarTextosFormato(t, estilo), falhar, anon, prazoFinal ? prazoFinal - 3000 : undefined);
  if (!g.valor) {
    await progresso('erro');
    const chamadaId = await registrar(uid, 'lp', g, 0, { estilo, fotosPor: 'relevancia', progressoId, prazoFinal });
    await registrarPromptResposta(chamadaId, { user_id: uid, progressoId, estilo, promptTexto, promptSistemaChars: sistemaPrompt.length, promptUsuarioChars: usuarioPrompt.length, respostaTexto: null, modelo: g.modelo, prazoFinal });
    try {
      logLP('lp_geracao', { progresso_id: progressoId, user_id: uid, anon, estilo, efeito, fotos_usuario: fotosUsuario.length, receita_arquivo: receitaInfo.arquivo, receita_achou: receitaInfo.achou, receita_chars: receitaCharsEnviada, prompt_hash: await sha256Hex(promptTexto), prompt_sistema_chars: sistemaPrompt.length, prompt_usuario_chars: usuarioPrompt.length, fotos_por: 'relevancia', embedding_ok: embeddingOk, embedding_motivo: embeddingMotivo, embedding_ms: embeddingMs, candidatas_total: candidatasTotal, espacos_sem_candidata: espacosSemCandidata, links_nulos: linksNulos, downloads_falhados: downloadsFalhados, falhas_banco: falhasBanco, modelo: null, tentativas: g.tentativas.length, ok: false, ms_gerar: g.ms, ms_total: Date.now() - t0LP, etapas_ms: etapasMs, resposta_hash: null, resposta_chars: 0, degradacao: null, erro: (g.tentativas[g.tentativas.length - 1]?.erro ?? 'falha na geração').slice(0, 200) });
    } catch { /* F9: log nunca quebra a geração */ }
    return null;
  }
  const textosBrutos = g.valor as Record<string, string>;
  // Guarda contra número e prazo inventados: prazo (dias, horas, semanas,
  // meses, anos) e quantidade só ficam se o mesmo número com a mesma
  // unidade está no briefing; o resto vira [preencha: …] no texto.
  const textos = Object.fromEntries(Object.entries(textosBrutos).map(([k, v]) => [k, semNumeroInventado(v, briefingTextoIA)]));
  const briefingMidia = prazoFotos
    ? await comPrazo(midiaBanco, Math.max(1, prazoFotos - Date.now()), 'mídia do banco').catch(() => {
        if (!midiaBancoErro) midiaBancoErro = 'prazo: mídia do banco';
        return briefing;
      })
    : await midiaBanco;
  const dataImagem = (v: unknown) => /^data:image\/(?:jpeg|png|webp);base64,/i.test(String(v || '')) ? String(v) : '';
  const videoUsuario = /^data:video\/(?:mp4|webm);base64,/i.test(String(briefingMidia?.video_usuario || '')) ? String(briefingMidia.video_usuario) : '';
  const posterUsuario = dataImagem(briefingMidia?.poster_usuario);
  const parallaxUsuario = briefingMidia?.parallax_usuario && typeof briefingMidia.parallax_usuario === 'object'
    ? briefingMidia.parallax_usuario as Record<string, unknown> : {};
  const xrayUsuario = briefingMidia?.xray_usuario && typeof briefingMidia.xray_usuario === 'object'
    ? briefingMidia.xray_usuario as Record<string, unknown> : {};
  await progresso('fotos');
  // Fotos dos espaços [data-foto]: foto do usuário primeiro (na ordem dos
  // espaços do formato, herói antes), Magnific + embedding por sentido nos
  // demais. A mídia do efeito (par/camadas/vídeo) entra separada abaixo.
  // Só espaço com conteúdo busca foto: item/categoria omitido do cardápio
  // não gasta busca nem download, e foto do usuário entra nos espaços
  // que existem na página.
  const espacos = espacosFoto(estilo).filter((nome) => !nome.startsWith('hero-'))
    .filter((nome) => estilo !== 'cardapio' || nome === 'hero' || Boolean(textos[`${nome}-titulo`]));
  const fotoDoUsuario = new Map<string, number>();
  espacos.forEach((nome, i) => { if (i < fotosUsuario.length) fotoDoUsuario.set(nome, i); });
  const espacosBanco = espacos.filter((nome) => !fotoDoUsuario.has(nome));
  // Cada espaço busca com o termo dele (ambiente + título do espaço), não
  // quatro buscas idênticas. Foto do usuário entra na ordem enviada: ela
  // chega sem rótulo e o embedding daqui é de texto, então não há sentido
  // viável para ranquear a foto enviada sem outra chamada à IA.
  const usados = new Set<number>();
  const candidatasPorEspaco = await Promise.all(espacosBanco.map(async (nome) => {
    const infoBusca: { motivo?: string; ms?: number; status?: number | null } = {};
    let lista = await buscarCandidatas(termoBuscaFoto(b.negocio, nome, textos), estilo === 'apple' || nome === 'hero' || nome === 'final', usados, infoBusca, prazoFotos);
    // Sem candidata no termo completo, tenta o termo curto do espaço antes
    // de deixar a seção sem foto.
    if (!lista.length) lista = await buscarCandidatas(nome === 'hero' ? b.negocio : nome, false, usados, infoBusca, prazoFotos);
    if (!lista.length) { espacosSemCandidata++; falhasBanco.push({ etapa: 'busca', espaco: nome, motivo: infoBusca.motivo || 'sem_candidata', status: infoBusca.status ?? null }); }
    return lista;
  }));
  candidatasTotal = contarCandidatasUnicas(candidatasPorEspaco);
  const textosEspacos = espacosBanco.map((nome) => `${textos[`${nome}-titulo`] || textos['hero-titulo'] || ''}. ${textos[`${nome}-texto`] || textos['hero-lead'] || ''}`);
  const textosCandidatas = candidatasPorEspaco.flatMap((lista, k) => lista.map((c) => c.texto || termoBuscaFoto(b.negocio, espacosBanco[k], textos)));
  const lote = await embedsEmLote([...textosEspacos, ...textosCandidatas], prazoFotos);
  const vetores = lote.vetores;
  embeddingOk = vetores !== null;
  embeddingMotivo = lote.motivo;
  embeddingMs = lote.ms;
  custoEmbeddingUsd = lote.custoUsd;
  tokensEmbedding = lote.custoUsd > 0 ? lote.tokensEstimados : 0;
  let fotosPor: 'embedding' | 'relevancia' = 'relevancia';
  let escolhidas: (CandidataFoto | null)[] = espacosBanco.map(() => null);
  if (vetores && vetores.length === textosEspacos.length + textosCandidatas.length) {
    let pos = textosEspacos.length;
    const porEspaco = candidatasPorEspaco.map((candidatas) => {
      const vetoresC = vetores.slice(pos, pos + candidatas.length);
      pos += candidatas.length;
      return { candidatas, vetores: vetoresC };
    });
    escolhidas = escolherFotosPorSentido(vetores.slice(0, textosEspacos.length), porEspaco, usados);
    if (escolhidas.some(Boolean)) fotosPor = 'embedding';
  }
  for (const c of escolhidas) if (c) usados.add(c.id);
  escolhidas = escolhidas.map((c, k) => {
    if (c) return c;
    const primeira = candidatasPorEspaco[k].find((x) => !usados.has(x.id)) || null;
    if (primeira) usados.add(primeira.id);
    return primeira;
  });
  const escolhidaPorEspaco = new Map(espacosBanco.map((nome, k) => [nome, escolhidas[k]]));
  const candidatasMap = new Map(espacosBanco.map((nome, k) => [nome, candidatasPorEspaco[k]]));
  await progresso('montando');
  // Download das fotos do banco em paralelo; cada espaço vira um item de
  // `imagens` no mesmo formato de antes (url reservada no HTML, arquivo no
  // ZIP, b64 para a prévia) — o front não muda.
  const fotos = await Promise.all(espacos.map(async (nome, i) => {
    const url = `imagens/foto-${nome}.jpg`;
    const indiceUsuario = fotoDoUsuario.get(nome);
    if (indiceUsuario !== undefined) {
      return { id: i + 1, espaco: nome, url, arquivo: `imagens/sua-foto-${indiceUsuario + 1}.jpg`, b64: '', kb: 0, minha: true, foto_usuario: indiceUsuario };
    }
    const primeira = escolhidaPorEspaco.get(nome) ?? null;
    const fila = [primeira, ...(candidatasMap.get(nome) || [])].filter((c, idx, arr) => c && arr.findIndex((x) => x?.id === c.id) === idx).slice(0, 3);
    for (const achou of fila) {
      if (!achou) continue;
      const infoLink: { motivo?: string; status?: number | null } = {};
      const linkFoto = await linkSemMarca(achou.id, infoLink, prazoFotos);
      if (!linkFoto) { linksNulos++; falhasBanco.push({ etapa: 'link', espaco: nome, motivo: infoLink.motivo || 'sem_url', status: infoLink.status ?? null }); continue; }
      try {
        const bytes = await baixarBytes(linkFoto, { limiteBytes: 3 * 1024 * 1024, prazoFinal: prazoFotos });
        return { id: i + 1, espaco: nome, url, arquivo: url, b64: b64(bytes), kb: Math.round(bytes.length / 1024) };
      } catch (e) { downloadsFalhados++; const st = (e as { status_http?: number }).status_http ?? null; falhasBanco.push({ etapa: 'download', espaco: nome, motivo: st ? `http_${st}` : String((e as Error).message || 'rede').slice(0, 80), status: st }); }
    }
    return null;
  }));
  const fotosEspacos: Record<string, string> = {};
  for (const f of fotos) if (f) fotosEspacos[f.espaco] = f.url;
  // Mídia do efeito: par/camadas alinhados do usuário ou do banco quando
  // existem; sem conjunto alinhado garantido, deriva da mesma foto (como na
  // prova aprovada: o tratamento visual já nasce no CSS do formato) e
  // registra a degradação no log — nunca quebra a página.
  let degradacao: string | null = midiaBancoErro ? 'midia_banco' : null;
  const fotoBase = fotosEspacos.hero || fotosEspacos.cozinha || Object.values(fotosEspacos)[0] || '';
  if (estilo === 'xray') {
    const base = dataImagem(xrayUsuario.base);
    const revelada = dataImagem(xrayUsuario.revelacao);
    if (base && revelada) { fotosEspacos['hero-base'] = base; fotosEspacos['hero-revelada'] = revelada; }
    else if (fotoBase) { fotosEspacos['hero-base'] = fotoBase; fotosEspacos['hero-revelada'] = fotoBase; degradacao = degradacao || 'xray_foto_unica'; }
  }
  if (estilo === 'parallax') {
    const fundo = dataImagem(parallaxUsuario.fundo);
    const meio = dataImagem(parallaxUsuario.meio);
    const frente = dataImagem(parallaxUsuario.frente);
    if (fundo && meio && frente) {
      fotosEspacos['hero-fundo'] = fundo; fotosEspacos['hero-meio'] = meio; fotosEspacos['hero-frente'] = frente;
    } else if (fotoBase) {
      fotosEspacos['hero-fundo'] = fotoBase; fotosEspacos['hero-meio'] = fotoBase; fotosEspacos['hero-frente'] = fotoBase;
      degradacao = degradacao || 'parallax_foto_unica';
    }
  }
  if (estilo === 'follow-mouse' && !videoUsuario) degradacao = degradacao || 'follow_mouse_sem_video';
  if (degradacao) logLP('lp_degradacao', { progresso_id: progressoId, estilo, degradacao });
  const titulo = limpo(textos.marca, 80) || b.negocio;
  const html = montarFormatoLP(estilo, {
    textos,
    whatsapp: link,
    instagram,
    instagramArroba,
    corUsuario,
    corUsuarioClara,
    fotos: fotosEspacos,
    video: videoUsuario || undefined,
    poster: posterUsuario || fotoBase || undefined,
    titulo,
    descricao: limpo(textos['hero-lead'], 180),
  });
  const ok = fotos.filter(Boolean);
  const respostaTexto = 'cru' in g ? cortarTextoLog(g.cru) : null;
  const chamadaId = await registrar(uid, 'lp', g, ok.filter((f) => !f?.minha).length, { estilo, fotosPor, progressoId, custoExtraUsd: custoEmbeddingUsd, tokensExtraIn: tokensEmbedding, prazoFinal });
  await registrarPromptResposta(chamadaId, { user_id: uid, progressoId, estilo, promptTexto, promptSistemaChars: sistemaPrompt.length, promptUsuarioChars: usuarioPrompt.length, respostaTexto, modelo: g.modelo, prazoFinal });
  await progresso('pronto');
  try {
    logLP('lp_geracao', { progresso_id: progressoId, user_id: uid, anon, estilo, efeito, fotos_usuario: fotosUsuario.length, receita_arquivo: receitaInfo.arquivo, receita_achou: receitaInfo.achou, receita_chars: receitaCharsEnviada, prompt_hash: await sha256Hex(promptTexto), prompt_sistema_chars: sistemaPrompt.length, prompt_usuario_chars: usuarioPrompt.length, fotos_por: fotosPor, embedding_ok: embeddingOk, embedding_motivo: embeddingMotivo, embedding_ms: embeddingMs, candidatas_total: candidatasTotal, espacos_sem_candidata: espacosSemCandidata, links_nulos: linksNulos, downloads_falhados: downloadsFalhados, falhas_banco: falhasBanco, modelo: g.modelo, tentativas: g.tentativas.length, ok: true, ms_gerar: g.ms, ms_total: Date.now() - t0LP, etapas_ms: etapasMs, resposta_hash: respostaTexto != null ? await sha256Hex(respostaTexto) : null, resposta_chars: respostaTexto?.length ?? 0, erro: null, degradacao });
  } catch { /* F9: log nunca quebra a geração */ }
  // Mídia parcial do efeito avisa quem gerou, na tela de entrega — a
  // degradação não fica só no log.
  const avisoMidia = avisoMidiaParcial(estilo, {
    xray: { base: dataImagem(xrayUsuario.base), revelacao: dataImagem(xrayUsuario.revelacao) },
    parallax: { fundo: dataImagem(parallaxUsuario.fundo), meio: dataImagem(parallaxUsuario.meio), frente: dataImagem(parallaxUsuario.frente) },
    video: videoUsuario,
    midiaBancoErro,
    fotosBancoPedidas: espacosBanco.length,
    fotosBancoVindas: ok.filter((f) => f && !f.minha).length,
  });
  return { titulo, estilo: configEstilo.nome, formato: estilo, tipo_formato: tipoFormato, html, imagens: ok, whatsapp: link, modelo: g.modelo, ms: g.ms, tentativas: g.tentativas.length, fotosPor, avisoMidia };
}
