# A Simple Life – digital

Ein privater digitaler Begleiter für das Roll & Write **„A Simple Life“** von
[Clint Ghosn](https://clintghosn.games), gedacht für **Mac und iPad** (Querformat).
Gespielt wird auf dem **Original-Spielbogen (PDF)**: Die App legt Haken, Kreise und
Kreuze als eigene Ebene darüber, würfelt virtuell und kennt die Regeln.

> **Der Spielbogen ist nicht enthalten.** Beim ersten Start wählt man auf jedem Gerät
> einmal die PDF des gewünschten Bogens (siehe unten). Sie wird nur lokal
> im Browser (IndexedDB) gespeichert und nie hochgeladen. Das Repository enthält
> ausschließlich eigenen Code – keine Grafiken oder Texte des Spiels.

## Unterstützte Bögen

| Bogen | Datei | Besonderheiten |
|---|---|---|
| Klassisch | `A Simple Life Landscape Sheets - v1.3.4.pdf` | Querformat |
| Halloween | `A Simple Life - v1.3.4 - Halloween_Sheet.pdf` | Hochformat, gleiche Regeln, optionales **Kürbisfest** an Tag 6 |
| Winter | `A Simple Life Winter Sheet.pdf` | Hochformat, **eigene Regeln** (Bäume, Kamin, Saloon, Pocket Mine, Schatztruhe …), optionales **Winterfest** (Wichteln) |
| Duell | `A Simple Life v1.3.4 - Competetive Sheet.pdf` oder `A Simple Life v1.3.4 - Different Ways to Play.pdf` (Seite 10) | Hochformat, **2 Spieler auf 2 Geräten** (Mac ↔ iPad, iPad ↔ iPad) |

Beim Start wählt man den Bogen; jede PDF wird einmal pro Gerät geladen (auch per
Drag & Drop, der Bogen wird automatisch erkannt). Spielstand und Bestenliste werden je
Bogen getrennt gespeichert. Hochformat-Bögen spielt man am iPad am besten hochkant.

## Funktionen

- **Geführter Modus**: Würfel antippen → Ort auf dem Bogen antippen. Die App
  prüft, was erlaubt ist, würfelt nötige Würfe (See, Minen, Monster) selbst und setzt
  die Markierungen. Werkzeug-Effekte werden automatisch angewendet. Neuwürfeln gegen
  1 Karotte ist jederzeit möglich (Würfelleiste oder im Ablauf).
- **Stift-Modus**: freies Markieren wie mit dem Bleistift (Haken/Kreis/Kreuz per
  Antippen) und freie Würfel. Ideal zum Korrigieren – danach im geführten Modus weiterspielen.
- **Zoom** (🔍＋/🔍－ oder Taste +/−): ganzer Bogen oder halbe Bogenhöhe, dann scrollbar.
  Hochformat-Bögen werden dabei höchstens bildschirmbreit (kein Seitwärts-Scrollen); bei
  Abläufen scrollt die App die Auswahlfelder automatisch ins Bild.
- **Rückgängig** für jede Aktion (in der Stadt auch einzelne Unteraktionen).
- **Ziele** werden ausgewürfelt (1, 2, 3 oder alle 6) und automatisch abgehakt.
- **Wertung** am Ende direkt in die Felder des Bogens geschrieben, mit Rangstufe.
- **Entspannt-Variante** (−10 Punkte je offenem Ziel statt Niederlage).
- **Bestenliste** lokal auf dem Gerät; Spielstand wird automatisch gespeichert.
- **Offline-fähig** (PWA): über Safari „Zum Home-Bildschirm“ als Vollbild-App.

> **Empfehlung:** Auf dem iPad über *Teilen → Zum Home-Bildschirm*, auf dem Mac in
> Safari über *Ablage → Zum Dock hinzufügen* installieren. Safari löscht sonst unter
> Umständen die lokal gespeicherte PDF, den Spielstand und die Bestenliste, wenn die
> Seite längere Zeit nicht geöffnet wurde.

## Duell (2-Player Competitive)

Jeder spielt auf seinem eigenen Gerät mit eigenem Bogen. Ein Gerät tippt auf
**„Duell eröffnen“**, würfelt die gemeinsamen Ziele aus und zeigt einen Raumcode
(z. B. `HKRT-47`). Das andere Gerät gibt den Code unter **„Duell beitreten“** ein.

- **Würfel:** 2 eigene je Spieler, dazu 3 **gemeinsame**, die das eröffnende Gerät würfelt
  und an beide verteilt. Die App schreibt sie in den Kalender und streicht sie beim
  Benutzen. Gemeinsame Würfel lassen sich nicht verändern (kein Neuwürfeln, keine
  Spitzhacke, kein Handel). Lösen sie See oder Minen aus, wird mit einem Ersatzwürfel
  gewürfelt.
- **Ziele** werden erst am Tagesende abgehakt. Der nächste Tag beginnt, sobald beide
  „Tag beenden“ getippt haben. Dabei wertet die App „1st“ aus (gleicher Tag: beide).
- **Handel** (🤝 in der Würfelleiste und in den Abläufen von See, Minen und Kampf): 1 Karotte
  oder 1 Münze an den Gegner geben, um einen **eigenen** Würfel um ±1 zu ändern. Das
  Karotten-Angebot erscheint beim Gegner als Banner mit *Annehmen/Ablehnen*, eine
  Münze wird automatisch angenommen. Handel lässt sich nicht rückgängig machen.
- **Gegner ansehen:** Oben auf den Namen tippen, dann wird sein Bogen nur zum Ansehen angezeigt
  (grün = verbunden, gelb = verbindet, rot = getrennt).
- **Wertung** wie klassisch plus Feld „Goals“ (5 je Ziel, +5 für „1st“). Man verliert
  nicht durch offene Ziele. Bei Gleichstand gewinnen die meisten Karotten, dann Münzen.

**Verbindung:** WebRTC-Datenkanal über [PeerJS](https://peerjs.com) (MIT, in
`vendor/peerjs`). Der kostenlose öffentliche PeerJS-Dienst vermittelt nur den
Verbindungsaufbau (er sieht den Raumcode und die IP-Adressen), die Spieldaten laufen
direkt zwischen den Geräten. Bricht die Verbindung ab, etwa weil das iPad in den Ruhezustand geht,
verbinden sich die Geräte selbst neu. Der Spielstand liegt auf beiden Geräten.
Zum Testen auf einem Rechner: zwei Tabs mit `?slot=A&net=local` bzw.
`?slot=B&net=local` (Verbindung über BroadcastChannel statt Internet).

Die Graustufen- und die handgezeichnete Fassung des Duell-Bogens (Seite 11/12) werden
nicht unterstützt.

## Auslegungen, wo die Regeln offen sind

- **Inventar voll**: Es gibt nur so viele Kreise wie auf dem Bogen gedruckt. Ist eine
  Reihe voll (auch mit durchgestrichenen Kreisen), verfällt jeder weitere Gewinn.
- **Werkzeug-Symbol im Inventar** (3 ★): wird eingekreist, sobald das Werkzeug die
  erste Stufe erreicht.
- **Spitzhacke**: ±1 darf einen Würfel nicht unter 1 oder über 6 bringen.
- **Stadt verlassen**: Man darf die Stadt vorzeitig verlassen; ohne jede Aktion gilt
  das als Abbruch (Würfel bleibt verfügbar).

### Winter-Bogen

- **„Erhalten“-Ziele** (3 je Feldfrucht, 12 Holz) zählen jeden jemals eingekreisten
  Kreis – auch den vorgedruckten Startkreis und bereits ausgegebene. Ohne den
  vorgedruckten Holz-Kreis wären 12 Holz gar nicht erreichbar (12 Felder).
- **„10 Münzen am Ende“** wird erst nach Tag 10 geprüft.
- **9 Fische / 5 Artefakte** zählen auch verkaufte bzw. verschenkte (gestrichene)
  Fänge – sie wurden ja gefangen bzw. gesammelt. Für Teich- und Museumspunkte zählen
  gestrichene nicht mehr.
- **Verkaufen von Fisch/Artefakt**: Der Haken im Teich/Museum wird durchgestrichen.
- **Schatztruhe**: bei jedem Fehlversuch (1. und 2.) darf man ein noch nicht
  gestrichenes Symbol nehmen; Fische, die schon im Teich sind, werden nicht angeboten.
- **Pocket Mine**: Der eingesetzte Würfel wird neu geworfen (wie bei den Minen).
- **Kamin**: Nach Tag 10 wird nicht mehr geheizt. Ohne Holz bleibt zwangsläufig ein
  Würfel liegen.
- **Würfel ändern** (🥕 neu würfeln, 🍅 umdrehen, 🌽 ±1) geht für die Würfel in der
  Leiste und für jeden Wurf im Ablauf (See, Minen, Kampf, Pocket Mine).
- **Winterfest**: Der Bonus (Geschenk des ausgewürfelten Schenkers) gibt es nur, wenn
  man selbst etwas verschenkt hat.

### Duell

- **Handel:** Der Gebende ändert seinen eigenen Würfel (eigene Würfel, See-, Minen- und
  Kampfwürfe, auch Ersatzwürfel), nicht den des Gegners. Ist das Inventar des
  Empfängers voll, verfällt das Geschenk.
- **Ziele, die man erst nach dem Gegner erfüllt**, bringen 5 Punkte ohne „1st“.

## Lokal starten

```bash
python3 -m http.server 8765
```

Dann <http://localhost:8765> öffnen.

## Auf GitHub Pages veröffentlichen

Die App braucht keinen Build-Schritt. GitHub Pages liefert sie direkt aus dem
Branch `main` (Ordner `/`) aus: **Settings → Pages → Deploy from a branch → main / (root)**.
Jeder Push auf `main` aktualisiert die Seite. `_Vorlagen/` und PDFs sind per
`.gitignore` ausgeschlossen.

Hinweis: Eine Pages-Seite ist öffentlich erreichbar (auch aus einem privaten Repository
mit kostenpflichtigem Plan). Da sie nur den Code ohne Spielmaterial enthält, ist das
unkritisch – ohne eigenen Spielbogen ist die App nicht spielbar.

## Technik

Statische Web-App ohne Build-Schritt: HTML, CSS, ES-Module.
PDF-Darstellung mit [PDF.js](https://mozilla.github.io/pdf.js/) (Apache-2.0, in `vendor/pdfjs`),
Duell-Verbindung mit [PeerJS](https://peerjs.com) (MIT, in `vendor/peerjs`).
Die Feld-Koordinaten in `js/board.js` sind auf den Bogen **v1.3.4 (Querformat)** abgestimmt;
im Menü zeigt „Feld-Raster zeigen“ alle erkannten Felder zur Kontrolle an.
