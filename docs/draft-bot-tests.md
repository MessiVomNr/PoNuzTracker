# Draft-Bots – Tests und Balancing

Stand: 09.12.2026 · Entwicklungsbranch `feature/draft-bot-overhaul` (nicht produktiv)

## Lokale Tests unter Windows

PowerShell oder VS-Code-Terminal öffnen, im App-Repository arbeiten (nicht im Obsidian-Vault):

```powershell
cd C:\Users\theol\Pokemon\Pokemon-App
git status
git fetch origin
git switch feature/draft-bot-overhaul
git pull --ff-only origin feature/draft-bot-overhaul
```

Falls die Branch lokal noch nicht existiert, statt `git switch feature/draft-bot-overhaul`:
```powershell
git switch -c feature/draft-bot-overhaul --track origin/feature/draft-bot-overhaul
```

Bei ungesicherten lokalen Änderungen zuerst bewusst committen oder stashen; nicht blind überschreiben.

## Testbefehle

Node.js muss installiert sein (`node --version`). Der reine Logiktest benötigt keine npm-Abhängigkeiten, Firebase-Zugangsdaten oder laufende Webseite.

| Befehl | Umfang |
| --- | --- |
| `node scripts/test-draft-bots.cjs 10` | 50 Drafts – schneller Check |
| `node scripts/test-draft-bots.cjs 100` | 500 Drafts – Standardtest |
| `node scripts/test-draft-bots.cjs 1000` | 5.000 Drafts – umfangreicher Balancing-Test |

Die Zahl ist die Anzahl der simulierten Drafts **je Spielziel** (fünf Ziele). Ohne Argument: 100 je Ziel. Das Skript führt zusätzlich feste Regelprüfungen und klassische Gebotstests aus. Bei einer fehlgeschlagenen Prüfbedingung beendet es sich mit Fehlercode 1.

Ausgabe optional in Datei speichern:
```powershell
node scripts/test-draft-bots.cjs 1000 | Out-File -Encoding utf8 draft-test-results.json
```

## Ausgabe verstehen

- assertions: Anzahl einzelner überprüfter Bedingungen, nicht unabhängige Testfälle.
- iterationsPerGoal: Simulationsanzahl je Ziel.
- winPct: anteilige Siegquote (Gleichstände werden aufgeteilt).
- rest: durchschnittliches Restbudget.
- buys: durchschnittliche Anzahl gekaufter Pokémon.
- disqualified: Anzahl nicht gewerteter Teams.
- Bei acht gleich starken Bots beträgt der rechnerische Vergleichswert 12,5 %.

Letzter dokumentierter Logiklauf am 09.12.2026: 500 simulierte Drafts, 2.813.051 Prüfbedingungen ohne Fehlschlag. Künstliche Pokémon-Daten, keine echten Browser-/Firebase-Integrationstests. Insbesondere hohe BST und niedrige Durchschnitts-BST benötigen weiteres Balancing (Warte-Walter 0 % Siege im letzten Lauf). Meiste Pokémon 12–14 % je Bot, aber die Simulation allein ist kein Nachweis vollständiger Spielbalance.

## Code

- `scripts/test-draft-bots.cjs` – Node-Teststarter
- `src/versus/draftBotTests.js` – Prüfungen und Simulationsmodell
- `src/versus/draftBotPolicies.js` – 40 zielabhängige Strategien, Pflichtblind, Teamlimits
- `src/versus/botEngine.js` – klassische Bots
- `src/versus/draftGoals.js` – Ziele und Wertung
- `src/pages/DuoVersusAuction.jsx` – Lobby und Auktionsablauf

[Entwicklungsbranch auf GitHub](https://github.com/MessiVomNr/PoNuzTracker/tree/feature/draft-bot-overhaul)

## Nächste Schritte vor Veröffentlichung

- [ ] Schwächere Strategien nachbalancieren, insbesondere hohe/niedrige BST; mit realistischen Pokémon-Daten und verschiedenen Draftlängen/Budgets/Teamzahlen testen.
- [ ] Vollständige Persönlichkeitsbeschreibungen, Lobby-Auswahl und Ergebnisanalyse prüfen bzw. vervollständigen.
- [ ] Blind-Single und Blind-Multi über vollständige Runden testen (inkl. Verlierer-Kompensation, mehrere Pflichtgebote, volle Teams, fehlendes Budget, kein freiwilliges Gebot, Gleichstand).
- [ ] Lokal `npm ci` und `npm run build` ausführen; Buildfehler beheben.
- [ ] Cloudflare Pages Branch-Preview prüfen (Produktionsseite https://ponuztracker.pages.dev/; master nicht verändern).
- [ ] Mit zwei echten Browsern/Spielern und Bot-only testen; Hostwechsel, Refresh und parallele Gebote kontrollieren.
- [ ] Erst nach erfolgreichem Test Merge nach master und produktiven Build prüfen.

Die Branch enthält erste Implementierungen; einzelne Funktionen und die vollständige Integration sind noch nicht verifiziert.


## Erweiterte Tests mit echten Pokémon-Daten – 09.12.2026

Der bisherige Befehl bleibt unverändert. Neu: `--matrix` verwendet 1.025 Basisarten aus den PokeAPI-CSV-Daten (BST, Typen, Generation, Entwicklungsfamilie, Legendär/Mythisch). Kein Download beim Test nötig.

```powershell
# 15 Szenarien × 5 Ziele × 10 Durchläufe = 750 Drafts
node scripts/test-draft-bots.cjs 10 --matrix

# 1.500 Drafts (20 pro Szenario und Ziel)
node scripts/test-draft-bots.cjs 20 --matrix

# Nur Standardkonfiguration, 100 je Ziel = 500 Drafts
node scripts/test-draft-bots.cjs 100 --matrix --scenario=baseline

# Nur ein Spielziel und ein Szenario
node scripts/test-draft-bots.cjs 100 --matrix --scenario=multi-forced-compensation --goal=lowBst

# Alternativer Seed und Ergebnisdatei
node scripts/test-draft-bots.cjs 20 --matrix --seed=42 | Out-File -Encoding utf8 draft-matrix-results.json
```

Ohne Anzahl verwendet die Matrix 10 Durchläufe je Kombination. Ohne `--matrix` bleibt der alte Standard 100 je Ziel. Ziel-IDs: `bst`, `lowBst`, `count`, `sameType`, `diverseTypes`. Szenarien: `baseline`, `duel`, `budget`, `long`, `large`, `no-blind`, `single`, `single-short`, `multi`, `multi-compensation`, `multi-forced-compensation`, `multi-tight`, `final-forms`, `base-forms`, `combined`.

Die Matrix nutzt ausgewählte Konfigurationen (kein vollständiges kartesisches Produkt) mit 2–10 Teams, 1.000–50.000 € Budget, 12–96 Runden, Gen 1–9, allen Schwierigkeiten, Pflichtblind an/aus, Teamlimits, Basis-/Endformen und optionalem Ausschluss legendärer/mythischer Arten. Die 1.025 Standardformen verwenden aktuelle PokeAPI-Werte; keine historischen BST/Typen, Mega-/Regionalformen oder separate Pseudo-/Sublegendenfilter. Die Simulation modelliert den offenen Auktionsablauf und verwendet für verdeckte Auktionen dieselbe reine Vergabefunktion wie die Webseite. Timer, Firestore, Netzwerk, Browser und exakte UI-Optionsauswahl sind nicht abgedeckt.

Zusätzliche Dateien:
- `src/versus/draftBotMatrix.js`
- `src/versus/draftBlindSettlement.js`
- `scripts/fixtures/draft-pokemon.json`

**Ergebnisse nach Anpassung (Seed 20261209):**
- Matrix: 1.500 Drafts, 3.906.180 erfolgreiche Prüfbedingungen, keine Partie ohne gewerteten Sieger, 16.124 Pflichtblind-Käufe, 4.452 Verlierer-Kompensationen.
- Alter Regressionstest: 50 Drafts, 288.473 erfolgreiche Prüfbedingungen.
- Baseline mit realen Daten: 500 Drafts, 2.146.582 erfolgreiche Prüfbedingungen. Höchste BST: alle acht Bots 10–18 % anteilige Siegquote. Niedrigste BST: Warte-Walter 17 %, Sicherungs-Simon 3 %, Statistik-Stefan 1 %. Typenvielfalt: Spar-Sarah 26,7 %, Blockade-Benni 4,3 %. Weitere Balanceprüfungen nötig.

Ein Fehler bei freiwilligen Blind-Geboten unterhalb des eigenen Pflichtblinds wurde durch die Matrix entdeckt und behoben. Die Zahlen stammen aus direkter Ausführung der JavaScript-Testmodule, nicht aus einem vollständigen lokalen npm-/Browser-Build. Vor Merge weiterhin Cloudflare-Preview, vollständigen Build und echte Multiplayer-Auktionen testen.


## UI-Überarbeitung und weiteres Balancing – 09.12.2026

Stand des erfolgreich von Cloudflare gebauten Codes: `b9d62ebc7c2b8d68596b24875a626f515a4910be`.
- Branch-Preview: https://feature-draft-bot-overhaul.ponuztracker.pages.dev
- Unveränderliche Preview des geprüften Deployments: https://605c8087.ponuztracker.pages.dev
- Cloudflare-GitHub-Check: success; kein bestätigter Browser-/Multiplayer-Test.

Neu: 67 Persönlichkeitsbeschreibungen, ausklappbare Pool-Auswahl, Live-Rangliste, goldene Pflichtblind-Markierung, sichtbare feste und optional verborgene zufällige Persönlichkeiten, Ergebnis-Kaufstatistiken, lokale Standardform-Daten, feste Zieltypen und Typenhäufigkeit aus dem erlaubten Pool. Offene zielbasierte Auktionen ohne Pflichtblind können auch ohne Gebot enden. Mega-Daten werden separat geladen.

Letzter Logiktest: 1.500 Matrix-Drafts (3.865.353 Prüfbedingungen, keine Partie ohne gewerteten Sieger, 4.434 Kompensationen), 500 Baseline-Drafts (2.124.066 Prüfbedingungen), 50 synthetische Regression-Drafts (287.279 Prüfbedingungen). Summe: 2.050 Drafts, 6.276.698 erfolgreiche Prüfbedingungen; keine fehlenden Persönlichkeitsbeschreibungen. Baseline-Siegquoten (100 Partien je Ziel, acht Bots):
- Hohe BST: 10–18 %.
- Niedrige Durchschnitts-BST: 5–25 %; Sicherungs-Simon 5 %, Statistik-Stefan 16 %.
- Meiste Pokémon: 11,5–16,5 %.
- Meiste eines Typs: 4,8–21 %.
- Typenvielfalt: 8,4–15,6 %.

Nächster Schritt: tatsächliche Vorschau im Browser testen (zuerst Bot-only, dann zwei Clients, alle drei Auktionsmodi, Pflichtblind, Teamlimits, kein Gebot, Verlierer-Kompensation, Ergebnisanzeige und Reconnect). Noch kein Merge mit master. Die Logiktests sind kein Nachweis der korrekten Firebase-Transaktionen und der UI-Darstellung.


## Umsetzung – Taktik und globales Bietverhalten (09.12.2026)
- Neue Drafts verwenden Bot-Modell v2. Taktik (intern behavior1) bleibt zielabhängig, Bietverhalten (bidBehavior) ist unabhängig vom Schwierigkeitsgrad und Spielziel. 20 globale Stile, getrennte Pools und Duplikatoptionen, Sammelkonfiguration und individuelle Auswahl. Alte fest gewählte zweite Taktiken werden nicht als neue Bietstile missverstanden, sondern auf Keine migriert; bisheriges Zufall bleibt Zufall. Die klassischen reinen Timing-Altwerte sniper/pingpong/mitlaeufer/nachahmer bleiben aus Kompatibilitätsgründen auswählbar, wirken als neutrale Taktik; das eigentliche Timing kommt aus dem neuen Bietstil.
- Taktik entscheidet über Interesse und Preisobergrenze; globale Stile wählen nur erlaubte Schritte und Reaktionszeiten. Rivalen und Revanche verwenden öffentliche Gegnerinformationen, keine Geheimgebote. Bei Blind bleiben Gebotshöhe und Optionen taktisch bestimmt.
- Neue offene Drafts starten den Timer auch ohne erstes Gebot; unverkaufte Angebote können ablaufen, damit keine Bot-Taktik durch erzwungene freiwillige Startgebote umgangen wird. Rotierende Pflichtblinds bleiben unabhängig.
- Schnellsimulation nutzt dieselbe Bietstil-Funktion mit virtueller Zeit; keine exakte Reproduktion von Netzwerklatenz/Browser-Timer/Firestore.
- Neuer Test: `node scripts/test-draft-bots.cjs --styles` (20.100 Kombinationen, 42 vollständige synthetische Drafts, letzter direkter Logiklauf 30.934 erfolgreiche Prüfbedingungen).
- Profil: Szenen-Avatare auf 64 % verkleinert und tiefer platziert, Schatten; 7 Szenen neu komponiert (Meer, Strand, Sonnenuntergang, Wald, Graswiese, Weltall, Schrottplatz), alle 18 bleiben verfügbar. 6 animierte Namensstile + statisch, respektieren reduced motion, Nameffekt wird in neue Online-Räume übernommen. Stabiler Kosmetik-Katalog mit 1.066 Einträgen für spätere Freischaltung.
- Münzen, XP, Level und Shop sind noch nicht aktiv. Spätere serverseitige Fortschrittsverwaltung mit bestätigten Spielabschlüssen, eindeutigen Match-IDs, doppelter Vergabe vorbeugen, Bot-only/Schnellsimulationen standardmäßig ohne Belohnung (Vorschlag), Preise und Levelkurve noch abstimmen. Aktuell alle Kosmetika frei.
- Branch feature/draft-bot-overhaul; vollständiger Browser-, Echtzeit-/Firebase-Test und letzter Cloudflare-Build noch zu prüfen. Produktionsbranch master unverändert.

## Aktualisierung: getrennte Bietzeitpunkte und Gebotsschritte

Die bisherige gemeinsame Bietverhalten-Auswahl wird durch zwei unabhängige Slots ersetzt. Taktik bleibt unverändert. Jeder Slot besitzt einen eigenen Zufallspool und eine eigene Duplikatoption. Sammelpresets 1×/2×/3× Zufall sowie Keine. Alte kombinierte Stile werden migriert: Schattenspieler → späte Reaktion + Minimalist, Ruhepol → gleichmäßige Reaktion + moderater Schritt. Alte reine Timing- oder Schrittstile behalten ihre jeweilige Eigenschaft, der andere Slot nutzt Standard. Zufall wird auf beide Slots verteilt. Die Schnellsimulation nutzt dieselbe Ausführung. In Blind-Auktionen gibt es keine Gebotsschritte, der taktische Gebotsbetrag bleibt unverändert.

### Bietzeitpunkt

| Auswahl | Beschreibung |
|---|---|
| Blitzbieter | Reagiert sofort auf taktisch geeignete Angebote. |
| Sniper | Bietet kurz vor Ablauf des Timers. |
| Geduldiger | Wartet einen großen Teil der Gebotszeit ab. |
| Pingpong | Antwortet besonders schnell auf Gegengebote. |
| Zögerer | Reagiert mit wechselnder Verzögerung. |
| Rivale | Reagiert schneller gegen seinen festen Rivalen. |
| Revanche | Reagiert schneller gegen den letzten Gegner, der ihn öffentlich überboten hat. |
| Spitzenjäger | Reagiert schneller gegen das führende Team. |
| Duellierer | Antwortet schnell bei wiederholten Gegengeboten. |
| Mitläufer | Wartet bei der Eröffnung länger. |
| Eröffner | Bietet besonders früh bei noch offenen Angeboten. |
| Schattenspieler | Wartet bevorzugt bis in die späte Phase der Auktion. |
| Rhythmuswechsler | Wechselt den Reaktionszeitpunkt je Auktion. |
| Zeit-Chaot | Wählt zufällig eine Reaktionsweise. |
| Ruhepol | Reagiert mit gleichmäßiger Verzögerung. |

### Gebotsschritte

| Auswahl | Beschreibung |
|---|---|
| Minimalist | Erhöht immer um 100 €. |
| Sprungbieter | Erhöht um 200–500 €, sofern erlaubt. |
| Deckelbieter | Nutzt einen großen Teil der erlaubten Preisgrenze. |
| Stufensteigerer | Erhöht seine Schritte bei längerem Bietduell. |
| Präzisionsbieter | Passt den Schritt an die verbleibende Preisspanne an. |
| Moderater Bieter | Erhöht um 200 €, sofern die Preisgrenze es erlaubt. |
| Schrittwechsler | Wechselt zwischen kleinen und größeren Gebotsschritten je Auktion. |
| Schritt-Chaot | Wählt zufällig eine erlaubte Schrittstrategie. |

Testbefehl: `node scripts/test-draft-bots.cjs --styles`. Direkter Logiklauf: 120.600 Kombinationen, 42 vollständige synthetische Drafts, 182.444 erfolgreiche Prüfbedingungen. Kein abschließender Browser-/Multiplayer-Test.

## Low-BST-Budgetplanung – 09.12.2026
Praxisfehler: Ein Bot kaufte Raupy für 9.800 von 10.000 €, obwohl bei Mindestanzahl 3 noch zwei Pokémon fehlten. Die alte Reserve von 100 € pro fehlendem Pokémon war zu niedrig; am Ende konnte die erwartete verbleibende Kaufzahl die Grenze auf fast das ganze Budget setzen. Neue gemeinsame freiwillige Bot-Grenze (lowBstBotBudgetCap): Bei mindestens zwei fehlenden Pokémon maximal 125 % des verfügbaren Restbudgets geteilt durch die Anzahl noch fehlender Pokémon, auf 100 € abgerundet; bestehende Pflichtblind-Verpflichtungen und absolute Mindestreserve bleiben berücksichtigt. Beispiel 10.000 €, drei fehlend: max. 4.100 €; danach 5.900 €, zwei fehlend: max. 3.600 €; Rest mindestens 2.300 € für letzten Platz. Die tatsächliche Taktik kann niedrigere Gebote wählen. Knappheit an verbleibenden Angeboten erhöht die Priorität der Qualifikation; nur beim letzten benötigten Pokémon kann gegen Ende der ganze Rest freigegeben werden. Freiwillige Käufe nach Erreichen des Minimums müssen weiter den Ø verbessern. Keine Änderung für Menschen, Pflichtblinds, Kompensation oder andere Ziele. Auch Schnellsimulation nutzt die Policy; Live-Transaktionen prüfen den Preisdeckel erneut. Bei deaktivierter Mindestanzahl keine zusätzliche Mehrplatzreserve.
Vergleich: je 50 synthetische offene Drafts pro Variante (8 zufällige sehr harte Bots, Gen-1-Basiswerte, 10.000 €, Min 3/Max 6, zufällige Timing-/Schrittstile; ohne Evolutionsfamilien-Ausschluss): bei 24 Auktionen mit Pflichtblind sank die Zahl nicht qualifizierter Teams von 86/400 auf 10/400, ohne Pflichtblind von 75 auf 17; bei 32 Auktionen beide Varianten neu 0/400. Keine Garantie bei knappem Pool. Zusätzliche Tests: 25 Standard-Simulationen/146.027 Prüfbedingungen, 120.600 Kombinationen + 42 Schnellsimulationen/182.444 Prüfbedingungen, 75 Low-BST-Matrix-Drafts/104.792 Prüfbedingungen (0 nicht qualifizierte Teams in diesem Matrixlauf). Alle Assertions erfolgreich. Browser-/Cloudflare-Test noch offen.

## Low-BST – zielabhängige Preisgrenze
Zusätzlich zur Mindestteam-Budgetreserve begrenzt lowBstBotOfferCap freiwillige Gebote nach tatsächlicher Basiswertsumme (stetige absteigende Qualitätskurve). Niedrige BST werden bevorzugt; hohe BST sind günstige Füller, bei knappen Angeboten steigt die Qualifikationspriorität. Nach Erreichen des Minimums muss der Kauf den Ø senken, und die Preisgrenze hängt zusätzlich von der tatsächlichen durchschnittlichen Verbesserung ab. Nur beim letzten fehlenden Pokémon in der letzten Runde kann der ganze verfügbare Rest verwendet werden. Pflichtblind und Kompensation unverändert. Live-Transaktionen und Schnellsimulation berücksichtigen die gemeinsame Policy. Vergleich mit bisheriger Budgetreserve: je 50 offene Gen-1-Testdrafts pro Konfiguration, 8 zufällige sehr harte Bots, 10.000 €, Min 3/Max 6, zufällige Bietzeitpunkte/-schritte, ohne Evolutionsfamilien-Ausschluss. 32 Auktionen mit Pflichtblind: Durchschnittspreis für BST >=450 von 1.788 auf 784 €, nicht qualifizierte Teams 0/400 in beiden Varianten; 48 ohne Pflichtblind: Ø BST qualifizierter Teams 388→378, Preis hoher BST 797→624 €, alle qualifiziert. Bei nur 24 Angeboten ist die strengere Strategie ein Trade-off: mit Pflichtblind 10→28 nicht qualifiziert, ohne 17→24. Für 8×3 Mindestplätze mindestens 24 Angebote nötig, besser 32–48. Tests: 146.674 + 182.444 + 102.065 erfolgreiche Prüfbedingungen, 120.600 Kombinationen und 142 vollständige Testdrafts; 75 Low-BST-Matrix-Drafts ohne Disqualifikation. Browser-/Cloudflare-Test offen.
