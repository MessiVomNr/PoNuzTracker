import React,{useState,useEffect} from "react";
import {useNavigate} from "react-router-dom";
import "./guessStyles.css";
import controllerIcon from "../assets/Controller.png";
import {art} from "./partyGameEngine";
import "./partyGames.css";
import {EXTRA_GAMES} from "./ExtraPartyGames";

const groups=[
 {title:"Duellspiele",items:[["guess-who","Wer ist es?","Geheimes Pokémon erraten","?"],["memory","Memory","Paare und Dreiergruppen finden","▦"]]},
 {title:"Pokémon-Spiele",items:[["pokemon-guess","Wer ist dieses Pokémon?","Silhouetten und Hinweise","◉"],["higher-lower","Higher oder Lower","Pokémon-Werte vergleichen","⇅"]]},
 {title:"Wissenstrainer",items:[["type-trainer/classic","Klassisches Typen-Quiz","Vier Antworten · eine richtig","4"],["type-trainer","Typen-Trainer","Typen und Effektivitäten","2×"],["knowledge-training","Wissenstraining","Pokémon-Wissen üben","?"],["nuzlocke-exam","Nuzlocke-Eignungstest","Dein Wissen prüfen","✓"]]}
];
function GameIcon({kind}){
 const [dex,setDex]=useState(6);
 useEffect(()=>{if(kind!=="pokemon-guess")return;let timer;const ids=[1,4,6,7,25,39,94,133,149,152,157,197,248,252,282,359,384,393,448,483,495,571,658,700,778,815,887,906,1000];function tick(){setDex(old=>{const choices=ids.filter(id=>id!==old);return choices[Math.floor(Math.random()*choices.length)];});timer=setTimeout(tick,3000+Math.random()*2000);}timer=setTimeout(tick,4000);return()=>clearTimeout(timer);},[kind]);
 if(kind==="pokemon-guess")return <img className="compact-silhouette" src={art(dex)} alt=""/>;
 if(kind==="nuzlocke-exam")return <img src={controllerIcon} alt=""/>;
 if(kind==="memory")return <svg viewBox="0 0 48 48" fill="none"><rect x="6" y="5" width="24" height="33" rx="4" fill="#294d88" stroke="#9bbcf0" strokeWidth="2" transform="rotate(-12 18 21)"/><rect x="19" y="10" width="24" height="33" rx="4" fill="#173363" stroke="#9bbcf0" strokeWidth="2"/><circle cx="31" cy="26" r="7" fill="#f1f5f9" stroke="#0c172a" strokeWidth="2"/><path d="M24 26a7 7 0 0 1 14 0" fill="#e85d65"/><path d="M24 26h14" stroke="#0c172a" strokeWidth="2"/><circle cx="31" cy="26" r="2" fill="#fff" stroke="#0c172a"/></svg>;
 if(kind==="guess-who")return <svg viewBox="0 0 48 48" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round"><rect x="4" y="9" width="18" height="30" rx="4"/><rect x="26" y="9" width="18" height="30" rx="4"/><circle cx="13" cy="20" r="4"/><path d="M7 33c0-7 12-7 12 0M31 20c0-6 9-6 9 0 0 3-4 3-4 7M36 32h.01"/></svg>;
 if(kind==="higher-lower")return <svg viewBox="0 0 48 48" fill="none" stroke="currentColor" strokeWidth="3" strokeLinecap="round" strokeLinejoin="round"><path d="M14 39V9m-8 8 8-8 8 8M34 9v30m-8-8 8 8 8-8"/></svg>;
 if(["bluff","imposter","roulette","sabotage","ships","type-trainer/classic"].includes(kind)){const paths={bluff:"M6 8h24v32H6z M31 13h11v27H31 M12 18h12 M12 25h8",imposter:"M9 35V20a15 15 0 0 1 30 0v15l-7-5-8 5-8-5z M16 20h5 M27 20h5",roulette:"M24 4a20 20 0 1 0 0 40 20 20 0 1 0 0-40 M24 4v40 M4 24h40 M10 10l28 28 M38 10L10 38",sabotage:"M27 4 9 27h13l-2 17 19-25H26z",ships:"M5 5h38v38H5z M5 18h38 M5 30h38 M18 5v38 M30 5v38 M13 24h22 M24 13v22","type-trainer/classic":"M7 8h34v32H7z M12 16l3 3 5-6 M25 17h10 M12 28h7 M25 28h10"};return <svg viewBox="0 0 48 48" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round"><path d={paths[kind]}/></svg>;}
 if(kind==="type-trainer")return <span className="compact-type-icon">2×</span>;
 return <svg viewBox="0 0 48 48" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinejoin="round"><path d="M24 12C17 7 10 7 4 10v29c7-3 13-2 20 3 7-5 13-6 20-3V10c-6-3-13-3-20 2Zm0 0v30M10 17h8m-8 7h8m12-7h8m-8 7h8"/></svg>;
}
export default function GamesHub(){
 const nav=useNavigate(),[training,setTraining]=useState(false),[party,setParty]=useState(false);
 const card=([path,title,description])=><button key={path} className="compact-game-link" onClick={()=>nav("/games/"+path)}><span className="compact-game-icon" aria-hidden="true"><GameIcon kind={path}/></span><span><strong>{title}</strong><small>{description}</small></span><span aria-hidden="true" className="compact-chevron">›</span></button>;
 return <main className="games-page games-hub-page"><section className="games-hub-panel compact-hub">
 <div className="compact-hub-header"><button className="compact-back" aria-label="Zurück zur Startseite" onClick={()=>nav("/")}><span aria-hidden="true">←</span> Zurück</button><h1>Pokémon Games</h1></div>
 {groups.slice(0,2).map(g=><section className="compact-game-section" key={g.title}><h2>{g.title}</h2><div className="compact-game-grid">{g.items.map(card)}</div></section>)}
 <section className="compact-game-section"><button className="compact-training-toggle" aria-expanded={party} onClick={()=>setParty(v=>!v)}><span className="compact-game-icon" aria-hidden="true"><img src={controllerIcon} alt=""/></span><span><strong>Party- & Strategiespiele</strong><small>5 Spiele · lokal & online</small></span><span aria-hidden="true">{party?"−":"+"}</span></button>{party&&<div className="compact-game-grid compact-training-grid">{Object.entries(EXTRA_GAMES).map(([id,[title,description]])=>card([id,title,description]))}</div>}</section>
 <section className="compact-game-section"><button className="compact-training-toggle" aria-expanded={training} onClick={()=>setTraining(v=>!v)}><span className="compact-game-icon" aria-hidden="true"><GameIcon kind="training"/></span><span><strong>Wissenstrainer</strong><small>Typen, Pokémon-Wissen und Nuzlocke-Test</small></span><span aria-hidden="true">{training?"−":"+"}</span></button>{training&&<div className="compact-game-grid compact-training-grid">{groups[2].items.map(card)}</div>}</section>
 </section></main>;
}
