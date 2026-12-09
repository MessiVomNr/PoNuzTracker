// Global bid execution: cannot change a tactic's approval or price ceiling.
export const BID_STYLES={
 blitz:["Blitzbieter","Reagiert sofort auf taktisch geeignete Angebote."],sniper:["Sniper","Bietet kurz vor Ablauf des Timers."],patient:["Geduldiger","Wartet einen großen Teil der Gebotszeit ab."],pingpong:["Pingpong","Antwortet besonders schnell auf Gegengebote."],hesitant:["Zögerer","Reagiert mit wechselnder Verzögerung."],
 minimal:["Minimalist","Erhöht immer um 100 €."],jump:["Sprungbieter","Erhöht um 200–500 €, sofern erlaubt."],ceiling:["Deckelbieter","Nutzt einen großen Teil der erlaubten Preisgrenze."],steps:["Stufensteigerer","Erhöht seine Schritte bei längerem Bietduell."],precision:["Präzisionsbieter","Passt den Schritt an die verbleibende Preisspanne an."],
 rival:["Rivale","Reagiert schneller gegen seinen festen Rivalen."],revenge:["Revanche","Reagiert schneller gegen den letzten Gegner, der ihn öffentlich überboten hat."],leader:["Spitzenjäger","Reagiert schneller gegen das führende Team."],duel:["Duellierer","Antwortet schnell bei wiederholten Gegengeboten."],
 follower:["Mitläufer","Wartet bei der Eröffnung länger."],opener:["Eröffner","Bietet besonders früh bei noch offenen Angeboten."],shadow:["Schattenspieler","Späte, kleine Gebotsschritte."],rhythm:["Rhythmuswechsler","Wechselt den Stil je Auktion."],random:["Zufallschaot","Wählt zufällig einen zulässigen Bietstil."],calm:["Ruhepol","Gleichmäßige Reaktion und moderate Schritte."]
};
export const bidStyleLabel=v=>BID_STYLES[v]?.[0]||(v==="zufall"?"Zufall":"Keine");
export const bidStyleDescription=v=>BID_STYLES[v]?.[1]||(v==="zufall"?"Zufälliger globaler Bietstil.":"Normale Gebotsausführung.");
export const bidStylePool=s=>Object.keys(BID_STYLES).filter(k=>!Array.isArray(s?.allowedBidStyles)||s.allowedBidStyles.includes(k));
export const migrateBidStyle=c=>c?.bidBehavior??(c?.behavior2==="zufall"?"zufall":"none");
export function resolveBidStyles(configs,s,rng=Math.random){
 const pool=bidStylePool(s),unique=s?.allowBidStyleDuplicates===false,used=new Set();
 if(unique)for(const c of configs){const v=migrateBidStyle(c);if(pool.includes(v)){if(used.has(v))throw Error("Doppeltes Bietverhalten: "+bidStyleLabel(v));used.add(v);}}
 return configs.map(c=>{
  const v=migrateBidStyle(c);let bidBehavior=pool.includes(v)?v:"none";
  if(v==="zufall"){const available=pool.filter(x=>!unique||!used.has(x));bidBehavior=available[Math.floor(rng()*available.length)]||"none";if(bidBehavior!=="none")used.add(bidBehavior);}
  return {...c,behavior2:"none",bidBehavior};
 });
}
export function applyUnifiedBotPreset(configs,preset){return configs.map(c=>({...c,difficulty:preset.difficulty??c.difficulty??"veryhard",behavior1:preset.behavior1??c.behavior1??"zufall",behavior2:"none",bidBehavior:preset.bidBehavior??migrateBidStyle(c)}));}
export function executeBidStyle({bot,plan,highestBid=0,highestTeamId=null,seconds=5,round=0,step=0,blind=false,lastWinner=null,leader=null,rng=Math.random}){
 const cap=Math.floor(Number(plan?.cap??plan?.bid??0)/100)*100;
 if(!plan?.bid||cap<highestBid+100)return null;
 let style=bot?.bidBehavior||"none";
 if(style==="rhythm")style=["blitz","shadow","jump","calm"][round%4];
 if(style==="random")style=["blitz","sniper","minimal","jump","calm","precision"][Math.floor(rng()*6)];
 const total=Math.max(200,Number(seconds||5)*1000),safe=Math.max(0,total-1150),normal=Math.min(safe,450+rng()*500);
 let delay=normal,amount=Number(plan.bid);
 const span=cap-highestBid;
 switch(style){
 case "blitz":delay=200+rng()*400;break;
 case "sniper":delay=total-1250;break;
 case "patient":delay=total*(.60+rng()*.18);break;
 case "pingpong":delay=highestBid?120+rng()*220:normal;break;
 case "hesitant":delay=total*(.2+rng()*.6);break;
 case "rival":delay=!blind&&highestTeamId&&highestTeamId===bot.rivalTeamId?120:normal+250;break;
 case "revenge":delay=!blind&&highestTeamId&&highestTeamId===lastWinner?140:normal+250;break;
 case "leader":delay=!blind&&highestTeamId&&highestTeamId===leader?150:normal+250;break;
 case "duel":delay=!blind&&highestBid&&step>=2&&highestTeamId===lastWinner?170:normal;break;
 case "follower":delay=highestBid?normal:total*.65;break;
 case "opener":delay=highestBid?normal:160;break;
 case "shadow":delay=total*.78;amount=highestBid+100;break;
 case "minimal":amount=highestBid+100;break;
 case "jump":amount=highestBid+100*(2+Math.floor(rng()*4));break;
 case "ceiling":amount=highestBid+Math.max(100,span*.85);break;
 case "steps":amount=highestBid+100*Math.min(5,1+Math.floor(step/2));break;
 case "precision":amount=highestBid+Math.max(100,span*.2);break;
 case "calm":delay=650;amount=highestBid+200;break;
 default:break;
 }
 // Blind auctions retain the tactic's chosen amount, no hidden opponent information.
 const bid=blind?Math.min(cap,plan.bid):Math.min(cap,Math.max(highestBid+100,Math.floor(amount/100)*100));
 return {bid,delay:Math.round(Math.max(0,Math.min(safe,delay)))};
}
