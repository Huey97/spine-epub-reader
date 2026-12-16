<p align="center"><img src="https://raw.githubusercontent.com/Huey97/spine-epub-reader/main/media/icon.png" width="52" height="52" alt=""></p>

<h1 align="center">Spine EPUB Reader</h1>

<p align="center">
  Lesen Sie EPUB-Fachbücher direkt neben Ihrem Code. Schlagen Sie nach, wie ein Begriff zuvor verwendet wurde, und lesen Sie genau am markierten Wort weiter.
</p>

<p align="center">
  <a href="https://marketplace.visualstudio.com/items?itemName=spine-local.spine-epub-reader">In VS Code installieren</a> · <a href="https://github.com/Huey97/spine-epub-reader/releases/latest">VSIX herunterladen</a> · <a href="#warum-spine">Warum Spine</a> · <a href="#lesen">Lesen</a> ·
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
    <img src="https://raw.githubusercontent.com/Huey97/spine-epub-reader/main/docs/reader.png" width="896" alt="Spine zeigt in VS Code neben dem aktuellen Absatz eine frühere Textstelle zum Transaktionsjournal">
  </picture>
</p>

<p align="center"><sub>VS-Code-Aufnahmen in Originalgröße · <a href="https://raw.githubusercontent.com/Huey97/spine-epub-reader/main/docs/reader.png">Light Modern</a> · <a href="https://raw.githubusercontent.com/Huey97/spine-epub-reader/main/docs/reader-dark.png">Dark Modern</a> · <a href="https://raw.githubusercontent.com/Huey97/spine-epub-reader/main/docs/reader-demo.webp">Demo ansehen</a></sub></p>

## Warum Spine

Sie sind schon im dritten Kapitel. Was war im ersten Kapitel noch einmal mit *journal* gemeint?

1. Markieren Sie `journal` und wählen Sie **Look back**. Der Satz aus dem ersten Kapitel erscheint neben dem aktuellen Absatz.
2. Mit **Open passage** lesen Sie an der Fundstelle weiter. **Back to selection** bringt Sie zum markierten Wort zurück, auch wenn es im selben Absatz zweimal vorkommt.
3. Genügt der eine Satz, drücken Sie **Esc** und lesen Sie weiter. Suchergebnisse und Lesezeichen bleiben erhalten.

- **Aufschlagen und loslesen.** Das Inhaltsverzeichnis öffnen Sie bei Bedarf. Beim Scrollen lädt Spine die benachbarten Kapitel vor. Die Erweiterung ist rund 253 KiB groß.
- **Auch im geteilten Editor gut lesbar.** Reading nutzt eine Serifenschrift für lateinische Texte und passende Schriftformen für Chinesisch, Japanisch und Koreanisch. Der Zeilenabstand richtet sich nach der Sprache. Über das Reglersymbol sehen Sie Änderungen gleich auf der aktuellen Seite. Lange Codeblöcke und breite Tabellen lassen sich einzeln horizontal scrollen.
- **Beispiele in den Editor übernehmen.** Kopieren Sie einen ganzen Codeblock, speichern Sie eine Textstelle oder fügen Sie sie mitsamt Buchtitel und Kapitel als Markdown in Ihre Notizen ein.
- **Im Buch nachschlagen.** Lesen und Suchen laufen auf dem Erweiterungshost von VS Code. Spine erfasst keine Lesetelemetrie und sendet Suchbegriffe an keinen externen Dienst.
- **So haben wir getestet.** Wir haben alle 1.134 Kapitel aus 18 lokalen Büchern geöffnet und 541 gescannte Seiten dekodiert. Dabei waren höchstens fünf Seitenbilder gleichzeitig ins Dokument eingebunden. In acht VS Code-Farbdesigns haben wir außerdem Textkontrast und Zeilenumbrüche geprüft. Beim selben chinesischen Absatz blieben die Zeilenumbrüche gleich. Der Kontrast zwischen Text und Hintergrund lag zwischen 4,75∶1 und 21∶1.

## Installation

Sie benötigen **VS Code ab Version 1.106** mit einem Node.js-Erweiterungshost. Installieren Sie Spine aus dem [Visual Studio Marketplace](https://marketplace.visualstudio.com/items?itemName=spine-local.spine-epub-reader). Für eine manuelle Installation per VSIX folgen Sie den Schritten unten.

1. Laden Sie `spine-epub-reader-*.vsix` von [GitHub Releases](https://github.com/Huey97/spine-epub-reader/releases/latest) herunter.
2. Führen Sie in der Befehlspalette **Erweiterungen: Aus VSIX installieren…** (**Extensions: Install from VSIX…**) aus und wählen Sie die Datei aus.
3. Öffnen Sie eine `.epub`-Datei im Explorer oder führen Sie **Spine EPUB Reader: EPUB öffnen…** aus.

Rufen Sie **Spine EPUB Reader: Leitfaden öffnen** auf, um diese Anleitung in der Anzeigesprache von VS Code zu lesen. Sie ist auf Englisch, vereinfachtem Chinesisch, Japanisch, Koreanisch, Französisch und Deutsch verfügbar.

Falls VS Code EPUBs mit einer anderen Erweiterung öffnet, wählen Sie im Explorer **Mit Spine EPUB Reader öffnen** oder im geöffneten Tab **Editor erneut öffnen mit…** (**Reopen Editor With…**) und anschließend **Spine EPUB Reader**. Ergänzen Sie in den VS-Code-Einstellungen den folgenden Eintrag, um EPUBs standardmäßig mit Spine zu öffnen.

```json
{
  "workbench.editorAssociations": {
    "*.epub": "spine-epub.reader"
  }
}
```

## Lesen

### Nachschlagen, ohne die Lesestelle zu verlieren

Markieren Sie in einem Text mit flexiblem Umbruch einen kurzen Ausdruck innerhalb eines Absatzes. **Look back** zeigt bis zu drei Treffer aus früheren Absätzen, beginnend mit dem nächstgelegenen. Nur **Later** sucht im folgenden Text. Die Auszüge stammen aus dem Buch und zeigen je nach Fundstelle eine Definition oder ein Anwendungsbeispiel.

Mit **Strg/Cmd+F** suchen Sie im ganzen Buch. Die Treffer erscheinen kapitelweise. **Strg/Cmd+Umschalt+F** durchsucht weiterhin den Arbeitsbereich.

- **Nach der Suche zurückkehren.** Öffnen Sie beliebig viele Treffer einer Suche. Ein Klick auf den gebogenen Pfeil unten führt zurück zum ursprünglichen Absatz.
- **Eine Suche wieder aufnehmen.** Lädt VS Code den geöffneten EPUB-Tab neu, bleibt der Suchbegriff im Suchfeld. Spine setzt die bereits gestartete Suche fort, sobald der Bereich **Search** sichtbar ist.
- **Eine Fußnote nachschlagen und weiterlesen.** Öffnen Sie die Vorschau markierter Fußnoten und folgen Sie den darin enthaltenen Verweisen auf weitere Fußnoten direkt im Text. Speichern Sie bis zu 100 Lesezeichen pro Buch und kopieren Sie sie als Markdown, nach Kapiteln gruppiert. Beim nächsten Öffnen können Sie am zuletzt gelesenen Absatz weiterlesen.

### Die aktuelle Seite anpassen

- **Schrift und Größe.** Beim ersten Öffnen ist Reading aktiv. Gespeicherte Einstellungen bleiben beim Update erhalten. Über das Reglersymbol vergleichen Sie Reading und Book default oder wählen eine Schrift mit oder ohne Serifen oder eine installierte Schriftart. Farbdesign und Schriftgröße von 75 bis 200 % lassen sich getrennt einstellen.
- **Zeilenabstand und Breite.** Unter Spacing & layout wählen Sie den automatischen oder einen eigenen Zeilenabstand. Bei horizontalem Text stehen drei Breiten zur Wahl. Bei festem Seitenlayout und Scans können Sie Zoom und Farbdesign ändern.
- **Zwei Seiten nebeneinander lesen.** Standardmäßig scrollen Sie durch den Text. Wählen Sie bei waagerechtem Text unter Spacing & layout die Option Pages. Blättern Sie mit dem Mausrad, den Pfeilschaltflächen oder Bild auf und Bild ab. In einem breiten Editor sehen Sie zwei Seiten. Teilen Sie den Editor oder vergrößern Sie die Schrift, wechselt Spine bei Platzmangel zur Einzelseite. Bei komplexen Layouts bleibt es gegebenenfalls beim Scrollen.
- **Konzentriert lesen.** Das Symbol mit den vier Ecken blendet die Navigation aus. Einstellungen und Rücksprung bleiben erreichbar. Esc schließt zuerst die Einstellungen und beendet beim nächsten Drücken den Fokusmodus.
- **Beim Ändern der Editorgröße die Leseposition behalten.** Wird der Editor höher, erreichen Sie unter Umständen das Kapitelende, bevor der aktuelle Absatz ganz nach oben rückt. Spine merkt sich den Absatz für die nächste Größenänderung oder das erneute Laden des Tabs.
- **Kontrastarme Bildunterschriften in Light und Sepia lesen.** Die beiden Farbdesigns verwenden ihre Text- und Linkfarben für diese Bildunterschriften und behalten die Typografie des Buchs bei.
- **Text auf Farbverläufen im dunklen Design lesen.** Mit **Dark** und Farbdesigns mit hohem Kontrast bleiben Text und Links auf den Farbverläufen des Buchverlags lesbar. Verläufe in reinen Bildbereichen, eingebettete Bilder und Seiten mit festem Layout behalten ihre Gestaltung.

### Beispiele kopieren, Textstellen speichern und Verweisen folgen

- **Ein Beispiel vollständig kopieren.** Bewegen Sie den Mauszeiger in einem Buch mit flexiblem Layout über einen `pre`-Block und klicken Sie auf das Kopiersymbol. Alternativ setzen Sie den Fokus auf den Block und drücken ohne Textauswahl Strg/Cmd+C. Auch Zeilen außerhalb des sichtbaren Bereichs werden kopiert.
- **Die Quelle festhalten.** Markieren Sie im Fließtext bis zu 2.000 Zeichen. **Save excerpt** belegt eines der 100 Lesezeichen pro Buch. Mit **Copy Markdown** kopieren Sie die Auswahl, ohne sie zu speichern. Text aus einem vorformatierten Block wird als Markdown-Codeblock kopiert. Öffnen Sie einen Auszug, hebt Spine die Originalstelle hervor. Lässt sich die Übereinstimmung nicht bestätigen, springt Spine zur gespeicherten Position.
- **Notizen ordnen.** Wählen Sie in den Lesezeichen Open in editor. Spine öffnet Ihre Lesezeichen und Auszüge nach Kapiteln geordnet in einem neuen Markdown-Tab. Sie bestimmen, wann und wo Sie die Datei speichern.
- **Gezielt springen und zurückkehren.** Klicken Sie unten auf die Fortschrittsanzeige. Geben Sie die Kapitelnummer und die Position im Kapitel in Prozent ein. Bei gescannten Kapiteln genügt die Nummer des Scans im Kapitel. Der gebogene Pfeil führt zurück zur vorherigen Stelle. Klicken Sie zum Vergrößern auf den Scan.
- **Im Buch navigieren.** Ist das Inhaltsverzeichnis beim Start geschlossen, erstellt Spine die Kapitelliste und das Menü für gedruckte Seitenzahlen erst beim Öffnen. Beim Filtern langer Inhaltsverzeichnisse bleiben die übergeordneten Überschriften der Treffer sichtbar. Spine versieht gleiche gedruckte Seitenzahlen mit unterschiedlichen Bezeichnungen und öffnet ein eingeklapptes Beispiel, wenn Sie einem Link dorthin folgen.
- **Die Ausgabe prüfen.** Öffnen Sie Book details im Inhaltsverzeichnis. Dort finden Sie Sprache und Kapitelzahl sowie, falls im Buch angegeben, Verlag, Erscheinungsdatum, EPUB-Version und Kennung.
- **Platz im geteilten Editor schaffen.** In einer schmalen Editorgruppe schließen Sie die Seitenleiste über die Schaltfläche zum Schließen oder mit einem Klick auf die Buchseite.
- **Abbildungen im geteilten Editor betrachten.** Über **Enlarge** neben einem eingebetteten Rasterbild zeigen Sie die Bildunterschrift an und vergrößern die Abbildung. Mit **Background** wechseln Sie bei transparenten Diagrammen zwischen hellem und dunklem Hintergrund. Wechseln Sie per Tabulatortaste in die Bildansicht, verschieben Sie den Ausschnitt mit den Pfeiltasten und kehren Sie mit Esc zur Buchseite zurück.

| Aktion | Tastenkürzel |
| --- | --- |
| Text im Buch suchen | **Strg+F** oder **Cmd+F**. Spine übernimmt markierten Text von der Buchseite oder aus einer Fußnote in das Suchfeld. |
| Im Suchfeld zum nächsten oder vorherigen Treffer wechseln | **Eingabetaste** oder **Umschalt+Eingabetaste**, sobald Treffer erscheinen |
| Schnellöffnung oder Befehlspalette von VS Code aus dem Buch aufrufen | **Strg/Cmd+P** oder **Strg/Cmd+Umschalt+P** |
| Zur vorherigen oder nächsten Seite wechseln | Über den oberen oder unteren Seitenrand hinaus scrollen oder **Linkspfeil** bzw. **Rechtspfeil** drücken, wenn der Text den Fokus hat |
| Mit der Tastatur scrollen | **Bild ab** oder **Leertaste** scrollt nach unten, **Bild auf** oder **Umschalt+Leertaste** nach oben. Am Seitenrand drücken Sie die Taste erneut, um weiterzulesen. |
| Geöffnete Abbildung, Fußnotenvorschau, Darstellungsoptionen oder Seitenleiste schließen | **Esc** |

Wenn ein Kapitel in der Lesereihenfolge eines EPUBs mehrfach vorkommt, speichert Spine Lesefortschritt und Lesezeichen für jedes Vorkommen separat. Buchinterne Links führen zum ersten Vorkommen in der Hauptlesereihenfolge.

Spine liest zuerst den Buchindex und lädt Kapitel und Ressourcen bei Bedarf. **DRM-freie EPUBs der Versionen 2 und 3** lassen sich direkt vom Datenträger bis zu **1.024 MiB (1 GiB)** öffnen. Für virtuelle Dateisysteme, die die gesamte Datei an den Erweiterungshost übertragen, gilt ein Limit von **160 MiB**. Kapitel lassen sich scrollen und einfache feste Einzelseitenlayouts vergrößern. Für eingebettete Ressourcen gilt in normalen Kapiteln eine Grenze von **20 MiB**. Weitere lokale Rasterbilder lassen sich über **View illustration** einzeln öffnen. Besteht ein einfach aufgebautes Kapitel ausschließlich aus mindestens drei großen hochformatigen oder annähernd quadratischen Bildern mit Breiten- und Höhenangaben, kann Spine sie beim Scrollen nachladen. Die Nummerierung folgt der Bildreihenfolge im Kapitel und kann von den gedruckten Seitenzahlen abweichen. Pro Bild gilt eine Grenze von **12 MiB**. Spine unterstützt keine Texterkennung (OCR). Doppelseiten sind für Text mit flexiblem Umbruch verfügbar. Vom Verlag fest vorgegebene Doppelseiten, Audio, Video und Media Overlays werden nicht unterstützt.

**Über Kapitelgrenzen hinweg scrollen.** Bei horizontalem Text mit flexiblem Umbruch können der letzte Absatz und die nächste Kapitelüberschrift gleichzeitig zu sehen sein. Um den vorigen Absatz noch einmal zu lesen, scrollen Sie einfach ein Stück zurück. Spine bereitet den Umbruch benachbarter Kapitel vor und hält im Lesebereich höchstens drei Kapitel gleichzeitig offen. Bei großen Kapiteln oder einer langsamen Verbindung kann es kurz dauern. Im Seitenmodus, bei vertikalem Text, Scans, festem Layout und Kapiteln mit eigenem Scrollbereich bleibt die jeweilige Navigation erhalten. Lässt sich ein Kapitel nicht laden, können Sie es erneut versuchen oder überspringen.

**Offline vorlesen lassen.** Markieren Sie eine Textstelle oder klicken Sie auf das Kopfhörersymbol, um beim aktuellen Absatz zu beginnen. Wählen Sie eine Stimme für Mandarin oder Englisch, pausieren Sie die Wiedergabe oder ändern Sie das Tempo. Spine hebt den aktuellen Absatz hervor, überspringt beim Vorlesen eines Kapitels Codeblöcke und stoppt am Ende der Auswahl oder des Kapitels. Wählen Sie beim ersten Mal den Ordner mit beiden Spracharchiven oder bestätigen Sie den Download von rund 360 MiB (Kokoro-Modell von GitHub und sherpa-onnx-Laufzeitumgebung von npm). Mit Remote SSH erzeugt der entfernte Rechner die Sprache und VS Code spielt sie auf Ihrem Computer ab. Der Text wird an keinen Sprachdienst gesendet. Namen und Fachbegriffe können falsch ausgesprochen werden.

Spine öffnet Bücher im Nur-Lese-Modus und speichert Lesefortschritt, Lesezeichen und Darstellungseinstellungen auf dem VS-Code-Erweiterungshost. Es blockiert Skripte im Buch und eingebettete Inhalte aus dem Netz. Externe HTTP- oder HTTPS-Links öffnen sich im Browser, wenn Sie sie auswählen. Spine erfasst keine Telemetriedaten.

## Sprachen und Schriftsysteme

- **Chinesisch, Japanisch und Koreanisch.** Spine unterstützt vereinfachtes und traditionelles Chinesisch, Koreanisch sowie waagerecht und senkrecht gesetztes Japanisch mit Ruby-Lesehilfen. In chinesischem und japanischem Fließtext sorgt etwas Abstand zu lateinischen Buchstaben und Ziffern für ein ruhigeres Schriftbild.
- **Lateinische, kyrillische und griechische Schrift.** Getestet mit Englisch, Französisch, Deutsch, Spanisch, Portugiesisch, Vietnamesisch, Türkisch, Walisisch, Māori, Suaheli, Russisch, Ukrainisch und Griechisch.
- **Schriften mit Leserichtung von rechts nach links und weitere Schriftsysteme.** Getestet mit Arabisch, Hebräisch, Persisch und Urdu sowie mit den Schriften für Bengalisch, Hindi, Nepali, Tamil, Thai, Laotisch, Khmer, Birmanisch, Amharisch, Georgisch, Armenisch, Cherokee und Inuktitut.

Beim Suchen und Kopieren bleiben die Originalzeichen erhalten. Spine verwendet die im EPUB eingebetteten Schriften und die Schriften Ihres Systems. Die Oberfläche des Readers ist auf Englisch und vereinfachtem Chinesisch verfügbar. [Unterstützte Sprachen und Schrifttests](https://github.com/Huey97/spine-epub-reader/blob/main/docs/testing.md#多语言正文)

## Benchmarks

Für den Test verwendeten wir ein **74,3 MiB großes EPUB mit 72 bebilderten Kapiteln** auf einem Linux-x64-Rechner mit VS Code 1.106.3.

| Reader | Zeit von Quick Open bis zur ersten dekodierten Abbildung |
| --- | ---: |
| **Spine 0.7.1** | **400 ms** |
| Zovo EPUB Viewer | 666 ms |
| Office Viewer | 2.841 ms |

Bei 10 Kapitelwechseln dauerte der Wechsel bis zur abgeschlossenen Bilddekodierung in Spine **142 ms im Median und 165 ms am 95. Perzentil (P95)**. Die Zeit bis zur ersten Abbildung haben wir für jeden Reader einmal gemessen. Jeder Reader lief in einem eigenen VS-Code-Profil auf demselben Rechner. [Testaufbau und Ergebnisse](https://github.com/Huey97/spine-epub-reader/blob/main/docs/testing.md#071-性能对照)

Bei allen drei kleinen DAISY-Testbüchern dekodierte Zovo das Cover am schnellsten. Wir öffneten jedes Buch fünfmal pro Reader. Die Mediane je Buch lagen bei **278–299 ms** für Zovo, **332–386 ms** für Spine und **668–679 ms** für Office Viewer. [Öffentliche Testbücher und Messwerte](https://github.com/Huey97/spine-epub-reader/blob/main/docs/testing.md#071-性能对照)

In einem separaten Node.js-Benchmark mit dem bebilderten EPUB haben wir über 12 Durchläufe die EPUB-Engine gemessen. Die erste Gruppe von Suchtreffern lag nach **0,2 ms im Median** vor. Die vollständige Suche dauerte **16,4 ms im Median**. [Benchmark-Skript](https://github.com/Huey97/spine-epub-reader/blob/main/scripts/measure.mjs)

Wir haben Look back zwölfmal von Kapitel 72 aus mit jeweils leerem Absatzcache gestartet. Im Median lag die erste frühere Textstelle nach 0,5 ms vor, alle drei nach 0,9 ms. Die Messung erfasst nur die Verarbeitung in der EPUB-Engine. Die Kommunikation mit VS Code und die Darstellung sind ausgenommen.

## Vergleich mit anderen VS-Code-Readern

[**Office Viewer 4.2.3**](https://marketplace.visualstudio.com/items?itemName=cweijan.vscode-office) öffnet viele Dokumentformate und speichert den Lesefortschritt in EPUBs. Spine lädt Kapitel bei Bedarf. Im Test oben dekodierte Spine die erste Abbildung des Testbuchs früher.

[**Zovo EPUB Viewer**](https://marketplace.visualstudio.com/items?itemName=zovo.zovo-epub-reader) exportiert einzelne Kapitel mit Bildern als Markdown. Beide Reader bieten Scrollen, Doppelseiten, eine Fußnotenvorschau und die Navigation durch Suchtreffer per Tastatur. Mit Spine können Sie frühere Textstellen auf der aktuellen Seite nachlesen. Eingebettete Schriften und Inline-SVG bleiben erhalten.

[**VSRead**](https://marketplace.visualstudio.com/items?itemName=vsread.vsread) bietet ein Bücherregal, seitenweises Lesen und einen Leseverlauf. In Spine können Sie den Originaltext markieren, breite Codeblöcke und Tabellen innerhalb der Seite horizontal scrollen und am zuletzt gelesenen Absatz weiterlesen.

[**renkun EPUB Reader**](https://marketplace.visualstudio.com/items?itemName=renkun.reader) bietet schnellen Zugriff per Tastatur, ein Bücherregal und eigene Schrifteinstellungen für den Reader. Spine öffnet EPUBs in Editor-Tabs von VS Code. Die Arbeitsbereichssuche bleibt verfügbar, und Spine übernimmt aus VS Code die Farbdesigns mit hohem Kontrast.

[**Book Reader**](https://marketplace.visualstudio.com/items?itemName=lindacong.vscode-book-reader) bietet Hervorhebungen, Notizen, Werkzeuge für Bilder und eine Vorlesefunktion. In Spine schlagen Sie technische Verweise nach, indem Sie die nach und nach eingeblendeten Suchtreffer lesen oder Links zu den Seitenangaben der Druckausgabe folgen.

[**PDF & EPUB Book Reader**](https://marketplace.visualstudio.com/items?itemName=MilanGarmora.pdf-epub-book-reader) bietet eine Bibliothek im Arbeitsbereich und exportiert Anmerkungen und Lesezeichen als Markdown. Spine zeigt Suchtreffer bereits beim Durchsuchen des Buchs an und kopiert Lesezeichen als Markdown, nach Kapiteln gruppiert.

### Vergleich mit Desktop-Readern

[**calibre**](https://manual.calibre-ebook.com/viewer.html) verwaltet eine Bibliothek und bietet seitenweise oder fortlaufende Darstellung, Hervorhebungen und eine Vorlesefunktion. Mit Spine lesen Sie ein technisches EPUB neben Ihrem Code und nutzen die vertrauten Tastenkürzel des Editors.

[**Thorium Reader**](https://www.edrlab.org/software/thorium-reader/) bietet Funktionen für barrierefreies Lesen von EPUBs, synchronisierte Text- und Audiowiedergabe (Media Overlays), Anmerkungen und Bibliothekskataloge. In Spine bleibt das lokale EPUB in einem Editor-Tab geöffnet. Spine merkt sich den Absatz, wenn Sie zum Code oder Terminal wechseln.

[**Foliate**](https://github.com/johnfactotum/foliate/releases) bietet sorgfältig abgestimmte Typografie, Umblättern per Geste, Anmerkungen und eine Vorlesefunktion. In Spine bleiben breite Tabellen und Codeblöcke im Editor. Sie können Fußnoten direkt im Text nachschlagen und Lesezeichen nach Kapiteln gruppiert kopieren.

[Quellen zum Vergleich, Fehlerberichte und Hinweise zur Implementierung](https://github.com/Huey97/spine-epub-reader/blob/main/docs/research.md)

In vier ausgewählten EPUB-Tests des W3C zeigten Spine und Office Viewer MathML, eingebettetes SVG, WOFF2-Schriften und ein Bild aus einer Data-URL an. Zovo stellte die Inhalte der MathML- und Data-URL-Tests dar. [Testfälle und Beobachtungen](https://github.com/Huey97/spine-epub-reader/blob/main/docs/testing.md#w3c-epub-公开用例)

## Feedback und Beiträge

Helfen Sie mit, Spine zum besten EPUB-Reader in VS Code zu machen. Sagen Sie uns, was gut funktioniert und wo Sie auf Probleme stoßen. Schlagen Sie eine Funktion vor oder öffnen Sie einen Pull Request. Ein Screenshot, eine kurze Anleitung zum Nachstellen oder ein kleines EPUB, das Sie weitergeben können, hilft uns, aus Ihrer Rückmeldung einen Testfall zu machen. [Feedback geben](https://github.com/Huey97/spine-epub-reader/issues/new/choose) · [Mitwirken](#entwicklung) · [Produktplanung](https://github.com/Huey97/spine-epub-reader/blob/main/docs/roadmap.md)

## Entwicklung

Zum Erstellen und Paketieren der Erweiterung benötigen Sie Node.js **ab Version 22.2**.

```sh
npm ci
npm run build
code --extensionDevelopmentPath="$PWD"
```

Mit `npm run package` erstellen Sie eine VSIX-Datei im Verzeichnis `release/`.

Mit `npm test` prüfen Sie den EPUB-Parser und den Erweiterungshost. Installieren Sie für die Webview-Tests zuerst Chromium mit `npx playwright-core install chromium` und starten Sie die Tests anschließend mit `npm run test:ui`.

- [Tests und Benchmarks](https://github.com/Huey97/spine-epub-reader/blob/main/docs/testing.md)
- [Vergleich von EPUB-Readern](https://github.com/Huey97/spine-epub-reader/blob/main/docs/research.md)
- [Im Marketplace veröffentlichen](https://github.com/Huey97/spine-epub-reader/blob/main/docs/publishing.md)

Mit `test/fixtures.mjs` erzeugen Sie kleine EPUBs, um Probleme mit dem Layout oder der Formatierung eines Buchs nachzustellen.

[MIT-Lizenz](https://github.com/Huey97/spine-epub-reader/blob/main/LICENSE) · [Hinweise zu Drittanbieterkomponenten](THIRD_PARTY_NOTICES.md)
