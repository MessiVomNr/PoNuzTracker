import React,{useState} from "react";
import {runTransaction} from "firebase/firestore";
import {db} from "../firebase";
import {bstPokemonKey,loadDraftBaseStats} from "./draftBst";
import {battleMoves,createDraftBattle,submitBattleMove} from "./draftBattle";
import {getTypeLabel} from "../games/typeTrainerData";
import "./draftBattle.css";
export default function DraftBattle({roomRef,auction,host,playerId,teamTitle}){
 const [a,setA]=useState(""),[b,setB]=useState(""),[busy,setBusy]=useState(false),[error,setError]=useState("");
 const eligible=(auction?.draft?.teamIds||[]).filter(t=>auction.draft.teams?.[t]?.length&&auction.teamOwners?.[t]&&!String(auction.teamOwners[t]).startsWith("bot:"));
 const battle=auction?.battle;
 const first=a||eligible[0]||"",second=b||eligible.find(t=>t!==first)||"";
 const side=battle?.teamIds.findIndex(t=>auction.teamOwners[t]===playerId)??-1;
 async function start(){
  if(!host||busy||first===second||!eligible.includes(first)||!eligible.includes(second))return;
  setBusy(true);setError("");
  try{
   const ids=[first,second],teams=auction.draft.teams;
   const rosters=await Promise.all(ids.map(async tid=>{
    const roster=[];for(const p of teams[tid]){
     const stats=await loadDraftBaseStats(bstPokemonKey(p));if(!stats.types?.length)throw Error("Typen fehlen.");
     roster.push({name:p.name||"Pokémon #"+p.dexId,image:stats.image||p.imageUrl||"",types:stats.types,stats:{hp:stats.hp,atk:stats.atk,def:stats.def,spa:stats.spa,spd:stats.spd,spe:stats.spe}});
    }return roster;
   }));
   await runTransaction(db,async tx=>{const snap=await tx.get(roomRef),current=snap.data()?.versus?.auction;if(current?.phase!=="results"||JSON.stringify(current.draft.teams)!==JSON.stringify(teams)||current.battle&&current.battle.winner===null)throw Error("Draft oder Kampf wurde geändert.");tx.update(roomRef,{"versus.auction.battle":{...createDraftBattle(ids,rosters),battleId:Date.now()}});});
  }catch(e){setError(e.message);}finally{setBusy(false);}
 }
 async function move(key){
  if(side<0||busy)return;setBusy(true);setError("");
  try{await runTransaction(db,async tx=>{const snap=await tx.get(roomRef),current=snap.data()?.versus?.auction,s=current?.battle;if(current?.phase!=="results"||!s||s.round!==battle.round||s.battleId!==battle.battleId||current.teamOwners[s.teamIds[side]]!==playerId)return;const next=submitBattleMove(s,side,key);if(next!==s)tx.update(roomRef,{"versus.auction.battle":next});});}catch(e){setError(e.message);}finally{setBusy(false);}
 }
 async function cancel(){if(!host||busy)return;setBusy(true);setError("");try{await runTransaction(db,async tx=>{const snap=await tx.get(roomRef),current=snap.data()?.versus?.auction;if(current?.phase==="results"&&current.battle?.battleId===battle?.battleId)tx.update(roomRef,{"versus.auction.battle":null});});}catch(e){setError(e.message);}finally{setBusy(false);}}
 return <section className="draft-battle-panel"><h2>Draft-Kampf</h2><p>Vereinfachter Online-Teamkampf · aktuelle Typen und Basiswerte, automatische Wechsel bei K. o. · keine Original-Attacken, Items oder Fähigkeiten.</p>
 {error&&<p role="alert">{error}</p>}
 {(!battle||battle.winner!==null)&&host&&eligible.length>=2&&<div className="draft-battle-controls"><select aria-label="Erstes Team" value={first} onChange={e=>{setA(e.target.value);if(e.target.value===second)setB("");}}>{eligible.map(t=><option key={t} value={t}>{teamTitle(t)}</option>)}</select><select aria-label="Zweites Team" value={second} onChange={e=>setB(e.target.value)}>{eligible.filter(t=>t!==first).map(t=><option key={t} value={t}>{teamTitle(t)}</option>)}</select><button disabled={busy||first===second} onClick={start}>{busy?"Kampf wird vorbereitet …":"Kampf starten"}</button></div>}
 {!battle&&eligible.length<2&&<p>Mindestens zwei menschliche Teams mit Pokémon erforderlich.</p>}
 {battle&&<>{host&&battle.winner===null&&<div className="draft-battle-controls"><button disabled={busy} onClick={cancel}>Kampf abbrechen</button></div>}<h3>{battle.winner===null?"Runde "+battle.round:battle.winner===-1?"Unentschieden":teamTitle(battle.teamIds[battle.winner])+" gewinnt!"}</h3><div className="draft-battle-rosters">{battle.rosters.map((team,i)=>{const p=team.members[battle.active[i]];return <div key={i}><strong>{teamTitle(battle.teamIds[i])}</strong><img src={p.image} alt={p.name}/><b>{p.name}</b><div className="draft-battle-hp"><span style={{width:p.hp/p.maxHp*100+"%"}}/></div><small>{p.hp}/{p.maxHp} KP · {team.members.filter(m=>m.hp>0).length}/{team.members.length} Pokémon</small></div>;})}</div>
 {battle.winner===null&&side>=0&&<div className="draft-battle-controls">{battle.choices[side]?<span>Warte auf Gegner …</span>:battleMoves(battle.rosters[side].members[battle.active[side]]).map(m=><button key={m.key} disabled={busy} onClick={()=>move(m.key)}>{m.type?getTypeLabel(m.type)+"-Angriff":m.label}</button>)}</div>}
 <div className="draft-battle-log" role="log">{battle.log.slice(-8).map((line,i)=><div key={i}>{line}</div>)}</div></>}
 </section>;
}
