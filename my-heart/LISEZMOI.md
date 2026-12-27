# My heart

Adresse : https://shayma-et-bilal.github.io/my-heart/

Elle tape d'abord le code : à chaque chiffre, le cœur bat et une partie de ses mots s'allume. Au bon code, il descend à sa place. C'est un cœur écrit avec des « je t'aime » en 52 langues : elle pose son doigt dessus, et un film de 50 secondes commence.

1. La caméra plonge dans le cœur. Il devient celui d'une musaraigne : 1 500 battements par minute.
2. À chaque étape, un animal plus grand apparaît dessous, avec un cœur plus lent : colibri, hamster, lapin, chat, humain, éléphant, baleine bleue. La tour grandit, les nuages s'ouvrent.
3. La baleine ne bat que 2 fois par minute. Un seul battement, puis le silence : « Prochain battement dans 28 secondes ».
4. Une lumière quitte la lune et descend vers lui. Plus de 2 600 « je t'aime » la suivent et dessinent Qamary. Son cœur à lui passe de 77 à 4 303.
5. Le ciel devient rose : « Mon cœur quand je te vois ».

À la fin, c'est elle qui joue :
- approcher le doigt (ou la souris) de son cœur le fait accélérer, et on l'entend ;
- toucher l'écran fait partir des cœurs ;
- pincer, ou la molette, permet de visiter toute la tour ; le nom et le rythme de l'animal s'affichent ;
- « Zoomer » va lire les mots qui la dessinent.

## Changer quelque chose
Tous les textes sont dans `contenu.js`. Après une modification, change le numéro `?v=3` du fichier modifié dans `index.html` (`?v=4`, `?v=5`…), sinon un téléphone qui a déjà ouvert la page peut garder l'ancienne version pendant 10 minutes.

Pour figer le film à un instant : `index.html#t=20`, puis le code.

## Code
Les réglages sont tout en haut de `contenu.js` : `code` (des chiffres seulement), la phrase, l'indice et le message d'erreur. `code: ""` enlève cet écran. Le code est demandé à chaque ouverture.

Il cache la page, mais ce n'est pas une vraie protection : quelqu'un qui lit les fichiers du site ou du dépôt peut le trouver.

## Son
`sons/coeur.mp3` est une musique composée pour cette page, sans aucun échantillon. Ce n'est pas le son de la vidéo qui a donné l'idée : il appartient à son auteur.

La mélodie descend d'une note à chaque animal plus grand, et chaque cœur bat à la vitesse affichée. Pour mettre un autre fichier, change `son` dans `contenu.js` (`""` = pas de son). Le film et le son ont la même horloge : la baleine bat à 34 s, le ciel devient rose à 44 s.

## D'où viennent les chiffres
- Musaraigne étrusque : 1 511 battements par minute au maximum. C'est un record : au repos, la moyenne est d'environ 835. https://hal.sorbonne-universite.fr/hal-03172845/document
- Colibri : 1 200 en activité. https://www.audubon.org/news/hummingbird-hearts-beat-10-times-faster-yours
- Hamster 300 à 600, lapin 180 à 350, chat 120 à 140, éléphant 25 à 35, au repos. https://www.merckvetmanual.com/multimedia/table/resting-heart-rates
- Humain : 60 à 100 au repos. https://www.heart.org/en/health-topics/high-blood-pressure/the-facts-about-high-blood-pressure/all-about-heart-rate-pulse
- Baleine bleue : jusqu'à 2 pendant une plongée. https://news.stanford.edu/stories/2019/11/first-ever-recording-blue-whales-heart-rate
- 4 303 pour « Mon cœur », c'est de l'amour, pas de la médecine.

Les tailles sont stylisées, pour que tout le monde tienne dans la tour.

## Fichiers
- `coeur.js`, `coeur.css` : le film (WebGL2, sans bibliothèque).
- `verrou.js`, `verrou.css` : l'écran de code, le même que sur `/ma-paix/`.
- `mesures.js` : les mesures des dessins, rien à y modifier.
- `images/` : chaque animal est une planche grise (opacité, lumière, matière, veines), colorée en direct. `lien.jpg` est l'aperçu du lien, `fin.jpg` s'affiche si le téléphone est trop ancien pour le film.

## Crédits
- Silhouettes de départ, PhyloPic (https://www.phylopic.org), domaine public ou CC0 : musaraigne (Inessa Voet), colibri (Andy Wilson), lapin (Ferran Sayol), éléphant (Steven Traver), baleine bleue. Le pelage, la peau, les veines et la lumière sont faits pour cette page. Le chat et le hamster sont dessinés pour cette page.
- Lui : à partir d'une silhouette CC0 d'Openclipart (329190). Elle : dessinée pour cette page.
- Lune : NASA's Scientific Visualization Studio, CGI Moon Kit, https://svs.gsfc.nasa.gov/4720
- Traductions vérifiées sur https://en.wiktionary.org/wiki/I_love_you
