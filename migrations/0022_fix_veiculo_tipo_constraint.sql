-- 0022_fix_veiculo_tipo_constraint.sql
-- Remove o CHECK constraint legado em spress_veiculos_imprensa.tipo
-- que restringia os valores a ('jornal','revista','tv','radio','portal','blog','podcast','outro').
-- O campo agora é texto livre via ComboInput, permitindo valores como 'TV', 'Portal de Notícias', etc.

alter table public.spress_veiculos_imprensa
  drop constraint if exists spress_veiculos_imprensa_tipo_check;

-- Remove também o constraint legado de abrangencia, que não é mais usado na interface.
alter table public.spress_veiculos_imprensa
  drop constraint if exists spress_veiculos_imprensa_abrangencia_check;
