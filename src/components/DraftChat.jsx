import React,{useEffect,useRef,useState} from "react";
import {createPortal} from "react-dom";
import {doc,runTransaction} from "firebase/firestore";
import {db} from "../firebase";
import "./draftChat.css";

const reactions=["Gutes Gebot!","Zu teuer!","Stark!","Das wollte ich!","Glückwunsch!","GG!"];
const MAX_MESSAGES=60;
const MAX_LENGTH=180;
export function appendDraftMessage(room,playerId,text,id,now){
 const player=(room.players||[]).find(p=>p.id===playerId&&p.active!==false);
 if(!player)throw Error("Du bist nicht mehr im Raum.");
 const clean=String(text||"").trim().slice(0,MAX_LENGTH);
 if(!clean)throw Error("Bitte eine Nachricht eingeben.");
 const messages=Array.isArray(room.draftChat)?room.draftChat:[];
 if(messages.some(m=>m.id===id))return messages;
 return [...messages,{id,playerId,name:String(player.displayName||"Spieler").slice(0,40),text:clean,at:now}].slice(-MAX_MESSAGES);
}
export default function DraftChat({roomId,room,playerId}){
 const messages=Array.isArray(room?.draftChat)?room.draftChat:[];
 const [open,setOpen]=useState(false),[value,setValue]=useState(""),[busy,setBusy]=useState(false),[error,setError]=useState(""),[seen,setSeen]=useState(()=>messages.at(-1)?.id||"");
 const list=useRef(null),lastSent=useRef(0),sending=useRef(false);
 const last=messages.at(-1)?.id||"";
 const canSend=(room?.players||[]).some(p=>p.id===playerId&&p.active!==false);
 const seenIndex=messages.findIndex(m=>m.id===seen);
 const unread=messages.slice(seenIndex+1).filter(m=>m.playerId!==playerId).length;
 useEffect(()=>{if(open){setSeen(last);if(list.current)list.current.scrollTop=list.current.scrollHeight;}},[open,last]);
 async function send(text,fromInput=false){
  if(!canSend||!text.trim()||sending.current)return;
  if(Date.now()-lastSent.current<750){setError("Bitte kurz zwischen Nachrichten warten.");return;}
  sending.current=true;setBusy(true);setError("");
  const now=Date.now(),id=window.crypto?.randomUUID?.()||playerId+"-"+now+"-"+Math.random().toString(36).slice(2);
  try{
   await runTransaction(db,async tx=>{
    const ref=doc(db,"versusRooms",roomId),snap=await tx.get(ref);
    if(!snap.exists())throw Error("Raum nicht gefunden.");
    const next=appendDraftMessage(snap.data(),playerId,text,id,now);
    tx.update(ref,{draftChat:next});
   });
   lastSent.current=Date.now();
   if(fromInput)setValue(v=>v===text?"":v);
  }catch(e){setError(e.code==="permission-denied"?"Der Chat ist für diesen Raum nicht freigegeben.":e.message||"Nachricht konnte nicht gesendet werden.");}
  finally{sending.current=false;setBusy(false);}
 }
 if(!canSend)return null;
 return createPortal(<div className="draft-chat">
 {open&&<section className="draft-chat-panel" aria-label="Draft-Chat">
 <header><div><strong>Draft-Chat</strong><small>Raum {roomId}</small></div><button type="button" aria-label="Chat schließen" onClick={()=>setOpen(false)}>×</button></header>
 <div className="draft-chat-log" ref={list} role="log" aria-live="polite">
 {!messages.length&&<p className="draft-chat-empty">Noch keine Nachrichten. Sag deinen Mitspielern Hallo!</p>}
 {messages.map(m=><div key={m.id} className={"draft-chat-message"+(m.playerId===playerId?" mine":"")}><div><b>{m.playerId===playerId?"Du":m.name}</b><time>{new Date(m.at).toLocaleTimeString("de-DE",{hour:"2-digit",minute:"2-digit"})}</time></div><span>{m.text}</span></div>)}
 </div>
 <div className="draft-chat-reactions" aria-label="Schnellreaktionen">{reactions.map(r=><button type="button" key={r} disabled={busy} onClick={()=>send(r)}>{r}</button>)}</div>
 {error&&<p className="draft-chat-error" role="alert">{error}</p>}
 <form className="draft-chat-compose" onSubmit={e=>{e.preventDefault();send(value,true);}}>
 <input aria-label="Nachricht" placeholder="Nachricht schreiben …" maxLength={MAX_LENGTH} value={value} onChange={e=>setValue(e.target.value)}/>
 <button type="submit" disabled={busy||!value.trim()}>Senden</button>
 </form></section>}
 <button type="button" className="draft-chat-trigger" aria-expanded={open} onClick={()=>setOpen(v=>!v)}><svg width="17" height="17" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" aria-hidden="true"><path d="M21 11.5a8.4 8.4 0 0 1-9 8.5 10 10 0 0 1-3.5-.6L3 21l1.5-5A8.4 8.4 0 0 1 3 11.5 8.7 8.7 0 0 1 12 3a8.7 8.7 0 0 1 9 8.5Z"/></svg> Chat {!open&&unread>0&&<b className="draft-chat-unread">{unread}</b>}</button>
 </div>,document.body);
}
