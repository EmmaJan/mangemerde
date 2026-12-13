import { useCallback, useEffect, useRef, useState } from 'react';
import type { Note, Photo, Resto, Sortie } from '../data';
import { etatRevelation, type EtatRevelation, type StatutNote } from '../domain/regles';
import { useApp } from './app';
import { enAttente } from './photos';

export interface DonneesSortie {
  sortie: Sortie;
  resto: Resto;
  statuts: StatutNote[];
  notes: Note[];
  photos: Photo[];
  etat: EtatRevelation;
}

/**
 * Tout ce qu'il faut pour une sortie, tenu à jour en direct :
 * changements des autres (temps réel), retour dans l'app, retour du réseau.
 */
export function useSortie(id: string) {
  const { store, moi, profils, recharger: rechargerApp } = useApp();
  const [d, setD] = useState<DonneesSortie | null>(null);
  const [introuvable, setIntrouvable] = useState(false);
  const dernier = useRef(0);

  const charger = useCallback(async () => {
    const appel = ++dernier.current;
    const [sorties, restos] = await Promise.all([store.sorties(), store.restos()]);
    const sortie = sorties.find((s) => s.id === id);
    const resto = sortie && restos.find((r) => r.id === sortie.restaurantId);
    if (!sortie || !resto) { setIntrouvable(true); return; }
    const [statuts, notes, envoyees, locales] = await Promise.all([
      store.statuts(resto.id), store.notesVisibles(resto.id), store.photos(sortie.id), enAttente(sortie.id)
    ]);
    if (appel !== dernier.current) return;
    const etat = etatRevelation(moi.id, profils.map((p) => p.id), statuts, sortie.reveleeLe);
    const photos = [...envoyees, ...locales.map((p) => ({ ...p, userId: moi.id, enAttente: true }))];
    setD({ sortie, resto, statuts, notes, photos, etat });
  }, [id, store, moi.id, profils]);

  useEffect(() => {
    void charger();
    const stop = store.ecouter(id, () => { void charger(); void rechargerApp(); });
    const auRetour = () => { if (document.visibilityState === 'visible') void charger(); };
    document.addEventListener('visibilitychange', auRetour);
    window.addEventListener('online', auRetour);
    return () => {
      stop();
      document.removeEventListener('visibilitychange', auRetour);
      window.removeEventListener('online', auRetour);
    };
  }, [id, store, charger, rechargerApp]);

  return { d, introuvable, recharger: charger };
}
