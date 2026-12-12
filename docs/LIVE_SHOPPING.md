# Live Shopping — candidat en cours de recette, 12 décembre 2026

La boutique et ses clés restent indépendantes des autres marchands. Aucune API Meta, diffusion OBS, création de chaîne ou émission vidéo n'est déclenchée par le module. Les essais applicatifs utilisent des bases et commandes fictives isolées ; ils ne certifient pas le fonctionnement d'un véritable direct.

Une source vidéo MediaMTX peut être activée séparément par l’exploitant ; voir [installation, sécurité et recette](LIVE_MEDIAMTX.md). Les sessions existantes gardent YouTube.

## Parcours marchand

- Ouvrir `/admin?tab=live`. L'accès à la régie exige `content.manage` ; un administrateur y accède également. Les chiffres commerciaux nécessitent en plus `orders.read` ou `analytics.read`. Un opérateur de support n'obtient aucun nouvel accès.
- Préparer un titre et une sélection ordonnée de 1 à 30 produits publiés avec photo. La sélection emploie le catalogue administrateur paginé par 24 produits publiés : photos, références, prix, indication de stock, recherche par nom/référence et pages suivantes. Aucun produit n’est dupliqué. Les produits sans photo ne sont pas sélectionnables. Déplacer/retirer un produit avant le démarrage. Une date programme seulement l'affichage d'une date : le démarrage reste manuel.
- Renseigner, si disponible, l'identifiant public de la vidéo YouTube (11 caractères, pas l'URL, pas une clé privée). Seules les vidéos dont l'intégration est autorisée par YouTube peuvent fonctionner. Un identifiant valide syntaxiquement ne prouve pas sa disponibilité.
- Copier le lien `/live?session=IDENTIFIANT`. Un brouillon reste privé ; une session programmée est consultable par son lien. « Démarrer » publie la session et son premier produit, même sans vidéo ; un message explicite remplace alors le lecteur. Un seul live actif est autorisé par boutique, y compris en cas de demandes concurrentes.
- La playlist visuelle est destinée à l’animateur : photos, références, prix et produit « À l’antenne ». Cliquer sur une vignette choisit directement ce produit pour tous les spectateurs, sans modifier une commande en cours. Le live actif est placé avant la préparation d’un autre live. « Suivant » et « Précédent » changent également le produit présenté ; l'historique conserve chaque passage, son horodatage et le nom/référence de l'époque. Une révision refuse les actions faites depuis une régie périmée. Une sélection directe refuse les produits étrangers à la playlist ou devenus non publics ; sélectionner à nouveau le produit courant n’ajoute aucun passage à l’historique. Les actions ne sont jamais réémises automatiquement après une panne ambiguë.
- La vitrine affiche un lien vers le live actif, actualisé toutes les 15 secondes. Les spectateurs consultent la sélection toutes les deux secondes, sans recharger la page ; ce délai n'est pas une synchronisation vidéo image par image. Une panne conserve le dernier produit avec avertissement et bloque une nouvelle sélection jusqu'au retour du réseau.
- Le lecteur du magasin démarre automatiquement sans son quand le signal est disponible. Le lecteur YouTube se charge uniquement après le clic explicite du visiteur, sur `youtube-nocookie.com`. Aucun code iframe ni URL arbitraire n'est accepté. Le changement de produit conserve l'instance du lecteur. La page est une salle immersive occupant la fenêtre, sans en-tête, menu mobile ou pied de page de la boutique. Le lecteur conserve une zone verticale 9:16 sans étirer ni recadrer la vidéo. Sur ordinateur, le produit et la commande occupent une colonne voisine ; sur téléphone, le produit est placé dans une barre inférieure et la commande s’ouvre dans un panneau défilant, sans relancer la vidéo.

Le bouton de plein écran cible la salle entière, y compris le bandeau de démonstration, le produit et la commande. Le navigateur peut refuser ou ne pas proposer la Fullscreen API ; un message explique alors que l’affichage continue à la taille de la fenêtre. Aucune ouverture plein écran automatique ni capture de la touche Échap pour retenir l’utilisateur n’est utilisée. Le retour du navigateur et la sortie plein écran restent disponibles. Voir [MDN : requestFullscreen](https://developer.mozilla.org/en-US/docs/Web/API/Element/requestFullscreen).

## OBS et diffusion simultanée

Circuit retenu : même réalisation OBS vers Instagram Live Producer et vers un direct YouTube intégrable ; Imad Mode affiche le second flux. Une sortie multiple compatible avec le système et la version OBS, ou un relais choisi par le marchand, est nécessaire. Aucun abonnement, plugin ni service payant n'est installé automatiquement.

1. Vérifier personnellement l'accès du compte Instagram à Live Producer et l'éligibilité de la chaîne YouTube au direct. Une première activation YouTube peut demander un délai ; ne pas annoncer un événement avant ces contrôles.
2. Préparer un direct YouTube non répertorié et intégrable pour la répétition. Non répertorié ne signifie pas confidentiel : une personne ayant le lien peut le regarder.
3. Saisir les URL d'ingestion et clés de diffusion uniquement dans OBS ou le relais autorisé. Le dashboard reçoit uniquement l'identifiant public du lecteur ; il ne stocke aucune clé de diffusion.
4. Configurer une réalisation verticale 9:16 dans OBS (par exemple un canevas 1080 × 1920), puis les sorties Instagram et YouTube, le cadrage, le son, le débit et la latence. Une vidéo enregistrée horizontale utilisée pour tester le lecteur conserve son format et peut présenter des bandes ; le site ne la recadre pas artificiellement. Vérifier les deux aperçus avant toute publication. Ne pas supposer qu'une extension est compatible ou qu'une connexion peut soutenir deux flux.
5. Faire une répétition avec des images de test, puis vérifier le lecteur sur mobile et ordinateur : démarrage au clic, son, reconnexion, plein écran et maintien pendant le changement de produit. Mesurer le décalage de la vidéo ; appuyer sur « Suivant » au moment où le nouveau produit arrive dans le lecteur du site. La latence peut différer entre les plateformes et selon le spectateur.

Sources officielles consultées le 12 décembre 2026 :

- [Meta : Live Producer et logiciels de diffusion](https://business.facebook.com/business/live-shopping).
- [Meta : formats documentés par Instagram oEmbed](https://developers.facebook.com/documentation/instagram-platform/oembed) : publications, vidéos, Reels, Feed ; aucun format Live documenté sur lequel fonder le lecteur du site.
- [YouTube : direct avec encodeur](https://support.google.com/youtube/answer/2907883).
- [YouTube : comprendre la latence](https://support.google.com/youtube/answer/7444635).
- [Ressource communautaire hébergée par OBS : sorties RTMP multiples](https://obsproject.com/forum/resources/multiple-rtmp-outputs-plugin.964/) ; ce plugin n'est pas assimilé à une garantie officielle de compatibilité.

## Commandes, stock et confidentialité

« Commander ce produit » obtient une sélection signée côté serveur, liée à la boutique, au live, au passage et au produit, valable vingt minutes. Le formulaire garde ce produit si le vendeur passe au suivant ou termine le live. Le changement ne remplace jamais silencieusement la couleur/taille. Le prix et le stock ne sont pas réservés à ce stade.

La validation utilise le checkout COD existant : ville et téléphone marocains, récapitulatif avant confirmation, prix/remises/livraison vérifiés à nouveau, réservation de stock et attribution au live dans la même transaction sérialisable. Le produit doit rester public. La clé d'idempotence évite une deuxième commande et une deuxième réservation. Après une réponse incertaine, le formulaire réessaie le même contenu avec la même clé ; il n'autorise pas l'édition ou la fermeture jusqu'à clarification. Une réponse déjà enregistrée reste récupérable même si la sélection a expiré ensuite.

Le panier habituel reste intact. La confirmation directe, le CRM et Olivraison suivent les règles déjà configurées pour le marchand ; le live n'accorde aucun contournement de la liste noire ou de l'approbation manuelle. **Une commande passée sur une vraie boutique reste une vraie commande** : les tests doivent employer une boutique isolée avec connecteurs sortants désactivés.

Les statistiques portent sur les commandes explicitement créées avec une sélection live valide, hors corbeille : nombre, statuts site livré/annulé et montant des commandes, livraison incluse. Les annulations restent dans le montant commandé. Le montant des commandes marquées `PAID` ne prétend pas être un rapprochement bancaire ou un encaissement net de remboursements ; une livraison seule ne marque pas payé. Les commandes ordinaires ou historiques restent sans attribution live. Aucun client/numéro/adresse n'est transmis au compteur public ou à la régie.

Le compteur d'audience mesure uniquement les pages actives ayant expressément coché le consentement et non exclues par les choix existants, DNT/GPC ou une session admin. Identifiant aléatoire de page en mémoire, aucune adresse IP conservée par ce compteur. Un battement expire après 45 secondes ; quitter l'onglet ou décocher retire la présence. Maximum 5 000 baux en mémoire. Compteur indicatif d'un processus applicatif, remis à zéro au redémarrage ; ce n'est ni un total historique de visiteurs uniques ni l'audience Instagram. Aucune mesure avant consentement. La navigation et la commande fonctionnent sans ce comptage.

## Installation, retour arrière et validations restantes

Migration additive `20261212110000_live_shopping` : deux tables et deux colonnes nullables sur les commandes. Historique des présentations en ajout seulement pour le rôle web. Installation neuve : les droits sont inclus dans `runtime-permissions.sql`. Mise à niveau : après sauvegarde vérifiée et migration par le propriétaire SQL, appliquer `scripts/live-shopping-permissions.sql` avec le rôle web dédié, puis démarrer le candidat sur la démo. Ne jamais exécuter les migrations ou les attributions SQL avec le rôle du web. Retour arrière applicatif : réactiver l'ancienne release et conserver les tables/colonnes additives, sans perte de commandes ni suppression SQL automatique.

À attester séparément : compilation, tests de checkout/regie/concurrence/isolation, captures téléphone/tablette/ordinateur, validation du lecteur avec la vraie chaîne et OBS, comportement sur téléphones physiques, capacité de charge de la boutique pour l'audience prévue. Aucun déploiement en production ou direct réel n'est déduit des tests locaux.

## Salle publique : présentation du produit et vidéo

La scène remplit la fenêtre sous son en-tête. Sur écran large, la vidéo verticale et une fiche produit agrandie sont centrées ensemble sur fond espresso, avec un écart contenu ; sur téléphone et tablette portrait, la fiche devient une barre d’achat compacte sous le lecteur. L’article affiché, sa photo, sa référence permanente, son prix, ses couleurs en stock et sa disponibilité sont issus du produit réellement présenté. Les pastilles sont informatives ; le choix de variante reste dans la commande épinglée. Une rupture remplace le libellé d’achat par « نفد المخزون ». Aucun compteur de spectateurs, avis, réduction ou promesse de livraison fictif n’est ajouté.

Les contrôles de lecture et de confidentialité restent indépendants du parcours d’achat. Un changement de produit ne remonte pas le lecteur ; un formulaire ouvert conserve l’article choisi. La photo originale n’est pas modifiée. Les modèles de démonstration et les clés d’essai restent dans les fixtures, hors des ventes réelles.
