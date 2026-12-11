# Feuille de route — Luparis

Mise à jour : 5 décembre 2026. Ce fichier suit ce qui est fait, ce qui vient ensuite et la dette technique repérée à la relecture.

Principe d'interface retenu : **sobre et minimaliste, sans défilement pour trouver l'utile**. Un bandeau latéral gauche porte la navigation et les réglages. Il n'y a plus d'onglet Jeu (Fred, 5 décembre) : l'onglet **Monde** montre la carte du monde ou la **Scène** (la carte de bataille avec les panneaux de table), l'onglet **Personnage** montre le personnage **En jeu** (une grille de modules que chacun dispose à sa guise, avec des presets) ou sa **Fiche complète**, qui sert à monter de niveau.

**Pour les IA qui reprennent le projet : lire `AGENTS.md` avant tout changement.** Il liste les fondamentaux qui ne doivent pas disparaître.

---

## Chantiers numérotés WEB-xxx — à lire en premier

Les numéros WEB-xxx viennent de la feuille de route fonctionnelle de Fred (`14_WEBSITE_ROADMAP.md`, dans son Drive privé `99_LUPARIS/01_MEMOIRE`). Ce tableau en est le miroir public : **une IA qui n'a pas accès au Drive trouve ici tout ce qu'il faut pour travailler**. En cas d'écart, la version du Drive fait foi pour les choix de Fred ; ce fichier fait foi pour la technique.

**Règles de travail :**
- Prendre les chantiers **dans l'ordre des phases** (0 avant 1, etc.). Dans une même phase, on peut avancer en parallèle si les fichiers touchés sont différents.
- **Statut fonctionnel** (ce que Fred a décidé) : VALIDÉ, DEMANDÉ, PROPOSITION, À ARBITRER. On ne code que du VALIDÉ ou du DEMANDÉ ; pour une PROPOSITION ou un point À ARBITRER, on demande d'abord à Fred.
- **État technique** (ce qui existe) : À FAIRE, EN COURS, PARTIEL, DÉPLOYÉ. Vérifier dans le code avant de croire ce tableau.
- **Chaque commit cite son numéro** au début du message (`WEB-006 : …`), et met à jour la ligne du chantier ici.
- Un chantier est fini quand ses **critères de recette** sont vérifiés par un test (`tests/smoke.py`, `tests/supabase/`) ou, à défaut, décrits dans le compte rendu.

| Phase | ID | Sujet | Statut | État technique | Détails |
|---|---|---|---|---|---|
| 0 | WEB-001 | Équilibrage et cohérence des règles | VALIDÉ | PARTIEL : WEB-R-001 reporté le 30/11 (dégâts = dés + case de la Matrice partout, Bouclier d'Égide −1) ; **simulations des deux sens refaites (1er déc., `tools/sim_combat.py`) ; constats à arbitrer par Fred** ; **10 déc. : nouvelle base (d20 et spectre de réussite, PV par Robustesse, armure par dé, tour en PA, 30 niveaux en 5 paliers, 8 écoles) ; livre de règles FR/EN réécrit depuis zéro, chaque point non décidé marqué « proposition » ou « à finir » ; la fiche, le bestiaire et Foundry suivent encore l'ancien système** | §0.1, §0.2 |
| 0 | WEB-002 | Recette joueurs, régressions, retour en haut | DEMANDÉ | DÉPLOYÉ (ff6c8c2) ; à confirmer en séance | §4 |
| 0 | WEB-017 | Creuset → Alchimie, écoles alignées sur le canon | VALIDÉ | DÉPLOYÉ (c676794) | §4 |
| 1 | WEB-003 | Comptes, profils, campagnes, personnages | VALIDÉ | lots A, B, C, D, E, H, I faits (E le 6 déc. : campagnes du propriétaire, invitations par lien, rôles, campagne d'un personnage ; I le 7 déc. : chapitre « 12. Comptes et campagnes » des règles, FR et EN) | §1.4 |
| 1 | WEB-004 | État de campagne en ligne et reprise des données locales | VALIDÉ | EN COURS : aperçu local et sauvegarde avant reprise ; aucune importation en ligne activée (lots F, G) | §1.4 |
| 1 | WEB-005 | Multijoueur fiable et confidentialité | VALIDÉ | PARTIEL : verrou léger d'un pion tenu, avec le nom de qui le tient ; curseurs des autres sur la scène (9 déc.) ; image d'une battlemap importée reçue par les joueurs en ligne (morceaux sous la limite PeerJS, 9 déc.) ; chaque personnage lié à son joueur, vérifié par l'hôte, rendu après un rafraîchissement, « Libérer » pour le MJ (9 déc.) | §1.1, §1.2 |
| 1 | WEB-016 | Espaces Play / Studio, administration sans code | VALIDÉ (principe) ; À SPÉCIFIER | PARTIEL : clés IA déplacées vers Studio MJ (4 déc.) ; adresse sans onglet ouvre la carte du monde (4 déc.) ; quatre onglets : Monde, Personnage, Compendium (Règles + Bestiaire, plus tard les lieux), Options (langue, distances, thème clair/sombre, multijoueur) (5 déc.) ; sombre par défaut dès l’ouverture, avec Clair et Comme l’appareil, sans modifier les choix existants (demandé le 6 déc., proposé en PR) | ci-dessous |
| 2 | WEB-006 | Plus d'onglet Jeu : la battlemap est la vue « Scène » de Monde, la grille modulable du personnage est la vue « En jeu » de Personnage | VALIDÉ (Fred, 5 déc. au soir, remplace le 4 déc.) | DÉPLOYÉ (5 déc.) : onglet Jeu retiré, Scène (carte + panneaux de table), « En jeu » (grille, presets Table/Combat/Exploration), scène active du MJ ; module Monstres, modules joueur Favoris/États/Dés ; panneau « Le groupe » du MJ (cases, seuils, Esquive, Souffle, Mana, états, 6 déc.) ; libellés Fiche perso/Édition et boutons compte/sauvegarde dans Options, recherche conservée dans la barre ; glisser et redimensionner avec des repères carrés ; 9 déc. : une seule grille de carrés pour tous les modules (chaque module commence sur un carré et en occupe un nombre entier, les anciennes dispositions sont recalées une fois), frise d'initiative horizontale au-dessus de la carte et réservée au MJ, panneaux de la Scène et de la Carte du monde rangés sous la carte, runes nordiques sur les quatre onglets ; panneaux de la Scène et de la Carte du monde sur la même grille de carrés (déplacer, redimensionner) ; 10 déc. : frise d'initiative juste sous la carte, carte un peu moins haute pour que la frise reste visible sur un écran 1920×1080 | ci-dessous |
| 2 | WEB-007 | Second écran sans fenêtre autonome | DEMANDÉ ; VALIDÉ (Fred, 5 déc.) | DÉPLOYÉ : deuxième onglet du même joueur (même personnage) ; « Aller à la scène » quand le MJ montre une scène ; la scène est au MJ, la carte du monde libre pour les joueurs (5 déc.) | §2 |
| 2 | WEB-018 | Cartes monde → lieu → battlemap sur un onglet, espace MJ « jour J », import de battlemap | PROPOSITION / À ARBITRER | PARTIEL : import et « Placer le groupe » DÉPLOYÉS ; mettre à jour une carte enregistrée, « Mes cartes » dans l'onglet Jeu, export et import d'une carte en fichier, cartes posées sur d'autres cartes (5 déc.) ; import d'une image JPEG ou PNG depuis Mes cartes et Cartes enregistrées, par bouton, fichier ou glisser-déposer (9 déc.) | §2 |
| 2 | WEB-022 | Wiki des joueurs (onglet Wiki, ex-Journal) | VALIDÉ (brainstorm du 5 déc. ; droits « tout le groupe », façon wiki, Fred 6 déc. ; onglet Wiki façon Obsidian/LegendKeeper, Fred 10 déc.) | FAIT (6 déc.) : pages par campagne en ligne, modifiables par tous les membres, historique (50 versions), corbeille, verrou de révision ; dépend du lot E (WEB-003). 10 déc. : onglet Wiki après Compendium, arborescence « Dossier/Page », liens [[Page]], rétroliens, Markdown avec aperçu | `AGENTS.md` |
| 3 | WEB-008 | Carte tactique : brouillard, annotations, génération | DEMANDÉ | PARTIEL : brouillard de guerre manuel du MJ (5 déc.) ; distance de Manhattan pour la mesure et les règles (6 déc.) ; pions pris dans un gabarit de zone entourés, posé ou en visée (9 déc.) ; crayon d'annotations partagé (9 déc.) | §1.1, §2 « Carte de bataille » |
| 2 | WEB-024 | Générateur de battlemaps, pilier du Studio : lavis et aquarelle natif, blueprint, assets, édition | VALIDÉ (spec de Fred, 6 déc.) ; choix techniques de la phase 1 proposés | EN COURS : spec et audit (6 déc.) ; rendu organique : lavis aux contours libres (plus de carrés), berges et chemins sinueux, sous-bois sous les arbres, hachures à l'ombre des murs, grille par-dessus tout, banc d'essai `tools/battlemap_refs.py` (6 déc.) ; pack d'assets v1 : catalogue `12-assets.js` (famille, biomes, couvert, vision, lumière), 12 nouveaux assets dessinés en code avec variantes (pilier, pilier brisé, gravats, rochers, souche, tronc, buisson, pont, torche, lanterne, barricade, escalier), tente, feu de camp, caisse et tonneau redessinés ; l'IA ne reçoit que les assets du biome (6 déc.) ; composition : ruines extérieures (enceinte de pierre brisée), directions par proposition (« au centre », « longe le sud-est »), piliers par paires symétriques, rivière le long d'un côté, pont là où le chemin croise l'eau, palissade de pieux pour les camps (6 déc.) ; édition simple : Rétablir (Ctrl+Y), palette d'objets rangée par famille, « Autre aspect » d'un asset au clic droit (6 déc.). Phase 1 fusionnée (PR 27 à 31). Phase 2 lancée par Fred le 6 déc. (`docs/battlemaps-phase2.md`) : A, rendu plus riche (taches d'ocre et de vert, papier réservé, pointillés d'encre, pierres sèches, conifères ombrés, arbres et piliers plus grands, halo du feu, « route forestière ») ; B, volet « Avancé » facultatif (biome, type de lieu, végétation, eau et son côté, relief, accès, couverts, obligatoire, à exclure ; aucun sélecteur de style) et « Générer sa carte de bataille » depuis un lieu épinglé (description reprise, carte enregistrée sous son nom et rattachée au lieu) ; C, « Corriger la carte actuelle » : une phrase (« ajoute un pont », « retire les arbres au centre », « des ruines au nord-est ») ne change que ce qu'elle nomme, « Régénérer cette zone » redessine un tiers de la carte avec sa recette gardée, objets verrouillés (clic droit › Verrouiller), pions et notes épargnés ; aperçu = meilleure de 8 graines (fidélité à la recette, une seule zone praticable), objets reconnus par leur nom (« comptoir », « deux bancs »), mots non compris affichés sans clé IA, bouton « Clés IA… » dans le générateur ; à suivre : blueprint v2, D assets v2 et règles de composition pour l'IA | `docs/battlemaps-vision.md`, `docs/battlemaps-phase1.md` |
| 3 | WEB-009 | Outils de jeu : XP, rencontres, trajets, monstres | PROPOSITION | PARTIEL : historique et annulation des achats d'XP (4 déc.) ; plusieurs groupes sur la carte du monde quand le groupe se sépare (6 déc.) | §2, §3 |
| 3 | WEB-010 | Guilde : règles et suivi des commissions | VALIDÉ (règles) ; automatisation À ARBITRER | PARTIEL : chapitre 11 fait | §0.4 |
| 4 | WEB-011 | Journal de campagne et IA du MJ (GM Studio), dans le Studio du site | VALIDÉ (Fred, 30 novembre : le mode Studio se fait dans le site) | PARTIEL : connecteur, journal, mémoire, propositions déjà livrés | §1.3, §1.3 bis, WEB-016 |
| 4 | WEB-012 | Règles modifiables par le propriétaire | DEMANDÉ ; publication à cadrer | EN COURS : brouillon local exportable des dés de magie, sans changement des règles publiées | §1.4 bis |
| 4 | WEB-013 | Exports IA, Drive, lore publiable | DEMANDÉ ; extensions À ARBITRER | PARTIEL : `llms.txt`, `ai/` faits | §1.5, §4 |
| 5 | WEB-014 | Accessibilité, performance, dette technique | maintenance | PARTIEL : code mort isométrique retiré (1er déc.) ; panneau du pion de monstre = attaques Luparis (3 déc.) ; dégâts « en plus » du pion = fiche (3 déc.) ; menu du clic droit lisible en thème sombre, bandeau de gauche redimensionnable et sans ascenseur (5 déc.) ; retours de relecture de Fred (10 déc.) : modules Rechercher et Lieux retirés de la carte du monde (la recherche Ctrl+K trouve pays, villes et lieux, le drapeau se nomme dans son propre panneau), plus de raccourcis au sommaire des règles (les lettres ouvrent Règles, Bestiaire, Journal), rappuyer sur le chiffre de l'onglet ouvert passe à sa vue suivante, dossiers de campagne repliés avec « Créer un personnage » en bas de chacun, thème clair parchemin et fusain, bords de la carte du monde fondus dans la mer | §2, §3 |
| 5 | WEB-015 | Discord et intégrations | maintenance | PARTIEL : miroir du chat | `AGENTS.md` |
| — | WEB-025 | Implants et mutations | IDÉE de Fred (9 déc.), pour un jour ; rien à concevoir avant qu'il le demande | À FAIRE | — |

**Prochaines tâches conseillées** (rien n'empêche de les mener en parallèle) : WEB-001 (reporter WEB-R-001), WEB-003 lot D, WEB-006 (carte et fiche séparées) conçu avec WEB-007, WEB-005 (deuxième onglet d'un même joueur).

### Fiches courtes

**WEB-001 — Équilibrage des règles.** But : des règles chiffrées, cohérentes en FR et EN, sur la fiche et dans le bestiaire. **Objectif fixé par Fred (1er décembre) : 3 à 4 héros d'un niveau donné doivent être un adversaire adapté pour un monstre de même FP (CR)** ; la valeur utilitaire des mages reste difficile à chiffrer ; un sort de base en d10 (au lieu de d8) est à **tester en simulation seulement**, sans changer les règles. **Fait le 30 novembre (WEB-R-001, décision de Fred : pour tout le jeu)** : dégâts = dés de Maîtrise + la case de la Matrice lancée pour l'attaque (sorts : d'habitude la Puissance mentale), au lieu de + Tier, dans les règles FR/EN, la fiche, la main de cartes, le bestiaire converti (`tools/srd_luparis.py`, `srd-luparis.json`, notes de `srd-monsters.json`), la magie des monstres et le générateur IA de monstres ; Bouclier d'Égide (valeur 2 inchangée) : un allié réduit de 1 les dégâts subis jusqu'à ton prochain tour. Combat de groupe refait avec les attaques multiples des monstres (1er déc., `parse_multiattack`, 15/15 monstres lus) : au niveau 1 l'Armure animée passe à 45 % de victoires (2C + 1M, 1,91 héros tombé par combat), mais dès le niveau 10 le groupe gagne toujours 100 % sans perte ; le d10 du mage donne +13 % de dégâts. Souffle et actions légendaires des monstres simulés (2 déc., `monster_round`, 4 monstres sur 15 concernés : les 3 dragons + l'aboleth) ; leviers relancés (2 déc., `tools/sim_combat.py --leviers`, 192 combinaisons) : meilleure combinaison kA=0,5, kV=1, kB=1,5, bonusV=0 — 6/30 cas « adaptés » (valeur actuelle : 2/30) ; à arbitrer par Fred. Reste : l'arbitrage de Fred sur les constats et la cible « adapté » (§0.1, `docs/equilibrage-combat.md`) et chiffrer la Maîtrise (§0.2). Recette : aucun changement d'équilibre sans décision écrite de Fred ; FR, EN, fiche et bestiaire disent la même chose. Interdits : la Parade, les classes.

**WEB-002 — Recette joueurs et régressions.** Correction du retour en haut au déplacement des tuiles faite (ff6c8c2). Reste : la vérifier en séance réelle (ordinateur et téléphone, avec et sans compte). Recette : aucune disposition perdue, aucune régression de navigation.

**WEB-003 — Comptes.** Suivre les lots de §1.4. Fait le 1er décembre : **D** (`src/js/36-cloud-chars.js`, voir `AGENTS.md`). Reste : **E**, avec le choix de la campagne d'un personnage (qui n'a de sens qu'une fois les invitations faites) (écran du propriétaire : créer une campagne, inviter, donner le rôle MJ, créer un personnage et l'attribuer). Recette : seul le propriétaire crée les campagnes et donne les rôles ; un personnage dans une seule campagne ; notes MJ refusées par la base aux non-MJ ; le site marche toujours sans compte.

**WEB-004 — État de campagne et reprise.** Lots F et G de §1.4. Recette : restauration et conflits testés ; aperçu et sauvegarde avant la reprise des données de Fred, sans doublon ; le journal privé et l'index de l'IA du MJ ne partent pas en ligne.

**WEB-005 — Multijoueur.** Fait : rôles, reconnexion, envoi par différences. Fait aussi : verrou léger d'un pion tenu et curseurs des autres (9 déc.) ; les messages sont coupés en morceaux de moins de 16 000 octets (PeerJS 1.5 « json » jette sans rien dire tout message de 16 300 octets ou plus), ce qui faisait perdre l'image des battlemaps importées (9 déc.). Un message recollé repasse par toute la chaîne de traitement (l'image `bmap`, toujours en morceaux, était jetée après recollage : essai réel PeerJS du 9 déc. au soir). Fait aussi (9 déc., Fred) : chaque personnage appartient au joueur qui le prend (même navigateur, même nom), l'hôte refuse aux autres de le choisir ou de le modifier, les autres le voient en lecture seule, le joueur qui rafraîchit ou revient retrouve son personnage (fiche complète comprise) et le MJ peut le « Libérer » dans Options. Reste : sélections des autres, révisions par objet, identité liée au compte, grandes cartes. Recette : l'hôte fait foi ; le spectateur ne fait que regarder ; rien de caché, aucun chiffre secret ni chuchotement ne fuit.

**WEB-006 — Plus d'onglet Jeu (décision de Fred, 5 décembre au soir).** Après avoir gardé la grille modulable (5 déc.), Fred supprime l'onglet Jeu : **Monde** a deux vues, « Carte du monde » et « Scène » (la battlemap, avec à droite l'initiative, les monstres, le pion, les repères, les illustrations et les notes MJ) ; **Personnage** a deux vues, « En jeu » (la grille modulable du personnage avec ses presets Table, Combat, Exploration) et « Fiche complète » (liste, éditeur, dépense d'XP). Le preset Préparation disparaît (l'éditeur de carte est le mode Édition de la scène). **Scène active** : le MJ peut passer « En coulisse » (les joueurs gardent la scène qu'ils voient pendant qu'il en prépare une autre) puis « Montrer aux joueurs » (la carte ouverte devient la scène, chaque joueur reçoit « Aller à la scène »). Fait le 5 décembre (`src/js/57e-world-scene.js`, `mpBackstage`/`mpShowScene`, tests `check_two_screens`). Une disposition enregistrée avec l'ancien module carte est reconstruite depuis son preset. Historique : le 4 décembre, Fred voulait la carte seule et une fiche classique ; l'ancienne demande « 5 colonnes à cellules carrées » reste annulée. Reste : plusieurs scènes préparées d'avance (liste de scènes), cartes dans des cartes (autre fil).

**WEB-007 — Second écran.** Décision de Fred (30 novembre) : **aucun bouton ni outil pour ouvrir la carte seule** ; un joueur ouvre un deuxième onglet du site et va sur la carte. Demandé : qu'un deuxième onglet du même joueur rejoigne la même partie avec le même personnage, sans compter comme un nouveau joueur ni couper le premier onglet. L'ancien affichage de table (`TABLE_DISPLAY`) ne se développe plus. **Fait le 5 décembre** : un deuxième onglet du même navigateur rejoint seul la partie de l'autre onglet avec le même personnage, sans couper le premier (le MJ le voit comme « second écran »), y compris un onglet dupliqué ; avec l'onglet Jeu supprimé, un joueur garde la Scène sur un écran et Personnage « En jeu » sur l'autre. La case « Suivre la scène active » (PR 16) est remplacée par la vue Scène de Monde et l'appel « Aller à la scène » du MJ. Limites : le deuxième écran du **MJ** n'est pas géré (son deuxième onglet n'héberge pas la partie ; il peut la rejoindre en spectateur).

**WEB-008 — Carte tactique.** Brouillard (pinceau du MJ, puis vision des héros), annotations partagées, cibles d'une zone affichées sur les pions, meilleure génération et aquarelle, portes et intérieurs (liste en §2). Recette : aucune case secrète envoyée aux joueurs ; aperçu et annulation pour toute génération ; vue de dessus seulement (ne pas réintroduire l'isométrique).

**WEB-024 — Générateur de battlemaps (spécification de Fred, 6 décembre).** Le générateur devient un pilier du Studio : une phrase suffit pour une carte jouable, puis le MJ corrige sans tout régénérer. **Le lavis et aquarelle est le rendu natif de toutes les cartes générées : ce n'est ni un preset ni une option, il n'y a aucun sélecteur de style** (les cartes importées gardent le leur). Spécification complète : `docs/battlemaps-vision.md` ; audit de l'existant, choix techniques et plan de la phase 1 : `docs/battlemaps-phase1.md`. Recette : aucun service payant ni changement du canon sans accord de Fred ; scènes de référence (route forestière, ruines, campement, rivière et pont, taverne, donjon, grotte, village, salle de boss) vérifiées à chaque étape ; aperçu et annulation pour toute génération.

**WEB-009 — Outils de jeu.** Historique et annulation des achats d'XP, rencontres prêtes à poser avec difficulté, trajets et calendrier sur la carte du monde, panneau des monstres SRD aligné sur leur fiche Luparis (§3). Recette : aucun chiffre D&D présenté comme une règle de Luparis. Fait (4 déc.) : historique des achats d'XP sur la fiche (date, changement, coût) et bouton « Annuler le dernier achat » (`src/js/37-xp-log.js`, 5 tests smoke).

**WEB-010 — Guilde.** Règles faites (§0.4). L'automatisation des contrats, rangs et frais attend l'accord de Fred. Recette : aucun prélèvement récurrent inventé (les frais de 10 PO sont uniques, par groupe).

**WEB-011 — Journal et IA du MJ.** Décision de Fred (30 novembre) : **le mode Studio se fait dans le site**, ce qui annule la sortie de périmètre du 28 novembre (§1.3 bis). Les modules existants (`61-local-ai.js`, `63-campaign-journal.js`, `64-gm-studio.js`) en sont la base ; ils rejoindront l'espace Studio de WEB-016. Reste : audio local avec consentement, traitements reprenables, wiki PNJ/factions/quêtes/chronologie, mesures sur le vrai LM Studio. Recette : propositions sourcées, aucune citation inventée, rien de modifié sans validation du MJ, IA locale seulement (adresse de bouclage), aucun repli vers le cloud.

**Règles partagées (première tranche).** Dés de magie communs au site et à Foundry, sans modification de valeurs ni éditeur. Voir [le flux et la recette](docs/regles-site-foundry.md).

**WEB-012 — Règles modifiables.** Conception en §1.4 bis, à valider avec Fred avant de coder. Recette : écriture refusée par la base à tout autre que le propriétaire, lecture publique, aperçu, historique et retour arrière, fichiers `ai/` régénérés depuis la version publiée.

**WEB-013 — Exports et lore publiable.** Faits : `llms.txt`, `ai/` (règles, talents, monde, bestiaire) vérifiés par la CI. À concevoir avec Fred : exports vers Drive, partie publique du lore. Recette : rien du Drive privé ni de secret MJ dans le dépôt, sur le site ou dans `ai/`.

**WEB-014 — Qualité.** Contraste, clavier, performance de la carte, validation des imports, tests unitaires des règles, retrait du code isométrique mort, versions étiquetées (§3). Les régressions bloquantes passent avant le ménage. Pas de framework imposé.

**WEB-015 — Discord.** Miroir du chat public en place. Recette : les chuchotements ne partent jamais ; l'adresse du webhook reste dans le navigateur ; le jeu marche sans Discord.

**WEB-016 — Studio Markdown du Compendium.** Entrée Studio sous Rechercher, réservée au propriétaire. Ouvrir un dossier Markdown et ses catégories de premier niveau, choisir une page, écrire et enregistrer dans le fichier choisi (navigateurs compatibles) ou télécharger un .md. Exemples publics en copie ; le jeu, les flux Foundry et les contenus publics restent inchangés. Publication distincte à définir ; ce parcours ne transmet aucun fichier.

**WEB-016 — Bascule Jeu / Studio sur les écrans existants.** Première tranche : le propriétaire active Studio sous Rechercher sans changer de page. Dans les règles affichées, les titres se modifient sur place ; dans Monde, la fiche d’une ville accepte un aperçu de population et d’illustration. Brouillons privés locaux, Jeu garde le contenu publié et masque les commandes de création concernées ; la sélection de fichiers Markdown reste une option secondaire. Aucun changement de données en ligne ou de règles de jeu. Reste : éditer d’autres blocs et publication explicite depuis une source commune.

**WEB-016 — Play / Studio.** Principe validé : un espace de jeu et un espace de création et d'administration **dans le même site**, données partagées, droits imposés par la base. Navigation directe, sans menus imbriqués (`15_DESIGN_PHILOSOPHY` côté Drive : créateur d'abord, sobre, flat). Périmètre et maquettes à arbitrer avec Fred ; réutiliser les écrans existants plutôt que d'en créer.

**WEB-017 — Nomenclature magique.** Fait : l'école s'affiche Alchimie / Alchemy ; l'identifiant `creuset` reste dans les données. « Creuset » ne désigne plus que le plan physique. À valider par Fred : les termes anglais (the Web, the Crucible, the Dreams).

**WEB-018 — Navigation de la carte du monde.** Sur ordinateur, glisser au clic droit déplace uniquement le cadrage, même pendant une mesure ou un placement ; le clic gauche reste dédié aux repères et aux outils. Sur écran tactile, glissement et pincement restent disponibles. Les boutons Déplacer, cadrage/centrage et le menu Afficher disparaissent de Monde ; villes et frontières restent visibles selon l’échelle. Raccourcis au clavier quand la carte a le focus : flèches, +/−, Début et Échap. Les outils de mesure et de placement restent disponibles ; les outils d’édition restent accessibles jusqu’à leur transfert dans Studio. Le zoom par couches, les cartes locales et la battlemap ne sont pas modifiés dans ce lot.

**WEB-018 — Atlas au clic (tranche de playtest).** Carte de ville, repères, lore et révélations par campagne ; recette dans [docs/atlas-au-clic.md](docs/atlas-au-clic.md). Zoom continu hors de cette tranche.

**WEB-018 — Aller-retour entre atlas et scène active (tranche suivante).** Le MJ définit la scène à montrer avec la commande existante. Les joueurs rejoignent la scène s’ils le souhaitent. Depuis l’atlas, le retour à la carte du monde retrouve la ville et le lieu si la campagne les rend toujours accessibles. Aucun changement de données, de rôle, de protocole ou de droits ; la liaison d’un repère à une carte tactique enregistrée est locale au navigateur du MJ. Ouvrir cette carte pendant une partie la prépare en coulisses sans déplacer les joueurs ni changer leur scène active. La recette navigateur cible le repère sur la carte à chaque clic, même après un changement de mise en page.

**WEB-018 — Cartes et espace MJ « jour J ».** Fait : import de battlemap (gardée dans « Cartes enregistrées », images dans les sauvegardes complètes) et « Placer le groupe » (§2, `57b-battlemap-import.js`). **À arbitrer avant de coder le reste** : les 7 entrées du joueur (carte du monde, carte de jeu, fiche, choix du personnage, bestiaire, règles, paramètres et multijoueur) ; un seul onglet de cartes monde → lieu → battlemap par clic sur un repère, avec fil d'Ariane et lore sous la carte ; l'organisation du Studio ; les battlemaps préparées avec pions pré-placés (et si la scène a déjà été jouée ?) ; le décalage de grille à l'import. Recette : les repères et outils du MJ ne sont jamais envoyés aux joueurs.

---

## 0. Règles : chantier en cours (avant le reste)

### 0.1 Équilibrage des personnages (WEB-001)
- **Relevé du 28 novembre** : quatre profils testés aux niveaux 1, 5, 10, 15 et 20, cinq adversaires SRD, souffles à trois durées de recharge et premières comparaisons de talents, pactes et Maîtrise. Le relevé isole les attaques de base. Il reste à tester les builds optimisés et les rencontres complètes. [Tableaux et hypothèses](docs/equilibrage-combat.md)
- Le chapitre détaillé des jets suit désormais, en français et en anglais, la formule d'attaque déjà appliquée par la fiche et l'aide-mémoire : d20 + modificateur de la case.
- Refaire les calculs et les simulations de combat sur les personnages (niveaux 1, 5, 10, 15, 20) : coûts d'XP, plafonds de stats, Esquive et armures, seuils, Parade, talents, pactes.
- Vérifier aussi les monstres convertis du SRD, et le nouveau souffle à recharge (Tier dés par tour de recharge).
- Sortie attendue : un tableau des écarts (combien de coups pour tomber, dégâts par round) et les corrections proposées.
- **Recherche des répartitions d'XP (25 novembre, règles actuelles)** : meilleur build de chaque voie aux niveaux 1, 5, 10, 20.
  - La Parade rendait le bouclier obligatoire à bas niveau (2 mains, tir et mages à 35-45 % au niveau 1). **Fait (25 novembre) :** plus de Parade ni de jet ; le bouclier donne +1 à +3 d'Esquive selon sa taille, les grands boucliers plafonnent la Finesse comme une armure (+2 grand bouclier, +1 pavois) et gardent l'Interception (l'attaque vise ton Esquive). Simulation : les voies martiales restent entre 78 et 100 % à tous les niveaux ; le duelliste garde un petit bouclier, le tank en armure lourde prend le grand.
  - La stat de domaine physique sert à la fois au toucher, aux dégâts, à l'Esquive et aux seuils : tout martial la monte au maximum. Les mages doivent la monter pour se défendre et payer en plus la mentale pour attaquer : 65-80 % de l'optimum. Pistes : sort de base + Puissance mentale, Maîtrise par niveau (0.2).
  - Les Tiers sont moins rentables que les stats : l'optimum reste au Tier 2 au niveau 10. La Maîtrise par niveau (0.2) corrige ça.
  - Second achat (école pour l'infusion, Apex, 2e famille) : ±5 %, les hybrides ne sont ni punis ni favorisés.
  - Achats « au feeling » : 25 à 45 % de la puissance optimale en médiane, l'écart vient surtout des stats dispersées sur des cases inutilisées. Piste : une aide sur la fiche qui montre quelles stats servent à quoi.

### 0.2 Maîtrise façon Daggerheart (WEB-001 ; décidé le 25 novembre, chiffres à valider)
- **Décidé :** la **Maîtrise** donne le nombre de dés de dégâts, pour les armes comme pour la magie.
  - Une partie vient du niveau, gratuitement : 1 au niveau 1, 2 au 5, 3 au 10, 4 au 15, 5 au 20.
  - Le reste s'achète en XP, jusqu'à +5 au niveau 20, soit 10 dés au maximum.
- **Décidé :** les écoles de magie et les familles d'armes coûtent moins cher et gardent leurs passifs. Se spécialiser garde de vrais avantages : budget d'effets plus haut, passifs, affinité.
- **Décidé (25 novembre) : Luparis reste sans classes.** Tous les effets (dégâts, soin, protection, tank, contrôle, renfort, affaiblissement, placement, invocation) sont ouverts à toutes les écoles au même prix ; le récit dit comment chacune s'y prend. Chaque école garde un seul petit plus.
  - **Fait :** toutes les écoles lancent le d8 ; l'affinité de l'Afflux devient « ignore 2 points d'armure ».
  - **À écrire (v0.6) :** compléter le menu commun (renfort, affaiblissement, invocation, protection sur soi), et revoir les petits plus : Égide, une case absorbée de plus ; Alchimie (ex-Creuset), une case soignée de plus ; Horizon, Déport gratuit et téléportation ; Mirage, une cible de contrôle de plus ; Harmonie, un allié de plus sur les effets d'aide ; Eidolon, voir les fils et malédictions qui durent d'elles-mêmes.
  - **Pistes issues des simulations :** le sort de base ajoute la Puissance mentale comme une arme ajoute son modificateur ; manœuvres martiales Garde, Premiers soins et Cri de ralliement pour que les martiaux puissent aussi protéger et soigner.
- **À chiffrer :**
  - le prix des crans de Maîtrise et leur plafond par niveau ;
  - le nouveau prix des écoles et des familles, et ce que chaque rang y apporte ;
  - le bonus au toucher : tient-il à la Maîtrise totale ou seulement à la part donnée par le niveau ?
  - l'effet sur les seuils et sur la conversion des monstres, si les dégâts maximums doublent (10 dés au lieu de 5).
- À valider par les simulations de 0.1.

### 0.3 Brainstorm : Luparis à travers les âges
- Luparis n'est pas seulement un monde médiéval : le système doit suivre la chronologie du monde, du lointain passé (D&D) jusqu'au lointain futur (inspiration Warhammer 40 000).
- À explorer : ce qui reste fixe (Matrice, seuils, cases, Maîtrise) et ce qui change d'une ère à l'autre (familles d'armes, armures, écoles, bestiaire, technologie, cartes).

### 0.4 Guilde des Aventuriers (WEB-010) — documentée dans les règles FR/EN
- Le chapitre 11 couvre le contrat d'affiliation, les droits et devoirs, le déroulement d'une commission, les sanctions, la résiliation et cinq exemples de rang D.
- Barème indicatif dans le livre de règles (récompense brute par compagnie) :

| Rang | Niveau indicatif | Récompense | Danger |
|---|---:|---:|---|
| D | 1–2 | 10–50 PO | Faible |
| C | 3–4 | 50–200 PO | Modéré |
| B | 5–8 | 200–1 000 PO | Important |
| A | 9–12 | 1 000–5 000 PO | Mortel |
| S | 13–16 | 5 000–25 000 PO | Catastrophique |
| SS | 17–20 | Sur négociation | Menace existentielle |
| SSS | Hors barème | Unique, sur négociation | Menace hors échelle |

- **Rang SSS — Unique** : distinction exceptionnelle, hors progression ordinaire et réservée aux aventuriers légendaires. Les commissions SSS sont des événements uniques, sans barème standard de niveau ou de récompense ; attribution et conditions à définir par le MJ.

- Le taux de quote-part sur le profit net est fixé à la signature du contrat d'affiliation. Le chapitre propose des taux locaux de 10, 20 et 30 % selon l'appui apporté. Les travaux privés sont hors quote-part. Les frais de dossier de 10 PO sont collectifs et dus à l'inscription ou au changement de groupe.
- À éprouver en séance : barème des récompenses, taux locaux proposés et possibilité de demander une promotion après trois commissions validées au rang actuel. L'automatisation du suivi des quêtes, des rangs et des frais reste à définir.

## 1. Prochaines étapes (dans l'ordre)

### 1.1 Rôles MJ / joueur / spectateur (WEB-005) — fait le 25 novembre
- Le joueur choisit son nom et son rôle (joueur ou spectateur) en rejoignant ; le MJ voit la liste, change un rôle ou retire quelqu'un.
- L'hôte filtre ce qu'il envoie : rien de ce qui est caché, aucun chiffre de monstre (Esquive, seuils, cases, notes), seulement « indemne / blessé / à terre ». Jets secrets du MJ en option.
- Outil 👁 Cacher (MJ) : token, objet, repère, danger ou zone ; le MJ le voit en transparence.
- Spectateur : lecture seule (ni jet, ni déplacement, ni personnage).
- **Fait (5 décembre, WEB-008) : brouillard de guerre manuel.** Outil 🌫 Brouillard du MJ (en Partie comme en Édition) : Révéler ou Cacher, au rectangle ou au pinceau (1, 3 ou 5 cases), « Tout couvrir », « Tout révéler », case « Vue des joueurs » pour voir la carte comme eux. Les joueurs voient une encre opaque avec un lavis doux en bordure ; le MJ un voile bleuté. `fogView` (`57d-fog.js`), appelé par `mpView`, aplatit le relief et retire monstres, objets, repères, dangers et zones sous le brouillard (et de l'initiative) avant tout envoi ; les pions des joueurs restent visibles. Le brouillard (`fog`, N chaînes de 0/1) est enregistré avec la carte, dans les cartes enregistrées et la sauvegarde, et suit Annuler. 14 tests smoke.
  - Limite connue : l'image d'une battlemap importée part entière chez les joueurs (message `bmap`), le brouillard la recouvre à l'écran seulement. La couper par case avant l'envoi demanderait de la renvoyer à chaque révélation.
  - Suite : révélation par la vision des héros (lignes de vue).

### 1.2 Multijoueur fiable (WEB-005)
- **Fait (27 novembre) : envoyer des différences, pas l'état complet.** L'hôte compare la vue envoyée (copie profonde — la vue contient des références vivantes aux pions) avec la vue actuelle et n'envoie que : `tok` (un pion par id, position, PV, états), `cells` (listes de `[[x, y, h, f], …]`, regroupées par le débounce de 200 ms de la sauvegarde), `ini` (ordre d'initiative). Chaque message porte un numéro de révision par connexion ; un joueur qui détecte un trou demande un `resync` (état complet à lui seul, au plus un par 200 ms). L'état complet ne part plus qu'à la connexion, en secours, et quand une donnée non ciblée change. Les jets et le chat gardent leurs propres messages. Objets, zones, gabarits, biome, taille de carte, personnages, dossiers, bestiaire et rolls voyagent encore en état complet (rolls : flux inchangé par décision du 27 novembre). Mesure (1 MJ + 1 joueur, 5 déplacements + 20 cases + 3 jets) : avant, 9 messages de 17 018 o, tous des états complets (un état seul pèse 2 027 o) ; après, 9 messages de 8 500 o — 4 `tok` de 86 o, 1 `cells` de 274 o, 4 états complets (3 jets + le premier push après l'arrivée du joueur). 20 cases peintes reconstruisent l'aquarelle du joueur une fois, pas 20 fois. Un joueur ne peut forger ni pion ni case (l'hôte fait foi).
  - **Corrigé** : l'état complet envoyé à l'arrivée ou lors d'une resynchronisation initialise la référence des envois suivants. Si une modification attend encore d'être envoyée, les joueurs déjà présents la reçoivent avant le changement de référence. Le premier déplacement après l'arrivée envoie ainsi un delta.
- **Fait (9 décembre) : curseurs des autres participants** (`57i-cursors.js`) : flèche et nom dans la couleur du crayon du joueur, position en cases, envoi limité à ~12 fois par seconde et relayé par l'hôte ; le curseur du MJ n'est jamais envoyé au-dessus du brouillard ni pendant qu'il prépare une carte en coulisse ; les spectateurs n'en ont pas. Restent les sélections des autres.
- ~~Reconnexion automatique~~ fait le 25 novembre : le joueur réessaie seul et reprend son personnage ; si le MJ recharge sa page, la partie se rouvre avec le même code.
- Conflits d'édition : l'hôte fait foi ; chaque objet porte une révision, la plus récente validée par l'hôte gagne. **Fait (9 décembre) : verrou léger pendant qu'un pion est tenu** (`57g-hold.js`) : qui commence à glisser un pion le tient jusqu'au relâchement (20 s au plus, ou jusqu'au départ de son onglet) ; personne d'autre, MJ compris, ne peut le saisir, l'hôte refuse les déplacements des autres et tout le monde voit « ✋ nom » au-dessus du pion. Les révisions par objet restent à faire.
- Identité des joueurs : aujourd'hui un joueur se déclare sur un personnage. Lier la connexion à un personnage (fait en partie) puis à un compte : voir §1.4.

### 1.3 Onglet Campagne (WEB-011)
- **Disponible dans les dossiers de l’onglet Personnage et depuis les notes de séance** : fenêtre privée par campagne avec notes du MJ, import de transcriptions et préparation. [Mode d’emploi](docs/journal-campagne.md)
- Préparation de séance (fil, scènes prévues, PNJ, rencontres prêtes à poser sur la carte).
- Journal des séances : retour de séance, import de la transcription de la séance 10.
  - **Fait (26 novembre) :** le fil du chat de partie est désormais inclus automatiquement dans le compte rendu de séance (messages publics et chuchotements, horodatés).
- Regroupe l'XP de campagne et l'historique des notes de séance déjà existants.

### 1.3 bis IA pour le MJ (WEB-011) — **décision révisée le 30 novembre : revient dans le site, mode Studio**

> Fred, 30 novembre : « je veux implémenter le mode Studio ». Le texte ci-dessous (28 novembre) est historique ; WEB-011 et WEB-016 en tête de fichier font foi.

L'assistant IA du MJ — brainstorm, anticipation, mémoire narrative, propositions extraites des transcripts, fiches en quatre états — **quitte le périmètre du site principal**. Fred le mène sur un **site annexe** ou **directement dans une conversation IA** ; ce n'est plus un chantier de ce dépôt.

- Les modules déjà livrés et fonctionnels (`src/js/61-local-ai.js`, `src/js/64-gm-studio.js`, testés contre `tests/fake_lmstudio.py`) **restent en place** ; on ne les étend plus ici.
- Les lots AI-1…AI-6 (connecteur LM Studio, transcripts, mémoire, brainstorm, intégration validée, exploitation) **ne sont plus planifiés pour ce site**.
- La **génération de cartes** garde son fonctionnement actuel (mots-clés FR/EN, option Gemini par clé locale dans le navigateur) ; on n'y branche pas de copilote IA.
- Les mesures et comportements observés côté local (budgets de tokens, raisonnement, vitesse) seront notés dans le site annexe, pas ici.

### 1.4 Comptes, campagnes et rôles en ligne (WEB-003, WEB-004 ; Supabase) — décidé le 28 novembre, découpé en lots

**Pourquoi** : les joueurs veulent créer et modifier leurs personnages, et jouer des séances ou des tests sans Fred, depuis n'importe quel appareil.

**Décisions de Fred (28 novembre), à ne pas changer sans lui :**
- **Supabase**, offre gratuite. La clé publique (`anon`) peut aller dans le code. Aucune autre clé ne va dans le code ni dans le dépôt.
- **Seul Fred crée les campagnes.** Aucun joueur ne peut en créer une, même pour tester.
- **Les rôles se donnent par campagne** : MJ ou joueur. Fred (le propriétaire) les attribue. Un joueur peut être MJ d'une campagne que Fred lui a ouverte, et joueur ailleurs.
- **Un MJ ne voit les notes MJ que de ses propres campagnes.** Le refus est fait par la base (Row Level Security), pas par l'interface.
- **Un personnage appartient à son joueur** et se trouve dans **une seule campagne à la fois**, ou dans aucune. Le joueur le déplace librement d'une campagne à une autre dont il est membre.
- Les clés IA et le webhook Discord restent dans le navigateur de chacun (`AGENTS.md`) : jamais dans Supabase.
- Le site reste utilisable sans compte, en local comme aujourd'hui. Le compte est un plus, pas un passage obligé.

**Le contrat commun (lot A) : à lire par tous les lots.** Les tables (Postgres, Supabase) :
- `profiles` : `id` (= `auth.users.id`), `name`, `prefs jsonb` (langue, presets, disposition des modules, réglages). Le joueur lit et écrit le sien.
- `owners` : la liste des comptes propriétaires (Fred). Seuls les propriétaires créent ou suppriment une campagne et attribuent les rôles.
- `campaigns` : `id`, `name`, `created_by`, `created_at`.
- `members` : `campaign_id`, `user_id`, `role` (`gm` | `player`), clé primaire sur les deux. Seul un propriétaire écrit ici.
- `characters` : `id`, `owner` (user), `campaign_id` (nullable), `data jsonb` (la fiche actuelle, même format que `luparis-chars`), `rev`, `updated_at`. Le propriétaire lit et écrit son personnage ; les membres de sa campagne le lisent ; les MJ de sa campagne écrivent l'XP et les PV. `campaign_id` n'accepte qu'une campagne dont le propriétaire du personnage est membre. Une seule campagne par personnage : c'est une colonne, pas une table de liaison.
- `campaign_state` : `campaign_id`, `data jsonb` (carte, pions, initiative, objets, zones, jets publics), `rev`, `updated_at`. Les membres lisent, les MJ écrivent.
- `gm_notes` : `campaign_id`, `data jsonb` (notes MJ, jets secrets, rencontres préparées, monstres maison). **Seuls les MJ de la campagne lisent et écrivent.**
- Tout passe par RLS. Une fonction SQL `is_gm(campaign)` / `is_member(campaign)` / `is_owner()` évite de répéter les règles.

**Les lots.** Chaque lot donne un commit ou une petite série, passe tous les contrôles (`AGENTS.md`) et ne pousse pas : relecture par Claude, puis push.

| Lot | Contenu | Dépend de | Fichiers principaux |
|---|---|---|---|
| **A. Schéma et sécurité** — **fait le 28 novembre** (`supabase/migrations/`, `supabase/README.md`, 68 contrôles dans `tests/supabase/rls.test.mjs`, lancés par la CI) | `supabase/migrations/` (tables ci-dessus, RLS, fonctions `is_*`, contraintes), `supabase/README.md` (créer le projet, coller le schéma, mettre Fred dans `owners`). Tests SQL des règles : un joueur ne lit pas `gm_notes`, ne crée pas de campagne, ne met pas son personnage dans une campagne dont il n'est pas membre, ne modifie pas son XP. | — | `supabase/` (nouveau) |
| **B. Client et connexion** — **fait le 28 novembre** (`src/js/06-cloud.js` : bouton « Se connecter » dans le bandeau, Google et lien par e-mail, flux PKCE, bibliothèque chargée seulement si on se connecte, session hors des sauvegardes ; 5 tests smoke avec un faux client) | Charger `supabase-js` (une seule version épinglée), `src/js/05-cloud.js` : `CLOUD.user`, connexion Google et lien par e-mail, déconnexion, état hors ligne. Bouton « Se connecter » dans le bandeau latéral. Sans configuration, rien ne change. | A (URL + clé `anon`) | `src/js/05-cloud.js` (nouveau), `index.html`, `50-ui.js` (bouton) |
| **C. Profils** — **fait** (`src/js/06-cloud.js`, `50-ui.js`, `57-layout.js` : lecture/écriture dans `profiles.prefs` pour `luparis-prefs`, `luparis-rail-mini` et `luparis-play-grid-v1`, fusion horodatée à la première connexion où le plus récent gagne sans rien perdre, repli local hors ligne, 3 tests smoke ; hors clés IA / Discord) | Préférences et dispositions (`luparis-prefs`, `luparis-play-grid-v1`, langue, presets, rail) lues et écrites dans `profiles.prefs` quand on est connecté ; repli local sinon ; fusion à la première connexion (le plus récent gagne, rien n'est perdu). | B | `06-cloud.js`, `50-ui.js`, `57-layout.js` |
| **D. Personnages en ligne** — **fait le 1er décembre** (`36-cloud-chars.js`, 7 tests smoke ; choix de la campagne reporté au lot E) | La création et l'édition des fiches écrivent dans `characters` quand on est connecté (débounce, `rev` pour les conflits, avertissement si la fiche a changé ailleurs). Liste « Mes personnages ». Choix de la campagne du personnage, parmi celles dont le joueur est membre (une seule à la fois). | B, A | `35-character.js`, `05-cloud.js` |
| **E. Gestion des campagnes (propriétaire)** — **fait le 6 décembre** (`38-cloud-campaigns.js`, carte « Campagnes en ligne » de l'onglet Options ; table `invites` et `accept_invite()` ; 16 contrôles base, 14 checks smoke). L'invitation « par e-mail » = le propriétaire envoie le lien : le site ne cherche pas un compte par son adresse. Le propriétaire ne crée pas encore de personnage pour un joueur depuis cet écran (la base le permet). | Écran réservé à Fred : créer, renommer, archiver une campagne ; inviter un joueur (par e-mail ou par lien) ; donner ou retirer le rôle MJ ; voir les personnages rattachés. Invisible pour les autres comptes (et refusé par la base de toute façon). | A, B | nouveau panneau (onglet Campagne), `05-cloud.js` |
| **F. État de partie par campagne** | Choisir la campagne active ; charger et enregistrer `campaign_state` (carte, pions, initiative…) et, pour un MJ, `gm_notes`. Remplace `luparis-table-state` / `luparis-maps` / notes de séance quand on est connecté. Le MJ de la campagne lance la séance multijoueur comme aujourd'hui (l'hôte reste la vérité pendant la séance, Supabase garde l'état entre les séances). | B, D, E | `60-session-multiplayer.js` (chargement/sauvegarde seulement), `05-cloud.js` |
| **G. Reprise des données de Fred** | Un bouton (propriétaire uniquement) qui envoie ses données locales actuelles (personnages, notes, cartes, sessions) dans sa campagne principale, avec un aperçu avant envoi et une sauvegarde JSON locale juste avant. Une seule fois, relançable sans doublon. | E, F | `05-cloud.js`, sauvegarde (`bkCollect`) |
| **H. Réveil du projet gratuit** — **fait** (`.github/workflows/supabase-keepalive.yml` : ping quotidien sur la RPC publique `public.ping()` avec la clé publiable, sans aucun secret) | Action GitHub planifiée (une fois par jour) qui fait une petite lecture publique sur Supabase pour éviter la mise en pause après 7 jours sans activité. Aucune clé secrète : la clé `anon` suffit. | A | `.github/workflows/supabase-keepalive.yml` |
| **I. Tests et documentation** | Tests smoke avec un faux client Supabase (pas de réseau en CI) : connexion simulée, fiches enregistrées, notes MJ invisibles pour un joueur, un personnage dans une seule campagne. `AGENTS.md` : règles ci-dessus dans « Fundamentals ». Règles du site : page « Comptes et campagnes ». | au fil des lots | `tests/smoke.py`, `AGENTS.md`, `rules/` |

**En parallèle sans se gêner** : A, puis B ; ensuite C, D, E et H en même temps (fichiers différents) ; F après D et E ; G en dernier. I avance avec chaque lot.

**Ce que Fred fait lui-même (une fois)** : créer le projet Supabase (offre gratuite), y coller `supabase/migrations/`, activer la connexion Google, se mettre dans `owners`, puis donner l'URL du projet et la clé `anon` (pas la clé `service_role`, qui ne quitte jamais le tableau de bord Supabase).

### 1.4 bis Règles modifiables par le propriétaire seul (WEB-012) — demandé par Fred le 28 novembre, à peaufiner

**But** : Fred modifie les règles depuis le site, sans passer par une IA ni par le code. Lui seul peut le faire ; tout le monde lit la version à jour.

**Principe proposé** (à valider avec Fred avant de commencer) :
- Une table `rules_pages` dans Supabase (nouvelle migration) : `lang` (fr/en), `slug` (section), `body` (texte en Markdown simple ou HTML nettoyé), `rev`, `updated_at`, `updated_by`. **Lecture pour tous**, y compris sans compte. **Écriture réservée au propriétaire** (`is_owner()`), imposée par la base (RLS).
- Une table `rules_history` : chaque enregistrement garde l'ancienne version, pour revenir en arrière.
- Le site affiche la version en ligne si elle existe, et sinon les pages actuelles `rules/fr.html` et `rules/en.html` (le site marche toujours hors ligne et sans compte).
- Dans l'onglet Règles, un bouton « Modifier » visible seulement par le propriétaire : édition section par section, aperçu, enregistrement, historique.
- Les « règles maison » décidées en séance (voir le journal de séance, si Fred le valide) peuvent être proposées ici, puis acceptées par Fred.

**Lots** : A′ migration + tests RLS (`tests/supabase/rls.test.mjs`) ; B′ affichage de la version en ligne avec repli sur les fichiers ; C′ éditeur réservé au propriétaire avec historique ; D′ reprise des pages actuelles dans la base (une fois, par Fred).

**Points à trancher avec Fred** : format d'édition (texte simple avec titres, ou éditeur visuel) ; garder les deux langues synchronisées (traduction proposée par l'IA, à valider) ; les tableaux (dégâts, repos) restent-ils éditables ?

### 1.5 Google Drive (WEB-013)
- Mettre à jour les documents de règles et de lore sur Drive depuis le site (export des règles, des fiches, des notes de séance).

---

## 2. Améliorations prévues (sans ordre strict)

- ~~**WEB-006 — Grille de l'onglet Jeu (demande de Fred, 28 novembre)**~~ **Annulé le 4 décembre** (Fred abandonne le modulaire : voir WEB-006 en tête de fichier). Texte historique : passer la grille de placement des modules de 12 colonnes à **5 colonnes**, avec des **cellules carrées** (aujourd'hui des rangées de 8 px). Points à reprendre : `GL[key]=[c,r,w,h]` et les presets (`gBuild`, `PLAY_PRESETS`), le redimensionnement, `gGrow`/`gFit` (rien ne doit défiler), et la conversion des dispositions déjà enregistrées (`luparis-play-grid-v1` → nouvelle version) pour que personne ne perde la sienne.

- **WEB-018 (30 novembre, PROPOSITION à arbitrer) : navigation World Map → Map → Battlemap sur un seul onglet, espace MJ « jour J », import de battlemap.** Fait le 30 novembre : **import d'une battlemap** (image + nombre de cases en largeur, aperçu de la grille, plateau ajusté à l'image, annulable, image envoyée une fois à chaque joueur, gardée dans IndexedDB et non dans les sauvegardes) et **« Placer le groupe »** (pions des joueurs connectés, ou de la campagne de la fiche ouverte, au plus près du centre). Reste à arbitrer avant de coder : les 7 entrées côté joueur, l'organisation du Studio, les battlemaps préparées avec pions pré-placés et leur comportement si la scène a été jouée, le décalage de grille à l'import. Pas de fenêtre autonome (tranché par Fred le 30 novembre). Les battlemaps importées peuvent être gardées dans « Cartes enregistrées » et les sauvegardes complètes contiennent désormais toutes les images (galerie, lieux, battlemaps), pour les revoir plus tard.
- **WEB-007 — Carte de bataille et second écran ( précisé par Fred le 30 novembre)** : **pas de bouton ni d'outil pour ouvrir la carte seule.** Les joueurs ouvriront simplement un deuxième onglet du site et iront sur la carte normalement. À prévoir : qu'un deuxième onglet du même joueur fonctionne (se reconnecte à la même partie avec le même personnage sans compter comme un nouveau joueur ni voler la connexion du premier), et l'onglet carte unifié de WEB-018 (monde → lieu → battlemap). L'ancien affichage de table (`TABLE_DISPLAY`, `gDisplayBoot`) n'est pas à développer.

- **Carte de bataille (WEB-008)**
  - Logique de génération par l'IA : pas encore retravaillée (noté le 27 novembre, à reprendre).
  - Brouillard de guerre manuel : fait le 5 décembre (§1.1). Reste la révélation par la vision des héros. **Fait (9 décembre) : crayon d'annotations partagé** (`57h-ink.js`, outil ✏ Crayon en mode Jeu, MJ et joueurs) : traits à main levée vus de toute la table, passés par l'hôte, rattachés à la carte ouverte du MJ, éphémères (ni sauvegardés ni dans Annuler) ; Effacer retire ses propres traits, celui du MJ les retire tous.
  - Aquarelle : berges et routes vraiment sinueuses (aujourd'hui elles suivent encore les cases), murs effondrés en pierres éparses, courbes de niveau pour le relief, et une construction plus rapide des grandes cartes (≈ 2 s en 64×64).
  - Code mort de la vue isométrique retiré (1er décembre 2026, WEB-014).
  - Bâtiments des scènes Taverne et Village : intérieurs, portes vers la rue (aujourd'hui des blocs pleins).
  - Roche des souterrains : relief et teinte variés au lieu d'une masse uniforme ; rendre les murs plus bas loin des salles.
  - Effets animés (feu, brouillard) : précalculer les sprites et n'animer que la partie visible.
  - Peindre le relief au pinceau : déjà en redessin partiel ; faire de même pour la zone rectangulaire au relâchement.
  - Lignes de vue / brouillard de guerre révélé par les tokens joueurs.
  - ~~Mesure de zone : afficher les cibles touchées directement sur les tokens.~~ **Fait (9 décembre)** : chaque pion pris dans un gabarit (posé ou encore en visée) est entouré d'un anneau pointillé de la couleur du gabarit (`tplRings`, `55-tools.js`).
- **Personnage** : historique de progression (achats d'XP datés), annulation d'un achat.
- **Bestiaire** : rencontres prêtes (groupes de monstres) à glisser sur la carte, calcul de difficulté.
- **Carte du monde** : trajets du groupe, calendrier, liens vers les cartes de ville.
- **Accessibilité** : contraste du mode sombre, navigation clavier complète sur la carte.

---

## 3. Dette technique (WEB-014)

### Relecture du 11 décembre 2026 (Claude, revue complète demandée par Fred)
- **Fait** : prototype Python du Studio MJ (`gm_studio.py`, sa page, sa notice, son test) et note de l'ancien onglet Jeu (`docs/layout-presets.md`) déplacés dans `archives/` (voir `archives/README.md`) ; consignes Cline (`.clinerules/`) archivées, Fred n'utilise plus Cline.
- **État** : `build_site.py --check`, `talents.py --check`, `srd_luparis.py --check`, `validate_data.py`, `build_ai.py --check` et ruff passent ; `smoke.py` : 603 OK, « All checks passed. » Le code isométrique est bien retiré (`ISO()` reste pour le test).
- **Fait après la fusion des PR 69, 71 et 72 (68 et 70 fermées)** : six déclarations que plus rien n'appelait retirées (`tokCell`, `inArea`, `pickTool` dans `15-tokens-input.js`, `SCN_ORDER` dans `20-scenes.js`, `HLOG` et `TKLOG` dans `40-table.js`) ; `63-campaign-journal.js` formaté par Prettier ; sur les 41 classes CSS que rien ne semblait utiliser, 20 vraiment mortes retirées (`campgm`, `hlog`, `igr`, `pf*` de l'ancienne matrice de tests, `play-jumps`, `sbab`/`sbd`/`sbsrc`/`sbt`, `slay`, `wpaper`, `wtitle`) ; les autres sont construites dans le code (`co-${id}`, `ly-off-${k}`, `rsz-${dir}`, `st-${x.st}`) et restent ; `c4` et `rh` (dans `.sgrid` et `.mx`) restent à vérifier. `smoke.py` : 622 OK, « All checks passed. »
- **À trancher avec Fred** : `tools/sim_combat.py` et `docs/equilibrage-combat.md` simulent l'ancien système (seuils, d8 partout) ; à archiver quand la base du 10 décembre remplacera les règles du site. `ROADMAP.md` dépasse 65 Ko : déplacer les chantiers finis dans une archive. Une cinquantaine de branches distantes déjà fusionnées restent sur GitHub.

### Relecture du 26 novembre (Claude)
- **Corrigé** : code mort de l'ancienne main de cartes (repli au clic, glisser pour réordonner, `hSaveOrder`, boutons `hfold`/`hmv`) retiré de `40-table.js` ; règle CSS associée retirée.
- **Corrigé** : `fadeCells` parcourait tous les objets pour chaque case testée ; un ensemble est construit une fois par dessin.
- **Corrigé** : la zone de redessin partiel était trop juste en vue isométrique (arbres et statues dépassaient) ; marges élargies.
- **Corrigé** : l'aperçu de bâtiment dessinait une seule arête verticale en isométrique ; il en dessine trois.
- **Corrigé** : les joueurs perdaient les presets de l'onglet Jeu et le choix de vue (règle CSS `mp-player` trop large).
- **À surveiller** : deux projections (iso / dessus) partagent les mêmes fonctions (`scr`, `tileQuad`, `tilePoint`, `pick`) ; tout nouveau dessin doit passer par elles, jamais par des calculs `TW / 2` ou `TW / 4` en dur.
- **À surveiller** : `57-layout.js` réécrit `renderHand` et `renderTok` ; une IA qui modifie ces fonctions doit garder les modules `data-gk` (sinon la grille perd ses cartes).
- **À surveiller** : le test « partial redraw matches a full redraw » échoue rarement d'un pixel en vue isométrique (anticrénelage au bord de la zone redessinée) ; il passe en relançant. Piste : arrondir la zone redessinée aux pixels entiers.
- **Corrigé (4 décembre, WEB-014)** : l'ancienne clé `luparis-play-layout-v1` est effacée des navigateurs au chargement. `makeReorder` (50-ui) reste : il permet de réordonner les cartes du panneau latéral de l'onglet Monde.
- **À faire** : plusieurs fichiers écrits par d'autres agents ne sont pas formatés par Prettier (lignes très longues dans `57-layout.js` d'origine, `58-mapgen.js`, `10-render.js`) ; formater domaine par domaine, en commit séparé.
- **Corrigé (3 décembre, WEB-014)** : le panneau du pion d'un monstre du bestiaire affiche ses attaques converties à Luparis, comme sa fiche.

### Relectures du 25 novembre (avis croisés Claude / Gemini / GPT / Perplexity)

| Sujet | État | Suite |
| --- | --- | --- |
| Fichier unique de ~420 Ko | **Fait** : CSS, règles et code séparés ; code lisible en 14 fichiers `src/js/` assemblés en `app.js` | Passer aux modules ES (imports explicites) domaine par domaine, en commençant par le multijoueur |
| Variables partagées entre domaines | Toujours une seule portée (comme avant le découpage) | À réduire au fil des modules ES ; règles de jeu en fonctions pures testables |
| Persistance dispersée | **Fait** : `lsGet`/`lsSet`, alerte en cas d'échec, version de schéma, sauvegarde complète 💾 | Couche « dépôt » pour brancher Firebase/Supabase sans toucher au reste |
| Données reçues ou sauvegardées | **Fait** : jets assainis (y compris restaurés), fiches des joueurs filtrées, miniatures limitées aux images ; import de sauvegarde validé (clés secrètes refusées, JSON et tailles vérifiés, bestiaire filtré, double clic pour remplacer) et cartes cassées refusées par `applyState` (WEB-014, 4 déc. 2026) | — |
| Outils Python | **Fait** : plus d'`exec`, CLI `argparse`, `build_world.py` unique, `requirements.txt`, Chrome configurable ; sorties identiques à l'octet près | Tests pytest des conversions SRD |
| Tests | **Fait** : `tests/smoke.py` (navigateur), `tools/validate_data.py`, CI GitHub | Tests unitaires des règles (coûts d'XP, dérivés de fiche) une fois extraites en fonctions pures |
| Images de la carte du monde | **Fait** : `world-lo.webp` 616 → 391 Ko sans perte visible ; HD chargée au premier zoom | — |
| Grilles en tableaux de tableaux | Correct (le dessin coûte bien plus que les données) | Tableaux typés avec la synchro multijoueur par différences |
| PeerJS chargé depuis unpkg | **Fait (4 décembre)** : version épinglée 1.5.4 avec empreinte d'intégrité (sha384, vérifiée sur le paquet npm) | — |
| Versions publiées | Une seule branche, pas d'étiquette | Étiqueter les versions jouées en séance (`v0.5`, …) |

Points des avis externes écartés : framework (React/Vue) inutile pour l'instant ; TypeScript/Vitest/ESLint prématurés avant les modules ES ; « JSON embarqués » et « images chargées au démarrage » ne correspondaient pas au code (déjà chargés à la demande) ; un aperçu de carte à 150 Ko n'est pas réaliste pour une image de 3840 px qui sert aussi d'affichage principal.

## 4. Fait récemment
- **WEB-017 (30 novembre)** : l'école du Creuset s'appelle désormais **Alchimie / Alchemy** (règles FR/EN, fiche, table, bestiaire, exports IA). Identifiant `creuset` conservé dans les sauvegardes et les données. Descriptions des sept écoles alignées sur la décision L-20261130-08, Creuset et Songes définis comme plans, aucune école n'en exige une autre, sorts combinés cités sans règle. Aucun coût ni affinité changé.
- **Fichiers pour les assistants IA (29 novembre)** : `https://luparis.fr/llms.txt` (format llms.txt) et `ai/` (règles FR/EN en Markdown, talents, monde, bestiaire converti en JSON), `robots.txt`, `sitemap.xml`, générés par `tools/build_ai.py` et vérifiés par la CI. Données publiques seulement. À venir : le lore (cosmologie, races, magie, factions) quand il sera dans le site (règles éditables §1.4 bis ou export LegendKeeper), avec une partie publique et une partie réservée au MJ qui ne sera jamais publiée.
- **Comptes en ligne, lot B (28 novembre)** : connexion Google (application Google publiée) et par lien e-mail ; site sur **luparis.fr** (OVH, DNSSEC) avec page `confidentialite.html` ; le propriétaire voit ★ devant son nom.
- **Lot A des comptes en ligne (28 novembre)** : base Supabase et règles de sécurité appliquées par la base (propriétaire seul créateur des campagnes, rôles par campagne, notes MJ réservées aux MJ de la campagne, un personnage dans une seule campagne, XP réservé au MJ), testées dans un vrai PostgreSQL (PGlite) à chaque envoi. Le projet Supabase de Fred est relié au dépôt : les migrations sont appliquées à chaque envoi sur `main`. Le propriétaire peut créer un personnage et l'attribuer à un joueur.
- **Notes de Fred du 27 novembre au soir** :
  - le drapeau du groupe sur la carte du monde est celui du MJ, envoyé à tous les joueurs (le bouton « Placer le groupe » est masqué chez eux) ;
  - carte de bataille plus nette : l'aquarelle est peinte à la résolution affichée (zoom × écran, par paliers, dans une limite de taille), bords des lavis plus francs, grain proportionnel à la case, travail limité à la zone de chaque lavis (plus rapide) ;
  - la galerie d'images de l'onglet Jeu ne montre plus les illustrations de lieux de la carte du monde ;
  - le repos court ne rend plus de Mana (aide-mémoire, règles et bouton de repos) ;
  - monstres à 6 caractéristiques comme les joueurs (ligne + colonne = case), ajustées au plus près des neuf valeurs D&D en privilégiant la colonne physique et les cases d'attaque ; attaques et Mana recalculés (`tools/srd_luparis.py`, `six_stats`, `refit`) ;
  - Discord : le bouton de test forçait le miroir du chat puis « Enregistrer » pouvait le couper ; la case est cochée par défaut et le test prévient si elle est décochée.
- **Multijoueur par différences (27 novembre)** : l'hôte envoie `tok` / `cells` / `ini` au lieu de l'état complet, numéros de révision par connexion, `resync` en secours (1 par 200 ms) ; 5 déplacements + 20 cases + 3 jets : 17 018 o → 8 500 o (−50 %) ; carte et pions identiques chez le joueur ; aquarelle reconstruite une fois pour 20 cases ; un joueur ne peut forger ni pion ni case ; 5 checks smoke dédiés.
- **Carte du monde : Vingeland et Batheolia échangent leurs places (27 novembre)** : Vingeland (scandinave) au nord, Batheolia (latine et gothique, très croyante) au sud ; les bourgs prennent les noms de leur nouveau pays, du plus grand au plus petit ; Krönnegard, Fort Ursa, Oxhendyr et Lagooncairn ne bougent pas et rejoignent Vingeland ; capitales Hjartvik (nord) et Sanctoria (sud, ancien site de Hjartvik) ; Tlanoxa, tenu par un dragon, devient indépendant ; les fiches de lieu suivent le nom de leur bourg. Correction reproductible dans `tools/world_data.py`. Frontières plus épaisses, avec un liseré clair.
- **Carte de bataille « Lavis & Aquarelle » (27 novembre)** : vue de dessus peinte (papier blanc, lavis par terrain, grille à la main, murs en pierres, toits, arbres modelés, tampons d'objets), peinte une fois puis réutilisée ; la vue isométrique est retirée. Maquette validée par Fred.
- **Fiches de lieu sur la carte du monde (27 novembre)** : villes et repères ont une description, un lien et une illustration (montrable aux joueurs) ; nouveau repère Temple / monastère.
- **Carte** : le pinceau recopie les pixels de la zone modifiée après rastérisation pour conserver le même lissage que le redessin complet.
- **Jets** : le MJ peut basculer ses jets en mode secret depuis le panneau flottant, quel que soit l’onglet actif.
- **Règle d'attaque (26 novembre)** : jet d'attaque = d20 + case de la Matrice, sans le Tier ; dégâts = Tier dés de l'arme ou de l'école + Tier (les sorts gagnent le + Tier) ; DD inchangé (8 + case + Tier). Les monstres suivent la même logique : toucher = modificateur seul, dégâts = Tier dés + Tier, DD = 8 + modificateur + Tier (bestiaire SRD reconverti).
- **Magie des monstres (26 novembre)** : les lanceurs de sorts du bestiaire (SRD) ont un répertoire Luparis — écoles, Tier par école, Mana et effets partagés (`tools/monster_magic.py`) ; la banshee du bestiaire de base a son attaque de sort innée ; la règle des sorts de monstre (toucher = Puissance mentale, dégâts = Tier d8 + Tier, DD = 8 + Puissance mentale + Tier) est vérifiée par `tools/validate_data.py` et `tests/smoke.py`.
- **Interface (26 novembre)** : bandeau latéral gauche (navigation, recherche, langue, unités, sauvegarde), repliable en icônes, barre compacte sur téléphone ; barre de la carte sur une ligne avec les presets ; placement rapide et aide repliés ; bestiaire compact (actions sur une ligne).
- **Onglet Jeu modulaire (26 novembre)** : grille de 12 colonnes, chaque carte du personnage est un module ; déplacement par le titre avec aperçu des autres modules, redimensionnement par le coin ; aucun module ne défile ; presets Table, Combat, Exploration, Préparation (le preset Fiche est retiré) ; « Personnaliser » montre ou masque les modules.
- **Chat (26 novembre)** : panneau de discussion flottant (à côté des jets), messages publics et chuchotements (les joueurs chuchotent au MJ, le MJ chuchote à un joueur) ; le fil alimente le compte rendu de séance ; miroir optionnel du chat public (et des jets publics) vers un salon Discord par webhook — réglage MJ, URL du webhook exclue des sauvegardes, chuchotements jamais envoyés.
- **Cartes unifiées (26 novembre)** : une structure et une couleur par famille, doublons retirés, options hors tier repliées, libellés traduits au changement de langue.
- **Vue isométrique 2:1 façon Dofus (26 novembre)** : vue par défaut, vue de dessus en option personnelle ; murs et objets devant un pion deviennent transparents.
- **Génération de cartes (26 novembre)** : souterrains creusés dans la roche, arbres en bosquets, plus d'éléments isolés, couvert et point haut garantis, étals décalés ; la nuit n'est plus une zone de ténèbres.
- Carte dessinée à partir d'une phrase (25 novembre) : champ « Décris la scène » dans la barre de la carte. Sans clé, mots-clés français et anglais (biomes, scènes, temple et bâtiments, « en ruines », « abandonné », objets, dangers, taille) ; avec une clé Gemini enregistrée dans le navigateur du MJ (⚙), l'IA écrit la recette. La clé n'est jamais exportée, même dans la sauvegarde 💾. Reste : d'autres générateurs (crypte, navire, grotte aménagée, camp militaire…), poser des monstres depuis la phrase.
- Bouclier réflexe (25 novembre) : réaction en Mana, +2 Esquive par point (Égide +3, et sur un allié). Simulation : rentable dès le niveau 10 (mages de 70 à 80 % de l'optimum), inutile au niveau 1 faute de Mana.
- Carte « Images » sur l'onglet Carte (25 novembre) : le MJ garde une galerie sur son ordinateur, montre une image aux joueurs (elle s'ouvre en grand chez eux), la masque d'un clic.

- **Performance de la carte** (novembre 2026)
  - Scène mise en cache avec marge hors écran : survol, déplacement, zoom et glisser de token sans redessin complet.
  - Tuiles du sol pré-rendues ; peinture du relief en redessin partiel ; zone de sélection en surcouche.
  - Bascule automatique en qualité allégée sur les PC lents (le réglage manuel a été retiré).
  - Sauvegarde différée (une écriture par geste, forcée à la fermeture de la page).
  - Bestiaire rendu à l'ouverture de l'onglet (page deux fois plus légère).
  - Carte du monde : déplacement en image, image HD chargée au premier zoom.
- **Sécurité multijoueur** : jets reçus des joueurs assainis ; un joueur n'agit que pour son personnage.
- **Structure** : code découpé et lisible (`src/js/`), CSS et règles séparés, outils Python reproductibles, tests navigateur et CI, sauvegarde complète exportable.
- **Interface** : barre d'outils contextuelle, aperçu avant placement (empreinte, rotation, hauteur), recherche universelle (Ctrl+K), fiche Personnage fixe en trois colonnes.
- **Jeu** : fiches de monstres depuis les tokens, zones d'effet (cercle, sphère, cône, ligne, cube), notes de séance du MJ, multijoueur de test.
- **Règles v0.5** : six stats, talents, pactes, équilibrage par simulations.
- **Bestiaire** : fiches de monstres minimalistes converties aux règles Luparis (EN/FR), dragons chaotiques neutres, souffles à recharge choisie (1 à 3 tours).
- **Carte du monde** : style atlas à plat, rendu en image.
