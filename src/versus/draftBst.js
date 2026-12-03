const STAT_KEYS=["hp","attack","defense","special-attack","special-defense","speed"];
const cache=new Map();
export const isBstDraft=settings=>settings?.winCondition==="bst";
export const bstPokemonKey=pokemon=>pokemon?.formKey||String(Number(pokemon?.dexId)||0);
export function parseBaseStats(data){
 const values=STAT_KEYS.map(key=>data?.stats?.find(s=>s.stat?.name===key)?.base_stat);
 if(values.some(v=>!Number.isInteger(v)||v<=0))throw Error("Unvollständige Basiswerte");
 const [hp,atk,def,spa,spd,spe]=values;
 return {hp,atk,def,spa,spd,spe,total:values.reduce((sum,v)=>sum+v,0)};
}
export async function loadDraftBaseStats(key){
 if(cache.has(key))return cache.get(key);
 if(!key||key==="0")throw Error("Ungültiges Pokémon");
 const request=(async()=>{
   const response=await fetch("https://pokeapi.co/api/v2/pokemon/"+encodeURIComponent(key),{signal:typeof AbortSignal!=="undefined"&&AbortSignal.timeout?AbortSignal.timeout(12000):undefined});
   if(!response.ok)throw Error("Basiswerte nicht verfügbar");
   const data=await response.json();
   return {...parseBaseStats(data),types:(data.types||[]).map(t=>t.type.name),image:data.sprites?.other?.["official-artwork"]?.front_default||data.sprites?.front_default||null};
 })();
 cache.set(key,request);
 try{return await request;}catch(e){cache.delete(key);throw e;}
}
export async function loadTeamBsts(keys){
 const totals={};
 // Limit concurrency to avoid requesting an entire large draft at once.
 for(let i=0;i<keys.length;i+=8){
   await Promise.all(keys.slice(i,i+8).map(async key=>{
     try{totals[key]=(await loadDraftBaseStats(key)).total;}catch{totals[key]=null;}
   }));
 }
 return totals;
}
export function rankBstTeams(teamIds,teams,totals){
 const rows=teamIds.map(tid=>{
   const team=teams?.[tid]||[];
   const scores=team.map(p=>totals[bstPokemonKey(p)]);
   const missing=scores.filter(v=>!Number.isFinite(v)||v<=0).length;
   return {tid,count:team.length,missing,total:missing?null:scores.reduce((sum,v)=>sum+v,0)};
 });
 const complete=rows.every(r=>!r.missing);
 if(!complete)return {complete,rows,winners:[]};
 rows.sort((a,b)=>b.total-a.total);
 rows.forEach((row,i)=>{row.rank=i>0&&row.total===rows[i-1].total?rows[i-1].rank:i+1;});
 const winners=rows.filter(r=>r.rank===1&&r.total>0).map(r=>r.tid);
 return {complete,rows,winners};
}
