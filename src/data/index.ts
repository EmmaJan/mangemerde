import { creerStoreDemo } from './demo';
import { infosGoogle, placesDisponible, rechercherGoogle, suggestionsGoogle } from './places';
import { creerStoreSupabase } from './supabase';
import type { Store } from './types';

// Le projet Supabase de MangeMerde. Ces deux valeurs sont publiques par nature (elles partent
// dans le navigateur) : la sécurité vient des règles d'accès en base. Une variable d'environnement
// peut les remplacer, pour un autre projet.
const SUPABASE_URL = 'https://oqpizmwwqriokfvfasyy.supabase.co';
const SUPABASE_CLE = 'sb_publishable_7Zl2Zj7bdPo3wWeEdfZHCA_ZzGKAaIt';

const url = (import.meta.env.VITE_SUPABASE_URL as string | undefined) || SUPABASE_URL;
const cle = (import.meta.env.VITE_SUPABASE_ANON_KEY as string | undefined) || SUPABASE_CLE;

/**
 * L'app utilise toujours la vraie base. Le mode démo (données dans le navigateur) ne sert
 * qu'à développer et aux tests : il faut le demander avec VITE_DEMO=1, et jamais en production.
 */
export const demoDemandee = import.meta.env.DEV && import.meta.env.VITE_DEMO === '1';

function creer(): Store {
  if (!demoDemandee) return creerStoreSupabase(url, cle);
  const demo = creerStoreDemo();
  return placesDisponible()
    ? { ...demo, rechercher: rechercherGoogle, infos: infosGoogle, suggestions: suggestionsGoogle }
    : demo;
}

export const store: Store = creer();
export type * from './types';
