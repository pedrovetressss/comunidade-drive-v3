// Coleta de uso (pedido do Pedro: "entender o uso e comportamento do usuário no app"), no próprio Supabase, sem serviço de fora.
// Tabela eventos_v3 (final-sinais.sql): cada pessoa grava e lê só os próprios eventos; a data é a do servidor.
// Os eventos vão em lote, sem travar a tela. Se o envio falhar, o lote volta
// para a fila (com teto) e a falha fica registrada — antes sumia em silêncio
// e a leitura de uso ficava menor que a real sem ninguém saber (item 54).
import { sb } from './supabase.js?v=202612161722';

const fila = [];
let timer = null;
let falhasSeguidas = 0;

export function evento(tipo, ref = null) {
  fila.push({ tipo, ref: ref == null ? null : String(ref).slice(0, 200) });
  if (fila.length >= 20) enviar();
  else if (!timer) timer = setTimeout(enviar, 4000);
}

export async function enviar() {
  clearTimeout(timer); timer = null;
  if (!fila.length) return;
  const lote = fila.splice(0);
  try {
    const { error } = await sb.from('eventos_v3').insert(lote);
    if (error) throw error;
    falhasSeguidas = 0;
  } catch (erro) {
    falhasSeguidas += 1;
    if (falhasSeguidas >= 3) {
      // Erro que não passa (ex.: tabela fora): desiste do lote em vez de
      // tentar para sempre, mas a desistência fica registrada.
      console.warn('Eventos de uso descartados depois de 3 tentativas.', erro);
      falhasSeguidas = 0;
      return;
    }
    console.warn('Não deu para registrar os eventos de uso; ficam para a próxima tentativa.', erro);
    fila.unshift(...lote.slice(-100)); // teto: sem rede por muito tempo, não acumula sem fim
    if (!timer) timer = setTimeout(enviar, 30000);
  }
}

addEventListener('visibilitychange', () => { if (document.visibilityState === 'hidden') enviar(); });
addEventListener('pagehide', () => { enviar(); });
