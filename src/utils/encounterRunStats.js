// Persistent counters use player slot IDs (p1, p2, ...), not display names.
export function readSinnerCounts(row){
 const count=v=>Number.isFinite(Number(v))?Math.max(0,Math.floor(Number(v))):0;
 return {...(row||{}),escaped:count(row?.escaped),fainted:count(row?.fainted),runsLost:count(row?.runsLost)};
}
export function archiveEncounterRun(save,expectedRunCounter,culprit,validSlots){
 const runCounter=Number(save.runCounter||0);
 if(runCounter!==expectedRunCounter)throw new Error("Dieser Run wurde bereits beendet. Bitte prüfe den aktuellen Stand.");
 if(culprit&&!validSlots.includes(culprit))throw new Error("Bitte einen gültigen Spieler auswählen.");
 const totals=Object.fromEntries(Object.entries(save.globalSinnerStats||{}).map(([k,v])=>[k,readSinnerCounts(v)]));
 for(const row of Object.values(save.encounters||{})){
  const key=String(row?.sinner||"").trim();
  if(!validSlots.includes(key))continue;
  if(row.status!=="Entkommen"&&row.status!=="Besiegt")continue;
  const counts=totals[key]||(totals[key]=readSinnerCounts());
  counts[row.status==="Entkommen"?"escaped":"fainted"]++;
 }
 if(culprit){const counts=totals[culprit]||(totals[culprit]=readSinnerCounts());counts.runsLost++;}
 return {encounters:{},globalSinnerStats:totals,runCounter:runCounter+1};
}
