-- Permite múltiplos veículos por jornalista
alter table public.spress_jornalistas
  add column if not exists veiculo_ids uuid[] not null default '{}';

-- Preenche veiculo_ids com o veiculo_id existente (retroativo)
update public.spress_jornalistas
  set veiculo_ids = array[veiculo_id]
  where veiculo_id is not null and veiculo_ids = '{}';
