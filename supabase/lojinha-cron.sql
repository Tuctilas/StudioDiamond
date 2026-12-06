-- ============================================================
--  LOJINHA — rotina agendada: a cada 5 min encerra leilões, vence
--  reservas/prazos de pagamento e libera o dinheiro 7 dias após o envio.
--  Liga a extensão pg_cron. Rode no SQL Editor depois de lojinha.sql.
--  Idempotente (desagenda antes de agendar de novo).
-- ============================================================
create extension if not exists pg_cron;

select cron.unschedule(jobid) from cron.job where jobname = 'processar-lojinha';
select cron.schedule('processar-lojinha', '*/5 * * * *', $$select public.processar_lojinha()$$);
