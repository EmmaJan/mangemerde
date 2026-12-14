import { createRef, useEffect, useMemo, useRef, useState, type RefObject } from 'react';

const reduit = () => window.matchMedia('(prefers-reduced-motion: reduce)').matches;

/** Fait apparaître chaque [data-apparait] la première fois qu'il entre à l'écran. */
export function useApparitions() {
  useEffect(() => {
    const els = [...document.querySelectorAll<HTMLElement>('[data-apparait]')];
    if (reduit() || !('IntersectionObserver' in window)) { els.forEach((e) => e.classList.add('vu')); return; }
    const obs = new IntersectionObserver((entrees) => {
      for (const e of entrees) {
        if (e.isIntersecting) { e.target.classList.add('vu'); obs.unobserve(e.target); }
      }
    }, { rootMargin: '0px 0px -12% 0px', threshold: 0.15 });
    els.forEach((e) => obs.observe(e));
    return () => obs.disconnect();
  }, []);
}

/** Vrai dès que l'élément a été vu (une fois) : sert à lancer une animation au bon moment. */
export function useVisible<T extends HTMLElement>(seuil = 0.3): [RefObject<T>, boolean] {
  const ref = useRef<T>(null);
  const [vu, setVu] = useState(false);
  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    if (reduit()) { setVu(true); return; }
    const obs = new IntersectionObserver(([e]) => { if (e.isIntersecting) { setVu(true); obs.disconnect(); } }, { threshold: seuil });
    obs.observe(el);
    return () => obs.disconnect();
  }, [seuil]);
  return [ref, vu];
}

/** L'étape dont le milieu est le plus proche du milieu de l'écran. */
export function useEtapeActive(n: number): [RefObject<HTMLLIElement>[], number] {
  const refs = useMemo(() => Array.from({ length: n }, () => createRef<HTMLLIElement>()), [n]);
  const [active, setActive] = useState(0);
  useEffect(() => {
    let attente = 0;
    const calculer = () => {
      attente = 0;
      const milieu = window.innerHeight / 2;
      let meilleure = 0;
      let ecart = Infinity;
      refs.forEach((r, i) => {
        const b = r.current?.getBoundingClientRect();
        if (!b) return;
        const d = Math.abs(b.top + b.height / 2 - milieu);
        if (d < ecart) { ecart = d; meilleure = i; }
      });
      setActive(meilleure);
    };
    const surScroll = () => { if (!attente) attente = requestAnimationFrame(calculer); };
    calculer();
    window.addEventListener('scroll', surScroll, { passive: true });
    window.addEventListener('resize', surScroll);
    return () => { window.removeEventListener('scroll', surScroll); window.removeEventListener('resize', surScroll); cancelAnimationFrame(attente); };
  }, [refs]);
  return [refs, active];
}

/** Part de la page déjà lue, de 0 à 1 : la fine barre rouge en haut. */
export function useAvancement(): number {
  const [a, setA] = useState(0);
  useEffect(() => {
    let attente = 0;
    const maj = () => {
      attente = 0;
      const max = document.documentElement.scrollHeight - window.innerHeight;
      setA(max > 0 ? Math.min(1, window.scrollY / max) : 0);
    };
    const surScroll = () => { if (!attente) attente = requestAnimationFrame(maj); };
    maj();
    window.addEventListener('scroll', surScroll, { passive: true });
    window.addEventListener('resize', surScroll);
    return () => { window.removeEventListener('scroll', surScroll); window.removeEventListener('resize', surScroll); cancelAnimationFrame(attente); };
  }, []);
  return a;
}
