// Le design system MangeMerde est publié en bundle navigateur (window.MangeMerde),
// servi tel quel depuis public/ds/mangemerde. Ce module le charge une fois et
// expose ses composants comme des composants React typés.
import * as React from 'react';
import type * as DS from './mangemerde';

const BUNDLE = '/ds/mangemerde/components/bundle.js';

let chargement: Promise<void> | null = null;

export function chargerDesignSystem(): Promise<void> {
  if (chargement) return chargement;
  (window as unknown as { React: typeof React }).React = React;
  chargement = new Promise((resolve, reject) => {
    const s = document.createElement('script');
    // Chargé en script classique : le bundle repère son dossier /ds/<nom>/ et
    // pointe alors ses assets vers ../assets/ plutôt que vers les blobs du DS.
    s.src = BUNDLE;
    s.onload = () => resolve();
    s.onerror = () => reject(new Error('Design system introuvable'));
    document.head.appendChild(s);
  });
  return chargement;
}

type Lib = Window['MangeMerde'];

function composant<K extends keyof Lib>(nom: K): Lib[K] {
  const C = (props: object) => React.createElement(window.MangeMerde[nom] as React.FC, props);
  (C as { displayName?: string }).displayName = String(nom);
  return C as unknown as Lib[K];
}

export const Bouton = composant('Bouton');
export const NoteChiffre = composant('NoteChiffre');
export const NoteMerdes = composant('NoteMerdes');
export const Critere = composant('Critere');
export const Tag = composant('Tag');
export const Champ = composant('Champ');
export const BarreOnglets = composant('BarreOnglets');
export const StatutCopine = composant('StatutCopine');
export const EtatVide = composant('EtatVide');
export const Mascotte = composant('Mascotte');
export const Revelation = composant('Revelation');
export const RechercheResto = composant('RechercheResto');
export const Message = composant('Message');
export const CodeConnexion = composant('CodeConnexion');
export const Avatar = composant('Avatar');
export const LigneResto = composant('LigneResto');
export const BasculeVue = composant('BasculeVue');
export const RevelerQuandMeme = composant('RevelerQuandMeme');
export const Icone = composant('Icone');
export const CarteSortie = composant('CarteSortie');
export const CarteResto = composant('CarteResto');
export const OnVaOu = composant('OnVaOu');
export const Filtres = composant('Filtres');
export const YAller = composant('YAller');
export const NoteGoogle = composant('NoteGoogle');
export const RepereCarte = composant('RepereCarte');
export const ChoixAvatar = composant('ChoixAvatar');
export const InstallerApp = composant('InstallerApp');
export const BandeauHero = composant('BandeauHero');
export const Distinction = composant('Distinction');
export const Rosette = composant('Rosette');
export const mentionPodium: Window['MangeMerde']['mentionPodium'] = (r) => window.MangeMerde.mentionPodium(r);
export const liensVelo: Window['MangeMerde']['liensVelo'] = (p) => window.MangeMerde.liensVelo(p);

export const asset = (nom: string): string => window.MangeMerde.assets[nom] ?? '';

export type AvatarValeur = DS.AvatarValeur;
export type ResultatPlace = DS.ResultatPlace;
export type NotePersonne = DS.NotePersonne;
export type CarteRestoProps = DS.CarteRestoProps;
