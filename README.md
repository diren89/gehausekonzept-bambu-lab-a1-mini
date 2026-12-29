# Gehäusekonzept für den Bambu Lab A1 mini

Ein Gehäuse zum Selberbauen mit Sichtfenstern, Absaugung (Filter und Schlauch), Hygrometer, Spulenhalter und 3-fach-Steckdosenleiste. Der Rahmen besteht aus 118 gedruckten PETG-Teilen, dazu kommen sechs zugeschnittene Platten und zwölf Gewindestangen M4.

> **Entwurf, noch nicht gebaut und nicht zertifiziert.** PETG ist brennbar, und das Gehäuse schaltet bei Überhitzung nicht selbst ab. Nur unter Aufsicht drucken, Rauchmelder aufhängen und den Entwurf vor der Benutzung von einer Fachperson prüfen lassen. Vor dem Bestellen Drucker, Bettweg, Hygrometer und Steckdosenleiste nachmessen, das Modell rechnet hier mit angenommenen Maßen.

## Inhalt

| Ordner | Inhalt |
|---|---|
| `cad/projekt/` | 3D-Modell: Bauteile (`*.part.txt`), Baugruppen (`*.asm.txt`), Belastungsprüfungen (`*.test.txt`, `*.stress.txt`), Bauanleitung und Einkaufsliste (`build_it.tab.txt`) |
| `cad/berechnung/` | Rechnungen zu Kippen und Biegung der Bodenplatte |
| `schnittdateien/` | DXF je Platte im Maßstab 1:1 in Millimetern, Zeichnungen als PDF, Erzeuger `dxf.py` |
| `website/web/` | Fertige Produktseite |
| `website/quelle/` | Vorlage, Modell-Export und Bauskripte der Seite |
| `website/pruefung/` | Playwright-Skripte für Bildschirmfotos und Funktionstests |

## Website ansehen

```sh
python3 -m http.server 8124 --directory website/web
```

Dann `http://localhost:8124` öffnen. „Alle Dateien laden“ und „SVG laden“ funktionieren nur in Claude, lokal gibt es „DXF kopieren“ und die Dateien in `schnittdateien/`.

## Website ändern

Texte und Aufbau stehen in `website/quelle/seite.html`, Stil und 3D in `website/web/seite.css` und `website/web/seite.js`. `website/web/index.html` wird erzeugt, also nicht direkt ändern:

```sh
python3 website/quelle/site_build.py   # Seite
python3 website/quelle/site_model.py   # daten/modell.json aus dem Modell-Export
python3 website/quelle/site_svg.py     # Zeichnungen aus den DXF-Dateien, braucht ezdxf
```

Tests, bei laufendem Server auf Port 8124: `node website/pruefung/test.js`

## Fremde Bestandteile

- [ODSV](https://github.com/diren89/odsv) Design-System, MIT, `website/web/odsv/LICENSE`
- [three.js](https://threejs.org) r160, MIT, `website/web/lib/LICENSE`

Privates Projekt, keine Verbindung zu Bambu Lab.
