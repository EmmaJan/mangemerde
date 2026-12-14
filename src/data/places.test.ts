import { describe, expect, it } from 'vitest';
import { prixGoogle, quartierParis, regimeGoogle } from './places';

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
