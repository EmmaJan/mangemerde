// Coordonnées des lieux gardées sur le téléphone (30 jours au plus, ce que Google autorise),
// pour que la carte reste utilisable quand Google refuse les requêtes (quota).
// Exception voulue à « tout se recharge à l'affichage » : rien ne va en base, seul le place_id y est stocké.
const CLE = 'mangemerde-coords';
const DUREE = 30 * 24 * 3600 * 1000;

type Coords = Record<string, { lat: number; lng: number; t: number }>;

function lire(): Coords {
  try {
    const c = JSON.parse(localStorage.getItem(CLE) ?? '{}') as Coords;
    const limite = Date.now() - DUREE;
    return Object.fromEntries(Object.entries(c).filter(([, v]) => v.t > limite));
  } catch { return {}; }
}

export function retenirCoords(placeId: string, lat: number, lng: number) {
  try {
    const c = lire();
    c[placeId] = { lat, lng, t: Date.now() };
    localStorage.setItem(CLE, JSON.stringify(c));
  } catch { /* stockage indisponible */ }
}

export function coordsRetenues(placeId: string | null): { lat: number; lng: number } | null {
  if (!placeId) return null;
  const v = lire()[placeId];
  return v ? { lat: v.lat, lng: v.lng } : null;
}
