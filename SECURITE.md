# Sécurité de MangeMerde

Audit du 13 décembre 2026, sur le code de ce dépôt et sur le projet Supabase en ligne. Ce document dit ce qui protège l'app, ce qui a été corrigé, et ce qui reste à faire à la main.

## Ce qui protège l'app

### Connexion
- Pas de mot de passe ni d'e-mail. Chacune entre un code d'invitation personnel, puis Face ID ou Touch ID (passkey).
- Les codes ont 8 caractères tirés sans biais parmi 31 (sans 0, O, 1, I, L), soit environ 850 milliards de possibilités.
- La base ne garde que l'empreinte SHA-256 d'un code, jamais le code lui-même.
- Un code sert une fois. Il reste valable 15 minutes après son premier usage, au cas où le réseau coupe, et expire 7 jours après sa création.
- Au-delà de 10 essais ratés en 15 minutes depuis la même adresse IP, la fonction répond « Trop d'essais ». Chaque échec attend en plus 800 ms.
- Seule l'admin (Emma) crée des codes, et personne ne peut se donner le statut d'admin.

### Base de données
- Toutes les tables ont des règles d'accès (RLS). Elles sont réservées aux 3 profils du groupe.
- Les notes des autres ne quittent pas le serveur avant la révélation.
- Les droits sont donnés colonne par colonne : on ne peut écrire que ce que l'app écrit. Sans compte (rôle `anon`), aucune table n'est accessible.
- Une note validée ne change ni de resto ni d'autrice, et ne revient jamais en brouillon. Ses valeurs se modifient tant que personne n'a révélé la sortie, puis elles sont définitives. L'heure de validation est celle du serveur.
- La date d'une sortie n'est jamais dans le futur. La révélation n'est jamais automatique : elle passe par une fonction qui vérifie que celle qui révèle a noté et qu'au moins 2 notes sur 3 sont validées.
- Les textes ont une longueur maximale, aussi bien en base que dans les champs :

  | Champ | Longueur max |
  |---|---|
  | Commentaire | 1000 |
  | Pourquoi | 500 |
  | Cuisine | 60 |
  | Nom | 120 |
  | Recherche | 100 |

- Corrections (migration 0009) :
  - cuisine et régime d'un resto : n'importe quelle membre ;
  - « pourquoi » : seulement celle qui a proposé le resto ;
  - date d'une sortie, ou sa suppression : tant qu'aucune note n'est validée ;
  - photos : chacune supprime les siennes. Un fichier photo ne s'efface que s'il n'est plus rattaché à aucune photo.
- Les fonctions qui contournent les règles (`security definer`) ont un chemin de recherche fixe. Le rôle `anon` ne peut pas les appeler.

### Photos
- Elles sont recompressées en JPEG sur le téléphone. Les métadonnées, dont la position GPS, disparaissent au passage.
- Le stockage est privé. Il n'accepte que des JPEG de 5 Mo au plus, rangés dans le dossier d'une sortie existante. L'affichage passe par des liens signés valables 1 heure.

### Temps réel
- Les canaux des sorties sont privés : seules les membres connectées peuvent les écouter ou y écrire.

### Navigateur
- React affiche tout texte saisi comme du texte. Testé avec `<script>`, `<img onerror>`, `<svg onload>`, `' OR 1=1 --` et `javascript:` dans tous les champs : rien ne s'exécute.
- Aucune injection SQL possible : les requêtes passent par supabase-js, qui envoie des paramètres, jamais du SQL assemblé à la main. La fonction des codes ne garde que les lettres et chiffres.
- `vercel.json` ajoute :
  - une politique de contenu (CSP) qui n'autorise que ce site, Supabase et Google ;
  - l'interdiction d'afficher l'app dans une autre page ;
  - `nosniff`, HSTS, une politique de référent et des permissions réduites.
- Le seul HTML injecté vient du design system (les avatars). Il est construit à partir de valeurs fixes (accessoire, couleur), elles-mêmes contrôlées en base.

### Dépendances
- Toutes les versions sont figées, sans `^`, `~` ni `*`, dans `package.json`, `package-lock.json` et la fonction Supabase. `.npmrc` garde cette règle pour les prochains ajouts.
- `npm audit` : 0 vulnérabilité. Une faille modérée de `glob` et `minimatch`, utilisés seulement pour construire l'app, est corrigée par un `overrides`.
- La carte Google se charge en version `quarterly`, la version stable trimestrielle, et non `weekly`.
- Dependabot propose les mises à jour de sécurité chaque semaine (`.github/dependabot.yml`).

### Secrets
- Aucun secret dans le dépôt ni dans son historique. La clé Supabase présente dans le code est la clé publique, faite pour être visible.
- La clé Google Maps est dans les variables de Vercel, pas dans le dépôt, qui est public.

## Signalé par Supabase, et voulu
- « Signed-In Users Can Execute SECURITY DEFINER Function » : ces fonctions sont l'API de l'app (statuts des notes, révélation, codes). Chacune vérifie elle-même qui l'appelle.
- « RLS Enabled No Policy » sur `invitations` et `tentatives_code` : c'est voulu, personne ne doit les lire depuis l'app.
- « Leaked Password Protection » : sans objet, l'app n'utilise pas de mot de passe.

## À faire à la main
1. **Supabase > Authentication > Sign In / Providers** : désactiver « Allow new users to sign up ». La fonction des codes crée les comptes elle-même.
2. **Supabase > Realtime > Settings** : désactiver « Allow public access ». Seuls les canaux privés seront acceptés.
3. **Google Cloud > Credentials > la clé Maps** :
   - restriction « Websites » à `https://mangemerde.vercel.app/*` ;
   - restriction « API » à Maps JavaScript API et Places API (New) ;
   - une alerte de budget.
4. **Double authentification** sur les comptes GitHub, Vercel, Supabase et Google Cloud.

## Revérifier
```sh
npm audit
npm test
PSQL="psql -h localhost -U postgres" sh supabase/tests/lancer.sh   # règles d'accès sur un Postgres local
```

## 0012 avatars du logo
- `profiles.avatar` et `invitations.avatar` : neuf accessoires (classique, toque, casquette, casque, couronne, magicien, sorcier, tricorne, viking) ; les anciens repassent en classique.
- `profiles.humeur` : neuf valeurs contrôlées par `profiles_humeur_check`, mise à jour par colonne, sur son seul profil (RLS existante).
