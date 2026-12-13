# Pilote Hostinger du portail commercial

## Périmètre

Cette version teste l’installation automatique sur un VPS Hostinger existant, dans un réseau temporaire limité à la boucle locale. Elle utilise une copie du portail et une base opérateur neuve. Aucun accès à hPanel ou au DNS public ne fait partie de cet essai.

- La couche commerciale fonctionne avec ou sans l’extension facultative `registry.sql`. L’interface distingue l’abonnement du contrôle d’accès HTTPS. Un contrôle datant de plus de 90 secondes est signalé comme non vérifié.
- Seul le couple préautorisé `atelier.imad-pilot.test` et `atelier@example.invalid` peut être installé. Tout autre domaine reste une fiche commerciale. Le portail ne reçoit aucun accès SSH.
- L’agent séparé lit les demandes via une vue PostgreSQL et écrit le résultat du contrôle avec un rôle limité. Il lie le dossier à un identifiant immuable. Les tâches de création sont exécutées dans un contexte de laboratoire privilégié, avec des processus distincts pour PostgreSQL, la passerelle, le portail et le marchand. Ce processus de test ne doit pas devenir un service privilégié permanent.
- La création génère une base, des identifiants, une configuration, un espace de médias et un compte marchand fictif. La passerelle refuse initialement le trafic. La boutique devient visible après contrôle du service, relecture de la demande et vérification du certificat par le client de test.
- Suspension ou expiration en début de journée à Casablanca entraînent le blocage HTTP 503 des routes de la boutique. Le renouvellement d’une boutique suspendue ne lève pas sa suspension manuelle. Le changement de l’adresse préautorisée impose une vérification avant réouverture.
- Une installation partielle reste bloquée. Aucun effacement ou transfert à un autre marchand n’est déclenché par le portail.

## Recette privée

Les tests de logique se lancent depuis le dépôt avec `python3 -B -m unittest discover -s ops/hostinger -v`. Les parcours Chrome emploient les bases jetables de `tests/operator-support.test.ts` et les états techniques fictifs de la suite d’interface.

Le lanceur `run-private.sh` est réservé au dossier préparé et contrôlé par l’administrateur du laboratoire Hostinger. Il exige le code compilé dans `compile`, les quatre fichiers Python et SQL de la recette à la racine du laboratoire, PostgreSQL 16, Node, nginx, OpenSSL, Python requests et systemd. Le fichier privé `hosts` contient localhost, console.imad-pilot.test sur 127.0.0.2 et atelier.imad-pilot.test sur 127.0.0.3. Il est monté uniquement dans le service temporaire. Le répertoire du laboratoire est fermé hors essai. L’administrateur le rend traversable par les comptes jetables pendant le test.

```bash
set -eu
cd /srv/imad-lab-228
test "$(hostname)" = srv2245841
test "$(pwd -P)" = /srv/imad-lab-228
trap 'chmod 700 /srv/imad-lab-228' EXIT
chmod 711 /srv/imad-lab-228
bash run-private.sh
```

Le lanceur crée un répertoire exclusif par essai. À la sortie il arrête les processus et supprime uniquement les fichiers jetables de cet essai. Une interruption brutale du serveur exige un contrôle des répertoires résiduels avant toute nouvelle exécution. Aucun certificat privé n’est ajouté aux autorités du système.

## Avant toute ouverture aux clients

Prévoir un portail de préproduction distinct, un domaine dédié avec preuve de contrôle et une politique de domaines réservés. Relier un fournisseur DNS restreint à cette seule zone et tester l’émission puis le renouvellement d’un certificat public. Prévoir un mécanisme de blocage indépendant si l’agent s’arrête.

Remplacer le lanceur de recette par un service persistant à droits minimaux, une allocation distincte par marchand, des verrous de concurrence et une reprise après incident. Vérifier la conservation des médias après redémarrage et la restauration d’une boutique. Utiliser des invitations sécurisées pour remettre l’accès au propriétaire. La validation publique et le déploiement restent séparés de cette recette.
