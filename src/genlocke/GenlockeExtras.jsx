import React, {useState} from "react";
import {versionToPokedex} from "../data/versionToPokedex";
import {championRoster, drawChampionLottery, drawStarterLottery, recordArenaChoice,
  setWheelEffectDetail, WHEEL_RESULTS, WHEEL_REWARD_KINDS} from "./core";
import WheelRewardChoice from "./WheelRewardChoice";
import GenlockePokemonSelect from "./GenlockePokemonSelect";

const POSITIONS=["Links","Mitte","Rechts"];
const spriteFor=(name,edition)=>{const entry=Object.entries(versionToPokedex[edition]||{}).find(([,v])=>v===name);return entry?"https://raw.githubusercontent.com/PokeAPI/sprites/master/sprites/pokemon/"+entry[0].replace("pokedex","")+".png":null;};
function StarterWheel({options,edition,rotation,animate}){
 const colors=["#386c9e","#356d66","#77508d"];
 return <div style={{position:"relative",width:"min(100%,520px)",aspectRatio:"1",margin:"24px auto"}}>
 <svg viewBox="0 0 400 400" style={{width:"100%",height:"100%",overflow:"visible"}}>
 <g style={{transformOrigin:"200px 200px",transform:`rotate(${rotation}deg)`,transition:animate?"transform 4.5s cubic-bezier(.12,.75,.12,1)":"none"}}>
 {options.map((name,i)=>{const point=a=>[200+190*Math.sin(a*Math.PI/180),200-190*Math.cos(a*Math.PI/180)];const [x1,y1]=point(i*120-60),[x2,y2]=point(i*120+60);const a=i*120*Math.PI/180,x=200+112*Math.sin(a),y=200-112*Math.cos(a);const src=spriteFor(name,edition);return <g key={i}><path d={`M200 200 L${x1} ${y1} A190 190 0 0 1 ${x2} ${y2} Z`} fill={colors[i]} stroke="#d3e2f5" strokeWidth="2"/><g transform={`translate(${x} ${y}) rotate(${i*120})`}>{src&&<image href={src} x="-48" y="-62" width="96" height="96"/>}<text x="0" y={src?40:5} textAnchor="middle" fill="white" fontSize="16" fontWeight="bold">{name}</text></g></g>;})}
 <circle cx="200" cy="200" r="190" fill="none" stroke="#92b9e8" strokeWidth="8"/><circle cx="200" cy="200" r="20" fill="#162844" stroke="#d3e2f5" strokeWidth="3"/>
 </g><path d="M183 0 L217 0 L200 34 Z" fill="#f3ce77" stroke="#473915" strokeWidth="2"/>
 </svg></div>;
}
const panel={background:"#14223b",border:"1px solid #3c5070",borderRadius:12,padding:14};
const field={background:"#182a46",color:"#edf4ff",border:"1px solid #7188ab",padding:"8px 10px",borderRadius:8,maxWidth:"100%"};
const action={...field,background:"#2d496a",cursor:"pointer"};
export default function GenlockeExtras({save,persist,run}){
  const g=save.genlocke,stage=g.stages[g.currentIndex],rules=g.rules;
  const players=g.mode==="duo"?2:1;
  const [lotteryPlayer,setLotteryPlayer]=useState(0);
  const [starters,setStarters]=useState(["","",""]);
  const [spin,setSpin]=useState(null);
  const [spinning,setSpinning]=useState(false);
  const savedDraw=stage.starterDraws?.[lotteryPlayer];
  const visibleSpin=spin?.stageId===stage.id&&spin?.player===lotteryPlayer?spin:null;
  const wheelOptions=visibleSpin?.options||savedDraw?.options||starters.map((name,i)=>name||POSITIONS[i]);
  const wheelRotation=visibleSpin?.rotation??(savedDraw?360-120*savedDraw.options.indexOf(savedDraw.chosen):0);
  const [arena,setArena]=useState("");
  const [aceSlot,setAceSlot]=useState("");
  const [participants,setParticipants]=useState([]);
  const [editBonuses,setEditBonuses]=useState({});
  const roster=championRoster(save,players);
  const heirs=(stage.heirs||[]).filter(h=>!h.dead);
  const doHeirLottery=()=>run(async()=>{
    if(!window.confirm("Erben zufällig auslosen? Diese Auswahl ist danach endgültig."))return;
    await persist(drawChampionLottery(save,players));
  });
  const resetStarterWheel=()=>run(async()=>{
    if(spinning)return;
    if(savedDraw){const next=JSON.parse(JSON.stringify(save));delete next.genlocke.stages[g.currentIndex].starterDraws[lotteryPlayer];await persist(next);}
    setStarters(["","",""]);setSpin(null);
  });
  const doStarter=()=>run(async()=>{
    if(spinning||savedDraw)return;
    const options=starters.map((name,i)=>name.trim()||POSITIONS[i]);
    const next=drawStarterLottery(save,lotteryPlayer,options);
    const winner=options.indexOf(next.chosen);
    setSpinning(true);
    try{
      setSpin({stageId:stage.id,player:lotteryPlayer,options,rotation:0,chosen:next.chosen});
      await persist(next.save);
      await new Promise(resolve=>requestAnimationFrame(()=>requestAnimationFrame(resolve)));
      setSpin({stageId:stage.id,player:lotteryPlayer,options,rotation:2160+360-winner*120,chosen:next.chosen});
      await new Promise(resolve=>setTimeout(resolve,4600));
    }finally{setSpinning(false);}
  });
  const doArena=()=>run(async()=>{
    const updated=recordArenaChoice(save,{
      name:arena,aceSlot:aceSlot===""?null:Number(aceSlot),participatingSlots:participants
    });
    await persist(updated);
    setArena("");setAceSlot("");setParticipants([]);
  });
  const setDetail=(recordId,number,value)=>run(async()=>{
    await persist(setWheelEffectDetail(save,recordId,number,value));
  });
  return <div style={{display:"grid",gap:12}}>
    {rules.heirLottery&&g.currentIndex<g.editions.length-1&&
      <section style={panel}>
        <h3>Champion-Erben-Lotterie</h3>
        <p>Aus {roster.length} verfügbaren Champion-Slots werden {Math.min(roster.length,rules.heirs)} ohne Zurücklegen gezogen. Die Ziehung lässt sich nicht wiederholen.</p>
        {stage.lotterySlots
          ?<p style={{color:"#ffdc8c"}}>Fest ausgelost: Champion-Slot {stage.lotterySlots.map(s=>s+1).join(", ")||"keiner"}. Wähle jetzt gegebenenfalls die Teamlocks.</p>
          :<button style={action} onClick={doHeirLottery}>Erben jetzt auslosen</button>}
      </section>}
    {rules.starterLottery&&
      <section style={panel}>
        <h3>Starter-Glücksrad</h3>
        <p>Trage optional die drei Starter ein oder lose direkt Links, Mitte und Rechts aus. Jede Position hat dieselbe Chance. Das Ergebnis kann über Rad resetten erneut ausgelost werden.</p>
        {players>1&&<label>Spieler <select style={field} disabled={spinning} value={lotteryPlayer} onChange={e=>{setLotteryPlayer(Number(e.target.value));setStarters(["","",""]);setSpin(null);}}><option value={0}>Spieler 1</option><option value={1}>Spieler 2</option></select></label>}
        <StarterWheel options={wheelOptions} edition={stage.edition} rotation={wheelRotation} animate={!!visibleSpin&&visibleSpin.rotation>0}/>
        {!savedDraw&&!spinning&&<div style={{display:"grid",gridTemplateColumns:"repeat(auto-fit,minmax(min(170px,100%),1fr))",gap:14,marginBottom:24}}>
          {starters.map((mon,i)=><div key={i}><strong>{POSITIONS[i]}</strong><GenlockePokemonSelect edition={stage.edition} value={mon} onChange={value=>setStarters(arr=>arr.map((v,j)=>j===i?value:v))} placeholder="Pokémon suchen …" ariaLabel={POSITIONS[i]}/></div>)}
        </div>}
        <div style={{display:"flex",justifyContent:"center",alignItems:"center",flexWrap:"wrap",gap:12,paddingTop:16,marginTop:8,clear:"both"}}>
          {!savedDraw&&<button type="button" disabled={spinning} style={{...action,margin:0,padding:"12px 30px"}} onClick={doStarter}>Starterrad drehen</button>}
          {<button type="button" disabled={spinning} style={{...action,margin:0,padding:"12px 24px"}} onClick={resetStarterWheel}>Rad resetten</button>}
        </div>
        {players>1&&<p style={{textAlign:"center",fontSize:13,color:"#b4c6e5"}}>{Array.from({length:players},(_,i)=>"Spieler "+(i+1)+": "+(stage.starterDraws?.[i]?.chosen||"noch offen")).join(" · ")}</p>}
        {spinning?<p role="status" style={{textAlign:"center"}}>Das Rad dreht sich …</p>:savedDraw&&<p role="status" style={{textAlign:"center",fontSize:24,color:"#ffdc8c"}}>Ausgelost: <strong>{savedDraw.chosen}</strong></p>}
      </section>}
    {(rules.heirGym||rules.sameAce)&&<section style={panel}>
      <h3>Arena-Protokoll {rules.sameAce&&"(Same Ace)"}</h3>
      <p>Für jede Arena darfst du ein neues Ace-Paar auswählen. Die Teilnahme der Erben wird pro Arena festgehalten.</p>
      {(stage.arenas||[]).map((a,i)=><p key={i} style={{borderBottom:"1px solid #394b65",paddingBottom:8}}>{a.name} {a.aceSlot!==null&&a.aceSlot!==undefined?"· Ace-Paar "+(a.aceSlot+1):""}</p>)}
      <div style={{display:"flex",gap:9,flexWrap:"wrap",alignItems:"center"}}>
        <input style={field} value={arena} onChange={e=>setArena(e.target.value)} placeholder="Arena / Arenaleiter"/>
        {rules.sameAce&&players>1&&<label>Ace-Paar <select style={field} value={aceSlot} onChange={e=>setAceSlot(e.target.value)}><option value="">Wählen</option>{[0,1,2,3,4,5].map(i=><option key={i} value={i}>Team-Slot {i+1}</option>)}</select></label>}
      </div>
      {rules.heirGym&&heirs.length>0&&<div style={{display:"flex",gap:12,flexWrap:"wrap",margin:"10px 0"}}>
        {[...new Set(heirs.map(h=>h.sourceSlot))].map(slot=><label key={slot}>
          <input type="checkbox" checked={participants.includes(slot)}
            onChange={e=>setParticipants(a=>e.target.checked?[...a,slot]:a.filter(v=>v!==slot))}/>
          {" Erbe "+heirs.filter(h=>h.sourceSlot===slot).map(h=>h.pokemon).join(" / ")}
        </label>)}
      </div>}
      <button style={action} onClick={doArena}>Arena dokumentieren</button>
    </section>}
    {(g.wheelHistory||[]).some(rec=>rec.stageIndex===g.currentIndex)&&
      <section style={panel}>
        <h3>Glücksrad-Ergebnisse</h3>
        <p>Bei Zufallsergebnissen wird der Name direkt gezogen. Bei „Wählen“ suchst du ihn in der vollständigen Liste. Anschließend setzt du den Bonus selbst im ROM-Spielstand um.</p>
        {(g.wheelHistory||[]).filter(rec=>rec.stageIndex===g.currentIndex).map(rec=><div key={rec.id} style={{borderTop:"1px solid #425371",padding:"10px 0"}}>
          <b>Spieler {rec.player+1} · {rec.pokemon}</b>
          {rec.effects.map((id,i)=>{
            const kind=WHEEL_RESULTS.find(x=>x.id===id);
            const fixed=rec.details?.[i];
            if(id==="death"||id==="nothing"||id==="risk"||id==="jackpot"||id==="shiny")
              return <p key={i}>{kind?.label||id}</p>;
            return <div key={i} style={{marginTop:10}}>
              <div style={{color:"#d7e6ff",fontWeight:850}}>{kind?.label||id}</div>
              {fixed
                ?<div style={{color:"#b8eecc",fontWeight:950,fontSize:17,marginTop:5}}>{fixed}</div>
                :id==="randomAbility"?<p>Bitte oben das Fähigkeitsrad drehen.</p>:WHEEL_REWARD_KINDS[id]
                  ?<WheelRewardChoice genlocke={g} effectId={id}
                      onSave={value=>setDetail(rec.id,i,value)}/>
                  :<div style={{display:"flex",gap:8,flexWrap:"wrap",marginTop:6}}>
                    <input style={field} aria-label={"Bonus "+id}
                      value={editBonuses[rec.id+":"+i]||""}
                      onChange={e=>setEditBonuses(d=>({...d,[rec.id+":"+i]:e.target.value}))}
                      placeholder="IV / gewünschter Wert"/>
                    <button style={action}
                      onClick={()=>setDetail(rec.id,i,editBonuses[rec.id+":"+i])}>Speichern</button>
                  </div>}
            </div>;
          })}
        </div>)}
      </section>}
  </div>;
}
