# Mesure des commandes du site

## Navigateur

Le Pixel attend un choix positif pour le Pixel de cette boutique et un accord publicitaire daté encore valide. La fermeture du panneau ne donne aucun accord. DNT, GPC, l’administration, les tests et la démonstration restent exclus. Les réglages publics fournis au premier affichage sont utilisables dès le montage. La requête de réglages du navigateur reste indépendante.

Une visite admissible enregistre PageView. La fiche ouverte fournit le nom, le slug, le prix et la devise de ViewContent. AddToCart utilise la hausse réelle de quantité de la variante, après plafonnement au stock, et le prix moyen remisé de sa ligne. InitiateCheckout correspond à l’ouverture du checkout. Purchase est envoyé à la création réussie de la commande. Le total inclut la livraison et le taux manuel de la boutique convertit les MAD en USD. Sans taux, Purchase reste suspendu.

Les commandes livrées se mesurent dans Media Buyer, avec la période de création et les retours déduits. [Modèle de lien et attribution](CAMPAIGN_ATTRIBUTION.md). Ne jamais attribuer une commande d’après son montant, sa date ou son produit seuls.

## Envoi serveur facultatif

Laisser désactivé jusqu’à validation du partage et du texte présenté aux clients. En environnement de test isolé, préparer un Pixel de test distinct. Utiliser un jeton Conversions API dédié à la source de données, jamais le jeton de lecture des dépenses. Garder le jeton exclusivement dans le gestionnaire de secrets ou le fichier d’environnement privé du serveur. Ne pas utiliser de variable publique.

- META_CAPI_PIXEL_ID doit correspondre au Pixel de la boutique.
- META_CAPI_ACCESS_TOKEN contient le jeton privé.
- SITE_URL doit correspondre à l’origine HTTPS canonique sans chemin.
- META_CAPI_ENABLED doit valoir true pour activer la proposition de consentement supplémentaire.

Après rechargement du service, vérifier le seul booléen public metaConversionsEnabled. Les accords antérieurs ne donnent aucun accord serveur. L’option séparée reste décochée par défaut. Une visiteuse peut la changer dans les préférences. Le serveur exige l’accord récent fourni par le navigateur, une requête de même origine et un identifiant de navigateur ou de clic valide. Cette déclaration du navigateur ne constitue pas une preuve cryptographique. Seuls ces identifiants, l’agent utilisateur, le chemin canonique, la date, la devise, la valeur et l’identifiant technique d’événement sont transmis. Aucun champ de contact, adresse IP client ou lien de suivi de commande n’est ajouté.

Purchase utilise le même identifiant order- suivi de l’identifiant de commande dans les deux canaux. Le serveur tente un seul envoi après validation de la transaction. Un échec n’empêche jamais la commande. Aucune reprise automatique ni aucun rattrapage historique. Vérifier la réception et la déduplication dans le Gestionnaire d’événements avec une source isolée avant activation commerciale. Pour couper l’envoi serveur, retirer META_CAPI_ENABLED puis recharger le service.

[Déduplication selon Meta](https://developers.facebook.com/docs/marketing-api/conversions-api/deduplicate-pixel-and-server-events/)

## Recette de déduplication avant activation

1. Choisir la source du marchand dans le Gestionnaire d’événements. Vérifier le numéro de Pixel, le portefeuille propriétaire et les intégrations existantes. Écarter tout deuxième émetteur Purchase, y compris les règles de conversion basées sur une adresse.
2. Un administrateur ou développeur autorisé du portefeuille ouvre les paramètres de la source, choisit l’intégration directe sans Dataset Quality API et génère le jeton. Le stocker dans le coffre autorisé. Ne jamais le coller dans un ticket, une capture, une URL ou le dépôt.
3. Lancer la suite locale `npm run test:ui -- tests/ui/meta-pageview.spec.ts` sur une compilation de test avec l’API fictive. Elle compare le Purchase du navigateur à la charge utile du serveur, sans transmettre de données à Meta. Un contrôle local ne démontre pas le traitement par Meta.
4. Sur une source isolée, ouvrir Événements de test et utiliser le code de test Meta uniquement pour la requête de test serveur. Les deux messages doivent viser le même Pixel, s’appeler Purchase et transmettre la même clé, dans eventID côté navigateur et event_id côté serveur. Vérifier la devise et le montant, puis le traitement comme un seul achat. Répéter le chargement de la confirmation et vérifier l’absence d’un nouvel achat. Deux commandes différentes doivent avoir des clés distinctes. Ne pas utiliser un achat artificiel sur la source commerciale.
5. Après validation de l’activation, contrôler la première commande réelle consentie avec les deux canaux. Comparer les détails de l’événement et les indicateurs de déduplication dans Meta. Un accusé de réception HTTP ne démontre pas à lui seul la déduplication. Si une anomalie survient, désactiver le canal serveur et conserver le Pixel, sans rejouer les commandes.

Les deux canaux peuvent être dissociés en cas de refus de la seconde option, d’absence de cookie exploitable, de blocage du navigateur ou d’erreur de transport. Les totaux du Gestionnaire de publicités, du Gestionnaire d’événements et des livraisons ne sont pas censés être identiques.

[Accès à la Conversions API](https://developers.facebook.com/documentation/ads-commerce/conversions-api/get-started) · [Événements de test](https://developers.facebook.com/documentation/ads-commerce/conversions-api/using-the-api)
