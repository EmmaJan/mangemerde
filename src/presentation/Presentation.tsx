import { useEffect, useState, type CSSProperties, type ReactNode } from 'react';
import {
  asset, Avatar, CarteResto, Critere, Distinction, Icone, LigneResto, Mascotte, NoteChiffre, NoteMerdes
} from '../ds';
import { useApparitions, useAvancement, useEtapeActive, useVisible } from './mouvement';

/**
 * Page de présentation publique (/presentation) : la bêta de MangeMerde.
 * Elle vit à côté de l'app privée et n'utilise ni Supabase ni Google.
 * Les données affichées sont celles de la démo, toutes fictives.
 */

const NOTE = 8.7;

const DOULEURS = [
  { titre: 'Les avis se copient', texte: 'Le premier qui dit « bof » a décidé pour tout le monde.' },
  { titre: 'Les adresses se perdent', texte: 'Le nom du thaï de mars est quelque part dans le groupe, 2 000 messages plus haut.' },
  { titre: 'Les envies s’accumulent', texte: 'Chacun a sa liste. Personne ne sait laquelle ouvrir le vendredi soir.' }
];

const ETAPES = [
  {
    sur: 'Choisir',
    titre: 'Trop d’envies, pas d’avis ? Glisse.',
    texte: 'Les envies de la bande défilent en cartes, avec le nom de la personne qui l’a proposée. À droite, on y va. À gauche, pas ce soir. Liste vide ? L’app propose des restos du coin.'
  },
  {
    sur: 'Noter',
    titre: 'Pas d’étoiles. Des crottes.',
    texte: 'Six critères de 1 à 10 : plats, originalité, ambiance, service, localisation, prix. Chacun note sans voir les autres, et la note validée ne bouge plus.'
  },
  {
    sur: 'Découvrir',
    titre: 'Les notes tombent ensemble.',
    texte: 'Quand le dernier valide, les notes s’affichent chez chacun au même moment. Coup de cœur au-dessus de 8, à fuir sous 4.'
  },
  {
    sur: 'Classer',
    titre: 'Le palmarès se remplit.',
    texte: 'Chaque resto testé prend sa place, avec la carte, les photos des plats et la date. Le jour où on te demande une adresse, tu l’as.'
  }
];

const PALMARES = [
  { nom: 'Le Radis Rieur', quartier: 'Paris 19e', regime: 'Vegan' as const, note: 8.7 },
  { nom: 'Le Comptoir des Pois', quartier: 'Paris 20e', regime: 'Vegan' as const, note: 7.9 },
  { nom: 'Chez Lentille', quartier: 'Grenoble', regime: 'Végé' as const, note: 6.4 },
  { nom: 'Le Vieux Navet', quartier: 'Paris 11e', regime: 'Végé' as const, note: 3.2 }
];

const PRINCIPES = [
  { icone: 'eye-slash', titre: 'Pas de pub', texte: 'Aucun resto ne paie pour remonter dans l’app.' },
  { icone: 'bell', titre: 'Pas de notification', texte: 'Une pastille « À noter », et c’est tout.' },
  { icone: 'list-bullets', titre: 'Pas de points entre amis', texte: 'Les restos se classent, pas les gens.' },
  { icone: 'user-circle', titre: 'Tes notes restent à toi', texte: 'Elles ne sont ni publiques ni revendues.' }
];

const RECOIS = ['L’app complète, gratuite pendant toute la bêta', 'Un code d’accès pour chaque personne de ta bande', 'Les nouveautés avant tout le monde'];
const DEMANDE = ['Noter au moins [NOMBRE] sorties pendant la bêta', 'Répondre à un court questionnaire à la fin', 'Nous dire ce qui coince, quand ça coince'];

const FAQ = [
  { q: 'C’est vraiment gratuit ?', r: 'Oui, pendant toute la bêta. On te prévient avant tout changement.' },
  { q: 'Faut-il télécharger une app ?', r: 'Non. Elle s’ouvre dans le navigateur et s’ajoute à l’écran d’accueil, sur iPhone comme sur Android.' },
  { q: 'Et si quelqu’un ne note jamais ?', r: 'Dès que deux personnes ont noté, elles peuvent révéler quand même. La note se recalcule quand le retardataire arrive.' },
  { q: 'On peut changer sa note ?', r: 'Pas une fois validée. C’est ce qui rend la révélation honnête.' },
  { q: 'Qui choisit les bandes testeuses ?', r: 'L’équipe, en variant les villes et les tailles de bande. [CRITÈRES À PRÉCISER]' }
];

/** Apparition au scroll : `i` décale l'entrée des éléments d'un même groupe. */
const apparait = (i = 0): { 'data-apparait': true; style: CSSProperties } =>
  ({ 'data-apparait': true, style: { '--i': i } as CSSProperties });

export function Presentation() {
  useApparitions();
  const avancement = useAvancement();
  const [enHaut, setEnHaut] = useState(true);
  useEffect(() => {
    const surScroll = () => setEnHaut(window.scrollY < 24);
    surScroll();
    window.addEventListener('scroll', surScroll, { passive: true });
    return () => window.removeEventListener('scroll', surScroll);
  }, []);

  return (
    <>
      <div className="pr-progression" style={{ transform: `scaleX(${avancement})` }} aria-hidden="true" />
      <nav className={`pr-nav ${enHaut ? '' : 'pr-nav-colle'}`} aria-label="Navigation">
        <div className="pr-wrap pr-nav-in">
          <a href="#haut" aria-label="MangeMerde, haut de page"><img src={asset('principal-rouge')} alt="MangeMerde" className="pr-logo" /></a>
          <div className="pr-nav-liens">
            <a href="#fonctionnement" className="pr-lien">Fonctionnement</a>
            <a href="#beta" className="pr-lien">La bêta</a>
            <a href="#faq" className="pr-lien">FAQ</a>
            <a href="#inscription" className="pr-cta pr-cta-petit">Rejoindre la bêta</a>
          </div>
        </div>
      </nav>

      <main id="haut">
        <Hero />
        <Probleme />
        <Fonctionnement />
        <Citation />
        <Principes />
        <Beta />
        <InscriptionEtFaq />
      </main>

      <footer className="pr-pied">
        <div className="pr-wrap pr-pied-in">
          <div className="pr-pied-marque">
            <img src={asset('favicon-rouge')} alt="" width={32} height={32} />
            <p className="legende">MangeMerde, né d’une bande de trois copines végé à Paris.</p>
          </div>
          <p className="legende pr-muet">Mentions légales · Confidentialité · Contact</p>
        </div>
      </footer>
    </>
  );
}

function Hero() {
  const [ref, vu] = useVisible<HTMLDivElement>(0.4);
  const mots = 'Notez vos restos entre amis. Même ceux où vous avez mangé de la merde.'.split(' ');
  return (
    <header className="pr-wrap pr-hero">
      <div className="pr-hero-carte">
        <div className="pr-hero-texte">
          <span className="pr-pastille pr-entre" style={{ '--i': 0 } as CSSProperties}>Bêta gratuite · [NOMBRE] places</span>
          <h1 className="titre-xl pr-geant">
            {mots.map((m, i) => (
              <span key={i}><span className="pr-mot" style={{ '--i': i } as CSSProperties}>{m}</span>{i < mots.length - 1 ? ' ' : ''}</span>
            ))}
          </h1>
          <p className="corps-l pr-entre" style={{ '--i': 14 } as CSSProperties}>
            MangeMerde est le carnet de restos de ta bande. Chacun note en secret, et le verdict tombe pour tout le monde en même temps.
          </p>
          <div className="pr-actions pr-entre" style={{ '--i': 16 } as CSSProperties}>
            <a href="#inscription" className="pr-cta">Rejoindre la bêta</a>
            <a href="#fonctionnement" className="pr-lien pr-lien-fort">Voir comment ça marche</a>
          </div>
        </div>
        <div ref={ref} className="pr-hero-tel">
          <Telephone degrade>
            <p className="titre-2 pr-sur-degrade">Les masques tombent.</p>
            <div className={vu ? 'pr-saute' : 'pr-cache'}><Mascotte note={NOTE} taille={150} alt="Mascotte aux anges" /></div>
            <div className="pr-carte-note">
              {vu ? <NoteChiffre valeur={NOTE} taille="xl" compte /> : <NoteChiffre valeur={0} taille="xl" />}
              <NoteMerdes valeur={vu ? NOTE : 0} taille={26} />
            </div>
            {vu && <Distinction type="coup-de-coeur" anime />}
          </Telephone>
        </div>
      </div>
    </header>
  );
}

function Probleme() {
  return (
    <section className="pr-wrap pr-section">
      <EnTete sur="Le problème" titre="C’était bon ? Ça dépend de qui a parlé en premier." />
      <div className="pr-grille-3">
        {DOULEURS.map((d, i) => (
          <div key={d.titre} className="pr-douleur" {...apparait(i)}>
            <span className="note-m pr-brand">{i + 1}</span>
            <p className="titre-4">{d.titre}</p>
            <p className="corps pr-muet">{d.texte}</p>
          </div>
        ))}
      </div>
    </section>
  );
}

/** Les quatre étapes défilent à gauche ; le téléphone reste à droite et change d'écran. */
function Fonctionnement() {
  const [refs, active] = useEtapeActive(ETAPES.length);
  return (
    <section id="fonctionnement" className="pr-fond-container">
      <div className="pr-wrap pr-section">
        <EnTete sur="Fonctionnement" titre="Du « on va où ? » au palmarès, en quatre gestes." />
        <div className="pr-recit">
          <ol className="pr-etapes">
            {ETAPES.map((e, i) => (
              <li key={e.sur} ref={refs[i]} className={`pr-etape ${active === i ? 'pr-etape-active' : ''}`}>
                <p className="pr-sur">{i + 1} · {e.sur}</p>
                <h3 className="titre-2">{e.titre}</h3>
                <p className="corps-l">{e.texte}</p>
                {/* Sur téléphone, pas de colonne fixe : l'écran suit chaque étape. */}
                <div className="pr-tel-mobile"><Telephone><Ecran etape={i} actif={active === i} /></Telephone></div>
              </li>
            ))}
          </ol>
          <div className="pr-tel-fixe" aria-hidden="true">
            <Telephone>
              {ETAPES.map((e, i) => (
                <div key={e.sur} className={`pr-ecran-calque ${active === i ? 'pr-ecran-actif' : ''}`}>
                  <Ecran etape={i} actif={active === i} />
                </div>
              ))}
            </Telephone>
          </div>
        </div>
      </div>
    </section>
  );
}

function Ecran({ etape, actif }: { etape: number; actif: boolean }) {
  if (etape === 0) {
    return (
      <>
        <p className="titre-2 pr-titre-ecran">À tester</p>
        <div className={actif ? 'pr-carte-arrive' : ''}>
          <CarteResto nom="Le Radis Rieur" regime="Vegan" quartier="Paris 19e" prix="€€" ouverture="ouvert" statut="a-tester"
            ideeDe={{ nom: 'Mélanie', avatar: { accessoire: 'toque', couleur: 'sauge' } }} noteGoogle={{ note: 4.6, avis: 312 }} />
        </div>
        <div className="pr-choix">
          <span className="pr-rond pr-rond-non"><Icone nom="x" taille={28} /></span>
          <span className="pr-rond pr-rond-oui"><Icone nom="check" taille={28} /></span>
        </div>
      </>
    );
  }
  if (etape === 1) return <EcranNoter actif={actif} />;
  if (etape === 2) {
    return (
      <div className="pr-ecran-centre">
        <div className="pr-masques">
          {[0, 1, 2].map((i) => (
            <img key={i} src={asset('merde-masquee')} alt="" width={64} height={64}
              className={actif ? 'pr-masque-tombe' : ''} style={{ '--i': i } as CSSProperties} />
          ))}
        </div>
        <div className={actif ? 'pr-saute' : 'pr-cache'}>
          {actif && <NoteChiffre valeur={NOTE} taille="xl" compte />}
        </div>
        {actif && <Distinction type="coup-de-coeur" anime />}
      </div>
    );
  }
  return (
    <>
      <p className="titre-2 pr-titre-ecran">Nos restos</p>
      {PALMARES.map((r, i) => (
        <div key={r.nom} className={actif ? 'pr-ligne-arrive' : ''} style={{ '--i': i } as CSSProperties}>
          <LigneResto nom={r.nom} quartier={r.quartier} regime={r.regime} note={r.note} />
        </div>
      ))}
    </>
  );
}

/** Les crottes se remplissent une à une quand l'écran Noter devient visible. */
function EcranNoter({ actif }: { actif: boolean }) {
  const cibles = { plats: 9, ambiance: 8, service: 6, prix: 7 } as const;
  const [n, setN] = useState(0);
  useEffect(() => {
    if (!actif) { setN(0); return; }
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) { setN(10); return; }
    let i = 0;
    const t = window.setInterval(() => { i += 1; setN(i); if (i >= 10) window.clearInterval(t); }, 90);
    return () => window.clearInterval(t);
  }, [actif]);
  return (
    <>
      <p className="legende pr-muet pr-titre-ecran">Le Radis Rieur</p>
      <p className="titre-3 pr-titre-ecran">Ta note</p>
      {(Object.keys(cibles) as (keyof typeof cibles)[]).map((c) => (
        <Critere key={c} critere={c} valeur={Math.min(n, cibles[c])} />
      ))}
    </>
  );
}

function Citation() {
  return (
    <section className="pr-wrap pr-section">
      <div className="pr-citation" {...apparait()}>
        <div className="pr-citation-texte">
          <p className="titre-xl pr-grand">« Bon. On a mangé de la merde. Au moins, c’est noté. »</p>
          <p className="legende">Ce que l’app affiche après un resto raté.</p>
        </div>
        <div className="pr-citation-visuel">
          <Mascotte note={2.5} taille={88} alt="Mascotte dépitée" />
          <Distinction type="a-fuir" variante="tampon" taille={88} />
        </div>
      </div>
    </section>
  );
}

function Principes() {
  return (
    <section className="pr-wrap pr-section pr-section-serree">
      <EnTete sur="Nos principes" titre="Une app qui te laisse manger tranquille." />
      <div className="pr-grille-4">
        {PRINCIPES.map((p, i) => (
          <div key={p.titre} className="pr-tuile" {...apparait(i)}>
            <span className="pr-action"><Icone nom={p.icone} taille={28} /></span>
            <p className="titre-4">{p.titre}</p>
            <p className="corps pr-muet">{p.texte}</p>
          </div>
        ))}
      </div>
      <div className="pr-avatars" {...apparait(4)}>
        <div>
          <p className="titre-3">Chacun sa merde.</p>
          <p className="corps pr-muet">Neuf accessoires, neuf humeurs, cinq couleurs, jamais deux fois la même dans une bande.</p>
        </div>
        <div className="pr-avatars-liste">
          {(['casque', 'couronne', 'sorcier', 'tricorne', 'viking', 'magicien'] as const).map((a, i) => (
            <span key={a} className="pr-avatar" style={{ '--i': i } as CSSProperties}>
              <Avatar avatar={{ accessoire: a, couleur: (['sable', 'sauge', 'orange', 'rose', 'foret', 'sable'] as const)[i] }} taille={64} />
            </span>
          ))}
        </div>
      </div>
    </section>
  );
}

function Beta() {
  return (
    <section id="beta" className="pr-fond-vert">
      <div className="pr-wrap pr-section">
        <EnTete clair sur="Programme bêta" titre="On cherche des bandes pour tester MangeMerde, gratuitement."
          texte="[NOMBRE] bandes, de [TAILLE MIN] à [TAILLE MAX] personnes, pendant [DURÉE]. Vous sortez manger comme d’habitude, et vous nous dites ce qui marche et ce qui coince." />
        <div className="pr-grille-2">
          <Liste titre="Ce que tu reçois" items={RECOIS} icone="check" i={0} />
          <Liste titre="Ce qu’on te demande" items={DEMANDE} icone="fork-knife" i={1} />
        </div>
        <ol className="pr-grille-3 pr-parcours">
          {[
            ['Tu t’inscris', 'Prénom, ville, e-mail et taille de la bande.'],
            ['Tu reçois tes codes', 'Un par personne, pour installer l’app sans store.'],
            ['Vous sortez manger', 'Chaque sortie se note dans l’app.']
          ].map(([t, d], i) => (
            <li key={t} {...apparait(i)}>
              <span className="note-m pr-ambre">{i + 1}</span>
              <div><p className="corps-fort">{t}</p><p className="corps pr-creme">{d}</p></div>
            </li>
          ))}
        </ol>
      </div>
    </section>
  );
}

function Liste({ titre, items, icone, i }: { titre: string; items: string[]; icone: string; i: number }) {
  return (
    <div className="pr-carte-claire" {...apparait(i)}>
      <p className="titre-3">{titre}</p>
      <ul>
        {items.map((t) => (
          <li key={t} className="corps"><span className="pr-action"><Icone nom={icone} taille={20} /></span>{t}</li>
        ))}
      </ul>
    </div>
  );
}

function InscriptionEtFaq() {
  const [envoye, setEnvoye] = useState(false);
  return (
    <section className="pr-wrap pr-section pr-duo">
      <div id="inscription" className="pr-inscription" {...apparait()}>
        <p className="pr-sur">Inscription</p>
        <h2 className="titre-2">Ta prochaine sortie mérite une note.</h2>
        <p className="corps">Laisse-nous quelques infos : on t’envoie un code pour chaque personne de ta bande.</p>
        <form className="pr-form" onSubmit={(e) => { e.preventDefault(); setEnvoye(true); }}>
          <div className="pr-form-duo">
            <label className="corps-fort">Prénom<input className="pr-champ" type="text" autoComplete="given-name" required maxLength={40} /></label>
            <label className="corps-fort">Ville<input className="pr-champ" type="text" autoComplete="address-level2" required maxLength={60} /></label>
          </div>
          <label className="corps-fort">Adresse e-mail<input className="pr-champ" type="email" autoComplete="email" required maxLength={120} placeholder="toi@exemple.fr" /></label>
          <label className="corps-fort">Combien êtes-vous dans la bande ?
            <select className="pr-champ" required defaultValue="">
              <option value="" disabled>Choisir</option><option>2</option><option>3</option><option>4</option><option>5 ou plus</option>
            </select>
          </label>
          <label className="legende pr-consentement">
            <input type="checkbox" required />J’accepte d’être recontacté·e au sujet de la bêta. Mon adresse ne sert à rien d’autre.
          </label>
          <button type="submit" className="pr-cta">Rejoindre la bêta</button>
          {/* Le formulaire n'est relié à rien pour l'instant : on le dit plutôt que de faire semblant. */}
          {envoye && <p className="corps-fort" role="status">Les inscriptions ouvrent bientôt. Rien n’a été envoyé.</p>}
        </form>
      </div>
      <div id="faq" className="pr-faq">
        <p className="pr-sur" {...apparait()}>FAQ</p>
        <h2 className="titre-2" {...apparait(1)}>Questions de table</h2>
        {FAQ.map((f, i) => (
          <details key={f.q} className="pr-question" {...apparait(i + 2)}>
            <summary className="corps-fort">{f.q}<span className="pr-plus" aria-hidden="true" /></summary>
            <p className="corps pr-muet">{f.r}</p>
          </details>
        ))}
      </div>
    </section>
  );
}

function EnTete({ sur, titre, texte, clair }: { sur: string; titre: string; texte?: string; clair?: boolean }) {
  return (
    <div className={`pr-entete ${clair ? 'pr-entete-clair' : ''}`}>
      <p className="pr-sur" {...apparait(0)}>{sur}</p>
      <h2 className="titre-1 pr-grand" {...apparait(1)}>{titre}</h2>
      {texte && <p className="corps-l" {...apparait(2)}>{texte}</p>}
    </div>
  );
}

function Telephone({ children, degrade }: { children: ReactNode; degrade?: boolean }) {
  return (
    <div className="pr-tel">
      <div className={`pr-ecran ${degrade ? 'pr-ecran-degrade' : ''}`}>{children}</div>
    </div>
  );
}

