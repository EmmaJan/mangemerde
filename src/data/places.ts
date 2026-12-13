// Recherche de restos avec Google Places (Maps JavaScript API, bibliothèque places).
// Seul le place_id est gardé en base ; nom, note Google et adresse se rechargent à l'affichage.
import type { Lieu, Regime } from './types';

const CLE = import.meta.env.VITE_GOOGLE_MAPS_KEY as string | undefined;

export const placesDisponible = () => Boolean(CLE);

type PlacesLib = {
  Place: {
    searchByText(req: object): Promise<{ places: PlaceGoogle[] }>;
  };
};
interface PlaceGoogle {
  id: string;
  displayName?: string;
  formattedAddress?: string;
  rating?: number | null;
  userRatingCount?: number | null;
  types?: string[];
  addressComponents?: { longText: string; types: string[] }[];
}

let lib: Promise<PlacesLib> | null = null;

function chargerPlaces(): Promise<PlacesLib> {
  if (lib) return lib;
  lib = new Promise((resolve, reject) => {
    const w = window as unknown as { google?: { maps: { importLibrary(n: string): Promise<unknown> } }; __mmPlaces?: () => void };
    w.__mmPlaces = () => w.google!.maps.importLibrary('places').then((l) => resolve(l as PlacesLib), reject);
    const s = document.createElement('script');
    s.src = `https://maps.googleapis.com/maps/api/js?key=${encodeURIComponent(CLE ?? '')}&v=weekly&language=fr&region=FR&loading=async&callback=__mmPlaces`;
    s.async = true;
    s.onerror = () => { lib = null; reject(new Error('Google Maps ne répond pas')); };
    document.head.appendChild(s);
  });
  return lib;
}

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

export async function rechercherGoogle(texte: string): Promise<Lieu[]> {
  if (texte.trim().length < 2) return [];
  const { Place } = await chargerPlaces();
  const { places } = await Place.searchByText({
    textQuery: texte,
    fields: ['id', 'displayName', 'formattedAddress', 'rating', 'userRatingCount', 'types', 'addressComponents'],
    includedType: 'restaurant',
    locationBias: { center: { lat: 48.8566, lng: 2.3522 }, radius: 20000 },
    language: 'fr',
    maxResultCount: 8
  });
  return places.map((p) => {
    const comp = (t: string) => p.addressComponents?.find((c) => c.types.includes(t))?.longText;
    const ville = comp('locality') ?? null;
    return {
      placeId: p.id,
      nom: p.displayName ?? '',
      adresse: p.formattedAddress ?? '',
      ville,
      quartier: quartierParis(comp('postal_code')) ?? ville,
      regime: regimeGoogle(p.types),
      noteGoogle: p.rating ? { note: p.rating, avis: p.userRatingCount ?? undefined } : undefined
    };
  });
}
