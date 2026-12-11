# Archives

Fichiers retirés du site mais gardés pour mémoire. Rien ici n'est chargé par le site, lancé par les tests ou vérifié par la CI. Ne pas les modifier : s'il faut reprendre une idée, la recopier dans `src/` ou `tools/` et l'y tester.

| Dossier | Ce que c'était | Pourquoi archivé |
| --- | --- | --- |
| `gm-studio-prototype/` | Premier Studio MJ en Python (`gm_studio.py`, page `gm_studio.html`, sa notice et son test), lancé à part sur le PC du MJ (branche `feat/gm-studio-local`, 28 novembre 2026) | Remplacé par le Studio MJ du site (`src/js/64-gm-studio.js`, dans le journal de campagne) qui parle directement à LM Studio ou Ollama (`src/js/61-local-ai.js`) ; plus rien ne l'appelait |
| `docs/layout-presets.md` | Description des dispositions de l'ancien onglet Jeu (carte dans la grille, preset Préparation) | L'onglet Jeu a été retiré le 5 décembre 2026 ; la grille et ses presets sont décrits dans `AGENTS.md` (Character tab, « In play » view) |
| `roadmap/ROADMAP-2026-12-11.md` | La feuille de route complète au 11 décembre 2026 (70 Ko : fiches longues, relevés d'équilibrage, relectures de code, « Fait récemment ») | `ROADMAP.md` est réduit à l'état de chaque chantier, au reste à faire et aux priorités ; les sections encore utiles sont recopiées dans `docs/comptes-en-ligne.md` et `docs/regles-modifiables.md` |
| `consignes-cline.md` | Règles de l'assistant Cline pour ce dépôt (ancien dossier `.clinerules/`) | Fred n'utilise plus Cline (11 décembre 2026) ; les consignes communes à toutes les IA restent dans `AGENTS.md` |
