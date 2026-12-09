import React,{useEffect,useMemo,useRef,useState} from "react";
import {AVATAR_IDS,BACKGROUNDS,SCENES,NAME_COLORS,NAME_GRADIENTS,NAME_EFFECTS,nameEffectClass,nameStyle,avatarUrl,avatarFallback,avatarAppearance,backgroundCss,validColor,getPlayerProfile,savePlayerProfile} from "../utils/playerProfile";
import {pokedex} from "../data/pokedex";
import "./globalPlayerProfile.css";
const GEN_ENDS=[151,251,386,493,649,721,809,905,1025];
const PAGE_SIZE=60;
const speciesName=id=>pokedex["pokedex"+id]||"Pokémon #"+id;
export function PlayerAvatar({avatar=25,size=34,name="Spieler"}){
 const a=avatarAppearance(avatar);
 return <span className={"pnt-avatar-circle"+(a.background.startsWith("scene:")?" pnt-avatar-scene":"")} style={{width:size,height:size,background:backgroundCss(a.background)}}><img key={a.id} src={avatarUrl(a.id)} alt={"Profilbild von "+name} loading="lazy" decoding="async" onError={e=>{if(e.currentTarget.dataset.fallback)return;e.currentTarget.dataset.fallback="1";e.currentTarget.src=avatarFallback(a.id);}}/></span>;
}
export function PlayerName({avatar,name}){const a=avatarAppearance(avatar);return <span className={nameEffectClass(a.nameEffect)} style={nameStyle(a.nameColor,a.nameEffect)}>{name}</span>;}
// Own color editor: no platform-native color popup or unvalidated CSS.
function ColorEditor({value,onChange,label}){
 const safe=validColor(value,"#23364c");
 const channels=[1,3,5].map(i=>parseInt(safe.slice(i,i+2),16));
 const [hex,setHex]=useState(safe);
 useEffect(()=>setHex(safe),[safe]);
 const setChannel=(index,value)=>{const next=channels.map((v,i)=>i===index?Number(value):v);onChange("#"+next.map(v=>v.toString(16).padStart(2,"0")).join(""));};
 return <div className="pnt-color-editor"><div className="pnt-color-heading"><span className="pnt-color-chip" style={{background:safe}}/><strong>{label}</strong><input aria-label={label+" HEX"} value={hex} maxLength={7} onChange={e=>{setHex(e.target.value);if(/^#[0-9a-f]{6}$/i.test(e.target.value))onChange(e.target.value);}} onBlur={()=>setHex(safe)}/></div>{["Rot","Grün","Blau"].map((name,i)=><label className="pnt-color-channel" key={name}><span>{name}</span><input type="range" min={0} max={255} value={channels[i]} onChange={e=>setChannel(i,e.target.value)} style={{accentColor:["#ff6c72","#65d997","#72baff"][i]}}/><span>{channels[i]}</span></label>)}</div>;
}
export default function GlobalPlayerProfile(){
 const [profile,setProfile]=useState(getPlayerProfile),[open,setOpen]=useState(false),[draft,setDraft]=useState(getPlayerProfile),[err,setErr]=useState("");
 const [section,setSection]=useState("motif");
 const [query,setQuery]=useState(""),[gen,setGen]=useState(0),[page,setPage]=useState(0);
 const ref=useRef(null),gridRef=useRef(null);
 useEffect(()=>{const refresh=()=>setProfile(getPlayerProfile());window.addEventListener("pnt-profile-changed",refresh);window.addEventListener("storage",refresh);return()=>{window.removeEventListener("pnt-profile-changed",refresh);window.removeEventListener("storage",refresh);};},[]);
 useEffect(()=>{if(open&&!ref.current?.open)ref.current?.showModal();else if(!open&&ref.current?.open)ref.current.close();},[open]);
 const openProfile=()=>{setDraft(profile);setErr("");setSection("motif");setQuery("");setGen(0);setPage(0);setOpen(true);};
 const patch=p=>setDraft(old=>({...old,...p}));
 const q=query.trim().toLocaleLowerCase("de");
 const choices=useMemo(()=>AVATAR_IDS.filter(id=>!gen||(id>(GEN_ENDS[gen-2]||0)&&id<=GEN_ENDS[gen-1])).filter(id=>!q||speciesName(id).toLocaleLowerCase("de").includes(q)||String(id)===q.replace(/^#/,"")).map(id=>({id,label:speciesName(id)})),[q,gen]);
 const pages=Math.max(1,Math.ceil(choices.length/PAGE_SIZE)),safePage=Math.min(page,pages-1);
 const appearance={id:draft.avatar,background:draft.background,nameColor:draft.nameColor,nameEffect:draft.nameEffect};
 const gradient=draft.background.startsWith("gradient:")?draft.background.split(":").slice(1):[validColor(draft.background,"#23364c"),"#65c8f2"];
 const motifLabel=speciesName(draft.avatar);
 const nameGradient=draft.nameColor.startsWith("gradient:")?draft.nameColor.split(":").slice(1):[validColor(draft.nameColor),"#79d6ac"];
 const changePage=n=>{setPage(n);gridRef.current?.scrollIntoView({block:"nearest"});};
 return <><button type="button" className="pnt-global-profile" onClick={openProfile} title="Spielerprofil bearbeiten"><PlayerAvatar avatar={{id:profile.avatar,background:profile.background}} name={profile.name} size={38}/><span className={nameEffectClass(profile.nameEffect)} style={nameStyle(profile.nameColor,profile.nameEffect)}>{profile.name}</span></button>
 <dialog ref={ref} className="pnt-profile-dialog" onCancel={e=>{e.preventDefault();setOpen(false);}} aria-label="Spielerprofil">
 {open&&<><header className="pnt-profile-header"><div><h2>Dein Spielerprofil</h2><p>Dein Name und dein Look für alle Spiele.</p></div><button type="button" className="pnt-profile-close" aria-label="Schließen" onClick={()=>setOpen(false)}>×</button></header>
 <div className="pnt-profile-scroll">
 <section className="pnt-profile-preview"><PlayerAvatar avatar={appearance} name={draft.name} size={88}/><div className="pnt-profile-name"><strong className={nameEffectClass(draft.nameEffect)} style={nameStyle(draft.nameColor,draft.nameEffect)}>{draft.name||"Spieler"}</strong><label>Spielername<input autoFocus maxLength={20} value={draft.name} onChange={e=>patch({name:e.target.value})}/></label></div></section>
 <div className="pnt-profile-section"><button type="button" className="pnt-section-toggle" aria-expanded={section==="motif"} onClick={()=>setSection(s=>s==="motif"?"":"motif")}><strong>Motiv</strong><span>{motifLabel} · {section==="motif"?"−":"+"}</span></button>{section==="motif"&&<div className="pnt-section-body">
 <div className="pnt-profile-filter"><input aria-label="Profilbild suchen" placeholder="Name oder Pokédex-Nr." value={query} onChange={e=>{setQuery(e.target.value);setPage(0);}}/><div className="pnt-gen-filter" role="group" aria-label="Generation">{[0,...GEN_ENDS.map((_,i)=>i+1)].map(i=><button type="button" key={i} aria-pressed={gen===i} onClick={()=>{setGen(i);setPage(0);}}>{i===0?"Alle":i}</button>)}</div></div>
 <div className="pnt-profile-count">{choices.length} Pokémon</div><div className="pnt-profile-avatars" ref={gridRef}>{choices.slice(safePage*PAGE_SIZE,(safePage+1)*PAGE_SIZE).map(({id,label})=><button type="button" key={id} aria-label={label} aria-pressed={draft.avatar===id} title={label} onClick={()=>patch({avatar:id})}><PlayerAvatar avatar={{id,background:draft.background}} name={label} size={48}/><span>{label}</span></button>)}</div>
 {!choices.length&&<p>Keine passenden Profilbilder gefunden.</p>}{pages>1&&<div className="pnt-profile-pages"><button type="button" disabled={safePage===0} onClick={()=>changePage(safePage-1)}>Zurück</button><span>Seite {safePage+1} / {pages}</span><button type="button" disabled={safePage+1>=pages} onClick={()=>changePage(safePage+1)}>Weiter</button></div>}
 </div>}</div>
 <div className="pnt-profile-section"><button type="button" className="pnt-section-toggle" aria-expanded={section==="background"} onClick={()=>setSection(s=>s==="background"?"":"background")}><strong>Hintergrund</strong><span className="pnt-section-mini"><i style={{background:backgroundCss(draft.background)}}/>{section==="background"?"−":"+"}</span></button>{section==="background"&&<div className="pnt-section-body">
 <h3>Landschaften</h3><div className="pnt-scene-grid">{SCENES.map(([id,label])=><button type="button" key={id} aria-pressed={draft.background===id} onClick={()=>patch({background:id})}><span style={{background:backgroundCss(id)}}/><b>{label}</b></button>)}</div>
 <h3>Farben & Verläufe</h3><div className="pnt-profile-swatches">{BACKGROUNDS.map(([id,label,css])=><button type="button" key={id} title={label} aria-label={label} aria-pressed={draft.background===id} style={{background:css}} onClick={()=>patch({background:id})}/>)}</div>
 <div className="pnt-profile-tabs pnt-color-modes"><button type="button" aria-pressed={/^#[0-9a-f]{6}$/i.test(draft.background)} onClick={()=>patch({background:gradient[0]})}>Eigene Farbe</button><button type="button" aria-pressed={draft.background.startsWith("gradient:")} onClick={()=>patch({background:"gradient:"+gradient.join(":")})}>Zwei Farben</button></div>
 {/^#[0-9a-f]{6}$/i.test(draft.background)&&<ColorEditor label="Hintergrundfarbe" value={draft.background} onChange={background=>patch({background})}/>}
 {draft.background.startsWith("gradient:")&&<div className="pnt-gradient-edit"><ColorEditor label="Farbe 1" value={gradient[0]} onChange={v=>patch({background:"gradient:"+v+":"+gradient[1]})}/><ColorEditor label="Farbe 2" value={gradient[1]} onChange={v=>patch({background:"gradient:"+gradient[0]+":"+v})}/></div>}
 </div>}</div>
 <div className="pnt-profile-section"><button type="button" className="pnt-section-toggle" aria-expanded={section==="name"} onClick={()=>setSection(s=>s==="name"?"":"name")}><strong>Namensfarbe</strong><span className="pnt-section-mini"><i style={{background:draft.nameColor.startsWith("gradient:")?"linear-gradient(110deg,"+nameGradient.join(",")+")":draft.nameColor}}/>{section==="name"?"−":"+"}</span></button>{section==="name"&&<div className="pnt-section-body"><h3>Animation</h3><div className="pnt-name-presets">{NAME_EFFECTS.map(([id,label])=><button type="button" key={id} aria-pressed={draft.nameEffect===id} onClick={()=>patch({nameEffect:id})}><span className={nameEffectClass(id)} style={nameStyle(draft.nameColor,id)}>{label}</span></button>)}</div><h3>Eigene Farben</h3><div className="pnt-profile-swatches">{NAME_COLORS.map(color=><button type="button" key={color} title={color} aria-label={"Namensfarbe "+color} aria-pressed={draft.nameColor===color} style={{background:color}} onClick={()=>patch({nameEffect:"none",nameColor:color})}/>)}</div><div className="pnt-profile-tabs pnt-color-modes"><button type="button" aria-pressed={!draft.nameColor.startsWith("gradient:")} onClick={()=>patch({nameEffect:"none",nameColor:nameGradient[0]})}>Einfarbig</button><button type="button" aria-pressed={draft.nameColor.startsWith("gradient:")} onClick={()=>patch({nameEffect:"none",nameColor:"gradient:"+nameGradient.join(":")})}>Farbverlauf</button></div><div className="pnt-name-presets">{NAME_GRADIENTS.map(([label,a,b])=><button type="button" key={label} aria-pressed={draft.nameColor==="gradient:"+a+":"+b} onClick={()=>patch({nameEffect:"none",nameColor:"gradient:"+a+":"+b})}><span style={nameStyle("gradient:"+a+":"+b)}>{label}</span></button>)}</div>{draft.nameColor.startsWith("gradient:")?<div className="pnt-gradient-edit">{nameGradient.map((v,i)=><ColorEditor key={i} label={"Farbe "+(i+1)} value={v} onChange={color=>patch({nameEffect:"none",nameColor:"gradient:"+nameGradient.map((x,j)=>i===j?color:x).join(":")})}/>)}</div>:<ColorEditor label="Eigene Namensfarbe" value={draft.nameColor} onChange={nameColor=>patch({nameEffect:"none",nameColor})}/>}</div>}</div>
 <p className="pnt-profile-note">Das Profil bleibt in diesem Browser gespeichert. In Online-Spielen wird dein Look beim Beitritt übernommen.</p>{err&&<p role="alert">{err}</p>}</div>
 <footer className="pnt-profile-footer"><button type="button" onClick={()=>patch({background:"slate",nameColor:"#ffffff",nameEffect:"none"})}>Farben zurücksetzen</button><div><button type="button" onClick={()=>setOpen(false)}>Abbrechen</button><button type="button" className="pnt-profile-save" onClick={()=>{try{setProfile(savePlayerProfile(draft));setOpen(false);}catch{setErr("Das Profil konnte nicht gespeichert werden. Prüfe die Browser-Einstellungen.");}}}>Speichern</button></div></footer></>}
 </dialog></>;
}
