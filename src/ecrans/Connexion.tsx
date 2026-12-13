import { useEffect, useState } from 'react';
import { store, type Profil } from '../data';
import { asset, Avatar, Bouton, Champ, CodeConnexion, InstallerApp, Message } from '../ds';
import { biometrieIci, textesBiometrie } from '../lib/biometrie';
import { CrotteCoucou, FondQuiPetille } from './CrotteCoucou';

const CLE_EMAIL = 'mangemerde-email';
const CLE_PASSKEY = 'mangemerde-passkey';
const CLE_SAFARI = 'mangemerde-continuer-safari';

const lire = (k: string) => { try { return localStorage.getItem(k); } catch { return null; } };
const ecrire = (k: string, v: string) => { try { localStorage.setItem(k, v); } catch { /* navigation privée */ } };

/** Sur iPhone, dans Safari et pas depuis l'écran d'accueil. */
export function doitInstaller(): boolean {
  const ios = /iPhone|iPad|iPod/.test(navigator.userAgent);
  const installee = matchMedia('(display-mode: standalone)').matches || (navigator as { standalone?: boolean }).standalone === true;
  return ios && !installee && lire(CLE_SAFARI) !== '1';
}

/**
 * Arrivée dans l'app : l'installer sur l'écran d'accueil (iPhone), puis se connecter
 * avec un code reçu par e-mail, puis proposer Face ID. En démo : on choisit qui on est.
 */
export function Connexion({ onConnectee }: { onConnectee: (id: string) => void }) {
  const [installer, setInstaller] = useState(doitInstaller);
  if (installer) return <Installer onContinuer={() => { ecrire(CLE_SAFARI, '1'); setInstaller(false); }} />;
  return store.mode === 'demo' ? <ChoixDemo onConnectee={onConnectee} /> : <ParCode onConnectee={onConnectee} />;
}

/**
 * La page d'arrivée, le seul écran avec un dégradé : le logo tombe et rebondit,
 * l'assiette se pose, la mascotte en sort et fait coucou, de petites crottes
 * montent en fond, puis la feuille du formulaire arrive.
 */
function Cadre({ coucou = true, children }: { coucou?: boolean; children: React.ReactNode }) {
  return (
    <main className="entree flex min-h-dvh flex-col">
      <FondQuiPetille />
      <div className="relative flex flex-1 flex-col items-center justify-center gap-(--space-5) px-(--space-5) pt-[calc(var(--space-6)+env(safe-area-inset-top))] pb-(--space-6)">
        <img src={asset('principal-beige')} alt="MangeMerde" className="entree-logo w-full max-w-72" />
        {coucou && <CrotteCoucou taille={Math.round(Math.min(220, Math.max(140, window.innerHeight * 0.27)))} />}
      </div>
      <section className="entree-feuille relative flex flex-col gap-(--space-4) rounded-t-(--radius-2xl) bg-(--surface) px-(--space-4) pt-(--space-5) pb-[calc(var(--space-6)+env(safe-area-inset-bottom))]">
        {children}
      </section>
    </main>
  );
}

function Installer({ onContinuer }: { onContinuer: () => void }) {
  return (
    <Cadre coucou={false}>
      <InstallerApp />
      <Bouton variante="discret" pleineLargeur onClick={onContinuer}>Continuer dans Safari</Bouton>
    </Cadre>
  );
}

function ParCode({ onConnectee }: { onConnectee: (id: string) => void }) {
  const [email, setEmail] = useState(() => lire(CLE_EMAIL) ?? '');
  const [etape, setEtape] = useState<'email' | 'code' | 'faceid'>('email');
  const [erreur, setErreur] = useState<string | null>(null);
  const [occupee, setOccupee] = useState(false);
  const [essai, setEssai] = useState(0);
  const [connectee, setConnectee] = useState<string | null>(null);
  const passkeyIci = store.passkeyPossible() && lire(CLE_PASSKEY) === '1';
  const bio = textesBiometrie(biometrieIci());

  async function envoyer() {
    setOccupee(true);
    setErreur(null);
    try {
      await store.envoyerCode(email.trim());
      ecrire(CLE_EMAIL, email.trim());
      setEtape('code');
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
      if (!id) return;
      // Première connexion sur ce téléphone : on propose Face ID ou Touch ID pour les suivantes.
      if (store.passkeyPossible() && lire(CLE_PASSKEY) === null) { setConnectee(id); setEtape('faceid'); }
      else onConnectee(id);
    } catch {
      setErreur('Ce code ne marche pas.');
      setEssai((n) => n + 1);
    }
  }

  async function avecFaceId() {
    setErreur(null);
    try {
      onConnectee(await store.connexionPasskey());
    } catch {
      setErreur("Ça n'a pas marché. Reçois un code par e-mail.");
    }
  }

  async function activerFaceId() {
    setOccupee(true);
    try {
      await store.creerPasskey();
      ecrire(CLE_PASSKEY, '1');
    } catch {
      // Refusé ou impossible : on garde le code par e-mail, et on ne repropose pas.
      ecrire(CLE_PASSKEY, '0');
    }
    onConnectee(connectee!);
  }

  if (etape === 'faceid') {
    return (
      <Cadre>
        <div className="flex flex-col gap-(--space-1)">
          <h1 className="titre-2">Plus de code</h1>
          <p className="corps">{bio.phrase}</p>
        </div>
        <div className="flex flex-col gap-(--space-2)">
          <Bouton pleineLargeur disabled={occupee} onClick={() => void activerFaceId()}>{bio.bouton}</Bouton>
          <Bouton variante="discret" pleineLargeur onClick={() => { ecrire(CLE_PASSKEY, '0'); onConnectee(connectee!); }}>Plus tard</Bouton>
        </div>
      </Cadre>
    );
  }

  if (etape === 'code') {
    return (
      <Cadre coucou={false}>
        <div className="flex flex-col gap-(--space-1)">
          <h1 className="titre-2">Ton code</h1>
          <p className="corps une-ligne">Envoyé à {email}</p>
        </div>
        <CodeConnexion key={essai} erreur={erreur ?? undefined} onComplet={(c) => void verifier(c)} />
        <Bouton variante="discret" onClick={() => void envoyer()} disabled={occupee}>Renvoyer le code</Bouton>
      </Cadre>
    );
  }

  return (
    <Cadre>
      <h1 className="sr-only">Connexion</h1>
      {passkeyIci && (
        <>
          <Bouton pleineLargeur onClick={() => void avecFaceId()}>{bio.bouton === 'Activer' ? 'Se connecter sans code' : bio.bouton}</Bouton>
          <p className="legende text-center text-(--ink-muted)">Ou reçois un code par e-mail :</p>
        </>
      )}
      <form className="flex flex-col gap-(--space-4)" onSubmit={(e) => { e.preventDefault(); void envoyer(); }}>
        <Champ libelle="Ton e-mail" type="email" autoComplete="email" inputMode="email" required
          value={email} onChange={(e) => setEmail(e.target.value)} erreur={erreur ?? undefined} />
        <Bouton type="submit" variante={passkeyIci ? 'secondaire' : 'principal'} pleineLargeur
          className={!passkeyIci && /.+@.+\..+/.test(email) && !occupee ? 'entree-pret' : undefined}
          disabled={occupee || !email.includes('@')}>Recevoir un code</Bouton>
      </form>
    </Cadre>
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
    <Cadre>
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
    </Cadre>
  );
}
