-- Accessoires redessinés d'après le logo (16 décembre 2026) et humeurs d'avatar.
-- Mêmes listes que AvatarValeur dans src/ds/mangemerde.d.ts.
-- Les accessoires retirés repassent en « classique ».
alter table public.profiles drop constraint if exists profiles_avatar_check;
alter table public.invitations drop constraint if exists invitations_avatar_check;
update public.profiles set avatar = 'classique'
  where avatar not in ('classique', 'toque', 'casquette', 'casque', 'couronne', 'magicien', 'sorcier', 'tricorne', 'viking');
update public.invitations set avatar = 'classique'
  where avatar not in ('classique', 'toque', 'casquette', 'casque', 'couronne', 'magicien', 'sorcier', 'tricorne', 'viking');
alter table public.profiles add constraint profiles_avatar_check check (avatar in (
  'classique', 'toque', 'casquette', 'casque', 'couronne', 'magicien', 'sorcier', 'tricorne', 'viking'));
alter table public.invitations add constraint invitations_avatar_check check (avatar in (
  'classique', 'toque', 'casquette', 'casque', 'couronne', 'magicien', 'sorcier', 'tricorne', 'viking'));

alter table public.profiles add column if not exists humeur text not null default 'neutre'
  constraint profiles_humeur_check check (humeur in (
    'neutre', 'reflexion', 'blase', 'stupide', 'choque', 'inquiet', 'triste', 'colere', 'mort'));
grant update (humeur) on public.profiles to authenticated;
