# Portfolio Maëlle Bilzic : mise en ligne et mode d'emploi

Ce guide vous emmène du dossier du site jusqu'à **maellebilzic.fr** en HTTPS, puis vous montre comment tout modifier vous-même, sans toucher au code. Comptez environ une heure la première fois, attente DNS comprise.

## Ce qu'il faut retenir

- **Hébergement : GitHub Pages.** Gratuit, HTTPS automatique, mise à jour du site environ une minute après chaque modification.
- **Espace de modification : Pages CMS** (app.pagescms.org). Une interface visuelle en ligne pour ajouter, réordonner, masquer ou supprimer des projets, remplacer les vidéos et changer les textes.
- **Formulaire de contact : Web3Forms.** Les messages arrivent dans votre boîte mail. Gratuit jusqu'à 250 messages par mois.
- **Seul coût : le nom de domaine**, à acheter chez un registrar (OVHcloud, Gandi, Infomaniak…), généralement autour d'une dizaine d'euros par an pour un .fr ou un .com.
- **Vidéos principales longues : Vimeo ou YouTube** (en « non répertorié » si vous voulez). Il suffit de coller le lien dans la fiche du projet. Les fichiers MP4 envoyés directement doivent rester sous 25 Mo.

## Le contenu du dossier

| Élément | Rôle | Faut-il y toucher ? |
|---|---|---|
| index.html | La page unique du site | Non |
| assets/css/style.css | Le style : couleurs, typographie, mise en page | Non (sauf pour changer les couleurs, voir la fin du guide) |
| assets/js/main.js | Les animations et interactions | Non |
| assets/js/hero3d.js et vendor/ | Les objets 3D de l'accueil (bibliothèque three.js) | Non |
| assets/brand/ | Logo, monogramme et planche d'identité | Pour réutiliser votre logo ailleurs |
| assets/fonts/ | Les polices des 4 univers, hébergées avec le site | Non |
| assets/media/ | Vos vidéos, miniatures et photos | Via l'espace de modification |
| content/projects.json | Vos projets vidéo (galerie de carrés) | Via l'espace de modification |
| content/photos.json | Votre galerie photo (bande « Index photo ») | Via l'espace de modification |
| content/site.json | Vos textes, e-mail, réseaux sociaux | Via l'espace de modification |
| .pages.yml | La configuration des formulaires de l'espace de modification | Non |

**Chaque univers a sa propre mise en page**, pas seulement ses couleurs, comme sur la référence :

| Univers | Objet au centre | Ce qui change aussi |
|---|---|---|
| 01 Studio | Lunettes de soleil enveloppantes en métal, branches ajourées, le showreel dans les verres fumés | Annotations reliées par des traits, carte, coins de viseur, curseur carré transparent |
| 02 Plan | Un nuage de points bleus qui se transforme en vague d'un objet de cinéma à l'autre (caméra, bobine, clap, projecteur, fauteuil de réalisateur) | Papier millimétré, panneaux « Instruction », « Interactivité » et « Global » animés, curseur en croix avec coordonnées, projets en tableau aligné |
| 03 Cyber | Vinyle vert translucide, volutes de mousse et fumée bordeaux mêlées, sorti de sa pochette photo (roche moussue et lys bordeaux sous un faisceau de lumière) et de sa pochette intérieure olive à tracklist circulaire | Palette olive et mousse, anneaux d'interface, cadres biseautés, ticket à code-barres, curseur rond, projets en miroir |
| 04 Salle obscure | Appareil reflex argentique photoréaliste (modélisé et rendu dans Blender sous 61 angles, dossier `assets/brand/appareil/` (planches `photos-0` à `photos-7`, et `mouvements.webp` qui donne le mouvement entre deux angles pour une rotation continue)), avec son ombre au sol | Posemètre dont la vitesse suit la lumière du showreel, réglages d'exposition (ouverture, vitesse, ISO, focale), annotations ambrées, projets en grande grille sombre |

Le passage d'un univers à l'autre se fait par une grille de carrés qui recouvre puis dévoile la page, pendant que les textes se recomposent. L'objet tourne seul ; on peut aussi le faire tourner en le glissant.

**Au survol de l'objet lui-même** (et seulement là), le curseur devient une petite mire et quelques carrés de verre apparaissent près de lui, s'éclairent puis s'effacent doucement, en laissant voir le showreel. Au repos, rien n'apparaît : l'objet reste bien visible. Les traits des annotations sont accrochés à des points de l'objet et suivent sa rotation. **Au clic**, un carré s'ouvre jusqu'au grand rectangle du showreel, avec un bouton pour le son et « × Revenir à l'objet ». Si un navigateur ne sait pas afficher la 3D, le showreel s'affiche directement à plat.

**Polices.** Les titres utilisent TeX Gyre Heros (équivalent libre de Neue Haas Grotesk, la police de la référence) et les petits textes Azeret Mono (proche de PP Neue Montreal Mono). Votre nom en haut à droite est écrit comme le « SUTÉRA » de la référence. Les polices exactes de sutera.ch sont payantes : si vous achetez leurs licences (Neue Haas Grotesk chez Monotype, PP Neue Montreal Mono chez Pangram Pangram), il suffit de déposer les fichiers dans `assets/fonts/` et de changer les deux noms en tête de `assets/css/style.css`.

**Identité visuelle.** Dans l'esprit de votre référence : une photo de champ sous un ciel couvert, une roche moussue qui flotte avec un lys bordeaux, éclairée par un faisceau tombé du ciel ; votre nom en grosse linéale serrée, comme une photocopie floue et granuleuse, avec un petit emblème rond « mb » au-dessus ; une tracklist (vos projets) en cercle ; une pochette intérieure olive ; un disque vert translucide où des volutes vert mousse se mêlent à une fumée bordeaux. Le dossier `assets/brand/` contient la photo (`champ.jpg`, et `champ-dos.jpg` pour le dos), le logotype (`logo-liquide.png` clair, `logo-liquide-sombre.png` foncé), le monogramme « MB » dans les deux versions, la matière du disque et la planche d'identité. Sur le site, le vinyle et ses pochettes reprennent exactement les visuels de la planche (`pochette-avant.jpg`, `pochette-dos.jpg`, `pochette-interieure.jpg`, `etiquette.jpg`). Attention : la tracklist imprimée sur ces visuels ne suit pas vos projets ; si vous choisissez une autre « Photo de l'identité » dans l'espace de modification, les pochettes sont redessinées automatiquement avec votre photo et la liste à jour. Le logotype est composé en Archivo Black (police libre), retravaillé en effet photocopie. 

**Mettre votre propre photo (recommandé).** La photo de démonstration est fabriquée par ordinateur. Dans **Textes et coordonnées > Photo de l'identité**, envoyez une de vos photos, carrée de préférence : elle habille aussitôt la pochette, le dos et l'étiquette du vinyle. Pour votre propre logo, utilisez **Textes et coordonnées > Logo**.

**Vrais modèles 3D (facultatif).** Dans **Textes et coordonnées > Modèles 3D**, vous pouvez déposer un fichier `.glb` par univers (par exemple des lunettes ou un appareil photo achetés sur une banque de modèles 3D). Il remplace l'objet dessiné, centré et mis à l'échelle automatiquement.

Les projets actuellement en ligne (« Marée basse », « Velours »…) et leurs vidéos abstraites sont des **exemples** pour la démonstration : remplacez-les par les vôtres.

## Étape 1 : mettre le site en ligne avec GitHub Pages (15 minutes)

1. Créez un compte gratuit sur **github.com**. Votre nom d'utilisateur apparaîtra dans l'adresse provisoire du site, par exemple maellebilzic.github.io.
2. Cliquez sur **+** en haut à droite, puis **New repository**. Nommez-le `portfolio`, laissez-le en **Public** (obligatoire pour GitHub Pages gratuit), puis **Create repository**.
3. Sur la page du dépôt, cliquez sur **uploading an existing file**. Ouvrez le dossier du site sur votre ordinateur, sélectionnez **tout son contenu** (pas le dossier lui-même) et glissez-le dans la fenêtre. Cliquez sur **Commit changes**.
   - **Attention aux fichiers cachés** : `.pages.yml` commence par un point et est invisible par défaut. Sur Mac, appuyez sur **Cmd + Maj + .** dans le Finder pour les afficher. Sur Windows, cochez **Affichage > Éléments masqués**. Vérifiez qu'il apparaît bien dans la liste des fichiers du dépôt après l'envoi.
   - GitHub accepte au maximum 100 fichiers par envoi et 25 Mo par fichier depuis le navigateur. Si besoin, envoyez le dossier `assets` en deux fois.
4. Allez dans **Settings > Pages**. Dans **Build and deployment**, choisissez **Deploy from a branch**, puis la branche **main** et le dossier **/ (root)**. Cliquez sur **Save**.
5. Patientez une à deux minutes et rechargez la page : l'adresse du site s'affiche, du type `https://votre-nom.github.io/portfolio/`. Ouvrez-la pour vérifier que tout fonctionne.

## Étape 2 : brancher votre nom de domaine en HTTPS

### Acheter le domaine

Achetez **maellebilzic.fr** (et éventuellement **maellebilzic.com**) chez le registrar de votre choix, par exemple OVHcloud, Gandi ou Infomaniak. Vous n'avez besoin d'aucune option d'hébergement ni d'adresse mail incluse pour le site.

### Régler la zone DNS chez le registrar

Dans l'espace client du registrar, ouvrez la **zone DNS** du domaine. Supprimez les éventuels enregistrements A ou CNAME créés par défaut pour la racine et pour `www` (souvent une page « parking »), puis ajoutez ceux-ci :

| Type | Nom / sous-domaine | Valeur |
|---|---|---|
| A | (vide ou @) | 185.199.108.153 |
| A | (vide ou @) | 185.199.109.153 |
| A | (vide ou @) | 185.199.110.153 |
| A | (vide ou @) | 185.199.111.153 |
| CNAME | www | votre-nom.github.io. |

Remplacez `votre-nom` par votre nom d'utilisateur GitHub. Ne touchez pas aux enregistrements **MX** si vous avez une adresse mail sur ce domaine.

### Déclarer le domaine dans GitHub

1. Dans le dépôt, retournez dans **Settings > Pages**.
2. Dans **Custom domain**, saisissez `maellebilzic.fr` et cliquez sur **Save**. GitHub crée automatiquement un fichier `CNAME` dans le dépôt : ne le supprimez pas.
3. Attendez que la vérification DNS passe au vert. Cela prend de quelques minutes à quelques heures selon le registrar.
4. Cochez **Enforce HTTPS**. Le certificat peut mettre jusqu'à 24 heures à être prêt : si la case est grisée, revenez plus tard. Ensuite, le cadenas s'affiche et `www.maellebilzic.fr` redirige vers `maellebilzic.fr`.

**Si vous avez acheté le .fr et le .com** : choisissez l'un des deux comme adresse principale dans GitHub, puis activez chez le registrar une **redirection web permanente (301)** de l'autre domaine vers l'adresse principale.

**Conseil de sécurité** : dans les paramètres de votre compte GitHub (**Settings > Pages**, au niveau du compte et non du dépôt), vous pouvez **vérifier votre domaine**. Cela empêche quiconque de l'utiliser sur un autre site GitHub.

## Étape 3 : l'espace de modification (Pages CMS)

### Se connecter

1. Allez sur **app.pagescms.org** et cliquez sur **Sign in with GitHub**.
2. Autorisez l'application à accéder au dépôt `portfolio` quand elle le demande.
3. Choisissez le dépôt. Le menu de gauche affiche **Projets**, **Textes et coordonnées** et la bibliothèque de **médias**.

Gardez cette adresse dans vos favoris : c'est votre back-office.

### Ajouter un projet

1. Ouvrez **Projets** et cliquez sur le bouton d'ajout en bas de la liste.
2. Remplissez **Titre**, **Catégorie** et **Année**, et si vous le souhaitez une **Courte description**.
3. **Vidéo de prévisualisation** : envoyez un MP4 court et muet (voir les réglages conseillés plus bas). C'est l'extrait qui se lance au survol du carré.
4. **Miniature** : une image JPG. Elle teinte légèrement le carré au repos et s'affiche pendant le chargement de la vidéo.
5. **Vidéo principale** : collez le lien Vimeo ou YouTube dans **Lien de la vidéo principale**, ou envoyez un fichier MP4 de moins de 25 Mo dans **Fichier de la vidéo principale**. Si les deux sont remplis, le lien est prioritaire.
6. Cliquez sur **Save**. Le site est mis à jour en une à deux minutes.

### Galerie photo (bande « Index photo »)

Ouvrez **Galerie photo (index)** dans le menu de gauche. Ajoutez une photo par fiche, réordonnez-les en les faisant glisser. Sur le site, les photos défilent en bande verticale en noir et blanc, reprennent leurs couleurs au survol, et un clic les affiche en grand, sans texte. On passe à la suivante avec les flèches, le clavier ou en balayant sur téléphone. Le champ « Description pour l'accessibilité » n'apparaît jamais à l'écran.

### Réorganiser, masquer, supprimer

- **Réordonner** : l'ordre de la liste est l'ordre de la galerie. Déplacez une fiche pour changer sa place. La composition asymétrique (tailles et décalages des carrés) se recalcule automatiquement selon la position.
- **Imposer un format** : le champ **Format du carré** permet de forcer paysage, carré ou portrait pour un projet.
- **Masquer temporairement** : cochez **Masquer ce projet**. Il disparaît du site sans être supprimé.
- **Supprimer** : supprimez la fiche dans la liste. Pensez aussi à supprimer ses fichiers dans les médias pour garder le dépôt léger.

### Textes, coordonnées et réseaux

Dans **Textes et coordonnées**, vous modifiez votre nom (en haut à droite), la liste **Ce que je fais** (un domaine par ligne : Clip musical, Court-métrage, Publicité, Événementiel, Photographie…), le titre de la galerie photo, la grande phrase d'accueil, la présentation, le **showreel** de l'accueil (un MP4 muet de 10 à 20 secondes), les **4 annotations** reliées au showreel, l'encadré « à propos », la ville affichée avec l'heure, le titre et l'introduction de la galerie, les textes du panneau Contact, votre e-mail et votre téléphone, la liste des réseaux sociaux (nom affiché + lien, autant que vous voulez) et les textes de référencement Google.

## Étape 4 : recevoir les messages du formulaire (5 minutes)

1. Allez sur **web3forms.com**, saisissez votre adresse e-mail professionnelle et demandez une clé d'accès (« Access Key »). Elle arrive par e-mail.
2. Dans Pages CMS, ouvrez **Textes et coordonnées > Contact** et collez-la dans **Clé Web3Forms**. Enregistrez.
3. Testez le formulaire sur le site : le message doit arriver dans votre boîte, avec l'adresse du visiteur en réponse directe.

Cette clé est faite pour être visible dans le site : elle permet seulement d'envoyer des messages vers votre adresse. Tant qu'aucune clé n'est renseignée, le bouton **Envoyer** ouvre la messagerie du visiteur avec le message prérempli, pour qu'aucune demande ne soit perdue.

## Préparer vos vidéos

| Fichier | Réglages conseillés |
|---|---|
| Showreel de l'accueil | MP4 H.264, 10 à 20 secondes, sans son, 1280 px de large, moins de 8 Mo |
| Prévisualisation (survol) | MP4 H.264, 5 à 8 secondes, sans son, 720 px de large, moins de 3 Mo |
| Vidéo principale en fichier | MP4 H.264 + AAC, 1080p, moins de 25 Mo (sinon Vimeo ou YouTube) |
| Miniature | JPG, environ 1200 px de large, moins de 300 Ko |
| Photos de la galerie | JPG, 2000 px sur le grand côté, moins de 800 Ko chacune |

Le logiciel gratuit **HandBrake** permet d'exporter ces formats : préréglage « Fast 720p30 », piste audio désactivée et durée limitée pour les prévisualisations. Choisissez des extraits sans texte et avec du mouvement : ce sont eux qui donnent vie à la galerie.

Sur Vimeo, pensez à autoriser l'intégration de la vidéo sur votre domaine dans ses paramètres de confidentialité.

## Bon à savoir

- **Lien direct vers un projet** : chaque projet a sa propre adresse, par exemple `maellebilzic.fr/#maree-basse`. Pratique pour envoyer un film précis à un client.
- **Deux façons d'ouvrir un projet vidéo** : les carrés transparents de la galerie, et la liste en bas de la galerie. La bande « Index photo » est réservée aux photos.
- **Sur téléphone**, l'extrait du carré le plus visible se lance tout seul pendant le défilement, et un toucher ouvre le projet, vidéo en premier.
- **Raccourcis clavier** dans la fenêtre projet : flèches gauche et droite pour passer d'un projet à l'autre, Échap pour fermer.
- **Accessibilité** : la galerie se parcourt au clavier, et les animations sont réduites si le visiteur l'a demandé dans les réglages de son appareil.
- **Sauvegarde** : chaque modification est enregistrée dans l'historique du dépôt GitHub. Vous pouvez toujours revenir à une version précédente d'un fichier.
- **Changer les couleurs d'un univers** : chaque univers a son bloc de variables au début de `assets/css/style.css` (`--bg` pour le fond, `--ink` pour le texte, `--accent`, etc.). Vous pouvez éditer ce fichier directement sur GitHub avec l'icône crayon.
- **Ne pas ouvrir index.html en double-cliquant** sur votre ordinateur : le navigateur bloque alors le chargement des projets. Le site fonctionne une fois en ligne.
