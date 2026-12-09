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
