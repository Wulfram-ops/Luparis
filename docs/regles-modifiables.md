# Règles modifiables par le propriétaire seul (WEB-012)

> Repris tel quel de l'ancienne section §1.4 bis de `ROADMAP.md` (11 décembre 2026), demandé par Fred le 28 novembre. **Proposition, à valider avec Fred avant de coder.** État à jour : [`ROADMAP.md`](../ROADMAP.md).


**But** : Fred modifie les règles depuis le site, sans passer par une IA ni par le code. Lui seul peut le faire ; tout le monde lit la version à jour.

**Principe proposé** (à valider avec Fred avant de commencer) :
- Une table `rules_pages` dans Supabase (nouvelle migration) : `lang` (fr/en), `slug` (section), `body` (texte en Markdown simple ou HTML nettoyé), `rev`, `updated_at`, `updated_by`. **Lecture pour tous**, y compris sans compte. **Écriture réservée au propriétaire** (`is_owner()`), imposée par la base (RLS).
- Une table `rules_history` : chaque enregistrement garde l'ancienne version, pour revenir en arrière.
- Le site affiche la version en ligne si elle existe, et sinon les pages actuelles `rules/fr.html` et `rules/en.html` (le site marche toujours hors ligne et sans compte).
- Dans l'onglet Règles, un bouton « Modifier » visible seulement par le propriétaire : édition section par section, aperçu, enregistrement, historique.
- Les « règles maison » décidées en séance (voir le journal de séance, si Fred le valide) peuvent être proposées ici, puis acceptées par Fred.

**Lots** : A′ migration + tests RLS (`tests/supabase/rls.test.mjs`) ; B′ affichage de la version en ligne avec repli sur les fichiers ; C′ éditeur réservé au propriétaire avec historique ; D′ reprise des pages actuelles dans la base (une fois, par Fred).

**Points à trancher avec Fred** : format d'édition (texte simple avec titres, ou éditeur visuel) ; garder les deux langues synchronisées (traduction proposée par l'IA, à valider) ; les tableaux (dégâts, repos) restent-ils éditables ?

