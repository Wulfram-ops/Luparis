# Règles Cline pour le dépôt Luparis

Lis `AGENTS.md` puis le haut de `ROADMAP.md` (tableau WEB-xxx) avant toute modification. Ces deux fichiers font foi.

## Travail
- Une seule tâche à la fois : celle que Fred donne. Pas de ménage, de renommage ni de reformatage non demandés.
- Avant de coder : lis, cherche, écris un plan court (fichiers touchés, tests prévus), puis exécute ce plan, rien d'autre.
- Ne pousse JAMAIS (`git push` interdit). Commit local, identité « Claude » déjà configurée ; le message commence par le numéro WEB-xxx. Claude relit et pousse.
- Si la consigne est ambiguë ou touche une règle de jeu non tranchée : arrête-toi et pose la question.

## Contexte limité
- N'ouvre jamais en entier : `app.js` (généré), `srd-*.json`, `world-burgs.json`, `world.svg`, `ai/*.json`, `llms-full.txt`, `node_modules/`, `tests/smoke.py` (plus de 250 Ko). Cherche avec `grep -n` (ou l'outil de recherche), puis lis 20 à 40 lignes autour.
- Le vrai code est dans `src/js/` ; `app.js` se reconstruit avec `python3 tools/build_site.py`.
- Une valeur qui existe dans les données ou le code se lit là, ne se recopie jamais à la main.

## Tests
- Contrôles avant commit : `python3 tools/build_site.py`, `node --check app.js`, `npx --yes prettier@3 --write` sur les seuls fichiers JS touchés (jamais sur le CSS ni le HTML), `ruff check tools tests --select F,E9`, puis `python3 tests/smoke.py > smoke.log 2>&1; grep -v "^OK" smoke.log | tail -20; grep -c "^OK" smoke.log` avec `python3 -m http.server 8765` lancé à côté.
- Le compte rendu recopie la dernière ligne de `smoke.py` (« All checks passed. » ou le nombre d'échecs) et le nombre de lignes OK. Sans ces deux chiffres, la tâche n'est pas terminée.
- Un test reproduit le geste réel de l'utilisateur, sans étape de préparation que l'utilisateur ne ferait pas, et lit l'état à vérifier avant de nettoyer. Un test doit pouvoir échouer.

## Interdits
- Aucune clé, jeton ou mot de passe dans le code, le dépôt ou les tests.
- Ne modifie jamais une migration déjà présente dans `supabase/migrations/` : on en ajoute une nouvelle.
- Rien du Drive privé de Fred (lore, secrets MJ) dans le dépôt.

## Fin de tâche
Compte rendu à Fred : tâche, terminé ou bloqué, commit, fichiers, contrôles, questions.
