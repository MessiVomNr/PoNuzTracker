import {shuffle,poolOf} from "./partyGameEngine";
export const nextPlayer=(p,n)=>(p+1)%n;
export function validClaim(previous,claim,resetMax=400){
 return Number.isInteger(claim)&&claim>=100&&claim<=800&&(previous==null||previous>=600?claim<resetMax:claim>previous);
}
export function bluffPlay(s,index,claim){
 if(s.phase!=="play"||(s.last&&s.hands[s.last.player].length===0)||!s.hands[s.turn]?.[index]||!validClaim(s.last?.claim??null,claim,s.resetMax))return s;
 const hands=s.hands.map(h=>[...h]),card=hands[s.turn].splice(index,1)[0];
 return {...s,hands,last:{player:s.turn,card,claim},notice:"",turn:nextPlayer(s.turn,hands.length)};
}
export function bluffResolve(s,challenge){
 if(!s.last||s.phase!=="play")return s;
 const last=s.last;
 if(!challenge)return s.hands[last.player].length===0?{...s,phase:"finished",winner:last.player}:s;
 const truthful=last.card.bst===last.claim,loser=truthful?s.turn:last.player;
 const hands=s.hands.map(h=>[...h]),deck=[...s.deck];
 for(let i=0;i<2;i++){if(deck.length)hands[loser].push(deck.pop());else hands[loser].push(s.reserve[(s.penaltyCount+i)%s.reserve.length]);}
 const winner=hands[last.player].length===0?last.player:null;
 return {...s,hands,deck,last:null,penaltyCount:s.penaltyCount+2,turn:loser,notice:(truthful?"Wahrheit!":"Bluff!")+" Tatsächliche BST: "+last.card.bst,phase:winner===null?"play":"finished",winner};
}
export function createBluff(cards,n,handSize,resetMax){
 if(cards.length<n*handSize+2)throw Error("Zu wenige Karten.");
 return {phase:"play",turn:0,hands:Array.from({length:n},(_,i)=>cards.slice(i*handSize,(i+1)*handSize)),deck:cards.slice(n*handSize),reserve:cards,penaltyCount:0,resetMax,last:null,notice:"",winner:null};
}
export function makeFleet(){
 const used=new Set(),ships=[];
 for(const size of [4,3,2]){
  const choices=[];
  for(let y=0;y<7;y++)for(let x=0;x<7;x++)for(const vertical of [false,true]){
   const cells=Array.from({length:size},(_,i)=>[x+(vertical?0:i),y+(vertical?i:0)]);
   if(cells.every(([a,b])=>a<7&&b<7&&!used.has(b*7+a)))choices.push(cells.map(([a,b])=>b*7+a));
  }
  const cells=shuffle(choices)[0];cells.forEach(c=>used.add(c));ships.push(cells);
 }
 return ships;
}
export function fireAt(s,cell){
 if(s.phase!=="play"||!Number.isInteger(cell)||cell<0||cell>=49||s.shots[s.turn].includes(cell))return s;
 const shots=s.shots.map(a=>[...a]);shots[s.turn].push(cell);
 const target=1-s.turn,hit=s.fleets[target].some(ship=>ship.includes(cell));
 const win=s.fleets[target].flat().every(c=>shots[s.turn].includes(c));
 return {...s,shots,turn:win?s.turn:hit?s.turn:target,phase:win?"finished":"play",winner:win?s.turn:null,notice:hit?"Treffer!":"Daneben!"};
}
export function sampleIds(gens,n){const pool=poolOf(gens);if(pool.length<n)throw Error("Zu wenige Pokémon.");return shuffle(pool).slice(0,n);}
export function bestPlayers(scores){const best=Math.max(...scores);return scores.map((s,i)=>s===best?i:-1).filter(i=>i>=0);}
