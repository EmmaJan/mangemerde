import { useEffect, useRef, useState } from 'react';
import type { InfosGoogle, Resto, Sortie } from '../data';
import { jourMois, peutChangerPourquoi, peutRetirer } from '../domain/regles';
import { BandeauHero, mentionPodium, Rosette, BasculeVue, Bouton, Champ, Icone, Message, NoteGoogle, Revelation, Tag, YAller, type NotePersonne } from '../ds';
import { aller, useApp } from '../lib/app';
import { useNotesGroupe } from '../lib/useNotesGroupe';
import { placesPodium } from '../lib/usePodium';

const COULEUR_PODIUM = { 1: '#d34b32', 2: '#118a98', 3: '#ff9730' } as const;
import { AvatarLien } from './AvatarLien';
import { infosDe, useInfos } from '../lib/useInfos';
import { useSortie } from '../lib/useSortie';
import { Barre } from './Onglets';
import { Ouverture, VitrineGoogle } from './FicheGoogle';
import { BoutonPhoto, Photos, remplis } from './Sortie';

const OUVERTURE = { ouvert: 'Ouvert maintenant', ferme: "Fermé pour l'instant", definitif: 'Fermé définitivement' } as const;

/** Fiche d'un resto : à tester (idée, pourquoi) ou testé (vos notes, vos plats, vos mots). */
export function Fiche({ id }: { id: string }) {
  const { restos, sorties } = useApp();
  const resto = restos.find((r) => r.id === id);
  const sortie = sorties.find((s) => s.restaurantId === id);
  const { infos } = useInfos(resto ? [resto] : []);

  if (!resto) {
    return (
      <main className="ecran">
        <Message ton="erreur" titre="Ce resto a filé en cuisine">Il a peut-être été retiré de la liste.</Message>
        <Bouton variante="secondaire" onClick={() => aller('')}>Retour</Bouton>
      </main>
    );
  }
  const i = infosDe(infos, resto);
  return sortie
    ? <FicheTestee resto={resto} sortie={sortie} infos={i} />
    : (
      <FicheATester resto={resto} infos={i} />
    );
}

function Cadre({ resto, infos, photo, sousTitre, children }: {
  resto: Resto; infos: InfosGoogle; photo?: string; sousTitre: string | null; children: React.ReactNode;
}) {
  const { moi, store, recharger, profils } = useApp();
  const image = photo ?? infos.photo;
  const credit = photo ? undefined : infos.creditPhoto;
  const idee = profils.find((p) => p.id === resto.ajoutePar)?.prenom;
  const detail = [resto.quartier, sousTitre ?? (idee && `idée de ${idee}`)].filter(Boolean).join(' · ');
  const prix = infos.prix;
  const retour = () => (history.length > 1 ? history.back() : aller(''));

  return (
    <>
      <main className="ecran avec-onglets" style={image ? { paddingTop: 0 } : undefined}>
        {image ? (
          <figure className="relative -mx-(--space-4) m-0">
            <img src={image} alt="" className="h-56 w-full rounded-b-(--radius-2xl) object-cover" />
            <button type="button" aria-label="Retour" onClick={retour}
              className="bouton-rond bg-(--surface-raised)! absolute left-(--space-4) top-[calc(var(--space-4)+env(safe-area-inset-top))]">
              <Icone nom="arrow-left" taille={22} />
            </button>
            {credit && (
              <figcaption className="micro absolute bottom-2 right-(--space-4) max-w-[70%] truncate rounded-(--radius-pill) bg-(--surface-raised) px-2 py-0.5">
                Photo : {credit}
              </figcaption>
            )}
          </figure>
        ) : (
          <button type="button" aria-label="Retour" className="bouton-rond" onClick={retour}>
            <Icone nom="arrow-left" taille={22} />
          </button>
        )}

        <div className="flex flex-col gap-(--space-2)">
          <h1 className="titre-2">{resto.nom}</h1>
          <div className="flex flex-wrap items-center gap-(--space-2)">
            <Tag ton={resto.regime === 'Vegan' ? 'vegan' : 'vege'}>{resto.regime}</Tag>
            {prix && <Tag>{prix}</Tag>}
            {resto.cuisine && <Tag>{resto.cuisine}</Tag>}
          </div>
          <div className="flex flex-wrap items-center gap-x-(--space-3) gap-y-(--space-1)">
            <span className="legende text-(--ink-muted)">{detail}</span>
          </div>
        </div>

        {infos.ouverture !== 'definitif' && (
          <YAller nom={resto.nom} adresse={infos.adresse ?? resto.quartier ?? undefined} placeId={resto.googlePlaceId ?? undefined}
            lat={infos.lat} lng={infos.lng} variante="principal" appPreferee={moi.appVelo}
            onChoix={(app) => void store.modifierProfil({ appVelo: app }).then(recharger)} />
        )}

        {children}

        {(infos.noteGoogle || infos.ouverture || infos.adresse) && (
          <section className="flex flex-col gap-(--space-2)">
            <h2 className="titre-4">Infos</h2>
            {infos.noteGoogle && <div className="flex"><NoteGoogle note={infos.noteGoogle.note} avis={infos.noteGoogle.avis} /></div>}
            {infos.ouverture && <p className="corps">{OUVERTURE[infos.ouverture]}</p>}
            {infos.adresse && <p className="corps">{infos.adresse}</p>}
            <p className="micro text-(--ink-muted)">Google Maps</p>
          </section>
        )}
      </main>
      <Barre />
    </>
  );
}

function ATester({ resto, infos }: { resto: Resto; infos: InfosGoogle }) {
  const { profils, sorties, store, recharger } = useApp();
  const [erreur, setErreur] = useState<string | null>(null);
  const autrice = profils.find((p) => p.id === resto.ajoutePar);

  async function retirer() {
    try {
      await store.retirerResto(resto.id);
      await recharger();
      aller('', true);
    } catch {
      setErreur("Le resto n'a pas pu être retiré. Vérifie le réseau et réessaie.");
    }
  }

  return (
    <>
      {infos.ouverture === 'definitif' && peutRetirer(resto.id, sorties) && (
        <div className="flex flex-col gap-(--space-2)">
          <Message ton="info" titre={`${resto.nom} a fermé`}>Google le dit fermé définitivement.</Message>
          <Bouton variante="secondaire" pleineLargeur onClick={() => void retirer()}>Retirer de « À tester »</Bouton>
        </div>
      )}
      {erreur && <Message ton="erreur">{erreur}</Message>}
      {resto.pourquoi && autrice && (
        <section className="flex flex-col gap-(--space-2)">
          <h2 className="sr-only">Pourquoi le tester</h2>
          <figure className="m-0 flex flex-col gap-(--space-3)">
            <blockquote className="titre-3 m-0">« {resto.pourquoi} »</blockquote>
            <figcaption className="flex items-center gap-(--space-2) legende text-(--ink-muted)">
              <AvatarLien p={autrice} taille={28} />
              Idée de {autrice.prenom}{autrice.surnom && <>, {autrice.surnom}</>}
            </figcaption>
          </figure>
        </section>
      )}
    </>
  );
}

function FicheTestee({ resto, sortie, infos }: { resto: Resto; sortie: Sortie; infos: InfosGoogle }) {
  const { profils } = useApp();
  const rang = placesPodium(useNotesGroupe()).get(resto.id);
  const { d, recharger } = useSortie(sortie.id);
  const sousTitre = `testé le ${jourMois(sortie.date)}`;

  if (!d) return null;
  const notes: NotePersonne[] = profils.map((p) => {
    const n = d.notes.find((x) => x.userId === p.id && x.valideeLe);
    return { nom: p.prenom, avatar: p.avatar, criteres: n ? remplis(n.criteres) : null };
  });
  const dits = profils
    .map((p) => ({ p, texte: d.notes.find((x) => x.userId === p.id)?.commentaire }))
    .filter((x): x is { p: (typeof profils)[number]; texte: string } => Boolean(x.texte));

  return (
    <Cadre resto={resto} infos={infos} photo={d.photos.find((p) => !p.enAttente)?.url} sousTitre={sousTitre}>
      {d.etat.revelee && rang && (
        <div className="flex items-center gap-(--space-3) rounded-(--radius-xl) bg-(--surface-raised) px-(--space-4) py-(--space-3)">
          <Rosette rang={rang} taille={52} />
          <div className="flex flex-col">
            <span className="mm-podium-mention" style={{ fontSize: 13, whiteSpace: "nowrap", color: COULEUR_PODIUM[rang] }}>{mentionPodium(rang)}</span>
            <span className="legende text-(--ink-muted)">N°{rang} de vos verdicts</span>
          </div>
        </div>
      )}
      {d.etat.revelee ? (
        <div className="rounded-(--radius-xl) bg-(--surface-raised)">
          <Revelation nom="Vos notes" notes={notes} />
        </div>
      ) : (
        <div className="flex flex-col gap-(--space-2)">
          <Message ton="info" titre="Notes encore cachées">Elles se dévoilent quand les 3 ont fini leur assiette.</Message>
          <Bouton variante="secondaire" pleineLargeur onClick={() => aller(`sortie/${sortie.id}`)}>Voir la sortie</Bouton>
        </div>
      )}
      <section className="flex flex-col gap-(--space-2)">
        <h2 className="titre-4">Vos photos</h2>
        <Photos photos={d.photos} profils={profils} recharger={recharger} />
        <BoutonPhoto sortieId={sortie.id} recharger={recharger} variante="discret" libelle="Ajouter depuis la pellicule" />
      </section>
      {d.etat.revelee && dits.length > 0 && (
        <section className="flex flex-col gap-(--space-2)">
          <h2 className="titre-4">Ce que vous en avez dit</h2>
          {dits.map(({ p, texte }) => (
            <div key={p.id} className="flex items-start gap-(--space-3) rounded-(--radius-lg) bg-(--surface-container) px-(--space-4) py-(--space-3)">
              <AvatarLien p={p} taille={32} />
              <p className="corps"><span className="corps-fort">{p.prenom}</span> · {texte}</p>
            </div>
          ))}
        </section>
      )}
    </Cadre>
  );
}

/**
 * Fiche d'un resto à tester : donner envie d'abord (le nom en grand, pourquoi une amie l'a proposé, les photos),
 * le pratique ensuite. De Google : la note, les photos, les horaires. Le reste, vous le dites déjà.
 */
function FicheATester({ resto, infos }: { resto: Resto; infos: InfosGoogle }) {
  const { moi, store, recharger, profils } = useApp();
  const autrice = profils.find((p) => p.id === resto.ajoutePar);
  const retour = () => (history.length > 1 ? history.back() : aller(''));
  const sur = [resto.regime, resto.cuisine, resto.quartier, !resto.pourquoi && autrice && `idée de ${autrice.prenom}`]
    .filter(Boolean).join(' · ');
  const ferme = infos.ouverture === 'definitif';

  return (
    <>
      <main className="avec-onglets flex min-h-dvh flex-col gap-(--space-5) pb-[calc(var(--bas,0px)+env(safe-area-inset-bottom))]">
        <div className="fiche-hero">
          <BandeauHero titre={resto.nom} surtitre={sur} degrade="four">
            {infos.noteGoogle && <div className="flex"><NoteGoogle note={infos.noteGoogle.note} avis={infos.noteGoogle.avis} /></div>}
            {!ferme && (
              <YAller nom={resto.nom} adresse={infos.adresse ?? resto.quartier ?? undefined} placeId={resto.googlePlaceId ?? undefined}
                lat={infos.lat} lng={infos.lng} variante="principal" appPreferee={moi.appVelo}
                onChoix={(app) => void store.modifierProfil({ appVelo: app }).then(recharger)} />
            )}
          </BandeauHero>
          <button type="button" aria-label="Retour" onClick={retour}
            className="bouton-rond bg-(--surface-raised)! absolute left-(--space-4) top-[calc(var(--space-4)+env(safe-area-inset-top))]">
            <Icone nom="arrow-left" taille={22} />
          </button>
        </div>

        <div className="flex flex-col gap-(--space-6) px-(--space-4)">
          <ATester resto={resto} infos={infos} />
          {resto.googlePlaceId && <VitrineGoogle placeId={resto.googlePlaceId} />}
          {!ferme && <Ouverture infos={infos} />}
          <p className="micro text-(--ink-muted)">Google Maps</p>
          <GererResto resto={resto} />
        </div>
      </main>
      <Barre />
    </>
  );
}

/** Modifier ou retirer un resto à tester. Chaque action s'ouvre sur place, rien ne part sans confirmation. */
function GererResto({ resto }: { resto: Resto }) {
  const { moi, sorties, store, recharger } = useApp();
  const [mode, setMode] = useState<'rien' | 'modifier' | 'retirer'>('rien');
  const [cuisine, setCuisine] = useState(resto.cuisine ?? '');
  const [regime, setRegime] = useState(resto.regime);
  const [pourquoi, setPourquoi] = useState(resto.pourquoi ?? '');
  const zone = useRef<HTMLElement>(null);
  // Le panneau ouvert vient sous les yeux : en bas de page, il serait caché par la barre d'onglets.
  useEffect(() => { if (mode !== 'rien') zone.current?.scrollIntoView({ behavior: 'smooth', block: 'center' }); }, [mode]);
  const [erreur, setErreur] = useState<string | null>(null);
  const monIdee = peutChangerPourquoi(resto, moi.id);
  const retirable = peutRetirer(resto.id, sorties);

  async function enregistrer() {
    try {
      await store.corrigerResto(resto.id, {
        cuisine: cuisine.trim() || null,
        regime,
        ...(monIdee ? { pourquoi: pourquoi.trim() || null } : {})
      });
      await recharger();
      setMode('rien'); setErreur(null);
    } catch {
      setErreur("Les changements n'ont pas pu être enregistrés. Vérifie le réseau.");
    }
  }

  async function retirer() {
    try {
      await store.retirerResto(resto.id);
      await recharger();
      aller('a-tester', true);
    } catch {
      setErreur("Le resto n'a pas pu être retiré. Vérifie le réseau et réessaie.");
    }
  }

  return (
    <section ref={zone} className="flex flex-col gap-(--space-2) scroll-mb-32">
      {erreur && <Message ton="erreur">{erreur}</Message>}
      {mode === 'rien' && (
        <div className={`grid gap-(--space-2) ${retirable ? 'grid-cols-2' : 'grid-cols-1'}`}>
          <Bouton variante="discret" pleineLargeur onClick={() => setMode('modifier')}>Modifier</Bouton>
          {retirable && <Bouton variante="discret" pleineLargeur onClick={() => setMode('retirer')}>Retirer</Bouton>}
        </div>
      )}
      {mode === 'modifier' && (
        <div className="flex flex-col gap-(--space-3) rounded-(--radius-lg) bg-(--surface-container) p-(--space-4)">
          <BasculeVue valeur={regime} label="Régime" options={[['Végé', 'Végé'], ['Vegan', 'Vegan']]}
            onChange={(v: string) => setRegime(v as Resto['regime'])} />
          <Champ libelle="Cuisine" placeholder="Libanaise, coréenne…" maxLength={60} value={cuisine}
            onChange={(e: React.ChangeEvent<HTMLInputElement>) => setCuisine(e.target.value)} />
          {monIdee && (
            <Champ libelle="Pourquoi le tester ?" multiligne maxLength={500} value={pourquoi}
              onChange={(e: React.ChangeEvent<HTMLInputElement>) => setPourquoi(e.target.value)} />
          )}
          <div className="grid grid-cols-2 gap-(--space-2)">
            <Bouton variante="discret" pleineLargeur onClick={() => setMode('rien')}>Annuler</Bouton>
            <Bouton variante="principal" pleineLargeur onClick={() => void enregistrer()}>Enregistrer</Bouton>
          </div>
        </div>
      )}
      {mode === 'retirer' && (
        <div className="flex flex-col gap-(--space-2) rounded-(--radius-lg) bg-(--surface-container) p-(--space-4)">
          <p className="corps-fort">Retirer {resto.nom} pour vous trois ?</p>
          <div className="grid grid-cols-2 gap-(--space-2)">
            <Bouton variante="discret" pleineLargeur onClick={() => setMode('rien')}>Annuler</Bouton>
            <Bouton variante="principal" pleineLargeur onClick={() => void retirer()}>Retirer</Bouton>
          </div>
        </div>
      )}
    </section>
  );
}
