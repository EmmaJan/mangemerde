# MangeMerde : consignes pour travailler dans ce dépôt

- Textes de l'interface en français, courts, chacun avec une raison d'exister. Pas de phrase décorative, pas de superlatifs. Éviter qu'une phrase courte se coupe sur deux lignes.
- Mobile d'abord : 390 px de large, et ça doit tenir à 375 px (iPhone X, iOS 16).
- Design system : uniquement le thème Brique, servi depuis `public/ds/mangemerde`. Ne pas modifier ces fichiers à la main : `npm run sync-ds`.
- DA plate : pas de texture, pas de mode sombre, au plus un dégradé par écran.
- Ni pub, ni notification, ni gamification entre amies.
- Règles produit dans `src/domain/regles.ts` (testées) et appliquées côté serveur dans `supabase/migrations`. Toute nouvelle règle va aux deux endroits.
- Google : seul le `place_id` est stocké en base. Note Google, horaires et photos se rechargent à l'affichage. Exception : les coordonnées sont gardées 30 jours sur le téléphone (`src/lib/coordonnees.ts`) pour que la carte tienne quand Google refuse (quota).
- Avant de livrer : `npm test`, `npm run typecheck`, `npm run build`.
- Dépendances en versions exactes (pas de `^`, `~`, `*`) : `.npmrc` a `save-exact=true`. Lancer `npm audit` avant de livrer.
- Toute nouvelle table : RLS, droits par colonne, et une ligne dans `supabase/tests/regles.sql`. Voir `SECURITE.md`.
