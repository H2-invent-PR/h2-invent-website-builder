# Inhalte

Die Regeln für Ordner und Frontmatter stehen im README des Content-Repos; das Schema selbst in `src/lib/schema.ts`.
Beispiele für jeden Bereich liegen in `content-sample/`.

Prüfungen beim Build:

| Prüfung                                                     | Fehlermeldung nennt     |
| ----------------------------------------------------------- | ----------------------- |
| Pflichtfelder, Typen, unbekannte Felder                     | Datei und Feld          |
| `description` 140 bis 160 Zeichen                           | Datei                   |
| Bild aus `image` oder im Text fehlt                         | Datei und Bildpfad      |
| Alt-Text fehlt                                              | Datei und Bildpfad      |
| `url` einer temp-Seite doppelt oder in reserviertem Bereich | beide Dateien bzw. Pfad |
| `related` verweist ins Leere                                | Datei und Verweis       |
| `robots: noindex` fehlt im geschützten Bereich              | Datei                   |
| Slug nicht in kebab-case                                    | Ordner                  |

temp-Seiten mit `expires` in der Vergangenheit werden nicht gebaut.
