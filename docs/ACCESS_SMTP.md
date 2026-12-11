# E-mails d’accès : Gmail ou SMTP de la boutique

Les invitations et réinitialisations utilisent une seule file existante, des liens à usage unique valables 30 minutes et la même adresse d’expéditeur que le compte SMTP authentifié. Aucun mot de passe utilisateur n’est envoyé. Les échecs ambigus ne déclenchent pas de nouvelle tentative automatique.

Paramètres → E-mails SMTP permet de sélectionner un serveur autorisé par l’exploitant, une adresse et le port 465 (TLS) ou 587 (STARTTLS). Le secret est chiffré, jamais renvoyé. Un changement de serveur ou d’adresse exige un nouveau secret. Les permissions administrateur, le mot de passe de confirmation, la révision concurrente et la protection MFA existante sont conservés.

## Exploitation

Ajouter les destinations nécessaires dans `IMAD_SMTP_ALLOWED_HOSTS` (liste de noms DNS séparés par virgules), dans le profil privé du serveur. Gmail reste disponible par défaut. Ne jamais utiliser ce réglage pour autoriser une destination non approuvée. La migration additive ajoute `gmail_config.smtpHost` avec le défaut Gmail et ne change aucun secret existant.

Pour Mailu, créer la boîte, enregistrer son secret uniquement dans le formulaire du dashboard, sélectionner le serveur mail et tester la connexion. Ne pas confondre ce test avec une preuve de délivrabilité. Vérifier aussi les MX de réception et SPF/DKIM/DMARC. L’envoi peut être direct vers les serveurs destinataires, si l’hébergeur l’autorise, ou passer par un relais choisi par le marchand. Aucun relais commercial n’est obligatoire. Si un relais est configuré, vérifier ses autorisations d’expéditeur : une identité non vérifiée peut être refusée même après une connexion SMTP réussie.

Avant activation, conserver une sauvegarde privée de la configuration Gmail chiffrée pour retour arrière. Ne pas remplacer l’envoi fonctionnel avant validation de l’identité et d’un envoi de test. Tester les invitations et réinitialisations sur un compte de recette explicitement autorisé ; ne pas réinitialiser les mots de passe réels pour une simple recette. Vérifier réception, dossier spam et en-têtes d’authentification. Ne pas publier les liens secrets ni les journaux de données personnelles.

Les routes et noms internes `/team/gmail` restent compatibles ; l’interface présente désormais E-mails SMTP.

Si le service web est volontairement limité au réseau local, ne pas lever ce blocage pour tester Gmail. Un [service d’envoi séparé](ACCESS_MAIL_WORKER.md) peut traiter la même file, avec son propre compte système et ses droits SQL limités. Sa réception et son activation doivent être vérifiées séparément ; un SMTP enregistré seul ne prouve pas que ce service fonctionne.
