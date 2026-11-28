# GM Studio local — prototype

Ce premier parcours est isolé du site public : il tourne sur le PC du MJ, sur l'interface de boucle locale uniquement. Il ne modifie aucune donnée Supabase et ne publie rien aux joueurs.

## Installation (Windows)

1. Dans LM Studio, charger un modèle instruct quantifié (commencer par un modèle adapté à 24 Go de VRAM et un contexte de 16 384 tokens).
2. Démarrer le serveur API sur 127.0.0.1:1234. Laisser l'accès réseau désactivé.
3. Dans le clone du dépôt, basculer sur la branche du prototype :
   ```powershell
   git fetch origin
   git switch --track origin/feat/gm-studio-local
   py -3 tools/gm_studio.py
   ```
   Si la branche existe déjà localement, utiliser `git switch feat/gm-studio-local`.
4. Ouvrir http://127.0.0.1:8766/ dans le navigateur du MJ.
5. Si LM Studio exige un token, le saisir dans le champ prévu ; cliquer sur le test de connexion et sélectionner le modèle.
6. Créer une campagne locale par identifiant, importer un transcript ou du lore, puis lancer l'analyse ou le brainstorming. Relire les propositions avant de les enregistrer.

Aucun paquet Python externe n'est requis. Modifier les ports si nécessaire avec `--port` et `--lm-port`. Ne jamais exposer ces ports sur Internet.

## Périmètre

- Import texte TXT/MD/SRT/VTT (conservation du texte, pas de parsing spécialisé ni diarisation).
- Analyse par segments et consolidation hiérarchique ; références de source et offsets de caractères demandés au modèle (à vérifier manuellement).
- Recherche lexicale simple dans les sources et les notes, limitée à six extraits ; ce n'est pas encore une recherche vectorielle.
- Brainstorming, brouillons modifiables, classification hypothèse/planifié/secret/canon, validation explicite du canon.
- Stockage par campagne dans localStorage, export JSON manuel, suppression des sources et notes. Pas de compte, sauvegarde distante, chiffrement ou import de sauvegarde à ce stade.

Le token reste en mémoire de la page et n'est pas conservé dans les données ni exporté. Le serveur HTTP refuse les origines étrangères, valide le Host, contacte uniquement LM Studio en loopback sans proxy ni redirection et ne propose aucun fournisseur cloud. Ne pas utiliser sur un navigateur ou ordinateur partagé ; le stockage local n'est pas un mécanisme d'autorisation. Ne pas placer les exports de campagnes dans le dépôt public. Obtenir le consentement des joueurs avant toute transcription.

L'arrêt interrompt le traitement côté navigateur, mais ne garantit pas l'annulation d'une inférence déjà reçue par LM Studio. Les réponses peuvent contenir des erreurs ou des références inventées : vérifier les extraits originaux avant validation. Les longs traitements ne sont pas encore repris après une fermeture de page.

## Tests et suite

- `py -3 -m unittest discover -s tests -p test_gm_studio.py` : tests de sécurité et du contrat HTTP du compagnon, sans modèle.
- Tester manuellement sous Windows la connexion à LM Studio, les imports français, les longues séances et la mémoire GPU.
- Intégration à l'onglet Campagne et aux fournisseurs IA actuels, RLS Supabase, index vectoriel, transcription Faster-Whisper, diarisation, streaming, reprise des tâches, historique/annulation et modifications contrôlées du wiki restent à réaliser selon ROADMAP §1.3 bis.
- Avant fusion : exécuter l'ensemble des contrôles AGENTS.md, revue du code et vérification desktop/mobile. Aucun déploiement production par cette branche.
