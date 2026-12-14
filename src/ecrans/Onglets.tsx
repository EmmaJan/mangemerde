import { pastilleDate } from '../domain/regles';
import { BarreOnglets, CarteSortie } from '../ds';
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
  return (
    <button type="button" className="w-full text-left" onClick={() => aller(`sortie/${sortie.id}`)}>
      <CarteSortie jour={jour} mois={mois} nom={nom} aNoter={aNoter} note={note ?? undefined} />
    </button>
  );
}
