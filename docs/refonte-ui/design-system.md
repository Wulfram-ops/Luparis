# Design System Luparis — Nordic Autumn

Référence : la charte de Fred (Scandinavian Zen Minimalism, Nordic Autumn) et son brief du 17 décembre 2026 (WEB-027). Ce fichier dit comment le site l'applique ; il grandit à chaque lot.

## Jetons (`:root` en tête de `css/luparis.css`)

| Jeton CSS | Charte | Valeur | Usage |
|---|---|---|---|
| `--c-bg` | Background | `#1C1916` | Fond principal |
| `--c-sidebar` | Sidebar | `#161411` | Navigation |
| `--c-surface` | Surface | `#28231E` | Panneaux |
| `--c-surface-2` | SurfaceElevated | `#352D25` | Surfaces secondaires, état sélectionné |
| `--c-border` | Border | `#51473C` | Bordures 1 px |
| `--c-border-accent` | BorderAccent | `#82684C` | Ornements |
| `--c-accent` | Accent | `#B7804D` | Cuivre : action principale, filet de sélection |
| `--c-accent-light` | AccentLight | `#C9A678` | Sélection, embellissements |
| `--c-secondary` | Secondary | `#788B58` | Vert mousse |
| `--c-text` | TextPrimary | `#E7D7BE` | Texte |
| `--c-text-2` | TextSecondary | `#A89C89` | Texte secondaire |
| `--c-success` | Success | `#829465` | Réussite |
| `--c-warning` | Warning | `#C9A678` | Avertissement (même valeur qu'AccentLight, voulu) |
| `--c-danger` | Danger | `#B96350` | Danger, erreurs |

Les 14 valeurs sont celles de la charte, sans retouche. Les anciens noms (`--bg`, `--ink`, `--muted`, `--panel`, `--line`, `--acc`, `--acc2`) pointent sur ces jetons le temps que chaque règle passe aux nouveaux noms.

**Couleurs fonctionnelles** (`--c-hp`, `--c-mana`, `--c-breath`, `--c-cond`) : **proposition**, à valider par Fred. Elles restent séparées de la décoration et ne portent jamais seules une information (toujours un libellé ou une icône à côté).

Les cartes (carte du monde, battlemaps, illustrations) gardent leur propre palette et leurs polices.

## Typographie

- `--font-ui` = Lato (texte, boutons, formulaires, valeurs).
- `--font-title` = Cinzel Medium (500), seulement pour les grands titres et l'identité.
- IM Fell English reste pour les étiquettes de la carte du monde (illustration) et, jusqu'au lot Bestiaire, le bloc de statistiques.

## Géométrie

- Angles droits (`--radius: 0`) pour tous les composants fonctionnels ; seuls les ronds (pastilles, pions) restent ronds.
- Bordures 1 px ; espacements `--s1` à `--s6` = 4, 8, 12, 16, 24, 32 px ; contrôles `--ctl` = 34 px.
- Ni halo, ni dégradé décoratif, ni ombre portée : un panneau flottant se détache par sa bordure et sa surface.

## États

- **Sélectionné / actif** : surface plus claire (`--c-surface-2`) et filet cuivre (en bas dans une barre horizontale, à gauche dans une navigation verticale). Jamais un bouton rempli de cuivre.
- **Action principale** (`.go`) : fond cuivre, texte `--c-bg` (contraste suffisant).
- **Focus clavier** : contour visible `--c-accent-light`.
- Survolé, désactivé, erreur : à compléter au Lot 1b avec les composants.
