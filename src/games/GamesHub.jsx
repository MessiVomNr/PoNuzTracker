import React,{useState} from "react";
import {useNavigate} from "react-router-dom";
import "./guessStyles.css";
import "./partyGames.css";

const groups=[
 {title:"Duellspiele",items:[["guess-who","Wer ist es?","Geheimes Pokémon erraten","?"],["memory","Memory","Paare und Dreiergruppen finden","▦"]]},
 {title:"Pokémon-Spiele",items:[["pokemon-guess","Wer ist dieses Pokémon?","Silhouetten und Hinweise","◉"],["higher-lower","Higher oder Lower","Pokémon-Werte vergleichen","⇅"]]},
 {title:"Wissenstrainer",items:[["type-trainer","Typen-Trainer","Typen und Effektivitäten","2×"],["knowledge-training","Wissenstraining","Pokémon-Wissen üben","?"],["nuzlocke-exam","Nuzlocke-Eignungstest","Dein Wissen prüfen","✓"]]}
];
export default function GamesHub(){
 const nav=useNavigate(),[training,setTraining]=useState(false);
 const card=([path,title,description,symbol])=><button key={path} className="compact-game-link" onClick={()=>nav("/games/"+path)}><span className="compact-game-icon" aria-hidden="true">{symbol}</span><span><strong>{title}</strong><small>{description}</small></span><span aria-hidden="true" className="compact-chevron">›</span></button>;
 return <main className="games-page games-hub-page"><section className="games-hub-panel compact-hub">
 <div className="compact-hub-header"><button className="compact-back" aria-label="Zurück zur Startseite" onClick={()=>nav("/")}><span aria-hidden="true">←</span> Zurück</button><h1>Pokémon Games</h1></div>
 {groups.slice(0,2).map(g=><section className="compact-game-section" key={g.title}><h2>{g.title}</h2><div className="compact-game-grid">{g.items.map(card)}</div></section>)}
 <section className="compact-game-section"><button className="compact-training-toggle" aria-expanded={training} onClick={()=>setTraining(v=>!v)}><span className="compact-game-icon" aria-hidden="true">2×</span><span><strong>Wissenstrainer</strong><small>Typen, Pokémon-Wissen und Nuzlocke-Test</small></span><span aria-hidden="true">{training?"−":"+"}</span></button>{training&&<div className="compact-game-grid compact-training-grid">{groups[2].items.map(card)}</div>}</section>
 </section></main>;
}
