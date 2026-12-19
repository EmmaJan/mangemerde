import { useEffect, useState } from 'react';
import { etatRevelation, noteIndividuelle } from '../domain/regles';
import type { Resto } from '../data/types';
import { useApp } from './app';

export interface VerdictDe { resto: Resto; note: number; date: string }

/** Les notes d'une copine que j'ai le droit de voir : seulement sur les sorties révélées pour moi. */
export function useNotesDe(userId: string): VerdictDe[] | null {
  const { store, restos, moi, profils } = useApp();
  const [v, setV] = useState<VerdictDe[] | null>(null);
  useEffect(() => {
    let actif = true;
    // Relues à chaque visite : une révélation a pu arriver depuis l'ouverture de l'app.
    void store.sorties().then((sorties) => Promise.all(sorties.map(async (s) => {
      const resto = restos.find((r) => r.id === s.restaurantId);
      if (!resto) return null;
      const [statuts, visibles] = await Promise.all([store.statuts(s.restaurantId), store.notesVisibles(s.restaurantId)]);
      if (!etatRevelation(moi.id, profils.map((p) => p.id), statuts, s.reveleeLe).revelee) return null;
      const sienne = visibles.find((n) => n.userId === userId && n.valideeLe);
      const note = noteIndividuelle(sienne?.criteres);
      return note === null ? null : { resto, note, date: s.date };
    }))).then((l) => {
      if (actif) setV(l.filter((x): x is VerdictDe => x !== null).sort((a, b) => b.date.localeCompare(a.date)));
    }).catch(() => { if (actif) setV([]); });
    return () => { actif = false; };
  }, [store, restos, moi.id, profils, userId]);
  return v;
}
