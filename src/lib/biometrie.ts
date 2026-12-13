// Face ID ou Touch ID ? Le navigateur ne le dit pas : on le déduit du modèle d'iPhone,
// reconnu à la taille de son écran. Les iPhone à bouton d'accueil (SE, 6, 7, 8, Plus)
// ont Touch ID ; tous les autres, depuis l'iPhone X, ont Face ID.

export type Biometrie = 'Face ID' | 'Touch ID' | null;

/** Hauteurs d'écran (en points, portrait) des iPhone à Touch ID. */
const TOUCH_ID = [568, 667, 736];

export function biometrie(ua: string, largeur: number, hauteur: number): Biometrie {
  if (!/iPhone/.test(ua)) return null;
  const h = Math.max(largeur, hauteur);
  return TOUCH_ID.includes(h) ? 'Touch ID' : 'Face ID';
}

export const biometrieIci = (): Biometrie =>
  biometrie(navigator.userAgent, screen.width, screen.height);

/** Textes de l'écran « Plus de code » et du bouton de connexion. */
export function textesBiometrie(b: Biometrie) {
  if (b === 'Face ID') return { phrase: 'La prochaine fois, ton visage suffit.', bouton: 'Utiliser Face ID' };
  if (b === 'Touch ID') return { phrase: 'La prochaine fois, ton doigt suffit.', bouton: 'Utiliser Touch ID' };
  return { phrase: 'La prochaine fois, le déverrouillage de ton téléphone suffit.', bouton: 'Activer' };
}
