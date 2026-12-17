# Luparis et les IA : fondations pour un serveur MCP (WEB-027)

Demande de Fred, 17 décembre 2026. Audit et plan rédigés par Claude le même jour, sur `main` 4c90080. **Rien n'est encore construit** : ce document dit ce qui existe, ce qui manque et dans quel ordre poser les fondations sans interrompre la feuille de route.

## 1. Le but

À terme, un **serveur MCP distant** propre à Luparis permet à n'importe quel assistant IA compatible (Claude, ChatGPT, d'autres) de préparer une séance avec le MJ : scènes complètes, battlemaps et illustrations importées, cartes générées, monstres, pions placés, butin, notes, scènes épinglées sur la carte du monde. Le MJ retrouve ensuite cette préparation **dans le Studio de Luparis**, sans copier-coller, sans transfert de fichier et sans redéploiement.

Trois principes fixés par Fred :

- **Le site Luparis (sa base en ligne) est la source de vérité** des campagnes. GitHub sert au code, jamais de base de données de campagne.
- **Les IA passent par les mêmes services métier que le site**, avec les droits de l'utilisateur connecté. Pas de SQL libre, pas de clé administrateur, pas de contournement des règles de Supabase.
- **Tout ce qu'une IA crée naît en brouillon** ; le MJ valide avant toute publication ou révélation aux joueurs ; les opérations destructrices demandent une confirmation ; chaque opération d'IA est historisée et annulable.

## 2. Ce qui existe déjà et sert de base

| Atout | Où | Pourquoi c'est utile pour le MCP |
|---|---|---|
| Comptes, campagnes, rôles (propriétaire, MJ, joueur) | Supabase, `supabase/migrations/20261128…` | L'authentification individuelle et les rôles par campagne existent déjà. |
| Règles d'accès dans la base (RLS) sur les 12 tables, testées | `tests/supabase/rls.test.mjs` (CI) | Les permissions sont **déjà imposées côté serveur** : un serveur MCP qui agit avec le jeton de l'utilisateur hérite de ces règles. |
| Identifiants persistants `uuid` pour tout ce qui est en ligne | personnages, campagnes, Wiki, atlas, parties | Bon modèle à généraliser. |
| Verrou optimiste par révision (`rev`) | personnages, Wiki | Évite qu'une IA écrase une modification du MJ (et inversement). |
| Historique et corbeille du Wiki | `journal_history` (déclencheur), `deleted_at` | Modèle d'historique côté serveur à généraliser. |
| Notion de « révélé » | `atlas_towns.revealed`, `atlas_points.revealed` | Premier pas vers brouillon / validé / révélé. |
| États canon / secret / planifié / hypothèse, propositions acceptées ou refusées, historique annulable | Studio du MJ (`64-gm-studio.js`), local | Exactement le flux voulu pour les IA (« rien ne devient canon tout seul »), mais seulement dans le navigateur. |
| Validateurs déjà écrits | `stateOk`, `applyState` (`05-state.js`), `propsValid` (`57l-props.js`), `bestiaryClean` (`25-bestiary.js`), `cleanCharPatch` (`60-session-multiplayer.js`), `bkCheck` (`55-tools.js`) | À déplacer dans des modules partagés pour que le serveur valide avec le même code. |
| Découpe en modules ES (WEB-014) | `src/js/modules/`, garde-fou `tools/js_modules.py` | Un module ES qui n'utilise ni la page ni le navigateur tourne tel quel dans Deno, donc dans une Edge Function Supabase. |
| Clés IA et webhook Discord seulement dans le navigateur du MJ | `AGENTS.md` › Secrets | Le serveur MCP n'en a pas besoin : rien à changer. |
| Exports lisibles par les IA | `llms.txt`, `ai/` | Ressources MCP en lecture seule toutes prêtes (règles publiques, bestiaire SRD). |

## 3. Ce qui manque (constats de l'audit)

### 3.1 La préparation du MJ vit dans son navigateur, pas en ligne (bloquant)

Un serveur distant ne peut lire ou écrire que ce qui est dans la base. Aujourd'hui, presque tout ce qu'une IA devrait préparer est **local au navigateur du MJ** :

| Donnée | Stockage actuel |
|---|---|
| Carte ouverte, pions, initiative, brouillard, objets | `localStorage` `luparis-tac`, `luparis-towns` |
| Cartes enregistrées (« Mes cartes ») | `luparis-maps` |
| Images de battlemap et objets posés sur la scène | IndexedDB `luparis-images` |
| Monstres maison | `luparis-bestiary-v2` |
| Marchands, catalogue, tables de butin | `luparis-shops` |
| Repères et groupes de la carte du monde | `luparis-world` |
| Journal de campagne, transcriptions, notes MJ, faits du Studio | `luparis-campaign-journals`, IndexedDB `luparis-memory` |
| Recettes du générateur de battlemaps | `luparis-mg-recipes` |

Les tables `campaign_state` et `gm_notes` existent dans la base mais **ne sont pas utilisées** par le site (lot F de WEB-004, pas fait). Et elles sont pensées comme un gros bloc JSON par campagne (jusqu'à 5 Mo), ce qui ne convient pas à des opérations structurées : une IA qui ajoute un monstre réécrirait tout le bloc, sans historique fin ni droit par élément.

### 3.2 Les identifiants locaux ne sont pas persistants au sens fort

Les entités locales reçoivent des identifiants courts : `'m' + Date.now().toString(36)` pour les cartes (quatre endroits différents), `'t' + 7 caractères aléatoires` pour les pions, `'u' + Date.now()` pour les monstres maison, `'p' + …` pour les repères. Deux créations dans la même milliseconde (ce que fera une IA qui prépare dix cartes d'un coup) donnent le même identifiant. Seuls le Journal de campagne et le Studio utilisent `crypto.randomUUID()`.

### 3.3 Lecture et écriture éparpillées, logique mêlée à l'interface

- `modules/storage.js` centralise l'accès bas niveau au `localStorage`, mais **25 fichiers** appellent directement `lsGet`/`lsSet`/`localStorage` ou `sb.from(…)`, avec environ **70 clés** `luparis-*`. Il n'existe pas de couche « service » par entité (scène, carte, monstre…) qu'une API pourrait réutiliser.
- Les gros fichiers mélangent calcul, stockage et affichage dans les mêmes fonctions (par exemple `35-character.js` : ~90 accès à la page et 18 au stockage ; `25-bestiary.js`, `40-table.js`, `58-mapgen.js` sont dans le même cas).

### 3.4 Pas de statut brouillon / validé / révélé commun

`revealed` existe pour l'atlas, les quatre états du Studio existent en local, le Wiki n'en a pas, les scènes non plus (seul « Coulisses / Montrer aux joueurs » pendant une partie).

### 3.5 Pas d'historique général des opérations, ni d'auteur « IA »

Le Wiki garde ses versions ; l'annulation de la carte est en mémoire (perdue au rechargement) ; rien ne dit **qui** (humain ou IA, quelle application) a fait une modification.

### 3.6 Les images sont stockées en texte dans les lignes

L'atlas met les images en `data:image/…;base64` dans la table (jusqu'à 4,2 Mo par ligne) ; les battlemaps restent en IndexedDB. Il n'y a pas de stockage de fichiers en ligne (Supabase Storage non utilisé), donc pas d'import d'image possible depuis une IA.

### 3.7 Pas d'API documentée côté écriture structurée

L'accès en ligne passe par des requêtes directes du navigateur sur les tables (PostgREST). Seules deux fonctions serveur existent (`accept_invite`, `live_games_now`). Les contrôles de forme sont des contraintes SQL (tailles, expressions régulières) ; le reste de la validation est dans le navigateur.

### 3.8 Points de vigilance déjà relevés (11 décembre)

Inscription ouverte ; fonctions `SECURITY DEFINER` exposées et `search_path` manquant sur `ping`/`bump_rev` (avertissements Supabase) ; pendant une partie, l'hôte envoie toute sa liste de personnages aux joueurs. À corriger avant d'ouvrir un accès aux IA.

### 3.9 Contradiction à trancher par Fred

La recette de WEB-004 dit : « le journal privé et l'index de l'IA du MJ ne partent pas en ligne », et la recette de WEB-011 : « IA locale seulement, aucun repli vers le cloud ». Or la vision MCP demande que les **notes de préparation** soient en ligne pour qu'une IA distante les écrive. Proposition : garder le journal privé et ses transcriptions en local comme aujourd'hui, et créer à part des **notes de préparation de séance** en ligne, réservées aux MJ de la campagne.

## 4. Architecture visée

```
 Interface du site (Jeu / Studio)        Assistant IA (Claude, ChatGPT…)
            │                                       │  MCP (HTTP « streamable »)
            ▼                                       ▼
   Services métier (modules ES)          Serveur MCP Luparis (Edge Function)
   scenes, maps, monsters, loot,          mêmes modules de validation,
   notes, assets…  + validateurs          jeton de l'utilisateur, jamais de clé admin
            │                                       │
            └──────────────┬────────────────────────┘
                           ▼
        Supabase : fonctions RPC d'écriture (validation, statut, historique)
                   + règles RLS par rôle et campagne + Storage pour les images
```

1. **Domaine** (`src/js/modules/domain/`) : schémas et validateurs purs, sans page ni navigateur ; le même fichier sert au site, aux tests et au serveur (Deno).
2. **Services** (`src/js/modules/services/`) : une petite API par entité (`list`, `get`, `create`, `update`, `remove`, `restore`), avec deux implémentations : locale (`localStorage`/IndexedDB, pour jouer sans compte, qui doit continuer à marcher) et en ligne (Supabase). L'interface n'appelle plus que les services.
3. **Base** : une ligne par entité de préparation, avec des colonnes communes ; écritures par fonctions RPC qui valident, posent le statut et écrivent l'historique ; RLS inchangée dans son principe.
4. **API documentée** : ces fonctions RPC **sont** l'API (authentifiée par le jeton Supabase de l'utilisateur). Un fichier `docs/api.md` les décrit ; le serveur MCP n'est qu'une façade au-dessus.
5. **Serveur MCP** : une Edge Function Supabase, transport HTTP « streamable » standard, authentification OAuth 2.1 fournie par Supabase Auth (serveur OAuth intégré, page de consentement sur luparis.fr, accès révocable par application). Aucun nouveau fournisseur, rien de payant prévu (voir §7).

### Colonnes communes proposées pour chaque entité en ligne

| Colonne | Rôle |
|---|---|
| `id uuid` | identifiant persistant, créé par le client ou la base |
| `campaign_id uuid` | rattachement, base de toutes les permissions |
| `status` | `brouillon` → `valide` → `revele` (révélé = visible des joueurs) |
| `data jsonb` + `schema_v int` | contenu validé par le schéma de l'entité, versionné |
| `rev int` | verrou optimiste (déjà la règle) |
| `created_by`, `updated_by uuid` | l'humain responsable (l'IA agit toujours pour un utilisateur) |
| `actor text`, `client_id text` | `humain` ou `ia` et l'application cliente (connue grâce au jeton OAuth) |
| `deleted_at timestamptz` | corbeille, jamais de suppression directe |

Plus une table **`audit_log`** (qui, quand, quelle opération, avant/après, `actor`, `client_id`) écrite seulement par déclencheur, et une fonction `revert(op_id)` pour annuler une opération.

Règle de visibilité : un joueur ne lit **que** `status = 'revele'` ; seuls les MJ de la campagne lisent les brouillons ; une IA ne peut jamais passer une ligne à `revele` (la fonction RPC refuse si `actor = 'ia'`) : c'est le MJ qui révèle depuis le site.

## 5. Règles pour tout nouveau développement (dès maintenant)

Ces règles s'appliquent au code qu'on touche, **sans réécriture générale** (elles sont aussi résumées dans `AGENTS.md`) :

1. **Nouvelle entité ou entité qu'on retouche : identifiant `crypto.randomUUID()`** (fonction commune `newId()`), jamais `Date.now()`. Les anciens identifiants restent lisibles tels quels.
2. **Calculs et validations dans des fonctions pures** placées dans `src/js/modules/` (pas de `document`, pas de `localStorage`, pas de variable globale de la page) ; l'interface les appelle.
3. **Lecture/écriture d'une entité dans une seule fonction de service** par entité, pas d'accès au stockage dispersé dans les écrans. On regroupe quand on touche un fichier, pas tout d'un coup.
4. **Toute nouvelle table** suit les colonnes communes (§4), une ligne par entité (pas de gros bloc JSON), RLS + tests dans `tests/supabase/`, et ses écritures passent par une fonction RPC qui valide.
5. **Brouillon par défaut** pour tout contenu de préparation ; rien n'est montré aux joueurs sans action explicite du MJ.
6. **Images** : jamais de nouvelle image en `base64` dans une table ; prévoir le stockage de fichiers (§6, étape 3).
7. **Jamais** de clé `service_role` dans le site, le dépôt ou le futur serveur MCP ; les secrets restent là où `AGENTS.md` les met.

## 6. Plan par étapes (chaque étape = une ou plusieurs PR, rien de visible ne disparaît)

| Étape | Contenu | Dépend de | Décision de Fred |
|---|---|---|---|
| **0. Cadre** (cette PR) | Audit, ligne WEB-027 dans la feuille de route, règles pour les nouveaux développements | — | Valider le cadre |
| **1. Fondations locales** | `newId()` commun ; validateurs existants (`stateOk`, `propsValid`, `bestiaryClean`, `cleanCharPatch`) déplacés dans `modules/domain/` ; premiers services (cartes enregistrées, monstres maison) avec leur version locale, comportement inchangé | WEB-014 (suite naturelle) | Ordre par rapport à WEB-001 |
| **2. Préparation en ligne** (remplace le lot F de WEB-004 « en gros bloc ») | Tables `scenes` (carte + pions + objets dans `data`), `saved_maps`, `monsters` (maison), `loot_tables`/`shop_items`, `prep_notes`, `world_pins` ; `audit_log` ; fonctions RPC d'écriture ; statut brouillon/validé/révélé ; tests RLS. Le site sait lire/écrire en ligne quand on est connecté, en local sinon | 1 | Quelles données d'abord ; notes de préparation en ligne (§3.9) |
| **3. Fichiers** | Bucket Supabase Storage privé par campagne ; contrôle du type réel (signature du fichier, pas seulement le nom), taille maximale, ré-encodage en WebP côté navigateur ; migration des images de l'atlas | 2 | Accord sur le quota gratuit |
| **4. Studio « boîte de réception »** | Dans le Studio, liste des brouillons (créés par le MJ ou par une IA) : aperçu, valider, modifier, refuser, annuler une opération ; révéler aux joueurs | 2 | Emplacement dans le Studio |
| **5. API documentée** | `docs/api.md` : chaque fonction RPC, ses paramètres, ses droits, ses erreurs ; tests | 2 | — |
| **6. Serveur MCP, lecture** | Edge Function `luparis-mcp` ; OAuth 2.1 de Supabase Auth, page de consentement sur luparis.fr, liste des applications autorisées et révocation dans Options ; outils de lecture (campagnes, scènes, bestiaire, règles publiques, Wiki révélé ou complet selon le rôle) | 5 | Activer le serveur OAuth du projet Supabase |
| **7. Serveur MCP, écriture** | Outils de création en brouillon (scène, carte générée, monstre, pions, butin, note, repère épinglé), import d'image ; confirmation explicite pour toute suppression ; journal des opérations IA visible du MJ | 6 | Liste des outils |
| **Plus tard** | Calendrier (WEB-019), encyclopédie (WEB-021), générateur de battlemaps piloté (WEB-024 « règles de composition pour l'IA ») | ces chantiers | — |

### Esquisse des outils MCP (à affiner à l'étape 6)

Lecture : `list_campaigns`, `get_campaign`, `list_scenes`, `get_scene`, `search_bestiary`, `get_monster`, `read_rules`, `list_world_pins`, `search_wiki`, `list_assets`.
Écriture (toujours en brouillon) : `create_scene`, `update_scene` (avec `rev`), `place_tokens`, `generate_battlemap` (recette du générateur, rendu par le site), `create_monster`, `create_loot_table`, `create_prep_note`, `pin_scene_on_world`, `upload_asset`.
Sensibles : `delete_*` → corbeille seulement, et confirmation demandée à l'utilisateur ; aucun outil `reveal_*` ni `publish_*` pour une IA ; aucune écriture des règles ni du canon (WEB-012 reste réservé à Fred).

## 7. Coût et infrastructure

- Tout tient dans le projet Supabase existant : Edge Functions, Storage et serveur OAuth 2.1 font partie de l'offre gratuite actuelle (quotas à revérifier au lancement de chaque étape ; les connexions d'IA comptent comme des utilisateurs actifs, une IA pour un même utilisateur compte pour un). **Aucun service payant n'est ajouté sans l'accord de Fred.**
- Point d'attention : un projet Supabase gratuit est mis en pause après une période sans activité ; à surveiller si le serveur MCP doit répondre à tout moment.
- Spécification MCP : la révision datée du 28 juillet 2026 rend le transport HTTP sans session, ce qui convient bien à une Edge Function ; l'enregistrement dynamique des clients OAuth y est remplacé par des documents de métadonnées de client (à vérifier dans ce que Supabase Auth propose au moment de l'étape 6).

## 8. Questions ouvertes pour Fred

1. Valider le cadre (règles du §5 et ligne WEB-027).
2. Ordre : fondations locales (étape 1) dès maintenant en parallèle de WEB-001, ou après la fiche et le bestiaire v2 ?
3. Les notes de préparation en ligne, séparées du journal privé qui reste local (§3.9) : d'accord ?
4. Quelles données passent en ligne d'abord ? Recommandation : scènes et cartes enregistrées, puis monstres maison, puis butin.
5. Le statut « validé » (préparé, pas encore montré) est-il utile, ou deux états suffisent (brouillon / révélé) ?

## Sources

- Supabase, serveur OAuth 2.1 et authentification MCP : <https://supabase.com/docs/guides/auth/oauth-server>, <https://supabase.com/docs/guides/auth/oauth-server/mcp-authentication>
- Supabase, héberger un serveur MCP : <https://supabase.com/docs/guides/ai-tools/byo-mcp>
- Spécification MCP 2026-07-28, changements : <https://modelcontextprotocol.io/specification/2026-07-28/changelog>
