import { describe, expect, it } from 'vitest';
import { ErreurGoogle } from '../data/types';
import { raisonGoogle } from '../data/places';
import { messageRecherche } from './erreurs';

describe('messageRecherche', () => {
  it('dit quand la clé manque', () => {
    expect(messageRecherche(new ErreurGoogle('cle'))).toContain('clé Google manque');
  });
  it('reconnaît un refus de Google', () => {
    expect(raisonGoogle(new Error('REQUEST_DENIED: API key not authorized')).raison).toBe('refus');
    expect(raisonGoogle(new Error('Failed to fetch')).raison).toBe('reseau');
  });
  it('retombe sur le réseau pour une erreur inconnue', () => {
    expect(messageRecherche(new Error('x'))).toContain('réseau');
  });
});
