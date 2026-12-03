<p align="center"><img src="https://raw.githubusercontent.com/Huey97/spine-epub-reader/main/media/icon.png" width="52" height="52" alt=""></p>

<h1 align="center">Spine EPUB Reader</h1>

<p align="center">
  Lesen Sie technische EPUBs in VS Code. Durchsuchen Sie das ganze Buch, öffnen Sie Fußnoten direkt im Text und lesen Sie am letzten Absatz weiter.
</p>

<p align="center">
  <a href="https://github.com/Huey97/spine-epub-reader/releases/latest">VSIX herunterladen</a> · <a href="#warum-spine">Warum Spine</a> · <a href="#lesen">Lesen</a> ·
  <a href="#entwicklung">Entwicklung</a>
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
    <img src="https://raw.githubusercontent.com/Huey97/spine-epub-reader/main/docs/reader.png" width="896" alt="Spine in VS Code mit der Kapitelliste und einem SQL-Beispiel aus Database Field Notes">
  </picture>
</p>

<p align="center"><sub>VS-Code-Aufnahmen in Originalgröße · <a href="https://raw.githubusercontent.com/Huey97/spine-epub-reader/main/docs/reader.png">Light Modern</a> · <a href="https://raw.githubusercontent.com/Huey97/spine-epub-reader/main/docs/reader-dark.png">Dark Modern</a> · <a href="https://raw.githubusercontent.com/Huey97/spine-epub-reader/main/docs/reader-demo.webp">Demo ansehen</a></sub></p>

## Warum Spine

- **Rund 200 KiB Downloadgröße, mit vorab geladenen Kapiteln beim Scrollen.** Nahe dem Seitenrand bereitet Spine die angrenzenden Kapitel vor und hält im Reader einen kleinen Puffer bereit.
- **Für technische Bücher entwickelt.** Markieren und kopieren Sie den Originaltext. In chinesischen und japanischen Absätzen sorgt ein kleiner optischer Abstand für eine bessere Trennung von lateinischen Buchstaben und Ziffern. Breite Codeblöcke und Tabellen lassen sich innerhalb der Seite seitlich scrollen. Spine unterstützt eingebettete Schriften, durchsuchbare Ruby-Lesehilfen, vertikalen japanischen Text und MathML 3 mit Klammern und Trennzeichen.
- **Kapitelübergreifend nachschlagen.** Strg/Cmd+F zeigt Treffer an, sobald das jeweilige Kapitel durchsucht ist. Beim Öffnen eines Treffers hebt Spine die gesuchten Wörter im Buch hervor. Springen Sie zu einer gedruckten Seitenzahl, blenden Sie eine Fußnote ein oder kehren Sie zu Ihrem Absatz zurück. Strg/Cmd+Umschalt+F öffnet weiterhin die Arbeitsbereichssuche von VS Code.
- **Offline lesen, Daten lokal speichern.** Leseposition, Lesezeichen und Typografie-Einstellungen bleiben auf dem Erweiterungshost. Spine erfasst keine Telemetriedaten.

## Installation

Verwenden Sie **VS Code ab Version 1.106** mit einem Node.js-Erweiterungshost.

1. Laden Sie `spine-epub-reader-*.vsix` von [GitHub Releases](https://github.com/Huey97/spine-epub-reader/releases/latest) herunter.
2. Führen Sie in der Befehlspalette **Erweiterungen: Aus VSIX installieren…** (**Extensions: Install from VSIX…**) aus und wählen Sie die Datei aus.
3. Öffnen Sie eine `.epub`-Datei im Explorer oder führen Sie **Spine EPUB Reader: EPUB öffnen…** aus.

Nach der Installation öffnet **Spine EPUB Reader: Leitfaden öffnen** dieses Dokument in der Anzeigesprache von VS Code. Es ist auf Englisch, vereinfachtem Chinesisch, Japanisch, Koreanisch, Französisch und Deutsch verfügbar.

Falls eine andere Erweiterung als Standard für EPUBs eingerichtet ist, wählen Sie im Explorer **Mit Spine EPUB Reader öffnen** oder im geöffneten Tab **Editor erneut öffnen mit… → Spine EPUB Reader**. Fügen Sie den folgenden Eintrag zu den VS-Code-Einstellungen hinzu, um Spine als Standard festzulegen.

```json
{
  "workbench.editorAssociations": {
    "*.epub": "spine-epub.reader"
  }
}
```

## Lesesprachen

- **Chinesisch, Japanisch und Koreanisch.** Lesen Sie vereinfachtes und traditionelles Chinesisch, Koreanisch und horizontal oder vertikal gesetztes Japanisch mit Ruby-Lesehilfen. Kleine optische Abstände trennen chinesische und japanische Schriftzeichen von lateinischen Buchstaben und Ziffern.
- **Lateinische, kyrillische und griechische Schrift.** Getestet mit Englisch, Französisch, Deutsch, Spanisch, Portugiesisch, Vietnamesisch, Türkisch, Walisisch, Māori, Suaheli, Russisch, Ukrainisch und Griechisch.
- **Schriften von rechts nach links und weitere Schriften.** Getestet mit Arabisch, Hebräisch, Persisch und Urdu sowie mit den Schriften des Bengalischen, Hindi, Nepali, Tamilischen, Thailändischen, Laotischen, Khmer, Birmanischen, Amharischen, Georgischen, Armenischen, Cherokee und Inuktitut.

Die Suche und die Kopierfunktion behalten die Originalzeichen bei. Spine verwendet die im EPUB eingebetteten Schriften oder auf Ihrem System verfügbare Schriftarten. Die Bedienelemente des Readers sind auf Englisch und vereinfachtem Chinesisch verfügbar. [Sprachabdeckung und Schrifttests](docs/testing.md#多语言正文)

## Benchmarks

Getestet mit VS Code 1.106.3 auf einem Linux-x64-Rechner und einem **74,3 MiB großen EPUB mit 72 bebilderten Kapiteln**.

| Reader | Vom Öffnen per Quick Open bis zur ersten dekodierten Abbildung |
| --- | ---: |
| **Spine 0.5.2** | **329 ms** |
| Zovo EPUB Viewer | 559 ms |
| Office Viewer | 2.619 ms |

Bei 10 Kapitelwechseln benötigte Spine bis zur Dekodierung der Bilder **100 ms im Median und 133 ms beim 95. Perzentil (P95)**. Für diese einzeln durchgeführten Desktop-Messläufe kamen separate VS-Code-Profile auf demselben Rechner zum Einsatz. [Testaufbau und Ergebnisse](docs/testing.md#052-性能对照)

Bei den drei kleinen DAISY-Testbüchern war Zovo am schnellsten. Über jeweils fünf Öffnungen pro Buch lag der Median der Zeit bis zum dekodierten Cover je nach Buch bei **281–311 ms** für Zovo, **298–323 ms** für Spine und **624–707 ms** für Office Viewer. [Öffentliche Testbücher und Messwerte](docs/testing.md#daisy-公开样书对照)

Bei einem separaten Node.js-Benchmark mit dem bebilderten EPUB erschien die erste Gruppe von Suchtreffern nach **0,2 ms im Median**. Die vollständige Suche dauerte **11,8 ms im Median** über 12 Durchläufe. Diese Zeiten beziehen sich auf die EPUB-Engine. [Benchmark-Skript](https://github.com/Huey97/spine-epub-reader/blob/main/scripts/measure.mjs)

## Lesen

- **Im Buch navigieren.** Ist das Inhaltsverzeichnis beim Start geschlossen, werden die Kapitelliste und das Menü für gedruckte Seitenzahlen beim ersten Öffnen aufgebaut. Filtern Sie lange Inhaltsverzeichnisse und behalten Sie die übergeordneten Überschriften im Blick. Wiederholte gedruckte Seitenzahlen erhalten unterscheidbare Bezeichnungen. Folgen Sie einem Verweis auf ein eingeklapptes Beispiel, klappt Spine es auf und zeigt die verlinkte Stelle.
- **Platz im geteilten Editor schaffen.** Schließen Sie in einer schmalen Editorgruppe die Seitenleiste über ihre Schaltfläche oder klicken Sie zurück in die Seite.
- **Ein Detail nachschlagen und weiterlesen.** Blenden Sie markierte Fußnoten und darin verlinkte Anmerkungen direkt ein. Speichern Sie bis zu 100 Lesezeichen pro Buch, kopieren Sie sie nach Kapiteln gruppiert als Markdown und lesen Sie in der nächsten Sitzung am letzten Absatz weiter.
- **Beim Ändern der Größe die Leseposition behalten.** In einem höheren Editor kann das Kapitelende erreicht sein, bevor der aktuelle Absatz am oberen Rand steht. Spine merkt sich diesen Absatz für die nächste Größenänderung oder das erneute Laden des Tabs.
- **Zur Suche zurückkehren.** Wenn VS Code den offenen EPUB-Tab neu lädt, steht Ihre Suchanfrage weiter im Suchfeld. Eine gestartete Suche wird fortgesetzt, sobald der Bereich **Search** sichtbar ist.
- **Abbildungen im geteilten Editor betrachten.** Wählen Sie **Enlarge** neben einem eingebetteten Rasterbild, um seine Bildunterschrift zu sehen und hineinzuzoomen. Mit **Background** wechseln Sie bei transparenten Diagrammen zwischen einem hellen und einem dunklen Hintergrund. Setzen Sie den Fokus mit der Tabulatortaste auf die Bildansicht, verschieben Sie das Bild mit den Pfeiltasten und drücken Sie Esc, um zur Seite zurückzukehren.
- **Die Leseschrift einstellen.** Behalten Sie die Typografie des Buchs bei oder wählen Sie unter **Appearance → Text font** eine Serifenschrift, eine serifenlose oder eine installierte Schriftart. Design, Schriftgröße und Zeilenabstand lassen sich unabhängig voneinander einstellen.
- **Eine gut lesbare Papierfarbe verwenden.** In **Light** und **Sepia** erhalten kontrastarme Bildunterschriften eigene Text- und Linkfarben, wobei die Typografie des Buchs erhalten bleibt.
- **Hinterlegte Textstellen in Dark lesen.** **Dark** und Kontrastdesigns halten Text und Links auch über Farbverläufen des Verlags lesbar. Farbverläufe, die nur Bilder enthalten, eingebettete Bilder und Seiten mit festem Layout behalten ihre Gestaltung.

| Aktion | Tastenkürzel |
| --- | --- |
| Text im Buch suchen | **Strg+F** oder **Cmd+F**. Markierter Text aus der Seite oder einer Fußnote wird ins Suchfeld übernommen. |
| Vom Suchfeld aus durch Treffer navigieren | **Eingabetaste** oder **Umschalt+Eingabetaste**, sobald Treffer angezeigt werden |
| Zur vorherigen oder nächsten Seite wechseln | Über den oberen oder unteren Seitenrand scrollen oder bei fokussiertem Text **Pfeil nach links** oder **Pfeil nach rechts** drücken |
| Mit der Tastatur lesen | **Bild ab** oder **Leertaste** scrollt nach unten. **Bild auf** oder **Umschalt+Leertaste** scrollt nach oben. Drücken Sie die Taste am Seitenrand erneut, um weiterzulesen. |
| Aktuelle Abbildung, Fußnote, Typografie-Einstellungen oder Seitenleiste schließen | **Esc** |

Wenn ein EPUB in seiner Lesereihenfolge ein Kapitel mehrfach aufführt, hat jedes Vorkommen seine eigene Leseposition und seine eigenen Lesezeichen. Links im Buch öffnen das erste Vorkommen in der Hauptlesereihenfolge.

Spine liest zuerst den Buchindex und lädt Kapitel und zugehörige Ressourcen bei Bedarf. Es unterstützt **DRM-freie EPUBs der Versionen 2 und 3** bis **160 MiB** mit scrollbaren Kapiteln und Zoom für einfache einseitige feste Layouts. Pro Kapitel stehen **20 MiB** für eingebettete Ressourcen zur Verfügung. Bilder oberhalb dieses Limits werden durch einen Platzhalter ersetzt. Paginierung, Doppelseiten, Audio, Video und Medienüberlagerungen werden derzeit nicht unterstützt.

Nahe dem Seitenrand bereitet Spine das Nachbarkapitel vor. Eine einzelne Trackpad-Geste endet auf der neu geöffneten Seite. Scrollen Sie über den Seitenrand zurück, landen Sie am Ende der vorigen Seite. Falls ein Kapitel nicht geladen werden kann, starten Sie den Versuch im Lesebereich erneut oder wechseln Sie zur nächsten Seite.

Bücher werden schreibgeschützt geöffnet. Leseposition, Lesezeichen und Darstellungseinstellungen bleiben beim VS-Code-Erweiterungshost. Skripte im Buch und externe Einbettungen werden blockiert. Externe HTTP- und HTTPS-Links öffnen sich bei Auswahl im Browser. Die Erweiterung erfasst keine Telemetriedaten.

## Vergleich mit anderen VS-Code-Readern

**[Office Viewer 4.2.3](https://marketplace.visualstudio.com/items?itemName=cweijan.vscode-office)** öffnet viele Dokumentformate und speichert den EPUB-Lesefortschritt. Spine lädt Kapitel bei Bedarf und brauchte im obigen Test bei dem bebilderten EPUB weniger Zeit bis zur ersten dekodierten Abbildung.

**[Zovo EPUB Viewer](https://marketplace.visualstudio.com/items?itemName=zovo.zovo-epub-reader)** unterstützt paginierte, scrollbare und zweispaltige Layouts, Fußnotenvorschauen sowie die Navigation durch Suchtreffer per Tastatur. Spine erhält das Verlags-CSS, eingebettete Schriften und Inline-SVG und passt einseitige feste Layouts an den Editor an.

**[VSRead](https://marketplace.visualstudio.com/items?itemName=vsread.vsread)** bietet ein Bücherregal, Paginierung und einen Leseverlauf. In Spine können Sie den Originaltext markieren, breite Codeblöcke und Tabellen innerhalb der Seite scrollen und am zuletzt gelesenen Absatz fortfahren.

**[renkun EPUB Reader](https://marketplace.visualstudio.com/items?itemName=renkun.reader)** bietet schnellen Tastaturzugriff, ein Bücherregal und eigene Schriftoptionen für den Reader. Spine öffnet EPUBs in VS-Code-Editor-Tabs, hält die Arbeitsbereichssuche verfügbar und übernimmt die Kontrastdesigns des Editors.

**[Book Reader](https://marketplace.visualstudio.com/items?itemName=lindacong.vscode-book-reader)** unterstützt Markierungen, Notizen, Bildwerkzeuge und Vorlesen. Spine erleichtert das Nachschlagen technischer Verweise mit fortlaufend angezeigten Suchtreffern und Links zu gedruckten Seitenzahlen.

**[PDF & EPUB Book Reader](https://marketplace.visualstudio.com/items?itemName=MilanGarmora.pdf-epub-book-reader)** bietet eine Bibliothek im Arbeitsbereich und exportiert Anmerkungen und Lesezeichen als Markdown. Spine zeigt die Treffer der Buchsuche bereits während der Suche an und kopiert Lesezeichen nach Kapiteln gruppiert als Markdown.

### Vergleich mit Desktop-Readern

**[calibre](https://manual.calibre-ebook.com/viewer.html)** verwaltet eine Buchbibliothek und bietet paginierte und fließende Layouts, Markierungen und eine Vorlesefunktion. Mit Spine lesen Sie technische EPUBs neben Ihrem Code und verwenden die gewohnten Editor-Tastenkürzel.

**[Thorium Reader](https://www.edrlab.org/software/thorium-reader/)** unterstützt barrierefreies EPUB-Lesen, Medienüberlagerungen, Anmerkungen und Bibliothekskataloge. Spine hält ein lokales EPUB als Editor-Tab geöffnet und merkt sich Ihren Absatz, während Sie zum Code oder Terminal wechseln.

**[Foliate](https://github.com/johnfactotum/foliate/releases)** bietet ausgefeilte Typografie, Blättern per Geste, Anmerkungen und eine Vorlesefunktion. Spine hält breite Tabellen und Codeblöcke im Editor, zeigt Fußnoten direkt im Text an und kopiert Lesezeichen nach Kapiteln gruppiert.

[Quellen zum Vergleich, Fehlerberichte und Hinweise zur Implementierung](docs/research.md)

In vier ausgewählten EPUB-Tests des W3C stellten Spine und Office Viewer MathML, eingebettetes SVG, WOFF2-Schriften und ein Bild mit Data-URL dar. Zovo stellte die MathML- und Data-URL-Tests dar. [Testfälle und Beobachtungen](docs/testing.md#w3c-epub-公开用例)

## Feedback und Beiträge

Helfen Sie dabei, Spine zum besten EPUB-Reader in VS Code zu machen. Erzählen Sie uns, was gut funktioniert, melden Sie ein Problem, schlagen Sie eine Funktion vor oder schicken Sie einen Pull Request. Mit einem Screenshot, Schritten zur Reproduktion oder einem kleinen teilbaren EPUB lässt sich Ihre Rückmeldung leichter in einen Test umsetzen. [Feedback geben](https://github.com/Huey97/spine-epub-reader/issues/new/choose) · [Mitwirken](#entwicklung)

## Entwicklung

Installieren Sie Node.js **ab Version 22.2**, um die Erweiterung zu bauen oder zu paketieren.

```sh
npm ci
npm run build
code --extensionDevelopmentPath="$PWD"
```

Führen Sie `npm run package` aus, um eine VSIX-Datei im Verzeichnis `release/` zu erstellen.

Führen Sie `npm test` aus, um Parser und Erweiterungshost zu testen. Für die Webview-Tests führen Sie zuerst `npx playwright-core install chromium` und dann `npm run test:ui` aus.

- [Tests und Benchmarks](docs/testing.md)
- [Vergleich von EPUB-Readern](docs/research.md)
- [Im Marketplace veröffentlichen](docs/publishing.md)

Kleine mit `test/fixtures.mjs` erzeugte EPUBs helfen, Probleme mit der Verlagsgestaltung nachzustellen.

[MIT-Lizenz](https://github.com/Huey97/spine-epub-reader/blob/main/LICENSE) · [Hinweise zu Drittanbietern](THIRD_PARTY_NOTICES.md)
