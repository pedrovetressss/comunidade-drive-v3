// Cliente Supabase único da área de membros.
import { createClient } from 'https://cdn.jsdelivr.net/npm/@supabase/supabase-js@2.120.0/+esm';
import { SUPABASE_URL, SUPABASE_CHAVE_PUBLICAVEL } from './config.js?v=202612090210';

export const sb = createClient(SUPABASE_URL, SUPABASE_CHAVE_PUBLICAVEL, {
  auth: {
    persistSession: true,
    autoRefreshToken: true,
    detectSessionInUrl: true,
    flowType: 'pkce',
    storageKey: 'comunidade-drive-auth',
  },
});
