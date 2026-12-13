import { ErreurGoogle } from '../data';

/** Message de la recherche de restos qui a échoué, selon la cause. */
export function messageRecherche(e: unknown): string {
  const raison = e instanceof ErreurGoogle ? e.raison : 'reseau';
  return {
    cle: 'Recherche indisponible : la clé Google manque.',
    refus: 'Google refuse la clé. Vérifie ses réglages.',
    reseau: 'La recherche ne répond pas. Vérifie le réseau.'
  }[raison];
}
