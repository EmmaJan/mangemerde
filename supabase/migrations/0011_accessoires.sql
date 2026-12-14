-- Six nouveaux accessoires d'avatar (design system du 14 décembre 2026).
-- Même liste que AvatarValeur['accessoire'] dans src/ds/mangemerde.d.ts.
alter table public.profiles drop constraint if exists profiles_avatar_check;
alter table public.profiles add constraint profiles_avatar_check check (avatar in (
  'classique', 'beret', 'lunettes', 'toque', 'noeud', 'moustache',
  'casquette', 'fleur', 'radis', 'solaires', 'bandeau', 'casque'));
alter table public.invitations drop constraint if exists invitations_avatar_check;
alter table public.invitations add constraint invitations_avatar_check check (avatar in (
  'classique', 'beret', 'lunettes', 'toque', 'noeud', 'moustache',
  'casquette', 'fleur', 'radis', 'solaires', 'bandeau', 'casque'));
