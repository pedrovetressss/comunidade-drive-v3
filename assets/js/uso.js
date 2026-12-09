// Coleta de uso (pedido do Pedro: "entender o uso e comportamento do usuário no app"), no próprio Supabase, sem serviço de fora.
// Tabela eventos_v3 (final-sinais.sql): cada pessoa grava e lê só os próprios eventos; a data é a do servidor.
// Os eventos vão em lote, sem travar a tela. Se o envio falhar, somem em silêncio.
import { sb } from './supabase.js?v=202612090619';

const fila = [];
let timer = null;

export function evento(tipo, ref = null) {
  fila.push({ tipo, ref: ref == null ? null : String(ref).slice(0, 200) });
  if (fila.length >= 20) enviar();
  else if (!timer) timer = setTimeout(enviar, 4000);
}

export async function enviar() {
  clearTimeout(timer); timer = null;
  if (!fila.length) return;
  const lote = fila.splice(0);
  try { await sb.from('eventos_v3').insert(lote); } catch { /* em silêncio */ }
}

addEventListener('visibilitychange', () => { if (document.visibilityState === 'hidden') enviar(); });
addEventListener('pagehide', () => { enviar(); });
