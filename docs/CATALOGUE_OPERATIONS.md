# Références et gestion globale du catalogue

Candidat du 3 décembre 2026. La présence de ce guide ne prouve pas une publication.

## Référence publique

Chaque produit reçoit une référence `P-000001`, attribuée par PostgreSQL et unique dans sa boutique. Les produits existants sont numérotés dans l’ordre de création puis d’identifiant, sans toucher à leur slug, stock, prix, photos, commandes ou paiements. La séquence accepte aussi plus de six chiffres. La référence ne peut pas être modifiée après attribution ; un produit archivé conserve sa référence. Le SKU reste l’identité de la variante, distincte de cette référence publique.

Les cartes, la fiche et le résumé d’édition affichent la référence. Le partage de la fiche et le lien du résumé utilisent `/p/P-000001`. Ce lien effectue une redirection temporaire vers le slug actuel : un renommage ne casse pas ce lien. Un produit non public ne peut pas être obtenu par son lien de référence. Les paramètres publicitaires autorisés sont conservés lors de la redirection ; aucune attribution ni autorisation de suivi n’est inventée.

La recherche publique accepte la référence, y compris sa casse et ses chiffres arabes, et un SKU complet. Les caractères `%` et `_` d’un SKU sont littéraux. Le filtre exact `reference` est séparé de la recherche par nom pour éviter une collision entre une référence et le nom d’un autre produit.

La migration `20261203100000_product_references` est additive et transactionnelle. Un verrou indisponible pendant cinq secondes ou une opération dépassant une minute arrête la migration sans laisser un schéma intermédiaire. Elle préserve les droits d’insertion des rôles applicatifs existants en leur accordant l’usage de la nouvelle séquence. Le kit neuf inclut ce droit dans `runtime-permissions.sql`. Ne jamais appliquer le script de permissions initiales à une boutique remplie. Sauvegarder la version et la base avant migration ; une ancienne version reste compatible avec la colonne supplémentaire. Ne pas supprimer les références déjà communiquées aux clientes lors d’un retour de code.

## Stock et vue d’ensemble

`GET /api/products/admin/inventory` exige `catalogue.manage` ou `content.manage`. Recherche sur toutes les variantes des produits actifs, pagination serveur de 30, ordre stable stock/identifiant, filtres Toutes/Stock faible (1–3)/Rupture (0). Les anciennes tailles ambiguës sont exclues comme auparavant. Recherche accentuée et chiffres arabes sont normalisés pour la lecture, sans réécrire les données. La fiche complète est relue par identifiant avant son ouverture, y compris hors des 100 premières fiches.

`GET /api/products/admin/overview` calcule les compteurs sur tout l’historique hors corbeille et le catalogue complet, dans une lecture cohérente. Les rubriques non autorisées restent nulles : `orders.read` n’accorde aucun accès au catalogue et réciproquement. Les sept jours du graphique suivent le calendrier du Maroc. Le montant livré conserve le sens de l’ancien indicateur : commandes au statut livré, livraison comprise ; il ne prouve pas le reversement du transporteur.

Les deux réponses sont privées et non mises en cache. Une réponse tardive ne remplace pas un nouveau filtre. Une erreur est explicite ; les compteurs globaux ne retombent pas silencieusement sur les 100 lignes chargées. Un changement de compte remonte ces vues pour ne pas conserver les résultats du précédent compte.

## Téléphone

Le tri et le suivi de livraison sont regroupés dans « Tri et livraison », replié sur téléphone et ouvert sur ordinateur. Les filtres actifs restent signalés. Les périodes, recherche, statuts et fonctions de suivi restent disponibles. Aucun envoi transporteur n’est déclenché par ces lectures.

## Recette

`tests/catalogue-operations.test.ts` utilise exclusivement une base jetable : 151 fiches, plus de 200 commandes, recherche hors première page, doublons de référence refusés, renommage, caractères spéciaux, droits séparés, compteurs globaux et migration d’une base déjà remplie. Les prix, photos, stock, paiements et files sont comparés avant/après la migration. La recette de livraison vérifie le fonctionnement avec le rôle applicatif limité.

L’automatisation Instagram/Facebook et le portail super-admin restent des lots distincts : ce changement ne les annonce pas comme disponibles. Les sauvegardes automatiques DATA restent en pause.

## Dépendances de compilation

Le contrôle GitHub du 3 décembre a signalé `tar` 7.5.22, utilisé par node-gyp. La résolution est maintenant épinglée sur node-tar 8.1.0, avec un adaptateur limité aux deux formes d’extraction des en-têtes employées par node-gyp (fichier et téléchargement en flux). Les tests couvrent les filtres, le retrait du premier répertoire et la propagation des erreurs de téléchargement et d’archive. L’extraction et sa validation restent effectuées par node-tar. Node.js 22 minimum reste requis. Aucune dépendance d’exécution de la boutique n’est mise à niveau.
