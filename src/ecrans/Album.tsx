import { useState } from 'react';
import { jourMois } from '../domain/regles';
import { EtatVide, Icone } from '../ds';
import { aller, useApp } from '../lib/app';
import { useAlbum } from '../lib/useAlbum';
import { Visionneuse } from './Sortie';

/** L'album : toutes vos photos, sortie par sortie. */
export function Album() {
  const { profils } = useApp();
  const { pages, recharger } = useAlbum();
  const [ouverte, setOuverte] = useState<{ page: number; id: string } | null>(null);
  const retour = () => (history.length > 1 ? history.back() : aller('moi'));

  return (
    <main className="ecran">
      <div className="flex items-center gap-(--space-3)">
        <button type="button" aria-label="Retour" className="bouton-rond" onClick={retour}>
          <Icone nom="arrow-left" taille={22} />
        </button>
        <h1 className="titre-2">L'album</h1>
      </div>
      {pages === null ? null : pages.length === 0 ? (
        <EtatVide titre="Pas encore de photos" texte="Celles prises en notant arriveront ici." image="merde-en-attente" />
      ) : pages.map((pg, n) => (
        <section key={pg.sortie.id} className="flex flex-col gap-(--space-2)">
          <button type="button" className="flex items-baseline justify-between gap-(--space-2) text-left"
            onClick={() => pg.resto && aller(`resto/${pg.resto.id}`)}>
            <h2 className="titre-4 une-ligne min-w-0">{pg.resto?.nom ?? 'Resto'}</h2>
            <span className="legende flex-none text-(--ink-muted)">{jourMois(pg.sortie.date)}</span>
          </button>
          <div className="grid grid-cols-3 gap-(--space-1)">
            {pg.photos.map((p) => (
              <button key={p.id} type="button" aria-label="Voir en grand" onClick={() => setOuverte({ page: n, id: p.id })}>
                <img src={p.url} alt="" loading="lazy" className="aspect-square w-full rounded-(--radius-sm) object-cover" />
              </button>
            ))}
          </div>
        </section>
      ))}
      {ouverte && pages && (
        <Visionneuse photos={pages[ouverte.page].photos} depart={ouverte.id} profils={profils}
          legende={() => pages[ouverte.page].resto?.nom} onFermer={() => setOuverte(null)} recharger={recharger} />
      )}
    </main>
  );
}
