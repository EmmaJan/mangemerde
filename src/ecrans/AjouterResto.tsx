import { useEffect, useRef, useState } from 'react';
import type { Lieu, Regime } from '../data';
import { BasculeVue, Bouton, Champ, Icone, Message, RechercheResto, type ResultatPlace } from '../ds';
import { aller, useApp } from '../lib/app';

/** Ajouter un resto à « À tester » : on le cherche sur Google, puis on précise le régime. */
export function AjouterResto() {
  const [lieu, setLieu] = useState<Lieu | null>(null);
  return lieu ? <Formulaire lieu={lieu} onRetour={() => setLieu(null)} /> : <Recherche onChoix={setLieu} />;
}

function Retour({ onClick }: { onClick: () => void }) {
  return (
    <button type="button" aria-label="Retour" className="bouton-rond" onClick={onClick}>
      <Icone nom="arrow-left" taille={22} />
    </button>
  );
}

function Recherche({ onChoix }: { onChoix: (l: Lieu) => void }) {
  const { store, restos, sorties } = useApp();
  const [texte, setTexte] = useState('');
  const [resultats, setResultats] = useState<{ pour: string; lieux: Lieu[] } | null>(null);
  const [erreur, setErreur] = useState<string | null>(null);
  const requete = useRef(0);

  useEffect(() => {
    const n = ++requete.current;
    setErreur(null);
    if (texte.trim().length < 2) { setResultats(null); return; }
    const t = setTimeout(() => {
      store.rechercher(texte)
        .then((lieux) => { if (n === requete.current) setResultats({ pour: texte.trim(), lieux }); })
        .catch(() => { if (n === requete.current) setErreur('La recherche ne répond pas. Vérifie le réseau.'); });
    }, 300);
    return () => clearTimeout(t);
  }, [texte, store]);

  const testes = new Set(sorties.map((s) => s.restaurantId));
  const connu = (l: Lieu) => restos.find((r) => r.googlePlaceId === l.placeId || r.nom.toLowerCase() === l.nom.toLowerCase());
  const lieux = resultats?.lieux ?? [];
  const affiches: ResultatPlace[] = lieux.map((l) => ({
    nom: l.nom, adresse: l.quartier ?? l.adresse, placeId: l.placeId, regime: l.regime, noteGoogle: l.noteGoogle, dejaLa: Boolean(connu(l))
  }));

  function choisir(r: ResultatPlace) {
    const l = lieux.find((x) => x.placeId === r.placeId);
    if (!l) return;
    const deja = connu(l);
    if (deja) {
      setErreur(testes.has(deja.id) ? `${deja.nom} est déjà testé.` : `${deja.nom} est déjà dans votre liste.`);
      return;
    }
    onChoix(l);
  }

  const rienTrouve = resultats !== null && resultats.lieux.length === 0;

  return (
    <main className="ecran">
      <div className="flex items-center gap-(--space-3)">
        <Retour onClick={() => (history.length > 1 ? history.back() : aller(''))} />
        <h1 className="titre-2">Ajouter un resto</h1>
      </div>
      <RechercheResto valeur={texte} resultats={affiches} onRecherche={setTexte} onChoix={choisir} />
      {erreur && <Message ton={erreur.startsWith('La recherche') ? 'erreur' : 'info'}>{erreur}</Message>}
      {rienTrouve && (
        <div className="flex flex-col gap-(--space-1)">
          <p className="corps-fort une-ligne">Rien trouvé pour « {resultats.pour} »</p>
          <p className="corps">Vérifie l'orthographe, ou cherche le quartier avec le nom.</p>
        </div>
      )}
    </main>
  );
}

function Formulaire({ lieu, onRetour }: { lieu: Lieu; onRetour: () => void }) {
  const { store, recharger } = useApp();
  const [regime, setRegime] = useState<Regime | ''>(lieu.regime ?? '');
  const [cuisine, setCuisine] = useState('');
  const [pourquoi, setPourquoi] = useState('');
  const [occupee, setOccupee] = useState(false);
  const [erreur, setErreur] = useState<string | null>(null);

  async function ajouter() {
    if (!regime) return;
    setOccupee(true);
    setErreur(null);
    try {
      await store.ajouterResto({
        googlePlaceId: store.mode === 'supabase' && lieu.placeId.startsWith('demo-') ? null : lieu.placeId,
        nom: lieu.nom, ville: lieu.ville, quartier: lieu.quartier, regime,
        cuisine: cuisine.trim() || null, pourquoi: pourquoi.trim() || null
      });
      await recharger();
      aller('', true);
    } catch {
      setErreur("Le resto n'a pas pu être ajouté. Vérifie le réseau et réessaie.");
      setOccupee(false);
    }
  }

  return (
    <main className="ecran">
      <div className="flex items-center gap-(--space-3)">
        <Retour onClick={onRetour} />
        <div className="flex min-w-0 flex-col">
          <h1 className="titre-3 une-ligne">{lieu.nom}</h1>
          <p className="legende une-ligne text-(--ink-muted)">{lieu.quartier ?? lieu.adresse}</p>
        </div>
      </div>

      <form className="flex flex-col gap-(--space-4)" onSubmit={(e) => { e.preventDefault(); void ajouter(); }}>
        <div className="flex flex-col gap-(--space-2)">
          <div className="flex flex-col">
            <p className="corps-fort">Régime</p>
            <p className="legende text-(--ink-muted)">
              {lieu.regime ? `Google le classe ${lieu.regime === 'Vegan' ? 'vegan' : 'végé'}.` : "Google ne dit pas si c'est végé."}
            </p>
          </div>
          <BasculeVue valeur={regime} label="Régime" options={[['Végé', 'Végé'], ['Vegan', 'Vegan']]}
            onChange={(v) => setRegime(v as Regime)} />
        </div>
        <Champ libelle="Cuisine" aide="Facultatif" placeholder="Libanaise, coréenne…" value={cuisine}
          onChange={(e) => setCuisine(e.target.value)} />
        <Champ libelle="Pourquoi le tester ?" aide="Facultatif" multiligne placeholder="Vu sur le compte de…"
          value={pourquoi} onChange={(e) => setPourquoi(e.target.value)} />
        {erreur && <Message ton="erreur">{erreur}</Message>}
        <div className="flex flex-col gap-(--space-2)">
          <Bouton type="submit" pleineLargeur disabled={!regime || occupee}>Ajouter à la liste</Bouton>
          {!regime && <p className="legende text-center text-(--ink-muted)">Choisis Végé ou Vegan.</p>}
        </div>
      </form>
    </main>
  );
}
