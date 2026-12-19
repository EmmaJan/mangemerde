import { reinitialiserDemo } from '../data/demo';
import { Avatar, Bouton, Filtres } from '../ds';
import { aller, useApp } from '../lib/app';
import { Invitations } from './Invitations';
import { ProfilFun } from './ProfilFun';

const APPS = { 'Google Maps': 'google', Plans: 'apple' } as const;
type NomApp = keyof typeof APPS;

/** Mon profil : une fiche à lire. L'avatar se change dans la cabine (« Personnaliser »). */
export function Moi() {
  const { moi, store, recharger, deconnecter } = useApp();
  const appActive = (Object.keys(APPS) as NomApp[]).find((k) => APPS[k] === moi.appVelo);

  async function changerApp(actifs: string[]) {
    // Une seule app à la fois : on garde celle qu'on vient de toucher.
    const nouvelle = actifs.find((a) => a !== appActive) as NomApp | undefined;
    await store.modifierProfil({ appVelo: nouvelle ? APPS[nouvelle] : null });
    await recharger();
  }

  return (
    <>
      <section className="fiche-id">
        <Avatar avatar={moi.avatar} nom={moi.prenom} taille={160} />
        <h1 className="titre-1 mt-(--space-2)">{moi.prenom}</h1>
        {moi.surnom && <p className="corps-l text-(--ink-muted)">{moi.surnom}</p>}
        <div className="mt-(--space-3)">
          <Bouton variante="secondaire" onClick={() => aller('cabine')}>Personnaliser</Bouton>
        </div>
      </section>

      <ProfilFun />

      <section className="bloc">
        <h2 className="titre-4">Y aller à vélo avec</h2>
        <div className="py-(--space-2)">
          <Filtres key={appActive ?? 'aucune'} options={Object.keys(APPS)} actifs={appActive ? [appActive] : []}
            onChange={(a) => void changerApp(a)} />
        </div>
      </section>

      <Invitations />

      <section className="bloc">
        <h2 className="titre-4">Compte</h2>
        {store.mode === 'demo' ? (
          <>
            <button type="button" className="ligne-modif" onClick={() => void deconnecter()}><span className="corps-fort">Changer d'amie</span></button>
            <button type="button" className="ligne-modif" onClick={() => { reinitialiserDemo(); void deconnecter(); }}>
              <span className="corps-fort">Remettre la démo à zéro</span>
            </button>
          </>
        ) : (
          <button type="button" className="ligne-modif" onClick={() => void deconnecter()}><span className="corps-fort">Se déconnecter</span></button>
        )}
      </section>
    </>
  );
}
