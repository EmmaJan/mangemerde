import { useEffect, useState } from 'react';
import { reinitialiserDemo } from '../data/demo';
import { noteResto, pastilleDate } from '../domain/regles';
import { Avatar, BarreOnglets, Bouton, CarteSortie, EtatVide, LigneResto } from '../ds';
import { aller, useApp, useRondATable } from '../lib/app';
import type { Sortie } from '../data';

type Onglet = 'a-tester' | 'restos' | 'carte' | 'moi';

export function Onglets({ onglet }: { onglet: Onglet }) {
  return (
    <>
      <main className="ecran avec-onglets">
        {onglet === 'a-tester' && <ATester />}
        {onglet === 'restos' && <Restos />}
        {onglet === 'carte' && <Carte />}
        {onglet === 'moi' && <Moi />}
      </main>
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
function ANoter() {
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
    <button type="button" className="text-left" onClick={() => aller(`sortie/${sortie.id}`)}>
      <CarteSortie jour={jour} mois={mois} nom={nom} aNoter={aNoter} note={note ?? undefined} />
    </button>
  );
}

function ATester() {
  const { restos, sorties, profils } = useApp();
  const testes = new Set(sorties.map((s) => s.restaurantId));
  const liste = restos.filter((r) => !testes.has(r.id));
  return (
    <>
      <h1 className="titre-1">À tester</h1>
      <ANoter />
      {liste.length === 0 ? (
        <EtatVide titre="Aucune envie en stock" texte="Le prochain resto où vous allez sans l'avoir prévu s'ajoute ici." />
      ) : (
        <div className="flex flex-col gap-(--space-2)">
          {liste.map((r) => {
            const p = profils.find((x) => x.id === r.ajoutePar);
            return (
              <LigneResto key={r.id} nom={r.nom} quartier={r.quartier ?? undefined} regime={r.regime}
                ideeDe={p ? { nom: p.prenom, avatar: p.avatar } : undefined} />
            );
          })}
        </div>
      )}
    </>
  );
}

function Restos() {
  const { store, sorties, restos, aNoter } = useApp();
  const [notes, setNotes] = useState<Record<string, number | null>>({});

  useEffect(() => {
    let actif = true;
    void Promise.all(sorties.map(async (s) => {
      const n = await store.notesVisibles(s.restaurantId);
      // Une note de groupe ne se montre qu'une fois révélée : avec ma seule note, rien.
      return [s.id, n.length > 1 ? noteResto(n.map((x) => x.criteres)) : null] as const;
    })).then((paires) => { if (actif) setNotes(Object.fromEntries(paires)); });
    return () => { actif = false; };
  }, [store, sorties]);

  const enAttente = new Set(aNoter.map((s) => s.id));
  return (
    <>
      <h1 className="titre-1">Restos</h1>
      {sorties.length === 0 ? (
        <EtatVide titre="Aucun resto testé" texte="Votre première sortie apparaîtra ici, avec sa note." />
      ) : (
        <div className="flex flex-col gap-(--space-2)">
          {sorties.map((s) => (
            <LigneSortie key={s.id} sortie={s} nom={restos.find((r) => r.id === s.restaurantId)?.nom ?? ''}
              aNoter={enAttente.has(s.id)} note={notes[s.id]} />
          ))}
        </div>
      )}
    </>
  );
}

function Carte() {
  return (
    <>
      <h1 className="titre-1">Carte</h1>
      <EtatVide titre="Pas encore là" texte="La carte des restos arrive avec la prochaine version." />
    </>
  );
}

function Moi() {
  const { moi, store, deconnecter } = useApp();
  return (
    <>
      <div className="flex flex-col items-center gap-(--space-3) pt-(--space-5)">
        <Avatar avatar={moi.avatar} nom={moi.prenom} taille={72} />
        <h1 className="titre-1">{moi.prenom}</h1>
      </div>
      {store.mode === 'demo' ? (
        <div className="flex flex-col gap-(--space-2)">
          <Bouton variante="secondaire" pleineLargeur onClick={() => void deconnecter()}>Changer d'amie</Bouton>
          <Bouton variante="discret" pleineLargeur onClick={() => { reinitialiserDemo(); void deconnecter(); }}>
            Remettre la démo à zéro
          </Bouton>
        </div>
      ) : (
        <Bouton variante="discret" pleineLargeur onClick={() => void deconnecter()}>Se déconnecter</Bouton>
      )}
    </>
  );
}
