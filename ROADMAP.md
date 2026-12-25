# Feuille de route — Luparis

Mise à jour : 22 décembre 2026. Ce fichier dit, pour chaque chantier WEB-xxx, **où il en est, ce qui reste et dans quel ordre**. Il reste court : le détail de ce qui est fait vit dans l'historique (voir plus bas), les PR et `AGENTS.md`.

**Pour les IA qui reprennent le projet : lire `AGENTS.md` avant tout changement.** Il liste les règles de Fred, la construction, les tests et les fonctionnalités qui ne doivent pas disparaître.

Principe d'interface : **sobre et minimaliste, sans défilement pour trouver l'utile**. Quatre onglets : **Monde** (carte du monde ou **Scène**, la carte de bataille et ses panneaux de table), **Personnage** (**En jeu**, grille de modules avec presets, ou **Fiche complète**), **Compendium** (Règles, Bestiaire), **Wiki**, plus Options. Il n'y a plus d'onglet Jeu (Fred, 5 décembre).

---

## Règles de travail

- Les numéros WEB-xxx viennent de la feuille de route de Fred (`13_SITE_ROADMAP.md`, dans son Drive privé `99_LUPARIS/01_MEMOIRE`). Ce fichier en est le miroir public : une IA sans accès au Drive y trouve tout ce qu'il faut. En cas d'écart, le Drive fait foi pour les choix de Fred, ce fichier pour la technique.
- **Statut** (ce que Fred a décidé) : VALIDÉ, DEMANDÉ, PROPOSITION, À ARBITRER, IDÉE. On ne code que du VALIDÉ ou du DEMANDÉ ; pour le reste, on demande d'abord à Fred.
- **État technique** (ce qui existe) : À FAIRE, EN COURS, PARTIEL, FAIT. Vérifier dans le code avant de croire ce tableau.
- Chaque commit cite son numéro (`WEB-006 : …`) et met à jour la ligne de son chantier ici, **en une ou deux phrases** : le détail va dans la PR, pas dans ce fichier.
- Un chantier est fini quand sa **recette** (plus bas) est vérifiée par un test (`tests/smoke.py`, `tests/supabase/`) ou, à défaut, décrite dans le compte rendu.

## Priorités (dans l'ordre ; proposées par Claude le 11 décembre, à confirmer par Fred)

1. **WEB-001 : passer la fiche, le bestiaire et Foundry sur la base de règles du 10 décembre.** Le livre de règles FR/EN est réécrit (PR 72) et la fiche suit la v2 (lot 1 : calculs, migration) ; le bestiaire suit la conversion proposée (chapitre 10) ; les talents et Foundry suivent encore l'ancien système. Ce qui est marqué « proposition » ou « à finir » dans les règles attend Fred.
2. **WEB-014 : découpe du code en modules** (en cours, voir `docs/plan-modules-es.md`), sans changer le comportement du site.
3. **Retours du playtest** : confirmer en séance réelle WEB-002, WEB-005 et WEB-007 (ordinateur et téléphone, avec et sans compte, vrai PeerJS) ; les régressions bloquantes passent avant tout le reste.
4. **WEB-004 lots F et G** : état de partie par campagne en ligne, puis reprise des données de Fred (essai sur une fiche fictive d'abord).
5. **WEB-024** : blueprint v2, assets v2 et règles de composition pour l'IA. **WEB-008** : brouillard révélé par la vision des héros (attend la réponse de Fred).

**WEB-027 (fondations pour un serveur MCP), décidé par Fred le 17 décembre** : les fondations (étape 1 de `docs/architecture-mcp.md`) passent maintenant, avant la suite de la fiche et du bestiaire v2, qui réutiliseront les services communs ; puis le lore en ligne d'abord. La refonte Nordic Autumn continue en parallèle, sans élargir son périmètre. Tout nouveau code suit le §5 de ce document.

Les chantiers marqués PROPOSITION, À ARBITRER ou IDÉE ne bougent pas sans Fred.

## Tableau des chantiers

| ID | Sujet | Statut | État | Reste à faire |
|---|---|---|---|---|
| WEB-001 | Règles : équilibrage et cohérence | VALIDÉ | EN COURS | Nouvelle base du 10 déc. (d20 et spectre de réussite, PV par Robustesse, armure par dé, tour en PA, 30 niveaux en 5 paliers, 8 écoles) écrite dans le livre FR/EN. Fiche, lot 1 : PV, Esquive, armure par dé, Maîtrise, voies, niveaux 1-30, migration des anciennes fiches (copie dans `luparis-chars-v1`). Bestiaire : conversion v2 proposée (niveau 1,5 × FP, Esquive et toucher par palier, armure par dé, rôle, PV en points de vie, pions migrés ; `tools/monster_v2.py` = `conv`). Reste : fiche lot 2 (infusions sans dés, talents, niveau de campagne au lieu de l'XP), Foundry, puis l'équilibrage monstres et défenses laissé « à finir » par Fred. `tools/sim_combat.py` et `docs/equilibrage-combat.md` simulent l'ancien système : à archiver quand la fiche sera passée |
| WEB-002 | Recette joueurs, régressions, retour en haut | DEMANDÉ | FAIT | Confirmer en séance |
| WEB-003 | Comptes, profils, campagnes, personnages | VALIDÉ | FAIT (lots A, B, C, D, E, H, I) | Le propriétaire ne crée pas encore un personnage pour un joueur depuis l'écran des campagnes (la base le permet). Contrat et lots : [`docs/comptes-en-ligne.md`](docs/comptes-en-ligne.md) |
| WEB-004 | État de campagne en ligne, reprise des données locales | VALIDÉ | EN COURS | Aperçu et sauvegarde avant reprise faits ; lots F (état de partie par campagne) et G (reprise des données de Fred) |
| WEB-005 | Multijoueur fiable et confidentialité | VALIDÉ | PARTIEL | Fait : rôles, reconnexion, partie annoncée à sa campagne en ligne (les membres connectés la rejoignent sans code ni lien, 12 déc.), envoi par différences, verrou d'un pion tenu, curseurs, images de battlemap en morceaux, personnage lié à son joueur, données reçues contrôlées avant usage, lien d'invitation confirmé par la personne, fiches locales protégées pendant une partie, formulaire utilisable sur tout téléphone. Reste : sélections des autres, révisions par objet, identité liée au compte, grandes cartes. Relevé du 11 déc. (à décider par Fred) : l'hôte envoie à chaque joueur toute la liste de personnages du MJ (à filtrer), pas de validation d'arrivée ni d'expulsion définitive |
| WEB-006 | Plus d'onglet Jeu : Scène dans Monde, « En jeu » dans Personnage | VALIDÉ | FAIT | Vues renommées Monde / Scènes (12 déc.). Reste : plusieurs scènes préparées d'avance (liste de scènes) ; Monde à la LegendKeeper (index, lieux reliés au Wiki, zones) |
| WEB-007 | Second écran par un deuxième onglet | VALIDÉ | FAIT | Second écran du MJ non géré (il peut rejoindre en spectateur) |
| WEB-008 | Carte tactique : brouillard, annotations, génération | DEMANDÉ | PARTIEL | Fait : brouillard manuel, Manhattan, pions entourés dans un gabarit, crayon partagé, images glissées-déposées sur la scène comme dans Owlbear (fond de carte ou objet déplaçable, redimensionnable, orientable ; 12 déc.). Reste : verrouiller un objet, ordre des objets, objets pour les joueurs, vision des héros, gabarits de zone encore en distance euclidienne, intérieurs et portes de Taverne/Village, roche des souterrains, effets animés, redessin partiel du rectangle (liste détaillée dans l'historique, §2) |
| WEB-009 | Outils de jeu : XP, rencontres, trajets, monstres | PROPOSITION | PARTIEL | Fait : plusieurs groupes sur la carte du monde. L'historique des achats d'XP est parti avec les règles v2 (plus d'XP à dépenser). Reste : rencontres prêtes avec difficulté, trajets |
| WEB-010 | Guilde : règles et suivi des commissions | VALIDÉ (règles) ; automatisation À ARBITRER | PARTIEL | Chapitre des règles fait ; automatisation des contrats, rangs et frais à arbitrer |
| WEB-011 | Journal de campagne et IA du MJ (Studio) | VALIDÉ | PARTIEL | Fait : connecteur IA locale, journal, mémoire, propositions. Reste : audio local avec consentement, traitements reprenables, wiki PNJ/factions/quêtes/chronologie, mesures sur le vrai LM Studio |
| WEB-012 | Règles modifiables par le propriétaire | DEMANDÉ ; publication à cadrer | EN COURS | Brouillon local des dés de magie seulement, écarté par Fred comme direction. Conception proposée : [`docs/regles-modifiables.md`](docs/regles-modifiables.md), à valider avec Fred |
| WEB-013 | Exports IA, Drive, lore publiable | DEMANDÉ ; extensions À ARBITRER | PARTIEL | `llms.txt` et `ai/` faits ; exports vers Drive et partie publique du lore à concevoir avec Fred |
| WEB-014 | Accessibilité, performance, dette technique | maintenance | EN COURS | Découpe en modules ES : lots 1 à 4 faits sauf les fiches (stockage, page, hasard, données de la carte, langue, état de la carte, de l'interface et de la table), lot 5 (enveloppes) fait, suite dans `docs/plan-modules-es.md` ; restauration de sauvegarde complète ou nulle, alerte quand la carte ne s'enregistre plus ; voir « Dette technique » plus bas |
| WEB-015 | Discord et intégrations | maintenance | PARTIEL | Miroir du chat public en place |
| WEB-016 | Espaces Jeu / Studio, administration sans code | VALIDÉ (principe) | PARTIEL | Fait : bascule Jeu/Studio sur les mêmes écrans, titres des règles modifiables sur place, aperçu de la population et de l'image d'une ville, clés IA dans le Studio, thèmes. Reste : éditer d'autres blocs, publication explicite depuis une source commune, transfert des outils d'édition de Monde dans Studio. Studio réservé à Fred, jamais au rôle MJ |
| WEB-017 | Nomenclature magique | VALIDÉ | FAIT | Fred est revenu à « Creuset » le 10 déc. et prévoit 8 écoles (dont Prisme) : à reporter dans le site avec WEB-001 ; termes anglais à valider |
| WEB-018 | Cartes monde → lieu → battlemap, espace MJ « jour J » | PROPOSITION / À ARBITRER | PARTIEL | Fait : import de battlemap, « Placer le groupe », Mes cartes, atlas au clic (ville, repères, révélations), aller-retour atlas ↔ scène, gestes de la carte du monde. À arbitrer : les entrées du joueur, l'organisation du Studio, battlemaps préparées avec pions placés, décalage de grille à l'import |
| WEB-019 | Calendrier et horloge de campagne | VALIDÉ (principe, brainstorm du 4 déc.) | À FAIRE | À préciser avec Fred (graphies, 325 jours, date de référence, saisons, lunes) avant tout code |
| WEB-020 | Inventaires, monnaie, marchands, butin | VALIDÉ | FAIT (9 déc.) | Sans encombrement (vote des joueurs) |
| WEB-021 | Encyclopédie et graphe des connexions | VALIDÉ (principe) | PARTIEL | Le Wiki (WEB-022) en couvre la base ; graphe, statuts et secrets MJ à préciser |
| WEB-022 | Wiki des joueurs | VALIDÉ | FAIT | Fusionné dans la vue Monde (12 déc., à la LegendKeeper) : une ville ou un repère et une page du même nom s'ouvrent l'un l'autre. Reste : zones, secrets MJ, fiches de lieux encore locales au MJ |
| WEB-023 | Assistant IA pour les joueurs | VALIDÉ (principe) | À FAIRE | Nom, fournisseurs gratuits, confidentialité à décider avec Fred |
| WEB-024 | Générateur de battlemaps (lavis natif) | VALIDÉ | EN COURS | Phases 1 et 2 A-C faites ; reste blueprint v2, assets v2 (bibliothèque Nordic Autumn versionnée avec manifeste, empreintes tactiques et variantes : `docs/architecture-mcp.md` §4.5), règles de composition pour l'IA. Spec : `docs/battlemaps-vision.md`, `docs/battlemaps-phase1.md`, `docs/battlemaps-phase2.md` |
| WEB-025 | Implants et mutations | IDÉE de Fred (9 déc.) | À FAIRE | Rien à concevoir avant qu'il le demande |
| WEB-026 | HUD joueur de la scène active | DEMANDÉ par Fred (12 déc., brief d'Ulf et maquette) | EN COURS | v1 : modules flottants sur la carte (ressources + Matrice, cartes d'actions, Sacs, coin Monde, Rechercher, Options), déplaçables par une poignée, disposition par navigateur. Reste : raccourcis clavier des cartes (1–4 sont déjà les onglets), aperçu de l'atlas limité à ce que le joueur a vu (quand la carte du monde le saura), retours de Fred et de sa table |
| WEB-027 | Fondations pour un serveur MCP Luparis (les IA participent au lore, puis préparent les séances, avec les mêmes services que le site) | VALIDÉ par Fred (17 déc. : cadre, ordre, statuts, rôles) | EN COURS | Fondations du wiki codées et mises en ligne (25 déc., accord de Fred ; serveur MCP non déployé), vue graphe prête sur la branche `claude/web-027-graphe` (à valider) : encyclopédie à trois dimensions, révélations par campagne et groupe, historique, import et export Markdown, notes de préparation et serveur MCP (sans écran ni page d'autorisation) : [`docs/wiki-fondations.md`](docs/wiki-fondations.md). Audit, décisions et plan : [`docs/architecture-mcp.md`](docs/architecture-mcp.md). Ordre : 1 fondations (identifiants, validateurs partagés, services, rôles propriétaire de Luparis / de campagne / MJ / joueur, historique, révélations) ; 2 encyclopédie et canon ; 3 importateur Markdown du Drive ; 4 notes de préparation ; 5 API + MCP documentaire ; 6 scènes ; 7 battlemaps (Storage) ; 8 assets et tokens (manifeste) ; 9 bestiaire et autres ; 10 outils avancés |
| WEB-029 | Géométrie tactique des cartes et Universal VTT (murs, portes, lumières ; import et export `.uvtt`, `.dd2vtt`, `.df2vtt` ; éditeur ; assets avec métadonnées) | VALIDÉ par Fred (22 déc. : ouvrir le chantier par le socle, puis B à D) | EN COURS | Lots A (socle : géométrie déduite des cases, calcul de la vue, champ `geo` jamais envoyé aux joueurs), B (import et export UVTT, image d'origine gardée intacte) et D (générateur : obstacle et lumière de chaque asset, ambiance jour/crépuscule/nuit/obscurité, ponts de rive à rive, contrôle des 9 scènes) codés. À essayer : de vrais fichiers Dungeondraft et DungeonFog. Reste : C éditeur, après la refonte des outils de la Scène (WEB-028). Étude, modèle de données et lots A à G : [`docs/etude-grimoire-uvtt.md`](docs/etude-grimoire-uvtt.md). Format natif à part, UVTT seulement pour l'échange ; une collision n'interdit pas un déplacement ; aucun code de Grimoire (GPL v3). Ensuite, à valider : vision en jeu (WEB-008), bibliothèque (WEB-024, WEB-027 étape 8). Ne passe devant aucun chantier en cours |

## Recettes (critères de fin)

- **WEB-001** : aucun changement d'équilibre sans décision écrite de Fred ; FR, EN, fiche, bestiaire et Foundry disent la même chose. Interdits : la Parade, les classes.
- **WEB-002** : aucune disposition perdue, aucune régression de navigation.
- **WEB-003** : seul le propriétaire crée les campagnes et donne les rôles ; un personnage dans une seule campagne ; notes MJ refusées par la base aux non-MJ ; le site marche toujours sans compte.
- **WEB-004** : restauration et conflits testés ; aperçu et sauvegarde avant la reprise, sans doublon ; aucune donnée locale supprimée avant confirmation de Fred ; le journal personnel privé et l'index de l'IA du MJ ne partent pas en ligne (les notes de préparation, elles, vont en ligne : WEB-027, Fred 17 déc.).
- **WEB-005** : l'hôte fait foi ; le spectateur ne fait que regarder ; rien de caché, aucun chiffre secret ni chuchotement ne fuit.
- **WEB-006 / WEB-007** : pas de retour à l'onglet Jeu, à la grille à cinq colonnes ni à une fenêtre autonome de carte ; aucune disposition perdue.
- **WEB-008** : aucune case secrète envoyée aux joueurs ; aperçu et annulation pour toute génération ; vue de dessus seulement (pas d'isométrique).
- **WEB-009** : aucun chiffre D&D présenté comme une règle de Luparis.
- **WEB-010** : aucun prélèvement récurrent inventé (les frais de 10 PO sont uniques, par groupe).
- **WEB-011** : propositions sourcées, aucune citation inventée, rien de modifié sans validation du MJ, IA locale seulement, aucun repli vers le cloud.
- **WEB-012** : écriture refusée par la base à tout autre que le propriétaire, lecture publique, aperçu, historique et retour arrière, `ai/` régénéré depuis la version publiée.
- **WEB-013** : rien du Drive privé ni de secret MJ dans le dépôt, sur le site ou dans `ai/`.
- **WEB-014** : les régressions bloquantes passent avant le ménage ; pas de framework imposé.
- **WEB-015** : les chuchotements ne partent jamais ; l'adresse du webhook reste dans le navigateur ; le jeu marche sans Discord.
- **WEB-016** : droits imposés par la base ; réutiliser les écrans existants ; Jeu garde le contenu publié.
- **WEB-018** : les repères et outils du MJ ne sont jamais envoyés aux joueurs.
- **WEB-022** : chaque membre de la campagne modifie toutes les pages, avec historique et corbeille ; distinct du journal privé du MJ.
- **WEB-027** : une IA n'agit qu'avec les droits de l'utilisateur connecté (jamais de clé administrateur ni de SQL libre) ; tout ce qu'elle crée naît en brouillon ; validation et révélation seulement par un humain qui en a le droit ; un MJ de campagne ne touche jamais au canon global ; validation canonique et visibilité restent indépendantes ; migration sans perte ; chaque opération est historisée et annulable ; suppression = corbeille avec confirmation ; aucun service payant ; le site marche toujours sans compte.
- **WEB-024** : aucun service payant ni changement du canon sans accord de Fred ; lavis natif sans sélecteur de style ; scènes de référence vérifiées à chaque étape ; aperçu et annulation.

## Dette technique (WEB-014)

- **À vérifier** : classes CSS `c4` et `rh` (dans `.sgrid` et `.mx`), peut-être mortes.
- **À faire** : formater avec Prettier, domaine par domaine et en commit séparé, les fichiers encore non formatés (`57-layout.js` d'origine, `58-mapgen.js`, `10-render.js`).
- **À faire** : tests unitaires des règles une fois extraites en fonctions pures ; tests pytest des conversions SRD ; étiqueter les versions jouées en séance.
- **À surveiller** : `57-layout.js` réécrit `renderHand` et `renderTok` ; garder les modules `data-gk`. Tout dessin passe par `scr`, `tileQuad`, `tilePoint`, `pick` (jamais `TW / 2` en dur).
- **À surveiller** : aquarelle des grandes cartes lente (≈ 2 s en 64×64).

## Historique et documents de référence

- **Feuille de route complète au 11 décembre 2026**, avec tout l'historique (fiches longues, relevés d'équilibrage, multijoueur par différences, relectures de code, « Fait récemment ») : [`archives/roadmap/ROADMAP-2026-12-11.md`](archives/roadmap/ROADMAP-2026-12-11.md). Elle ne bouge plus.
- Les renvois « ROADMAP §x » dans le code et les anciens docs désignent les sections de cette archive :

| Ancienne section | Sujet | Où lire aujourd'hui |
|---|---|---|
| §0.1, §0.2, §0.3 | Équilibrage, Maîtrise, Luparis à travers les âges (ancien système) | Archive ; règles actuelles dans `rules/fr.html` |
| §0.4 | Guilde des Aventuriers | Archive ; chapitre 11 des règles |
| §1.1, §1.2 | Rôles, multijoueur, brouillard, verrou, curseurs | Archive ; `AGENTS.md` |
| §1.3, §1.3 bis | Journal de campagne, IA et Studio du MJ | Archive ; `docs/journal-campagne.md`, `AGENTS.md` |
| §1.4 | Comptes, campagnes et rôles (Supabase, lots A à I) | [`docs/comptes-en-ligne.md`](docs/comptes-en-ligne.md) |
| §1.4 bis | Règles modifiables (WEB-012) | [`docs/regles-modifiables.md`](docs/regles-modifiables.md) |
| §1.5, §2 | Drive, améliorations de la carte de bataille | Archive |
| §3 | Dette technique et relectures | Archive ; résumé ci-dessus |
| §4 | Fait récemment (jusqu'au 30 novembre) | Archive |

- Autres documents : `docs/architecture-mcp.md`, `docs/etude-grimoire-uvtt.md`, `docs/atlas-au-clic.md`, `docs/regles-site-foundry.md`, `docs/plan-modules-es.md`, `docs/battlemaps-*.md`, `archives/README.md`.
