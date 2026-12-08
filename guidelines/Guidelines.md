# Guideline du projet NutriCare

## Public et problème

NutriCare est une web app pour les nutritionnistes du Bénin et leurs patients (obésité, diabète, hypertension, perte ou prise de poids).

Entre deux consultations, le nutritionniste ne sait pas si son patient suit le plan. Il suit ses patients par WhatsApp et dit que cela ne suffit pas. Le patient, lui, abandonne souvent : pas le temps de cuisiner, la famille mange autre chose, le budget, un aliment introuvable.

Besoin exprimé par une nutritionniste interrogée : « Il me manque un outil pour suivre les habitudes alimentaires, les difficultés et les progrès de mes patients entre deux consultations afin d'ajuster mes conseils. »

## Ce que l'enquête nous a appris

Source : questionnaire en ligne auprès de nutritionnistes, octobre 2026, complété par des entretiens. Le fichier exporté contient 1 réponse complète. Les entretiens menés par l'équipe ont donné des réponses proches.

- Suivi actuel : WhatsApp seulement, jugé insuffisant.
- Comment elle sait si le plan est suivi : le patient tient un journal alimentaire qu'elle consulte.
- Raisons d'abandon citées : la famille mange autre chose, le manque de temps pour cuisiner.
- Beaucoup de patients arrêtent le suivi avant la fin.
- Le plan est remis en PDF, avec toujours des aliments de remplacement.
- Le plus souvent, le patient cuisine lui-même.
- Craintes face à un outil : des erreurs de conseils, la confidentialité des données.
- Un résumé de l'avancement entre deux consultations : « très utile ».

Conséquences pour la conception :
- Les conseils viennent toujours du nutritionniste. L'app n'invente aucun repas et ne donne aucun conseil médical.
- La fiche patient résume trois choses : habitudes, difficultés, progrès.
- Le patient peut filtrer les options par temps de cuisine, et une option peut être marquée « pour toute la famille ».
- Le partage avec la personne qui cuisine reste possible, mais secondaire.

## Premier parcours à faire fonctionner

1. Le nutritionniste ouvre la fiche d'Awa et voit ses habitudes, ses difficultés et ses progrès.
2. Il modifie le plan : il ajoute une option de dîner commune à toute la famille, prête en 30 minutes, et publie.
3. Awa ouvre son accueil, touche « Mon dîner de ce soir ».
4. Elle voit les options du plan possibles avec ses filtres (aliments qu'elle a, budget, temps).
5. Elle choisit une option, voit ses portions fixées par le nutritionniste et confirme « Je l'ai préparé ».
6. La fiche du nutritionniste affiche aussitôt ce repas, et la barre de progrès de la semaine monte.

Résultat attendu : la boucle se ferme sous les yeux du jury, du plan du nutritionniste au repas du patient, puis au suivi du nutritionniste.

## Écrans

37 écrans. Chaque écran existe sur téléphone et sur ordinateur.

Commun : 1 Bienvenue et choix du rôle.

Nutritionniste (15) :
- Connexion : N1 Connexion, N1b Mot de passe oublié, N2 Création du compte.
- Patients : 9 Mes patients, 9b Aucun patient, 9c Renvoyer le lien, 9d Relancer sur WhatsApp, N3 Inscrire et inviter un patient.
- Suivi : 10 Fiche patient, 10b Ajouter une note, 10c Terminer le suivi, 11 Création du plan.
- Onglets et compte : 15 Plans (plans des patients et modèles), 16 Rendez-vous (agenda et résumé avant la consultation), 17 Profil et réglages.

Patient (21) :
- Entrée : A Code d'invitation, Ab Code invalide, B Confirmer son identité, C Code PIN, D Reconnexion, Db PIN incorrect, E Demander un lien.
- Repas : 2b Plan en préparation, 2 Accueil, 5 Options du repas, 3·4 Ce que j'ai, mon budget, mon temps (panneau), 5b Option de repli, 6 Détail et confirmation, 6b Ce qui a changé, 6c Repas enregistré, 6d Repas pas pris.
- Onglets et compte : 12 Mon plan, 13 Historique, 14 Profil et réglages (dont arrêter le partage avec le nutritionniste).
- Suivi : 7 Partager à la personne qui cuisine, 8 Point de la semaine.

La page « NutriCare · écrans » du fichier Figma Design est la référence de structure et de hiérarchie. Les sections 6 et 7 montrent tous les écrans dans l'autre format : le patient sur ordinateur (21 écrans) et le nutritionniste sur téléphone (16 écrans). Les maquettes sont dessinées à 390 px de large sur téléphone et 1440 px sur ordinateur. L'app est fluide : elle s'adapte à toute largeur. On la vérifie à 402 px (iPhone 17) et à 1512 px (MacBook Pro 14 pouces).

## Adaptation téléphone et ordinateur

L'app est disponible sur le web et en application. Chaque écran s'adapte à la largeur :
- Patient sur ordinateur (à partir de 1024 px) : barre du haut avec Accueil, Mon plan, Historique à la place de la barre du bas ; contenu sur deux colonnes, largeur maximale 1200 px ; sur l'écran des options, les filtres restent visibles à gauche au lieu du panneau qui monte ; les fenêtres s'ouvrent au centre ; le code PIN se tape au clavier dans 4 cases, sans pavé numérique à l'écran.
- Nutritionniste sur téléphone (moins de 768 px) : barre d'onglets en bas avec Patients, Plans, Rendez-vous, Profil à la place du menu latéral ; une seule colonne ; les tableaux deviennent des listes de cartes ; les fenêtres deviennent des panneaux qui montent du bas ; le bouton principal reste en bas de l'écran.
- Sur téléphone, marge de 24 px et zone sûre en haut et en bas de l'écran.

## Règles d'interface

- Interface en français, phrases courtes, vocabulaire simple.
- Patient : pensé d'abord pour le téléphone. Nutritionniste : pensé d'abord pour l'ordinateur. Les deux marchent sur les deux formats.
- Une action principale par écran, avec un libellé explicite.
- Visuel très léger : fond #F7F8F5, cartes blanches, vert foncé #14402F pour l'action, citron #CDEE86 pour ce qui est actif ou réussi, orange doux #FDEEDD pour les difficultés.
- Titres en Outfit, textes en Atkinson Hyperlegible Next.
- Photos de plats locaux, nettes. Les personnes représentées sont africaines.
- Photos fournies dans Make, à utiliser telles quelles : riz, haricots, tomate, oignon, legumes-feuilles, poisson, poulet, manioc (grille des aliments) ; option-1-plat, option-2-poisson-plantain, option-3-akassa (options du dîner) ; petit-dejeuner, collation, diner (repas de Mon plan). Option 1 sert aussi au déjeuner. Ne génère aucune autre image.
- Prix en francs CFA, écrits « 1 000 F ».

## Espacements et arrondis

- Une seule échelle : 4, 8, 12, 16, 20, 24, 32, 40, 48 px.
- Mobile : marges de 24 px. Ordinateur : contenu à 32 px des bords, 20 px entre les blocs, menu latéral de 248 px.
- Cartes : 24 px de marge intérieure, 12 à 16 px entre les éléments.
- Boutons : 56 px de haut. Principal : rond citron de 44 px avec l'icône, 12 px entre le rond et le libellé centré.
- Arrondis : 8, 12, 16, 24, 32 px ; pilule pour les boutons et les puces.

## Icônes

Dans le code, toutes les icônes viennent de lucide-react. Les maquettes utilisent Coolicons pour l'interface : on prend l'équivalent Lucide ci-dessous.
- Interface : arrow-left (retour), x (fermer), check (valider), sliders-horizontal (filtrer), search (rechercher), share-2 (partager), chevron-right (ouvrir), plus (ajouter), bell (notifications), lock (code PIN), message-circle (WhatsApp), phone (appeler), log-out (se déconnecter), info (information, alerte douce), arrow-right (continuer), delete (effacer un chiffre du code PIN), chart-column (point de la semaine).
- Navigation et marque : house (accueil), clock (historique, plan en préparation), users (patients), calendar (rendez-vous), leaf (logo NutriCare), user (profil).
- Nutrition : wallet (budget), shopping-basket (marché), cooking-pot (cuisiner), utensils (repas et plans), timer (temps), salad (légumes), wheat (féculents), fish (poisson), drumstick (viande), sunrise (matin), sun (midi), moon (soir), smile, meh, frown (ressenti), hand (portion).
- 24 px, trait de 2 px, bouts arrondis, une seule couleur par icône.

## Règles à conserver

- Aucun conseil médical, aucun calcul de calories.
- Toutes les options de repas viennent du plan du nutritionniste.
- Données fictives, marquées « DONNÉES DÉMO ».
- États à prévoir : plan pas encore publié, aucune option possible, repas changé, code oublié.
- Le patient accepte le partage de ses choix avec son nutritionniste avant d'entrer.
- Pas de tiret cadratin dans les textes.

## Données de démo

- Le bouton flottant « DONNÉES DÉMO » existe uniquement dans le prototype. Dans la vraie app, on entre seulement par l'écran 1 et la connexion.
- Nutritionniste : Dr Tokpo (dr.tokpo@cabinet.bj), connexion préremplie sur N1.
- Patients de démo (écran 9) :
  - Awa S. : active, objectif mieux manger, suivie depuis le 1er octobre, rendez-vous jeudi 5 novembre à 10 h, code TKP427. C'est la patiente du parcours de démo.
  - Koffi A. : actif mais inactif depuis 5 jours (dernier repas le samedi 24 octobre), objectif perte de poids, rendez-vous le 6 novembre à 9 h, plan publié à revoir. Il apparaît dans « À traiter » et dans la relance WhatsApp (9d).
  - Mariam D. : invitée (statut Invité), objectif prise de poids, rendez-vous le 12 novembre à 15 h, plan en brouillon sans option.
- Les chiffres de l'écran 9 et la fiche 10 se calculent depuis l'état partagé : repas confirmés (suivis ou changés) sur les repas attendus (4 par jour écoulé de la semaine, par patient actif), patients sans activité depuis 5 jours, difficulté la plus citée sur 7 jours.
- Difficultés d'Awa au départ : budget 2 fois (écran 5b) et 1 fois (point de la semaine du 25 octobre), temps 2 fois (5b et repas sauté), famille 1 fois, plus les raisons des repas changés. Point de la semaine du 25 octobre : ressenti moyen, 74 kg.
- Les demandes de lien de l'écran 9 viennent seulement de l'écran E du patient. « Renvoyer le lien » (9c) crée un nouveau code, qui remplace l'ancien.
- « Réinitialiser la démo » dans le panneau de démo remet toutes les données de départ et revient à l'écran 1.
- Plan du dîner, chaque option avec ses ingrédients et leur prix au marché :
  1. Riz, haricots et légumes feuilles, 30 min, pour toute la famille : riz 150 F, haricots 150 F, légumes feuilles 100 F, huile et oignon 300 F. Plat complet : 700 F.
  2. Poisson, plantain et salade, 30 min : poisson 600 F, plantain 300 F, tomate et oignon 100 F. Plat complet : 1 000 F.
  3. Akassa et sauce tomate au niébé, 40 min : akassa 400 F, niébé 250 F, tomate 350 F, poisson fumé 200 F. Plat complet : 1 200 F.
- Portions de l'option 1 : riz 1 poing, haricots 1 louche, légumes feuilles la moitié de l'assiette.
- Portions de l'option 2 : poisson la taille de la paume, plantain 1 poing, salade la moitié de l'assiette.
- Portions de l'option 3 : akassa 1 poing, sauce 1 louche.
- Autres repas du plan d'Awa (écran 12) :
  - petit déjeuner, 2 options : Bouillie de mil et akara (photo petit-dejeuner), Bouillie de maïs et œuf ; portions : bouillie 1 bol, akara 3 boules ;
  - déjeuner : les 3 options du dîner, mêmes ingrédients, prix et portions ;
  - collation, 1 option : Fruit de saison (photo collation) ; portion : 1 fruit.
- Filtres d'Awa : riz, haricots, légumes feuilles ; 1 000 F ; 30 min.
- Correspondance entre la grille « Ce que vous avez déjà » et les ingrédients du plan :
  - riz, haricots, légumes feuilles, poisson, tomate : l'ingrédient du même nom ;
  - « tomate et oignon » : déjà là seulement si tomate et oignon sont cochés tous les deux ;
  - « huile et oignon », plantain, akassa, niébé, poisson fumé : pas dans la grille, toujours à acheter (le niébé n'est pas les haricots, le poisson fumé n'est pas le poisson) ;
  - manioc et poulet : dans la grille, mais aucune option actuelle ne les utilise.
- Règle des options : une option est possible si le total des ingrédients qui manquent est inférieur ou égal au budget, et si son temps est inférieur ou égal au temps disponible. Côté nutritionniste, on affiche le prix du plat complet. Côté patient, on affiche ce qu'il reste à acheter. Avec les filtres d'Awa : option 1 possible (300 F à acheter), option 2 possible (1 000 F), option 3 masquée (1 200 F, au-dessus du budget).
- Si aucune option n'est possible, on montre l'option la plus proche (le moins à acheter), ce qu'il manque, et on enregistre une difficulté pour le nutritionniste.
- Progrès : repas suivis comme prévu 40 % (semaine du 12 oct.), puis 52 % (semaine du 19 oct.), puis la semaine en cours calculée (60 % au départ, 9 repas suivis sur 15).
- État de départ du plan d'Awa : brouillon, non publié, avec seulement les options 2 (Poisson, plantain et salade) et 3 (Akassa et sauce tomate au niébé). L'option 1 (Riz, haricots et légumes feuilles, 30 min, pour toute la famille) reste dans les données : c'est celle que Dr Tokpo ajoute pendant la démo, proposée préremplie dans le formulaire d'ajout. Tant que le plan n'est pas publié, Awa voit l'écran 2b (Plan en préparation).
