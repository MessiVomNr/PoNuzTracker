import React,{useState,useEffect} from "react";
import {useNavigate} from "react-router-dom";
import {doc,onSnapshot,runTransaction} from "firebase/firestore";
import {db,ensureAnonAuth} from "../firebase";
import {GenerationFilter} from "./GenerationFilter";
import {GENS,nameOf,art,makeBoard,makeMemory,initialMemory,memoryMove,clearMiss} from "./partyGameEngine";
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
function MemoryCollection({state,player}){
 return <aside className={"memory-player-side player-"+player+(state.turn===player&&state.phase!=="finished"?" current":"")} aria-label={"Sammlung Spieler "+(player+1)}>
 <div className="memory-side-heading"><strong>Spieler {player+1}</strong><b>{state.scores[player]} Pkt.</b></div>
 <div className="memory-side-groups">{Object.entries(state.owners||{}).filter(([,owner])=>owner===player).map(([group])=>{
 const cards=state.cards.filter(card=>String(card.group)===group).sort((a,b)=>a.part-b.part);
 const ids=[...new Set(cards.map(card=>card.id))];
 return <div className="memory-won-group" key={group} title={ids.map(nameOf).join(" · ")}>{ids.map(id=><img key={id} src={art(id)} alt={nameOf(id)}/>)}</div>;
 })}</div></aside>;
}
const GRIDS=[[4,3],[4,4],[5,4],[6,4],[6,5],[6,6],[7,6],[8,6]];
const gridsFor=mode=>GRIDS.filter(([x,y])=>(x*y)%(mode==="pair"?2:3)===0);
export default function PartyGames({kind}){
 const guess=kind==="guess",nav=useNavigate();
 const [gens,setGens]=useState(GENS),[count,setCount]=useState(guess?24:8),[mode,setMode]=useState("pair");
 const [layout,setLayout]=useState("5x4"),[onlineAction,setOnlineAction]=useState("create");
 const [online,setOnline]=useState(false),[code,setCode]=useState(""),[room,setRoom]=useState(""),[uid,setUid]=useState("");
 const [state,setState]=useState(null),[error,setError]=useState(""),[busy,setBusy]=useState(false);
 const [secret,setSecret]=useState(null),[hidden,setHidden]=useState([]),[question,setQuestion]=useState(""),[pick,setPick]=useState(null);
 const [reveal,setReveal]=useState(false),[localSecrets,setLocalSecrets]=useState([]),[handoff,setHandoff]=useState(false);
 useEffect(()=>{
  if(!room||!db)return;
  return onSnapshot(doc(db,"partyGameRooms",room),snap=>{if(snap.exists())setState(snap.data());else setError("Raum nicht gefunden.");},e=>setError(e.message));
 },[room]);
 const player=online?state?.players?.indexOf(uid):state?.turn;
 const active=state&&(!online||player===state.turn);
 function build(){
  if(guess)return {kind,board:makeBoard(gens,count),turn:0,phase:"choose",ready:[false,false],history:[],pending:null,winner:-1};
  const [columns,rows]=layout.split("x").map(Number);
  if(!gridsFor(mode).some(([x,y])=>x===columns&&y===rows))throw Error("Ungültiges Spielfeld.");
  return {kind,columns,rows,...initialMemory(makeMemory(gens,columns*rows/(mode==="pair"?2:3),mode),mode)};
 }
 async function start(join=false){
  setError("");setBusy(true);
  try{
   setSecret(null);setHidden([]);setPick(null);setLocalSecrets([]);setHandoff(false);setReveal(false);setQuestion("");
   if(!online){setState(build());return;}
   const user=await ensureAnonAuth();setUid(user.uid);
   const key=join?code.trim().toUpperCase():Array.from(crypto.getRandomValues(new Uint8Array(8)),x=>(x%32).toString(32)).join("").toUpperCase();
   if(!/^[A-Z0-9]{8}$/.test(key))throw Error("Bitte einen achtstelligen Raumcode eingeben.");
   const ref=doc(db,"partyGameRooms",key);
   await runTransaction(db,async tx=>{
    const snap=await tx.get(ref);
    if(join){if(!snap.exists())throw Error("Raum nicht gefunden.");const data=snap.data();if(data.kind!==kind)throw Error("Falscher Spieltyp.");if(data.players.includes(user.uid))throw Error("Du bist bereits in diesem Raum. Nutze für Spieler 2 ein anderes Browserprofil.");if(data.players.length!==1)throw Error("Raum ist voll.");tx.update(ref,{players:[...data.players,user.uid]});}
    else {if(snap.exists())throw Error("Code belegt. Erstelle einen neuen Raum.");tx.set(ref,{...build(),players:[user.uid],createdAt:Date.now()});}
   });
   setRoom(key);
  }catch(e){setError(e.message);}finally{setBusy(false);}
 }
 async function change(fn){
  setError("");
  try{
   if(!online){setState(s=>fn(s));return;}
   const ref=doc(db,"partyGameRooms",room);
   await runTransaction(db,async tx=>{const snap=await tx.get(ref);if(!snap.exists())throw Error("Raum gelöscht.");const s=snap.data();if(s.players.length!==2||!s.players.includes(uid))return;const next=fn(s);if(next!==s)tx.set(ref,next);});
  }catch(e){setError(e.message);}
 }
 function reset(){setRoom("");setState(null);setReveal(false);setPick(null);setQuestion("");setLocalHidden([[],[]]);setSecret(null);setHidden([]);setLocalSecrets([]);setHandoff(false);setError("");}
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
 const excluded=online?hidden:localHidden[player]||[];
 const own=online?secret:localSecrets[state?.phase==="answer"?1-state.turn:state?.turn];
 const waiting=online&&state?.players?.length!==2;
 const memoryPlaying=!guess&&!!state&&!waiting;
 const [pokemonTypes,setPokemonTypes]=useState({});
 const typeIds=(!guess&&state?.cards?[...new Set(state.cards.map(card=>card.id))].sort((a,b)=>a-b):[]).join(",");
 useEffect(()=>{if(!typeIds)return;let cancelled=false;const ids=typeIds.split(",").map(Number);
 Promise.all(ids.map(async id=>{try{const data=await loadTrainerPokemon(id,9);return [id,data.types];}catch{return [id,[]];}})).then(entries=>{if(!cancelled)setPokemonTypes(Object.fromEntries(entries));});
 return()=>{cancelled=true;};},[typeIds]);
 const [landscape,setLandscape]=useState(()=>window.innerWidth>=window.innerHeight);
 useEffect(()=>{const resize=()=>setLandscape(window.innerWidth>=window.innerHeight);window.addEventListener("resize",resize);return()=>window.removeEventListener("resize",resize);},[]);
 const cols=state?.columns||6, rows=state?.rows||Math.ceil((state?.cards?.length||24)/cols);
 const boardCols=landscape?Math.max(cols,rows):Math.min(cols,rows),boardRows=landscape?Math.min(cols,rows):Math.max(cols,rows);
 useEffect(()=>{if(!memoryPlaying)return;const root=document.documentElement;const body=document.body;const prev=[root.style.overflow,body.style.overflow];root.style.overflow="hidden";body.style.overflow="hidden";return()=>{root.style.overflow=prev[0];body.style.overflow=prev[1];};},[memoryPlaying]);
 return <main className={"games-page party-page"+(state&&!waiting?" party-playing":"")+(memoryPlaying?" memory-fit-page":"")}><section className="party-panel">
 <header className="party-compact-header"><button className="compact-back" onClick={()=>{if(state||room){reset();}else nav("/games");}} aria-label={state||room?"Zurück zu den Einstellungen":"Zurück zu den Spielen"}><span aria-hidden="true">←</span> Zurück</button><h1>{guess?"Wer ist es?":"Pokémon Memory"}</h1></header>
 {error&&<p role="alert" className="party-error">{error}</p>}
 {!state&&!room&&<div className="party-setup">
 <div className="party-segments" aria-label="Spielmodus">{[false,true].map(value=><button key={String(value)} aria-pressed={online===value} onClick={()=>setOnline(value)}>{value?"Online":"Lokal"}</button>)}</div>
 {online&&<div className="party-segments secondary"><button aria-pressed={onlineAction==="create"} onClick={()=>setOnlineAction("create")}>Raum erstellen</button><button aria-pressed={onlineAction==="join"} onClick={()=>setOnlineAction("join")}>Beitreten</button></div>}
 {online&&onlineAction==="join"?<div className="party-setup-fields"><label>Raumcode<input placeholder="8-stelliger Code" value={code} onChange={e=>setCode(e.target.value.toUpperCase())} maxLength={8}/></label><button className="party-primary" disabled={busy||code.trim().length!==8} onClick={()=>start(true)}>Beitreten</button></div>:<>
 <div className="party-setup-fields">
 {!guess&&<label>Kartenmodus<PartySelect label="Kartenmodus" value={mode} onChange={next=>{setMode(next);if(!gridsFor(next).some(([x,y])=>x+"x"+y===layout))setLayout("6x4");}} options={[{value:"pair",label:"2er – gleiche Pokémon"},{value:"evolution",label:"3er – Entwicklungen"},{value:"parts",label:"3er – Bildausschnitte"}]}/></label>}
 {guess?<label>Pokémon<PartySelect label="Pokémon" value={count} onChange={setCount} options={[12,18,24,30,36,48].map(n=>({value:n,label:String(n)}))}/></label>:<label>Spielfeld<PartySelect label="Spielfeld" value={layout} onChange={setLayout} options={gridsFor(mode).map(([x,y])=>({value:x+"x"+y,label:x+" × "+y+" · "+x*y+" Karten"}))}/></label>}
 </div>
 <details className="party-gen-settings"><summary>Generationen · {gens.length===9?"Alle":gens.length?gens.join(", "):"Keine"}</summary><GenerationFilter generations={gens} onToggle={g=>setGens(a=>a.includes(g)?a.filter(x=>x!==g):[...a,g])} onOnly={g=>setGens([g])} onAll={()=>setGens(GENS)} onClear={()=>setGens([])}/></details>
 <button className="party-primary party-start" disabled={busy||!gens.length} onClick={()=>{setLocalHidden([[],[]]);start();}}>{online?"Raum erstellen":"Spiel starten"}</button></>}
 </div>}
 {room&&<p className="party-room compact-room">Raumcode: <strong>{room}</strong> · {state?.players?.length||0}/2 Spieler</p>}
 {state&&<>{waiting?<p>Warte auf Spieler 2 …</p>:!guess?<><div className="party-scorebar" role="status"><span className={state.turn===0&&state.phase!=="finished"?"score-active":""}>Spieler 1 <b>{state.scores[0]}</b></span><strong>{state.phase==="finished"?(state.scores[0]===state.scores[1]?"Unentschieden":"Spieler "+(state.scores[0]>state.scores[1]?1:2)+" gewinnt"):"Spieler "+(state.turn+1)+" am Zug"}{online&&" · Du: "+(player+1)}</strong><span className={state.turn===1&&state.phase!=="finished"?"score-active":""}>Spieler 2 <b>{state.scores[1]}</b></span></div>
 <div className="memory-arena"><MemoryCollection state={state} player={0}/><div className="memory-board-space"><div className="party-grid party-memory-grid" style={{"--board-cols":boardCols,"--board-rows":boardRows}}>{state.cards.map((card,i)=>{const matched=state.matched.includes(i);const shown=state.open.includes(i)||matched;const types=pokemonTypes[card.id]||[];return <button key={card.key} className={"party-card memory-flip "+(shown?"is-open":"")+(matched?" is-collected":"")} disabled={!active||state.phase!=="play"||shown} onClick={()=>change(s=>memoryMove(s,i,player))} aria-label={shown?(state.mode==="parts"?"Aufgedeckter Bildausschnitt":nameOf(card.id)):"Karte "+(i+1)}><span className="memory-flip-inner"><span className="memory-face memory-front" aria-hidden={!shown} style={types.length?{"--memory-type-color":getTypeColor(types[0]),"--memory-second-color":getTypeColor(types[1]||types[0])}:undefined}><TypeCorners types={types}/><div className={"party-picture "+(state.mode==="parts"?"part-"+card.part:"")}><img src={art(card.id)} alt={state.mode==="parts"?"Bildausschnitt":nameOf(card.id)}/></div>{state.mode!=="parts"&&<small>{nameOf(card.id)}</small>}</span><span className="memory-face memory-back" aria-hidden={shown}><span className="party-card-brand"><b>Pokémon</b><span className="party-ball"/><b>Pokémon</b></span></span></span></button>;})}</div></div><MemoryCollection state={state} player={1}/></div>
 {state.phase==="miss"&&<div className="party-miss" role="status"><p>Keine passende Gruppe.</p><button className="party-primary" disabled={!active} onClick={()=>change(s=>clearMiss(s,player))}>Karten umdrehen & Spieler wechseln</button></div>}</>:<>
 {handoff?<div className="party-handoff"><h2>Gerät weitergeben</h2><p>Nur der nächste Spieler darf auf den Bildschirm schauen.</p><button onClick={()=>setHandoff(false)}>Bereit</button></div>:state.phase==="choose"?<><h2>{online?(state.ready[player]?"Warte auf Gegner":"Wähle dein geheimes Pokémon"):"Spieler "+(localSecrets.length+1)+": Wähle dein geheimes Pokémon"}</h2>{(!online||!state.ready[player])&&<div className="party-grid">{state.board.map(id=><button className="party-card" key={id} onClick={()=>choose(id)}><img src={art(id)} alt=""/><small>{nameOf(id)}</small></button>)}</div>}</>:state.phase==="finished"?<h2>Spieler {state.winner+1} gewinnt!</h2>:<>
 <h2>Spieler {state.turn+1} {state.phase==="ask"?"fragt":"wartet auf Antwort"}</h2>
 <button onClick={()=>setReveal(v=>!v)}>{reveal?"Eigenes Pokémon verbergen":"Eigenes Pokémon ansehen"}</button>{reveal&&own&&<div className="party-secret"><img src={art(own)} alt=""/><strong>{nameOf(own)}</strong></div>}
 {state.phase==="answer"?<><p>{state.pending.type==="guess"?"Tipp: ":"Frage: "}{state.pending.text}</p>{(!online||!active)&&<>{state.pending.type==="guess"?<button disabled={!own} onClick={()=>answer(own===state.pending.id)}>Tipp prüfen</button>:<><button className="party-yes" onClick={()=>answer(true)}>Ja</button><button className="party-no" onClick={()=>answer(false)}>Nein</button></>}</>}</>:<>
 {active&&<div className="party-controls"><input maxLength={180} value={question} onChange={e=>setQuestion(e.target.value)} placeholder="Hat dein Pokémon Flügel?"/><button className="party-primary" disabled={!question.trim()} onClick={ask}>Frage stellen</button><PartySelect label="Pokémon erraten" value={pick||0} onChange={v=>setPick(v||null)} options={[{value:0,label:"Pokémon erraten …"},...state.board.filter(id=>!excluded.includes(id)).map(id=>({value:id,label:nameOf(id)}))]}/><button className="party-primary" disabled={!pick} onClick={guessNow}>Tipp abgeben</button></div>}
 <p>{state.board.length-excluded.length} Pokémon übrig · Antippen zum Umklappen</p><div className="party-grid">{state.board.map(id=><button key={id} className={"party-card guess-fold "+(excluded.includes(id)?" eliminated":"")} aria-pressed={excluded.includes(id)} onClick={()=>toggle(id)}><img src={art(id)} alt=""/><small>{nameOf(id)}</small></button>)}</div></>}
 <details><summary>Fragenverlauf</summary>{state.history.map((h,i)=><p key={i}>Spieler {h.by+1}: {h.text} – {h.yes?"Ja":"Nein"}</p>)}</details></>}</>}</>}
 </section></main>;
}
