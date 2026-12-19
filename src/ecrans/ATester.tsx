import { useEffect, useMemo, useRef, useState } from 'react';
import type { Lieu, Resto } from '../data';
import { BasculeVue, Bouton, EtatVide, Filtres, LigneResto, Message, OnVaOu, type CarteRestoProps } from '../ds';
import { aller, useApp } from '../lib/app';
import { infosDe, useInfos } from '../lib/useInfos';
import { Glisser } from './Glisser';

type Vue = 'liste' | 'cartes';
const CLE_VUE = 'mangemerde-vue-a-tester';
const OUVERT = 'Ouvert maintenant';

/** Onglet « À tester » : la liste, ou la pile de cartes « On va où ? ». */
export function ATester() {
  const { restos, sorties } = useApp();
  const [vue, setVue] = useState<Vue>(() => (localStorage.getItem(CLE_VUE) as Vue | null) ?? 'liste');
  const testes = new Set(sorties.map((s) => s.restaurantId));
  const liste = restos.filter((r) => !testes.has(r.id)).sort((a, b) => b.creeLe.localeCompare(a.creeLe));

  function changerVue(v: string) {
    setVue(v as Vue);
    try { localStorage.setItem(CLE_VUE, v); } catch { /* préférence non gardée */ }
  }

  return (
    <>
      <h1 className="titre-1">À tester</h1>
      <div className="bascule-pleine">
        <BasculeVue valeur={vue} onChange={changerVue} label="Affichage" />
      </div>
      {liste.length === 0 ? (
        <>
          <EtatVide titre="Le frigo à envies est vide" texte="Le premier resto qui vous fait de l'œil, c'est ici." />
          <Bouton icone="plus" onClick={() => aller('ajouter')}>Ajouter un resto</Bouton>
        </>
      ) : vue === 'liste' ? (
        <Liste liste={liste} />
      ) : (
        <Cartes liste={liste} />
      )}
    </>
  );
}

const CLE_GARDES = 'mangemerde-fermes-gardes';

function lireGardes(): string[] {
  try { return JSON.parse(localStorage.getItem(CLE_GARDES) ?? '[]'); } catch { return []; }
}

function Liste({ liste }: { liste: Resto[] }) {
  const { profils, store, recharger } = useApp();
  const { infos } = useInfos(liste);
  const [actifs, setActifs] = useState<string[]>([]);
  const [gardes, setGardes] = useState<string[]>(lireGardes);
  const [erreur, setErreur] = useState<string | null>(null);

  // Google dit un resto fermé définitivement : on propose de le retirer, une fois.
  const ferme = liste.find((r) => infosDe(infos, r).ouverture === 'definitif' && !gardes.includes(r.id));

  function garder(id: string) {
    const n = [...gardes, id];
    setGardes(n);
    try { localStorage.setItem(CLE_GARDES, JSON.stringify(n)); } catch { /* reproposé la prochaine fois */ }
  }

  async function retirer(id: string) {
    setErreur(null);
    try {
      await store.retirerResto(id);
      await recharger();
    } catch {
      setErreur("Le resto n'a pas pu être retiré. Vérifie le réseau et réessaie.");
    }
  }

  const villes = [...new Set(liste.map((r) => r.ville).filter((v): v is string => Boolean(v)))];
  const horairesConnus = liste.some((r) => infosDe(infos, r).ouverture);
  const options = [...(villes.length > 1 ? villes : []), ...(horairesConnus ? [OUVERT] : [])];
  const villesActives = actifs.filter((a) => a !== OUVERT);
  const affiches = liste.filter((r) =>
    (villesActives.length === 0 || villesActives.includes(r.ville ?? '')) &&
    (!actifs.includes(OUVERT) || infosDe(infos, r).ouverture === 'ouvert'));

  return (
    <>
      {ferme && (
        <div className="flex flex-col gap-(--space-2)">
          <Message ton="info" titre={`${ferme.nom} a fermé`}>Google le dit fermé définitivement. Le retirer de « À tester » ?</Message>
          <div className="grid grid-cols-2 gap-(--space-2)">
            <Bouton variante="secondaire" pleineLargeur onClick={() => void retirer(ferme.id)}>Retirer</Bouton>
            <Bouton variante="discret" pleineLargeur onClick={() => garder(ferme.id)}>Garder</Bouton>
          </div>
        </div>
      )}
      {erreur && <Message ton="erreur">{erreur}</Message>}
      {options.length > 0 && <Filtres options={options} actifs={actifs} onChange={setActifs} />}
      <div className="flex flex-col gap-(--space-2)">
        {affiches.map((r) => {
          const i = infosDe(infos, r);
          const p = profils.find((x) => x.id === r.ajoutePar);
          return (
            <Glisser key={r.id} libelle={`Retirer ${r.nom}`} onAction={() => retirer(r.id)}>
              <LigneResto nom={r.nom} quartier={r.quartier ?? undefined} regime={r.regime}
                prix={i.prix} ouverture={i.ouverture} noteGoogle={i.noteGoogle} photo={i.photo}
                ideeDe={p ? { nom: p.prenom, avatar: p.avatar } : undefined} onClick={() => aller(`resto/${r.id}`)} />
            </Glisser>
          );
        })}
        {affiches.length === 0 && <p className="corps text-(--ink-muted)">Rien ne mijote avec ces filtres.</p>}
      </div>
      {/* L'action principale de l'onglet, posée juste au-dessus de la barre d'onglets. */}
      <div className="h-16 flex-none" aria-hidden />
      <div className="action-flottante">
        <Bouton icone="plus" pleineLargeur onClick={() => aller('ajouter')}>Ajouter un resto</Bouton>
      </div>
    </>
  );
}

/**
 * « On va où ? » : votre liste d'abord, puis des suggestions Google végé ou vegan.
 * Rien n'est gardé d'une ouverture à l'autre : la pile est refaite à chaque fois.
 * Une suggestion choisie entre dans « À tester ».
 */
function Cartes({ liste }: { liste: Resto[] }) {
  const { store, profils, restos, recharger } = useApp();
  const { infos, pret } = useInfos(liste);
  const [suggestions, setSuggestions] = useState<Lieu[] | null>(null);
  // La pile est figée à l'ouverture : ajouter une suggestion à la liste ne doit pas la refaire.
  const [pile, setPile] = useState<{ restos: CarteRestoProps[]; suggestions: CarteRestoProps[] } | null>(null);

  const villes = useMemo(() => {
    const v = [...new Set(liste.map((r) => r.ville).filter((x): x is string => Boolean(x)))];
    return v.length ? v : ['Paris'];
  }, [liste]);
  const villeInitiale = villes.includes('Paris') ? 'Paris' : villes[0];

  useEffect(() => {
    let actif = true;
    void Promise.all(villes.slice(0, 3).map((v) => store.suggestions(v).catch(() => [] as Lieu[])))
      .then((r) => { if (actif) setSuggestions(r.flat()); });
    return () => { actif = false; };
    // Une seule fois par ouverture de la vue.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  useEffect(() => {
    if (pile || !pret || suggestions === null) return;
    const connus = new Set(restos.map((r) => r.googlePlaceId).filter(Boolean));
    const nomsConnus = new Set(restos.map((r) => r.nom.toLowerCase()));
    setPile({
      restos: liste.map((r) => {
        const i = infosDe(infos, r);
        const p = profils.find((x) => x.id === r.ajoutePar);
        return {
          nom: r.nom, statut: 'a-tester', quartier: r.quartier ?? undefined, ville: r.ville ?? undefined, regime: r.regime,
          prix: i.prix, ouverture: i.ouverture, noteGoogle: i.noteGoogle, photo: i.photo, creditPhoto: i.creditPhoto,
          ideeDe: p ? { nom: p.prenom, avatar: p.avatar } : undefined
        };
      }),
      suggestions: suggestions
        .filter((l) => !connus.has(l.placeId) && !nomsConnus.has(l.nom.toLowerCase()))
        .map((l) => ({
          nom: l.nom, quartier: l.quartier ?? undefined, ville: l.ville ?? undefined, regime: l.regime,
          prix: l.prix, ouverture: l.ouverture, noteGoogle: l.noteGoogle, photo: l.photo, creditPhoto: l.creditPhoto
        }))
    });
  }, [pile, pret, suggestions, liste, infos, profils, restos]);

  async function choisir(c: CarteRestoProps) {
    if (c.source !== 'google') return;
    const l = suggestions?.find((x) => x.nom === c.nom && x.regime);
    if (!l?.regime) return;
    await store.ajouterResto({ googlePlaceId: l.placeId, nom: l.nom, ville: l.ville, quartier: l.quartier, regime: l.regime });
    await recharger();
  }

  // Un toucher sans glisser sur la carte du dessus ouvre la fiche du resto (les suggestions Google n'en ont pas).
  const depart = useRef<{ x: number; y: number; t: number } | null>(null);
  function toucherDebut(e: React.PointerEvent) {
    depart.current = { x: e.clientX, y: e.clientY, t: Date.now() };
  }
  function toucherFin(e: React.PointerEvent) {
    const d = depart.current;
    depart.current = null;
    if (!d || Math.hypot(e.clientX - d.x, e.clientY - d.y) > 8 || Date.now() - d.t > 500) return;
    const cible = e.target as HTMLElement;
    if (cible.closest('button, a')) return;
    // Seule la carte du dessus s'ouvre (le design system lui donne la classe mm-pile-haut).
    const carte = cible.closest('.mm-pile-haut');
    if (!carte) return;
    const nom = carte.querySelector('.mm-carte-nom')?.textContent?.trim();
    const r = liste.find((x) => x.nom === nom);
    if (r) aller(`resto/${r.id}`);
  }

  if (!pile) return <p className="corps text-(--ink-muted)" aria-live="polite">Le chapeau se remplit…</p>;
  return (
    <div onPointerDown={toucherDebut} onPointerUp={toucherFin} className="cartes-touchables">
      <OnVaOu restos={pile.restos} suggestions={pile.suggestions} villeInitiale={villeInitiale} titre={null}
        onChoix={(c) => void choisir(c)} />
    </div>
  );
}
