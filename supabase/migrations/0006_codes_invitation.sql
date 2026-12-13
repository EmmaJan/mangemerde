-- Connexion par code d'invitation, sans e-mail.
-- Chacune reçoit un code personnel (8 caractères, par exemple BRT7-K4QX). On ne garde que son empreinte.
-- La fonction connexion-invitation (supabase/functions) l'échange contre une session.

create extension if not exists pgcrypto with schema extensions;

alter table public.invitations
  add column if not exists code_hash text unique,
  add column if not exists code_cree_le timestamptz,
  add column if not exists code_utilise_le timestamptz;

-- Emma peut créer les codes des autres depuis l'app (onglet Moi).
alter table public.profiles add column if not exists admin boolean not null default false;

-- Sans 0, O, 1, I, L : rien qui se confonde à l'œil.
create or replace function public.nouveau_code_invitation(p_prenom text)
returns text language plpgsql security definer set search_path = public, extensions as $$
declare
  alphabet constant text := 'ABCDEFGHJKMNPQRSTUVWXYZ23456789';
  octets bytea := gen_random_bytes(8);
  brut text := '';
  i int;
begin
  -- Depuis l'éditeur SQL (aucune session), ou une amie marquée admin.
  if auth.uid() is not null and not exists (select 1 from profiles where id = auth.uid() and admin) then
    raise exception 'Réservé à l''admin du groupe';
  end if;
  if not exists (select 1 from invitations where prenom = p_prenom) then
    raise exception 'Personne ne s''appelle % dans les invitations', p_prenom;
  end if;
  for i in 0..7 loop
    brut := brut || substr(alphabet, 1 + (get_byte(octets, i) % length(alphabet)), 1);
  end loop;
  update invitations
    set code_hash = encode(digest(brut, 'sha256'), 'hex'), code_cree_le = now(), code_utilise_le = null
    where prenom = p_prenom;
  return substr(brut, 1, 4) || '-' || substr(brut, 5, 4);
end;
$$;
revoke execute on function public.nouveau_code_invitation(text) from public, anon;
grant execute on function public.nouveau_code_invitation(text) to authenticated;

-- Pour l'écran d'Emma : qui a un code, et s'il a servi. Jamais le code lui-même.
create or replace function public.etat_invitations()
returns table (prenom text, a_un_code boolean, code_cree_le timestamptz, code_utilise_le timestamptz, compte_cree boolean)
language sql stable security definer set search_path = public as $$
  select i.prenom, i.code_hash is not null, i.code_cree_le, i.code_utilise_le,
         exists (select 1 from auth.users u where lower(u.email) = lower(i.email))
  from invitations i
  where exists (select 1 from profiles where id = auth.uid() and admin)
  order by i.prenom;
$$;
revoke execute on function public.etat_invitations() from public, anon;
grant execute on function public.etat_invitations() to authenticated;
