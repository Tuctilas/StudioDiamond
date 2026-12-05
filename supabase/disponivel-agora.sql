-- ============================================================
--  "Disponível agora": a modelo marca no painel e o card mostra
--  o selo verde até o horário guardado aqui (4 horas por vez).
--  RLS de profiles já cobre: a dona edita o próprio perfil.
--  Rode no SQL Editor. Idempotente.
-- ============================================================

alter table public.profiles
  add column if not exists disponivel_ate timestamptz;
