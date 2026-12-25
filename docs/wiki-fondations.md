# Encyclopédie, notes de préparation et accès des IA : les fondations (WEB-027, WEB-021)

Décisions de Fred du 25 décembre 2026. Encyclopédie et base mises en ligne par la fusion dans `main` du 25 décembre 2026, avec son accord. **Le serveur MCP n'est pas déployé.** Ce document remplace les §4.1 et §4.4 de `architecture-mcp.md` là où ils diffèrent.

## 1. Les trois dimensions

| Dimension | Colonne | Valeurs |
|---|---|---|
| État éditorial | `review` | `brouillon`, `a_verifier`, `valide` |
| Nature de la connaissance | `nature` | `canon`, `mythe`, `croyance`, `rumeur`, `hypothese` |
| Visibilité | `audience` + table `reveals` | `proprietaire`, `mj`, `public`, et une ligne `reveals` par **campagne** ou par **groupe** |

Elles ne dépendent jamais l'une de l'autre. Un canon validé peut rester `proprietaire` et être révélé à un seul groupe : les autres campagnes, et les autres joueurs de la même campagne, ne savent pas qu'il existe.

- `mj` = tous les MJ d'une campagne active. Un joueur de la campagne de Fred qui est MJ ailleurs lit donc le monde marqué `mj`. Un secret de campagne reste `proprietaire`, et se révèle.
- `public` = toute personne connectée. Un visiteur sans compte ne lit rien (règle du 28 novembre, inchangée).
- Un joueur lit le texte, jamais sa nature, son audience, ses étiquettes ni ses anciens noms : une rumeur révélée ne dit pas qu'elle en est une. La base refuse ces colonnes, pas seulement l'écran.

## 2. Qui peut quoi

| | Propriétaire de Luparis | Propriétaire de campagne | MJ de campagne | Joueur | IA autorisée |
|---|---|---|---|---|---|
| Écrire et valider le monde | oui | non | non, propose | non | brouillon |
| Écrire et valider les articles d'une campagne | oui | la sienne | la sienne | non | brouillon |
| Garder un article `proprietaire` | oui | sa campagne | non | non | non |
| Rendre `public` | oui | non | non | non | jamais |
| Révéler à une campagne ou un groupe | oui | la sienne | la sienne, ce qu'il a le droit de montrer | non | jamais |
| Notes de préparation | s'il est MJ de la campagne | s'il en est MJ | oui | jamais | si le MJ l'autorise |
| Historique | oui | sa campagne | sa campagne, sauf versions `proprietaire` | non | comme son utilisateur |
| Fichiers d'origine importés | oui | sa campagne | non | non | comme son utilisateur |

## 3. Schéma (`supabase/migrations/20261225180000_wiki_fondations.sql`)

| Table | Contenu |
|---|---|
| `lore_articles` | un article ; `campaign_id` nul = le monde de Luparis |
| `lore_revisions` | chaque version, écrite par un déclencheur |
| `lore_links` | les `[[liens]]` du texte, par nom |
| `lore_proposals` | modifications proposées, à accepter ou refuser |
| `lore_imports`, `lore_sources` | chaque import, et le fichier d'origine tel quel (chemin, empreinte, en-tête) |
| `campaign_groups`, `campaign_group_members` | les groupes d'une campagne |
| `prep_notes`, `prep_note_revisions` | notes de préparation des MJ |
| `ai_grants` | ce qu'une personne ouvre à une application IA, espace par espace |

Reprises de l'étape 1 (`20261222120000_fondations_mcp.sql`, inchangée) : `campaigns.owner_id`, `audit_log`, `reveals`.

**Politiques d'accès.** Fermé par défaut : RLS sur chaque table, rien pour un visiteur, aucune écriture directe dans `lore_*` et `prep_*`, même pour le propriétaire. Tout passe par les fonctions du §4, qui vérifient le droit et la révision lue. Un refus ne dit jamais si un article caché existe. Une campagne qui contient des articles ne peut pas être supprimée.

**IA.** Reconnue au `client_id` de son jeton OAuth. Sans ligne `ai_grants`, elle ne lit rien, même au nom de Fred. Toutes les autres tables du site lui sont fermées. Elle ne valide pas, ne déclare pas canon, ne révèle pas, ne supprime pas, n'accepte pas d'invitation. Elle ne modifie que ses propres brouillons, tant qu'aucun humain ne les a repris.

## 4. API (fonctions de la base, `POST /rest/v1/rpc/<nom>`)

- Lire : `lore_me`, `lore_list`, `lore_get`, `lore_search`, `lore_history`, `lore_export`, `prep_list`, `prep_get`.
- Écrire : `lore_create`, `lore_update`, `lore_propose`, `prep_save`, `lore_import_begin`, `lore_import_file`, `lore_import_finish`.
- Réservé aux humains : `lore_set_status`, `lore_reveal`, `lore_decide`, `lore_revert`, `lore_trash`, `lore_import_undo`, `prep_trash`.
- Erreurs : `PT400` demande incorrecte, `PT403` refusé, `PT404` inconnu ou non visible, `PT409` modifié entre-temps.

Le site (`src/js/39a-lore.js`) et le serveur MCP appellent ces mêmes fonctions.

### Vue graphe

`lore_graph(p_campaign)` (`supabase/migrations/20261225220000_wiki_graphe.sql`) renvoie les pages lisibles par l'appelant et les liens dont **les deux bouts** lui sont lisibles. Un lien vers une page cachée, absente ou à la corbeille n'apparaît pas du tout : ni nœud vide, ni compte, ni nom. La réponse ne contient ni nature ni audience ; le site les ajoute seulement pour ceux à qui `lore_list` les donne. Une réponse inattendue n'affiche rien. Une seule requête à l'ouverture (environ 90 Ko pour 600 pages et 2 400 liens), aucun rafraîchissement automatique.

## 5. Import et export Markdown

Garde-fous : sauvegarde téléchargée avant tout import (la base refuse un import sans son empreinte), aperçu, rien d'automatique. Un fichier déjà importé est reconnu ; un fichier modifié ou une page du même nom attend une décision ; chaque texte est relu et comparé à la fin ; « Annuler cet import » remet tout en place, sauf ce que quelqu'un a modifié depuis, qui est gardé et nommé. Les fichiers de l'ordinateur sont seulement lus.

- Tout arrive en `brouillon`. Un « statut : validé » ou « visibilité : public » du fichier est gardé dans la source, jamais appliqué.
- Brainstormings, boîtes de dépôt, transcriptions, relais et archives : décochés d'office, et toujours en `hypothese` si on les coche.
- Un lien `[texte](Dossier/Page.md)` devient `[[Page|texte]]`.
- L'export est un `.zip` de fichiers `.md` lisibles par Obsidian, avec les états en en-tête, plus un fichier JSON complet. Réimporter ces `.md` recrée des brouillons ; il n'y a pas encore de restauration automatique des états et des révélations depuis le JSON.

## 6. Serveur MCP (`supabase/functions/luparis-mcp/`)

Outils : `list_spaces`, `search_canon`, `get_article`, `get_links`, `get_history`, `read_rules`, `create_draft`, `update_draft`, `propose_change`, `link_articles`, `import_markdown`, `list_prep_notes`, `get_prep_note`, `write_prep_note`. Aucun outil ne valide, ne révèle ni ne supprime.

`core.js` n'a aucune dépendance et se teste sans réseau. Il parle la révision MCP 2026-07-28 et les trois précédentes. Il agit avec le jeton de la personne, sans clé secrète, et refuse le jeton du site lui-même, qui ferait passer l'IA pour un humain.

**Il manque pour s'en servir** : la page d'autorisation sur luparis.fr (qui remplit `ai_grants`), le serveur OAuth de Supabase à activer, et le déploiement.

## 7. Mise en service (étapes 1 à 6 : 25 décembre 2026 ; étape 7 : à venir)

Une fusion dans `main` publie le site **et** applique les migrations à la vraie base : ne fusionner qu'avec son accord.

1. Les corrections de fiabilité (`3584959`) sont déjà dans `main` et reprises dans cette branche (25 décembre).
2. Si `main` a encore avancé, mettre cette branche à jour. `app.js` et `index.html` sont générés : en cas de conflit, prendre n'importe quelle version puis lancer `python3 tools/build_site.py`.
3. Relancer tous les contrôles d'`AGENTS.md`.
4. Sauvegarder la base (l'offre gratuite n'a pas de sauvegarde automatique) : `supabase db dump` pour le schéma, puis `supabase db dump --data-only` pour les données.
5. Fusionner. Vérifier que les deux migrations sont appliquées, puis les alertes de sécurité de Supabase.
6. Essayer avec un compte propriétaire et un compte joueur : une page, une révélation à un groupe, un import de deux fichiers, puis son annulation.
7. MCP, séparément et plus tard : page d'autorisation, puis Authentication › OAuth Server, puis `supabase functions deploy luparis-mcp --no-verify-jwt` (la fonction vérifie elle-même chaque jeton).

**Retour en arrière.** Le site : annuler le commit de fusion. L'encyclopédie se cache seule si la base ne répond pas. La base : ces migrations n'effacent rien et ne modifient aucune donnée existante, à part `campaigns.owner_id`, rempli avec le créateur ; on peut donc les laisser en place.

## 8. Tests

- `tests/supabase/lore.test.mjs` : chaque rôle, les 45 combinaisons des trois dimensions, révélations, versions, IA, notes, imports.
- `tests/supabase/mcp.test.mjs` : le serveur MCP devant les vraies règles de la base, Markdown, export.
- `tests/lore_ui.py` : l'écran, dans un navigateur, devant les vraies règles de la base.
