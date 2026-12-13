import { useEffect, useState } from 'react';
import { etatRevelation, noteResto } from '../domain/regles';
import { useApp } from './app';

export interface NoteGroupe {
  /** Note du groupe, seulement une fois révélée pour moi. */
  note: number | null;
  revelee: boolean;
}

/** Note de groupe de chaque sortie (clé : id du resto), telle que je peux la voir. */
export function useNotesGroupe(): Record<string, NoteGroupe> | null {
  const { store, sorties, moi, profils } = useApp();
  const [notes, setNotes] = useState<Record<string, NoteGroupe> | null>(null);

  useEffect(() => {
    let actif = true;
    void Promise.all(sorties.map(async (s) => {
      const [statuts, visibles] = await Promise.all([store.statuts(s.restaurantId), store.notesVisibles(s.restaurantId)]);
      const { revelee } = etatRevelation(moi.id, profils.map((p) => p.id), statuts, s.reveleeLe);
      const validees = visibles.filter((n) => n.valideeLe).map((n) => n.criteres);
      return [s.restaurantId, { revelee, note: revelee ? noteResto(validees) : null }] as const;
    })).then((paires) => { if (actif) setNotes(Object.fromEntries(paires)); }).catch(() => { if (actif) setNotes({}); });
    return () => { actif = false; };
  }, [store, sorties, moi.id, profils]);

  return notes;
}
