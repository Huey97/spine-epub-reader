<p align="center"><img src="https://raw.githubusercontent.com/Huey97/spine-epub-reader/main/media/icon.png" width="52" height="52" alt=""></p>

<h1 align="center">Spine EPUB Reader</h1>

<p align="center">Lisez vos EPUB techniques dans VS Code. Recherchez dans tout le livre, consultez les notes sur place et reprenez au dernier paragraphe lu.</p>

<p align="center">
  <a href="https://github.com/Huey97/spine-epub-reader/releases/latest">Télécharger le VSIX</a> · <a href="#pourquoi-spine">Pourquoi Spine</a> · <a href="#lecture">Lecture</a> · <a href="#développement">Développement</a>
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
    <img src="https://raw.githubusercontent.com/Huey97/spine-epub-reader/main/docs/reader.png" width="896" alt="Spine dans VS Code avec le sommaire et un exemple SQL du livre Database Field Notes">
  </picture>
</p>

<p align="center"><sub>Captures de VS Code en taille réelle · <a href="https://raw.githubusercontent.com/Huey97/spine-epub-reader/main/docs/reader.png">Light Modern</a> · <a href="https://raw.githubusercontent.com/Huey97/spine-epub-reader/main/docs/reader-dark.png">Dark Modern</a> · <a href="https://raw.githubusercontent.com/Huey97/spine-epub-reader/main/docs/reader-demo.webp">Voir la démo</a></sub></p>

## Pourquoi Spine

- Les chapitres et leurs illustrations se chargent à la demande.
- Le code et les tableaux larges défilent dans la page. Spine prend en charge les polices incorporées, les annotations ruby et les formules MathML 3.
- La recherche affiche les résultats au fil des chapitres parcourus. Les notes de bas de page s’ouvrent à côté du passage.
- La lecture fonctionne hors ligne. La position, les signets et les réglages restent sur l’hôte d’extensions.

## Installation

Utilisez **VS Code 1.106 ou une version ultérieure** avec un hôte d’extensions Node.js.

1. Téléchargez `spine-epub-reader-*.vsix` depuis [GitHub Releases](https://github.com/Huey97/spine-epub-reader/releases/latest).
2. Dans la palette de commandes, lancez **Extensions: Install from VSIX…** (Installer à partir de VSIX).
3. Ouvrez un fichier `.epub` depuis l’explorateur. Pour changer de lecteur, choisissez **Rouvrir l’éditeur avec… → Spine EPUB Reader**.

## Lecture

- Continuez à défiler au bord de la page ou utilisez les boutons **Page précédente** et **Page suivante**. Page précédente, Page suivante et Espace fonctionnent aussi au clavier.
- Lancez une recherche dans le livre avec **Ctrl/Cmd+F**. Le texte sélectionné dans la page ou dans une note préremplit la recherche.
- Accédez aux sections par la table des matières ou les numéros de page imprimés. Ajoutez des signets et reprenez au dernier paragraphe après avoir rouvert le livre.
- Ouvrez **Appearance** pour régler le thème, la police, la taille et l’interligne. Le fond peut être changé lorsqu’une illustration transparente est agrandie.

Spine prend en charge les fichiers EPUB 2 et 3 **sans DRM jusqu’à 160 Mio**. Après installation, **Spine EPUB Reader: Ouvrir le guide** affiche ce guide dans la langue d’affichage de VS Code.

## Développement

Exécutez `npm ci` puis `npm run build` avec Node.js **22.2 ou une version ultérieure**. Lancez les tests avec `npm test` et créez le VSIX avec `npm run package`. [Tests et comparatifs](https://github.com/Huey97/spine-epub-reader/blob/main/docs/testing.md)

Signalez-nous ce qui gêne votre lecture ou les fonctions qui vous manquent. [Donner votre avis](https://github.com/Huey97/spine-epub-reader/issues/new/choose)

[MIT License](https://github.com/Huey97/spine-epub-reader/blob/main/LICENSE)
