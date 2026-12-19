-- Cinq couleurs d'avatar en plus. Même liste que AvatarValeur['couleur'] (src/ds/mangemerde.d.ts).
-- Chaque couleur reste unique par personne (contrainte unique inchangée).
alter table public.profiles drop constraint if exists profiles_couleur_check;
alter table public.profiles add constraint profiles_couleur_check check (couleur in (
  'rose', 'orange', 'sauge', 'sable', 'foret', 'ciel', 'lavande', 'moutarde', 'corail', 'menthe'));
alter table public.invitations drop constraint if exists invitations_couleur_check;
alter table public.invitations add constraint invitations_couleur_check check (couleur in (
  'rose', 'orange', 'sauge', 'sable', 'foret', 'ciel', 'lavande', 'moutarde', 'corail', 'menthe'));
