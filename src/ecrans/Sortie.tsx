import { useEffect, useRef, useState } from 'react';
import type { Photo, Profil } from '../data';
import { aujourdhui, dateDeSortiePossible, jourMois, listePrenoms, peutCorrigerSortie, peutSupprimerPhoto } from '../domain/regles';
import {
  asset, Bouton, Champ, Icone, Mascotte, Message, Revelation, RevelerQuandMeme, StatutCopine,
  type NotePersonne
} from '../ds';
import { aller, useApp } from '../lib/app';
import { AvatarLien, LienProfil } from './AvatarLien';
import { ajouterPhotos } from '../lib/photos';
import { useEnLigne } from '../lib/useEnLigne';
import { useSortie, type DonneesSortie } from '../lib/useSortie';
import { Barre } from './Onglets';

const CLE_VUE = (id: string) => `mangemerde-revelation-vue-${id}`;

/**
 * Parcours C. Un seul écran par sortie, qui change selon où on en est :
 * en cours (photos, qui a noté) → attente (ma note est validée) → révélation.
 */
export function SortieEcran({ id }: { id: string }) {
  const { d, introuvable, recharger } = useSortie(id);
  const [decompte, setDecompte] = useState(false);
  const precedente = useRef<boolean | null>(null);

  useEffect(() => {
    if (!d) return;
    const avant = precedente.current;
    precedente.current = d.etat.revelee;
    if (!d.etat.revelee) return;
    // La révélation arrive pendant qu'on regarde, ou on rouvre la sortie sans l'avoir vue.
    let dejaVue = false;
    try { dejaVue = localStorage.getItem(CLE_VUE(id)) === '1'; } catch { /* stockage indisponible */ }
    if (avant === false || !dejaVue) setDecompte(true);
  }, [d, id]);

  function finDecompte() {
    try { localStorage.setItem(CLE_VUE(id), '1'); } catch { /* stockage indisponible */ }
    setDecompte(false);
  }

  if (introuvable) {
    return (
      <main className="ecran">
        <Message ton="erreur" titre="Sortie introuvable">Elle a peut-être été supprimée.</Message>
        <Bouton variante="secondaire" onClick={() => aller('')}>Retour</Bouton>
      </main>
    );
  }
  if (!d) return null;

  if (d.etat.revelee) {
    return decompte
      ? <RevelationDirecte d={d} onFin={finDecompte} />
      : <RevelationEcran d={d} recharger={recharger} />;
  }
  return <EnCours d={d} recharger={recharger} />;
}

// ─── En cours et attente ─────────────────────────────────────────────────────

function Statuts({ d }: { d: DonneesSortie }) {
  const { moi, profils } = useApp();
  return (
    <div className="flex flex-col gap-(--space-2)">
      {profils.map((p) => {
        const s = d.statuts.find((x) => x.userId === p.id);
        return (
          <LienProfil key={p.id} p={p}>
            <StatutCopine nom={p.prenom} avatar={p.avatar} moi={p.id === moi.id}
              etat={s?.validee ? 'masquee' : 'attente'} criteres={s?.nbCriteres ?? 0} />
          </LienProfil>
        );
      })}
    </div>
  );
}

export function BoutonPhoto({ sortieId, recharger, variante, libelle = 'Ajouter une photo', onEnvoi }: {
  sortieId: string; recharger: () => Promise<void>; variante: 'grand' | 'discret' | 'zone' | 'tuile'; libelle?: string;
  /** Nombre de photos en cours d'envoi (0 à la fin), pour afficher des squelettes à leur place. */
  onEnvoi?: (n: number) => void;
}) {
  const { store } = useApp();
  const [envoi, setEnvoi] = useState(false);
  const [survol, setSurvol] = useState(false);

  async function envoyer(f: FileList | null) {
    const images = f ? Array.from(f).filter((x) => x.type.startsWith('image/')) : [];
    if (!images.length) return;
    setEnvoi(true); onEnvoi?.(Math.min(images.length, 10));
    try {
      await ajouterPhotos(store, sortieId, images);
      store.signaler(sortieId);
    } finally {
      await recharger();
      setEnvoi(false); onEnvoi?.(0);
    }
  }
  async function surFichiers(e: React.ChangeEvent<HTMLInputElement>) {
    const f = e.target.files;
    await envoyer(f);
    e.target.value = '';
  }

  const input = <input type="file" accept="image/*" multiple className="sr-only" onChange={(e) => void surFichiers(e)} disabled={envoi} />;
  if (variante === 'tuile') {
    return (
      <label className="flex h-26 w-28 cursor-pointer flex-col items-center justify-center gap-(--space-1) rounded-(--radius-md) border-2 border-dashed border-(--line-strong) bg-(--surface) text-(--brand) has-focus-visible:outline-3 has-focus-visible:outline-(--focus-ring)">
        {input}
        <Icone nom={envoi ? 'camera' : 'plus'} taille={24} />
        <span className="legende text-(--ink)">{envoi ? 'Envoi…' : 'Ajouter'}</span>
      </label>
    );
  }
  if (variante === 'zone') {
    // Zone de dépôt : un tap ouvre l'appareil photo ou la galerie, et sur ordinateur on peut y glisser des images.
    return (
      <label
        onDragOver={(e) => { e.preventDefault(); setSurvol(true); }}
        onDragLeave={() => setSurvol(false)}
        onDrop={(e) => { e.preventDefault(); setSurvol(false); void envoyer(e.dataTransfer.files); }}
        className={`flex cursor-pointer flex-col items-center justify-center gap-(--space-1) rounded-(--radius-lg) border-2 border-dashed px-(--space-4) py-(--space-4) text-center transition-colors has-focus-visible:outline-3 has-focus-visible:outline-(--focus-ring) ${survol ? 'border-(--brand) bg-(--surface-container)' : 'border-(--line-strong) bg-(--surface)'}`}>
        {input}
        <Icone nom="camera" taille={28} className="text-(--brand)" />
        <span className="corps-fort">{envoi ? 'Envoi…' : libelle}</span>
        <span className="legende text-(--ink-muted)">Plats, déco, vos têtes… Facultatif.</span>
      </label>
    );
  }
  if (variante === 'grand') {
    return (
      <label className="flex h-18 cursor-pointer items-center justify-center gap-(--space-3) rounded-(--radius-lg) bg-(--brand) text-(--on-action) has-focus-visible:outline-3 has-focus-visible:outline-(--focus-ring)">
        {input}
        <Icone nom="camera" taille={28} />
        <span className="bouton">{envoi ? 'Envoi…' : 'Photographier un plat'}</span>
      </label>
    );
  }
  return (
    <label className="corps-fort flex h-(--cible-min) cursor-pointer items-center justify-center gap-(--space-2) text-(--brand) has-focus-visible:outline-3 has-focus-visible:outline-(--focus-ring)">
      {input}
      <Icone nom="camera" taille={22} />
      {envoi ? 'Envoi…' : libelle}
    </label>
  );
}

export function Photos({ photos, profils, inclinees, recharger, ajout, croix, enCours = 0 }: {
  photos: Photo[]; profils: Profil[]; inclinees?: boolean;
  /** Donné quand l'écran permet de gérer ses photos : toucher une de ses photos l'ouvre, avec « Supprimer ». */
  recharger?: () => Promise<void>;
  /** Tuile placée en tête de rangée (ex. « Ajouter »), de la taille d'une photo. */
  ajout?: React.ReactNode;
  /** Une croix sur mes photos pour les retirer d'un geste. */
  croix?: boolean;
  /** Photos en cours d'envoi : autant de squelettes après la tuile d'ajout. */
  enCours?: number;
}) {
  const { moi, store } = useApp();
  const [ouverte, setOuverte] = useState<number | null>(null);
  const [retrait, setRetrait] = useState<string | null>(null);
  if (photos.length === 0 && !ajout && enCours === 0) return null;
  async function retirer(id: string) {
    setRetrait(id);
    try { await store.supprimerPhoto(id); } finally { setRetrait(null); void recharger?.(); }
  }
  const angles = [-3, 2, -2];
  return (
    <>
      <div className="-mx-(--space-4) flex snap-x gap-(--space-2) overflow-x-auto px-(--space-4) py-(--space-2)">
        {ajout && <div className="flex-none snap-start">{ajout}</div>}
        {Array.from({ length: enCours }, (_, i) => (
          <div key={`envoi-${i}`} className="squelette h-26 w-28 flex-none snap-start rounded-(--radius-md)" aria-hidden />
        ))}
        {enCours > 0 && <span className="sr-only" role="status">Envoi des photos en cours</span>}
        {photos.map((p, i) => {
          if (p.enAttente) return <div key={p.id} className="squelette h-26 w-28 flex-none snap-start rounded-(--radius-md)" aria-hidden />;
          const autrice = profils.find((x) => x.id === p.userId)?.prenom;
          const gerable = recharger && peutSupprimerPhoto(p, moi.id);
          const image = (
            <img src={p.url} alt={autrice ? `Photo de ${autrice}` : ''}
              className={`h-26 w-28 rounded-(--radius-md) object-cover ${p.enAttente ? 'opacity-60' : ''}`} />
          );
          return (
            <figure key={p.id} className="relative m-0 flex-none snap-start"
              style={inclinees ? { transform: `rotate(${angles[i % 3]}deg)` } : undefined}>
              <button type="button" className="block" aria-label="Voir en grand" onClick={() => setOuverte(i)}>{image}</button>
              {gerable && croix && (
                <button type="button" aria-label="Retirer cette photo" disabled={retrait === p.id} onClick={() => void retirer(p.id)}
                  className="absolute -right-1.5 -top-1.5 grid size-8 place-items-center rounded-full border-2 border-(--surface-raised) bg-(--ink) text-(--surface-raised) disabled:opacity-50">
                  <Icone nom="x" taille={14} />
                </button>
              )}
              {p.enAttente && <figcaption className="micro absolute inset-x-0 bottom-1 text-center">Envoi…</figcaption>}
            </figure>
          );
        })}
      </div>
      {ouverte !== null && (
        <Visionneuse photos={photos.filter((x) => !x.enAttente)} depart={photos[ouverte]?.id} profils={profils}
          onFermer={() => setOuverte(null)} recharger={recharger} />
      )}
    </>
  );
}

/** Les photos en grand, une par écran, qu'on fait défiler du doigt. Sur les miennes : « Supprimer » en deux temps. */
export function Visionneuse({ photos, depart, profils, onFermer, recharger, legende }: {
  photos: Photo[]; depart?: string; profils: Profil[]; onFermer: () => void; recharger?: () => Promise<void>;
  /** Ligne sous la photo (ex. le resto), en plus de l'autrice. */
  legende?: (p: Photo) => string | undefined;
}) {
  const { moi, store } = useApp();
  const [index, setIndex] = useState(() => Math.max(0, photos.findIndex((p) => p.id === depart)));
  const [confirmer, setConfirmer] = useState(false);
  const [erreur, setErreur] = useState<string | null>(null);
  const rail = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const r = rail.current;
    if (r) r.scrollLeft = index * r.clientWidth;
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);
  useEffect(() => {
    const fermer = (e: KeyboardEvent) => { if (e.key === 'Escape') onFermer(); };
    window.addEventListener('keydown', fermer);
    return () => window.removeEventListener('keydown', fermer);
  }, [onFermer]);

  const p = photos[index];
  if (!p) return null;
  const autrice = profils.find((x) => x.id === p.userId)?.prenom;
  const mienne = Boolean(recharger) && peutSupprimerPhoto(p, moi.id);

  async function supprimer() {
    try {
      await store.supprimerPhoto(p.id);
      await recharger?.();
      onFermer();
    } catch {
      setErreur("La photo n'a pas pu être supprimée. Vérifie le réseau.");
    }
  }

  return (
    <div role="dialog" aria-modal="true" aria-label="Photos"
      className="fixed inset-0 z-50 flex flex-col bg-(--ink) pt-[env(safe-area-inset-top)] pb-[calc(var(--space-4)+env(safe-area-inset-bottom))]">
      <div className="flex items-center justify-between px-(--space-4) py-(--space-3) text-(--surface-raised)">
        <span className="legende">{photos.length > 1 ? `${index + 1} / ${photos.length}` : ''}</span>
        <button type="button" aria-label="Fermer" className="bouton-rond bg-(--surface-raised)! text-(--ink)" onClick={onFermer}>
          <Icone nom="x" taille={22} />
        </button>
      </div>
      <div ref={rail} className="flex flex-1 snap-x snap-mandatory overflow-x-auto [scrollbar-width:none]"
        onScroll={(e) => { const r = e.currentTarget; const i = Math.round(r.scrollLeft / r.clientWidth); if (i !== index) { setIndex(i); setConfirmer(false); } }}>
        {photos.map((x) => (
          <div key={x.id} className="grid w-full flex-none snap-center place-items-center px-(--space-3)">
            <img src={x.url} alt={autrice ? `Photo de ${autrice}` : ''} className="max-h-full max-w-full rounded-(--radius-lg) object-contain" />
          </div>
        ))}
      </div>
      <div className="flex flex-col gap-(--space-3) px-(--space-4) pt-(--space-3) text-(--surface-raised)">
        <p className="corps text-center">
          {autrice ? `Photo de ${p.userId === moi.id ? 'toi' : autrice}` : ''}{legende?.(p) ? ` · ${legende(p)}` : ''}
        </p>
        {erreur && <Message ton="erreur">{erreur}</Message>}
        {mienne && (confirmer ? (
          <div className="grid grid-cols-2 gap-(--space-2)">
            <Bouton variante="secondaire" pleineLargeur onClick={() => setConfirmer(false)}>Garder</Bouton>
            <Bouton variante="principal" pleineLargeur onClick={() => void supprimer()}>Supprimer</Bouton>
          </div>
        ) : (
          <Bouton variante="secondaire" pleineLargeur onClick={() => setConfirmer(true)}>Supprimer ma photo</Bouton>
        ))}
      </div>
    </div>
  );
}

/** Changer la date ou supprimer une sortie : tant que personne n'a validé sa note. */
function GererSortie({ d, recharger }: { d: DonneesSortie; recharger: () => Promise<void> }) {
  const { store, recharger: rechargerApp } = useApp();
  const [mode, setMode] = useState<'rien' | 'date' | 'supprimer'>('rien');
  const [date, setDate] = useState(d.sortie.date);
  const zone = useRef<HTMLElement>(null);
  // Le panneau ouvert vient sous les yeux : en bas de page, il serait caché par la barre d'onglets.
  useEffect(() => { if (mode !== 'rien') zone.current?.scrollIntoView({ behavior: 'smooth', block: 'center' }); }, [mode]);
  const [erreur, setErreur] = useState<string | null>(null);
  if (!peutCorrigerSortie(d.statuts)) return null;

  async function enregistrerDate() {
    if (!dateDeSortiePossible(date)) { setErreur('Une sortie ne peut pas être dans le futur.'); return; }
    try {
      await store.changerDateSortie(d.sortie.id, date);
      await Promise.all([recharger(), rechargerApp()]);
      setMode('rien'); setErreur(null);
    } catch {
      setErreur("La date n'a pas pu changer. Vérifie le réseau.");
    }
  }

  async function supprimer() {
    try {
      await store.supprimerSortie(d.sortie.id);
      await rechargerApp();
      aller('restos', true);
    } catch {
      setErreur("La sortie n'a pas pu être supprimée. Vérifie le réseau.");
    }
  }

  return (
    <section ref={zone} className="flex flex-col gap-(--space-2) scroll-mb-32">
      {erreur && <Message ton="erreur">{erreur}</Message>}
      {mode === 'rien' && (
        <div className="grid grid-cols-2 gap-(--space-2)">
          <Bouton variante="discret" pleineLargeur onClick={() => setMode('date')}>Changer la date</Bouton>
          <Bouton variante="discret" pleineLargeur onClick={() => setMode('supprimer')}>Supprimer</Bouton>
        </div>
      )}
      {mode === 'date' && (
        <div className="flex flex-col gap-(--space-2) rounded-(--radius-lg) bg-(--surface-container) p-(--space-4)">
          <Champ libelle="C'était quand ?" type="date" max={aujourdhui()} required value={date}
            onChange={(e: React.ChangeEvent<HTMLInputElement>) => setDate(e.target.value)} />
          <div className="grid grid-cols-2 gap-(--space-2)">
            <Bouton variante="discret" pleineLargeur onClick={() => { setMode('rien'); setDate(d.sortie.date); }}>Annuler</Bouton>
            <Bouton variante="principal" pleineLargeur onClick={() => void enregistrerDate()}>Enregistrer</Bouton>
          </div>
        </div>
      )}
      {mode === 'supprimer' && (
        <div className="flex flex-col gap-(--space-2) rounded-(--radius-lg) bg-(--surface-container) p-(--space-4)">
          <p className="corps-fort">Supprimer cette sortie ?</p>
          <p className="corps">Les brouillons de notes et les photos partent avec. {d.resto.nom} revient dans « À tester ».</p>
          <div className="grid grid-cols-2 gap-(--space-2)">
            <Bouton variante="discret" pleineLargeur onClick={() => setMode('rien')}>Annuler</Bouton>
            <Bouton variante="principal" pleineLargeur onClick={() => void supprimer()}>Supprimer</Bouton>
          </div>
        </div>
      )}
    </section>
  );
}

function HorsLigne() {
  const enLigne = useEnLigne();
  if (enLigne) return null;
  return <Message ton="horsligne" titre="Pas de réseau, ça refroidit">Tes photos et ta note partiront dès qu'il revient.</Message>;
}

function EnCours({ d, recharger }: { d: DonneesSortie; recharger: () => Promise<void> }) {
  const { moi, profils, store } = useApp();
  const mienne = d.statuts.find((s) => s.userId === moi.id);
  const valide = mienne?.validee ?? false;

  if (valide) {
    const manquantes = profils.filter((p) => d.etat.manquantes.includes(p.id));
    const nbValidees = profils.length - manquantes.length;
    return (
      <>
        <main className="ecran avec-onglets">
          <p className="legende text-(--ink-muted)">{d.resto.nom}</p>
          <div className="flex items-center gap-(--space-3)">
            <Mascotte humeur="blase" taille={88} />
            <div className="flex flex-col gap-(--space-1)">
              <h1 className={manquantes.length > 1 ? 'titre-3' : 'titre-2'}>
                {manquantes.length ? `Plus que ${listePrenoms(manquantes.map((p) => p.prenom))}` : 'Les 3 ont noté'}
              </h1>
              <p className="corps text-(--ink-muted)">{nbValidees > 1 ? 'Vos notes restent cachées.' : "C'est dans la boîte."}</p>
            </div>
          </div>
          <Statuts d={d} />
          {d.etat.peutRevelerQuandMeme && !manquantes.length && (
            <Bouton pleineLargeur onClick={() => void store.revelerQuandMeme(d.sortie.id).then(() => { store.signaler(d.sortie.id); return recharger(); })}>
              Révéler les notes
            </Bouton>
          )}
          {d.etat.peutRevelerQuandMeme && manquantes[0] && (
            <RevelerQuandMeme manquante={{ nom: manquantes[0].prenom, avatar: manquantes[0].avatar }}
              onReveler={() => void store.revelerQuandMeme(d.sortie.id).then(() => { store.signaler(d.sortie.id); return recharger(); })} />
          )}
          {d.etat.peutModifierMaNote && (
            <Bouton variante="secondaire" pleineLargeur onClick={() => aller(`sortie/${d.sortie.id}/noter`)}>Modifier ma note</Bouton>
          )}
          <Photos photos={d.photos} profils={profils} recharger={recharger} />
          <BoutonPhoto sortieId={d.sortie.id} recharger={recharger} variante="discret" />
          <GererSortie d={d} recharger={recharger} />
        </main>
        <Barre />
      </>
    );
  }

  return (
    <>
      <main className="ecran avec-onglets gap-(--space-5)!">
        <div className="flex flex-col gap-(--space-1)">
          <p className="legende text-(--ink-muted)">Sortie du {jourMois(d.sortie.date)}</p>
          <h1 className="titre-3">{d.resto.nom}</h1>
        </div>
        <HorsLigne />
        {/* L'action principale de l'écran : noter. Les statuts juste au-dessus disent où en est la bande. */}
        <section className="flex flex-col gap-(--space-3)">
          <Statuts d={d} />
          <Bouton pleineLargeur onClick={() => aller(`sortie/${d.sortie.id}/noter`)}>
            {mienne && mienne.nbCriteres > 0 ? 'Reprendre ma note' : 'Noter ce resto'}
          </Bouton>
        </section>
        {/* Les photos se prennent au moment de valider sa note ; on voit ici celles des autres. */}
        {d.photos.length > 0 && <Photos photos={d.photos} profils={profils} recharger={recharger} />}
        <GererSortie d={d} recharger={recharger} />
      </main>
      <Barre />
    </>
  );
}

// ─── Révélation ──────────────────────────────────────────────────────────────

function RevelationDirecte({ d, onFin }: { d: DonneesSortie; onFin: () => void }) {
  const calme = typeof matchMedia !== 'undefined' && matchMedia('(prefers-reduced-motion: reduce)').matches;
  const [n, setN] = useState(3);
  const titre = d.etat.complete ? 'Les 3 ont noté' : 'Révélation';

  useEffect(() => {
    if (calme) return;
    if (n === 0) { onFin(); return; }
    const t = setTimeout(() => setN(n - 1), 900);
    return () => clearTimeout(t);
  }, [n, calme, onFin]);

  return (
    <main className="relative min-h-dvh overflow-hidden text-(--on-action)" style={{ background: 'var(--degrade-four)' }}>
      <div className="flex min-h-dvh flex-col items-center gap-(--space-5) px-(--space-5) pb-[calc(var(--space-6)+env(safe-area-inset-bottom))] pt-[calc(var(--space-8)+env(safe-area-inset-top))] text-center">
        <p className="titre-3">{d.resto.nom}</p>
        <div className="grid size-50 place-items-center rounded-full bg-(--surface-raised)">
          <img src={asset('merde-masquee')} alt="" className="size-38" />
        </div>
        <h1 className="titre-1 whitespace-nowrap">{titre}</h1>
        {!calme && <span aria-live="polite" className="font-(family-name:--font-chiffre) text-[120px] leading-none">{n || ''}</span>}
        <div className="flex-1" />
        <Bouton variante="secondaire" pleineLargeur onClick={onFin}>Voir tout de suite</Bouton>
      </div>
    </main>
  );
}

function RevelationEcran({ d, recharger }: { d: DonneesSortie; recharger: () => Promise<void> }) {
  const { moi, profils, store } = useApp();
  const [commentaire, setCommentaire] = useState<string | null>(null);
  const [erreur, setErreur] = useState<string | null>(null);

  const notes: NotePersonne[] = profils.map((p) => {
    const n = d.notes.find((x) => x.userId === p.id && x.valideeLe);
    return { nom: p.prenom, avatar: p.avatar, criteres: n ? remplis(n.criteres) : null };
  });
  const dits = profils
    .map((p) => ({ p, texte: d.notes.find((x) => x.userId === p.id)?.commentaire }))
    .filter((x): x is { p: Profil; texte: string } => Boolean(x.texte));
  const peutCommenter = !d.notes.find((x) => x.userId === moi.id)?.commentaire;

  async function envoyerCommentaire() {
    if (!commentaire?.trim()) return;
    try {
      await store.ajouterCommentaire(d.resto.id, commentaire.trim());
      store.signaler(d.sortie.id);
      setCommentaire(null);
      await recharger();
    } catch {
      setErreur("Le commentaire n'est pas parti. Réessaie.");
    }
  }

  return (
    <>
      <main className="relative min-h-dvh pb-[calc(var(--space-6)+112px+env(safe-area-inset-bottom))]">
        <div className="absolute inset-x-0 top-0 h-[calc(230px+env(safe-area-inset-top))] rounded-b-(--radius-2xl)" style={{ background: 'var(--degrade-four)' }} />
        <div className="relative flex flex-col gap-(--space-4) px-(--space-4) pt-[calc(var(--space-5)+env(safe-area-inset-top))]">
          <div className="flex items-center justify-between gap-(--space-3)">
            <p className="corps-fort text-(--on-action)">{jourMois(d.sortie.date)}</p>
            <button type="button" aria-label="Fermer" className="bouton-rond bg-(--surface-raised)!" onClick={() => aller('restos')}>
              <Icone nom="x" taille={22} />
            </button>
          </div>
          {d.photos.length > 0 ? <Photos photos={d.photos} profils={profils} inclinees recharger={recharger} /> : <div className="h-16" />}
          <div className="rounded-(--radius-xl) bg-(--surface-raised)">
            <Revelation nom={d.resto.nom} notes={notes} />
          </div>
          {dits.length > 0 && (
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
          {erreur && <Message ton="erreur">{erreur}</Message>}
          {commentaire !== null ? (
            <form className="flex flex-col gap-(--space-2)" onSubmit={(e) => { e.preventDefault(); void envoyerCommentaire(); }}>
              <Champ libelle="Ton commentaire" multiligne maxLength={1000} value={commentaire} autoFocus
                aide="Il ne pourra plus changer." onChange={(e) => setCommentaire(e.target.value)} />
              <Bouton type="submit" pleineLargeur disabled={!commentaire.trim()}>Publier</Bouton>
              <Bouton type="button" variante="discret" pleineLargeur onClick={() => setCommentaire(null)}>Annuler</Bouton>
            </form>
          ) : (
            peutCommenter && <Bouton variante="secondaire" pleineLargeur onClick={() => setCommentaire('')}>Ajouter un commentaire</Bouton>
          )}
          <Bouton variante="secondaire" pleineLargeur onClick={() => aller(`resto/${d.resto.id}`)}>Voir la fiche du resto</Bouton>
          <BoutonPhoto sortieId={d.sortie.id} recharger={recharger} variante="discret" />
        </div>
      </main>
      <Barre actif="restos" />
    </>
  );
}

/** Revelation attend des nombres : les critères vides (localisation) sont retirés. */
export function remplis(c: DonneesSortie['notes'][number]['criteres']): NonNullable<NotePersonne['criteres']> {
  const o = Object.fromEntries(Object.entries(c).filter(([, v]) => typeof v === 'number'));
  return o as NonNullable<NotePersonne['criteres']>;
}
