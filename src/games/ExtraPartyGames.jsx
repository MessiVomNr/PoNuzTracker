import React,{useEffect,useLayoutEffect,useRef,useState} from "react";
import {useNavigate} from "react-router-dom";
import {doc,onSnapshot,runTransaction} from "firebase/firestore";
import {db,ensureAnonAuth} from "../firebase";
import {GenerationFilter} from "./GenerationFilter";
import {GENS,art,nameOf} from "./partyGameEngine";
import {loadDraftBaseStats} from "../versus/draftBst";
import {defaults,JOKERS,validClaim,createBluff,botBluff,createImposter,createRoulette,createShips,act,sampleIds,bestPlayers,total,fleetSizes,cellsFor} from "./extraPartyEngine";
import "./partyGames.css";
import "./extraPartyGames.css";
export const EXTRA_GAMES={
 bluff:["Pokémon Bluff","Täusche deine Gegner mit steigenden BST."],
 imposter:["Pokémon Imposter","Entlarve den geheimen Imposter."],
 roulette:["Pokémon Roulette-Team","Bau dein Team aus begrenzten Angeboten."],
 sabotage:["Pokémon Sabotage","Klaue, tausche und lösche gegnerische Pokémon."],
 ships:["Pokémon Battle Grid","Platziere Pokémon und finde die gegnerische Flotte."]
};
const cleanName=(v,i)=>String(v||"").trim().slice(0,20)||"Spieler "+(i+1);
const json=s=>JSON.stringify(s);
function Card({p,selected=false,onClick,visibility="full"}){
 return <button type="button" className={"extra-pokemon"+(selected?" selected":"")} onClick={onClick} disabled={!onClick}>
 <img className={visibility==="silhouette"?"silhouette":""} src={art(p.id)} alt={visibility==="silhouette"?"Geheimes Pokémon":nameOf(p.id)}/>
 {visibility!=="silhouette"&&<strong>{nameOf(p.id)}</strong>}{visibility==="full"&&p.bst!=null&&<small>{p.bst} BST</small>}</button>;
}
async function loadCards(ids){const cards=[];for(let i=0;i<ids.length;i+=8){cards.push(...await Promise.all(ids.slice(i,i+8).map(async id=>({id,bst:(await loadDraftBaseStats(String(id))).total}))));}return cards;}
function NumberField({label,value,onChange,options}){return <label>{label}<select value={value} onChange={e=>onChange(Number(e.target.value))}>{options.map(n=><option key={n} value={n}>{n}</option>)}</select></label>;}
function Grid({s,side,own,placing,onCell,vertical,enabled}){
 const size=s.config.size,nextLength=fleetSizes(s.config.fleetCount)[s.fleets[side].length], [hover,setHover]=useState(-1);
 const preview=placing&&hover>=0&&nextLength?cellsFor(hover,nextLength,vertical,size):[];
 const invalid=preview.some(c=>s.fleets[side].flat().includes(c));
 return <div className="extra-ships battle-grid" style={{gridTemplateColumns:"repeat("+size+",minmax(0,1fr))"}} onMouseLeave={()=>setHover(-1)}>
 {Array.from({length:size*size},(_,cell)=>{
 const ship=s.fleets[side].findIndex(x=>x.includes(cell)),shot=s.shots[1-side].includes(cell),hit=shot&&ship>=0;
 const cls=[shot?hit?"hit":"miss":"",preview.includes(cell)?invalid?"invalid":"preview":"",s.event?.cell===cell&&s.event?.player===1-side?"last-shot":""].join(" ");
 return <button key={cell} type="button" aria-label={String.fromCharCode(65+cell%size)+(Math.floor(cell/size)+1)+(shot?hit?" Treffer":" Wasser":"")} className={cls} disabled={!enabled||!placing&&shot} onMouseEnter={()=>setHover(cell)} onFocus={()=>setHover(cell)} onClick={()=>onCell(cell)}>
 {ship>=0&&(own||hit)?<img className={hit?"silhouette":""} src={art(s.ids[side*s.config.fleetCount+ship])} alt={hit?"Treffer":nameOf(s.ids[side*s.config.fleetCount+ship])}/>:shot?"·":""}
 </button>;})}</div>;
}
export default function ExtraPartyGames({kind}){
 const nav=useNavigate(),[mode,setMode]=useState("local"),[gens,setGens]=useState(GENS),[n,setN]=useState(kind==="imposter"?4:2),[names,setNames]=useState(Array(8).fill("")),[cfg,setCfg]=useState(()=>({...defaults,jokers:{...defaults.jokers}}));
 const [room,setRoom]=useState(""),[uid,setUid]=useState(""),[record,setRecord]=useState(null),[code,setCode]=useState(""),[joinMode,setJoinMode]=useState(false),[copied,setCopied]=useState(false);
 const [local,setLocal]=useState(null),[busy,setBusy]=useState(false),[error,setError]=useState(""),[ready,setReady]=useState(false),[selected,setSelected]=useState(-1),[lie,setLie]=useState(false),[claim,setClaim]=useState(""),[actor,setActor]=useState(0),[vertical,setVertical]=useState(false),[joker,setJoker]=useState("randomDelete"),[target,setTarget]=useState(0),[targetIndex,setTargetIndex]=useState(0);
 const lock=useRef(false);
 const online=mode==="online",bot=mode==="bot",count=bot||kind==="ships"?2:n;
 const s=online?record?.gameJson?JSON.parse(record.gameJson):null:local;
 const my=online?(record?.players||[]).indexOf(uid):0,host=!online||my===0;
 const players=online?record?.playerNames||[]:Array.from({length:count},(_,i)=>bot&&i===1?"Pokémon-Bot":cleanName(names[i],i));
 const name=i=>players[i]||"Spieler "+(i+1);
 const setOption=(k,v)=>setCfg(c=>({...c,[k]:v}));
 const phase=s?.phase,turn=s?.turn;
 const currentCount=s?.n||record?.playerCount||count;
 const localSteal=s?.phase==="steal"?Array.from({length:currentCount},(_,i)=>i).find(i=>i!==s.rejectedBy&&!s.passes.includes(i)):null;
 const view=online?my:bot?0:kind==="imposter"&&["talk","vote"].includes(phase)?phase==="vote"?turn:actor:phase==="steal"?localSteal:turn;
 const canTurn=!!s&&view===turn&&(!bot||turn===0);
 useEffect(()=>{if(!room||!db)return;return onSnapshot(doc(db,"partyGameRooms",room),snap=>{if(snap.exists())setRecord(snap.data());else setError("Raum nicht gefunden.");},e=>setError(e.message));},[room]);
 useLayoutEffect(()=>{setReady(false);setSelected(-1);setLie(false);setClaim("");},[turn,phase,s?.round,room]);
 useEffect(()=>{if(!bot||!local||local.phase==="finished")return;const timer=setTimeout(()=>setLocal(old=>old===local?botBluff(old):old),1100);return()=>clearTimeout(timer);},[bot,local]);
 async function guard(fn){if(lock.current)return;lock.current=true;setBusy(true);setError("");try{await fn();}catch(e){setError(e.message||"Aktion fehlgeschlagen.");}finally{lock.current=false;setBusy(false);}}
 async function build(config,generations,num,previous){
 if(kind==="bluff"){if(!Number.isInteger(config.target)||config.target<10||config.target>1000)throw Error("Zielpunkte: 10 bis 1000 eingeben.");return createBluff(await loadCards(sampleIds(generations,num*config.handSize+24)),num,config);}
 if(kind==="imposter")return previous?createImposter(previous.ids,num,config,previous.round+1,previous.scores):createImposter(sampleIds(generations,Math.min(50,Math.max(1,config.offers))),num,config);
 if(kind==="ships")return createShips(sampleIds(generations,2*config.fleetCount),config);
 return createRoulette(kind,await loadCards(sampleIds(generations,config.offers)),num,config);
 }
 function enter(join){guard(async()=>{
 if(!db)throw Error("Firebase nicht eingerichtet.");
 const user=await ensureAnonAuth(),key=join?code.trim().toUpperCase():Array.from(crypto.getRandomValues(new Uint8Array(8)),v=>(v%32).toString(32)).join("").toUpperCase();
 if(!/^[A-Z0-9]{8}$/.test(key))throw Error("Bitte achtstelligen Raumcode eingeben.");
 const ref=doc(db,"partyGameRooms",key);
 await runTransaction(db,async tx=>{const snap=await tx.get(ref);
 if(join){if(!snap.exists())throw Error("Raum nicht gefunden.");const d=snap.data();if(d.kind!==kind||d.version!==2)throw Error("Falscher Spieltyp oder alte Raumversion.");if(d.players.includes(user.uid))return;if(d.gameJson||d.players.length>=d.playerCount)throw Error("Raum ist voll oder bereits gestartet.");tx.update(ref,{players:[...d.players,user.uid],playerNames:[...d.playerNames,cleanName(names[0],d.players.length)]});}
 else{if(snap.exists())throw Error("Code belegt. Erneut versuchen.");tx.set(ref,{kind,version:2,players:[user.uid],playerNames:[cleanName(names[0],0)],playerCount:count,config:cfg,gens,gameJson:null,rev:0,createdAt:Date.now()});}
 });setUid(user.uid);setRoom(key);
 });}
 function start(nextRound=false){guard(async()=>{
 if(online){if(!host||!record||record.players.length!==record.playerCount)return;const d=record,prev=nextRound&&kind==="imposter"?s:null;const game=await build(d.config,d.gens,d.playerCount,prev);await runTransaction(db,async tx=>{const ref=doc(db,"partyGameRooms",room),snap=await tx.get(ref),fresh=snap.data();if(!fresh||fresh.players[0]!==uid||fresh.rev!==d.rev||fresh.players.length!==fresh.playerCount)throw Error("Lobby wurde geändert.");tx.update(ref,{gameJson:json(game),rev:fresh.rev+1});});}
 else setLocal(await build(cfg,gens,count,nextRound&&kind==="imposter"?local:null));
 setReady(false);setSelected(-1);setClaim("");setLie(false);
 });}
 function action(a,p=view){if(!s||p==null||p<0)return;guard(async()=>{
 if(online){const expected=record.rev;await runTransaction(db,async tx=>{const ref=doc(db,"partyGameRooms",room),snap=await tx.get(ref),d=snap.data();if(!d||d.rev!==expected)return;const who=d.players.indexOf(uid);if(who!==p||!d.gameJson)return;const old=JSON.parse(d.gameJson),next=act(old,who,a);if(next!==old)tx.update(ref,{gameJson:json(next),rev:d.rev+1});});}
 else{setLocal(old=>{if(!old)return old;if(a.type==="continue"&&kind==="bluff"&&!bot){let next=old;for(let i=0;i<old.n;i++)next=act(next,i,a);return next;}return act(old,p,a);});}
 if(a.type==="play"){setSelected(-1);setLie(false);setClaim("");}
 });}
 function exit(){setRoom("");setRecord(null);setLocal(null);setReady(false);setError("");setCopied(false);}
 async function copy(){try{await navigator.clipboard.writeText(room);setCopied(true);}catch{setError("Raumcode bitte manuell kopieren.");}}
 const scores=s?.scores||s?.teams?.map(total);
 const winners=s?.phase==="finished"?(s.winners|| (kind==="ships"?[s.winner]:bestPlayers(scores))):[];
 const hidden=kind==="bluff"||kind==="ships"||kind==="imposter";
 const requireHandoff=!online&&!bot&&hidden&&!ready&&(kind!=="imposter"||phase!=="talk")&&phase!=="revealResult"&&!(kind==="bluff"&&phase==="reveal");
 const config=s?.config||record?.config||cfg;
 const form=(
 <div className="party-setup">
 <p className="extra-notice">{EXTRA_GAMES[kind][1]}</p>
 <div className="extra-mode-tabs">{[["local","Lokal"],["online","Online"],...(kind==="bluff"?[["bot","Gegen Bot"]]:[])].map(([key,label])=><button key={key} className={mode===key?"active":""} onClick={()=>{setMode(key);setJoinMode(false);}}>{label}</button>)}</div>
 {online&&<div className="extra-mode-tabs"><button className={!joinMode?"active":""} onClick={()=>setJoinMode(false)}>Raum erstellen</button><button className={joinMode?"active":""} onClick={()=>setJoinMode(true)}>Beitreten</button></div>}
 {(!online||!joinMode)&&kind!=="ships"&&!bot&&<NumberField label="Spieler" value={n} onChange={setN} options={kind==="imposter"?[3,4,5,6,7,8]:kind==="bluff"?[2,3,4,5,6]:[2,3,4]}/>}
 <div className="party-name-fields">{Array.from({length:online||bot?1:count},(_,i)=><label key={i}>{online||bot?"Dein Name":"Spieler "+(i+1)}<input value={names[i]} maxLength={20} placeholder={"Spieler "+(i+1)} onChange={e=>setNames(v=>v.map((x,j)=>j===i?e.target.value:x))}/></label>)}</div>
 {online&&joinMode?<label>Raumcode<input value={code} maxLength={8} onChange={e=>setCode(e.target.value.toUpperCase())}/></label>:<>
 {kind==="bluff"&&<><p className="extra-rules">Höhere BST behaupten, ab 600 neu beginnen. Beim Aufdecken gibt jede Karte im Stapel einen Punkt; der Verlierer zieht zwei Karten. Leere Hand: +10 Punkte und fünf neue Karten.</p><div className="party-setup-fields"><NumberField label="Startkarten" value={cfg.handSize} onChange={v=>setOption("handSize",v)} options={[4,5,6,7]}/><NumberField label="Neustart unter BST" value={cfg.resetMax} onChange={v=>setOption("resetMax",v)} options={[300,400]}/><label>Zielpunkte<input type="number" min={10} max={1000} value={cfg.target} onChange={e=>setOption("target",Number(e.target.value))}/></label></div></>}
 {["roulette","sabotage"].includes(kind)&&<><div className="party-setup-fields"><NumberField label="Teamplätze" value={cfg.slots} onChange={v=>setOption("slots",v)} options={[3,6,8,10]}/><NumberField label="Angebote insgesamt" value={cfg.offers} onChange={v=>setOption("offers",v)} options={[12,20,30,40,50,60]}/><label>Anzeige<select value={cfg.visibility} onChange={e=>setOption("visibility",e.target.value)}><option value="full">Pokémon + BST</option><option value="noBst">Ohne BST</option><option value="silhouette">Nur Silhouette</option></select></label></div><label className="extra-check"><input type="checkbox" checked={cfg.steal} onChange={e=>setOption("steal",e.target.checked)}/> Abgelehnte Pokémon dürfen geklaut werden</label></>}
 {kind==="sabotage"&&<details className="party-gen-settings" open><summary>Joker pro Spieler</summary><div className="party-setup-fields">{JOKERS.map(([k,label])=><NumberField key={k} label={label} value={cfg.jokers[k]} onChange={v=>setOption("jokers",{...cfg.jokers,[k]:v})} options={[0,1,2,3,4,5]}/>)}</div></details>}
 {kind==="ships"&&<><div className="party-setup-fields"><NumberField label="Feldgröße" value={cfg.size} onChange={v=>setOption("size",v)} options={[6,7,8,10]}/><NumberField label="Pokémon je Spieler" value={cfg.fleetCount} onChange={v=>setOption("fleetCount",v)} options={[3,4,5]}/></div><label className="extra-check"><input type="checkbox" checked={cfg.hitAgain} onChange={e=>setOption("hitAgain",e.target.checked)}/> Nach Treffer erneut schießen</label></>}
 <details className="party-gen-settings"><summary>Generationen · {gens.length===9?"Alle":gens.join(", ")||"Keine"}</summary><GenerationFilter generations={gens} onToggle={g=>setGens(a=>a.includes(g)?a.filter(x=>x!==g):[...a,g])} onOnly={g=>setGens([g])} onAll={()=>setGens(GENS)} onClear={()=>setGens([])}/></details></>}
 <button className="party-primary" disabled={busy||(!gens.length&&!(online&&joinMode))} onClick={()=>online?enter(joinMode):start()}>{busy?"Wird geladen …":online?joinMode?"Beitreten":"Raum erstellen":"Spiel starten"}</button></div>);
 return <main className="games-page party-page"><section className="party-panel extra-party">
 <header className="party-compact-header"><button className="compact-back" onClick={()=>s||room?exit():nav("/games")}>← Zurück</button><h1>{EXTRA_GAMES[kind][0]}</h1></header>
 {error&&<p className="party-error" role="alert">{error}</p>}
 {room&&<div className="party-room-copy party-room"><span>Raumcode: <strong>{room}</strong> · {record?.players.length||0}/{record?.playerCount||count}</span><button onClick={copy}>{copied?"Kopiert":"Code kopieren"}</button></div>}
 {!s?room?<div className="extra-result"><h2>Lobby</h2><div className="extra-scores">{players.map((v,i)=><div key={i}>{v}{i===0?" · Host":""}</div>)}</div><p>{record?.players.length===record?.playerCount?"Alle Spieler verbunden":"Warte auf Mitspieler …"}</p>{host&&<button className="party-primary" disabled={busy||!record||record.players.length!==record.playerCount} onClick={()=>start()}>Spiel starten</button>}</div>:form:s.phase==="finished"?<div className="extra-result extra-reveal"><h2>{kind==="imposter"?(s.event.spyWins?"Imposter gewinnt!":"Die Gruppe gewinnt!"):(winners.length>1?"Unentschieden: ":"Gewinner: ")+winners.map(name).join(" & ")}</h2>
 {kind==="imposter"&&<><Card p={{id:s.id}}/><p>Imposter: {name(s.spy)} · Runde {s.round}</p></>}
 {scores&&<div className="extra-scores">{scores.map((v,i)=><div key={i}>{name(i)} · {v} {s.teams?"BST":"Punkte"}</div>)}</div>}
 {s.teams&&<div className="extra-teams">{s.teams.map((team,i)=><div key={i}><strong>{name(i)}</strong><div className="extra-card-grid">{team.map((p,j)=><Card key={j} p={p}/>)}</div></div>)}</div>}
 {host?<button className="party-primary" disabled={busy} onClick={()=>start(kind==="imposter")}>{kind==="imposter"?"Nächste Runde":"Revanche"}</button>:<p>Warte auf den Host.</p>} <button onClick={exit}>{online?"Raum verlassen":"Einstellungen"}</button></div>:<>
 <div className="extra-scores">{Array.from({length:currentCount},(_,i)=><div key={i} className={s.turn===i?"active":""}>{name(i)}{kind==="bluff"?" · "+s.hands[i].length+" Karten · "+s.scores[i]+" Pkt.":s.teams?" · "+s.teams[i].length+"/"+config.slots+(config.visibility==="full"?" · "+scores[i]+" BST":""):scores?" · "+scores[i]+" Pkt.":""}</div>)}</div>
 {s.notice&&<p className="extra-notice" role="status">{s.notice}</p>}
 {kind==="bluff"&&<><div className="extra-bluff-center"><div className="extra-card-back" key={s.pile}>{s.pile||"–"}</div><div><small>Behauptete BST · {s.last?name(s.last.player):"Neuer Stapel"}</small><h2>{s.last?.claim??"–"}</h2><p>{s.last&&s.last.claim<600?"Nächste BST muss höher sein":"Unter "+config.resetMax+" BST beginnen"} · Ziel: {config.target} Punkte</p></div></div>
 {phase==="reveal"?<div className={"extra-result extra-reveal "+(s.event.truth?"truth":"bluff")}><h2>{s.event.truth?"Wahrheit!":"Bluff aufgedeckt!"}</h2><Card p={s.event.card}/><p>Behauptet: {s.event.claim} BST · Tatsächlich: {s.event.card.bst} BST</p><p>{name(s.event.winner)} +{s.event.points} Punkte · {name(s.event.loser)} zieht 2 Karten und ist als Nächstes dran.</p><button className="party-primary" disabled={busy||online&&s.acks.includes(my)||bot&&s.acks.includes(0)} onClick={()=>action({type:"continue"},online?my:0)}>{(online||bot)&&s.acks.includes(online?my:0)?"Warte auf Mitspieler …":"Weiter"}</button></div>:<>
 {s.last&&!s.last.accepted&&<div className="extra-actions">{online||bot?<button disabled={busy||(online?my:0)===s.last.player||(s.accepts||[]).includes(online?my:0)} onClick={()=>action({type:"challenge"},online?my:0)}>Bluff aufdecken</button>:Array.from({length:currentCount},(_,i)=>i!==s.last.player&&<button key={i} disabled={busy||(s.accepts||[]).includes(i)} onClick={()=>action({type:"challenge"},i)}>{name(i)} zweifelt an</button>)}
 {s.hands[s.last.player].length===0&&<div className="extra-last-card"><p>Letzte Karte! {(s.accepts||[]).length}/{s.n-1} Gegner glauben die Aussage.</p>{online||bot?<button disabled={busy||s.last.player===(online?my:0)||(s.accepts||[]).includes(online?my:0)} onClick={()=>action({type:"accept"},online?my:0)}>Glauben · +10 Bonuspunkte, 5 Karten</button>:Array.from({length:currentCount},(_,i)=>i!==s.last.player&&<button key={i} disabled={busy||(s.accepts||[]).includes(i)} onClick={()=>action({type:"accept"},i)}>{name(i)} glaubt</button>)}</div>}</div>}
 {bot&&turn===1?<p className="extra-notice">Bot ist am Zug …</p>:requireHandoff?<div className="party-handoff"><h2>Gerät an {name(view)} weitergeben</h2><button onClick={()=>setReady(true)}>Bereit</button></div>:view>=0&&(!s.last||s.hands[s.last.player].length>0)&&<><h3>Deine Karten</h3><div className="extra-card-grid">{s.hands[view].map((p,i)=><Card key={i} p={p} selected={selected===i} onClick={canTurn?()=>{setSelected(i);setLie(false);setClaim("");}:undefined}/>)}</div>{canTurn&&<><div className="extra-actions"><button className={!lie?"party-primary":""} onClick={()=>setLie(false)}>Wahrheit</button><button className={lie?"party-primary":""} onClick={()=>setLie(true)}>Lügen</button>{lie?<input aria-label="Behauptete BST" type="number" min={100} max={800} placeholder="BST eingeben" value={claim} onChange={e=>setClaim(e.target.value)}/>:<b>{s.hands[view][selected]?.bst??"–"} BST</b>}<button className="party-primary" disabled={busy||selected<0||(lie&&Number(claim)===s.hands[view][selected]?.bst)||!validClaim(s.last?.claim??null,lie?Number(claim):s.hands[view][selected]?.bst,config.resetMax)} onClick={()=>action({type:"play",index:selected,claim:lie?Number(claim):s.hands[view][selected]?.bst})}>Verdeckt ablegen</button></div>{selected>=0&&!lie&&!validClaim(s.last?.claim??null,s.hands[view][selected]?.bst,config.resetMax)&&<p className="extra-notice">Diese BST ist gerade nicht erlaubt. Wähle eine andere Karte oder lüge.</p>}</>}</>}
 </>}</>}
 {kind==="imposter"&&<>{requireHandoff?<div className="party-handoff"><h2>Gerät an {name(view)} weitergeben</h2><button onClick={()=>setReady(true)}>Bereit</button></div>:phase==="reveal"?<div className="extra-result"><h2>{s.ready.includes(view)?"Warte auf die anderen …":view===s.spy?"Du bist der Imposter!":"Dein geheimes Pokémon"}</h2>{!s.ready.includes(view)&&<>{view!==s.spy&&<Card p={{id:s.id}}/>}<button className="party-primary" onClick={()=>action({type:"ready"})}>Rolle merken</button></>}</div>:phase==="talk"?<div className="extra-result"><h2>Diskussion · Runde {s.round}</h2>{!online&&<label>Wer möchte handeln?<select value={actor} onChange={e=>{setActor(Number(e.target.value));setReady(false);}}>{players.map((v,i)=><option key={i} value={i}>{v}</option>)}</select></label>}{online||ready?<>{view===s.spy?<div className="extra-actions"><input placeholder="Pokémon-Name oder Dex-ID" value={claim} onChange={e=>setClaim(e.target.value)}/><button onClick={()=>action({type:"guess",guess:claim})}>Pokémon raten</button></div>:<button className="party-primary" onClick={()=>action({type:"voteStart"})}>Abstimmung beginnen</button>}</>:<button onClick={()=>setReady(true)}>Aktion privat anzeigen</button>}{!online&&ready&&<button onClick={()=>setReady(false)}>Aktion verbergen</button>}<p>Gebt euch Hinweise im Gespräch oder Sprachchat.</p></div>:<div className="extra-result"><h2>Abstimmung</h2><p>{Object.keys(s.votes).length}/{s.n} Stimmen</p>{s.votes[view]==null&&<div className="extra-actions">{players.map((v,i)=>i!==view&&<button key={i} onClick={()=>action({type:"vote",target:i})}>{v}</button>)}</div>}{view===s.spy&&<div className="extra-actions"><input placeholder="Pokémon-Name" value={claim} onChange={e=>setClaim(e.target.value)}/><button onClick={()=>action({type:"guess",guess:claim})}>Pokémon raten</button></div>}</div>}</>}
 {["roulette","sabotage"].includes(kind)&&<><p className="extra-notice">{name(turn)} · Angebot {s.index+1}/{s.deck.length}</p><div className="extra-offer"><Card p={s.deck[s.index]} visibility={config.visibility}/></div><div className="extra-actions">{phase==="steal"?<><b>{online?"Wer zuerst zugreift, bekommt es.":name(view)+" darf zugreifen."}</b><button className="party-primary" disabled={busy||view===s.rejectedBy||s.passes.includes(view)||s.teams[view]?.length>=config.slots} onClick={()=>action({type:"claim"})}>Klauen</button><button disabled={busy||view===s.rejectedBy||s.passes.includes(view)} onClick={()=>action({type:"pass"})}>Passen</button></>:<><button className="party-primary" disabled={busy||!canTurn||s.teams[view]?.length>=config.slots} onClick={()=>action({type:"keep"})}>Behalten</button><button disabled={busy||!canTurn} onClick={()=>action({type:"reject"})}>Ablehnen</button></>}</div>
 {kind==="sabotage"&&canTurn&&phase==="play"&&<details className="party-gen-settings"><summary>Sabotage-Joker</summary><div className="extra-actions"><select aria-label="Joker" value={joker} onChange={e=>setJoker(e.target.value)}>{JOKERS.map(([k,label])=><option key={k} value={k}>{label} ({s.jokers[view][k]}×)</option>)}</select><select aria-label="Zielspieler" value={target===view?"":target} onChange={e=>{setTarget(Number(e.target.value));setTargetIndex(0);}}><option value="" disabled>Ziel wählen</option>{players.map((v,i)=>i!==view&&<option key={i} value={i}>{v}</option>)}</select>{["targetDelete","targetSteal"].includes(joker)&&<select aria-label="Zielkarte" value={targetIndex} onChange={e=>setTargetIndex(Number(e.target.value))}>{(s.teams[target]||[]).map((p,i)=><option key={i} value={i}>{config.visibility==="silhouette"?"Karte "+(i+1):nameOf(p.id)}</option>)}</select>}<button disabled={busy||!s.jokers[view][joker]||target===view||!s.teams[target]?.length||joker.includes("Steal")&&s.teams[view].length>=config.slots||joker==="swap"&&!s.teams[view].length} onClick={()=>action({type:"joker",key:joker,target,index:targetIndex})}>Joker einsetzen</button></div></details>}
 <div className="extra-teams">{s.teams.map((team,i)=><div key={i}><strong>{name(i)}</strong><div className="extra-card-grid">{team.map((p,j)=><Card key={j} p={p} visibility={config.visibility}/>)}</div></div>)}</div></>}
 {kind==="ships"&&view>=0&&<>{requireHandoff?<div className="party-handoff"><h2>Gerät an {name(view)} weitergeben</h2><button onClick={()=>setReady(true)}>Bereit</button></div>:phase==="place"?<><h3>Platziere deine Pokémon · {s.fleets[view].length}/{config.fleetCount}</h3>{s.ready.includes(view)?<p>Warte auf den Gegner …</p>:<><div className="extra-placement">{fleetSizes(config.fleetCount).map((length,i)=><div key={i} className={i===s.fleets[view].length?"active":""}><img src={art(s.ids[view*config.fleetCount+i])} alt=""/><small>{length} Felder {i<s.fleets[view].length?"✓":""}</small></div>)}</div><div className="extra-actions"><button onClick={()=>setVertical(v=>!v)}>{vertical?"Senkrecht":"Waagerecht"} · drehen</button><button disabled={busy} onClick={()=>action({type:"random"})}>Zufällig platzieren</button><button disabled={busy||!s.fleets[view].length} onClick={()=>action({type:"undo"})}>Rückgängig</button></div><Grid s={s} side={view} own placing vertical={vertical} enabled={!busy&&s.fleets[view].length<config.fleetCount} onCell={cell=>{const length=fleetSizes(config.fleetCount)[s.fleets[view].length],cells=cellsFor(cell,length,vertical,config.size);if(!cells.length||cells.some(c=>s.fleets[view].flat().includes(c))){setError("Das Pokémon passt dort nicht hin. Wähle ein freies Feld oder drehe es.");return;}action({type:"place",cell,vertical});}}/><div className="extra-actions"><button className="party-primary" disabled={busy||s.fleets[view].length!==config.fleetCount} onClick={()=>action({type:"ready"})}>Bereit zum Kampf</button></div></>}</>:<div className="extra-fleets"><div><h3>Deine Pokémon</h3><Grid s={s} side={view} own enabled={false}/></div><div><h3>Gegnerisches Feld</h3><Grid s={s} side={1-view} enabled={canTurn&&!busy} onCell={cell=>action({type:"fire",cell})}/></div></div>}</>}
 </>}
 </section></main>;
}
