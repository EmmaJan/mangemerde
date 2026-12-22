-- MangeMerde : les migrations d'un coup, à coller une seule fois dans l'éditeur SQL de Supabase.
-- Généré par `npm run sql` à partir de supabase/migrations/ (ne pas modifier à la main).

-- ═══ 0001_init.sql ═══
-- MangeMerde : schéma, règles d'accès et fonctions.
-- À coller dans l'éditeur SQL de Supabase (ou `supabase db push`).
-- Les règles produit sont appliquées ici, côté serveur : une note des autres
-- n'est jamais envoyée au téléphone avant la révélation.

create extension if not exists pgcrypto;

-- ─── Tables ──────────────────────────────────────────────────────────────────

create table public.profiles (
  id uuid primary key references auth.users (id) on delete cascade,
  prenom text not null,
  avatar text not null default 'classique'
    check (avatar in ('classique', 'beret', 'lunettes', 'toque', 'noeud', 'moustache')),
  couleur text not null unique
    check (couleur in ('rose', 'orange', 'sauge', 'sable', 'foret')),
  app_velo text check (app_velo in ('google', 'apple')),
  cree_le timestamptz not null default now()
);

create table public.restaurants (
  id uuid primary key default gen_random_uuid(),
  group_id smallint not null default 1,
  google_place_id text unique,
  nom text not null,
  ville text,
  quartier text,
  cuisine text,
  regime text not null check (regime in ('Végé', 'Vegan')),
  parking_velo text check (parking_velo in ('oui', 'moyen', 'non')),
  pourquoi text,
  ajoute_par uuid not null default auth.uid() references public.profiles (id),
  cree_le timestamptz not null default now()
);

create table public.visits (
  id uuid primary key default gen_random_uuid(),
  -- Une sortie par resto au MVP.
  restaurant_id uuid not null unique references public.restaurants (id) on delete cascade,
  date date not null,
  cree_par uuid not null default auth.uid() references public.profiles (id),
  depuis_liste boolean not null default false,
  -- Vide, sauf après « Révéler quand même ».
  revelee_le timestamptz,
  cree_le timestamptz not null default now()
);

create table public.ratings (
  restaurant_id uuid not null references public.restaurants (id) on delete cascade,
  user_id uuid not null default auth.uid() references public.profiles (id),
  plats smallint check (plats between 1 and 10),
  originalite smallint check (originalite between 1 and 10),
  ambiance smallint check (ambiance between 1 and 10),
  service smallint check (service between 1 and 10),
  localisation smallint check (localisation between 1 and 10),
  prix smallint check (prix between 1 and 10),
  commentaire text,
  -- Vide tant que c'est un brouillon. Une note validée est définitive.
  validee_le timestamptz,
  maj_le timestamptz not null default now(),
  primary key (restaurant_id, user_id),
  constraint complete_si_validee check (
    validee_le is null
    or (plats is not null and originalite is not null and ambiance is not null and service is not null and prix is not null)
  )
);

create table public.photos (
  id uuid primary key default gen_random_uuid(),
  visit_id uuid not null references public.visits (id) on delete cascade,
  user_id uuid not null default auth.uid() references public.profiles (id),
  chemin text not null unique,
  cree_le timestamptz not null default now()
);

-- ─── Fonctions d'aide (security definer : elles lisent sans passer par les règles) ──

create or replace function public.est_membre()
returns boolean language sql stable security definer set search_path = public as $$
  select exists (select 1 from profiles where id = auth.uid());
$$;

create or replace function public.nb_membres()
returns integer language sql stable security definer set search_path = public as $$
  select count(*)::int from profiles;
$$;

-- Les notes de ce resto sont-elles révélées pour moi ?
-- Oui si ma note est validée et que toutes ont validé, ou après « Révéler quand même ».
create or replace function public.revelee_pour_moi(resto uuid)
returns boolean language sql stable security definer set search_path = public as $$
  select exists (
    select 1 from ratings where restaurant_id = resto and user_id = auth.uid() and validee_le is not null
  ) and (
    (select count(*) from ratings where restaurant_id = resto and validee_le is not null) >= nb_membres()
    or exists (select 1 from visits where restaurant_id = resto and revelee_le is not null)
  );
$$;

-- Où en est chacune, sans les valeurs : de quoi afficher « 3 critères », « Note cachée ».
create or replace function public.statuts_notes(resto uuid)
returns table (user_id uuid, nb_criteres int, validee boolean)
language sql stable security definer set search_path = public as $$
  select r.user_id,
         (num_nonnulls(r.plats, r.originalite, r.ambiance, r.service, r.localisation, r.prix))::int,
         r.validee_le is not null
  from ratings r
  where r.restaurant_id = resto and est_membre();
$$;

-- « Révéler quand même » : possible pour une qui a validé, dès que 2 sur 3 ont validé.
create or replace function public.reveler_quand_meme(sortie uuid)
returns void language plpgsql security definer set search_path = public as $$
declare
  resto uuid;
  validees int;
begin
  select restaurant_id into resto from visits where id = sortie and revelee_le is null;
  if resto is null then raise exception 'Sortie introuvable ou déjà révélée'; end if;
  if not exists (select 1 from ratings where restaurant_id = resto and user_id = auth.uid() and validee_le is not null) then
    raise exception 'Valide ta note d''abord';
  end if;
  select count(*) into validees from ratings where restaurant_id = resto and validee_le is not null;
  if validees < nb_membres() - 1 then raise exception 'Il faut 2 notes sur 3'; end if;
  if validees >= nb_membres() then return; end if;
  update visits set revelee_le = now() where id = sortie;
end;
$$;

-- Une note validée ne change plus. Seule exception : ajouter un commentaire s'il n'y en avait pas.
create or replace function public.proteger_note_validee()
returns trigger language plpgsql as $$
begin
  new.maj_le := now();
  if old.validee_le is null then return new; end if;
  if old.commentaire is null and new.commentaire is not null
     and (new.plats, new.originalite, new.ambiance, new.service, new.localisation, new.prix, new.validee_le)
         is not distinct from (old.plats, old.originalite, old.ambiance, old.service, old.localisation, old.prix, old.validee_le)
  then return new; end if;
  raise exception 'Une note validée est définitive';
end;
$$;

create trigger proteger_note_validee before update on public.ratings
  for each row execute function public.proteger_note_validee();

-- ─── Règles d'accès (RLS) : tout reste privé au groupe ────────────────────────

alter table public.profiles enable row level security;
alter table public.restaurants enable row level security;
alter table public.visits enable row level security;
alter table public.ratings enable row level security;
alter table public.photos enable row level security;

create policy "membres lisent les profils" on public.profiles for select using (est_membre());
create policy "chacune modifie son profil" on public.profiles for update using (id = auth.uid());

create policy "membres lisent les restos" on public.restaurants for select using (est_membre());
create policy "membres ajoutent des restos" on public.restaurants for insert with check (est_membre() and ajoute_par = auth.uid());
create policy "membres complètent les restos" on public.restaurants for update using (est_membre());

create policy "membres lisent les sorties" on public.visits for select using (est_membre());
create policy "membres créent une sortie" on public.visits for insert with check (est_membre() and cree_par = auth.uid() and revelee_le is null);
-- Pas de policy update : revelee_le ne change que par reveler_quand_meme().

create policy "ma note, et les autres une fois révélées" on public.ratings for select using (
  user_id = auth.uid() or (validee_le is not null and revelee_pour_moi(restaurant_id))
);
create policy "j'écris ma note" on public.ratings for insert with check (user_id = auth.uid() and est_membre());
create policy "je modifie ma note" on public.ratings for update using (user_id = auth.uid()) with check (user_id = auth.uid());

create policy "membres lisent les photos" on public.photos for select using (est_membre());
create policy "membres ajoutent leurs photos" on public.photos for insert with check (user_id = auth.uid() and est_membre());
create policy "chacune retire ses photos" on public.photos for delete using (user_id = auth.uid());

grant execute on function public.statuts_notes(uuid), public.reveler_quand_meme(uuid), public.revelee_pour_moi(uuid) to authenticated;

-- ─── Photos : un dossier privé, lisible par le groupe seulement ──────────────

insert into storage.buckets (id, name, public) values ('photos', 'photos', false)
  on conflict (id) do nothing;

create policy "membres lisent les fichiers photo" on storage.objects for select
  using (bucket_id = 'photos' and public.est_membre());
create policy "membres envoient des photos" on storage.objects for insert
  with check (bucket_id = 'photos' and public.est_membre());

-- ─── Temps réel ──────────────────────────────────────────────────────────────
-- La révélation et les photos passent par les changements de tables ; l'avancée
-- des brouillons passe par un message « maj » sur le canal de la sortie.

alter publication supabase_realtime add table public.visits, public.photos, public.ratings;

-- Une requête légère pour la tâche qui garde le projet éveillé.
create or replace function public.ping() returns text language sql as $$ select 'ok' $$;
grant execute on function public.ping() to anon;

-- ═══ 0002_retirer_resto.sql ═══
-- Retirer un resto de « À tester » (par exemple fermé définitivement).
-- Possible seulement s'il n'a jamais été testé : une sortie et ses notes ne disparaissent pas.
create policy "membres retirent un resto jamais testé" on public.restaurants for delete using (
  est_membre() and not exists (select 1 from public.visits v where v.restaurant_id = restaurants.id)
);

-- ═══ 0003_accueil_souvenirs.sql ═══
-- Accueil : chacune voit une fois l'écran « Salut » et les 3 écrans courts.
alter table public.profiles add column if not exists accueillie boolean not null default false;

-- Une sortie a lieu aujourd'hui, ou c'est un souvenir : jamais dans le futur (heure de Paris).
create or replace function public.sortie_pas_dans_le_futur()
returns trigger language plpgsql as $$
begin
  if new.date > (now() at time zone 'Europe/Paris')::date then
    raise exception 'Une sortie ne peut pas être dans le futur';
  end if;
  return new;
end;
$$;

create trigger sortie_pas_dans_le_futur before insert or update of date on public.visits
  for each row execute function public.sortie_pas_dans_le_futur();

-- ═══ 0004_securite.sql ═══
-- Corrections signalées par l'outil de sécurité de Supabase.

-- Les fonctions qui lisent sans passer par les règles d'accès ne servent qu'aux amies connectées :
-- personne d'autre (rôle anon, ou tout le monde par défaut) ne peut les appeler.
revoke execute on function public.est_membre(), public.nb_membres(), public.revelee_pour_moi(uuid),
  public.statuts_notes(uuid), public.reveler_quand_meme(uuid) from public, anon;
grant execute on function public.est_membre(), public.nb_membres(), public.revelee_pour_moi(uuid),
  public.statuts_notes(uuid), public.reveler_quand_meme(uuid) to authenticated;

-- Chemin de recherche fixe, pour qu'aucune fonction ne puisse être détournée par un objet homonyme.
alter function public.ping() set search_path = public;
alter function public.proteger_note_validee() set search_path = public;
alter function public.sortie_pas_dans_le_futur() set search_path = public;

-- ═══ 0005_invitations.sql ═══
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

-- ═══ 0006_codes_invitation.sql ═══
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

-- ═══ 0007_profil_colonnes.sql ═══
-- Chacune modifie son avatar, sa couleur, son app pour le vélo et l'accueil vu. Rien d'autre :
-- ni son prénom (les invitations s'y rattachent), ni le statut d'admin (qui crée les codes des autres).
revoke update on public.profiles from authenticated, anon;
grant update (avatar, couleur, app_velo, accueillie) on public.profiles to authenticated;

-- ═══ 0008_durcissement.sql ═══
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

-- ═══ 0009_gestion.sql ═══
-- Gestion : corriger un resto, corriger ou supprimer une sortie, supprimer ses photos.
-- Mêmes règles que src/domain/regles.ts (peutCorrigerSortie, peutChangerPourquoi).

-- 1. Corriger un resto : cuisine et régime par n'importe quelle membre ; « pourquoi » par celle qui l'a proposé.
grant update (cuisine, regime, pourquoi) on public.restaurants to authenticated;
drop policy if exists "membres corrigent un resto" on public.restaurants;
create policy "membres corrigent un resto" on public.restaurants for update to authenticated
  using (public.est_membre()) with check (public.est_membre());

create or replace function public.proteger_resto()
returns trigger language plpgsql set search_path = public as $$
begin
  if new.pourquoi is distinct from old.pourquoi and old.ajoute_par is distinct from auth.uid() then
    raise exception 'Seule celle qui a proposé le resto change son « pourquoi »';
  end if;
  return new;
end;
$$;
drop trigger if exists proteger_resto on public.restaurants;
create trigger proteger_resto before update on public.restaurants
  for each row execute function public.proteger_resto();

-- 2. Une sortie se corrige (date) ou se supprime tant que personne n'a validé sa note.
create or replace function public.sortie_sans_note_validee(p_restaurant uuid)
returns boolean language sql stable security definer set search_path = public as $$
  select not exists (select 1 from ratings where restaurant_id = p_restaurant and validee_le is not null)
$$;
revoke execute on function public.sortie_sans_note_validee(uuid) from public, anon;
grant execute on function public.sortie_sans_note_validee(uuid) to authenticated;

grant update (date) on public.visits to authenticated;
drop policy if exists "membres corrigent la date d'une sortie" on public.visits;
create policy "membres corrigent la date d'une sortie" on public.visits for update to authenticated
  using (public.est_membre() and public.sortie_sans_note_validee(restaurant_id))
  with check (public.est_membre() and public.sortie_sans_note_validee(restaurant_id));

-- Supprimer : la sortie, ses photos (lignes) et les brouillons de notes. Renvoie les chemins des fichiers
-- à effacer du stockage, que l'app retire ensuite (voir la règle de stockage plus bas).
create or replace function public.supprimer_sortie(p_sortie uuid)
returns setof text language plpgsql security definer set search_path = public as $$
declare
  v_resto uuid;
begin
  if not public.est_membre() then raise exception 'Réservé au groupe'; end if;
  select restaurant_id into v_resto from visits where id = p_sortie;
  if v_resto is null then raise exception 'Sortie introuvable'; end if;
  if not public.sortie_sans_note_validee(v_resto) then
    raise exception 'Une note est déjà validée : la sortie ne se supprime plus';
  end if;
  return query delete from photos where visit_id = p_sortie returning chemin;
  delete from ratings where restaurant_id = v_resto;
  delete from visits where id = p_sortie;
end;
$$;
revoke execute on function public.supprimer_sortie(uuid) from public, anon;
grant execute on function public.supprimer_sortie(uuid) to authenticated;

-- 3. Fichiers photo : une membre efface un fichier qui n'est plus rattaché à aucune photo
--    (sa photo supprimée, ou la sortie supprimée). Un fichier encore affiché ne s'efface pas.
drop policy if exists "membres effacent les fichiers orphelins" on storage.objects;
create policy "membres effacent les fichiers orphelins" on storage.objects for delete to authenticated using (
  bucket_id = 'photos' and public.est_membre()
  and not exists (select 1 from public.photos p where p.chemin = storage.objects.name)
);

-- ═══ 0010_profil_fun.sql ═══
-- Profil : un surnom, un plat totem et ses « sans moi » (ce qu'on ne supporte pas).
-- Mêmes limites que src/domain/regles.ts (LIMITES_PROFIL, nettoyerSansMoi).
alter table public.profiles
  add column if not exists surnom text check (char_length(surnom) <= 40),
  add column if not exists plat_totem text check (char_length(plat_totem) <= 60),
  add column if not exists sans_moi text[] not null default '{}';

create or replace function public.sans_moi_valide(v text[]) returns boolean
language sql immutable set search_path = public as $$
  select coalesce(array_length(v, 1), 0) <= 8
     and not exists (select 1 from unnest(v) x where char_length(x) not between 1 and 30)
$$;
alter table public.profiles drop constraint if exists profiles_sans_moi_valide;
alter table public.profiles add constraint profiles_sans_moi_valide check (public.sans_moi_valide(sans_moi));

-- Chacune modifie les siens (règle « je modifie mon profil » déjà en place).
grant update (surnom, plat_totem, sans_moi) on public.profiles to authenticated;

-- ═══ 0011_accessoires.sql ═══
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

-- ═══ 0012_avatars_logo.sql ═══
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

-- ═══ 0013_humeur_ravie.sql ═══
-- Nouvelle humeur d'avatar « ravie » (yeux fermés de bonheur). Même liste que AvatarValeur['humeur'].
alter table public.profiles drop constraint if exists profiles_humeur_check;
alter table public.profiles add constraint profiles_humeur_check check (humeur in (
  'neutre', 'ravie', 'reflexion', 'blase', 'stupide', 'choque', 'inquiet', 'triste', 'colere', 'mort'));

-- ═══ 0014_couleurs.sql ═══
-- Cinq couleurs d'avatar en plus. Même liste que AvatarValeur['couleur'] (src/ds/mangemerde.d.ts).
-- Chaque couleur reste unique par personne (contrainte unique inchangée).
alter table public.profiles drop constraint if exists profiles_couleur_check;
alter table public.profiles add constraint profiles_couleur_check check (couleur in (
  'rose', 'orange', 'sauge', 'sable', 'foret', 'ciel', 'lavande', 'moutarde', 'corail', 'menthe'));
alter table public.invitations drop constraint if exists invitations_couleur_check;
alter table public.invitations add constraint invitations_couleur_check check (couleur in (
  'rose', 'orange', 'sauge', 'sable', 'foret', 'ciel', 'lavande', 'moutarde', 'corail', 'menthe'));

-- ═══ 0015_modifier_avant_revelation.sql ═══
-- Une note validée se modifie tant que la sortie n'est pas révélée (règle « peutModifierMaNote » de regles.ts).
-- Elle reste validée : validee_le ne revient pas à null et garde l'heure de la première validation.
-- Une fois révélée (les 3 ont validé, ou « Révéler quand même »), elle est définitive comme avant.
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
  if (select count(*) from ratings where restaurant_id = old.restaurant_id and validee_le is not null) < nb_membres()
     and not exists (select 1 from visits where restaurant_id = old.restaurant_id and revelee_le is not null)
  then
    if new.validee_le is null then raise exception 'Une note validée ne se dévalide pas'; end if;
    new.validee_le := old.validee_le;
    return new;
  end if;
  raise exception 'Une note révélée est définitive';
end;
$$;

-- ═══ 0016_revelation_manuelle.sql ═══
-- La révélation n'est plus automatique quand les 3 ont validé : une qui a validé appuie sur le bouton
-- (dès 2 sur 3). Même règle que etatRevelation dans regles.ts. Jusque-là, chacune modifie sa note validée.

-- Les sorties déjà complètes avant ce changement restent révélées.
update public.visits v set revelee_le = now()
where revelee_le is null
  and (select count(*) from public.ratings r where r.restaurant_id = v.restaurant_id and r.validee_le is not null) >= public.nb_membres();

-- Révélé pour moi : ma note est validée et quelqu'une a appuyé sur le bouton.
create or replace function public.revelee_pour_moi(resto uuid)
returns boolean language sql stable security definer set search_path = public as $$
  select exists (
    select 1 from ratings where restaurant_id = resto and user_id = auth.uid() and validee_le is not null
  ) and exists (select 1 from visits where restaurant_id = resto and revelee_le is not null);
$$;

-- Le bouton marche aussi quand les 3 ont validé.
create or replace function public.reveler_quand_meme(sortie uuid)
returns void language plpgsql security definer set search_path = public as $$
declare
  resto uuid;
  validees int;
begin
  select restaurant_id into resto from visits where id = sortie and revelee_le is null;
  if resto is null then raise exception 'Sortie introuvable ou déjà révélée'; end if;
  if not exists (select 1 from ratings where restaurant_id = resto and user_id = auth.uid() and validee_le is not null) then
    raise exception 'Valide ta note d''abord';
  end if;
  select count(*) into validees from ratings where restaurant_id = resto and validee_le is not null;
  if validees < nb_membres() - 1 then raise exception 'Il faut 2 notes sur 3'; end if;
  update visits set revelee_le = now() where id = sortie;
end;
$$;

-- Une note validée se modifie tant que personne n'a révélé.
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
  if not exists (select 1 from visits where restaurant_id = old.restaurant_id and revelee_le is not null) then
    if new.validee_le is null then raise exception 'Une note validée ne se dévalide pas'; end if;
    new.validee_le := old.validee_le;
    return new;
  end if;
  raise exception 'Une note révélée est définitive';
end;
$$;
