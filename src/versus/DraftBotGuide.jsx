import React,{useCallback,useEffect,useRef,useState} from "react";
import {createPortal} from "react-dom";
import "./draftBotGuide.css";
import {BOT_BEHAVIORS} from "./botEngine";
import {GOAL_BOTS} from "./draftBotPolicies";
import {botLabel,botDescription} from "./draftBotDescriptions";
import {BID_AXES,axisLabel,axisDescription} from "./draftBidStyles";

const GOALS=[["classic","Klassischer Draft","Freier Teamaufbau"],["bst","Höchste BST","Gesamtwert oder Durchschnitt"],["lowBst","Niedrigste BST","Niedriger Durchschnitt"],["count","Meiste Pokémon","Anzahl maximieren"],["sameType","Meiste Pokémon eines Typs","Gemeinsamen Typ maximieren"],["diverseTypes","Meiste verschiedene Typen","Typenvielfalt maximieren"]];
const tactics=GOALS.map(([id,label,subtitle])=>({id,label,subtitle,entries:(id==="classic"?BOT_BEHAVIORS.filter(v=>v!=="none"&&v!=="zufall"):GOAL_BOTS[id]).map(v=>({id:v,label:botLabel(v),description:botDescription(v)}))}));
const styles=BID_AXES.map(a=>({id:a.field,label:a.label,entries:Object.keys(a.catalog).map(id=>({id,label:axisLabel(a,id),description:axisDescription(a,id)}))}));
const TAB_INFO={tactics:"Welche Pokémon der Bot kaufen möchte und was er dafür ausgibt.",bidTiming:"Wann der Bot reagiert und seine Gebote abgibt.",bidIncrement:"Um wie viel der Bot erhöht, ohne seine Preisgrenze zu überschreiten."};

export default function DraftBotGuide({buttonStyle,initialGoal="all",defaultMode="full",shortcutOnly=false}){
 const [mode,setMode]=useState("closed"),[tab,setTab]=useState("tactics"),[query,setQuery]=useState("");
 const [expanded,setExpanded]=useState({}),[minimized,setMinimized]=useState(false);
 const ref=useRef(null),trigger=useRef(null),instance=useRef({}),previousFocus=useRef(null);
 const close=useCallback(()=>{setMode("closed");setMinimized(false);},[]);
 const open=useCallback((next)=>{
  previousFocus.current=document.activeElement;
  window.dispatchEvent(new CustomEvent("pnt-guide-open",{detail:instance.current}));
  setTab("tactics");setQuery("");setExpanded(initialGoal==="all"?{}:{[initialGoal]:true});setMinimized(false);setMode(next);
 },[initialGoal]);
 useEffect(()=>{
  const onOpen=e=>{if(e.detail!==instance.current)close();};
  const onClose=()=>close();
  const onToggle=()=>open(defaultMode);
  window.addEventListener("pnt-guide-open",onOpen);
  window.addEventListener("pnt-guide-close",onClose);
  if(shortcutOnly)window.addEventListener("pnt-guide-toggle",onToggle);
  return()=>{window.removeEventListener("pnt-guide-open",onOpen);window.removeEventListener("pnt-guide-close",onClose);window.removeEventListener("pnt-guide-toggle",onToggle);};
 },[close,open,defaultMode,shortcutOnly]);
 useEffect(()=>{
  if(mode==="full"&&!ref.current?.open)ref.current?.showModal();
  if(mode==="closed"&&previousFocus.current){
   if(document.activeElement===document.body&&previousFocus.current.isConnected)previousFocus.current.focus({preventScroll:true});
   previousFocus.current=null;
  }
 },[mode]);
 const q=query.trim().toLocaleLowerCase("de");
 const currentGroups=tab==="tactics"?tactics:styles.filter(g=>g.id===tab);
 const visible=currentGroups.map(g=>({...g,entries:g.entries.filter(e=>!q||(e.label+" "+e.description+" "+g.label).toLocaleLowerCase("de").includes(q))})).filter(g=>g.entries.length);
 const total=currentGroups.reduce((a,g)=>a+g.entries.length,0);
 const isExpanded=g=>!!q||!!expanded[g.id];
 function selectTab(id){setTab(id);if(id!=="tactics")setExpanded(p=>({...p,[id]:true}));}
 const content=<>
  <header className="pnt-bot-guide-header">
   <div><h2>Bot-Lexikon</h2>{!minimized&&<p>Handbuch für den Draft</p>}</div>
   <div className="pnt-bot-guide-actions">
    {mode==="side"&&<button type="button" aria-label={minimized?"Lexikon ausklappen":"Lexikon minimieren"} title={minimized?"Ausklappen":"Minimieren"} onClick={()=>setMinimized(v=>!v)}>{minimized?"+":"−"}</button>}
    <button type="button" onClick={()=>{setMinimized(false);setMode(mode==="side"?"full":"side");}}>{mode==="side"?"Vergrößern":"Seitenleiste"}</button>
    <button type="button" aria-label="Lexikon schließen" title="Schließen" onClick={close}>×</button>
   </div>
  </header>
  {!minimized&&<>
   <div className="pnt-guide-toolbar">
    <div className="pnt-bot-guide-tabs" role="group" aria-label="Kategorie">
     <button type="button" aria-pressed={tab==="tactics"} onClick={()=>selectTab("tactics")}>Taktiken</button>
     {styles.map(g=><button type="button" key={g.id} aria-pressed={tab===g.id} onClick={()=>selectTab(g.id)}>{g.label}</button>)}
    </div>
    <p className="pnt-guide-explainer">{TAB_INFO[tab]}</p>
    <input className="pnt-bot-guide-search" aria-label="Lexikon durchsuchen" placeholder="Suchen …" value={query} onChange={e=>setQuery(e.target.value)}/>
    <div className="pnt-bot-guide-tools"><span>{visible.reduce((a,g)=>a+g.entries.length,0)}{q?" / "+total:""} Einträge</span>
     {tab==="tactics"&&<><button type="button" onClick={()=>setExpanded(p=>({...p,...Object.fromEntries(visible.map(g=>[g.id,true]))}))}>Alle öffnen</button><button type="button" onClick={()=>{setQuery("");setExpanded({});}}>Alle schließen</button></>}
    </div>
   </div>
   <div className="pnt-bot-guide-body">
    {visible.map(g=><section key={g.id} className="pnt-bot-guide-group">
     {tab==="tactics"&&<button type="button" className="pnt-guide-group-toggle" aria-expanded={isExpanded(g)} onClick={()=>{if(q)return;setExpanded(p=>({...p,[g.id]:!isExpanded(g)}));}}><span><strong>{g.label}</strong><small>{g.subtitle}</small></span><span className="pnt-guide-group-meta"><span>{g.entries.length}</span><span aria-hidden="true">{isExpanded(g)?"−":"+"}</span></span></button>}
     {(tab!=="tactics"||isExpanded(g))&&<dl className="pnt-guide-entry-list">{g.entries.map(e=><div key={e.id} className="pnt-guide-entry"><dt>{e.label}</dt><dd>{e.description}</dd></div>)}</dl>}
    </section>)}
    {!visible.length&&<p className="pnt-guide-empty">Keine passenden Einträge gefunden.</p>}
    <details className="pnt-bot-guide-note"><summary>Hinweise zu den Regeln</summary><p>Zufall wählt aus dem erlaubten Pool. Keine bzw. Standard nutzt die Grundstrategie. Pflichtblinds sind unabhängig von der Taktik. Bei verdeckten Geboten bleibt die Gebotshöhe taktisch bestimmt. Rivalen kennen keine fremden Geheimgebote. Bei BST-Durchschnittszielen dürfen freiwillige Käufe den Durchschnitt nach Erreichen der Mindestanzahl nicht verschlechtern.</p></details>
   </div>
  </>}
 </>;
 return <>{!shortcutOnly&&<button ref={trigger} type="button" className="pnt-bot-guide-trigger" style={buttonStyle} onClick={()=>mode==="closed"?open(defaultMode):close()}>Bot-Lexikon</button>}
  {mode==="full"&&createPortal(<dialog ref={ref} className="pnt-bot-guide" aria-label="Bot-Lexikon" onCancel={e=>{e.preventDefault();close();}} onClick={e=>{e.stopPropagation();if(e.target===ref.current)close();}}>{content}</dialog>,document.body)}
  {mode==="side"&&createPortal(<aside className={"pnt-bot-guide pnt-guide-side"+(minimized?" pnt-guide-minimized":"")} aria-label="Bot-Lexikon Seitenleiste" onClick={e=>e.stopPropagation()}>{content}</aside>,document.body)}
 </>;
}
