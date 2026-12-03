import React,{useState} from "react";
import {useNavigate} from "react-router-dom";
import {getGenerationTypes,getTypeMultiplierForGeneration,getTypeIconUrl,getTypeLabel,shuffleItems} from "./typeTrainerData";
import "./partyGames.css";
import "./extraPartyGames.css";
export function makeClassicQuestion(gen,previous){
 const types=getGenerationTypes(gen).map(t=>t.key);
 const pool=types.flatMap(type=>[true,false].map(attack=>({type,attack}))).filter(q=>types.filter(t=>getTypeMultiplierForGeneration(q.attack?q.type:t,q.attack?t:q.type,gen)===2).length&&types.filter(t=>getTypeMultiplierForGeneration(q.attack?q.type:t,q.attack?t:q.type,gen)!==2).length>=3);
 const q=shuffleItems(pool.filter(q=>!previous||q.type!==previous.type||q.attack!==previous.attack))[0];
 const right=t=>getTypeMultiplierForGeneration(q.attack?q.type:t,q.attack?t:q.type,gen)===2;
 const answer=shuffleItems(types.filter(right))[0];
 return {...q,answer,options:shuffleItems([answer,...shuffleItems(types.filter(t=>!right(t))).slice(0,3)])};
}
export default function ClassicTypeQuiz(){
 const nav=useNavigate(),[gen,setGen]=useState(9),[q,setQ]=useState(()=>makeClassicQuestion(9)),[selected,setSelected]=useState(null),[score,setScore]=useState(0),[count,setCount]=useState(0);
 function reset(g){setGen(g);setQ(makeClassicQuestion(g));setSelected(null);setScore(0);setCount(0);}
 return <main className="games-page party-page"><section className="party-panel extra-party classic-type-quiz"><header className="party-compact-header"><button className="compact-back" onClick={()=>nav("/games/type-trainer")}>← Zurück</button><h1>Typen-Quiz</h1></header><div className="extra-actions"><label>Typenstand <select value={gen} onChange={e=>reset(Number(e.target.value))}>{Array.from({length:9},(_,i)=><option key={i} value={i+1}>Gen {i+1}</option>)}</select></label><span>{score} / {count} richtig</span><button onClick={()=>reset(gen)}>Neustart</button></div><div className="classic-question"><img src={getTypeIconUrl(q.type)} alt=""/><h2>{q.attack?"Gegen welchen Typ ist "+getTypeLabel(q.type)+" sehr effektiv?":"Welcher Typ ist gegen "+getTypeLabel(q.type)+" sehr effektiv?"}</h2></div><div className="classic-options">{q.options.map(t=><button key={t} className={selected===null?"":t===q.answer?"correct":t===selected?"wrong":""} disabled={selected!==null} onClick={()=>{setSelected(t);setCount(n=>n+1);if(t===q.answer)setScore(n=>n+1);}}><img src={getTypeIconUrl(t)} alt=""/>{getTypeLabel(t)}</button>)}</div>{selected!==null&&<div className="extra-actions" role="status"><strong>{selected===q.answer?"Richtig!":"Richtig wäre: "+getTypeLabel(q.answer)}</strong><button className="party-primary" onClick={()=>{setQ(makeClassicQuestion(gen,q));setSelected(null);}}>Nächste Frage</button></div>}</section></main>;
}
