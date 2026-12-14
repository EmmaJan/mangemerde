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
