-- Profils préparés à l'avance : on note l'e-mail, le prénom et l'avatar proposé de chacune.
-- Dès que son compte est créé (Authentication > Users > Add user), son profil apparaît tout seul.
create table if not exists public.invitations (
  email text primary key,
  prenom text not null,
  avatar text not null check (avatar in ('classique', 'beret', 'lunettes', 'toque', 'noeud', 'moustache')),
  couleur text not null unique check (couleur in ('rose', 'orange', 'sauge', 'sable', 'foret'))
);
-- Aucune règle d'accès : la table n'est lisible par personne depuis l'app.
alter table public.invitations enable row level security;

create or replace function public.creer_profil_invite()
returns trigger language plpgsql security definer set search_path = public as $$
begin
  insert into profiles (id, prenom, avatar, couleur)
  select new.id, i.prenom, i.avatar, i.couleur from invitations i where lower(i.email) = lower(new.email)
  on conflict (id) do nothing;
  return new;
end;
$$;
revoke execute on function public.creer_profil_invite() from public, anon, authenticated;

drop trigger if exists creer_profil_invite on auth.users;
create trigger creer_profil_invite after insert on auth.users
  for each row execute function public.creer_profil_invite();
