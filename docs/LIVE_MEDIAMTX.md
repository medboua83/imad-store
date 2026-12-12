# Vidéo de boutique avec MediaMTX

MediaMTX est une option de déploiement, désactivée par défaut, pour la régie Live Shopping.
Les anciennes sessions conservent YouTube ; aucune vidéo historique n’est remplacée.
Le changement de source est permis avant le démarrage du live uniquement.
Une source MediaMTX n’accepte ni URL arbitraire, ni identifiant YouTube, ni clé de diffusion.

## Première installation privée

Les fichiers `ops/mediamtx` constituent un déploiement accompagné, pas un installateur SaaS.
Sur un VPS Linux x86_64, examiner puis lancer `python3 ops/mediamtx/install-local.py` en root.
La version officielle 1.22.1 est épinglée avec son SHA-256 ; sa licence MIT reste dans `/opt/imad-mediamtx/LICENSE`.
L’installation refuse un dossier existant et les ports déjà utilisés. Elle ne modifie aucune boutique, base,
configuration Nginx ou règle de pare-feu. Elle ne redémarre pas le VPS.

Le service fonctionne sous un utilisateur sans connexion interactive, sans accès aux fichiers des boutiques,
avec 512 Mo de mémoire et un cœur au maximum. L’enregistrement et le transcodage sont désactivés.
Tous les ports et toutes les autorisations sont initialement limités à la boucle locale ; le service n’est pas
activé au démarrage. Une installation privée ne prouve pas qu’OBS ou les spectateurs peuvent se connecter.

## Activation Internet séparée

Avant activation : sauvegarder les configurations et la boutique cible, vérifier DNS/TLS, faire approuver
l’exposition HTTPS du flux et du port WebRTC 8189 UDP/TCP, puis préparer une clé propre à cette seule boutique.
Ne pas copier une clé d’une autre boutique ni exposer l’API, les métriques, RTSP ou un endpoint RTMP sans TLS.

Le modèle public utilise un utilisateur pouvant uniquement publier sur `imad-demo`, un lecteur public limité
à ce chemin et 50 lectures simultanées maximum. Un deuxième producteur ne peut pas remplacer le premier.
Ces limites sont des garde-fous initiaux, pas une capacité certifiée pour 50 spectateurs.

Rendre `mediamtx-public.yml.template` dans un dossier privé : adresse IP publique vérifiée et empreinte
SHA-256 encodée en Base64 d’un secret aléatoire de haute entropie. Conserver le secret séparément avec droits 600.
Le jeton OBS est `imad-demo:SECRET`, jamais le hash. Le hash et le secret restent hors Git, captures et rapports.
La création et la remise de ce secret sont une étape d’administration personnelle, pas un champ de la régie.

Inclure le modèle Nginx dans le seul serveur HTTPS de la boutique cible, valider `nginx -t` puis recharger.
La suppression du préfixe et la réécriture des en-têtes Location sont nécessaires pour WHIP/WHEP.
Ne pas appliquer la configuration d’exemple à la boutique de production pendant une recette de démonstration.
Le profil réseau du seul service MediaMTX doit autoriser le trafic WebRTC ; conserver les autres restrictions.

Après la migration additive `20261212180000_live_mediamtx` et publication du code testé sur la boutique cible,
son profil privé peut activer :

```dotenv
IMAD_LIVE_MEDIAMTX_ENABLED=true
IMAD_LIVE_MEDIAMTX_PATH=imad-demo
```

La régie affiche alors « Serveur vidéo du magasin (MediaMTX) » et l’adresse WHIP sur sa propre origine HTTPS.
Les spectateurs ne reçoivent ni jeton de diffusion ni URL d’administration.

## OBS Windows et live vertical

Dans un profil OBS distinct du profil YouTube : service **WHIP**, adresse HTTPS indiquée par la régie,
champ **Bearer Token** contenant le jeton privé. Utiliser H.264 sans B-frames et audio Opus pour WebRTC.
Commencer en vertical 720 × 1280, 30 images/s, 2,5 à 4 Mbit/s ; ajuster après mesure du réseau.
Le profil YouTube AAC du premier kit n’est pas directement une preuve de compatibilité WHIP.

Sélectionner les produits, créer le live, démarrer la vidéo dans OBS et vérifier sa lecture avant
de démarrer l’affichage des produits dans la régie. Terminer les deux séparément.
La vidéo démarre au clic du visiteur, conserve ses contrôles et reste montée lors d’un changement de produit.
Le passage à Terminé retire le lecteur du site ; le serveur doit également recevoir l’arrêt OBS.

## Vérifications et retour arrière

Tester une publication autorisée, un jeton incorrect, un second producteur, un chemin étranger,
la lecture réelle avec image et son, une reconnexion et l’arrêt. Mesurer CPU, mémoire, débit,
erreurs et latence depuis les appareils et réseaux destinés aux clients. WebRTC peut échouer sur
certains réseaux restreints ; aucun serveur TURN ni garantie de latence n’est inclus dans ce lot.

Tester aussi les produits A/B sans reconnexion vidéo, le checkout épinglé, l’absence de doublon,
les stocks/paiements inchangés hors commandes fictives isolées et la compatibilité YouTube historique.
L’émulation mobile ne remplace pas un téléphone physique ; une mire synthétique ne valide pas la caméra OBS.

Pour revenir en arrière, terminer le live MediaMTX, préparer une nouvelle session YouTube, remettre le profil
vidéo désactivé et retirer la seule route Nginx MediaMTX après vérification. Arrêter le service si inutilisé.
Ne pas supprimer les historiques ni la colonne additive. Restaurer une sauvegarde sur un environnement isolé.
Les sauvegardes automatiques existantes restent dans leur état choisi par l’exploitant.

Références : [MediaMTX](https://mediamtx.org/docs/kickoff/introduction),
[authentification OBS](https://mediamtx.org/docs/features/authentication),
[proxy en sous-dossier](https://mediamtx.org/docs/features/expose-the-server-in-a-subfolder),
[compatibilité WebRTC](https://mediamtx.org/docs/features/webrtc-specific-features).
