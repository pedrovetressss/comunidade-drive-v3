-- Comunidade DRIVE v3 · Ajustes 3 · Parte 3C: gerador de animação em motion (ação 'motion' da Edge Function drive-on).
-- Aditivo: o registro de chamadas passa a aceitar o tipo 'motion'. No Free, há 1 geração diária por tipo, além dos bônus; no Pro, 10 no total.
alter table public.ia_chamadas_v3 drop constraint if exists ia_chamadas_v3_tipo_check;
alter table public.ia_chamadas_v3 add constraint ia_chamadas_v3_tipo_check check (tipo in ('chat', 'lp', 'posts', 'motion'));
