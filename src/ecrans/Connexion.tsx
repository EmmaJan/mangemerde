import { useEffect, useState } from 'react';
import { ErreurCode, store, type Profil } from '../data';
import { asset, Avatar, Bouton, Champ, InstallerApp, Message } from '../ds';
import { biometrieIci, textesBiometrie } from '../lib/biometrie';
import { codeDansAdresse, formaterCode } from '../lib/code';
import { CrotteCoucou, FondQuiPetille } from './CrotteCoucou';
import { CadreDamier } from './Damier';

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
 * avec son code d'invitation, puis proposer Face ID ou Touch ID. En démo : on choisit qui on est.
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
  const code = codeDansAdresse();
  return (
    <Cadre coucou={false}>
      <InstallerApp />
      {code && (
        <Message ton="info" titre={`Ton code : ${code}`}>Tu le taperas dans l'app, une fois installée.</Message>
      )}
      <Bouton variante="discret" pleineLargeur onClick={onContinuer}>Continuer dans Safari</Bouton>
    </Cadre>
  );
}

const ERREURS = {
  code: 'Ce code ne marche pas.',
  deja: 'Ce code a déjà servi. Demande-en un nouveau.',
  trop: "Trop d'essais. Réessaie dans un quart d'heure.",
  reseau: 'Pas de réseau. Réessaie dans un instant.'
} as const;

/** Connexion avec le code d'invitation reçu de la main à la main, puis Face ID ou Touch ID. */
function ParCode({ onConnectee }: { onConnectee: (id: string) => void }) {
  const [code, setCode] = useState(codeDansAdresse);
  const [etape, setEtape] = useState<'code' | 'faceid'>('code');
  const [erreur, setErreur] = useState<string | null>(null);
  const [occupee, setOccupee] = useState(false);
  const [connectee, setConnectee] = useState<string | null>(null);
  const passkeyIci = store.passkeyPossible() && lire(CLE_PASSKEY) === '1';
  const bio = textesBiometrie(biometrieIci());
  const complet = code.replace('-', '').length === 8;

  async function entrer() {
    if (!complet) return;
    setOccupee(true);
    setErreur(null);
    try {
      const id = await store.connexionCode(code);
      history.replaceState(null, '', '#/');
      // Première connexion sur ce téléphone : on propose Face ID ou Touch ID pour les suivantes.
      if (store.passkeyPossible() && lire(CLE_PASSKEY) === null) { setConnectee(id); setEtape('faceid'); }
      else onConnectee(id);
    } catch (e) {
      setErreur(ERREURS[e instanceof ErreurCode ? e.raison : 'reseau']);
    } finally {
      setOccupee(false);
    }
  }

  async function avecFaceId() {
    setErreur(null);
    try {
      onConnectee(await store.connexionPasskey());
    } catch {
      setErreur("Ça n'a pas marché. Entre ton code d'invitation.");
    }
  }

  async function activerFaceId() {
    setOccupee(true);
    try {
      await store.creerPasskey();
      ecrire(CLE_PASSKEY, '1');
    } catch {
      // Refusé ou impossible : la session reste ouverte, et on ne repropose pas.
      ecrire(CLE_PASSKEY, '0');
    }
    onConnectee(connectee!);
  }

  if (etape === 'faceid') {
    return (
      <CadreDamier>
        <div className="flex flex-col gap-(--space-1)">
          <h2 className="titre-2">Plus de code</h2>
          <p className="corps">{bio.phrase}</p>
        </div>
        <div className="flex flex-col gap-(--space-2)">
          <Bouton pleineLargeur disabled={occupee} onClick={() => void activerFaceId()}>{bio.bouton}</Bouton>
          <Bouton variante="discret" pleineLargeur onClick={() => { ecrire(CLE_PASSKEY, '0'); onConnectee(connectee!); }}>Plus tard</Bouton>
        </div>
      </CadreDamier>
    );
  }

  return (
    <CadreDamier>
      {passkeyIci && (
        <>
          <Bouton pleineLargeur onClick={() => void avecFaceId()}>{bio.bouton === 'Activer' ? 'Se connecter sans code' : bio.bouton}</Bouton>
          <p className="legende text-center text-(--ink-muted)">Ou entre ton code d'invitation :</p>
        </>
      )}
      <form className="flex flex-col gap-(--space-4)" onSubmit={(e) => { e.preventDefault(); void entrer(); }}>
        <div className="code-invitation">
          <Champ libelle="Ton code d'invitation" placeholder="XXXX-XXXX" value={code} required
            autoComplete="one-time-code" autoCapitalize="characters" autoCorrect="off" spellCheck={false}
            maxLength={9} inputMode="text" erreur={erreur ?? undefined}
            onChange={(e) => { setCode(formaterCode(e.target.value)); setErreur(null); }} />
        </div>
        <Bouton type="submit" variante={passkeyIci ? 'secondaire' : 'principal'} pleineLargeur
          className={!passkeyIci && complet && !occupee ? 'entree-pret' : undefined}
          disabled={occupee || !complet}>{occupee ? 'Un instant…' : 'Entrer'}</Bouton>
      </form>
    </CadreDamier>
  );
}

function ChoixDemo({ onConnectee }: { onConnectee: (id: string) => void }) {
  const [profils, setProfils] = useState<Profil[]>([]);
  useEffect(() => { void store.profils().then(setProfils); }, []);

  async function choisir(id: string) {
    onConnectee(await store.connexionCode(id));
  }

  return (
    <CadreDamier>
      <h2 className="titre-2">Tu es qui ?</h2>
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
    </CadreDamier>
  );
}
