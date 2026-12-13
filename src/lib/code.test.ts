import { describe, expect, it } from 'vitest';
import { codeDansAdresse, formaterCode } from './code';

describe('code d’invitation', () => {
  it('se met en forme pendant la saisie', () => {
    expect(formaterCode('brt7')).toBe('BRT7');
    expect(formaterCode('brt7k')).toBe('BRT7-K');
    expect(formaterCode('brt7 k4qx')).toBe('BRT7-K4QX');
    expect(formaterCode('BRT7-K4QX-EN-TROP')).toBe('BRT7-K4QX');
  });
  it('se lit dans le lien du QR code', () => {
    expect(codeDansAdresse('#/code/brt7-k4qx')).toBe('BRT7-K4QX');
    expect(codeDansAdresse('#/restos')).toBe('');
  });
});
