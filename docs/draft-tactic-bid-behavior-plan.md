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


## Umsetzung – Taktik und globales Bietverhalten (09.12.2026)
- Neue Drafts verwenden Bot-Modell v2. Taktik (intern behavior1) bleibt zielabhängig, Bietverhalten (bidBehavior) ist unabhängig vom Schwierigkeitsgrad und Spielziel. 20 globale Stile, getrennte Pools und Duplikatoptionen, Sammelkonfiguration und individuelle Auswahl. Alte fest gewählte zweite Taktiken werden nicht als neue Bietstile missverstanden, sondern auf Keine migriert; bisheriges Zufall bleibt Zufall. Die klassischen reinen Timing-Altwerte sniper/pingpong/mitlaeufer/nachahmer bleiben aus Kompatibilitätsgründen auswählbar, wirken als neutrale Taktik; das eigentliche Timing kommt aus dem neuen Bietstil.
- Taktik entscheidet über Interesse und Preisobergrenze; globale Stile wählen nur erlaubte Schritte und Reaktionszeiten. Rivalen und Revanche verwenden öffentliche Gegnerinformationen, keine Geheimgebote. Bei Blind bleiben Gebotshöhe und Optionen taktisch bestimmt.
- Neue offene Drafts starten den Timer auch ohne erstes Gebot; unverkaufte Angebote können ablaufen, damit keine Bot-Taktik durch erzwungene freiwillige Startgebote umgangen wird. Rotierende Pflichtblinds bleiben unabhängig.
- Schnellsimulation nutzt dieselbe Bietstil-Funktion mit virtueller Zeit; keine exakte Reproduktion von Netzwerklatenz/Browser-Timer/Firestore.
- Neuer Test: `node scripts/test-draft-bots.cjs --styles` (20.100 Kombinationen, 42 vollständige synthetische Drafts, letzter direkter Logiklauf 30.934 erfolgreiche Prüfbedingungen).
- Profil: Szenen-Avatare auf 64 % verkleinert und tiefer platziert, Schatten; 7 Szenen neu komponiert (Meer, Strand, Sonnenuntergang, Wald, Graswiese, Weltall, Schrottplatz), alle 18 bleiben verfügbar. 6 animierte Namensstile + statisch, respektieren reduced motion, Nameffekt wird in neue Online-Räume übernommen. Stabiler Kosmetik-Katalog mit 1.066 Einträgen für spätere Freischaltung.
- Münzen, XP, Level und Shop sind noch nicht aktiv. Spätere serverseitige Fortschrittsverwaltung mit bestätigten Spielabschlüssen, eindeutigen Match-IDs, doppelter Vergabe vorbeugen, Bot-only/Schnellsimulationen standardmäßig ohne Belohnung (Vorschlag), Preise und Levelkurve noch abstimmen. Aktuell alle Kosmetika frei.
- Branch feature/draft-bot-overhaul; vollständiger Browser-, Echtzeit-/Firebase-Test und letzter Cloudflare-Build noch zu prüfen. Produktionsbranch master unverändert.
