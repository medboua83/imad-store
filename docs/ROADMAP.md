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

## Live Shopping — candidat testé, 12 décembre 2026

- [x] Régie, playlist visuelle cliquable pour l’animateur, catalogue paginé, lecteur vertical immersif au clic, checkout épinglé et attribué, statistiques protégées, isolation et recettes locales.
- [ ] Valider les accès de diffusion du propriétaire et une répétition OBS simultanée Instagram/YouTube.
- [ ] Publier et vérifier le candidat sur la démonstration avant toute activation de production.
- [ ] Mesurer la charge attendue et valider sur des téléphones physiques.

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

## Après la recette de démonstration — 9 décembre 2026

Validé : espaces HTTPS séparés, MFA personnelle, support nominatif puis révocation effective, premier catalogue, référence permanente et commande autonome fictive jusqu'à une livraison simulée. La production reste exclue des essais et de l'accès opérateur.

Avant la remise à un marchand : compléter ses coordonnées et conditions réelles, vérifier les e-mails dans sa boîte, fournir son reçu de restauration hors serveur et tester ses appareils. La synchronisation réelle d'un transporteur reste une recette séparée, avec ses propres autorisations ; une transition manuelle de statut ne la prouve pas. Le bilan technique de la démonstration est à 4/9, pas une certification commerciale.

Améliorations d'accompagnement relevées pendant la recette, non implémentées : indiquer comment créer une première catégorie depuis une fiche produit vide ; distinguer clairement une demande de support expirée d'une autorisation encore attendue ; signaler visiblement les parcours de simulation sur une vitrine de démonstration. Conserver les durées de validité, le consentement et la MFA, sans les contourner pour simplifier un essai.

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

## Recherche globale de la gestion Produits — candidat du 3 décembre 2026

Extension du socle publié PR #202 : pagination 24 fiches et recherche/filtres sur toutes les fiches quand le catalogue dépasse la lecture initiale de 100. Compteurs globaux indépendants des filtres, variantes recherchées ensemble, conservation des brouillons, erreurs sans faux zéro et réponses obsolètes ignorées. Aucune migration, dépendance ou écriture commerciale. Guide CATALOGUE_OPERATIONS.md ; preuves privées outputs/admin-catalogue-global-20261203. Tester puis attester la révision exacte avant publication. L’automatisation DATA reste en pause.

## Références et opérations globales — publiées PR #202, 3 décembre 2026

Référence produit permanente P-000001 distincte du SKU, migration additive et immutabilité PostgreSQL ; lien /p/<référence> après renommage, affichage fiche/cartes/admin et recherche référence/SKU littérale. Inventaire paginé côté serveur, compteurs globaux de la vue d’ensemble respectant les permissions et tri/livraison repliés sur téléphone. Aucun paiement, stock, photo, commande ou envoi modifié par les nouvelles lectures. Migration à sauvegarder et tester avant activation ; ne jamais effacer les références déjà diffusées au retour de code. Guide CATALOGUE_OPERATIONS.md. Tests, aperçu et publication doivent être attestés séparément. L’automatisation DATA reste en pause ; messagerie Meta et portail support non inclus.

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

## Caisse — retours et échanges en préparation

Retours partiels, remboursement espèces, échange et état revendable explicite ; quantités et stock atomiques, reprise sans doublon, comptage de la session courante. Validation isolée et publication suivies dans outputs/pos-returns-exchanges-20261123 sur DATA.

## Sessions de caisse — 23 novembre 2026

- [x] Préparer ouverture/comptage/clôture personnels, récapitulatifs et écart motivé.
- [x] Préparer verrou commun, reprise idempotente, protection SQL et droits limités.
- [ ] Terminer tests mobile/tablette/ordinateur et migration sur clone privé, puis publier sans opération réelle de test.

## Historique caisse — 23 novembre 2026

- [x] Préparer filtres explicites date/paiement, références complètes et remise à zéro de la pagination.
- [x] Conserver le contrôle serveur par caissier et valider les périodes, sans écriture financière.
- [x] PR164 publiée et vérifiée : 446 tests navigateur / 206 serveur, dix essais tactiles après publication.

## Saisie caisse — 23 novembre 2026

- [x] Préparer référence exacte indépendante des pages et gestion des réponses tardives.
- [x] Préparer montants arabes/persans, réinitialisation d’une vente et revue du panier partagé.
- [x] PR163 publiée : 442 tests navigateur / 204 serveur, intégrité et vérifications publiques sans vente réelle.

## Caisse native — 23 novembre 2026

- [x] Préparer ventes emportées, variantes, offres du catalogue et stock transactionnel partagé.
- [x] Préparer espèces, monnaie, enregistrement d’un paiement TPE externe, tickets et historique par caissier.
- [x] Ajouter permissions dédiées, brouillon et reprise idempotente, sans CRM ni transporteur.
- [x] PR162 publiée et vérifiée : 437 tests navigateur / 201 serveur, migration et parcours sur clone privé, intégrité en production.
- [ ] Phase ultérieure : retours, échanges et clôture de caisse, à cadrer séparément.

## En cours - equipe, permissions et Gmail SMTP (22 novembre 2026)

- [x] Preparer permissions serveur, comptes distincts, reauthentification et revocation de sessions.
- [x] Preparer configuration Gmail TLS chiffree et verification sans envoi.
- [x] Preparer invitations et recuperation par liens temporaires uniques en file persistante.
- [ ] Verifier les recettes serveur, navigateur et demarrage sur donnees isolees.
- [ ] Verifier GitHub, sauvegarder et publier avec migration additive controlee.
- [ ] Verifier le dashboard publie ; laisser Gmail desactive jusqu'a saisie du mot de passe d'application par l'administrateur.

PR159 precedente publiee : historique par numero, 408 UI / 171 serveur, donnees verifiees.

## En cours — historique des annulations par numéro (22 novembre 2026)

- [x] Préparer repère orange et historique complet réservé à l’administration.
- [x] Vérifier formats complets, corbeille, dates connues et lecture sans modification des données.
- [ ] Valider navigation mobile/ordinateur, français/arabe, erreurs et actualisation.
- [ ] Vérifier GitHub, publier avec sauvegarde et contrôler les données réelles.

Export filtré PR158 déjà publié : 401 UI / 165 serveur, sans troncature ni changement de paiement, stock ou colis. Priorité suivante à envisager : demandes de retour structurées.

## Vues de suivi de livraison — 22 novembre 2026

- [x] Auditer le repérage des situations de livraison sur mobile et ordinateur.
- [x] Préparer les filtres de suivi et leur correspondance locale/serveur sur tout l’historique.
- [x] Préparer un repère visible et la confirmation du filtre réellement appliqué par l’API.
- [x] Valider les vues locales/serveur, la reprise réseau, le détail suivi et les autorisations sur fixtures isolées.
- [ ] Vérifier GitHub puis publier avec sauvegarde et contrôle des données.
- [ ] Envisager ensuite export direct de la vue filtrée et suivi structuré des demandes de retour.

## Parcours des commandes — 22 novembre 2026

- [x] Auditer la fiche et la corbeille authentifiées en présentation étroite et large.
- [x] Préparer fermeture persistante, historique explicite et texte de suivi après annulation.
- [x] Préparer pagination de la corbeille sans concaténation, reprise après restauration et lectures sûres.
- [x] 44 recettes ciblées à 320/390/1440 px réussies, compilation et lint sans nouvelle erreur.
- [x] PR156 publiée : 388 UI / 159 serveur, source et données vérifiées.

## Historique complet des commandes — 22 novembre 2026

- [x] Préparer recherche, filtres et comptes globaux authentifiés et paramétrés.
- [x] Préparer pagination à 25 lignes et détails administrateur hors page.
- [x] Préserver le suivi automatique, les brouillons de filtres, les paiements et les stocks.
- [x] PR155 publiée : 377 UI / 159 serveur, source et données vérifiées.

## Lisibilité du dashboard — 21/22 novembre 2026

- [x] Auditer les écrans existants sans modifier les données.
- [x] Préparer en-tête mobile compact, recherche prioritaire et maintenance repliée.
- [x] Afficher fidèlement les jours sans commande sur le graphique.
- [x] PR154 publiée : 369 UI / 155 serveur, source et données vérifiées.
- [x] PR155 : recherche/pagination serveur pour les commandes anciennes et agrégats globaux.
- [ ] Concevoir file des incidents transporteur, export et permissions d’équipe détaillées.

## Parcours confirmé et quota des lectures — 21 novembre 2026

- [x] Reproduire en mode production le blocage 429 après des lectures répétées.
- [x] Séparer les budgets de lecture et d’écriture en conservant les protections.
- [x] PR153 publiée et vérifiée : recette isolée complète, 365 UI / 155 serveur, données marchandes conservées.

## Fréquence Olivraison et Commandes — 21 novembre 2026

- [x] Préparer suivi à 30 secondes, lots bornés et actualisation visible des commandes à cinq secondes.
- [x] PR152 publiée : validations GitHub, trois cycles automatiques, paiements/stock/identités inchangés.

## Statuts Olivraison — 21 novembre 2026

- [x] Préparer le statut du colis dans la liste et la fiche commande.
- [x] Préparer une lecture manuelle sans nouvel envoi et les correspondances de transit/retour.
- [x] PR150/151 publiées, tests GitHub et compte réel vérifiés sans doublon ni modification du paiement.

## Couleurs et contact mobile — 17 novembre 2026

- [x] Synchroniser galerie et variante avec les associations photo-couleur connues.
- [x] Regrouper les couleurs et conserver les références, tailles, stocks et URL exactes.
- [x] Appliquer le filtre regroupé au serveur, aux cartes et à la fiche produit.
- [x] Intégrer WhatsApp à la navigation mobile sans recouvrir le catalogue.
- [x] Conserver deux tests unitaires et les régressions navigateur dans le dépôt.

## Réglages de vérification Meta — 13 novembre 2026

- [x] Préparer champ indépendant, validation stricte, traduction et rendu head serveur.
- [ ] Vérifier migration additive, tests, publication et réglages réels inchangés.

## Bandeau sans bande vide — 12 novembre 2026

- [x] Rééquilibrer portrait et texte en préservant les originaux.
- [x] PR140 publiée et vérifiée : 329 UI/130 serveur, sauvegarde, HTTPS et recette responsive.

## Catégories et fiches produit — 12 novembre 2026

- [x] Compacter les en-têtes et regrouper filtres/tri sans perdre les conditions serveur.
- [x] Préparer un dialogue accessible avec un formulaire et conservation du brouillon.
- [x] Mettre en valeur les portraits mobiles et nettoyer les marqueurs de texte à l’affichage.
- [x] PR139 publiée : 326 UI, 130 serveur, sauvegarde, 28 fichiers HTTPS et données publiques vérifiés.

## Panier et variantes — 12 novembre 2026

- [x] Corriger le choix des photos dans le panier et le renouvellement des données.
- [x] Clarifier les tailles et garder les références/teintes séparées.
- [x] Rendre l’action utile lorsque la dernière pièce est dans le panier.
- [x] Retirer l’ouverture imbriquée du résumé de commande.
- [x] PR138 publiée et vérifiée : 319 UI, 129 serveur, sauvegarde et 28 fichiers HTTPS conformes.

## Produits de l’accueil — 12 novembre 2026

- [x] Alléger les cadres, préserver les originaux et hiérarchiser titres, prix et options.
- [x] Garder deux colonnes mobiles et des actions alignées, avec offres/livraison visibles.
- [x] PR137 publiée et vérifiée : 310 UI / 129 serveur, sauvegarde, HTTPS et recette réelle.

# Roadmap — stabilité, performance et facilité d’utilisation

## Catégories et boutons de section — 12 novembre 2026

- [x] Conserver les photos, placer les noms dessous et aligner cinq catégories sur ordinateur.
- [x] Ajouter glissement natif mobile, lecture conditionnelle et commandes accessibles sans clones.
- [x] Contraster Femme/Homme et conserver l’état doré seulement dans la section ouverte.
- [x] PR136 publiée : 307 UI/129 serveur, sauvegarde, HTTPS, données et recette réelle vérifiés.

## Vitrine du bandeau — 12 novembre 2026

- [x] Regrouper titre, prix, couleurs et lien du produit dans le panneau brun.
- [x] Préserver les photos, campagnes, brouillons, prix et variantes d’origine.
- [x] PR135 publiée : 301 UI/129 serveur, fichiers HTTPS, données et recette réelle vérifiés.

## Bandeau éditorial — 12 novembre 2026

- [x] Corriger le retrait hérité de la photo et mettre en valeur les originaux sans recadrage destructif.
- [x] Ajouter une hiérarchie brun profond/ivoire/doré, avec marque configurable et CTA lisible.
- [x] PR134 publiée : 299 UI/129 serveur, fichiers HTTPS et données publiques vérifiés.


## Zoom des photos produit — 11 novembre 2026

- [x] Agrandir au survol de souris et suivre les détails dans le cadre existant, sans changer les originaux.
- [x] Préserver toucher, navigation clavier, photos par couleur et réduction des animations.
- [x] PR133 publiée : 299 UI/129 serveur, quatre empreintes HTTPS et recette réelle mobile/ordinateur vérifiées.


## Démarrage et commandes masquées — 11 novembre 2026

- [x] Différer le chargement Google Sheets quand la connexion n’est pas configurée.
- [x] Borner l’attente de santé et l’arrêt du processus, conserver les assertions anti-démo.
- [x] Masquer les commandes au pointeur, conserver lecture automatique et accès clavier/tactile.
- [x] PR132 publiée avec 292 UI et 129 tests serveur réussis ; empreintes HTTPS et recette mobile/ordinateur vérifiées.

## Sélection du bandeau — 11 novembre 2026

- [x] Choix dans le catalogue, conservation de l’ordre et prévisualisation du brouillon.
- [x] Lecture publique limitée à la sélection publiée et aux produits disponibles, sans substitution.
- [x] Commandes discrètes, pause accessible, toucher et glissement mobile.
- [x] PR131 publiée : sélection/ordre/aperçu et recette réelle vérifiés, données originales conservées ; contrôle global de Master 43106862442 finalement réussi.

## Bandeau dynamique — 11 novembre 2026

- [x] Garder le message et la navigation fixes, relier photo/nom/prix à la même fiche.
- [x] Prévoir pause, clavier, réduction des animations et états catalogue vide/unique.
- [x] PR130 publiée : 19 UI locaux et trois répétitions réussis ; recette réelle mobile/ordinateur et empreintes HTTPS vérifiées. CI GitHub en attente au dernier contrôle.

## Association couleur–photo — 11 novembre 2026

- [x] Diagnostiquer les couleurs sans association sur une fiche existante.
- [x] Remplacer le choix caché par numéro par des cartes et miniatures près de la galerie.
- [x] Préserver les associations lors d’un renommage complet, sans copier une photo à un nouveau groupe ou autre code couleur.
- [x] PR129 publiée avec 276 UI et 126 tests serveur réussis ; choix et aperçu vérifiés en production sur mobile/ordinateur sans réenregistrer de produit.


## Catalogue et stock — 11 novembre 2026

- [x] Reproduire la perte de recherche au retour d’une fiche et la recherche arabe sensible aux signes.
- [x] Conserver le contexte du stock, faciliter la pagination et corriger l’espace des icônes en arabe.
- [x] Rechercher plusieurs termes, accents et chiffres arabes dans un même variant.
- [x] PR128 publiée avec sauvegarde, 272 UI et 126 PostgreSQL/unitaires réussis, puis recette réelle mobile/ordinateur.
- [ ] Évolution future : filtrage/pagination serveur au-delà des cent premières fiches chargées ; le périmètre actuel reste affiché explicitement.


## Prévisualisation de la fiche produit — 11 novembre 2026

- [x] Ajouter un aperçu en grand de la saisie courante, sans enregistrement ni publication automatique.
- [x] Parcourir jusqu’à 25 photos et les associations par couleur ; conserver les originaux.
- [x] Contrôles à 320/390/1440 px, brouillons, images indisponibles et retours de navigation : 18 tests navigateur locaux réussis.
- [x] PR127 fusionnée, publication avec sauvegarde et recette réelle mobile/ordinateur vérifiées le 11 novembre 2026.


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

## Chargements partiels du dashboard — 7 novembre 2026

- [x] Relever le démontage des écrans après échec du premier chargement.
- [x] Préparer un cycle de chargement par session et un état partiel explicite.
- [x] Clarifier la page Contact en conservant le lien WhatsApp.
- [ ] Valider les formulaires, modales et nouvelles sessions à 390/1440 px ; publier avec sauvegarde.

## Production vérifiée — PR 99, 7 novembre 2026

La production exécute 1996800be5fd63c318bbc2447a9c62410bb3c18e, version content-1996800be5fd, arbre identique à Master e66145a771a946c7971fbc4f7b57539c9d8c5cc6. CI réussie : 176 UI et 109 PostgreSQL/unitaires. Aperçu réel vérifié en arabe à 390 et 1440 px, données/réglages et treize originaux identiques avant/après et en contrôle final. Sauvegarde VPS/DATA vérifiée ; accès temporaire retiré, nouvelle connexion refusée et paire locale supprimée. Les mentions de préparation et de production antérieures ci-dessous sont historiques.

## Éditeur de contenu — 6 novembre 2026

- [x] Audit de l’aperçu : faux catalogue vide et liens quittant l’éditeur.
- [x] Préparer un aperçu doré avec catalogue public et liens ouvrant un autre onglet.
- [x] Préparer le verrouillage de la saisie et le diagnostic de relecture après enregistrement.
- [ ] Valider mobile/ordinateur, les incidents réseau et la conservation du brouillon ; publier avec sauvegarde.

## PR 98 publiée et vérifiée — 6 novembre 2026

La production exécute b243035465d7af9f07662a6e79657063d450225d, version gallery-b243035465d7 (Master de fusion 7a5f5227dc3498e2a7eb2e4f510ff4b045fe9436). CI réussie : 169 UI et 109 PostgreSQL/unitaires. Filtres commandes, période statistiques et navigation clavier des galeries vérifiés à 390 et 1280 px. Tables métier, réglages et treize originaux préservés ; sauvegarde vérifiée sur VPS et DATA. Accès temporaire retiré, nouvelle connexion refusée, paire locale supprimée. Les anciennes références de production ci-dessous sont historiques.

## Contexte admin et galeries longues — 6 novembre 2026

- [x] Préparer la conservation en mémoire des filtres commandes et de la période statistiques entre sections, avec remise à zéro à la fin de session.
- [x] Préparer le défilement de la seule bande de miniatures, avec focus clavier cohérent et prise en charge du RTL.
- [ ] Valider les galeries de 12 images, les vues mobile/ordinateur et la navigation admin ; publier avec sauvegarde et contrôle des données.

## PR 97 publiée et vérifiée

- [x] 161 UI et 109 SQL/unitaires réussis ; achat et brouillons vérifiés en ligne à 1280×720 et 390×844. Version `display-a7890e8ad6d7`, données conservées, sauvegarde DATA contrôlée et accès temporaire fermé.

## Fiabilité de la saisie et petits ordinateurs — 6 novembre 2026

- [x] Reproduire six scénarios avant correction : perte de brouillon, Entrée dans le filtre de ville, achat hors écran avec retour catalogue.
- [x] Préparer la conservation en mémoire des formulaires admin ouverts et suspendre la lecture périodique des colis hors section visible.
- [x] Préparer le regroupement quantité/achat et le passage explicite de la recherche de ville à la sélection.
- [ ] Valider le candidat et publier avec sauvegarde et contrôle des données.

## Navigation PR 96 effectivement publiée

- [x] CI 155 UI / 109 PostgreSQL-unitaires ; navigation, historique admin et retour filtré vérifiés à 390/1440 px sur imadmode.com. Code VPS 50da23af3ee9, sauvegarde vérifiée sur DATA et accès temporaire fermé.

## Navigation sans perte de contexte — 6 novembre 2026

- [x] Préparer le retour d’une fiche vers les résultats filtrés, avec taille/page conservées et URL internes limitées au catalogue.
- [x] Préparer les liens directs et l’historique des sections admin, en préservant la saisie des fiches déjà ouvertes.
- [x] Fixer le fuseau de l’heure d’actualisation au Maroc.
- [ ] Valider les vues mobiles/ordinateur, l’historique, les liens sociaux et les saisies conservées ; publier avec sauvegarde et contrôle des données.

## Identité des onglets — 6 novembre 2026

- [x] Préparer une favicon IM dorée, un ICO multi-résolution et une icône Apple avec génération reproductible.
- [x] CI réussie ; favicon publiée avec l’administration arabe et les quantités. Trois formats vérifiés sur accueil, boutique, connexion admin et fiche produit.

## Administration bilingue — 6 novembre 2026

- [x] Ajouter le sélecteur français/arabe à la connexion et à l’administration, avec préférence mémorisée et lecture RTL.
- [x] Traduire les libellés, formulaires, messages et confirmations sans modifier les données commerciales ni les contrats API.
- [x] Valider les formulaires après bascule, la session, les vues mobiles et les régressions : 148 UI et 10 tests ciblés de traduction/prix réussis, avec revalidation des 17 scénarios concernés par les finitions.
- [x] CI réussie ; publication VPS avec sauvegarde vérifiée, contrôle des données conservées et vérification mobile/ordinateur de l’administration arabe.

## Prochain lot : lisibilité des quantités — 6 novembre 2026

- [x] Afficher le total de chaque raccourci et l’économie réelle avec le calcul partagé existant.
- [x] Rappeler couleur, taille et quantité près du bouton d’achat, avec message spécifique pour une saisie invalide.
- [x] Valider la visibilité du bouton après sélection, les offres manuelles, les lots impairs et le panier sur mobile et ordinateur.
- [x] Publier sur `imadmode.com` et vérifier les quantités et totaux avec les tarifs actuellement enregistrés, sans nouvelle commande.

## Hébergement PostgreSQL — 6 novembre 2026

- [x] Schéma PostgreSQL versionné, identifiants compatibles et contraintes anti-doublon.
- [x] Statistiques SQL par installation, purge à 91 jours et tests sur bases jetables.
- [x] Compilation native des images pour le VPS sans SSE4.2, photos originales préservées.
- [x] Base et rôle applicatif dédiés, HTTPS et sauvegarde privée restaurée en recette.
- [ ] Revoir les stocks et promotions des produits récupérés avant publication.
- [ ] Renseigner et vérifier les connexions CRM/IA, transporteur et Pixel sur la nouvelle installation.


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


## Recommandations manuelles par produit — 23 octobre 2026

Upsell/cross-sell facultatif, initialement désactivé pour tous les produits. Administration → Produits → Modifier → 5 · Recommandations : activer, rechercher et sélectionner jusqu’à quatre alternatives et quatre compléments, ordonner puis enregistrer. Alternatives sous les informations d’achat ; compléments sur la fiche et dans le panier (deux maximum, trois produits sources maximum). Chaque lien ouvre la fiche pour choisir couleur/taille ; aucun ajout ni remplacement automatique, aucune remise supplémentaire.

Le serveur accepte uniquement les identifiants du catalogue de cette installation, interdit auto-références, doublons dans une liste et listes trop longues. Les configurations ne sont pas exposées dans les réponses publiques. Brouillons, archives, articles fictifs, sans photo et stocks non vendables masqués ; compléments déjà dans le panier retirés et listes dédoublonnées. Désactiver conserve la sélection. Une panne de recommandations laisse l’achat disponible. Champ Mongo JSON optionnel, génération Prisma uniquement : aucun db push ni changement de photo, prix, stock ou règles de commande/CRM/transporteur.

Validation locale : 97 tests d’intégration, lint et compilation backend/web réussis. Tests UI mobile/ordinateur et hébergement combiné ajoutés ; CI et publication à confirmer avant clôture. Aucun rapprochement commercial activé automatiquement sur quickydev.com.


## Confirmation détaillée vers le CRM — candidat du 23 octobre 2026

Les nouvelles sorties conservent la langue du checkout et les variantes effectivement liées aux lignes de commande dans la transaction : couleur FR/AR, taille, quantité et prix historique. Champs scalaires order_recap et order_item_N bornés à 2 000 caractères, maximum 30 lignes pour rester sous les 60 champs de capture. Numéro client, téléphone, adresse, code postal, remarques, frais et total sont transmis sans nouvelle requête catalogue. Les anciennes sorties restent inchangées en base ; aucun rejeu. Les confirmations SITE, politique de service, signature et clés idempotentes sont conservées.

Vérifiés : 12 tests locaux formulaire/assistance, génération Prisma sans connexion à une base, compilation du paquet partagé et TypeScript backend réussis. Simulation croisée avec le sérialiseur réel, les limites de capture CRM et le rendu FR/AR : chaque variante et montant présents, une seule question, accord reconnu par la garde de colis. CI MongoDB et installation du site restent à observer ; aucune commande, aucun WhatsApp ni colis envoyé par la recette. Validation humaine avant expédition conservée.

## Audit prioritaire — 23 octobre 2026

- Candidat : pointures ambiguës hors vente sans perte d’historique, générateur de tailles et avertissements administratifs.
- Candidat : correction React 418 sur panier enregistré, fiches structurées et descriptions de secours cohérentes avec les métadonnées.
- Candidat : pages livraison/retour plus lisibles, informations connues reliées aux réglages et procédure de contact.
- À renseigner par le marchand : inventaire réel par pointure, délais de livraison, délai/conditions/frais de retour et mesures de chaque modèle. Ne pas inventer ces engagements ni convertir le stock de la variante erronée automatiquement.
- Avant publication : suite UI et CI complète, puis contrôles publics après déploiement.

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

Audit de référence : [18 octobre 2026](AUDIT_SITE_2026-10-18.md). Le lot P1 est implémenté et testé ; voir [les corrections et leurs limites](PRIORITY_FIXES_2026-10-18.md). Le lot P2 est également implémenté ; voir [ergonomie et performance](USABILITY_PERFORMANCE_2026-10-18.md). Les informations commerciales réelles et les mesures terrain restent à compléter.

## Lot 1 — Sécurité et intégrité

- [x] A01 : limiter le suivi invité aux informations autorisées.
- [x] A02 : authentifier les notifications et l’association des numéros Telegram.
- [x] A03 : verrouiller la capacité de paiement inutilisée ; vérifier les montants avant toute activation.
- [x] A04 : centraliser les transitions de commande et la restitution du stock.
- [x] A08 : valider les paramètres API et supprimer les diagnostics internes des réponses publiques.
- [x] A09 : trier les avis de dépendances et appliquer les correctifs sur une branche dédiée.
- [x] A21 : créer une CI avec base et CRM de test isolés, sans accès aux clients réels.

## Lot 2 — Catalogue et administration utilisables

- [x] A05–A06 : formulaire produit complet, variantes/stock et véritable stockage des images.
- [x] A07 : isoler les démonstrations, contrôler la publication et afficher uniquement le catalogue prêt.
- [ ] Catalogue réel : fournir et valider photos, descriptions et variantes avant la mise en vente.
- [x] A10 : contrôler les quantités du panier et les variations de prix/disponibilité.
- [x] A11 : configuration du site persistée côté serveur avec brouillon, aperçu et publication.
- [x] A12–A13 : recherche, tri, pagination et reprise après erreur réseau.
- [x] A19–A20 : sessions administrateur fiables et jeux de démonstration distincts du démarrage de production.

## Lot 3 — Parcours clients plus simples

- [x] A14–A15 : dialogues accessibles, focus clavier, mouvement réduit et lisibilité mobile.
- [x] A16 : métadonnées produit, vraies pages 404, sitemap et règles d’indexation.
- [x] A18 : informations commerciales validées et preuves sociales vérifiées.

## Lot 4 — Performance mesurée

- [x] A17 : établir les mesures de production avant optimisation.
- [x] Réduire les requêtes après hydratation, mutualiser les réglages et charger les onglets lourds à la demande.
- [x] Héberger les polices localement et distinguer cache public et réponses privées.
- [x] Vérifier les régressions sur mobile et ordinateur avec des budgets explicites.

## Règles de validation

Chaque lot doit fournir un résultat vérifiable et une possibilité de retour arrière. Conserver les index MongoDB existants ; ne pas exécuter prisma db push sur la base active. Les tests de répétition utilisent un CRM simulé et ne rejouent jamais les anciennes entrées de la file réelle. Une réception unique précédemment observée ne certifie pas tous les scénarios de panne.

## Après les deux lots

- [ ] Fournir et valider les délais, conditions de retour et identité/adresse commerciale avant publication.
- [ ] Observer les performances terrain après une éventuelle mise en ligne sur le domaine final.

## Reusable company installations — 2026-10-19

- [x] Fresh isolated profile generator, database identity/index bootstrap, encrypted per-company confirmation setup and isolated tests. See COMPANY_STORE_TEMPLATE_2026-10-19.md.
- [ ] Optional future CRM-side self-service provisioning of enterprises, sources and rules; outside this store repository.

## Accord WhatsApp à la soumission — candidat 20 octobre 2026

Voir WHATSAPP_CONSENT_SNAPSHOT_2026-10-20.md : capture exacte de la case avant attente, contrôles serveur et reçu client, sans consentement précoché ni reprise historique. Tests ciblés, lint frontend et compilation backend locaux réussis ; recette complète et publication encore à vérifier.

## Société de livraison unique — 22 octobre 2026

Le formulaire Olivraison est masqué après sauvegarde et au rechargement lorsqu’une configuration existe, même désactivée ou sans clés. Le récapitulatif propose Modifier et Supprimer avec confirmation. Modifier recharge les valeurs enregistrées sans exposer les secrets ; Annuler abandonne les changements. DELETE administrateur efface le document et les clés, conserve les commandes/colis et refuse les colis non terminés. Une écriture transactionnelle partagée avec la mise en file évite la suppression concurrente à une nouvelle expédition. Aucun appel transporteur ni suppression de données de production pendant les tests.

Compilation backend/frontend et lint réussis. Tests UI 390/1280 px et intégration ajoutés ; résultats finaux dans le rapport de cette intervention.

## Aperçus produits — 22 octobre 2026

Diagnostic public : og:image et twitter:image pointaient vers http://localhost:3000/uploads alors que les photos étaient servies sur le domaine public. Les métadonnées utilisent maintenant SITE_URL ou le Host public de la requête (HTTPS hors boucle locale), avec nom, description, URL canonique et image absolue explicites pour Open Graph/Twitter. Même source produit serveur pour les fiches actuelles et futures. Aucun logo générique ajouté à une fiche sans photo. Tests ciblés origine multi-installation et cartes par produit ; caches externes à rafraîchir après publication.

## Retrait Olivraison avec colis en cours — 22 octobre 2026

Le propriétaire autorise le retrait des clés et l’arrêt du suivi automatique des deux colis existants, sans annulation chez le transporteur. DELETE conserve les références et documents, place les colis non terminés en DISCONNECTED et empêche leur reprise après reconnexion. Un échange déjà en cours (bail actif) impose seulement d’attendre sa fin. Historique affiché Suivi retiré sans bouton de reprise ; les colis retirés ne bloquent plus un changement ultérieur de compte. Tests : rejet pendant un échange, retrait idempotent, conservation commandes/références, reconnexion sans appel ni reprise historique.

## Saisie guidée des villes transporteur — 22 octobre 2026

Le champ texte ville=ville est remplacé par des lignes Ville sur la boutique / Ville chez Olivraison, avec ajout/retrait et suggestions natives après chargement de la liste Olivraison. Correspondances facultatives, valeurs existantes préservées, contrôle des lignes incomplètes et sources en double ; le format cityMapping et la résolution serveur restent inchangés. Aucun compte transporteur ni appel réel pendant la recette.
