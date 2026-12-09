# Spielerprofil und Firebase-Preview

Stand 09.12.2026 · Branch feature/draft-bot-overhaul.

## Spielerprofil

Der Profilknopf oben rechts öffnet den globalen Standardnamen und 44 runde Pokémon-Avatare. Das Profil wird unter `pnt_player_profile_v1` im localStorage gespeichert, maximal 20 Zeichen im Namen; bestehende Namen werden einmalig übernommen. Spielbezogene Eingaben überschreiben das globale Profil nicht. Keine Registrierung; Profile sind pro Browserprofil und Origin (Produktions- und Preview-URL getrennt). In Online-Spielen wird die Avatar-ID beim Erstellen/Beitreten im Raum gespeichert. Die Sprite-Dateien stammen aus dem PokeAPI-Sprite-Repository. Neue Profilbilder sind in Versus, Draft-Teamkarten, Online-Guess-Lobby, Memory/Guess-Who und Extra-Party-Spielen eingebunden; Soullink speichert die Avatar-ID. Kein Upload eigener Bilder und keine geräteübergreifende Synchronisierung.

## Firebase-Konfiguration in Cloudflare

Fehler `Expected first argument to doc() ...`: sehr wahrscheinlich ist `db` null, weil die Preview-Build-Variablen fehlen. Vor Raumaktionen wird nun die Firebase-Konfiguration geprüft und die anonyme Anmeldung abgewartet. Häufige Firebase-Fehler werden auf Deutsch ausgegeben; unbekannte technische Details bleiben in der Browserkonsole.

Cloudflare Dashboard → Workers & Pages → ponuztracker → Settings → Variables and Secrets → Preview. Die Variablen aus der funktionierenden Production-Konfiguration beziehungsweise der Firebase-Web-App-Konfiguration für den Preview-Build übernehmen:

- REACT_APP_FIREBASE_API_KEY
- REACT_APP_FIREBASE_AUTH_DOMAIN
- REACT_APP_FIREBASE_PROJECT_ID
- REACT_APP_FIREBASE_STORAGE_BUCKET
- REACT_APP_FIREBASE_MESSAGING_SENDER_ID
- REACT_APP_FIREBASE_APP_ID

Werte nicht in Git einchecken. Speichern und Preview neu deployen (React-Scripts liest die Werte zur Build-Zeit). Bei Auth-Fehlern prüfen, ob anonyme Anmeldung im Firebase-Projekt aktiviert ist und die Preview-Domain für die verwendete Konfiguration zugelassen ist (ggf. Firebase Authentication → Settings → Authorized domains und API-Key-Referrer-Beschränkungen). Keine Firestore-Regeln abschwächen. Für Tests möglichst separates Firebase-Projekt oder ausschließlich neu erstellte Testräume verwenden.

Preview: https://feature-draft-bot-overhaul.ponuztracker.pages.dev

11 direkte Logikprüfungen erfolgreich (Profilmigration, Name, Avatar, unabhängige Spielnamen und Fehlerübersetzung). Kein tatsächlicher Firebase-Lobby-Test; Cloudflare-Konfiguration muss im Dashboard überprüft werden. Master unverändert.

## Preview-Neubau
Nach dem Eintragen der sechs Preview-Variablen wurde ein erneuter Build angestoßen. Vor dem Test die Werte mit Production vergleichen; API-Key und Storage-Bucket waren in den zuletzt gezeigten Screenshots noch unterschiedlich. Keine Zugangsdaten in Git speichern.

Die sechs Preview-Variablen wurden anschließend anhand der Screenshots mit Production abgeglichen. Neuer Build nach dem Abgleich ausgelöst; tatsächlicher Firebase-Verbindungstest weiterhin offen.
