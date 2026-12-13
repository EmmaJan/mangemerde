// Mode démo : tout vit dans le navigateur. Chaque onglet peut être une amie
// différente (le choix est gardé par onglet), et les onglets se préviennent
// entre eux : on peut jouer une sortie à 3 sur un seul ordinateur.
import { get, set } from 'idb-keyval';
import { etatRevelation, criteresRemplis, peutValider, type Criteres } from '../domain/regles';
import type { Lieu, Note, Photo, Profil, Resto, Sortie, Store } from './types';

interface NoteStockee extends Note { restaurantId: string }
interface PhotoStockee { id: string; sortieId: string; userId: string; cle: string }
interface Base {
  version: 1;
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

function base0(): Base {
  const t = maintenant();
  const r = (nom: string, quartier: string, regime: Resto['regime'], ajoutePar: string): Resto =>
    ({ id: id(), googlePlaceId: null, nom, ville: 'Paris', quartier, regime, ajoutePar, creeLe: t });
  return {
    version: 1,
    profils: [
      { id: 'emma', prenom: 'Emma', avatar: { accessoire: 'lunettes', couleur: 'rose' }, appVelo: null },
      { id: 'mel', prenom: 'Mélanie', avatar: { accessoire: 'toque', couleur: 'sauge' }, appVelo: null },
      { id: 'dd', prenom: 'DD', avatar: { accessoire: 'beret', couleur: 'orange' }, appVelo: null }
    ],
    restos: [
      r('Le Potager de Charlotte', 'Paris 9e', 'Vegan', 'dd'),
      r('Abattoir Végétal', 'Paris 18e', 'Vegan', 'mel'),
      r('Le Grenier de Notre-Dame', 'Paris 5e', 'Végé', 'emma'),
      r('Jah Jah', 'Paris 10e', 'Vegan', 'dd')
    ],
    sorties: [],
    notes: [],
    photos: []
  };
}

function lire(): Base {
  try {
    const b = JSON.parse(localStorage.getItem(CLE) ?? 'null') as Base | null;
    if (b?.version === 1) return b;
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

const LIEUX: Lieu[] = [
  { placeId: 'demo-1', nom: 'Le Potager de Charlotte', adresse: '12 rue de la Tour d’Auvergne, Paris 9e', ville: 'Paris', quartier: 'Paris 9e', regime: 'Vegan', noteGoogle: { note: 4.7, avis: 1820 } },
  { placeId: 'demo-2', nom: 'Gentle Gourmet', adresse: '24 boulevard de la Bastille, Paris 12e', ville: 'Paris', quartier: 'Paris 12e', regime: 'Vegan', noteGoogle: { note: 4.5, avis: 1490 } },
  { placeId: 'demo-3', nom: 'Le Faitout', adresse: '5 rue Ternaux, Paris 11e', ville: 'Paris', quartier: 'Paris 11e', noteGoogle: { note: 4.3, avis: 410 } },
  { placeId: 'demo-4', nom: 'Hank Vegan Burger', adresse: '55 rue des Archives, Paris 3e', ville: 'Paris', quartier: 'Paris 3e', regime: 'Vegan', noteGoogle: { note: 4.4, avis: 3100 } },
  { placeId: 'demo-5', nom: 'Soya', adresse: '20 rue de la Pierre Levée, Paris 11e', ville: 'Paris', quartier: 'Paris 11e', regime: 'Végé', noteGoogle: { note: 4.2, avis: 980 } }
];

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
    async envoyerCode() { /* en démo, on choisit son prénom */ },
    async verifierCode(email) {
      if (!lire().profils.some((p) => p.id === email)) throw new Error('Inconnue');
      sessionStorage.setItem(CLE_MOI, email);
    },
    async deconnexion() { sessionStorage.removeItem(CLE_MOI); },

    async profils() { return lire().profils; },
    async restos() { return lire().restos; },
    async sorties() { return lire().sorties; },

    async ajouterResto(r) {
      const moi = moiOuErreur();
      const existant = r.googlePlaceId ? lire().restos.find((x) => x.googlePlaceId === r.googlePlaceId) : undefined;
      if (existant) return existant;
      const resto: Resto = { ...r, id: id(), ajoutePar: moi, creeLe: maintenant() };
      ecrire((b) => { b.restos.push(resto); });
      return resto;
    },

    async creerSortie(restaurantId, date, depuisListe) {
      const moi = moiOuErreur();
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
        if (n?.valideeLe) throw new Error('Note déjà validée');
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
      return LIEUX.filter((l) => l.nom.toLowerCase().includes(t) || l.adresse.toLowerCase().includes(t));
    }
  };
}

/** Repart d'une base de démo neuve (bouton dans « Moi »). */
export function reinitialiserDemo() {
  localStorage.removeItem(CLE);
  canal?.postMessage('maj');
}
