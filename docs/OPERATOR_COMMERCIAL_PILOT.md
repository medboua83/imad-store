# Gestion commerciale du portail opérateur

Ce pilote gère un registre indépendant. Dans le portail, ouvrir **Gestion commerciale**, puis **Nouvelle boutique**. Choisir un marchand existant ou saisir les coordonnées d’un nouveau marchand. Les coordonnées commerciales ne modifient jamais les comptes de connexion. Les administrateurs du même portail partagent le registre. La MFA et une session du portail sont requises. Les autorisations d’assistance restent nominatives et distinctes.

## Lecture des chiffres

- Les montants sont saisis en MAD et enregistrés en centimes. Starter 149, Pro 299 et Business 499 sont des suggestions modifiables, sans règles commerciales imposées aux boutiques.
- Le revenu mensuel prévu additionne uniquement les tarifs mensuels des abonnements actifs. Essais, suspensions et contrats expirés sont exclus. Aucune donnée d’encaissement, de commande ou de chiffre d’affaires des marchands n’entre dans ce calcul.
- L’échéance est le premier jour exclu, à minuit au Maroc. Le tableau compte les échéances des sept prochains jours, essais inclus et suspensions exclues. Actualisation chaque minute lorsque le tableau est visible, ou à la demande.
- Le renouvellement propose un mois calendaire supplémentaire. La conversion d’un essai ouvre une période payante dans le registre. Aucun prélèvement, e-mail ni facture. Le renouvellement d’un contrat suspendu conserve sa suspension. Renouveler un contrat expiré avant toute réactivation.
- Le statut commercial est distinct de l’état des serveurs. Seul le simulateur de recette vérifie l’accès de lecture avec ce statut. Aucune coupure d’un site hébergé. La fiche conserve les 50 événements les plus récents à l’écran, l’historique complet reste dans la base du portail.

## Recette isolée

La suite tests/operator-support.test.ts utilise uniquement les bases PostgreSQL temporaires du projet. Elle applique scripts/operator-commercial.sql dans la base opérateur de test, après initialisation de son propriétaire. Cette extension facultative est séparée des migrations marchandes. Sans les tables et leurs droits, le parcours d’assistance existant reste le seul affiché.

Avec un cluster local de test déjà configuré via IMAD_TEST_POSTGRES_URL, les clients PostgreSQL, Chrome et les dépendances du projet, définir IMAD_PILOT_SCREENSHOTS vers un répertoire privé vide, puis exécuter `node --import tsx --test tests/operator-support.test.ts`. Cette option active aussi la création de deux installations locales indépendantes à partir des fiches fictives, la vérification d’accès simulée et les captures. Le processus de test crée les rôles, initialise les propriétaires et détruit exclusivement les ressources temporaires en fin d’essai. Le processus web ne reçoit aucun privilège de création de bases.

## Avant une mise en exploitation

Prévoir un service d’installation indépendant avec file persistante et suivi des échecs, validation du domaine, HTTPS, invitation du propriétaire et sauvegardes. Définir une politique de suspension distincte du simple suivi commercial, avec accès aux données du marchand, notifications et confirmation de l’état réel. Valider les tarifs, le contrat et les droits d’accès des opérateurs avant de saisir de vraies coordonnées. L’extension n’accorde jamais de droit d’accès aux données des boutiques.
