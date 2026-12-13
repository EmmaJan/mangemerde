-- Retirer un resto de « À tester » (par exemple fermé définitivement).
-- Possible seulement s'il n'a jamais été testé : une sortie et ses notes ne disparaissent pas.
create policy "membres retirent un resto jamais testé" on public.restaurants for delete using (
  est_membre() and not exists (select 1 from public.visits v where v.restaurant_id = restaurants.id)
);
