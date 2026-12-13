-- Durcissement après l'audit de sécurité du 13 décembre 2026.

-- 1. Droits au plus juste. Les règles d'accès (RLS) filtrent les lignes ; les droits ci-dessous
--    limitent en plus les opérations possibles. Personne sans compte (anon) n'a accès aux tables.
revoke all on public.profiles, public.restaurants, public.visits, public.ratings, public.photos, public.invitations from anon;
revoke all on public.profiles, public.restaurants, public.visits, public.ratings, public.photos, public.invitations from authenticated;
grant select on public.profiles, public.restaurants, public.visits, public.ratings, public.photos to authenticated;
grant update (avatar, couleur, app_velo, accueillie) on public.profiles to authenticated;
grant insert (google_place_id, nom, ville, quartier, cuisine, regime, pourquoi, ajoute_par) on public.restaurants to authenticated;
grant delete on public.restaurants to authenticated;
grant insert (restaurant_id, date, cree_par, depuis_liste) on public.visits to authenticated;
grant insert (restaurant_id, user_id, plats, originalite, ambiance, service, localisation, prix, commentaire, validee_le) on public.ratings to authenticated;
-- restaurant_id et user_id figurent ici seulement parce que l'enregistrement du brouillon (upsert) les renvoie ;
-- le déclencheur proteger_note_validee refuse tout changement réel de ces deux colonnes.
grant update (restaurant_id, user_id, plats, originalite, ambiance, service, localisation, prix, commentaire, validee_le) on public.ratings to authenticated;
grant insert (visit_id, user_id, chemin) on public.photos to authenticated;
grant delete on public.photos to authenticated;
-- invitations : aucun droit, ni pour anon ni pour authenticated (seules les fonctions y touchent).

-- 2. Les restos ne se modifient pas depuis l'app : on retire la règle qui le permettait.
drop policy if exists "membres complètent les restos" on public.restaurants;

-- 3. Une note validée ne change plus, ni de resto ni d'autrice ; l'heure de validation est celle du serveur.
create or replace function public.proteger_note_validee()
returns trigger language plpgsql set search_path = public as $$
begin
  new.maj_le := now();
  if new.restaurant_id is distinct from old.restaurant_id or new.user_id is distinct from old.user_id then
    raise exception 'Une note ne change pas de resto ni d''autrice';
  end if;
  if old.validee_le is null then
    if new.validee_le is not null then new.validee_le := now(); end if;
    return new;
  end if;
  if old.commentaire is null and new.commentaire is not null
     and (new.plats, new.originalite, new.ambiance, new.service, new.localisation, new.prix, new.validee_le)
         is not distinct from (old.plats, old.originalite, old.ambiance, old.service, old.localisation, old.prix, old.validee_le)
  then return new; end if;
  raise exception 'Une note validée est définitive';
end;
$$;

create or replace function public.horodater_note()
returns trigger language plpgsql set search_path = public as $$
begin
  if new.validee_le is not null then new.validee_le := now(); end if;
  return new;
end;
$$;
drop trigger if exists horodater_note on public.ratings;
create trigger horodater_note before insert on public.ratings for each row execute function public.horodater_note();

-- 4. Des textes de taille raisonnable : rien d'énorme ne peut être enregistré.
alter table public.restaurants
  add constraint nom_court check (char_length(nom) between 1 and 120),
  add constraint ville_courte check (char_length(ville) <= 80),
  add constraint quartier_court check (char_length(quartier) <= 80),
  add constraint cuisine_courte check (char_length(cuisine) <= 60),
  add constraint pourquoi_court check (char_length(pourquoi) <= 500),
  add constraint place_id_court check (char_length(google_place_id) <= 300);
alter table public.ratings add constraint commentaire_court check (char_length(commentaire) <= 1000);
alter table public.photos add constraint chemin_de_la_sortie check (chemin like visit_id::text || '/%' and char_length(chemin) <= 200);

-- 5. Photos : uniquement des JPEG (l'app les recompresse), 5 Mo au plus, rangées dans le dossier d'une sortie existante.
update storage.buckets set file_size_limit = 5242880, allowed_mime_types = array['image/jpeg'] where id = 'photos';
drop policy if exists "membres envoient des photos" on storage.objects;
create policy "membres envoient des photos" on storage.objects for insert to authenticated with check (
  bucket_id = 'photos' and public.est_membre()
  and exists (select 1 from public.visits v where v.id::text = (storage.foldername(name))[1])
);
drop policy if exists "membres lisent les fichiers photo" on storage.objects;
create policy "membres lisent les fichiers photo" on storage.objects for select to authenticated
  using (bucket_id = 'photos' and public.est_membre());

-- 6. Temps réel : les canaux des sorties sont privés, réservés aux membres.
create policy "membres écoutent les sorties" on realtime.messages for select to authenticated
  using (public.est_membre() and realtime.topic() like 'sortie:%');
create policy "membres préviennent les sorties" on realtime.messages for insert to authenticated
  with check (public.est_membre() and realtime.topic() like 'sortie:%');

-- 7. Codes d'invitation : tirage sans biais (rejet des octets au-delà d'un multiple de 31),
--    et journal des tentatives pour freiner les essais au hasard.
create or replace function public.nouveau_code_invitation(p_prenom text)
returns text language plpgsql security definer set search_path = public, extensions as $$
declare
  alphabet constant text := 'ABCDEFGHJKMNPQRSTUVWXYZ23456789';
  brut text := '';
  octet int;
begin
  if auth.uid() is not null and not exists (select 1 from profiles where id = auth.uid() and admin) then
    raise exception 'Réservé à l''admin du groupe';
  end if;
  if not exists (select 1 from invitations where prenom = p_prenom) then
    raise exception 'Personne ne s''appelle % dans les invitations', p_prenom;
  end if;
  while length(brut) < 8 loop
    octet := get_byte(gen_random_bytes(1), 0);
    if octet < 248 then brut := brut || substr(alphabet, 1 + octet % 31, 1); end if;
  end loop;
  update invitations
    set code_hash = encode(digest(brut, 'sha256'), 'hex'), code_cree_le = now(), code_utilise_le = null
    where prenom = p_prenom;
  return substr(brut, 1, 4) || '-' || substr(brut, 5, 4);
end;
$$;
revoke execute on function public.nouveau_code_invitation(text) from public, anon;
grant execute on function public.nouveau_code_invitation(text) to authenticated;

create table if not exists public.tentatives_code (
  id bigint generated always as identity primary key,
  ip text not null,
  le timestamptz not null default now()
);
create index if not exists tentatives_code_ip_le on public.tentatives_code (ip, le);
alter table public.tentatives_code enable row level security;
revoke all on public.tentatives_code from anon, authenticated;
