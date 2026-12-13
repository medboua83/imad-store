# Exploitation des boutiques Hostinger

Environnement réservé à boutiques.imadmode.com et à ses sous-domaines directs. L’extension commerciale du portail active cette fonction lorsqu’elle trouve la table de politique. Les trois scripts SQL sont installés ensemble sur la base opérateur isolée, sous son propriétaire, après sauvegarde. L’ordre est operator-commercial.sql, registry.sql et service/policy.sql. Le lecteur imb_agent n’a pas de connexion directe. Le service local utilise un rôle limité pour les requêtes du registre.

## Administration

Dans Gestion commerciale, choisir Nouvelle boutique et saisir un nom court de 2 à 41 caractères. Utiliser des lettres latines minuscules, des chiffres ou un trait d’union interne, avec une lettre en premier. La fiche lie le marchand initial au domaine. Quatre emplacements sont prévus par ce déploiement. Une suspension conserve les données et réserve toujours l’emplacement. Les domaines externes restent au registre. Une nouvelle adresse e-mail du propriétaire bloque la remise de la boutique en attendant vérification.

Le minuteur imad-boutiques-sync.timer lance le service toutes les 20 secondes après la fin du dernier cycle. La création prépare une nouvelle base dans le cluster dédié sur le port local 15547, un profil privé et une application isolée par compte Unix. Les services écoutent uniquement en local. La configuration privée sur le serveur et les archives chiffrées sur DATA contiennent les secrets nécessaires à la reprise. Aucun mot de passe initial n’est conservé en clair. Le premier mot de passe est choisi par le propriétaire via une remise privée. Le SMTP de récupération reste à configurer par boutique.

## Remise et sauvegarde sur Mac

Le lanceur privé GERER_BOUTIQUES.command sur DATA propose la gestion via la connexion Hostinger existante ou la vérification locale d’une archive hors ligne. Le portail web ne reçoit aucune permission supplémentaire. L’outil est réservé à l’opérateur. Atelier Pilote reste en lecture seule, sans remise publique.

1. Dans la gestion Hostinger, sélectionner le numéro correspondant au domaine. L’option 1 crée une archive individuelle chiffrée sur DATA. L’option 2 contrôle l’état du premier accès.
2. Pour une boutique nouvelle et en ligne, vérifier personnellement le propriétaire et son canal privé. L’option 3 demande son adresse enregistrée et la confirmation du domaine. Elle lance la sauvegarde puis la restauration isolée avant toute émission. En cas d’échec, vérifier l’état du lien précédent.
3. Transmettre uniquement au propriétaire le lien copié. Le lien expire après 30 minutes. Une nouvelle émission invalide le précédent. Le presse-papiers est vidé après Entrée ou 60 secondes si la copie est encore présente. Éviter les gestionnaires de presse-papiers et le partage de presse-papiers entre appareils.
4. L’option 4 révoque un lien encore en attente. Après activation, la remise ne réinitialise jamais un compte. Le propriétaire se connecte, active la double authentification dans Mon compte et conserve ses codes en lieu sûr. Vérifier ensuite son état via l’option 2. Aucun e-mail n’est envoyé par le lanceur.

### Installation et limites

Côté serveur, conserver merchant.py et handover.py avec service.py dans le répertoire protégé du service. Installer le destinataire public age dans le fichier backup-recipient.txt à la racine du service. L’exécution de merchant.py via Python isolé est limitée à l’administrateur du VPS. Le profil, l’identifiant de boutique, le domaine, le compte propriétaire et la base sont contrôlés. Les adresses et liens privés ne doivent pas être ajoutés aux journaux. Les événements OWNER_ISSUE et OWNER_REVOKE sont inscrits en base. Le flux de définition du mot de passe existant consomme le lien.

Les archives individuelles sont rangées par nom de domaine dans Backups/Boutiques sur DATA et protégées par la clé de récupération existante de l’opérateur. Un export contient la base PostgreSQL, les médias, le profil, la liaison de boutique, le code et ses fichiers de verrouillage, avec un manifeste. Les dépendances, caches et certificats sont à reconstituer. Ne jamais partager cette archive avec un tiers. Pour un export sur une boutique active, le contrôle refuse les changements de médias détectés pendant le dump. Recommencer en période calme si nécessaire.

La vérification locale exige PostgreSQL 16, age, le Trousseau et le fichier de droits SQL de la version sauvegardée. Elle déchiffre en répertoire privé temporaire, vérifie les empreintes, restaure le schéma, applique les droits avant les données, vérifie l’identité et arrête sa base locale. Elle ne bascule aucun domaine. Pour une reprise effective, reconstruire dans un nouvel environnement isolé, désactiver les envois et intégrations, invalider les sessions et liens restaurés, contrôler le catalogue puis valider la bascule séparément. La tâche de sauvegarde périodique reste en pause.

## DNS et HTTPS

Prévoir les hôtes A boutiques et *.boutiques chez Namecheap vers l’adresse du VPS vérifiée. Le service vérifie la résolution IPv4 directe et refuse une adresse IPv6 imprévue. La configuration gérée est limitée au fichier imad-boutiques.conf. Le domaine de base redirige vers le portail opérateur. Les hôtes inconnus sont refusés en TLS. Les certificats publics individuels sont demandés via Certbot et le répertoire des défis HTTP, après résolution. Le renouvellement utilise le minuteur Certbot existant. L’état en ligne dépend du contrôle HTTPS du nom et de la réponse du service. Contrôler aussi depuis un réseau extérieur. Documentations [Namecheap](https://www.namecheap.com/support/knowledgebase/article.aspx/597/2237/how-can-i-set-up-a-catchall-wildcard-subdomain/) et [Let’s Encrypt](https://letsencrypt.org/docs/challenge-types/).

## Recette et reprise

La boutique atelier-pilote est configurée en démonstration pour sept jours. Les requêtes publiques d’écriture sont refusées. Le service public utilise une autorisation temporaire par boutique. Le minuteur de garde retire les autorisations anciennes. Les échecs d’installation s’arrêtent sur le dossier réservé pour éviter une réinitialisation destructive. Contrôler le journal du service, la base et le fichier de liaison avant d’intervenir. Ne jamais réaffecter un dossier existant à un autre marchand.

En cas de retrait du module, arrêter d’abord son minuteur de synchronisation, fermer les autorisations du répertoire public et conserver le refus TLS pour les noms inconnus. Garder les données et les profils marchands. La cible précédente du portail est conservée sous previous/operator. Pour annuler sa mise à jour, rétablir uniquement le lien du portail vers sa version précédente et redémarrer imad-operator. Ne pas restaurer une base par-dessus des inscriptions récentes. La sauvegarde chiffrée du portail précède l’installation et ne contient donc aucune nouvelle boutique.

Avant une vente, tester aussi le canal de récupération du marchand et consigner sa validation de réception.
