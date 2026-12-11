// Shared blind-round settlement: used by the live page and offline simulations.
// Each team may submit one voluntary bid plus its pre-reserved forced bids.
export function settleBlindRound({draft,settings,options,optionKeyOf,eligibleToBid,voluntaryAllowed,teamCap,compensation=false,rng=Math.random}){
 const budgets={...draft.budgets},teams={...draft.teams},winners=[],compensations=[],skippedCompensations=[],results=[];
 const keys=new Set(options.map(optionKeyOf));
 const validTeam=id=>(draft.teamIds||[]).includes(id);
 const bids=Object.fromEntries(Object.entries(draft.blindBids||{}).filter(([id,b])=>validTeam(id)&&b.teamId===id&&keys.has(b.optionKey)&&voluntaryAllowed(draft,settings,id,b.optionKey,Number(b.amount))));
 for(const f of Object.values(draft.forcedBids||{})){
  if(!validTeam(f.teamId)||!keys.has(f.optionKey)||!eligibleToBid(draft,settings,f.teamId))continue;
  const v=bids[f.teamId];
  if(!v||v.optionKey!==f.optionKey||v.amount<f.amount)bids["forced:"+f.optionKey]=f;
  else if(v.amount===f.amount)bids[f.teamId]={...v,updatedAtMs:0,forced:true};
 }
 const compare=(a,b)=>b.amount-a.amount||a.updatedAtMs-b.updatedAtMs||a.teamId.localeCompare(b.teamId);
 const losers=new Map(),used=new Set();
 const canBuy=(id,amount)=>validTeam(id)&&amount>=100&&amount%100===0&&Number(budgets[id]||0)>=amount&&(teams[id]||[]).length<teamCap(settings);
 const award=(id,price,poke)=>{budgets[id]-=price;teams[id]=[...(teams[id]||[]),poke];used.add(optionKeyOf(poke));};
 for(const poke of options){
  const key=optionKeyOf(poke);
  const candidates=Object.values(bids).filter(b=>b.optionKey===key).map(b=>({...b,amount:Number(b.amount),updatedAtMs:Number(b.updatedAtMs||0),valid:canBuy(b.teamId,Number(b.amount))})).sort(compare);
  const top=candidates.find(b=>b.valid);
  if(top){
   award(top.teamId,top.amount,poke);
   winners.push({teamId:top.teamId,price:top.amount,poke,optionKey:key});
   if(compensation)for(const b of candidates)if(b.valid&&!b.forced&&b.teamId!==top.teamId)losers.set(b.teamId,{teamId:b.teamId,price:b.amount,bidOptionKey:key,bidPoke:poke,updatedAtMs:b.updatedAtMs});
  }
  results.push({optionKey:key,poke,winnerTeamId:top?.teamId||null,winningAmount:top?.amount||0,noBid:!top,bids:candidates.map(b=>({teamId:b.teamId,amount:b.amount,valid:b.valid,won:b===top}))});
 }
 const wonTeams=new Set(winners.map(w=>w.teamId));
 for(const b of [...losers.values()].sort((a,b)=>b.price-a.price||a.updatedAtMs-b.updatedAtMs)){
  if(wonTeams.has(b.teamId)||!canBuy(b.teamId,b.price))continue;
  const available=options.filter(p=>optionKeyOf(p)!==b.bidOptionKey&&!used.has(optionKeyOf(p)));
  if(!available.length){skippedCompensations.push({teamId:b.teamId,price:b.price,sourceOptionKey:b.bidOptionKey,sourcePoke:b.bidPoke,reason:"Keine freie Alternative aus dieser Auswahl"});continue;}
  const poke=available[Math.floor(rng()*available.length)],key=optionKeyOf(poke);award(b.teamId,b.price,poke);
  compensations.push({teamId:b.teamId,price:b.price,poke,optionKey:"comp:"+b.teamId+":"+key,sourceOptionKey:b.bidOptionKey,sourcePoke:b.bidPoke});
 }
 return {winners,compensations,skippedCompensations,results,budgets,teams};
}
