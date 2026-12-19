import { useCallback, useEffect, useRef, useState } from 'react';
import { CRITERES, FACULTATIFS, criteresRemplis, noteIndividuelle, peutValider, phraseManquants, type Criteres } from '../domain/regles';
import { Bouton, Champ, Critere, Icone, Message, NoteChiffre, Mascotte } from '../ds';
import { aller, useApp } from '../lib/app';
import { useSortie } from '../lib/useSortie';
import { BoutonPhoto, Photos } from './Sortie';

interface Brouillon { criteres: Criteres; commentaire: string | null; maj: number }

const cle = (resto: string, moi: string) => `mangemerde-brouillon-${resto}-${moi}`;

function lireLocal(resto: string, moi: string): Brouillon | null {
  try { return JSON.parse(localStorage.getItem(cle(resto, moi)) ?? 'null'); } catch { return null; }
}

/**
 * Noter : un brouillon que seule son autrice voit, gardé d'abord sur le téléphone
 * (le réseau est souvent faible au resto), puis envoyé. Valider est définitif.
 */
export function Noter({ id }: { id: string }) {
  const { store, moi, profils, recharger: rechargerApp } = useApp();
  const { d, recharger: rechargerSortie } = useSortie(id);
  const [b, setB] = useState<Brouillon | null>(null);
  const [mot, setMot] = useState(false);
  const [confirmer, setConfirmer] = useState(false);
  const [envoiPhotos, setEnvoiPhotos] = useState(0);
  const [erreur, setErreur] = useState<string | null>(null);
  const [occupee, setOccupee] = useState(false);
  /** Note déjà validée, retouchée avant la révélation : on enregistre, sans repasser par la validation. */
  const [retouche, setRetouche] = useState(false);
  const minuteur = useRef<ReturnType<typeof setTimeout>>(undefined);
  const restoId = d?.resto.id;

  // Chargement : la version la plus récente entre le téléphone et la base.
  useEffect(() => {
    if (!restoId || b) return;
    void store.monBrouillon(restoId).then((serveur) => {
      if (serveur?.valideeLe) {
        if (!d?.etat.peutModifierMaNote) { aller(`sortie/${id}`, true); return; }
        setRetouche(true);
        setB({ criteres: serveur.criteres, commentaire: serveur.commentaire, maj: 0 });
        setMot(Boolean(serveur.commentaire));
        return;
      }
      const local = lireLocal(restoId, moi.id);
      const choisi = local ?? { criteres: serveur?.criteres ?? {}, commentaire: serveur?.commentaire ?? null, maj: 0 };
      setB(choisi);
      setMot(Boolean(choisi.commentaire));
    }).catch(() => {
      const local = lireLocal(restoId, moi.id);
      setB(local ?? { criteres: {}, commentaire: null, maj: 0 });
    });
  }, [restoId, store, moi.id, id, b, d?.etat.peutModifierMaNote]);

  const envoyer = useCallback(async (br: Brouillon) => {
    if (!restoId) return;
    await store.enregistrerBrouillon(restoId, br.criteres, br.commentaire);
    store.signaler(id);
    // Envoyé : la copie locale ne sert plus, sauf si une modif plus récente est arrivée entre-temps.
    if (lireLocal(restoId, moi.id)?.maj === br.maj) localStorage.removeItem(cle(restoId, moi.id));
  }, [restoId, store, id, moi.id]);

  function modifier(maj: Partial<Brouillon>) {
    if (!b || !restoId) return;
    const nouveau = { ...b, ...maj, maj: Date.now() };
    setB(nouveau);
    if (retouche) return;
    localStorage.setItem(cle(restoId, moi.id), JSON.stringify(nouveau));
    clearTimeout(minuteur.current);
    minuteur.current = setTimeout(() => void envoyer(nouveau).catch(() => { /* gardé sur le téléphone */ }), 600);
  }

  // Réseau revenu : on renvoie ce qui est resté sur le téléphone.
  useEffect(() => {
    const auRetour = () => { const l = restoId && lireLocal(restoId, moi.id); if (l) void envoyer(l).catch(() => {}); };
    window.addEventListener('online', auRetour);
    return () => window.removeEventListener('online', auRetour);
  }, [restoId, moi.id, envoyer]);

  async function valider() {
    if (!b || !restoId) return;
    setOccupee(true);
    setErreur(null);
    clearTimeout(minuteur.current);
    try {
      await envoyer(b);
      await store.validerNote(restoId);
      store.signaler(id);
      await rechargerApp();
      aller(`sortie/${id}`, true);
    } catch {
      setErreur("Pas de réseau : ta note est gardée sur le téléphone. Valide-la quand le réseau revient.");
      setConfirmer(false);
      setOccupee(false);
    }
  }

  async function enregistrerRetouche() {
    if (!b) return;
    setOccupee(true);
    setErreur(null);
    try {
      await envoyer(b);
      await rechargerApp();
      aller(`sortie/${id}`, true);
    } catch {
      setErreur("La note n'a pas pu changer : soit pas de réseau, soit les notes viennent d'être révélées.");
      setOccupee(false);
    }
  }

  if (!d || !b) return null;

  const faits = criteresRemplis(b.criteres).length;
  const manque = phraseManquants(b.criteres);
  const pret = peutValider(b.criteres);

  return (
    <>
      <main className="ecran pb-[calc(160px+env(safe-area-inset-bottom))]!">
        <div className="flex items-center gap-(--space-3)">
          <button type="button" aria-label="Retour" className="bouton-rond" onClick={() => aller(`sortie/${id}`)}>
            <Icone nom="arrow-left" taille={22} />
          </button>
          <div className="flex min-w-0 flex-1 flex-col">
            <h1 className="titre-2">Ta note</h1>
            <p className="legende une-ligne text-(--ink-muted)">Cachée jusqu'à la révélation</p>
          </div>
          {/* La crotte réagit à la note en cours : réfléchit tant que rien n'est noté. */}
          <Mascotte note={faits > 0 ? noteIndividuelle(b.criteres) : null} taille={64} />
        </div>

        <div className="flex flex-col gap-(--space-3)">
          {CRITERES.map((c) => (
            <Critere key={c} critere={c} valeur={b.criteres[c] ?? 0} facultatif={FACULTATIFS.includes(c)}
              onChange={(v) => modifier({ criteres: { ...b.criteres, [c]: v } })} />
          ))}
        </div>

        {mot ? (
          <Champ libelle="Un mot sur ce resto" multiligne maxLength={1000} value={b.commentaire ?? ''}
            aide="Visible après la révélation."
            onChange={(e) => modifier({ commentaire: e.target.value || null })} />
        ) : (
          <Bouton variante="discret" icone="plus" onClick={() => setMot(true)}>Ajouter un mot</Bouton>
        )}

        {erreur && <Message ton="horsligne">{erreur}</Message>}
      </main>

      <div className="barre-action relevee">
        <div className="flex items-center justify-between gap-(--space-3)">
          <span className="corps-fort whitespace-nowrap">{faits} critère{faits > 1 ? 's' : ''} sur 6</span>
          {manque && <span className="legende une-ligne text-(--ink-muted)">{manque}</span>}
        </div>
        {retouche
          ? <Bouton pleineLargeur disabled={!pret || occupee} onClick={() => void enregistrerRetouche()}>Enregistrer</Bouton>
          : <Bouton pleineLargeur disabled={!pret} onClick={() => setConfirmer(true)}>Valider ma note</Bouton>}
      </div>

      {confirmer && (
        <>
          <div className="voile" onClick={() => setConfirmer(false)} />
          <div className="feuille" role="dialog" aria-modal="true" aria-labelledby="valider-titre">
            <div className="flex items-center justify-between gap-(--space-3)">
              <h2 id="valider-titre" className="titre-3">Valider ta note ?</h2>
              <NoteChiffre valeur={noteIndividuelle(b.criteres) ?? 0} taille="m" />
            </div>
            <p className="corps">Tu pourras encore la retoucher jusqu'à la révélation.</p>
            {/* Étape facultative, juste avant de valider : des photos de la sortie. */}
            {d && (
              <section className="flex flex-col gap-(--space-2)" aria-label="Photos de la sortie">
                {/* Sans photo : une grande zone. Dès la première, une rangée qui défile, avec « Ajouter » en tête. */}
                {d.photos.length === 0 && envoiPhotos === 0
                  ? <BoutonPhoto sortieId={d.sortie.id} recharger={rechargerSortie} variante="zone" libelle="Ajouter des photos" onEnvoi={setEnvoiPhotos} />
                  : <Photos photos={d.photos} profils={profils} recharger={rechargerSortie} croix enCours={envoiPhotos}
                      ajout={<BoutonPhoto sortieId={d.sortie.id} recharger={rechargerSortie} variante="tuile" onEnvoi={setEnvoiPhotos} />} />}
              </section>
            )}
            <div className="grid grid-cols-2 gap-(--space-2)">
              <Bouton variante="secondaire" pleineLargeur onClick={() => setConfirmer(false)}>Retour</Bouton>
              <Bouton pleineLargeur disabled={occupee} onClick={() => void valider()}>Valider</Bouton>
            </div>
          </div>
        </>
      )}
    </>
  );
}
