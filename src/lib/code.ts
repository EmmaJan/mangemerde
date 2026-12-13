/** « brt7k4qx » → « BRT7-K4QX » : majuscules, tiret au milieu, 8 caractères au plus. */
export function formaterCode(saisie: string): string {
  const brut = saisie.toUpperCase().replace(/[^A-Z0-9]/g, '').slice(0, 8);
  return brut.length > 4 ? `${brut.slice(0, 4)}-${brut.slice(4)}` : brut;
}

/** Code d'invitation lu dans l'adresse (#/code/XXXX-XXXX), quand on arrive par le QR code. */
export function codeDansAdresse(hash = location.hash): string {
  const m = hash.match(/#\/code\/([A-Za-z0-9-]+)/);
  return m ? formaterCode(m[1]) : '';
}
