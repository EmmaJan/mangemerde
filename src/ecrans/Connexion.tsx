import { useEffect, useState } from 'react';
import { store, type Profil } from '../data';
import { asset, Avatar, Bouton, Champ, CodeConnexion, Message } from '../ds';

/** Connexion par code à 6 chiffres reçu par e-mail. En démo : on choisit qui on est. */
export function Connexion({ onConnectee }: { onConnectee: (id: string) => void }) {
  return store.mode === 'demo' ? <ChoixDemo onConnectee={onConnectee} /> : <ParCode onConnectee={onConnectee} />;
}

function Logo() {
  return <img src={asset('principal-rouge')} alt="MangeMerde" width={180} className="self-center mt-(--space-6)" />;
}

function ParCode({ onConnectee }: { onConnectee: (id: string) => void }) {
  const [email, setEmail] = useState(() => localStorage.getItem('mangemerde-email') ?? '');
  const [envoye, setEnvoye] = useState(false);
  const [erreur, setErreur] = useState<string | null>(null);
  const [occupee, setOccupee] = useState(false);
  const [essai, setEssai] = useState(0);

  async function envoyer() {
    setOccupee(true);
    setErreur(null);
    try {
      await store.envoyerCode(email.trim());
      localStorage.setItem('mangemerde-email', email.trim());
      setEnvoye(true);
    } catch {
      setErreur("Cette adresse n'est pas dans le groupe.");
    } finally {
      setOccupee(false);
    }
  }

  async function verifier(code: string) {
    setErreur(null);
    try {
      await store.verifierCode(email.trim(), code);
      const id = await store.session();
      if (id) onConnectee(id);
    } catch {
      setErreur('Ce code ne marche pas.');
      setEssai((n) => n + 1);
    }
  }

  if (!envoye) {
    return (
      <main className="ecran">
        <Logo />
        <h1 className="titre-2">Connexion</h1>
        <form className="flex flex-col gap-(--space-4)" onSubmit={(e) => { e.preventDefault(); void envoyer(); }}>
          <Champ libelle="Ton e-mail" type="email" autoComplete="email" inputMode="email" required
            value={email} onChange={(e) => setEmail(e.target.value)} erreur={erreur ?? undefined} />
          <Bouton type="submit" pleineLargeur disabled={occupee || !email.includes('@')}>Recevoir un code</Bouton>
        </form>
      </main>
    );
  }

  return (
    <main className="ecran">
      <Logo />
      <div className="flex flex-col gap-(--space-1)">
        <h1 className="titre-2">Ton code</h1>
        <p className="corps une-ligne">Envoyé à {email}</p>
      </div>
      <CodeConnexion key={essai} erreur={erreur ?? undefined} onComplet={(c) => void verifier(c)} />
      <Bouton variante="discret" onClick={() => void envoyer()} disabled={occupee}>Renvoyer le code</Bouton>
    </main>
  );
}

function ChoixDemo({ onConnectee }: { onConnectee: (id: string) => void }) {
  const [profils, setProfils] = useState<Profil[]>([]);
  useEffect(() => { void store.profils().then(setProfils); }, []);

  async function choisir(id: string) {
    await store.verifierCode(id, '');
    onConnectee(id);
  }

  return (
    <main className="ecran">
      <Logo />
      <h1 className="titre-2">Tu es qui ?</h1>
      <div className="flex flex-col gap-(--space-2)">
        {profils.map((p) => (
          <button key={p.id} type="button" onClick={() => void choisir(p.id)}
            className="flex items-center gap-(--space-3) rounded-(--radius-lg) bg-(--surface-raised) px-(--space-4) py-(--space-3) text-left">
            <Avatar avatar={p.avatar} nom={p.prenom} taille={48} />
            <span className="corps-fort">{p.prenom}</span>
          </button>
        ))}
      </div>
      <Message ton="info" titre="Mode démo">
        Les données restent dans ce navigateur. Ouvre un onglet par amie pour jouer une sortie à trois.
      </Message>
    </main>
  );
}
