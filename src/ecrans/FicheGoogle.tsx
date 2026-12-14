import { useEffect, useRef, useState } from 'react';
import type { InfosGoogle } from '../data';
import { chargerGoogle, placesDisponible } from '../data/places';
import { Bouton } from '../ds';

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

/** Lundi = 0, comme les horaires Google. Jour pris à Paris. */
function jourParis(): number {
  const nom = new Intl.DateTimeFormat('en-GB', { weekday: 'short', timeZone: 'Europe/Paris' }).format(new Date());
  return ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'].indexOf(nom);
}

/**
 * Horaires (aujourd'hui, la semaine sur demande) et bouton Réserver.
 * Google ne donne pas de lien de réservation : on ouvre le site du resto, sinon on appelle, sinon sa fiche Maps.
 */
export function Ouverture({ infos }: { infos: InfosGoogle }) {
  const [semaine, setSemaine] = useState(false);
  const { horaires, site, telephone, lienMaps } = infos;
  const reserver = site ? () => window.open(site, '_blank', 'noopener,noreferrer')
    : telephone ? () => { location.href = `tel:${telephone.replace(/\s/g, '')}`; }
    : lienMaps ? () => window.open(lienMaps, '_blank', 'noopener,noreferrer')
    : null;
  if (!horaires && !reserver) return null;
  const jour = jourParis();

  return (
    <section className="flex flex-col gap-(--space-3)">
      <h2 className="titre-4">Horaires</h2>
      {horaires && (
        <div className="flex flex-col gap-(--space-1)">
          {semaine
            ? horaires.map((h, n) => <p key={n} className={n === jour ? 'corps-fort' : 'corps'}>{h}</p>)
            : horaires[jour] && <p className="corps-fort">{horaires[jour].replace(/^[^:]+ :/, "Aujourd'hui :")}</p>}
          <button type="button" className="legende self-start text-(--ink-muted) underline" aria-expanded={semaine}
            onClick={() => setSemaine(!semaine)}>
            {semaine ? 'Masquer la semaine' : 'Toute la semaine'}
          </button>
        </div>
      )}
      {reserver && <Bouton variante="secondaire" pleineLargeur onClick={reserver}>Réserver</Bouton>}
    </section>
  );
}
