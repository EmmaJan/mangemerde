-- Prépare le profil de chacune. À lancer avant ou après la création des comptes :
-- le profil apparaît dès que le compte existe (voir migrations/0005_invitations.sql).
-- Remplace les adresses, puis exécute dans l'éditeur SQL.
insert into public.invitations (email, prenom, avatar, couleur) values
  ('emma@x.fr', 'Emma', 'couronne', 'rose'),
  ('mel@x.fr', 'Mélanie', 'toque', 'sauge'),
  ('dd@x.fr', 'DD', 'viking', 'orange')
on conflict (email) do nothing;

-- Comptes déjà créés avant cette étape.
insert into public.profiles (id, prenom, avatar, couleur)
select u.id, i.prenom, i.avatar, i.couleur
from auth.users u join public.invitations i on lower(i.email) = lower(u.email)
on conflict (id) do nothing;
