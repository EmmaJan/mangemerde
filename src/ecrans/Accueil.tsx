import { useState } from 'react';
import type { Profil } from '../data';
import { aujourdhui, pastilleDate } from '../domain/regles';
import {
  Avatar, BandeauHero, BasculeVue, Bouton, CarteSortie, ChoixAvatar, Critere, Distinction, LigneResto, Mascotte,
  Message, NoteChiffre, StatutCopine, type AvatarValeur
} from '../ds';
import { aller, useApp } from '../lib/app';
import { Barre } from './Onglets';

const COULEURS: Record<AvatarValeur['couleur'], string> = {
  rose: 'le rose', orange: "l'orange", sauge: 'le vert sauge', sable: 'le sable', foret: 'le vert forêt'
};
const ACCESSOIRES: Record<AvatarValeur['accessoire'], string> = {
  classique: 'la merde classique', beret: 'un béret', lunettes: 'des lunettes', toque: 'une toque', noeud: 'un nœud pap', moustache: 'une moustache'
};

/** « On t'a gardé l'orange et un béret. » */
export const phraseAvatar = (a: AvatarValeur) => `On t'a gardé ${COULEURS[a.couleur]} et ${ACCESSOIRES[a.accessoire]}. Tu changes ce que tu veux.`;

/**
 * Le jour de la surprise : « Salut DD », son avatar déjà choisi, puis 3 écrans courts
 * qu'on peut passer. Vu une seule fois par chacune.
 */
export function Accueil() {
  const { moi, store, recharger, aNoter, sorties } = useApp();
  const [etape, setEtape] = useState(0);
  const [avatar, setAvatar] = useState<AvatarValeur>(moi.avatar);
  const [erreur, setErreur] = useState<string | null>(null);

  async function terminer() {
    setErreur(null);
    try {
      await store.modifierProfil({ avatar, accueillie: true });
    } catch {
      setErreur("Ça n'a pas été enregistré. Vérifie le réseau et réessaie.");
      return;
    }
    // Des souvenirs attendent sa note : on les montre. Sinon, la sortie du jour si elle existe.
    const souvenirs = aNoter.filter((s) => s.date < aujourdhui());
    const duJour = sorties.find((s) => s.date === aujourdhui());
    await recharger();
    if (souvenirs.length > 0) aller('souvenirs', true);
    else aller(duJour ? `sortie/${duJour.id}` : '', true);
  }

  if (etape === 0) return <Salut avatar={avatar} onAvatar={setAvatar} onContinuer={() => setEtape(1)} />;
  return <Tuto etape={etape} onSuivant={() => (etape < 3 ? setEtape(etape + 1) : void terminer())} onPasser={() => void terminer()} erreur={erreur} />;
}

function Salut({ avatar, onAvatar, onContinuer }: { avatar: AvatarValeur; onAvatar: (a: AvatarValeur) => void; onContinuer: () => void }) {
  const { moi, profils } = useApp();
  const prises = Object.fromEntries(profils.filter((p) => p.id !== moi.id).map((p) => [p.avatar.couleur, p.prenom]));
  return (
    <main className="flex min-h-dvh flex-col gap-(--space-4) pb-[calc(var(--space-5)+env(safe-area-inset-bottom))]">
      <BandeauHero titre={`Salut ${moi.prenom}`} degrade="four">
        <Avatar avatar={avatar} nom={moi.prenom} taille={88} />
      </BandeauHero>
      <div className="flex flex-col gap-(--space-4) px-(--space-4)">
        <p className="corps-l">{phraseAvatar(moi.avatar)}</p>
        <ChoixAvatar nom={moi.prenom} valeur={avatar} prises={prises} apercu={false} onChange={onAvatar} />
        <Bouton pleineLargeur onClick={onContinuer}>Continuer</Bouton>
      </div>
    </main>
  );
}

const TEXTES = [
  null,
  { titre: 'À tester', texte: 'Le carnet qui ne reste pas à la maison. Chacune y ajoute les restos qui lui font envie.' },
  { titre: 'À table', texte: 'Au resto, une photo quand les plats arrivent. Une note dans un temps mort.' },
  { titre: 'La révélation', texte: 'Personne ne voit rien avant que les 3 aient noté. Ensuite, on sait enfin qui mange de la merde.' }
];

function Tuto({ etape, onSuivant, onPasser, erreur }: { etape: number; onSuivant: () => void; onPasser: () => void; erreur: string | null }) {
  const t = TEXTES[etape]!;
  const derniere = etape === 3;
  return (
    <main className="flex h-dvh flex-col gap-(--space-4) px-(--space-4) pb-[calc(var(--space-6)+env(safe-area-inset-bottom))] pt-[calc(var(--space-4)+env(safe-area-inset-top))]">
      <div className="flex h-11 items-center justify-end">
        {!derniere && <Bouton variante="discret" onClick={onPasser}>Passer</Bouton>}
      </div>
      <div aria-hidden="true" className="pointer-events-none flex min-h-0 flex-1 flex-col gap-(--space-2) overflow-hidden rounded-(--radius-2xl) bg-(--surface-container) p-(--space-4)">
        {etape === 1 && <ApercuATester />}
        {etape === 2 && <ApercuATable />}
        {etape === 3 && <ApercuRevelation />}
      </div>
      <div className="flex flex-col gap-(--space-2) px-(--space-1)">
        <h1 className="titre-1 whitespace-nowrap">{t.titre}</h1>
        <p className="corps-l text-(--ink-muted)">{t.texte}</p>
      </div>
      {erreur && <Message ton="erreur">{erreur}</Message>}
      <div className="flex justify-center gap-(--space-2)" role="img" aria-label={`Écran ${etape} sur 3`}>
        {[1, 2, 3].map((n) => (
          <span key={n} className={`h-2 rounded-(--radius-pill) ${n === etape ? 'w-6 bg-(--brand)' : 'w-2 bg-(--line)'}`} />
        ))}
      </div>
      <Bouton pleineLargeur onClick={onSuivant}>{derniere ? "C'est parti" : 'Suivant'}</Bouton>
    </main>
  );
}

/** Vos vrais restos à tester, ou des exemples si la liste est vide. */
function ApercuATester() {
  const { restos, sorties, profils } = useApp();
  const testes = new Set(sorties.map((s) => s.restaurantId));
  const vrais = restos.filter((r) => !testes.has(r.id)).slice(0, 3);
  const idee = (id: string) => { const p = profils.find((x) => x.id === id); return p ? { nom: p.prenom, avatar: p.avatar } : undefined; };
  const exemples = vrais.length > 0
    ? vrais.map((r) => ({ nom: r.nom, quartier: r.quartier ?? undefined, regime: r.regime, ideeDe: idee(r.ajoutePar) }))
    : profils.slice(0, 3).map((p, i) => ({ nom: ['Le Comptoir des Pois', 'Le Petit Haricot', 'Chez Lentille'][i], quartier: ['Paris 20e', 'Paris 2e', 'Grenoble'][i], regime: (['Vegan', 'Végé', 'Végé'] as const)[i], ideeDe: idee(p.id) }));
  return (
    <>
      <div className="flex items-center justify-between px-(--space-1) pb-(--space-1)">
        <span className="titre-3">À tester</span>
        <BasculeVue valeur="liste" />
      </div>
      {exemples.map((e) => <LigneResto key={e.nom} {...e} />)}
    </>
  );
}

function ApercuATable() {
  return (
    <>
      <div className="flex gap-(--space-2)">
        {[0, 1, 2].map((i) => <div key={i} className="h-18 flex-1 rounded-(--radius-md) bg-(--surface-raised)" />)}
      </div>
      <div className="mt-(--space-2)"><Critere critere="plats" valeur={8} /></div>
      <Critere critere="ambiance" valeur={6} />
    </>
  );
}

function ApercuRevelation() {
  const { profils } = useApp();
  return (
    <>
      {profils.map((p: Profil) => <StatutCopine key={p.id} nom={p.prenom} avatar={p.avatar} etat="masquee" />)}
      <div className="mt-(--space-1) flex items-center justify-center gap-(--space-3) rounded-(--radius-lg) bg-(--surface-raised) px-(--space-4) py-(--space-2)">
        <Mascotte note={8.6} taille={44} />
        <NoteChiffre valeur={8.6} taille="m" />
        <Distinction type="coup-de-coeur" variante="tampon" taille={56} />
      </div>
    </>
  );
}

/** Les restos d'avant, ajoutés par Emma avant le jour J, à noter quand on veut. */
export function Souvenirs() {
  const { aNoter, restos, sorties } = useApp();
  const souvenirs = aNoter.filter((s) => s.date < aujourdhui());
  const duJour = sorties.find((s) => s.date === aujourdhui());
  const n = souvenirs.length;
  return (
    <>
      <main className="ecran avec-onglets">
        <div className="flex flex-col gap-(--space-2)">
          <h1 className="titre-1">Vos souvenirs</h1>
          <p className="corps-l">
            {n === 0 ? 'Tous vos souvenirs sont notés.'
              : `${n === 1 ? "Un resto d'avant vous attend" : `${n} restos d'avant vous attendent`}. Cette fois, personne n'a oublié le carnet.`}
          </p>
        </div>
        <div className="flex flex-col gap-(--space-2)">
          {souvenirs.map((s) => {
            const { jour, mois } = pastilleDate(s.date);
            return (
              <button key={s.id} type="button" className="text-left" onClick={() => aller(`sortie/${s.id}/noter`)}>
                <CarteSortie jour={jour} mois={mois} nom={restos.find((r) => r.id === s.restaurantId)?.nom ?? ''} aNoter />
              </button>
            );
          })}
        </div>
        {duJour ? (
          <Bouton icone="fork-knife" pleineLargeur onClick={() => aller(`sortie/${duJour.id}`)}>Ouvrir la sortie du jour</Bouton>
        ) : (
          <Bouton variante="secondaire" pleineLargeur onClick={() => aller('')}>Aller à « À tester »</Bouton>
        )}
      </main>
      <Barre actif="a-tester" />
    </>
  );
}
