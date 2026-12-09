import React,{useEffect,useMemo,useRef,useState} from "react";
import {AVATAR_IDS,BALLS,BACKGROUNDS,NAME_COLORS,avatarUrl,avatarFallback,avatarAppearance,backgroundCss,validColor,getPlayerProfile,savePlayerProfile} from "../utils/playerProfile";
import {pokedex} from "../data/pokedex";
import "./globalPlayerProfile.css";
const GEN_ENDS=[151,251,386,493,649,721,809,905,1025];
const PAGE_SIZE=60;
const speciesName=id=>pokedex["pokedex"+id]||"Pokémon #"+id;
export function PlayerAvatar({avatar=25,size=34,name="Spieler"}){
 const a=avatarAppearance(avatar);
 return <span className="pnt-avatar-circle" style={{width:size,height:size,background:backgroundCss(a.background)}}><img key={a.id} src={avatarUrl(a.id)} alt={"Profilbild von "+name} loading="lazy" decoding="async" onError={e=>{if(e.currentTarget.dataset.fallback)return;e.currentTarget.dataset.fallback="1";e.currentTarget.src=avatarFallback(a.id);}}/></span>;
}
export function PlayerName({avatar,name}){return <span style={{color:avatarAppearance(avatar).nameColor}}>{name}</span>;}
export default function GlobalPlayerProfile(){
 const [profile,setProfile]=useState(getPlayerProfile),[open,setOpen]=useState(false),[draft,setDraft]=useState(getPlayerProfile),[err,setErr]=useState("");
 const [tab,setTab]=useState("pokemon"),[query,setQuery]=useState(""),[gen,setGen]=useState(0),[page,setPage]=useState(0);
 const ref=useRef(null),gridRef=useRef(null);
 useEffect(()=>{const refresh=()=>setProfile(getPlayerProfile());window.addEventListener("pnt-profile-changed",refresh);window.addEventListener("storage",refresh);return()=>{window.removeEventListener("pnt-profile-changed",refresh);window.removeEventListener("storage",refresh);};},[]);
 useEffect(()=>{if(open&&!ref.current?.open)ref.current?.showModal();else if(!open&&ref.current?.open)ref.current.close();},[open]);
 const openProfile=()=>{setDraft(profile);setErr("");setQuery("");setGen(0);setPage(0);setTab(typeof profile.avatar==="string"?"balls":"pokemon");setOpen(true);};
 const patch=p=>setDraft(old=>({...old,...p}));
 const q=query.trim().toLocaleLowerCase("de");
 const choices=useMemo(()=>tab==="balls"?BALLS.map(([id,label])=>({id:"ball:"+id,label})).filter(p=>p.label.toLocaleLowerCase("de").includes(q)):AVATAR_IDS.filter(id=>!gen||(id>(GEN_ENDS[gen-2]||0)&&id<=GEN_ENDS[gen-1])).filter(id=>!q||speciesName(id).toLocaleLowerCase("de").includes(q)||String(id)===q.replace(/^#/,"")).map(id=>({id,label:speciesName(id)})),[q,gen,tab]);
 const pages=Math.max(1,Math.ceil(choices.length/PAGE_SIZE)),safePage=Math.min(page,pages-1);
 const appearance={id:draft.avatar,background:draft.background,nameColor:draft.nameColor};
 const changePage=n=>{setPage(n);gridRef.current?.scrollIntoView({block:"nearest"});};
 return <><button type="button" className="pnt-global-profile" onClick={openProfile} title="Spielerprofil bearbeiten"><PlayerAvatar avatar={{id:profile.avatar,background:profile.background}} name={profile.name} size={38}/><span style={{color:profile.nameColor}}>{profile.name}</span></button>
 <dialog ref={ref} className="pnt-profile-dialog" onCancel={e=>{e.preventDefault();setOpen(false);}} aria-label="Spielerprofil">
 {open&&<><header className="pnt-profile-header"><div><h2>Dein Spielerprofil</h2><p>Dein Name und dein Look für alle Spiele.</p></div><button type="button" className="pnt-profile-close" aria-label="Schließen" onClick={()=>setOpen(false)}>×</button></header>
 <div className="pnt-profile-scroll">
 <section className="pnt-profile-preview"><PlayerAvatar avatar={appearance} name={draft.name} size={88}/><div className="pnt-profile-name"><strong style={{color:draft.nameColor}}>{draft.name||"Spieler"}</strong><label>Spielername<input autoFocus maxLength={20} value={draft.name} onChange={e=>patch({name:e.target.value})}/></label></div></section>
 <h3>Profilbild</h3><div className="pnt-profile-tabs">{[["pokemon","Pokémon"],["balls","Pokébälle"]].map(([id,label])=><button type="button" key={id} aria-pressed={tab===id} onClick={()=>{setTab(id);setPage(0);setQuery("");}}>{label}</button>)}</div>
 <div className="pnt-profile-filter"><input aria-label="Profilbild suchen" placeholder={tab==="pokemon"?"Name oder Pokédex-Nr.":"Ball suchen"} value={query} onChange={e=>{setQuery(e.target.value);setPage(0);}}/>{tab==="pokemon"&&<select aria-label="Generation" value={gen} onChange={e=>{setGen(Number(e.target.value));setPage(0);}}><option value={0}>Alle Generationen</option>{GEN_ENDS.map((_,i)=><option key={i} value={i+1}>Gen {i+1}</option>)}</select>}</div>
 <div className="pnt-profile-count">{choices.length} {tab==="pokemon"?"Pokémon":"Pokébälle"}</div><div className="pnt-profile-avatars" ref={gridRef}>{choices.slice(safePage*PAGE_SIZE,(safePage+1)*PAGE_SIZE).map(({id,label})=><button type="button" key={id} aria-label={label} aria-pressed={draft.avatar===id} title={label} onClick={()=>patch({avatar:id})}><PlayerAvatar avatar={{id,background:draft.background}} name={label} size={48}/><span>{label}</span></button>)}</div>
 {!choices.length&&<p>Keine passenden Profilbilder gefunden.</p>}{pages>1&&<div className="pnt-profile-pages"><button type="button" disabled={safePage===0} onClick={()=>changePage(safePage-1)}>Zurück</button><span>Seite {safePage+1} / {pages}</span><button type="button" disabled={safePage+1>=pages} onClick={()=>changePage(safePage+1)}>Weiter</button></div>}
 <h3>Hintergrund des Profilbilds</h3><div className="pnt-profile-swatches">{BACKGROUNDS.map(([id,label,css])=><button type="button" key={id} title={label} aria-label={label} aria-pressed={draft.background===id} style={{background:css}} onClick={()=>patch({background:id})}/>)}<label className="pnt-profile-custom">Eigene Farbe<input type="color" value={validColor(draft.background,"#23364c")} onChange={e=>patch({background:e.target.value})}/></label></div>
 <h3>Namensfarbe</h3><div className="pnt-profile-swatches">{NAME_COLORS.map(color=><button type="button" key={color} title={color} aria-label={"Namensfarbe "+color} aria-pressed={draft.nameColor===color} style={{background:color}} onClick={()=>patch({nameColor:color})}/>)}<label className="pnt-profile-custom">Eigene Farbe<input type="color" value={draft.nameColor} onChange={e=>patch({nameColor:e.target.value})}/></label></div>
 <p className="pnt-profile-note">Das Profil bleibt in diesem Browser gespeichert. In Online-Spielen wird dein Look beim Beitritt übernommen.</p>{err&&<p role="alert">{err}</p>}</div>
 <footer className="pnt-profile-footer"><button type="button" onClick={()=>patch({background:"slate",nameColor:"#ffffff"})}>Farben zurücksetzen</button><div><button type="button" onClick={()=>setOpen(false)}>Abbrechen</button><button type="button" className="pnt-profile-save" onClick={()=>{try{setProfile(savePlayerProfile(draft));setOpen(false);}catch{setErr("Das Profil konnte nicht gespeichert werden. Prüfe die Browser-Einstellungen.");}}}>Speichern</button></div></footer></>}
 </dialog></>;
}
