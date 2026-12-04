# Rollfinder

Feuille de personnage et lanceur de dés pour Pathfinder 2e Remastered (Expo / React Native).

## Démarrer

```sh
npm install
npm run import-data   # obligatoire avant le premier lancement
npx expo start
```

## Données de jeu

`npm run import-data` (git et Node 23.6+ requis) télécharge dans `.cache/` deux sources, à des versions figées dans `scripts/import-data.ts` :

- le système [Foundry VTT pf2e](https://github.com/foundryvtt/pf2e) : règles et textes anglais ;
- les traductions [Pathfinder-fr](https://gitlab.com/pathfinder-fr/foundryvtt-pathfinder2-fr) : noms et descriptions en français.

Il écrit `data/generated/*.json`, en ne gardant que le contenu Remastered. Pour mettre les données à jour, changez les versions dans le script puis relancez la commande.

Ces fichiers sont exclus de git volontairement. Les textes de jeu sont sous OGL / ORC et sous la Community Use Policy de Paizo, réservée à un usage non commercial. Les traductions « officielles » appartiennent à Black Book Éditions. Les traductions « libres » de Pathfinder-fr ne peuvent être reprises qu'avec l'accord de leurs auteurs (voir `data/LICENSE.md` dans leur dépôt). Ne publiez pas ces données sans ces autorisations.
