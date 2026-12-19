import { useEffect, useState } from 'react';
import type { Photo, Resto, Sortie } from '../data/types';
import { useApp } from './app';

export interface PageAlbum { sortie: Sortie; resto: Resto | undefined; photos: Photo[] }

/** Toutes les photos de la bande, sortie par sortie, de la plus récente à la plus ancienne. */
export function useAlbum(): { pages: PageAlbum[] | null; recharger: () => Promise<void> } {
  const { store, restos } = useApp();
  const [pages, setPages] = useState<PageAlbum[] | null>(null);
  const [tour, setTour] = useState(0);
  useEffect(() => {
    let actif = true;
    void store.sorties().then((sorties) => Promise.all(sorties.map(async (s) => ({
      sortie: s, resto: restos.find((r) => r.id === s.restaurantId),
      photos: (await store.photos(s.id).catch(() => [] as Photo[])).filter((p) => !p.enAttente)
    })))).then((l) => {
      if (actif) setPages(l.filter((x) => x.photos.length > 0).sort((a, b) => b.sortie.date.localeCompare(a.sortie.date)));
    }).catch(() => { if (actif) setPages([]); });
    return () => { actif = false; };
  }, [store, restos, tour]);
  return { pages, recharger: async () => setTour((t) => t + 1) };
}
