import { useEffect, useRef, useState } from 'react';
import { messageRecherche } from '../lib/erreurs';
import type { Lieu, Regime, Resto } from '../data';
import { aujourdhui, initiale, listePrenoms } from '../domain/regles';
import { BasculeVue, Bouton, Icone, Message, RechercheResto, Tag, type ResultatPlace } from '../ds';
import { aller, useApp } from '../lib/app';
import { TableIllustration } from './TableIllustration';
import { ENSEIGNE } from './enseigne';

type Choix = { type: 'liste'; resto: Resto } | { type: 'lieu'; lieu: Lieu; regime: Regime | null };

/** Parcours B : on est au resto, on choisit où, la sortie du jour s'ouvre chez les 3. */
export function ATable() {
  const { store, profils, restos, sorties, recharger } = useApp();
  const [texte, setTexte] = useState('');
  const [resultats, setResultats] = useState<Lieu[]>([]);
  const [choix, setChoix] = useState<Choix | null>(null);
  const [erreur, setErreur] = useState<string | null>(null);
  const [occupee, setOccupee] = useState(false);
  const requete = useRef(0);
  const [cleRecherche, setCleRecherche] = useState(0);
  const [chercher, setChercher] = useState(false);
  const [etape, setEtape] = useState<'intro' | 'choix'>('intro');
  const zoneRecherche = useRef<HTMLDivElement>(null);
  useEffect(() => {
    if (!chercher) return;
    zoneRecherche.current?.querySelector('input')?.focus({ preventScroll: true });
  }, [chercher]);

  const date = aujourdhui();
  const testes = new Set(sorties.map((s) => s.restaurantId));
  const aTester = restos.filter((r) => !testes.has(r.id));

  useEffect(() => {
    const n = ++requete.current;
    if (texte.trim().length < 2) { setResultats([]); return; }
    const t = setTimeout(() => {
      store.rechercher(texte)
        .then((r) => { if (n === requete.current) setResultats(r); })
        .catch((e) => { if (n === requete.current) setErreur(messageRecherche(e)); });
    }, 300);
    return () => clearTimeout(t);
  }, [texte, store]);

  const parPlace = new Map(restos.filter((r) => r.googlePlaceId).map((r) => [r.googlePlaceId!, r]));
  const affiches: ResultatPlace[] = resultats.map((l) => ({
    nom: l.nom, adresse: l.adresse, placeId: l.placeId, regime: l.regime, noteGoogle: l.noteGoogle,
    dejaLa: parPlace.has(l.placeId)
  }));

  function choisirLieu(r: ResultatPlace) {
    setErreur(null);
    const lieu = resultats.find((l) => l.placeId === r.placeId);
    if (!lieu) return;
    const connu = parPlace.get(lieu.placeId) ?? restos.find((x) => x.nom.toLowerCase() === lieu.nom.toLowerCase());
    if (connu && testes.has(connu.id)) {
      setErreur(`${connu.nom} est déjà testé. Y retourner n'est pas encore prévu.`);
      return;
    }
    setChoix(connu ? { type: 'liste', resto: connu } : { type: 'lieu', lieu, regime: lieu.regime ?? null });
    setTexte('');
    setResultats([]);
    setCleRecherche((n) => n + 1);
  }

  async function cEstIci() {
    if (!choix) return;
    setOccupee(true);
    setErreur(null);
    try {
      const resto = choix.type === 'liste' ? choix.resto : await store.ajouterResto({
        // Sans clé Google, la recherche de démo n'a pas de vrais place_id : on ne les garde pas en base.
        googlePlaceId: store.mode === 'supabase' && choix.lieu.placeId.startsWith('demo-') ? null : choix.lieu.placeId,
        nom: choix.lieu.nom,
        ville: choix.lieu.ville,
        quartier: choix.lieu.quartier,
        regime: choix.regime!
      });
      const sortie = await store.creerSortie(resto.id, date, choix.type === 'liste' && !testes.has(resto.id));
      await recharger();
      aller(`sortie/${sortie.id}`, true);
    } catch {
      setErreur("La sortie n'a pas pu être créée. Vérifie le réseau et réessaie.");
      setOccupee(false);
    }
  }

  const choisiId = choix?.type === 'liste' ? choix.resto.id : null;
  const pret = choix !== null && (choix.type === 'liste' || choix.regime !== null);

  const fermer = () => (history.length > 1 ? history.back() : aller(''));

  if (etape === 'intro') return (
    <main className="affiche-ecran">
      <div className="affiche-haut">
        <div className="affiche-enseigne" aria-hidden dangerouslySetInnerHTML={{
          __html: `<svg xmlns='http://www.w3.org/2000/svg' viewBox='130 110 820 500' width='100%' height='100%'>${ENSEIGNE}</svg>` }} />
        <button type="button" aria-label="Fermer" className="bouton-rond" onClick={fermer}>
          <Icone nom="x" taille={22} />
        </button>
      </div>
      <section className="affiche-panneau">
        <div className="flex flex-1 flex-col justify-evenly gap-(--space-3)">
          <h1 className="affiche-titre">À table !</h1>
          <TableIllustration profils={profils} />
        </div>
        <div className="flex flex-col gap-(--space-3)">
          <p className="corps text-center text-(--ink-muted)">Aujourd'hui, avec {listePrenoms(profils.map((p) => p.prenom))}</p>
          <Bouton pleineLargeur onClick={() => setEtape('choix')}>Commencer à noter</Bouton>
        </div>
      </section>
    </main>
  );

  return (
    <>
      <main className="ecran avec-action pb-40!">
        <div className="flex items-center justify-between">
          <button type="button" aria-label="Retour" className="bouton-rond" onClick={() => setEtape('intro')}>
            <Icone nom="arrow-left" taille={22} />
          </button>
          <button type="button" aria-label="Fermer" className="bouton-rond" onClick={fermer}>
            <Icone nom="x" taille={22} />
          </button>
        </div>
        <h1 className="titre-2">On note où ?</h1>

        {aTester.length > 0 && !chercher && (
          <>
            <h2 className="titre-4">Dans votre liste « À tester »</h2>
            <div className="flex flex-col gap-(--space-2)">
              {aTester.map((r) => {
                const idee = profils.find((p) => p.id === r.ajoutePar)?.prenom;
                return (
                  <LigneChoix key={r.id} nom={r.nom} regime={r.regime} choisi={r.id === choisiId}
                    detail={[r.quartier, idee && `idée de ${idee}`].filter(Boolean).join(' · ')}
                    onClick={() => setChoix(r.id === choisiId ? null : { type: 'liste', resto: r })} />
                );
              })}
            </div>
          </>
        )}
        {aTester.length > 0 && !chercher ? (
          <Bouton variante="secondaire" pleineLargeur icone="search" onClick={() => setChercher(true)}>Pas dans la liste</Bouton>
        ) : (
          <div ref={zoneRecherche} className="flex flex-col gap-(--space-3)">
            {aTester.length > 0 && (
              <button type="button" className="legende self-start text-(--ink-muted) underline" onClick={() => setChercher(false)}>Revenir à la liste</button>
            )}
          <RechercheResto key={cleRecherche} valeur={texte} resultats={affiches}
            onRecherche={setTexte} onChoix={choisirLieu} />

          {erreur && <Message ton="erreur">{erreur}</Message>}

          {choix?.type === 'lieu' && (
            <div className="flex flex-col gap-(--space-3)">
              <LigneChoix nom={choix.lieu.nom} detail={choix.lieu.quartier ?? choix.lieu.adresse} regime={choix.regime} choisi onClick={() => setChoix(null)} />
              {!choix.lieu.regime && (
                <BasculeVue label="Végé ou vegan ?" valeur={choix.regime ?? ''}
                  options={[['Végé', 'Végé'], ['Vegan', 'Vegan']]}
                  onChange={(v) => setChoix({ ...choix, regime: v as Regime })} />
              )}
            </div>
          )}
          </div>
        )}
      </main>

      <div className="barre-action">
        <p className="legende une-ligne mb-(--space-2) text-center text-(--ink-muted)">
          {choix ? `Chez ${choix.type === 'liste' ? choix.resto.nom : choix.lieu.nom}` : 'Choisis un resto'}
        </p>
        <Bouton pleineLargeur icone="check" disabled={!pret || occupee} onClick={() => void cEstIci()}>
          C'est ici
        </Bouton>
      </div>
    </>
  );
}

function LigneChoix({ nom, detail, regime, choisi, onClick }: {
  nom: string; detail: string; regime: Regime | null; choisi: boolean; onClick: () => void;
}) {
  return (
    <button type="button" aria-pressed={choisi} onClick={onClick}
      className={`flex w-full items-center gap-(--space-3) rounded-(--radius-lg) px-(--space-4) py-(--space-3) text-left ${choisi ? 'bg-(--surface-raised) ring-2 ring-(--ink)' : 'bg-(--surface-raised)'}`}>
      <span className={`grid size-12 flex-none place-items-center rounded-(--radius-md) font-(family-name:--font-titre) text-[26px] font-black ${choisi ? 'bg-(--brand) text-(--on-action)' : 'bg-(--surface-container) text-(--brand)'}`}>
        {initiale(nom)}
      </span>
      <span className="flex min-w-0 flex-1 flex-col gap-1">
        <span className="corps-fort une-ligne">{nom}</span>
        <span className="flex items-center gap-(--space-2) whitespace-nowrap">
          {regime && <Tag ton={regime === 'Vegan' ? 'vegan' : 'vege'}>{regime}</Tag>}
          <span className="legende une-ligne text-(--ink-muted)">{detail}</span>
        </span>
      </span>
      {choisi && (
        <span className="grid size-8 flex-none place-items-center rounded-full bg-(--brand) text-(--on-action)">
          <Icone nom="check" taille={18} />
        </span>
      )}
    </button>
  );
}
