import React,{useEffect,useRef,useState} from "react";
import {useLocation} from "react-router-dom";
import "./globalMusic.css";
import {readAudioSettings,publishAudioSettings,subscribeAudioSettings} from "../utils/audioSettings";

const GEN_KEY="app_music_generation_v1", ENABLE_KEY="app_music_enabled_v1";
const tracks={1:["start1","start2","battle","ende1"],2:["start1","start2","battle","ende1"],3:["start1","start2","battle","ende1","ende2"],4:["start1","battle","ende1"],5:["start1","start2","battle","ende1"],6:["start1","start2","battle","ende1","ende2"],7:["start1","start2","battle","ende1"]};
const names={start1:"Start I",start2:"Start II",battle:"Kampf",ende1:"Abspann I",ende2:"Abspann II"};
function playlist(gen){return gen==="all"?Object.keys(tracks).flatMap(g=>tracks[g].map(t=>({gen:g,track:t}))):tracks[gen].map(t=>({gen,track:t}));}
// Custom dropdown: consistent styling across operating systems, keyboard and outside-click support.
function MusicSelect({label,value,options,onChange}){
 const [expanded,setExpanded]=useState(false),[active,setActive]=useState(0);
 const root=useRef(null),trigger=useRef(null),items=useRef([]);
 const selected=Math.max(0,options.findIndex(o=>o.value===value));
 useEffect(()=>{if(!expanded)return;const outside=e=>{if(!root.current?.contains(e.target))setExpanded(false);};document.addEventListener("pointerdown",outside);return()=>document.removeEventListener("pointerdown",outside);},[expanded]);
 useEffect(()=>{if(expanded)items.current[active]?.focus();},[expanded,active]);
 function choose(v){onChange(v);setExpanded(false);trigger.current?.focus();}
 function show(){setActive(selected);setExpanded(true);}
 function keys(e){if(e.key==="Escape"&&expanded){e.preventDefault();e.stopPropagation();setExpanded(false);trigger.current?.focus();return;}if(e.key==="Tab"){setExpanded(false);return;}if(["ArrowDown","ArrowUp","Home","End"].includes(e.key)){e.preventDefault();if(!expanded){show();return;}setActive(i=>e.key==="Home"?0:e.key==="End"?options.length-1:(i+(e.key==="ArrowDown"?1:-1)+options.length)%options.length);}}
 return <div className="music-select" ref={root} onKeyDown={keys}><span className="music-select-label">{label}</span>
 <button type="button" ref={trigger} className="music-select-trigger" aria-label={label+": "+options[selected]?.label} aria-haspopup="listbox" aria-expanded={expanded} onClick={()=>expanded?setExpanded(false):show()}><span>{options[selected]?.label}</span><span className={"music-select-chevron"+(expanded?" open":"")} aria-hidden="true">⌄</span></button>
 {expanded&&<div className="music-select-options" role="listbox" aria-label={label}>{options.map((o,i)=><button type="button" role="option" aria-selected={value===o.value} tabIndex={active===i?0:-1} key={o.value} ref={el=>{items.current[i]=el;}} onClick={()=>choose(o.value)}><span>{o.label}</span>{value===o.value&&<span aria-hidden="true">✓</span>}</button>)}</div>}</div>;
}
export default function GlobalMusic(){
 const {pathname}=useLocation(),draft=/^\/(duo|versus)\/[^/]+\/(versus|auction)\/?$/.test(pathname);
 const [draftMode,setDraftMode]=useState(()=>localStorage.getItem("app_draft_music_mode")==="playlist"?"playlist":"draft");
 const nativeDraft=draft&&draftMode==="draft";
 const [gen,setGen]=useState(()=>{const g=localStorage.getItem(GEN_KEY);return g==="all"||tracks[g]?g:"all";});
 const [enabled,setEnabled]=useState(()=>localStorage.getItem(ENABLE_KEY)==="1");
 const [settings,setSettings]=useState(readAudioSettings),[open,setOpen]=useState(false),[index,setIndex]=useState(()=>Math.max(0,Math.floor(Number(localStorage.getItem("app_music_track_v1"))||0))),[blocked,setBlocked]=useState(false),[playing,setPlaying]=useState(false),[error,setError]=useState(false);
 const ref=useRef(null),list=playlist(gen),current=list[index%list.length];
 const src="/audio/gen"+current.gen+"/"+current.track+".mp3";
 useEffect(()=>subscribeAudioSettings(setSettings),[]);
 useEffect(()=>{localStorage.setItem("app_music_track_v1",String(index));},[index]);
 useEffect(()=>{localStorage.setItem(GEN_KEY,gen);localStorage.setItem(ENABLE_KEY,enabled?"1":"0");},[gen,enabled]);
 useEffect(()=>{const a=ref.current;if(a){a.volume=Math.max(0,Math.min(1,Number(settings.volume)||0));a.muted=!!settings.muted;}},[settings]);
 useEffect(()=>{const a=ref.current;if(!a)return;let cancelled=false;if(!enabled||nativeDraft||settings.muted){a.pause();return;}a.play().then(()=>{if(!cancelled)setBlocked(false);}).catch(()=>{if(!cancelled)setBlocked(true);});return()=>{cancelled=true;};},[enabled,nativeDraft,settings.muted,src]);
 useEffect(()=>{if(!enabled||nativeDraft||!blocked||settings.muted)return;const retry=()=>{ref.current?.play().then(()=>setBlocked(false)).catch(()=>{});};window.addEventListener("pointerdown",retry,{once:true});return()=>window.removeEventListener("pointerdown",retry);},[enabled,nativeDraft,blocked,settings.muted]);
 function updateAudio(next){setSettings(publishAudioSettings(next));}
 function toggle(){if(enabled&&!blocked&&!settings.muted){setEnabled(false);ref.current?.pause();return;}setEnabled(true);setError(false);if(settings.muted)updateAudio({...settings,muted:false});if(!nativeDraft){if(ref.current)ref.current.muted=false;ref.current?.play().then(()=>setBlocked(false)).catch(()=>setBlocked(true));}}
 function next(){setError(false);setIndex(i=>(i+1)%list.length);}
 return <div className="global-music">
 <audio ref={ref} src={src} preload="none" onEnded={next} onPlay={()=>setPlaying(true)} onPause={()=>setPlaying(false)} onError={()=>{setError(true);setPlaying(false);}}/>
 {open&&<section className="global-music-panel" aria-label="Musikeinstellungen"><div className="global-music-heading"><strong>Spielmusik</strong><button onClick={()=>setOpen(false)} aria-label="Schließen">×</button></div>
 {draft&&<MusicSelect label="Musikmodus" value={draftMode} options={[{value:"draft",label:"Draft-Musik (automatisch)"},{value:"playlist",label:"Eigene Playlist"}]} onChange={mode=>{localStorage.setItem("app_draft_music_mode",mode);window.dispatchEvent(new CustomEvent("appDraftMusicModeChanged",{detail:mode}));setDraftMode(mode);}}/>}
 <MusicSelect label="Generation" value={gen} options={[{value:"all",label:"Alle Generationen"},...Object.keys(tracks).map(g=>({value:g,label:"Generation "+g}))]} onChange={g=>{setGen(g);setIndex(0);setError(false);}}/>
 <label>Lautstärke · {Math.round(settings.volume*100)}%<input type="range" min="0" max="100" value={Math.round(settings.volume*100)} onChange={e=>updateAudio({...settings,volume:Number(e.target.value)/100})}/></label>
 <p>{nativeDraft?"Im Draft läuft die situationsabhängige Musik.":error?"Titel konnte nicht geladen werden.": "Gen "+current.gen+" · "+names[current.track]}</p>
 <div className="global-music-actions"><button disabled={nativeDraft} onClick={toggle}>{enabled&&!blocked&&!settings.muted?"Pause":"Abspielen"}</button><button disabled={nativeDraft} onClick={next}>Weiter</button><button onClick={()=>updateAudio({...settings,muted:!settings.muted})}>{settings.muted?"Ton an":"Stumm"}</button></div>
 {blocked&&!nativeDraft&&<small>Zum Starten auf Abspielen klicken.</small>}</section>}
 <button className="global-music-trigger" aria-label="Musikeinstellungen" aria-expanded={open} title="Musikeinstellungen" onClick={()=>setOpen(v=>!v)}><span aria-hidden="true">♫</span>{playing&&!settings.muted?" Musik an":" Musik"}</button>
 </div>;
}
