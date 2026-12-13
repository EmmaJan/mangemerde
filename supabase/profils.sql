-- À lancer une fois, après avoir créé les 3 comptes dans Supabase
-- (Authentication > Users > Add user, sans e-mail d'invitation).
-- Remplace les 3 adresses, puis exécute dans l'éditeur SQL.
insert into public.profiles (id, prenom, avatar, couleur)
select id, v.prenom, v.avatar, v.couleur
from auth.users u
join (values
  ('ADRESSE_EMMA', 'Emma', 'lunettes', 'rose'),
  ('ADRESSE_MELANIE', 'Mélanie', 'toque', 'sauge'),
  ('ADRESSE_DD', 'DD', 'beret', 'orange')
) as v (email, prenom, avatar, couleur) on u.email = v.email
on conflict (id) do nothing;
