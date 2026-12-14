import { useEffect, useRef, useState } from 'react';
import { chargerGoogle, placesDisponible } from '../data/places';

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
