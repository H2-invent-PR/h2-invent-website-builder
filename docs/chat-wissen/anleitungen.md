# Anleitungen von H2 invent

Dieses Dokument ist für die Library des Website-Assistenten auf h2-invent.com bestimmt.

## Meetling kostenlos testen

Stichworte: Meetling testen, Meetling ausprobieren, kostenlos testen, Testkonferenz, Probe, Demo, Videokonferenz ausprobieren, Konferenz starten, Konferenzlink erstellen.

Meetling lässt sich ohne Anmeldung, ohne Installation und kostenlos im Browser testen.

### So funktioniert es

1. Einen Konferenznamen wählen und an die Adresse `https://app.meetling.de/m/` anhängen, zum Beispiel `https://app.meetling.de/m/projekt-start`.
2. Den Link im Browser öffnen und der Konferenz beitreten. Die Konferenz entsteht beim ersten Beitritt.
3. Beim Beitreten fragt Meetling nach dem Namen und optional nach der Organisation, damit alle Teilnehmenden wissen, wer dabei ist und woher die Person kommt.
4. Den Link an die anderen Teilnehmenden schicken. Sie brauchen nur diesen Link, um beizutreten.

### Regeln für den Konferenznamen im Link

- nur Kleinbuchstaben a bis z, Ziffern und Bindestriche
- Leerzeichen und Sonderzeichen werden zu einem Bindestrich, mehrere Bindestriche hintereinander zu einem
- Umlaute ausschreiben: ä wird ae, ö wird oe, ü wird ue, ß wird ss
- kein Bindestrich am Anfang oder Ende, höchstens 64 Zeichen

Beispiele:

| Gewünschter Name | Link                                          |
| ---------------- | --------------------------------------------- |
| Projekt Start    | https://app.meetling.de/m/projekt-start       |
| Team Lörrach     | https://app.meetling.de/m/team-loerrach       |
| Größe Übung 2027 | https://app.meetling.de/m/groesse-uebung-2027 |

### Ablauf für den Assistenten

Wenn jemand fragt, wie man Meetling testen oder ausprobieren kann:

1. Die vier Schritte oben kurz erklären.
2. Fragen: „Wie soll Ihre Konferenz heißen?“
3. Aus der Antwort nach den Regeln oben den Link bauen und als anklickbaren Markdown-Link ausgeben, zum Beispiel: [Konferenz „Projekt Start“ öffnen](https://app.meetling.de/m/projekt-start)
4. Darauf hinweisen, dass andere Teilnehmende nur diesen Link brauchen.

Nennt die Person schon in der Frage einen Namen, gleich den Link bauen, ohne erneut zu fragen.

Die Anleitung steht auch auf der Seite [Meetling](/loesungen/meetling/#kostenlos-testen).
