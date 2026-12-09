import React,{useEffect,useRef,useState} from "react";
import "./draftBotGuide.css";
import {BOT_BEHAVIORS} from "./botEngine";
import {GOAL_BOTS} from "./draftBotPolicies";
import {botLabel,botDescription} from "./draftBotDescriptions";
import {BID_STYLES,bidStyleLabel,bidStyleDescription} from "./draftBidStyles";

const GOALS=[["classic","Klassischer Draft","Freier Teamaufbau"],["bst","Höchste BST","Gesamtwert oder Durchschnitt"],["lowBst","Niedrigste BST","Niedriger Durchschnitt"],["count","Meiste Pokémon","Anzahl maximieren"],["sameType","Meiste Pokémon eines Typs","Gemeinsamen Typ maximieren"],["diverseTypes","Meiste verschiedene Typen","Typenvielfalt maximieren"]];
const groups=[["Zeitpunkt & Reaktion",["blitz","sniper","patient","pingpong","hesitant"]],["Gebotsschritte",["minimal","jump","ceiling","steps","precision"]],["Rivalitäten",["rival","revenge","leader","duel"]],["Allgemeiner Stil",["follower","opener","shadow","rhythm","random","calm"]]];
const tactics=GOALS.map(([id,label,subtitle])=>({id,label,subtitle,entries:(id==="classic"?BOT_BEHAVIORS.filter(v=>v!=="none"&&v!=="zufall"):GOAL_BOTS[id]).map(v=>({id:v,label:botLabel(v),description:botDescription(v)}))}));
const styles=groups.map(([label,ids])=>({id:label,label,entries:ids.map(id=>({id,label:bidStyleLabel(id),description:bidStyleDescription(id)}))}));
export default function DraftBotGuide({buttonStyle,initialGoal="all"}){
 const [open,setOpen]=useState(false),[tab,setTab]=useState("tactics"),[goal,setGoal]=useState(initialGoal),[query,setQuery]=useState("");
 const ref=useRef(null),trigger=useRef(null);
 useEffect(()=>{const d=ref.current;if(open&&!d?.open)d?.showModal();else if(!open&&d?.open)d.close();},[open]);
 const close=()=>{setOpen(false);};
 const q=query.trim().toLocaleLowerCase("de");
 const visible=(tab==="tactics"?tactics.filter(g=>goal==="all"||goal===g.id):styles).map(g=>({...g,entries:g.entries.filter(e=>!q||(e.label+" "+e.description+" "+g.label).toLocaleLowerCase("de").includes(q))})).filter(g=>g.entries.length);
 const total=(tab==="tactics"?tactics:styles).reduce((a,g)=>a+g.entries.length,0);
 return <><button ref={trigger} type="button" className="pnt-bot-guide-trigger" style={buttonStyle} onClick={()=>{setGoal(initialGoal);setQuery("");setTab("tactics");setOpen(true);}}>Bot-Lexikon</button>
 <dialog ref={ref} className="pnt-bot-guide" aria-label="Taktiken und Bietverhalten" onCancel={e=>{e.preventDefault();close();}} onClose={()=>{setOpen(false);trigger.current?.focus();}} onClick={e=>{if(e.target===ref.current)close();}}>
 {open&&<><header className="pnt-bot-guide-header"><div><div className="pnt-bot-guide-kicker">DRAFT & VERSUS · HANDBUCH</div><h2>Taktiken &amp; Bietverhalten</h2><p>Was ein Bot kaufen will und wie er seine Gebote abgibt.</p></div><button type="button" aria-label="Lexikon schließen" onClick={close}>×</button></header>
 <div className="pnt-bot-guide-body">
 <div className="pnt-bot-guide-intro"><div><strong>Taktik</strong><p>Wählt geeignete Pokémon und bestimmt Budget und Preisgrenze. Abhängig vom Spielziel.</p></div><div><strong>Bietverhalten</strong><p>Steuert Reaktionszeit und Gebotsschritte innerhalb der taktischen Preisgrenze. Für alle Ziele.</p></div></div>
 <div className="pnt-bot-guide-tabs" role="group" aria-label="Kategorie"><button type="button" aria-pressed={tab==="tactics"} onClick={()=>setTab("tactics")}>Taktiken · {tactics.reduce((a,g)=>a+g.entries.length,0)}</button><button type="button" aria-pressed={tab==="styles"} onClick={()=>setTab("styles")}>Bietverhalten · {Object.keys(BID_STYLES).length}</button></div>
 <input className="pnt-bot-guide-search" aria-label="Lexikon durchsuchen" placeholder="Name oder Beschreibung suchen …" value={query} onChange={e=>setQuery(e.target.value)}/>
 {tab==="tactics"&&<div className="pnt-bot-guide-filters" role="group" aria-label="Spielziel">{[["all","Alle Ziele"],...GOALS.map(([id,label])=>[id,label])].map(([id,label])=><button type="button" key={id} aria-pressed={goal===id} onClick={()=>setGoal(id)}>{label}</button>)}</div>}
 <p className="pnt-bot-guide-count">{visible.reduce((a,g)=>a+g.entries.length,0)} von {total} Einträgen · Zufall wählt aus dem erlaubten Pool, Keine nutzt die Grundstrategie bzw. normale Gebotsausführung.</p>
 {visible.map(g=><section key={g.id} className="pnt-bot-guide-group"><div className="pnt-bot-guide-group-heading"><h3>{g.label}</h3>{g.subtitle&&<span>{g.subtitle}</span>}</div><div className="pnt-bot-guide-grid">{g.entries.map(e=><article key={e.id}><h4>{e.label}</h4><p>{e.description}</p></article>)}</div></section>)}
 {!visible.length&&<p>Keine passenden Einträge gefunden.</p>}
 <aside className="pnt-bot-guide-note"><strong>Gut zu wissen</strong><p>Pflichtblinds sind unabhängig von der Taktik. Bei verdeckten Auktionen bleibt die Gebotshöhe taktisch bestimmt; Bietverhalten beeinflusst hauptsächlich den Zeitpunkt. Rivalen kennen keine fremden Geheimgebote. Bei BST-Durchschnittszielen dürfen freiwillige Käufe den Durchschnitt nach Erreichen der Mindestanzahl nicht verschlechtern.</p></aside>
 </div><footer><button type="button" onClick={close}>Schließen</button></footer></>}
 </dialog></>;
}
