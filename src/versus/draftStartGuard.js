// Firestore map keys can arrive in a different order than local object keys.
// Compare JSON-compatible values recursively; array ordering remains significant.
export function sameDraftConfig(a,b){
 if(a===b)return true;
 if(a===null||b===null||typeof a!=="object"||typeof b!=="object")return false;
 if(Array.isArray(a)||Array.isArray(b))return Array.isArray(a)&&Array.isArray(b)&&a.length===b.length&&a.every((v,i)=>sameDraftConfig(v,b[i]));
 const ak=Object.keys(a).sort(),bk=Object.keys(b).sort();
 return ak.length===bk.length&&ak.every((key,i)=>key===bk[i]&&sameDraftConfig(a[key],b[key]));
}
export function assertDraftStartSnapshot(live,expected,playerId){
 const auction=live?.versus?.auction;
 if(!auction||live.hostPlayerId!==playerId||auction.phase!=="lobby")throw Error("Die Lobby hat sich verändert. Bitte erneut starten.");
 if(!sameDraftConfig(auction.settings||{},expected.settings||{}))throw Error("Die Einstellungen wurden während der Vorbereitung geändert. Bitte erneut starten.");
 if(!sameDraftConfig(auction.teamOwners||{},expected.teamOwners||{})||!sameDraftConfig(auction.teamNames||{},expected.teamNames||{}))throw Error("Die Teambelegung wurde während der Vorbereitung geändert. Bitte erneut starten.");
}
