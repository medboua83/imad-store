# Bien démarrer avec sa boutique

Le menu **Bien démarrer** et le bouton du même nom sur la vue d’ensemble ouvrent `/admin?tab=setup`. L’accès exige la permission de gestion des réglages ; un collaborateur chargé seulement des commandes n’y accède pas. Les raccourcis respectent aussi les permissions propres aux produits, au contenu et aux e-mails.

## Suivre sa préparation

Le parcours utilise le même bilan serveur que **Paramètres → Préparation de la boutique**. Chaque lecture affiche sa date à l’heure du Maroc. Il propose la première étape encore à terminer, en commençant par la protection du compte, puis l’identité, le catalogue, le stock, la livraison et les informations commerciales. Les autres points à terminer et les contrôles satisfaits restent consultables dans leurs volets, au clavier comme au toucher, pour garder la prochaine action visible sans une longue liste sur téléphone.

Le marchand configure chaque élément dans son écran habituel, puis revient au parcours ou utilise **Actualiser le bilan**. Aucune case ne marque artificiellement une étape comme faite ; aucune publication, création de compte, commande, quantité, connexion ou sauvegarde n’est modifiée par ce parcours.

Les deux contrôles de catalogue correspondent aux règles du catalogue public : produit publié, photo renseignée et exclusion des anciens échantillons de démonstration. Un brouillon, une archive ou une fiche sans photo ne suffit pas. Le contrôle du stock demande, sur ce même périmètre public, au moins un produit à prix positif avec une variante dont la quantité est positive. Les deux lectures partagent un instantané PostgreSQL cohérent. Ces critères ne garantissent pas la qualité ou le chargement effectif des photos : les vérifier sur la vitrine reste nécessaire.

En cas d’échec, le dernier bilan et sa date sont conservés, sans recommandation présentée comme actualisée. Une réponse ancienne ne contenant pas les contrôles catalogue et stock ne peut pas afficher une préparation guidée complète. Le bilan des réglages reste compatible avec son ancien format pendant une mise à jour.

## Compléter les essais personnels

La progression technique est complétée par trois vérifications qui restent visibles même lorsque tous les contrôles sont satisfaits :

1. Recevoir les invitations et liens de récupération dans sa boîte réelle, vérifier leur expiration et leur usage unique. Un SMTP enregistré ou une vérification de connexion ne prouve pas cette réception.
2. Faire valider l’identité et l’adresse du vendeur ainsi que les conditions de livraison, retour et confidentialité applicables à son activité.
3. Contrôler l’affichage sur les téléphones et tablettes utilisés. Les essais de commande, annulation, caisse, échange et retour se font sur une démonstration isolée des ventes réelles.

Le CRM, Meta et le transporteur possèdent leurs propres connexions et autorisations. Une installation autonome fonctionne sans CRM. Le bilan ne connecte aucun service ni n’envoie de message pour terminer une étape.

La sauvegarde et son reçu restent contrôlés séparément. Ce parcours ne réactive aucune automatisation en pause. Un point nécessitant une intervention technique se termine avec le responsable de l’hébergement ; il ne faut jamais saisir une clé de sauvegarde dans un ticket ou dans ce parcours.

## Exercer le parcours sur une démonstration isolée

Utiliser une installation autonome avec sa propre base et ses propres comptes, sans connexion de transporteur, de CRM, de messagerie sortante ou de paiement externe. Sauvegarder cette démonstration avant les essais. Les contrôles doivent viser son domaine exact et utiliser des informations explicitement fictives.

1. Créer une catégorie dans **Catégories**, puis un produit clairement nommé « démonstration », avec son propre visuel de test, une variante et cinq unités. Enregistrer d'abord en brouillon : il doit rester absent du catalogue public.
2. Publier la même fiche. Vérifier la catégorie, la photo, le prix, les options, la recherche par référence permanente et le lien `/p/<référence>`. Une quantité dépassant le stock doit empêcher l'ajout au panier.
3. Commander une unité depuis la vitrine. Relire les frais et le total avant la confirmation finale. Vérifier le numéro de commande, le panier vidé et l'absence de doublon après rechargement. Le stock disponible doit passer de cinq à quatre unités.
4. Retrouver la commande dans le dashboard et contrôler son état de paiement. Pour une simulation sans transporteur, utiliser les transitions administratives **Marquer expédiée** puis **Marquer livrée** sur cette commande fictive. Le registre doit préciser l'origine administrative des changements ; aucun colis réel ne doit être lié.
5. Vérifier que la livraison simulée n'a pas confirmé le paiement, qu'aucun envoi externe n'a été créé et que le stock n'a été déduit qu'une fois. Une annulation et sa restitution de stock, les retours et la caisse peuvent être vérifiés dans la recette automatisée sur des bases fictives distinctes.
6. Relire **Bien démarrer** : le catalogue et le stock doivent être reconnus, tandis que les coordonnées, textes commerciaux, e-mails réels et sauvegardes restent à terminer lorsqu'ils ne sont pas effectivement vérifiés. Conserver les références des exemples dans le rapport privé de recette pour ne pas les confondre avec des ventes.

Le passage manuel au statut livré valide le parcours administratif de simulation. Une intégration de livraison exige en plus une recette distincte de ses échanges réels ou de son environnement de test officiel. La recette doit indiquer lequel a été exercé.

## Recette et limites

Tester le parcours français/arabe à 320, 390, 768 et 1440 pixels, navigation clavier, lecture périmée, réponse incomplète, rôle limité et absence d’écriture réseau. Sur une base PostgreSQL fictive, vérifier les produits brouillon/sans photo/archivés/de démonstration, le prix nul, la rupture, les droits applicatifs et l’absence de modification des commandes, stocks et connexions pendant les lectures. Une émulation en navigateur ne remplace pas un essai physique sur les appareils convenus avec le marchand.

Le code livré ne signifie pas que le parcours est déjà publié sur le domaine du marchand. La remise finale doit identifier la révision activée, les tests réels effectués et les réserves encore ouvertes.
