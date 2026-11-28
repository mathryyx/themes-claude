# Thèmes animés pour Claude Code

Cinq thèmes animés pour l'app de bureau Claude Code. Chacun change les couleurs, le style des messages et le son, et met une scène vivante derrière ta conversation, qui réagit à ce que fait Claude. Le texte reste toujours lisible : la scène s'efface sous la colonne de lecture.

![Les cinq thèmes](assets/apercu.jpg)

| Thème | En deux mots | Commande |
|---|---|---|
| **Lune** | La vraie lune de ce soir, quatre satellites qui s'allument quand Claude travaille | `/lune` |
| **Blocs** | Deux piles de blocs qui se construisent pendant que Claude bosse | `/blocs` |
| **Pluie** | Une vitre de nuit sous la pluie, ambiance lofi | `/pluie` |
| **Lagon** | Un lagon vu d'en haut, des poissons qui fuient ta souris | `/lagon` |
| **Néon** | Une route synthwave qui file vers un soleil rayé | `/neon` |

Chaque thème a une version de nuit et une version de jour, qui suivent le mode de l'app.

## Installer

Dans un terminal, à l'invite de Claude Code (remplace `lune` par le thème que tu veux) :

```
/plugin install lune --marketplace mathryyx/themes-claude
```

Réponds `y` pour ajouter le catalogue, puis choisis la portée « user » pour l'avoir dans toutes tes sessions.

Depuis un shell :

```bash
claude plugin install lune --marketplace mathryyx/themes-claude
```

Dans l'app de bureau : clique sur **+** à côté de la zone de message, puis **Plugins**, **Add marketplace** avec `mathryyx/themes-claude`, puis **Add plugin**.

Les sessions déjà ouvertes le prennent après un `/reload-plugins` ou à la prochaine ouverture.

## Bon à savoir

- **Un thème à la fois.** Si tu en installes plusieurs, c'est le dernier chargé qui s'affiche. Pour changer, range celui qui est actif avec `/<thème> off`, ou désinstalle-le.
- **Où ça marche** : l'app de bureau (onglet Code), et en version fixe sur mobile. Le terminal et les éditeurs n'affichent pas de thème.
- **Le son** se lance avec le bouton haut-parleur dans la barre de la session. Il est coupé par défaut.
- **Moins d'animations** : si tu as activé « réduire les animations », ou sans carte graphique assez rapide, tu vois la même scène en dessin fixe.

## Désinstaller

```bash
claude plugin uninstall lune
```

## Galerie

| | Nuit | Jour |
|---|---|---|
| Lune | ![](assets/lune-dark.jpg) | ![](assets/lune-light.jpg) |
| Blocs | ![](assets/blocs-dark.jpg) | ![](assets/blocs-light.jpg) |
| Pluie | ![](assets/pluie-dark.jpg) | ![](assets/pluie-light.jpg) |
| Lagon | ![](assets/lagon-dark.jpg) | ![](assets/lagon-light.jpg) |
| Néon | ![](assets/neon-dark.jpg) | ![](assets/neon-light.jpg) |

Toutes les scènes sont dessinées en code (shaders et SVG), sans aucune image reprise. Faites avec Claude.

Licence MIT.
