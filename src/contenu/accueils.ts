// L'accueil de chacune. Les textes sont ici, en un seul endroit, pour être réécrits facilement.
// Chacune a un rôle, qui décide des écrans qu'elle voit :
// - creatrice (Emma) : elle a fait l'app, elle prépare le jour J. Pas de visite guidée.
// - complice (Mélanie) : elle est dans la confidence. Visite guidée, et la consigne de garder le secret.
// - surprise (DD) : elle découvre tout au resto. Visite guidée, puis ses souvenirs et la sortie du jour.
import type { AvatarValeur } from '../ds';
import type { Profil } from '../data';

export type Role = 'creatrice' | 'complice' | 'surprise';

const ROLES: Record<string, Role> = { emma: 'creatrice', melanie: 'complice', mel: 'complice', dd: 'surprise', audrey: 'surprise' };

const normaliser = (prenom: string) => prenom.normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase().trim();

/** Rôle d'après le prénom ; une inconnue est accueillie comme DD. */
export const roleDe = (p: Pick<Profil, 'prenom'>): Role => ROLES[normaliser(p.prenom)] ?? 'surprise';

const COULEURS: Record<AvatarValeur['couleur'], string> = {
  rose: 'le rose', orange: "l'orange", sauge: 'le vert sauge', sable: 'le sable', foret: 'le vert forêt',
  ciel: 'le bleu ciel', lavande: 'le lavande', moutarde: 'le moutarde', corail: 'le corail', menthe: 'le vert menthe'
};
const ACCESSOIRES: Record<AvatarValeur['accessoire'], string> = {
  classique: 'la merde classique', toque: 'une toque', casquette: 'une casquette', casque: 'un casque de vélo',
  couronne: 'une couronne', magicien: 'un chapeau de magicien', sorcier: 'un chapeau de sorcier', tricorne: 'un chapeau de pirate',
  viking: 'un casque viking'
};
const avatarEnMots = (a: AvatarValeur) => `${COULEURS[a.couleur]} et ${ACCESSOIRES[a.accessoire]}`;

/** Phrase sous « Salut … », au-dessus du choix de l'avatar. */
export function phraseSalut(role: Role, a: AvatarValeur, createrice: string): string {
  switch (role) {
    case 'creatrice': return 'Ton avatar, à côté de chacune de tes notes. Les deux autres le verront.';
    case 'complice': return `${createrice} t'a gardé ${avatarEnMots(a)}. Tu changes ce que tu veux.`;
    case 'surprise': return `On t'a gardé ${avatarEnMots(a)}. Tu changes ce que tu veux.`;
  }
}

/** Écran de la complice, entre l'avatar et la visite guidée. */
export const SECRET = {
  titre: 'Motus',
  texte: (surprise: string, createrice: string) =>
    `${surprise} ne sait rien. Ne lui montre pas l'app avant le jour J : c'est ${createrice} qui ouvrira la sortie au resto.`
};

/** Écran de la créatrice : ce qui est prêt pour le jour J. */
export const PREPARATION = {
  titre: 'Avant le jour J',
  compte: (surprise: string) => `Le compte de ${surprise} est prêt`,
  complice: (complice: string, fait: boolean) => (fait ? `${complice} a choisi son avatar` : `${complice} n'a pas encore ouvert l'app`),
  souvenirs: (n: number) => (n === 0 ? 'Aucun souvenir ajouté' : `${n} souvenir${n > 1 ? 's' : ''} ajouté${n > 1 ? 's' : ''}`)
};

/** Les 3 écrans de la visite guidée. */
export const VISITE = [
  { titre: 'À tester', texte: 'Le carnet qui ne reste pas à la maison. Chacune y ajoute les restos qui lui font envie.' },
  { titre: 'À table', texte: 'Au resto, une photo quand les plats arrivent. Une note dans un temps mort.' },
  { titre: 'La révélation', texte: 'Personne ne voit rien avant que les 3 aient noté. Ensuite, on sait enfin qui mange de la merde.' }
];
