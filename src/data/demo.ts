// Mode démo : tout vit dans le navigateur. Chaque onglet peut être une amie
// différente (le choix est gardé par onglet), et les onglets se préviennent
// entre eux : on peut jouer une sortie à 3 sur un seul ordinateur.
import { get, set } from 'idb-keyval';
import { dateDeSortiePossible, nettoyerSansMoi, etatRevelation, criteresRemplis, peutChangerPourquoi, peutCorrigerSortie, peutRetirer, peutValider, type Criteres } from '../domain/regles';
import { ErreurCode, type Lieu, type Note, type Photo, type Profil, type Resto, type Sortie, type Store } from './types';

interface NoteStockee extends Note { restaurantId: string }
interface PhotoStockee { id: string; sortieId: string; userId: string; cle: string }
interface Base {
  version: 7;
  profils: Profil[];
  restos: Resto[];
  sorties: Sortie[];
  notes: NoteStockee[];
  photos: PhotoStockee[];
}

const CLE = 'mangemerde-demo';
const CLE_MOI = 'mangemerde-demo-moi';
const urlsPhotos = new Map<string, string>();
const canal = typeof BroadcastChannel !== 'undefined' ? new BroadcastChannel(CLE) : null;

const id = () => crypto.randomUUID();
const maintenant = () => new Date().toISOString();

// Lieux inventés : la démo ne prête ni note ni horaires à de vrais restos.
const LIEUX: Lieu[] = [
  { placeId: 'demo-pois', nom: 'Le Comptoir des Pois', adresse: '8 rue des Envierges, Paris 20e', ville: 'Paris', quartier: 'Paris 20e', regime: 'Vegan', prix: '€', ouverture: 'ouvert', noteGoogle: { note: 4.6, avis: 312 } },
  { placeId: 'demo-haricot', nom: 'Le Petit Haricot', adresse: '14 rue Saint-Sauveur, Paris 2e', ville: 'Paris', quartier: 'Paris 2e', regime: 'Végé', prix: '€€', ouverture: 'ferme', noteGoogle: { note: 4.2, avis: 76 } },
  { placeId: 'demo-lentille', nom: 'Chez Lentille', adresse: '3 rue Chenoise, Grenoble', ville: 'Grenoble', quartier: 'Grenoble', regime: 'Végé', prix: '€', ouverture: 'ouvert', noteGoogle: { note: 4.4, avis: 128 } },
  { placeId: 'demo-radis', nom: 'Le Radis Rieur', adresse: '41 rue de Meaux, Paris 19e', ville: 'Paris', quartier: 'Paris 19e', regime: 'Vegan', prix: '€€', ouverture: 'ouvert', noteGoogle: { note: 4.5, avis: 233 } },
  { placeId: 'demo-chou', nom: 'Feuille de Chou', adresse: '22 rue Oberkampf, Paris 11e', ville: 'Paris', quartier: 'Paris 11e', regime: 'Vegan', prix: '€€', ouverture: 'ouvert', noteGoogle: { note: 4.7, avis: 540 } },
  { placeId: 'demo-table', nom: 'La Table Lentille', adresse: '9 rue Daguerre, Paris 14e', ville: 'Paris', quartier: 'Paris 14e', regime: 'Végé', prix: '€', ouverture: 'ouvert', noteGoogle: { note: 4.3, avis: 205 } },
  { placeId: 'demo-poispois', nom: 'Pois Pois Pois', adresse: '30 rue Bobillot, Paris 13e', ville: 'Paris', quartier: 'Paris 13e', regime: 'Végé', prix: '€', ouverture: 'ouvert', noteGoogle: { note: 4.5, avis: 1180 } },
  { placeId: 'demo-gourmand', nom: 'Au Pois Gourmand', adresse: '6 rue Ramey, Paris 18e', ville: 'Paris', quartier: 'Paris 18e', prix: '€€', ouverture: 'ouvert', noteGoogle: { note: 4.1, avis: 94 } },
  { placeId: 'demo-ancien', nom: 'Le Vieux Navet', adresse: '2 rue du Temple, Paris 4e', ville: 'Paris', quartier: 'Paris 4e', regime: 'Vegan', ouverture: 'definitif', noteGoogle: { note: 4.0, avis: 60 } }
];
const lieu = (placeId: string) => LIEUX.find((l) => l.placeId === placeId)!;

function base0(): Base {
  const t = maintenant();
  const r = (placeId: string, ajoutePar: string, pourquoi: string | null = null): Resto => {
    const l = lieu(placeId);
    return { id: id(), googlePlaceId: l.placeId, nom: l.nom, ville: l.ville, quartier: l.quartier, regime: l.regime!, cuisine: null, pourquoi, ajoutePar, creeLe: t };
  };
  return {
    version: 7,
    profils: [
      { id: 'emma', prenom: 'Emma', avatar: { accessoire: 'couronne', couleur: 'rose' }, appVelo: null, accueillie: false, admin: true, surnom: null, platTotem: null, sansMoi: [] },
      { id: 'lou', prenom: 'Lou', avatar: { accessoire: 'toque', couleur: 'sauge' }, appVelo: null, accueillie: false, admin: false, surnom: null, platTotem: null, sansMoi: [] },
      { id: 'zoe', prenom: 'Zoé', avatar: { accessoire: 'viking', couleur: 'orange' }, appVelo: null, accueillie: false, admin: false, surnom: null, platTotem: null, sansMoi: [] }
    ],
    restos: [
      r('demo-pois', 'lou'),
      r('demo-haricot', 'emma'),
      r('demo-lentille', 'zoe'),
      r('demo-radis', 'zoe', 'Leur brunch du dimanche a l’air fou.'),
      r('demo-ancien', 'lou')
    ],
    sorties: [],
    notes: [],
    photos: []
  };
}

function lire(): Base {
  try {
    const b = JSON.parse(localStorage.getItem(CLE) ?? 'null') as Base | null;
    if (b?.version === 7) return b;
  } catch { /* base abîmée : on repart de zéro */ }
  const b = base0();
  localStorage.setItem(CLE, JSON.stringify(b));
  return b;
}

function ecrire(modif: (b: Base) => void) {
  const b = lire();
  modif(b);
  localStorage.setItem(CLE, JSON.stringify(b));
  canal?.postMessage('maj');
}

function moiOuErreur(): string {
  const moi = sessionStorage.getItem(CLE_MOI);
  if (!moi) throw new Error('Pas connectée');
  return moi;
}

export function creerStoreDemo(): Store {
  const statutsDe = (b: Base, restaurantId: string) =>
    b.notes.filter((n) => n.restaurantId === restaurantId).map((n) => ({
      userId: n.userId,
      nbCriteres: criteresRemplis(n.criteres).length,
      validee: n.valideeLe !== null
    }));

  const notesVisibles = (b: Base, restaurantId: string, moi: string): Note[] => {
    const sortie = b.sorties.find((s) => s.restaurantId === restaurantId);
    const etat = etatRevelation(moi, b.profils.map((p) => p.id), statutsDe(b, restaurantId), sortie?.reveleeLe ?? null);
    return b.notes
      .filter((n) => n.restaurantId === restaurantId && (n.userId === moi || (etat.revelee && n.valideeLe !== null)))
      .map(({ restaurantId: _r, ...n }) => n);
  };

  const maNote = (b: Base, restaurantId: string, moi: string) =>
    b.notes.find((n) => n.restaurantId === restaurantId && n.userId === moi);

  return {
    mode: 'demo',

    async session() { return sessionStorage.getItem(CLE_MOI); },
    // En démo, le « code » est l'identifiant de l'amie choisie (« emma », « mel », « dd »).
    async connexionCode(code) {
      const id = code.toLowerCase();
      if (!lire().profils.some((p) => p.id === id)) throw new ErreurCode('code');
      sessionStorage.setItem(CLE_MOI, id);
      return id;
    },
    async etatInvitations() {
      return lire().profils.map((p) => ({ prenom: p.prenom, aUnCode: true, codeCreeLe: null, codeUtiliseLe: null, compteCree: true }));
    },
    async nouveauCode() { return 'DEMO-CODE'; },
    async deconnexion() { sessionStorage.removeItem(CLE_MOI); },
    passkeyPossible: () => false,
    async creerPasskey() { throw new Error('Pas en démo'); },
    async connexionPasskey(): Promise<string> { throw new Error('Pas en démo'); },

    async profils() { return lire().profils; },
    async modifierProfil(maj) {
      const moi = moiOuErreur();
      ecrire((b) => {
        if (maj.avatar && b.profils.some((p) => p.id !== moi && p.avatar.couleur === maj.avatar!.couleur)) {
          throw new Error('Couleur déjà prise');
        }
        const propre = { ...maj, ...(maj.sansMoi ? { sansMoi: nettoyerSansMoi(maj.sansMoi) } : {}) };
        Object.assign(b.profils.find((p) => p.id === moi)!, propre);
      });
    },
    async restos() { return lire().restos; },
    async sorties() { return lire().sorties; },

    async ajouterResto(r) {
      const moi = moiOuErreur();
      const existant = r.googlePlaceId ? lire().restos.find((x) => x.googlePlaceId === r.googlePlaceId) : undefined;
      if (existant) return existant;
      const resto: Resto = { cuisine: null, pourquoi: null, ...r, id: id(), ajoutePar: moi, creeLe: maintenant() };
      ecrire((b) => { b.restos.push(resto); });
      return resto;
    },

    async retirerResto(restaurantId) {
      moiOuErreur();
      ecrire((b) => {
        if (!peutRetirer(restaurantId, b.sorties)) throw new Error('Resto déjà testé');
        b.restos = b.restos.filter((r) => r.id !== restaurantId);
      });
    },

    async corrigerResto(restaurantId, champs) {
      const moi = moiOuErreur();
      ecrire((b) => {
        const r = b.restos.find((x) => x.id === restaurantId);
        if (!r) throw new Error('Resto introuvable');
        if (champs.pourquoi !== undefined && champs.pourquoi !== r.pourquoi && !peutChangerPourquoi(r, moi)) {
          throw new Error('Pas ton idée');
        }
        Object.assign(r, champs);
      });
    },

    async changerDateSortie(sortieId, date) {
      moiOuErreur();
      if (!dateDeSortiePossible(date)) throw new Error('Date dans le futur');
      ecrire((b) => {
        const s = b.sorties.find((x) => x.id === sortieId);
        if (!s || !peutCorrigerSortie(statutsDe(b, s.restaurantId))) throw new Error('Sortie verrouillée');
        s.date = date;
      });
    },

    async supprimerSortie(sortieId) {
      moiOuErreur();
      ecrire((b) => {
        const s = b.sorties.find((x) => x.id === sortieId);
        if (!s || !peutCorrigerSortie(statutsDe(b, s.restaurantId))) throw new Error('Sortie verrouillée');
        b.sorties = b.sorties.filter((x) => x.id !== sortieId);
        b.notes = b.notes.filter((n) => n.restaurantId !== s.restaurantId);
        b.photos = b.photos.filter((p) => p.sortieId !== sortieId);
      });
    },

    async creerSortie(restaurantId, date, depuisListe) {
      const moi = moiOuErreur();
      if (!dateDeSortiePossible(date)) throw new Error('Date dans le futur');
      const existante = lire().sorties.find((s) => s.restaurantId === restaurantId);
      if (existante) return existante;
      const s: Sortie = { id: id(), restaurantId, date, creePar: moi, depuisListe, reveleeLe: null };
      ecrire((b) => { b.sorties.push(s); });
      return s;
    },

    async monBrouillon(restaurantId) {
      const n = maNote(lire(), restaurantId, moiOuErreur());
      return n ? { userId: n.userId, criteres: n.criteres, commentaire: n.commentaire, valideeLe: n.valideeLe } : null;
    },

    async enregistrerBrouillon(restaurantId, criteres: Criteres, commentaire) {
      const moi = moiOuErreur();
      ecrire((b) => {
        const n = maNote(b, restaurantId, moi);
        if (n?.valideeLe) {
          const sortie = b.sorties.find((x) => x.restaurantId === restaurantId);
          if (!etatRevelation(moi, b.profils.map((p) => p.id), statutsDe(b, restaurantId), sortie?.reveleeLe ?? null).peutModifierMaNote
            || !peutValider(criteres)) throw new Error('Note révélée : définitive');
        }
        if (n) Object.assign(n, { criteres, commentaire });
        else b.notes.push({ restaurantId, userId: moi, criteres, commentaire, valideeLe: null });
      });
    },

    async validerNote(restaurantId) {
      const moi = moiOuErreur();
      ecrire((b) => {
        const n = maNote(b, restaurantId, moi);
        if (!n || !peutValider(n.criteres)) throw new Error('Note incomplète');
        if (!n.valideeLe) n.valideeLe = maintenant();
      });
    },

    async ajouterCommentaire(restaurantId, commentaire) {
      const moi = moiOuErreur();
      ecrire((b) => {
        const n = maNote(b, restaurantId, moi);
        if (!n || n.commentaire) throw new Error('Commentaire impossible');
        n.commentaire = commentaire;
      });
    },

    async statuts(restaurantId) { return statutsDe(lire(), restaurantId); },
    async notesVisibles(restaurantId) { return notesVisibles(lire(), restaurantId, moiOuErreur()); },

    async revelerQuandMeme(sortieId) {
      const moi = moiOuErreur();
      ecrire((b) => {
        const s = b.sorties.find((x) => x.id === sortieId);
        if (!s) throw new Error('Sortie introuvable');
        const e = etatRevelation(moi, b.profils.map((p) => p.id), statutsDe(b, s.restaurantId), s.reveleeLe);
        if (!e.peutRevelerQuandMeme) throw new Error('Pas encore possible');
        s.reveleeLe = maintenant();
      });
    },

    async photos(sortieId) {
      const b = lire();
      const res: Photo[] = [];
      for (const p of b.photos.filter((x) => x.sortieId === sortieId)) {
        let url = urlsPhotos.get(p.cle);
        if (!url) {
          const blob = await get<Blob>(p.cle);
          if (!blob) continue;
          url = URL.createObjectURL(blob);
          urlsPhotos.set(p.cle, url);
        }
        res.push({ id: p.id, userId: p.userId, url });
      }
      return res;
    },

    async envoyerPhoto(sortieId, fichier) {
      const moi = moiOuErreur();
      const cle = `${CLE}-photo-${id()}`;
      await set(cle, fichier);
      ecrire((b) => { b.photos.push({ id: id(), sortieId, userId: moi, cle }); });
    },

    async supprimerPhoto(photoId) {
      const moi = moiOuErreur();
      ecrire((b) => {
        const p = b.photos.find((x) => x.id === photoId);
        if (!p || p.userId !== moi) throw new Error('Photo introuvable ou pas à toi');
        b.photos = b.photos.filter((x) => x.id !== photoId);
      });
    },

    ecouter(_sortieId, rappel) {
      const surMessage = () => rappel();
      const surStockage = (e: StorageEvent) => { if (e.key === CLE) rappel(); };
      canal?.addEventListener('message', surMessage);
      window.addEventListener('storage', surStockage);
      return () => {
        canal?.removeEventListener('message', surMessage);
        window.removeEventListener('storage', surStockage);
      };
    },
    signaler() { canal?.postMessage('maj'); },

    async rechercher(texte) {
      const t = texte.trim().toLowerCase();
      if (t.length < 2) return [];
      await new Promise((r) => setTimeout(r, 150));
      return LIEUX.filter((l) => l.ouverture !== 'definitif' && (l.nom.toLowerCase().includes(t) || l.adresse.toLowerCase().includes(t)));
    },

    async infos(placeId) {
      const l = LIEUX.find((x) => x.placeId === placeId);
      if (!l) return null;
      const { adresse, noteGoogle, prix, ouverture } = l;
      return {
        adresse, noteGoogle, prix, ouverture,
        horaires: ['Lundi : Fermé', 'Mardi : 12:00–14:30, 19:00–22:30', 'Mercredi : 12:00–14:30, 19:00–22:30', 'Jeudi : 12:00–14:30, 19:00–22:30',
          'Vendredi : 12:00–14:30, 19:00–23:00', 'Samedi : 12:00–15:00, 19:00–23:00', 'Dimanche : 12:00–15:00'],
        site: 'https://example.com', telephone: '01 23 45 67 89'
      };
    },

    async suggestions(ville) {
      await new Promise((r) => setTimeout(r, 200));
      return LIEUX.filter((l) => l.ville === ville && l.regime && l.ouverture !== 'definitif');
    }
  };
}

/** Repart d'une base de démo neuve (bouton dans « Moi »). */
export function reinitialiserDemo() {
  localStorage.removeItem(CLE);
  canal?.postMessage('maj');
}
