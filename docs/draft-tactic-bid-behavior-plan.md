# Geplante Trennung von Taktik und Bietverhalten

Stand: 09.12.2026. **Entwurf zur gemeinsamen Abstimmung, noch nicht implementiert.**

## Grundmodell
- Taktik (bisher Verhalten 1): wählt interessante Pokémon, bestimmt den Maximalpreis, Budgetreserve, Zieltyp und Zielwert. Die 40 zielabhängigen Strategien bleiben erhalten; bei höchster BST reagiert dieselbe Taktik auf Summe/Ø. Die 27 klassischen Persönlichkeiten bleiben zunächst erhalten; reine Timing-Eigenschaften werden in einem späteren Schritt aus ihnen herausgelöst, ohne alte Konfigurationen zu verlieren.
- Bietverhalten (bisher Verhalten 2): globale, zielunabhängige Ausführung der Taktik. Steuert Zeitpunkt, Gebotsschritt, Reaktion, Auswahl zwischen bereits erlaubten Geboten. Es darf niemals ein von der Taktik abgelehntes Pokémon kaufen, den Preisdeckel, Budget, Teamlimit oder die Durchschnittsregel überschreiten.
- Schwierigkeit unabhängig davon: Vorschlag, beide Felder bei allen Schwierigkeiten zu erlauben; Schwierigkeit beeinflusst Genauigkeit, Marktanalyse und Reaktionsstreuung. Keine zweite Taktik mehr.
- Beide Felder unabhängig: Zufall, Keine (bei Taktik zielgerechte Basisstrategie), Fest. Duplikate getrennt für Taktik und Bietverhalten. Eigene Pool-Auswahl, Sammelkonfiguration und individuelle Überschreibungen. Zufallswerte erst im Ergebnis sichtbar.

## Kandidaten für globale Bietverhalten
| Name | Regel |
|---|---|
| Blitzbieter | Bietet früh (0,2–0,6 s) auf akzeptierte Angebote. |
| Sniper | Wartet bis zur letzten sicheren Sekunde. |
| Geduldiger | Reagiert erst nach etwa 60–80 % der Gebotszeit. |
| Pingpong | Antwortet zügig auf ein neues Gegengebot. |
| Minimalist | Erhöht immer um die kleinstmögliche Stufe. |
| Sprungbieter | Überspringt 2–5 Gebotsstufen, wenn unter dem Taktikdeckel. |
| Deckelbieter | Setzt früh einen großen Teil seines zulässigen Höchstpreises. |
| Stufensteigerer | Beginnt klein, erhöht Schrittgröße bei anhaltender Konkurrenz. |
| Rivale | Wählt einen Rivalen; bei dessen Höchstgebot schnellere Reaktion, sofern taktisch zulässig. |
| Revanche | Reagiert schneller auf das Team, das ihm zuletzt ein Pokémon weggeschnappt hat. |
| Spitzenjäger | Reagiert schneller gegen das aktuell führende Team. |
| Duellierer | Bleibt bei erlaubten Gegenangeboten eines wiederkehrenden Konkurrenten engagiert. |
| Mitläufer | Bevorzugt eine bereits laufende Auktion gegenüber dem Eröffnen. |
| Eröffner | Gibt bevorzugt das erste freiwillige Gebot ab. |
| Schattenspieler | Unauffällige kleine Schritte, eher späte Gegenangebote. |
| Rhythmuswechsler | Wechselt früh/spät und kleine/große Schritte zwischen Auktionen. |
| Zögerer | Schwankende Reaktionsdauer, ohne die Regeln zu umgehen. |
| Zufallschaot | Wählt pro Auktion zufällige zulässige Zeitpunkte/Schritte. |
| Ruhepol | Mittlere, gleichmäßige Reaktion und moderate Schritte. |
| Präzisionsbieter | Wählt einen Schritt passend zur Restspanne bis zum Preisdeckel. |

Alle Zeiten sind Vorschläge, abhängig vom Timer. Verdeckte Modi: kein Zugriff auf gegnerische geheime Gebote; Timing-Verhalten bestimmt nur Abgabezeit, bei Gleichstand die vorhandene Reihenfolge. Rivale, Revanche und Spitzenjäger dürfen nur öffentlich bekannte Daten früherer Runden nutzen; kein künstlicher Vorteil durch versteckte Infos. Schnellsimulation modelliert später dieselben virtuellen Reaktionszeiten ohne Wartezeit.

## Umsetzung nach Freigabe
1. Neues Schema tactic/bidBehavior mit Migration vorhandener behavior1/behavior2; alte zweite Taktik nicht unbemerkt als neues Bietverhalten interpretieren.
2. Taktik liefert Interesse, maxBid und Grund; ausschließlich Taktik bewertet Ziele. Preisdeckel als harte Schranke.
3. Globale Bietverhalten planen Zeit und Gebotsschritt aus freigegebenen Optionen. Gebotsannahme prüft Regeln erneut; Pflichtblinds bleiben unabhängig.
4. Lobby: zwei getrennte Pools, Sammelpresets, Duplikate getrennt, Tooltips und feste/geheime Auswahl. Ergebnis: Taktik, Bietverhalten, Ausgaben, Kaufverlauf.
5. Tests: jede Taktik mit jedem globalen Verhalten, fünf Schwierigkeitsgrade, drei Modi, Zeitgrenzen, Rivalenwechsel, keine ungültigen Gebote, schneller und echter Ablauf.
