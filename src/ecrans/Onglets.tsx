import { useEffect, useState } from 'react';
import { pastilleDate, peutCorrigerSortie } from '../domain/regles';
import { BarreOnglets, Bouton, CarteSortie, Message } from '../ds';
import { Glisser } from './Glisser';
import { Logo } from './Logo';
import { ATester } from './ATester';
import { Carte } from './Carte';
import { Moi } from './Moi';
import { Restos } from './Restos';
import { aller, useApp, useRondATable } from '../lib/app';
import type { Sortie } from '../data';

type Onglet = 'a-tester' | 'restos' | 'carte' | 'moi';

export function Onglets({ onglet }: { onglet: Onglet }) {
  return (
    <>
      {onglet === 'carte' ? <Carte /> : (
        <main className="ecran avec-onglets">
          <Logo />
          {onglet === 'a-tester' && <ATester />}
          {onglet === 'restos' && <Restos />}
          {onglet === 'moi' && <Moi />}
        </main>
      )}
      <Barre actif={onglet} />
    </>
  );
}

export function Barre({ actif }: { actif?: Onglet }) {
  const { aNoter } = useApp();
  const rond = useRondATable();
  return (
    <nav className="barre-onglets">
      {/* Sans onglet actif (écran d'une sortie), on passe une valeur qu'aucun onglet ne porte. */}
      <BarreOnglets actif={actif ?? ('aucun' as Onglet)} aNoter={aNoter.length > 0}
        onChange={(o) => aller(o === 'a-tester' ? '' : o)} onTable={rond} />
    </nav>
  );
}

/** Les sorties qui attendent ma note : le seul rappel de l'app. */
export function ANoter() {
  const { aNoter, restos } = useApp();
  if (aNoter.length === 0) return null;
  return (
    <section className="flex flex-col gap-(--space-2)">
      <h2 className="titre-4">À noter</h2>
      {aNoter.map((s) => (
        <LigneSortie key={s.id} sortie={s} nom={restos.find((r) => r.id === s.restaurantId)?.nom ?? ''} aNoter />
      ))}
    </section>
  );
}

function LigneSortie({ sortie, nom, aNoter, note }: { sortie: Sortie; nom: string; aNoter?: boolean; note?: number | null }) {
  const { jour, mois } = pastilleDate(sortie.date);
  const carte = (
    <button type="button" className="w-full text-left" onClick={() => aller(`sortie/${sortie.id}`)}>
      <CarteSortie jour={jour} mois={mois} nom={nom} aNoter={aNoter} note={note ?? undefined} />
    </button>
  );
  return aNoter ? <SortieSupprimable sortie={sortie} nom={nom}>{carte}</SortieSupprimable> : carte;
}

/**
 * Une sortie de la liste qu'on glisse vers la gauche pour la supprimer, avec confirmation sur place.
 * Seulement tant que personne n'a validé sa note (même règle qu'en base).
 */
export function SortieSupprimable({ sortie, nom, children }: { sortie: Sortie; nom: string; children: React.ReactNode }) {
  const { store, recharger } = useApp();
  const [possible, setPossible] = useState(false);
  const [confirmer, setConfirmer] = useState(false);
  const [erreur, setErreur] = useState<string | null>(null);

  useEffect(() => {
    let actif = true;
    store.statuts(sortie.restaurantId).then((s) => { if (actif) setPossible(peutCorrigerSortie(s)); }).catch(() => undefined);
    return () => { actif = false; };
  }, [store, sortie.restaurantId]);

  async function supprimer() {
    try {
      await store.supprimerSortie(sortie.id);
      await recharger();
    } catch {
      setErreur("La sortie n'a pas pu être supprimée. Vérifie le réseau.");
    }
  }

  if (!possible) return <>{children}</>;
  if (confirmer) {
    return (
      <div className="flex flex-col gap-(--space-2) rounded-(--radius-xl) bg-(--surface-container) p-(--space-4)">
        <p className="corps-fort">Supprimer cette sortie ?</p>
        <p className="legende text-(--ink-muted)">{nom} : brouillons et photos partent avec.</p>
        {erreur && <Message ton="erreur">{erreur}</Message>}
        <div className="grid grid-cols-2 gap-(--space-2)">
          <Bouton variante="discret" pleineLargeur onClick={() => setConfirmer(false)}>Annuler</Bouton>
          <Bouton variante="principal" pleineLargeur onClick={() => void supprimer()}>Supprimer</Bouton>
        </div>
      </div>
    );
  }
  return <Glisser libelle={`Supprimer la sortie : ${nom}`} action="Supprimer" onAction={() => setConfirmer(true)}>{children}</Glisser>;
}
