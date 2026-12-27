# Le Gué en 3D, combat jouable

**[Jouer dans le navigateur](https://victor-hub-g.github.io/brise-lames-remake/claude/gue/)**

![Trois héros sur le Gué, le Corsaire près de la cloche, trois gobelins derrière](apercu.jpg)

Un combat de Brise-Lames en 3D, sur les règles de Clément, version 34. Un héros garde la cloche, les trois autres affrontent trois Dévisseurs. Version 1.0 du 27 décembre 2026.

- Sur ordinateur, avec une souris, dans Chrome ou Edge, avec le son. Pas prévu pour un téléphone.
- 9,4 Mo à charger. Rien à installer, pas de compte, aucune donnée envoyée.
- « Regarder un combat » laisse l'ordinateur jouer les deux camps.

## D'où vient quoi

| De Clément, sans une retouche | Proposé pour la maquette |
| --- | --- |
| Règles, sorts, chiffres, carte du Gué, marée, ordinateur, placement, explication des coups : `code/regles-clement/`, copie de ses quatre fichiers publics | Corps 3D, gestes, caméra, effets, interface, bruitages, musique |
| Répliques des héros, voix du Chevalier, du Mage et du Corsaire | Les trois gobelins : leur allure, leurs noms de sorts, leurs répliques |
| L'histoire des Dévisseurs et de la cloche volée | Le héros qui garde la cloche, la fin où le Costaud l'emporte |

Les gobelins n'ajoutent aucune règle. Le Costaud joue comme le Berserker, le Petit comme l'Artilleur, la Cheffe comme le Barde.

## Lire le code

Tout est dans `code/`. Le moteur de Clément calcule chaque coup, la mise en scène le raconte, puis compare l'écran au moteur.

| Fichier | Rôle |
| --- | --- |
| `js/regles.js` | Le pont vers ses règles, les équipes et leurs sorts |
| `js/jeu.js` | Le déroulé : accueil, pile ou face, placement, tours, fin |
| `js/mise.js` | Une scène par sort, la marée, le contrôle entre l'écran et le moteur |
| `js/effets.js`, `js/camera.js`, `js/terrain.js`, `js/cases.js` | Effets, caméra, plateau qui réagit, cases allumées |
| `js/acteurs.js`, `js/gestes-combat.js` | Personnages, outils des gobelins, gestes communs à tous |
| `js/interface.js`, `js/son.js`, `js/repliques.js` | Interface, sons, répliques |
| `socle/` | Plateau, décor, squelettes et gestes repris de la proposition précédente |
| `essais/` | Parties automatiques, équilibre, pointage, tailles d'écran |

Lancer chez soi, avec Node 22 ou plus récent :

```
cd claude/gue/code
npm install
node serveur.mjs
```

Puis ouvrir http://127.0.0.1:8142. `node assembler.mjs` refait la page jouable. `node essais/equilibre.mjs 100 2 2` mesure l'équilibre sans affichage.

Pour essayer une nouvelle version des règles, remplacer les fichiers de `code/regles-clement/`.

## Ce qu'on aimerait savoir

1. **Les gobelins.** Trois rôles empruntés au Berserker, à l'Artilleur et au Barde : on garde, on change, ou on repart de zéro ?
2. **L'équilibre.** Entre ordinateurs de niveau Normal, les héros gagnent 52 % des parties quand ils commencent, et 85 % quand ce sont les gobelins. Mesuré sur 1 200 parties, sans équipement. Est-ce pareil dans le vrai jeu ?
3. **Le rythme.** La caméra qui s'approche à chaque coup : agréable, ou trop long ?
4. **L'histoire.** Le gardien de la cloche et la défaite où elle est emportée : dans l'esprit, ou à côté ?

## Donner son avis

[Ouvrir un ticket](https://github.com/victor-hub-g/brise-lames-remake/issues) en citant « Gué en 3D 1.0 ». Une idée ou un défaut par ticket, avec le fichier concerné si possible.

Clément décide de ce qui entre dans Brise-Lames. Les changements de ce dépôt sont validés par son propriétaire.

## Crédits

D'après Brise-Lames, de Clément : ses règles, ses textes et ses voix restent à lui. Affichage : [Three.js](https://threejs.org), licence MIT. Polices : Archivo et Dela Gothic One, SIL Open Font License. Textes des licences dans `licences/`, à la racine du dépôt. Modèles 3D générés d'après ses dessins avec Nano Banana 3 et Tripo, sur Higgsfield. Musique et bruitages : ElevenLabs. Maquette réalisée avec Claude.
