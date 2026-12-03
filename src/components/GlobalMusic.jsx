import React,{useEffect,useRef,useState} from "react";
import {useLocation} from "react-router-dom";
import "./globalMusic.css";

const GEN_KEY="app_music_generation_v1", ENABLE_KEY="app_music_enabled_v1";
const tracks={1:["start1","start2","battle","ende1"],2:["start1","start2","battle","ende1"],3:["start1","start2","battle","ende1","ende2"],4:["start1","battle","ende1"],5:["start1","start2","battle","ende1"],6:["start1","start2","battle","ende1","ende2"],7:["start1","start2","battle","ende1"]};
const names={start1:"Start I",start2:"Start II",battle:"Kampf",ende1:"Abspann I",ende2:"Abspann II"};
function readSettings(){const n=Number(localStorage.getItem("app_audio_volume_v1")??.6);return {muted:localStorage.getItem("app_audio_muted_v1")==="1",volume:Number.isFinite(n)?Math.min(1,Math.max(0,n)):.6};}
function playlist(gen){return gen==="all"?Object.keys(tracks).flatMap(g=>tracks[g].map(t=>({gen:g,track:t}))):tracks[gen].map(t=>({gen,track:t}));}
export default function GlobalMusic(){
 const {pathname}=useLocation(),draft=/^\/(duo|versus)\/[^/]+\/(versus|auction)\/?$/.test(pathname);
 const [draftMode,setDraftMode]=useState(()=>localStorage.getItem("app_draft_music_mode")==="playlist"?"playlist":"draft");
 const nativeDraft=draft&&draftMode==="draft";
 const [gen,setGen]=useState(()=>{const g=localStorage.getItem(GEN_KEY);return g==="all"||tracks[g]?g:"all";});
 const [enabled,setEnabled]=useState(()=>localStorage.getItem(ENABLE_KEY)==="1");
 const [settings,setSettings]=useState(readSettings),[open,setOpen]=useState(false),[index,setIndex]=useState(0),[blocked,setBlocked]=useState(false),[playing,setPlaying]=useState(false),[error,setError]=useState(false);
 const ref=useRef(null),list=playlist(gen),current=list[index%list.length];
 const src="/audio/gen"+current.gen+"/"+current.track+".mp3";
 useEffect(()=>{const listener=e=>{if(e.detail)setSettings(e.detail);};window.addEventListener("appAudioSettingsChanged",listener);return()=>window.removeEventListener("appAudioSettingsChanged",listener);},[]);
 useEffect(()=>{localStorage.setItem(GEN_KEY,gen);localStorage.setItem(ENABLE_KEY,enabled?"1":"0");},[gen,enabled]);
 useEffect(()=>{const a=ref.current;if(a){a.volume=Math.max(0,Math.min(1,Number(settings.volume)||0));a.muted=!!settings.muted;}},[settings]);
 useEffect(()=>{const a=ref.current;if(!a)return;let cancelled=false;if(!enabled||nativeDraft||settings.muted){a.pause();return;}a.play().then(()=>{if(!cancelled)setBlocked(false);}).catch(()=>{if(!cancelled)setBlocked(true);});return()=>{cancelled=true;};},[enabled,nativeDraft,settings.muted,src]);
 useEffect(()=>{if(!enabled||nativeDraft||!blocked||settings.muted)return;const retry=()=>{ref.current?.play().then(()=>setBlocked(false)).catch(()=>{});};window.addEventListener("pointerdown",retry,{once:true});return()=>window.removeEventListener("pointerdown",retry);},[enabled,nativeDraft,blocked,settings.muted]);
 function updateAudio(next){setSettings(next);localStorage.setItem("app_audio_muted_v1",next.muted?"1":"0");localStorage.setItem("app_audio_volume_v1",String(next.volume));window.dispatchEvent(new CustomEvent("appAudioSettingsChanged",{detail:next}));}
 function toggle(){if(enabled&&!blocked&&!settings.muted){setEnabled(false);ref.current?.pause();return;}setEnabled(true);setError(false);if(settings.muted)updateAudio({...settings,muted:false});if(!nativeDraft){if(ref.current)ref.current.muted=false;ref.current?.play().then(()=>setBlocked(false)).catch(()=>setBlocked(true));}}
 function next(){setError(false);setIndex(i=>(i+1)%list.length);}
 return <div className="global-music">
 <audio ref={ref} src={src} preload="none" onEnded={next} onPlay={()=>setPlaying(true)} onPause={()=>setPlaying(false)} onError={()=>{setError(true);setPlaying(false);}}/>
 {open&&<section className="global-music-panel" aria-label="Musikeinstellungen"><div className="global-music-heading"><strong>Spielmusik</strong><button onClick={()=>setOpen(false)} aria-label="Schließen">×</button></div>
 {draft&&<label>Musikmodus<select value={draftMode} onChange={e=>{const mode=e.target.value;localStorage.setItem("app_draft_music_mode",mode);window.dispatchEvent(new CustomEvent("appDraftMusicModeChanged",{detail:mode}));setDraftMode(mode);}}><option value="draft">Draft-Musik (automatisch)</option><option value="playlist">Eigene Playlist</option></select></label>}
 <label>Generation<select value={gen} onChange={e=>{setGen(e.target.value);setIndex(0);setError(false);}}><option value="all">Alle Generationen</option>{Object.keys(tracks).map(g=><option key={g} value={g}>Generation {g}</option>)}</select></label>
 <label>Lautstärke · {Math.round(settings.volume*100)}%<input type="range" min="0" max="100" value={Math.round(settings.volume*100)} onChange={e=>updateAudio({...settings,volume:Number(e.target.value)/100})}/></label>
 <p>{nativeDraft?"Im Draft läuft die situationsabhängige Musik.":error?"Titel konnte nicht geladen werden.": "Gen "+current.gen+" · "+names[current.track]}</p>
 <div className="global-music-actions"><button disabled={nativeDraft} onClick={toggle}>{enabled&&!blocked&&!settings.muted?"Pause":"Abspielen"}</button><button disabled={nativeDraft} onClick={next}>Weiter</button><button onClick={()=>updateAudio({...settings,muted:!settings.muted})}>{settings.muted?"Ton an":"Stumm"}</button></div>
 {blocked&&!nativeDraft&&<small>Zum Starten auf Abspielen klicken.</small>}</section>}
 <button className="global-music-trigger" aria-label="Musikeinstellungen" aria-expanded={open} title="Musikeinstellungen" onClick={()=>setOpen(v=>!v)}><span aria-hidden="true">♫</span>{playing&&!settings.muted?" Musik an":" Musik"}</button>
 </div>;
}
