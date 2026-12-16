import { describe, expect, it } from 'vitest';
import { estOuvert, ligneHoraire, prixGoogle, quartierParis, regimeGoogle } from './places';

describe('lecture des infos Google', () => {
  it('régime : seuls les types végé et vegan comptent', () => {
    expect(regimeGoogle(['restaurant', 'vegan_restaurant', 'vegetarian_restaurant'])).toBe('Vegan');
    expect(regimeGoogle(['vegetarian_restaurant'])).toBe('Végé');
    expect(regimeGoogle(['restaurant'])).toBeUndefined();
  });

  it('quartier parisien depuis le code postal', () => {
    expect(quartierParis('75001')).toBe('Paris 1er');
    expect(quartierParis('75020')).toBe('Paris 20e');
    expect(quartierParis('75116')).toBe('Paris 16e');
    expect(quartierParis('38000')).toBeNull();
  });

  it('prix', () => {
    expect(prixGoogle('INEXPENSIVE')).toBe('€');
    expect(prixGoogle('VERY_EXPENSIVE')).toBe('€€€€');
    expect(prixGoogle(null)).toBeUndefined();
  });
});

describe('horaires Google', () => {
  it('remet une ligne en forme', () => {
    expect(ligneHoraire('mardi: 12:00 – 14:30, 19:00 – 22:30')).toBe('Mardi : 12:00–14:30, 19:00–22:30');
    expect(ligneHoraire('lundi: Fermé')).toBe('Lundi : Fermé');
  });
});

describe('ouvert maintenant', () => {
  // Bloom Sushi : 12:00–14:00 et 19:00–22:00, à Paris (UTC+1 en hiver). Mercredi = jour 3.
  const midiSoir = [3, 4].flatMap((d) => [
    { open: { day: d, hour: 12, minute: 0 }, close: { day: d, hour: 14, minute: 0 } },
    { open: { day: d, hour: 19, minute: 0 }, close: { day: d, hour: 22, minute: 0 } }
  ]);
  // Mercredi 16 décembre 2026, heures UTC (Paris = UTC+1).
  const a = (h: number, m = 0) => new Date(Date.UTC(2026, 11, 16, h - 1, m));

  it('suit les horaires du jour, heure locale du resto', () => {
    expect(estOuvert(midiSoir, 60, a(12, 30))).toBe(true);
    expect(estOuvert(midiSoir, 60, a(14, 0))).toBe(false);
    expect(estOuvert(midiSoir, 60, a(17, 30))).toBe(false);
    expect(estOuvert(midiSoir, 60, a(21, 59))).toBe(true);
  });
  it('gère une fermeture après minuit, y compris du samedi au dimanche', () => {
    const tard = [{ open: { day: 6, hour: 20, minute: 0 }, close: { day: 0, hour: 2, minute: 0 } }];
    expect(estOuvert(tard, 60, new Date(Date.UTC(2026, 11, 19, 23, 30)))).toBe(true); // samedi 0 h 30 dimanche, Paris
    expect(estOuvert(tard, 60, new Date(Date.UTC(2026, 11, 20, 2, 0)))).toBe(false); // dimanche 3 h, Paris
  });
  it('ouvert 24 h/24, ou inconnu sans horaires', () => {
    expect(estOuvert([{ open: { day: 0, hour: 0, minute: 0 } }], 60)).toBe(true);
    expect(estOuvert(undefined, 60)).toBeUndefined();
    expect(estOuvert(midiSoir, null)).toBeUndefined();
  });
});
