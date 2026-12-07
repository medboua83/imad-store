## Portail opérateur séparé — candidat du 7 décembre 2026

Processus, base PostgreSQL, comptes et clés dédiés ; aucun accès universel aux boutiques. Profils privés hors code, rôle SQL sans écriture commerciale, bootstrap sur base vide et MFA obligatoire. Le marchand admin vérifie une demande nominative signée de cinq minutes, choisit diagnostics/catalogue/états des commandes et 15/30/60 minutes, décrit le motif et confirme avec mot de passe et MFA. Jeton aléatoire hashé côté boutique et chiffré côté portail ; preuves signées courtes non rejouables, lecture seule, limites réseau/TLS et liste d’origines autorisées. Révocation transactionnelle et historique en ajout seulement. Aucun contact client ni montant transmis, aucune écriture sur commande/paiement/stock/colis.

Migration additive 20261207140000_operator_support et droits nouveaux nécessaires avant activation du code. Guide docs/OPERATOR_PORTAL.md. Recette entre deux boutiques et un portail sur trois bases fictives passée ; validations UI, CI, domaine, DNS/TLS et mise en service à attester séparément. Aucun compte opérateur, secret MFA copié ni autorisation réelle créé par les tests. L’automatisation DATA reste en pause. Preuves privées : outputs/operator-support-20261207.

## Installation de boutiques clientes — 7 décembre 2026

Le lanceur de profils privés refuse, avant toute commande enfant ou connexion, les identifiants PostgreSQL absents et le mot de passe provisoire CHANGE_ME (y compris encodé), ainsi qu’un SITE_URL différent de l’origine HTTPS CORS_ORIGIN. Les profils générés restent des brouillons jusqu’à leur adaptation ; le lanceur exige une authentification PostgreSQL explicite par utilisateur/mot de passe. La maintenance par socket Unix reste hors de ce lanceur. Les installations autonomes et CRM conservent leurs identités, clés et stockage séparés.

Le kit inclut ACCESS_SMTP et la remise décrit Gmail ou une boîte SMTP approuvée, sans imposer de relais commercial ni embarquer de secrets IMAD. Recette locale réussie : 12 tests d’installateur, dont deux profils autonomes fictifs, et 6 parcours PostgreSQL avec un rôle applicatif limité. Preuves privées dans outputs/client-installation-20261207 ; contrôles GitHub et remise du kit à attester séparément. Aucun code du serveur web, schéma ou réglage de la boutique Hostinger n’est modifié par ce lot. L’automatisation DATA reste en pause ; le portail super-admin et les accès de support ne sont pas inclus.

## SMTP des e-mails d’accès — candidat du 6 décembre 2026

Prise en charge des serveurs SMTP autorisés par l’exploitant, Gmail conservé par défaut, adresse d’expéditeur identique au compte authentifié et secrets chiffrés. Migration additive smtpHost uniquement ; nouveau secret obligatoire au changement de serveur/adresse. Permissions, confirmation, révision et liens à usage unique existants conservés. Guide ACCESS_SMTP.md. Ne pas activer Mailu avant validation de son relais sortant et test de réception réel. Preuves privées outputs/mailu-access-20261206 ; aucune validation SES ou publication déduite du seul code.

## Finition mobile et prix — 26 novembre 2026

Candidat : contexte Femme/Homme conservé après effacement des critères, titre compact sur mobile, disponibilité explicitement libellée et contrôles tactiles à 320 px. Prix publics harmonisés par un formateur d’affichage seul ; ne pas localiser les nombres d’API, de paiements, de champs numériques ou des événements Meta. Statistiques : parcours détaillé repliable, réponses incomplètes rejetées, dernière lecture de même période conservée après échec. Photos et palette actuelles conservées, aucune migration ou modification de données commerciales. Guide docs/STOREFRONT_DISPLAY.md ; recettes/publication privées suivies dans outputs/mobile-delivery-finish-20261126. L’existence des fonctions ne vaut pas validation des e-mails réels, d’un coffre indépendant, des informations juridiques ou d’un vrai téléphone.

## Livraison autonome et bilan de préparation — 25 novembre 2026

Candidat : profil autonome à trois arguments sans UUID CRM, propriétaire de boutique lié à une base vide et CRM bloqué dans ce mode ; variante CRM conservée. Migration 20261125230000_standalone_store rend seulement companyId nullable, sans modifier les identités existantes. La garde de base vide couvre aussi tous les registres POS. Premier administrateur transactionnel, nom propre, contacts sociaux/WhatsApp vides, aucun Pixel et confirmation sur le site en autonome. Ne pas transformer le mode d’une base remplie par simple changement d’environnement.

Kit source complet avec packages/glob-compat, configuration npm sûre et guides portables ; exclusion du journal d’exploitation. Bilan privé GET settings/readiness protégé par settings.manage, sans écriture ou secret, MFA du compte courant uniquement. Santé publique operations/health : état minimal sans comptes ni volumes. Reçu hors serveur facultatif via IMAD_OFFSITE_STATUS_FILE, fichier régulier non modifiable par groupe/autres, date vérifiée de moins de 36 heures. Un SMTP configuré n’atteste jamais la réception d’un e-mail. Licence principale de réserve des droits existants, pas de concession publique MIT ; modèles de remise, notices et inventaire des dépendances à joindre.

Recette et publication suivies dans outputs/resale-completion-20261125 sur DATA. Aucun vrai colis, remboursement, test d’e-mail ou enrôlement MFA pour la recette. Les informations juridiques inconnues et secrets absents ne doivent pas être inventés ; ne jamais cocher les politiques du marchand à sa place. Les tarifs, photos, comptes, paiements, stock, files et historiques de la boutique active sont conservés.

## Sauvegarde chiffrée hors serveur — 25 novembre 2026

Outil scripts/offsite-recovery.py : archive age incluant dump PostgreSQL, photos, profils privés, code compatible et inventaire facultatif des droits ; clé secrète séparée. Recette sur un nouveau cluster local sans écoute TCP, sans profil exécuté ni worker. Manifestes et photos vérifiés, toutes les tables et séquences empreintées, références photos et déchiffrement des réglages contrôlés ; cluster arrêté puis copies claires supprimées. Échec d’arrêt : conserver la copie privée pour examen. Aucune restauration sur la base active. Guide docs/RECOVERY_OPERATIONS.md ; données fictives exclusivement en CI. La copie ponctuelle DATA n’est pas une sauvegarde cloud automatique ; destination durable, rétention, surveillance et clé de récupération indépendante à convenir avant une offre de service. Preuves privées : outputs/offsite-recovery-20261125 sur DATA.

## Personnalisation publique — 25 novembre 2026

Section Paramètres → Identité de la boutique : nom, logos clair/sombre importés, couleurs principale/accent/fond et coordonnées publiques, aperçu privé et publication explicite. Valeurs par défaut IMAD conservées sans surcharge de palette ; distinction entre e-mail public, SMTP et identité juridique. Écriture protégée par settings.manage et révision atomique, relecture après réponse perdue. Migration additive 20261125190000_store_branding : nouvelle table seule, aucun enregistrement initial. Les commandes, paiements, stock, photos, transporteur, CRM, Pixel et comptes MFA restent inchangés. Guide docs/STORE_BRANDING.md. Tests/publication suivis sur DATA dans outputs/store-branding-20261125.

# Imad Store — AI Development Guide

The Git repository is the source of truth for code and checked-in project context. Read `docs/PROJECT_MEMORY.md`, `docs/CURRENT_STATUS.md`, and `docs/ROADMAP.md` before work. Verify state against actual code and tests; these documents may be stale.

Never commit `.env*`, secrets, customer information, backups, MongoDB dumps, unredacted reports, or generated build artifacts. No destructive database operations or `prisma db push` on the active MongoDB database. Treat webhook delivery as a real external action. Do not create or resend orders without explicit consent, and preserve historical outbox cutoff. Prefer audit → candidate → backup → tests → explicit apply → rollback, with a unique TXT report for each script run. The local source path is deployment-specific and is not a portable repository path.
