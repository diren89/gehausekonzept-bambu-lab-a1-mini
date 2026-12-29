# Gehäusekonzept für den Bambu Lab A1 mini

Ein Gehäuse zum Selberbauen mit Sichtfenstern, Absaugung (Filter und Schlauch), Hygrometer, Spulenhalter und 3-fach-Steckdosenleiste. Der Rahmen besteht aus 118 gedruckten PETG-Teilen, dazu kommen sechs zugeschnittene Platten und zwölf Gewindestangen M4.

> **Entwurf, noch nicht gebaut und nicht zertifiziert.** PETG ist brennbar, und das Gehäuse schaltet bei Überhitzung nicht selbst ab. Nur unter Aufsicht drucken, Rauchmelder aufhängen und den Entwurf vor der Benutzung von einer Fachperson prüfen lassen. Vor dem Bestellen Drucker, Bettweg, Hygrometer und Steckdosenleiste nachmessen, das Modell rechnet hier mit angenommenen Maßen.

Website: https://diren89.github.io/gehausekonzept-bambu-lab-a1-mini/ mit [Bauanleitung](https://diren89.github.io/gehausekonzept-bambu-lab-a1-mini/anleitung.html), 3D-Ansicht und allen Downloads.

## Inhalt

| Ordner | Inhalt |
|---|---|
| `cad/projekt/` | 3D-Modell: Bauteile (`*.part.txt`), Baugruppen (`*.asm.txt`), Belastungsprüfungen (`*.test.txt`, `*.stress.txt`), Bauanleitung und Einkaufsliste (`build_it.tab.txt`) |
| `cad/berechnung/` | Rechnungen zu Kippen und Biegung der Bodenplatte |
| `schnittdateien/` | DXF je Platte im Maßstab 1:1 in Millimetern, Zeichnungen als PDF, Erzeuger `dxf.py` |
| `druckdateien/platten/` | 14 fertig belegte Druckplatten für den A1 mini (3MF) mit Wänden und Füllung je Teil |
| `druckdateien/stl/` | 23 Einzelteile, Stückzahlen stehen in der Bauanleitung |
| `druckdateien/gehaeuse-a1-mini.step` | Ganze Baugruppe als CAD-Modell |
| `website/web/` | Fertige Produktseite und Bauanleitung |
| `website/quelle/` | Vorlage, Modell-Export und Bauskripte der Seite |
| `website/pruefung/` | Playwright-Skripte für Bildschirmfotos und Funktionstests |

## Website ansehen

```sh
python3 website/quelle/anleitung_build.py   # erzeugt die Downloads
python3 -m http.server 8124 --directory website/web
```

Dann `http://localhost:8124` öffnen.

## Website ändern

Texte und Aufbau stehen in `website/quelle/seite.html`, Stil und 3D in `website/web/seite.css` und `website/web/seite.js`. Die Bauanleitung kommt aus `website/quelle/anleitung.html` und `cad/projekt/build_it.tab.txt`. `website/web/index.html` und `anleitung.html` werden erzeugt, also nicht direkt ändern:

```sh
python3 website/quelle/site_build.py   # Produktseite
python3 website/quelle/anleitung_build.py   # Bauanleitung und Downloads, danach ausführen
python3 website/quelle/site_model.py   # daten/modell.json aus dem Modell-Export
python3 website/quelle/site_svg.py     # Zeichnungen aus den DXF-Dateien, braucht ezdxf
```

Tests, bei laufendem Server auf Port 8124: `node website/pruefung/test.js`, Bauanleitung: `node website/pruefung/anleitung.js 1440 dark 1 15 30`

Jeder Push auf `main` veröffentlicht die Website über `.github/workflows/pages.yml`. Dafür muss unter Settings > Pages als Source einmalig „GitHub Actions“ gewählt sein.

## Lizenz

- **Modell, Druck- und Schnittdateien, Bauanleitung, Texte und Bilder:** [CC BY-SA 4.0](https://creativecommons.org/licenses/by-sa/4.0/deed.de), © 2026 diren89, Volltext in `LICENSE`. Nachbauen, ändern und verkaufen ist erlaubt. Nenne dabei „diren89“ mit Link auf dieses Repo, kennzeichne Änderungen und gib Bearbeitungen unter derselben Lizenz weiter.
- **Code der Website** (HTML, CSS, JavaScript, Python in `website/`): MIT, Volltext in `website/LICENSE`.
- Fremde Bestandteile behalten ihre eigene Lizenz.

## Fremde Bestandteile

- [ODSV](https://github.com/diren89/odsv) Design-System, MIT, `website/web/odsv/LICENSE`
- [three.js](https://threejs.org) r160, MIT, `website/web/lib/LICENSE`

Privates Projekt, keine Verbindung zu Bambu Lab.
