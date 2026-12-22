import { describe, expect, it } from 'vitest';
import {
  aujourdhui, nettoyerSansMoi, peutChangerPourquoi, peutCorrigerSortie, peutSupprimerPhoto, classer, dateDeSortiePossible, estCoupDeCoeur, peutRetirer, criteresManquants, distinction, etatRevelation, humeur, initiale, jourMois, jourSemaine,
  listePrenoms, noteIndividuelle, noteResto, pastilleDate, peutValider, phraseManquants, podium
} from './regles';

const complete = { plats: 9, originalite: 7, ambiance: 8, service: 8, prix: 7 };

describe('notes', () => {
  it('la localisation est facultative', () => {
    expect(peutValider(complete)).toBe(true);
    expect(criteresManquants({ ...complete, service: null })).toEqual(['service']);
  });

  it('dit ce qui manque', () => {
    expect(phraseManquants({ ...complete, service: null })).toBe('Il manque le service');
    expect(phraseManquants({ plats: 9, originalite: 7, ambiance: 8 })).toBe('Il manque le service et le rapport qualité/prix');
    expect(phraseManquants({ plats: 9 })).toBe('Il manque 4 critères');
    expect(phraseManquants(complete)).toBeNull();
  });

  it('moyenne des critères notés, localisation comprise si notée', () => {
    expect(noteIndividuelle(complete)).toBe(7.8);
    expect(noteIndividuelle({ ...complete, localisation: 10 })).toBe(8.2);
    expect(noteIndividuelle({})).toBeNull();
  });

  it('note du resto : moyenne des notes connues', () => {
    expect(noteResto([complete, { plats: 10, originalite: 10, ambiance: 10, service: 10, prix: 10 }, null])).toBe(8.9);
    expect(noteResto([null])).toBeNull();
    // Arrondi une seule fois, à la fin : 7,67 + 8,6 + 8,17 → 8,1 (et pas 8,2).
    expect(noteResto([
      { plats: 9, originalite: 7, ambiance: 8, service: 8, localisation: 7, prix: 7 },
      { plats: 9, originalite: 9, ambiance: 8, service: 9, prix: 8 },
      { plats: 9, originalite: 5, ambiance: 9, service: 9, localisation: 8, prix: 9 }
    ])).toBe(8.1);
  });
});

describe('distinctions et humeur', () => {
  it('seuils du cadrage', () => {
    expect(distinction(10)).toBe('couronne');
    expect(distinction(8.1)).toBe('coup-de-coeur');
    expect(distinction(8)).toBeNull();
    expect(distinction(4)).toBeNull();
    expect(distinction(3.9)).toBe('a-fuir');
    expect(humeur(3.9)).toBe('bof-bof');
    expect(humeur(4)).toBe('moyen');
    expect(humeur(6)).toBe('content');
    expect(humeur(8)).toBe('content');
    expect(humeur(8.1)).toBe('extase');
  });
});

describe('révélation', () => {
  const membres = ['emma', 'lou', 'zoe'];
  const s = (userId: string, validee: boolean) => ({ userId, validee, nbCriteres: validee ? 5 : 2 });

  it('rien tant que les 3 n’ont pas validé', () => {
    const e = etatRevelation('emma', membres, [s('emma', true), s('lou', false), s('zoe', false)], null);
    expect(e).toMatchObject({ revelee: false, complete: false, peutRevelerQuandMeme: false, manquantes: ['lou', 'zoe'] });
  });

  it('révéler quand même dès 2 sur 3', () => {
    const st = [s('emma', true), s('lou', true), s('zoe', false)];
    expect(etatRevelation('emma', membres, st, null).peutRevelerQuandMeme).toBe(true);
    expect(etatRevelation('zoe', membres, st, null).peutRevelerQuandMeme).toBe(false);
  });
  it('ma note validée se modifie jusqu\'à la révélation', () => {
    const deux = [s('emma', true), s('lou', true), s('zoe', false)];
    expect(etatRevelation('emma', membres, deux, null).peutModifierMaNote).toBe(true);
    expect(etatRevelation('emma', membres, deux, '2026-12-19T20:00:00Z').peutModifierMaNote).toBe(false);
    expect(etatRevelation('zoe', membres, deux, null).peutModifierMaNote).toBe(false);
  });


  it('après « Révéler quand même », celle qui n’a pas noté ne voit rien', () => {
    const st = [s('emma', true), s('lou', true), s('zoe', false)];
    const le = '2026-12-13T20:00:00Z';
    expect(etatRevelation('emma', membres, st, le).revelee).toBe(true);
    expect(etatRevelation('zoe', membres, st, le).revelee).toBe(false);
    expect(etatRevelation('zoe', membres, [...st.slice(0, 2), s('zoe', true)], le).revelee).toBe(true);
  });

  it('les 3 ont validé : rien de révélé tant que personne n\'appuie', () => {
    const e = etatRevelation('lou', membres, membres.map((m) => s(m, true)), null);
    expect(e).toMatchObject({ revelee: false, complete: true, peutRevelerQuandMeme: true, peutModifierMaNote: true });
    const apres = etatRevelation('lou', membres, membres.map((m) => s(m, true)), '2026-12-19T21:00:00Z');
    expect(apres).toMatchObject({ revelee: true, peutRevelerQuandMeme: false, peutModifierMaNote: false });
  });
});

describe('dates et textes', () => {
  it('jour à Paris', () => {
    expect(aujourdhui(new Date('2026-12-13T23:30:00Z'))).toBe('2026-12-14');
    expect(jourSemaine('2026-12-13')).toBe('dimanche');
    expect(jourMois('2026-12-13')).toBe('13 décembre');
    expect(pastilleDate('2026-12-13')).toEqual({ jour: '13', mois: 'déc.' });
  });

  it('prénoms et initiales', () => {
    expect(listePrenoms(['Emma', 'Lou', 'Zoé'])).toBe('Emma, Lou et Zoé');
    expect(initiale('Le Potager de Charlotte')).toBe('P');
    expect(initiale("L'Abattoir")).toBe('A');
  });
});

describe('liste et classement', () => {
  it('on ne retire qu’un resto jamais testé', () => {
    expect(peutRetirer('a', [{ restaurantId: 'b' }])).toBe(true);
    expect(peutRetirer('a', [{ restaurantId: 'a' }])).toBe(false);
  });

  it('du meilleur au pire, puis le plus récent', () => {
    const r = classer([
      { nom: 'b', note: 7, date: '2026-11-01' },
      { nom: 'a', note: 9, date: '2026-10-01' },
      { nom: 'c', note: 7, date: '2026-12-01' }
    ]);
    expect(r.map((x) => x.nom)).toEqual(['a', 'c', 'b']);
  });

  it('coup de cœur comprend la couronne', () => {
    expect(estCoupDeCoeur(10)).toBe(true);
    expect(estCoupDeCoeur(8.5)).toBe(true);
    expect(estCoupDeCoeur(8)).toBe(false);
    expect(estCoupDeCoeur(null)).toBe(false);
  });
});

describe('date de sortie', () => {
  const t = new Date('2026-12-13T22:00:00Z'); // 23 h à Paris
  it('aujourd’hui ou avant, jamais après', () => {
    expect(dateDeSortiePossible('2026-12-13', t)).toBe(true);
    expect(dateDeSortiePossible('2025-03-21', t)).toBe(true);
    expect(dateDeSortiePossible('2026-12-14', t)).toBe(false);
    expect(dateDeSortiePossible('13/12/2026', t)).toBe(false);
  });
});

describe('gestion', () => {
  it('une sortie se corrige tant que personne n\'a validé', () => {
    expect(peutCorrigerSortie([])).toBe(true);
    expect(peutCorrigerSortie([{ validee: false }, { validee: false }])).toBe(true);
    expect(peutCorrigerSortie([{ validee: false }, { validee: true }])).toBe(false);
  });
  it('le pourquoi appartient à celle qui a proposé le resto', () => {
    expect(peutChangerPourquoi({ ajoutePar: 'emma' }, 'emma')).toBe(true);
    expect(peutChangerPourquoi({ ajoutePar: 'emma' }, 'zoe')).toBe(false);
  });
  it('on ne supprime que ses photos déjà envoyées', () => {
    expect(peutSupprimerPhoto({ userId: 'emma' }, 'emma')).toBe(true);
    expect(peutSupprimerPhoto({ userId: 'lou' }, 'emma')).toBe(false);
    expect(peutSupprimerPhoto({ userId: 'emma', enAttente: true }, 'emma')).toBe(false);
  });
});

describe('profil', () => {
  it('nettoie les « sans moi »', () => {
    expect(nettoyerSansMoi(['  Coriandre ', 'coriandre', 'Épicé', 'epice', '', 'Champignons'])).toEqual(['Coriandre', 'Épicé', 'Champignons']);
    expect(nettoyerSansMoi(Array.from({ length: 12 }, (_, i) => `mot${i}`))).toHaveLength(8);
    expect(nettoyerSansMoi(['x'.repeat(50)])[0]).toHaveLength(30);
  });
});

describe('podium', () => {
  const r = (id: string, note: number) => ({ id, note });
  it('rien avant 3 restos notés', () => {
    expect(podium([r('a', 9), r('b', 8)]).size).toBe(0);
  });
  it('les 3 meilleurs, dans l\'ordre', () => {
    const p = podium([r('a', 6), r('b', 9.2), r('c', 8.7), r('d', 8.1)]);
    expect([p.get('b'), p.get('c'), p.get('d'), p.get('a')]).toEqual([1, 2, 3, undefined]);
  });
  it('ex aequo à la même place, au dixième près', () => {
    const p = podium([r('a', 9.21), r('b', 9.19), r('c', 8.7), r('d', 8.7), r('e', 5)]);
    expect([p.get('a'), p.get('b'), p.get('c'), p.get('d'), p.get('e')]).toEqual([1, 1, 3, 3, undefined]);
  });
});
