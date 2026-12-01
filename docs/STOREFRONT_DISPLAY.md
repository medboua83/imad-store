## Harmonisation de la vitrine — 1 décembre 2026

Correctif de l’outil de développement cross-spawn 7.1.2 (GHSA-ghv9-86vm-4v8m) : seule cette entrée du verrou change, sans dépendance de production ni schéma modifié.

Candidat issu de l’audit visuel : cadres portrait arrondis et contour unique partagés par accueil/catalogue, chiffres de prix sans empattements, actions de même famille et aides plus lisibles. Catalogue mobile compact sans supprimer filtres, tri, univers ni pagination ; description masquée sur les petites cartes, titre et prix prioritaires. Photos originales, prix, variantes, sélection/ordre du dashboard et données commerciales conservés.

Hero : les côtés ne montrent plus de légende coupée. Rotation circulaire 3D automatique toujours sur huit secondes, avec lecture stable 5,2 secondes puis déplacement adouci 2,8 secondes ; perspective atténuée. Arrêts survol/toucher/clavier/visibilité/mouvement réduit conservés, reprise sans saut et aucun produit cloné. Une vue photo différente ne doit pas être choisie automatiquement dans les réglages du marchand. Pas de backend, dépendance, migration ou écriture de commande/paiement/stock. Les captures et preuves privées sont dans outputs/storefront-harmony-20261201 ; publier seulement après tests de cette révision et vérification du candidat.

## Hero Collection Carousel — 30 novembre 2026

Rendu approuvé : cartes portrait à angles arrondis, fond encre et accents dorés, rotation circulaire 3D continue (un produit toutes les huit secondes), glissement avec inertie et sélection latérale. Cette décision remplace les arches et les transitions natives discrètes des versions précédentes. La sélection et l’ordre viennent toujours du dashboard, les photos restent intactes et les informations/actions proviennent du produit au premier plan. Aucun schéma, dépendance ou réglage marchand modifié.

Arrêt au survol, au focus clavier, après interaction, hors écran, onglet masqué et mouvement réduit ; reprise explicite au clavier. Les contrôles discrets restent utilisables au clavier. Le premier écran public mesure son en-tête et son dock ; les aperçus privés restent indépendants. Photos entières, prix et promotions réels, couleurs disponibles et liens existants. La recette utilise exclusivement les fixtures isolées et des lectures publiques, sans commande réelle. Tests et publication doivent être attestés sur la révision exacte ; ne pas déduire l’activation de cette note.

## Hero fashion circulaire

Le hero affiche jusqu’à trois produits distincts sur ordinateur et téléphone. Le produit central porte ses propres informations dans le même cadre. La géométrie `hero-orbit.ts` calcule une trajectoire circulaire en profondeur, bornée pour laisser les images latérales dans la scène ; les animations natives durent 1,5 seconde et sont annulées proprement lors d’un changement rapide ou d’une préférence de mouvement réduit. Les positions CSS sont présentes avant hydratation. Avec un seul ou deux produits, seules les photos distinctes disponibles apparaissent.

La hauteur de légende est réservée selon l’ensemble des produits sélectionnés : les promotions réelles et libellés de couleur textuels disposent d’un espace supplémentaire sans saut de mise en page. Un produit unique bénéficie d’un cadre plus large, sans faux aperçus latéraux.

Le cycle existant de sept secondes et les choix Contenu du site restent la source de vérité. Les commandes minimales restent accessibles au clavier, sans apparaître au simple survol. Le toucher suspend le cycle et le balayage horizontal sur la photo active change de produit. La comparaison se fait en navigateur aux formats 320, 390, 768 et 1440 px ; cela ne remplace pas une recette sur téléphone physique.

## Cartes communes : accueil, catalogue et catégories

Le composant `ProductCard` propose la présentation `framed` sur l’accueil et `/shop`, y compris ses pages de catégories. `framed-product-cards.css` porte l’habillage commun ; `home-editorial.css` conserve le hero et la grille propre à l’accueil. Le catalogue garde ses filtres, ses liens de variantes et son contexte de retour. Les photos commerciales restent les fichiers existants, sans détourage ni remplacement. Les listes exclusivement composées de photos prévues carrées gardent un ratio carré ; les autres utilisent le portrait 3:4 avec `contain`.

Grille catalogue : deux colonnes sous 768 px, trois de 768 à 1023 px et quatre à partir de 1024 px ; un, deux ou trois résultats sont centrés et limités en largeur sur ordinateur. Les actions restent tactiles, les titres/descriptions longs bornés, les prix centrés ; livraison gratuite, prix barré, offres de quantité, variantes et disponibilité restent factuels.

La recette isolée couvre le catalogue et une catégorie à 320/390/768/1440 px, les sources photo, prix et promotions, le cadre des informations et le parcours couleur/taille/retour aux résultats. Les contrôles en navigateur redimensionné ne constituent pas une recette sur de vrais téléphones.

# Affichage de la boutique et statistiques

Les sections Femme/Homme et la catégorie ouverte forment le contexte de navigation. Le compteur de filtres et « Effacer » concernent les critères de recherche, prix, couleur, taille, disponibilité et tri ; ils conservent ce contexte. Les filtres restent dans un formulaire GET unique, avec brouillon conservé à la fermeture, gestion du focus et fermeture par Échap.

Sur petit écran, l’introduction est compacte et le bouton de disponibilité conserve un libellé visible. À moins de 360 px, le libellé visuel du bouton de recherche est abrégé ; son nom accessible reste complet. Les cibles tactiles restent de 44 px au minimum.

Les prix publics emploient un format commun : deux décimales, virgule décimale, espace de groupement et code MAD. Cela concerne la boutique, les offres, le panier, le récapitulatif, le reçu, les suggestions et les informations de livraison. Ce format sert uniquement à l’affichage : calculs, champs numériques, commandes, paiements, messages et valeurs des événements publicitaires conservent leurs nombres et devises existants.

Les statistiques affichent d’abord les quatre indicateurs. Le parcours détaillé est repliable au clavier. Une réponse incomplète ou d’une autre période est refusée ; une actualisation échouée conserve uniquement les derniers chiffres validés de la même période et leur heure de lecture. Changer de période masque les chiffres précédents tant que la nouvelle lecture n’a pas réussi. Les droits de lecture et le lien vers les commandes restent distincts.

La recette automatique utilise des données fictives, en français et en arabe, entre 320 et 1440 px. Une simulation de viewport ne remplace pas une recette physique du téléphone du marchand. Aucun achat, paiement, retour ou colis réel n’est nécessaire pour cette recette d’affichage.


## Accueil éditorial et cartes encadrées

Le hero conserve la sélection et l’ordre configurés dans Contenu du site. Le titre d’accueil et l’introduction viennent aussi de ce brouillon publié. La photo active, le nom, le prix, les couleurs disponibles et le lien proviennent toujours du même produit ; les photos latérales sont décoratives. Chaque original reste intact, affiché en contain dans une arche : le fond réel n’est ni effacé ni remplacé par une image générée. Moins de trois produits : seuls les aperçus distincts disponibles sont rendus ; aucune photo dupliquée pour remplir le décor.

Le cycle automatique reste de sept secondes, si activé dans le dashboard et si le navigateur n’exige pas un mouvement réduit. Le toucher et la navigation manuelle suspendent le cycle, ainsi que le focus clavier. Le survol suspend temporairement ; l’onglet masqué ou le hero hors écran suspendent aussi. Le bouton pause/reprise reste accessible au clavier ; les commandes minimales se révèlent au focus. Aucune commande ne doit être supprimée seulement pour masquer son apparence.

Les cartes encadrées sont partagées par l’accueil, son aperçu privé, le catalogue et les pages de catégories. Les descriptions sont celles du marchand, nettoyées pour l’affichage et abrégées ; rien n’est inventé si elles manquent. Disponibilité, tailles, remises réelles et livraison gratuite restent présentées lorsque ces données existent. La fiche produit conserve l’ensemble des informations et le vrai choix de variante. L’affichage n’effectue aucune commande ou modification de stock.

## Hauteur du hero et arche unique

Le hero public mesure l’en-tête, son titre, son lien de collection et le dock tactile avant de dimensionner les photos à partir de `100svh`. La mesure ne dépend pas du défilement. Une prévisualisation privée reste indépendante du budget du premier écran public.

Chaque carte a une seule bordure fine en arche. La photo n’a ni bordure, ni arrondi intérieur, ni marge blanche intermédiaire. Les informations du produit central restent sous sa photo. Les rayons supérieurs sont calculés à partir de la largeur réelle des cartes. Les mesures ignorent les largeurs d’animation en cours pour éviter une boucle de géométrie.

Le cadrage du produit central est plus rapproché sur les ordinateurs de moins de 1000 px de haut. Les fichiers photo d’origine restent intacts ; les aperçus latéraux et les photos sur téléphone restent en contain. Les fenêtres extrêmement courtes gardent un défilement vertical normal pour ne pas couper le texte ou les boutons. Contrôles tactiles de 44 px au minimum et navigation clavier conservés.

Régression : tests/ui/hero-viewport-fit.spec.ts couvre le premier écran, la bordure unique, la légende sous l’image, le redimensionnement après défilement et les animations. La mise en ligne reste soumise à la revue de l’aperçu demandée par le marchand.

Les cartes publiques sur ordinateur occupent chacune 36 % du bandeau. La trajectoire circulaire borne son rayon à la fois par le bord disponible et par la largeur réelle des cartes, pour éviter des vides entre elles. Les informations sont centrées dans leur légende, avec un écart limité entre les couleurs et le bouton. La hauteur du premier écran et les cartes jointives sont vérifiées ensemble.

### Aperçu du raffinement fashion

Le hero peut présenter les originaux entiers avec une légende compacte sous la photo. Le nom affiché dans ce seul composant retire les émojis et un suffixe séparé par un tiret espacé ; les numéros, pourcentages et mots composés restent intacts. Le catalogue, le nom accessible complet, les liens et les fichiers image conservent leurs valeurs. En téléphone, la carte active est plus large que les deux aperçus ; les largeurs passent progressivement par les41images-clés du mouvement circulaire existant. La réduction des mouvements et les pauses d’interaction restent respectées. Ce raffinement attend une validation visuelle avant mise en ligne.
