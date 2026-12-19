import { Avatar, Bouton, Icone, LigneResto, NoteMerdes } from '../ds';
import { aller, useApp } from '../lib/app';
import { useNotesDe } from '../lib/useNotesDe';

/** Profil d'une copine, en lecture seule : ce qu'elle a rempli, ses notes révélées, ses idées. */
export function Copine({ id }: { id: string }) {
  const { profils, restos, sorties, moi } = useApp();
  const p = profils.find((x) => x.id === id);
  const verdicts = useNotesDe(id);
  const retour = () => (history.length > 1 ? history.back() : aller('moi'));

  if (!p) return (
    <main className="ecran">
      <p className="corps">Cette copine n'est plus dans la bande.</p>
      <Bouton variante="secondaire" onClick={retour}>Retour</Bouton>
    </main>
  );
  if (p.id === moi.id) { aller('moi', true); return null; }

  const testes = new Set(sorties.map((s) => s.restaurantId));
  const idees = restos.filter((r) => r.ajoutePar === id && !testes.has(r.id));
  const tries = verdicts ? [...verdicts].sort((a, b) => b.note - a.note) : [];
  const prefere = tries.length > 1 ? tries[0] : null;
  const dur = tries.length > 1 && tries[tries.length - 1].note < tries[0].note ? tries[tries.length - 1] : null;

  return (
    <main className="ecran">
      <button type="button" aria-label="Retour" className="bouton-rond" onClick={retour}>
        <Icone nom="arrow-left" taille={22} />
      </button>
      <section className="fiche-id">
        <Avatar avatar={p.avatar} nom={p.prenom} taille={160} />
        <h1 className="titre-1 mt-(--space-2)">{p.prenom}</h1>
        {p.surnom && <p className="corps-l text-(--ink-muted)">{p.surnom}</p>}
      </section>

      {(p.platTotem || p.sansMoi.length > 0) && (
        <section className="bloc">
          <h2 className="titre-4">{p.prenom} à table</h2>
          {p.platTotem && <p className="corps"><span className="text-(--ink-muted)">Plat totem : </span>{p.platTotem}</p>}
          {p.sansMoi.length > 0 && (
            <>
              <p className="corps text-(--ink-muted)">Sans elle :</p>
              <ul className="flex flex-wrap gap-(--space-2)">
                {p.sansMoi.map((m) => <li key={m} className="corps rounded-(--radius-pill) bg-(--surface-container) px-3 py-1.5">{m}</li>)}
              </ul>
            </>
          )}
        </section>
      )}

      {(prefere || dur) && (
        <section className="bloc">
          <h2 className="titre-4">Petits faits</h2>
          {prefere && <p className="corps"><span className="text-(--ink-muted)">Son coup de cœur : </span>{prefere.resto.nom}</p>}
          {dur && <p className="corps"><span className="text-(--ink-muted)">Son verdict le plus dur : </span>{dur.resto.nom}</p>}
        </section>
      )}

      <section className="bloc">
        <h2 className="titre-4">Ses verdicts</h2>
        {verdicts === null ? <p className="corps text-(--ink-muted)">Ça mijote…</p>
          : verdicts.length === 0 ? <p className="corps text-(--ink-muted)">Rien de révélé pour l'instant.</p>
          : verdicts.map((v) => (
            <button key={v.resto.id} type="button" className="ligne-modif" onClick={() => aller(`resto/${v.resto.id}`)}>
              <span className="corps-fort une-ligne min-w-0">{v.resto.nom}</span>
              <span className="flex flex-none items-center gap-(--space-2)">
                <NoteMerdes valeur={v.note} taille={16} />
                <span className="corps-fort tabular-nums">{v.note.toLocaleString('fr-FR', { maximumFractionDigits: 1 })}</span>
              </span>
            </button>
          ))}
      </section>

      {idees.length > 0 && (
        <section className="bloc">
          <h2 className="titre-4">Ses idées à tester</h2>
          {idees.map((r) => (
            <LigneResto key={r.id} nom={r.nom} quartier={r.quartier ?? undefined} regime={r.regime} onClick={() => aller(`resto/${r.id}`)} />
          ))}
        </section>
      )}
    </main>
  );
}
