import type { Profil } from '../data';
import { Mascotte } from '../ds';
import { MACARON, TABLE } from './tableLive';

// Zone de l'affiche reprise (coordonnées du fichier source) : du macaron jusqu'aux pieds de la table.
const X0 = 116, Y0 = 680, L = 892, H = 720;
const VB = `${X0} ${Y0} ${L} ${H}`;
// Place de chaque crotte dans l'affiche : centre horizontal, bas du corps.
const PLACES3 = [{ x: 262, y: 1180 }, { x: 581, y: 990 }, { x: 898, y: 1180 }];
const PLACES2 = [PLACES3[0], PLACES3[2]];
const LARGEUR = 272;
const SOL = 1318;
// La crotte s'enfonce un peu dans l'assise : le bas de l'image a une marge sous le corps.
const ENFONCE = 14;

/** Affiche « À table » : les crottes de la bande autour de la table, vue de dessus, macaron « À vos notes ! ». */
export function TableIllustration({ profils }: { profils: Profil[] }) {
  const places = profils.length > 2 ? PLACES3 : PLACES2;
  return (
    <div className="affiche-table" aria-hidden>
      <svg viewBox={VB} className="affiche-calque">
        {profils.slice(0, 3).map((p, i) => {
          const { x, y } = places[i];
          const centre = y < 1050;
                    return (
            <g key={p.id} className="affiche-pattes" style={{ animationDelay: `${200 + i * 160}ms` }}>
              <g fill="#ffebc8" stroke="#d34b32" strokeWidth="5" strokeLinecap="round" strokeLinejoin="round">
                <path fill="none" d={`M${x - 62} ${y - 6} L${x - 76} ${SOL} M${x + 62} ${y - 6} L${x + 76} ${SOL} M${x - 70} ${(y + SOL) / 2 + 14} L${x + 70} ${(y + SOL) / 2 + 14}`} />
                <rect x={x - 96} y={y - 38} width="192" height="34" rx="14" />
              </g>
              <text x={centre ? 552 : x} y={SOL + 52} textAnchor="middle" className="affiche-nom">{p.prenom}</text>
            </g>
          );
        })}
      </svg>
      {profils.slice(0, 3).map((p, i) => {
        const pl = places[i];
        return (
          <div key={p.id} className="affiche-convive" style={{
            left: `${((pl.x - LARGEUR / 2 - X0) / L) * 100}%`,
            bottom: `${((Y0 + H - pl.y - ENFONCE) / H) * 100}%`,
            width: `${(LARGEUR / L) * 100}%`,
            animationDelay: `${300 + i * 160}ms`
          }}>
            <div className="affiche-respire" style={{ animationDelay: `${600 + i * 400}ms` }}>
              <Mascotte humeur={p.avatar?.humeur ?? 'ravie'} accessoire={p.avatar?.accessoire} className="w-full! h-auto!" />
            </div>
          </div>
        );
      })}
      <svg viewBox={VB} className="affiche-calque affiche-table-svg" dangerouslySetInnerHTML={{ __html: TABLE }} />
    </div>
  );
}

/** Macaron « À vos notes ! », repris de l'affiche. */
export function Macaron() {
  return (
    <svg viewBox="636 496 324 320" className="affiche-macaron-svg" aria-hidden>
      <g className="affiche-macaron-g">
        <g transform="rotate(-10 797.7 656.2)">
          <g dangerouslySetInnerHTML={{ __html: MACARON }} />
          <circle cx="797.7" cy="656.2" r="100" fill="none" stroke="#ffebc8" strokeWidth="3" strokeDasharray="2 9" strokeLinecap="round" />
          <text x="797.7" textAnchor="middle" className="affiche-macaron">
            <tspan x="797.7" y="650">À VOS</tspan>
            <tspan x="797.7" y="689">NOTES !</tspan>
          </text>
        </g>
      </g>
    </svg>
  );
}
