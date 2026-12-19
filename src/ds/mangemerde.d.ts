import type * as React from 'react';
export interface BoutonProps extends React.ButtonHTMLAttributes<HTMLButtonElement> { variante?: 'principal' | 'secondaire' | 'discret'; icone?: string; pleineLargeur?: boolean }
export declare function Bouton(props: BoutonProps): React.ReactElement;
export interface NoteMerdesProps { valeur: number; taille?: number }
export declare function NoteMerdes(props: NoteMerdesProps): React.ReactElement;
export interface NoteChiffreProps { valeur: number; taille?: 'm' | 'l' | 'xl' | 'xxl'; libelle?: string; surDix?: boolean; /** Compte de 0 à la valeur (révélation). */ compte?: boolean }
export declare function NoteChiffre(props: NoteChiffreProps): React.ReactElement;
export interface CritereProps { critere: 'plats' | 'originalite' | 'ambiance' | 'service' | 'localisation' | 'prix'; valeur?: number; onChange?: (note: number) => void; facultatif?: boolean }
export interface CrottesProps { valeur?: number; onChange?: (note: number) => void; label: string; taille?: number }
export declare function Crottes(props: CrottesProps): React.ReactElement;
export declare function Critere(props: CritereProps): React.ReactElement;
export interface TagProps { ton?: 'neutre' | 'vege' | 'vegan' | 'plein'; icone?: string; children?: React.ReactNode }
export declare function Tag(props: TagProps): React.ReactElement;
export interface DistinctionProps { type: 'coup-de-coeur' | 'a-fuir' | 'teste' | 'couronne' | 'velo-oui' | 'velo-moyen' | 'velo-non'; variante?: 'pastille' | 'tampon'; libelle?: string; detail?: string; taille?: number; anime?: boolean }
export declare function Distinction(props: DistinctionProps): React.ReactElement;
export interface NoteGoogleProps { /** Note Google sur 5, rechargée à chaque affichage, jamais stockée. */ note: number; avis?: number; className?: string }
export declare function NoteGoogle(props: NoteGoogleProps): React.ReactElement | null;
export interface CarteRestoProps { noteGoogle?: NoteGoogleProps; /** 'google' : suggestion Google, pas encore dans votre liste. */ source?: 'google'; nom: string; statut?: 'a-tester' | 'teste'; quartier?: string; ville?: string; regime?: 'Végé' | 'Vegan'; prix?: string; tags?: string[]; note?: number; photo?: string; altPhoto?: string; creditPhoto?: string; ouverture?: 'ouvert' | 'ferme' | 'definitif'; ideeDe?: { nom: string; avatar?: AvatarValeur }; ville?: string; distinction?: DistinctionProps['type'] | null; avis?: (string | { nom: string; avatar?: AvatarValeur })[]; date?: string; couronne?: boolean }
export declare function CarteResto(props: CarteRestoProps): React.ReactElement;
export interface ChampProps extends React.InputHTMLAttributes<HTMLInputElement> { libelle: string; aide?: string; erreur?: string; multiligne?: boolean }
export declare function Champ(props: ChampProps): React.ReactElement;
export interface BarreOngletsProps { actif?: 'carte' | 'restos' | 'a-tester' | 'moi'; onChange?: (onglet: string) => void; onTable?: () => void; aNoter?: boolean }
export declare function BarreOnglets(props: BarreOngletsProps): React.ReactElement;
export interface StatutCopineProps { nom: string; etat: 'attente' | 'masquee' | 'revelee'; criteres?: number; note?: number; ton?: 'ambre' | 'rouge' | 'vert'; avatar?: AvatarValeur; moi?: boolean }
export declare function StatutCopine(props: StatutCopineProps): React.ReactElement;
export interface BandeauHeroProps { titre: string; surtitre?: string; degrade?: 'four' | 'vitrine'; grand?: boolean; children?: React.ReactNode }
export declare function BandeauHero(props: BandeauHeroProps): React.ReactElement;
export interface EtatVideProps { titre: string; texte?: string; image?: string; action?: React.ReactNode }
export declare function EtatVide(props: EtatVideProps): React.ReactElement;
export interface YAllerProps { nom?: string; adresse?: string; placeId?: string; lat?: number; lng?: number; variante?: 'principal' | 'secondaire'; ouvert?: boolean; appPreferee?: 'google' | 'apple' | null; onChoix?: (app: 'google' | 'apple') => void }
export declare function YAller(props: YAllerProps): React.ReactElement;
export declare function liensVelo(p: YAllerProps): { google: string; apple: string };
export declare function distinctionPour(note: number | null): 'couronne' | 'coup-de-coeur' | 'a-fuir' | null;
export declare function humeurPour(note: number | null): string;
export interface MascotteProps { note?: number | null; /** Force une humeur ; sinon elle suit la note (aucune note : réflexion, 10 : couronne). */ humeur?: AvatarValeur['humeur']; accessoire?: AvatarValeur['accessoire']; taille?: number; alt?: string; className?: string }
export declare function Mascotte(props: MascotteProps): React.ReactElement;
export interface NotePersonne { nom: string; ton?: 'ambre' | 'rouge' | 'vert'; avatar?: AvatarValeur; /** null : pas encore noté (révélation forcée). */ criteres: null | { plats: number; originalite: number; ambiance: number; service: number; localisation?: number; prix: number } }
export interface RevelationProps { nom?: string; notes: NotePersonne[] }
export declare function Revelation(props: RevelationProps): React.ReactElement;
export interface ResultatPlace { nom: string; adresse: string; placeId?: string; dejaLa?: boolean; /** Absent si Google ne classe pas le lieu en restaurant végétarien ou vegan. */ regime?: 'Végé' | 'Vegan'; noteGoogle?: NoteGoogleProps }
export interface RechercheRestoProps { valeur?: string; resultats?: ResultatPlace[]; onRecherche?: (texte: string) => void; onChoix?: (r: ResultatPlace) => void }
export declare function RechercheResto(props: RechercheRestoProps): React.ReactElement;
export interface PhotosSortieProps { photos?: { src: string; alt?: string; auteur?: string; envoi?: boolean }[]; onAjout?: (e: React.ChangeEvent<HTMLInputElement>) => void }
export declare function PhotosSortie(props: PhotosSortieProps): React.ReactElement;
export interface RepereCarteProps { statut: 'teste' | 'a-tester'; note?: number; nom?: string }
export declare function RepereCarte(props: RepereCarteProps): React.ReactElement;
export interface FiltresProps { options: string[]; actifs?: string[]; onChange?: (actifs: string[]) => void }
export declare function Filtres(props: FiltresProps): React.ReactElement;
export interface MessageProps { ton?: 'info' | 'erreur' | 'succes' | 'horsligne'; titre?: string; children?: React.ReactNode; action?: React.ReactNode }
export declare function Message(props: MessageProps): React.ReactElement;
export interface CodeConnexionProps { libelle?: string; aide?: string; erreur?: string; valeur?: string; onComplet?: (code: string) => void }
export declare function CodeConnexion(props: CodeConnexionProps): React.ReactElement;
export declare function InstallerApp(): React.ReactElement;
export interface CarteSortieProps { jour?: string; mois?: string; nom: string; note?: number; aNoter?: boolean }
export declare function CarteSortie(props: CarteSortieProps): React.ReactElement;
export interface AvatarValeur { accessoire: 'classique' | 'toque' | 'casquette' | 'casque' | 'couronne' | 'magicien' | 'sorcier' | 'tricorne' | 'viking'; couleur: 'rose' | 'orange' | 'sauge' | 'sable' | 'foret' | 'ciel' | 'lavande' | 'moutarde' | 'corail' | 'menthe'; /** Absente : neutre. */ humeur?: 'neutre' | 'ravie' | 'reflexion' | 'blase' | 'stupide' | 'choque' | 'inquiet' | 'triste' | 'colere' | 'mort' }
export interface AvatarProps { avatar?: AvatarValeur; nom?: string; taille?: number; className?: string }
export declare function Avatar(props: AvatarProps): React.ReactElement;
export interface ChoixAvatarProps { /** false : sans le grand aperçu (quand l'écran montre déjà l'avatar). */ apercu?: boolean; nom?: string; valeur?: AvatarValeur; prises?: Partial<Record<AvatarValeur['couleur'], string>>; onChange?: (v: AvatarValeur) => void }
export declare function ChoixAvatar(props: ChoixAvatarProps): React.ReactElement;
export interface OnVaOuProps { /** Votre liste « À tester », proposée en premier. Seuls les restos Végé ou Vegan, hors fermés définitivement, entrent dans la pile. */ restos: CarteRestoProps[]; /** Suggestions Google (restos végé ou vegan de la ville), proposées quand la liste est épuisée. Jamais stockées. */ suggestions?: CarteRestoProps[]; villeInitiale?: string; onChoix?: (resto: CarteRestoProps) => void; /** false : ordre fixe, pour les maquettes. */ melanger?: boolean; /** null : pas de titre (quand l'écran a déjà le sien). */ titre?: string | null }
export declare function Mouvement(): React.ReactElement;
export interface LigneRestoProps { nom: string; quartier?: string; prix?: string; regime?: 'Végé' | 'Vegan'; ouverture?: 'ouvert' | 'ferme' | 'definitif'; ideeDe?: { nom: string; avatar?: AvatarValeur }; noteGoogle?: NoteGoogleProps; photo?: string; /** Note du groupe, pour un resto testé. */ note?: number; /** Place sur le podium (1 à 3) : la rosette remplace la vignette. */ rang?: 1 | 2 | 3; source?: 'google'; onClick?: () => void }
export declare function LigneResto(props: LigneRestoProps): React.ReactElement;
export interface RosetteProps { rang: 1 | 2 | 3; taille?: number; className?: string }
export declare function Rosette(props: RosetteProps): React.ReactElement | null;
export declare function mentionPodium(rang: number): string | null;
export interface BasculeVueProps { valeur?: string; onChange?: (valeur: string) => void; options?: [string, string][]; label?: string }
export declare function BasculeVue(props: BasculeVueProps): React.ReactElement;
export interface RevelerQuandMemeProps { /** Celle qui n'a pas encore noté. */ manquante: { nom: string; avatar?: AvatarProps['avatar'] }; onReveler?: () => void; /** Ouvre directement la confirmation (maquettes). */ ouvert?: boolean }
export declare function RevelerQuandMeme(props: RevelerQuandMemeProps): React.ReactElement;
export declare function OnVaOu(props: OnVaOuProps): React.ReactElement;
export interface IconeProps { nom: string; taille?: number; label?: string; className?: string }
export declare function Icone(props: IconeProps): React.ReactElement;
declare global { interface Window { MangeMerde: { Bouton: typeof Bouton; NoteMerdes: typeof NoteMerdes; NoteChiffre: typeof NoteChiffre; Critere: typeof Critere; Crottes: typeof Crottes; Tag: typeof Tag; Distinction: typeof Distinction; CarteResto: typeof CarteResto; Champ: typeof Champ; BarreOnglets: typeof BarreOnglets; StatutCopine: typeof StatutCopine; BandeauHero: typeof BandeauHero; EtatVide: typeof EtatVide; YAller: typeof YAller; liensVelo: typeof liensVelo; Icone: typeof Icone; Mascotte: typeof Mascotte; Revelation: typeof Revelation; RechercheResto: typeof RechercheResto; PhotosSortie: typeof PhotosSortie; RepereCarte: typeof RepereCarte; Filtres: typeof Filtres; Message: typeof Message; CodeConnexion: typeof CodeConnexion; InstallerApp: typeof InstallerApp; CarteSortie: typeof CarteSortie; Avatar: typeof Avatar; ChoixAvatar: typeof ChoixAvatar; OnVaOu: typeof OnVaOu; NoteGoogle: typeof NoteGoogle; Mouvement: typeof Mouvement; LigneResto: typeof LigneResto; Rosette: typeof Rosette; mentionPodium: typeof mentionPodium; BasculeVue: typeof BasculeVue; RevelerQuandMeme: typeof RevelerQuandMeme; distinctionPour: typeof distinctionPour; humeurPour: typeof humeurPour; assets: Record<string, string> } } }
