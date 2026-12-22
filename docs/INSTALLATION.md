# Mise en place

Ce qu'il faut pour faire tourner MangeMerde sur sa propre base. Pour seulement essayer l'app, le mode démo suffit (voir le [README](../README.md#essayer-la-démo)).

## Supabase

1. Crée un projet Supabase (l'offre gratuite suffit).
2. Dans l'éditeur SQL, colle et exécute `supabase/tout-en-un.sql`. Il contient toutes les migrations, dans l'ordre. Il se régénère avec `npm run sql`.
3. Authentication > Sign In / Providers : désactive les inscriptions publiques. Aucun réglage d'e-mail n'est nécessaire, la connexion passe par les codes d'invitation.
4. Authentication > Configuration > Passkeys : active les passkeys et renseigne le domaine de l'app.
5. Remplace les adresses dans `supabase/profils.sql`, puis exécute-le. Les adresses servent seulement à relier chaque compte à son profil, aucun e-mail n'est envoyé. Elles restent dans Supabase et ne doivent pas être commitées.
6. Déploie la fonction `supabase/functions/connexion-invitation` sans vérification JWT.
7. Désigne l'admin, qui crée les codes d'invitation : `update profiles set admin = true where prenom = '<prénom>';`
8. Crée un code pour chaque personne : `select nouveau_code_invitation('<prénom>');`. Un code sert une fois. En créer un nouveau désactive l'ancien.
9. L'adresse et la clé publique du projet d'origine sont écrites dans `src/data/index.ts` (la clé publique Supabase n'est pas un secret). Pour viser ton projet, copie `.env.example` en `.env` et renseigne `VITE_SUPABASE_URL` et `VITE_SUPABASE_ANON_KEY` (Project Settings > API).

## Google Maps et Places

1. Dans Google Cloud, active « Maps JavaScript API » et « Places API (New) ».
2. Crée une clé restreinte au domaine de l'app (et à `localhost` pour le développement), et pose une alerte de budget.
3. Renseigne la clé dans la variable `GOOGLE_MAPS_KEY` (ou `VITE_GOOGLE_MAPS_KEY`), et si tu en as un, le Map ID dans `VITE_GOOGLE_MAP_ID`. Le dépôt est public : la clé ne va jamais dans le code.

Sans clé, la recherche l'indique et la carte ne s'affiche pas. Seul le `place_id` d'un lieu est stocké en base.

Si la carte se vide d'un coup, regarde les quotas de « Places API (New) » dans la console Google Cloud. Une erreur 429 veut dire qu'un plafond est atteint. Le quota journalier repart à minuit, heure du Pacifique.

## Mettre en ligne

Sur Vercel (ou Netlify) : importe le dépôt, commande `npm run build`, dossier `dist`, et ajoute les variables de `.env` dans les réglages du projet. Après un changement de variable, redéploie.

Le workflow `.github/workflows/garder-supabase-eveille.yml` interroge la base une fois par jour pour que Supabase ne la mette pas en pause. Il lui faut les secrets `SUPABASE_URL` et `SUPABASE_ANON_KEY` dans les réglages du dépôt GitHub.

## Avant chaque livraison

```sh
npm test
npm run typecheck
npm run build
npm audit
```

Les dépendances sont en versions exactes (`.npmrc` a `save-exact=true`). Toute nouvelle table a ses règles d'accès, ses droits par colonne et une ligne de test dans `supabase/tests/regles.sql` : voir [SECURITE.md](../SECURITE.md).
