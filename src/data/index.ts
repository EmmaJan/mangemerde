import { creerStoreDemo } from './demo';
import { placesDisponible, rechercherGoogle } from './places';
import { creerStoreSupabase } from './supabase';
import type { Store } from './types';

const url = import.meta.env.VITE_SUPABASE_URL as string | undefined;
const cle = import.meta.env.VITE_SUPABASE_ANON_KEY as string | undefined;

function creer(): Store {
  if (url && cle) return creerStoreSupabase(url, cle);
  const demo = creerStoreDemo();
  return placesDisponible() ? { ...demo, rechercher: rechercherGoogle } : demo;
}

export const store: Store = creer();
export type * from './types';
