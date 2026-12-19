import { useState } from 'react';
import { classer, estCoupDeCoeur, pastilleDate } from '../domain/regles';
import { BasculeVue, Bouton, CarteSortie, EtatVide, Filtres, LigneResto } from '../ds';
import { aller, useApp } from '../lib/app';
import { useNotesGroupe } from '../lib/useNotesGroupe';
import { placesPodium } from '../lib/usePodium';
import { ANoter, SortieSupprimable } from './Onglets';

const COUP_DE_COEUR = 'Coup de cœur';

/** « Nos restos » : les restos testés, du meilleur au pire. */
export function Restos() {
  const { sorties, restos, aNoter } = useApp();
  const notes = useNotesGroupe();
  const [actifs, setActifs] = useState<string[]>([]);
  const [onglet, setOnglet] = useState<'classement' | 'en-cours'>('classement');

  if (sorties.length === 0) {
    return (
      <>
        <h1 className="titre-1">Verdicts</h1>
        <EtatVide titre="Rien au menu" texte="Votre premier resto noté à trois arrivera ici, classé." image="merde-en-attente" />
        <BoutonSouvenir />
      </>
    );
  }
  if (!notes) return <h1 className="titre-1">Verdicts</h1>;

  const places = placesPodium(notes);
  const aNoterIds = new Set(aNoter.map((s) => s.restaurantId));
  const testes = sorties.flatMap((s) => {
    const r = restos.find((x) => x.id === s.restaurantId);
    const n = notes[s.restaurantId];
    return r && n?.note != null ? [{ resto: r, sortie: s, note: n.note, date: s.date }] : [];
  });
  // Ma note est validée, celles des autres pas encore : rien à classer, mais la sortie existe.
  const enAttente = sorties.filter((s) => !notes[s.restaurantId]?.revelee && !aNoterIds.has(s.restaurantId));

  const villes = [...new Set(testes.map((t) => t.resto.ville).filter((v): v is string => Boolean(v)))];
  const options = [...(villes.length > 1 ? villes : []), 'Végé', 'Vegan', COUP_DE_COEUR];
  const villesActives = actifs.filter((a) => villes.includes(a));
  const regimesActifs = actifs.filter((a) => a === 'Végé' || a === 'Vegan');
  const affiches = classer(testes).filter((t) =>
    (villesActives.length === 0 || villesActives.includes(t.resto.ville ?? '')) &&
    (regimesActifs.length === 0 || regimesActifs.includes(t.resto.regime)) &&
    (!actifs.includes(COUP_DE_COEUR) || estCoupDeCoeur(t.note)));

  const nbEnCours = aNoter.length + enAttente.length;

  return (
    <>
      <h1 className="titre-1">Verdicts</h1>
      <div className="bascule-pleine">
      <BasculeVue valeur={onglet} onChange={(v) => setOnglet(v as 'classement' | 'en-cours')} label="Verdicts"
        options={[['classement', 'Classement'], ['en-cours', aNoter.length ? `En cours · ${aNoter.length}` : 'En cours']]} />
      </div>
      {onglet === 'en-cours' ? (
        <>
          <ANoter />
          {enAttente.length > 0 && (
            <section className="flex flex-col gap-(--space-2)">
              <h2 className="titre-4">Les autres digèrent encore</h2>
              {enAttente.map((s) => {
                const { jour, mois } = pastilleDate(s.date);
                return (
                  <SortieSupprimable key={s.id} sortie={s} nom={restos.find((r) => r.id === s.restaurantId)?.nom ?? ''}>
                    <button type="button" className="w-full text-left" onClick={() => aller(`sortie/${s.id}`)}>
                      <CarteSortie jour={jour} mois={mois} nom={restos.find((r) => r.id === s.restaurantId)?.nom ?? ''} />
                    </button>
                  </SortieSupprimable>
                );
              })}
            </section>
          )}
          {nbEnCours === 0 && <EtatVide titre="Rien sur le feu" texte="Toutes vos sorties sont révélées." />}
          <BoutonSouvenir />
        </>
      ) : testes.length > 0 ? (
        <>
          <Filtres options={options} actifs={actifs} onChange={setActifs} />
          <p className="legende text-(--ink-muted)">
            {affiches.length} resto{affiches.length > 1 ? 's' : ''} testé{affiches.length > 1 ? 's' : ''}
            {affiches.length > 1 ? ', du meilleur au pire' : ''}
          </p>
          <div className="flex flex-col gap-(--space-2)">
            {affiches.map((t) => (
              <LigneResto key={t.resto.id} nom={t.resto.nom} quartier={t.resto.quartier ?? undefined} regime={t.resto.regime}
                note={t.note} rang={places.get(t.resto.id)} onClick={() => aller(`resto/${t.resto.id}`)} />
            ))}
          </div>
        </>
      ) : (
        <EtatVide titre="Rien de révélé" texte="Le classement arrive avec la première révélation." image="merde-en-attente" />
      )}
    </>
  );
}

/** Pour les restos faits ensemble avant l'app. */
function BoutonSouvenir() {
  return <Bouton variante="discret" icone="plus" pleineLargeur onClick={() => aller('souvenir')}>Ajouter un souvenir</Bouton>;
}
