// Item 55 da revisão de 2026-12-14: endereço vindo de dado (JSON, banco,
// salvo) só entra na tela depois de validado. Antes, o valor cru ia para o
// href: um dado adulterado com javascript: ou data: executava no clique, e
// um //outro-site levava para fora sem aviso. Vale: rota interna (#/...),
// âncora (#nome) e https de verdade. Com { interno: true }, só rota do app
// (salvo guardado no banco nunca abre site de fora).
export function enderecoSeguro(valor, { interno = false } = {}) {
  const v = String(valor ?? '').trim();
  if (!v || /[\s\u0000-\u001f\u007f]/.test(v)) return '#';
  if (v.startsWith('#/') || /^#[a-zA-Z][\w-]*$/.test(v)) return v;
  if (interno) return '#';
  try {
    const u = new URL(v);
    if (u.protocol === 'https:' && u.hostname.includes('.')) return v;
  } catch { /* endereço inválido cai no # */ }
  return '#';
}
