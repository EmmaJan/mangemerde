import { useEffect, useState } from 'react';
import qrcode from 'qrcode-generator';
import type { EtatInvitation } from '../data';
import { Avatar, Bouton, Message } from '../ds';
import { useApp } from '../lib/app';

/** Le lien que contient le QR code : il ouvre l'app avec le code déjà rempli. */
const lienCode = (code: string) => `${location.origin}/#/code/${code}`;

function QrCode({ texte }: { texte: string }) {
  const qr = qrcode(0, 'M');
  qr.addData(texte);
  qr.make();
  // Affiché comme une image : rien n'est injecté dans la page.
  const svg = qr.createSvgTag({ cellSize: 6, margin: 2, scalable: true });
  return <img src={`data:image/svg+xml;charset=utf-8,${encodeURIComponent(svg)}`} alt="QR code de connexion"
    className="mx-auto w-56 rounded-(--radius-lg) bg-white p-(--space-2)" />;
}

/**
 * Pour Emma (admin) : le code d'invitation de chacune. Un code se donne de la main
 * à la main, ou se scanne sur son téléphone. En créer un nouveau désactive l'ancien.
 */
export function Invitations() {
  const { store, moi, profils } = useApp();
  const [etats, setEtats] = useState<EtatInvitation[] | null>(null);
  const [montre, setMontre] = useState<{ prenom: string; code: string } | null>(null);
  const [erreur, setErreur] = useState<string | null>(null);

  const charger = () => void store.etatInvitations().then(setEtats).catch(() => setEtats([]));
  useEffect(charger, [store]);

  async function nouveau(prenom: string) {
    setErreur(null);
    try {
      setMontre({ prenom, code: await store.nouveauCode(prenom) });
      charger();
    } catch {
      setErreur("Le code n'a pas pu être créé. Vérifie le réseau.");
    }
  }

  if (!moi.admin || !etats) return null;
  const autres = etats.filter((e) => e.prenom !== moi.prenom);

  return (
    <section className="flex flex-col gap-(--space-2)">
      <h2 className="titre-4">Codes d'invitation</h2>
      {autres.map((e) => {
        const p = profils.find((x) => x.prenom === e.prenom);
        const statut = e.codeUtiliseLe ? 'Connectée' : e.aUnCode ? 'Code pas utilisé' : 'Sans code';
        return (
          <div key={e.prenom} className="flex items-center gap-(--space-3) rounded-(--radius-lg) bg-(--surface-raised) px-(--space-4) py-(--space-3)">
            {p ? <Avatar avatar={p.avatar} nom={p.prenom} taille={40} /> : <span className="size-10" aria-hidden="true" />}
            <div className="flex min-w-0 flex-1 flex-col">
              <span className="corps-fort">{e.prenom}</span>
              <span className="legende une-ligne text-(--ink-muted)">{statut}</span>
            </div>
            <Bouton variante="secondaire" onClick={() => void nouveau(e.prenom)}>Nouveau code</Bouton>
          </div>
        );
      })}
      {erreur && <Message ton="erreur">{erreur}</Message>}

      {montre && (
        <>
          <div className="voile" onClick={() => setMontre(null)} />
          <div className="feuille" role="dialog" aria-modal="true" aria-labelledby="code-titre">
            <h2 id="code-titre" className="titre-3">Le code de {montre.prenom}</h2>
            <p className="text-center font-(family-name:--font-chiffre) text-[40px] leading-none tracking-[0.12em] text-(--brand)">{montre.code}</p>
            <QrCode texte={lienCode(montre.code)} />
            <p className="legende text-center text-(--ink-muted)">
              {montre.prenom} le scanne, ou tape le code dans l'app. Il sert une seule fois ; l'ancien ne marche plus.
            </p>
            <Bouton pleineLargeur onClick={() => setMontre(null)}>Fermer</Bouton>
          </div>
        </>
      )}
    </section>
  );
}
