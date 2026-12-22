import { describe, expect, it } from 'vitest';
import { phraseSalut, roleDe, SECRET } from './accueils';

describe('accueil de chacune', () => {
  it('rôle d’après le prénom, accents et casse ignorés', () => {
    expect(roleDe({ prenom: 'Emma' })).toBe('creatrice');
    expect(roleDe({ prenom: 'Lou' })).toBe('complice');
    expect(roleDe({ prenom: 'Zoé' })).toBe('surprise');
    expect(roleDe({ prenom: 'Inconnue' })).toBe('surprise');
  });

  it('phrases', () => {
    const dd = { accessoire: 'viking', couleur: 'orange' } as const;
    expect(phraseSalut('surprise', dd, 'Emma')).toBe("On t'a gardé l'orange et un casque viking. Tu changes ce que tu veux.");
    expect(phraseSalut('complice', { accessoire: 'toque', couleur: 'sauge' }, 'Emma')).toMatch(/^Emma t'a gardé le vert sauge et une toque/);
    expect(SECRET.texte('Zoé', 'Emma')).toContain('Zoé ne sait rien');
  });
});
