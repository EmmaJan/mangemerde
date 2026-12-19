import { useState } from 'react';
import { Bouton, ChoixAvatar, Mascotte, Message, type AvatarValeur } from '../ds';
import { aller, useApp } from '../lib/app';

/** Fond de la cabine : la couleur d'avatar choisie, en grand. */
const FOND: Record<AvatarValeur['couleur'], string> = {
  rose: 'var(--rouge-100)', orange: 'var(--ambre-300)', sauge: 'var(--vert-300)', sable: 'var(--creme-300)', foret: 'var(--vert-900)',
  ciel: '#a9cde3', lavande: '#cbbbe6', moutarde: '#e6c14a', corail: '#f2907a', menthe: '#a9dcc4'
};

/** Couleurs déjà portées par les autres : chacune se reconnaît à la sienne. */
export function usePrises() {
  const { moi, profils } = useApp();
  return Object.fromEntries(profils.filter((p) => p.id !== moi.id).map((p) => [p.avatar.couleur, p.prenom]));
}

/**
 * Cabine d'essayage plein écran : l'avatar en très grand sur sa couleur, puis les flèches et le dé.
 * Sert au Profil (« Personnaliser ») et à l'accueil de la première connexion.
 */
export function Cabine({ valeur, onChange, haut, action, onAction, occupee, erreur }: {
  valeur: AvatarValeur; onChange: (v: AvatarValeur) => void;
  /** Ce qui s'affiche en haut de la scène : « Annuler » ou un mot d'accueil. */
  haut: React.ReactNode;
  action: string; onAction: () => void; occupee?: boolean; erreur?: string | null;
}) {
  const prises = usePrises();
  return (
    <main className="cabine">
      <div className="cabine-scene" style={{ background: FOND[valeur.couleur] }}>
        <div className="cabine-haut">{haut}</div>
        <Mascotte humeur={valeur.humeur ?? 'neutre'} accessoire={valeur.accessoire} taille={236} />
      </div>
      <div className="cabine-reglages">
        <ChoixAvatar valeur={valeur} prises={prises} apercu={false} onChange={onChange} />
        {erreur && <Message ton="erreur">{erreur}</Message>}
        <div className="mt-auto pt-(--space-3)">
          <Bouton pleineLargeur disabled={occupee} onClick={onAction}>{action}</Bouton>
        </div>
      </div>
    </main>
  );
}

/** « Personnaliser » depuis le Profil : rien n'est enregistré avant « Valider ce flow ». */
export function CabineProfil() {
  const { moi, store, recharger } = useApp();
  const [v, setV] = useState<AvatarValeur>(moi.avatar);
  const [occupee, setOccupee] = useState(false);
  const [erreur, setErreur] = useState<string | null>(null);

  async function valider() {
    setOccupee(true); setErreur(null);
    try {
      await store.modifierProfil({ avatar: v });
      await recharger();
      aller('moi', true);
    } catch {
      setErreur("Ton avatar n'a pas été enregistré. Réessaie.");
    } finally {
      setOccupee(false);
    }
  }

  return (
    <Cabine valeur={v} onChange={setV} action="Valider ce flow" onAction={() => void valider()} occupee={occupee} erreur={erreur}
      haut={<button type="button" className="cabine-annuler" onClick={() => aller('moi', true)}>Annuler</button>} />
  );
}
