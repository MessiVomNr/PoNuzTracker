import {bstPokemonKey,loadDraftBaseStats} from "./draftBst";
export const DRAFT_GOALS=[["bst","Höchste Gesamt-BST"],["lowBst","Niedrigste Gesamt-BST"],["count","Meiste Pokémon"],["sameType","Meiste Pokémon eines Typs"],["diverseTypes","Meiste verschiedene Typen"]];
export function draftGoals(settings){
 const raw=Array.isArray(settings?.winGoals)?settings.winGoals:settings?.winCondition==="bst"?["bst"]:[];
 return DRAFT_GOALS.map(([key])=>key).filter(key=>raw.includes(key));
}
export function rankDraftGoal(goal,teamIds,teams,data){
 const rows=teamIds.map(tid=>{
  const team=teams?.[tid]||[],values=team.map(p=>data[bstPokemonKey(p)]);
  const types=new Map();
  values.forEach(v=>{(v?.types||[]).forEach(t=>types.set(t,(types.get(t)||0)+1));});
  let value=null;
  if(goal==="count")value=team.length;
  else if(goal==="bst"||goal==="lowBst"){if(values.every(v=>Number.isFinite(v?.total)))value=values.reduce((sum,v)=>sum+v.total,0);}
  else if(values.every(v=>v?.types?.length)){value=goal==="sameType"?Math.max(0,...types.values()):types.size;}
  const bestType=goal==="sameType"?[...types.entries()].filter(([,n])=>n===value).map(([t])=>t):[];
  return {tid,value,bestType,eligible:team.length>0};
 });
 if(rows.some(r=>r.value===null))return {complete:false,rows,winners:[]};
 rows.sort((a,b)=>Number(b.eligible)-Number(a.eligible)||(goal==="lowBst"?a.value-b.value:b.value-a.value));
 const first=rows.find(r=>r.eligible);
 return {complete:true,rows,winners:first?rows.filter(r=>r.eligible&&r.value===first.value).map(r=>r.tid):[]};
}
export async function loadDraftGoalData(keys){
 const out={};for(let i=0;i<keys.length;i+=8){await Promise.all(keys.slice(i,i+8).map(async k=>{try{out[k]=await loadDraftBaseStats(k);}catch{out[k]=null;}}));}return out;
}
const speciesCache=new Map(),chainCache=new Map();
async function cachedJson(cache,url){
 if(!cache.has(url))cache.set(url,(async()=>{const r=await fetch(url);if(!r.ok)throw Error("Entwicklungsdaten konnten nicht geladen werden.");return r.json();})());
 try{return await cache.get(url);}catch(e){cache.delete(url);throw e;}
}
export function finalInChain(chain,id,cap){
 const find=node=>{if(Number(node?.species?.url?.match(/\/(\d+)\/?$/)?.[1])===id)return node;for(const child of node?.evolves_to||[]){const result=find(child);if(result)return result;}return null;};
 const node=find(chain);
 if(!node)throw Error("Pokémon fehlt in der Entwicklungskette.");
 return !(node.evolves_to||[]).some(child=>Number(child.species?.url?.match(/\/(\d+)\/?$/)?.[1])<=cap);
}
export async function filterFinalForms(pool,cap,isMega){
 const result=[];for(let i=0;i<pool.length;i+=12){
 const flags=await Promise.all(pool.slice(i,i+12).map(async x=>{if(isMega(x))return true;const id=Number(x);const species=await cachedJson(speciesCache,"https://pokeapi.co/api/v2/pokemon-species/"+id);const data=await cachedJson(chainCache,species.evolution_chain.url);return finalInChain(data.chain,id,cap);}));
 pool.slice(i,i+12).forEach((x,j)=>{if(flags[j])result.push(x);});
 }return result;
}
