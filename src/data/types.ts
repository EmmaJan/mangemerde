import type { AvatarValeur } from '../ds';
import type { Criteres, StatutNote } from '../domain/regles';

export type Regime = 'Végé' | 'Vegan';

export interface Profil {
  id: string;
  prenom: string;
  avatar: AvatarValeur;
  appVelo: 'google' | 'apple' | null;
  /** A vu l'accueil (avatar, 3 écrans). */
  accueillie: boolean;
  /** Peut créer les codes d'invitation des autres. */
  admin: boolean;
  /** « Reine du houmous » : affiché sous le prénom. */
  surnom: string | null;
  platTotem: string | null;
  /** Ce qu'elle ne supporte pas (coriandre, champignons…) : rappelé sur les fiches concernées. */
  sansMoi: string[];
}

export interface EtatInvitation {
  prenom: string;
  aUnCode: boolean;
  codeCreeLe: string | null;
  codeUtiliseLe: string | null;
  compteCree: boolean;
}

/** Ce qui peut mal tourner avec un code d'invitation. */
export class ErreurCode extends Error {
  constructor(readonly raison: 'code' | 'deja' | 'trop' | 'reseau') { super(raison); }
}

/** Pourquoi la recherche Google n'a pas marché : clé absente du build, clé refusée par Google, ou réseau. */
export class ErreurGoogle extends Error {
  constructor(readonly raison: 'cle' | 'refus' | 'reseau') { super(raison); }
}

export interface Resto {
  id: string;
  googlePlaceId: string | null;
  nom: string;
  ville: string | null;
  quartier: string | null;
  regime: Regime;
  cuisine: string | null;
  pourquoi: string | null;
  ajoutePar: string;
  creeLe: string;
}

export interface Sortie {
  id: string;
  restaurantId: string;
  /** AAAA-MM-JJ */
  date: string;
  creePar: string;
  depuisListe: boolean;
  reveleeLe: string | null;
}

export interface Note {
  userId: string;
  criteres: Criteres;
  commentaire: string | null;
  valideeLe: string | null;
}

export interface Photo {
  id: string;
  userId: string;
  url: string;
  /** Encore sur le téléphone, en attente d'envoi. */
  enAttente?: boolean;
}

/** Un lieu trouvé par la recherche (Google Places ou démo). Rien n'est stocké sauf le place_id. */
export interface Lieu extends InfosGoogle {
  placeId: string;
  nom: string;
  adresse: string;
  ville: string | null;
  quartier: string | null;
  regime?: Regime;
}

/** Ce que Google dit d'un lieu au moment de l'affichage. Jamais stocké. */
export interface InfosGoogle {
  adresse?: string;
  noteGoogle?: { note: number; avis?: number };
  prix?: string;
  ouverture?: 'ouvert' | 'ferme' | 'definitif';
  photo?: string;
  creditPhoto?: string;
  lat?: number;
  lng?: number;
  /** Horaires de la semaine, du lundi au dimanche, déjà mis en forme. */
  horaires?: string[];
  site?: string;
  telephone?: string;
  lienMaps?: string;
}

/**
 * Tout ce dont l'app a besoin pour lire et écrire. Deux implémentations :
 * - demo : dans le navigateur, pour essayer sans Supabase (un onglet par amie) ;
 * - supabase : la vraie base, avec les règles d'accès côté serveur.
 */
export interface Store {
  readonly mode: 'demo' | 'supabase';

  // Connexion
  session(): Promise<string | null>;
  /** Connexion avec un code d'invitation (XXXX-XXXX). Renvoie l'id de la connectée. */
  connexionCode(code: string): Promise<string>;
  deconnexion(): Promise<void>;
  /** Face ID / passkey : disponible seulement avec Supabase et un navigateur compatible. */
  passkeyPossible(): boolean;
  creerPasskey(): Promise<void>;
  connexionPasskey(): Promise<string>;

  profils(): Promise<Profil[]>;
  modifierProfil(maj: Partial<Pick<Profil, 'avatar' | 'appVelo' | 'accueillie' | 'surnom' | 'platTotem' | 'sansMoi'>>): Promise<void>;
  restos(): Promise<Resto[]>;
  sorties(): Promise<Sortie[]>;

  ajouterResto(r: Pick<Resto, 'googlePlaceId' | 'nom' | 'ville' | 'quartier' | 'regime'> & Partial<Pick<Resto, 'cuisine' | 'pourquoi'>>): Promise<Resto>;
  /** Admin : où en est l'invitation de chacune. */
  etatInvitations(): Promise<EtatInvitation[]>;
  /** Admin : un nouveau code pour cette personne (l'ancien ne marche plus). */
  nouveauCode(prenom: string): Promise<string>;

  /** Retire un resto jamais testé de « À tester ». */
  retirerResto(restaurantId: string): Promise<void>;
  /** Cuisine et régime : toute membre. « pourquoi » : celle qui a proposé le resto. */
  corrigerResto(restaurantId: string, champs: { cuisine?: string | null; regime?: Regime; pourquoi?: string | null }): Promise<void>;
  /** Tant qu'aucune note n'est validée. */
  changerDateSortie(sortieId: string, date: string): Promise<void>;
  supprimerSortie(sortieId: string): Promise<void>;
  /** Crée la sortie du jour pour ce resto ; renvoie celle qui existe déjà si besoin. */
  creerSortie(restaurantId: string, date: string, depuisListe: boolean): Promise<Sortie>;

  monBrouillon(restaurantId: string): Promise<Note | null>;
  enregistrerBrouillon(restaurantId: string, criteres: Criteres, commentaire: string | null): Promise<void>;
  validerNote(restaurantId: string): Promise<void>;
  /** Ajoute un commentaire à une note validée qui n'en a pas. */
  ajouterCommentaire(restaurantId: string, commentaire: string): Promise<void>;

  /** Où en est chacune, sans les valeurs. */
  statuts(restaurantId: string): Promise<StatutNote[]>;
  /** Les notes que j'ai le droit de voir : la mienne, et celles des autres une fois révélées pour moi. */
  notesVisibles(restaurantId: string): Promise<Note[]>;
  revelerQuandMeme(sortieId: string): Promise<void>;

  photos(sortieId: string): Promise<Photo[]>;
  envoyerPhoto(sortieId: string, fichier: Blob): Promise<void>;
  /** Seulement ses propres photos. */
  supprimerPhoto(photoId: string): Promise<void>;

  /** Prévient quand quelque chose change sur la sortie (notes, révélation, photos). */
  ecouter(sortieId: string, rappel: () => void): () => void;
  /** Prévient les autres qu'une note a avancé. */
  signaler(sortieId: string): void;

  rechercher(texte: string): Promise<Lieu[]>;
  /** Note Google, prix, ouverture, photo d'un lieu de la liste. */
  infos(placeId: string): Promise<InfosGoogle | null>;
  /** Restos végé et vegan d'une ville, pour quand la liste est épuisée. */
  suggestions(ville: string): Promise<Lieu[]>;
}
