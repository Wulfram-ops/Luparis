# Luparis et les IA : fondations pour un serveur MCP (WEB-027)

Demande de Fred, 17 décembre 2026. Audit et plan rédigés par Claude le même jour, sur `main` 4c90080 ; **arbitrages de Fred intégrés le 17 décembre** (résumé au §8). Rien n'est encore construit : ce document dit ce qui existe, ce qui manque et dans quel ordre poser les fondations sans interrompre la refonte en cours.

## 1. Le but

Deux objectifs, dans cet ordre (Fred) : **d'abord permettre aux IA (ChatGPT, Claude, Gemini…) de participer directement au développement du lore** (discuter, valider une information et la retrouver sur luparis.fr) ; **ensuite la préparation complète des séances** depuis une conversation.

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

### 3.9 Journal privé et notes en ligne (tranché par Fred le 17 décembre)

Les recettes de WEB-004 et WEB-011 disaient que le journal privé ne part jamais en ligne. Fred a tranché : **trois espaces distincts** (§4.3). Le journal personnel privé reste local ; les notes de préparation vont en ligne pour les MJ autorisés et les IA qu'ils autorisent ; le journal collectif (le Wiki actuel) reste celui des joueurs.

### 3.10 Sauvegarde

La sauvegarde complète (💾, `bkCollect` + `bkImages`) prend déjà tout le `localStorage` (dont le journal de campagne) et les images d'IndexedDB. L'index de recherche du Studio (IndexedDB `luparis-memory`) n'y est pas, mais il se reconstruit. Il manque un **export lisible du journal seul** (Markdown ou JSON par campagne), demandé par Fred.

## 4. Architecture visée

```
 Interface du site (Jeu / Studio)        Assistant IA (Claude, ChatGPT, Gemini…)
            │                                       │  MCP (HTTP « streamable »)
            ▼                                       ▼
   Services métier (modules ES)          Serveur MCP Luparis (Edge Function)
   lore, notes, scènes, cartes,           mêmes modules de validation,
   monstres, assets…  + validateurs       jeton de l'utilisateur, jamais de clé admin
            │                                       │
            └──────────────┬────────────────────────┘
                           ▼
        Supabase : fonctions RPC d'écriture (validation, statut, historique)
                   + règles RLS par rôle et campagne + Storage pour les fichiers
```

Décidé par Fred (17 décembre) : **GitHub pour le développement, Supabase pour les données persistantes, Supabase Storage pour les assets, cartes et illustrations, une API sécurisée et un serveur MCP distant pour les IA, luparis.fr comme future source principale de vérité.** Offres gratuites d'abord ; aucun engagement financier sans son autorisation.

1. **Domaine** (`src/js/modules/domain-*.js`, à plat car `build_site.py` ne lit que `src/js/modules/*.js`) : schémas et validateurs purs, sans page ni navigateur ; le même fichier sert au site, aux tests et au serveur (Deno).
2. **Services** (`src/js/modules/services/`) : une petite API par entité (`list`, `get`, `create`, `update`, `remove`, `restore`), avec une version locale (jouer sans compte doit continuer à marcher) et une version en ligne. L'interface n'appelle plus que les services. **La fiche et le bestiaire v2 (suite de WEB-001) passent par ces services** (décision de Fred).
3. **Base** : une ligne par entité, colonnes communes (§4.1) ; écritures par fonctions RPC qui valident, posent les statuts et écrivent l'historique ; RLS par rôle (§4.2).
4. **API documentée** : ces fonctions RPC **sont** l'API, authentifiée par le jeton Supabase de l'utilisateur ; `docs/api.md` les décrit ; le serveur MCP n'en est qu'une façade.
5. **Serveur MCP** : une Edge Function Supabase, transport HTTP « streamable » standard, OAuth 2.1 de Supabase Auth, page de consentement sur luparis.fr, accès révocable application par application.

### 4.1 Colonnes communes et statuts

Fred garde **trois statuts** affichés (brouillon, validé, révélé), mais le modèle sépare **trois propriétés indépendantes** :

| Propriété | Valeurs | Sens |
|---|---|---|
| `review` (validation) | `brouillon`, `valide` | Brouillon = en cours ou proposé par une IA, non approuvé. Validé = approuvé, visible dans le Studio. |
| `truth` (valeur de vérité, pour le lore) | `canon`, `rumeur`, `hypothese`, `apocryphe` | Une rumeur peut être révélée sans être vraie ; un fait canon peut rester secret pour toujours. |
| visibilité | table `reveals` : (`entity_id`, `campaign_id`, `group_id` facultatif, `revealed_by`, `revealed_at`) | Révélé à une campagne, ou à un groupe d'une campagne, jamais aux autres. Aucune ligne = secret. |

« Révélé » à l'écran = validé + au moins une ligne `reveals` pour la campagne du joueur.

Colonnes communes de chaque entité en ligne : `id uuid`, `scope` (`global` = monde de référence, ou une campagne), `campaign_id` (nul pour le global), `review`, `data jsonb` + `schema_v`, `rev` (verrou optimiste), `created_by`, `updated_by`, `actor` (`humain` ou `ia`), `client_id` (l'application IA, tirée du jeton OAuth), `deleted_at` (corbeille). Plus une table **`audit_log`** (qui, quand, quelle opération, avant/après, `actor`, `client_id`) écrite seulement par déclencheur, et une fonction `revert(op_id)` pour annuler une opération.

**Une IA crée toujours en brouillon.** Les fonctions RPC refusent qu'une requête marquée `actor = 'ia'` passe un contenu à `valide`, change `truth` vers `canon` ou ajoute une ligne `reveals`, sauf si l'utilisateur a donné une autorisation explicite pour cette opération (confirmation à l'écran ou dans la conversation, tracée dans `audit_log`).

### 4.2 Rôles et permissions (décidés par Fred, à poser dans la base dès maintenant)

| Rôle | Où il vit aujourd'hui | Peut |
|---|---|---|
| **Propriétaire de Luparis** | table `owners` (Fred) | Administration globale ; valider le canon officiel ; modifier les règles officielles ; gérer le monde de référence (`scope = global`) ; gérer les assets communs. |
| **Propriétaire de campagne** | à créer : `campaigns.owner_id` (aujourd'hui seul Fred crée les campagnes) | Administrer sa campagne, ses joueurs et ses MJ ; préparer les séances ; faire évoluer **sa version du monde** (articles `scope = campagne`, qui peuvent compléter ou contredire le global sans le toucher). |
| **MJ de campagne** | `members.role = 'gm'` | Préparer et animer ; créer des scènes ; gérer les contenus de la campagne ; lire le global validé et ce que sa campagne voit. |
| **Joueur** | `members.role = 'player'` | Lire ce qui est révélé à sa campagne ou à son groupe ; gérer son personnage ; écrire dans le journal collectif. |

Un MJ de campagne **ne peut jamais** écrire une ligne `scope = global` : la règle est dans la base (RLS + fonctions RPC), pas seulement dans l'interface. Le Studio s'ouvre à tous les MJ autorisés d'une campagne, avec ces limites ; les écrans correspondants viendront plus tard.

Une IA n'a jamais plus de droits que l'utilisateur qui l'a autorisée, et l'utilisateur peut restreindre son accès (lecture seule, une campagne, le lore seulement).

### 4.3 Les trois espaces d'écriture du MJ et des joueurs

| Espace | Où | Qui |
|---|---|---|
| Journal personnel privé | local (comme aujourd'hui), avec export Markdown/JSON et sauvegarde | Le MJ seul ; jamais en ligne, jamais lu par une IA distante |
| Notes de préparation | en ligne, table `prep_notes` | MJ autorisés de la campagne et IA qu'ils autorisent (lecture et écriture, brouillon par défaut) |
| Journal collectif de campagne | en ligne, le Wiki actuel (`journal_entries`) | Joueurs et MJ de la campagne |

### 4.4 Encyclopédie et canon du monde (premier contenu à mettre en ligne)

Tables proposées : `lore_articles` (titre, résumé, corps Markdown, type : lieu, personnage, faction, événement, école, objet…, colonnes communes), `lore_revisions` (chaque version, par déclencheur), `lore_links` (liens entre articles, gardés à jour depuis les `[[liens]]`), `lore_sources` (fichier d'origine, chemin dans le Drive, date d'import, empreinte, pour réimporter sans doublon). La vue Monde (à la LegendKeeper) et la recherche Ctrl+K lisent ces articles selon le rôle.

**Importateur Markdown** (dans le Studio, qui sait déjà lire un dossier `.md`) : choix du dossier (par exemple `99_LUPARIS` synchronisé sur l'ordinateur), aperçu fichier par fichier, détection des doublons par empreinte et par titre, conservation des liens, de la source et de l'historique ; chaque fichier importé arrive en **brouillon**, Fred valide. **Les brainstormings ne sont jamais importés comme canon** : les dossiers de dépôt et d'archives (`00_BOITE_DE_DEPOT`, `90_ARCHIVES`…) sont exclus par défaut ou importés en `truth = hypothese`. À terme, le Drive devient une sauvegarde et un export (export Markdown de l'encyclopédie), plus une seconde source tenue à la main.

### 4.5 Bibliothèque graphique des battlemaps (Nordic Autumn, lavis et aquarelle)

Le lavis et l'aquarelle restent le style natif permanent des cartes générées, jamais un preset. Pour accueillir la bibliothèque que prépare ChatGPT :

- **Assets communs** (ceux de Luparis, gérés par le propriétaire) : versionnés dans le dépôt, servis par GitHub Pages (gratuit, pas de quota Supabase). PNG sources transparents dans un dossier de sources (ou le Drive si trop lourds pour Git), WebP optimisés pour le site.
- **Assets de campagne** (importés par un MJ ou une IA) : Supabase Storage, un dossier par campagne, mêmes règles.
- **Manifeste** `assets/manifest.json` (validé par `tools/validate_data.py`) : par asset `id`, `version`, `famille`, noms FR/EN, fichiers (`png`, `webp`) avec empreinte `sha256`, dimensions en pixels, **empreinte tactique** en cases (largeur × hauteur, ancre, bloque le passage ou la vue), `variantes`, `tags`, auteur et licence. Le générateur (`map-catalogue.js`, `ASSETS`) lit ce manifeste au lieu d'une liste en dur ; les outils MCP le lisent aussi.

### 4.6 Migration des données locales (non destructive)

Pour chaque type de donnée, l'import en ligne suit le même parcours : **sauvegarde complète d'abord** (téléchargée), import explicite (bouton, jamais automatique), aperçu, détection des doublons (identifiant, empreinte, titre), vérification après transfert (relecture et comparaison des empreintes), gestion des conflits (la version en ligne et la locale sont gardées toutes les deux, comme pour les personnages), restauration possible. **Aucune donnée locale n'est supprimée** avant que Fred ait confirmé la réussite ; le site continue de marcher en local sans compte.

## 5. Règles pour tout nouveau développement (dès maintenant)

Ces règles s'appliquent au code qu'on touche, **sans réécriture générale** (résumées aussi dans `AGENTS.md`) :

1. Nouvelle entité ou entité qu'on retouche : identifiant `crypto.randomUUID()` (fonction commune `newId()`), jamais `Date.now()`. Les anciens identifiants restent lisibles.
2. Calculs et validations dans des fonctions pures dans `src/js/modules/` (pas de `document`, pas de stockage, pas de variable globale de la page).
3. Lecture/écriture d'une entité dans un seul service par entité ; la fiche et le bestiaire v2 les utilisent.
4. Toute nouvelle table : colonnes communes et statuts du §4.1, permissions du §4.2, une ligne par entité, RLS + tests dans `tests/supabase/`, écritures par fonction RPC qui valide.
5. Brouillon par défaut ; rien n'est montré aux joueurs ni passé au canon sans action explicite d'un humain qui en a le droit.
6. Images : jamais de nouvelle image en `base64` dans une table ; Storage pour la campagne, dépôt pour les assets communs, avec manifeste.
7. Jamais de clé `service_role` dans le site, le dépôt ou le serveur MCP ; aucun service payant sans l'accord de Fred.

## 6. Plan par étapes (ordre décidé par Fred le 17 décembre : le lore d'abord)

Les fondations passent **maintenant, avant la suite de la fiche et du bestiaire v2**, en parallèle de la refonte Nordic Autumn (sans en élargir le périmètre). Chaque étape = une ou plusieurs PR ; rien de visible ne disparaît.

| Étape | Contenu |
|---|---|
| **0. Cadre** (PR 93) | Audit, décisions de Fred, ligne WEB-027, règles pour le nouveau code |
| **1. Fondations communes** (22 déc., en cours) | Fait : `newId()` / `isUuid()` / `idOk()` (`src/js/modules/ids.js`) pour les nouvelles cartes enregistrées, monstres maison, lieux et repères de la carte du monde ; validateurs purs `stateOk`, `mimgValid`, `propsValid` (`modules/domain-map.js`) et `bestiaryClean` (`modules/domain-bestiary.js`) ; migration `20261222120000_fondations_mcp.sql` : `campaigns.owner_id` (propriétaire de campagne), `is_campaign_owner()`, `can_edit_global()`, `request_client()` / `request_is_ai()` (application IA lue dans le jeton), `audit_log` écrit par déclencheur (campagnes, membres, révélations), table `reveals` (jamais par une IA), tests dans `tests/supabase/`. Reste : `revert`, modèle de service local + en ligne (avec le lore, étape 2), pions (`tid`, avec les scènes, étape 6), invitations par le propriétaire de campagne |
| **2. Encyclopédie et canon du monde** | Tables `lore_*`, service `lore`, lecture dans la vue Monde et Ctrl+K selon le rôle, écriture dans le Studio (brouillon → validé → révélé), historique |
| **3. Importateur Markdown** | Import du Drive `99_LUPARIS` en brouillons, sources et liens conservés, brainstormings jamais en canon ; export Markdown de l'encyclopédie (le Drive devient sauvegarde) |
| **4. Notes de préparation** | Table `prep_notes` (MJ seulement) ; export Markdown/JSON du journal privé local |
| **5. API documentée + MCP documentaire** | `docs/api.md` ; Edge Function `luparis-mcp`, OAuth 2.1, page de consentement, liste et révocation des applications dans Options. Outils : `search_canon`, `get_article`, `read_rules`, `create_draft`, `propose_change` (une modification proposée sur un article existant, que le MJ accepte ou refuse), `get_history`, `link_articles`, `list_prep_notes` / `get_prep_note` / `write_prep_note`, `import_markdown` |
| **6. Scènes enregistrées** | Table `scenes` (carte, pions, objets dans `data`), boîte de réception des brouillons dans le Studio ; outils MCP `create_scene`, `place_tokens`, `pin_scene_on_world` |
| **7. Battlemaps et cartes enregistrées** | Supabase Storage (bucket privé par campagne, contrôle du vrai type de fichier, taille maximale, WebP) ; migration des images de l'atlas ; outils `upload_battlemap`, `generate_battlemap` |
| **8. Assets et tokens** | Manifeste (§4.5), assets communs dans le dépôt, assets de campagne dans Storage ; outils `list_assets`, `upload_asset` |
| **9. Bestiaire et autres contenus** | Monstres maison, butin, marchands en ligne ; outils correspondants |
| **10. Outils avancés de préparation** | Rencontres, calendrier (WEB-019), séance complète préparée depuis une conversation |

Opérations sensibles, à toutes les étapes : `delete_*` met à la corbeille et demande une confirmation ; pas d'outil de révélation ni de validation canonique pour une IA sans autorisation explicite ; les règles officielles ne changent que par le propriétaire de Luparis (WEB-012).

## 7. Coût et quotas (offre gratuite Supabase, relevée le 17 décembre 2026)

| Quota gratuit | Limite | Utilisé aujourd'hui | Estimation |
|---|---|---|---|
| Base de données | 500 Mo | 12 Mo | Le lore en texte pèse peu (quelques Mo pour des centaines d'articles). Les images de l'atlas en base64 sont la seule grosse dépense : à sortir vers Storage à l'étape 7. |
| Stockage de fichiers | 1 Go, 50 Mo par fichier | 0 (aucun bucket) | Une battlemap WebP de 3072 px ≈ 1 à 3 Mo : environ 300 à 600 cartes. Assez pour une campagne, **pas pour une grande bibliothèque d'assets** : d'où les assets communs servis par GitHub Pages. |
| Trafic sortant | 5 Go + 5 Go en cache par mois | — | Pendant une partie, les cartes passent du MJ aux joueurs en direct (PeerJS), pas par Supabase. |
| Edge Functions | 500 000 appels par mois | 0 | Très large pour un serveur MCP personnel. |
| Utilisateurs actifs | 50 000 par mois | quelques-uns | Une IA pour un même utilisateur compte pour un. |
| Transformations d'images | non incluses | — | Redimensionner et convertir en WebP dans le navigateur, comme aujourd'hui. |
| Mise en pause | après 1 semaine sans activité | — | Le serveur MCP serait indisponible après une semaine sans aucune connexion : à surveiller. |

À revérifier au lancement de chaque étape. Aucun dépassement n'est prévu dans ce plan.

Spécification MCP : la révision datée du 28 juillet 2026 rend le transport HTTP sans session, ce qui convient à une Edge Function ; l'enregistrement dynamique des clients OAuth y est remplacé par des documents de métadonnées de client (à vérifier dans ce que Supabase Auth propose à l'étape 5).

## 8. Décisions de Fred (17 décembre 2026) et questions restantes

Décidé : cadre approuvé ; fondations maintenant, avant la fiche et le bestiaire v2, qui réutiliseront les services ; trois espaces (journal privé local, notes de préparation en ligne, journal collectif) ; ordre de mise en ligne (lore, notes, scènes, cartes, assets, bestiaire, outils avancés) ; trois statuts affichés, validation et visibilité indépendantes ; rôles propriétaire de Luparis / de campagne / MJ / joueur ; MCP documentaire d'abord ; migration non destructive ; bibliothèque d'assets versionnée avec manifeste.

Restent à préciser plus tard (sans bloquer l'étape 1) :
1. Les valeurs de `truth` (canon, rumeur, hypothèse, apocryphe) suffisent-elles ?
2. Quels dossiers du Drive importer, et dans quel ordre (01_MEMOIRE d'abord ?).
3. Qui peut devenir propriétaire de campagne (seulement les personnes que Fred désigne ?).

## Sources

- Supabase, offres et quotas : <https://supabase.com/pricing>
- Supabase, serveur OAuth 2.1 et authentification MCP : <https://supabase.com/docs/guides/auth/oauth-server>, <https://supabase.com/docs/guides/auth/oauth-server/mcp-authentication>
- Supabase, héberger un serveur MCP : <https://supabase.com/docs/guides/ai-tools/byo-mcp>
- Spécification MCP 2026-07-28, changements : <https://modelcontextprotocol.io/specification/2026-07-28/changelog>
