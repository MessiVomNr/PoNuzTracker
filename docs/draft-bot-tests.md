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
