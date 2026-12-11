# Domaine d’une boutique indépendante

La personnalisation du nom, du logo et des couleurs dans le dashboard ne réserve pas un domaine et ne change pas son DNS. L’installateur prépare un hébergement indépendant et son domaine HTTPS ; le marchand garde la propriété de ses accès. Le portail opérateur n’est pas un service de création automatique d’hébergements.

## Première installation

1. Confirmer avec le propriétaire le domaine exact, la forme retenue (`boutique.example` ou `www.boutique.example`) et l’hébergement cible. Inventorier les enregistrements DNS existants, en particulier MX et TXT de messagerie, avant tout changement autorisé. Un domaine web ne nécessite pas de déplacer ses e-mails.
2. Générer un nouveau profil avec `store:create`, puis préparer sa base, ses rôles SQL, ses comptes, ses clés et ses images indépendants selon le [guide d’installation](STORE_INSTALLATION_KIT.md). `SITE_URL` et `CORS_ORIGIN` doivent être la même origine HTTPS, sans chemin ni barre finale. `store:run … check` vérifie ce fichier sans se connecter au réseau.
3. Préparer un hôte HTTPS distinct dans le proxy de l’hébergeur, visant uniquement le port local de cette boutique. Utiliser un certificat valide pour ce domaine et son renouvellement automatique. Ne pas reprendre le bloc proxy, le profil ou le dossier d’images d’un autre marchand. Fermer l’exposition publique du port applicatif par la configuration d’hébergement convenue.
4. Faire les contrôles préalables de l’hébergeur avant la bascule autorisée. Modifier seulement les enregistrements web convenus. Ne pas supprimer un MX, un TXT de vérification ou une entrée AAAA sans connaître sa fonction et sans validation. Garder l’ancien service jusqu’à la recette et au délai de retour arrière convenus.
5. Après propagation, exécuter le contrôle ci-dessous depuis le réseau de recette. Vérifier ensuite dans le navigateur que le catalogue, le nom, les liens produits et le propriétaire correspondent réellement au marchand. Deux domaines peuvent répondre « ok » derrière une mauvaise route : le contrôle technique seul ne prouve pas l’identité de la boutique.

## Contrôle DNS et HTTPS sans écriture

Avec Node 22, depuis le kit :

```sh
npm run store:domain -- https://boutique.example 8.8.8.8
```

**Remplacer l’adresse d’exemple par l’IPv4 publique réellement attribuée à l’hébergement.** Cette commande ne configure rien sur cette adresse si le DNS ne correspond pas. Pour plusieurs destinations prévues, passer les IPv4 séparées par des virgules. Ne jamais passer un mot de passe, un profil, un jeton, un chemin ou un lien d’accès privé.

Le contrôle résout le nom depuis ce poste, refuse toute adresse imprévue ou privée et vérifie chaque IPv4 résolue. Il conserve ce nom pour TLS et épingle l’adresse vérifiée, sans nouvelle résolution pendant la requête. Il effectue uniquement `GET /health`, sans cookie ni authentification ; exige TLS 1.2 minimum, un certificat approuvé pour le nom demandé, une réponse JSON HTTP 200 avec `status: ok`, et au moins quatorze jours de validité restante. Les redirections ne sont jamais suivies. Temps et taille des réponses sont limités ; aucun corps de réponse ou détail d’erreur privé n’est affiché. Le code de sortie est 0 si ces seuls contrôles passent, 1 sinon.

Le JSON indique `checkedAt`, les adresses vérifiées, l’échéance du certificat et le résultat de chaque contrôle. Pour conserver une preuve, rediriger la sortie vers un **nouveau fichier privé hors du dépôt** avec `umask 077`. Le résultat n’expose aucun secret de profil ; il ne contient pas les données de la boutique.

| Résultat | Action de l’installateur |
| --- | --- |
| `DNS_UNAVAILABLE` | Contrôler le DNS et le réseau, puis refaire la lecture ; aucune modification automatique. |
| `DNS_UNEXPECTED_OR_IPV6` | Comparer tous les A/AAAA avec l’inventaire de l’hébergeur. Une adresse IPv6 exige une recette IPv6 distincte ; cette version ne la valide pas. Ne pas supprimer une entrée à l’aveugle. |
| `HTTPS_UNVERIFIED` | Vérifier certificat, nom, proxy, port et réponse `/health`. Une redirection peut indiquer une autre origine canonique : confirmer le domaine avant de modifier le profil. |
| `CERTIFICATE_EXPIRING` | Vérifier le renouvellement et refaire le contrôle après renouvellement. |

Cette version vise les origines publiques HTTPS sur le port 443, avec IPv4 publique. Un CDN doit avoir ses destinations attendues explicitement renseignées ; ses adresses peuvent changer. Une origine IPv6 seule, un domaine privé ou une architecture ne servant pas `/health` demande une recette adaptée. La lecture depuis un poste ne prouve pas la propagation DNS mondiale, les règles réseau du serveur, les redirections HTTP vers HTTPS ou la surveillance continue. Le certificat doit aussi faire l’objet d’une surveillance indépendante.

## Changer le domaine d’une boutique existante

Cette opération conserve **l’identité de l’installation, la base, les clés, les comptes et les médias existants**. Ne pas générer une nouvelle identité, réinitialiser la base ou copier un autre marchand pour changer son adresse.

Faire une sauvegarde chiffrée et conserver les anciens profil et DNS dans le dossier privé d’intervention. Préparer le nouveau certificat et le proxy, puis adapter ensemble `SITE_URL` et `CORS_ORIGIN` dans le seul profil concerné. Vérifier le profil, coordonner le redémarrage de ce seul service et la bascule DNS autorisée. Revoir les liens publics déjà diffusés, origines des intégrations et autorisations du portail opérateur. Une origine d’assistance ajoutée à la liste autorisée n’accorde aucun accès : le marchand doit toujours approuver une demande nominative.

Les liens d’accès envoyés avant la bascule peuvent viser l’ancien domaine. Prévoir le retour arrière, de nouvelles invitations/récupérations si nécessaire et la reconnexion du propriétaire avec sa MFA. Tester les liens et cookies sur le nouveau domaine ; ne pas élargir CORS ni le domaine des cookies pour contourner une erreur. N’envoyer aucun message à un vrai client pour cette recette.

## Remise au marchand

Joindre la preuve DNS/TLS datée, le domaine et son propriétaire, le commit activé, la recette de première commande isolée, les essais de réception SMTP et la restauration hors serveur. Le marchand valide personnellement ses conditions et ses accès ; la création d’un certificat ne valide ni son identité commerciale, ni le transporteur, ni Meta. Inscrire les réserves réelles dans le [procès-verbal de remise](CLIENT_HANDOVER.md).
