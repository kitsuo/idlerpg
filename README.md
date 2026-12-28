# Valbrume : Chroniques Pixel

Un jeu **Idle RPG médiéval fantasy en 2D pixel art**, dont le moteur complet est écrit en **[Blood](https://github.com/anomalyco/blood)** puis compilé en **WebAssembly (`wasm32-unknown-unknown`)** sans aucun import hôte. L'interface web est pensée **smartphone-first** (PWA installable, commandes tactiles, sauvegarde locale et gains hors ligne).

## Fonctionnalités

- **Village de Valbrume vivant en 2D pixel art** : 4 bâtiments améliorables visiblement dans la scène (Forge, Grand Marché, Tour de l'Archimage, Auberge du Sanglier), fontaine animée, lanternes, arbres, ciel tramé Bayer et repos rapide.
- **5 zones d'aventure & 25 monstres (dont 5 Boss)** : Prairie des Émeraudes, Forêt de Sylvombre, Mines de Fer-Rouge, Ruines des Brumes et Cratère du Dragon (avec *Ignis-Rex*).
- **Combat hybride Idle + Tactile** : combat automatique, sorts auto-cast intelligents, tap directement sur la scène pixel art pour frapper avec bonus de combo, glisser horizontal pour un léger parallaxe.
- **Butin & Marché** : 18 ressources de monstres vendables à Valbrume avec bonus du Marché (+10 % par niveau), vente totale ou du surplus, et option de vente automatique des ressources de base.
- **Artisanat riche et varié** :
  - 6 emplacements (Arme, Main gauche, Casque, Armure, Bottes, Anneau)
  - 5 archétypes d'armes aux sprites et passifs uniques (Épée, Hache, Dagues, Bâton, Marteau)
  - 6 paliers de matériaux (Bois & Cuir → Draconium)
  - 5 catalyseurs/runes de forge influençant les affixes et la rareté
  - 4 **panoplies (Sets)** à bonus 2 et 4 pièces
  - **Renforcement** (`+1` à `+10`, aura pixel sur l'arme dès `+3`, `+6` et `+9`), **Reforge** et **Recyclage** en Essences Arcaniques
  - **Chaudron d'Alchimie** : 4 potions à brasser (Soin, Mana, Furie, Fortune)
- **Grimoire de 10 sorts spectaculaires** : d'*Étincelle Arcanique* et *Soin Mineur* jusqu'à *Pluie de Météores*, *Jugement Céleste* et *Supernova Astrale* avec effets pixel art dédiés, tremblement d'écran et audio synthétisé.
- **Idées ajoutées** : 4 familiers compagnons en pixel art (Loup, Chouette, Mini-Golem, Dragonneau), contrats & quêtes du village, bestiaire à paliers de bonus dégâts, gains hors ligne (jusqu'à 8 h), Autel d'Ascension (prestige permanent via *Éclats d'Éternité*), export/import JSON de sauvegarde.

## Architecture

- `src/` — Moteur de jeu complet en **Blood** :
  - `rng.blood`, `types.blood`, `data.blood`, `stats.blood`
  - `craft.blood`, `village.blood`, `combat.blood`, `engine.blood`, `wasm_api.blood`
  - `game_tests.blood` (suite de tests unitaires Blood)
- `web/` — Frontend navigateur zéro-dépendance :
  - `game.wasm` — Module WebAssembly compilé depuis Blood (zéro import hôte)
  - `wasm_bridge.js` — Pont mémoire linéaire réutilisable avec décodage des pièges Blood
  - `pixel_sprites.js`, `pixel_renderer.js` & `pixel_icons.js` — Sprites, décors tramés, VFX de sorts et icônes SVG pixel art
  - `audio.js` — Synthétiseur Web Audio API
  - `index.html`, `styles.css`, `ui.js`, `main.js`, `manifest.webmanifest`, `icon.svg`

## Lancer le jeu dans le navigateur ou sur smartphone

Le dossier `web/` contient déjà `game.wasm` prêt à jouer :

```sh
./serve.sh
```

Ouvrez ensuite l'URL affichée (`http://localhost:8080` sur ordinateur, ou `http://<IP-locale>:8080` sur votre smartphone connecté au même Wi-Fi). Vous pouvez aussi déployer directement le dossier `web/` sur GitHub Pages, Netlify ou Cloudflare Pages et l'ajouter à l'écran d'accueil sur iOS/Android.

## Recompiler depuis les sources Blood

Prérequis : Blood `0.0.25+`, `clang` et `wasm-ld` (`lld`).

```sh
./build.sh
```

Le script exécute `blood check`, `blood test`, `blood lint` puis recompile `web/game.wasm`.
