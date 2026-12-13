import { asset } from '../ds';

/**
 * La mascotte contente qui fait coucou : un bras ajouté à droite, qui salue
 * trois fois à l'arrivée puis se pose. Immobile si l'iPhone demande moins d'animations.
 */
export function CrotteCoucou({ largeur = 200 }: { largeur?: number }) {
  return (
    <svg viewBox="0 0 320 240" width={largeur} height={(largeur * 240) / 320} role="img" aria-label="La mascotte MangeMerde te fait coucou"
      className="crotte-coucou overflow-visible">
      <g className="crotte-coucou-bras">
        <path d="M222 170 C 252 166, 270 146, 276 112" fill="none" stroke="#D34B32" strokeWidth="18" strokeLinecap="round" />
        <circle cx="278" cy="98" r="16" fill="#D34B32" />
        <circle cx="262" cy="104" r="7" fill="#D34B32" />
      </g>
      <image href={asset('humeur-3-content')} x="20" y="50" width="225" height="176" className="crotte-coucou-corps" />
      <g stroke="#E49F3D" strokeWidth="7" strokeLinecap="round" className="crotte-coucou-etincelles">
        <path d="M302 36 v18 M293 45 h18" />
        <path d="M40 34 v14 M33 41 h14" />
      </g>
    </svg>
  );
}
