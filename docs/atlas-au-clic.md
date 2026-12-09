# WEB-018 — Atlas de campagne au clic

Premier parcours : Monde → un bourg (Sanctoria pour la vérification) → un lieu sur la carte du bourg → son image et son lore. Retour au monde sans changer d’onglet. Aucun zoom en couches, aucune modification de scène active.

- D'abord dans une base de test : appliquer les migrations usuelles puis cette nouvelle migration.
- Se connecter avec deux profils de la même campagne, dont un MJ. Sur le monde, sélectionner Sanctoria. Le MJ ouvre « Atlas de la ville » depuis la fiche de la ville et ajoute une carte sans grille (PNG, JPG ou WebP, 3 Mio maximum). Pour l’instant, le compte joueur ignore cette carte.
- Le MJ place un repère (sur l’image ou via les coordonnées de la forme), avec éventuellement une illustration ou une image de battlemap et son texte. Il révèle la ville puis le lieu séparément. Le joueur ouvre la ville au clic et actualise les découvertes pour voir le repère. Aucun assentiment tacite à publier une vraie carte, ni aucun fichier privé dans ce dépôt.
- Le MJ peut remasquer une ville ou un lieu ; les nouvelles lectures n’obtiennent plus ses données. Une image déjà vue ou enregistrée par un joueur ne peut pas être reprise. Les notes privées du MJ ne vont pas dans le champ lore à révéler.
- La première version affiche les images de battlemaps ; elle ne charge pas encore une scène tactique avec pions. Le journal de groupe reste séparé ; les notes par lieu, les aperçus au survol et le zoom continu ne sont pas requis pour ce premier parcours.
- La lecture de la métadonnée et de l’image passe par la même restriction de lignes ; aucune URL publique d’image ni stockage local des cartes de campagne. Structure limitée à ville → lieux pour cette tranche. Rechercher une vraie recette avec deux comptes avant production. Déployer la migration dans l’environnement voulu avant de publier le site qui en dépend, uniquement après validation propriétaire.

## Préparer une bataille depuis un lieu

Dans le détail d’un lieu, le MJ choisit une carte tactique déjà enregistrée, enregistre le lien puis clique sur « Préparer cette scène ». L’association est propre à son compte, à sa campagne et à ce navigateur. Aucun nom, identifiant ni état de carte préparée n’est envoyé par l’atlas. Si la carte a été supprimée, il peut retirer le lien ou choisir une autre carte. En partie, l’ancienne scène reste affichée côté joueurs jusqu’à la commande existante « Montrer aux joueurs ». Révéler le repère ne révèle pas la scène tactique.
