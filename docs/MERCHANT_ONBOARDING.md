# Bien démarrer avec sa boutique

Le menu **Bien démarrer** et le bouton du même nom sur la vue d’ensemble ouvrent `/admin?tab=setup`. L’accès exige la permission de gestion des réglages ; un collaborateur chargé seulement des commandes n’y accède pas. Les raccourcis respectent aussi les permissions propres aux produits, au contenu et aux e-mails.


## Créer sa première catégorie depuis un produit

Dans **Produits → Ajouter un produit**, une aide apparaît si la dernière lecture réussie des catégories est vide. **Créer ma première catégorie** ouvre l’écran habituel, sans enregistrer ni publier le produit. Après création, **Revenir au produit en cours** retrouve les champs saisis et permet de choisir la nouvelle catégorie. La saisie reste uniquement dans cet onglet ouvert ; un rechargement ou une fermeture ne constitue pas une sauvegarde du brouillon. Les droits existants de gestion du catalogue restent requis. Une lecture initiale des catégories en échec ne doit jamais être présentée comme un catalogue vide.

## Identifier une vitrine de démonstration

L’exploitant peut ajouter `IMAD_DEMO_MODE=true` dans le profil privé de **la seule démonstration isolée**, puis redémarrer son processus web. La variable est lue côté serveur au démarrage des requêtes : aucun paramètre d’URL ni choix navigateur ne l’active. Sans cette valeur exacte, la présentation habituelle est conservée. Le bandeau bilingue est visible dans la vitrine et l’administration ; le checkout rappelle d’utiliser des coordonnées fictives. La démonstration demande aux moteurs de ne pas l’indexer et n’instancie ni le suivi automatique de visites ni le Pixel de la vitrine, ni son bouton flottant WhatsApp.

Ce réglage identifie l’environnement ; il **ne simule pas les écritures** et ne remplace pas son isolation. Avant de l’activer : base, comptes, clés et médias séparés, CRM/transporteur/SMTP/paiements et leurs tâches sortantes désactivés. Une commande de test reste enregistrée dans la base de démonstration et peut modifier son stock fictif. Ne jamais appliquer ce profil à une boutique réelle. Le refus d’indexation est une consigne aux moteurs, pas un contrôle d’accès. Le portail opérateur reste un processus séparé et garde sa propre interface.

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

## Préparer les coordonnées, délais et textes d’une démo

Une boutique neuve n’a pas de photo de campagne : le champ vide est volontaire et ne doit pas empêcher l’enregistrement du contenu. Cela ne rend facultatives ni les photos des bannières ni celles requises pour publier un produit. Préparer les textes dans **Contenu du site → Enregistrer le brouillon** ; les relire dans l’aperçu avant toute publication. Un brouillon non validé ne doit pas rendre le contrôle commercial satisfait.

Pour la seule démonstration, utiliser des coordonnées identifiées comme fictives, une adresse d’exemple non joignable et un scénario explicite de livraison/retour. Ces réglages démontrent la personnalisation ; ils ne prouvent pas les coordonnées ou engagements d’un futur marchand. Conserver l’identité, le SMTP, le catalogue et les commandes de production hors de ces essais. Les montants déjà présents ne changent pas quand seuls les délais sont renseignés.

Avant une remise commerciale, le marchand remplace les exemples par ses coordonnées, valide les délais et ses trois textes, puis confirme lui-même leur exactitude. Ne pas cocher cette validation à sa place pour obtenir neuf contrôles satisfaits. La réception réelle des e-mails, la restauration hors serveur et les essais sur appareil restent des preuves distinctes.
