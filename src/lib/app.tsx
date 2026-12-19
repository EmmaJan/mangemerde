import { createContext, useCallback, useContext, useEffect, useState } from 'react';
import { store } from '../data';
import type { Profil, Resto, Sortie, Store } from '../data';
import { aujourdhui } from '../domain/regles';

// ─── Navigation : des routes en #/…, qui marchent telles quelles dans une PWA ──

export type Route =
  | { ecran: 'onglet'; onglet: 'a-tester' | 'restos' | 'carte' | 'moi' }
  | { ecran: 'a-table' }
  | { ecran: 'ajouter' }
  | { ecran: 'resto'; id: string }
  | { ecran: 'souvenirs' }
  | { ecran: 'souvenir' }
  | { ecran: 'sortie'; id: string }
  | { ecran: 'noter'; id: string }
  | { ecran: 'cabine' }
  | { ecran: 'copine'; id: string }
  | { ecran: 'album' };

export function lireRoute(hash = location.hash): Route {
  const p = hash.replace(/^#\/?/, '').split('/').filter(Boolean);
  if (p[0] === 'a-table') return { ecran: 'a-table' };
  if (p[0] === 'cabine') return { ecran: 'cabine' };
  if (p[0] === 'album') return { ecran: 'album' };
  if (p[0] === 'copine' && p[1]) return { ecran: 'copine', id: p[1] };
  if (p[0] === 'ajouter') return { ecran: 'ajouter' };
  if (p[0] === 'resto' && p[1]) return { ecran: 'resto', id: p[1] };
  if (p[0] === 'souvenirs') return { ecran: 'souvenirs' };
  if (p[0] === 'souvenir') return { ecran: 'souvenir' };
  if (p[0] === 'sortie' && p[1]) return p[2] === 'noter' ? { ecran: 'noter', id: p[1] } : { ecran: 'sortie', id: p[1] };
  if (p[0] === 'restos' || p[0] === 'carte' || p[0] === 'moi') return { ecran: 'onglet', onglet: p[0] };
  return { ecran: 'onglet', onglet: 'a-tester' };
}

export function aller(chemin: string, remplacer = false) {
  const h = `#/${chemin.replace(/^\//, '')}`;
  if (remplacer) history.replaceState(null, '', h);
  else history.pushState(null, '', h);
  window.dispatchEvent(new HashChangeEvent('hashchange'));
}

export function useRoute(): Route {
  const [r, setR] = useState(lireRoute);
  useEffect(() => {
    const maj = () => { setR(lireRoute()); window.scrollTo(0, 0); };
    window.addEventListener('hashchange', maj);
    window.addEventListener('popstate', maj);
    return () => { window.removeEventListener('hashchange', maj); window.removeEventListener('popstate', maj); };
  }, []);
  return r;
}

// ─── Données partagées par tous les écrans ───────────────────────────────────

interface Contexte {
  store: Store;
  moi: Profil;
  profils: Profil[];
  restos: Resto[];
  sorties: Sortie[];
  /** Sorties où ma note manque encore. */
  aNoter: Sortie[];
  recharger: () => Promise<void>;
  deconnecter: () => Promise<void>;
}

const Ctx = createContext<Contexte | null>(null);

export function useApp(): Contexte {
  const c = useContext(Ctx);
  if (!c) throw new Error('useApp hors de AppProvider');
  return c;
}

export function AppProvider({ moiId, onDeconnexion, children }: { moiId: string; onDeconnexion: () => void; children: React.ReactNode }) {
  const [etat, setEtat] = useState<Omit<Contexte, 'store' | 'recharger' | 'deconnecter'> | null>(null);
  const [erreur, setErreur] = useState<string | null>(null);

  const recharger = useCallback(async () => {
    try {
      const [profils, restos, sorties] = await Promise.all([store.profils(), store.restos(), store.sorties()]);
      const moi = profils.find((p) => p.id === moiId);
      if (!moi) throw new Error("Ton compte n'est pas encore dans le groupe.");
      const statuts = await Promise.all(sorties.map((s) => store.statuts(s.restaurantId)));
      const aNoter = sorties.filter((_, i) => !statuts[i].some((st) => st.userId === moiId && st.validee));
      setEtat({ moi, profils, restos, sorties, aNoter });
      setErreur(null);
    } catch (e) {
      setErreur((e as Error).message);
    }
  }, [moiId]);

  useEffect(() => {
    void recharger();
    const auRetour = () => { if (document.visibilityState === 'visible') void recharger(); };
    document.addEventListener('visibilitychange', auRetour);
    return () => document.removeEventListener('visibilitychange', auRetour);
  }, [recharger]);

  const deconnecter = useCallback(async () => {
    await store.deconnexion();
    onDeconnexion();
  }, [onDeconnexion]);

  if (erreur && !etat) return <ErreurPleinEcran message={erreur} onReessayer={recharger} />;
  if (!etat) return null;
  return <Ctx.Provider value={{ ...etat, store, recharger, deconnecter }}>{children}</Ctx.Provider>;
}

function ErreurPleinEcran({ message, onReessayer }: { message: string; onReessayer: () => void }) {
  return (
    <main className="ecran justify-center">
      <p className="corps">{message}</p>
      <button type="button" className="corps-fort text-(--brand)" onClick={onReessayer}>Réessayer</button>
    </main>
  );
}

/** Le rond « À table » : ouvre la sortie du jour s'il y en a une, sinon en crée une. */
export function useRondATable() {
  const { sorties } = useApp();
  return () => {
    const duJour = sorties.find((s) => s.date === aujourdhui());
    aller(duJour ? `sortie/${duJour.id}` : 'a-table');
  };
}
