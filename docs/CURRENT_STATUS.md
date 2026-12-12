## Page publique Live — candidat du 12 décembre 2026

Salle publique Live Shopping. Sur ordinateur et en paysage large, la vidéo verticale et la fiche produit agrandie sont centrées ensemble sur fond espresso. L’écart entre fiche et image 9:16 reste inférieur à 74 px dans les formats testés. Le lecteur reste dégagé, y compris ses commandes natives. Sur téléphone et tablette en portrait, la barre d’achat reste sous la vidéo. Photo, référence, prix et disponibilité du produit présenté visibles dans les cinq formats. Couleurs en stock sur la fiche large, rupture explicite sur le bouton. Formulaire à défilement propre, choix épinglé et même lecteur pendant les changements de produit.

Recette locale : 22 scénarios UI réussis, compilation web réussie et lint sans erreur (avertissement commerce-tab préexistant). Cinq formats de 390 × 844 à 1440 × 900, cas additionnel 320 × 568, formulaire ordinateur/téléphone, rupture, consentement, plein écran, diffusion et sélection épinglée.

Aucun endpoint, schéma, clé ou accès nouveau ; pas de modification des photos, prix, stock, paiements ni données commerciales. Le gestionnaire de clés de la PR #221 reste une activation séparée non autorisée à ce stade. Les trois contrôles applicatifs et verify de la PR #221 sont réussis (795 UI), fusion ac2206d ; la version f857494 est déployée sur la seule démo. Ce nouveau rendu reste candidat tant que sa publication n’est pas attestée dans les preuves privées outputs/live-public-studio-20261212 sur DATA. Production et portail opérateur exclus, sauvegardes automatiques toujours en pause.

## Régie vidéo et gestion de clé — candidat du 12 décembre 2026

Panneau Connexion OBS en français/arabe, adresse copiée séparément, clé masquée par défaut et jamais préchargée. Consultation et régénération ADMIN avec mot de passe et MFA éventuelle, limitation des essais et historique sans secret. Affichage éphémère 60 s, retrait au départ/masquage/déconnexion ; rotation séparée avec avertissement de coupure OBS, révision, identifiant idempotent et copie age avant modification. Service Unix root dédié à un seul UID marchand et au seul flux configuré ; aucun shell, port TCP ou lecture de fichier protégé par le serveur web. Retour arrière et journal de reprise. Pas de schéma nouveau. Script d’installation explicite limité à la démo, sans régénération pendant l’installation ; activation de ce nouvel accès au secret à confirmer séparément.

Lecteur MediaMTX : cadrage intégral et fond flouté issu du même MediaStream pour remplir la zone sans deuxième connexion ; option Remplir/Entier sans redémarrage du lecteur. Pause/fin liées au fond ; aucune inspection de YouTube. Photographies et parcours commerciaux inchangés.

Recette locale : 22 tests serveur/installation sur PostgreSQL jetables, 8 contrôles du gestionnaire et 20 scénarios UI réussis, construction backend/web et lint sans erreur (avertissement commerce-tab préexistant). Rotation réelle d’une clé fictive dans un MediaMTX local : ancienne 204 avant puis 401 après, nouvelle 204, idempotence et récupération age vérifiées ; processus et clés de test supprimés. Cela ne constitue pas une rotation de la clé réelle, une recette OBS Windows ou une activation du service root sur le VPS. État précédent : PR #219/#220 fusionnées et lecteur de la démo publié ; production conservée, sauvegardes automatiques en pause. Preuves privées outputs/live-console-20261212 sur DATA.

## Vidéo MediaMTX — candidat du 12 décembre 2026

Choix par session YouTube/MediaMTX, valeur historique YouTube conservée, activation explicite propre au profil de chaque boutique. Chemin de lecture et adresse WHIP calculés côté serveur, sans URL arbitraire ni clé dans la régie ou la réponse publique. Création/démarrage refusés si le service est désactivé ; changement de source avant démarrage uniquement. Migration additive videoProvider et contrôle SQL des valeurs. Lecteur au clic, instance conservée pendant les changements de produit ; arrêt du lecteur MediaMTX à la fin. Permissions, checkout épinglé, stock, paiements et isolation des boutiques conservés.

Déploiement accompagné MediaMTX 1.22.1 depuis la distribution officielle épinglée par SHA-256, service sans connexion interactive, limites 512 Mo/un cœur, aucun enregistrement ni transcodage. Installation privée réellement exécutée sur le VPS et contrôlée en boucle locale : environ 12 Mo au repos, services marchands inchangés. L’exposition publique, les identifiants OBS, la publication applicative et la validation réseau restent des étapes séparées ; ne pas annoncer un remplacement de YouTube en production. Guides et modèles publics sans secrets dans ops/mediamtx et docs/LIVE_MEDIAMTX.md. Preuves privées outputs/mediamtx-20261212 sur DATA. Automatisation des sauvegardes toujours en pause.

Recette locale : 21 scénarios API/installation sur PostgreSQL jetables, 18 scénarios UI et 14 contrôles en-têtes/kit réussis ; compilations backend/web et lint sans erreur (avertissement commerce-tab préexistant). Relais d’une mire verticale H264/Opus et lecture WebRTC réelle dans quatre dimensions contrôlés. Ces résultats ne constituent ni une recette OBS Windows, ni un test téléphone physique, ni une garantie de charge/latence du réseau public.

## Playlist animateur et live vertical — candidat du 12 décembre 2026

La playlist est destinée à l’animateur, pas à une sélection libre des spectateurs : produits existants du catalogue administrateur paginé, recherche nom/référence, photos, prix et ordre préparé. Le live actif vient en premier dans la régie ; clic direct sur une vignette, indication « À l’antenne », Précédent/Suivant conservés. Sélection contrôlée par permission, révision et appartenance/publication du produit ; historique en ajout seulement, re-sélection du même article sans doublon. Le checkout déjà commencé conserve son produit.

Salle publique à la taille de la fenêtre, lecteur 9:16, produit/commande adjacents sur ordinateur, barre compacte et formulaire défilant sur téléphone. Plein écran natif sur demande explicite, repli expliqué en cas de refus du navigateur ; aucune garantie de masquage des barres du navigateur sur tous les appareils. Catalogue et navigation habituels conservés hors /live.

Recette : 20 tests serveur/installation sur PostgreSQL jetables, 12 scénarios UI dans cinq dimensions téléphone/tablette/ordinateur et 14 contrôles kit/en-têtes réussis. Compilations backend/web réussies, lint sans erreur (avertissement commerce-tab préexistant). Le navigateur automatisé a refusé le plein écran natif ; tentative sur la salle entière et repli vérifiés, entrée/sortie native sur appareil réel restant à valider. Preuves privées outputs/live-shopping-vertical-20261212 sur DATA. PR #218 en brouillon, aucun déploiement, aucune donnée commerciale réelle modifiée. OBS simultané, éligibilité aux directs, charge et téléphones physiques restent à vérifier. Sauvegardes automatiques toujours en pause.

## Live Shopping — candidat du 12 décembre 2026

Régie `/admin?tab=live` et page publique `/live?session=…`, sélection ordonnée de produits publiés, programmation indicative, un seul live actif, commandes épinglées vingt minutes et historique en ajout seulement. Les stocks/prix, la confirmation, le CRM et le transporteur restent gérés par le checkout existant ; sélection signée par boutique et idempotence dans la transaction de réservation. Une livraison ne devient jamais un paiement. Accès à la régie `content.manage`, chiffres supplémentaires seulement avec `orders.read` ou `analytics.read`. Compteur facultatif de pages actives consentantes, DNT/GPC et exclusion admin, mémoire limitée et expiration 45 s ; aucune audience Instagram inventée.

Choix utilisateur : diffusion simultanée OBS vers Instagram et YouTube, lecteur YouTube au clic dans le site, identifiant vidéo modifiable avant démarrage. Aucune intégration directe d’un live Instagram supposée disponible. Migration additive `20261212110000_live_shopping`, droits neufs et script de mise à niveau séparé, guide LIVE_SHOPPING distribué au kit. Aucun secret de diffusion enregistré.

Recette locale : 19 scénarios serveur/installation, 9 scénarios UI (390/844, 844/390, 768/1024, 1024/768, 1440/900) et 14 contrôles kit/en-têtes réussis ; compilations backend/web réussies, lint sans erreur avec un avertissement préexistant commerce-tab. Deux clients reçoivent le changement sans recréer le lecteur, sélection A conservée lors du passage à B, reprise incertaine avec la même clé, paiement en attente et stock décrémenté une seule fois. PostgreSQL jetables arrêtés et supprimés. Preuves privées outputs/live-shopping-20261212 sur DATA, sans données commerciales réelles.

Candidat non déployé : aucune production, démo publiée, connexion Meta, commande réelle, émission vidéo, colis, paiement ou e-mail modifié. La chaîne fournie est publique et sa vidéo enregistrée a réellement été lue dans le lecteur local avec référent HTTP. Accès YouTube Live/Instagram Live Producer, OBS, latence d’un direct, appareils physiques, capacité de charge et mise en service de démonstration restent à attester séparément. Les sauvegardes automatiques restent en pause.

## Service d’e-mails séparé — candidat du 11 décembre 2026

File d’accès existante conservée, traitement ponctuel sous un utilisateur et un rôle SQL dédiés : aucun serveur HTTP, CRM ou transporteur lancé. Le rôle lit les seules colonnes de compte nécessaires, sans hash de mot de passe ni accès commercial ; écrit uniquement l’état de la file. Répartiteur root protégé, résolution Gmail bornée à chaque passage puis enfant sans privilège, réseau limité à sa boucle locale et à l’IPv4 SMTP épinglée, certificat vérifié pour smtp.gmail.com. Aucun changement du profil réseau du web ni activation de production. Timer sans chevauchement, revendication atomique et absence de relance automatique après échec ambigu. Guide ACCESS_MAIL_WORKER et modèles inclus au kit ; profils privés supplémentaires exclus de la distribution. Installation et réception automatiques à attester séparément dans les preuves privées outputs/demo-mail-service-20261211, sans les déduire du seul code. Les sauvegardes automatiques restent en pause.

La recette SMTP précédente a réellement reçu une invitation et une récupération dans la boîte du propriétaire, hors spam, via deux envois ponctuels ciblés. Le compte fictif a été désactivé et ses liens révoqués. Le web reste isolé et son test SMTP direct bloqué ; la recette ponctuelle ne prouvait pas l’envoi automatique. Production, données commerciales et comptes existants conservés. Les anciennes notes SMTP non configuré ci-dessous sont historiques, pas l’état courant.

## Domaine marchand et contrôles avant remise — candidat du 11 décembre 2026

Nouvelle commande installateur `store:domain`, sans profil privé ni écriture : origine HTTPS exacte, destinations IPv4 publiques attendues, contrôle de toutes les adresses résolues, TLS approuvé et réponse GET /health sans redirection. Certificat proche de son échéance, destination imprévue, IPv6 non vérifiée, erreur réseau ou réponse incorrecte : résultat non validé. Le contrôle ne prouve ni l’identité de la boutique, ni le SMTP, ni une recette commerciale. Guide MERCHANT_DOMAIN inclus au kit ; changement de domaine documenté sans nouvelle identité/base/clé et sans déplacement implicite des e-mails. Aucun code applicatif, schéma ou service actif modifié. Tests et contrôles GitHub à attester dans les preuves privées outputs/merchant-domain-20261211 sur DATA ; ne pas annoncer le candidat publié avant vérification.

État antérieur vérifié : PR #213 fusionnée 6238cfe, sept parcours de livraison isolée et quatre contrôles GitHub réussis. Le 10 décembre, sauvegarde réelle de la démonstration transférée chiffrée sur DATA et restaurée sur un cluster temporaire : 44 tables, sept images et douze empreintes commerciales comparées. Reçu enregistré uniquement sur la démo, passée à 5/9 ; production conservée. Le 11 décembre, intégrité de l’archive relue après reconnexion DATA. Le propriétaire confirme que le SMTP de la démo n’est pas encore enregistré : aucun e-mail réel attesté. Identité/conditions commerciales du marchand et appareils physiques restent à valider ; automatisation des sauvegardes toujours en pause.

## Première livraison et isolation de deux boutiques — recette du 10 décembre 2026

La recette d’installation est étendue à une seconde boutique vide, dans un autre processus, avec ses propres base, rôle applicatif limité, propriétaire, domaine, clés et dossier de médias. Publication du premier article et première commande par les API habituelles, reprise idempotente, livraison administrative simulée, stock et paiement conservés, historique sans doublon. Sessions croisées, identifiants commerciaux étrangers et lecture SQL entre rôles refusés ; données commerciales de la première boutique comparées avant/après. Aucun transporteur, CRM, Meta ou SMTP réel n’est sollicité. Les résultats définitifs et le nettoyage sont à lire dans les preuves privées outputs/merchant-delivery-20261210 sur DATA. Aucun changement de code applicatif ni activation de production dans ce lot ; sauvegardes automatiques toujours en pause.

État publié vérifié : PR #212 fusionnée 258dd1f, quatre contrôles GitHub réussis, source 5acc77a activée uniquement sur le portail opérateur. Huit tests d’intégration et 44 scénarios UI réussis. Recherche HTTPS relue : quatre interventions, une pour « validation », remise à zéro correcte, session renouvelée normalement. Profil et données opérateur conservés ; processus, versions et profils de production et de démonstration inchangés. Commande fictive BA0C5BA8 relue en démonstration : livrée par l’administration, paiement en attente et aucun colis Olivraison ; bilan marchand 4/9. Ces vérifications ne valent ni envoi réel ni certification commerciale.

## Recherche des interventions opérateur — candidat du 10 décembre 2026

Le portail retrouve les interventions anciennes par nom ou domaine, sans la limite d’affichage des 100 dernières. Pagination par vingt lignes, ordre date/identifiant stable, curseur vérifié pour le compte connecté et recherche littérale sans distinction de casse. API initiale conservée pour les anciens clients. L’affichage d’une ancienne demande n’accorde ni ne prolonge un accès. Erreur de lecture : liste antérieure conservée et signalée ; déconnexion : critères et résultats retirés. Une recherche saisie pendant un chargement n’est pas effacée. Aucun changement de schéma, permission, domaine autorisé ou donnée commerciale. Recettes et publication à attester séparément dans les preuves privées outputs/operator-directory-20261210 sur DATA. Production et démonstration exclues des modifications ; sauvegardes automatiques toujours en pause.

État précédent vérifié : PR #211 fusionnée 0b051a9 et correction des sessions activée uniquement sur le portail opérateur, source c3d7ebe ; quatre contrôles GitHub réussis, 38 scénarios UI et six parcours de livraison isolés réussis. Production et démonstration conservées.

## Sessions opérateur fiables — candidat du 10 décembre 2026

Défaut observé en HTTPS : après expiration, l’actualisation du portail affichait « No token provided ». Correctif limité aux fichiers publics opérateur : explication française, renouvellement d’une lecture GET au plus une fois pour le même identifiant et la même version de compte, retrait des données/codes et focus de connexion si refus ou changement de compte. Aucun POST de demande, import ou lecture signée n’est répété. Attente réseau limitée à quinze secondes, sans prétendre annuler le traitement serveur ; une panne initiale ne déclenche pas de renouvellement. Cookies HttpOnly, MFA, signature, révocation, bases et permissions inchangés. Recettes et mise en service à attester dans les preuves privées outputs/portal-commercial-20261210 sur DATA ; ne pas déduire la publication de cette note. Production exclue, sauvegardes automatiques toujours en pause.

Le lot précédent PR #210 est fusionné c10df33 et activé sur la seule démonstration, source 5fd1b9d : quatre contrôles GitHub réussis, 37 scénarios locaux et vérification HTTPS/responsive. Empreintes des données commerciales et médias inchangées ; processus/configurations de production et du portail opérateur conservés. Les notes de candidat plus anciennes ne décrivent pas la publication courante.

## Accompagnement du premier catalogue et démonstration — candidat du 10 décembre 2026

Aide contextuelle depuis une fiche produit lorsque les catégories sont réellement chargées et vides ; navigation vers la création habituelle et retour sans perdre la saisie de l’onglet ouvert, sans sauvegarde implicite. Français/arabe, permissions existantes, pas de faux catalogue vide après erreur initiale. Mode de présentation `IMAD_DEMO_MODE=true` exclusivement côté serveur : bandeau bilingue vitrine/admin, consigne au checkout, robots noindex et désactivation des composants de suivi automatique/Pixel/bouton WhatsApp flottant. L’environnement doit toujours être isolé et ses connexions sortantes désactivées ; le mode ne transforme pas les écritures en simulation. Aucune migration ni dépendance nouvelle. Compilation web et contrôle TypeScript réussis ; 37 scénarios UI distincts réussis (32 en configuration normale et 5 avec démonstration activée), de 320 à 1440 px, français/arabe, absence de suivi automatique en démonstration. Lint sans erreur, avertissement préexistant commerce-tab. Vérifications GitHub et activation de démonstration à attester séparément dans les preuves privées outputs/onboarding-demo-20261210 sur DATA. Production inchangée et sauvegardes automatiques toujours en pause.

La correction précédente du support a été fusionnée dans la PR #209 (f0df382) puis activée uniquement sur le portail opérateur, source 3921b54 ; les demandes expirées et leur absence d’accès actif ont été vérifiées. Les notes historiques de candidat ci-dessous ne valent pas état du déploiement courant.

## Expiration des demandes de support — candidat du 9 décembre 2026

Correction limitée au portail opérateur : demande expirée distincte de l’attente du marchand, validité affichée, code retiré à l’échéance sans nouvelle demande automatique. L’autorisation accordée garde sa durée indépendante ; son expiration retire les lectures et le résultat courant. Heure de lecture serveur ajoutée à la liste existante, sans migration ni changement des contrôles de consentement, MFA, signature, révocation ou isolation des boutiques. Une validité manquante exige une actualisation. Guide OPERATOR_PORTAL actualisé. Recettes locales et contrôle en ligne suivis dans les preuves privées outputs/support-expiry-20261209 sur DATA. Candidat non déployé ; boutique de production et automatisation des sauvegardes inchangées.

## Dépendance obsolète retirée — candidat du 9 décembre 2026

Le contrôle GitHub de la recette a détecté les avis GHSA-qmhq-mh7j-xr7c et GHSA-77w5-j825-v4qm sur le pilote MongoDB 6.21.0. Aucun import de ce pilote n'existe dans le code courant : les deux déclarations web/backend et leurs dépendances exclusives sont retirées, sans changer les versions des autres bibliothèques. PostgreSQL et les protections qui refusent les anciennes URL MongoDB sont conservés. L'inventaire des licences est régénéré. Ce candidat ne modifie ni le schéma ni les données, et n'est pas déployé en production. La recette réelle ci-dessous porte sur la release applicative existante ; les vérifications du candidat de dépendances sont suivies séparément.

## Recette réelle de la démonstration — 9 décembre 2026

Les espaces `demo.imadmode.com` et `operateur.imadmode.com` répondent en HTTPS. Les propriétaires ont activé personnellement la MFA. Le support nominatif a été autorisé sur la démonstration, utilisé en lecture seule puis révoqué ; une nouvelle lecture a été refusée en HTTP 403 sur la boutique et le portail. Une seule autorisation existe, révoquée, et aucun accès actif ne reste. La production n'est pas une destination approuvée du portail.

La démonstration autonome a ensuite été sauvegardée et testée depuis le navigateur : première catégorie, produit avec visuel synthétique, brouillon absent de la vitrine puis publication, recherche par référence permanente et lien direct, panier, contrôle de quantité et checkout. Une seule commande fictive a été créée, puis passée manuellement de Confirmée à Expédiée et Livrée. Le stock fictif est passé de 5 à 4 unités, le total est resté à 130 MAD et le paiement à PENDING. Aucun colis Olivraison, envoi CRM ou e-mail externe n'a été créé. Le suivi était une simulation administrative, pas une validation de l'API du transporteur.

Les affichages de checkout et de fiche commande ont été examinés à 390 et 1440 pixels, sans débordement horizontal observé. Aucun vrai téléphone n'a été testé. Six parcours supplémentaires ont réussi sur un cluster PostgreSQL local temporaire : installation et droits, commande répétée/annulation, caisse/retours, historique d'incident et récupération d'accès avec messagerie simulée. Le cluster temporaire a été arrêté et retiré.

Le bilan de démonstration est passé de 2/9 à 4/9 : coordonnées publiques, identité et textes commerciaux validés par le marchand, délais et conditions de retour, SMTP avec réception réelle et reçu de restauration hors serveur restent à préparer pour chaque client. Ne pas cocher ces points artificiellement ni réutiliser les données privées IMAD pour les remplir. Les exemples fictifs sont conservés uniquement dans la démonstration. Release, profil et processus de production sont inchangés ; l'automatisation des sauvegardes DATA reste en pause.

Cette recette n'a nécessité aucun changement du code applicatif ni déploiement en production. La révision applicative vérifiée reste `e4646d5660074d0909151cf86bd8d8ee8704301c`. Les relevés et rapports privés sont conservés sur DATA, hors du dépôt.

## Prise en main marchand — candidat du 8 décembre 2026

Nouveau parcours Bien démarrer (/admin?tab=setup), accès settings.manage et raccourci depuis la vue d’ensemble. Réutilise le bilan serveur, recommande une étape, garde les autres contrôles repliables et distingue les essais personnels (e-mails, informations commerciales, appareils et démonstration isolée). Aucun réglage ne peut être coché artificiellement ni écrit depuis le parcours. Actions selon les permissions, ancienne réponse incomplète refusée en guidé, dernière lecture datée conservée après panne sans recommandation actualisée fictive. Français/arabe et charte existante.

Deux contrôles ajoutés au bilan : produit effectivement public avec photo renseignée et produit public à prix positif avec une variante en stock. Même prédicat que le catalogue, exclusion des démonstrations historiques, lecture PostgreSQL cohérente en RepeatableRead. Aucune migration, dépendance, permission nouvelle ou modification commerciale. Guide MERCHANT_ONBOARDING inclus au kit. Recette locale : 17 tests serveur/installation/catalogue et 42 tests UI ciblés réussis, plus 15 contrôles d’installateur ; compilation web/backend et lint sans erreur (avertissement préexistant commerce-tab). Contrôles GitHub et mise en service à attester séparément. Preuves privées outputs/merchant-onboarding-20261208.

État précédent vérifié : PR #206 fusionnée ecf5fa2, quatre contrôles GitHub réussis sur b512e52 (706 UI), kit et rapport conservés sur DATA. Portail opérateur non activé ; API support 404 observée sur la boutique le 8 décembre, accès SSH absent, domaine/propriétaire/MFA à préparer avant mise en service réelle. Ne pas annoncer le portail en production ni créer d’autorisation réelle pour une recette. La boutique reste disponible ; ce nouveau lot ne doit pas perturber sa production. L’automatisation DATA reste en pause.

## Portail opérateur séparé — candidat du 7 décembre 2026

Processus, base PostgreSQL, comptes et clés dédiés ; aucun accès universel aux boutiques. Profils privés hors code, rôle SQL sans écriture commerciale, bootstrap sur base vide et MFA obligatoire. Le marchand admin vérifie une demande nominative signée de cinq minutes, choisit diagnostics/catalogue/états des commandes et 15/30/60 minutes, décrit le motif et confirme avec mot de passe et MFA. Jeton aléatoire hashé côté boutique et chiffré côté portail ; preuves signées courtes non rejouables, lecture seule, limites réseau/TLS et liste d’origines autorisées. Révocation transactionnelle et historique en ajout seulement. Aucun contact client ni montant transmis, aucune écriture sur commande/paiement/stock/colis.

Migration additive 20261207140000_operator_support et droits nouveaux nécessaires avant activation du code. Guide docs/OPERATOR_PORTAL.md. Recette entre deux boutiques et un portail sur trois bases fictives passée ; validations UI, CI, domaine, DNS/TLS et mise en service à attester séparément. Aucun compte opérateur, secret MFA copié ni autorisation réelle créé par les tests. L’automatisation DATA reste en pause. Preuves privées : outputs/operator-support-20261207.

## Installation de boutiques clientes — 7 décembre 2026

Le lanceur de profils privés refuse, avant toute commande enfant ou connexion, les identifiants PostgreSQL absents et le mot de passe provisoire CHANGE_ME (y compris encodé), ainsi qu’un SITE_URL différent de l’origine HTTPS CORS_ORIGIN. Les profils générés restent des brouillons jusqu’à leur adaptation ; le lanceur exige une authentification PostgreSQL explicite par utilisateur/mot de passe. La maintenance par socket Unix reste hors de ce lanceur. Les installations autonomes et CRM conservent leurs identités, clés et stockage séparés.

Le kit inclut ACCESS_SMTP et la remise décrit Gmail ou une boîte SMTP approuvée, sans imposer de relais commercial ni embarquer de secrets IMAD. Recette locale réussie : 12 tests d’installateur, dont deux profils autonomes fictifs, et 6 parcours PostgreSQL avec un rôle applicatif limité. Preuves privées dans outputs/client-installation-20261207 ; contrôles GitHub et remise du kit à attester séparément. Aucun code du serveur web, schéma ou réglage de la boutique Hostinger n’est modifié par ce lot. L’automatisation DATA reste en pause ; le portail super-admin et les accès de support ne sont pas inclus.

## SMTP des e-mails d’accès — candidat du 6 décembre 2026

Prise en charge des serveurs SMTP autorisés par l’exploitant, Gmail conservé par défaut, adresse d’expéditeur identique au compte authentifié et secrets chiffrés. Migration additive smtpHost uniquement ; nouveau secret obligatoire au changement de serveur/adresse. Permissions, confirmation, révision et liens à usage unique existants conservés. Guide ACCESS_SMTP.md. Ne pas activer Mailu avant validation de son relais sortant et test de réception réel. Preuves privées outputs/mailu-access-20261206 ; aucune validation SES ou publication déduite du seul code.

## Recherche globale de la gestion Produits — candidat du 3 décembre 2026

Extension du socle publié PR #202 : pagination 24 fiches et recherche/filtres sur toutes les fiches quand le catalogue dépasse la lecture initiale de 100. Compteurs globaux indépendants des filtres, variantes recherchées ensemble, conservation des brouillons, erreurs sans faux zéro et réponses obsolètes ignorées. Aucune migration, dépendance ou écriture commerciale. Guide CATALOGUE_OPERATIONS.md ; preuves privées outputs/admin-catalogue-global-20261203. Tester puis attester la révision exacte avant publication. L’automatisation DATA reste en pause.

## Références et opérations globales — publiées PR #202, 3 décembre 2026

Référence produit permanente P-000001 distincte du SKU, migration additive et immutabilité PostgreSQL ; lien /p/<référence> après renommage, affichage fiche/cartes/admin et recherche référence/SKU littérale. Inventaire paginé côté serveur, compteurs globaux de la vue d’ensemble respectant les permissions et tri/livraison repliés sur téléphone. Aucun paiement, stock, photo, commande ou envoi modifié par les nouvelles lectures. Migration à sauvegarder et tester avant activation ; ne jamais effacer les références déjà diffusées au retour de code. Guide CATALOGUE_OPERATIONS.md. Tests, aperçu et publication doivent être attestés séparément. L’automatisation DATA reste en pause ; messagerie Meta et portail support non inclus.

## Détourage sous service protégé — correctif du 1 décembre 2026

Le test d’une photo sans cache dans le dashboard réel révèle le cache hors ReadWritePaths et la limite mémoire de 2 Gio du service web. Les recettes précédentes hors unité et les photos déjà en cache ne prouvaient pas ce parcours. Correctif candidat : calcul dans un service dédié sous le même utilisateur, socket Unix 0600 dans un cache privé déjà autorisé au service web, plafond séparé de 8 Gio/2 CPU. Production Linux sans socket : détourage indisponible, aucun calcul direct dans le processus web. Photos publiées, données commerciales et autres champs du contenu conservés. Guide docs/AUTO_CUTOUT.md ; preuves privées outputs/auto-cutout-20261201/real-test.

## Détourage automatique — candidat du 1 décembre 2026

Option du bandeau couture : les produits choisis sans silhouette dédiée reçoivent une copie transparente locale dans le brouillon, jamais une publication implicite. Photos du catalogue et visuels déjà dédiés conservés. Installation CPU optionnelle et contrôlée, traitement exclusif, cache persistant et limites ; aucune migration ni écriture sur les données commerciales. Guide docs/AUTO_CUTOUT.md. Tests locaux des routes/masques réussis ; vérifications GitHub et recette du moteur serveur à confirmer avant publication.

## Cadrage couture desktop — 1 décembre 2026

Correction demandée après l’aperçu : réduire les bandes latérales inutilisées. À partir de 1024 px et avec au moins trois produits, scène plus haute recadrée dans le hero et silhouettes latérales écartées ; proportions natives, photos, texte, ordre et défilement conservés. Le bas des vêtements peut être hors cadre, les visages restent visibles ; aperçu à valider avant activation réelle. Téléphone/tablette et sélections courtes inchangés. Aucun réglage ou donnée de production modifié.

## Hero Défilé couture — candidat du 1 décembre 2026

Présentation optionnelle du contenu, sans modification automatique du site actif : trois silhouettes indépendantes, informations du produit central, glissement doux automatique6,5s, toucher/clavier, pauses interaction/visibilité/mouvement réduit. Les photos dédiées sont associées aux identifiants de produits, restent indépendantes du catalogue et se gèrent dans Contenu du site ; défaut Collection3D inchangé. Pas de montage généré en production ni de reconstitution des vêtements ou membres manquants. Détourage classique expressément autorisé par le marchand ; trois copies préparées localement, pixels RGB des originaux conservés, fond seul masqué. Les nouvelles photos doivent être préparées puis importées : aucun détourage serveur automatique annoncé.

Champs JSON optionnels heroLayout/heroProductVisuals, permissions/révision/brouillon/publication/restauration existants, validation stricte des images et doublons. Aucun schéma, commande, stock, paiement, produit, intégration ou réglage actif modifié par le code seul. Guide docs/HERO_COUTURE.md ; captures/recette privées dans outputs/hero-couture-integration-20261201. Vérifier la révision exacte avant toute fusion/publication ; l’activation et l’import réels doivent être attestés séparément.

## Harmonisation de la vitrine — 1 décembre 2026

Correctif de l’outil de développement cross-spawn 7.1.2 (GHSA-ghv9-86vm-4v8m) : seule cette entrée du verrou change, sans dépendance de production ni schéma modifié.

Candidat issu de l’audit visuel : cadres portrait arrondis et contour unique partagés par accueil/catalogue, chiffres de prix sans empattements, actions de même famille et aides plus lisibles. Catalogue mobile compact sans supprimer filtres, tri, univers ni pagination ; description masquée sur les petites cartes, titre et prix prioritaires. Photos originales, prix, variantes, sélection/ordre du dashboard et données commerciales conservés.

Hero : les côtés ne montrent plus de légende coupée. Rotation circulaire 3D automatique toujours sur huit secondes, avec lecture stable 5,2 secondes puis déplacement adouci 2,8 secondes ; perspective atténuée. Arrêts survol/toucher/clavier/visibilité/mouvement réduit conservés, reprise sans saut et aucun produit cloné. Une vue photo différente ne doit pas être choisie automatiquement dans les réglages du marchand. Pas de backend, dépendance, migration ou écriture de commande/paiement/stock. Les captures et preuves privées sont dans outputs/storefront-harmony-20261201 ; publier seulement après tests de cette révision et vérification du candidat.

## Hero Collection Carousel — 30 novembre 2026

Rendu approuvé : cartes portrait à angles arrondis, fond encre et accents dorés, rotation circulaire 3D continue (un produit toutes les huit secondes), glissement avec inertie et sélection latérale. Cette décision remplace les arches et les transitions natives discrètes des versions précédentes. La sélection et l’ordre viennent toujours du dashboard, les photos restent intactes et les informations/actions proviennent du produit au premier plan. Aucun schéma, dépendance ou réglage marchand modifié.

Arrêt au survol, au focus clavier, après interaction, hors écran, onglet masqué et mouvement réduit ; reprise explicite au clavier. Les contrôles discrets restent utilisables au clavier. Le premier écran public mesure son en-tête et son dock ; les aperçus privés restent indépendants. Photos entières, prix et promotions réels, couleurs disponibles et liens existants. La recette utilise exclusivement les fixtures isolées et des lectures publiques, sans commande réelle. Tests et publication doivent être attestés sur la révision exacte ; ne pas déduire l’activation de cette note.

## Aperçu fashion après audit — 29 novembre 2026

Le marchand demande un aperçu avant toute publication. Candidat local uniquement : les trois arches et le cycle 3D automatique de sept secondes sont conservés. Les originaux sont affichés entièrement, y compris sur ordinateur ; les informations de la carte centrale sont plus compactes, avec nom/prix sur une ligne lorsque la largeur le permet. Sur téléphone, la carte active occupe50% du bandeau et ses voisines42%, avec interpolation native des largeurs lors de la rotation. Texte du bouton14px minimum mobile, titres visuels sobres sans émojis ni suffixe après séparateur ; nom complet conservé pour l’accessibilité, les photos et la fiche. La ligne de marque redondante est masquée visuellement ; palette existante, ivoire et ombres adoucies. Aucun fichier photographique, produit, ordre de sélection, backend, dépendance, schéma ou réglage marchand modifié.

Rendu explicitement validé par le marchand le 29 novembre 2026 : publier après réussite des vérifications de cette révision, mettre à jour le dépôt puis contrôler le défilement 3D mobile et ordinateur en ligne. Recettes et captures privées dans outputs/hero-fashion-refinement-20261129 sur DATA. Les validations de la PR191 concernent la version précédente, pas ce nouveau candidat.

## Hero à arche unique — rendu validé, 28 novembre 2026

Le marchand demande une seule arche fine par carte, les informations sous la photo centrale et la suppression des grands espaces. Les cadres publics occupent 36 % du bandeau chacun, et la trajectoire est bornée pour un léger chevauchement ; les informations sont regroupées sans vide avant le bouton. L’aperçu précédent côte à côte est rejeté : suppression de la seconde découpe en arche et du padding du cadre. Bordure unique, rayon supérieur dérivé de la largeur réelle et légende en dessous à tous les formats. Le budget de hauteur du premier écran, les photos source, l’ordre choisi, la rotation circulaire7s et ses pauses sont conservés. Sur ordinateur peu haut, le produit central est cadré de plus près ; les aperçus latéraux conservent la photo entière. Aucun fichier photo n’est modifié.

Rendu validé explicitement par le marchand : poursuivre les tests, la fusion et la publication après réussite des vérifications de la révision exacte. Aucun changement de backend, schéma, intégration ou donnée commerciale. Recette privée dans outputs/home-hero-tight-20261128 sur DATA.

## Hero fashion à rotation circulaire — 28 novembre 2026

Trois originaux distincts restent visibles aussi sur téléphone, avec le produit actif au premier plan. Son nom, prix, couleurs et action sont contenus dans son propre cadre. Les deux côtés occupent la largeur sans colonnes vides. Une trajectoire circulaire avec profondeur remplace les fondus indépendants ; la taille de la scène reste stable. La sélection et l’ordre du dashboard, le cycle de sept secondes et les arrêts survol/toucher/clavier/onglet masqué/hors écran/mouvement réduit sont conservés. Les commandes restent accessibles au clavier et discrètes par défaut.

Aucune photo générée, donnée commerciale, dépendance, migration ou intégration modifiée. Recettes isolées, comparaison visuelle et preuves privées dans outputs/home-hero-orbit-20261128 sur DATA. Ne pas annoncer l’activation avant sa preuve. Guide STOREFRONT_DISPLAY.

## Cartes encadrées du catalogue et des catégories — 28 novembre 2026

Candidat : habillage encadré partagé avec l’accueil, sans duplication du composant ni changement du hero. Photos originales, description réelle ou catégorie, prix/offres, couleurs disponibles, tailles et action restent dans le même cadre. Deux colonnes téléphone, trois tablette, quatre ordinateur ; résultats courts centrés. Les originaux carrés restent carrés dans une liste exclusivement concernée, les photos restent non rognées.

Filtrage, tri, pagination, photo correspondant à la couleur filtrée, présélection taille/couleur et retour aux résultats conservés. Aucun changement serveur, migration, dépendance ou donnée commerciale. Recettes/publication privées sur DATA dans outputs/catalog-framed-cards-20261128 ; ne pas annoncer l’activation avant sa preuve.

## Accueil éditorial et cartes encadrées — 28 novembre 2026

Candidat : présentation validée par le marchand, grand titre existant, produit actif en arche centrale et deux aperçus décoratifs sur ordinateur. Les fichiers photo du catalogue restent intacts, avec leur fond d’origine ; aucune silhouette ou vêtement n’est généré. Défilement existant de sept secondes conservé, photo/prix/couleurs/lien synchronisés, arrêt au toucher, survol, clavier, onglet masqué, hors écran ou préférence de mouvement réduit. Navigation clavier conservée avec commandes discrètes ; sélection et ordre du dashboard inchangés.

Cartes encadrées réservées à l’accueil, photo/noms/description réelle/prix/couleurs/tailles/action regroupés ; deux colonnes mobile et quatre ordinateur. Catalogue, variantes, paiements, stock et intégrations inchangés, pas de migration ni de dépendance. Guide STOREFRONT_DISPLAY ; recettes et publication privées dans outputs/home-editorial-framed-20261128. La maquette générée sert à la composition et ne doit pas remplacer les photos commerciales originales. Ne pas annoncer la publication avant les preuves d’activation.

## Préparation de la revue Meta — 28 novembre 2026

Candidat : notices techniques publiques et instructions de suppression, purge administrative du compte courant avec mot de passe/MFA/confirmation et reçu minimal, démonstration publique fictive sans accès à la production. Préserve commandes, paiements, stocks, colis, autres comptes Meta, identité juridique et statut de vérification du marchand. Aucun effacement réel pendant la recette. Pas de migration ; seuls les DELETE des deux tables Meta de dimensions et de jours vérifiés sont ajoutés au rôle applicatif. Guide MEDIA_BUYER ; preuves/publication privées sur DATA dans outputs/meta-privacy-review-20261128. Ne pas présenter la démonstration synthétique comme une connexion réelle ou une validation Meta obtenue. La forme juridique, les pratiques organisationnelles et l’engagement de soumission restent à confirmer par le propriétaire.

## Recette d’installation avec rôle applicatif réel — 28 novembre 2026

Correction du programme d’initialisation : SELECT/INSERT seulement sur carrier_incident_closures. Une installation vide avec rôle limité échouait sur operations/health faute de ce droit ; la recette l’a reproduit avant correction. Aucune modification de schéma ou de permissions sur une boutique existante : runtime-permissions.sql reste réservé aux bases vides.

La commande test:delivery et la suite complète créent une base et un rôle temporaires locaux, provisionnent un propriétaire par le vrai profil autonome, puis vérifient santé/bilan, absence de données IMAD, catalogue/couleurs, commande/idempotence/stock/paiement, vente/échange/retour/clôture, historique append-only, invitations/permissions/réinitialisation/MFA/secours. Les e-mails sont simulés en mémoire, aucun événement publicitaire, colis ou paiement réel. Le lanceur refuse les profils de boutique et les cibles PostgreSQL distantes. Guide RESALE_DELIVERY ; preuves privées dans outputs/fresh-store-runtime-20261128. Une recette technique ne vaut pas réception SMTP réelle, contrôle physique ou validation juridique.

## Contrôles personnels des sessions du dashboard — 28 novembre 2026

Candidat : lecture privée et paginée des sessions navigateur du seul compte courant, dates d’ouverture/expiration et session actuelle distincte. Déconnexion de toutes les autres sessions du dashboard après mot de passe et MFA si active, échéance et version actuelles conservées, journal de sécurité, refus des Bearer seuls et des cibles injectées. Codes à usage unique et verrou d’échec partagés ; le dernier secours reste réservé à la récupération. Secrets effacés du formulaire après tentative, aucune persistance locale ; relecture obligatoire après un résultat incertain. Les accès API historiques restent indépendants et relèvent du changement de mot de passe.

Aucune migration, dépendance ou modification commerciale. Aucun compte réel ne doit être déconnecté pour tester. Guide docs/ADMIN_SESSIONS.md ; recette et publication privées dans outputs/admin-session-controls-20261128. Publié et vérifié le 28 novembre 2026 par la PR184, source 195749d et fusion 29098f0 ; les révocations effectives ont été testées uniquement sur comptes fictifs.

## Clôture administrative des incidents transporteur — 26 novembre 2026

Candidat : bouton dans la fiche commande, motif obligatoire, auteur/date et historique privé paginé. Clôture de la seule version observée, dédupliquée, sans modification des commandes, paiements, montants, stock, réservations ou colis et sans appel externe. Les changements de statut/erreur/colis réouvrent l’alerte, y compris après un cycle ; les dates de suivi et les verrous ne la réouvrent pas. Reprise des incidents non terminaux par GET uniquement. Droits orders.read + orders.write ; historique réservé à orders.read ; aucun motif exposé publiquement ou aux seuls réglages.

Migration additive 20261126180000_carrier_incident_closures : table vide d’audit, compteur incidentVersion du suivi et déclencheur de version. Aucun incident réel ne doit être clôturé pendant la recette sans contrôle marchand. Guide docs/CARRIER_INCIDENT_CLOSURE.md ; tests et publication privées dans outputs/carrier-incident-closure-20261126. Publié par la PR183, source dcece1b et fusion f4a75d0, le 26 novembre 2026 ; preuve privée dans le dossier de publication.

## Incidents du bilan et permissions — 26 novembre 2026

Candidat : origine des incidents détaillée en lecture seule (colis à vérifier, CRM et e-mails d’accès), liens limités aux rubriques autorisées et absence d’alertes pour les sources sans incident. Une réponse aux compteurs manquants, négatifs ou incompatibles avec le contrôle intégrations est rejetée en conservant le dernier bilan. Le texte de configuration Olivraison décrit le suivi existant à trente secondes, les délais possibles et la validation manuelle des numéros signalés. Aucun changement du suivi, des envois, des permissions serveur, des paiements ou du stock. Recette/publication privées : outputs/admin-readiness-incidents-20261126 sur DATA.

## Bilan de préparation et raccourci SMTP — 26 novembre 2026

Candidat : points non satisfaits affichés en premier, contrôles satisfaits dans un volet natif repliable, heure de lecture française/arabe fournie par le serveur selon Africa/Casablanca pour éviter les règles horaires périmées de certains appareils et refus des rapports aux identifiants dupliqués ou au décompte incohérent. Le raccourci SMTP administrateur vise E-mails et SMTP, sans donner de lien aux collaborateurs non administrateurs. Aucune validation commerciale, relance ou écriture de commande, paiement, stock ou connexion par ce bilan. Recettes et publication : outputs/admin-readiness-navigation-20261126 sur DATA.

## Guides de finalisation et kit — 26 novembre 2026

Lot documentaire : parcours propriétaire pour SMTP/réception, MFA, coffre indépendant, identité/conditions, recette physique et remise ; inclusion des guides FINAL_SETUP et STOREFRONT_DISPLAY dans le kit de distribution, liens du guide marchand corrigés. Aucun code applicatif, donnée ou migration changé. La publication des finitions est attestée par la PR178 (source 8e98bb6, fusion b177b90) et les preuves privées du 26 novembre ; ne pas la refaire pour ce lot documentaire. Aucun secret ou résultat personnel ne doit être inventé pour clore les réserves.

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

## Double authentification personnelle — 25 novembre 2026

Candidat : configuration dans Mon compte par application TOTP et dix codes de secours affichés pendant la préparation. Mot de passe et preuve TOTP requis avant activation ; préparation dix minutes, codes et compteurs à usage unique en transaction, blocage persistant après cinq erreurs, fermeture de toutes les sessions à l’activation/désactivation. Seeds chiffrées avec la clé existante, codes de secours uniquement hachés ; récupération du mot de passe ne retire pas la MFA. Protection optionnelle par compte, à activer personnellement après publication ; aucun enrôlement réel pour tester. Migration additive 20261125170000_admin_mfa, nouvelle table seule ; paiements, commandes, stock, photos et colis conservés. Guide docs/ADMIN_MFA.md. Vérifications/publication suivies sur DATA dans outputs/admin-mfa-20261125. Ne pas revenir à une version qui ignore la MFA après l’activation d’un compte.

## Sessions protégées du dashboard — 25 novembre 2026

Nouvelles connexions en cookies HttpOnly, Secure/__Host- en production, SameSite Strict, durée absolue et accès liés à une ligne de session révocable. Contrôles d’origine et d’identité attendue pour éviter les requêtes tierces et les actions d’un onglet sur un autre compte. Reprise unique des anciens jetons de navigateur ; présentation locale non secrète, mêmes clés de brouillons POS, tickets séparés et exclusions de suivi conservés. API Bearer explicite compatible, sans révocation rétroactive des anciens accès sans sid ; MFA hors périmètre. Pas de migration de schéma ni changement marchand. Guide : docs/ADMIN_SESSIONS.md. Recette et publication dans outputs/admin-cookie-sessions-20261125 sur DATA ; candidat en cours de vérification.

## Protections web, statistiques et preuve de reprise — 25 novembre 2026

Candidat issu de l'audit de revente : protections HTTP des pages Next, statistiques compactes avec quatre indicateurs, bornes de période et heure de lecture, conservation d'une dernière lecture de la même période après erreur, refus des réponses d'une autre période, aide repliable et navigation Commandes selon les droits. Résultats Commandes : groupe explicite des actions export/réinitialisation pour les polices plus larges à 320 px, sans retirer de contrôle ni réduire les cibles tactiles. Paramètres commerciaux, photos, paiements, stock et connexions conservés. Pas de migration.

Vérificateur privé de sauvegarde : sommes de contrôle, photos immuables lues sans extraction, restauration PostgreSQL sur une base aléatoire locale puis suppression de cette seule base. Aucun travailleur ou envoi sur la copie. La sauvegarde quotidienne du VPS existe ; la copie hors serveur reste à établir séparément. Recettes et publication : outputs/pro-dashboard-security-20261125 sur DATA. Guide : docs/RECOVERY_OPERATIONS.md.

Ce lot n'active ni la double authentification, ni des sessions HttpOnly, ni Gmail sans secret du propriétaire. La politique CSP conserve les scripts inline Next : ne pas la présenter comme stricte à nonce. Ces étapes, la marque entièrement configurable et l'installation autonome demeurent à traiter avant une offre standardisée. Le README remplace les instructions historiques de composants et paiements qui ne correspondent plus au produit courant.

## Raccourcis de périodes des commandes — 25 novembre 2026

Aujourd’hui, 7, 30 et 90 jours : périodes calendaires inclusives terminant aujourd’hui selon Africa/Casablanca, bornes calculées par l’API privée /orders/calendar?days=. Le premier jour est aujourd’hui moins N−1 jours. Conserver les autres filtres et l’export, remettre la pagination à un ; recliquer la période active efface seulement les dates. Boutons groupés et tactiles, FR/AR. Les statistiques gardent leurs périodes glissantes existantes. Aucun changement de commande, paiement, stock, colis ou migration. Recette et publication : outputs/order-periods-20261125 sur DATA.

## Période Aujourd’hui — 24 novembre 2026

Candidat : statistiques depuis minuit selon Africa/Casablanca, sans changer les périodes glissantes de 7/30/90 jours ; raccourci Aujourd’hui dans Commandes, dates remplies ensemble et pagination remise à un. Les autres filtres et l’export conservent le même contexte. Un second clic retire uniquement les dates. Lecture seule, aucune commande, paiement, stock ou création de colis de test sur la production. Recettes et publication sur DATA : outputs/today-orders-20261124.

La journée et ses bornes UTC viennent de l’API privée /orders/calendar, protégée par orders.read. Ne pas recalculer la journée du raccourci avec le calendrier du navigateur : certaines versions divergent pour le Maroc. Une panne de cette lecture conserve les filtres et propose de réessayer ; les collections locales utilisent aussi les bornes serveur.

## Parcours mobile prioritaires — 24 novembre 2026

Candidat issu de l’audit : ancres de l’éditeur produit et focus corrigés, sauvegarde existante accessible dans une barre mobile compacte, filtres de commandes regroupés avec recherche et résultats rapprochés, total et bouton principaux du panier séparés de son détail repliable. Les prix, le stock, la liste noire et les accords manuels avant Olivraison conservent leurs contrôles. Aucun nouvel ordre, colis ou règlement réel pour tester. Recette et publication suivies sur DATA : outputs/mobile-workflow-priorities-20261124.

PR168 précédente fusionnée et publiée : e422906, 476 UI / 233 serveur ; 14 numéros regroupés dans la liste noire, neuf essais de l’interface publiée et lecture authentifiée vérifiés.

## Liste noire des numéros — 24 novembre 2026

Candidat : liste centralisée dans Commandes, recherche/pagination indépendantes des cent dernières commandes, repère de validation manuelle et contrôle de toutes les annulations du numéro avant les écritures Olivraison. Les accords restent propres à une seule commande. Recettes locales : 19 tests serveur et 24 tests navigateur ciblés réussis ; vérification GitHub et publication à suivre dans outputs/customer-blacklist-20261124. Aucun colis réel pour tester ; pas de migration.

## Retours et échanges en caisse — 23 novembre 2026

Candidat : retours partiels depuis un ticket POS ou un reçu RET de remplacement, remboursement en espèces et échange avec complément espèces/TPE externe. Condition revendable obligatoire par ligne ; seuls les articles explicitement revendables et la variante originale encore identifiable sont réintégrés. Crédit fondé sur le montant payé du ticket, remises comprises, avec allocation cumulative des centimes. Quantités plafonnées par le solde du ticket ; verrou commun de source entre caissiers, clé idempotente et reprise après coupure. Entrées, sorties de stock et reçu atomiques, aucune nouvelle commande web, paiement existant, CRM ou colis modifié.

Permission pos.returns distincte, combinée à pos.sell ; accès aux tickets d’autrui limité à pos.read. Session personnelle ouverte requise, espèces disponibles vérifiées avant remboursement, différences signées dans le comptage courant et clôtures anciennes conservées. Registre append-only, protection SQL contre une clôture ignorant les retours. Migration additive 20261123180000_pos_returns_exchanges, deux tables et trois champs par défaut à zéro. Recettes sur base jetable/clone VPS, interface tactile téléphone/tablette ; aucun remboursement réel pour tester. Guide : docs/CAISSE.md. Rapports sur DATA : outputs/pos-returns-exchanges-20261123.

PR165 précédente publiée : source 88210b0e7bba644f145126215280e783b63f6018, fusion d60ba297a8ef848223f6409febc02a72caa7f9c8 ; 454 tests navigateur et 215 serveur réussis. Sessions et comptages par caissier disponibles.

## Sessions et clôtures par caissier — 23 novembre 2026

Candidat : ouverture d’une session personnelle avec fond initial, ventes explicitement rattachées à la session, récapitulatif espèces/cartes, comptage et écart motivé à la fermeture. Les montants attendus utilisent le net des ventes en espèces (montant reçu moins monnaie), jamais les paiements par TPE externe. Le suivi s’active pour un caissier à sa première ouverture ; les tickets antérieurs restent non rattachés. Une fois activé, une nouvelle vente exige la session ouverte attendue. Les reprises de ventes déjà enregistrées retrouvent toujours leur ticket, même après fermeture ou nouvelle ouverture.

Verrou transactionnel commun par caissier pour ventes/ouvertures/clôtures, référence unique par action et hash du récapitulatif compté. Une nouvelle vente pendant le comptage impose une nouvelle revue ; la concurrence ne peut ni omettre une vente ni créer deux clôtures. Tentatives conservées avant envoi dans le navigateur, reprises avec la même clé/contenu après coupure et verrou partagé avec le brouillon de vente. Registre et clôtures append-only, journal des ventes existant inchangé ; une colonne nullable identifie seulement les nouvelles ventes suivies. Aucune ancienne vente reprise, aucun changement de commande web, CRM, colis ou paiement existant.

Migration additive 20261123150000_pos_cash_sessions : trois tables et une colonne nullable. Protection SQL avant insertion d’une vente contre le contournement d’une session activée, y compris par une ancienne version applicative. Runtime : SELECT/INSERT sur ouvertures et clôtures, UPDATE limité à l’état courant du registre ; UPDATE/DELETE des reçus conservés interdits. Un retour applicatif antérieur après activation des sessions ne doit pas être utilisé pour continuer à encaisser : conserver le schéma et restaurer la version compatible. Retours, remboursements, mouvements de fonds et clôture fiscale hors périmètre. Les écarts déclarés ne créent aucun remboursement ni ajustement de stock.

Recettes et publication sur DATA : outputs/pos-cash-sessions-20261123. PR164 précédente fusionnée et publiée (merge 1da508004d0b099dd1dc726a8429f60f3bf6a4fa), 446 tests navigateur / 206 serveur ; historique et dix essais tactiles vérifiés sans vente réelle.

## Historique de caisse filtrable — 23 novembre 2026

Candidat : dates de début/fin selon Africa/Casablanca et mode de paiement combinés à la référence et au caissier. Les filtres s’appliquent explicitement et reviennent à la première page ; Réinitialiser les filtres restaure la vue complète autorisée. Référence POS complète visible et lisible en français/arabe, nombre de ventes correspondant aux filtres, saisie conservée après erreur réseau. Une période inversée est signalée avant toute requête et refusée côté serveur ; dates inexistantes et modes inconnus sont refusés. Le résumé du jour intersecte la période choisie.

Les collaborateurs restent limités à leurs propres tickets, y compris avec des paramètres modifiés manuellement. Lecture seule : aucun changement du registre, des paiements, du stock, des commandes web, du transporteur ou du CRM. Pas de migration ni nouvelle dépendance. Recettes et publication sur DATA : outputs/pos-history-filters-20261123.

La PR163 précédente est fusionnée et publiée : source 47f7762e99a91ca81ec6dd18ab706dc19bb0b454, fusion ab7b34910ce72830539a266d90611450f1181a41 ; 442 tests navigateur / 204 tests serveur réussis, intégrité et cinq tests ciblés de l’interface déployée vérifiés sans vente réelle.

## Fiabilité de la saisie en caisse — 23 novembre 2026

Candidat : recherche d’un SKU exact sur toutes les variantes actives, indépendante de la pagination ; annulation des réponses tardives lors d’un changement de recherche ; aucun message de succès si l’article n’a pas été ajouté. Montants français, arabes et persans convertis en centimes sans accepter silencieusement des séparateurs de milliers ambigus. Nouvelle vente : panier, recherche, montant et mode de paiement remis à leur état initial (espèces).

Le contenu du panier courant et du brouillon partagé est comparé au devis avant l’encaissement. Une modification dans une autre fenêtre exige une nouvelle revue du total ; les reprises d’une tentative déjà envoyée gardent leur clé et leur contenu. Aucun changement de schéma, de paiement existant, d’Olivraison, de CRM ou de photos. Recettes et publication sur DATA : outputs/pos-entry-reliability-20261123.

## Caisse native — 23 novembre 2026

Première version publiée (PR162, source edac04dd3ad0a85c7118c4e89554029390a4eed2, fusion ec2011e009644def19d716ac1277de71eb3a0d40 ; 437 tests navigateur / 201 serveur) dans la rubrique Caisse : catalogue par variante, recherche/référence SKU, offres par quantité existantes, espèces avec monnaie, paiement déjà encaissé sur TPE externe, reçu imprimable/PDF et historique paginé par caissier. Permissions pos.sell (encaisser et lire ses propres ventes) et pos.read (lire toutes les ventes), vérifiées sur le compte serveur ; les collaborateurs actuels ne reçoivent aucun nouveau droit automatiquement.

Registre PosSale/PosSaleItem séparé des commandes web. Prix et stock revérifiés en transaction, clé idempotente unique, verrou par tentative, stock décrémenté une fois. Brouillon conservé par compte avant envoi, écran de vérification après coupure, reprises de la même tentative et coordination entre fenêtres du navigateur. Tickets figés même après modification/suppression de produit. Aucun appel Olivraison, CRM, WhatsApp, TPE ou passerelle de paiement depuis une vente magasin. Pas de mode hors ligne, retours ou clôture de caisse dans cette première version. Guide : docs/CAISSE.md. Recettes et publication à consigner sur DATA dans outputs/integrated-pos-20261123.

La PR161 précédente est fusionnée et publiée : source 78e8dda99bfceddf8b4a6fe2712cd4a0129e15e6, merge 7fbaf4b9640be3dd6148fbd1b0779ac9796dcd74, 425 tests navigateur / 188 tests serveur réussis. Validation manuelle avant Olivraison conservée pour les annulations antérieures ; aucun colis existant ne doit être rejoué lors de l’ajout de la caisse.

## Validation manuelle avant Olivraison — 22 novembre 2026

Les annulations antérieures associées au numéro ne sont plus seulement un repère visuel : une commande confirmée concernée est mise en attente REVIEW_REQUIRED, sans appel transporteur. La confirmation du client sur le site, du CRM ou de l’administration ne vaut pas autorisation d’expédition. Un bouton distinct dans Commandes exige une confirmation explicite et la permission orders.write, débloque uniquement la file existante de cette commande et enregistre date, compte et événement. Les clics et reprises concurrents sont dédupliqués en transaction. Connexion désactivée, commande annulée/supprimée, historique hors période ou colis déjà relié : aucune création rétroactive par cette route.

Le worker relit l’historique avant création, confirmation et ramassage. Les anciennes entrées en file concernées sont retenues ; les colis déjà reliés peuvent rester suivis en lecture seule, sans nouvelle confirmation ni demande de ramassage. La correction ne supprime ni n’annule les colis existants et ne change pas les paiements ou le stock. Migration additive de deux colonnes de validation, aucune reprise globale de l’historique. Le numéro complet et les règles de correspondance de l’historique existant sont conservés, y compris la corbeille ; la validation appartient à une commande, jamais à tout le numéro.

Recettes, sauvegarde et publication à consigner sur DATA dans outputs/carrier-manual-approval-20261122. Tests serveur : site, CRM, autorisations, double validation, états anciens/forcés, contrôle avant les écritures transporteur, absence de doublon et intégrité des paiements/stock. Tests navigateur français/arabe à 320/390/1440 px : confirmation explicite, lecture seule, reprise après résultat incertain et absence de nouvelle validation d’un colis existant. Aucun test n’envoie de colis réel.

## Equipe, permissions et Gmail SMTP - 22 novembre 2026

Preparation de comptes administrateurs et collaborateurs avec permissions serveur par module. Chaque requete privee verifie le compte actif, le role et la version de session en base ; modification des acces, desactivation et changement de mot de passe revoquent les anciennes sessions. Gestion de l'equipe reservee aux administrateurs avec confirmation par leur mot de passe, protection contre la suppression du dernier administrateur et trace des modifications sans secret. Aucun changement de commande, paiement, stock, colis ou photo.

Nouvelle rubrique E-mails et SMTP : serveur Gmail fixe, ports TLS 465/587, activation, adresse d'envoi, secret chiffre jamais reaffiche, revision contre les ecrasements et verification de connexion sans envoi. Les invitations et demandes de mot de passe oublie utilisent une file persistante et des liens de 30 minutes a usage unique. Token aleatoire, empreinte en base, fragment d'URL non transmis aux journaux HTTP, contenu de file chiffre puis efface apres tentative d'envoi. Aucun renvoi automatique d'une livraison SMTP ambigue ; une nouvelle demande explicite est possible. Reponse publique identique pour les adresses connues/inconnues, quotas IP et temporisation par compte. Aucun e-mail reel n'est envoye lors des recettes isolees. Gmail reste desactive tant que l'administrateur ne l'a pas configure avec son mot de passe d'application Google.

Migration additive des comptes, des versions de session et des tables Gmail/file/audit. Recettes et publication a consigner sur DATA : `outputs/team-access-gmail-20261122`. Avant publication : verifier les adresses insensibles a la casse, sauvegarder et valider migration, donnees et acces du compte existant. Les comptes actuels restent actifs avec leurs identifiants et mots de passe inchanges.

La PR159 precedente est fusionnee et publiee : source `71ceae61a3a8b71b399cb238010076509c4c19ff`, merge `b2342198d8c200e8566d314c80daffbd0690908e`, 408 UI / 171 serveur reussis. Historique des annulations verifie en francais/arabe, mobile/ordinateur et en lecture seule sur les sept dossiers visibles.

## Historique des annulations par numéro — 22 novembre 2026

Repère orange discret sur les commandes dont le numéro complet possède des commandes plus anciennes actuellement annulées. Comparaison exacte des formats marocains et internationaux, sans rapprochement par nom ni par derniers chiffres. La corbeille conservée participe à cet historique ; les commandes futures, la commande elle-même et les dates de création identiques ne sont pas comptées comme antérieures. Le texte vise le numéro, qui peut être partagé, et ne désigne pas une personne comme responsable.

« Voir l’historique du numéro » ouvre une seule fiche accessible : toutes les commandes du numéro par pages de 25, statut, paiement enregistré, montant et date d’annulation uniquement lorsqu’un événement explicite la documente. Les lignes de corbeille restent en lecture seule. Authentification administrateur, lecture cohérente, reprise après erreur et actualisation automatique ; une réponse tardive ou non conforme n’affiche pas l’historique d’un autre numéro. La commande reste traitable normalement : aucun blocage, renvoi, doublon ou changement de paiement, stock, IA ou colis. Aucun changement de schéma ou dépendance. Recettes et publication sur DATA : `outputs/customer-cancellation-history-20261122`.

La PR158 précédente est fusionnée et publiée : source `d2ae55ee47e030ceda993ac8211e1979a8372374`, merge `85af4b36846177bbe9dee800006d76eabf35e971`, 401 UI / 165 serveur réussis ; export français/arabe et intégrité vérifiés en production.

## Export des commandes filtrées — 22 novembre 2026

Export CSV explicite et authentifié depuis la rubrique Commandes : toutes les pages correspondant à la recherche, au statut, au paiement, au suivi, aux dates marocaines et au tri, hors corbeille. La route ne permet ni pagination ni export de la corbeille. Lecture PostgreSQL RepeatableRead avec les mêmes règles que l’historique ; une ligne par commande, UTF-8 avec BOM, séparateur point-virgule, textes français/arabe et cellules protégées contre les formules de tableur. Paiement exporté tel qu’enregistré, distinct du suivi. Aucun identifiant de connexion ou clé d’idempotence n’est exporté. Au-delà de 10 000 résultats, l’export entier est refusé avec invitation à préciser les filtres ; aucune troncature silencieuse.

Téléchargement sans changement de commande, bouton bloqué pendant préparation ou lecture incertaine ; double clic dédupliqué. Un changement de filtres/langue ou la fermeture de l’onglet annule la réponse tardive ; les erreurs conservent les filtres et permettent une reprise explicite. Réponse CSV et comptage exigés avant téléchargement. Aucun changement de schéma, dépendance, intégration ou photo. Recettes et publication à consigner sur DATA dans `outputs/filtered-order-export-20261122`.

La PR157 précédente est fusionnée et publiée : source `b583ce056f9135864c4f13aac8cb3093e0599dc4`, merge `8f1ca116f87b1e34a01b6395a7d2f15bdafb1848`, 394 UI et 161 serveur réussis ; vues livraison et intégrité vérifiées sur le site réel.

## Vues de suivi de livraison — 22 novembre 2026

Audit authentifié en présentation étroite et large : les états marchands ne permettent pas de retrouver directement les livraisons reportées, destinataires injoignables et problèmes de suivi. Candidat : filtre Tous / À surveiller / Livraison reportée / Sans colis relié, repère sur les colis à surveiller, compteurs et pagination sur tout l’historique. Les règles sont partagées entre la collection complète locale et les requêtes SQL paramétrées du serveur. La réponse indique le filtre réellement appliqué ; une ancienne réponse non compatible ne peut pas être affichée silencieusement comme filtrée. Recherche, statut, paiement, journées marocaines, tri et détail hors page restent combinables. Les changements de suivi sont relus automatiquement et le détail reste ouvert même si la commande quitte la vue filtrée.

À surveiller est une vue de travail : ATTENTION/RETRY/DISCONNECTED, erreur de suivi non vide, livraison reportée/injoignable et statuts nécessitant une revue selon les règles existantes. Sans colis relié signifie absence de ligne de colis ; une création en attente déjà reliée n’est pas classée comme absente. Recettes des vues de suivi réussies à 320/390/1440 px : petite collection, historique de 125 commandes, reprise après erreur, réponse non compatible et actualisation arabe avec détail ouvert. Les tests serveur valident la correspondance locale/SQL, les compteurs globaux, les autorisations et l’intégrité des données. Aucun changement d’état, de paiement, de stock, de worker ou de schéma. Résultats et publication à consigner sur DATA dans `outputs/order-attention-20261122`.

La PR156 précédente est fusionnée et publiée : 388 UI / 159 serveur réussis, source `94094791c73f4a1923e472d6fa48492c2a361781`, merge `8573520035fdc1ea423eb5c1d410d0ff62cf8f3e`. Fiche persistante, historique et corbeille vérifiés après publication en français/arabe et en présentation étroite/large. Intégrité des paiements, montants, stocks et identités des colis vérifiée.

## Fiabilité du parcours des commandes — 22 novembre 2026

Audit authentifié en affichage étroit et large : fermeture de fiche hors champ au défilement, historique sans indicateur explicite et corbeille trop dense. Correction frontend : en-tête de fiche persistant, historique natif avec chevron et reprise de lecture, corbeille paginée à 25 lignes remplaçant chaque page et respectant le numéro renvoyé par le serveur. Les cartes affichent date et ville. La revue des captures a aussi révélé une devise coupée dans le total mobile : les montants disposent maintenant de leur largeur et les libellés s’adaptent. Une restauration confirmée reste annoncée comme réussie si la relecture ou le résumé échoue ; la ligne est retirée immédiatement. Une restauration incertaine bloque les nouvelles actions jusqu’à une lecture réussie. La navigation et l’actualisation ne rejouent aucun POST et les confirmations restent obligatoires. Une annulation n’annonce plus à tort la fin du suivi d’un colis associé. 44 recettes ciblées réussies à 320/390/1440 px : français/arabe, clavier, erreurs réseau et concurrence sur fixtures isolées ; compilation réussie et lint sans nouvelle erreur. Résultats GitHub et publication à consigner dans `outputs/order-workflow-audit-20261122` sur DATA. Aucun changement de route, schéma, paiement, stock ni logique transporteur.

La PR155 précédente est fusionnée et publiée : 377 UI / 159 serveur réussis ; source exacte `693802eb6d8f201a267ddce4080b35ff8c4c8e07`, merge `40f43cdf98121520c0be2e0e4d5cb31b00ad961b`. Historique global, journées marocaines, liens administrateur hors page et intégrité des données vérifiés en production.

## Historique complet des commandes — 22 novembre 2026

Recherche authentifiée sur tout l’historique hors corbeille : référence avec ou sans #, nom, nom historique, ville et téléphone formaté avec interprétation commune entre petit catalogue local et serveur. Filtres statut/paiement/dates marocaines et tri stable, comptes globaux des statuts dans le périmètre recherché, pages de 25 résultats. Les lectures SQL sont paramétrées et regroupées dans un instantané cohérent en lecture ; aucun changement de schéma ni d’état marchand. Les bornes des journées sont résolues par Intl, comme le filtre local, puis comparées à des timestamps UTC explicites : aucune dépendance au fuseau de la session SQL. Les tests couvrent les changements d’heure historiques et la cohérence des dates futures.

Quand la collection chargée est complète, le filtrage et la pagination restent locaux. Dès que la liste chargée est partielle, le dashboard interroge le serveur par pages, avec temporisation de saisie, annulation des anciennes recherches, contrôle des réponses tardives, reprise après erreur et maintien du suivi à cinq secondes. Le rafraîchissement de la première centaine ne peut pas écraser la page historique. Une route administrateur distincte permet les liens directs et le suivi des détails hors page ; la route publique conserve sa réponse minimale. Les actions restent désactivées si la lecture n’est pas confirmée ; les suppressions groupées ne portent que sur les lignes affichées.

Recette sur base jetable de plus de 125 commandes : anciennes références hors première centaine, pages sans répétition, recherche littérale, dates de Casablanca, statuts/paiements, corbeille, autorisations et intégrité. Recettes navigateur à 320/390/1440 px : pagination, recherche ancienne, réponses dépassées, erreur/reprise, détails suivis hors filtre et arabe. Résultats et publication à consigner sur DATA dans `outputs/full-order-history-20261122`.

La PR154 précédente est fusionnée et publiée : 369 UI / 155 serveur réussis, contrôles de source et données préservées.

## Lisibilité du dashboard — 21/22 novembre 2026

Audit authentifié de la vue d’ensemble, des commandes et de la navigation en présentation étroite et large. Candidat limité à la présentation : en-tête mobile compact, colonne de navigation défilable, recherche/tri avant les statuts, actions sur les commandes annulées dans une section native repliée traduite français/arabe. Confirmations et traitement des commandes conservés. Les jours sans commande ont désormais une barre de hauteur nulle. Quatre recettes navigateur ajoutées à 320/390/1440 px et contrôle de l’accessibilité clavier du volet. Aucun changement de données, API, schéma, dépendances ou intégrations. Résultats et éventuelle publication à consigner sur DATA dans `outputs/dashboard-professional-20261122`.

Suite de l’audit : recherche et pagination serveur au-delà des 100 commandes chargées, file des incidents transporteur, exports et permissions d’équipe détaillées. La synchronisation Olivraison, le stock, les raccourcis et les langues existent déjà.

La PR153 précédente est fusionnée et publiée : 365 tests UI et 155 serveur réussis ; quota de consultation distinct, parcours isolé de commande confirmé sans expédition réelle. Les commandes et colis de production, paiements et stocks ont été conservés.

## Correction révélée par le parcours Olivraison — 21 novembre 2026

Le parcours chronométré en mode production a révélé que les lectures du dashboard partageaient le quota de 50 requêtes/15 minutes avec les créations et changements de commandes. Après plusieurs rafraîchissements, le serveur répondait 429 et la fiche restait sur un ancien statut alors que le transporteur avait déjà avancé. Les lectures GET/HEAD disposent désormais d’un quota séparé de 120/minute/IP ; les écritures conservent 50/15 minutes/IP et l’authentification ne change pas. Quatre tests HTTP en configuration production sont ajoutés à la suite normale. La recette utilise une base jetable, le vrai scheduler et les vrais écrans à 390/1440 px, avec le transporteur simulé et les appels externes bloqués. Aucune commande ni configuration de transport réelle modifiée. Résultats et publication à consigner sur DATA dans `outputs/new-order-carrier-journey-20261121`.

La PR152 précédente est publiée et vérifiée : 365 tests navigateur, 151 serveur ; contrôles actifs configurés à 30 secondes (environ 35 secondes mesurées) et affichage visible à cinq secondes. Cette correction garde ces intervalles et les paiements, stocks et identités de colis.

## Suivi Olivraison à 30 secondes — 21 novembre 2026

Lectures réussies des colis actifs replanifiées à 30 secondes ; ordonnanceur commun au serveur combiné et séparé, réveil toutes les cinq secondes, au plus dix colis échus par lot séquentiel. Débit distribué, bail de cinq minutes et délais de reprise après erreur conservés. La rubrique Commandes relit seulement sa liste toutes les cinq secondes quand elle est visible, sans écritures ni perte des filtres ou des détails ouverts. Résultats de recette et publication à consigner sur DATA dans `outputs/carrier-30s-20261121`.

La version précédente des statuts a été publiée et vérifiée (PR150/151, 360 tests navigateur et 151 serveur GitHub). Les colis existants ont été rapprochés sans création, modification des paiements ni remise en stock automatique. Les incidents demandant une vérification physique restent signalés.

## Recette Olivraison — 21 novembre 2026

PR150 publiée avec migration additive et sauvegardes ; permissions de lecture des dépendances corrigées sur le candidat avant activation. Le compte réel retourne `trackingID` et `REPORTED`, sans la propriété facultative `partnerTrackingID`. Correctif commun worker/lecture manuelle préparé : suivi enregistré toujours exigé et référence contradictoire refusée ; aucun colis créé par les tests. Résultats définitifs à consigner après validation du correctif.

## Statuts Olivraison dans Commandes — candidat du 21 novembre 2026

Affichage administrateur groupé du suivi, de la dernière vérification et des incidents, en français/arabe. Lecture manuelle d’un colis existant avec bail partagé, contrôle strict des références et aucune création/confirmation/ramassage. Reconnaissance des étapes de transit et suivi d’une annulation transporteur jusqu’au retour. Paiement, stock, commandes en attente ou annulées et historique déconnecté préservés. Migration nullable additive ; tests et publication à consigner. Détails : `docs/OLIVRAISON_STATUS_SYNC.md`.

## Couleurs, photos et WhatsApp mobile — 17 novembre 2026

Réintégration des corrections de production `priority-colours-20261117` dans le code source : galerie et variante synchronisées selon les associations enregistrées, filtre couleur regroupé et interprété par le serveur, les cartes et la fiche, accès WhatsApp dans la navigation mobile. Les quatorze fichiers du manifeste déployé sont identiques avant intégration ; les ajouts propres au dépôt sont la documentation, le lanceur fictif du build combiné et l'inscription du test unitaire dans la suite normale. Compilation/types, deux tests unitaires, 37 tests navigateur et 35 combinaisons réelles en lecture seule réussis sur le candidat déployé. La CI complète de l'intégration Git reste à vérifier séparément. Voir `PRIORITY_COLOURS_2026-11-17.md`. Aucun secret, rapport brut, fichier d'environnement ou sauvegarde n'est ajouté au dépôt.

## Vérification du domaine Meta configurable — 13 novembre 2026

Rubrique indépendante dans Réglages, en français/arabe, acceptant code ou balise Meta stricte et n'envoyant que metaDomainVerification. Chargement, brouillon conservé après erreur, contrôle d'accusé de réception et suppression par champ vide. Le Pixel et les autres réglages restent séparés. Une colonne PostgreSQL nullable est ajoutée par migration additive ; aucun code réel n'est prérempli. Balise React rendue dans le head serveur, sans script ni validation de domaine automatique ; le propriétaire termine dans Meta. Contrôles API, HTML brut avec/sans crawler, modification/effacement et UI mobile/ordinateur à consigner. Dossier DATA : outputs/meta-domain-settings-20261113.

## Production vérifiée — PR140, 12 novembre 2026

Source 08a8cac6a7ebb049f674d62a3ee84aee47649b27 publiée, arbre identique à Master f86b0e2c4e5ae203ac0bb0e7f872618c5e5deaa3. 329 UI/130 serveur GitHub, sauvegarde privée, 29 fichiers HTTPS conformes et quatre ensembles publics inchangés. Recette publique ordinateur/mobile : cadre aligné, originaux entiers. Rapports : outputs/hero-photo-height-20261112.

## Alignement du portrait du bandeau — 12 novembre 2026

Correction ciblée de la bande beige sous la photo : colonne portrait élargie à 400 px maximum sur tablette/ordinateur, espacements et taille du titre du panneau produit ajustés. Le format 3:4 et object-fit:contain gardent les photos originales entières ; aucune donnée marchande, réglage de rotation, dépendance ou migration modifié. Sur mobile, les deux colonnes restent ; la signature répétée et le lien secondaire sont masqués, le nom est limité à deux lignes avec son texte complet conservé dans le document et la fiche, et la hauteur minimale artificielle est retirée. Prix, pastilles et bouton de découverte restent visibles. Régression avec titre long, remise et six couleurs à 768/1024/1440 px ; recette mobile à 390 px. Résultats et publication à consigner sur DATA dans outputs/hero-photo-height-20261112.

## Production vérifiée — PR139

Source bc22b646f13c3a9073b34c1e4ea031e0836bb280 publiée, arbre identique à Master 977dec5c13cb3d2170431f546169873525c339e3. 326 tests navigateur et 130 serveur GitHub réussis. Sauvegarde privée, 28 fichiers HTTPS et quatre ensembles publics inchangés vérifiés ; recette réelle à 390 et 1440 px, photos originales conservées. Rapports : outputs/collection-product-clarity-20261112.

## Catégories et fiches plus lisibles — candidat du 12 novembre 2026

Deuxième lot de l’audit public : en-tête de catégorie compact, barre filtres/tri regroupée, formulaire GET unique dans un dialogue natif avec fermeture Échap, focus restauré et actions accessibles au défilement. Le brouillon des filtres reste intact à la fermeture et au redimensionnement ; les conditions sont toujours contrôlées par le serveur. Galerie mobile plus haute pour les portraits, image entière, miniatures discrètes et action d’achat fixe conservée. Nettoyage visuel des marqueurs WhatsApp/Markdown et listes lisibles, sans HTML exécuté, réécriture du texte marchand ni modification des variantes. Accroche du bandeau nettoyée et limitée en longueur. Photos originales, catalogue, stocks, prix et réglages conservés. Mesures réelles et coordonnées commerciales restent à fournir ; aucune donnée inventée. Tests et publication de la source exacte à consigner.

## Production vérifiée — PR138, 12 novembre 2026

Source 5fccbfeb4fc60245f312bffc49a387802be3da45 publiée, arbre identique à Master a9ba889c6c31702fc1905f3f3659f534909c6db9. Neuf tests de récupération, 319 tests navigateur locaux et GitHub, 129 tests serveur réussis. Sauvegarde privée vérifiée, 28 fichiers HTTPS conformes et quatre jeux publics inchangés. Recette réelle 390/1440 px : photo marron conservée après rechargement, taille et filtre normalisés, dernière pièce ouvrant le panier sans doublon, résumé sans volet imbriqué. Panier de vérification remis à vide, aucune commande. Dashboard authentifié en arabe accessible après rechargement. Contrôle de déploiement des chemins encodés corrigé après un retour arrière automatique sûr. Rapports sur DATA : outputs/cart-variant-clarity-20261112.

## Panier et variantes — candidat du 12 novembre 2026

Priorités issues de l’audit réel : conserver la photo associée à la couleur dans le panier, au rechargement et dans la commande ; éviter les doublons d’affichage Unique/unique sans fusionner les SKU ni leurs stocks ; proposer un accès actif au panier et son montant lorsque la dernière pièce y est déjà ; afficher les lignes et les variantes dès la première ouverture du résumé. Les libellés Standard et Unique restent distincts (قياسي / مقاس موحد). Les couleurs différentes portant le même nom gardent leurs valeurs, distinguées par un numéro de choix dans le filtre. Aucune teinte ou correspondance photo n’est inventée : seuls les liens existants vers une image de la galerie sont utilisés. Une photo de couleur défaillante ne bascule pas sur une autre couleur. Prix des lots, frais de livraison, données marchandes et schéma conservés. Validation et publication à consigner.

## Production vérifiée — PR137, 12 novembre 2026

Source 1787687de2c009a42b0b8c8d07768a63aad1acf4 publiée, arbre identique à Master 9041216d715280ed18832f26c51a518aa4174db8. 26 UI locaux, 310 UI GitHub et 129 serveur réussis. Sauvegarde privée vérifiée, cinq fichiers HTTPS conformes avec validation TLS normale et quatre comparaisons publiques inchangées. Recette réelle 320/390/1440 px : photos originales, actions alignées, montants et navigation vérifiés. Aucun produit, tarif, stock ou réglage réenregistré ; aucune commande ni nouvel accès. Rapports : outputs/home-featured-products-20261112.

## Validation locale des cartes d’accueil — 12 novembre 2026

Compilation et lint réussis (un avertissement préexistant dans commerce-tab), 26 tests navigateur ciblés réussis à 320/390/1440 px. Les trois nouveaux tests vérifient les photos originales chargées, les montants/offres/livraison, les options visibles, les actions alignées et la navigation vers la bonne fiche. Les 23 régressions couvrent catégories, sections, bandeau et aperçu privé. Vérifications GitHub et publication encore en attente lors de cette révision.

## Produits de l’accueil — candidat du 12 novembre 2026

Présentation limitée à l’accueil et son aperçu : cartes sans contour extérieur, cadre photo doré discret, originaux entiers sans recadrage, titres et prix hiérarchisés, couleurs/tailles/offres conservées, bouton brun/ivoire lisible et aligné. Le compteur de variantes redondant est masqué dans ces cartes seulement. Grille centrée jusqu’à quatre produits par rangée sur ordinateur, deux sur mobile. Aucun produit, photo, tarif, stock, réglage, dépendance ou schéma modifié. Tests et publication de la source exacte à consigner.

## Production vérifiée — PR136, 12 novembre 2026

Source 8bd482bf33d039a316d194083cec5519af632549 publiée via la session root InstaBox préexistante ; arbre identique à Master 206c0dda4b8860928a92710ff6738681c4f4b599. 32 UI locaux, 307 UI GitHub et 129 serveur réussis ; runtime et audit réussis. Sauvegarde privée et cinq empreintes HTTPS vérifiées, quatre ensembles publics inchangés. Cinq photos chargées et alignées à 1440 px ; lecture automatique mobile à 390 px, pause/reprise, liens et sélection dorée Femme/Homme vérifiés. Photos originales conservées. Rapports sur DATA : outputs/home-category-carousel-20261112. Aucun nouvel accès ni commande.

## Validation locale des catégories — 12 novembre 2026

- Compilation Next et lint réussis (un avertissement préexistant dans commerce-tab).
- 32 tests navigateur réussis : 320/390/1440 px, défilement RTL/LTR, toucher natif, pause/reprise, onglet masqué, hors écran, animations réduites, liens et filtres Femme/Homme, aperçu du dashboard et bandeau existant.
- Vérifications GitHub et publication de ce lot encore en attente au moment de cette révision. Photos et données marchandes inchangées.

# Current Status — 2026-11-08

## Catégories compactes et accès Femme/Homme — candidat du 12 novembre 2026

Les photos et leurs sources existantes sont conservées. Le nom passe sous chaque carré à bordure dorée ; cinq catégories peuvent tenir sur une rangée sur ordinateur. Le mobile présente trois liens complets et une partie du suivant, avec glissement natif et commandes accessibles. Déplacement automatique toutes les six secondes seulement en cas de débordement, avec retour progressif aux limites sans clones. Pause persistante au toucher, au clavier et après action manuelle, pause au survol, hors écran et onglet caché ; réduction des mouvements et aperçu privé sans lecture automatique. Les liens ne changent pas et un accès Tout voir mène à la boutique. Femme/Homme ont un fond brun contrasté, deux largeurs identiques sur l’accueil, aucune présélection et un état doré dans la section ouverte. Aucun changement de photos, produits, stocks, contenu enregistré, dépendance ni migration. Tests et publication de la source exacte à consigner.

## Production vérifiée — PR135, 12 novembre 2026

Source 7cc8fa548de14faaf91c7892509ba67f5e641cda publiée via InstaBox, arbre identique à Master a935abe2537c35431107c3591b452baa033db8bc. 29 UI ciblés, 301 UI GitHub et 129 tests serveur réussis ; runtime et audit des dépendances réussis. Sauvegarde privée vérifiée, service actif, quatre fichiers conformes sur le domaine HTTPS avec validation TLS normale, quatre comparaisons publiques inchangées. Rendu réel à 320/390/1440 : titre/prix/couleurs/photo synchronisés, lecture automatique et commandes masquées, CTA vers la bonne fiche. Photos conservées, aucune commande créée ni donnée commerciale réenregistrée. Rapports sur DATA dans outputs/hero-product-showcase-20261112.

## Vitrine du produit dans le bandeau — candidat du 12 novembre 2026

Le nom, le prix en MAD, le prix barré seulement lorsqu’il dépasse le prix courant, la description existante sur ordinateur, les couleurs disponibles dédoublonnées et le bouton vers la fiche proviennent de la même diapositive active. Le résumé clair séparé est retiré ; un lien discret mène à la collection. Les variantes sans stock ou aux tailles ambiguës ne sont pas présentées comme disponibles. Les campagnes personnalisées et catalogues vides conservent le titre/introduction du dashboard et un lien boutique, sans prix ni couleurs attribués à tort. Le dashboard explique ce comportement en français/arabe. Fondu doux sans zoom/translation, sans animation avec réduction des mouvements ; rotation, pause, clavier, toucher, sélection et ordre existants conservés. Photos originales, données commerciales, dépendances et schéma inchangés. Validation et publication de la source exacte à consigner.

## Production vérifiée — PR134, 12 novembre 2026

Source 7165174dc017eaa5249202c1efa1fc17a2858eb5 publiée via InstaBox, PR134 fusionnée dans Master d65657f780b1652a19982fc3bc3a93292be4f75d. 27 UI locaux, 299 UI et 129 serveur GitHub réussis. Sauvegarde privée vérifiée, service actif, quatre fichiers conformes sur le domaine HTTPS depuis le VPS avec validation TLS normale. Catalogue/réglages/contenu/catégories inchangés ; contrôles responsive 320/390/1440 réussis. Le réseau du Mac a interrompu la seconde vérification HTTPS locale, effectuée alors depuis le VPS ; rendu réel vérifié dans le navigateur. Aucun produit ou original modifié, aucune commande créée ni nouvel accès. Rapports sur DATA dans outputs/premium-home-hero-20261112.

## Bandeau éditorial doré — candidat du 12 novembre 2026

Le propriétaire demande une présentation d’accueil plus attirante avec les photos actuelles. Le candidat conserve les contenus et réglages du dashboard, les photos originales, les liens, les prix et le défilement automatique masqué. Panneau brun profond, titre ivoire, signature de marque issue du contenu, bouton champagne/doré, cadre et résumé du produit plus soignés. La largeur héritée `calc(100% - 48px)` du bloc intérieur est corrigée pour aligner la photo avec les bords du bandeau ; le format conserve deux colonnes, le produit entier et une hauteur mobile compacte. Aucun nouveau fichier image, police, dépendance, promesse commerciale ou champ de configuration. Validation et publication du candidat exact à consigner.

## Production vérifiée — PR133, 12 novembre 2026

Source 9e0a2812bfab17826b43d80a70f8cd4bab793b96 publiée, arbre identique à Master 0282f8cca5888ec665d3f63d7fb2bae257eaf65f. 299 tests navigateur et 129 tests serveur réussis. Publication via la session root InstaBox demandée : transfert compressé et SHA256 vérifié, sauvegarde privée vérifiée, compilation isolée, service actif et quatre empreintes publiques HTTPS conformes. Recette sur la vraie fiche Écharpe : zoom souris 2×, suivi du curseur, retour normal, photo par couleur et dialogue dans le format mobile vérifiés. Les gestes tactiles sont aussi couverts par les tests Chrome isolés. Catalogue, réglages, catégories et contenu publics identiques au relevé de préparation ; aucune commande créée ni donnée marchande réenregistrée, aucune nouvelle clé. Rapports et preuve réelle sur DATA dans outputs/product-hover-zoom-20261111.


## Zoom de fiche produit au survol — candidat du 11 novembre 2026

La photo principale peut être agrandie deux fois dans son cadre avec une souris précise. Le point de détail suit le curseur sans réafficher le formulaire à chaque mouvement ; sortie du cadre, changement de photo/couleur, échec d’image et ouverture du plein écran réinitialisent le zoom. Les miniatures et le bouton d’agrandissement restent indépendants. Les gestes tactiles ne déclenchent pas le survol, le défilement vertical et le pincement natif sont conservés ; le plein écran existant reste accessible au toucher et au clavier. La réduction des animations supprime la transition. Aucune image, URL de fichier, variante, donnée commerciale ou dépendance n’est réenregistrée. Tests et publication du candidat exact à consigner.

## Production vérifiée — PR132, 11 novembre 2026

Source d8e421c260f7b0278d87f3b89b6779dd0ebcb081 publiée, arbre identique à Master dc2847b732ec25652f935a61eea38e9102e4b8df. CI de la source : 292 tests navigateur et 129 tests serveur réussis. Sauvegarde privée et cinq empreintes JavaScript/CSS vérifiées en HTTPS ; réglages, contenu, catégories et catalogue inchangés avant/après. Recette réelle mobile et ordinateur : lecture automatique, commandes masquées au repos et au survol, reprise après survol, recherche produit et stock. Aucun ordre réel créé ni réglage marchand modifié. Rapports sur DATA dans outputs/startup-clean-hero-20261111.


## Démarrage et bandeau sans commandes visuelles — candidat du 11 novembre 2026

Le démarrage chargeait de façon synchrone le SDK complet Google APIs, même sans configuration Google Sheets. Son import est désormais différé après vérification des identifiants, dans les trois opérations existantes, sans modifier leur contrat. Le test anti-données-démo reçoit un signal IPC de l’entrée serveur réelle, sans hériter du protocole de rapport enfant de Node, consomme les diagnostics, borne la requête de santé et inscrit l’écoute d’arrêt avant le signal avec recours à SIGKILL après deux secondes. Sa limite de disponibilité passe de huit à trente secondes pour un processus neuf sur stockage externe ; plafond global d’une minute. Les assertions santé et tables vides restent obligatoires. Une régression vérifie qu’une intégration Sheets non configurée ne charge pas le SDK.

Le mode masqué du bandeau conserve la lecture automatique par défaut et cache les points, flèches et pause même au survol. Les contrôles restent accessibles et se révèlent au clavier ; le glissement tactile, la pause à l’interaction, la visibilité de l’onglet et la réduction des animations sont conservés. Le dashboard nomme explicitement l’option « Masquer les commandes du bandeau ». Aucune photo, sélection réelle, donnée commerciale, dépendance ou migration n’est modifiée. Tests et publication du candidat exact à consigner.

## Production vérifiée — PR131, 11 novembre 2026

Source 84d49ccb54b08c0f0dc3e7732879b8a53a75d079 publiée, arbre identique à Master 2c980f7c19aea94349b2542fb2ba26a5bd035c87. Sauvegarde privée, compilation isolée et activation confirmées depuis le Terminal Mac. Cinq empreintes JavaScript/CSS comparées en HTTPS ; réglages, contenu, catégories et catalogue identiques avant/après. Sélection privée et ordre de Saboliya/Abaya Fodan 01, aperçu des photos/liens et accueil réel vérifiés à 1440×1000 et 390×844. Choix d’essai abandonnés ; mode automatique et révision 0 restaurés. 24 tests visuels locaux réussis, 127/128 serveur (ancien délai de démarrage reproduit sur l’ancienne version). Le contrôle GitHub de Master 43106862442 a finalement obtenu un runner et réussi ; le premier run de PR avait échoué sans runner. Aucune commande créée ni photo réenregistrée. Rapports sur DATA dans outputs/admin-hero-selection.

## Choix et ordre du bandeau — candidat du 11 novembre 2026

Contenu du site ajoute le mode automatique ou manuel, jusqu’à six produits choisis dans tout le catalogue de cette installation, une recherche et une pagination, des miniatures et des boutons de classement. Le passage temporaire au mode automatique conserve la liste et son ordre. L’enregistrement reste un brouillon avant publication, avec les protections de révision existantes ; aucune fiche produit n’est réenregistrée.

Les options de lecture automatique et de commandes discrètes sont configurables. Le mode discret est la présentation par défaut : repères dorés, flèches révélées au survol/clavier, pause masquée au repos mais accessible au clavier, arrêt persistant au toucher et glissement horizontal sur la photo. Les défilements verticaux et le zoom restent natifs ; fondu court après changement seulement, sans animation avec réduction des mouvements. L’arrêt au survol, au clavier, hors écran et onglet caché est conservé.

La sélection est stockée dans le JSON de contenu existant, sans migration ni dépendance. Un nouveau lecteur public /content/hero-products résout uniquement la liste publiée, dans son ordre, même hors des huit produits de l’accueil. Produits archivés, sans photo ou sans variante disponible sont ignorés sans remplacement automatique ; liste manuelle vide reste statique. La prévisualisation utilise les choix du brouillon, jamais une route publique vers le brouillon. Tests et publication à consigner.

## Production vérifiée — PR130, 11 novembre 2026

Source 4b34fb13efdc82a779677def66fe7c0413523ecc publiée, arbre identique à Master 64f0f0090cec4512470932595e3aee4c85a054c8. Validation locale : compilation/types, lint, 19 tests navigateur et trois répétitions pause/reprise réussis ; CI GitHub encore en attente sans job démarré au dernier contrôle. Sauvegarde et activation confirmées depuis le Terminal Mac, trois empreintes JS/CSS comparées en HTTPS. Recette réelle à 1440×1000 et 390×844 : rotation, pause persistante, flèches et lien vers Cap deuble ferrure à 280 MAD vérifiés. Réponses publiques réglages/contenu/catégories/catalogue identiques avant/après ; photos d’origine conservées, aucune commande créée. Rapports et captures sur DATA.

## Bandeau de produits dynamique — candidat du 11 novembre 2026

Le titre et le bouton principal restent fixes. La photo originale, le nom, le prix et le lien vers la fiche changent ensemble dans une sélection de quatre produits maximum du catalogue disponible. L’image personnalisée du dashboard reste prioritaire, présentée comme une campagne sans attribution de prix erronée. Aucun déplacement automatique si la sélection est unique ou l’utilisateur préfère réduire les animations ; aperçu du contenu en pause initiale.

Défilement toutes les sept secondes avec commandes précédent/suivant, compteur et pause/reprise. Arrêt au survol, à la navigation clavier, hors écran ou onglet caché ; les actions manuelles mettent l’automatisme en pause. Seule la photo active est montée, la première conserve son préchargement. Photos, tarifs, stocks et réglages ne sont pas réenregistrés ; aucune dépendance ni migration nouvelle. Tests mobile/ordinateur et publication à consigner après validation.

## Production vérifiée — PR129, 11 novembre 2026

Source 39e1507fc0e3b09e8c2e24a65a67e59d96947659 publiée, arbre identique à Master 62de49cbae948ef08d8c1e37451131ee168808d2. CI : 276 tests navigateur et 126 tests serveur réussis. Sauvegarde privée, compilation et activation vérifiées depuis le Terminal Mac du propriétaire. Trois empreintes JS/CSS comparées en HTTPS, santé et protection admin vérifiées. Recette réelle en arabe à 1440×1000 et 390×844 : choix des photos par couleur et aperçu Noir → photo 4 réussis. Choix provisoire effacé et fiche fermée sans sauvegarde ; aucun original, prix ou stock modifié. Catalogue et catégories ont évolué entre les relevés par les actions du propriétaire, pas par ce déploiement. Rapports et captures conservés sur DATA ; aucun nouvel accès SSH créé.

## Choix visuel des photos par couleur — candidat du 11 novembre 2026

Le produit public « Abaya gatifa avec chaîne » présente quatre couleurs et quatre photos, mais aucune association ; toutes les couleurs utilisent donc la couverture. L’ancien choix par numéro était placé après l’intégralité des variantes, peu visible dans une fiche longue.

Le candidat déplace Photos et couleurs sous la galerie, avant les prix et le stock. Une carte par couleur, commune à toutes ses tailles, montre la photo choisie ou un état explicite à associer. Le choix ouvre les miniatures de la galerie (25 au maximum) ; l’association, son effacement et la prévisualisation restent des changements de brouillon jusqu’à l’enregistrement habituel. Un accès depuis les variantes revient à ce bloc. L’aperçu signale aussi une couleur sans association au lieu de laisser le même visuel sans explication.

Renommer une couleur entière sans changer son code conserve sa photo. Un nouveau groupe créé en renommant une seule variante, ou un autre code couleur, nécessite un choix explicite ; une association déjà choisie pour la couleur de destination est conservée. Les liens existants, fichiers originaux, prix et stocks restent inchangés au chargement. Aucun remplissage automatique des correspondances sur les produits réels, aucune migration ou dépendance nouvelle. Tests et publication à consigner.

## Production vérifiée — PR128, 11 novembre 2026

Source a6869d95d9dd76ea96be22616b02d500bc84cfb2 publiée, arbre identique à Master 632c2a1fbcd43cee829949e29b9bc489f18063bc. Sauvegarde privée, compilation et activation vérifiées depuis le Terminal Mac. CI : 272 tests navigateur et 126 PostgreSQL/unitaires réussis. Cinq empreintes JavaScript/CSS comparées en HTTPS ; santé et protection administrateur contrôlées. Recette dans la session réelle à 1440×1000 et 390×844 : accents français et arabes, chiffres arabes, recherche/filtre/page conservés au retour depuis Produits, pagination et remise à zéro. Réglages, contenus, catégories et première réponse catalogue inchangés avant/après ; aucun produit ni stock réenregistré. Rapports et captures conservés sur DATA ; aucun nouvel accès SSH créé. Publication suivante via le Terminal Mac du propriétaire, l’accès direct agent étant fermé.


## Recherche et navigation du catalogue — candidat du 11 novembre 2026

Audit en production : une recherche « فُودان » retourne zéro résultat alors que « فودان » en retourne seize ; revenir depuis une fiche ouverte à partir du stock efface la recherche. Le décalage de direction entre un champ `dir=auto` et son conteneur arabe pouvait aussi placer le texte sous l’icône.

Le candidat rend la recherche Produits/Stock tolérante aux accents, signes arabes, allongement et chiffres arabes/persans. Tous les termes doivent correspondre ; une couleur et une taille recherchées ensemble doivent appartenir au même variant. La recherche des produits comprend aussi les tailles, couleurs et catégories. Les noms, SKU, prix et données enregistrées ne sont pas normalisés ni réécrits.

La recherche, le filtre et la page du stock sont conservés en mémoire dans la session administrative quand on ouvre une fiche ou utilise Retour/Avance. Un accès depuis une tâche de la vue d’ensemble repart volontairement sur la file demandée. Les contrôles de pagination sont présents avant et après les résultats ; changer de page place le focus et le défilement sur leur résumé. Un bouton efface la recherche et les filtres. Les champs réservent l’espace de l’icône des deux côtés pour les saisies françaises/arabes. Interface français/arabe ; aucune migration ni nouvelle dépendance. Tests et publication à consigner.

## Production vérifiée — PR127, 11 novembre 2026

La source 1f06b862ad022c3dae45e9d7dec32bee0d25389e est publiée, arbre identique à Master b641e57d75613b259bc3fda79ba9286895f9ecce. Sauvegarde privée vérifiée, compilation et activation réussies depuis le Terminal Mac du propriétaire. Les empreintes des fichiers JavaScript publics correspondent au VPS. CI : 269 tests navigateur et 126 PostgreSQL/unitaires réussis. Recette réelle en arabe à 1440×1000 et 390×844 : galerie, photos par couleur, deux boutons de prévisualisation, saisie provisoire avant enregistrement, fermeture et conservation des champs ; valeur initiale rétablie sans sauvegarde, aucun produit ni original modifié. Les réglages et contenus publics sont conservés. Le catalogue compte désormais neuf produits ; les variations depuis le relevé antérieur ne proviennent pas d’une écriture de ce déploiement. Aucun accès SSH dédié agent n’est resté actif ; les rapports et captures sont conservés sur DATA.


## Prévisualisation du produit avant enregistrement — candidat du 11 novembre 2026

Deux boutons ouvrent un grand aperçu depuis la fiche et la section Photos. Il utilise directement la saisie courante : galerie jusqu’à 25 images, couverture, titre arabe/français, prix et prix barré, livraison offerte, tailles et photos associées aux couleurs. La présentation Mobile/Ordinateur et les boutons, vignettes et flèches du clavier permettent la vérification sans action sur le panier ni requête d’enregistrement. Les photos originales restent la source du grand aperçu ; les vignettes utilisent le mécanisme allégé existant avec repli sur l’original.

La fermeture par le bouton, Échap ou le changement de rubrique conserve la fiche en mémoire et restaure le défilement. Une image indisponible est signalée dans l’aperçu sans masquer les autres vues ni retirer le fichier de la fiche. Aucune route de prévisualisation publique, aucun partage social ni nouvelle permission. Recette locale réussie : 18 tests navigateur à 320/390/1440 px, compilation et contrôle de types. Les scénarios vérifient les 25 images, le repli sur image indisponible, les couleurs, les brouillons et le retour de navigation sans écriture. Publication à consigner après validation GitHub. Production précédente vérifiée : PR126, source 129549035c6486651e76951af677fecf966f4865, Master 8df02311c0c74dddef737e289f30dab9f77f64bb.


## Navigation quotidienne du dashboard — candidat du 11 novembre 2026

Les références des cinq dernières commandes ouvrent directement leur détail. Une adresse administrative `?tab=orders&order=...` conserve ce contexte au rechargement ; seules les références de 24 caractères hexadécimaux sont reconnues, uniquement parmi les commandes déjà autorisées et chargées. Le retour arrière ferme la fiche et une référence absente affiche un état indisponible, sans afficher une autre commande. Le bouton et Échap ferment par la sélection contrôlée ; une ancienne notification native de fermeture ne peut pas annuler un retour vers la fiche.

Les paramètres offrent six accès directs sur ordinateur et une liste compacte sur mobile. Les formulaires restent montés pour conserver les brouillons ; les ancres ne contaminent plus les autres rubriques. La confirmation directe possède maintenant une indication de brouillon et un avertissement avant rechargement. L’enregistrement reste explicite, désactivé sans changement, et un échec conserve le choix pour un nouvel essai.

Aucune migration, dépendance, commande, photo, tarif, stock ou automatisation modifiés. Tests et publication à consigner après vérification. Production précédente : PR125, source bd40a9ff76159eef7cfe8706d5b72f8397cdf0c1.


## Réseaux sociaux et WhatsApp configurables — candidat du 11 novembre 2026

Paramètres ajoute un formulaire distinct français/arabe pour WhatsApp, Instagram, Facebook et TikTok. Les URL historiques restent les valeurs par défaut ; une chaîne vide masque volontairement le réseau. Le numéro WhatsApp international est converti en lien wa.me, commun au pied de page, au bouton flottant et à Contact. Les domaines HTTPS sont contrôlés au navigateur et au serveur, avec écriture réservée aux administrateurs. Le formulaire protège le brouillon, conserve la saisie en cas d’échec et ne soumet aucun autre réglage. Le CRM, l’IA et les automatisations ne sont pas modifiés.

Migration PostgreSQL additive uniquement, quatre colonnes texte facultatives dans store_settings ; aucune réécriture des liens existants. La publication doit appliquer la migration avant l’activation du nouveau serveur. Tests et publication à consigner séparément. La production précédente vérifiée est 438d59dc6f36 (PR124, dashboard et stock).


## Reprise et icônes sociales — 8 novembre 2026

Le propriétaire reprend le travail après la pause et choisit des icônes sociales seules. Les quatre liens et couleurs sont conservés, avec nom au survol, nom accessible et zones tactiles de 52 px. Le candidat précédent 7041f10 a passé 233 UI, 116 PostgreSQL/unitaires et les contrôles de compilation/hébergement, sans publication. L’ajustement social doit être vérifié sur le nouveau code avant fusion et publication groupée. La production vérifiée reste 3a19504361fa (PR105).


## Conflits de création de produit — ajout au candidat du 8 novembre 2026

La photo du propriétaire montre un message générique qui confond adresse de produit et référence SKU. Le candidat distingue les contraintes correspondantes côté serveur. Le formulaire signale les conflits connus avec le catalogue chargé, identifie le produit/la variante, conserve toutes les saisies et place le focus sur le champ concerné ; une nouvelle référence peut être générée en laissant le SKU vide. Aucun SKU existant ni produit réel n’est renommé automatiquement. Les erreurs concurrentes côté serveur restent bloquantes et explicites en français/arabe. La première CI de l’accueil a détecté un prix trop bas sur la page boutique : les nouveaux styles de cartes sont désormais limités à l’accueil, avec vérification du parcours catalogue existant. Nouvelle recette complète à consigner.

## Accueil équilibré et lisible — candidat du 8 novembre 2026

Le propriétaire autorise les huit améliorations de l’audit de l’accueil. Grilles adaptées au nombre de catégories et de produits ; cartes de même rang avec actions alignées ; ancre native vers les catégories utilisable plusieurs fois ; bannière mobile raccourcie avec les deux photos originales du catalogue ; détails des cartes agrandis ; libellés de catégorie sans répétition française ; vignette du menu issue des photos du premier produit publié de la même catégorie, sans modifier la catégorie enregistrée ; suppression du bandeau de réassurance répété sur l’accueil et guide de commande repliable. Les liens du pied de page, réseaux sociaux, contenus personnalisés, prix, stocks et images restent conservés. Les autres pages gardent leur bandeau de pied de page. Recette mobile/ordinateur et publication à consigner.

## Production vérifiée — PR 104 et 105, 8 novembre 2026

La production exécute 3a19504361fa247ee507c34771aa3da65fadc32c, version category-entry-3a19504361fa, arbre identique à Master e8ec7c47a0576829d4fe8d76d86472a70199689e. CI : 228 UI et 114 PostgreSQL/unitaires réussis. Catégories et boutique vérifiées à 390/1440 px ; diagnostic CRM en lecture seule efface l’ancien résultat après modification de référence. Onze tables métier, deux fichiers de configuration et 26 originaux identiques avant/après et au contrôle final ; 385 fichiers source vérifiés. Sauvegarde privée vérifiée sur VPS et DATA ; accès temporaire retiré, connexion neuve refusée, clés dédiées locales supprimées. Les états précédents ci-dessous sont historiques.


## Création des catégories — correction du 8 novembre 2026

L’adresse saisie avec une majuscule était bloquée par la contrainte HTML, avant tout appel au serveur. Le candidat normalise les majuscules, accents et séparateurs, génère une adresse depuis le nom français si le champ est vide et affiche un aperçu. Les trois noms restent obligatoires, avec indications explicites en français/arabe ; les espaces seuls ne sont pas acceptés. Une adresse déjà utilisée est signalée distinctement et les noms sont conservés en cas d’échec. Aucun changement de catégorie réelle, de produit ou de stock. Tests et publication à consigner.

## Lot CRM fusionné, publication en attente — PR 104

La PR104 est fusionnée dans e773e2569640469f9fac79b191ee536b7ed2d500 (code 1cd5be12c9a8354f5bcfada7805846b9887f0b6d), avec 222 UI et 114 PostgreSQL/unitaires réussis, plus les contrôles d’installation et d’hébergement. Ce lot n’a pas été publié pendant l’intervention précédente : l’accès temporaire restait en attente d’activation. La correction des catégories doit être testée avec ce lot et publiée ensemble. La dernière publication vérifiée reste 64827f173c17a04fa8da40d2f653d2222a4d4fc6 (PR103).

## Suivi CRM lisible et vérifications récentes — candidat du 7 novembre 2026

Le diagnostic d’une commande ignore les réponses et erreurs d’une ancienne référence après modification du champ. Une modification annule la lecture en cours et permet une nouvelle vérification ; la fermeture du composant annule aussi sa lecture. Les résultats ne déclenchent aucune création ni relance. Le statut respecte la langue du dashboard, avec référence isolée en lecture gauche-droite et encadré doré lisible sur mobile. Les réglages de connexion, les envois et les automatisations ne changent pas. Vérifications isolées à 390/1440 px ; recette complète et publication à consigner.

## Production vérifiée — PR 103, 7 novembre 2026

La production exécute 64827f173c17a04fa8da40d2f653d2222a4d4fc6, version cart-settings-64827f173c17, arbre identique à Master 7bc092277ad044cf0b0002deb9174b3fbb8f4573. CI : 216 UI et 114 PostgreSQL/unitaires réussis. Panier et brouillons livraison/retours/Pixel vérifiés en arabe à 390/1440 px ; valeur livraison 30 DH restaurée sans sauvegarde, panier vidé, aucun ordre créé. Onze tables métier, deux environnements et treize originaux identiques avant/après/final ; 383 fichiers source vérifiés. Sauvegarde VPS/DATA vérifiée, accès temporaire retiré, connexion neuve refusée et paire locale supprimée. Les états précédents ci-dessous sont historiques.

## Panier et brouillons de réglages — candidat du 7 novembre 2026

Une réponse tardive de vérification du panier pouvait rétablir un ancien prix/stock ou marquer disponible une variante devenue indisponible. Chaque ligne conserve la version de sa dernière relecture réussie ou de son ajout explicite, sans persister ce suivi ; les quantités modifiées et lignes retirées pendant l’attente sont respectées. Les échecs de lecture ne remplacent pas les données. Régressions isolées avant/après à consigner.

Les réglages livraison/retours/Pixel affichent un état de modifications non enregistrées et avertissent avant rechargement ou fermeture pendant une saisie ou un enregistrement. Le retour aux valeurs chargées ou un enregistrement réussi retire l’avertissement. Les brouillons restent seulement en mémoire ; aucun réglage n’est enregistré automatiquement. Les intégrations, données, photos, prix et stocks sont conservés. Recette et publication à consigner.

## Production vérifiée — PR 102, 7 novembre 2026

La production exécute 76e7e4779986d571bfb4b10d10fbf34782706be9, version checkout-76e7e4779986, arbre identique à Master 183184857888288db3fcc3744b41b3fa6d857a16. CI réussie : 206 UI et 109 PostgreSQL/unitaires. Formulaire publié vérifié à 390/1440 px et hauteur 450 : ville unique arabe/français, sélection clavier, téléphone lisible, erreurs corrigibles et aucun débordement. Aucun ordre créé ; panier de vérification remis à zéro. Onze tables métier, deux fichiers de réglages et treize originaux identiques avant/après/final ; sauvegarde privée vérifiée sur VPS et DATA. Accès temporaire retiré, nouvelle connexion refusée et paire locale supprimée. Les anciens états ci-dessous sont historiques.

## Saisie de commande simplifiée — candidat du 7 novembre 2026

Un seul champ de ville remplace la recherche et la liste séparées : suggestions en arabe/français, sélection au toucher ou au clavier, liste défilante adaptée à la hauteur disponible (au-dessus ou au-dessous) et message sans résultat. Les noms sont toujours convertis en identifiants officiels du transporteur avant envoi ; une saisie inconnue ne conserve pas une ancienne ville cachée. Le téléphone accepte les chiffres arabes/persans et 00212, se présente avec des espaces après saisie et conserve un format compatible avec le serveur à l’envoi. Les erreurs apparaissent à la sortie d’un champ puis se corrigent pendant la saisie. Quatre champs, autofill et protections de confirmation/prix/idempotence conservés ; mise en page mobile dorée plus compacte, sans stockage supplémentaire de coordonnées. Recette et publication du candidat à consigner.

## Production vérifiée — PR 101, 7 novembre 2026

La production exécute 15a3a0eb79264e8eea24b95c02ef6b40c6f29aea, version fresh-15a3a0eb7926, arbre identique à Master 4e44acf4cdb8248bb05bbe76ef8c2602f7399e8a. CI réussie : 195 UI et 109 PostgreSQL/unitaires. Dashboard et catalogue vérifiés en arabe à 390/1440 px ; saisie conservée après actualisation, photos chargées et pointure conservée entre catalogue et fiche. Onze tables métier, deux fichiers de réglages et treize originaux identiques avant/après/final ; sauvegarde privée vérifiée sur VPS et DATA. Accès temporaire retiré, connexion suivante refusée et paire locale supprimée. Les anciens états ci-dessous sont historiques.

## Données récentes du dashboard — candidat du 7 novembre 2026

Les réponses de synchronisation sont classées par ressource et par session : une ancienne réponse ne peut plus rétablir un ancien produit, une catégorie supprimée de l’affichage, une commande à confirmer ou une notification non lue après une action réussie. Le rechargement d’une fiche utilise aussi le dernier catalogue appliqué. Les champs de catégorie sont verrouillés pendant leur enregistrement. Recette isolée avec réponses retardées à 390/1440 px ; résultats finaux et publication à consigner. Aucun changement de photos, prix, stocks, intégrations, dépendances ou schéma de base.

## Production vérifiée — PR 100, 7 novembre 2026

La production exécute cdbbd2c914c4da72d46fd121b12de1becb452a1c, version sync-cdbbd2c914c4, arbre identique à Master 90ab7042d36b774c14192298f62f30077f5ccad3. CI réussie : 183 UI et 109 PostgreSQL/unitaires. Synchronisation partielle et page Contact vérifiées en arabe à 390/1440 px ; tables métier, réglages et treize originaux identiques avant/après et en contrôle final. Sauvegarde VPS/DATA vérifiée ; accès temporaire retiré, nouvelle connexion refusée et paire locale supprimée. Les états candidats antérieurs ci-dessous sont historiques.

## Synchronisation partielle sans perte de saisie — candidat du 7 novembre 2026

Une erreur au chargement initial empêchait lastSync d’être renseigné ; les essais suivants démontaient alors tous les écrans, faisant perdre une fiche en cours, un réglage non enregistré ou des détails de commande ouverts. Le candidat distingue la fin du premier chargement de la date de dernière réussite complète. Les essais suivants gardent les écrans montés ; une nouvelle session repart d’un chargement initial. Le statut d’erreur partielle est explicite en français et en arabe. Régression à tester avec réponses retardées, échecs répétés, détails ouverts et nouvelle connexion.

La page Contact invite à joindre le nom du produit ou la référence de commande, à la place d’horaires inscrits en dur sans réglage correspondant. Photos, prix, stock, intégrations et lien WhatsApp conservés. Recette et publication du candidat à consigner.

## Production vérifiée — PR 99, 7 novembre 2026

La production exécute 1996800be5fd63c318bbc2447a9c62410bb3c18e, version content-1996800be5fd, arbre identique à Master e66145a771a946c7971fbc4f7b57539c9d8c5cc6. CI réussie : 176 UI et 109 PostgreSQL/unitaires. Aperçu réel vérifié en arabe à 390 et 1440 px, données/réglages et treize originaux identiques avant/après et en contrôle final. Sauvegarde VPS/DATA vérifiée ; accès temporaire retiré, nouvelle connexion refusée et paire locale supprimée. Les mentions de préparation et de production antérieures ci-dessous sont historiques.

## Éditeur de contenu et aperçu fidèle — candidat du 6 novembre 2026

L’aperçu utilise le catalogue public et les styles dorés de la boutique, avec les textes privés en cours de saisie. Les liens vers la boutique s’ouvrent dans un autre onglet ; l’ancre des collections reste locale. Les liens des pages publiques gardent leur comportement habituel. Aucun produit, prix, stock ou original d’image n’est modifié.

Les champs sont verrouillés pendant la sauvegarde et sa relecture, les actions concurrentes sont refusées et un brouillon non enregistré est protégé au rechargement. Si l’écriture réussit mais que la relecture échoue, un message distinct demande une relecture avant toute nouvelle publication. Une panne du catalogue de l’aperçu propose un nouvel essai sans annoncer une collection vide. Recette et publication de ce candidat à consigner.

## PR 98 publiée et vérifiée — 6 novembre 2026

La production exécute b243035465d7af9f07662a6e79657063d450225d, version gallery-b243035465d7 (Master de fusion 7a5f5227dc3498e2a7eb2e4f510ff4b045fe9436). CI réussie : 169 UI et 109 PostgreSQL/unitaires. Filtres commandes, période statistiques et navigation clavier des galeries vérifiés à 390 et 1280 px. Tables métier, réglages et treize originaux préservés ; sauvegarde vérifiée sur VPS et DATA. Accès temporaire retiré, nouvelle connexion refusée, paire locale supprimée. Les anciennes références de production ci-dessous sont historiques.

## Contexte des listes admin et miniatures — candidat du 6 novembre 2026

La période statistiques, la recherche des commandes et ses filtres sont conservés en mémoire par la page admin pendant la session, sans les inscrire dans les URL ni dans le stockage du navigateur. Les écrans de commandes et de statistiques continuent de se démonter en quittant leur section ; aucun dialogue modal ne reste caché au-dessus du tableau de bord. Une nouvelle connexion ou une fin de session remet les filtres à zéro. Les statistiques redemandent la période choisie au retour.

La galerie fait défiler uniquement la bande de miniatures pour garder la photo sélectionnée visible, y compris avec 12 images et en RTL. Le clavier sur les miniatures suit la sélection sans déplacer la page ; le focus des flèches et du zoom reste à sa place. Les fichiers et leur ordre sont conservés. Recette et publication de ce nouveau lot à consigner.

## Publication vérifiée — PR 97

La version `display-a7890e8ad6d7` est publiée sur imadmode.com (code `a7890e8ad6d78f37ebfc00fcd688bc2e486f8dc4`, Master de fusion `7b4c9461720e8887e475509a787c150cb2fb1241`). CI : 161 UI et 109 PostgreSQL/unitaires réussis ; contrôle en ligne à 1280×720 et 390×844 du bouton, des photos et des brouillons abandonnés sans sauvegarde. Empreintes des données, intégrations, environnements et 13 originaux identiques après publication et recette. Sauvegarde VPS et DATA vérifiée ; accès temporaire retiré, connexion neuve refusée, clé locale supprimée. Les notes de préparation ci-dessous sont historiques.

## Fiabilité de la saisie et affichage compact — candidat du 6 novembre 2026

Trois anomalies reproduites avant correction : achat hors écran après retour catalogue sur ordinateur peu haut, perte des brouillons catégories/réglages/CRM lors d’un changement de section, soumission implicite du checkout par Entrée dans la recherche de ville. Le candidat regroupe quantité et achat sur une ligne à partir de 1100 px lorsque la fenêtre ne dépasse pas 800 px de haut ; tous les montants et choix restent affichés. Les formulaires déjà ouverts restent montés uniquement pendant cette session admin ; aucun brouillon ni secret n’est ajouté au stockage du navigateur. La lecture périodique des colis est suspendue hors de la section Paramètres et lorsque le document est masqué. Entrée dans la recherche de ville conduit à la liste si des résultats existent, sans choix automatique ni soumission. Validation et publication du nouveau lot à terminer.

## Production vérifiée — navigation PR 96

La PR 96 est fusionnée (Master `6a1eafc508c7760898d1cd90585ade0e0ef0c18e`) et le candidat `50da23af3ee90c2a5b29eb36cdf56db0798f93c5` est publié sur imadmode.com, version VPS `navigation-50da23af3ee9`. CI réussie : 155 UI, 109 tests PostgreSQL/unitaires ; vérification en production à 390 et 1440 px du retour filtré, des sections admin et des photos chargées. Sauvegarde contrôlée sur le VPS puis sur DATA ; empreintes des données, réglages et 13 originaux identiques avant/après. Aucune commande créée. Accès temporaire retiré, nouvelle connexion refusée, clé locale supprimée. Les références c2e3cc6 et les mentions de préparation ci-dessous sont historiques.

## Navigation boutique et administration — candidat du 6 novembre 2026

Le catalogue transmet aux fiches un retour interne conservant recherche, catégorie, tri, budget, disponibilité, taille et page. Le bouton doré « العودة إلى النتائج » ramène aux résultats avec un décalage adapté au header fixe. Les liens directs sans contexte gardent leur fil de navigation habituel ; le changement de taille après indisponibilité conserve le retour. Les cartes sociales et liens partagés restent canoniques. Seuls les paramètres publics du catalogue sont repris : aucun domaine externe, page admin, paramètre privé ou diagnostic n’est utilisé comme destination.

Les sections admin connues sont représentées par `?tab=…`, sans rechargement lors du changement. Un lien direct, un rechargement et les boutons Précédent/Suivant retrouvent la section sélectionnée ; les fiches déjà ouvertes restent montées pour préserver la saisie. Le menu mobile focalise la section active. L’heure de dernière actualisation est explicitement marocaine, indépendamment du fuseau de l’appareil. Trois tests unitaires de retour sont réussis ; compilation, recette UI, CI et publication de ce nouveau lot à terminer. La production reste au candidat `c2e3cc6` décrit ci-dessous jusqu’à une publication vérifiée.

## Publication effective — administration arabe, quantités et favicon

Les PR 93 et 94 sont fusionnées et publiées sur `https://imadmode.com`. Le VPS exécute le candidat `c2e3cc6aa05b9be96c91aba7ad1203a3b4e389dd`, dont l’arbre correspond au Master de fusion `257e97a7`. Le nouveau répertoire de version est `admin-arabic-c2e3cc6aa05b` ; ne plus utiliser `f9a6c4ef` comme référence de la production courante. La compilation VPS, les contrôles HTTPS et les trois formats de favicon sont vérifiés. L’administration arabe, la bascule français/arabe, la session, la préférence après rechargement et les photos produits sont vérifiées en ligne sur mobile et ordinateur. Les raccourcis de quantité reprennent les tarifs actuellement enregistrés.

La sauvegarde privée a été vérifiée sur le VPS puis copiée avec contrôle d’intégrité sur DATA. Les empreintes avant/après des données commerciales, intégrations, fichiers d’environnement et originaux des photos sont identiques. Aucune migration ni commande de test n’a été exécutée pour cette publication. L’accès temporaire a expiré, une connexion neuve est refusée et sa clé privée locale a été supprimée. Détails : `DEPLOYMENT_ADMIN_FAVICON_2026-11-06.md`. Les sections « candidat » suivantes conservent l’historique de préparation.

## Favicon dorée — candidat du 6 novembre 2026

Le triangle générique encore servi sur le domaine est remplacé par un monogramme IM doré sur fond sombre, assorti à la charte. Source vectorielle autonome `app/icon.svg`, ICO de repli à 16/32/48/256 px et icône Apple de 180 px. Les conventions de fichiers Next ajoutent les liens sur toutes les pages et une URL versionnée pour les icônes SVG/Apple. Pas de police distante, génération à la requête ou changement des photos et aperçus produits. `npm run icons:build` reproduit les dérivés depuis le SVG. Formats, dimensions et reproduction identique vérifiés localement ; CI et publication à consigner.

La PR 93 est fusionnée dans Master `86972af7` ; sa CI est réussie (148 UI, 106 tests PostgreSQL/unitaires). L’administration arabe et les quantités restent en attente de publication sur le VPS. L’accès temporaire préparé n’a pas été confirmé ; ne pas présumer son activation.

## Administration français / arabe — candidat du 6 novembre 2026

Le sélecteur « Français / العربية » est proposé à la connexion et dans la barre de l’administration. Le choix est mémorisé uniquement dans ce navigateur, avec synchronisation entre onglets. Les menus, formulaires, états, messages, confirmations et aides utilisent une traduction explicite ; les paramètres de messages conservent références, quantités et noms. Les dates suivent la langue et le fuseau marocain. La disposition, les espacements, les icônes de recherche et les champs suivent le sens de lecture, avec direction propre pour les données saisies. Un changement de langue garde le formulaire produit en cours, les identifiants de session et les valeurs destinées à l’API. Aucun contenu commercial ni réglage d’intégration n’est traduit ou enregistré automatiquement. Le menu sélectionné conserve un contraste lisible immédiatement, sans transition de fond. Validation locale : 148 UI, 10 tests de traduction/prix, lint et compilation réussis ; les 17 scénarios concernés par les finitions ont été revalidés, dont le contraste et le bouton après trois pièces. Publication VPS et CI à vérifier.

## Lisibilité de l’achat — candidat du 6 novembre 2026

Les raccourcis de quantité présentent le total correspondant à chaque choix, avec une économie uniquement lorsqu’elle existe réellement. Ils reprennent le calcul partagé des lots répétés et des prix manuels prioritaires ; aucun tarif n’est créé ou enregistré par cette interface. Le bandeau d’achat rappelle couleur, taille et quantité, et demande de vérifier une saisie invalide au lieu de rappeler une ancienne sélection. Une indication répétée de quantité est retirée du résumé pour conserver le bouton dans la vue des petits écrans d’ordinateur, même après sélection d’une offre. Photos, variantes, stocks, frais de livraison et intégrations ne sont pas modifiés. Validation intégrée à la recette ci-dessus ; publication à effectuer.

Le domaine principal actif est désormais `https://imadmode.com`, avec HTTPS root/www et renouvellement automatique vérifiés le 6 novembre. L’ancienne adresse reste disponible pour préserver les sessions en cours. Après la récupération initiale en brouillon, le propriétaire a publié les deux produits et renseigné leurs stocks ; ne pas réappliquer la restauration initiale ni ramener les stocks à zéro. Les réglages actuels doivent être relus avant toute intervention sur les intégrations.

## PostgreSQL et compatibilité des images — 6 novembre 2026

Le code cible PostgreSQL 16, avec migration SQL versionnée et identifiants de commerce conservés au format 24 caractères hexadécimaux. Contraintes uniques, transactions Serializable et reprises existantes protègent les commandes, le stock et les confirmations CRM. Les statistiques utilisent un modèle SQL avec insertions dédupliquées, agrégations par installation et purge des événements expirés ; une tâche horaire est prévue sur le VPS. Le kit produit des profils PostgreSQL et permet d’appliquer les migrations explicitement.

Pour les processeurs qui ne peuvent pas exécuter Sharp précompilé, une compilation native contre libvips officiel 8.18.7 est disponible et vérifie PNG/JPEG/WebP. Les photographies existantes ne sont pas réencodées. Les images persistantes, le code, les secrets et les sauvegardes restent séparés. Le reverse proxy local est une option explicite, sans confiance accordée à des proxys arbitraires.

Sur la nouvelle installation Namecheap, 102 tests PostgreSQL, la compilation de production et 15 tests du serveur hébergé sont réussis. Deux produits du relevé public du 23 octobre ont été récupérés, après accord, en brouillon avec les 15 variantes à stock nul et les huit photos originales vérifiées à l’octet. Aucune ancienne commande ni clé d’intégration n’a été retrouvée ou inventée. La connexion CRM, l’IA, le transporteur et le Pixel nécessitent une configuration vérifiée avant activation. Les règles commerciales récupérées et les stocks sont à revoir avant mise en vente. Une sauvegarde privée a été restaurée dans une base jetable pour contrôle ; une copie vérifiée se trouve sur DATA.

Voir `POSTGRESQL_NAMECHEAP_2026-11-06.md` pour l’installation, les contraintes, les tests et les précautions de reprise. Les sections antérieures décrivent l’historique MongoDB/Hostinger.


## Recherche par taille disponible — candidat du 1er novembre 2026

Filtre de taille issu des variantes en stock des produits publics, limité à la catégorie choisie lorsque celle-ci est précisée. Agrégation de valeurs distinctes côté base, demandée uniquement par le catalogue ; les lectures ordinaires du panier ne chargent pas ces suggestions. Les brouillons, archives, fiches sans photo et variantes à tailles ambiguës restent exclus. Le filtre exige du stock sur la variante de cette taille, et non sur une autre taille du produit. Les liens, badges, couleurs et tailles des cartes suivent le choix ; la fiche présélectionne une variante disponible de cette taille. Si la taille a disparu du stock ou n’existe pas, la fiche propose explicitement de consulter les autres tailles avant d’afficher les commandes d’achat. Aucune autre taille n’est choisie automatiquement à l’ouverture. Suggestions facultatives avec saisie manuelle de repli, retrait individuel du filtre et pagination préservés. Canonique et cartes sociales restent ceux du produit. Photos, prix, promotions et intégrations conservés. Compilation backend et lint local réussis ; recette UI et base isolée à terminer, nouvelle publication à effectuer sur un hébergement actif.

La PR 90 avait été publiée sur Master cf8c1480 : 134 UI et 100 intégration réussis, partage des deux produits et panier 2 pièces / 400 MAD vérifiés sur mobile et ordinateur. Les fichiers de travail sont désormais sur le disque externe ; les anciennes références iCloud non récupérées sont conservées séparément. La prochaine publication dépend de la remise en ligne de l’hébergement.

## Partage des fiches produits — candidat du 1er novembre 2026

Bouton de partage doré à côté de la catégorie, sans modifier les photos ni les données commerciales. Il transmet uniquement le nom et l’URL canonique du produit, construite avec l’origine de cette installation, sans paramètres ni fragment. Partage natif sur les navigateurs compatibles ; sinon copie explicite du lien. Annuler n’entraîne aucune copie. Un refus de partage propose le lien et un bouton de copie ; un refus de copie affiche une aide à la sélection manuelle. Les messages ne confirment jamais la réception par un destinataire. Protection contre les clics répétés, état de chargement accessible et champ en lecture seule sélectionnable. Métadonnées produit, prix, quantités, panier et intégrations conservés. Neuf tests ciblés et lint local réussis : copie et conservation des prix à 320/390/1440 px, annulation, attente, refus et copie manuelle, plus les trois formats de fiche compacte. Suite complète et publication à consigner.

La PR 89 est publiée sur Master 5e0b8923 : 128 UI et 100 intégration réussis, Hostinger Completed/Current. Le bandeau de livraison et le total de deux pièces/400 MAD sont vérifiés dans le panier et le checkout à 320/390/1440 px. Réglages, catalogue et photos conservés.

## Livraison plus lisible dans le panier — candidat du 1er novembre 2026

Ajout d’un bandeau doré de livraison dans le panier et le récapitulatif : confirmation de gratuité lorsque le montant calculé est nul, sinon montant restant et progression vers le seuil enregistré. Calcul du reste en centimes sur le sous-total après offres. La gratuité accordée par un seul produit éligible est respectée, sans invitation à ajouter davantage d’articles. Aucun seuil ni frais prérempli par cette interface. Le bandeau est masqué pour les lignes invalides, la vérification du panier non terminée, les frais indisponibles et la commande désactivée. Placé dans la zone défilable du panier pour conserver l’accès au bouton de commande. Les montants, photos, données, règles serveur et réglages restent inchangés. Six scénarios ciblés à 320/390/1440 px et lint local réussis ; suite complète et publication à consigner.

La PR 88 est publiée sur Master 1eda02f8 : 122 UI et 100 intégration réussis, Hostinger Completed/Current. Panier valide deux pièces/400 MAD et livraison offerte vérifiés à 320/390/1440 px ; cas de rupture vérifiés uniquement avec les fixtures, données publiques conservées.

## Montants en attente de correction du panier — candidat du 1er novembre 2026

Un panier dont l’article devient indisponible garde une ligne à quantité nulle pour permettre sa suppression. Le total peut alors afficher uniquement les frais de livraison, bien que la commande soit bloquée. Le candidat affiche une invitation à vérifier le panier à la place du total payable et des frais provisoires, dans le panier, le récapitulatif et la barre de commande. Les montants réapparaissent quand les lignes invalides sont retirées ; un panier entièrement retiré devient vide. Calculs de prix, promotions, frais et validation serveur conservés. Six scénarios ciblés à 320/390/1440 px réussis ; suite complète et publication à consigner. Aucune mise en rupture réelle ni commande de production.

La PR 87 est publiée sur Master 7f26dabd : 116 UI et 100 intégration réussis, Hostinger Completed/Current. Retour au clavier vérifié après ouverture mobile puis format ordinateur, pour Échap/croix/Continuer les achats ; panier deux pièces/400 MAD et données publiques conservés.

## Reprise de la navigation clavier après le panier — candidat du 1er novembre 2026

Audit de navigation entre produits : photos, taille et quantité se réinitialisent correctement ; aucune correction de ce parcours. Le test avant correction confirme une perte de focus après ajout de tout le stock puis Échap : le bouton Ajouter est indisponible et la page reprend le focus global. Le candidat conserve le retour natif vers un déclencheur encore utilisable et prévoit un repli vers le bouton du panier pour les fermetures volontaires (Échap, croix, Continuer les achats), sans imposer ce repli aux liens de navigation. Les boutons du panier indiquent leur dialogue cible. Huit scénarios ciblés à 390/1440 px réussis ; suite complète et publication à consigner. Photos, prix, stocks, commandes et réglages inchangés.

La PR 86 est publiée sur Master 33d9627e : 108 UI et 100 intégration réussis, Hostinger Completed/Current. Saisie effacer puis 2 vérifiée à 320/390/1470 px (400 MAD), quantités invalides bloquées ; panier deux pièces/400 MAD, détails catalogue et réglages conservés.

## Saisie fiable des quantités — candidat du 31 octobre 2026

Audit public : effacer 1 dans le champ le remplace immédiatement par 1 ; saisir ensuite 2 donne 11 pièces (limite du stock) et 2230 MAD au lieu des deux pièces attendues à 400 MAD. Le candidat sépare le texte en cours de saisie de la dernière quantité valide. Les quantités vides, nulles, fractionnaires ou supérieures au stock restant doivent conserver leur saisie, expliquer la limite et empêcher l’ajout, sans afficher un prix de remplacement. Une saisie valide, les raccourcis et les boutons +/− retrouvent le calcul existant ; le choix d’une variante conserve la limite au stock disponible. Photos, prix catalogue, promotions, réservations et validation serveur inchangés. Tests isolés, recette complète et publication à consigner.

La PR 85 est publiée sur Master 5d2dd973 : 103 UI et 100 intégration réussis, Hostinger Completed/Current. Panier vérifié à 320×568, 844×390, 390×844 et 1470×701, passage au checkout sans soumission ; panier de deux pièces et 400 MAD, détails catalogue et réglages conservés.

## Panier utilisable sur les fenêtres peu hautes — candidat du 31 octobre 2026

Constat en production à 844 × 390 : les totaux conservent leur propre zone défilable et la liste des produits ne mesure plus que 51,5 px. Un geste sur les produits ne permet pas d’atteindre le bouton de commande dans la seconde zone ; le test avant correction reproduit ce blocage visuel. Sous 600 px de hauteur, le candidat fait défiler produits et pied de panier dans une même zone, avec l’en-tête et la fermeture hors défilement. Les fenêtres plus hautes conservent leur disposition existante. Aucune information ni commande masquée, photos et données commerciales inchangées. Tests de panier à 320/844/390/1440 px, quantités, clavier et récupération des frais dans les petits formats ; recette complète et publication à consigner.

La PR 84 est publiée sur Master 3d021c90 : 97 UI et 100 intégration réussis, Hostinger Completed/Current. Validation dynamique des champs vérifiée à 390/1470 px avec saisie fictive, zéro envoi de commande, panier de deux pièces et 400 MAD conservé ; réglages et détails du catalogue inchangés.

## Validation des champs au fil de la correction — candidat du 31 octobre 2026

Après une première validation, les champs corrigés gardaient leur message et aria-invalid jusqu’à la soumission suivante. Un test avant correction confirme le nom valide encore marqué incorrect. Le candidat partage les mêmes règles entre soumission et changements de saisie, uniquement après une première tentative. Une valeur redevenue incorrecte est à nouveau signalée ; la recherche de ville ne remplace pas la sélection effective. Le premier champ incorrect reçoit le focus après le rendu des messages et références accessibles. Pas de modification des critères métier, du téléphone transmis, des frais, prix, stocks, modes de confirmation ou clés de reprise. Tests isolés à 320/390/1440 px, sans commande réelle ; recette et publication à consigner.

La PR 83 est publiée sur Master 1077a573 : 94 UI et 100 intégration réussis, Hostinger Completed/Current. Panier et passage au checkout vérifiés à 390/1470 px, deux pièces et total 400 MAD conservés ; catalogue et réglages publics inchangés.

## Détails actuels du catalogue dans le panier — candidat du 31 octobre 2026

Le panier actualisait prix, photos et stock mais gardait le nom sauvegardé du produit ; un test avant correction confirme l’ancien nom encore affiché après relecture du catalogue. Le candidat actualise les trois noms du produit et signale aussi les changements de libellés de couleur dans les trois langues. Les traductions absentes conservent leur valeur précédente. Les messages de relecture couvrent désormais les détails produits, et la soumission s’arrête pour les revoir si un libellé change, même sans changement de prix. La relecture directe déjà faite est invalidée si les détails changent pendant sa confirmation. Six scénarios couvrent panier sauvegardé, mode service et confirmation directe à 390/1440 px. Quantités, identifiants, offres, livraison et instantanés des commandes déjà créées inchangés. Recette et publication à consigner après validation.

La PR 82 est publiée sur Master dd116519 : 88 UI et 100 intégration réussis, Hostinger Completed/Current. Pannes simulées uniquement en recette ; catalogue, fiche produit et contact vérifiés sur le site public à 390/1470 px, avec nouveau bundle d’erreur présent.

## Reprise après erreur serveur — candidat du 31 octobre 2026

Le bouton de reprise utilisait reset(), qui efface la frontière d’erreur sans relire les données serveur. Deux scénarios isolés avant correction restent bloqués après une panne temporaire, à 390/1440 px. Le candidat utilise retry() de Next 16, qui redemande les données avant le rendu ; état de chargement et protection contre les clics répétés. Présentation dorée compacte avec liens vers le catalogue et l’aide. Le lien vers le catalogue effectue une navigation complète : une navigation cliente sur le même chemin avec une autre recherche pouvait conserver la frontière d’erreur. Tests de panne temporaire, conservation des filtres et du panier, panne persistante et sortie vers le catalogue. Aucune panne provoquée sur le site réel ni action commande/CRM/transporteur. Recette et publication à consigner après validation.

La PR 81 est publiée sur Master c570720f : 84 UI et 100 intégration réussis, Hostinger Completed/Current. Quantité de deux pièces et total 400 MAD conservés après choix de taille/couleur, aux formats 390/1470 px ; photos, prix, variantes et réglages publics inchangés.

## Quantité conservée lors du choix des variantes — candidat du 31 octobre 2026

Sur quickydev.com, choisir deux pièces puis cliquer sur la taille déjà sélectionnée remettait la quantité à une. La sélection d’un coloris ou d’une taille conserve désormais la quantité affichée, limitée au stock du nouvel élément après déduction des unités déjà présentes dans le panier. Aucun ajout au panier par le seul choix d’une variante. Prix et promotions calculés par les fonctions partagées existantes, sans modification du catalogue ni de règles commerciales. Quatre scénarios UI couvrent 390/1440 px, répétition du choix, changement de coloris, limite de stock et unités déjà dans le panier. Recette et publication à consigner après validation.

La PR 80 est publiée sur Master cc805ed3 : 80 UI et 100 intégration réussis, Hostinger Completed/Current et page contact / ancrage des questions vérifiés à 390/1470 px. Réglages et conditions publics inchangés.

## Contact et accès aux questions — candidat du 31 octobre 2026

Le lien direct vers les questions plaçait le titre et la première question derrière le header fixe. La marge de défilement suit désormais la hauteur réelle du header, sans script de défilement ni changement de navigation native. Page contact harmonisée avec la charte dorée, raccourcis vers livraison, retours et questions, focus visible au clavier. Le layout déclare le défilement fluide à Next 16 pour que les changements de page utilisent le repositionnement natif immédiat documenté, tout en conservant les ancres. Lien WhatsApp et horaires existants conservés ; aucune modification des règles commerciales ni des données. Recette et publication à consigner après les contrôles.

La PR 79 est publiée sur Master 5ec54ef6 : 77 UI et 100 intégration réussis, Hostinger Completed/Current. La restauration du panier est vérifiée avant lecture du catalogue ; erreurs et reprise vérifiées à 390/1470 px, panne simulée retirée sans commande réelle.

## Erreurs et reprise du checkout — candidat du 31 octobre 2026

L’ouverture directe attend la restauration du panier enregistré avant de relire le catalogue, au lieu de vérifier uniquement la liste vide du rendu serveur. Les messages généraux de reprise sont placés avant les champs de livraison. Après une tentative de validation, le focus rejoint le message une fois rendu, avec marge sous le header fixe ; une erreur de chargement en arrière-plan ne déplace pas le focus pendant la saisie. Un nouvel échec identique doit être annoncé à nouveau. Les lignes indisponibles proposent un accès direct au panier pour les retirer, sans devoir trouver le récapitulatif mobile replié. Champs saisis, signature de relecture, clé d’idempotence, prix/stock, validation serveur et envoi CRM inchangés. Aucun nouvel enregistrement des coordonnées dans le navigateur.

La PR 78 est publiée sur Master 7efe5350 : 71 UI et 100 intégration réussis, Hostinger Completed/Current et vrais gestes vérifiés sur les photos originales à 390 px, clavier à 1470 px. Recette et publication du présent candidat à consigner après les contrôles.

## Consultation des photos — candidat du 31 octobre 2026

La galerie ajoute un glissement horizontal volontaire sur mobile, dans la fiche et la vue agrandie, avec seuil et séparation des gestes verticaux. Gestes courts, annulés ou à plusieurs doigts ignorés ; défilement vertical et zoom natif conservés. Flèches du clavier, Début et Fin pour parcourir les mêmes photos, avec focus visible doré ; retour du focus au bouton de zoom à la fermeture. Aucune modification des photos originales, des variantes, des prix, du panier ou des règles commerciales. Recette et publication à consigner après les contrôles.

La PR 77 est publiée sur Master 68a830e6 : 66 UI et 100 intégration réussis, Hostinger Completed/Current, recette à 390 et 1470 px. Filtres invalides et liens de page hors limites corrigés ; les photos et réglages ont été comparés avant/après sans changement commercial.

## Filtres et pagination du catalogue — candidat du 31 octobre 2026

Audit public : une réponse 400 sur des filtres invalides était remplacée par le catalogue entier, sous les critères pourtant affichés comme appliqués. Le candidat conserve la saisie et ouvre le formulaire avec une erreur, sans résultats non filtrés ni faux compteur. Les pannes de service restent des erreurs, jamais un catalogue vide. Un lien vers une page hors limites propose la première page en conservant recherche, catégorie, tri, prix et disponibilité ; un vrai zéro résultat garde son message distinct. Aucun changement de photos, prix, promotions, stocks ou réglages.

La PR 76 est publiée sur Master 0a1e6b5c : 61 UI et 100 intégration validés, Hostinger Completed/Current et affichage 390/1440 vérifiés. Le pic isolé de réactivité du menu n’a pas été reproduit ; aucune cause ni correction spécifique n’est revendiquée. La recette et la publication du présent candidat seront consignées après les contrôles.

## Priorité des ressources et diagnostic — candidat du 31 octobre 2026

Logo du header préchargé comme image, police Cormorant conservée à la demande plutôt que préchargée sur toutes les pages. Première couverture du catalogue seule chargée en eager/high ; les autres restent lazy, sans modifier les fichiers ni les dimensions. Le mécanisme de repli garde les mêmes priorités quand une source échoue. Photos déjà WebP et cache immuable d’un an sur les fichiers nommés par leur empreinte : aucun changement du stockage.

Le mode volontaire ?measure ajoute la largeur/visibilité et décompose INP en attente, traitement et présentation. Console locale uniquement, sans cible DOM, URL, contenu de champ ni transmission. Aucune instrumentation supplémentaire pour les visites ordinaires. Les mesures navigateur et ressources des fixtures sont jointes aux tests UI ; elles ne constituent pas un score Lighthouse ou un percentile de terrain. Le service PageSpeed a répondu 429 pendant cette intervention. Une interaction du menu à 1 240 ms dans le navigateur intégré reste à analyser par attribution, sans l’attribuer arbitrairement au site ni annoncer sa correction.

La PR 75 est publiée sur Master daccf0ad : 55 UI et 100 intégration, installation et hébergement combiné validés. Checkout compact vérifié à 320/390/1440 ; cartes de marque et photos propres aux produits vérifiées en ligne. Conditions commerciales inchangées.

Règles commerciales actuelles : [COMMERCE_RULES.md](COMMERCE_RULES.md). Les notes datées ci-dessous conservent l’historique ; elles ne remplacent pas cette référence.

## Checkout compact et cartes de partage — candidat du 31 octobre 2026

Récapitulatif replié sur mobile, avec total complet et ouverture native au clavier ; détails dépliés par défaut sur ordinateur. Montants, frais, relecture finale, stock et idempotence inchangés. Cartes Open Graph/Twitter spécifiques à l’accueil et au catalogue, logo original repris dans le doré du site ; métadonnées produit indépendantes conservées. Aucune modification des photos ni des données commerciales. Recette et publication à consigner après CI.

La PR 74 est publiée sur Master acc385e3 : 7 tests de récupération, 51 UI, 98 intégration, installation et hébergement combiné validés. Les paramètres réels 3 jours / 3 jours / DELIVERY_TRY_ON ont été enregistrés uniquement sur quickydev.com et vérifiés après rechargement.

## Fiabilité et lisibilité — candidat du 31 octobre 2026

Audit en ligne et reproductions isolées : titre couvert par le header après navigation, ponctuation du téléphone acceptée puis refusée, panier local invalide provoquant une erreur. Correction par marge de défilement liée à la hauteur réelle du header (pas de défilement forcé), nettoyage du téléphone identique à la validation en conservant le format local/international, et restauration du panier limitée aux lignes valides. JSON illisible, stockage indisponible, doublons et données de prix/quantité invalides ne doivent plus faire planter l’interface. Les lignes indisponibles restent affichées pour vérification ; un avertissement accompagne la récupération. Montants recalculés par le catalogue et le serveur, idempotence et historique inchangés.

Catalogue ordinateur raccourci, photos affichées entières dans un cadre carré sans changer les fichiers ; aides aux tailles/prix plus lisibles. Réglages de livraison : trois champs facultatifs deliveryMaxDays, returnWindowDays et returnFeePayer, absents par défaut pour chaque installation. Le marchand a confirmé pour quickydev.com : livraison 3 jours maximum, demande de retour dans les 3 jours suivant réception, frais de retour à la charge de la boutique uniquement si le retour est confirmé pendant l’essayage à la livraison ; après paiement et départ du livreur, frais à la charge du client (DELIVERY_TRY_ON). Appliquer ces valeurs uniquement sur cette boutique après déploiement ; ne jamais les préremplir pour les autres entreprises. Les conditions de produit, l’adresse de retour et le traitement du montant ne sont pas inventés. Aucune commande, sortie CRM ni opération transporteur autorisée par cette recette.

Tests ajoutés : récupération du panier, navigation mobile/ordinateur, téléphone ponctué, administration et rendu public des délais. Vérification finale, CI, publication et enregistrement des valeurs réelles à consigner dans le rapport de cette intervention. Génération Prisma uniquement, sans db push ni migration de données.

Contrôle de sécurité du 31 octobre : follow-redirects verrouillé à 1.16.2, correctif compatible de GHSA-mrwp-f3q8-3g9p. Audit au seuil élevé conservé ; les avis modérés et faibles restent à traiter séparément sans mise à niveau majeure forcée.


## Recommandations manuelles par produit — 23 octobre 2026

Upsell/cross-sell facultatif, initialement désactivé pour tous les produits. Administration → Produits → Modifier → 5 · Recommandations : activer, rechercher et sélectionner jusqu’à quatre alternatives et quatre compléments, ordonner puis enregistrer. Alternatives sous les informations d’achat ; compléments sur la fiche et dans le panier (deux maximum, trois produits sources maximum). Chaque lien ouvre la fiche pour choisir couleur/taille ; aucun ajout ni remplacement automatique, aucune remise supplémentaire.

Le serveur accepte uniquement les identifiants du catalogue de cette installation, interdit auto-références, doublons dans une liste et listes trop longues. Les configurations ne sont pas exposées dans les réponses publiques. Brouillons, archives, articles fictifs, sans photo et stocks non vendables masqués ; compléments déjà dans le panier retirés et listes dédoublonnées. Désactiver conserve la sélection. Une panne de recommandations laisse l’achat disponible. Champ Mongo JSON optionnel, génération Prisma uniquement : aucun db push ni changement de photo, prix, stock ou règles de commande/CRM/transporteur.

Validation locale : 97 tests d’intégration, lint et compilation backend/web réussis. Tests UI mobile/ordinateur et hébergement combiné ajoutés ; CI et publication à confirmer avant clôture. Aucun rapprochement commercial activé automatiquement sur quickydev.com.


## Confirmation détaillée vers le CRM — candidat du 23 octobre 2026

Les nouvelles sorties conservent la langue du checkout et les variantes effectivement liées aux lignes de commande dans la transaction : couleur FR/AR, taille, quantité et prix historique. Champs scalaires order_recap et order_item_N bornés à 2 000 caractères, maximum 30 lignes pour rester sous les 60 champs de capture. Numéro client, téléphone, adresse, code postal, remarques, frais et total sont transmis sans nouvelle requête catalogue. Les anciennes sorties restent inchangées en base ; aucun rejeu. Les confirmations SITE, politique de service, signature et clés idempotentes sont conservées.

Vérifiés : 12 tests locaux formulaire/assistance, génération Prisma sans connexion à une base, compilation du paquet partagé et TypeScript backend réussis. Simulation croisée avec le sérialiseur réel, les limites de capture CRM et le rendu FR/AR : chaque variante et montant présents, une seule question, accord reconnu par la garde de colis. CI MongoDB et installation du site restent à observer ; aucune commande, aucun WhatsApp ni colis envoyé par la recette. Validation humaine avant expédition conservée.

## Lots répétés et prix spéciaux prioritaires — précision du 23 octobre 2026

La quantité et le total restent saisis manuellement. Un prix spécial pour la quantité exacte est prioritaire. Sinon, le plus petit lot configuré se répète et les pièces restantes gardent le prix normal : à 230 la pièce et 400 les deux, 3 = 630, 4 = 800, 5 = 1030. Une offre explicite pour 3 remplace 630 pour trois pièces, sans être étendue automatiquement à d’autres quantités. Sans offre, prix normal. Aucune grille de promotions ni nouveau prix prérempli dans l’administration.

Le détail des lots et du reste est affiché sur la fiche. La pièce restante garde son prix normal dans les allocations enregistrées de commande/CRM ; seuls les lots indivisibles au centime partagent leur écart d’arrondi interne. Panier, checkout et serveur utilisent ce même calcul, cumulé entre variantes du même produit. Commandes historiques et reprises idempotentes conservées. Cette règle remplace les interprétations de candidats antérieures. Validation finale et déploiement à vérifier dans la PR.

## Promotions saisies par quantité exacte — correction du 23 octobre 2026

Chaque offre est désormais un couple quantité exacte / total saisi par le marchand. Aucun préremplissage de quantité ou prix, aucune grille 1–5 générée, aucune prolongation de remise aux nombres non configurés : avec seulement 2 = 400 sur un produit à 230, 3 coûte 690 au prix normal. Le récapitulatif administratif ne présente que les offres saisies. Les prix de quantités distinctes sont indépendants, sous le prix normal correspondant. Le champ historique minQuantity conserve son nom JSON pour compatibilité, mais représente un nombre exact. Les anciens prix unitaires restent lisibles pour leur quantité enregistrée. Les historiques de commandes ne sont jamais recalculés.

Le calcul partagé applique la même règle à la fiche, au panier, au checkout, à la réservation serveur et aux nouvelles captures CRM. Tailles et couleurs continuent à se cumuler par produit ; aucune composition automatique de lots ni report d’offre. Les paragraphes de candidats plus anciens décrivant des seuils et leur prolongation sont remplacés par cette règle. Tests et publication à observer dans la PR avant clôture.

## Choix rapide des quantités — candidat du 23 octobre 2026

La fiche propose les boutons 1, 2 et 3 pièces après les couleurs/tailles, ainsi que les paliers marchands supérieurs éventuels. Une sélection unique commande aussi le champ numérique ; quantités indisponibles et ajout désactivés lorsque le stock de la variante est déjà dans le panier. Le récapitulatif et la barre mobile affichent le total exact, avec économie éventuelle et prix moyen secondaire. Si le produit est déjà dans le panier, le libellé et le décompte expliquent que le montant inclut les pièces existantes et celles à ajouter. Les autres produits et la livraison restent exclus de cet aperçu. Aucune donnée commerciale modifiée ; calcul partagé et validation serveur conservés. Recette mobile/ordinateur et publication à vérifier dans la PR.

## Création produit et totaux par quantité — candidat du 23 octobre 2026

Le formulaire affiche quatre sections avec navigation directe, résumé de la fiche et repères pour les éléments nécessaires à la publication. Adresse suggérée automatiquement pour les nouveaux produits jusqu’à sa personnalisation ; noms anglais facultatifs avec reprise explicite du français, SKU stable généré seulement pour une nouvelle variante sans référence. Identifiants et contrôles de stock historiques préservés, aucune photo remplacée.

Le marchand saisit maintenant un total du lot : 2 pièces = 400 MAD ou 3 pièces = 500 MAD. Un aperçu 1–5 pièces suit le prix de base et les offres. Les tarifs standards sans remise sont acceptés ; le prix moyen ne peut pas augmenter avec les paliers. Les tailles/couleurs d’un même produit continuent à se cumuler. Le palier atteint s’applique proportionnellement aux quantités suivantes, avec un total arrondi au centime.

Compatibilité des anciens paliers unitaires conservée dans le champ JSON existant. Les totaux indivisibles en prix unitaires au centime sont répartis entre unités (3 pour 500 : 2 × 166,67 + 1 × 166,66), sans différence de total commande/CRM/COD. Prix moyen indiqué approximatif côté client si nécessaire ; total exact conservé. Idempotence, réservations, annulations et file CRM existantes inchangées. 88 tests de fonctionnement locaux réussis, build et lint réussis ; CI et publication à observer dans la PR. Aucun tarif réel, stock, message ou colis modifié pendant la recette.

## Promotions par quantité — candidat du 23 octobre 2026

Chaque fiche produit peut définir jusqu’à cinq paliers de quantité minimum et prix unitaire en MAD. Les variantes du même produit se cumulent ; les autres produits ne déclenchent pas sa remise. Le meilleur palier atteint s’applique à toutes les unités du produit, sans cumul avec le prix initial barré. Suppression des paliers = retour au prix courant. Aucune offre ni prix de production n’est activé par la livraison du code.

Calcul partagé panier/checkout et recalcul serveur à partir du catalogue dans la transaction de réservation. Seuil de livraison évalué après remise ; livraison offerte par produit conservée. Prix unitaire réduit figé dans la commande et sa capture CRM ; répétition idempotente conserve ce prix malgré une modification ultérieure du catalogue. Les anciens produits sans champ fonctionnent au prix normal. Champ JSON optionnel, génération Prisma uniquement, sans db push, migration ni réécriture du catalogue.

85 tests de fonctionnement locaux réussis ; compilation backend/web et lint réussis. Aperçu fictif contrôlé à 390/1440 px : deux couleurs à 200 MAD au lieu de 230, économie de 60 MAD, retour à 230 au retrait d’une unité. Quatre scénarios UI supplémentaires (client et administration sur deux largeurs) à vérifier en CI avant intégration. Aucun ordre, message ou colis réel créé.

## Cadres dorés des catégories — candidat du 23 octobre 2026

Les petites photos des catégories gardent leurs fichiers et leurs dimensions : anneau doré sur l’accueil, cadre ivoire/doré dans le menu et les filtres du catalogue, bordure champagne sur la catégorie active. Le sélecteur d’image et la règle limitant la navigation aux catégories publiées ne changent pas. Aucun téléversement ni changement de données.

Lint et compilation web réussis. Aperçu isolé vérifié à 320, 390 et 1440 pixels : pas de débordement ni d’image cassée, photo d’accueil 76/96 px, icône de menu 42 px et miniature du catalogue 30 px. CI et déploiement à vérifier dans la PR avant clôture ; comparaison des cinq fichiers publics prévue après publication.

## Présentation des photos originales — candidat du 23 octobre 2026

Le marchand a demandé de conserver intégralement ses photos : aucune retouche générée, aucun remplacement ni téléversement ne doit être appliqué. `photo-presentation.css` harmonise seulement les cadres ivoire/dorés, l’affichage entier avec `object-fit: contain`, les espacements, les miniatures sélectionnées, l’agrandissement et les petites photos du panier. Aucun filtre CSS sur les couleurs ni zoom au survol susceptible de rogner le produit.

Lint et compilation web réussis. Contrôles manuels de la copie isolée avec les originaux à 390 et 1440 pixels : quatre miniatures, sélection et agrandissement fonctionnels, images complètes, aucune image cassée ni débordement horizontal observés. La CI et la publication restent à vérifier avant clôture. Aucun changement de données produit, de stock, de commande ou d’intégration CRM.

## Suite de l’audit UX et conversion — candidat du 23 octobre 2026

Les collections publiques présentent uniquement les catégories contenant des produits publiés avec image, avec leur nombre d’articles. Les catégories vides restent administrables. Catalogue mobile raccourci, cadrage des photos sans découpe, petit visuel superposé de l’accueil masqué sur mobile et grille centrée pour les petits catalogues. Aucune photo produit, mesure, donnée de stock ou condition commerciale inventée.

Le checkout permet une recherche arabe/français dans les villes existantes tout en gardant le select natif et les identifiants canoniques du transporteur. Le résumé CRM affiche les derniers envois/retours réellement enregistrés, les attentes et échecs ; les clés restent dans Avancé et l’interrupteur IA reste accessible. Enregistrer n’envoie rien.

Statistiques internes : un ajout au panier par visite, ouverture du checkout et état actuel des commandes attribuées. Séparation par installation, exclusion tests/admin/DNT/GPC, identifiants hachés et rétention existante conservés. Les transitions enrichissent uniquement les événements déjà attribués, après transaction métier ; une erreur statistique ne doit jamais invalider une commande confirmée. Aucun nouvel événement Meta ni reprise historique. Une FAQ factuelle est disponible sur Contact.

Recette locale : 80 tests de fonctionnement réussis, compilations backend/web et lint réussis ; aperçu manuel à 390 et 1440 pixels. Catalogue mobile mesuré à 464 px du haut contre 650 px avant, sans débordement. Les essais automatisés UI doivent réussir en CI avant fusion : le navigateur autonome ne démarre pas dans l’environnement local. Les nouvelles photos réelles, conditions commerciales exactes et mesures de performance sur un téléphone/réseau limité restent à compléter. Publication à vérifier après fusion, sans commande réelle ni action transporteur.

## Audit prioritaire — candidat du 23 octobre 2026

Le panier est réhydraté après le premier rendu React. La cause de l’erreur 418 a été reproduite en développement : le compteur du CartDrawer affichait 0 côté serveur et 1 côté navigateur avec une ancienne session. Le correctif conserve le panier après rechargement sans masquer les avertissements React.

Les listes de pointures saisies comme une seule taille sont exclues des réponses publiques, des sélections et des nouvelles réservations serveur. L’administration conserve les variantes, leur stock et leur historique, avec un avertissement. Le générateur accepte les pointures séparées par des espaces et crée chaque nouveau stock à zéro. Aucun stock existant n’est réparti automatiquement. Les fiches affichent couleurs, tailles, aide au choix, description en paragraphes et frais issus des réglages Commerce ; description de secours cohérente dans la page, Open Graph, Twitter et JSON-LD.

Livraison et retours : présentation structurée et procédure de contact, frais actuels lus depuis les réglages. Les délais, frais et modalités de retour non fournis par le marchand restent explicitement non renseignés ; aucune politique commerciale inventée. Les textes validés restent prioritaires. Compléter et vérifier ces informations dans « Accueil et informations du magasin » avant leur publication.

Validation locale : 77 tests réussis sur une base MongoDB éphémère isolée, compilation web et backend, lint web. Recette de rendu et de panier dans Chrome ; nouveaux scénarios UI sur 390 et 1440 px à exécuter en CI avant fusion. Aucun ordre réel, message WhatsApp ni opération transporteur déclenché. Publication à observer après fusion ; ne pas déduire un déploiement réussi de ce document.

## Formulaire compatible Olivraison — candidat du 23 octobre 2026

Le checkout propose les 355 villes du catalogue officiel relu le 23 octobre à 03:01 UTC. Les libellés arabes courants gardent la valeur canonique transporteur (Tanger/طنجة → tangier). Nom complet 3–120 caractères, téléphone marocain normalisé côté serveur, adresse complète 5–124 caractères sans troncature. Le serveur refuse une nouvelle commande incompatible avant stock/outbox ; les empreintes brutes et relectures idempotentes historiques sont conservées. La ville et les coordonnées enregistrées alimentent le récapitulatif et le webhook ; total COD et frais restent calculés par le serveur, sans changement tarifaire.

La politique d’assistance administrative de la PR 58 est préservée : aucune réintroduction de case de consentement au checkout ni modification du réglage marchand. Aucun transporteur indépendant activé. Le catalogue embarqué n’est pas une synchronisation périodique : le CRM vérifiera la ville sur /cities en direct avant toute nouvelle réservation. Une ville retirée doit être corrigée, jamais remplacée par approximation. Pour mettre à jour les choix, relire /cities côté serveur avec les clés existantes puis régénérer et tester packages/shared/src/shipping-address.ts sans exposer les clés.

Vérifiés localement avant intégration : 14 tests unitaires ciblés réussis, compilation shared/backend et lint web réussis. La suite MongoDB/UI complète et le déploiement restent à observer. Aucun ordre réel, WhatsApp, colis ou ramassage envoyé pour cette recette ; validation humaine avant expédition conservée.

## Assistance IA pilotée par le tableau de bord — candidat du 23 octobre 2026

La case WhatsApp et son reçu de consentement sont retirés du checkout. Intégration CRM propose un interrupteur administrateur persistant, initialement désactivé. Le serveur conserve une instruction de service versionnée distincte du consentement client, dans la même transaction que la commande. Le sender vérifie aussi le réglage actuel pour bloquer une demande encore en attente après désactivation. Une réactivation ne transforme pas les commandes créées pendant l’arrêt. Le mode SITE supprime la demande de confirmation IA. Les anciennes captures ne sont pas réécrites ; les anciens clients avec véritable accord restent compatibles tant que le nouveau réglage n’a pas été enregistré.

Le CRM doit reconnaître order_service_requested et la version store-order-service-v1-2026-10-19, avec sa propre règle de suivi activée. Ne pas publier la boutique seule avant cette mise à jour coordonnée. Aucun accord client fabriqué. Tests et publication consignés dans le rapport local.


## Nom de commande pour le CRM — candidat du 22 octobre 2026

Le récapitulatif transmis inclut désormais explicitement « Client de la commande » avec le nom saisi au checkout. Le premier contact pourra ainsi privilégier ce nom au profil WhatsApp déjà enregistré. Aucun identifiant, consentement, commande historique ou action transporteur modifié. Neuf tests formulaire/consentement et compilation backend réussis ; nom français/arabe et corps JSON signé couverts par les assertions. CI et installation à vérifier dans la PR et la mémoire CRM ; aucun WhatsApp ni colis de test.

## Adresse et numéro client CRM publiés — 22 octobre 2026

PR nº 54 fusionnée : 4e19e8092bdffa60d7cfa8687a13e1110503b86e. CI complète réussie, dont le JSON signé reçu par un simulateur local avec rue, ville, région et numéro public ; neuf tests locaux et compilation backend réussis. Hostinger observé Completed / Current sur ce commit ; /health répond ok. La règle native CRM a été enregistrée puis relue : premier message unique commande + adresse et numéro public ; deux aperçus réels du générateur, fictifs, FR/AR réussis sans envoi WhatsApp ni création de colis. Validation humaine avant expédition conservée ; aucun ancien événement rejoué. Les sections de candidat plus anciennes décrivent leur état au moment de leur rédaction. Voir CRM_DELIVERY_ADDRESS_2026-10-22.md.

## Adresse et numéro public transmis au CRM — candidat du 22 octobre 2026

Le sérialiseur webhook omettait la rue pourtant enregistrée par le checkout et la file de sortie. Il transmet désormais dans message l’adresse, la ville et la région, avec le numéro public affiché au client (suffixe de huit caractères en majuscules). pedido_id, clés d’événement, accords WhatsApp et mode SITE inchangés. Aucun ancien événement rejoué ni colis créé. Neuf tests formulaire/consentement et compilation backend réussis ; assertions du JSON signé ajoutées à la recette MongoDB isolée de CI. Publication/déploiement à vérifier séparément. Voir CRM_DELIVERY_ADDRESS_2026-10-22.md.


## Confirmation directe sur le site — candidat du 22 octobre 2026

Paramètres → Gestion des commandes : option persistante désactivée par défaut. Lorsqu’elle est activée, le checkout arabe ajoute une relecture complète modifiable, puis une validation finale. Le serveur vérifie le mode et les montants, crée une commande CONFIRMED avec confirmationMethod=SITE et confirmedAt, et neutralise la demande d’assistance de confirmation WhatsApp. Les notifications et la file CRM restent en place ; seuls les nouveaux événements SITE incluent confirmation_method, confirmed_at et confirmation_required=false. Le sender force aussi ai_service_consent=false pour SITE, en JSON signé comme dans le formulaire historique. Aucune ancienne commande ni file existante réécrite.

La confirmation n’est ni une vérification du téléphone ni une garantie de livraison. Le statut métier reste compatible avec les actions administrateur et le retour CRM. Le défaut absent/false conserve le checkout, la capture d’accord WhatsApp, le statut PENDING et le protocole des anciens événements. La clé d’idempotence et la garde synchrone côté client protègent double clic et reprise réseau. Pas de db push, fusion ou déploiement de ce candidat sans nouvelle autorisation. Les règles externes CRM personnalisées ne sont pas éditées par cette PR.

Validation locale : génération Prisma, compilation backend/frontend, lint, cinq tests Playwright avec données fictives (390/1440 px, relecture/modification, double clic, erreur réseau, réglage ON/OFF), sept tests de consentement/formulaire CRM et audit sans vulnérabilité. Le scénario MongoDB isolé couvre persistance, autorisations, activation/désactivation, montant incorrect, concurrence, métadonnées, compatibilité historique, webhooks signés et transitions manuelles. Résultat de la CI consigné dans la Pull Request ; aucun test ni message envoyé aux services de production.


## Corbeille des commandes — candidat du 21 octobre 2026

Suppression réversible des seules commandes annulées sans réservation de stock active : action individuelle et groupée sur la sélection affichée, corbeille paginée et restauration. Le serveur exclut les documents marqués de la liste administrative et de ses compteurs ; les anciens documents sans champ deletedAt restent visibles. Opération atomique, droits administrateur et journal des déplacements/restaurations. Les commandes, articles, paiements, stocks, fichiers CRM et reçus restent conservés. Aucune nouvelle transmission ni rejeu CRM. Le suivi invité conserve le statut annulé.

Génération Prisma uniquement ; aucun db push ni index modifié. Pour un test encore actif, utiliser d’abord l’annulation existante avec ses contrôles de réservation, puis la corbeille. La sélection groupée ne devine jamais les commandes de test à partir d’un nom ou numéro. Le retrait ne supprime pas les prospects déjà transmis au CRM ni les données des services externes.

Compilation backend, lint et compilation/typecheck frontend réussis. Un scénario d’intégration couvre les accès, lots mixtes refusés, anciennes commandes sans champ, répétition, exclusion/restauration, audit et préservation stock/outbox. MongoDB local est indisponible dans cet environnement (démarrage refusé) : validation de ce scénario confiée à la CI isolée avant publication. Aucun nettoyage en production effectué à ce stade.


## Textes inclusifs — 20 octobre 2026

À la demande du propriétaire, les textes publics arabes utilisent une adresse collective pour les femmes et les hommes : accueil, menu, catalogue, fiches, panier, commande, aide, consentement Pixel et métadonnées. Les catégories Homme/Femme et les descriptions du catalogue restent inchangées. Les valeurs par défaut du contenu sont adaptées ; les contenus personnalisés enregistrés en base restent prioritaires. PR #38 publiée au commit c7f08a98, Hostinger Completed/Current vérifié le même jour ; frais 30 DH, seuil 500 DH, Pixel désactivé sans identifiant. Aucun produit ni réglage commercial réécrit.

## Logo IMAD Mode choisi — candidat du 20 octobre 2026

Le logo central de la planche fournie (sous le trait vert) a été isolé/adapté sur fond transparent. Un visuel WebP embarqué de 61 960 octets, partagé par le header, le footer, l’administration et sa connexion, est teinté par masque alpha selon les couleurs existantes : vert profond sur ivoire, ivoire sur vert. Rendu vérifié sur ordinateur et mobile sans débordement, compilation et lint réussis. Voir SELECTED_BRAND_LOGO_2026-10-20.md. La modification complète la PR #38 locale, sans publication en production.


## Promotions, livraison et Meta Pixel — candidat du 20 octobre 2026

Produit : prix initial barré activable et livraison offerte. Administration : frais par défaut 30 DH, seuil configurable (500 DH dans la recette), livraison offerte à tout panier contenant au moins un produit éligible, conformément au choix explicite du propriétaire. Calcul partagé, recalcul serveur et actualisation du panier avant commande. Meta Pixel configurable, désactivé par défaut, chargé après choix publicitaire, sans saisie de code arbitraire. Recette isolée sur le port 3000 et 50 tests réussis ; aucune publication en production ni activation réelle du pixel. Détails : `COMMERCE_OPTIONS_2026-10-20.md`.


## Collection catégories et images administration — 20 octobre 2026

Quatre nouveaux visuels générés sans texte rejoignent les sabots : abayas, chaussures femme, châles et sacs, sur fond ivoire. Fichiers WebP embarqués et communs à l’accueil, au menu et à la boutique. La liste admin essaie les autres photos du même produit lorsqu’une couverture manque ; l’éditeur signale chaque fichier indisponible au lieu d’afficher une icône cassée. Aucun ordre, photo source ou catalogue réécrit. Voir `CATEGORY_COLLECTION_ADMIN_PHOTOS_2026-10-20.md` pour la provenance et les limites.


## Nouvelle vignette Sabots Homme — 20 octobre 2026

Visuel généré choisi et approuvé par le propriétaire : `images/categories/sabots-homme-v2.webp`, embarqué dans le dépôt (640 × 640, 22 442 octets), sans texte. Le choix de présentation de cette catégorie est prioritaire sur son ancienne couverture, partagé par l’accueil, le menu et le filtre boutique. Les images de produits restent distinctes. Provenance et validation : `SABOTS_CATEGORY_PHOTO_2026-10-20.md`.


## Missing homepage cover — 20 October 2026 candidate

See `HOME_IMAGE_FALLBACK_2026-10-20.md`. A newly chosen missing cover broke the hero and custom category photo. Extend the existing product-image fallback to these locations, banners and cart lines; prefer images of the same product/category. Recognize nested Hostinger runtime roots and verify explicit shared upload storage with an unbundled upload across deployment. Original missing references stay intact. Statistics PR #34 is already published and verified separately.


## Visitor statistics — 20 October 2026 candidate

See `STORE_ANALYTICS_2026-10-20.md`. Admin Statistics adds 7/30/90-day visits, per-product consultations and visit-to-created-order conversion. First-party ephemeral measurement, server-derived company/store scope, private admin summaries, test/admin/privacy exclusions, duplicate protection and 91-day TTL retention. Committed orders remain successful when analytics fails. No historical backfill, schema push or production test order. Forty-four integration/client tests and combined-hosting tests pass; isolated browser journey produces one converted visit. Publication is verified separately.


## Durable product photos — 19 October 2026 candidate

See `PRODUCT_PHOTO_STORAGE_2026-10-19.md`. Recover the exact cached Saboliya main photo, preserve the three missing original references, skip unavailable images in cards/gallery, and resolve Hostinger media outside replaceable releases. Explicit UPLOAD_DIR remains authoritative. Storage regression tests cover successive releases and domain separation; hosted tests verify the recovered photo over HTTP. Publication and browser verification are tracked separately. No catalogue, order or CRM writes.


## Boutique et filtres mobiles — candidat du 19 octobre 2026

Page boutique remaniée : navigation de catégories avec petites photos, panneau GET unique recherche/catégorie/tri/prix/stock, filtres actifs supprimables individuellement et remise à zéro. Changer de catégorie conserve les autres critères ; toute modification retire la pagination. Les cartes montrent les couleurs et tailles ayant du stock, le prix et un accès clair aux détails ; une carte seule utilise la largeur mobile disponible. Aucun ajout direct au panier sans choix de variante. Le propriétaire demande explicitement le retrait du texte « صورة توضيحية » sur les vignettes : surimpression supprimée, provenance des visuels conservée dans le dépôt.

Lint, TypeScript et compilation frontend réussis ; recette Chrome locale avec lectures publiques uniquement : six filtres combinés, retrait individuel avec conservation des autres, zéro résultat puis remise à zéro, prix inversés signalés. Aucun ordre ni message créé. Compilation locale liée : même avertissement de traçage standalone hors racine, sans modification de dépendances ou du serveur. Le contrôle GitHub complet et la publication sont à vérifier séparément. La PR #31 précédente est déployée en production au commit 457ec914, vérifié Hostinger Completed/Current et Chrome 360/390/1470 px.

## Présentation des catégories et réseaux sociaux — candidat du 19 octobre 2026

Branche isolée `design/category-social-polish` : petites vignettes photographiques rondes (96 px bureau / 76 px mobile, 42 px menu), titres arabe/français, grille mobile visible sans défilement horizontal, vignettes dans le menu et icônes locales des quatre réseaux sociaux. Liens sociaux conservés ; cartes produits et zones tactiles affinées. Une image de catégorie personnalisée remplace le visuel générique Cloudinary ; à défaut, priorité au produit publié puis aux illustrations existantes, explicitement signalées en arabe. Le propriétaire demande de vraies photos ; les photos des autres marchandises restent à fournir, sans présenter les illustrations générées comme des photos réelles.

Validation : lint frontend, typage et compilation frontend réussis ; Chrome local avec données publiques uniquement, cinq images chargées, grille à 390 px, catalogue à 360 px et accueil à 1470 px sans débordement, menu fermé après navigation vers la catégorie Sabots Homme, liens sociaux conservés et boutons de 56 px. Aucun changement de données ni commande créée. Le build local avec dépendances liées signale des fichiers de traçage standalone hors racine ; cette recette valide le frontend et son rendu, pas un paquet standalone autonome. Publication sur Quickydev non effectuée à cette étape. Les modifications CRM/WhatsApp en cours restent dans l’autre branche.

## Premier contact WhatsApp — déployé et vérifié le 19 octobre 2026

PR boutique #29 fusionnée (`77b1163`) et correctif CRM privé #5 fusionné (`6ab8bc664`, image testée `saas-ad41d981d`). Les trois services CRM sont sains ; configuration, identités et retour des confirmations conservés. Signature HMAC dédiée raccordée à la source existante, transmission boutique réactivée et règle existante de premier contact activée. Routeur partagé inactif ; agent conseil archivé avec versions conservées ; agent de confirmation seul sur le numéro réservé.

Recette réelle autorisée : deux commandes distinctes fictives marquées NE PAS EXPÉDIER. Une première tentative a respecté la prise en charge humaine existante. Après restitution autorisée du contact, la tentative de la seconde commande a été reprise via le moteur métier, avec l’événement original et tous les contrôles conservés. Résultat : un prospect par référence, un seul message initial pour la seconde commande, statut WhatsApp `delivered`. Les réponses du propriétaire sont traitées par l’agent de confirmation ; les traces attribuées à un agent ne montrent que cet agent. Aucune troisième commande, paiement ou création de colis. Les anciennes commandes réelles ne sont pas rejouées.

Après le test aller-retour et accord explicite du propriétaire, le canal a été ouvert aux clients ; l’interface affiche « L’IA ouverte au public ». La liste de test ne limite plus les réponses entrantes. Le premier contact sur commande exige toujours la demande d’assistance reçue dans la capture signée. Les demandes d’assistance explicites, les oppositions, le traitement humain, les budgets et la validation humaine avant livraison restent appliqués. Les échecs précédents restent visibles dans l’activité ; ils ne constituent pas des prospects supplémentaires.

## Premier contact WhatsApp — candidat du 19 octobre 2026

Le propriétaire souhaite le premier contact automatique sur les prochaines commandes admissibles et choisit l’agent Imad de confirmation sur son numéro dédié. Le candidat ajoute une demande WhatsApp explicite (sans réglage CRM côté client), une preuve atomique et versionnée, une signature entrante chiffrée configurable et un JSON typé avec référence stable. Les événements historiques conservent leur protocole ; aucune autorisation ou référence ajoutée rétroactivement. Documentation : `docs/WHATSAPP_ORDER_CAPTURE_2026-10-19.md`.

40 tests d’intégration jetables et 6 tests du kit ; compilation, lint et contrôle négatif restauré. Recette Chrome locale : numéro local refusé pour assistance, commande fictive avec choix/version/date, signature sauvegardée sans réaffichage. Aucun WhatsApp, activation ou rejeu en production à ce stade. Le CRM candidat corrige le comptage des publications anciennes, tout en exigeant un seul agent actuel et aucun routeur actif.


## Kit d’installation par entreprise — 19 octobre 2026

Le générateur produit un profil privé, une fiche CRM privée avec signature dédiée et une procédure propre à l’installation. Envoi CRM en pause par défaut. Le lanceur `store:run` charge le profil explicitement, refuse les `.env` hérités et ne transmet pas les variables applicatives du terminal. `store:bundle` prépare une archive du code commité sans profil, dépendances, historique ou données locales. Guide : `docs/STORE_INSTALLATION_KIT.md`.

Validation : 6 tests du kit et 39 tests d’intégration MongoDB jetables réussis ; création du premier administrateur par le lanceur réussie et seconde création refusée. Aucun nouvel accès, entreprise ou envoi en production. Le modèle exige encore domaine/base/stockage dédiés et personnalisation visuelle/commerciale ; il n’est pas une installation SaaS partagée ni un déploiement automatique. La connexion de commandes n’active pas le premier contact IA/WhatsApp.


Validation complémentaire du kit : archive `c2a92f1` extraite dans un dossier neuf, `npm ci --include=dev` et compilation complète via `store:run ... build` réussis. Démarrage combiné sur port isolé 3117, `/health` sain et accueil observé dans Chrome ; base avec un administrateur, zéro produit et zéro commande. Trois tests du serveur hébergé réussis. Contrôle négatif des identités détecté, code restauré. CI GitHub de la PR #28 réussie. Aucune donnée de Quickydev reprise.

## Liaison historique vérifiée en production — 19 octobre 2026

Publication Hostinger de la PR #26 vérifiée sur quickydev.com (fusion `8a970e622c2c438c0ca3346596bbba255899c9cd`). Le CRM publié `saas-4b66faca1` rattache la source et la règle existantes, sans autre connexion, nouvelle clé ou identité d’installation inventée. L’administration boutique explique cette installation historique ; les nouveaux profils affichent leur identifiant en lecture seule avec copie.

Commande fictive **3777E1A2** : envoi en une tentative, une réception et un prospect dans le CRM, numéro local correctement transmis en +212 ; confirmation depuis le CRM revenue automatiquement sur la seule commande filtrée. Paiement resté en attente. Aucun envoi WhatsApp, appel IA ou colis. Les 39 tests MongoDB jetables, la compilation isolée et les trois protocoles du serveur hébergé restent applicables au code inchangé. Les sections de candidat ci-dessous sont historiques.

## Identité administrative et numéros CRM — candidat du 19 octobre 2026

L’administration précise qu’une installation historique ne possède pas d’identifiant de boutique. Les nouveaux profils affichent leur identifiant en lecture seule avec copie ; aucun identifiant de source ou de commande n’est présenté comme une identité d’installation. Le CRM peut rattacher le circuit historique existant sans créer une source supplémentaire ni adopter une base remplie. Aucun réglage de production modifié par ce code seul.

Le formulaire CRM sortant normalise les numéros marocains locaux en +212 ; les valeurs déjà internationales sont conservées. Aucun ancien contact ni événement de file n’est réécrit. 39 tests d’intégration sur base locale jetable réussis, compilation backend et lint frontend réussis. Compilation isolée combinée et trois tests du serveur hébergé réussis ; publication à vérifier. La validation réelle précédente de la connexion historique utilise uniquement la commande fictive 9BD3D8F8 : un prospect, transmission en une tentative et retour automatique Confirmée ; aucune clé en clair n’a été récupérée ou publiée.

## Reusable company store foundation — 2026-10-19

See `COMPANY_STORE_TEMPLATE_2026-10-19.md`. New profiles use one deployment/database/storage/secrets per company, with an immutable database identity, encrypted admin-configurable confirmation mapping, a fresh-profile generator and first-admin provisioning. Existing installations retain their legacy connection. 36 isolated tests plus three hosted-runtime tests pass; local UI saving is verified. CRM enterprise/source/rule provisioning remains manual.

## Signed CRM confirmation receiver — 2026-10-19

See `CRM_CONFIRMATION_CALLBACK_2026-10-19.md`. Candidate receiver and transactional deduplication pass 31 isolated tests, build and lint. Feature is disabled until dedicated credentials and verified CRM mapping are activated; no production status synchronization is yet claimed.

## Administrator-managed CRM orders — 2026-10-19

See `ADMIN_MANAGED_CRM_2026-10-19.md`. The owner has replaced client choice with the saved administrator integration setting. Checkout no longer shows or sends a CRM option. New orders are queued atomically only when the integration is enabled/configured; disabled cycles leave pending jobs/attempts unchanged. Historical entries are not reconstructed and the cutoff remains unchanged. This supersedes earlier descriptions of optional customer CRM consent; privacy information remains on the privacy page.

## Hosted CRM diagnostic and opt-in scheduler — 2026-10-19

See `HOSTED_CRM_DELIVERY_2026-10-19.md`. Admin diagnostics distinguish missing events from pending/sent/failed jobs and show actual hosted scheduler registration. The combined launcher supports a separately gated scheduler, inactive by default without the new hosted opt-in. Isolated tests/build pass. Deployment does not authorize replay or activate delivery; operational verification is recorded separately.

## Mobile product detail — 2026-10-19

See `PRODUCT_DETAILS_2026-10-19.md`. Gallery/zoom controls, separate stock-aware colour/size choices and compact mobile identity improve presentation without changing catalogue data. Build/lint, read-only local variant fixtures, five-size and temporary local cart checks pass. Production validation is recorded separately; no order or CRM action.

## Header and mobile menu — 2026-10-19

See `HEADER_MENU_2026-10-19.md`. Search remains available on phones; the native menu adds search, catalogue categories and practical links, with focus/scroll management and responsive presentation. Build/lint and portrait/landscape navigation checks pass; publication evidence is recorded separately. No commerce or CRM writes.

## Professional footer — 2026-10-19

See `FOOTER_2026-10-19.md`. Responsive shopping/help navigation, a support card and dedicated social links preserve all original destinations. Frontend build/lint and four viewport checks pass. No commerce data or CRM change.

## Mobile cart and checkout — 2026-10-19

See `CART_CHECKOUT_2026-10-19.md`. Shared product lines/totals, a clearer drawer, compact phone order review, grouped address fields and a mobile confirmation bar continue the storefront design. Cart continuation requires verified products and available shipping fees, with recovery controls. The submit handler, COD payload, consent default and retry key are preserved. Candidate build/lint and locally intercepted failure/retry/success checks pass; no order POST is forwarded to production. Responsive and deployed checks are recorded separately.

## Professional responsive storefront — 2026-10-19

See `RESPONSIVE_STOREFRONT_2026-10-19.md`. A real catalogue image replaces the missing legacy hero default; the storefront adds a refined editorial layout, two-column phone catalogue, compact search/filter disclosure, category rail, mobile navigation, uncropped gallery/zoom, quantity controls and mobile purchase bar. Existing social destinations remain. Candidate production build/lint and browser checks at 320/390/768/1280 px pass, including zoom focus restoration, filtered search and temporary local cart interactions. No checkout, inventory or CRM write is part of this change; publication checks are recorded separately.

## Hosted demonstration photographs — 2026-10-19

The owner's follow-up identified missing social links after the earlier footer redesign. The original WhatsApp, Instagram, Facebook and TikTok destinations have been restored from Git history with keyboard-focus treatment and touch-sized links. No social message is sent by this change.

The owner authorized five generated product visuals on quickydev.com. The authenticated product editor replaced only the previous placeholder image lists; public before/after comparisons show prices, stock, variants, status, categories and product identities unchanged. See `catalogue/demo-images/README.md` for provenance, mapping and rollback. Five optimized WebP assets total 370,882 bytes. Build asset copying restores them into the API upload directory even when no standalone output exists, so their current content-addressed URLs survive fresh combined-hosting releases. This does not provide persistence for future arbitrary uploads and does not seed or modify the database. No checkout or CRM delivery is part of this image update.

## Hostinger runtime repair — 2026-10-19

See `HOSTINGER_RUNTIME_2026-10-19.md`. The root build now includes Prisma generation and backend compilation. An explicit combined hosting mode serves Express and Next through one public listener, with shared public read services for server rendering and a single host-managed listener. Local standalone mode is retained. The hosted entrypoint does not start background CRM/Sheets workers, seed products or change accounts; existing database and credentials remain authoritative. Production validation is recorded separately after deployment.

## Priority fixes implemented and locally verified

See [PRIORITY_FIXES_2026-10-18.md](PRIORITY_FIXES_2026-10-18.md) for the ten P1 corrections, operating instructions and remaining limits.

- Next 16.4.2, React 19.3.1 and Tailwind 4.3.3: backend compilation, frontend lint, type checks and production build pass. Fresh candidate dependency installation was used; npm audit reports zero vulnerabilities at verification time.
- Twelve isolated integration scenarios pass, including concurrent checkout, one local CRM event per order, stable retry keys, competing stock reservations and repeated cancellation. A local CRM simulator receives delivery tests.
- Browser verification in the isolated production build: administrator login, product name/stock update, storefront and successful checkout. Confirmation now scrolls into view. Narrow viewport measured 386 CSS pixels without horizontal overflow.
- Tested source and independently copied dependencies applied to the active local application after backup. Frontend and backend restarted; port 3000 storefront and API proxy verified. The existing pre-migration frontend supervisor needs the local development flag supplied through `.env.development.local`; a fresh `npm run dev` sets this automatically. No private environment file is tracked.
- Eleven known test/demo product records preserved as DRAFT after backing up their previous values. No ready commercial products remain in the storefront; actual product information and photographs must be supplied before sales.
- Active local order count, all eight CRM outbox states/attempt counts and manually maintained order indexes unchanged after application. Historical outbox cutoff preserved.
- CI verifies compilation, lint, build, isolated integration tests and dependency advisories on pull requests and updates of Master.

## Previous integration proof

PR #2 synchronized the local storefront and CRM integration; PR #3 recorded the audit. An earlier separately authorized synthetic checkout was observed as one local order, one SENT outbox row, one CRM receipt and one pipeline lead. No new order was sent to the real CRM for this correction batch.

## Remaining limits

- Telegram requires matching webhook-secret configuration and verified contact sharing before receiving customer notifications. Unverified old associations are ignored.
- Card-payment endpoints are closed; COD remains available. Stripe must be redesigned and tested before reactivation.
- Historical orders without a verified reservation require stock reconciliation before cancellation. No historical stock adjustment was guessed.
- The eleven P2 audit findings are implemented; see USABILITY_PERFORMANCE_2026-10-18.md for scope, verification, local measurements and owner content still required. No production field-performance certification is claimed.
- Preserve the historical CRM cutoff and manually managed database indexes. Never replay historical jobs as part of tests.

## Usability and performance follow-up

Twenty isolated scenarios pass. Public pages render their useful data on the server; product metadata, real 404s, robots and sitemap are implemented. Cart reconciliation, recovery after network failure, accessible dialogs, server-backed content publication and session renewal were verified in browsers. The public catalog remains empty until real products are supplied. Commercial terms require owner validation; generic pages do not invent delivery times or return rules.

Applied follow-up: the active port 3000 frontend and port 4000 backend have been restarted and verified. Live order count, all eight outbox rows (including attempts), product statuses and manually maintained order indexes match the pre-application snapshot. No site content was published on the active database.

## Explicitly authorized local test catalogue

The owner clarified that new catalogue entries are for testing, not real merchandise. Three labelled synthetic products with built-in imagegen WebP images and five variants were installed on local port 3000. See `catalogue/local-test/README.md` for fictional prices, provenance, strict opt-in installation and archive rollback. One browser checkout was verified, cancelled and its reserved stock restored; no new CRM event and no change to the eight previous outbox records. Real commercial product information remains outstanding.

## Storefront UI/UX redesign

See `STOREFRONT_DESIGN_2026-10-18.md`. The storefront uses a consistent ivory/forest palette, editorial home layout, category tiles, redesigned product cards, navigation and footer. Self-hosted Tajawal improves Arabic body text while Amiri headings and a Cormorant wordmark provide contrast. Product/checkout presentation and filter disclosure were refined. Backend and CRM logic are unchanged.

## Administration design and usability

See `ADMIN_WORKSPACE_2026-10-18.md`. A scoped ivory/forest admin workspace replaces the dark mixed-language tabs. Navigation, product/order search, editor feedback, session/sync states and mobile controls are clearer. Financial cards no longer invent a profit margin; their loaded-data scope is explicit. Frontend order actions follow existing backend transitions. Twenty-two isolated tests pass. After the owner stopped the old frontend, the tested production build was started on port 3000. Live authenticated browser checks verified dashboard rendering, product/order search and opening/cancelling the product editor. Order count, all CRM outbox states/attempts, product prices/statuses and variant stock match the pre-application snapshot. No backend, database schema or CRM configuration changes are part of this lot.

## Order tracking and detail follow-up

See `ORDER_WORKSPACE_2026-10-18.md`. Orders now have status counters, date/payment filters, sorting and an accessible detail dialog with delivery, recorded line prices, totals, notes and current progress. Every status change requires confirmation; uncertain writes/failed post-write refreshes require a successful manual refresh before further actions. Twenty-four isolated tests pass. Isolated browser checks cover lifecycle, cancellation/stock restoration, mobile layout and post-write read failure recovery. Port 3000 was restarted and its authenticated search/detail flow verified read-only. Live order statuses/payments/totals, outbox states/attempts, prices and stocks match the baseline. Loaded selection remains limited to the latest 100 orders; no historical transition dates or real-time carrier tracking are claimed.

## Product, photo and inventory follow-up

See `PRODUCT_STOCK_WORKSPACE_2026-10-18.md`. The product editor groups identity, photos and variants, with multi-file uploads/progress, cover/order controls, size generation, safe duplication, loaded-stock deltas and dirty-form protection. Stock filters distinguish partial low stock, complete stockouts and missing variants. Successful writes are distinguished from failed catalogue refreshes; uncertain saves require verification. Existing backend stock concurrency and publication rules remain authoritative. Twenty-eight isolated tests pass; browser checks verify two uploads, persisted cover order, three generated variants, duplicate SKU rejection, retained inputs and concurrent stock conflict/reload recovery. Desktop/mobile layouts and read-only active port 3000 search/editor checks pass. No live catalogue, inventory, order or CRM mutation is part of this phase.

## Accord WhatsApp à la soumission — candidat 20 octobre 2026

Voir WHATSAPP_CONSENT_SNAPSHOT_2026-10-20.md : capture exacte de la case avant attente, contrôles serveur et reçu client, sans consentement précoché ni reprise historique. Tests ciblés, lint frontend et compilation backend locaux réussis ; recette complète et publication encore à vérifier.

## 2026-10-22 — Olivraison automation (pending review)

A dependent branch adds opt-in automatic parcel creation, confirmation, pickup/PDFs and status polling after order confirmation. It depends on PR #48; no production deployment or real carrier call. See OLIVRAISON_AUTOMATION.md for activation, exception handling and tests. Default OFF; encrypted partner keys, no historical replay, shared rate gate and per-order lease/checkpoints.

## Société de livraison unique — 22 octobre 2026

Le formulaire Olivraison est masqué après sauvegarde et au rechargement lorsqu’une configuration existe, même désactivée ou sans clés. Le récapitulatif propose Modifier et Supprimer avec confirmation. Modifier recharge les valeurs enregistrées sans exposer les secrets ; Annuler abandonne les changements. DELETE administrateur efface le document et les clés, conserve les commandes/colis et refuse les colis non terminés. Une écriture transactionnelle partagée avec la mise en file évite la suppression concurrente à une nouvelle expédition. Aucun appel transporteur ni suppression de données de production pendant les tests.

Compilation backend/frontend et lint réussis. Tests UI 390/1280 px et intégration ajoutés ; résultats finaux dans le rapport de cette intervention.

## Aperçus produits — 22 octobre 2026

Diagnostic public : og:image et twitter:image pointaient vers http://localhost:3000/uploads alors que les photos étaient servies sur le domaine public. Les métadonnées utilisent maintenant SITE_URL ou le Host public de la requête (HTTPS hors boucle locale), avec nom, description, URL canonique et image absolue explicites pour Open Graph/Twitter. Même source produit serveur pour les fiches actuelles et futures. Aucun logo générique ajouté à une fiche sans photo. Tests ciblés origine multi-installation et cartes par produit ; caches externes à rafraîchir après publication.

## Retrait Olivraison avec colis en cours — 22 octobre 2026

Le propriétaire autorise le retrait des clés et l’arrêt du suivi automatique des deux colis existants, sans annulation chez le transporteur. DELETE conserve les références et documents, place les colis non terminés en DISCONNECTED et empêche leur reprise après reconnexion. Un échange déjà en cours (bail actif) impose seulement d’attendre sa fin. Historique affiché Suivi retiré sans bouton de reprise ; les colis retirés ne bloquent plus un changement ultérieur de compte. Tests : rejet pendant un échange, retrait idempotent, conservation commandes/références, reconnexion sans appel ni reprise historique.

## Saisie guidée des villes transporteur — 22 octobre 2026

Le champ texte ville=ville est remplacé par des lignes Ville sur la boutique / Ville chez Olivraison, avec ajout/retrait et suggestions natives après chargement de la liste Olivraison. Correspondances facultatives, valeurs existantes préservées, contrôle des lignes incomplètes et sources en double ; le format cityMapping et la résolution serveur restent inchangés. Aucun compte transporteur ni appel réel pendant la recette.


## Fiche produit compacte — 23 octobre 2026

Présentation uniquement : en-tête réduit sur les fiches, galerie bornée par la hauteur de fenêtre avec photos originales contenues, couleurs et tailles regroupées, quantités plus compactes et total conservé. Le bouton est placé juste après les options sur ordinateur et reste fixe en bas sur mobile. Les explications du calcul et le guide des tailles restent dépliables au clavier. Aucun changement des images, prix, offres, stocks ou règles de livraison.

Lint et compilation frontend locaux réussis. Contrôle manuel isolé 1366 × 768 et 390 × 844 : choix et bouton accessibles, total trois pièces 630 MAD pour une paire à 400 et une pièce à 230. Tests UI ajoutés à 320/390/1366 px pour visibilité du bouton, absence de chevauchement sur ordinateur, variantes, détails du calcul et panier. Résultat CI et publication vérifiés séparément dans le rapport de cette intervention.

Le contrôle CI initial réussit 33 tests UI, 91 tests fonctionnels et le serveur hébergé, puis bloque sur une alerte Zod publiée le 23 octobre (GHSA-mrhx-c7xc-m3w5). Correctif : Zod 4.6.7 commun au backend et à la racine, deux signatures record adaptées ; ip-address 10.7.4 corrige également son alerte. Régression ajoutée : les collections produit hors limites sont rejetées avant validation de chaque élément. Aucun assouplissement du contrôle de sécurité. Nouvelle CI complète requise avant publication.

Validation du correctif de dépendance : compilation backend et 92 tests fonctionnels locaux réussis, audit du verrou sans vulnérabilité. Les valeurs par défaut de statut sont désormais appliquées uniquement à la création du produit : une modification partielle conserve son état de publication, comme auparavant.


## Prix de sélection et panier — 23 octobre 2026

Une pièce sélectionnée affichait 400 MAD après l’ajout d’une première pièce à 230 MAD : la fiche utilisait le total prévu du produit dans le panier. Le prix principal, le montant près du bouton et le détail des offres se rapportent désormais uniquement à la quantité sélectionnée. Quand le panier contient déjà ce produit, un encadré distinct présente le nombre actuel et le total estimé après un nouvel ajout. Le panier, ses promotions entre variantes et le calcul serveur restent inchangés.

Lint et compilation frontend locaux réussis. Régression UI 390/1366 px : un premier ajout conserve une sélection à 230 et un panier à 230 ; prévision de deux à 400 ; deuxième ajout réel au panier à 400, prévision de trois à 630 et de cinq à 1030 après changement de variante. Aucun ordre créé. CI complète et publication à vérifier séparément.
## Nettoyage et cadrage des silhouettes — candidat du 1 décembre 2026

L’abaya verte conservait une trace alpha faible du logo et environ 200 pixels de bande inutile au-dessus de sa tête. Le nettoyage alpha-2 garde le sujet à contours fiables, ses bords doux et les pièces proches ; retire les composantes isolées et borne le recadrage par les pixels fiables, sans repeindre les originaux. Rejet des masques ambigus/bruités. Nouveau cache versionné, copies dédiées existantes à refaire explicitement ; aucune écriture implicite du contenu. Profondeur latérale atténuée et overflow clip empêchant le focus clavier de déplacer le contenu interne du hero. Tests synthétiques logo faible/opaque/pont faible/chaussures/cache ancien ; recette locale et en ligne à attester avant annonce. Aucun schéma, dépendance ou donnée commerciale changé. Preuves privées outputs/hero-cutout-framing-20261201.


## 11 décembre 2026 — retouches mobiles marchand, candidat non publié

Branche de test `design/merchant-mobile-finish-20261211`, issue de `e2ac3c4`. Le menu et le catalogue reprennent le nom configuré du marchand ; les noms textuels restent lisibles dans l’administration. En paysage court, l’en-tête est compact sans retirer la navigation ni l’avertissement de démonstration. Les commandes d’administration concernées (icônes, langue, bilan et filtres de statut) ont une surface minimale de 44 × 44 pixels. Un indice français/arabe accompagne les statuts lorsqu’ils débordent réellement et disparaît lorsque tout tient à l’écran ; le groupe est accessible au clavier.

Validation locale sur compilation de production : 31 tests UI réussis, dont 9 nouveaux scénarios avec deux identités fictives, les formats 390 × 844, 844 × 390, 412 × 915 et 915 × 412, plus une vérification 1440 × 900. Régressions de personnalisation (noms longs, logos, couleurs, conflits et réponse perdue), dashboard et mode démo réussies. Compilation TypeScript et lint des fichiers applicatifs corrigés réussis. Les marques côté serveur et navigateur sont testées avec des identités jetables du serveur de fixture, sans base réelle.

Ce lot valide une interface en émulation Chrome et sa cohérence de marque, pas une nouvelle recette d’isolation des bases ni un appareil physique. Aucun e-mail, paiement, colis, stock ou service de production modifié. Aucun déploiement : la démo et le portail opérateur publiés sont inchangés. Publication de la démo et validation sur appareils physiques restent distinctes. L’automatisation des sauvegardes reste en pause.

## 11 décembre 2026 — brouillon d’une boutique neuve sans photo de campagne

Blocage reproduit sur la démo : le premier propriétaire est provisionné avec heroImage vide, mais le schéma de contenu le refusait et affichait une erreur générique lors de l’enregistrement. Le champ vide est désormais accepté uniquement pour la photo de campagne ; images de bannière et de produit, URL sûres, contrôle de révision et validation commerciale restent inchangés. Deux scénarios ajoutés à la recette avec rôle applicatif isolé : brouillon commercial non validé conservé privé, URL/images invalides refusées, publication d’un accueil sans campagne puis restauration sans mouvement commercial. Le guide rappelle la distinction entre exemples fictifs de démonstration et coordonnées/conditions approuvées par un marchand. Résultats et déploiement à attester séparément dans les preuves privées DATA. Production exclue ; sauvegardes automatiques toujours en pause.

Recette locale de ce candidat : compilation backend réussie et dix scénarios d’installation isolée réussis, dont les deux régressions du contenu, commande fictive idempotente et seconde boutique indépendante. Cluster local temporaire arrêté et supprimé ; aucune connexion à un profil marchand ni envoi externe. Publication de la démo encore à vérifier séparément.
