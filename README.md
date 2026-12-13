# MangeMerde

L'app privée d'Emma, Mélanie et DD pour noter les restos végé et vegan où elles vont ensemble.
PWA en React, TypeScript et Vite, avec Supabase pour les données. Le design system vient de l'artefact « MangeMerde — Design System », thème Brique.

## Où on en est

**Lot 1 : le parcours À table**, du choix du resto à la révélation.

| Écran | Ce qui marche |
|---|---|
| Connexion | Code à 6 chiffres par e-mail (OTP Supabase). En démo, on choisit son prénom. |
| Rond « À table » | Ouvre la sortie du jour s'il y en a une, sinon l'écran « À table ! ». Une pastille s'affiche quand une note t'attend. |
| À table ! | Sortie du jour avec les 3, recherche Google Places, liste « À tester », choix Végé/Vegan quand Google ne classe pas le lieu. « C'est ici » crée la sortie. |
| Sortie en cours | Photos (compressées à 1600 px et envoyées par une file qui réessaie), avancée de chacune, « Noter ce resto ». |
| Noter | 6 critères (localisation facultative), un mot facultatif, ce qui manque, confirmation avant validation. Le brouillon est gardé sur le téléphone puis envoyé. |
| Attente | « Plus que DD », notes cachées, « Révéler quand même » dès 2 notes sur 3. |
| Révélation | Bascule en direct chez les 3 (compte à rebours, « Voir tout de suite »), notes côte à côte, distinction, commentaires. Celle qui rouvre la sortie plus tard voit aussi le compte à rebours. |
| À tester, Restos | Liste à tester et sorties passées, avec « À noter » en tête. |

Pas encore fait : vues Liste/Cartes et « On va où ? » (lot 2), fiche et carte (lot 3), onboarding et Face ID (lot 4). Les onglets Carte et Moi sont des versions minimales.

## Essayer tout de suite (mode démo)

Sans fichier `.env`, l'app démarre en mode démo : les données restent dans le navigateur.

```sh
npm install
npm run dev
```

Ouvre trois onglets sur l'adresse affichée et choisis une amie par onglet. Les onglets se préviennent entre eux : on peut jouer une sortie complète, révélation en direct comprise. « Moi » permet de changer d'amie ou de remettre la démo à zéro.

## Brancher Supabase

1. Crée un projet Supabase (offre gratuite).
2. Dans l'éditeur SQL, exécute `supabase/migrations/0001_init.sql`.
3. Authentication > Sign In / Providers : désactive les inscriptions publiques. Dans Email, passe la durée du code à 10 minutes. Dans le modèle d'e-mail « Magic Link », affiche le code avec `{{ .Token }}` (sans lien).
4. Authentication > Users > Add user : crée les 3 comptes, sans e-mail d'invitation.
5. Remplace les 3 adresses dans `supabase/profils.sql` et exécute-le.
6. Copie `.env.example` en `.env` et renseigne l'URL et la clé `anon` du projet (Project Settings > API).

Les règles produit sont appliquées par Postgres, pas seulement par l'app :

- une note des autres n'est envoyée au téléphone qu'une fois révélée pour toi ;
- une note validée ne change plus (seul un commentaire peut s'ajouter s'il n'y en avait pas) ;
- « Révéler quand même » passe par une fonction qui vérifie les 2 notes sur 3 ;
- tout est réservé aux 3 profils du groupe.

`supabase/tests/lancer.sh` rejoue ces règles sur un Postgres local.

## Brancher Google Places

Dans Google Cloud, active « Maps JavaScript API » et « Places API (New) », crée une clé restreinte à ton domaine (et à `localhost` pour le développement), pose une alerte de budget, puis renseigne `VITE_GOOGLE_MAPS_KEY`. Sans clé, la recherche utilise une petite liste de démo. Seul le `place_id` est stocké.

## Mettre en ligne

Vercel ou Netlify : importe le dépôt, commande `npm run build`, dossier `dist`, et les variables de `.env` dans les réglages du projet.

Le workflow `.github/workflows/garder-supabase-eveille.yml` appelle la base une fois par jour pour qu'elle ne soit pas mise en pause. Il lui faut les secrets `SUPABASE_URL` et `SUPABASE_ANON_KEY` dans le dépôt.

## Organisation du code

```
public/ds/mangemerde/   le design system tel que publié (tokens, bundle, assets, polices)
src/ds/                 chargement du bundle et composants typés
src/domain/regles.ts    règles du cadrage (moyennes, distinctions, révélation), testées
src/data/               accès aux données : demo.ts (navigateur), supabase.ts, places.ts
src/lib/                navigation, contexte de l'app, sortie en direct, photos
src/ecrans/             un fichier par écran
supabase/               schéma, règles d'accès, profils, tests SQL
```

Mettre à jour le design system : exporte le dossier `project/` de l'artefact, puis `npm run sync-ds -- /chemin/vers/project`.

## Commandes

```sh
npm run dev        # serveur de développement
npm test           # tests des règles
npm run typecheck  # TypeScript
npm run build      # version de production (PWA)
```
