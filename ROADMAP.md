# Feuille de route — Luparis

Mise à jour : 28 novembre 2026. Ce fichier suit ce qui est fait, ce qui vient ensuite et la dette technique repérée à la relecture.

Principe d'interface retenu : **sobre et minimaliste, sans défilement pour trouver l'utile**. Un bandeau latéral gauche porte la navigation et les réglages. L'onglet **Jeu** est l'écran de partie : une grille de modules (carte, personnage, matrice, chaque carte, initiative, pion, repères, images, notes) que chacun dispose à sa guise, avec des presets. L'onglet **Personnage** est une fiche fixe qui sert à monter de niveau.

**Pour les IA qui reprennent le projet : lire `AGENTS.md` avant tout changement.** Il liste les fondamentaux qui ne doivent pas disparaître.

---

## 0. Règles : chantier en cours (avant le reste)

### 0.1 Équilibrage des personnages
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

### 0.2 Maîtrise façon Daggerheart (décidé le 25 novembre, chiffres à valider)
- **Décidé :** la **Maîtrise** donne le nombre de dés de dégâts, pour les armes comme pour la magie.
  - Une partie vient du niveau, gratuitement : 1 au niveau 1, 2 au 5, 3 au 10, 4 au 15, 5 au 20.
  - Le reste s'achète en XP, jusqu'à +5 au niveau 20, soit 10 dés au maximum.
- **Décidé :** les écoles de magie et les familles d'armes coûtent moins cher et gardent leurs passifs. Se spécialiser garde de vrais avantages : budget d'effets plus haut, passifs, affinité.
- **Décidé (25 novembre) : Luparis reste sans classes.** Tous les effets (dégâts, soin, protection, tank, contrôle, renfort, affaiblissement, placement, invocation) sont ouverts à toutes les écoles au même prix ; le récit dit comment chacune s'y prend. Chaque école garde un seul petit plus.
  - **Fait :** toutes les écoles lancent le d8 ; l'affinité de l'Afflux devient « ignore 2 points d'armure ».
  - **À écrire (v0.6) :** compléter le menu commun (renfort, affaiblissement, invocation, protection sur soi), et revoir les petits plus : Égide, une case absorbée de plus ; Creuset, une case soignée de plus ; Horizon, Déport gratuit et téléportation ; Mirage, une cible de contrôle de plus ; Harmonie, un allié de plus sur les effets d'aide ; Eidolon, voir les fils et malédictions qui durent d'elles-mêmes.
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

### 0.4 Guilde des Aventuriers — documentée dans les règles FR/EN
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

### 1.1 Rôles MJ / joueur / spectateur — fait le 25 novembre
- Le joueur choisit son nom et son rôle (joueur ou spectateur) en rejoignant ; le MJ voit la liste, change un rôle ou retire quelqu'un.
- L'hôte filtre ce qu'il envoie : rien de ce qui est caché, aucun chiffre de monstre (Esquive, seuils, cases, notes), seulement « indemne / blessé / à terre ». Jets secrets du MJ en option.
- Outil 👁 Cacher (MJ) : token, objet, repère, danger ou zone ; le MJ le voit en transparence.
- Spectateur : lecture seule (ni jet, ni déplacement, ni personnage).
- Reste : brouillard de guerre (zones de carte non révélées).

### 1.2 Multijoueur fiable
- **Fait (27 novembre) : envoyer des différences, pas l'état complet.** L'hôte compare la vue envoyée (copie profonde — la vue contient des références vivantes aux pions) avec la vue actuelle et n'envoie que : `tok` (un pion par id, position, PV, états), `cells` (listes de `[[x, y, h, f], …]`, regroupées par le débounce de 200 ms de la sauvegarde), `ini` (ordre d'initiative). Chaque message porte un numéro de révision par connexion ; un joueur qui détecte un trou demande un `resync` (état complet à lui seul, au plus un par 200 ms). L'état complet ne part plus qu'à la connexion, en secours, et quand une donnée non ciblée change. Les jets et le chat gardent leurs propres messages. Objets, zones, gabarits, biome, taille de carte, personnages, dossiers, bestiaire et rolls voyagent encore en état complet (rolls : flux inchangé par décision du 27 novembre). Mesure (1 MJ + 1 joueur, 5 déplacements + 20 cases + 3 jets) : avant, 9 messages de 17 018 o, tous des états complets (un état seul pèse 2 027 o) ; après, 9 messages de 8 500 o — 4 `tok` de 86 o, 1 `cells` de 274 o, 4 états complets (3 jets + le premier push après l'arrivée du joueur). 20 cases peintes reconstruisent l'aquarelle du joueur une fois, pas 20 fois. Un joueur ne peut forger ni pion ni case (l'hôte fait foi).
  - **Corrigé** : l'état complet envoyé à l'arrivée ou lors d'une resynchronisation initialise la référence des envois suivants. Si une modification attend encore d'être envoyée, les joueurs déjà présents la reçoivent avant le changement de référence. Le premier déplacement après l'arrivée envoie ainsi un delta.
- Curseurs et sélections des autres participants (couleur par joueur, envoi limité à ~15 fois par seconde).
- ~~Reconnexion automatique~~ fait le 25 novembre : le joueur réessaie seul et reprend son personnage ; si le MJ recharge sa page, la partie se rouvre avec le même code.
- Conflits d'édition : l'hôte fait foi ; chaque objet porte une révision, la plus récente validée par l'hôte gagne ; verrou léger pendant qu'un token est tenu.
- Identité des joueurs : aujourd'hui un joueur se déclare sur un personnage. Lier la connexion à un personnage (fait en partie) puis à un compte : voir §1.4.

### 1.3 Onglet Campagne
- **Disponible dans les dossiers de l’onglet Personnage et depuis les notes de séance** : fenêtre privée par campagne avec notes du MJ, import de transcriptions et préparation. [Mode d’emploi](docs/journal-campagne.md)
- Préparation de séance (fil, scènes prévues, PNJ, rencontres prêtes à poser sur la carte).
- Journal des séances : retour de séance, import de la transcription de la séance 10.
  - **Fait (26 novembre) :** le fil du chat de partie est désormais inclus automatiquement dans le compte rendu de séance (messages publics et chuchotements, horodatés).
- Brainstorm assisté par IA (accroches, PNJ, conséquences des choix des joueurs).
- Regroupe l'XP de campagne et l'historique des notes de séance déjà existants.

### 1.3 bis GM Studio — moteur IA Local First (premier parcours intégré)

**Objectif :** intégrer à l'onglet Campagne un copilote MJ qui analyse les transcripts, retrouve le lore pertinent, accompagne le brainstorm et prépare plusieurs suites possibles des séances. Le MJ conserve la décision finale ; une hypothèse ne devient jamais canon automatiquement.

**Disponible dans le journal de campagne.** Ollama et LM Studio en boucle locale, découverte des modèles, génération en flux et arrêt côté navigateur. Le journal importe le texte TXT/MD/SRT/VTT, résume par segments avec des repères de source et sélectionne des extraits de la campagne pour le brainstorm. Un brouillon peut être corrigé et ajouté à la préparation par le MJ. Les données sont dans le navigateur et sa sauvegarde JSON. Le wiki, la mémoire vectorielle, la reprise des traitements, l’audio et la synchronisation restent à faire.

**Architecture :** conserver le site statique GitHub Pages, le JavaScript existant, Supabase et le fonctionnement sans compte. Étendre les fournisseurs IA existants avec LM Studio (API compatible OpenAI, URL locale configurable, port 1234 par défaut, découverte des modèles et test de connexion). Prévoir un service compagnon local facultatif pour la transcription, l'indexation et les traitements longs. Vérifier HTTPS vers loopback, CORS et permissions réseau des navigateurs sur luparis.fr ; si nécessaire, utiliser un pont local authentifié limité aux origines autorisées. Ne jamais exposer directement LM Studio sur Internet ni accepter des URL arbitraires côté serveur. Aucun basculement cloud sans accord explicite du MJ. Les clés restent dans le navigateur, hors sauvegardes et Supabase.

**Prototype isolé (`tools/gm_studio.py`, fusionné le 28 novembre, facultatif) :** compagnon HTTP loopback, sélection LM Studio, import texte, analyse hiérarchique, recherche lexicale et brainstorm, validation manuelle et export local. Voir `tools/GM_STUDIO.md`. Ce prototype ne valide aucun lot complet : intégration au site, RLS, index vectoriel, audio, streaming, reprise, historique et tests sur la machine restent à faire.

**Fait dans le site le 28 novembre (Claude, `src/js/61-local-ai.js` et `src/js/64-gm-studio.js`, testé contre `tests/fake_lmstudio.py`) :** connecteur commun LM Studio/Ollama (modèles de conversation et d'embeddings séparés, un modèle par tâche, modes économique/standard/approfondi, reconnexion, réponses en flux, arrêt, réponses de « raisonnement » vides expliquées) utilisé aussi en premier par la génération de cartes ; onglets Studio (conversations gardées, six types d'aide), Fiches en quatre états (canon seulement après confirmation du MJ), Mémoire (index local IndexedDB, recherche BM25 + vecteurs), Propositions (extraction depuis une transcription, citations vérifiées, avant/après, acceptation/refus, historique et annulation), Usage de l'IA. **Reste** : audio (Faster-Whisper, diarisation), service compagnon et script `Start-LuparisAI.ps1`, mesures sur la machine de Fred, synchronisation Supabase (lot F), wiki PNJ/factions/chronologie dédiés, onglet Campagne.

**Lots proposés (après les fondations de l'onglet Campagne, sans bloquer le chantier des règles) :**

- [~] **AI-1 (site fait le 28 novembre ; reste : chargement/déchargement des modèles) — Connecteur LM Studio :** réglages fournisseur/modèle/URL, test de disponibilité, streaming, annulation, erreurs claires, repli manuel vers les fournisseurs existants. Compatibilité avec la génération de cartes sans remplacer ses comportements actuels.
- [ ] **AI-2 — Journal et transcripts :** import TXT/MD/SRT/VTT, notamment la séance 10 ; conservation du texte source, horodatage, identification/correction des intervenants ; import audio facultatif avec consentement des joueurs et Faster-Whisper local. Découpage en segments, traitements reprenables, progression visible.
- [~] **AI-3 (site fait le 28 novembre (index local) ; reste : BGE-M3 à comparer, résumés hiérarchiques par chapitre, synchronisation) — Mémoire narrative :** résumés hiérarchiques, extraction structurée des événements, PNJ, lieux, quêtes, relations et intrigues ouvertes ; sources renvoyant aux extraits du transcript ; recherche lexicale et sémantique (embeddings locaux BGE-M3 à tester, pgvector/Supabase ou index local selon contraintes). Cloisonnement par campagne et rôle MJ, RLS pour les données synchronisées, aucune note secrète dans les flux joueurs.
- [~] **AI-4 (fait le 28 novembre dans le journal) — Brainstorm et anticipation :** chat contextualisé sur le lore et les séances, choix de modèles, propositions de scènes, dialogues, rencontres, embranchements selon les décisions des joueurs, conséquences et incohérences. Séparer explicitement canon, secret MJ, planifié et hypothèse ; conserver les sources et signaler les incertitudes.
- [~] **AI-5 (fait le 28 novembre pour les fiches et les fiches de lieu ; reste : PNJ, quêtes et chronologie dans des écrans dédiés) — Intégration validée :** éditeur des prochaines séances, propositions de modifications du journal, des PNJ, lieux, quêtes et lore existant ; aperçu des différences, acceptation/refus/édition par le MJ, historique et annulation. Pas d'écriture autonome ni de publication aux joueurs.
- [~] **AI-6 (usage fait le 28 novembre ; reste : GPU/VRAM via le compagnon, budgets cloud, script Windows) — Exploitation :** tableau de bord d'usage (temps, tokens, mémoire GPU, coûts cloud estimés), budgets plafonnés pour les API facultatives, contexte borné, cache, file de tâches ; documentation Windows et tests FR/EN, hors ligne, permissions, erreurs de connexion, absence de fuite des secrets, import et validation des propositions. Respecter les contrôles d'AGENTS.md.

**Cible matérielle locale (configuration à tester) :** GPU principal d'environ 24 Go de VRAM pour un modèle instruct quantifié 20–30B, GPU secondaire d'environ 8 Go pour Faster-Whisper et embeddings, 32 Go de RAM. Commencer à 16k tokens de contexte et mesurer avant d'augmenter ; tester la qualité en français et la fidélité aux transcripts. Les deux VRAM ne forment pas automatiquement une mémoire unifiée. Modèles interchangeables ; aucune API payante requise pour le parcours local. Ne pas publier les détails privés de la machine, les transcripts ni les secrets de campagne dans le dépôt public.

**Critère de réussite MVP :** depuis l'onglet Campagne, le MJ sélectionne LM Studio, importe un transcript, obtient un résumé sourcé et discute de la prochaine séance ; il peut sauvegarder les propositions qu'il valide, sans exposer ses notes aux joueurs et sans appel cloud implicite.

### 1.4 Comptes, campagnes et rôles en ligne (Supabase) — décidé le 28 novembre, découpé en lots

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
| **D. Personnages en ligne** | La création et l'édition des fiches écrivent dans `characters` quand on est connecté (débounce, `rev` pour les conflits, avertissement si la fiche a changé ailleurs). Liste « Mes personnages ». Choix de la campagne du personnage, parmi celles dont le joueur est membre (une seule à la fois). | B, A | `35-character.js`, `05-cloud.js` |
| **E. Gestion des campagnes (propriétaire)** | Écran réservé à Fred : créer, renommer, archiver une campagne ; inviter un joueur (par e-mail ou par lien) ; donner ou retirer le rôle MJ ; voir les personnages rattachés. Invisible pour les autres comptes (et refusé par la base de toute façon). | A, B | nouveau panneau (onglet Campagne), `05-cloud.js` |
| **F. État de partie par campagne** | Choisir la campagne active ; charger et enregistrer `campaign_state` (carte, pions, initiative…) et, pour un MJ, `gm_notes`. Remplace `luparis-table-state` / `luparis-maps` / notes de séance quand on est connecté. Le MJ de la campagne lance la séance multijoueur comme aujourd'hui (l'hôte reste la vérité pendant la séance, Supabase garde l'état entre les séances). | B, D, E | `60-session-multiplayer.js` (chargement/sauvegarde seulement), `05-cloud.js` |
| **G. Reprise des données de Fred** | Un bouton (propriétaire uniquement) qui envoie ses données locales actuelles (personnages, notes, cartes, sessions) dans sa campagne principale, avec un aperçu avant envoi et une sauvegarde JSON locale juste avant. Une seule fois, relançable sans doublon. | E, F | `05-cloud.js`, sauvegarde (`bkCollect`) |
| **H. Réveil du projet gratuit** — **fait** (`.github/workflows/supabase-keepalive.yml` : ping quotidien sur la RPC publique `public.ping()` avec la clé publiable, sans aucun secret) | Action GitHub planifiée (une fois par jour) qui fait une petite lecture publique sur Supabase pour éviter la mise en pause après 7 jours sans activité. Aucune clé secrète : la clé `anon` suffit. | A | `.github/workflows/supabase-keepalive.yml` |
| **I. Tests et documentation** | Tests smoke avec un faux client Supabase (pas de réseau en CI) : connexion simulée, fiches enregistrées, notes MJ invisibles pour un joueur, un personnage dans une seule campagne. `AGENTS.md` : règles ci-dessus dans « Fundamentals ». Règles du site : page « Comptes et campagnes ». | au fil des lots | `tests/smoke.py`, `AGENTS.md`, `rules/` |

**En parallèle sans se gêner** : A, puis B ; ensuite C, D, E et H en même temps (fichiers différents) ; F après D et E ; G en dernier. I avance avec chaque lot.

**Ce que Fred fait lui-même (une fois)** : créer le projet Supabase (offre gratuite), y coller `supabase/migrations/`, activer la connexion Google, se mettre dans `owners`, puis donner l'URL du projet et la clé `anon` (pas la clé `service_role`, qui ne quitte jamais le tableau de bord Supabase).

### 1.4 bis Règles modifiables par le propriétaire seul — demandé par Fred le 28 novembre, à peaufiner

**But** : Fred modifie les règles depuis le site, sans passer par une IA ni par le code. Lui seul peut le faire ; tout le monde lit la version à jour.

**Principe proposé** (à valider avec Fred avant de commencer) :
- Une table `rules_pages` dans Supabase (nouvelle migration) : `lang` (fr/en), `slug` (section), `body` (texte en Markdown simple ou HTML nettoyé), `rev`, `updated_at`, `updated_by`. **Lecture pour tous**, y compris sans compte. **Écriture réservée au propriétaire** (`is_owner()`), imposée par la base (RLS).
- Une table `rules_history` : chaque enregistrement garde l'ancienne version, pour revenir en arrière.
- Le site affiche la version en ligne si elle existe, et sinon les pages actuelles `rules/fr.html` et `rules/en.html` (le site marche toujours hors ligne et sans compte).
- Dans l'onglet Règles, un bouton « Modifier » visible seulement par le propriétaire : édition section par section, aperçu, enregistrement, historique.
- Les « règles maison » décidées en séance (voir le journal de séance, si Fred le valide) peuvent être proposées ici, puis acceptées par Fred.

**Lots** : A′ migration + tests RLS (`tests/supabase/rls.test.mjs`) ; B′ affichage de la version en ligne avec repli sur les fichiers ; C′ éditeur réservé au propriétaire avec historique ; D′ reprise des pages actuelles dans la base (une fois, par Fred).

**Points à trancher avec Fred** : format d'édition (texte simple avec titres, ou éditeur visuel) ; garder les deux langues synchronisées (traduction proposée par l'IA, à valider) ; les tableaux (dégâts, repos) restent-ils éditables ?

### 1.5 Google Drive
- Mettre à jour les documents de règles et de lore sur Drive depuis le site (export des règles, des fiches, des notes de séance).

---

## 2. Améliorations prévues (sans ordre strict)

- **Grille de l'onglet Jeu (demande de Fred, 28 novembre)** : passer la grille de placement des modules de 12 colonnes à **5 colonnes**, avec des **cellules carrées** (aujourd'hui des rangées de 8 px). Points à reprendre : `GL[key]=[c,r,w,h]` et les presets (`gBuild`, `PLAY_PRESETS`), le redimensionnement, `gGrow`/`gFit` (rien ne doit défiler), et la conversion des dispositions déjà enregistrées (`luparis-play-grid-v1` → nouvelle version) pour que personne ne perde la sienne.

- **Séparer la carte de bataille et la fiche de personnage (demande de Fred, 29 novembre)** : les joueurs mettent de toute façon la carte sur un second écran. Ce que veut Fred :
  - **Un onglet dédié à la carte**, à côté de Jeu et Fiche : la carte de bataille seule, en pleine page, interactive (déplacer son pion, mesurer, cibler, outils du MJ pour le MJ). L'onglet Jeu garde la fiche, les jets, le chat et la main de cartes ; son module carte devient facultatif (masqué par défaut dans les presets, lien avec la grille à 5 colonnes ci-dessus).
  - **Un bouton pour ouvrir cette carte en fenêtre autonome** (« stand-alone »), à poser sur le second écran ; elle reste interactive, contrairement à l'ancien affichage de table.
  - Partir de l'ancien affichage de table (`TABLE_DISPLAY`, `gDisplayBoot` dans `57-layout.js`), qui ne fait que regarder la carte par `postMessage`.
  - Synchroniser les fenêtres du même joueur par `BroadcastChannel` (même navigateur) : jets lancés depuis la fiche → visibles sur la carte, pion sélectionné sur la carte → fiche du personnage concerné. Une seule connexion multijoueur, tenue par la fenêtre principale ; la fenêtre autonome lui envoie ses actions.
  - Fermer la fenêtre autonome ne perd rien : la carte reste dans son onglet.
  - Côté MJ : même option, utile pour projeter la carte aux joueurs autour de la table pendant que le MJ garde ses outils.

- **Carte de bataille**
  - Logique de génération par l'IA : pas encore retravaillée (noté le 27 novembre, à reprendre).
  - Brouillard de guerre (calque d'ombre, révélé au pinceau par le MJ puis par la vision des héros) et crayon d'annotation partagé : prévus avec le style aquarelle, pas encore faits.
  - Aquarelle : berges et routes vraiment sinueuses (aujourd'hui elles suivent encore les cases), murs effondrés en pierres éparses, courbes de niveau pour le relief, et une construction plus rapide des grandes cartes (≈ 2 s en 64×64).
  - Retirer le code mort de la vue isométrique (`ISO()`, `pickIso`, `fadeCells`, faces latérales).
  - Bâtiments des scènes Taverne et Village : intérieurs, portes vers la rue (aujourd'hui des blocs pleins).
  - Roche des souterrains : relief et teinte variés au lieu d'une masse uniforme ; rendre les murs plus bas loin des salles.
  - Vue isométrique : silhouette des pions cachés en plus de la transparence ; option pour baisser tous les murs (façon jeux de tactique).
  - Effets animés (feu, brouillard) : précalculer les sprites et n'animer que la partie visible.
  - Peindre le relief au pinceau : déjà en redessin partiel ; faire de même pour la zone rectangulaire au relâchement.
  - Lignes de vue / brouillard de guerre révélé par les tokens joueurs.
  - Mesure de zone : afficher les cibles touchées directement sur les tokens.
- **Personnage** : historique de progression (achats d'XP datés), annulation d'un achat.
- **Bestiaire** : rencontres prêtes (groupes de monstres) à glisser sur la carte, calcul de difficulté.
- **Carte du monde** : trajets du groupe, calendrier, liens vers les cartes de ville.
- **Accessibilité** : contraste du mode sombre, navigation clavier complète sur la carte.

---

## 3. Dette technique

### Relecture du 26 novembre (Claude)
- **Corrigé** : code mort de l'ancienne main de cartes (repli au clic, glisser pour réordonner, `hSaveOrder`, boutons `hfold`/`hmv`) retiré de `40-table.js` ; règle CSS associée retirée.
- **Corrigé** : `fadeCells` parcourait tous les objets pour chaque case testée ; un ensemble est construit une fois par dessin.
- **Corrigé** : la zone de redessin partiel était trop juste en vue isométrique (arbres et statues dépassaient) ; marges élargies.
- **Corrigé** : l'aperçu de bâtiment dessinait une seule arête verticale en isométrique ; il en dessine trois.
- **Corrigé** : les joueurs perdaient les presets de l'onglet Jeu et le choix de vue (règle CSS `mp-player` trop large).
- **À surveiller** : deux projections (iso / dessus) partagent les mêmes fonctions (`scr`, `tileQuad`, `tilePoint`, `pick`) ; tout nouveau dessin doit passer par elles, jamais par des calculs `TW / 2` ou `TW / 4` en dur.
- **À surveiller** : `57-layout.js` réécrit `renderHand` et `renderTok` ; une IA qui modifie ces fonctions doit garder les modules `data-gk` (sinon la grille perd ses cartes).
- **À surveiller** : le test « partial redraw matches a full redraw » échoue rarement d'un pixel en vue isométrique (anticrénelage au bord de la zone redessinée) ; il passe en relançant. Piste : arrondir la zone redessinée aux pixels entiers.
- **À faire** : `makeReorder` (50-ui) ne sert plus qu'au panneau latéral de l'onglet Monde ; l'ancienne clé `luparis-play-layout-v1` reste dans les navigateurs, sans effet.
- **À faire** : plusieurs fichiers écrits par d'autres agents ne sont pas formatés par Prettier (lignes très longues dans `57-layout.js` d'origine, `58-mapgen.js`, `10-render.js`) ; formater domaine par domaine, en commit séparé.
- **À faire** (repéré le 26 novembre, port de la magie des monstres) : le panneau du pion d'un monstre SRD (sur la carte) affiche encore le texte brut du SRD et des attaques aux valeurs D&D (`noT` / `monAtk`), alors que la fiche du monstre affiche la version convertie Luparis ; unifier les deux affichages (le panneau du pion doit montrer la conversion, comme la fiche).

### Relectures du 25 novembre (avis croisés Claude / Gemini / GPT / Perplexity)

| Sujet | État | Suite |
| --- | --- | --- |
| Fichier unique de ~420 Ko | **Fait** : CSS, règles et code séparés ; code lisible en 14 fichiers `src/js/` assemblés en `app.js` | Passer aux modules ES (imports explicites) domaine par domaine, en commençant par le multijoueur |
| Variables partagées entre domaines | Toujours une seule portée (comme avant le découpage) | À réduire au fil des modules ES ; règles de jeu en fonctions pures testables |
| Persistance dispersée | **Fait** : `lsGet`/`lsSet`, alerte en cas d'échec, version de schéma, sauvegarde complète 💾 | Couche « dépôt » pour brancher Firebase/Supabase sans toucher au reste |
| Données reçues ou sauvegardées | **Fait** : jets assainis (y compris restaurés), fiches des joueurs filtrées, miniatures limitées aux images | Étendre la validation à l'import de cartes et de bestiaire |
| Outils Python | **Fait** : plus d'`exec`, CLI `argparse`, `build_world.py` unique, `requirements.txt`, Chrome configurable ; sorties identiques à l'octet près | Tests pytest des conversions SRD |
| Tests | **Fait** : `tests/smoke.py` (navigateur), `tools/validate_data.py`, CI GitHub | Tests unitaires des règles (coûts d'XP, dérivés de fiche) une fois extraites en fonctions pures |
| Images de la carte du monde | **Fait** : `world-lo.webp` 616 → 391 Ko sans perte visible ; HD chargée au premier zoom | — |
| Grilles en tableaux de tableaux | Correct (le dessin coûte bien plus que les données) | Tableaux typés avec la synchro multijoueur par différences |
| PeerJS chargé depuis unpkg | Version épinglée 1.5.4 | Empreinte d'intégrité ou fichier hébergé |
| Versions publiées | Une seule branche, pas d'étiquette | Étiqueter les versions jouées en séance (`v0.5`, …) |

Points des avis externes écartés : framework (React/Vue) inutile pour l'instant ; TypeScript/Vitest/ESLint prématurés avant les modules ES ; « JSON embarqués » et « images chargées au démarrage » ne correspondaient pas au code (déjà chargés à la demande) ; un aperçu de carte à 150 Ko n'est pas réaliste pour une image de 3840 px qui sert aussi d'affichage principal.

## 4. Fait récemment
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
