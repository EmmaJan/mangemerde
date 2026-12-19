import { useState } from 'react';
import { LIMITES_PROFIL, nettoyerSansMoi } from '../domain/regles';
import { Champ, Icone, Message } from '../ds';
import { useApp } from '../lib/app';

/** Une ligne à lire ; on la touche pour la modifier, et elle s'enregistre en quittant le champ. */
function LigneModifiable({ libelle, valeur, exemple, max, onEnregistrer }: {
  libelle: string; valeur: string | null; exemple: string; max: number; onEnregistrer: (v: string) => void;
}) {
  const [edition, setEdition] = useState(false);
  const [texte, setTexte] = useState(valeur ?? '');
  if (edition) {
    return (
      <form className="py-(--space-2)" onSubmit={(e) => { e.preventDefault(); (document.activeElement as HTMLElement | null)?.blur(); }}>
        <Champ libelle={libelle} placeholder={exemple} maxLength={max} value={texte} autoFocus enterKeyHint="done"
          onChange={(e: React.ChangeEvent<HTMLInputElement>) => setTexte(e.target.value)}
          onBlur={() => { setEdition(false); if (texte.trim() !== (valeur ?? '')) onEnregistrer(texte); }} />
      </form>
    );
  }
  return (
    <button type="button" className="ligne-modif" onClick={() => { setTexte(valeur ?? ''); setEdition(true); }}>
      <span className="flex min-w-0 flex-col">
        <span className="legende text-(--ink-muted)">{libelle}</span>
        <span className={`corps-fort une-ligne ${valeur ? '' : 'text-(--ink-muted)'}`}>{valeur || `Ex. : ${exemple}`}</span>
      </span>
      <Icone nom="caret-right" taille={18} className="flex-none text-(--ink-muted)" />
    </button>
  );
}

/** Surnom, plat totem et « sans moi », en deux blocs de la fiche Profil. */
export function ProfilFun() {
  const { moi, store, recharger } = useApp();
  const [mot, setMot] = useState('');
  const [erreur, setErreur] = useState<string | null>(null);

  async function enregistrer(maj: Parameters<typeof store.modifierProfil>[0]) {
    setErreur(null);
    try {
      await store.modifierProfil(maj);
      await recharger();
    } catch {
      setErreur("Ça n'a pas été enregistré. Vérifie le réseau.");
    }
  }

  function ajouter() {
    const liste = nettoyerSansMoi([...moi.sansMoi, mot]);
    setMot('');
    if (liste.length !== moi.sansMoi.length) void enregistrer({ sansMoi: liste });
  }

  const plein = moi.sansMoi.length >= LIMITES_PROFIL.sansMoi;

  return (
    <>
      <section className="bloc">
        <h2 className="titre-4">Moi à table</h2>
        <LigneModifiable libelle="Surnom" valeur={moi.surnom} exemple="Reine du houmous" max={LIMITES_PROFIL.surnom}
          onEnregistrer={(v) => void enregistrer({ surnom: v })} />
        <LigneModifiable libelle="Plat totem" valeur={moi.platTotem} exemple="Le mafé de patate douce" max={LIMITES_PROFIL.platTotem}
          onEnregistrer={(v) => void enregistrer({ platTotem: v })} />
      </section>

      <section className="bloc gap-(--space-2)">
        <h2 className="titre-4">Sans moi</h2>
        {moi.sansMoi.length > 0 && (
          <ul className="flex flex-wrap gap-(--space-2)">
            {moi.sansMoi.map((m) => (
              <li key={m}>
                <button type="button" aria-label={`Retirer ${m}`}
                  className="corps flex items-center gap-1 rounded-(--radius-pill) bg-(--surface-container) py-1.5 pl-3 pr-2"
                  onClick={() => void enregistrer({ sansMoi: moi.sansMoi.filter((x) => x !== m) })}>
                  {m} <Icone nom="x" taille={16} />
                </button>
              </li>
            ))}
          </ul>
        )}
        {!plein && (
          <form className="contents" onSubmit={(e) => { e.preventDefault(); ajouter(); }}>
            <Champ libelle="Ajouter" placeholder="Coriandre, champignons…" maxLength={LIMITES_PROFIL.motSansMoi}
              enterKeyHint="done" value={mot}
              onChange={(e: React.ChangeEvent<HTMLInputElement>) => setMot(e.target.value)}
              onBlur={() => { if (mot.trim()) ajouter(); }} />
          </form>
        )}
      </section>
      {erreur && <Message ton="erreur">{erreur}</Message>}
    </>
  );
}
