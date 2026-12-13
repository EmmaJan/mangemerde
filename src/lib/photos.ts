// Photos : compressées sur le téléphone (environ 1600 px de large), puis envoyées
// par une file qui garde les fichiers et réessaie quand le réseau revient.
import { createStore, del, entries, set } from 'idb-keyval';
import type { Store } from '../data/types';

const LARGEUR = 1600;
const file = createStore('mangemerde-envois', 'photos');

const TAILLE_MAX_ORIGINAL = 40 * 1024 * 1024;

export async function compresser(fichier: File): Promise<Blob> {
  // Seules les images passent, et pas les fichiers démesurés (ils feraient planter le téléphone).
  if (!fichier.type.startsWith('image/') || fichier.size > TAILLE_MAX_ORIGINAL) throw new Error('Pas une photo');
  const url = URL.createObjectURL(fichier);
  try {
    const img = new Image();
    img.decoding = 'async';
    img.src = url;
    await img.decode();
    const echelle = Math.min(1, LARGEUR / img.naturalWidth);
    const canvas = document.createElement('canvas');
    canvas.width = Math.round(img.naturalWidth * echelle);
    canvas.height = Math.round(img.naturalHeight * echelle);
    canvas.getContext('2d')!.drawImage(img, 0, 0, canvas.width, canvas.height);
    return await new Promise((resolve, reject) =>
      canvas.toBlob((b) => (b ? resolve(b) : reject(new Error('Compression impossible'))), 'image/jpeg', 0.82));
  } finally {
    URL.revokeObjectURL(url);
  }
}

interface Envoi { sortieId: string; blob: Blob; ajoutee: number }

export async function enAttente(sortieId: string): Promise<{ id: string; url: string }[]> {
  const tout = await entries<string, Envoi>(file);
  return tout.filter(([, e]) => e.sortieId === sortieId).map(([id, e]) => ({ id, url: URL.createObjectURL(e.blob) }));
}

let enCours: Promise<void> | null = null;

/** Envoie tout ce qui attend. Ce qui échoue reste dans la file pour la prochaine fois. */
export function viderFile(store: Store): Promise<void> {
  enCours ??= (async () => {
    for (const [id, e] of await entries<string, Envoi>(file)) {
      try {
        await store.envoyerPhoto(e.sortieId, e.blob);
        await del(id, file);
      } catch {
        break; // réseau absent : on réessaiera
      }
    }
  })().finally(() => { enCours = null; });
  return enCours;
}

export async function ajouterPhotos(store: Store, sortieId: string, fichiers: FileList | File[]) {
  for (const f of Array.from(fichiers).slice(0, 10)) {
    // Recompressée en JPEG : les métadonnées (dont la position GPS) disparaissent au passage.
    const blob = await compresser(f).catch(() => null);
    if (!blob) continue;
    await set(crypto.randomUUID(), { sortieId, blob, ajoutee: Date.now() } satisfies Envoi, file);
  }
  await viderFile(store);
}

export function relancerEnvois(store: Store) {
  void viderFile(store);
  window.addEventListener('online', () => void viderFile(store));
}
