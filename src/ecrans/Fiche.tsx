import { useState } from 'react';
import type { DetailsGoogle, InfosGoogle, Resto, Sortie } from '../data';
import { jourMois, peutRetirer } from '../domain/regles';
import { Avatar, Bouton, Icone, Message, NoteGoogle, Revelation, Tag, YAller, type NotePersonne } from '../ds';
import { aller, useApp } from '../lib/app';
import { infosDe, useInfos } from '../lib/useInfos';
import { useSortie } from '../lib/useSortie';
import { Barre } from './Onglets';
import { PhotosGoogle, PratiqueGoogle, useDetails, VitrineGoogle } from './FicheGoogle';
import { BoutonPhoto, Photos, remplis } from './Sortie';

const OUVERTURE = { ouvert: 'Ouvert maintenant', ferme: "Fermé pour l'instant", definitif: 'Fermé définitivement' } as const;

/** Fiche d'un resto : à tester (idée, pourquoi) ou testé (vos notes, vos plats, vos mots). */
export function Fiche({ id }: { id: string }) {
  const { restos, sorties } = useApp();
  const resto = restos.find((r) => r.id === id);
  const sortie = sorties.find((s) => s.restaurantId === id);
  const { infos } = useInfos(resto ? [resto] : []);
  // Photos, avis et horaires : seulement pour un resto à tester, et seulement ici.
  const details = useDetails(resto && !sortie ? resto.googlePlaceId : null);

  if (!resto) {
    return (
      <main className="ecran">
        <Message ton="erreur" titre="Resto introuvable">Il a peut-être été retiré de la liste.</Message>
        <Bouton variante="secondaire" onClick={() => aller('')}>Retour</Bouton>
      </main>
    );
  }
  const i = infosDe(infos, resto);
  return sortie
    ? <FicheTestee resto={resto} sortie={sortie} infos={i} />
    : (
      <Cadre resto={resto} infos={i} details={details} sousTitre={null}>
        <ATester resto={resto} infos={i} />
        {details && <PhotosGoogle photos={details.photos} />}
        {resto.googlePlaceId && <VitrineGoogle placeId={resto.googlePlaceId} />}
        {details && <PratiqueGoogle details={details} adresse={details.adresse ?? i.adresse} />}
      </Cadre>
    );
}

function Cadre({ resto, infos, details, photo, sousTitre, children }: {
  resto: Resto; infos: InfosGoogle; details?: DetailsGoogle | null; photo?: string; sousTitre: string | null; children: React.ReactNode;
}) {
  const { moi, store, recharger, profils } = useApp();
  const premiere = details?.photos[0];
  const image = photo ?? premiere?.url ?? infos.photo;
  const credit = photo ? undefined : premiere ? premiere.credit : infos.creditPhoto;
  const idee = profils.find((p) => p.id === resto.ajoutePar)?.prenom;
  // « idée de… » est inutile quand le bloc « Pourquoi le tester » montre déjà qui l'a proposé.
  const ideeUtile = !(details && resto.pourquoi);
  const ouverture = details && infos.ouverture && infos.ouverture !== 'definitif' ? OUVERTURE[infos.ouverture] : null;
  const detail = [resto.quartier, sousTitre ?? (ideeUtile && idee && `idée de ${idee}`), ouverture].filter(Boolean).join(' · ');
  const prix = details?.fourchette ?? infos.prix;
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
            {details?.atouts.map((a) => <Tag key={a}>{a}</Tag>)}
          </div>
          <div className="flex flex-wrap items-center gap-x-(--space-3) gap-y-(--space-1)">
            <span className="legende text-(--ink-muted)">{detail}</span>
            {details?.noteGoogle && <NoteGoogle note={details.noteGoogle.note} avis={details.noteGoogle.avis} />}
          </div>
          {details?.resume && (
            <p className="corps">
              {details.resume.texte}
              {details.resume.mention && details.resume.mention !== 'Présentation par Google' && (
                <span className="micro block text-(--ink-muted)">{details.resume.mention}</span>
              )}
            </p>
          )}
        </div>

        {infos.ouverture !== 'definitif' && (
          <YAller nom={resto.nom} adresse={infos.adresse ?? resto.quartier ?? undefined} placeId={resto.googlePlaceId ?? undefined}
            lat={infos.lat} lng={infos.lng} variante="principal" appPreferee={moi.appVelo}
            onChoix={(app) => void store.modifierProfil({ appVelo: app }).then(recharger)} />
        )}

        {children}

        {!details && (infos.noteGoogle || infos.ouverture || infos.adresse) && (
          <section className="flex flex-col gap-(--space-2)">
            <h2 className="titre-4">Infos</h2>
            {infos.noteGoogle && <div className="flex"><NoteGoogle note={infos.noteGoogle.note} avis={infos.noteGoogle.avis} /></div>}
            {infos.ouverture && <p className="corps">{OUVERTURE[infos.ouverture]}</p>}
            {infos.adresse && <p className="corps">{infos.adresse}</p>}
            <p className="legende text-(--ink-muted)">Infos fournies par Google</p>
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
          <div className="flex items-start gap-(--space-3) rounded-(--radius-lg) bg-(--surface-container) px-(--space-4) py-(--space-3)">
            <Avatar avatar={autrice.avatar} nom={autrice.prenom} taille={32} />
            <p className="corps"><span className="corps-fort">{autrice.prenom}</span> · {resto.pourquoi}</p>
          </div>
        </section>
      )}
    </>
  );
}

function FicheTestee({ resto, sortie, infos }: { resto: Resto; sortie: Sortie; infos: InfosGoogle }) {
  const { profils } = useApp();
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
      {d.etat.revelee ? (
        <div className="rounded-(--radius-xl) bg-(--surface-raised)">
          <Revelation nom="Vos notes" notes={notes} />
        </div>
      ) : (
        <div className="flex flex-col gap-(--space-2)">
          <Message ton="info" titre="Notes encore cachées">Elles se dévoilent quand les 3 ont noté.</Message>
          <Bouton variante="secondaire" pleineLargeur onClick={() => aller(`sortie/${sortie.id}`)}>Voir la sortie</Bouton>
        </div>
      )}
      <section className="flex flex-col gap-(--space-2)">
        <h2 className="titre-4">Vos plats</h2>
        <Photos photos={d.photos} profils={profils} />
        <BoutonPhoto sortieId={sortie.id} recharger={recharger} variante="discret" libelle="Ajouter depuis la pellicule" />
      </section>
      {d.etat.revelee && dits.length > 0 && (
        <section className="flex flex-col gap-(--space-2)">
          <h2 className="titre-4">Ce que vous en avez dit</h2>
          {dits.map(({ p, texte }) => (
            <div key={p.id} className="flex items-start gap-(--space-3) rounded-(--radius-lg) bg-(--surface-container) px-(--space-4) py-(--space-3)">
              <Avatar avatar={p.avatar} nom={p.prenom} taille={32} />
              <p className="corps"><span className="corps-fort">{p.prenom}</span> · {texte}</p>
            </div>
          ))}
        </section>
      )}
    </Cadre>
  );
}
