// Cliente Supabase único da área de membros.
import { createClient } from 'https://cdn.jsdelivr.net/npm/@supabase/supabase-js@2.120.0/+esm';
import { SUPABASE_URL, SUPABASE_CHAVE_PUBLICAVEL } from './config.js?v=202612070902';

export const sb = createClient(SUPABASE_URL, SUPABASE_CHAVE_PUBLICAVEL, {
  auth: {
    persistSession: true,
    autoRefreshToken: true,
    detectSessionInUrl: true,
    flowType: 'pkce',
    storageKey: 'comunidade-drive-auth',
  },
});

// Erro de chave duplicada (o evento já tinha sido gravado): não é falha para o membro.
export const duplicado = (erro) => erro && (erro.code === '23505' || /duplicate key/i.test(erro.message || ''));
