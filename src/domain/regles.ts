// Règles produit du cadrage, sans dépendance à l'interface ni à la base.
// Tout ce qui est ici est calculé, jamais stocké.

export const CRITERES = ['plats', 'originalite', 'ambiance', 'service', 'localisation', 'prix'] as const;
export type CritereNom = (typeof CRITERES)[number];
export const FACULTATIFS: readonly CritereNom[] = ['localisation'];
export const OBLIGATOIRES = CRITERES.filter((c) => !FACULTATIFS.includes(c));

export const LIBELLES: Record<CritereNom, string> = {
  plats: 'les plats',
  originalite: "l'originalité",
  ambiance: "l'ambiance",
  service: 'le service',
  localisation: 'la localisation',
  prix: 'le rapport qualité/prix'
};

export type Criteres = Partial<Record<CritereNom, number | null>>;

export const estNote = (v: number | null | undefined): v is number =>
  typeof v === 'number' && v >= 1 && v <= 10;

/** Critères remplis, localisation comprise. */
export function criteresRemplis(c: Criteres): CritereNom[] {
  return CRITERES.filter((k) => estNote(c[k]));
}

/** Critères obligatoires encore vides. */
export function criteresManquants(c: Criteres): CritereNom[] {
  return OBLIGATOIRES.filter((k) => !estNote(c[k]));
}

export const peutValider = (c: Criteres) => criteresManquants(c).length === 0;

/** « Il manque le service », « Il manque le service et le rapport qualité/prix », « Il manque 3 critères ». */
export function phraseManquants(c: Criteres): string | null {
  const m = criteresManquants(c).map((k) => LIBELLES[k]);
  if (m.length === 0) return null;
  if (m.length === 1) return `Il manque ${m[0]}`;
  if (m.length === 2) return `Il manque ${m[0]} et ${m[1]}`;
  return `Il manque ${m.length} critères`;
}

const arrondi = (n: number) => Math.round(n * 10) / 10;

/** Note individuelle : moyenne des critères notés (5 ou 6). */
export function noteIndividuelle(c: Criteres | null | undefined): number | null {
  const m = moyenne(c);
  return m === null ? null : arrondi(m);
}

function moyenne(c: Criteres | null | undefined): number | null {
  if (!c) return null;
  const v = criteresRemplis(c).map((k) => c[k] as number);
  if (v.length === 0) return null;
  return v.reduce((a, b) => a + b, 0) / v.length;
}

/** Note du resto : moyenne des notes individuelles connues (non arrondies, comme l'écran de révélation). */
export function noteResto(notes: (Criteres | null | undefined)[]): number | null {
  const v = notes.map(moyenne).filter((n): n is number => n !== null);
  if (v.length === 0) return null;
  return arrondi(v.reduce((a, b) => a + b, 0) / v.length);
}

export type DistinctionType = 'couronne' | 'coup-de-coeur' | 'a-fuir';

/** Plus de 8 : coup de cœur. Moins de 4 : à fuir. 10 : couronne. */
export function distinction(note: number | null): DistinctionType | null {
  if (note === null) return null;
  if (note >= 10) return 'couronne';
  if (note > 8) return 'coup-de-coeur';
  if (note < 4) return 'a-fuir';
  return null;
}

export type Humeur = 'bof-bof' | 'moyen' | 'content' | 'extase';

/** Moins de 4 : bof bof. 4 à moins de 6 : moyen. 6 à 8 : content. Plus de 8 : extase. */
export function humeur(note: number): Humeur {
  if (note < 4) return 'bof-bof';
  if (note < 6) return 'moyen';
  if (note <= 8) return 'content';
  return 'extase';
}

/** Où en est chacune sur une sortie. Ne contient aucune valeur de note. */
export interface StatutNote {
  userId: string;
  nbCriteres: number;
  validee: boolean;
}

export interface EtatRevelation {
  /** Les 3 ont validé. */
  complete: boolean;
  /** Ce que je vois : les notes sont révélées pour moi. */
  revelee: boolean;
  /** Le bouton de révélation est proposé (« Révéler les notes », ou « quand même » s'il en manque une). */
  peutRevelerQuandMeme: boolean;
  /** Celles qui n'ont pas encore validé. */
  manquantes: string[];
  /** Ma note validée se modifie encore : la sortie n'est pas révélée. Même règle en base (0015, 0016). */
  peutModifierMaNote: boolean;
}

/**
 * Révélation : jamais automatique, même quand les 3 ont validé. Une qui a validé appuie sur le bouton,
 * dès que 2 sur 3 ont validé (« Révéler quand même » s'il en manque une). Même règle en base (0016).
 * Celle qui n'a pas noté ne voit rien tant qu'elle n'a pas validé.
 */
export function etatRevelation(
  moi: string,
  membres: string[],
  statuts: StatutNote[],
  reveleeLe: string | null
): EtatRevelation {
  const validees = new Set(statuts.filter((s) => s.validee).map((s) => s.userId));
  const manquantes = membres.filter((m) => !validees.has(m));
  const complete = manquantes.length === 0;
  const moiValidee = validees.has(moi);
  return {
    complete,
    revelee: moiValidee && reveleeLe !== null,
    peutRevelerQuandMeme: moiValidee && reveleeLe === null && validees.size >= membres.length - 1,
    manquantes,
    peutModifierMaNote: moiValidee && reveleeLe === null
  };
}

/** Date du jour au format AAAA-MM-JJ, à l'heure de Paris. */
export function aujourdhui(maintenant = new Date()): string {
  return new Intl.DateTimeFormat('en-CA', { timeZone: 'Europe/Paris' }).format(maintenant);
}

const dateLocale = (iso: string) => new Date(`${iso}T12:00:00Z`);

/** « dimanche » */
export const jourSemaine = (iso: string) =>
  new Intl.DateTimeFormat('fr-FR', { weekday: 'long', timeZone: 'UTC' }).format(dateLocale(iso));

/** « 13 décembre » */
export const jourMois = (iso: string) =>
  new Intl.DateTimeFormat('fr-FR', { day: 'numeric', month: 'long', timeZone: 'UTC' }).format(dateLocale(iso));

/** { jour: '13', mois: 'déc.' } */
export function pastilleDate(iso: string) {
  const d = dateLocale(iso);
  return {
    jour: String(d.getUTCDate()),
    mois: new Intl.DateTimeFormat('fr-FR', { month: 'short', timeZone: 'UTC' }).format(d)
  };
}

/** « Emma, Mélanie et DD » */
export function listePrenoms(prenoms: string[]): string {
  if (prenoms.length <= 1) return prenoms.join('');
  return `${prenoms.slice(0, -1).join(', ')} et ${prenoms[prenoms.length - 1]}`;
}

/** Initiale d'un nom de resto, sans l'article. */
export const initiale = (nom: string) => nom.replace(/^(Les |Le |La |L['’])/i, '').charAt(0).toUpperCase();

/** Un resto ne peut être retiré de la liste que s'il n'a jamais été testé. */
export const peutRetirer = (restaurantId: string, sorties: { restaurantId: string }[]) =>
  !sorties.some((s) => s.restaurantId === restaurantId);

/** Une sortie se corrige (date) ou se supprime tant qu'aucune note n'est validée. Même règle en base (0009). */
export const peutCorrigerSortie = (statuts: { validee: boolean }[]) => !statuts.some((s) => s.validee);

/** Le « pourquoi » d'un resto appartient à celle qui l'a proposé. Cuisine et régime : n'importe laquelle. */
export const peutChangerPourquoi = (resto: { ajoutePar: string }, moi: string) => resto.ajoutePar === moi;

/** On ne supprime que ses propres photos. */
export const peutSupprimerPhoto = (photo: { userId: string; enAttente?: boolean }, moi: string) => photo.userId === moi && !photo.enAttente;

/** Classement des restos testés : du meilleur au pire, puis du plus récent au plus ancien. */
export function classer<T extends { note: number; date: string }>(restos: T[]): T[] {
  return [...restos].sort((a, b) => b.note - a.note || b.date.localeCompare(a.date));
}

/**
 * Podium : place (1 à 3) des restos les mieux notés, comparés à la note affichée (au dixième).
 * Ex aequo à la même place (9,2 · 9,2 · 8,7 → 1, 1, 3). Rien tant qu'il y a moins de 3 restos notés.
 * Règle d'affichage seulement : rien à faire respecter côté base.
 */
export function podium(restos: { id: string; note: number }[]): Map<string, 1 | 2 | 3> {
  const places = new Map<string, 1 | 2 | 3>();
  if (restos.length < 3) return places;
  const arrondi = (n: number) => Math.round(n * 10);
  const tries = [...restos].sort((a, b) => b.note - a.note);
  tries.forEach((r) => {
    const place = tries.findIndex((x) => arrondi(x.note) === arrondi(r.note)) + 1;
    if (place <= 3) places.set(r.id, place as 1 | 2 | 3);
  });
  return places;
}

/** Coup de cœur au sens des filtres : coup de cœur ou couronne. */
export const estCoupDeCoeur = (note: number | null) => {
  const d = distinction(note);
  return d === 'coup-de-coeur' || d === 'couronne';
};

/** Une sortie a lieu aujourd'hui, ou c'est un souvenir : jamais dans le futur. */
export const dateDeSortiePossible = (date: string, maintenant = new Date()) =>
  /^\d{4}-\d{2}-\d{2}$/.test(date) && date <= aujourdhui(maintenant);

// ─── Profil ──────────────────────────────────────────────────────────────────

/** Mêmes limites qu'en base (migration 0010). */
export const LIMITES_PROFIL = { surnom: 40, platTotem: 60, sansMoi: 8, motSansMoi: 30 } as const;

/** « Sans moi » propres : sans espaces en trop, sans doublon (casse et accents ignorés), 8 au plus. */
export function nettoyerSansMoi(mots: string[]): string[] {
  const vus = new Set<string>();
  const res: string[] = [];
  for (const m of mots) {
    const propre = m.trim().replace(/\s+/g, ' ').slice(0, LIMITES_PROFIL.motSansMoi);
    const cle = sansAccents(propre);
    if (!propre || vus.has(cle)) continue;
    vus.add(cle);
    res.push(propre);
  }
  return res.slice(0, LIMITES_PROFIL.sansMoi);
}

const sansAccents = (t: string) => t.normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase();
