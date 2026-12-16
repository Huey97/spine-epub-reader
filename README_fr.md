<p align="center"><img src="https://raw.githubusercontent.com/Huey97/spine-epub-reader/main/media/icon.png" width="52" height="52" alt=""></p>

<h1 align="center">Spine EPUB Reader</h1>

<p align="center">
  Lisez vos livres techniques au format EPUB à côté de votre code. Retrouvez le passage où l’auteur emploie un terme et reprenez votre lecture au mot près.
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
    <img src="https://raw.githubusercontent.com/Huey97/spine-epub-reader/main/docs/reader.png" width="896" alt="Dans VS Code, Spine affiche un extrait du premier chapitre sur le journal de transactions à côté du paragraphe en cours">
  </picture>
</p>

<p align="center"><sub>Captures de VS Code en taille originale · <a href="https://raw.githubusercontent.com/Huey97/spine-epub-reader/main/docs/reader.png">Light Modern</a> · <a href="https://raw.githubusercontent.com/Huey97/spine-epub-reader/main/docs/reader-dark.png">Dark Modern</a> · <a href="https://raw.githubusercontent.com/Huey97/spine-epub-reader/main/docs/reader-demo.webp">Voir la démo</a></sub></p>

## Pourquoi Spine

Vous voilà au chapitre 3. Que désignait déjà le mot *journal* au chapitre 1 ?

1. Sélectionnez `journal` et cliquez sur **Look back**. La phrase du premier chapitre apparaît à côté du texte que vous lisez.
2. Pour en savoir plus, cliquez sur **Open passage**. Revenez avec **Back to selection**. Même si le mot figure deux fois dans le paragraphe, Spine surligne celui que vous aviez choisi.
3. Si cette phrase vous suffit, appuyez sur **Échap** et poursuivez votre lecture. Vos résultats de recherche et vos signets restent en place.

- **Ouvrez le livre et commencez à lire.** La table des matières se déplie à la demande. Spine prépare les chapitres voisins au fil du défilement. L’extension pèse environ 253 Kio.
- **Lisez confortablement en écran partagé.** Le mode Reading associe une police à empattements pour l’alphabet latin à des caractères adaptés au chinois, au japonais et au coréen. L’interligne suit la langue. L’icône des curseurs permet de voir vos réglages sur la page en cours. Les blocs de code et les tableaux larges défilent horizontalement dans leur cadre.
- **Emportez un exemple dans l’éditeur.** Copiez tout un bloc de code, enregistrez un extrait ou collez-le en Markdown dans vos notes avec le titre du livre et le chapitre.
- **Tout se passe sur l’hôte d’extensions de VS Code.** Spine n’envoie aucune donnée de télémétrie sur vos lectures et ne transmet pas vos recherches à un service externe.
- **Nos essais.** Nous avons ouvert les 1 134 chapitres de 18 livres locaux et décodé les 541 pages d’un livre numérisé, avec au plus cinq images de pages rattachées au document à la fois. Nous avons aussi vérifié le contraste du texte et les retours à la ligne dans huit thèmes de VS Code. Sur le même paragraphe en chinois, les retours à la ligne sont restés identiques et le contraste entre texte et fond allait de 4,75∶1 à 21∶1.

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

## Lecture

### Retrouver un passage sans perdre le fil

Dans un texte redistribuable, sélectionnez une courte expression dans un seul paragraphe. **Look back** affiche jusqu’à trois passages précédents, du plus proche au plus éloigné. Cliquez sur **Later** pour chercher dans la suite du livre. Les extraits reprennent le texte de l’auteur et peuvent aussi bien illustrer un emploi que donner une définition.

Pour élargir la recherche à tout le livre, appuyez sur **Ctrl/Cmd+F**. Les résultats apparaissent chapitre par chapitre. **Ctrl/Cmd+Maj+F** reste disponible pour la recherche dans l’espace de travail.

- **Revenir après une recherche.** Parcourez plusieurs résultats d’une même recherche, puis cliquez une seule fois sur la flèche courbe en bas de page pour retrouver votre paragraphe de départ.
- **Retrouvez votre recherche.** Quand VS Code recharge l’onglet EPUB ouvert, votre requête reste dans le champ de recherche. Une recherche déjà lancée reprend dès que le panneau **Search** s’affiche.
- **Consultez une note et poursuivez votre lecture.** Ouvrez les notes de bas de page signalées et suivez les renvois vers d’autres notes directement dans le texte. Enregistrez jusqu’à 100 signets par livre et copiez-les en Markdown, regroupés par chapitre. À la prochaine session, reprenez au dernier paragraphe lu.

### Régler la page à votre goût

- **Police et taille.** Reading est le réglage initial. Une mise à jour conserve vos préférences. Cliquez sur l’icône des curseurs pour comparer Reading et Book default, ou choisissez une police avec ou sans empattements, ou encore une police installée. Choisissez le thème et réglez la taille de 75 à 200 %.
- **Interligne et largeur.** Dans Spacing & layout, gardez l’interligne automatique ou réglez-le vous-même. Pour les textes horizontaux, trois largeurs de ligne sont proposées. Sur les pages à mise en page fixe et les pages numérisées, vous pouvez régler le zoom et le thème.
- **Lire en vis-à-vis.** Le défilement est activé par défaut. Pour un texte horizontal, choisissez Pages dans Spacing & layout. Utilisez la molette, les flèches à l’écran ou les touches Page précédente et Page suivante. Deux pages s’affichent côte à côte si la place le permet. Si vous scindez l’éditeur ou agrandissez le texte, Spine repasse à une page dès que la largeur devient insuffisante. Certaines mises en page complexes conservent le défilement.
- **Lecture sans distraction.** L’icône à quatre coins masque la navigation. Les réglages et le retour au passage sélectionné restent accessibles. Échap ferme d’abord les réglages, puis quitte le mode de lecture sans distraction.
- **Gardez votre place quand vous redimensionnez l’éditeur.** Si vous agrandissez l’éditeur en hauteur, vous pouvez atteindre la fin du chapitre avant que le paragraphe en cours n’arrive en haut du volet. Spine mémorise ce paragraphe pour le prochain redimensionnement ou rechargement de l’onglet.
- **Choisissez un fond confortable pour la lecture.** Les thèmes Light et Sepia appliquent leurs propres couleurs de texte et de lien aux légendes peu contrastées, tout en préservant la typographie du livre.
- **Lisez les passages sur fond dégradé en mode sombre.** Le thème Dark et les thèmes à contraste élevé préservent la lisibilité du texte et des liens sur les dégradés définis par l’éditeur du livre. Les dégradés propres aux images, les images intégrées et les pages à mise en page fixe gardent leur style d’origine.

### Copier un exemple, conserver un extrait et consulter les références

- **Copier un exemple en entier.** Dans un livre à mise en page adaptable, survolez un bloc `pre` et cliquez sur l’icône de copie. Vous pouvez aussi placer le focus sur le bloc, sans sélectionner de texte, et appuyer sur Ctrl/Cmd+C. Même les lignes hors écran sont copiées.
- **Garder la source dans vos notes.** Sélectionnez jusqu’à 2 000 caractères dans le texte à mise en page adaptable. **Save excerpt** utilise l’un des 100 signets disponibles par livre. **Copy Markdown** copie le passage sans l’enregistrer. Une sélection dans un bloc préformaté devient un bloc de code Markdown. Ouvrez un extrait pour surligner le passage d’origine. Si la correspondance ne peut pas être vérifiée, Spine revient à la position enregistrée.
- **Organiser vos notes.** Dans les signets, choisissez Open in editor. Un nouvel onglet Markdown regroupe les signets et les extraits par chapitre. Vous choisissez quand et où enregistrer le fichier.
- **Accédez à un passage et revenez à votre point de départ.** Cliquez sur la progression en bas de la fenêtre. Saisissez le numéro du chapitre et le pourcentage souhaité dans ce chapitre, ou le numéro de la page numérisée dans le chapitre. La flèche courbe vous ramène au passage précédent. Cliquez sur une page numérisée pour l’agrandir.
- **Repérez-vous dans le livre.** Si la table des matières (Contents) est fermée au départ, Spine crée la liste des chapitres et le menu des pages imprimées à sa première ouverture. Filtrez les tables des matières longues en gardant les titres de niveau supérieur. Les numéros de page imprimés qui se répètent sont distingués par leur libellé. Si un lien pointe vers un exemple replié, Spine le déplie et affiche le passage visé.
- **Vérifier l’édition.** Dans le sommaire, dépliez Book details pour consulter la langue et le nombre de chapitres. L’éditeur, la date de publication, la version EPUB et l’identifiant s’affichent lorsqu’ils sont renseignés.
- **Faites de la place dans un éditeur fractionné.** Dans un volet étroit, fermez la barre latérale à l’aide de son bouton de fermeture ou en cliquant dans la page.
- **Examinez une illustration dans un éditeur fractionné.** Sélectionnez **Enlarge** à côté d’une image bitmap intégrée pour voir sa légende et l’agrandir. Pour un schéma transparent, choisissez un fond clair ou sombre avec **Background**. Placez le focus sur la vue de l’image avec Tab, déplacez-vous dans l’image à l’aide des flèches, puis appuyez sur Échap pour revenir à la page.

| Action | Raccourci |
| --- | --- |
| Rechercher du texte dans le livre | **Ctrl+F** ou **Cmd+F**. Le champ de recherche reprend la sélection de texte dans la page ou dans une note de bas de page. |
| Parcourir les résultats depuis le champ de recherche | **Entrée** ou **Maj+Entrée** quand les résultats s’affichent |
| Accéder à l’ouverture rapide ou à la palette de commandes de VS Code depuis le livre | **Ctrl/Cmd+P** ou **Ctrl/Cmd+Maj+P** |
| Passer à la page précédente ou suivante | Poursuivez le défilement au-delà du haut ou du bas de la page, ou appuyez sur **←** ou **→** si le focus est dans le texte |
| Faire défiler au clavier | **Page suivante** ou **Espace** pour descendre. **Page précédente** ou **Maj+Espace** pour remonter. Au bord de la page, appuyez une nouvelle fois pour continuer. |
| Fermer l’illustration, la note de bas de page, le panneau d’apparence ou la barre latérale en cours d’utilisation | **Échap** |

Si un chapitre figure plusieurs fois dans l’ordre de lecture de l’EPUB, Spine conserve la progression et les signets séparément pour chaque occurrence. Les liens du livre mènent à la première occurrence dans l’ordre de lecture principal.

Spine lit d’abord l’index du livre, puis charge les chapitres et leurs ressources à la demande. Il ouvre les fichiers **EPUB 2 et 3 sans DRM** jusqu’à **1 024 Mio (1 Gio)** sur disque. La limite reste de **160 Mio** sur les systèmes de fichiers virtuels qui transmettent le fichier entier à l’hôte d’extensions. Les chapitres se lisent en défilement et le zoom est disponible pour les mises en page fixes simples à une page. Pour les chapitres ordinaires, les ressources intégrées sont limitées à **20 Mio**. Le bouton **View illustration** ouvre individuellement les images matricielles locales au-delà de cette limite. Dans les chapitres simples composés uniquement de grandes images verticales ou presque carrées, Spine peut les charger au fil du défilement si elles sont au moins trois et que leurs dimensions sont indiquées. Leur rang dans le chapitre peut différer du numéro de page imprimé. Chaque image est limitée à **12 Mio**. Spine ne propose pas de reconnaissance de caractères (OCR). La lecture en vis-à-vis concerne les textes redistribuables. Les doubles pages fixes définies par l’éditeur, l’audio, la vidéo et les Media Overlays ne sont pas pris en charge.

**Faites défiler le texte d’un chapitre à l’autre.** Pour les textes horizontaux à mise en page adaptable, le dernier paragraphe et le titre du chapitre suivant peuvent apparaître sur le même écran. Remontez un peu pour relire le paragraphe précédent. Spine prépare la mise en page des chapitres voisins et en garde au maximum trois ouverts dans le volet de lecture. Un chapitre volumineux ou une connexion lente peuvent occasionner une courte attente. Le mode Pages, les textes verticaux, les pages numérisées, les mises en page fixes et les chapitres avec leur propre zone de défilement conservent leur mode de navigation. Si le chargement échoue, réessayez ou passez au chapitre suivant.

**Écouter hors ligne.** Sélectionnez un passage ou cliquez sur le casque pour commencer au paragraphe affiché. Choisissez une voix en mandarin ou en anglais, mettez la lecture en pause ou réglez le débit. Spine surligne le paragraphe en cours, saute les blocs de code lors de la lecture du chapitre et s’arrête à la fin de la sélection ou du chapitre. Au premier lancement, sélectionnez le dossier contenant les deux archives ou autorisez le téléchargement d’environ 360 Mio (modèle Kokoro sur GitHub et moteur sherpa-onnx sur npm). Avec Remote SSH, la synthèse se fait sur l’hôte distant et VS Code diffuse le son sur votre ordinateur. Aucun texte n’est envoyé à un service vocal. Certains noms propres et termes techniques peuvent être mal prononcés.

Les livres s’ouvrent en lecture seule. L’hôte d’extensions de VS Code conserve la progression, les signets et les préférences d’apparence. Spine bloque les scripts du livre et les contenus distants intégrés. Si vous activez un lien externe HTTP ou HTTPS, il s’ouvre dans votre navigateur. L’extension ne collecte aucune donnée de télémétrie.

## Langues et systèmes d’écriture

- **Chinois, japonais et coréen.** Lisez des textes en chinois simplifié ou traditionnel, en coréen et en japonais. Le japonais peut s’afficher à l’horizontale ou à la verticale, avec les annotations ruby. Dans un passage en chinois ou en japonais, un léger espace visuel sépare les lettres latines et les chiffres du reste du texte.
- **Écritures latine, cyrillique et grecque.** Testées avec l’anglais, le français, l’allemand, l’espagnol, le portugais, le vietnamien, le turc, le gallois, le maori, le swahili, le russe, l’ukrainien et le grec.
- **Écritures de droite à gauche et autres systèmes d’écriture.** Testés avec l’arabe, l’hébreu, le persan et l’ourdou, ainsi qu’avec les écritures utilisées pour le bengali, le hindi, le népalais, le tamoul, le thaï, le lao, le khmer, le birman, l’amharique, le géorgien, l’arménien, le cherokee et l’inuktitut.

La recherche et la copie conservent les caractères d’origine. Spine utilise les polices intégrées à l’EPUB ou disponibles sur votre système. L’interface du lecteur est disponible en anglais et en chinois simplifié. [Couverture linguistique et tests des polices](https://github.com/Huey97/spine-epub-reader/blob/main/docs/testing.md#多语言正文)

## Mesures de performance

Mesures effectuées avec VS Code 1.106.3 sur une machine Linux x64, à partir d’un **EPUB de 74,3 Mio contenant 72 chapitres illustrés**.

| Lecteur | De l’ouverture rapide (Quick Open) au décodage de la première illustration |
| --- | ---: |
| **Spine 0.7.1** | **400 ms** |
| Zovo EPUB Viewer | 666 ms |
| Office Viewer | 2 841 ms |

Sur 10 changements de chapitre dans Spine, le délai jusqu’au décodage de l’image était de **142 ms en médiane et de 165 ms au 95ᵉ centile (P95)**. Le test de la première illustration a été exécuté une fois par lecteur, avec des profils VS Code distincts sur la même machine. [Protocole et résultats des tests](https://github.com/Huey97/spine-epub-reader/blob/main/docs/testing.md#071-性能对照)

Zovo a décodé la couverture le plus rapidement sur les trois petits livres de test DAISY. Chaque livre a été ouvert cinq fois dans chaque lecteur. Selon le livre, le temps médian jusqu’au décodage de la couverture allait de **278 à 299 ms** pour Zovo, de **332 à 386 ms** pour Spine et de **668 à 679 ms** pour Office Viewer. [Livres de test publics et mesures](https://github.com/Huey97/spine-epub-reader/blob/main/docs/testing.md#071-性能对照)

Lors d’un test distinct sous Node.js avec l’EPUB illustré, le premier lot de résultats de recherche est apparu en **0,2 ms en médiane** et la recherche intégrale a pris **16,4 ms en médiane** sur 12 exécutions. Ces mesures portent sur le moteur EPUB. [Script de mesure](https://github.com/Huey97/spine-epub-reader/blob/main/scripts/measure.mjs)

Nous avons lancé Look back 12 fois depuis le chapitre 72 en vidant le cache des paragraphes avant chaque essai. Le délai médian était de 0,5 ms pour le premier passage et de 0,9 ms pour les trois. Ces mesures du moteur excluent les échanges avec VS Code et le rendu.

## Comparaison avec d’autres lecteurs VS Code

[**Office Viewer 4.2.3**](https://marketplace.visualstudio.com/items?itemName=cweijan.vscode-office) ouvre de nombreux formats de documents et mémorise la progression de lecture dans les EPUB. Spine charge les chapitres à la demande et a décodé plus rapidement la première illustration de l’EPUB lors du test ci-dessus.

[**Zovo EPUB Viewer**](https://marketplace.visualstudio.com/items?itemName=zovo.zovo-epub-reader) permet d’exporter un chapitre en Markdown avec ses images. Les deux lecteurs proposent le défilement, la lecture en vis-à-vis, l’aperçu des notes de bas de page et la navigation au clavier entre les résultats de recherche. Spine permet aussi de consulter un passage antérieur sans quitter la page et conserve les polices incorporées et les SVG intégrés au texte.

[**VSRead**](https://marketplace.visualstudio.com/items?itemName=vsread.vsread) propose une bibliothèque, une lecture page par page et un historique de lecture. Dans Spine, vous pouvez sélectionner le texte d’origine, faire défiler les blocs de code et les tableaux larges horizontalement dans la page, puis reprendre au dernier paragraphe lu.

[**renkun EPUB Reader**](https://marketplace.visualstudio.com/items?itemName=renkun.reader) offre un accès rapide au clavier, une bibliothèque et des réglages de police propres au lecteur. Spine ouvre les EPUB dans les onglets de VS Code. La recherche dans l’espace de travail reste accessible, et le lecteur utilise les thèmes à contraste élevé de l’éditeur.

[**Book Reader**](https://marketplace.visualstudio.com/items?itemName=lindacong.vscode-book-reader) propose le surlignage, la prise de notes, des outils pour les images et la lecture à voix haute. Dans Spine, retrouvez une référence technique en consultant les résultats au fur et à mesure de la recherche ou en suivant un lien vers la page correspondante dans l’édition imprimée.

[**PDF & EPUB Book Reader**](https://marketplace.visualstudio.com/items?itemName=MilanGarmora.pdf-epub-book-reader) propose une bibliothèque au sein de l’espace de travail et exporte les annotations et les signets en Markdown. Spine affiche les résultats à mesure que la recherche avance dans le livre et copie les signets en Markdown en les regroupant par chapitre.

### Comparaison avec les lecteurs de bureau

[**calibre**](https://manual.calibre-ebook.com/viewer.html) permet de gérer une bibliothèque, de lire page par page ou en défilement continu, de surligner du texte et de lancer la lecture à voix haute. Avec Spine, lisez un ouvrage technique au format EPUB à côté de votre code en gardant vos raccourcis habituels.

[**Thorium Reader**](https://www.edrlab.org/software/thorium-reader/) propose une lecture accessible des EPUB, la synchronisation du texte et de l’audio (Media Overlays), les annotations et les catalogues de bibliothèques. Spine garde le fichier EPUB local ouvert dans un onglet de l’éditeur et mémorise votre paragraphe quand vous passez au code ou au terminal.

[**Foliate**](https://github.com/johnfactotum/foliate/releases) propose une typographie soignée, des gestes pour tourner les pages, des annotations et la lecture à voix haute. Spine affiche le code et les tableaux larges dans l’éditeur, ouvre l’aperçu des notes de bas de page dans le texte et copie les signets regroupés par chapitre.

[Sources du comparatif, problèmes signalés et notes de mise en œuvre](https://github.com/Huey97/spine-epub-reader/blob/main/docs/research.md)

Dans quatre cas choisis dans la suite de tests EPUB du W3C, Spine et Office Viewer ont affiché des formules MathML, des SVG intégrés, des polices WOFF2 et une image dont la source était une URL de données. Zovo a réussi les cas de test MathML et URL de données. [Cas de test et observations](https://github.com/Huey97/spine-epub-reader/blob/main/docs/testing.md#w3c-epub-公开用例)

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

- [Tests et mesures de performance](https://github.com/Huey97/spine-epub-reader/blob/main/docs/testing.md)
- [Comparatif des lecteurs EPUB](https://github.com/Huey97/spine-epub-reader/blob/main/docs/research.md)
- [Publication sur le Marketplace](https://github.com/Huey97/spine-epub-reader/blob/main/docs/publishing.md)

Les petits fichiers EPUB générés avec `test/fixtures.mjs` aident à reproduire les problèmes de mise en forme liés aux styles intégrés par les éditeurs.

[Licence MIT](https://github.com/Huey97/spine-epub-reader/blob/main/LICENSE) · [Mentions relatives aux composants tiers](THIRD_PARTY_NOTICES.md)
