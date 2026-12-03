<p align="center"><img src="https://raw.githubusercontent.com/Huey97/spine-epub-reader/main/media/icon.png" width="52" height="52" alt=""></p>

<h1 align="center">Spine EPUB Reader</h1>

<p align="center">Lesen Sie technische EPUBs in VS Code. Durchsuchen Sie das ganze Buch, öffnen Sie Fußnoten direkt im Text und lesen Sie am letzten Absatz weiter.</p>

<p align="center">
  <a href="https://github.com/Huey97/spine-epub-reader/releases/latest">VSIX herunterladen</a> · <a href="#warum-spine">Warum Spine</a> · <a href="#lesen">Lesen</a> · <a href="#entwicklung">Entwicklung</a>
</p>

<p align="center">
  <a href="https://github.com/Huey97/spine-epub-reader/blob/main/README.md" lang="en">English</a> ·
  <a href="https://github.com/Huey97/spine-epub-reader/blob/main/README_zh.md" lang="zh-CN">简体中文</a> ·
  <a href="https://github.com/Huey97/spine-epub-reader/blob/main/README_ja.md" lang="ja">日本語</a> ·
  <a href="https://github.com/Huey97/spine-epub-reader/blob/main/README_ko.md" lang="ko">한국어</a> ·
  <a href="https://github.com/Huey97/spine-epub-reader/blob/main/README_fr.md" lang="fr">Français</a> ·
  <strong lang="de">Deutsch</strong>
</p>

<p align="center">
  <picture>
    <source media="(prefers-color-scheme: dark) and (prefers-reduced-motion: no-preference)" srcset="https://raw.githubusercontent.com/Huey97/spine-epub-reader/main/docs/reader-dark.webp">
    <source media="(prefers-color-scheme: dark)" srcset="https://raw.githubusercontent.com/Huey97/spine-epub-reader/main/docs/reader-dark.png">
    <source media="(prefers-reduced-motion: no-preference)" srcset="https://raw.githubusercontent.com/Huey97/spine-epub-reader/main/docs/reader-demo.webp">
    <img src="https://raw.githubusercontent.com/Huey97/spine-epub-reader/main/docs/reader.png" width="896" alt="Spine in VS Code mit dem Inhaltsverzeichnis und einem SQL-Beispiel aus Database Field Notes">
  </picture>
</p>

<p align="center"><sub>VS-Code-Aufnahmen in Originalgröße · <a href="https://raw.githubusercontent.com/Huey97/spine-epub-reader/main/docs/reader.png">Light Modern</a> · <a href="https://raw.githubusercontent.com/Huey97/spine-epub-reader/main/docs/reader-dark.png">Dark Modern</a> · <a href="https://raw.githubusercontent.com/Huey97/spine-epub-reader/main/docs/reader-demo.webp">Demo ansehen</a></sub></p>

## Warum Spine

- Kapitel und Bilder werden bei Bedarf geladen.
- Breiter Code und breite Tabellen lassen sich innerhalb der Seite seitlich scrollen. Spine unterstützt eingebettete Schriften, Ruby-Anmerkungen und MathML-3-Formeln.
- Suchtreffer erscheinen, sobald die zugehörigen Kapitel durchsucht sind. Fußnoten lassen sich direkt an der Textstelle einblenden.
- Lesen ist offline möglich. Leseposition, Lesezeichen und Einstellungen bleiben auf dem Erweiterungshost gespeichert.

## Installation

Verwenden Sie **VS Code ab Version 1.106** mit einem Node.js-Erweiterungshost.

1. Laden Sie `spine-epub-reader-*.vsix` von [GitHub Releases](https://github.com/Huey97/spine-epub-reader/releases/latest) herunter.
2. Führen Sie in der Befehlspalette **Extensions: Install from VSIX…** (Aus VSIX installieren) aus.
3. Öffnen Sie eine `.epub`-Datei im Explorer. Ist bereits ein anderer Reader eingerichtet, wählen Sie **Editor erneut öffnen mit… → Spine EPUB Reader**.

## Lesen

- Scrollen Sie über den Seitenanfang oder das Seitenende hinaus oder wählen Sie **Vorherige Seite** bzw. **Nächste Seite**. Bild auf, Bild ab und Leertaste funktionieren ebenfalls.
- Mit **Strg/Cmd+F** durchsuchen Sie das ganze Buch. Markierter Text aus der Seite oder einer Fußnote wird in das Suchfeld übernommen.
- Navigieren Sie per Inhaltsverzeichnis oder gedruckter Seitenzahl. Setzen Sie Lesezeichen und lesen Sie beim erneuten Öffnen am letzten Absatz weiter.
- Unter **Appearance** stellen Sie Design, Schriftart, Schriftgröße und Zeilenabstand ein. Bei vergrößerten transparenten Grafiken können Sie auch den Hintergrund wechseln.

Spine liest **DRM-freie EPUB 2 und 3 bis 160 MiB**. Nach der Installation öffnet **Spine EPUB Reader: Leitfaden öffnen** den Leitfaden in der Anzeigesprache von VS Code.

## Entwicklung

Führen Sie mit Node.js **ab 22.2** zunächst `npm ci` und dann `npm run build` aus. Starten Sie die Tests mit `npm test` und bauen Sie das VSIX mit `npm run package`. [Tests und Vergleiche](https://github.com/Huey97/spine-epub-reader/blob/main/docs/testing.md)

Schreiben Sie uns, was das Lesen erschwert oder welche Funktionen Ihnen fehlen. [Feedback geben](https://github.com/Huey97/spine-epub-reader/issues/new/choose)

[MIT License](https://github.com/Huey97/spine-epub-reader/blob/main/LICENSE)
