import { useState } from 'react';
import { reinitialiserDemo } from '../data/demo';
import { Avatar, Bouton, ChoixAvatar, Filtres, Message, type AvatarValeur } from '../ds';
import { useApp } from '../lib/app';
import { Invitations } from './Invitations';
import { ProfilFun } from './ProfilFun';

const APPS = { 'Google Maps': 'google', Plans: 'apple' } as const;
type NomApp = keyof typeof APPS;

/** Mon profil : mon avatar et l'app qui s'ouvre pour « Y aller à vélo ». */
export function Moi() {
  const { moi, profils, store, recharger, deconnecter } = useApp();
  const [avatar, setAvatar] = useState<AvatarValeur>(moi.avatar);
  const [erreur, setErreur] = useState<string | null>(null);

  // Les couleurs des autres ne se prennent pas : chacune se reconnaît à la sienne.
  const prises = Object.fromEntries(profils.filter((p) => p.id !== moi.id).map((p) => [p.avatar.couleur, p.prenom]));
  const appActive = (Object.keys(APPS) as NomApp[]).find((k) => APPS[k] === moi.appVelo);

  async function changerAvatar(v: AvatarValeur) {
    const avant = avatar;
    setAvatar(v);
    setErreur(null);
    try {
      await store.modifierProfil({ avatar: v });
      await recharger();
    } catch {
      setAvatar(avant);
      setErreur("Ton avatar n'a pas été enregistré. Réessaie.");
    }
  }

  async function changerApp(actifs: string[]) {
    // Une seule app à la fois : on garde celle qu'on vient de toucher.
    const nouvelle = actifs.find((a) => a !== appActive) as NomApp | undefined;
    await store.modifierProfil({ appVelo: nouvelle ? APPS[nouvelle] : null });
    await recharger();
  }

  return (
    <>
      <div className="flex flex-col items-center gap-(--space-3) pt-(--space-5)">
        <Avatar avatar={avatar} nom={moi.prenom} taille={72} />
        <div className="flex flex-col items-center gap-(--space-1) text-center">
          <h1 className="titre-1">{moi.prenom}</h1>
          {moi.surnom && <p className="corps-l text-(--ink-muted)">{moi.surnom}</p>}
          {moi.platTotem && <p className="legende">Plat totem : {moi.platTotem}</p>}
        </div>
      </div>
      <ChoixAvatar nom={moi.prenom} valeur={avatar} prises={prises} apercu={false} onChange={(v) => void changerAvatar(v)} />
      {erreur && <Message ton="erreur">{erreur}</Message>}
      <ProfilFun />
      <section className="flex flex-col gap-(--space-2)">
        <h2 className="titre-4">Y aller à vélo avec</h2>
        <Filtres key={appActive ?? 'aucune'} options={Object.keys(APPS)} actifs={appActive ? [appActive] : []}
          onChange={(a) => void changerApp(a)} />
      </section>
      <Invitations />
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
