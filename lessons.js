'use strict';
/* Leçons de l'Academy Allédjes. Chaque leçon : sections, exercice pratique, quiz de 3 questions. */
const LESSONS = [
  {
    slug: 'filmer-telephone', cat: 'Vidéo', emoji: '🎬', level: 'Débutant', min: 10,
    title: 'Filmer avec son téléphone',
    summary: 'Stabilité, lumière, cadrage et plans simples pour raconter une histoire.',
    sections: [
      { h: '1. Prépare ton téléphone', p: [
        'Nettoie l’objectif avec un coin de tissu propre : une lentille grasse donne une image floue et brillante, c’est la cause la plus fréquente de vidéos « moches ».',
        'Filme en mode paysage pour YouTube ou la télévision, en vertical (9:16) pour les Shorts et les réseaux. Choisis ton format avant de filmer et garde-le pour tous tes plans.',
        'Active la grille dans les réglages de l’appareil photo : elle t’aide à garder l’horizon droit et à placer ton sujet.'] },
      { h: '2. Stabilité et lumière', p: [
        'Tiens le téléphone à deux mains, coudes collés au corps, et marche en pliant légèrement les genoux. Pas de trépied ? Pose le téléphone contre un livre, un mur ou une bouteille.',
        'La lumière compte plus que la caméra. Place ton sujet face à une fenêtre ou à la lumière du jour, jamais dos à la lumière (il deviendrait une silhouette noire).',
        'Évite le zoom numérique : il dégrade l’image. Avance plutôt vers ton sujet.'] },
      { h: '3. Les trois plans de base', p: [
        'Plan large : montre le lieu et la situation. Plan moyen : montre la personne et son action. Gros plan : montre une émotion ou un détail important (mains, regard, objet).',
        'Une histoire de 30 secondes fonctionne très bien avec ces trois plans : un large pour poser le décor, un moyen pour l’action, un gros plan pour la fin.',
        'Filme chaque plan 5 à 8 secondes, même si tu n’en gardes que 3 : tu auras du choix au montage.'] },
      { h: '4. Le son', p: [
        'Un bon son sauve une image moyenne, l’inverse est faux. Rapproche-toi de la personne qui parle et évite les endroits bruyants (vent, moteurs, musique forte).',
        'Si tu ajoutes une musique, choisis-en une libre de droits ou crée la tienne, sinon ta vidéo peut être bloquée.'] },
    ],
    exercise: 'Filme une histoire de 30 secondes en 3 plans (large, moyen, gros plan) avec la lumière du jour. Publie-la avec le défi « Une histoire, 30 secondes ».',
    quiz: [
      { q: 'Où placer ton sujet par rapport à la lumière ?', o: ['Dos à la fenêtre', 'Face à la lumière du jour', 'Dans le noir total'], a: 1, why: 'Face à la lumière, le visage est bien éclairé. Dos à la lumière, il devient sombre.' },
      { q: 'Quel plan sert à montrer une émotion ?', o: ['Le plan large', 'Le gros plan', 'Le zoom numérique'], a: 1, why: 'Le gros plan rapproche le spectateur du visage ou du détail important.' },
      { q: 'Pourquoi éviter le zoom numérique ?', o: ['Il consomme la batterie', 'Il dégrade la qualité de l’image', 'Il est interdit'], a: 1, why: 'Il agrandit les pixels : l’image devient floue. Mieux vaut se rapprocher.' },
    ],
  },
  {
    slug: 'photo-composition', cat: 'Photo', emoji: '📸', level: 'Débutant', min: 8,
    title: 'Photo : lumière et composition',
    summary: 'Règle des tiers, lumière, angles et petites retouches pour des photos qui accrochent.',
    sections: [
      { h: '1. La règle des tiers', p: [
        'Imagine l’image découpée en 9 cases (3 colonnes, 3 lignes). Place ton sujet sur une des lignes ou à un croisement plutôt qu’au centre : la photo paraît plus vivante.',
        'Pour un paysage, place l’horizon sur la ligne du haut si le sol est intéressant, sur celle du bas si c’est le ciel.'] },
      { h: '2. La lumière', p: [
        'La meilleure lumière est celle du début de matinée et de la fin d’après-midi : elle est douce et dorée. En plein midi, les ombres sont dures sur les visages.',
        'Pour un portrait en plein soleil, cherche l’ombre d’un arbre ou d’un bâtiment : la peau est mieux rendue.',
        'Touche l’écran à l’endroit du sujet pour régler la mise au point, puis fais glisser le petit soleil pour éclaircir ou assombrir.'] },
      { h: '3. Angles et premier plan', p: [
        'Change de hauteur : accroupis-toi pour rendre un enfant ou un animal plus grand, monte sur un muret pour une vue d’ensemble.',
        'Utilise un premier plan (feuilles, objet, personne floue) pour donner de la profondeur. Cherche les lignes qui guident le regard : routes, murs, rivières.'] },
      { h: '4. Retouche légère', p: [
        'Moins, c’est mieux : corrige la luminosité, le contraste et éventuellement la chaleur des couleurs. Un filtre trop fort fait perdre le naturel.',
        'Dans Allédjes, l’éditeur photo te permet d’ajouter un filtre, du texte, des stickers ou un dessin avant de publier.'] },
    ],
    exercise: 'Prends 3 photos du même objet : une centrée, une avec la règle des tiers, une avec un angle bas. Compare, puis publie ta préférée avec le défi « La beauté du quotidien ».',
    quiz: [
      { q: 'Que signifie la règle des tiers ?', o: ['Prendre 3 photos du même sujet', 'Placer le sujet sur les lignes qui découpent l’image en 9 cases', 'Utiliser 3 filtres'], a: 1, why: 'Le sujet placé sur une ligne ou un croisement donne une image plus dynamique.' },
      { q: 'À quel moment la lumière est-elle la plus flatteuse ?', o: ['En plein midi', 'Début de matinée et fin d’après-midi', 'En pleine nuit'], a: 1, why: 'La lumière est basse, douce et dorée à ces moments-là.' },
      { q: 'Comment donner de la profondeur à une photo ?', o: ['Avec un premier plan', 'En zoomant au maximum', 'En l’éclaircissant'], a: 0, why: 'Un élément au premier plan crée plusieurs niveaux dans l’image.' },
    ],
  },
  {
    slug: 'affiche-efficace', cat: 'Design', emoji: '🎨', level: 'Débutant', min: 15,
    title: 'Créer une affiche efficace',
    summary: 'Hiérarchie visuelle, couleurs, typographie et message clair.',
    sections: [
      { h: '1. Un seul message', p: [
        'Avant de dessiner, réponds en une phrase : quoi, quand, où ? Une affiche qui dit trop de choses n’en fait passer aucune.',
        'Écris d’abord le texte essentiel : titre, date, lieu, comment participer. Tout le reste est secondaire.'] },
      { h: '2. La hiérarchie visuelle', p: [
        'Le regard va d’abord vers ce qui est le plus grand, le plus contrasté et le plus isolé. Fais du titre l’élément n°1, de la date et du lieu l’élément n°2, des détails l’élément n°3.',
        'Utilise trois tailles de texte maximum. Plus grand = plus important.',
        'Laisse du vide autour des éléments : l’espace blanc est un outil, pas du gaspillage.'] },
      { h: '3. Couleurs et lisibilité', p: [
        'Choisis deux couleurs principales et une couleur d’accent pour ce qui doit ressortir (la date, un bouton, un prix).',
        'Le texte doit contraster fortement avec le fond : clair sur fond sombre ou sombre sur fond clair. Évite le jaune sur blanc et le texte posé sur une photo chargée sans voile sombre.',
        'Teste en réduisant l’affiche à la taille d’un timbre : si tu lis encore le titre, c’est gagné.'] },
      { h: '4. Typographie', p: [
        'Deux polices maximum : une pour les titres, une pour le texte. Les polices très décoratives sont à réserver au titre.',
        'Aligne tes textes (tous à gauche ou tous centrés). Les alignements mélangés donnent une impression de désordre.'] },
    ],
    exercise: 'Crée une affiche verticale pour un événement imaginaire de ton quartier (tournoi, concert, nettoyage). Vérifie la règle du timbre, puis publie-la avec le défi « Mon affiche idéale ».',
    quiz: [
      { q: 'Combien de tailles de texte au maximum sur une affiche simple ?', o: ['Une seule', 'Trois', 'Au moins dix'], a: 1, why: 'Titre, infos importantes, détails : trois niveaux suffisent pour une hiérarchie claire.' },
      { q: 'Quelle combinaison est la moins lisible ?', o: ['Texte blanc sur fond bleu foncé', 'Texte noir sur fond jaune', 'Texte jaune sur fond blanc'], a: 2, why: 'Le jaune sur blanc manque de contraste.' },
      { q: 'À quoi sert l’espace vide ?', o: ['À remplir plus tard', 'À faire respirer le message et guider le regard', 'À économiser l’encre'], a: 1, why: 'Il isole les éléments importants et rend l’affiche plus claire.' },
    ],
  },
  {
    slug: 'programmation-bases', cat: 'Code', emoji: '💻', level: 'Débutant', min: 15,
    title: 'Premiers pas en programmation',
    summary: 'Variables, conditions, boucles et fonctions : la logique commune à tous les langages.',
    sections: [
      { h: '1. Un programme, c’est une recette', p: [
        'Un programme est une suite d’instructions que l’ordinateur exécute dans l’ordre, sans rien deviner. Comme une recette : si tu oublies une étape, le résultat est raté.',
        'Pour tester sans rien installer, ouvre ton navigateur, fais clic droit > Inspecter > onglet Console (sur ordinateur), ou utilise un éditeur en ligne gratuit comme jsfiddle.net ou jsbin.com sur téléphone.'] },
      { h: '2. Les variables', p: [
        'Une variable est une boîte avec une étiquette qui contient une valeur. En JavaScript :  let prenom = "Awa";  let age = 17;',
        'Tu peux changer la valeur plus tard :  age = age + 1;  Les textes s’écrivent entre guillemets, les nombres sans.',
        'Choisis des noms clairs : « scoreJoueur » est mieux que « x ».'] },
      { h: '3. Les conditions', p: [
        'Une condition permet de décider : si quelque chose est vrai, fais ceci, sinon fais cela.',
        'Exemple :  if (age >= 15) { console.log("Bienvenue sur Allédjes"); } else { console.log("Reviens plus tard"); }',
        'Les comparaisons courantes : ===  (égal), !== (différent), >, <, >=, <=. Pour combiner : && (et), || (ou).'] },
      { h: '4. Les boucles et les fonctions', p: [
        'Une boucle répète une action. Exemple :  for (let i = 1; i <= 5; i++) { console.log("Tour " + i); }  affiche 5 lignes.',
        'Une fonction est une recette réutilisable : function saluer(nom) { return "Salut " + nom; }  puis  saluer("Awa")  donne « Salut Awa ».',
        'Quand ton code est long, découpe-le en petites fonctions qui font chacune une seule chose.'] },
      { h: '5. Quand ça ne marche pas', p: [
        'C’est normal : même les professionnels passent leur temps à corriger des erreurs. Lis le message d’erreur en entier, il indique souvent la ligne du problème.',
        'Teste ton code petit morceau par petit morceau, et affiche des valeurs avec console.log pour voir ce qui se passe.'] },
    ],
    exercise: 'Écris un programme qui demande l’âge d’une personne (une variable), affiche « majeur » ou « mineur » (condition) puis compte de 1 à 10 (boucle). Montre ton résultat dans une publication.',
    quiz: [
      { q: 'Que fait  let score = 10;  ?', o: ['Crée une variable nommée score qui vaut 10', 'Affiche 10 à l’écran', 'Répète 10 fois une action'], a: 0, why: 'let déclare une variable, ici avec la valeur 10.' },
      { q: 'Quelle instruction permet de répéter une action plusieurs fois ?', o: ['if', 'for', 'let'], a: 1, why: 'for (ou while) crée une boucle.' },
      { q: 'Si  age = 12 , que donne  age >= 15  ?', o: ['true (vrai)', 'false (faux)', '15'], a: 1, why: '12 n’est pas supérieur ou égal à 15, donc la condition est fausse.' },
    ],
  },
  {
    slug: 'ecrire-scenario', cat: 'Écriture', emoji: '✍️', level: 'Débutant', min: 8,
    title: 'Écrire un bon scénario',
    summary: 'Personnage, objectif, obstacle et conclusion : les bases d’une histoire.',
    sections: [
      { h: '1. Un personnage qui veut quelque chose', p: [
        'Une histoire commence quand un personnage veut quelque chose de précis : gagner un match, retrouver un objet, réussir un examen, convaincre quelqu’un.',
        'Donne-lui un défaut ou une peur : un héros parfait n’émeut personne.'] },
      { h: '2. L’obstacle', p: [
        'Sans obstacle, il n’y a pas d’histoire. Le chemin vers l’objectif doit être difficile : un adversaire, le temps qui manque, un doute intérieur.',
        'Augmente la difficulté étape par étape : les petits problèmes d’abord, le plus gros vers la fin.'] },
      { h: '3. La structure en 5 scènes', p: [
        '1) Présenter le personnage et son quotidien. 2) Un événement bouscule tout (le déclic). 3) Il tente et échoue. 4) Il trouve une idée, de l’aide ou du courage. 5) La résolution : il réussit, ou il change.',
        'Pour une vidéo courte, une scène peut durer 5 secondes. Écris chaque scène en une phrase avant de filmer.'] },
      { h: '4. Montrer plutôt que dire', p: [
        'Au lieu de faire dire « il est triste », montre-le : il laisse son repas, il regarde par la fenêtre.',
        'Écris les dialogues courts, comme on parle vraiment, et relis-les à voix haute.'] },
    ],
    exercise: 'Écris ton scénario en 5 phrases (une par scène) pour une vidéo de 30 secondes. Poste-le en texte pour avoir des retours de la communauté.',
    quiz: [
      { q: 'Que faut-il pour qu’une histoire démarre vraiment ?', o: ['Un décor magnifique', 'Un personnage qui veut quelque chose', 'Beaucoup de personnages'], a: 1, why: 'Le désir du personnage crée l’action et l’intérêt.' },
      { q: 'Pourquoi un obstacle est-il indispensable ?', o: ['Il rend l’histoire plus longue', 'Sans difficulté, il n’y a pas de tension ni de progression', 'Il est obligatoire par la loi'], a: 1, why: 'L’obstacle crée la tension qui donne envie de connaître la suite.' },
      { q: 'Que veut dire « montrer plutôt que dire » ?', o: ['Utiliser plus d’images que de texte', 'Faire comprendre par des actions plutôt que par des explications', 'Parler plus fort'], a: 1, why: 'Les actions et détails concrets sont plus forts que les explications.' },
    ],
  },
  {
    slug: 'musique-voix-son', cat: 'Musique', emoji: '🎤', level: 'Débutant', min: 12,
    title: 'Enregistrer sa voix et créer un morceau',
    summary: 'Bien enregistrer au téléphone, structurer une chanson ou un slam, et partager ton son.',
    sections: [
      { h: '1. Un bon enregistrement commence par le lieu', p: [
        'Choisis une pièce calme et pas trop vide : les murs nus créent de l’écho. Une chambre avec lit, rideaux et vêtements absorbe le son. Éteins ventilateurs et télévision.',
        'Tiens le micro du téléphone (en bas) à 15–20 cm de ta bouche, légèrement sur le côté pour éviter le souffle sur les « p » et les « b ».'] },
      { h: '2. Chauffe ta voix', p: [
        'Bois de l’eau, fais quelques exercices de respiration (inspire 4 secondes, souffle 6 secondes) et des « brrr » avec les lèvres.',
        'Chante ou parle debout, le dos droit : la voix sort mieux.'] },
      { h: '3. Structure d’un morceau', p: [
        'La forme la plus courante : intro, couplet 1, refrain, couplet 2, refrain, pont (une variation), refrain final.',
        'Le refrain est la partie que les gens retiennent : court, simple, avec une phrase forte répétée. Les couplets racontent, le refrain résume.',
        'Écris sur ce que tu connais vraiment : ton quartier, ta famille, tes rêves. L’authenticité touche plus que la copie d’un style.'] },
      { h: '4. Rythme et instrumental', p: [
        'Tape le rythme avec les mains ou sur une table, enregistre-le : tu as déjà une base. Garde un tempo régulier en comptant 1-2-3-4.',
        'Pour un instrumental, utilise tes propres sons ou des musiques libres de droits. Utiliser la musique d’un autre sans autorisation peut faire supprimer ton contenu.'] },
      { h: '5. Partager ton son sur Allédjes', p: [
        'Dans « Créer », choisis « Enregistrer » pour enregistrer directement, ou « Fichier » pour envoyer un morceau de ton téléphone (mp3, m4a, wav…, 25 Mo maximum).',
        'Ajoute quelques mots pour dire de quoi parle ton son : les commentaires t’aideront à progresser.'] },
    ],
    exercise: 'Écris un refrain de 4 lignes sur ton quartier, enregistre-le (30 secondes) et partage-le avec le défi « Ma voix, mon son ».',
    quiz: [
      { q: 'Quelle pièce donne généralement le meilleur son ?', o: ['Une pièce vide carrelée', 'Une chambre avec lit et rideaux', 'Dehors près de la route'], a: 1, why: 'Les tissus absorbent l’écho et les bruits parasites.' },
      { q: 'Quelle partie d’une chanson est la plus facile à retenir ?', o: ['Le refrain', 'L’intro', 'Le second couplet'], a: 0, why: 'Le refrain est court et répété.' },
      { q: 'À quelle distance placer le micro du téléphone ?', o: ['Collé à la bouche', 'Environ 15–20 cm', 'À 2 mètres'], a: 1, why: 'Trop près : saturation et souffle. Trop loin : son faible et écho.' },
    ],
  },
];
