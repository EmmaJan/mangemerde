import type { Profil } from '../data';
import { Mascotte } from '../ds';
import { MACARON, TABLE } from './tableLive';

// Zone de l'affiche reprise (coordonnées du fichier source) : du macaron jusqu'aux pieds de la table.
const X0 = 110, Y0 = 520, L = 860, H = 830;
const VB = `${X0} ${Y0} ${L} ${H}`;
// Place de chaque crotte dans l'affiche : centre horizontal, bas du corps.
const PLACES3 = [{ x: 282, y: 1112 }, { x: 581, y: 978 }, { x: 878, y: 1112 }];
const PLACES2 = [PLACES3[0], PLACES3[2]];
const LARGEUR = 272;

/** Affiche « À table » : les crottes de la bande autour de la table, vue de dessus, macaron « À vos notes ! ». */
export function TableIllustration({ profils }: { profils: Profil[] }) {
  const places = profils.length > 2 ? PLACES3 : PLACES2;
  return (
    <div className="affiche-table" aria-hidden>
      <svg viewBox={VB} className="affiche-calque">
        <g className="affiche-macaron-g">
        <g dangerouslySetInnerHTML={{ __html: MACARON }} />
        <text x="787" y="648" textAnchor="middle" className="affiche-macaron">
          <tspan x="787">À VOS</tspan><tspan x="787" dy="44">NOTES !</tspan>
        </text>
        </g>
      </svg>
      {profils.slice(0, 3).map((p, i) => {
        const pl = places[i];
        return (
          <div key={p.id} className="affiche-convive" style={{
            left: `${((pl.x - LARGEUR / 2 - X0) / L) * 100}%`,
            bottom: `${((Y0 + H - pl.y) / H) * 100}%`,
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
