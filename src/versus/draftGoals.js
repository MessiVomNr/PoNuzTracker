import {lowLimits,highBstAverage} from "./draftBotPolicies";
import {bstPokemonKey,loadDraftBaseStats} from "./draftBst";
export const DRAFT_GOALS=[["bst","Höchste Gesamt-BST"],["lowBst","Niedrigste Durchschnitts-BST"],["count","Meiste Pokémon"],["sameType","Meiste Pokémon eines Typs"],["diverseTypes","Meiste verschiedene Typen"]];
export function draftGoalLabel(goal,settings){return goal==="bst"&&highBstAverage(settings)?"Höchste Durchschnitts-BST":DRAFT_GOALS.find(([key])=>key===goal)?.[1]||"Klassisch";}
export function draftGoals(settings){
 const raw=Array.isArray(settings?.winGoals)?settings.winGoals:settings?.winCondition==="bst"?["bst"]:[];
 return raw.filter(key=>DRAFT_GOALS.some(([k])=>k===key)).slice(0,1);
}
export function rankDraftGoal(goal,teamIds,teams,data,settings={}){
 const rows=teamIds.map(tid=>{
  const team=teams?.[tid]||[],values=team.map(p=>data[bstPokemonKey(p)]);
  const types=new Map();
  values.forEach(v=>{(v?.types||[]).forEach(t=>types.set(t,(types.get(t)||0)+1));});
  let value=null;
  if(goal==="count")value=team.length;
  else if(goal==="bst"||goal==="lowBst"){if(values.every(v=>Number.isFinite(v?.total)))value=values.reduce((sum,v)=>sum+v.total,0)/(goal==="lowBst"||goal==="bst"&&highBstAverage(settings)?Math.max(1,team.length):1);}
  else if(values.every(v=>v?.types?.length)){value=goal==="sameType"?Math.max(0,...types.values()):types.size;}
  const bestType=goal==="sameType"?[...types.entries()].filter(([,n])=>n===value).map(([t])=>t):[];
  return {tid,value,bestType,eligible:goal==="lowBst"?team.length>=lowLimits(settings).min&&team.length<=lowLimits(settings).max:team.length>0};
 });
 if(rows.some(r=>r.value===null))return {complete:false,rows,winners:[]};
 rows.sort((a,b)=>Number(b.eligible)-Number(a.eligible)||(goal==="lowBst"?a.value-b.value:b.value-a.value));
 const first=rows.find(r=>r.eligible);
 return {complete:true,rows,winners:first?rows.filter(r=>r.eligible&&r.value===first.value).map(r=>r.tid):[]};
}
export async function loadDraftGoalData(keys){
 const out={};for(let i=0;i<keys.length;i+=8){await Promise.all(keys.slice(i,i+8).map(async k=>{try{out[k]=await loadDraftBaseStats(k);}catch{out[k]=null;}}));}return out;
}
let speciesPromise=null;
export function parseEvolutionParents(csv){
 const [header,...lines]=csv.trim().split(/\r?\n/),cols=header.split(",");
 const idIndex=cols.indexOf("id"),parentIndex=cols.indexOf("evolves_from_species_id");
 if(idIndex<0||parentIndex<0)throw Error("Ungültige Entwicklungsdaten.");
 const parents={};
 for(const line of lines){const fields=line.split(","),id=Number(fields[idIndex]);if(Number.isInteger(id)&&id>0)parents[id]=Number(fields[parentIndex])||0;}
 if(!parents[1]&&parents[1]!==0)throw Error("Unvollständige Entwicklungsdaten.");
 return parents;
}
export function finalFormsFromParents(pool,cap,isMega,parents){
 const evolving=new Set(Object.entries(parents).filter(([id,parent])=>Number(id)<=cap&&parent>0).map(([,parent])=>parent));
 return pool.filter(x=>{if(isMega(x))return true;const id=Number(x);if(!(id in parents))throw Error("Entwicklungsdaten fehlen für #"+id);return !evolving.has(id);});
}
export async function filterFinalForms(pool,cap,isMega){
 if(!speciesPromise)speciesPromise=(async()=>{
  const r=await fetch("https://raw.githubusercontent.com/PokeAPI/pokeapi/master/data/v2/csv/pokemon_species.csv");
  if(!r.ok)throw Error("Entwicklungsdaten konnten nicht geladen werden.");
  return parseEvolutionParents(await r.text());
 })();
 try{return finalFormsFromParents(pool,cap,isMega,await speciesPromise);}catch(e){speciesPromise=null;throw e;}
}
