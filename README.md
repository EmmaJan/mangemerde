# MangeMerde

On note ce qu'on mange, en crottes. Chacun note en secret, et les notes n'apparaissent qu'au moment où on les révèle ensemble, à table.

<p align="center"><img src="docs/images/apercu.gif" alt="Aperçu animé : on glisse le doigt sur les crottes pour noter, puis les notes sont révélées" width="720"></p>

![Cinq écrans de MangeMerde : l'écran « À table », la notation, la révélation, le classement et la personnalisation de la mascotte](docs/images/banniere.png)

MangeMerde est une PWA privée, réservée à un petit groupe sur invitation. On l'installe sur l'écran d'accueil de l'iPhone. Elle tourne sur React, TypeScript, Supabase et Google Places, avec son propre design system.

[Essayer la démo en local](#essayer-la-démo) · [Mise en place](docs/INSTALLATION.md) · [Sécurité](SECURITE.md)

## L'idée

Une note sur cinq étoiles ne dit pas grand-chose d'un dîner. Ici, l'unité est la crotte. L'échelle va d'« Immangeable » à « Merde, c'était bon », et elle donne son nom à l'app.

Le plus important est ailleurs. Quand on note un resto à plusieurs, la première note entendue influence les suivantes. Alors personne ne voit celle des autres avant la révélation. On note chacun de son côté, puis quelqu'un touche « Révéler les notes » et tout le monde découvre le verdict en même temps.

## Le parcours

| | |
|---|---|
| **À table** | Un bouton au centre de la barre ouvre la sortie du jour. On choisit le resto dans sa liste « À tester » ou par une recherche Google. |
| **Noter** | Six critères, de 1 à 5 crottes. On glisse le doigt sur les crottes, la mascotte change d'humeur avec la note. Des photos s'ajoutent juste avant de valider. |
| **Attendre** | On voit qui a noté, jamais ce qu'elle a mis. Tant que les notes ne sont pas révélées, on peut encore modifier la sienne. |
| **Révéler** | Rien ne se révèle tout seul. Quand au moins deux notes sur trois sont validées, quelqu'un lance la révélation, en direct sur tous les téléphones. |
| **Garder** | Le classement met en avant les trois meilleurs restos, avec un podium. On y trouve aussi une carte, un album photo et le profil de chacun. |

<table>
  <tr>
    <td><img src="docs/images/noter.png" alt="Notation en crottes, critère par critère" width="240"></td>
    <td><img src="docs/images/attente.png" alt="Les trois ont noté, les notes restent cachées" width="240"></td>
    <td><img src="docs/images/revelation.png" alt="La révélation : la note du groupe et le détail par critère" width="240"></td>
  </tr>
</table>

## Choix de conception

**Le secret est tenu par la base, pas par l'interface.** Postgres n'envoie pas au téléphone la note d'une autre personne avant la révélation. Même en lisant le trafic réseau, on ne peut pas tricher. C'est aussi la base qui vérifie qu'une note révélée ne bouge plus.

**Chaque règle produit est écrite deux fois.** Une fois en TypeScript dans `src/domain/regles.ts`, pour l'interface, testée avec Vitest. Une fois en SQL dans `supabase/migrations`, pour le serveur, avec des tests qui tournent sur un Postgres local (`supabase/tests/regles.sql`).

**Pas de compte, pas de mot de passe.** On entre avec un code d'invitation à usage unique, puis Face ID ou Touch ID (passkey). La base ne garde que l'empreinte des codes.

**Google sert à l'affichage, pas au stockage.** Seul l'identifiant du lieu (`place_id`) est enregistré. La note Google, les horaires et les photos se rechargent à chaque visite. Seule exception : les coordonnées restent 30 jours sur le téléphone, pour que la carte tienne si le quota Google est atteint.

**Pensée pour un vieil iPhone.** Tout est conçu pour 390 px de large et tient à 375 px (iPhone X, iOS 16.4 et plus). La note est gardée sur le téléphone tant que le réseau ne revient pas, et les photos partent dans une file qui réessaie.

**Ni notification, ni pub, ni classement entre personnes.** Le seul classement porte sur les restos.

## Design system

L'interface utilise uniquement le design system MangeMerde, thème Brique. Il comprend les couleurs, la typo (Asphalt, Fraunces, Rubik), les composants et la mascotte. Celle-ci a dix humeurs, huit chapeaux et dix couleurs, et chacun compose la sienne dans une « cabine d'essayage ».

Le design system est servi depuis `public/ds/mangemerde` et typé dans `src/ds/`. On ne le modifie pas à la main : `npm run sync-ds -- /chemin/vers/project` recopie la version publiée.

<table>
  <tr>
    <td><img src="docs/images/a-table.png" alt="Écran « À table » : les mascottes autour de la table" width="240"></td>
    <td><img src="docs/images/verdicts.png" alt="Classement avec le podium des trois meilleurs restos" width="240"></td>
    <td><img src="docs/images/cabine.png" alt="Cabine d'essayage de la mascotte : chapeau, tête, couleur" width="240"></td>
  </tr>
</table>

## Architecture

```mermaid
flowchart LR
  T[PWA React<br/>iPhone] -- notes, photos, sorties --> S[(Supabase<br/>Postgres + RLS)]
  T -- recherche, infos des lieux --> G[Google Places]
  T -- code d'invitation --> F[Fonction<br/>connexion-invitation]
  F --> S
  S -- révélation en direct --> T
```

| Couche | Outils |
|---|---|
| Interface | React 18, TypeScript, Vite 8, Tailwind 4, vite-plugin-pwa |
| Données | Supabase : Postgres avec règles d'accès par ligne et par colonne, stockage des photos, temps réel |
| Connexion | Fonction Supabase (Deno) pour les codes d'invitation, passkeys |
| Lieux | Google Maps JavaScript API et Places API (New) |
| Tests | Vitest pour les règles et les utilitaires, tests SQL sur Postgres local |
| Mise en ligne | Vercel, avec un workflow GitHub qui garde la base éveillée |

## Essayer la démo

Le mode démo garde toutes les données dans le navigateur, avec des restos inventés. Il ne touche jamais à la vraie base et ne fonctionne qu'en local.

```sh
npm install
npm run demo
```

Ouvre trois onglets sur l'adresse affichée et choisis une personne par onglet. Les onglets communiquent entre eux : on peut jouer une sortie complète, révélation en direct comprise. La carte et la recherche Google demandent une clé et ne s'affichent pas en démo.

## Commandes

```sh
npm run dev        # serveur de développement, sur la vraie base
npm run demo       # serveur de développement en mode démo
npm test           # tests Vitest
npm run typecheck  # TypeScript
npm run build      # version de production (PWA)
npm run sql        # regroupe les migrations dans supabase/tout-en-un.sql
npm run sync-ds    # met à jour le design system
```

Les règles côté serveur se testent sur un Postgres local :

```sh
PSQL="psql -h localhost -U postgres" sh supabase/tests/lancer.sh
```

Les lignes marquées `-- ERREUR attendue` doivent échouer, et seulement elles.

## Organisation du code

```
src/
  ecrans/          un fichier par écran
  domain/          règles produit, testées (regles.ts)
  data/            accès aux données : demo.ts (navigateur), supabase.ts, places.ts
  lib/             navigation, contexte de l'app, sortie en direct, photos, hooks
  ds/              chargement du design system et composants typés
  contenu/         textes d'accueil
public/ds/         design system publié (tokens, composants, assets, polices)
supabase/
  migrations/      schéma, règles d'accès et fonctions, dans l'ordre
  functions/       fonction de connexion par code d'invitation
  tests/           tests SQL des règles
docs/              mise en place et images du README
```

## Mise en place et sécurité

- [docs/INSTALLATION.md](docs/INSTALLATION.md) : brancher Supabase et Google, mettre en ligne.
- [SECURITE.md](SECURITE.md) : ce qui protège l'app et les réglages à faire à la main.

---

Conçue, designée et développée par [Emma Jan](https://emma-loves-users.com).

Le code est publié pour être lu. Tous droits réservés : pas de réutilisation sans accord.
