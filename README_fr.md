<p align="center"><img src="https://raw.githubusercontent.com/Huey97/spine-epub-reader/main/media/icon.png" width="52" height="52" alt=""></p>

<h1 align="center">Spine EPUB Reader</h1>

<p align="center">
  Lisez des EPUB techniques dans VS Code. Recherchez dans tout le livre, consultez les notes de bas de page sur place et reprenez au dernier paragraphe lu.
</p>

<p align="center">
  <a href="https://github.com/Huey97/spine-epub-reader/releases/latest">Télécharger le VSIX</a> · <a href="#pourquoi-spine">Pourquoi Spine</a> · <a href="#lecture">Lecture</a> ·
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
    <img src="https://raw.githubusercontent.com/Huey97/spine-epub-reader/main/docs/reader.png" width="896" alt="Spine dans VS Code avec la liste des chapitres et un exemple SQL du livre Database Field Notes">
  </picture>
</p>

<p align="center"><sub>Captures de VS Code en taille réelle · <a href="https://raw.githubusercontent.com/Huey97/spine-epub-reader/main/docs/reader.png">Light Modern</a> · <a href="https://raw.githubusercontent.com/Huey97/spine-epub-reader/main/docs/reader-dark.png">Dark Modern</a> · <a href="https://raw.githubusercontent.com/Huey97/spine-epub-reader/main/docs/reader-demo.webp">Voir la démo</a></sub></p>

## Pourquoi Spine

- **Environ 200 Kio à télécharger, avec des chapitres préparés à mesure que vous défilez.** Spine prépare les chapitres voisins à l’approche du bord de la page et conserve une petite réserve dans le lecteur.
- **Conçu pour les ouvrages techniques.** Sélectionnez et copiez le texte original. Un léger espace visuel sépare le texte chinois ou japonais des lettres latines et des chiffres. Le code et les tableaux larges défilent dans la page. Spine prend en charge les polices incorporées, la recherche dans les annotations ruby, le texte japonais vertical et les formules MathML 3 en conservant leurs délimiteurs et séparateurs.
- **Recherchez d’un chapitre à l’autre.** Ctrl/Cmd+F affiche les résultats à mesure que les chapitres sont parcourus. Ouvrez un résultat pour mettre en surbrillance les mots correspondants dans le livre. Accédez à une page par son libellé imprimé, prévisualisez une note de bas de page ou revenez à votre paragraphe. Ctrl/Cmd+Maj+F reste le raccourci de recherche dans l’espace de travail de VS Code.
- **Lisez hors ligne avec des données conservées localement.** La position de lecture, les signets et les réglages typographiques restent sur l’hôte d’extensions. Spine ne collecte aucune télémétrie.

## Installation

Utilisez **VS Code 1.106 ou une version ultérieure** avec un hôte d’extensions Node.js.

1. Téléchargez `spine-epub-reader-*.vsix` depuis les [versions publiées sur GitHub](https://github.com/Huey97/spine-epub-reader/releases/latest).
2. Dans la palette de commandes, lancez **Extensions : Installer à partir de VSIX…** et sélectionnez le fichier.
3. Ouvrez un fichier `.epub` depuis l’Explorateur ou lancez **Spine EPUB Reader : Ouvrir un EPUB…**.

Après l’installation, **Spine EPUB Reader : Ouvrir le guide** affiche ce guide dans la langue d’affichage de VS Code. Le guide est disponible en anglais, chinois simplifié, japonais, coréen, français et allemand.

Si une autre extension est votre lecteur EPUB par défaut, choisissez **Ouvrir avec Spine EPUB Reader** dans l’Explorateur ou **Rouvrir l’éditeur avec… → Spine EPUB Reader** dans un onglet déjà ouvert. Pour faire de Spine votre lecteur par défaut, ajoutez ce bloc aux paramètres de VS Code.

```json
{
  "workbench.editorAssociations": {
    "*.epub": "spine-epub.reader"
  }
}
```

## Langues de lecture

- **Chinois, japonais et coréen.** Lisez le chinois simplifié ou traditionnel, le coréen et le japonais horizontal ou vertical avec annotations ruby. Dans les passages chinois ou japonais qui mêlent plusieurs écritures, un léger espace visuel sépare les lettres latines et les chiffres du reste du texte.
- **Écritures latine, cyrillique et grecque.** Testées avec l’anglais, le français, l’allemand, l’espagnol, le portugais, le vietnamien, le turc, le gallois, le maori, le swahili, le russe, l’ukrainien et le grec.
- **Écritures de droite à gauche et autres systèmes d’écriture.** Testés avec l’arabe, l’hébreu, le persan et l’ourdou, ainsi qu’avec les écritures utilisées pour le bengali, le hindi, le népalais, le tamoul, le thaï, le lao, le khmer, le birman, l’amharique, le géorgien, l’arménien, le cherokee et l’inuktitut.

La recherche et la copie préservent les caractères d’origine. Spine utilise les polices incorporées dans l’EPUB ou disponibles sur votre système. Les commandes du lecteur sont disponibles en anglais et en chinois simplifié. [Langues couvertes et tests des polices](docs/testing.md#多语言正文)

## Mesures de performance

Mesures dans VS Code 1.106.3 sur une machine Linux x64 avec un **EPUB de 74,3 Mio comprenant 72 chapitres illustrés**.

| Lecteur | De l’ouverture rapide (Quick Open) au décodage de la première illustration |
| --- | ---: |
| **Spine 0.5.2** | **329 ms** |
| Zovo EPUB Viewer | 559 ms |
| Office Viewer | 2 619 ms |

Sur 10 changements de chapitre, Spine a pris **100 ms en médiane et 133 ms au P95**, décodage des images compris. Ces mesures sur ordinateur ont été obtenues en une seule exécution, avec des profils VS Code distincts sur la même machine. [Protocole et résultats des tests](docs/testing.md#052-性能对照)

Zovo a été le plus rapide sur les trois petits livres de test DAISY. Sur cinq ouvertures par livre, les temps médians d’affichage de la couverture étaient de **281–311 ms** pour Zovo, **298–323 ms** pour Spine et **624–707 ms** pour Office Viewer. [Livres de test publics et mesures](docs/testing.md#daisy-公开样书对照)

Lors d’un test distinct sous Node.js sur l’EPUB illustré, le premier lot de résultats de recherche est arrivé en **0,2 ms en médiane** et le parcours complet s’est terminé en **11,8 ms en médiane** sur 12 exécutions. Ces durées mesurent le moteur EPUB. [Script de mesure](https://github.com/Huey97/spine-epub-reader/blob/main/scripts/measure.mjs)

## Lecture

- **Repérez-vous dans le livre.** Si la table des matières (Contents) est fermée au départ, la liste des chapitres et le menu des pages imprimées sont construits à sa première ouverture. Filtrez les longues tables des matières tout en conservant les titres parents. Les numéros de page imprimés répétés reçoivent des libellés distincts. Suivre une référence vers un exemple replié l’ouvre directement au passage visé.
- **Libérez de la place dans un volet d’éditeur.** Si le volet est étroit, fermez le panneau latéral avec son bouton de fermeture ou cliquez de nouveau dans la page.
- **Vérifiez un détail et poursuivez votre lecture.** Ouvrez les notes de bas de page signalées et suivez les notes imbriquées au même endroit. Enregistrez jusqu’à 100 signets par livre, copiez-les en Markdown regroupés par chapitre et reprenez au dernier paragraphe d’une session à l’autre.
- **Gardez votre place lorsque vous redimensionnez l’éditeur.** Dans un éditeur agrandi en hauteur, vous pouvez atteindre la fin du chapitre avant que le paragraphe en cours remonte en haut. Spine garde ce paragraphe en mémoire pour le prochain redimensionnement ou rechargement de l’onglet.
- **Reprenez votre recherche.** Lorsque VS Code recharge l’onglet EPUB ouvert, le champ de recherche conserve votre requête. Une recherche déjà lancée reprend quand le panneau **Search** est visible.
- **Examinez les illustrations dans un volet d’éditeur.** Choisissez **Enlarge** à côté d’une image matricielle incorporée pour afficher sa légende et zoomer. Utilisez **Background** pour passer d’un fond clair à un fond sombre pour les schémas transparents. Accédez à la vue de l’image avec Tab, déplacez-la avec les touches fléchées, puis revenez à la page avec Échap.
- **Réglez la typographie.** Conservez la typographie du livre ou choisissez une police avec ou sans empattement, ou une police installée, dans **Appearance → Text font**. Le thème, la taille du texte et l’interligne se règlent indépendamment.
- **Utilisez un fond qui favorise la lisibilité.** Les thèmes Light et Sepia appliquent leurs couleurs de texte et de lien aux légendes peu contrastées, tout en préservant la typographie du livre.
- **Lisez les passages sur fond dégradé en mode sombre.** Le thème Dark et les thèmes à contraste élevé gardent le texte et les liens lisibles sur les dégradés de l’éditeur du livre. Les dégradés réservés aux images, les images incorporées et les pages à mise en page fixe conservent leur style.

| Action | Raccourci |
| --- | --- |
| Rechercher du texte dans le livre | **Ctrl+F** ou **Cmd+F**. Le texte sélectionné dans la page ou dans une note de bas de page remplit le champ de recherche. |
| Parcourir les résultats depuis le champ de recherche | **Entrée** ou **Maj+Entrée** une fois les résultats affichés |
| Page précédente ou suivante | Continuez à défiler après le haut ou le bas de la page, ou appuyez sur **←** ou **→** lorsque le texte a le focus |
| Lire au clavier | **Page suivante** ou **Espace** pour descendre. **Page précédente** ou **Maj+Espace** pour remonter. Appuyez de nouveau au bord de la page pour continuer. |
| Fermer l’illustration, la note, le panneau d’apparence ou le panneau latéral actif | **Échap** |

Si l’EPUB répète un chapitre dans l’ordre de lecture, chaque occurrence dispose de sa propre progression et de ses propres signets. Les liens du livre ouvrent la première occurrence dans l’ordre de lecture principal.

Spine lit d’abord l’index du livre et charge les chapitres et leurs ressources à la demande. Il prend en charge les **EPUB 2 et 3 sans DRM** jusqu’à **160 Mio**, avec des chapitres défilants et un zoom pour les mises en page fixes simples à une page. Le chargement des ressources incorporées est limité à **20 Mio** par chapitre. Au-delà de cette limite, les images sont remplacées par des espaces réservés. La pagination, l’affichage en double page, l’audio, la vidéo et les Media Overlays restent hors du périmètre actuel.

Spine prépare le chapitre adjacent à l’approche du bord de la page. Le défilement d’un seul geste sur le pavé tactile s’arrête sur la page qui vient de s’ouvrir. En défilant en sens inverse au-delà du bord, vous revenez à la fin de la page précédente. Si un chapitre ne se charge pas, réessayez depuis le volet de lecture ou passez à la page suivante.

Les livres s’ouvrent en lecture seule. La progression, les signets et les préférences d’apparence restent sur l’hôte d’extensions de VS Code. Les scripts du livre et les contenus distants incorporés sont bloqués. Les liens externes HTTP et HTTPS s’ouvrent dans votre navigateur lorsque vous les activez. L’extension ne collecte aucune télémétrie.

## Comparaison avec d’autres lecteurs VS Code

**[Office Viewer 4.2.3](https://marketplace.visualstudio.com/items?itemName=cweijan.vscode-office)** ouvre de nombreux formats de document et mémorise la progression de lecture des EPUB. Spine charge les chapitres à la demande et a ouvert l’EPUB illustré plus rapidement lors du test de la première image ci-dessus.

**[Zovo EPUB Viewer](https://marketplace.visualstudio.com/items?itemName=zovo.zovo-epub-reader)** propose des modes paginé, défilant et à deux colonnes, un aperçu des notes de bas de page et la navigation au clavier dans la recherche. Spine préserve le CSS de l’éditeur du livre, les polices incorporées et les SVG en ligne. Il adapte les mises en page fixes à une page à la taille de l’éditeur de code.

**[VSRead](https://marketplace.visualstudio.com/items?itemName=vsread.vsread)** propose une bibliothèque, la pagination et un historique de lecture. Dans Spine, vous pouvez sélectionner le texte original, faire défiler le code et les tableaux larges dans la page et reprendre au dernier paragraphe lu.

**[renkun EPUB Reader](https://marketplace.visualstudio.com/items?itemName=renkun.reader)** offre un accès rapide au clavier, une bibliothèque et des réglages de police pour le lecteur. Spine ouvre les EPUB dans des onglets de l’éditeur VS Code, maintient la recherche dans l’espace de travail disponible et utilise les thèmes à contraste élevé de l’éditeur.

**[Book Reader](https://marketplace.visualstudio.com/items?itemName=lindacong.vscode-book-reader)** propose le surlignage, la prise de notes, des outils pour les images et la lecture à voix haute. Spine permet de retrouver des références techniques grâce à la recherche progressive dans le livre et aux liens vers les numéros de page imprimés.

**[PDF & EPUB Book Reader](https://marketplace.visualstudio.com/items?itemName=MilanGarmora.pdf-epub-book-reader)** propose une bibliothèque pour l’espace de travail et exporte les annotations et les signets en Markdown. Spine affiche les résultats de recherche dans le livre au fil du parcours et copie les signets en Markdown en les regroupant par chapitre.

### Comparaison avec les lecteurs de bureau

**[calibre](https://manual.calibre-ebook.com/viewer.html)** organise une bibliothèque et propose des modes paginé et défilant, le surlignage et la lecture à voix haute. Spine permet de lire un EPUB technique à côté de votre code avec les raccourcis habituels de l’éditeur.

**[Thorium Reader](https://www.edrlab.org/software/thorium-reader/)** propose une lecture accessible des EPUB, des Media Overlays, des annotations et des catalogues de bibliothèques. Spine garde l’EPUB local ouvert dans un onglet de l’éditeur et mémorise votre paragraphe pendant que vous passez au code ou au terminal.

**[Foliate](https://github.com/johnfactotum/foliate/releases)** propose une typographie soignée, la pagination par gestes, des annotations et la lecture à voix haute. Spine garde le code et les tableaux larges dans l’éditeur, prévisualise les notes de bas de page sur place et copie les signets regroupés par chapitre.

[Sources du comparatif, problèmes signalés et notes d’implémentation](docs/research.md)

Sur quatre tests EPUB sélectionnés du W3C, Spine et Office Viewer ont affiché les formules MathML, des SVG incorporés, des polices WOFF2 et une image fournie par une URL de données. Zovo a réussi les tests MathML et URL de données. [Cas de test et observations](docs/testing.md#w3c-epub-公开用例)

## Retours et contributions

Aidez-nous à faire de Spine le meilleur moyen de lire des EPUB dans VS Code. Dites-nous ce qui fonctionne, signalez ce qui vous gêne, proposez une fonctionnalité ou envoyez une pull request. Une capture d’écran, des étapes de reproduction ou un petit EPUB que vous pouvez partager nous aident à transformer votre retour en test. [Donner votre avis](https://github.com/Huey97/spine-epub-reader/issues/new/choose) · [Contribuer](#développement)

## Développement

Installez Node.js **22.2 ou une version ultérieure** pour compiler ou empaqueter l’extension.

```sh
npm ci
npm run build
code --extensionDevelopmentPath="$PWD"
```

Exécutez `npm run package` pour créer un VSIX dans `release/`.

Exécutez `npm test` pour tester l’analyseur EPUB et l’hôte d’extensions. Pour les tests de la Webview, exécutez `npx playwright-core install chromium`, puis `npm run test:ui`.

- [Tests et mesures de performance](docs/testing.md)
- [Comparatif des lecteurs EPUB](docs/research.md)
- [Publication sur le Marketplace](docs/publishing.md)

Les petits EPUB générés avec `test/fixtures.mjs` aident à reproduire les problèmes liés aux styles des éditeurs de livres.

[Licence MIT](https://github.com/Huey97/spine-epub-reader/blob/main/LICENSE) · [Mentions relatives aux composants tiers](THIRD_PARTY_NOTICES.md)
