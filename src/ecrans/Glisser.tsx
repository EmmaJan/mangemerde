import { useRef, useState } from 'react';

/**
 * Glisser une ligne vers la gauche fait apparaître « Retirer » derrière elle.
 * Un toucher simple ouvre la ligne comme avant ; un glissement vertical fait défiler la page.
 */
export function Glisser({ libelle, action = 'Retirer', onAction, children }: { libelle: string; action?: string; onAction: () => Promise<void> | void; children: React.ReactNode }) {
  const LARGEUR = 104;
  const [decalage, setDecalage] = useState(0);
  const [ouvert, setOuvert] = useState(false);
  const depart = useRef<{ x: number; y: number; base: number; horizontal: boolean | null } | null>(null);
  // Le navigateur envoie un « click » à la fin d'un glissement : on l'ignore, sans refermer.
  const vientDeGlisser = useRef(false);

  function debut(e: React.PointerEvent) {
    depart.current = { x: e.clientX, y: e.clientY, base: ouvert ? -LARGEUR : 0, horizontal: null };
  }
  function bouge(e: React.PointerEvent) {
    const d = depart.current;
    if (!d) return;
    const dx = e.clientX - d.x;
    const dy = e.clientY - d.y;
    if (d.horizontal === null && Math.hypot(dx, dy) > 8) d.horizontal = Math.abs(dx) > Math.abs(dy);
    if (d.horizontal) setDecalage(Math.max(-LARGEUR - 24, Math.min(0, d.base + dx)));
  }
  function fin(e: React.PointerEvent) {
    const d = depart.current;
    depart.current = null;
    if (!d?.horizontal) return;
    e.preventDefault();
    vientDeGlisser.current = true;
    setTimeout(() => { vientDeGlisser.current = false; }, 400);
    const ouvrir = decalage < -LARGEUR / 2;
    setOuvert(ouvrir);
    setDecalage(ouvrir ? -LARGEUR : 0);
  }

  return (
    <div className="relative overflow-hidden rounded-(--radius-xl)">
      <button type="button" aria-label={libelle} tabIndex={ouvert ? 0 : -1}
        className="absolute inset-y-0 right-0 flex items-center justify-center bg-(--action) px-(--space-4) font-semibold text-(--on-action)"
        style={{ width: LARGEUR }} onClick={() => void onAction()}>
        {action}
      </button>
      <div className="relative bg-(--surface) transition-transform duration-200"
        style={{ transform: `translateX(${decalage}px)`, touchAction: 'pan-y' }}
        onPointerDown={debut} onPointerMove={bouge} onPointerUp={fin} onPointerCancel={fin}
        onClickCapture={(e) => {
          if (vientDeGlisser.current) { e.stopPropagation(); e.preventDefault(); return; }
          if (ouvert) { e.stopPropagation(); e.preventDefault(); setOuvert(false); setDecalage(0); }
        }}>
        {children}
      </div>
    </div>
  );
}
