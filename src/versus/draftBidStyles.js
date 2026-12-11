// Global bid execution: cannot change a tactic's approval or price ceiling.
export const BID_STYLES={
 blitz:["Blitzbieter","Reagiert sofort auf taktisch geeignete Angebote."],sniper:["Sniper","Bietet kurz vor Ablauf des Timers."],patient:["Geduldiger","Wartet einen großen Teil der Gebotszeit ab."],pingpong:["Pingpong","Antwortet besonders schnell auf Gegengebote."],hesitant:["Zögerer","Reagiert mit wechselnder Verzögerung."],
 minimal:["Minimalist","Erhöht immer um 100 €."],jump:["Sprungbieter","Erhöht um 200–500 €, sofern erlaubt."],ceiling:["Deckelbieter","Nutzt einen großen Teil der erlaubten Preisgrenze."],steps:["Stufensteigerer","Erhöht seine Schritte bei längerem Bietduell."],precision:["Präzisionsbieter","Passt den Schritt an die verbleibende Preisspanne an."],
 rival:["Rivale","Reagiert schneller gegen seinen festen Rivalen."],revenge:["Revanche","Reagiert schneller gegen den letzten Gegner, der ihn öffentlich überboten hat."],leader:["Spitzenjäger","Reagiert schneller gegen das führende Team."],duel:["Duellierer","Antwortet schnell bei wiederholten Gegengeboten."],
 follower:["Mitläufer","Wartet bei der Eröffnung länger."],opener:["Eröffner","Bietet besonders früh bei noch offenen Angeboten."],shadow:["Schattenspieler","Späte, kleine Gebotsschritte."],rhythm:["Rhythmuswechsler","Wechselt den Stil je Auktion."],random:["Zufallschaot","Wählt zufällig einen zulässigen Bietstil."],calm:["Ruhepol","Gleichmäßige Reaktion und moderate Schritte."]
};
// Timing and increments are independent. Legacy IDs remain readable.
export const BID_TIMINGS={
 blitz:BID_STYLES.blitz,sniper:BID_STYLES.sniper,patient:BID_STYLES.patient,pingpong:BID_STYLES.pingpong,hesitant:BID_STYLES.hesitant,
 rival:BID_STYLES.rival,revenge:BID_STYLES.revenge,leader:BID_STYLES.leader,duel:BID_STYLES.duel,follower:BID_STYLES.follower,opener:BID_STYLES.opener,
 shadow:["Schattenspieler","Wartet bevorzugt bis in die späte Phase der Auktion."],
 rhythm:["Rhythmuswechsler","Wechselt den Reaktionszeitpunkt je Auktion."],
 random:["Zeit-Chaot","Wählt zufällig eine Reaktionsweise."],
 calm:["Ruhepol","Reagiert mit gleichmäßiger Verzögerung."]
};
export const BID_INCREMENTS={
 minimal:BID_STYLES.minimal,jump:BID_STYLES.jump,ceiling:BID_STYLES.ceiling,steps:BID_STYLES.steps,precision:BID_STYLES.precision,
 moderate:["Moderater Bieter","Erhöht um 200 €, sofern die Preisgrenze es erlaubt."],
 rhythm:["Schrittwechsler","Wechselt zwischen kleinen und größeren Gebotsschritten je Auktion."],
 random:["Schritt-Chaot","Wählt zufällig eine erlaubte Schrittstrategie."]
};
export const BID_AXES=[
 {field:"bidTiming",label:"Bietzeitpunkt",catalog:BID_TIMINGS,poolKey:"allowedBidTimings",duplicateKey:"allowBidTimingDuplicates"},
 {field:"bidIncrement",label:"Gebotsschritte",catalog:BID_INCREMENTS,poolKey:"allowedBidIncrements",duplicateKey:"allowBidIncrementDuplicates"}
];
export const bidStyleLabel=v=>BID_STYLES[v]?.[0]||(v==="zufall"?"Zufall":"Keine");
export const bidStyleDescription=v=>BID_STYLES[v]?.[1]||(v==="zufall"?"Zufälliger globaler Bietstil.":"Normale Gebotsausführung.");
export const bidStylePool=s=>Object.keys(BID_STYLES).filter(k=>!Array.isArray(s?.allowedBidStyles)||s.allowedBidStyles.includes(k));
export const migrateBidStyle=c=>c?.bidBehavior??(c?.behavior2==="zufall"?"zufall":"none");
function legacyAxes(v){
 if(v==="zufall")return {bidTiming:"zufall",bidIncrement:"zufall"};
 return {bidTiming:BID_TIMINGS[v]?v:"none",bidIncrement:v==="shadow"?"minimal":v==="calm"?"moderate":BID_INCREMENTS[v]?v:"none"};
}
export function migrateBidAxes(c){
 const old=legacyAxes(migrateBidStyle(c));
 return Object.fromEntries(BID_AXES.map(a=>[a.field,["zufall","none",...Object.keys(a.catalog)].includes(c?.[a.field])?c[a.field]:old[a.field]]));
}
export const axisLabel=(a,v)=>a.catalog[v]?.[0]||(v==="zufall"?"Zufall":"Standard");
export const axisDescription=(a,v)=>a.catalog[v]?.[1]||(v==="zufall"?"Wird aus dem erlaubten Pool gewählt.":a.field==="bidTiming"?"Normale Reaktionszeit.":"Standard-Gebotsschritt der Taktik.");
export function axisPool(s,a){
 if(Array.isArray(s?.[a.poolKey]))return Object.keys(a.catalog).filter(v=>s[a.poolKey].includes(v));
 if(s?.[a.poolKey]===null||!Array.isArray(s?.allowedBidStyles))return Object.keys(a.catalog);
 const old=s.allowedBidStyles.map(v=>legacyAxes(v)[a.field]);
 return Object.keys(a.catalog).filter(v=>old.includes(v));
}
export const axisDuplicates=(s,a)=>(s?.[a.duplicateKey]??s?.allowBidStyleDuplicates)!==false;
export function bidAxisSettings(s){return Object.fromEntries(BID_AXES.flatMap(a=>[[a.poolKey,axisPool(s,a)],[a.duplicateKey,axisDuplicates(s,a)]]));}
export function resolveBidStyles(configs,s,rng=Math.random){
 const result=configs.map(c=>({...c,...migrateBidAxes(c),behavior2:"none"}));
 for(const a of BID_AXES){
  const pool=axisPool(s,a),unique=!axisDuplicates(s,a),used=new Set();
  if(unique)for(const c of result){const v=c[a.field];if(pool.includes(v)){if(used.has(v))throw Error("Doppelte Auswahl ("+a.label+"): "+axisLabel(a,v));used.add(v);}}
  for(const c of result){const v=c[a.field];let chosen=pool.includes(v)?v:"none";
   if(v==="zufall"){const available=pool.filter(x=>!unique||!used.has(x));chosen=available[Math.floor(rng()*available.length)]||"none";if(chosen!=="none")used.add(chosen);}
   c[a.field]=chosen;
  }
 }
 // Keep the legacy marker for classic price ceiling and existing room compatibility.
 return result.map(c=>({...c,bidBehavior:c.bidTiming!=="none"?c.bidTiming:c.bidIncrement}));
}
export function applyUnifiedBotPreset(configs,preset){
 return configs.map(c=>({...c,...migrateBidAxes(c),difficulty:preset.difficulty??c.difficulty??"veryhard",behavior1:preset.behavior1??c.behavior1??"zufall",behavior2:"none",...Object.fromEntries(BID_AXES.filter(a=>preset[a.field]!==undefined).map(a=>[a.field,preset[a.field]]))}));
}
export function executeBidStyle({bot,plan,highestBid=0,highestTeamId=null,seconds=5,round=0,step=0,blind=false,lastWinner=null,leader=null,rng=Math.random}){
 const cap=Math.floor(Number(plan?.cap??plan?.bid??0)/100)*100;
 if(!Number.isFinite(cap)||!Number.isFinite(plan?.bid)||plan.bid<=0||cap<highestBid+100)return null;
 let {bidTiming:timing,bidIncrement:increment}=migrateBidAxes(bot);
 // Fixed draw order: changing one axis does not affect the other axis' random values.
 const t=rng(),j=rng(),n=rng();
 if(timing==="rhythm")timing=["blitz","shadow","patient","calm"][round%4];
 if(timing==="random")timing=["blitz","sniper","patient","pingpong","calm"][Math.floor(t*5)];
 if(increment==="rhythm")increment=["minimal","jump","precision","moderate"][round%4];
 if(increment==="random")increment=["minimal","jump","ceiling","precision","moderate"][Math.floor(j*5)];
 const total=Math.max(200,Number(seconds||5)*1000),safe=Math.max(0,total-1150),normal=Math.min(safe,450+n*500);
 let delay=normal,amount=Number(plan.bid);
 const span=cap-highestBid;
 switch(timing){
 case "blitz":delay=200+t*400;break;
 case "sniper":delay=total-1250;break;
 case "patient":delay=total*(.60+t*.18);break;
 case "pingpong":delay=highestBid?120+t*220:normal;break;
 case "hesitant":delay=total*(.2+t*.6);break;
 case "rival":delay=!blind&&highestTeamId&&highestTeamId===bot.rivalTeamId?120:normal+250;break;
 case "revenge":delay=!blind&&highestTeamId&&highestTeamId===lastWinner?140:normal+250;break;
 case "leader":delay=!blind&&highestTeamId&&highestTeamId===leader?150:normal+250;break;
 case "duel":delay=!blind&&highestBid&&step>=2&&highestTeamId===lastWinner?170:normal;break;
 case "follower":delay=highestBid?normal:total*.65;break;
 case "opener":delay=highestBid?normal:160;break;
 case "shadow":delay=total*.78;break;
 case "calm":delay=650;break;
 default:break;
 }
 switch(increment){
 case "minimal":amount=highestBid+100;break;
 case "jump":amount=highestBid+100*(2+Math.floor(j*4));break;
 case "ceiling":amount=highestBid+Math.max(100,span*.85);break;
 case "steps":amount=highestBid+100*Math.min(5,1+Math.floor(step/2));break;
 case "precision":amount=highestBid+Math.max(100,span*.2);break;
 case "moderate":amount=highestBid+200;break;
 default:break;
 }
 // Sealed bids have no increments; use the tactical amount.
 const bid=blind?Math.min(cap,plan.bid):Math.min(cap,Math.max(highestBid+100,Math.floor(amount/100)*100));
 return {bid,delay:Math.round(Math.max(0,Math.min(safe,delay)))};
}
