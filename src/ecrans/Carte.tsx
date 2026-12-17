import { useEffect, useMemo, useRef, useState } from 'react';
import { createRoot, type Root } from 'react-dom/client';
import type { Resto } from '../data';
import { chargerGoogle, placesDisponible } from '../data/places';
import { asset, EtatVide, Filtres, Icone, liensVelo, Mascotte, NoteChiffre, RepereCarte } from '../ds';
import { Logo } from './Logo';
import { aller, useApp } from '../lib/app';
import { infosDe, useInfos } from '../lib/useInfos';
import { useNotesGroupe } from '../lib/useNotesGroupe';

const TESTES = 'Testés';
const A_TESTER = 'À tester';
const OUVERT = 'Ouvert maintenant';
// Un Map ID Google est nécessaire pour les repères personnalisés. DEMO_MAP_ID suffit pour essayer.
const MAP_ID = (import.meta.env.VITE_GOOGLE_MAP_ID as string | undefined) || 'DEMO_MAP_ID';
const PARIS = { lat: 48.8566, lng: 2.3522 };

interface Point { resto: Resto; lat: number; lng: number; note: number | null; teste: boolean; ouvert: boolean; adresse?: string }

interface CarteGoogle {
  fitBounds(b: unknown, marge?: number): void;
  setCenter(c: { lat: number; lng: number }): void;
  setZoom(z: number): void;
  addListener(e: string, f: () => void): void;
}
interface Repere { map: CarteGoogle | null; addListener(e: string, f: () => void): void }
interface LibMaps { Map: new (el: HTMLElement, o: object) => CarteGoogle }
interface LibMarker { AdvancedMarkerElement: new (o: object) => Repere }
interface LibCore { LatLngBounds: new () => { extend(p: { lat: number; lng: number }): void } }

/** Retire des repères. Leurs racines React se démontent après le rendu en cours, comme React le demande. */
function retirer(liste: { repere: Repere; racine: Root }[]) {
  for (const { repere } of liste) repere.map = null;
  setTimeout(() => { for (const { racine } of liste) racine.unmount(); });
}

/** La carte des restos : testés avec leur note, à tester avec un marque-page. */
export function Carte() {
  if (!placesDisponible()) {
    return (
      <main className="ecran avec-onglets">
        <Logo />
        <h1 className="titre-1">Carte</h1>
        <EtatVide titre="Pas de carte en démo" texte="Elle s'affiche dès que la clé Google Maps est branchée." />
      </main>
    );
  }
  return <CarteGoogleMaps />;
}

function CarteGoogleMaps() {
  const { restos, sorties, moi } = useApp();
  const { infos, pret } = useInfos(restos);
  const notes = useNotesGroupe();
  const [actifs, setActifs] = useState<string[]>([TESTES, A_TESTER]);
  const [choisi, setChoisi] = useState<string | null>(null);
  const [erreur, setErreur] = useState(false);
  const div = useRef<HTMLDivElement>(null);
  const carte = useRef<{ map: CarteGoogle; libs: [LibMarker, LibCore] } | null>(null);
  const reperes = useRef<{ repere: Repere; racine: Root }[]>([]);
  const cadree = useRef(false);
  const [prete, setPrete] = useState(false);

  const testes = new Set(sorties.map((s) => s.restaurantId));
  const points: Point[] = useMemo(() => restos.flatMap((r) => {
    const i = infosDe(infos, r);
    if (i.lat == null || i.lng == null || i.ouverture === 'definitif') return [];
    return [{ resto: r, lat: i.lat, lng: i.lng, adresse: i.adresse, note: notes?.[r.id]?.note ?? null, teste: testes.has(r.id), ouvert: i.ouverture === 'ouvert' }];
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }), [restos, infos, notes, sorties]);

  const visibles = points.filter((p) =>
    (p.teste ? actifs.includes(TESTES) : actifs.includes(A_TESTER)) && (!actifs.includes(OUVERT) || p.ouvert));

  // La carte, une fois.
  useEffect(() => {
    let actif = true;
    Promise.all([chargerGoogle<LibMaps>('maps'), chargerGoogle<LibMarker>('marker'), chargerGoogle<LibCore>('core')])
      .then(([maps, marker, core]) => {
        if (!actif || !div.current) return;
        const map = new maps.Map(div.current, {
          center: PARIS, zoom: 12, mapId: MAP_ID, disableDefaultUI: true, clickableIcons: false, gestureHandling: 'greedy'
        });
        map.addListener('click', () => setChoisi(null));
        carte.current = { map, libs: [marker, core] };
        setPrete(true);
      })
      .catch(() => { if (actif) setErreur(true); });
    return () => { actif = false; };
  }, []);

  // Les repères, à chaque changement de filtre ou de données.
  const cle = visibles.map((p) => `${p.resto.id}:${p.note ?? ''}`).join('|');
  useEffect(() => {
    const c = carte.current;
    if (!prete || !c) return;
    const [{ AdvancedMarkerElement }, { LatLngBounds }] = c.libs;
    retirer(reperes.current);
    reperes.current = visibles.map((p) => {
      const el = document.createElement('div');
      const racine = createRoot(el);
      racine.render(<RepereCarte statut={p.teste ? 'teste' : 'a-tester'} note={p.note ?? undefined} nom={p.resto.nom} />);
      const repere = new AdvancedMarkerElement({ map: c.map, position: { lat: p.lat, lng: p.lng }, content: el, title: p.resto.nom, gmpClickable: true });
      repere.addListener('click', () => setChoisi(p.resto.id));
      return { repere, racine };
    });
    if (!cadree.current && pret && visibles.length > 0) {
      cadree.current = true;
      if (visibles.length === 1) { c.map.setCenter(visibles[0]); c.map.setZoom(15); }
      else {
        const b = new LatLngBounds();
        visibles.forEach((p) => b.extend(p));
        c.map.fitBounds(b, 64);
      }
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [prete, cle, pret]);

  useEffect(() => () => retirer(reperes.current), []);

  const p = visibles.find((x) => x.resto.id === choisi);
  const lien = p ? liensVelo({ nom: p.resto.nom, adresse: p.adresse, placeId: p.resto.googlePlaceId ?? undefined, lat: p.lat, lng: p.lng })[moi.appVelo ?? 'google'] : null;

  return (
    <main className="fixed inset-0 mx-auto max-w-[480px]">
      <div ref={div} className="absolute inset-0 bg-(--surface-container)" aria-label="Carte des restos" />
      <div className="absolute inset-x-0 top-0 flex flex-col items-start gap-(--space-2) px-(--space-4) pt-[calc(var(--space-4)+env(safe-area-inset-top))]">
        {/* Sur la carte plein écran, le logo est posé sur une pastille pour rester lisible. */}
        <span className="rounded-(--radius-pill) bg-(--surface-raised) px-(--space-3) py-(--space-2) shadow-(--shadow-2)">
          <img src={asset('principal-rouge')} alt="MangeMerde" className="h-6 w-auto" />
        </span>
        <Filtres options={[TESTES, A_TESTER, OUVERT]} actifs={actifs} onChange={setActifs} />
      </div>
      {erreur && (
        <div className="absolute inset-x-(--space-4) top-1/3">
          <EtatVide titre="Carte indisponible" texte="Google Maps ne répond pas. Vérifie le réseau." />
        </div>
      )}
      {p && (
        <div className="absolute inset-x-(--space-4) bottom-[calc(96px+max(var(--space-4),env(safe-area-inset-bottom)))] flex items-center gap-(--space-3) rounded-(--radius-xl) bg-(--surface-raised) p-(--space-3) shadow-(--shadow-2)">
          <button type="button" className="flex min-w-0 flex-1 items-center gap-(--space-3) text-left" onClick={() => aller(`resto/${p.resto.id}`)}>
            {p.note != null && <Mascotte note={p.note} taille={48} alt="" />}
            <span className="flex min-w-0 flex-col">
              <span className="corps-fort une-ligne">{p.resto.nom}</span>
              <span className="legende une-ligne text-(--ink-muted)">{p.resto.quartier ?? (p.teste ? 'Testé' : 'À tester')}</span>
            </span>
            {p.note != null && <NoteChiffre valeur={p.note} taille="m" surDix={false} />}
          </button>
          {lien && (
            <a href={lien} target="_blank" rel="noopener noreferrer" aria-label={`Y aller à vélo : ${p.resto.nom}`}
              className="bouton-rond bg-(--brand)! text-(--on-action)!">
              <Icone nom="bicycle" taille={24} />
            </a>
          )}
        </div>
      )}
    </main>
  );
}
