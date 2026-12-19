import type { Profil } from '../data';
import { Mascotte } from '../ds';

/** Les crottes de la bande assises derrière une table, assiettes servies. */
export function TableIllustration({ profils }: { profils: Profil[] }) {
  const n = profils.length;
  return (
    <div className="relative mx-auto h-[230px] w-full max-w-[340px]" aria-hidden>
      <div className="absolute inset-x-0 bottom-[62px] flex items-end justify-center">
        {profils.map((p, i) => (
          <div key={p.id} className={`table-convive ${n === 3 && i === 1 ? '-mx-3 -translate-y-3' : ''}`} style={{ animationDelay: `${i * 120}ms` }}>
            <Mascotte humeur={p.avatar?.humeur ?? 'ravie'} accessoire={p.avatar?.accessoire} taille={n > 2 ? 118 : 138} />
          </div>
        ))}
      </div>
      <svg viewBox="0 0 340 110" className="absolute inset-x-0 bottom-0 w-full">
        <rect x="6" y="18" width="328" height="34" rx="17" fill="var(--brand-soft)" />
        <rect x="6" y="18" width="328" height="34" rx="17" fill="none" stroke="var(--ink)" strokeWidth="3" />
        <path d="M40 52 L34 106 M300 52 L306 106" stroke="var(--ink)" strokeWidth="5" strokeLinecap="round" />
        {(n > 2 ? [80, 170, 260] : [115, 225]).slice(0, Math.max(n, 1)).map((x) => (
          <g key={x}>
            <ellipse cx={x} cy="30" rx="30" ry="8" fill="var(--surface-raised)" stroke="var(--ink)" strokeWidth="2.5" />
            <ellipse cx={x} cy="28" rx="14" ry="4" fill="var(--vert-300, #a9dcc4)" />
          </g>
        ))}
      </svg>
    </div>
  );
}
