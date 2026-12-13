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
