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
