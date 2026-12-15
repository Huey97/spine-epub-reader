<p align="center"><img src="https://raw.githubusercontent.com/Huey97/spine-epub-reader/main/media/icon.png" width="52" height="52" alt=""></p>

<h1 align="center">Spine EPUB Reader</h1>

<p align="center">
  Lisez vos EPUB techniques à côté de votre code. Recherchez un exemple, copiez tout le bloc ou conservez un extrait avec sa source, puis revenez au passage que vous lisiez.
</p>

<p align="center">
  <a href="https://marketplace.visualstudio.com/items?itemName=spine-local.spine-epub-reader">Installer dans VS Code</a> · <a href="https://github.com/Huey97/spine-epub-reader/releases/latest">Télécharger le VSIX</a> · <a href="#pourquoi-spine">Pourquoi Spine</a> · <a href="#lecture">Lecture</a> ·
  <a href="#développement">Développement</a>
</p>

<p align="center">
  <a href="https://github.com/Huey97/spine-epub-reader/blob/main/README.md" lang="en">English</a> ·
  <a href="https://github.com/Huey97/spine-epub-reader/blob/main/README_zh.md" lang="zh-CN">简体中文</a> ·
  <a href="https://github.com/Huey97/spine-epub-reader/blob/main/README_ja.md" lang="ja">日本語</a> ·
  <a href="https://github.com/Huey97/spine-epub-reader/blob/main/README_ko.md" lang="ko">한국어</a> ·
  <strong lang="fr">Français</strong> ·
  <a href="https://github.com/Huey97/spine-epub-reader/blob/main/README_de.md" lang="de">Deutsch</a>
</p>

<p align="center">
  <picture>
    <source media="(prefers-color-scheme: dark) and (prefers-reduced-motion: no-preference)" srcset="https://raw.githubusercontent.com/Huey97/spine-epub-reader/main/docs/reader-dark.webp">
    <source media="(prefers-color-scheme: dark)" srcset="https://raw.githubusercontent.com/Huey97/spine-epub-reader/main/docs/reader-dark.png">
    <source media="(prefers-reduced-motion: no-preference)" srcset="https://raw.githubusercontent.com/Huey97/spine-epub-reader/main/docs/reader-demo.webp">
    <img src="https://raw.githubusercontent.com/Huey97/spine-epub-reader/main/docs/reader.png" width="896" alt="Spine affiche dans VS Code la liste des chapitres et un exemple SQL tiré de Database Field Notes">
  </picture>
</p>

<p align="center"><sub>Captures de VS Code en taille originale · <a href="https://raw.githubusercontent.com/Huey97/spine-epub-reader/main/docs/reader.png">Light Modern</a> · <a href="https://raw.githubusercontent.com/Huey97/spine-epub-reader/main/docs/reader-dark.png">Dark Modern</a> · <a href="https://raw.githubusercontent.com/Huey97/spine-epub-reader/main/docs/reader-demo.webp">Voir la démo</a></sub></p>

## Pourquoi Spine

- **Du livre à l’éditeur.** Copiez un exemple préformaté en un clic. Sélectionnez un passage pour l’enregistrer dans les signets ou le copier au format Markdown avec le titre du livre et le chapitre.
- **Environ 240 Kio à télécharger et des chapitres préchargés au fil de la lecture.** Lorsque vous approchez du bord d’une page, Spine prépare les chapitres voisins et garde une petite quantité de contenu en mémoire dans le lecteur.
- **Parcourez les pages numérisées en faisant défiler le texte.** Lors de notre test sur un chapitre de 541 pages, Spine a décodé toutes les pages en conservant au maximum cinq images à la fois dans le document.
- **Conçu pour les ouvrages techniques.** Sélectionnez et copiez le texte d’origine. Un léger espace visuel sépare les caractères chinois ou japonais des lettres latines et des chiffres. Les blocs de code et les tableaux trop larges défilent horizontalement dans la page. Spine prend en charge les polices intégrées, les annotations ruby avec recherche, le japonais en écriture verticale et les formules MathML 3, avec leurs délimiteurs et leurs séparateurs.
- **Recherchez dans tout le livre.** Avec Ctrl/Cmd+F, les résultats s’affichent au fur et à mesure de la recherche dans les chapitres. Ouvrez un résultat pour surligner les mots correspondants dans le livre. Accédez à une page par son repère dans l’édition imprimée, affichez l’aperçu d’une note de bas de page ou revenez au paragraphe en cours. Ctrl/Cmd+Maj+F ouvre toujours la recherche dans l’espace de travail de VS Code.
- **Lisez hors ligne et conservez vos données localement.** L’hôte d’extensions conserve la position de lecture, les signets et les réglages typographiques. Spine ne collecte aucune donnée de télémétrie.

## Installation

Utilisez **VS Code 1.106 ou une version ultérieure** avec un hôte d’extensions Node.js. Installez Spine depuis le [Visual Studio Marketplace](https://marketplace.visualstudio.com/items?itemName=spine-local.spine-epub-reader). Pour une installation manuelle à partir d’un VSIX, suivez les étapes ci-dessous.

1. Téléchargez `spine-epub-reader-*.vsix` depuis les [versions publiées sur GitHub](https://github.com/Huey97/spine-epub-reader/releases/latest).
2. Dans la palette de commandes, lancez **Extensions : Installer à partir de VSIX…** et sélectionnez le fichier.
3. Ouvrez un fichier `.epub` depuis l’Explorateur ou lancez **Spine EPUB Reader : Ouvrir un EPUB…**.

Une fois l’extension installée, la commande **Spine EPUB Reader : Ouvrir le guide** affiche ce document dans la langue d’affichage de VS Code. Vous pouvez le consulter en anglais, en chinois simplifié, en japonais, en coréen, en français et en allemand.

Si une autre extension ouvre les EPUB par défaut, choisissez **Ouvrir avec Spine EPUB Reader** dans l’Explorateur ou **Rouvrir l’éditeur avec… → Spine EPUB Reader** depuis l’onglet du livre. Pour ouvrir les EPUB avec Spine par défaut, ajoutez ce bloc aux paramètres de VS Code.

```json
{
  "workbench.editorAssociations": {
    "*.epub": "spine-epub.reader"
  }
}
```

## Langues et systèmes d’écriture

- **Chinois, japonais et coréen.** Lisez des textes en chinois simplifié ou traditionnel, en coréen et en japonais. Le japonais peut s’afficher à l’horizontale ou à la verticale, avec les annotations ruby. Dans un passage en chinois ou en japonais, un léger espace visuel sépare les lettres latines et les chiffres du reste du texte.
- **Écritures latine, cyrillique et grecque.** Testées avec l’anglais, le français, l’allemand, l’espagnol, le portugais, le vietnamien, le turc, le gallois, le maori, le swahili, le russe, l’ukrainien et le grec.
- **Écritures de droite à gauche et autres systèmes d’écriture.** Testés avec l’arabe, l’hébreu, le persan et l’ourdou, ainsi qu’avec les écritures utilisées pour le bengali, le hindi, le népalais, le tamoul, le thaï, le lao, le khmer, le birman, l’amharique, le géorgien, l’arménien, le cherokee et l’inuktitut.

La recherche et la copie conservent les caractères d’origine. Spine utilise les polices intégrées à l’EPUB ou disponibles sur votre système. L’interface du lecteur est disponible en anglais et en chinois simplifié. [Couverture linguistique et tests des polices](docs/testing.md#多语言正文)

## Mesures de performance

Mesures effectuées avec VS Code 1.106.3 sur une machine Linux x64, à partir d’un **EPUB de 74,3 Mio contenant 72 chapitres illustrés**.

| Lecteur | De l’ouverture rapide (Quick Open) au décodage de la première illustration |
| --- | ---: |
| **Spine 0.6.0** | **363 ms** |
| Zovo EPUB Viewer | 575 ms |
| Office Viewer | 3 022 ms |

Sur 10 changements de chapitre dans Spine, le délai jusqu’au décodage de l’image était de **116 ms en médiane et de 151 ms au 95ᵉ centile (P95)**. Le test de la première illustration a été exécuté une fois par lecteur, avec des profils VS Code distincts sur la même machine. [Protocole et résultats des tests](docs/testing.md#060-性能对照)

Zovo a décodé la couverture le plus rapidement sur les trois petits livres de test DAISY. Chaque livre a été ouvert cinq fois dans chaque lecteur. Selon le livre, le temps médian jusqu’au décodage de la couverture allait de **286 à 311 ms** pour Zovo, de **307 à 321 ms** pour Spine et de **660 à 699 ms** pour Office Viewer. [Livres de test publics et mesures](docs/testing.md#daisy-公开样书复测)

Lors d’un test distinct sous Node.js avec l’EPUB illustré, le premier lot de résultats de recherche est apparu en **0,2 ms en médiane** et la recherche intégrale a pris **13,7 ms en médiane** sur 12 exécutions. Ces mesures portent sur le moteur EPUB. [Script de mesure](https://github.com/Huey97/spine-epub-reader/blob/main/scripts/measure.mjs)

## Lecture

- **Copier un exemple en entier.** Dans un livre à mise en page adaptable, survolez un bloc `pre` et cliquez sur l’icône de copie. Vous pouvez aussi placer le focus sur le bloc, sans sélectionner de texte, et appuyer sur Ctrl/Cmd+C. Même les lignes hors écran sont copiées.
- **Garder la source dans vos notes.** Sélectionnez jusqu’à 2 000 caractères dans le texte à mise en page adaptable. **Save excerpt** utilise l’un des 100 signets disponibles par livre. **Copy Markdown** copie le passage sans l’enregistrer. Une sélection dans un bloc préformaté devient un bloc de code Markdown. Ouvrez un extrait pour surligner le passage d’origine. Si la correspondance ne peut pas être vérifiée, Spine revient à la position enregistrée.
- **Revenir après une recherche.** Parcourez plusieurs résultats d’une même recherche, puis cliquez une seule fois sur la flèche courbe en bas de page pour retrouver votre paragraphe de départ.
- **Donnez toute la place au livre.** Cliquez sur l’icône à quatre coins en haut à droite pour masquer la barre d’outils, le volet latéral et le pied de page. Échap les rétablit au même passage. Ctrl/Cmd+F permet de chercher dans le livre même en mode concentration.
- **Accédez à un passage et revenez à votre point de départ.** Cliquez sur la progression en bas de la fenêtre. Saisissez le numéro du chapitre et le pourcentage souhaité dans ce chapitre, ou le numéro de la page numérisée dans le chapitre. La flèche courbe vous ramène au passage précédent. Cliquez sur une page numérisée pour l’agrandir.
- **Repérez-vous dans le livre.** Si la table des matières (Contents) est fermée au départ, Spine crée la liste des chapitres et le menu des pages imprimées à sa première ouverture. Filtrez les tables des matières longues en gardant les titres de niveau supérieur. Les numéros de page imprimés qui se répètent sont distingués par leur libellé. Si un lien pointe vers un exemple replié, Spine le déplie et affiche le passage visé.
- **Faites de la place dans un éditeur fractionné.** Dans un volet étroit, fermez la barre latérale à l’aide de son bouton de fermeture ou en cliquant dans la page.
- **Consultez une note et poursuivez votre lecture.** Ouvrez les notes de bas de page signalées et suivez les renvois vers d’autres notes directement dans le texte. Enregistrez jusqu’à 100 signets par livre et copiez-les en Markdown, regroupés par chapitre. À la prochaine session, reprenez au dernier paragraphe lu.
- **Gardez votre place quand vous redimensionnez l’éditeur.** Si vous agrandissez l’éditeur en hauteur, vous pouvez atteindre la fin du chapitre avant que le paragraphe en cours n’arrive en haut du volet. Spine mémorise ce paragraphe pour le prochain redimensionnement ou rechargement de l’onglet.
- **Retrouvez votre recherche.** Quand VS Code recharge l’onglet EPUB ouvert, votre requête reste dans le champ de recherche. Une recherche déjà lancée reprend dès que le panneau **Search** s’affiche.
- **Examinez une illustration dans un éditeur fractionné.** Sélectionnez **Enlarge** à côté d’une image bitmap intégrée pour voir sa légende et l’agrandir. Pour un schéma transparent, choisissez un fond clair ou sombre avec **Background**. Placez le focus sur la vue de l’image avec Tab, déplacez-vous dans l’image à l’aide des flèches, puis appuyez sur Échap pour revenir à la page.
- **Réglez la typographie.** Conservez la mise en forme du livre ou utilisez **Appearance → Text font** pour choisir une police avec empattement, sans empattement ou déjà installée. Réglez séparément le thème, la taille du texte et l’interligne.
- **Choisissez un fond confortable pour la lecture.** Les thèmes Light et Sepia appliquent leurs propres couleurs de texte et de lien aux légendes peu contrastées, tout en préservant la typographie du livre.
- **Lisez les passages sur fond dégradé en mode sombre.** Le thème Dark et les thèmes à contraste élevé préservent la lisibilité du texte et des liens sur les dégradés définis par l’éditeur du livre. Les dégradés propres aux images, les images intégrées et les pages à mise en page fixe gardent leur style d’origine.

| Action | Raccourci |
| --- | --- |
| Rechercher du texte dans le livre | **Ctrl+F** ou **Cmd+F**. Le champ de recherche reprend la sélection de texte dans la page ou dans une note de bas de page. |
| Parcourir les résultats depuis le champ de recherche | **Entrée** ou **Maj+Entrée** quand les résultats s’affichent |
| Accéder à l’ouverture rapide ou à la palette de commandes de VS Code depuis le livre | **Ctrl/Cmd+P** ou **Ctrl/Cmd+Maj+P** |
| Passer à la page précédente ou suivante | Poursuivez le défilement au-delà du haut ou du bas de la page, ou appuyez sur **←** ou **→** si le focus est dans le texte |
| Faire défiler au clavier | **Page suivante** ou **Espace** pour descendre. **Page précédente** ou **Maj+Espace** pour remonter. Au bord de la page, appuyez une nouvelle fois pour continuer. |
| Fermer l’illustration, la note de bas de page, le panneau d’apparence ou la barre latérale en cours d’utilisation | **Échap** |

Si un chapitre figure plusieurs fois dans l’ordre de lecture de l’EPUB, Spine conserve la progression et les signets séparément pour chaque occurrence. Les liens du livre mènent à la première occurrence dans l’ordre de lecture principal.

Spine lit d’abord l’index du livre, puis charge les chapitres et leurs ressources à la demande. Il ouvre les fichiers **EPUB 2 et 3 sans DRM** jusqu’à **1 024 Mio (1 Gio)** sur disque. La limite reste de **160 Mio** sur les systèmes de fichiers virtuels qui transmettent le fichier entier à l’hôte d’extensions. Les chapitres se lisent en défilement et le zoom est disponible pour les mises en page fixes simples à une page. Pour les chapitres ordinaires, les ressources intégrées sont limitées à **20 Mio**. Le bouton **View illustration** ouvre individuellement les images matricielles locales au-delà de cette limite. Dans les chapitres simples composés uniquement de grandes images verticales ou presque carrées, Spine peut les charger au fil du défilement si elles sont au moins trois et que leurs dimensions sont indiquées. Leur rang dans le chapitre peut différer du numéro de page imprimé. Chaque image est limitée à **12 Mio**. Spine ne propose pas de reconnaissance de caractères (OCR). La pagination, l’affichage en double page, l’audio, la vidéo et les Media Overlays sont hors du périmètre actuel.

À l’approche du bord de la page, Spine prépare le chapitre voisin. Un geste de défilement continu dans le même sens sur le pavé tactile fait passer au plus un chapitre. Pour reprendre à la fin de la page précédente, franchissez le bord en défilant en sens inverse. En cas d’échec du chargement, réessayez depuis le volet de lecture ou passez à la page suivante.

Les livres s’ouvrent en lecture seule. L’hôte d’extensions de VS Code conserve la progression, les signets et les préférences d’apparence. Spine bloque les scripts du livre et les contenus distants intégrés. Si vous activez un lien externe HTTP ou HTTPS, il s’ouvre dans votre navigateur. L’extension ne collecte aucune donnée de télémétrie.

## Comparaison avec d’autres lecteurs VS Code

[**Office Viewer 4.2.3**](https://marketplace.visualstudio.com/items?itemName=cweijan.vscode-office) ouvre de nombreux formats de documents et mémorise la progression de lecture dans les EPUB. Spine charge les chapitres à la demande et a décodé plus rapidement la première illustration de l’EPUB lors du test ci-dessus.

[**Zovo EPUB Viewer**](https://marketplace.visualstudio.com/items?itemName=zovo.zovo-epub-reader) propose la lecture page par page, le défilement et l’affichage sur deux colonnes. Il permet de prévisualiser les notes de bas de page et de parcourir les résultats de recherche au clavier. Spine préserve les feuilles de style CSS du livre, les polices intégrées et les SVG en ligne. Il redimensionne les mises en page fixes d’une seule page pour les adapter à la taille du volet d’édition.

[**VSRead**](https://marketplace.visualstudio.com/items?itemName=vsread.vsread) propose une bibliothèque, une lecture page par page et un historique de lecture. Dans Spine, vous pouvez sélectionner le texte d’origine, faire défiler les blocs de code et les tableaux larges horizontalement dans la page, puis reprendre au dernier paragraphe lu.

[**renkun EPUB Reader**](https://marketplace.visualstudio.com/items?itemName=renkun.reader) offre un accès rapide au clavier, une bibliothèque et des réglages de police propres au lecteur. Spine ouvre les EPUB dans les onglets de VS Code. La recherche dans l’espace de travail reste accessible, et le lecteur utilise les thèmes à contraste élevé de l’éditeur.

[**Book Reader**](https://marketplace.visualstudio.com/items?itemName=lindacong.vscode-book-reader) propose le surlignage, la prise de notes, des outils pour les images et la lecture à voix haute. Dans Spine, retrouvez une référence technique en consultant les résultats au fur et à mesure de la recherche ou en suivant un lien vers la page correspondante dans l’édition imprimée.

[**PDF & EPUB Book Reader**](https://marketplace.visualstudio.com/items?itemName=MilanGarmora.pdf-epub-book-reader) propose une bibliothèque au sein de l’espace de travail et exporte les annotations et les signets en Markdown. Spine affiche les résultats à mesure que la recherche avance dans le livre et copie les signets en Markdown en les regroupant par chapitre.

### Comparaison avec les lecteurs de bureau

[**calibre**](https://manual.calibre-ebook.com/viewer.html) permet de gérer une bibliothèque, de lire page par page ou en défilement continu, de surligner du texte et de lancer la lecture à voix haute. Avec Spine, lisez un ouvrage technique au format EPUB à côté de votre code en gardant vos raccourcis habituels.

[**Thorium Reader**](https://www.edrlab.org/software/thorium-reader/) propose une lecture accessible des EPUB, la synchronisation du texte et de l’audio (Media Overlays), les annotations et les catalogues de bibliothèques. Spine garde le fichier EPUB local ouvert dans un onglet de l’éditeur et mémorise votre paragraphe quand vous passez au code ou au terminal.

[**Foliate**](https://github.com/johnfactotum/foliate/releases) propose une typographie soignée, des gestes pour tourner les pages, des annotations et la lecture à voix haute. Spine affiche le code et les tableaux larges dans l’éditeur, ouvre l’aperçu des notes de bas de page dans le texte et copie les signets regroupés par chapitre.

[Sources du comparatif, problèmes signalés et notes de mise en œuvre](docs/research.md)

Dans quatre cas choisis dans la suite de tests EPUB du W3C, Spine et Office Viewer ont affiché des formules MathML, des SVG intégrés, des polices WOFF2 et une image dont la source était une URL de données. Zovo a réussi les cas de test MathML et URL de données. [Cas de test et observations](docs/testing.md#w3c-epub-公开用例)

## Retours et contributions

Aidez-nous à faire de Spine le lecteur EPUB de référence dans VS Code. Dites-nous ce qui vous plaît, signalez un problème, suggérez une fonctionnalité ou ouvrez une pull request. Une capture d’écran, les étapes pour reproduire le problème ou un petit fichier EPUB que vous pouvez partager nous aident à faire de votre retour un cas de test. [Donner votre avis](https://github.com/Huey97/spine-epub-reader/issues/new/choose) · [Contribuer](#développement) · [Feuille de route](https://github.com/Huey97/spine-epub-reader/blob/main/docs/roadmap.md)

## Développement

La compilation et la création du paquet d’installation nécessitent Node.js **22.2 ou une version ultérieure**.

```sh
npm ci
npm run build
code --extensionDevelopmentPath="$PWD"
```

Exécutez `npm run package` pour créer un VSIX dans `release/`.

Lancez `npm test` pour tester l’analyseur EPUB et l’hôte d’extensions. Pour tester la Webview, installez Chromium avec `npx playwright-core install chromium`, puis lancez `npm run test:ui`.

- [Tests et mesures de performance](docs/testing.md)
- [Comparatif des lecteurs EPUB](docs/research.md)
- [Publication sur le Marketplace](docs/publishing.md)

Les petits fichiers EPUB générés avec `test/fixtures.mjs` aident à reproduire les problèmes de mise en forme liés aux styles intégrés par les éditeurs.

[Licence MIT](https://github.com/Huey97/spine-epub-reader/blob/main/LICENSE) · [Mentions relatives aux composants tiers](THIRD_PARTY_NOTICES.md)
