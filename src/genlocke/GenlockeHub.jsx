import React, { useState, useEffect } from "react";
import { useNavigate } from "react-router-dom";
import { WHEEL_RESULTS, getCurrentStage, stageSnapshot, adjustHistoricalStage, finishStage, drawWheelTarget, resolveWheel, archiveWipe, clearCurrentList, clearAllLists, restartGenlocke, isGloballyBanned, registerDeath, killPokemonInSave, syncCurrentTeamWithDeaths, getTeams, cleanRules, copy } from "./core";
import { versionToPokedex } from "../data/versionToPokedex";
import { useDuoSave } from "../duo/useDuoSave";
import { deleteGenlockeRoom } from "../duo/duoService";
import HistoricalEditor from "./HistoricalEditor";
import FullWipeModal from "../components/FullWipeModal";
import { RULE_OPTIONS, RULE_GROUPS, CATEGORY_LIMITS, CategoryLimitControl } from "./GenlockeSetup";
import GenlockeExtras from "./GenlockeExtras";
import WheelGenerationSettings from "./WheelGenerationSettings";
import WheelRewardReveal from "./WheelRewardReveal";
import { validateTeamRules } from "./ruleValidation";
import GenlockePokemonSelect from "./GenlockePokemonSelect";

const frame={background:"#121e32",border:"1px solid #354460",borderRadius:16,padding:16};
const btn={border:"1px solid #5b7298",borderRadius:8,background:"#253b60",color:"#fff",padding:"9px 12px",cursor:"pointer"};
function sprite(pokemon, edition) {
  const dex=versionToPokedex[edition]||{};
  const id=Object.keys(dex).find(k=>dex[k]===pokemon);
  const n=Number((id||"").replace("pokedex",""));
  return n? "https://raw.githubusercontent.com/PokeAPI/sprites/master/sprites/pokemon/"+n+".png":null;
}
function dexId(pokemon, edition) {
  const dex=versionToPokedex[edition]||{};
  return Number((Object.keys(dex).find(k=>dex[k]===pokemon)||"").replace("pokedex",""))||null;
}
const quotes=["Nicht mal Karpador hätte das so gemacht.","Ein weiterer Run für die Geschichtsbücher. Leider das Kapitel mit den Fehlern.","Der nächste Versuch wird bestimmt besser. Vielleicht.","Game Over. Deine Pokémon verlangen eine Gewerkschaft.","Der Champ wartet noch. Sehr geduldig.","Das war kein Wipe. Das war ein strategischer Rückzug zu Gen 1."];
export default function GenlockeHub({ embedded = false, onClose, onSave }) {
  const nav=useNavigate();
  const roomId=localStorage.getItem("activeDuoRoomId")||"";
  const {save:remoteSave,patchSave, error:remoteError}=useDuoSave(roomId);
  const name=localStorage.getItem("activeSave");
  const read=()=>{const saves=JSON.parse(localStorage.getItem("savegames")||"{}");return saves[name]||null;};
  const [localSave,setLocalSave]=useState(read);
  const save=roomId?remoteSave:localSave;
  const [tab,setTab]=useState("overview");
  const [stageEdit,setStageEdit]=useState(0);
  const [selected,setSelected]=useState([]);
  const [locked,setLocked]=useState([]);
  const [mvp,setMvp]=useState(["",""]);
  const [hater,setHater]=useState(["",""]);
  const [target,setTarget]=useState("");
  const [wheelPlayer,setWheelPlayer]=useState(0);
  const [wheelResult,setWheelResult]=useState(null);
  const [wheelSpun,setWheelSpun]=useState(false);
  const [deathName,setDeathName]=useState("");
  const [deathPlayer,setDeathPlayer]=useState(0);
  const [notice,setNotice]=useState("");
  const [quote,setQuote]=useState(quotes[0]);
  const [wipeModal,setWipeModal]=useState(false);
  const [rulesOpen,setRulesOpen]=useState(false);
  const [rules,setRules]=useState(cleanRules(save?.genlocke?.rules));
  const g=save?.genlocke, stage=getCurrentStage(g);
  useEffect(()=>{if(g?.rules)setRules(cleanRules(g.rules));},[g?.rules]);
  const persist=async(next)=>{
    if (roomId) {
      const patch = Object.fromEntries(Object.keys(next).filter(key =>
        JSON.stringify(next[key]) !== JSON.stringify(save?.[key])
      ).map(key => [key, next[key]]));
      if (Object.keys(patch).length) {
        await patchSave(patch);
        onSave?.(next);
      }
      return;
    }
    const saves=JSON.parse(localStorage.getItem("savegames")||"{}");
    if(!saves[name])throw new Error("Spielstand fehlt");
    saves[name]=next;localStorage.setItem("savegames",JSON.stringify(saves));setLocalSave(next);onSave?.(next);
  };
  const run=async(fn)=>{try{setNotice("");await fn();}catch(e){setNotice(e.message||String(e));}};
  if(!g)return <div style={{padding:40}}><h2>{remoteError||"Genlocke wird geladen ..."}</h2><button onClick={()=>nav("/solo")}>Spielstände</button></div>;
  const completed=g.stages.filter(s=>s.completedAt).length;
  const playerCount=g.mode==="duo"?2:1;
  const teams=getTeams(save,playerCount);
  const activeHeirs=(stage?.heirs||[]).filter(h=>!h.dead);
  const finish=()=>run(async()=>{
    if(!window.confirm("Generation abschließen? Die Erbenauswahl kann danach nicht mehr geändert werden."))return;
    const picks=g.rules.heirLottery ? (stage.lotterySlots||[]) : selected;
    const next=finishStage(save,picks,locked,mvp.slice(0,playerCount),hater.slice(0,playerCount),playerCount);
    if (!next.genlocke.finishedAt) {
      const errors=await validateTeamRules(getTeams(next,playerCount),next.edition,g.rules);
      if(errors.length) throw new Error("Übernommene Erben verletzen Teamregeln: "+errors.join(" | "));
    }
    await persist(next);setSelected([]);setLocked([]);setWheelResult(null);setWheelSpun(false);setTab("overview");
  });
  const wipe=()=>setWipeModal(true);
  const finalizeWipe=async(summary)=>{
    await persist(archiveWipe(save,summary.reason||"FULLWIPE",summary));
    setQuote(quotes[Math.floor(Math.random()*quotes.length)]);
    setTab("wipe");
    setSelected([]);
    setLocked([]);
    setWheelSpun(false);
  };
  const recordDeath=()=>run(async()=>{
    if(!deathName.trim())return;
    const result=killPokemonInSave(save,{pokemon:deathName.trim(),player:deathPlayer});
    await persist(result.save);
    setDeathName("");
    if(result.wipe) setWipeModal(true);
  });
  const doWheelTarget=()=>run(async()=>{
    const result=drawWheelTarget(g,wheelPlayer);
    await persist({...save,genlocke:result.genlocke});
    setTarget(result.pokemon);
    setWheelResult(null);
    setWheelSpun(false);
  });
  const doWheel=()=>run(async()=>{
    if(!g.rules.wheel) return;
    const previous=(g.wheelHistory||[]).filter(x=>x.stageIndex===g.currentIndex&&x.player===wheelPlayer);
    const heirs=activeHeirs.filter(h=>h.player===wheelPlayer);
    let selectedMon=target;
    if(heirs.length) {
      if(g.rules.wheelMode==="oneRandom") {
        if(previous.length) throw new Error("Für diesen Spieler wurde bereits ein Erbe ausgelost.");
        selectedMon=heirs.length===1 ? heirs[0].pokemon : stage.wheelTargetDraws?.[wheelPlayer]?.pokemon;
        if(!selectedMon) throw new Error("Bitte zunächst das Erbenrad drehen.");
        if(!heirs.some(h=>h.pokemon===selectedMon)) throw new Error("Der ausgeloste Erbe ist nicht mehr verfügbar.");
      } else if(g.rules.wheelMode==="oneChoose") {
        if(previous.length) throw new Error("Die einmalige Drehung wurde bereits verwendet.");
        if(!heirs.some(h=>h.pokemon===selectedMon)) throw new Error("Bitte einen gültigen Erben wählen.");
      } else {
        if(!heirs.some(h=>h.pokemon===selectedMon)) throw new Error("Bitte einen gültigen Erben wählen.");
      }
    } else {
      if(!g.rules.wheelWithoutHeir) throw new Error("Keine Erben zum Drehen vorhanden.");
      if(previous.length) throw new Error("Der Starter hat bereits einen Glücksrad-Effekt erhalten.");
      if(!selectedMon) throw new Error("Bitte den neuen Starter eintragen.");
    }
    if(previous.some(x=>x.pokemon===selectedMon)) throw new Error("Dieses Pokémon wurde bereits gedreht.");
    if(!heirs.length && !getTeams(save,playerCount)[wheelPlayer].includes(selectedMon))
      throw new Error("Den Starter bitte zuerst in Encounter-Tabelle und aktivem Team eintragen.");
    const {genlocke,record}=resolveWheel(g,selectedMon,wheelPlayer);
    let next={...save,genlocke};
    let autoWipe=false;
    if(record.effects.includes("death")) {
      const result=killPokemonInSave(next,{pokemon:selectedMon,player:wheelPlayer,note:"Glücksrad"});
      next=result.save;
      autoWipe=result.wipe;
    }
    await persist(next);
    if(autoWipe) setWipeModal(true);
    setWheelResult(record);
    setWheelSpun(true);
  });
  return <div role={embedded ? "dialog" : undefined} aria-modal={embedded ? "true" : undefined}
    aria-label={embedded ? "Genlocke Einstellungen" : undefined}
    onClick={embedded ? (event) => { if (event.target === event.currentTarget) onClose?.(); } : undefined}
    style={embedded ? {
      position:"fixed",inset:0,zIndex:1000050,overflowY:"auto",
      background:"rgba(3,8,20,.87)",backdropFilter:"blur(9px)",
      color:"#edf2ff",padding:"22px 14px"
    } : {minHeight:"100vh",background:"#091225",color:"#edf2ff",padding:"24px 14px"}}>
    <FullWipeModal open={wipeModal} title="Genlocke-Versuch beenden" save={save} playerCount={playerCount} onCancel={()=>setWipeModal(false)} onConfirm={finalizeWipe} />
    <div style={{
      maxWidth:1050,margin:"auto",display:"grid",gap:15,
      ...(embedded ? {border:"1px solid #455a7d",borderRadius:20,
        background:"linear-gradient(140deg,#172840,#0c172b)",padding:20,
        boxShadow:"0 25px 100px #0009"} : {})
    }}>
      <div style={{display:"flex",justifyContent:"space-between",alignItems:"center",gap:12,flexWrap:"wrap"}}>
        <div><small>GENLOCKE · VERSUCH {g.attempt}</small><h2 style={{margin:"4px 0",fontSize:26}}>{embedded ? "Genlocke Einstellungen" : g.name}</h2><div>{g.name} · {stage?.edition} · Etappe {g.currentIndex+1}/{g.editions.length}</div></div>
        <div style={{display:"flex",gap:8,flexWrap:"wrap",alignItems:"center"}}>{roomId&&<button style={btn} onClick={()=>navigator.clipboard.writeText(roomId)} title="Zum Einladen Roomcode kopieren">Room: {roomId} · Kopieren</button>}{embedded ? <button type="button" style={btn} onClick={onClose}>✕ Schließen</button> : <button style={btn} onClick={()=>nav("/table")}>Zur Encounter-Tabelle</button>}</div>
      </div>
      <nav style={{display:"flex",gap:8,flexWrap:"wrap"}}>{[["overview","Übersicht"],["hall","Ruhmeshalle"],["grave","Friedhof"],["history","Chronik"],["historical","Alte Generationen"],["rules","Regeln"]].map(([id,text])=><button key={id} style={{...btn,background:tab===id?"#386a99":"#253b60"}} onClick={()=>setTab(id)}>{text}</button>)}</nav>
      {notice&&<div style={{...frame,borderColor:"#e88181"}}>{notice}</div>}
      {tab==="overview"&&<>
        <section style={{...frame,display:"grid",gridTemplateColumns:"repeat(auto-fit,minmax(140px,1fr))",gap:10}}>
          <div>Championsiege<h2>{completed}</h2></div><div>Tote<h2>{g.deaths.length}</h2></div><div>Erlöst<h2>{g.released.length}</h2></div>
          <div>Aktive Erben<div style={{display:"flex",gap:8,marginTop:8}}>{activeHeirs.length?activeHeirs.map((h,i)=><div key={i} title={h.pokemon}>{sprite(h.pokemon,stage.edition)?<img alt={h.pokemon} src={sprite(h.pokemon,stage.edition)} width="64" style={{filter:"drop-shadow(0 0 9px #ffd76c)"}}/>:h.pokemon}{h.locked?"🔒":""}</div>):"—"}</div></div>
        </section>
        <section style={frame}><h2>Deine Etappen</h2>{g.editions.map((edition,i)=><div key={i} style={{padding:"9px 0",borderBottom:"1px solid #354460",color:i===g.currentIndex?"#a8d6ff":undefined}}>{i+1}. {edition} {i<g.currentIndex?"✓ Abgeschlossen":i===g.currentIndex?"● Aktuell":"🔒"}{g.stages[i]?.issues?.length>0&&<span style={{color:"#ffab69",marginLeft:10}}>⚠ Nach Korrektur prüfen</span>}</div>)}</section>
        {!g.finishedAt&&<>
          <GenlockeExtras save={save} persist={persist} run={run}/>
          <section style={frame}>
            <h2>Generation abschließen</h2>
            <p>Die Ruhmeshalle wird aus dem aktuellen Team übernommen. Falls Erben aktiviert sind, wähle sie vor dem Abschluss.</p>
            <div style={{display:"flex",gap:10,flexWrap:"wrap"}}>
              {Array.from({length:6},(_,slot)=>({slot,pokemon:teams.map(t=>t[slot]||"")})).map(({slot,pokemon})=>pokemon.some(Boolean)&&<div key={slot} style={{...frame,minWidth:145,textAlign:"center"}}>
                {pokemon.map((name,i)=>name&&<div key={i}>{sprite(name,stage.edition)&&<img src={sprite(name,stage.edition)} alt={name} width="60"/>}<div>{playerCount>1?"P"+(i+1)+": ":""}{name}</div></div>)}
                <label><input type="checkbox" checked={(g.rules.heirLottery?stage.lotterySlots||[]:selected).includes(slot)}
                  disabled={g.rules.heirLottery||(!selected.includes(slot)&&selected.length>=g.rules.heirs)}
                  onChange={e=>{setSelected(p=>e.target.checked?[...p,slot]:p.filter(x=>x!==slot));setLocked(p=>p.filter(x=>x!==slot));}}/> Erbe</label>
                {(g.rules.heirLottery?stage.lotterySlots||[]:selected).includes(slot)&&<label style={{display:"block"}}><input type="checkbox" checked={locked.includes(slot)} disabled={!locked.includes(slot)&&locked.length>=g.rules.lockedHeirs} onChange={e=>setLocked(p=>e.target.checked?[...p,slot]:p.filter(x=>x!==slot))}/> Teamlock</label>}
              </div>)}
            </div>
            <div style={{display:"flex",gap:8,flexWrap:"wrap",margin:"12px 0"}}>
              {Array.from({length:playerCount},(_,i)=><div key={i} style={{display:"grid",gap:7}}>
                {playerCount>1&&<b>Spieler {i+1}</b>}
                <label style={{display:"grid",gap:5}}>MVP
                  <div style={{width:245,maxWidth:"100%"}}>
                    <GenlockePokemonSelect edition={stage.edition} value={mvp[i]||""}
                      onChange={value=>setMvp(a=>a.map((v,j)=>i===j?value:v))} placeholder="MVP suchen …"
                      ariaLabel={"MVP für Spieler "+(i+1)}/>
                  </div>
                </label>
                <label style={{display:"grid",gap:5}}>Hater
                  <div style={{width:245,maxWidth:"100%"}}>
                    <GenlockePokemonSelect edition={stage.edition} value={hater[i]||""}
                      onChange={value=>setHater(a=>a.map((v,j)=>i===j?value:v))} placeholder="Hater suchen …"
                      ariaLabel={"Hater für Spieler "+(i+1)}/>
                  </div>
                </label>
              </div>)}
            </div>
            <button style={{...btn,background:"#267855"}} onClick={finish}>Run gewonnen – nächste Edition</button>
          </section>
          <section style={frame}>
            <h2>Belohnungs- & Effektrad</h2>
            {g.rules.wheel ? <>
              <p>Dieses Rad zieht einen Bonus oder Malus für einen Erben oder den Starter der aktuellen Edition. Die Gewichte legst du unter Regeln fest. Alle Ergebnisse werden gespeichert.</p>
              <style>{`@keyframes gl-wheel-spin {0% {transform: rotate(0deg) scale(.9)} 85% {transform: rotate(1400deg) scale(1.03)} 100% {transform: rotate(1440deg) scale(1)}}`}</style>
              <div style={{display:"flex",gap:16,alignItems:"center",flexWrap:"wrap"}}>
                <div key={wheelResult?.id||stage.wheelTargetDraws?.[wheelPlayer]?.at||"idle"} style={{
                  height:140,width:140,borderRadius:"50%",border:"7px solid #d9b66b",
                  background:"conic-gradient(#7b476c 0 14%,#668ec4 14% 28%,#409f8b 28% 42%,#b47652 42% 56%,#b89d51 56% 70%,#755bac 70% 84%,#376b85 84% 100%)",
                  boxShadow:"0 0 24px #9f8a5a66",
                  animation: wheelSpun||stage.wheelTargetDraws?.[wheelPlayer]?"gl-wheel-spin 1.7s ease-out":"none"
                }}/>
                <div style={{display:"grid",gap:8,minWidth:240,flex:1}}>
                  {playerCount>1&&<label>Spieler <select style={btn} value={wheelPlayer} onChange={e=>{setWheelPlayer(Number(e.target.value));setWheelSpun(false);setWheelResult(null);}}><option value={0}>Spieler 1</option><option value={1}>Spieler 2</option></select></label>}
                  {g.rules.wheelMode==="oneRandom"&&activeHeirs.filter(h=>h.player===wheelPlayer).length>1?
                    <div style={{display:"grid",gap:8}}>
                      <button style={btn} disabled={!!stage.wheelTargetDraws?.[wheelPlayer]} onClick={doWheelTarget}>1. Erbenrad drehen</button>
                      {stage.wheelTargetDraws?.[wheelPlayer]&&<div style={{color:"#ffd76c"}}>
                        Ausgelost: <strong>{stage.wheelTargetDraws[wheelPlayer].pokemon}</strong>
                      </div>}
                    </div>:
                    activeHeirs.filter(h=>h.player===wheelPlayer).length?
                    <label>Erbe
                      <select style={btn} value={target} disabled={g.rules.wheelMode==="oneRandom"} onChange={e=>{setTarget(e.target.value);setWheelSpun(false);}}>
                        <option value="">Bitte wählen</option>
                        {activeHeirs.filter(h=>h.player===wheelPlayer).map((h,i)=><option key={i} value={h.pokemon}>{h.pokemon}</option>)}
                      </select>
                    </label>:
                    g.rules.wheelWithoutHeir?<GenlockePokemonSelect edition={stage.edition} value={target} onChange={setTarget} placeholder="Starter der aktuellen Edition suchen …"/>:<p>Keine Erben verfügbar.</p>}
                  <button style={{...btn,background:"#ae8140"}} onClick={doWheel}>Effektrad drehen</button>
                </div>
              </div>
              {wheelResult&&<div style={{...frame,marginTop:14,borderColor:"#e0be65"}}>
                <h3 style={{margin:"0 0 10px"}}>{wheelResult.pokemon} – Glücksrad-Ergebnis</h3>
                <WheelRewardReveal record={wheelResult} genlocke={g}/>
                <p style={{fontSize:13,color:"#b4c6e5"}}>Zufallsergebnisse werden automatisch gespeichert. Selbst gewählte Boni findest du unter „Glücksrad-Ergebnisse“.</p>
              </div>}
              {(g.wheelHistory||[]).filter(x=>x.stageIndex===g.currentIndex).map(h=><div key={h.id} style={{borderBottom:"1px solid #39455c",padding:"6px 0"}}>Spieler {h.player+1}: {h.pokemon} – {h.effects.join(", ")}</div>)}
            </>:<p>In den Regeln deaktiviert.</p>}
          </section>
          <section style={frame}><h2>Tod eintragen</h2>
            {playerCount>1&&<label>Spieler <select style={btn} value={deathPlayer} onChange={e=>setDeathPlayer(Number(e.target.value))}><option value={0}>Spieler 1</option><option value={1}>Spieler 2</option></select></label>}
            <input style={btn} placeholder="Pokémon" value={deathName} onChange={e=>setDeathName(e.target.value)}/>
            <button style={btn} onClick={recordDeath}>Als tot markieren (Soullink inklusive)</button>
          </section>
          <section style={frame}>
            <h2>Spielstand verwalten</h2>
            <div style={{display:"flex",gap:8,flexWrap:"wrap"}}>
              <button style={btn} onClick={()=>run(async()=>{if(window.confirm("Encounter-Liste der aktuellen Etappe leeren?"))await persist(clearCurrentList(save));})}>Liste leeren</button>
              <button style={btn} onClick={()=>run(async()=>{if(window.confirm("Alle Encounter-Listen sämtlicher Generationen leeren?"))await persist(clearAllLists(save));})}>Alle Listen leeren</button>
              <button style={{...btn,background:"#8b3c34"}} onClick={()=>run(async()=>{if(window.confirm("RESTART: Den Versuch mit allen Todeszahlen, Erben und Sperren zurücksetzen?")){await persist(restartGenlocke(save));setSelected([]);setLocked([]);setWheelSpun(false);}})}>Restart</button>
              {!roomId?<button style={{...btn,background:"#87262f"}} onClick={()=>run(async()=>{if(!window.confirm("Genlocke vollständig löschen?"))return;const saves=JSON.parse(localStorage.getItem("savegames")||"{}");delete saves[name];localStorage.setItem("savegames",JSON.stringify(saves));localStorage.removeItem("activeSave");nav("/solo");})}>Genlocke löschen</button>:
                <button style={{...btn,background:"#87262f"}} onClick={()=>run(async()=>{
                  if(!window.confirm("Duo-Genlocke für ALLE Spieler vollständig löschen? Nur der Host darf dies ausführen."))return;
                  await deleteGenlockeRoom(roomId);
                  localStorage.removeItem("activeDuoRoomId");
                  nav("/duo");
                })}>Duo-Genlocke löschen (Host)</button>}
            </div>
          </section>
          <button style={{...btn,background:"#a82c34",padding:18,fontSize:22,fontWeight:900}} onClick={wipe}>FULLWIPE</button>
        </>}
        {g.finishedAt&&<section style={frame}><h2>Genlocke abgeschlossen!</h2><button style={btn} onClick={wipe}>Neuen Versuch beginnen</button></section>}
      </>}
      {tab==="historical"&&<section style={frame}><HistoricalEditor genlocke={g} onUpdate={async(nextG)=>{await persist({...save,genlocke:nextG});setNotice("Korrektur gespeichert. Spätere Etappen wurden farbig als prüfbedürftig markiert.");}}/></section>}
      {tab==="hall"&&<section style={frame}><h2>Globale Ruhmeshalle</h2>{g.stages.filter(s=>s.completedAt).map((s,i)=><div key={s.id} style={{...frame,marginBottom:12}}><h3>{s.edition} · Etappe {i+1}</h3><div style={{display:"flex",gap:14,flexWrap:"wrap"}}>{s.hall.map((h,j)=><div key={j} style={{textAlign:"center",border:"1px solid #ad9569",padding:10,borderRadius:12}}>{h.pokemon.map((p,k)=><div key={k}>{sprite(p,s.edition)&&<img src={sprite(p,s.edition)} alt={p} width="70"/>}<div>{p}</div></div>)}{s.selectedSlots?.includes(h.slot)?"★ Erbe":""}</div>)}</div><p>MVP: {s.mvp.join(", ")||"—"} · Hater: {s.hater.join(", ")||"—"}</p></div>)}</section>}
      {tab==="grave"&&<section style={frame}><h2>Friedhof</h2>{g.deaths.map((d,i)=><div key={d.id||i} style={{padding:8,borderBottom:"1px solid #34405a"}}>{d.pokemon} · {g.editions[d.stageIndex]} · {d.note||"Tot"}</div>)}<h2>Erlöste Champions (keine Tode)</h2>{g.released.map((d,i)=><div key={i} style={{padding:8}}>{d.pokemon} · {g.editions[d.stageIndex]}</div>)}</section>}
      {tab==="history"&&<section style={frame}><h2>Chronik</h2>{g.archives.map((a,i)=><div key={i} style={{...frame,marginBottom:10}}>Versuch {a.attempt}: {a.reachedStage} Etappen · {a.deaths} Tote · {a.champions} Championsiege</div>)}<button style={btn} onClick={()=>run(async()=>{if(window.confirm("Chronik endgültig löschen?"))await persist({...save,genlocke:{...g,archives:[]}});})}>Chronik löschen</button></section>}
      {tab==="rules"&&<section style={frame}>
        <h2>Aktuelle Regeln</h2>
        <p style={{color:"rgba(225,235,255,.72)"}}>Regeln können nach einer Warnung geändert werden. Bereits bestätigte Erben bleiben unverändert.</p>
        <button style={btn} onClick={()=>setRulesOpen(p=>!p)}>{rulesOpen?"Bearbeitung schließen":"Regeln bearbeiten"}</button>
        {rulesOpen&&<div style={{marginTop:16}}>
          {RULE_GROUPS.map(group=><details className="genlocke-setup-rule-group" key={group.id}>
            <summary>
              <div style={{flex:1}}>
                <strong>{group.title}</strong>
                <span>{group.desc}</span>
              </div>
              <span className="genlocke-setup-chevron" aria-hidden="true"/>
            </summary>
            <div className="genlocke-setup-rule-body">
              <div className="genlocke-setup-rule-grid">
                {RULE_OPTIONS.filter(([key])=>group.keys.includes(key)&&(
                  playerCount>1||!["crossPrimaryTypeUnique","linkPairPrimaryTypeUnique","sameAce"].includes(key)
                )).map(([id,desc,type])=><label className="genlocke-setup-rule" key={id}>
                  <span>{desc}</span>
                  {CATEGORY_LIMITS.has(id) ? <CategoryLimitControl id={id} rules={rules} onChange={(key,value)=>setRules(prev=>cleanRules({...prev,[key]:value}))}/> : type==="check"?
                    <input type="checkbox" checked={!!rules[id]}
                      onChange={e=>setRules(cleanRules({...rules,[id]:e.target.checked}))}/>:
                    <input className="genlocke-setup-input" type="number"
                      min={id==="aceDifference"?1:0}
                      max={["heirs","lockedHeirs","legendLimit","mythicalLimit","ultraLimit","pseudoLimit"].includes(id)?6:id==="riskWinChance"?100:30}
                      value={rules[id]}
                      onChange={e=>setRules(cleanRules({...rules,[id]:e.target.value}))}/>}
                </label>)}
              </div>
              {group.id==="wheel"&&<>
                <label className="genlocke-setup-rule">
                  <span>Glücksrad-Modus</span>
                  <select className="genlocke-setup-select" style={{maxWidth:190}} value={rules.wheelMode}
                    onChange={e=>setRules(cleanRules({...rules,wheelMode:e.target.value}))}>
                    <option value="each">Für jeden Erben</option>
                    <option value="oneChoose">Einen Erben wählen</option>
                    <option value="oneRandom">Ein zufälliger Erbe</option>
                  </select>
                </label>
                <details className="genlocke-setup-rule-group" style={{marginTop:10}}>
                  <summary><div style={{flex:1}}><strong>Glücksrad-Gewichtungen</strong>
                    <span>Gewinnchancen individuell anpassen</span></div>
                    <span className="genlocke-setup-chevron" aria-hidden="true"/></summary>
                  <div className="genlocke-setup-rule-body genlocke-setup-rule-grid">
                    {WHEEL_RESULTS.map(w=><label className="genlocke-setup-rule" key={w.id}>
                      <span>{w.label}</span>
                      <input className="genlocke-setup-input" type="number" min={0} max={1000}
                        value={rules.wheelWeights[w.id]}
                        onChange={e=>setRules(cleanRules({...rules,wheelWeights:{...rules.wheelWeights,[w.id]:Number(e.target.value)}}))}/>
                    </label>)}
                  </div>
                </details>
                <details className="genlocke-setup-rule-group">
                  <summary><div style={{flex:1}}><strong>Generationen & automatische Pools</strong>
                    <span>Alle deutschen Fähigkeiten, Wesen, Attacken und Items</span></div>
                    <span className="genlocke-setup-chevron" aria-hidden="true"/></summary>
                  <div className="genlocke-setup-rule-body">
                    <WheelGenerationSettings rules={rules} edition={stage?.edition||"Feuerrot"}
                      onChange={setRules}/>
                  </div>
                </details>
              </>}
            </div>
          </details>)}
          <details className="genlocke-setup-rule-group">
            <summary><div style={{flex:1}}><strong>Wipe & Neustart</strong><span>Verlustbedingung des Runs</span></div>
              <span className="genlocke-setup-chevron" aria-hidden="true"/></summary>
            <div className="genlocke-setup-rule-body">
              <label className="genlocke-setup-field">
                <span className="genlocke-setup-label">Wipe-Art</span>
                <select className="genlocke-setup-select" value={rules.wipeMode}
                  onChange={e=>setRules(cleanRules({...rules,wipeMode:e.target.value}))}>
                  <option value="team">Team-Wipe</option><option value="run">Run-Wipe</option>
                </select>
              </label>
            </div>
          </details>
          <button style={{...btn,background:"#2a7956",marginTop:14}}
            onClick={()=>run(async()=>{
              if(window.confirm("Regeln während des Runs ändern? Bisherige Erben und Ergebnisse bleiben erhalten."))
                await persist({...save,genlocke:{...g,rules:cleanRules(rules)}});
            })}>Änderungen speichern</button>
        </div>}
      </section>}
      {tab==="wipe"&&<section style={{...frame,textAlign:"center"}}><h1>GAME OVER</h1><h2>{quote}</h2><p>Versuch archiviert. Ein neuer Versuch beginnt bei der ersten Edition.</p><button style={btn} onClick={()=>setTab("overview")}>Weiter zum nächsten Versuch</button></section>}
    </div>
  </div>;
}
