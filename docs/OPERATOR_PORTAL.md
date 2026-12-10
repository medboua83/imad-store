# Portail opérateur et support autorisé

Chaque marchand garde sa propre base PostgreSQL, ses images, son domaine, ses comptes et ses clés. Le portail possède une autre base, d’autres comptes, des clés de session indépendantes et une clé RSA de signature privée. Un administrateur de boutique ne devient pas automatiquement opérateur.

## Fonctions et limites

Le marchand retrouve **Accès de support** dans son dashboard (`/admin?tab=support`), réservé aux administrateurs. L’installation du portail et de sa clé publique n’accorde aucun accès. Chaque intervention demande son consentement explicite, un motif, son mot de passe et un facteur MFA valide. Le code de demande, signé et nominatif, expire après cinq minutes. L’autorisation dure 15, 30 ou 60 minutes au choix et peut être révoquée immédiatement.

| Rubrique | Données consultables en lecture seule |
| --- | --- |
| Diagnostic technique | Disponibilité, fraîcheur du reçu de sauvegarde, indicateur d’incident d’envoi |
| Catalogue et stock | Nombre de produits et références, noms français, publication et quantités des 20 derniers produits |
| État des commandes | Répartition des statuts et références, dates, statut de commande et statut de paiement des 20 dernières commandes |

Aucun nom, téléphone ou adresse de client, montant, moyen de paiement, secret SMTP ou Meta n’est transmis. Aucun colis, remboursement, envoi de message ou mouvement de stock n’est déclenché. Le portail ne peut pas utiliser l’autorisation sur les API normales de la boutique. Les commandes ne sont pas copiées dans sa base ; elles sont affichées au moment de la lecture. Les accès sont liés à l’opérateur exact et ne sont pas partagés entre les comptes.

Cette première version ne comprend pas la modification à distance, la facturation des marchands, la création automatique de VPS, le SSO, ni la gestion d’une équipe d’opérateurs depuis l’interface. Le premier propriétaire est créé par bootstrap sur une base vide. Ne pas présenter ces fonctions futures comme disponibles.

## Retrouver une boutique et ses interventions

Dans **Boutiques et interventions**, rechercher le nom ou le domaine parmi toutes les interventions du compte connecté. La recherche est littérale, ignore la casse et porte sur le registre opérateur, pas sur le contenu des commandes marchandes. **Voir les interventions précédentes** charge vingt lignes supplémentaires, triées par date puis identifiant. Les anciennes demandes expirées restent consultables ; les afficher ne renouvelle ni leur validité ni leur autorisation. Chaque ligne représente une intervention et plusieurs peuvent concerner la même boutique.

**Actualiser la liste** reprend la première page avec le filtre appliqué ; **Tout afficher** retire ce filtre. Une demande préparée ou une autorisation connectée revient à la première page sans filtre, pour rendre la nouvelle intervention visible. Après une panne, les lignes déjà chargées restent affichées avec un avertissement ; elles ne valent pas une vérification récente. Le nombre affiché compte les lignes chargées, sans prétendre être le total du registre. Les nouvelles interventions créées pendant la pagination se retrouvent en actualisant la première page. Les curseurs sont vérifiés pour le compte connecté et ne permettent pas de lire ceux d’un autre opérateur.

## Session et interruption de connexion

Une lecture GET rejetée pour expiration de session peut renouveler la session navigateur puis reprendre **une seule fois**, uniquement si l’identifiant et la version du compte restent identiques. Aucun jeton n’est conservé dans le stockage JavaScript. Un refus persistant ou un changement de compte retire les boutiques, les résultats, l’historique et les codes temporaires de la page, puis ramène le clavier au titre de connexion avec une explication en français. Le renouvellement ne rallonge pas la durée de l’autorisation du marchand et ne contourne jamais la MFA ou la révocation serveur.

La préparation d’une demande, l’import d’une autorisation et la lecture signée d’une rubrique utilisent POST : **aucune de ces actions n’est relancée automatiquement**, même après expiration de session. Une réponse perdue peut correspondre à une action déjà traitée ; actualiser la liste et l’historique avant toute nouvelle tentative. Une connexion interrompue ou une attente de plus de 15 secondes est signalée et libère les boutons sans répéter l’action. Cette limite d’attente du navigateur ne garantit pas l’arrêt d’un traitement déjà reçu par le serveur. Une panne au chargement initial ne déclenche pas de tentative de renouvellement ; seul le refus d’authentification le permet.

## Demandes expirées et fin d’autorisation

Le portail distingue la demande de cinq minutes de l’autorisation accordée pour 15, 30 ou 60 minutes. Une demande dépassée apparaît comme **Demande expirée — préparez une nouvelle demande**. Si son code était encore affiché, il est retiré à l’échéance ; aucun renouvellement, import ni consentement automatique n’est effectué. Une date absente ou invalide demande une actualisation, sans prétendre que la demande est encore valable.

Une autorisation déjà accordée reste indépendante de cette demande initiale. À sa propre échéance, ses boutons de lecture et le résultat affiché de cette intervention sont retirés. La boutique vérifie toujours les droits, la révocation et l’expiration à chaque appel : l’affichage n’accorde ni ne prolonge un accès. Les listes utilisent l’heure du serveur et le temps écoulé dans la page pour résister à une horloge d’appareil incorrecte. Un ancien serveur reste compatible avec l’affichage antérieur fondé sur l’heure de l’appareil.

Après expiration d’une simple demande, l’opérateur prépare explicitement une nouvelle demande ; le marchand doit de nouveau vérifier son identité et confirmer personnellement toute nouvelle autorisation avec sa MFA. Un accès indisponible peut aussi être révoqué ou refusé par la boutique : le portail ne déduit pas une révocation de la seule expiration de la demande.

## Installation séparée

Prérequis : Node 22+, PostgreSQL avec un propriétaire de migrations et un rôle applicatif distinct sans privilège, un domaine HTTPS dédié, un proxy local, des sauvegardes et une procédure de récupération de la clé de signature. Le domaine proposé est `operateur.imadmode.com` ; il doit être confirmé et configuré avant mise en service. Ne pas réutiliser le profil, la base ou les clés d’Imad Mode.

```sh
npm run operator:create -- 'Console marchands' https://operateur.example /chemin/prive/nouveau-portail
```

Le dossier doit être neuf et hors du code, avec des droits privés. Le générateur crée :

- `operator.env` : identité, clés de session/chiffrement et configuration ; remplacer les identifiants PostgreSQL provisoires.
- `operator-signing.pem` : clé privée RSA 3072 bits. Ne jamais la remettre aux marchands ou au navigateur.
- `merchant-support-policy.json` : identité et **clé publique seulement**, à installer dans chaque boutique approuvée.
- `INSTALLATION.txt` : séquence de mise en service.

Définir `OPERATOR_ALLOWED_STORE_ORIGINS` avec les origines HTTPS exactes des boutiques approuvées, séparées par virgules, sans chemin ni barre finale. Les adresses privées/réservées, certificats invalides et redirections sont refusés. La réponse DNS IPv4 publique est épinglée et le temps et la taille de réponse sont limités. Les boutiques accessibles uniquement en IPv6 ne sont pas prises en charge par cette version.

Créer une copie privée du profil pour les migrations, visant **la même nouvelle base** avec le compte propriétaire. La conserver dans un répertoire appartenant à root, non modifiable par l’utilisateur système opérateur, par exemple sous `/root/.config/imad-operator/`. Ne pas donner ce profil au service applicatif.

```sh
npm run operator:run -- /chemin/prive/operator-migrate.env migrate
psql -X -v app_role=role_operateur -f scripts/operator-runtime-permissions.sql
npm run operator:run -- /chemin/prive/operator.env check
npm run operator:run -- /chemin/prive/operator.env build
```

La commande `psql` doit viser explicitement cette base via une configuration privée de connexion, sans afficher ses secrets. Le script de droits est réservé à l’installation initiale **vide**. Il donne l’écriture aux seules tables d’authentification, registre des interventions et historique nécessaire ; aucune écriture commerciale. Appliquer les droits avant de créer le premier compte.

Dans un terminal privé, définir `OPERATOR_BOOTSTRAP_EMAIL` et `OPERATOR_BOOTSTRAP_PASSWORD` (mot de passe choisi par le propriétaire, au moins 16 caractères et au plus 72 octets), lancer puis retirer les variables :

```sh
npm run operator:run -- /chemin/prive/operator.env admin
npm run operator:run -- /chemin/prive/operator.env start
```

Le bootstrap refuse toute base contenant déjà des comptes ou données et ne réinitialise aucun utilisateur. Le service écoute sur `127.0.0.1:3100` par défaut. Le proxy HTTPS doit transmettre l’hôte et le protocole et remplacer les en-têtes de proxy. Utiliser un utilisateur système dédié, accès au seul profil opérateur, aucun profil marchand, aucune clé de migration. Garder les cookies HttpOnly/Secure/SameSite Strict et les en-têtes de sécurité. Ne pas servir la boutique et le portail sous une même origine.

Les modèles `scripts/imad-operator.service.example` et `scripts/operator-nginx.conf.example` préparent un service système cloisonné et un proxy séparé. Ils doivent être adaptés et validés sur la machine cible avant activation ; ils ne configurent ni le DNS ni un certificat.

Le propriétaire configure personnellement Authenticator et ses codes de secours après connexion. Aucun support n’est possible avant l’activation MFA. Le portail n’inclut pas de SMTP ni d’inscription publique ; conserver les codes de récupération dans un coffre indépendant et la procédure de rotation de clés. Le dernier code de secours est réservé au parcours explicite de récupération MFA, avec le mot de passe. Aucune copie d’un secret MFA marchand n’est nécessaire.

## Préparation de chaque boutique

Après une sauvegarde cohérente et les tests, déployer les migrations additives et le nouveau code. Pour un rôle applicatif existant, appliquer **uniquement** `scripts/support-runtime-grants.sql`, avec le propriétaire de schéma, `-v app_role=role_boutique` et la connexion privée de la boutique. Ne pas rejouer le script d’installation initiale sur une base remplie.

Placer `merchant-support-policy.json` hors du code et des uploads (fichier régulier, pas de lien symbolique, non modifiable par groupe/autres). Définir `IMAD_SUPPORT_POLICY_FILE` vers ce fichier puis redémarrer le service marchand. Sans ce réglage, la fonction reste désactivée. L’exploitant doit comparer l’empreinte avec l’identité du portail.

## Intervention réelle

1. L’opérateur se connecte avec MFA et prépare une demande pour une boutique approuvée.
2. Le marchand colle le code dans **Accès de support → Vérifier la demande** et vérifie le portail, l’empreinte, le nom et l’e-mail de l’opérateur.
3. Il choisit les rubriques et la durée, décrit le motif et confirme avec son mot de passe et un facteur MFA. Le serveur sérialise cette décision avec les changements de comptes et les codes MFA à usage unique.
4. Le code d’autorisation s’affiche **une seule fois**. Le marchand le remet uniquement à l’opérateur nommé, qui le colle dans le portail vérifié. Ne pas le coller dans GitHub, un journal, un chat public ou une capture. Le code est une capacité temporaire, même si une preuve signée du portail reste aussi nécessaire.
5. Le portail vérifie l’autorisation auprès de la boutique et chiffre son jeton dans sa propre base. Chaque lecture nécessite une nouvelle preuve signée de 45 secondes, non rejouable, et apparaît dans les historiques.
6. Le marchand peut **Révoquer cet accès**. Une lecture déjà autorisée peut finir avant la révocation ; après validation de la révocation, toute nouvelle lecture est refusée. L’expiration, la désactivation du compte marchand ayant accordé l’accès, la perte de son rôle administrateur ou la désactivation de sa MFA bloquent aussi la lecture.

Une réponse perdue ne déclenche jamais une répétition automatique de création. Actualiser les autorisations ; si le code unique a été perdu, révoquer l’accès puis demander une nouvelle intervention. Une demande déjà traitée ne peut pas produire deux autorisations. Les historiques sont paginés, protégés contre modification, suppression et `TRUNCATE` par des triggers SQL. Cela ne protège pas contre un superutilisateur PostgreSQL capable de retirer les triggers : protéger les comptes système et sauvegarder les bases reste nécessaire.

## Incident de sécurité et récupération

Le retrait de `IMAD_SUPPORT_POLICY_FILE` et le redémarrage marchand refusent tous les accès support sans altérer les ventes. La rotation de la clé publique invalide les anciennes autorisations. Révoquer les accès concernés, fermer les sessions opérateur si nécessaire et conserver les historiques. En cas de clé privée perdue, préparer une nouvelle identité/signature et faire approuver la nouvelle clé publique sur chaque boutique.

## Recette avant livraison

Tester sur des bases fictives séparées : bootstrap et permissions SQL, demande/consentement, mot de passe et MFA, chiffrement, identités croisées, domaines non approuvés, rubriques interdites, relecture de preuve, expiration, révocation, historique immuable et absence de changements des commandes/paiements/stocks/colis. Tester à 320/390 px, tablette 768 px et ordinateur 1440 px, ainsi que le dashboard français/arabe. Les parcours HTTP isolés utilisent un transport injecté en test ; le transport HTTPS de production est vérifié séparément. Une recette locale n’atteste pas le DNS/TLS, les permissions réseau ou une intervention réelle en production.

L’automatisation de sauvegarde DATA conserve son état choisi par l’exploitant. Le portail ne la réactive pas et ne remplace pas une sauvegarde indépendante de la base et des clés opérateur.
