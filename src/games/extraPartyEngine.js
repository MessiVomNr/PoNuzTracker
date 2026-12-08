import {shuffle,poolOf,nameOf} from "./partyGameEngine";
export const nextPlayer=(p,n)=>(p+1)%n;
export const JOKERS=[["randomDelete","Zufällig löschen"],["targetDelete","Gezielt löschen"],["randomSteal","Zufällig klauen"],["targetSteal","Gezielt klauen"],["swap","Zufällig tauschen"]];
export const defaults={handSize:5,resetMax:400,target:30,slots:10,offers:30,visibility:"full",steal:false,jokers:Object.fromEntries(JOKERS.map(([k])=>[k,1])),size:8,fleetCount:3,fleetLengths:[4,3,2],fleetShapes:["straight","straight","straight"],samePokemon:true,noTouch:false,hitAgain:true};
export function validClaim(previous,claim,resetMax=400){return Number.isInteger(claim)&&claim>=100&&claim<=800&&(previous==null||previous>=600?claim<resetMax:claim>previous);}
export function sampleIds(gens,n){const pool=poolOf(gens);if(pool.length<n)throw Error("Zu wenige Pokémon für diese Einstellungen.");return shuffle(pool).slice(0,n);}
export function bestPlayers(scores){const best=Math.max(...scores);return scores.map((s,i)=>s===best?i:-1).filter(i=>i>=0);}
export const total=team=>team.reduce((n,p)=>n+p.bst,0);
function draw(s,player,n){
 const hands=s.hands.map(h=>[...h]),deck=[...s.deck];let cursor=s.cursor;
 for(let i=0;i<n;i++){hands[player].push(deck.length?deck.pop():s.reserve[cursor++%s.reserve.length]);}
 return {...s,hands,deck,cursor};
}
function finishBluff(s){return Math.max(...s.scores)>=s.config.target?{...s,phase:"finished",winners:bestPlayers(s.scores)}:s;}
function refill(s,p){if(s.hands[p].length)return s;const scores=[...s.scores];scores[p]+=10;return draw({...s,scores},p,5);}
export function createBluff(cards,n,config){
 if(cards.length<n*config.handSize+2)throw Error("Zu wenige Karten.");
 return {kind:"bluff",phase:"play",turn:0,n,config,hands:Array.from({length:n},(_,i)=>cards.slice(i*config.handSize,(i+1)*config.handSize)),deck:cards.slice(n*config.handSize),reserve:cards,cursor:0,scores:Array(n).fill(0),last:null,pile:0,notice:"",event:null};
}
export function bluffPlay(s,actor,index,claim){
 if(s.phase!=="play"||actor!==s.turn||!s.hands[actor]?.[index]||s.last&&s.hands[s.last.player].length===0||!validClaim(s.last?.claim??null,claim,s.config.resetMax))return s;
 const hands=s.hands.map(h=>[...h]),card=hands[actor].splice(index,1)[0];
 return {...s,hands,seq:(s.seq||0)+1,last:{player:actor,card,claim,accepted:false,seq:(s.seq||0)+1},accepts:[],pile:s.pile+1,turn:nextPlayer(actor,s.n),notice:"",event:null};
}
export function bluffAccept(s,actor){
 if(s.phase!=="play"||actor<0||actor>=s.n||!s.last||actor===s.last.player||s.hands[s.last.player].length||(s.accepts||[]).includes(actor))return s;
 const accepts=[...(s.accepts||[]),actor];if(accepts.length<s.n-1)return {...s,accepts};
 const p=s.last.player;return finishBluff({...refill(s,p),last:{...s.last,accepted:true},accepts,notice:"10 Bonuspunkte für eine leere Hand. Fünf neue Karten!",event:null});
}
export function bluffChallenge(s,actor){
 if(s.phase!=="play"||!s.last||actor===s.last.player||s.last.accepted||(s.accepts||[]).includes(actor)||actor<0||actor>=s.n)return s;
 const last=s.last,truth=last.card.bst===last.claim,loser=truth?actor:last.player,winner=truth?last.player:actor;
 const scores=[...s.scores];scores[winner]+=s.pile;
 let next=draw({...s,scores,phase:"reveal",last:null,pile:0,turn:loser,event:{...last,truth,loser,winner,points:s.pile,challenger:actor},acks:[]},loser,2);
 if(truth)next=refill(next,last.player);
 return next;
}
export function bluffContinue(s,actor){if(s.phase!=="reveal"||actor<0||actor>=s.n||s.acks.includes(actor))return s;const acks=[...s.acks,actor];return acks.length===s.n?finishBluff({...s,phase:"play",acks,event:null}):{...s,acks};}
export function botBluff(s,random=Math.random){
 const p=1;if(s.phase==="reveal")return bluffContinue(s,p);if(s.phase!=="play")return s;
 if(s.last&&s.last.player!==p&&!s.last.accepted&&!(s.accepts||[]).includes(p)&&(random()<.23||s.last.claim>=780))return bluffChallenge(s,p);
 if(s.last&&s.hands[s.last.player].length===0&&s.last.player!==p)return bluffAccept(s,p);
 if(s.turn!==p)return s;
 if(s.last&&s.hands[s.last.player].length===0)return s;
 const prev=s.last?.claim??null,hand=s.hands[p],honest=hand.findIndex(c=>validClaim(prev,c.bst,s.config.resetMax));
 if(honest>=0&&random()<.8)return bluffPlay(s,p,honest,hand[honest].bst);
 const claim=prev==null||prev>=600?s.config.resetMax-10:prev+Math.min(20,800-prev);
 return bluffPlay(s,p,0,claim);
}
export function createImposter(ids,n,config,round=1,scores=Array(n).fill(0)){
 return {kind:"imposter",phase:"reveal",turn:0,n,config,ids,id:ids[(round-1)%ids.length],spy:Math.floor(Math.random()*n),ready:[],votes:{},round,scores,event:null,messages:[]};
}
function imposterEnd(s,spyWins){const winners=spyWins?[s.spy]:Array.from({length:s.n},(_,i)=>i).filter(i=>i!==s.spy),scores=s.scores.map((v,i)=>v+(winners.includes(i)?1:0));return {...s,phase:"finished",scores,winners,event:{spyWins}};}
export function imposterAction(s,p,a){
 if(p<0||p>=s.n)return s;
 if(a.type==="message"&&["talk","vote"].includes(s.phase)){const message=String(a.text||"").trim().slice(0,240);return message?{...s,messages:[...(s.messages||[]),{player:p,text:message}].slice(-60)}:s;}
 if(a.type==="ready"&&s.phase==="reveal"&&!s.ready.includes(p)){const ready=[...s.ready,p];return {...s,ready,phase:ready.length===s.n?"talk":"reveal",turn:nextPlayer(p,s.n)};}
 if(a.type==="revealSpy"&&["reveal","talk","vote"].includes(s.phase)&&p===s.spy)return {...s,phase:"guess",turn:p};
 if(a.type==="guess"&&["reveal","talk","vote","guess"].includes(s.phase)&&p===s.spy&&String(a.guess||"").trim())return imposterEnd(s,String(a.guess).trim().toLocaleLowerCase("de")===nameOf(s.id).toLocaleLowerCase("de")||String(a.guess).trim()===String(s.id));
 if(a.type==="voteStart"&&s.phase==="talk"&&p!==s.spy)return {...s,phase:"vote",voteId:(s.voteId||0)+1,votes:{},turn:0,notice:"Abstimmung läuft."};
 if(a.type==="vote"&&s.phase==="vote"&&s.votes[p]==null&&Number.isInteger(a.target)&&a.target>=0&&a.target<s.n&&a.target!==p){
  const votes={...s.votes,[p]:a.target};if(Object.keys(votes).length<s.n)return {...s,votes,turn:nextPlayer(p,s.n)};
  const counts=Array(s.n).fill(0);Object.values(votes).forEach(v=>counts[v]++);const leaders=bestPlayers(counts);
  return leaders.length!==1?{...s,phase:"talk",votes:{},notice:"Gleichstand – diskutiert weiter."}:imposterEnd({...s,votes},leaders[0]!==s.spy);
 }
 return s;
}
export function createRoulette(kind,cards,n,config){return {kind,phase:"play",turn:0,n,config,deck:cards.slice(0,config.offers),reserve:cards.slice(config.offers),index:0,teams:Array.from({length:n},()=>[]),jokers:Array.from({length:n},()=>({...config.jokers})),notice:"",rejectedBy:null,passes:[],event:null};}
function nextOffer(s,p){const index=s.index+1;const card=s.deck[s.index];const event={card,notice:s.notice,seq:index};return {...s,event,index,turn:nextPlayer(p,s.n),phase:index>=s.deck.length?"finished":"play",rejectedBy:null,passes:[]};}
export function rouletteAction(s,p,a){
 if(p<0||p>=s.n)return s;
 if(s.phase==="steal"){
  if(p===s.rejectedBy||s.passes.includes(p))return s;
  if(a.type==="claim"&&s.teams[p].length<s.config.slots){const teams=s.teams.map(t=>[...t]);teams[p].push(s.deck[s.index]);return nextOffer({...s,teams,notice:"Abgelehntes Pokémon geklaut!"},s.rejectedBy);}
  if(a.type==="pass"){const passes=[...s.passes,p];return passes.length===s.n-1?nextOffer(s,s.rejectedBy):{...s,passes};}
  return s;
 }
 if(s.phase!=="play"||p!==s.turn)return s;
 const teams=s.teams.map(t=>[...t]);
 if(a.type==="keep"&&teams[p].length<s.config.slots){teams[p].push(s.deck[s.index]);return nextOffer({...s,teams,notice:"Pokémon aufgenommen."},p);}
 if(a.type==="reject")return s.config.steal&&teams.some((t,i)=>i!==p&&t.length<s.config.slots)?{...s,phase:"steal",rejectedBy:p,passes:teams.map((t,i)=>i!==p&&t.length>=s.config.slots?i:-1).filter(i=>i>=0),notice:"Wer möchte das abgelehnte Pokémon?"}:nextOffer({...s,notice:"Pokémon abgelehnt."},p);
 if(a.type!=="joker"||s.kind!=="sabotage"||!s.jokers[p][a.key]||a.target===p||!teams[a.target]?.length)return s;
 const targeted=a.key==="targetDelete"||a.key==="targetSteal",index=targeted?a.index:Math.floor(Math.random()*teams[a.target].length);
 if(!teams[a.target][index]||!JOKERS.some(([k])=>k===a.key))return s;
 if(a.key.includes("Steal")&&teams[p].length>=s.config.slots||a.key==="swap"&&!teams[p].length)return s;
 const card=teams[a.target].splice(index,1)[0];
 if(a.key.includes("Steal"))teams[p].push(card);
 if(a.key==="swap"){const own=Math.floor(Math.random()*teams[p].length),other=teams[p][own];teams[p][own]=card;teams[a.target].push(other);}
 const jokers=s.jokers.map(j=>({...j}));jokers[p][a.key]--;
 return {...s,teams,jokers,notice:JOKERS.find(([k])=>k===a.key)[1]+": "+nameOf(card.id),event:{card,notice:JOKERS.find(([k])=>k===a.key)[1],seq:(s.event?.seq||0)+1}};
}
export function fleetSizes(count){return [4,3,2,5,2].slice(0,count);}
export function shapeOptions(length){return ["straight",...(length>=3?["corner"]:[]),...(length>=4?["tee","zigzag","block"]:[]),...(length===5?["cross","u","stairs"]:[])];}
export function shapeOffsets(length,shape){
 if(!shapeOptions(length).includes(shape))shape="straight";
 if(shape==="corner")return Array.from({length},(_,i)=>i===length-1?[length-2,1]:[i,0]);
 if(shape==="tee")return length===4?[[0,0],[1,0],[2,0],[1,1]]:[[0,0],[1,0],[2,0],[1,1],[1,2]];
 if(shape==="zigzag")return length===4?[[0,0],[1,0],[1,1],[2,1]]:[[0,0],[1,0],[1,1],[2,1],[3,1]];
 if(shape==="block")return length===4?[[0,0],[1,0],[0,1],[1,1]]:[[0,0],[1,0],[0,1],[1,1],[0,2]];
 if(shape==="cross")return [[1,0],[0,1],[1,1],[2,1],[1,2]];
 if(shape==="u")return [[0,0],[2,0],[0,1],[1,1],[2,1]];
 if(shape==="stairs")return [[0,0],[1,0],[1,1],[2,1],[2,2]];
 return Array.from({length},(_,i)=>[i,0]);
}
export function fleetSpecs(config){const lengths=config.fleetLengths?.length===config.fleetCount?config.fleetLengths:fleetSizes(config.fleetCount);return lengths.map((length,i)=>({length,shape:shapeOptions(length).includes(config.fleetShapes?.[i])?config.fleetShapes[i]:"straight"}));}
export function cellsFor(start,length,rotation,size,shape="straight"){
 if(!Number.isInteger(start)||start<0||start>=size*size||!Number.isInteger(length)||length<2||length>5)return [];
 const rot=((Number(rotation)||0)%4+4)%4;
 const offsets=shapeOffsets(length,shape).map(([x,y])=>rot===0?[x,y]:rot===1?[-y,x]:rot===2?[-x,-y]:[y,-x]);
 const minX=Math.min(...offsets.map(p=>p[0])),minY=Math.min(...offsets.map(p=>p[1]));
 const x=start%size,y=Math.floor(start/size);
 const coords=offsets.map(([dx,dy])=>[x+dx-minX,y+dy-minY]);
 return coords.every(([a,b])=>a>=0&&b>=0&&a<size&&b<size)?coords.map(([a,b])=>b*size+a):[];
}
export function moveFleetCells(cells,from,to,size){
 if(!cells.includes(from)||!Number.isInteger(to)||to<0||to>=size*size)return [];
 const dx=to%size-from%size,dy=Math.floor(to/size)-Math.floor(from/size);
 const coords=cells.map(c=>[c%size+dx,Math.floor(c/size)+dy]);
 return coords.every(([x,y])=>x>=0&&x<size&&y>=0&&y<size)?coords.map(([x,y])=>y*size+x):[];
}
export function rotateFleetCells(cells,size){
 const xs=cells.map(c=>c%size),ys=cells.map(c=>Math.floor(c/size)),x=Math.min(...xs),y=Math.min(...ys),h=Math.max(...ys)-y;
 const coords=cells.map(c=>[x+h-(Math.floor(c/size)-y),y+c%size-x]);
 return coords.every(([a,b])=>a>=0&&a<size&&b>=0&&b<size)?coords.map(([a,b])=>b*size+a):[];
}
export function fitsFleet(cells,fleet,size,noTouch=false){const used=fleet.flat();return cells.length>0&&cells.every(c=>!used.some(u=>u===c||noTouch&&Math.abs(u%size-c%size)<=1&&Math.abs(Math.floor(u/size)-Math.floor(c/size))<=1));}
export function makeFleet(size=8,count=3,config={fleetCount:count}){
 const specs=fleetSpecs(config);
 for(let attempt=0;attempt<120;attempt++){const ships=[];for(const spec of specs){const options=[];for(let i=0;i<size*size;i++)for(let rot=0;rot<4;rot++){const cells=cellsFor(i,spec.length,rot,size,spec.shape);if(fitsFleet(cells,ships,size,config.noTouch))options.push(cells);}if(!options.length)break;ships.push(shuffle(options)[0]);}if(ships.length===count)return ships;}
 throw Error("Flotte passt nicht auf das Spielfeld. Wähle ein größeres Feld oder erlaube Berührungen.");
}
export function createShips(ids,config){return {kind:"ships",phase:"place",turn:0,n:2,config,ids,fleets:[[],[]],ready:[],shots:[[],[]],event:null,notice:"",winner:null};}
export function shipAction(s,p,a){
 if(![0,1].includes(p))return s;const {size,fleetCount,hitAgain}=s.config;
 if(s.phase==="place"&&!s.ready.includes(p)){
  const fleets=s.fleets.map(f=>f.map(c=>[...c]));
  if(a.type==="random")fleets[p]=makeFleet(size,fleetCount,s.config);
  else if(a.type==="undo")fleets[p].pop();
  else if(a.type==="clear")fleets[p]=[];
  else if(a.type==="move"||a.type==="rotate"){const index=a.index,old=fleets[p][index];if(!old)return s;const cells=a.type==="move"?moveFleetCells(old,a.from,a.to,size):rotateFleetCells(old,size);if(!fitsFleet(cells,fleets[p].filter((_,i)=>i!==index),size,s.config.noTouch))return s;fleets[p][index]=cells;}
  else if(a.type==="place"){const spec=fleetSpecs(s.config)[fleets[p].length];if(!spec)return s;const cells=cellsFor(a.cell,spec.length,a.rotation??a.vertical,size,spec.shape);if(!fitsFleet(cells,fleets[p],size,s.config.noTouch))return s;fleets[p].push(cells);}
  else if(a.type==="ready"&&fleets[p].length===fleetCount){const ready=[...s.ready,p];return {...s,ready,turn:ready.length===2?0:1-p,phase:ready.length===2?"play":"place"};}else return s;
  return {...s,fleets};
 }
 if(s.phase!=="play"||s.turn!==p||a.type!=="fire"||!Number.isInteger(a.cell)||a.cell<0||a.cell>=size*size||s.shots[p].includes(a.cell))return s;
 const shots=s.shots.map(a=>[...a]);shots[p].push(a.cell);
 const target=1-p,ship=s.fleets[target].find(f=>f.includes(a.cell)),hit=!!ship,sunk=hit&&ship.every(c=>shots[p].includes(c)),win=s.fleets[target].flat().every(c=>shots[p].includes(c));
 return {...s,shots,turn:win||hit&&hitAgain?p:target,phase:win?"finished":"play",winner:win?p:null,event:{cell:a.cell,player:p,hit,sunk},notice:sunk?"Pokémon vollständig getroffen!":hit?"Treffer!":"Daneben!"};
}
export function act(s,p,a){
 if(s.kind==="bluff"){if(a.type==="play")return bluffPlay(s,p,a.index,a.claim);if(a.type==="challenge")return bluffChallenge(s,p);if(a.type==="accept")return bluffAccept(s,p);if(a.type==="continue")return bluffContinue(s,p);return s;}
 if(s.kind==="imposter")return imposterAction(s,p,a);
 if(s.kind==="ships")return shipAction(s,p,a);
 return rouletteAction(s,p,a);
}
