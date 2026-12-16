import { useState } from 'react';
import type { Profil } from '../data';
import { aujourdhui, pastilleDate } from '../domain/regles';
import {
  Avatar, BandeauHero, BasculeVue, Bouton, CarteSortie, ChoixAvatar, Critere, Distinction, Icone, LigneResto, Mascotte,
  Message, NoteChiffre, StatutCopine, type AvatarValeur
} from '../ds';
import { PREPARATION, SECRET, VISITE, phraseSalut, roleDe, type Role } from '../contenu/accueils';
import { aller, useApp } from '../lib/app';
import { Barre } from './Onglets';

/**
 * Première ouverture, différente pour chacune (voir src/contenu/accueils.ts) :
 * Emma prépare le jour J, Mélanie garde le secret, DD découvre tout au resto.
 * Vu une seule fois.
 */
export function Accueil() {
  const { moi, profils, store, recharger, aNoter, sorties } = useApp();
  const role = roleDe(moi);
  const [avatar, setAvatar] = useState<AvatarValeur>(moi.avatar);
  const [erreur, setErreur] = useState<string | null>(null);
  // Les écrans de chacune, dans l'ordre.
  const ecrans: Ecran[] = role === 'creatrice' ? ['salut', 'preparation']
    : role === 'complice' ? ['salut', 'secret', 1, 2, 3]
    : ['salut', 1, 2, 3];
  const [i, setI] = useState(0);
  const parNom = (r: Role) => profils.find((p) => p.id !== moi.id && roleDe(p) === r);

  async function terminer(ensuite?: string) {
    setErreur(null);
    try {
      await store.modifierProfil({ avatar, accueillie: true });
    } catch {
      setErreur("Ça n'a pas été enregistré. Vérifie le réseau et réessaie.");
      return;
    }
    const souvenirs = aNoter.filter((s) => s.date < aujourdhui());
    const duJour = sorties.find((s) => s.date === aujourdhui());
    await recharger();
    if (ensuite) aller(ensuite, true);
    else if (souvenirs.length > 0 && role !== 'creatrice') aller('souvenirs', true);
    else aller(duJour ? `sortie/${duJour.id}` : '', true);
  }

  const suivant = () => (i < ecrans.length - 1 ? setI(i + 1) : void terminer());
  const ecran = ecrans[i];

  if (ecran === 'salut') {
    const phrase = phraseSalut(role, moi.avatar, parNom('creatrice')?.prenom ?? 'Emma');
    return <Salut avatar={avatar} phrase={phrase} onAvatar={setAvatar} onContinuer={suivant} />;
  }
  if (ecran === 'preparation') {
    return <Preparation surprise={parNom('surprise')} complice={parNom('complice')} erreur={erreur}
      onSouvenir={() => void terminer('souvenir')} onTerminer={() => void terminer()} />;
  }
  if (ecran === 'secret') {
    return <Secret surprise={parNom('surprise')?.prenom ?? 'DD'} createrice={parNom('creatrice')?.prenom ?? 'Emma'} onContinuer={suivant} />;
  }
  return <Tuto etape={ecran} onSuivant={suivant} onPasser={() => void terminer()} erreur={erreur} />;
}

type Ecran = 'salut' | 'preparation' | 'secret' | 1 | 2 | 3;

function Salut({ avatar, phrase, onAvatar, onContinuer }: {
  avatar: AvatarValeur; phrase: string; onAvatar: (a: AvatarValeur) => void; onContinuer: () => void;
}) {
  const { moi, profils } = useApp();
  const prises = Object.fromEntries(profils.filter((p) => p.id !== moi.id).map((p) => [p.avatar.couleur, p.prenom]));
  return (
    <main className="flex min-h-dvh flex-col gap-(--space-4) pb-[calc(var(--space-5)+env(safe-area-inset-bottom))]">
      <BandeauHero titre={`Salut ${moi.prenom}`} degrade="four">
        <Avatar avatar={avatar} nom={moi.prenom} taille={88} />
      </BandeauHero>
      <div className="flex flex-col gap-(--space-4) px-(--space-4)">
        <p className="corps-l">{phrase}</p>
        <ChoixAvatar nom={moi.prenom} valeur={avatar} prises={prises} apercu={false} onChange={onAvatar} />
      </div>
      <div className="sticky bottom-0 mt-auto bg-(--surface) px-(--space-4) pt-(--space-3)">
        <Bouton pleineLargeur onClick={onContinuer}>Continuer</Bouton>
      </div>
    </main>
  );
}

/** Emma : ce qui est prêt avant le jour J, calculé à partir des données. */
function Preparation({ surprise, complice, erreur, onSouvenir, onTerminer }: {
  surprise?: Profil; complice?: Profil; erreur: string | null; onSouvenir: () => void; onTerminer: () => void;
}) {
  const { sorties } = useApp();
  const souvenirs = sorties.filter((s) => s.date < aujourdhui()).length;
  const lignes = [
    surprise && { ok: true, texte: PREPARATION.compte(surprise.prenom), avatar: surprise },
    complice && { ok: complice.accueillie, texte: PREPARATION.complice(complice.prenom, complice.accueillie), avatar: complice },
    { ok: souvenirs > 0, texte: PREPARATION.souvenirs(souvenirs) }
  ].filter(Boolean) as { ok: boolean; texte: string; avatar?: Profil }[];

  return (
    <main className="ecran">
      <h1 className="titre-1">{PREPARATION.titre}</h1>
      <ul className="flex flex-col gap-(--space-2)">
        {lignes.map((l) => (
          <li key={l.texte} className="flex items-center gap-(--space-3) rounded-(--radius-lg) bg-(--surface-raised) px-(--space-4) py-(--space-3)">
            {l.avatar ? <Avatar avatar={l.avatar.avatar} nom={l.avatar.prenom} taille={40} /> : <span className="size-10" aria-hidden="true" />}
            <span className="corps flex-1">{l.texte}</span>
            <span className={`grid size-7 place-items-center rounded-full ${l.ok ? 'bg-(--brand) text-(--on-action)' : 'bg-(--surface-container) text-(--ink-muted)'}`}
              aria-label={l.ok ? 'Fait' : 'À faire'}>
              <Icone nom={l.ok ? 'check' : 'plus'} taille={16} />
            </span>
          </li>
        ))}
      </ul>
      {erreur && <Message ton="erreur">{erreur}</Message>}
      <div className="flex-1" />
      <div className="flex flex-col gap-(--space-2)">
        <Bouton variante="secondaire" icone="plus" pleineLargeur onClick={onSouvenir}>Ajouter un souvenir</Bouton>
        <Bouton pleineLargeur onClick={onTerminer}>C'est prêt</Bouton>
      </div>
    </main>
  );
}

/** Mélanie : garder le secret jusqu'au resto. */
function Secret({ surprise, createrice, onContinuer }: { surprise: string; createrice: string; onContinuer: () => void }) {
  return (
    <main className="ecran">
      <div className="flex flex-1 flex-col items-center justify-center gap-(--space-4) text-center">
        <Mascotte note={null} taille={120} alt="" />
        <h1 className="titre-1">{SECRET.titre}</h1>
        <p className="corps-l">{SECRET.texte(surprise, createrice)}</p>
      </div>
      <Bouton pleineLargeur onClick={onContinuer}>Promis</Bouton>
    </main>
  );
}

function Tuto({ etape, onSuivant, onPasser, erreur }: { etape: number; onSuivant: () => void; onPasser: () => void; erreur: string | null }) {
  const t = VISITE[etape - 1];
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
