import type { ReactNode } from 'react';
import type { Profil } from '../data/types';
import { Avatar } from '../ds';
import { aller, useApp } from '../lib/app';

/** Ouvre le profil d'une copine (ou le mien). */
export function allerProfil(id: string, moiId: string) {
  aller(id === moiId ? 'moi' : `copine/${id}`);
}

/** Un avatar qu'on touche pour voir le profil. */
export function AvatarLien({ p, taille }: { p: Profil; taille: number }) {
  const { moi } = useApp();
  return (
    <button type="button" aria-label={`Voir le profil de ${p.prenom}`} className="flex-none rounded-full" onClick={() => allerProfil(p.id, moi.id)}>
      <Avatar avatar={p.avatar} nom={p.prenom} taille={taille} />
    </button>
  );
}

/** Une ligne entière (statut, etc.) qu'on touche pour voir le profil. */
export function LienProfil({ p, children }: { p: Profil; children: ReactNode }) {
  const { moi } = useApp();
  return (
    <button type="button" aria-label={`Voir le profil de ${p.prenom}`} className="block w-full text-left" onClick={() => allerProfil(p.id, moi.id)}>
      {children}
    </button>
  );
}
