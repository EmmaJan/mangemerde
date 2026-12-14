import { useEffect, useRef, useState } from 'react';
import { chargerGoogle, placesDisponible } from '../data/places';
import type { DetailsGoogle } from '../data';
import { Bouton, Icone } from '../ds';
import { useApp } from '../lib/app';

/** Détails Google d'un resto, rechargés à chaque ouverture de sa fiche. null tant que rien n'est arrivé. */
export function useDetails(placeId: string | null | undefined): DetailsGoogle | null {
  const { store } = useApp();
  const [details, setDetails] = useState<DetailsGoogle | null>(null);
  useEffect(() => {
    if (!placeId) return;
    let actif = true;
    store.details(placeId).then((d) => { if (actif) setDetails(d); }).catch(() => undefined);
    return () => { actif = false; };
  }, [placeId, store]);
  return details;
}

const ouvrir = (url: string) => window.open(url, '_blank', 'noopener,noreferrer');

/** Lundi = 0, comme les horaires Google. Jour pris à Paris. */
function jourParis(): number {
  const nom = new Intl.DateTimeFormat('en-GB', { weekday: 'short', timeZone: 'Europe/Paris' }).format(new Date());
  return ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'].indexOf(nom);
}

/** Photos Google en bande qui défile ; la première est déjà en haut de la fiche. Toucher ouvre en grand. */
export function PhotosGoogle({ photos }: { photos: DetailsGoogle['photos'] }) {
  const [ouverte, setOuverte] = useState<number | null>(null);
  const autres = photos.slice(1);
  if (autres.length === 0) return null;
  const grande = ouverte === null ? null : autres[ouverte];

  return (
    <section className="flex flex-col gap-(--space-2)">
      <h2 className="titre-4">Photos</h2>
      <ul className="-mx-(--space-4) flex snap-x gap-(--space-2) overflow-x-auto px-(--space-4) pb-1">
        {autres.map((p, n) => (
          <li key={p.url} className="shrink-0 snap-start">
            <button type="button" onClick={() => setOuverte(n)} aria-label={`Agrandir la photo ${n + 2}`}
              className="block h-32 w-32 overflow-hidden rounded-(--radius-lg) bg-(--surface-container)">
              <img src={p.url} alt="" loading="lazy" className="h-full w-full object-cover" />
            </button>
          </li>
        ))}
      </ul>
      {grande && (
        <div role="dialog" aria-modal="true" aria-label="Photo"
          className="fixed inset-0 z-50 flex flex-col justify-center gap-(--space-3) bg-(--ink) px-(--space-4)"
          onClick={() => setOuverte(null)}>
          <img src={grande.url} alt="" className="max-h-[75vh] w-full rounded-(--radius-lg) object-contain" />
          <div className="flex items-center justify-between gap-(--space-3)">
            {grande.credit
              ? <p className="micro text-(--surface-raised)">Photo : {grande.credit}</p>
              : <span />}
            <button type="button" aria-label="Fermer" className="bouton-rond bg-(--surface-raised)!" onClick={() => setOuverte(null)}>
              <Icone nom="x" taille={22} />
            </button>
          </div>
        </div>
      )}
    </section>
  );
}

/** Aujourd'hui en un coup d'œil (la semaine sur demande), adresse et liens. */
export function PratiqueGoogle({ details, adresse }: { details: DetailsGoogle; adresse?: string }) {
  const [semaine, setSemaine] = useState(false);
  const jour = jourParis();
  const horaires = details.horaires;
  const liens = details.site || details.lienMaps || details.telephone;
  if (!horaires && !adresse && !liens) return null;

  return (
    <section className="flex flex-col gap-(--space-3)">
      <h2 className="titre-4">Infos pratiques</h2>
      {horaires && (
        <div className="flex flex-col">
          {(semaine ? horaires : [horaires[jour]]).filter(Boolean).map((h, n) => (
            <p key={n} className={semaine && n !== jour ? 'corps' : 'corps-fort'}>{semaine ? h : h.replace(/^[^:]+ :/, "Aujourd'hui :")}</p>
          ))}
          <button type="button" className="legende self-start text-(--ink-muted) underline" onClick={() => setSemaine(!semaine)} aria-expanded={semaine}>
            {semaine ? 'Masquer la semaine' : 'Toute la semaine'}
          </button>
        </div>
      )}
      {adresse && <p className="corps">{adresse}</p>}
      {liens && (
        <div className="flex flex-col gap-(--space-2)">
          <div className="grid grid-cols-2 gap-(--space-2)">
            {details.site && <Bouton variante="secondaire" pleineLargeur onClick={() => ouvrir(details.site!)}>Site</Bouton>}
            {details.lienMaps && <Bouton variante="secondaire" pleineLargeur onClick={() => ouvrir(details.lienMaps!)}>Maps</Bouton>}
          </div>
          {details.telephone && <Bouton variante="discret" pleineLargeur onClick={() => { location.href = `tel:${details.telephone!.replace(/\s/g, '')}`; }}>Appeler</Bouton>}
        </div>
      )}
      <p className="micro text-(--ink-muted)">Infos et photos fournies par Google</p>
    </section>
  );
}

/**
 * Photos par le composant officiel de Google (Places UI Kit).
 * Ton projet Google est européen : l'API ne renvoie plus photos ni avis, seul ce composant les affiche.
 */
export function VitrineGoogle({ placeId }: { placeId: string }) {
  const boite = useRef<HTMLDivElement>(null);
  const [pret, setPret] = useState(false);
  useEffect(() => {
    // Un place_id n'a que des lettres, chiffres, _ et - : rien d'autre n'entre dans le HTML.
    if (!placesDisponible() || !/^[\w-]{10,300}$/.test(placeId)) return;
    let actif = true;
    void chargerGoogle('places').then(() => {
      if (!actif || !boite.current) return;
      boite.current.innerHTML =
        `<gmp-place-details style="width:100%">` +
        `<gmp-place-details-place-request place="${placeId}"></gmp-place-details-place-request>` +
        `<gmp-place-content-config><gmp-place-media lightbox-preferred></gmp-place-media></gmp-place-content-config>` +
        `</gmp-place-details>`;
      setPret(true);
    }).catch(() => undefined);
    return () => { actif = false; if (boite.current) boite.current.innerHTML = ''; };
  }, [placeId]);

  return (
    <section className="flex flex-col gap-(--space-2)" hidden={!pret}>
      <h2 className="titre-4">Photos</h2>
      <div ref={boite} className="vitrine-google -mx-(--space-4)" />
    </section>
  );
}
