import { describe, expect, it } from 'vitest';
import { biometrie, textesBiometrie } from './biometrie';

const IPHONE = 'Mozilla/5.0 (iPhone; CPU iPhone OS 16_7 like Mac OS X) AppleWebKit/605.1.15';

describe('Face ID ou Touch ID', () => {
  it('iPhone X et suivants : Face ID', () => {
    expect(biometrie(IPHONE, 375, 812)).toBe('Face ID');
    expect(biometrie(IPHONE, 390, 844)).toBe('Face ID');
    expect(biometrie(IPHONE, 430, 932)).toBe('Face ID');
  });

  it('iPhone à bouton d’accueil : Touch ID, en portrait comme en paysage', () => {
    expect(biometrie(IPHONE, 375, 667)).toBe('Touch ID');
    expect(biometrie(IPHONE, 667, 375)).toBe('Touch ID');
    expect(biometrie(IPHONE, 414, 736)).toBe('Touch ID');
    expect(biometrie(IPHONE, 320, 568)).toBe('Touch ID');
  });

  it('ailleurs : on ne nomme rien', () => {
    expect(biometrie('Mozilla/5.0 (Linux; Android 14)', 412, 915)).toBeNull();
    expect(textesBiometrie(null).bouton).toBe('Activer');
    expect(textesBiometrie('Touch ID').phrase).toContain('doigt');
  });
});
