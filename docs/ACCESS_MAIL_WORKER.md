# Envoi des accès dans un service isolé

Ce mode facultatif est prévu pour une boutique **autonome** dont le service web ne doit pas accéder à Internet. Il utilise la file existante des invitations et récupérations et le SMTP Gmail déjà enregistré par le propriétaire. Il ne crée aucun compte, invitation, mot de passe, commande ou colis. Le site web et le transporteur gardent leurs protections et leurs processus actuels.

Le premier déploiement doit être limité à une démonstration isolée et faire l’objet d’une recette de réception réelle. Ce guide ne vaut pas attestation de mise en service. Les résultats d’une installation sont à conserver dans son dossier privé, jamais dans le dépôt commun.

## Processus et réseau

Un timer système lance un petit répartiteur. À chaque passage, celui-ci résout `smtp.gmail.com` en IPv4 publique, avec une limite de cinq secondes, et choisit une adresse vérifiée. Il lance un processus d’envoi temporaire sous un **utilisateur système dédié**, avec interdiction réseau générale et seules destinations autorisées : la boucle locale PostgreSQL et cette IPv4 Gmail. Le transport utilise exactement cette adresse, en conservant `smtp.gmail.com` pour vérifier le certificat TLS. Les adresses sont résolues à nouveau au passage suivant pour suivre leur évolution. IPv6 et les autres serveurs SMTP ne sont pas pris en charge dans ce mode initial.

Le processus ne lance ni serveur web, ni CRM, ni transporteur. Il importe seulement les fonctions de la file et de l’envoi. Il ne conserve pas les clés JWT, les données des autres marchands ou leurs profils. Le code et le profil sont protégés contre l’écriture du service. Aucun port public ni règle globale de pare-feu n’est ajouté. Les profils réels restent hors du code.

Les modèles `scripts/imad-access-mail.service.example` et `scripts/imad-access-mail.timer.example` se préparent avant activation. La source du service d’envoi doit correspondre au commit testé ; elle peut être séparée de la release du web pour éviter son redémarrage. Les schémas doivent être compatibles. Aucun script de migration ni `runtime-permissions.sql` ne doit être rejoué sur la boutique existante.

## Droits PostgreSQL dédiés

Préparer un **nouveau rôle LOGIN** nommé `imad_mail_<suffixe hexadécimal>`, avec un mot de passe aléatoire enregistré uniquement dans un fichier privé. Il ne doit ni posséder d’objet, ni appartenir à un rôle, ni être administrateur. Avec le propriétaire de migration de **cette seule base** :

```sh
psql -X -v ON_ERROR_STOP=1 -v mail_role=imad_mail_SUFFIXE -v store_id=UUID_EXISTANT -f scripts/access-mail-permissions.sql
```

Remplacer ces deux valeurs et fournir la connexion par le canal privé prévu ; ne pas coller un mot de passe ou une URL de base dans une commande partagée. Le script refuse un rôle déjà doté de droits et une identité d’installation différente. Il ne touche pas au rôle du web. Il accorde :

- lecture de l’identité, du réglage SMTP et des contenus publics nécessaires au nom d’expéditeur ;
- lecture des seuls identifiant, e-mail, activation, rôle et version de compte dans `users` ; aucun hash de mot de passe ;
- lecture et suppression de la file de récupération, mise à jour de ses seuls état, secret chiffré et date de prise en charge.

Aucun droit sur les commandes, stocks, paiements, caisse, transporteurs, CRM, MFA, sessions, schéma, création de compte ou modification de mot de passe. Un droit hérité trop large fait échouer l’octroi transactionnel. Vérifier aussi les restrictions réseau et de connexion de la base cible.

## Profil du service

Créer `/etc/<boutique>-mail/worker.env`, fichier root privé, lisible par le seul service si nécessaire (600 ou 640), dans un répertoire protégé. Il contient exactement ces noms ; les trois paramètres de destination variables sont fournis par le répartiteur et ne doivent pas y figurer :

```dotenv
NODE_ENV="production"
STORE_INSTANCE_ID="UUID_EXISTANT_DE_LA_BOUTIQUE"
STORE_SETUP_MODE="standalone"
STORE_DISPLAY_NAME="Nom de la boutique"
SITE_URL="https://boutique.example"
DATABASE_URL="postgresql://imad_mail_SUFFIXE:MOT_DE_PASSE_PRIVE@127.0.0.1:PORT/BASE?connection_limit=1"
DESKCOMM_ENCRYPTION_KEY="CLE_EXISTANTE_DE_CETTE_BOUTIQUE_SEULEMENT"
DESKCOMM_OUTBOX_WORKER_ENABLED="false"
DESKCOMM_HOSTED_DELIVERY_ENABLED="false"
IMAD_AUTH_MAIL_WORKER_DISABLED="true"
IMAD_ACCESS_MAIL_WORKER_ENABLED="true"
IMAD_ACCESS_MAIL_DATABASE_ROLE="imad_mail_SUFFIXE"
IMAD_ACCESS_MAIL_EXPECTED_SENDER="adresse-du-proprietaire@gmail.com"
```

Les valeurs sont des exemples non utilisables tels quels. Conserver l’identité et la clé de chiffrement de la boutique ; la clé sert à déchiffrer les tâches et le SMTP enregistrés. Ne jamais générer une autre clé pour essayer de réparer un secret existant. Aucune clé d’un autre marchand ne convient. L’hôte de base reste `127.0.0.1` ; son port doit viser le cluster propre à cette boutique.

Créer `dispatch.json` root en 600, avec six champs seulement :

```json
{
  "root": "/srv/boutique-mail/releases/COMMIT_VERIFIE",
  "profile": "/etc/boutique-mail/worker.env",
  "user": "boutiquemail",
  "unit": "imad-boutique-mail-send",
  "origin": "https://boutique.example",
  "port": 465
}
```

Choisir un utilisateur système non privilégié qui n’est pas celui du web, et vérifier les chemins interdits du modèle pour l’hébergement cible. Le répartiteur n’accepte aucun nom de serveur arbitraire, profil hérité, `NODE_OPTIONS`, clé JWT ou modification de l’adresse épinglée par ce fichier. Le compte SMTP et son port enregistrés doivent correspondre au profil et au répartiteur ; après un changement, revoir ces réglages et refaire la recette.

## Activation contrôlée

Avant activation : sauvegarder la configuration et les droits concernés, vérifier le service système, le filtrage effectif et les permissions SQL. Compter les tâches valides déjà en attente **sans afficher leurs jetons ou adresses**. Ne pas activer une file historique non examinée : des messages pourraient partir à ses destinataires. Garder `IMAD_AUTH_MAIL_WORKER_DISABLED=true` dans le profil web pour conserver un seul mode de planification. La protection réseau du web reste identique.

Adapter et vérifier les unités, puis démarrer le timer de cette seule boutique. Le modèle utilise `OnUnitInactiveSec=10s`, sans chevauchement entre passages. Ce délai commence après la fin du passage précédent ; il ne promet pas une réception en dix secondes. Vérifier le fonctionnement effectif des filtres systemd sur l’hôte, pas seulement la présence des propriétés. Aucune réception ne doit être annoncée depuis le seul état « active » du timer.

Le processus refuse une identité/base/rôle/configuration SMTP différente et affiche uniquement un état et des compteurs anonymes. Le certificat reste vérifié, même lorsque la destination SMTP est une IP. DNS indisponible : aucune tâche revendiquée et un prochain passage peut réessayer. Le temps d’exécution, la mémoire et le CPU sont limités.

## Réception et absence de doublon

Tester une invitation fictive puis une demande habituelle de récupération, en laissant le timer effectuer seul les deux envois. Vérifier les états `PENDING → SENDING → SENT`, la réception réelle, le domaine et l’empreinte des liens. Laisser passer d’autres cycles et redémarrer le timer : chaque tâche déjà traitée doit garder un seul message. Révoquer ensuite le compte fictif, ses liens et ses sessions ; conserver la trace de recette et vérifier que comptes existants, commandes, stock et paiements n’ont pas changé.

La revendication atomique de chaque jeton empêche deux processus de l’envoyer normalement ensemble. Une erreur SMTP ambiguë est marquée en échec et **n’est pas relancée automatiquement** ; un envoi accepté avant une rupture de connexion peut être arrivé. Examiner l’état et la réception avant de demander volontairement un nouveau lien. Ne pas promettre une livraison SMTP « exactement une fois » dans toutes les pannes.

Le bouton actuel « Tester la connexion SMTP » du web exécute encore son contrôle depuis le processus web : il reste bloqué lorsque ce dernier est isolé d’Internet. Le service séparé n’ouvre aucun relais au web pour contourner cette protection. Dans cette architecture, utiliser les états de file, le journal du service et un essai de réception pour vérifier l’envoi effectif ; ne pas confondre ce bouton avec le timer séparé.

## Arrêt et retour arrière

Arrêter puis désactiver le timer de cette boutique ; attendre la fin du processus enfant. Ne pas rejouer les tâches `SENT`, `SENDING` ou `FAILED`, ne pas effacer leurs traces pour forcer un nouvel envoi. Les réglages SMTP restent chiffrés dans la base. Le service web, la production et les sauvegardes automatiques ne sont pas redémarrés ou réactivés par ce retour arrière. Le rôle privé et ses droits se retirent dans une intervention contrôlée séparée, après vérification qu’aucun processus ne l’utilise.

Références : [processus temporaires systemd](https://www.freedesktop.org/software/systemd/man/latest/systemd-run.html), [filtrage réseau des unités](https://www.freedesktop.org/software/systemd/man/latest/systemd.resource-control.html), [transport SMTP et nom TLS](https://nodemailer.com/smtp).
