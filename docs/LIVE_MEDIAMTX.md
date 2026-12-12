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
Quand la régie est en direct et que le flux OBS est connecté, la page publique démarre automatiquement en sourdine, y compris pour les visiteurs arrivés avant le signal. Le bouton « تفعيل الصوت » active le son. Si la lecture automatique est bloquée, utiliser la commande de lecture. Les contrôles restent disponibles et un changement de produit conserve le lecteur. YouTube demande toujours un clic avant tout chargement externe.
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

## Clé privée dans la régie (gestion accompagnée)

Le panneau « Connexion OBS et clé de diffusion » affiche l’adresse WHIP à copier et une clé masquée. La clé n’est jamais chargée par les lectures ordinaires du catalogue, du live ou de sa configuration. L’administrateur confirme son mot de passe et, si elle est activée, sa MFA pour l’afficher pendant 60 secondes. Elle disparaît aussi au changement de visibilité, à la déconnexion et au départ de la régie ; une copie volontaire dans le presse-papiers reste sous le contrôle de l’utilisateur. Les collaborateurs peuvent préparer les produits, mais pas afficher ou régénérer la clé.

La régénération nécessite une confirmation explicite de la coupure OBS, le mot de passe, la MFA éventuelle, la révision actuelle et un identifiant d’opération. Elle ne renvoie pas automatiquement le nouveau secret. Le gestionnaire local crée d’abord une copie age chiffrée de récupération, remplace le hash MediaMTX et le fichier privé, puis redémarre le seul service vidéo. L’ancienne clé et les connexions existantes sont invalidées. Une réponse perdue ne provoque pas de deuxième rotation pour la même opération ; une révision dépassée est refusée. En cas d’échec du rechargement, les fichiers précédents sont rétablis. Un journal privé permet de reprendre une interruption entre les écritures.

Les consultations et demandes de rotation sont journalisées dans AccessEvent, sans mot de passe, code MFA ou clé. Aucun identifiant de publication n’apparaît dans les réponses publiques. Aucun changement de schéma n’est requis.

### Installation distincte de l’application

Le serveur web ne reçoit pas le droit de lire `/etc/imad-mediamtx` et ne lance pas systemctl. Un petit service root séparé expose uniquement `status`, `reveal` et `rotate` sur un socket Unix ; UID du processus web vérifié par le noyau, chemin de flux fixé au déploiement, aucun port TCP ni commande arbitraire. Le profil marchand contient seulement `IMAD_LIVE_KEY_SOCKET`, jamais le secret. Les profils d’autres boutiques restent sans ce socket et ne gagnent aucun accès. Chaque futur magasin doit avoir son propre UID, socket, fichiers privés, service vidéo et clé ; ce mécanisme n’accorde aucun accès global au portail opérateur.

`ops/mediamtx/install-demo-key-broker.py` est volontairement limité à la démo déjà configurée. Sans argument, il vérifie les prérequis sans installer ; `--apply` est une opération séparée à autoriser après examen. Il ne régénère pas la clé existante. Ne pas l’utiliser pour une autre boutique ni pour la production. Le modèle systemd et le gestionnaire sont inclus au kit. La sauvegarde de récupération est sur le VPS : son transfert chiffré hors serveur reste une opération distincte.

### Affichage vertical

Pour MediaMTX, le lecteur occupe toute la zone vidéo. Le cadrage entier 9:16 est conservé et le même flux alimente un fond flouté qui remplit les bandes, sans seconde connexion réseau. Le bouton « Remplir » recadre volontairement l’image ; « Voir en entier » rétablit le cadrage original sans reconnecter le direct. La pause et la fin arrêtent aussi le fond. Une source YouTube externe n’est jamais inspectée ou modifiée par cette adaptation.

## Lectures en direct

Pour chaque boutique, définir `IMAD_LIVE_MEDIAMTX_API_PORT` dans son profil serveur avec le port de contrôle local de son instance MediaMTX. Par exemple, utiliser `9997` si le service de cette boutique écoute sur `127.0.0.1:9997`. Conserver l’API sur la boucle locale, sans accès public. Ne pas renseigner le port vidéo WebRTC. Vérifier que le chemin configuré correspond au flux du marchand.

Lors d’une session Live Shopping MediaMTX en direct, la régie et la page publique affichent le nombre de connexions de lecture établies ayant reçu des paquets du serveur. Le compteur inclut les lecteurs directs et les aperçus connectés au même flux. Il exclut la source OBS et les connexions en cours de négociation. Une personne peut ouvrir plusieurs lecteurs. Une vidéo en pause peut rester connectée. Le chiffre ne prouve pas que les images sont fluides.

La lecture du serveur est mutualisée pendant deux secondes. La requête demande au maximum 1 000 sessions WebRTC par instance, émetteurs compris. Une réponse partielle est traitée comme indisponible pour éviter de sous-estimer l’audience. Les pages visibles se mettent à jour en quelques secondes. Sans diffusion connectée, le compteur vaut zéro. Si les mesures sont indisponibles ou incomplètes, la régie affiche « — » et le badge public disparaît. La page reçoit le total et la présence du signal, sans données individuelles. Si la détection est indisponible, le lecteur essaie directement le flux. Une sonde HEAD attend les premiers segments HLS pendant quelques secondes sans créer de session de lecture. Les pages actives avec consentement restent un indicateur distinct dans la régie. Aucun comptage YouTube ou Instagram n’est déduit de cette mesure.

### Diffusion verticale adaptative (optionnelle)

OBS continue de publier en WHIP vers le chemin habituel. La régie utilise le lien de contrôle WebRTC. Le lecteur public ouvre HLS automatiquement, uniquement si le serveur annonce le mode adaptatif. Les navigateurs compatibles HLS natif gèrent le débit automatiquement. Les autres utilisent hls.js, avec un choix Auto, 360p ou 540p. En cas d’échec ou de démarrage trop lent, le lecteur essaie WebRTC. Le produit change au rythme de la régie. Le décalage vidéo peut atteindre plusieurs secondes. Annoncer la référence et vérifier la sélection avant commande.

1. Préparer une instance par boutique avec ses propres ports locaux. Les exemples de services et de routage concernent exclusivement la démo. Ne pas les installer sur un relais actif. Sauvegarder la configuration et la version courante.
2. Dans le fichier privé MediaMTX, remplacer uniquement la ligne qui désactive RTSP par les trois lignes ci-dessous. Garder les règles de publication, le chemin et le mot de passe existants. Le port 18554 ne doit écouter que sur la boucle locale. Ne jamais publier les ports de contrôle.

```yaml
rtsp: true
rtspAddress: 127.0.0.1:18554
rtspTransports: [tcp]
```

3. Installer FFmpeg avec libx264 et AAC. Le service isolé donné dans `ops/mediamtx/imad-hls-demo.service` utilise Node et `adaptive.cjs`, avec un plafond de 512 Mio et un cœur. Le chemin absolu du convertisseur peut être défini via FFMPEG_BIN. Le relais ne lance qu’un encodeur par source prête. Segments temporaires d’une seconde dans le répertoire d’exécution, fenêtre de huit segments, sans enregistrement long terme.
4. Insérer le bloc `nginx-hls-demo.conf` uniquement dans le site HTTPS de démonstration. Vérifier la configuration avant rechargement. Contrôler que le flux reste inaccessible hors diffusion et que /readers reste privé. Le lecteur n’utilise ni CDN externe ni clé de publication.
5. Une fois le service testé, ajouter au profil privé de la démo IMAD_LIVE_MEDIAMTX_API_PORT=9997 et IMAD_LIVE_HLS_PORT=18988. Relancer uniquement cette boutique. Pour revenir à WebRTC, retirer IMAD_LIVE_HLS_PORT puis relancer la boutique avant de désactiver le relais HLS.

Le compteur additionne les lectures WebRTC et les sessions HLS ayant reçu un segment au cours des dix dernières secondes. Une session de lecture HLS utilise un identifiant aléatoire temporaire en mémoire, sans cookie, adresse IP conservée ni lien client. Changer de qualité conserve la session. Les sessions inactives expirent après environ une minute. Après un changement de protocole, les deux lectures peuvent se chevaucher durant dix secondes. Si une mesure est indisponible, aucun total partiel n’est publié. Le plafond de 5 000 sessions temporaires est une limite mémoire, sans garantie de débit. Les plafonds de lecteurs WebRTC/RTSP restent ceux du relais, distincts du nombre de spectateurs HLS.
