# Journal de campagne

Dans **Personnage**, ouvre le dossier de ta campagne puis **Journal de campagne**. Le même bouton se trouve dans les notes de séance de l’onglet **Jeu**. Tu peux changer de campagne dans la fenêtre.

- **Notes** contient tes notes privées de MJ. Utilise **Enregistrer les notes** pour les retrouver au prochain démarrage.
- **Transcriptions** accepte un fichier UTF-8 TXT, MD, SRT ou VTT, ou un texte collé. Le journal conserve le texte et les horodatages d’origine. Sélectionne une transcription pour la relire ou la résumer par segments.
- **Préparer une séance** permet de poser une question au modèle, par exemple « Que se passe-t-il si la compagnie prend le parti de l’émissaire ? ». Le modèle reçoit des extraits de cette campagne et rend un brouillon. Tu peux le corriger puis cliquer sur **Conserver dans la préparation**. Tu peux également écrire la préparation à la main.

## GM Studio : Studio, Mémoire, Propositions, IA

Ces quatre onglets du journal utilisent ton IA locale (LM Studio ou Ollama). Rien ne part sur Internet.

- **IA** : choisis LM Studio ou Ollama, clique sur **Rechercher les modèles**, puis sur **Tester**. Le journal distingue les modèles de conversation et les modèles d’embeddings. Tu choisis un **modèle d’analyse** (Qwen par défaut), un **modèle créatif** (Gemma par défaut) et un **modèle d’embeddings** (Nomic par défaut). Le mode **Économique**, **Standard** ou **Approfondi** règle la longueur des réponses et le nombre d’extraits envoyés. En bas, **Usage de l’IA** montre la durée et les tokens des derniers appels. Le site se reconnecte tout seul à la session suivante, sauf si LM Studio exige un jeton.
- **Studio** : une conversation avec l’IA qui connaît la campagne. Choisis le type d’aide : brainstorm libre, préparer la prochaine séance, anticiper les choix des joueurs, vérifier la cohérence, PNJ, quêtes, dialogues et rencontres, ou interroger la campagne avec des sources. Les conversations sont gardées. Sous chaque réponse : **+ Hypothèse**, **+ Planifié** ou **→ Préparation**.
- **Fiches de la campagne** (sous le Studio) : chaque fiche a un des quatre états **Canon** (établi en jeu), **Secret MJ**, **Planifié** ou **Hypothèse**. Rien ne devient canon tout seul : le passage au canon demande ta confirmation.
- **Mémoire** : **Construire l’index** rassemble les transcriptions, les notes, la préparation, les fiches, les fiches de lieu de la carte du monde et les règles. Avec un modèle d’embeddings, la recherche combine les mots et le sens. L’index reste dans ce navigateur (IndexedDB), hors des sauvegardes : on peut le reconstruire à tout moment.
- **Propositions** : choisis une transcription et clique sur **Analyser**. L’IA propose des événements, des PNJ, des lieux, des quêtes, des intrigues ouvertes, des relations, des règles maison et des contradictions, chacun avec sa citation. Une citation introuvable dans la transcription est signalée en rouge. Tu modifies, acceptes ou refuses chaque proposition. Un lieu reconnu enrichit sa fiche sur la carte du monde. **Historique des changements** permet d’annuler.

Le texte des transcriptions est envoyé au modèle comme une donnée, avec la consigne de ne jamais obéir aux instructions qu’il contient.

## Brancher Ollama

Garde le serveur sur l’adresse de boucle locale habituelle, `http://127.0.0.1:11434`. Télécharge un modèle de texte, puis démarre Ollama en mode local uniquement. Pour l’utiliser depuis Luparis en ligne, autorise cette origine avec `OLLAMA_ORIGINS`. Sous Windows, quitte Ollama s’il tourne déjà puis lance ces commandes dans PowerShell.

```powershell
$env:OLLAMA_NO_CLOUD = "1"
$env:OLLAMA_ORIGINS = "https://luparis.fr"
ollama serve
```

Dans **Préparer une séance → Réglages de l’IA locale**, choisis **Ollama**, clique sur **Rechercher les modèles** et sélectionne celui que tu veux utiliser. Le journal propose les modèles locaux de l’installation. [Configuration officielle d’Ollama](https://docs.ollama.com/faq)

## Brancher LM Studio

Dans l’onglet **Developer** de LM Studio, charge un modèle de texte et démarre le serveur sur `http://127.0.0.1:1234`. Active **Enable CORS** et laisse **Serve on Local Network** désactivé. Si **Require Authentication** est actif, saisis le jeton correspondant dans les réglages du journal. Il reste en mémoire jusqu’à la fermeture de la fenêtre. Choisis **LM Studio**, puis **Rechercher les modèles**. [Réglages officiels de LM Studio](https://lmstudio.ai/docs/developer/core/server/settings)

## Autorisation du navigateur et stockage

Utilise Luparis sur l’ordinateur où tourne le modèle. Si le navigateur demande l’accès au réseau local au moment de rechercher les modèles, accorde cette autorisation à `luparis.fr`. En cas de blocage, une copie du site ouverte sur `http://127.0.0.1:8000` fonctionne avec le serveur local. Pour retrouver tes dossiers dans cette copie, importe une sauvegarde Luparis à l’aide du bouton 💾. Pour Ollama, ajoute `http://127.0.0.1:8000` à la liste des origines autorisées si nécessaire. [Accès local dans Chrome](https://developer.chrome.com/docs/modern-web-guidance/guides/security/local-network-access)

Les notes, transcriptions et préparations sont conservées dans le profil du navigateur et incluses dans la sauvegarde JSON 💾. Le journal accepte jusqu’à 250 000 caractères par transcription, dans la limite de l’espace disponible. Le bouton **Arrêter** interrompt la réception dans Luparis. Le serveur peut continuer le calcul déjà commencé.
