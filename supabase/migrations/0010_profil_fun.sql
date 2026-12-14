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
