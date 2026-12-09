import {PlayerAvatar,PlayerName} from "../components/GlobalPlayerProfile";
import {defaultPlayerName,getPlayerProfile,roomAvatar} from "../utils/playerProfile";
import {friendlyError} from "../utils/friendlyError";
import React,{useState,useEffect,useLayoutEffect,useRef} from "react";
import {useNavigate} from "react-router-dom";
import {doc,onSnapshot,runTransaction} from "firebase/firestore";
import {db,ensureAnonAuth} from "../firebase";
import {GenerationFilter} from "./GenerationFilter";
import {GENS,nameOf,art,makeBoard,makeMemory,initialMemory,memoryMove,clearMiss,guessName,newGuessRound,guessLobby,voteGuessRematch,rankMemoryPlayers,newMemoryRound,voteMemoryRematch} from "./partyGameEngine";
import Select from "react-select";
import {loadTrainerPokemon} from "./trainerPokemonApi";
import {getTypeColor,getTypeLabel} from "./typeTrainerData";
import "./partyGames.css";

const selectStyles={control:(base,s)=>({...base,background:"#17263b",borderColor:s.isFocused?"#83b4f5":"#405575",borderRadius:12,minHeight:46,boxShadow:"none"}),menu:base=>({...base,background:"#17263b",border:"1px solid #405575",borderRadius:12,zIndex:30,overflow:"hidden"}),option:(base,s)=>({...base,background:s.isSelected?"#315a91":s.isFocused?"#263e5e":"transparent",color:"#eaf2ff",cursor:"pointer"}),singleValue:base=>({...base,color:"#eaf2ff"}),input:base=>({...base,color:"#eaf2ff"}),indicatorSeparator:()=>({display:"none"}),dropdownIndicator:base=>({...base,color:"#a6c7ee"})};
function PartySelect({value,onChange,options,label}){return <Select aria-label={label} className="party-select" styles={selectStyles} value={options.find(o=>o.value===value)||null} options={options} onChange={o=>o&&onChange(o.value)} isSearchable={false}/>;}
function TypeCorners({types}){
 if(!types?.length)return null;
 return [types[0],types[1]||types[0]].map((type,i)=><img key={i} className={"memory-type-icon "+(i?"bottom":"top")} src={"/type-icons/"+type+".png"} alt={getTypeLabel(type)}/>);
}
const memoryColor=type=>({normal:"#a9b0bc",ground:"#a46536",rock:"#c6ad7a"}[type]||getTypeColor(type));
const playerName=(state,p)=>state.playerNames?.[p]||"Spieler "+(p+1);
function frontStyle(types){return types.length?{"--memory-type-color":memoryColor(types[0]),"--memory-second-color":memoryColor(types[1]||types[0])}:undefined;}
function MemoryFront({card,types,mode,won=false,shown=true}){
 return <span className={"memory-face memory-front"+(won?" memory-won-card":"")} aria-hidden={!shown} style={frontStyle(types)}><TypeCorners types={types}/><span className={"party-picture "+(mode==="parts"&&!won?"part-"+card.part:"")}><img src={art(card.id)} alt={mode==="parts"&&!won?"Bildausschnitt":nameOf(card.id)}/></span>{(mode!=="parts"||won)&&<small>{nameOf(card.id)}</small>}</span>;
}
function MemoryCollection({state,player,pokemonTypes}){
 const groups=Object.entries(state.owners||{}).filter(([,owner])=>owner===player);
 return <aside className={"memory-player-side player-"+player+(state.turn===player&&state.phase!=="finished"?" current":"")} aria-label={"Sammlung "+playerName(state,player)}>
 <div className="memory-side-heading"><strong style={{display:"flex",alignItems:"center",gap:6}}><PlayerAvatar avatar={state.playerAvatars?.[player]} name={playerName(state,player)} size={28}/><PlayerName avatar={state.playerAvatars?.[player]} name={playerName(state,player)}/></strong><b>{state.scores[player]} Pkt.</b></div>
 <div className="memory-side-groups" style={{"--won-count":Math.max(1,groups.length)}}>{groups.map(([group])=>{
 const cards=state.cards.filter(card=>String(card.group)===group).sort((a,b)=>a.part-b.part);
 const unique=cards.filter((card,i)=>cards.findIndex(c=>c.id===card.id)===i);
 return <div className="memory-won-group" key={group} title={unique.map(card=>nameOf(card.id)).join(" · ")}>{unique.map(card=><MemoryFront key={card.key} card={card} types={pokemonTypes[card.id]||[]} mode={state.mode} won/>)}</div>;
 })}</div></aside>;
}
function memoryStatus(state){
 if(state.phase!=="finished")return playerName(state,state.turn)+" ist am Zug";
 const best=Math.max(...state.scores), winners=state.scores.map((score,i)=>score===best?playerName(state,i):null).filter(Boolean);
 return winners.length===1?winners[0]+" gewinnt!":"Unentschieden: "+winners.join(", ");
}
function MemoryResults({state,online,player,onRematch,onExit}){
 const ranking=rankMemoryPlayers(state),winners=ranking.filter(row=>row.rank===1),best=ranking[0].score;
 const votes=ranking.filter(row=>state.rematch?.[row.player]).length;
 const voted=online&&!!state.rematch?.[player];
 return <section className="memory-results" aria-label="Memory-Ergebnis">
 <div className="memory-result-hero">
 <div className="memory-result-trophy" aria-hidden="true"><svg viewBox="0 0 64 64" fill="none" stroke="currentColor" strokeWidth="3" strokeLinecap="round" strokeLinejoin="round"><path d="M20 8h24v15c0 12-5 18-12 18s-12-6-12-18V8ZM20 13H9v8c0 8 5 12 13 12M44 13h11v8c0 8-5 12-13 12M32 41v11M21 57h22M25 52h14l4 5H21l4-5Z"/><path d="m32 14 2.5 5.2 5.7.8-4.1 4 1 5.7-5.1-2.7-5.1 2.7 1-5.7-4.1-4 5.7-.8Z" fill="currentColor" stroke="none"/></svg></div>
 <p className="memory-result-kicker">Runde beendet</p>
 <h2>{winners.length===1?playerName(state,winners[0].player)+" gewinnt!":"Unentschieden!"}</h2>
 {winners.length>1&&<p className="memory-result-tied">{winners.map(r=>playerName(state,r.player)).join(" & ")}</p>}
 <div className="memory-result-total">{best}<span>{best===1?"Punkt":"Punkte"}</span></div>
 </div>
 <div className="memory-result-ranking"><h3>Endstand</h3>{ranking.map(row=><div key={row.player} className={"memory-result-row player-"+row.player+(row.rank===1?" winner":"")}>
 <span className="memory-result-rank">{row.rank}.</span><div className="memory-result-player"><strong>{playerName(state,row.player)}{online&&row.player===player&&<small> · Du</small>}</strong><div className="memory-result-track"><span style={{width:(best?row.score/best*100:0)+"%"}}/></div></div><b>{row.score} Pkt.</b>
 </div>)}</div>
 <div className="memory-result-actions"><button type="button" className="party-primary" disabled={online&&(voted||player<0||player==null)} onClick={onRematch}>{voted?"Revanche angefragt":"Revanche"}</button><button type="button" onClick={onExit}>{online?"Raum verlassen":"Zurück zu den Einstellungen"}</button></div>
 {online&&<p className="memory-result-votes" role="status">{votes} / {ranking.length} bereit für die Revanche{voted?" · Warte auf Mitspieler":""}</p>}
 <p className="memory-result-note">Neue Runde mit denselben Einstellungen und zurückgesetzten Punkten.</p>
 </section>;
}
const GRIDS=[[4,3],[4,4],[5,4],[6,4],[6,5],[6,6],[7,6],[8,6]];
const gridsFor=mode=>GRIDS.filter(([x,y])=>(x*y)%(mode==="pair"?2:3)===0);
export default function PartyGames({kind}){
 const guess=kind==="guess",nav=useNavigate();
 const [gens,setGens]=useState(GENS),[count,setCount]=useState(guess?24:8),[mode,setMode]=useState("pair");
 const [playerCount,setPlayerCount]=useState(2),[playerNames,setPlayerNames]=useState(()=>[defaultPlayerName(),"","",""]);
 const [layout,setLayout]=useState("5x4"),[onlineAction,setOnlineAction]=useState("create");
 const [online,setOnline]=useState(true),[code,setCode]=useState(""),[room,setRoom]=useState(""),[uid,setUid]=useState("");
 const [state,setState]=useState(null),[error,setError]=useState(""),[busy,setBusy]=useState(false),[copied,setCopied]=useState(false);
 const [secret,setSecret]=useState(null),[hidden,setHidden]=useState([]),[question,setQuestion]=useState(""),[pick,setPick]=useState(null);
 const [reveal,setReveal]=useState(false),[localSecrets,setLocalSecrets]=useState([]),[handoff,setHandoff]=useState(false);
 useEffect(()=>{
  if(!room||!db)return;
  return onSnapshot(doc(db,"partyGameRooms",room),snap=>{if(snap.exists())setState(snap.data());else setError("Raum nicht gefunden.");},e=>setError(friendlyError(e)));
 },[room]);
 
 useEffect(()=>{const refresh=()=>{if(!state&&!room)setPlayerNames(old=>old.map((n,i)=>i===0?defaultPlayerName():n));};window.addEventListener("pnt-profile-changed",refresh);return()=>window.removeEventListener("pnt-profile-changed",refresh);},[state,room]);
const player=online?state?.players?.indexOf(uid):state?.turn;
 const active=state&&(!online||player===state.turn);
 function build(){
  if(guess){
    const fresh=newGuessRound({kind,playerNames:online?[guessName(playerNames[0],0),"Spieler 2"]:playerNames.slice(0,2).map(guessName)},gens,count);
    return online?guessLobby(fresh):fresh;
  }
  const [columns,rows]=layout.split("x").map(Number);
  if(!gridsFor(mode).some(([x,y])=>x===columns&&y===rows))throw Error("Ungültiges Spielfeld.");
  return {kind,columns,rows,gens:[...gens],round:1,...initialMemory(makeMemory(gens,columns*rows/(mode==="pair"?2:3),mode),mode,playerCount),playerNames:Array.from({length:playerCount},(_,i)=>online?(i===0?playerNames[0].trim()||"Spieler 1":"Spieler "+(i+1)):(playerNames[i].trim()||"Spieler "+(i+1)))};
 }
 async function start(join=false){
  setError("");setBusy(true);
  try{
   setSecret(null);setHidden([]);setPick(null);setLocalSecrets([]);setHandoff(false);setReveal(false);setQuestion("");
   if(!online){setState({...build(),playerAvatars:{0:roomAvatar()}});return;}
   const user=await ensureAnonAuth();setUid(user.uid);
   const key=join?code.trim().toUpperCase():Array.from(crypto.getRandomValues(new Uint8Array(8)),x=>(x%32).toString(32)).join("").toUpperCase();
   if(!/^[A-Z0-9]{8}$/.test(key))throw Error("Bitte einen achtstelligen Raumcode eingeben.");
   const ref=doc(db,"partyGameRooms",key);
   await runTransaction(db,async tx=>{
    const snap=await tx.get(ref);
    if(join){if(!snap.exists())throw Error("Raum nicht gefunden.");const data=snap.data();if(data.kind!==kind)throw Error("Falscher Spieltyp.");if(data.players.includes(user.uid))throw Error("Du bist bereits in diesem Raum. Nutze für Spieler 2 ein anderes Browserprofil.");if(data.players.length>=(data.playerCount||2))throw Error("Raum ist voll.");const update={players:[...data.players,user.uid],playerAvatars:{...(data.playerAvatars||{}),[data.players.length]:roomAvatar()}};if(guess){const names=[...(data.playerNames||["Spieler 1","Spieler 2"])];names[data.players.length]=guessName(playerNames[0],data.players.length);update.playerNames=names;}else{const names=[...(data.playerNames||Array.from({length:data.playerCount||2},(_,i)=>"Spieler "+(i+1)))];names[data.players.length]=playerNames[0].trim()||"Spieler "+(data.players.length+1);update.playerNames=names;}tx.update(ref,update);}
    else {if(snap.exists())throw Error("Code belegt. Erstelle einen neuen Raum.");tx.set(ref,{...build(),players:[user.uid],playerAvatars:{0:roomAvatar()},createdAt:Date.now()});}
   });
   setRoom(key);
  }catch(e){setError(friendlyError(e));}finally{setBusy(false);}
 }
 async function change(fn){
  setError("");
  try{
   if(!online){setState(s=>fn(s));return;}
   const ref=doc(db,"partyGameRooms",room);
   await runTransaction(db,async tx=>{const snap=await tx.get(ref);if(!snap.exists())throw Error("Raum gelöscht.");const s=snap.data();if(s.players.length!==(s.playerCount||2)||!s.players.includes(uid))return;if((s.round||0)!==(state?.round||0))return;const next=fn(s);if(next!==s)tx.set(ref,next);});
  }catch(e){setError(friendlyError(e));}
 }
 function reset(){setCopied(false);setRoom("");setState(null);setReveal(false);setPick(null);setQuestion("");setLocalHidden([[],[]]);setSecret(null);setHidden([]);setLocalSecrets([]);setHandoff(false);setError("");}
 function choose(id){
  setReveal(false);
  if(online){
   if(state.ready[player])return;
   setSecret(id);
   change(s=>{if(s.phase!=="choose"||s.ready[player])return s;const ready=[...s.ready];ready[player]=true;return {...s,ready,phase:ready.every(Boolean)?"ask":"choose"};});
  }else{
   const next=[...localSecrets,id];setLocalSecrets(next);setHandoff(true);if(next.length===2)setState(s=>({...s,phase:"ask"}));
  }
 }
 function ask(){const q=question.trim();if(!q)return;change(s=>s.phase==="ask"&&s.turn===player?{...s,phase:"answer",pending:{type:"question",text:q}}:s);setQuestion("");if(!online){setHandoff(true);setReveal(false);}}
 function answer(yes){
  change(s=>{if(s.phase!=="answer"||(online&&s.turn===player))return s;
   const history=[...s.history,{...s.pending,yes,by:s.turn}];
   if(s.pending.type==="guess"&&yes)return {...s,history,phase:"finished",winner:s.turn,pending:null};
   return {...s,history,phase:"ask",turn:1-s.turn,pending:null};
  });if(!online){setHandoff(true);setReveal(false);}
 }
 function guessNow(){if(!pick)return;change(s=>s.phase==="ask"&&s.turn===player?{...s,phase:"answer",pending:{type:"guess",text:nameOf(pick),id:pick}}:s);setPick(null);if(!online){setHandoff(true);setReveal(false);}}
 const [localHidden,setLocalHidden]=useState([[],[]]);
 function toggle(id){if(online)setHidden(h=>h.includes(id)?h.filter(x=>x!==id):[...h,id]);else setLocalHidden(h=>h.map((a,i)=>i===player?(a.includes(id)?a.filter(x=>x!==id):[...a,id]):a));}
 const roundNumber=state?.round||0;
 const inGuessLobby=guess&&state?.phase==="lobby";
 const isGuessHost=!online||player===0;
 useLayoutEffect(()=>{
   if(!guess)return;
   setSecret(null);setHidden([]);setLocalHidden([[],[]]);setPick(null);setQuestion("");setLocalSecrets([]);setHandoff(false);setReveal(false);
 },[guess,roundNumber,inGuessLobby,room]);
 useEffect(()=>{
   if(!inGuessLobby)return;
   setGens(state.gens||GENS);setCount(state.count||state.board?.length||24);
   if(!online)setPlayerNames(n=>n.map((name,i)=>state.playerNames?.[i]||name));
 },[inGuessLobby,roundNumber,room]); // Initialize lobby controls only on entry.
 useEffect(()=>{setCopied(false);},[room]);
 async function copyRoom(){
   if(!room)return;
   try{
     if(navigator.clipboard?.writeText)await navigator.clipboard.writeText(room);
     else{const el=document.createElement("textarea");el.value=room;el.style.position="fixed";el.style.opacity="0";document.body.appendChild(el);el.select();const ok=document.execCommand("copy");el.remove();if(!ok)throw Error("copy");}
     setCopied(true);
   }catch{setError("Kopieren nicht möglich. Markiere den Raumcode und kopiere ihn manuell.");}
 }
 function backToGuessLobby(){change(s=>s.phase==="finished"?guessLobby(s):s);}
 function rematch(){change(s=>s.phase!=="finished"?s:online?voteGuessRematch(s,player):newGuessRound(s));}
 function startGuessFromLobby(){
   if(!isGuessHost||!gens.length||waiting)return;
   try{makeBoard(gens,count);}catch(e){setError(friendlyError(e));return;}
   change(s=>s.phase==="lobby"?newGuessRound({...s,playerNames:online?s.playerNames:playerNames.slice(0,2).map(guessName)},gens,count):s);
 }
 const excluded=online?hidden:localHidden[player]||[];
 const own=online?secret:localSecrets[state?.phase==="answer"?1-state.turn:state?.turn];
 const waiting=online&&state?.players?.length!==(state?.playerCount||2);
 const memoryFinished=!guess&&state?.phase==="finished"&&!waiting;
 const memoryPlaying=!guess&&!!state&&!waiting&&!memoryFinished;
 const boardRef=useRef(null);
 const [boardSize,setBoardSize]=useState({width:0,height:0});
 const [pokemonTypes,setPokemonTypes]=useState({});
 const typeIds=(!guess&&state?.cards?[...new Set(state.cards.map(card=>card.id))].sort((a,b)=>a-b):[]).join(",");
 useEffect(()=>{if(!typeIds)return;let cancelled=false;const ids=typeIds.split(",").map(Number);
 Promise.all(ids.map(async id=>{try{const data=await loadTrainerPokemon(id,9);return [id,data.types];}catch{return [id,[]];}})).then(entries=>{if(!cancelled)setPokemonTypes(Object.fromEntries(entries));});
 return()=>{cancelled=true;};},[typeIds]);
 const [landscape,setLandscape]=useState(()=>window.innerWidth>=window.innerHeight);
 useEffect(()=>{const resize=()=>setLandscape(window.innerWidth>=window.innerHeight);window.addEventListener("resize",resize);return()=>window.removeEventListener("resize",resize);},[]);
 const cols=state?.columns||6, rows=state?.rows||Math.ceil((state?.cards?.length||24)/cols);
 const boardCols=landscape?Math.max(cols,rows):Math.min(cols,rows),boardRows=landscape?Math.min(cols,rows):Math.max(cols,rows);
 useLayoutEffect(()=>{
 if(!memoryPlaying)return;
 const root=document.documentElement,body=document.body;
 if(document.activeElement instanceof HTMLElement)document.activeElement.blur();
 window.scrollTo(0,0);
 root.classList.add("memory-round-active");body.classList.add("memory-round-active");
 const el=boardRef.current;
 const measure=()=>{if(el){const rect=el.getBoundingClientRect();setBoardSize({width:rect.width,height:rect.height});}};
 measure();
 const observer=typeof ResizeObserver==="function"?new ResizeObserver(measure):null;
 if(el&&observer)observer.observe(el);
 window.addEventListener("resize",measure);
 window.visualViewport?.addEventListener("resize",measure);
 return()=>{observer?.disconnect();window.removeEventListener("resize",measure);window.visualViewport?.removeEventListener("resize",measure);root.classList.remove("memory-round-active");body.classList.remove("memory-round-active");};
 },[memoryPlaying]);
 const boardGap=landscape?7:4;
 const cardHeight=Math.max(0,Math.min((boardSize.height-(boardRows-1)*boardGap)/boardRows,(boardSize.width-(boardCols-1)*boardGap)/boardCols*1.25));
 return <main className={"games-page party-page"+(state&&!waiting&&!inGuessLobby?" party-playing":"")+(memoryPlaying?" memory-fit-page":"")+(memoryFinished?" memory-results-page":"")}><section className="party-panel">
 <header className="party-compact-header"><button className="compact-back" onClick={()=>{if(guess&&state?.phase==="finished"){backToGuessLobby();}else if(state||room){reset();}else nav("/games");}} aria-label={guess&&state?.phase==="finished"?"Zurück zur Lobby":state||room?"Zurück zu den Einstellungen":"Zurück zu den Spielen"}><span aria-hidden="true">←</span> Zurück</button><h1>{guess?"Wer ist es?":"Pokémon Memory"}</h1></header>
 {error&&<p role="alert" className="party-error">{error}</p>}
 {!state&&!room&&<div className="party-setup">
 <div className="party-segments" aria-label="Spielmodus">{[true,false].map(value=><button key={String(value)} aria-pressed={online===value} onClick={()=>setOnline(value)}>{value?"Online":"Lokal"}</button>)}</div>
 {online&&<div className="party-segments secondary"><button aria-pressed={onlineAction==="create"} onClick={()=>setOnlineAction("create")}>Raum erstellen</button><button aria-pressed={onlineAction==="join"} onClick={()=>setOnlineAction("join")}>Beitreten</button></div>}
 {online&&onlineAction==="join"?<div className="party-setup-fields">{<label>Dein Name<input maxLength={20} value={playerNames[0]} onChange={e=>setPlayerNames(n=>n.map((v,i)=>i===0?e.target.value:v))} placeholder="Dein Name"/></label>}<label>Raumcode<input placeholder="8-stelliger Code" value={code} onChange={e=>setCode(e.target.value.toUpperCase())} maxLength={8}/></label><button className="party-primary" disabled={busy||code.trim().length!==8} onClick={()=>start(true)}>Beitreten</button></div>:<>
 {online&&<div className="party-name-fields">{Array.from({length:1},(_,i)=><label key={i}>{online?"Dein Name":"Spieler "+(i+1)}<input maxLength={20} placeholder={"Spieler "+(i+1)} value={playerNames[i]} onChange={e=>setPlayerNames(n=>n.map((v,j)=>j===i?e.target.value:v))}/></label>)}</div>}
 <details className="party-gen-settings extra-settings"><summary>Spieleinstellungen</summary><div className="extra-settings-content"> <div className="party-setup-fields">
 {!guess&&<label>Spieler<PartySelect label="Spieleranzahl" value={playerCount} onChange={setPlayerCount} options={[2,3,4].map(n=>({value:n,label:n+" Spieler"}))}/></label>}
 {!guess&&<label>Kartenmodus<PartySelect label="Kartenmodus" value={mode} onChange={next=>{setMode(next);if(!gridsFor(next).some(([x,y])=>x+"x"+y===layout))setLayout("6x4");}} options={[{value:"pair",label:"2er – gleiche Pokémon"},{value:"evolution",label:"3er – Entwicklungen"},{value:"parts",label:"3er – Bildausschnitte"}]}/></label>}
 {guess?<label>Pokémon<PartySelect label="Pokémon" value={count} onChange={setCount} options={[12,18,24,30,36,48].map(n=>({value:n,label:String(n)}))}/></label>:<label>Spielfeld<PartySelect label="Spielfeld" value={layout} onChange={setLayout} options={gridsFor(mode).map(([x,y])=>({value:x+"x"+y,label:x+" × "+y+" · "+x*y+" Karten"}))}/></label>}
 </div>

 <details className="party-gen-settings"><summary>Generationen · {gens.length===9?"Alle":gens.length?gens.join(", "):"Keine"}</summary><GenerationFilter generations={gens} onToggle={g=>setGens(a=>a.includes(g)?a.length===1?a:a.filter(x=>x!==g):[...a,g])} onOnly={g=>setGens([g])} onAll={()=>setGens(GENS)} requireOne/></details>
 {!online&&<div className="party-name-fields">{Array.from({length:online?1:guess?2:playerCount},(_,i)=><label key={i}>{online?"Dein Name":"Spieler "+(i+1)}<input maxLength={20} placeholder={"Spieler "+(i+1)} value={playerNames[i]} onChange={e=>setPlayerNames(n=>n.map((v,j)=>j===i?e.target.value:v))}/></label>)}</div>}</div></details>
 <button className="party-primary party-start" disabled={busy||!gens.length} onClick={()=>{setLocalHidden([[],[]]);start();}}>{online?"Raum erstellen":"Spiel starten"}</button></>}
 </div>}
 {room&&<div className="party-room compact-room party-room-copy"><span>Raumcode: <strong>{room}</strong> · {state?.players?.length||0}/{state?.playerCount||2} Spieler</span><button type="button" onClick={copyRoom}>{copied?"Kopiert ✓":"Code kopieren"}</button></div>}
 {state&&<>{inGuessLobby?<div className="party-setup guess-round-lobby">
 <h2>Lobby</h2><div className="guess-lobby-players">{[0,1].map(i=><div key={i}><strong style={{display:"flex",alignItems:"center",gap:6}}><PlayerAvatar avatar={state.playerAvatars?.[i]} name={playerName(state,i)} size={28}/><PlayerName avatar={state.playerAvatars?.[i]} name={playerName(state,i)}/></strong><small>{online?(state.players?.[i]?"Verbunden":"Wartet auf Beitritt"):"Bereit"}</small></div>)}</div>
 {isGuessHost?<><div className="party-setup-fields"><label>Pokémon<PartySelect label="Pokémon" value={count} onChange={setCount} options={[12,18,24,30,36,48].map(n=>({value:n,label:String(n)}))}/></label></div>
 {!online&&<div className="party-name-fields">{[0,1].map(i=><label key={i}>Spieler {i+1}<input maxLength={20} value={playerNames[i]} onChange={e=>setPlayerNames(n=>n.map((v,j)=>j===i?e.target.value:v))}/></label>)}</div>}
 <details className="party-gen-settings"><summary>Generationen · {gens.length===9?"Alle":gens.length?gens.join(", "):"Keine"}</summary><GenerationFilter generations={gens} onToggle={g=>setGens(a=>a.includes(g)?a.length===1?a:a.filter(x=>x!==g):[...a,g])} onOnly={g=>setGens([g])} onAll={()=>setGens(GENS)} requireOne/></details>
 <button className="party-primary party-start" disabled={waiting||!gens.length} onClick={startGuessFromLobby}>{waiting?"Warte auf Mitspieler …":"Neue Runde starten"}</button></>:<p>Warte, bis {playerName(state,0)} die nächste Runde startet.</p>}
 <button type="button" onClick={reset}>Lobby verlassen</button>
 </div>:waiting?<p>Warte auf weitere Spieler …</p>:memoryFinished?<MemoryResults state={state} online={online} player={player} onRematch={()=>{if(online){change(s=>voteMemoryRematch(s,player));}else{try{setState(newMemoryRound(state));setError("");}catch(e){setError(friendlyError(e));}}}} onExit={reset}/>:!guess?<><div className="memory-turn-status" role="status"><strong>{memoryStatus(state)}</strong>{online&&<small>Du: {playerName(state,player)}</small>}</div>
 <div className="memory-arena"><div className="memory-side-column left">{state.scores.map((_,i)=>i%2===0?<MemoryCollection key={i} state={state} player={i} pokemonTypes={pokemonTypes}/>:null)}</div><div className="memory-board-space" ref={boardRef}><div className="party-grid party-memory-grid" style={{"--board-cols":boardCols,"--board-rows":boardRows,"--measured-card-h":cardHeight>0?cardHeight+"px":"60px","--measured-gap":boardGap+"px"}}>{state.cards.map((card,i)=>{const matched=state.matched.includes(i);const shown=state.open.includes(i)||matched;const types=pokemonTypes[card.id]||[];return <button key={card.key} className={"party-card memory-flip "+(shown?"is-open":"")+(matched?" is-collected":"")} disabled={!active||state.phase!=="play"||shown} onClick={()=>change(s=>memoryMove(s,i,player))} aria-label={shown?(state.mode==="parts"?"Aufgedeckter Bildausschnitt":nameOf(card.id)):"Karte "+(i+1)}><span className="memory-flip-inner"><MemoryFront card={card} types={types} mode={state.mode} shown={shown}/><span className="memory-face memory-back" aria-hidden={shown}><span className="party-card-brand"><b>Pokémon</b><span className="party-ball"/><b>Pokémon</b></span></span></span></button>;})}</div></div><div className="memory-side-column right">{state.scores.map((_,i)=>i%2===1?<MemoryCollection key={i} state={state} player={i} pokemonTypes={pokemonTypes}/>:null)}</div></div>
 {state.phase==="miss"&&<div className="party-miss" role="status"><p>Keine passende Gruppe.</p><button className="party-primary" disabled={!active} onClick={()=>change(s=>clearMiss(s,player))}>Karten umdrehen & Spieler wechseln</button></div>}</>:<>
 {state.phase==="finished"?<div className="party-handoff guess-result"><h2>{playerName(state,state.winner)} gewinnt!</h2><div className="guess-round-actions"><button className="party-primary" disabled={online&&!!state.rematch?.[player]} onClick={rematch}>{online&&state.rematch?.[player]?"Warte auf Zustimmung …":"Revanche"}</button><button onClick={backToGuessLobby}>Zurück zur Lobby</button></div>{online&&<p role="status">{state.rematch?.[1-player]?"Dein Gegner möchte eine Revanche.":state.rematch?.[player]?"Revanche angefragt.":""}</p>}</div>:handoff?<div className="party-handoff"><h2>Gerät weitergeben</h2><p>{playerName(state,state.phase==="choose"?localSecrets.length:state.phase==="answer"?1-state.turn:state.turn)} ist als Nächstes dran.</p><button onClick={()=>setHandoff(false)}>Bereit</button></div>:state.phase==="choose"?<><h2>{online?(state.ready[player]?"Warte auf Gegner":"Wähle dein geheimes Pokémon"):playerName(state,localSecrets.length)+": Wähle dein geheimes Pokémon"}</h2>{(!online||!state.ready[player])&&<div className="party-grid">{state.board.map(id=><button className="party-card" key={id} onClick={()=>choose(id)}><img src={art(id)} alt=""/><small>{nameOf(id)}</small></button>)}</div>}</>:<>
 <h2>{playerName(state,state.turn)} {state.phase==="ask"?"fragt":"wartet auf Antwort"}</h2>
 <button onClick={()=>setReveal(v=>!v)}>{reveal?"Eigenes Pokémon verbergen":"Eigenes Pokémon ansehen"}</button>{reveal&&own&&<div className="party-secret"><img src={art(own)} alt=""/><strong>{nameOf(own)}</strong></div>}
 {state.phase==="answer"?<><p>{state.pending.type==="guess"?"Tipp: ":"Frage: "}{state.pending.text}</p>{(!online||!active)&&<>{state.pending.type==="guess"?<button disabled={!own} onClick={()=>answer(own===state.pending.id)}>Tipp prüfen</button>:<><button className="party-yes" onClick={()=>answer(true)}>Ja</button><button className="party-no" onClick={()=>answer(false)}>Nein</button></>}</>}</>:<>
 {active&&<div className="party-controls"><input maxLength={180} value={question} onChange={e=>setQuestion(e.target.value)} placeholder="Hat dein Pokémon Flügel?"/><button className="party-primary" disabled={!question.trim()} onClick={ask}>Frage stellen</button><PartySelect label="Pokémon erraten" value={pick||0} onChange={v=>setPick(v||null)} options={[{value:0,label:"Pokémon erraten …"},...state.board.filter(id=>!excluded.includes(id)).map(id=>({value:id,label:nameOf(id)}))]}/><button className="party-primary" disabled={!pick} onClick={guessNow}>Tipp abgeben</button></div>}
 <p>{state.board.length-excluded.length} Pokémon übrig · Antippen zum Umklappen</p><div className="party-grid">{state.board.map(id=><button key={id} className={"party-card guess-fold "+(excluded.includes(id)?" eliminated":"")} aria-pressed={excluded.includes(id)} onClick={()=>toggle(id)}><img src={art(id)} alt=""/><small>{nameOf(id)}</small></button>)}</div></>}
 <details><summary>Fragenverlauf</summary>{state.history.map((h,i)=><p key={i}>{playerName(state,h.by)}: {h.text} – {h.yes?"Ja":"Nein"}</p>)}</details></>}</>}</>}
 </section></main>;
}
