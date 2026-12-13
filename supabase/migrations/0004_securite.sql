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
