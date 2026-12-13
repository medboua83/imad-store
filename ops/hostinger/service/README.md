# Exploitation des boutiques Hostinger

Environnement réservé à boutiques.imadmode.com et à ses sous-domaines directs. L’extension commerciale du portail active cette fonction lorsqu’elle trouve la table de politique. Les trois scripts SQL sont installés ensemble sur la base opérateur isolée, sous son propriétaire, après sauvegarde. L’ordre est operator-commercial.sql, registry.sql et service/policy.sql. Le lecteur imb_agent n’a pas de connexion directe. Le service local utilise un rôle limité pour les requêtes du registre.

## Administration

Dans Gestion commerciale, choisir Nouvelle boutique et saisir un nom court de 2 à 41 caractères. Utiliser des lettres latines minuscules, des chiffres ou un trait d’union interne, avec une lettre en premier. La fiche lie le marchand initial au domaine. Quatre emplacements sont prévus par ce déploiement. Une suspension conserve les données et réserve toujours l’emplacement. Les domaines externes restent au registre. Une nouvelle adresse e-mail du propriétaire bloque la remise de la boutique en attendant vérification.

Le minuteur imad-boutiques-sync.timer lance le service toutes les 20 secondes après la fin du dernier cycle. La création prépare une nouvelle base dans le cluster dédié sur le port local 15547, un profil privé et une application isolée par compte Unix. Les services écoutent uniquement en local. Les clés et fichiers de connexion restent sur le VPS. Pour les futurs clients, la remise initiale est manuelle et privée par l’administrateur. Le fichier initial-access est réservé à cette remise. Changer le mot de passe puis retirer ce fichier après réception et activer la MFA. Aucun mot de passe n’est envoyé par courrier. Aucune récupération d’accès par SMTP n’est activée par cette installation.

## DNS et HTTPS

Prévoir les hôtes A boutiques et *.boutiques chez Namecheap vers l’adresse du VPS vérifiée. Le service vérifie la résolution IPv4 directe et refuse une adresse IPv6 imprévue. La configuration gérée est limitée au fichier imad-boutiques.conf. Le domaine de base redirige vers le portail opérateur. Les hôtes inconnus sont refusés en TLS. Les certificats publics individuels sont demandés via Certbot et le répertoire des défis HTTP, après résolution. Le renouvellement utilise le minuteur Certbot existant. L’état en ligne dépend du contrôle HTTPS du nom et de la réponse du service. Contrôler aussi depuis un réseau extérieur. Documentations [Namecheap](https://www.namecheap.com/support/knowledgebase/article.aspx/597/2237/how-can-i-set-up-a-catchall-wildcard-subdomain/) et [Let’s Encrypt](https://letsencrypt.org/docs/challenge-types/).

## Recette et reprise

La boutique atelier-pilote est configurée en démonstration pour sept jours. Les requêtes publiques d’écriture sont refusées. Le service public utilise une autorisation temporaire par boutique. Le minuteur de garde retire les autorisations anciennes. Les échecs d’installation s’arrêtent sur le dossier réservé pour éviter une réinitialisation destructive. Contrôler le journal du service, la base et le fichier de liaison avant d’intervenir. Ne jamais réaffecter un dossier existant à un autre marchand.

En cas de retrait du module, arrêter d’abord son minuteur de synchronisation, fermer les autorisations du répertoire public et conserver le refus TLS pour les noms inconnus. Garder les données et les profils marchands. La cible précédente du portail est conservée sous previous/operator. Pour annuler sa mise à jour, rétablir uniquement le lien du portail vers sa version précédente et redémarrer imad-operator. Ne pas restaurer une base par-dessus des inscriptions récentes. La sauvegarde chiffrée du portail précède l’installation et ne contient donc aucune nouvelle boutique.

Avant une vente, valider le certificat public de bout en bout et son renouvellement, préparer la sauvegarde chiffrée de chaque nouvelle boutique, sa restauration, la récupération d’accès et la remise au marchand. Le test interne ne vaut pas validation de ces étapes.
