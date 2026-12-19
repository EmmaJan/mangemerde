-- Nouvelle humeur d'avatar « ravie » (yeux fermés de bonheur). Même liste que AvatarValeur['humeur'].
alter table public.profiles drop constraint if exists profiles_humeur_check;
alter table public.profiles add constraint profiles_humeur_check check (humeur in (
  'neutre', 'ravie', 'reflexion', 'blase', 'stupide', 'choque', 'inquiet', 'triste', 'colere', 'mort'));
