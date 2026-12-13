import { useState } from 'react';
import { asset } from '../ds';

const REPLIQUES = ['Coucou !', 'Hé !', 'Ça chatouille', 'Miam ?', 'On mange où ?'];

/**
 * La mascotte contente qui fait coucou : elle sort de son assiette, salue,
 * cligne des yeux de temps en temps et saute quand on la touche.
 * Tout s'arrête si l'iPhone demande moins d'animations.
 */
export function CrotteCoucou({ taille = 200 }: { taille?: number }) {
  const [replique, setReplique] = useState(0);
  const [saut, setSaut] = useState(0);

  function toucher() {
    setReplique((r) => (r + 1) % REPLIQUES.length);
    setSaut((s) => s + 1);
  }

  return (
    <div className="coucou-scene" style={{ '--taille': `${taille}px` } as React.CSSProperties}>
      <p key={`b${replique}`} className={`coucou-bulle titre-3 ${replique ? 'coucou-bulle-vite' : ''}`} aria-live="polite">{REPLIQUES[replique]}</p>
      <div className="coucou-assiette">
        <button type="button" onClick={toucher} aria-label="Toucher la mascotte" className="coucou-bouton">
          <svg key={`s${saut}`} viewBox="0 0 320 240" className={`coucou-svg ${saut ? 'coucou-saute' : ''}`} aria-hidden="true">
            <g className="coucou-bras">
              <path d="M222 170 C 252 166, 270 146, 276 112" fill="none" stroke="#D34B32" strokeWidth="18" strokeLinecap="round" />
              <circle cx="278" cy="98" r="16" fill="#D34B32" />
              <circle cx="262" cy="104" r="7" fill="#D34B32" />
            </g>
            <image href={asset('humeur-3-content')} x="20" y="50" width="225" height="176" />
            {/* Paupières : elles se ferment une fraction de seconde, de temps en temps. */}
            <g className="coucou-paupieres" fill="#D34B32">
              <ellipse cx="95" cy="156" rx="22" ry="23" />
              <ellipse cx="168" cy="156" rx="22" ry="23" />
            </g>
          </svg>
        </button>
      </div>
    </div>
  );
}

/** Ce qui flotte derrière : des petites crottes et des étincelles qui montent doucement. */
export function FondQuiPetille() {
  const elements = [
    { x: 8, taille: 34, duree: 11, retard: 0, type: 'crotte' },
    { x: 22, taille: 14, duree: 8, retard: 2.5, type: 'plus' },
    { x: 38, taille: 24, duree: 13, retard: 5, type: 'crotte' },
    { x: 55, taille: 16, duree: 9, retard: 1, type: 'plus' },
    { x: 70, taille: 40, duree: 12, retard: 3.5, type: 'crotte' },
    { x: 84, taille: 14, duree: 7.5, retard: 6, type: 'plus' },
    { x: 92, taille: 26, duree: 10, retard: 0.5, type: 'crotte' },
    { x: 46, taille: 12, duree: 9.5, retard: 7, type: 'plus' }
  ] as const;
  return (
    <div className="petille" aria-hidden="true">
      {elements.map((e, i) => (
        <span key={i} className="petille-el" style={{
          left: `${e.x}%`, width: e.taille, height: e.taille,
          animationDuration: `${e.duree}s`, animationDelay: `-${e.retard}s`
        }}>
          {e.type === 'crotte'
            ? <img src={asset('favicon-beige')} alt="" className="size-full" />
            : <svg viewBox="0 0 20 20" className="size-full"><path d="M10 2v16M2 10h16" stroke="#F5F0E2" strokeWidth="4" strokeLinecap="round" /></svg>}
        </span>
      ))}
    </div>
  );
}
