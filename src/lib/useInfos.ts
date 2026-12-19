import { coordsRetenues, retenirCoords } from './coordonnees';
import { useEffect, useState } from 'react';
import type { InfosGoogle, Resto } from '../data';
import { useApp } from './app';

/**
 * Infos Google (note, prix, ouverture, photo) des restos affichés, chargées à la demande.
 * `pret` passe à vrai quand toutes les réponses sont arrivées (ou ont échoué).
 */
export function useInfos(restos: Resto[]): { infos: Record<string, InfosGoogle>; pret: boolean } {
  const { store } = useApp();
  const cles = restos.map((r) => r.googlePlaceId).filter((x): x is string => Boolean(x)).join('|');
  const [etat, setEtat] = useState<{ cles: string; infos: Record<string, InfosGoogle> } | null>(null);

  useEffect(() => {
    let actif = true;
    const ids = cles ? cles.split('|') : [];
    void Promise.all(ids.map(async (id) => [id, await store.infos(id).catch(() => null)] as const)).then((paires) => {
      for (const [id, i] of paires) if (i?.lat != null && i.lng != null) retenirCoords(id, i.lat, i.lng);
      if (!actif) return;
      setEtat({ cles, infos: Object.fromEntries(paires.filter(([, i]) => i !== null)) as Record<string, InfosGoogle> });
    });
    return () => { actif = false; };
  }, [cles, store]);

  return { infos: etat?.infos ?? {}, pret: etat?.cles === cles };
}

/** Infos d'un resto, ou rien s'il n'a pas de place_id. */
export const infosDe = (infos: Record<string, InfosGoogle>, r: Resto): InfosGoogle => {
  const i = (r.googlePlaceId && infos[r.googlePlaceId]) || {};
  if (i.lat != null) return i;
  // Google n'a pas répondu (quota, réseau) : on se rabat sur les coordonnées retenues.
  return { ...i, ...(coordsRetenues(r.googlePlaceId) ?? {}) };
};
