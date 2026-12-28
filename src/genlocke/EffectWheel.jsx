import React,{useState,useRef} from "react";
import {dexIdFor,availableWheelResults,resolveWheel,killPokemonInSave,wheelCatalogOptions,setWheelEffectDetail,WHEEL_RESULTS} from "./core";
import WheelRewardChoice from "./WheelRewardChoice";
import GenlockePokemonSelect from "./GenlockePokemonSelect";
import GenlockeSection from "./GenlockeSection";
const btn={padding:"12px 20px",borderRadius:9,background:"#294c76",color:"#fff",border:"1px solid #587da8",cursor:"pointer"};
const palette=["#386c9e","#356d66","#77508d","#a16e42","#52699e","#8a5365"];
function Wheel({entries,onWin,disabled=false,sprites=false,edition}){
 const [rotation,setRotation]=useState(0),[busy,setBusy]=useState(false);
 const angle=useRef(0);const total=entries.reduce((s,e)=>s+e.weight,0);
 let start=0;const segments=entries.filter(e=>e.weight>0).map(e=>{const a=start;start+=360*e.weight/total;return {...e,a,b:start};});
 const point=(a,r)=>[200+r*Math.sin(a*Math.PI/180),200-r*Math.cos(a*Math.PI/180)];
 const spin=async()=>{if(busy||!total)return;setBusy(true);let n=Math.random()*total;const selected=segments.find(e=>(n-=e.weight)<0)||segments[segments.length-1];const target=(360-(selected.a+selected.b)/2)%360;const delta=(target-(angle.current%360)+360)%360;angle.current+=1800+delta;setRotation(angle.current);try{await new Promise(r=>setTimeout(r,3900));await onWin(selected);}finally{setBusy(false);}};
 return <div style={{textAlign:"center",margin:"16px auto",width:"min(100%,520px)"}}><svg viewBox="0 0 400 400" style={{width:"100%",display:"block"}}><g style={{transformOrigin:"200px 200px",transform:"rotate("+rotation+"deg)",transition:"transform 3.8s cubic-bezier(.12,.75,.12,1)"}}>{segments.map((e,i)=>{const [x,y]=point(e.a,190),[u,v]=point(e.b,190),[tx,ty]=point((e.a+e.b)/2,126);const id=sprites?dexIdFor(e.label,edition):null;return <g key={e.id}>{e.b-e.a>=359.999?<circle cx="200" cy="200" r="190" fill={palette[i%6]}/>:<path d={"M200 200 L"+x+" "+y+" A190 190 0 "+(e.b-e.a>180?1:0)+" 1 "+u+" "+v+" Z"} fill={palette[i%6]} stroke="#adc4df"/>}<g transform={"translate("+tx+" "+ty+") rotate("+((e.a+e.b)/2)+")"}>{id&&<image href={"https://raw.githubusercontent.com/PokeAPI/sprites/master/sprites/pokemon/"+id+".png"} x="-32" y="-39" width="64" height="64"/>}<text y={id?32:4} textAnchor="middle" fill="white" fontSize={segments.length>12?9:13} fontWeight="bold">{e.label.length>24?e.label.slice(0,22)+"…":e.label}</text></g></g>;})}<circle cx="200" cy="200" r="190" fill="none" stroke="#92b9e8" strokeWidth="7"/></g><path d="M183 0 L217 0 L200 34 Z" fill="#f3ce77"/></svg><button type="button" style={btn} disabled={disabled||busy||!total} onClick={spin}>{busy?"Rad dreht sich …":"Rad drehen"}</button></div>;
}
const randomKinds=["randomAbility","randomMove","randomItem","randomNature","randomIv","ivCurse"];
const ivStats=["KP","Angriff","Verteidigung","Spezial-Angriff","Spezial-Verteidigung","Initiative"];
function RewardDetail({save,record,index,persist,run}){
 const g=save.genlocke,id=record.effects[index],stage=g.stages[g.currentIndex];
 const [abilities,setAbilities]=useState([]),[loading,setLoading]=useState(false),[error,setError]=useState("");
 const finish=value=>run(async()=>{await persist(setWheelEffectDetail(save,record.id,index,value));});
 const load=async()=>{setLoading(true);setError("");try{const dex=dexIdFor(record.pokemon,stage.edition);if(!dex)throw Error("Bitte ein gültiges Pokémon auswählen.");const res=await fetch("https://pokeapi.co/api/v2/pokemon/"+dex);if(!res.ok)throw Error("Fähigkeiten konnten nicht geladen werden.");const data=await res.json();const rows=await Promise.all(data.abilities.map(async a=>{const res=await fetch(a.ability.url);if(!res.ok)throw Error("Fähigkeit konnte nicht geladen werden.");const detail=await res.json();return {id:a.ability.name,label:detail.names.find(n=>n.language.name==="de")?.name||a.ability.name,weight:1};}));const allowed=new Set(wheelCatalogOptions(g,id).map(e=>e[1]));setAbilities(rows.filter(a=>allowed.has(a.label)));if(!rows.some(a=>allowed.has(a.label)))throw Error("Keine passenden Fähigkeiten in den gewählten Generationen.");}catch(e){setError(e.message);}finally{setLoading(false);}};
 if(record.details?.[index])return <strong>{record.details[index]}</strong>;
 if(["shiny","death","nothing"].includes(id))return null;
 if(id==="randomAbility")return <>{!abilities.length&&<button style={btn} disabled={loading} onClick={load}>{loading?"Lädt …":"Fähigkeiten laden"}</button>}{error&&<p role="alert">{error}</p>}{abilities.length>0&&<Wheel entries={abilities} onWin={e=>finish(e.label)}/>}</>;
 if(randomKinds.includes(id)){const entries=["randomIv","ivCurse"].includes(id)?ivStats.map(label=>({id:label,label,weight:1})):wheelCatalogOptions(g,id).map(([id,label])=>({id,label,weight:1}));return <Wheel entries={entries} onWin={e=>finish(e.label+(id==="randomIv"?" = 31 IV":id==="ivCurse"?" = 0 IV":""))}/>;}
 if(id==="iv")return <div style={{display:"flex",gap:8,flexWrap:"wrap"}}>{ivStats.map(s=><button key={s} style={btn} onClick={()=>finish(s+" = 31 IV")}>{s}</button>)}</div>;
 return <WheelRewardChoice genlocke={g} effectId={id} onSave={finish}/>;
}
export default function EffectWheel({save,persist,run}){
 const g=save.genlocke,stage=g.stages[g.currentIndex],players=g.mode==="duo"?2:1;
 const [player,setPlayer]=useState(0),[manual,setManual]=useState(""),[busy,setBusy]=useState(false);
 const starter=stage.starterDraws?.[player]?.chosen;
 const namedStarter=starter&&!["Links","Mitte","Rechts"].includes(starter)?starter:"";
 const history=(g.wheelHistory||[]).filter(r=>r.stageIndex===g.currentIndex&&r.player===player);
 const target=namedStarter||manual||history[history.length-1]?.pokemon||"";
 const current=history.find(r=>r.pokemon===target);
 const entries=availableWheelResults(g);
 const rollEffect=entry=>run(async()=>{setBusy(true);try{const available=entries.filter(e=>e.weight>0);const total=available.reduce((s,e)=>s+e.weight,0);let before=0;for(const e of available){if(e.id===entry.id)break;before+=e.weight;}let first=true;const result=resolveWheel(g,target,player,()=>{if(first){first=false;return (before+entry.weight/2)/total;}return Math.random();},true);let next={...save,genlocke:result.genlocke};if(result.record.effects.includes("death"))next=killPokemonInSave(next,{pokemon:target,player,note:"Belohnungsrad"}).save;await persist(next);}finally{setBusy(false);}});
 return <GenlockeSection id="reward-wheel" title="Belohnungsrad" style={{border:"1px solid #455a7d",borderRadius:14,background:"#14223b"}}>{players>1&&<select disabled={busy} value={player} onChange={e=>{setPlayer(Number(e.target.value));setManual("");}}><option value={0}>Spieler 1</option><option value={1}>Spieler 2</option></select>}
 {!namedStarter&&!current&&<div style={{maxWidth:420,margin:"12px auto"}}><GenlockePokemonSelect edition={stage.edition} value={manual} onChange={setManual} placeholder="Starter auswählen …"/></div>}
 {target&&<p style={{textAlign:"center",fontWeight:850}}>Belohnung für {target}</p>}
 <Wheel key={player+":"+target} entries={entries} disabled={!target||!!current||busy} onWin={rollEffect}/>
 {current&&<div style={{textAlign:"center"}}><h3>Ergebnis: {WHEEL_RESULTS.find(e=>e.id===current.result)?.label||current.result}</h3>{current.effects.map((id,i)=><div key={current.id+":"+i} style={{margin:"12px 0"}}><p>{WHEEL_RESULTS.find(e=>e.id===id)?.label||id}</p><RewardDetail save={save} record={current} index={i} persist={persist} run={run}/></div>)}</div>}
 </GenlockeSection>;
}
