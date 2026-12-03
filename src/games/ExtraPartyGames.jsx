import React,{useState} from "react";
import {useNavigate} from "react-router-dom";
import {GenerationFilter} from "./GenerationFilter";
import {GENS,art,nameOf,shuffle} from "./partyGameEngine";
import {loadDraftBaseStats} from "../versus/draftBst";
import {validClaim,bluffPlay,bluffResolve,createBluff,makeFleet,fireAt,sampleIds,bestPlayers,nextPlayer} from "./extraPartyEngine";
import "./partyGames.css";
import "./extraPartyGames.css";
export const EXTRA_GAMES={
 bluff:["Pokémon Bluff","Lege alle Karten ab und bluffe mit steigenden BST."],
 undercover:["Pokémon Undercover","Finde den Mitspieler, der das geheime Pokémon nicht kennt."],
 treasure:["Pokémon Schatzsuche","Entdecke Pokémon, Münzen und Fallen."],
 roulette:["Pokémon Roulette-Team","Bau mit begrenzten Angeboten das stärkste Team."],
 sabotage:["Pokémon Sabotage","Baue dein Team auf und störe deine Gegner mit Jokern."],
 ships:["Pokémon Silhouettenjagd","Finde die versteckten Pokémon-Felder deines Gegners."]
};
const total=team=>team.reduce((n,p)=>n+p.bst,0);
function PokemonCard({p,onClick,selected=false,silhouette=false}){return <button type="button" className={"extra-pokemon"+(selected?" selected":"")} onClick={onClick} disabled={!onClick}><img className={silhouette?"silhouette":""} src={art(p.id)} alt={silhouette?"Silhouette":nameOf(p.id)}/>{!silhouette&&<><strong>{nameOf(p.id)}</strong>{p.bst!=null&&<small>{p.bst} BST</small>}</>}</button>;}
async function loadCards(ids){const cards=[];for(let i=0;i<ids.length;i+=8){cards.push(...await Promise.all(ids.slice(i,i+8).map(async id=>({id,bst:(await loadDraftBaseStats(String(id))).total}))));}return cards;}
export default function ExtraPartyGames({kind}){
 const nav=useNavigate(),[gens,setGens]=useState(GENS),[n,setN]=useState(kind==="undercover"?4:2),[names,setNames]=useState(Array(8).fill("")),[handSize,setHandSize]=useState(5),[resetMax,setResetMax]=useState(400);
 const [s,setS]=useState(null),[busy,setBusy]=useState(false),[error,setError]=useState(""),[ready,setReady]=useState(false),[selected,setSelected]=useState(-1),[claim,setClaim]=useState("");
 const name=i=>names[i]?.trim()||"Spieler "+(i+1),count=kind==="ships"?2:n;
 const title=EXTRA_GAMES[kind][0];
 function advance(next){setS(next);setReady(false);setSelected(-1);setClaim("");}
 async function start(){
  if(busy)return;setBusy(true);setError("");setReady(false);setSelected(-1);setClaim("");
  try{
   if(kind==="bluff"){const cards=await loadCards(sampleIds(gens,count*handSize+16));setS(createBluff(cards,count,handSize,resetMax));}
   else if(kind==="undercover"){setS({phase:"reveal",turn:0,id:sampleIds(gens,1)[0],spy:Math.floor(Math.random()*count),votes:[]});}
   else if(kind==="ships"){const ids=sampleIds(gens,6);setS({phase:"play",turn:0,fleets:[makeFleet(),makeFleet()],ids,shots:[[],[]],notice:""});}
   else if(kind==="treasure"){const cards=await loadCards(sampleIds(gens,22));const cells=shuffle([...cards.map(p=>({kind:"pokemon",...p})),...Array.from({length:6},()=>({kind:"coin"})),...Array.from({length:5},()=>({kind:"trap"})),...Array.from({length:3},()=>({kind:"steal"}))]);setS({phase:"play",turn:0,cells,opened:[],scores:Array(count).fill(0),teams:Array.from({length:count},()=>[]),notice:""});}
   else {const deck=await loadCards(sampleIds(gens,count*10));setS({phase:"play",turn:0,deck,index:0,teams:Array.from({length:count},()=>[]),jokers:Array(count).fill(kind==="sabotage"?2:0),notice:""});}
  }catch(e){setError(e.message||"Start fehlgeschlagen. Erneut versuchen.");}finally{setBusy(false);}
 }
 function treasure(i){
  if(s.opened.includes(i))return;const cell=s.cells[i],scores=[...s.scores],teams=s.teams.map(t=>[...t]);let notice="";
  if(cell.kind==="pokemon"){scores[s.turn]+=cell.bst;teams[s.turn].push(cell);notice=nameOf(cell.id)+" · +"+cell.bst+" Punkte";}
  if(cell.kind==="coin"){scores[s.turn]+=150;notice="Münzen · +150 Punkte";}
  if(cell.kind==="trap"){scores[s.turn]-=100;notice="Falle · −100 Punkte";}
  if(cell.kind==="steal"){const targets=teams.map((t,i)=>i!==s.turn&&t.length?i:-1).filter(i=>i>=0);if(targets.length){const target=shuffle(targets)[0],p=teams[target].pop();teams[s.turn].push(p);scores[target]-=p.bst;scores[s.turn]+=p.bst;notice=nameOf(p.id)+" von "+name(target)+" gestohlen!";}else{scores[s.turn]+=100;notice="Kein Ziel · +100 Punkte";}}
  const opened=[...s.opened,i];setS({...s,teams,scores,opened,notice,turn:nextPlayer(s.turn,count),phase:opened.length===36?"finished":"play"});
 }
 function roulette(keep){const teams=s.teams.map(t=>[...t]);if(keep&&teams[s.turn].length<6)teams[s.turn].push(s.deck[s.index]);const index=s.index+1;setS({...s,teams,index,turn:nextPlayer(s.turn,count),phase:index>=s.deck.length?"finished":"play"});}
 function sabotage(target){if(s.jokers[s.turn]<=0||target===s.turn||!s.teams[target].length)return;const teams=s.teams.map(t=>[...t]),jokers=[...s.jokers];const p=teams[target].pop();jokers[s.turn]--;setS({...s,teams,jokers,notice:name(s.turn)+" sabotiert "+name(target)+": "+nameOf(p.id)+" entfernt."});}
 function vote(target){if(target===s.turn)return;const votes=[...s.votes,target];if(votes.length<count){advance({...s,votes,turn:nextPlayer(s.turn,count)});return;}const scores=Array(count).fill(0);votes.forEach(v=>scores[v]++);const leaders=bestPlayers(scores);advance({...s,votes,phase:leaders.length===1&&leaders[0]===s.spy?"guess":"finished",turn:s.spy,winner:leaders.length===1&&leaders[0]===s.spy?null:s.spy});}
 const secret=kind==="bluff"||kind==="ships"||kind==="undercover";
 const scores=s?.scores||s?.teams?.map(total);
 const winners=s?.phase==="finished"?(kind==="undercover"?(s.winner===null?Array.from({length:count},(_,i)=>i).filter(i=>i!==s.spy):[s.winner]):scores?bestPlayers(scores):[s.winner]):[];
 return <main className="games-page party-page"><section className="party-panel extra-party">
 <header className="party-compact-header"><button className="compact-back" onClick={()=>s?setS(null):nav("/games")}>← Zurück</button><h1>{title}</h1></header>
 {error&&<p className="party-error" role="alert">{error}</p>}
 {!s?<div className="party-setup"><p>{EXTRA_GAMES[kind][1]} · Lokal auf einem Gerät</p>
 {kind!=="ships"&&<label>Spieleranzahl<select value={n} onChange={e=>setN(Number(e.target.value))}>{Array.from({length:kind==="undercover"?6:kind==="bluff"?5:3},(_,i)=>i+(kind==="undercover"?3:2)).map(i=><option key={i} value={i}>{i} Spieler</option>)}</select></label>}
 <div className="party-name-fields">{Array.from({length:count},(_,i)=><label key={i}>Spieler {i+1}<input value={names[i]} maxLength={20} placeholder={"Spieler "+(i+1)} onChange={e=>setNames(v=>v.map((x,j)=>j===i?e.target.value:x))}/></label>)}</div>
 {kind==="bluff"&&<div className="party-setup-fields"><label>Startkarten<select value={handSize} onChange={e=>setHandSize(Number(e.target.value))}>{[4,5,6,7].map(x=><option key={x}>{x}</option>)}</select></label><label>Neustart ab 600 BST<select value={resetMax} onChange={e=>setResetMax(Number(e.target.value))}><option value={300}>Unter 300</option><option value={400}>Unter 400</option></select></label></div>}
 <details className="party-gen-settings"><summary>Generationen · {gens.length===9?"Alle":gens.join(", ")}</summary><GenerationFilter generations={gens} onToggle={g=>setGens(a=>a.includes(g)?a.filter(x=>x!==g):[...a,g])} onOnly={g=>setGens([g])} onAll={()=>setGens(GENS)} onClear={()=>setGens([])}/></details>
 <button className="party-primary" disabled={busy||!gens.length} onClick={start}>{busy?"Pokémon werden geladen …":"Spiel starten"}</button></div>:s.phase==="finished"?<div className="extra-result"><h2>{kind==="undercover"?(s.winner===null?"Die Gruppe gewinnt!":name(s.spy)+" gewinnt als Undercover!"):(winners.length>1?"Unentschieden: ":"Gewinner: ")+winners.map(name).join(" & ")}</h2>{kind==="undercover"&&<p>Geheimes Pokémon: {nameOf(s.id)} · Undercover: {name(s.spy)}</p>}{scores&&<div className="extra-scores">{scores.map((v,i)=><div key={i}>{name(i)} <b>{v} Punkte</b></div>)}</div>}<button className="party-primary" disabled={busy} onClick={start}>Revanche</button> <button onClick={()=>setS(null)}>Einstellungen</button></div>:<>
 <div className="extra-scores">{Array.from({length:count},(_,i)=><div key={i} className={s.turn===i?"active":""}>{name(i)}{kind==="bluff"?" · "+s.hands[i].length+" Karten":scores?" · "+scores[i]+" Pkt.":kind==="ships"?" · "+s.shots[i].length+" Schüsse":""}</div>)}</div>
 {s.notice&&<p className="extra-notice" role="status">{s.notice}</p>}
 {secret&&!ready&&!(kind==="undercover"&&s.phase==="talk")?<div className="party-handoff"><h2>Gerät an {name(s.turn)} weitergeben</h2><button className="party-primary" onClick={()=>setReady(true)}>Bereit</button></div>:<>
 {kind==="bluff"&&<><p>Letztes Gebot: <b>{s.last?s.last.claim+" BST":"–"}</b> · {s.last&&s.last.claim<600?"Höher bieten":"Unter "+s.resetMax+" BST beginnen"}. Du darfst lügen.</p>
 {s.last&&<div className="extra-actions"><button onClick={()=>advance(bluffResolve(s,true))}>Bluff anzweifeln</button>{s.hands[s.last.player].length===0&&<button className="party-primary" onClick={()=>advance(bluffResolve(s,false))}>Glauben – Runde beenden</button>}</div>}
 {(!s.last||s.hands[s.last.player].length>0)&&<><div className="extra-card-grid">{s.hands[s.turn].map((p,i)=><PokemonCard key={i} p={p} selected={selected===i} onClick={()=>setSelected(i)}/>)}</div><div className="extra-actions"><input type="number" min={100} max={800} placeholder="Behauptete BST" value={claim} onChange={e=>setClaim(e.target.value)}/><button className="party-primary" disabled={selected<0||!validClaim(s.last?.claim??null,Number(claim),s.resetMax)} onClick={()=>advance(bluffPlay(s,selected,Number(claim)))}>Verdeckt ablegen</button></div></>}</>}
 {kind==="undercover"&&<>{s.phase==="reveal"?<div className="extra-result"><h2>{s.turn===s.spy?"Du bist Undercover!":"Dein geheimes Pokémon"}</h2>{s.turn!==s.spy&&<PokemonCard p={{id:s.id}}/>}<button className="party-primary" onClick={()=>advance(s.turn===count-1?{...s,phase:"talk",turn:0}:{...s,turn:s.turn+1})}>Weiter</button></div>:s.phase==="talk"?<div className="extra-result"><h2>Diskussionsrunde</h2><p>Jeder gibt einen Hinweis, ohne den Namen zu nennen. Wer kennt das Pokémon nicht?</p><button className="party-primary" onClick={()=>advance({...s,phase:"vote",turn:0})}>Abstimmen</button></div>:s.phase==="vote"?<div className="extra-actions">{Array.from({length:count},(_,i)=>i!==s.turn&&<button key={i} onClick={()=>vote(i)}>{name(i)}</button>)}</div>:<div className="extra-result"><h2>Undercover wurde entdeckt – letzter Versuch!</h2><input placeholder="Pokémon-Name" value={claim} onChange={e=>setClaim(e.target.value)}/><button className="party-primary" onClick={()=>advance({...s,phase:"finished",winner:claim.trim().toLowerCase()===nameOf(s.id).toLowerCase()?s.spy:null})}>Tipp abgeben</button></div>}</>}
 {kind==="treasure"&&<div className="extra-treasure">{s.cells.map((c,i)=><button key={i} disabled={s.opened.includes(i)} onClick={()=>treasure(i)}>{s.opened.includes(i)?c.kind==="pokemon"?<img src={art(c.id)} alt={nameOf(c.id)}/>:c.kind==="coin"?"+150":c.kind==="trap"?"−100":"Tausch":"?"}</button>)}</div>}
 {(kind==="roulette"||kind==="sabotage")&&<><p>{name(s.turn)} · Angebot {s.index+1} / {s.deck.length} · {s.teams[s.turn].length}/6 Plätze</p><div className="extra-offer"><PokemonCard p={s.deck[s.index]}/></div><div className="extra-actions"><button className="party-primary" disabled={s.teams[s.turn].length>=6} onClick={()=>roulette(true)}>Behalten</button><button onClick={()=>roulette(false)}>Ablehnen</button></div>{kind==="sabotage"&&<div className="extra-actions"><b>Joker: {s.jokers[s.turn]}</b>{s.teams.map((t,i)=>i!==s.turn&&<button key={i} disabled={!s.jokers[s.turn]||!t.length} onClick={()=>sabotage(i)}>{name(i)} sabotieren</button>)}</div>}<div className="extra-teams">{s.teams.map((team,i)=><div key={i}><strong>{name(i)}</strong><div className="extra-card-grid">{team.map((p,j)=><PokemonCard key={j} p={p}/>)}</div></div>)}</div></>}
 {kind==="ships"&&<div className="extra-fleets">{[s.turn,1-s.turn].map((side,index)=><div key={side}><h3>{index===0?"Deine Pokémon":"Gegnerisches Feld"}</h3><div className="extra-ships">{Array.from({length:49},(_,cell)=>{const ship=s.fleets[side].findIndex(x=>x.includes(cell)),shot=s.shots[1-side].includes(cell),sunk=ship>=0&&s.fleets[side][ship].every(c=>s.shots[1-side].includes(c));return <button key={cell} aria-label={"Feld "+String.fromCharCode(65+cell%7)+(Math.floor(cell/7)+1)} className={shot?(ship>=0?"hit":"miss"):""} disabled={index===0||shot} onClick={()=>{const next=fireAt(s,cell);if(next.turn===s.turn)setS(next);else advance(next);}}>{ship>=0&&(index===0||sunk)?<img className={sunk?"":"silhouette"} src={art(s.ids[side*3+ship])} alt=""/>:shot?ship>=0?"×":"·":""}</button>;})}</div></div>)}</div>}
 </>}</>}
 </section></main>;
}
