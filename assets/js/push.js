// Aviso das 21h (parte 3.3): liga e desliga a notificação do navegador neste aparelho. O envio é do servidor (aviso-21h).
import { sb } from './supabase.js?v=202612090202';
import { VAPID_PUBLICA } from './config.js?v=202612090202';

export const suportado = () => 'serviceWorker' in navigator && 'PushManager' in window && 'Notification' in window;

const chave = (b64) => {
  const s = atob((b64 + '='.repeat((4 - (b64.length % 4)) % 4)).replace(/-/g, '+').replace(/_/g, '/'));
  return Uint8Array.from(s, (c) => c.charCodeAt(0));
};
const registro = () => navigator.serviceWorker.register('./sw.js');

// Está ligado neste aparelho?
export async function ligado() {
  if (!suportado() || Notification.permission !== 'granted') return false;
  const r = await navigator.serviceWorker.getRegistration('./');
  return Boolean(await r?.pushManager.getSubscription());
}

// Devolve '' se ligou, ou o motivo de não ter ligado
export async function ligar() {
  if (!suportado()) return 'Este navegador não mostra notificações. No iPhone, adicione a comunidade à tela de início primeiro.';
  const perm = await Notification.requestPermission();
  if (perm !== 'granted') return 'O navegador bloqueou as notificações. Libere nas configurações do site e tente de novo.';
  const r = await registro();
  await navigator.serviceWorker.ready;
  const sub = (await r.pushManager.getSubscription()) || await r.pushManager.subscribe({ userVisibleOnly: true, applicationServerKey: chave(VAPID_PUBLICA) });
  const j = sub.toJSON();
  const { error } = await sb.rpc('salvar_push_v3', { p_endpoint: j.endpoint, p_p256dh: j.keys.p256dh, p_auth: j.keys.auth });
  return error ? 'Não deu para ligar agora. Tente de novo em instantes.' : '';
}

export async function desligar() {
  const r = await navigator.serviceWorker.getRegistration('./');
  const sub = await r?.pushManager.getSubscription();
  if (!sub) return;
  await sb.rpc('apagar_push_v3', { p_endpoint: sub.endpoint });
  await sub.unsubscribe();
}
