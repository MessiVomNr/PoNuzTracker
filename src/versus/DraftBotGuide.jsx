import React,{useEffect,useRef,useState} from "react";
import {createPortal} from "react-dom";
import "./draftBotGuide.css";
import {BOT_BEHAVIORS} from "./botEngine";
import {GOAL_BOTS} from "./draftBotPolicies";
import {botLabel,botDescription} from "./draftBotDescriptions";
import {BID_AXES,axisLabel,axisDescription} from "./draftBidStyles";

const GOALS=[["classic","Klassischer Draft","Freier Teamaufbau"],["bst","Höchste BST","Gesamtwert oder Durchschnitt"],["lowBst","Niedrigste BST","Niedriger Durchschnitt"],["count","Meiste Pokémon","Anzahl maximieren"],["sameType","Meiste Pokémon eines Typs","Gemeinsamen Typ maximieren"],["diverseTypes","Meiste verschiedene Typen","Typenvielfalt maximieren"]];
const tactics=GOALS.map(([id,label,subtitle])=>({id,label,subtitle,entries:(id==="classic"?BOT_BEHAVIORS.filter(v=>v!=="none"&&v!=="zufall"):GOAL_BOTS[id]).map(v=>({id:v,label:botLabel(v),description:botDescription(v)}))}));
const styles=BID_AXES.map(a=>({id:a.field,label:a.label,entries:Object.keys(a.catalog).map(id=>({id,label:axisLabel(a,id),description:axisDescription(a,id)}))}));
export default function DraftBotGuide({buttonStyle,initialGoal="all",defaultMode="full"}){
 const [mode,setMode]=useState("closed"),[tab,setTab]=useState("tactics"),[goal,setGoal]=useState(initialGoal),[query,setQuery]=useState("");
 const [expanded,setExpanded]=useState({}),[minimized,setMinimized]=useState(false);
 const ref=useRef(null),trigger=useRef(null);
 const close=()=>{setMode("closed");setMinimized(false);};
 function open(next){window.dispatchEvent(new CustomEvent("pnt-guide-open",{detail:trigger.current}));setGoal(initialGoal);setQuery("");setTab("tactics");setExpanded(initialGoal==="all"?{}:{[initialGoal]:true});setMinimized(false);setMode(next);}
 useEffect(()=>{const onOpen=e=>{if(e.detail!==trigger.current)setMode("closed");};const onClose=()=>setMode("closed");window.addEventListener("pnt-guide-open",onOpen);window.addEventListener("pnt-guide-close",onClose);return()=>{window.removeEventListener("pnt-guide-open",onOpen);window.removeEventListener("pnt-guide-close",onClose);};},[]);
 useEffect(()=>{const d=ref.current;if(mode==="full"&&!d?.open)d?.showModal();else if(mode!=="full"&&d?.open)d.close();},[mode]);
 const q=query.trim().toLocaleLowerCase("de");
 const currentGroups=tab==="tactics"?tactics:styles.filter(g=>g.id===tab);
 const visible=(tab==="tactics"?tactics.filter(g=>goal==="all"||goal===g.id):currentGroups).map(g=>({...g,entries:g.entries.filter(e=>!q||(e.label+" "+e.description+" "+g.label).toLocaleLowerCase("de").includes(q))})).filter(g=>g.entries.length);
 const total=currentGroups.reduce((a,g)=>a+g.entries.length,0);
 const isExpanded=g=>!!q||!!expanded[g.id];
 const content=<><header className="pnt-bot-guide-header"><div><div className="pnt-bot-guide-kicker">DRAFT & VERSUS · HANDBUCH</div><h2>Bot-Lexikon</h2>{mode==="full"&&<p>Taktik, Bietzeitpunkt und Gebotsschritte auf einen Blick.</p>}</div><div className="pnt-bot-guide-actions">{mode==="side"&&<button type="button" aria-label={minimized?"Lexikon ausklappen":"Lexikon minimieren"} onClick={()=>setMinimized(v=>!v)}>{minimized?"+":"−"}</button>}<button type="button" onClick={()=>{setMinimized(false);setMode(mode==="side"?"full":"side");}}>{mode==="side"?"Groß":"Seitlich"}</button><button type="button" aria-label="Lexikon schließen" onClick={close}>×</button></div></header>
 {!minimized&&<div className="pnt-bot-guide-body">
 {mode==="full"&&<div className="pnt-bot-guide-intro"><div><strong>Taktik</strong><p>Was kauft der Bot? Interesse, Budget und Preisgrenze.</p></div><div><strong>Bietzeitpunkt</strong><p>Wann reagiert und bietet der Bot?</p></div><div><strong>Gebotsschritte</strong><p>Um wie viel erhöht er innerhalb seiner Preisgrenze?</p></div></div>}
 <div className="pnt-bot-guide-tabs" role="group" aria-label="Kategorie"><button type="button" aria-pressed={tab==="tactics"} onClick={()=>setTab("tactics")}>Taktiken · {tactics.reduce((a,g)=>a+g.entries.length,0)}</button>{styles.map(g=><button type="button" key={g.id} aria-pressed={tab===g.id} onClick={()=>{setTab(g.id);setExpanded(p=>({...p,[g.id]:true}));}}>{g.label} · {g.entries.length}</button>)}</div>
 <input className="pnt-bot-guide-search" aria-label="Lexikon durchsuchen" placeholder="Name oder Beschreibung suchen …" value={query} onChange={e=>setQuery(e.target.value)}/>
 {tab==="tactics"&&<div className="pnt-bot-guide-filters" role="group" aria-label="Spielziel">{[["all","Alle Ziele"],...GOALS.map(([id,label])=>[id,label])].map(([id,label])=><button type="button" key={id} aria-pressed={goal===id} onClick={()=>{setGoal(id);if(id!=="all")setExpanded(p=>({...p,[id]:true}));}}>{label}</button>)}</div>}
 <div className="pnt-bot-guide-tools"><span>{visible.reduce((a,g)=>a+g.entries.length,0)} / {total} Einträge</span><button type="button" onClick={()=>setExpanded(p=>({...p,...Object.fromEntries(visible.map(g=>[g.id,true]))}))}>Alle öffnen</button><button type="button" onClick={()=>{setQuery("");setExpanded({});}}>Alle schließen</button></div>
 {visible.map(g=><section key={g.id} className="pnt-bot-guide-group"><button type="button" className="pnt-guide-group-toggle" aria-expanded={isExpanded(g)} onClick={()=>setExpanded(p=>({...p,[g.id]:!isExpanded(g)}))}><span><strong>{g.label}</strong>{g.subtitle&&<small>{g.subtitle}</small>}</span><span>{g.entries.length} · {isExpanded(g)?"−":"+"}</span></button>{isExpanded(g)&&<div className="pnt-bot-guide-grid">{g.entries.map(e=><article key={e.id}><h4>{e.label}</h4><p>{e.description}</p></article>)}</div>}</section>)}
 {!visible.length&&<p>Keine passenden Einträge gefunden.</p>}
 <details className="pnt-bot-guide-note"><summary>Gut zu wissen</summary><p>Zufall wählt aus dem erlaubten Pool. Keine bzw. Standard nutzt die Grundstrategie. Pflichtblinds sind unabhängig von der Taktik. Bei verdeckten Geboten bleibt die Gebotshöhe taktisch bestimmt. Rivalen kennen keine fremden Geheimgebote. Bei BST-Durchschnittszielen dürfen freiwillige Käufe den Durchschnitt nach Erreichen der Mindestanzahl nicht verschlechtern.</p></details>
 </div>}</>;
 return <><button ref={trigger} type="button" className="pnt-bot-guide-trigger" style={buttonStyle} onClick={()=>mode==="closed"?open(defaultMode):close()}>Bot-Lexikon</button>
 {mode==="full"&&createPortal(<dialog ref={ref} className="pnt-bot-guide" aria-label="Bot-Lexikon" onCancel={e=>{e.preventDefault();close();}} onClick={e=>{e.stopPropagation();if(e.target===ref.current)close();}}>{content}</dialog>,document.body)}
 {mode==="side"&&createPortal(<aside className={"pnt-bot-guide pnt-guide-side"+(minimized?" pnt-guide-minimized":"")} aria-label="Bot-Lexikon Seitenleiste" onClick={e=>e.stopPropagation()}>{content}</aside>,document.body)}
 </>;
}
