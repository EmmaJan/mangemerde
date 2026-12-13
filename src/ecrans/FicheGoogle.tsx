import { useEffect, useRef, useState } from 'react';
import { chargerGoogle, placesDisponible } from '../data/places';
import type { DetailsGoogle } from '../data';
import { Bouton, Icone, NoteGoogle } from '../ds';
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

/** Note, résumé et quelques avis Google, toujours avec leur source. */
export function AvisGoogle({ details }: { details: DetailsGoogle }) {
  const [ouvert, setOuvert] = useState<number | null>(null);
  if (!details.noteGoogle && !details.resume && details.avis.length === 0) return null;

  return (
    <section className="flex flex-col gap-(--space-3)">
      <div className="flex items-center justify-between gap-(--space-2)">
        <h2 className="titre-4">Sur Google</h2>
        {details.noteGoogle && <NoteGoogle note={details.noteGoogle.note} avis={details.noteGoogle.avis} />}
      </div>
      {details.resume && (
        <div className="flex flex-col gap-(--space-1) rounded-(--radius-lg) bg-(--surface-container) px-(--space-4) py-(--space-3)">
          <p className="corps">{details.resume.texte}</p>
          {details.resume.mention && <p className="micro text-(--ink-muted)">{details.resume.mention}</p>}
        </div>
      )}
      {details.avis.map((a, n) => (
        <article key={n} className="flex flex-col gap-(--space-1)">
          <p className="legende text-(--ink-muted)">
            <span className="corps-fort text-(--ink)">{a.autrice}</span>
            {a.note !== undefined && <> · {a.note}/5</>}
            {a.quand && <> · {a.quand}</>}
          </p>
          <button type="button" className="text-left" onClick={() => setOuvert(ouvert === n ? null : n)}
            aria-expanded={ouvert === n}>
            <p className={`corps ${ouvert === n ? '' : 'line-clamp-4'}`}>{a.texte}</p>
          </button>
        </article>
      ))}
    </section>
  );
}

/** Horaires de la semaine (aujourd'hui en gras), fourchette de prix, téléphone et liens. */
export function PratiqueGoogle({ details, adresse }: { details: DetailsGoogle; adresse?: string }) {
  const aujourdhui = jourParis();
  const liens = details.site || details.lienMaps || details.telephone;
  if (!details.horaires && !details.fourchette && !adresse && !liens) return null;

  return (
    <section className="flex flex-col gap-(--space-3)">
      <h2 className="titre-4">Pratique</h2>
      {details.fourchette && <p className="corps">Compter {details.fourchette} par personne</p>}
      {adresse && <p className="corps">{adresse}</p>}
      {details.horaires && (
        <ul className="flex flex-col">
          {details.horaires.map((h, n) => (
            <li key={n} className={n === aujourdhui ? 'corps-fort' : 'corps'}>{h}</li>
          ))}
        </ul>
      )}
      {liens && (
        <div className="flex flex-col gap-(--space-2)">
          {details.site && <Bouton variante="secondaire" pleineLargeur onClick={() => ouvrir(details.site!)}>Site du resto</Bouton>}
          {details.lienMaps && <Bouton variante="secondaire" pleineLargeur icone="map-trifold" onClick={() => ouvrir(details.lienMaps!)}>Voir sur Google Maps</Bouton>}
          {details.telephone && <Bouton variante="discret" pleineLargeur onClick={() => { location.href = `tel:${details.telephone!.replace(/\s/g, '')}`; }}>Appeler le {details.telephone}</Bouton>}
        </div>
      )}
      <p className="legende text-(--ink-muted)">Infos fournies par Google</p>
    </section>
  );
}

/**
 * Photos et avis par le composant officiel de Google (Places UI Kit).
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
        `<gmp-place-content-config><gmp-place-media lightbox-preferred></gmp-place-media><gmp-place-reviews></gmp-place-reviews></gmp-place-content-config>` +
        `</gmp-place-details>`;
      setPret(true);
    }).catch(() => undefined);
    return () => { actif = false; if (boite.current) boite.current.innerHTML = ''; };
  }, [placeId]);

  return (
    <section className="flex flex-col gap-(--space-2)" hidden={!pret}>
      <h2 className="titre-4">Photos et avis</h2>
      <div ref={boite} className="vitrine-google -mx-(--space-4)" />
    </section>
  );
}
