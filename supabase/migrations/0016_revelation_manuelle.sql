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
