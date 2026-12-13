# MangeMerde

L'app privée d'Emma, Mélanie et DD pour noter les restos végé et vegan où elles vont ensemble.
PWA en React, TypeScript et Vite, avec Supabase pour les données. Le design system vient de l'artefact « MangeMerde — Design System », thème Brique.

## Où on en est

**Les 4 lots du MVP** : le parcours À table, la liste « À tester » avec « On va où ? », la fiche, le classement, la carte, le profil, et l'arrivée de DD le jour de la surprise.

| Écran | Ce qui marche |
|---|---|
| Connexion | Code à 6 chiffres par e-mail (OTP Supabase). En démo, on choisit son prénom. |
| Rond « À table » | Ouvre la sortie du jour s'il y en a une, sinon l'écran « À table ! ». Une pastille s'affiche quand une note t'attend. |
| À table ! | Sortie du jour avec les 3, recherche Google Places, liste « À tester », choix Végé/Vegan quand Google ne classe pas le lieu. « C'est ici » crée la sortie. |
| Sortie en cours | Photos (compressées à 1600 px et envoyées par une file qui réessaie), avancée de chacune, « Noter ce resto ». |
| Noter | 6 critères (localisation facultative), un mot facultatif, ce qui manque, confirmation avant validation. Le brouillon est gardé sur le téléphone puis envoyé. |
| Attente | « Plus que DD », notes cachées, « Révéler quand même » dès 2 notes sur 3. |
| Révélation | Bascule en direct chez les 3 (compte à rebours, « Voir tout de suite »), notes côte à côte, distinction, commentaires. Celle qui rouvre la sortie plus tard voit aussi le compte à rebours. |
| À tester, vue Liste | Note Google, prix et ouverture rechargés depuis Google, idée de qui, filtres par ville et « Ouvert maintenant ». « À noter » en tête. |
| À tester, vue Cartes | « On va où ? » : votre liste d'abord, puis des suggestions Google végé ou vegan de la ville. La pile est refaite à chaque ouverture. Une suggestion choisie entre dans « À tester ». |
| Ajouter un resto | Recherche Google (« Déjà là », « Rien trouvé »), puis régime Végé/Vegan obligatoire, cuisine et « Pourquoi le tester ? » facultatifs. |
| Hors ligne | Pendant une sortie, « Pas de réseau » : la note et les photos partent dès qu'il revient. |
| Nos restos | Classement du meilleur au pire, filtres ville, Végé, Vegan et Coup de cœur. Les sorties en attente des autres à part. |
| Fiche | Y aller à vélo (Google Maps ou Plans, retenu dans le profil), vos notes, vos plats, vos mots ; pour un resto à tester, l'idée et le « pourquoi ». Infos Google. |
| Fermé définitivement | Google le dit fermé : « Retirer » ou « Garder ». Un resto déjà testé ne se retire jamais. |
| Carte | Repères des restos testés (avec la note) et à tester, filtres, fiche courte et itinéraire vélo. Il faut la clé Google Maps : en démo, la carte ne s'affiche pas. |
| Moi | Avatar (une couleur par amie) et app pour le vélo. |
| Installer | Sur iPhone dans Safari : les 3 étapes pour mettre l'app sur l'écran d'accueil, ou « Continuer dans Safari ». |
| Connexion | Page animée (la mascotte sort de son assiette et fait coucou). On entre son **code d'invitation** (8 caractères, ou le QR code), puis « Plus de code » propose Face ID ou Touch ID selon l'iPhone. Aucun e-mail n'est envoyé. |
| Codes d'invitation | Emma (admin) crée le code de chacune dans Moi > Codes d'invitation, avec un QR code à faire scanner. Un code sert une fois ; en créer un nouveau désactive l'ancien. Le compte se crée tout seul à la première connexion. |
| Accueil | Une fois, et différent pour chacune. Emma : son avatar, puis « Avant le jour J » (compte de DD prêt, Mélanie passée ou non, souvenirs ajoutés). Mélanie : l'avatar qu'Emma lui a gardé, « Motus » pour garder le secret, puis la visite guidée. DD : l'avatar qu'on lui a gardé, la visite guidée, ses souvenirs et la sortie du jour. Les textes sont dans `src/contenu/accueils.ts`. |
| Souvenirs | Emma ajoute les restos faits avant l'app (Nos restos > Ajouter un souvenir, avec la date). À la fin de l'accueil, « Vos souvenirs » les liste à noter et ouvre la sortie du jour. Une sortie n'est jamais dans le futur. |

## Le jour de la surprise

1. Avant : créer les 3 comptes (sans e-mail d'invitation), lancer `supabase/profils.sql`, mettre l'app en ligne.
2. Emma et Mélanie se connectent, passent l'accueil et choisissent leur avatar. Emma ajoute les souvenirs.
3. Au resto : Emma touche le rond « À table » et choisit le resto ; la sortie du jour est créée.
4. Emma ouvre Moi > Codes d'invitation > DD > Nouveau code. DD scanne le QR code, installe l'app, tape son code (il s'affiche aussi sur l'écran d'installation), choisit Face ID ou Touch ID et arrive sur « Salut DD ».

En démo, les restos sont inventés (Le Comptoir des Pois, Feuille de Chou…) : la démo ne prête ni note ni horaires à de vrais restos.

## Version en ligne et mode démo

L'app utilise toujours la vraie base Supabase, en ligne comme sur ton ordinateur (`npm run dev`).

Pour essayer sans toucher la vraie base, lance le mode démo : les données restent dans le navigateur. Il ne marche qu'en local, jamais sur la version en ligne.

```sh
npm install
npm run demo
```

Ouvre trois onglets sur l'adresse affichée et choisis une amie par onglet. Les onglets se préviennent entre eux : on peut jouer une sortie complète, révélation en direct comprise. « Moi » permet de changer d'amie ou de remettre la démo à zéro.

## Brancher Supabase

1. Crée un projet Supabase (offre gratuite).
2. Dans l'éditeur SQL, colle et exécute `supabase/tout-en-un.sql` (toutes les migrations d'un coup).
3. Authentication > Sign In / Providers : désactive les inscriptions publiques. Aucun réglage d'e-mail n'est nécessaire : la connexion passe par les codes d'invitation.
4. Authentication > Configuration > Passkeys : active les passkeys (bêta) et renseigne le domaine de l'app. Sans ça, la création échoue et l'app reste au code par e-mail sur ce téléphone.
5. Remplace les 3 adresses dans `supabase/profils.sql` et exécute-le. Les comptes se créent à la première connexion ; l'adresse ne sert qu'à les identifier, aucun e-mail n'est envoyé.
6. Déploie la fonction `supabase/functions/connexion-invitation` (sans vérification JWT), marque l'admin (`update profiles set admin = true where prenom = 'Emma'`), puis crée les codes : `select nouveau_code_invitation('Emma');`.
7. Copie `.env.example` en `.env` et renseigne l'URL et la clé `anon` du projet (Project Settings > API).

Les règles produit sont appliquées par Postgres, pas seulement par l'app :

- une note des autres n'est envoyée au téléphone qu'une fois révélée pour toi ;
- une note validée ne change plus (seul un commentaire peut s'ajouter s'il n'y en avait pas) ;
- « Révéler quand même » passe par une fonction qui vérifie les 2 notes sur 3 ;
- tout est réservé aux 3 profils du groupe.

`supabase/tests/lancer.sh` rejoue ces règles sur un Postgres local.

## Brancher Google Places

Dans Google Cloud, active « Maps JavaScript API » et « Places API (New) » (recherche, détails, photos et suggestions passent par là), crée une clé restreinte à ton domaine (et à `localhost` pour le développement), pose une alerte de budget, puis renseigne `VITE_GOOGLE_MAPS_KEY` ou `GOOGLE_MAPS_KEY` (les deux noms marchent). Après tout changement de variable dans Vercel, il faut redéployer. Sans clé, la recherche le dit ; seul le mode démo local a une liste fictive. Seul le `place_id` est stocké.

## Mettre en ligne

Vercel ou Netlify : importe le dépôt, commande `npm run build`, dossier `dist`, et les variables de `.env` dans les réglages du projet.

Le workflow `.github/workflows/garder-supabase-eveille.yml` appelle la base une fois par jour pour qu'elle ne soit pas mise en pause. Il lui faut les secrets `SUPABASE_URL` et `SUPABASE_ANON_KEY` dans le dépôt.

## Sécurité

Voir [SECURITE.md](SECURITE.md) : ce qui protège l'app, l'audit du 13 décembre 2026 et les réglages à faire à la main.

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
npm run dev        # serveur de développement, sur la vraie base
npm run demo       # serveur de développement en mode démo
npm test           # tests des règles
npm run typecheck  # TypeScript
npm run build      # version de production (PWA)
```
