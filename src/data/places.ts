// Google Places (Maps JavaScript API, bibliothèque places).
// Seul le place_id est gardé en base. Note Google, prix, ouverture et photo
// sont rechargés à l'affichage et gardés en mémoire le temps de la session.
import { ErreurGoogle, type InfosGoogle, type Lieu, type Regime } from './types';

const CLE = (import.meta.env.VITE_GOOGLE_MAPS_KEY || import.meta.env.GOOGLE_MAPS_KEY) as string | undefined;

export const placesDisponible = () => Boolean(CLE);

interface MomentGoogle { day: number; hour: number; minute: number }
/** Une plage d'ouverture Google ; jour 0 = dimanche. Sans `close` : ouvert 24 h/24. */
export interface PeriodeGoogle { open: MomentGoogle; close?: MomentGoogle | null }

const SEMAINE = 7 * 24 * 60;
const enMinutes = (m: MomentGoogle) => m.day * 24 * 60 + m.hour * 60 + m.minute;

/**
 * Ouvert à l'instant `maintenant`, d'après les horaires Google et le décalage horaire du lieu.
 * On le calcule nous-mêmes : Place.isOpen() n'existe que dans la version bêta de Google Maps.
 * undefined quand les horaires sont inconnus.
 */
export function estOuvert(periodes: PeriodeGoogle[] | undefined, decalageMinutes: number | null | undefined, maintenant = new Date()): boolean | undefined {
  if (!periodes || periodes.length === 0 || decalageMinutes == null) return undefined;
  if (periodes.length === 1 && !periodes[0].close) return true;
  const local = new Date(maintenant.getTime() + decalageMinutes * 60_000);
  const t = local.getUTCDay() * 24 * 60 + local.getUTCHours() * 60 + local.getUTCMinutes();
  return periodes.some((p) => {
    if (!p.close) return false;
    const debut = enMinutes(p.open);
    let fin = enMinutes(p.close);
    if (fin <= debut) fin += SEMAINE; // fermeture après minuit le samedi soir
    return (t >= debut && t < fin) || (t + SEMAINE >= debut && t + SEMAINE < fin);
  });
}

interface PhotoGoogle {
  getURI(o: { maxWidth: number }): string;
  authorAttributions?: { displayName?: string }[];
}
interface PlaceGoogle {
  id: string;
  displayName?: string;
  formattedAddress?: string;
  rating?: number | null;
  userRatingCount?: number | null;
  types?: string[];
  addressComponents?: { longText: string; types: string[] }[];
  priceLevel?: string | null;
  businessStatus?: string | null;
  photos?: PhotoGoogle[];
  location?: { lat(): number; lng(): number } | null;
  regularOpeningHours?: { periods?: PeriodeGoogle[]; weekdayDescriptions?: string[] } | null;
  utcOffsetMinutes?: number | null;
  websiteURI?: string | null;
  nationalPhoneNumber?: string | null;
  googleMapsURI?: string | null;
  fetchFields(o: { fields: string[] }): Promise<unknown>;
}
type PlacesLib = {
  Place: {
    new (o: { id: string; requestedLanguage?: string }): PlaceGoogle;
    searchByText(req: object): Promise<{ places: PlaceGoogle[] }>;
  };
};

// Google appelle gm_authFailure quand la clé est refusée (domaine non autorisé, API non activée…).
let cleRefusee = false;

let api: Promise<{ importLibrary(n: string): Promise<unknown> }> | null = null;

/** Charge l'API Google Maps une fois, puis une de ses bibliothèques (places, maps, marker). */
export function chargerGoogle<T>(bibliotheque: string): Promise<T> {
  api ??= new Promise((resolve, reject) => {
    const w = window as unknown as { google?: { maps: { importLibrary(n: string): Promise<unknown> } }; __mmGoogle?: () => void };
    w.__mmGoogle = () => resolve(w.google!.maps);
    (window as unknown as { gm_authFailure?: () => void }).gm_authFailure = () => { cleRefusee = true; };
    const s = document.createElement('script');
    s.src = `https://maps.googleapis.com/maps/api/js?key=${encodeURIComponent(CLE ?? '')}&v=quarterly&language=fr&region=FR&loading=async&callback=__mmGoogle`;
    s.async = true;
    s.onerror = () => { api = null; reject(new Error('Google Maps ne répond pas')); };
    document.head.appendChild(s);
  });
  return api.then((m) => m.importLibrary(bibliotheque) as Promise<T>);
}

const chargerPlaces = () => chargerGoogle<PlacesLib>('places');

const CHAMPS_RECHERCHE = ['id', 'displayName', 'formattedAddress', 'rating', 'userRatingCount', 'types', 'addressComponents'];
// Site, téléphone et lien Maps sont du même palier tarifaire que les horaires et les photos : pas de surcoût.
const CHAMPS_DETAILS = [...CHAMPS_RECHERCHE, 'priceLevel', 'businessStatus', 'photos', 'location', 'regularOpeningHours', 'utcOffsetMinutes',
  'websiteURI', 'nationalPhoneNumber', 'googleMapsURI'];

export function regimeGoogle(types: string[] = []): Regime | undefined {
  if (types.includes('vegan_restaurant')) return 'Vegan';
  if (types.includes('vegetarian_restaurant')) return 'Végé';
  return undefined;
}

/** « 75009 » → « Paris 9e », « 75001 » → « Paris 1er ». */
export function quartierParis(codePostal?: string): string | null {
  const m = codePostal === '75116' ? ['', '16'] : codePostal?.match(/^750(\d\d)$/);
  if (!m) return null;
  const n = Number(m[1]);
  return `Paris ${n}${n === 1 ? 'er' : 'e'}`;
}

/** Niveau de prix Google → « € » à « €€€€ ». */
export function prixGoogle(niveau?: string | null): string | undefined {
  return ({ INEXPENSIVE: '€', MODERATE: '€€', EXPENSIVE: '€€€', VERY_EXPENSIVE: '€€€€' } as Record<string, string>)[niveau ?? ''];
}

/** Une ligne d'horaires Google : « mardi: 12:00 – 14:30 » → « Mardi : 12:00–14:30 ». */
export function ligneHoraire(l: string): string {
  const [jour, ...reste] = l.split(':');
  const heures = reste.join(':').trim().replace(/\s*[–-]\s*/g, '–').replace(/\u202f|\u2009/g, ' ');
  return `${jour.charAt(0).toUpperCase()}${jour.slice(1)} : ${heures}`;
}

async function versLieu(p: PlaceGoogle, details: boolean): Promise<Lieu> {
  const comp = (t: string) => p.addressComponents?.find((c) => c.types.includes(t))?.longText;
  const ville = comp('locality') ?? null;
  const lieu: Lieu = {
    placeId: p.id,
    nom: p.displayName ?? '',
    adresse: p.formattedAddress ?? '',
    ville,
    quartier: quartierParis(comp('postal_code')) ?? ville,
    regime: regimeGoogle(p.types),
    noteGoogle: p.rating ? { note: p.rating, avis: p.userRatingCount ?? undefined } : undefined
  };
  if (!details) return lieu;
  const photo = p.photos?.[0];
  const ouvert = estOuvert(p.regularOpeningHours?.periods, p.utcOffsetMinutes);
  return {
    ...lieu,
    adresse: lieu.adresse,
    prix: prixGoogle(p.priceLevel),
    ouverture: p.businessStatus === 'CLOSED_PERMANENTLY' ? 'definitif' : ouvert === undefined ? undefined : ouvert ? 'ouvert' : 'ferme',
    photo: photo?.getURI({ maxWidth: 800 }),
    creditPhoto: photo?.authorAttributions?.[0]?.displayName,
    lat: p.location?.lat(),
    lng: p.location?.lng(),
    horaires: p.regularOpeningHours?.weekdayDescriptions?.map(ligneHoraire),
    site: p.websiteURI || undefined,
    telephone: p.nationalPhoneNumber || undefined,
    lienMaps: p.googleMapsURI || undefined
  };
}

/** Range une erreur de Google : refus de la clé ou problème de réseau. */
export function raisonGoogle(e: unknown): ErreurGoogle {
  if (e instanceof ErreurGoogle) return e;
  const texte = String((e as { message?: string })?.message ?? e);
  return new ErreurGoogle(cleRefusee || /denied|api ?key|not authori[sz]ed|permission|referer|billing/i.test(texte) ? 'refus' : 'reseau');
}

export async function rechercherGoogle(texte: string): Promise<Lieu[]> {
  if (texte.trim().length < 2) return [];
  if (!CLE) throw new ErreurGoogle('cle');
  try {
    const { Place } = await chargerPlaces();
    const { places } = await Place.searchByText({
      textQuery: texte,
      fields: CHAMPS_RECHERCHE,
      includedType: 'restaurant',
      locationBias: { center: { lat: 48.8566, lng: 2.3522 }, radius: 20000 },
      language: 'fr',
      maxResultCount: 8
    });
    if (cleRefusee) throw new ErreurGoogle('refus');
    return await Promise.all(places.map((p) => versLieu(p, false)));
  } catch (e) {
    throw raisonGoogle(e);
  }
}

const cache = new Map<string, Promise<InfosGoogle | null>>();

/** Infos d'affichage d'un lieu déjà dans la liste, rechargées depuis son place_id. */
export function infosGoogle(placeId: string): Promise<InfosGoogle | null> {
  let p = cache.get(placeId);
  if (!p) {
    p = chargerPlaces().then(async ({ Place }) => {
      const place = new Place({ id: placeId, requestedLanguage: 'fr' });
      await place.fetchFields({ fields: CHAMPS_DETAILS });
      return versLieu(place, true);
    }).catch(() => { cache.delete(placeId); return null; });
    cache.set(placeId, p);
  }
  return p;
}

/** Restos végé et vegan d'une ville, pour « On va où ? » une fois la liste épuisée. Jamais stockés. */
export async function suggestionsGoogle(ville: string): Promise<Lieu[]> {
  const { Place } = await chargerPlaces();
  const chercher = (type: string, texte: string) => Place.searchByText({
    textQuery: `${texte} ${ville}`, includedType: type, strictTypeFiltering: true,
    fields: CHAMPS_DETAILS, language: 'fr', maxResultCount: 10
  }).then((r) => r.places).catch(() => [] as PlaceGoogle[]);
  const [vegan, vege] = await Promise.all([
    chercher('vegan_restaurant', 'restaurant vegan'),
    chercher('vegetarian_restaurant', 'restaurant végétarien')
  ]);
  const vus = new Set<string>();
  const uniques = [...vegan, ...vege].filter((p) => !vus.has(p.id) && vus.add(p.id));
  const lieux = await Promise.all(uniques.map((p) => versLieu(p, true)));
  return lieux.filter((l) => l.regime && l.ouverture !== 'definitif');
}
