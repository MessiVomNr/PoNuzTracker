// Friendly German errors; raw provider diagnostics stay in the developer console.
export const FIREBASE_SETUP_MESSAGE="Die Online-Verbindung ist nicht eingerichtet. In dieser Webseiten-Version fehlt die Firebase-Konfiguration. Bitte informiere den Betreiber.";
export function friendlyError(error,fallback="Das hat leider nicht funktioniert. Bitte versuche es erneut."){
 const msg=String(error?.message||error||""),code=String(error?.code||"");
 if(msg===FIREBASE_SETUP_MESSAGE||/Expected first argument to doc|Firestore \(db\) ist null|Firebase nicht eingerichtet|Firebase ist nicht bereit/i.test(msg))return FIREBASE_SETUP_MESSAGE;
 if(/permission-denied|insufficient permissions|unauthorized(?!-domain)/i.test(code+" "+msg))return "Keine Berechtigung für diese Aktion. Bitte tritt der Lobby erneut bei oder kontaktiere den Betreiber.";
 if(/unauthorized-domain|api-key-not-valid|invalid-api-key|operation-not-allowed|app-not-authorized/i.test(code+" "+msg))return "Die Online-Anmeldung ist für diese Webseiten-Version nicht freigeschaltet. Bitte informiere den Betreiber.";
 if(/network-request-failed|unavailable|client is offline|failed to fetch|networkerror/i.test(code+" "+msg))return "Keine Verbindung zum Online-Dienst. Prüfe deine Internetverbindung und versuche es erneut.";
 if(/resource-exhausted|too-many-requests/i.test(code+" "+msg))return "Der Online-Dienst ist momentan ausgelastet. Bitte versuche es später erneut.";
 if(/^(Bitte|Nur |Du |Dein|Die |Der |Das |Diese |Raum |Lobby |Spieler |Ungültige|Falscher|Code |Nicht |Keine |Zu |Pokémon|Mindestens|Warte|Maximal|Verbindung|Spiel |Aktion|Firebase-Anmeldung|Online-Anmeldung)/.test(msg)&&!code&&!/Firebase:|Firestore|\bError\b/.test(msg))return msg;
 if(error)console.warn("[PoNuzTracker]",error);
 return fallback;
}
