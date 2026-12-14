import { useState } from 'react';
import { LIMITES_PROFIL, nettoyerSansMoi } from '../domain/regles';
import { Champ, Icone, Message } from '../ds';
import { useApp } from '../lib/app';

/** Surnom, plat totem et « sans moi » : enregistrés en quittant le champ (ou à chaque ajout/retrait). */
export function ProfilFun() {
  const { moi, store, recharger } = useApp();
  const [surnom, setSurnom] = useState(moi.surnom ?? '');
  const [plat, setPlat] = useState(moi.platTotem ?? '');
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
      <section className="flex flex-col gap-(--space-3)">
        <Champ libelle="Surnom" placeholder="Reine du houmous" maxLength={LIMITES_PROFIL.surnom} value={surnom}
          onChange={(e: React.ChangeEvent<HTMLInputElement>) => setSurnom(e.target.value)}
          onBlur={() => { if (surnom.trim() !== (moi.surnom ?? '')) void enregistrer({ surnom }); }} />
        <Champ libelle="Plat totem" placeholder="Le mafé de patate douce" maxLength={LIMITES_PROFIL.platTotem} value={plat}
          onChange={(e: React.ChangeEvent<HTMLInputElement>) => setPlat(e.target.value)}
          onBlur={() => { if (plat.trim() !== (moi.platTotem ?? '')) void enregistrer({ platTotem: plat }); }} />
      </section>

      <section className="flex flex-col gap-(--space-2)">
        <h2 className="titre-4">Sans moi</h2>
        <p className="legende text-(--ink-muted)">Rappelé sur la fiche d'un resto qui en parle.</p>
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
