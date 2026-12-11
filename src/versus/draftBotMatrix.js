// Offline, seeded simulations using the same bot planning and blind settlement as the app.
export const SCENARIOS=[
 {name:"baseline",teams:8,budget:10000,rounds:48,gen:9,difficulty:"veryhard",mode:"classic",blind:100},
 {name:"duel",teams:2,budget:5000,rounds:12,gen:1,difficulty:"normal",mode:"classic",blind:100},
 {name:"budget",teams:4,budget:1000,rounds:24,gen:2,difficulty:"easy",mode:"classic",blind:100},
 {name:"long",teams:6,budget:25000,rounds:96,gen:3,difficulty:"hard",mode:"classic",blind:500},
 {name:"large",teams:10,budget:50000,rounds:96,gen:9,difficulty:"chaos",mode:"classic",blind:1000},
 {name:"no-blind",teams:4,budget:10000,rounds:24,gen:4,difficulty:"veryhard",mode:"classic",blind:0},
 {name:"single",teams:8,budget:10000,rounds:48,gen:5,difficulty:"veryhard",mode:"blind_single",blind:100},
 {name:"single-short",teams:2,budget:5000,rounds:12,gen:6,difficulty:"easy",mode:"blind_single",blind:0},
 {name:"multi",teams:8,budget:10000,rounds:24,gen:7,difficulty:"hard",mode:"blind_multi",blind:100,options:3},
 {name:"multi-compensation",teams:6,budget:5000,rounds:24,gen:8,difficulty:"normal",mode:"blind_multi",blind:0,options:4,compensation:true},
 {name:"multi-forced-compensation",teams:4,budget:5000,rounds:24,gen:9,difficulty:"veryhard",mode:"blind_multi",blind:500,options:6,compensation:true,combine:true},
 {name:"multi-tight",teams:2,budget:1000,rounds:12,gen:1,difficulty:"chaos",mode:"blind_multi",blind:100,options:6,combine:false},
 {name:"final-forms",teams:4,budget:10000,rounds:48,gen:9,difficulty:"hard",mode:"classic",blind:100,forms:"final",noLegendary:true},
 {name:"base-forms",teams:4,budget:10000,rounds:48,gen:9,difficulty:"normal",mode:"blind_single",blind:100,forms:"base",noLegendary:true},
 {name:"combined",teams:8,budget:10000,rounds:48,gen:9,difficulty:"veryhard",mode:"classic",blind:100,combine:true}
];
const mix=(list,rng)=>{const a=[...list];for(let i=a.length-1;i>0;i--){const j=Math.floor(rng()*(i+1));[a[i],a[j]]=[a[j],a[i]];}return a;};
export function runDraftMatrix(P,G,S,fixture,{iterations=10,seed=20261209,scenario="all",goal="all"}={}){
 let state=seed>>>0,assertions=0,drafts=0;
 const rng=()=>{state=(Math.imul(state,1664525)+1013904223)>>>0;return state/4294967296;};
 const assert=(ok,msg)=>{assertions++;if(!ok)throw Error(msg);};
 const {GOAL_BOTS,goalBotPlan,forcedBlinds,voluntaryAllowed,eligibleToBid,teamCap,optionKeyOf,preferredBotType}=P;
 const selected=SCENARIOS.filter(s=>scenario==="all"||s.name===scenario);
 const goals=Object.entries(GOAL_BOTS).filter(([g])=>goal==="all"||g===goal);
 if(!selected.length||!goals.length)throw Error("Unknown scenario or goal");
 if(!fixture?.rows?.length)throw Error("Real Pokémon fixture missing");
 const rows=fixture.rows.map(([dexId,total,types,generation,chain,parent,legendary,mythical])=>({dexId,total,types,generation,chain,parent,legendary,mythical}));
 const data=Object.fromEntries(rows.map(r=>[String(r.dexId),r]));
 const summaries=[];
 for(const sc of selected){
  const source=rows.filter(r=>r.generation<=sc.gen);
  const parents=new Set(source.map(r=>r.parent).filter(Boolean));
  const pokemon=source.filter(r=>(!sc.noLegendary||(!r.legendary&&!r.mythical))&&(sc.forms==="base"?!r.parent:sc.forms==="final"?!parents.has(r.dexId):true));
  const typeFrequency={};for(const p of pokemon)for(const t of p.types)typeFrequency[t]=(typeFrequency[t]||0)+1;
  for(const [g,pool] of goals){
   const stats=Object.fromEntries(pool.map(name=>[name,{name,appearances:0,wins:0,rest:0,buys:0,disqualified:0}]));
   let noWinner=0,rounds=0,forcedPurchases=0,compensations=0,unsold=0;
   for(let run=0;run<iterations;run++){
    drafts++;
    const ids=Array.from({length:sc.teams},(_,i)=>"team"+i);
    const order=mix(pool,rng);
    const bots=ids.map((teamId,i)=>({teamId,behavior1:order[i%8],behavior2:sc.combine?order[(i+1)%8]:"none",difficulty:sc.difficulty}));
    for(const bot of bots)bot.targetType=preferredBotType(bot,typeFrequency,rng);
    const settings={winGoals:[g],lowBstMin:Math.min(4,Math.max(1,Math.floor(sc.rounds*(sc.options||1)/sc.teams))),lowBstMax:6,auctionMode:sc.mode,blindMultiCount:sc.options||3,forcedBlindAmount:sc.blind,forcedBlindEnabled:!!sc.blind};
    const d={teamIds:ids,teams:Object.fromEntries(ids.map(id=>[id,[]])),budgets:Object.fromEntries(ids.map(id=>[id,sc.budget])),totalPokemon:sc.rounds,auctionCountDone:0,typeFrequency};
    const shuffled=mix(pokemon,rng),banned=new Set();let idx=0,cursor=Math.floor(rng()*ids.length);
    for(let n=0;n<sc.rounds&&ids.some(id=>eligibleToBid(d,settings,id));n++){
     d.auctionCountDone=n;
     const options=[],chains=new Set(),size=sc.mode==="blind_multi"?sc.options:1;
     while(idx<shuffled.length&&options.length<size){
      const p=shuffled[idx++];if(banned.has(p.chain)||chains.has(p.chain))continue;
      options.push(p);chains.add(p.chain);
     }
     if(!options.length)break;
     rounds++;
     const f=sc.blind?forcedBlinds(d,settings,options,optionKeyOf,cursor):{bids:{},cursor};
     cursor=f.cursor;d.forcedBids=f.bids;d.blindBids={};
     const oldBudgets={...d.budgets},oldLengths=Object.fromEntries(ids.map(id=>[id,d.teams[id].length]));
     let awards=[];
     if(sc.mode==="classic"){
      const p=options[0],opening=f.bids[optionKeyOf(p)];let highestBid=opening?.amount||0,highestTeamId=opening?.teamId||null;
      // Every successful bid strictly increases price. Bound by the maximum initial budget.
      for(let k=0;k<=sc.budget/100;k++){
       const candidates=[];
       for(const bot of bots){
        const plan=goalBotPlan({bot,draft:d,settings,poke:p,data,highestBid,highestTeamId,rng});
        if(plan.bid){
         assert(plan.bid%100===0&&plan.bid>=highestBid+100&&plan.bid<=d.budgets[bot.teamId]&&eligibleToBid(d,settings,bot.teamId),"Invalid open bid "+sc.name+" "+g);
         candidates.push({teamId:bot.teamId,bid:plan.bid});
        }
       }
       if(!candidates.length)break;
       const next=candidates[Math.floor(rng()*candidates.length)];highestBid=next.bid;highestTeamId=next.teamId;
      }
      if(highestTeamId){d.budgets[highestTeamId]-=highestBid;d.teams[highestTeamId].push(p);awards=[{teamId:highestTeamId,price:highestBid,poke:p}];}
     }else{
      for(const bot of mix(bots,rng)){
       // No other team's secret bid is read when planning.
       const candidates=options.map(p=>({poke:p,...goalBotPlan({bot,draft:d,settings,poke:p,data,blind:true,rng})})).filter(p=>p.bid>0);
       for(const plan of candidates)assert(voluntaryAllowed(d,settings,bot.teamId,optionKeyOf(plan.poke),plan.bid),"Invalid blind bid "+sc.name+" "+g);
       candidates.sort((a,b)=>b.score-a.score||b.bid-a.bid);
       const plan=candidates[0];
       if(plan)d.blindBids[bot.teamId]={teamId:bot.teamId,optionKey:optionKeyOf(plan.poke),amount:plan.bid,updatedAtMs:Object.keys(d.blindBids).length+1};
      }
      const result=S.settleBlindRound({draft:d,settings,options,optionKeyOf,eligibleToBid,voluntaryAllowed,teamCap,compensation:!!sc.compensation,rng});
      d.budgets=result.budgets;d.teams=result.teams;awards=[...result.winners,...result.compensations];compensations+=result.compensations.length;
      assert(result.results.length===options.length,"Reveal length");
      for(const r of result.results)assert(r.noBid||result.winners.some(w=>w.optionKey===r.optionKey&&w.teamId===r.winnerTeamId&&w.price===r.winningAmount),"Reveal consistency");
     }
     unsold+=options.length-awards.length;
     assert(new Set(awards.map(a=>a.poke.dexId)).size===awards.length,"Duplicate award");
     for(const a of awards){assert(!banned.has(a.poke.chain),"Repeated evolution family");banned.add(a.poke.chain);if(f.bids[optionKeyOf(a.poke)]?.teamId===a.teamId&&f.bids[optionKeyOf(a.poke)].amount===a.price)forcedPurchases++;}
     for(const id of ids){
      assert(d.budgets[id]>=0,"Negative budget");
      assert(d.teams[id].length<=teamCap(settings),"Team cap exceeded");
      const purchases=awards.filter(a=>a.teamId===id);
      assert(oldBudgets[id]-d.budgets[id]===purchases.reduce((a,b)=>a+b.price,0),"Budget reconciliation");
      assert(d.teams[id].length-oldLengths[id]===purchases.length,"Team reconciliation");
     }
    }
    const result=G.rankDraftGoal(g,ids,d.teams,data,settings);
    assert(result.complete,"Missing scoring data");
    if(!result.winners.length)noWinner++;
    for(const bot of bots){
     const x=stats[bot.behavior1],row=result.rows.find(r=>r.tid===bot.teamId);x.appearances++;
     x.wins+=result.winners.includes(bot.teamId)?1/result.winners.length:0;x.rest+=d.budgets[bot.teamId];x.buys+=d.teams[bot.teamId].length;x.disqualified+=row.eligible?0:1;
    }
   }
   summaries.push({scenario:sc.name,goal:g,drafts:iterations,rounds,noWinner,forcedPurchases,compensations,unsold,bots:Object.values(stats).map(x=>({...x,winPct:x.appearances?+(100*x.wins/x.appearances).toFixed(1):null,rest:x.appearances?Math.round(x.rest/x.appearances):null,buys:x.appearances?+(x.buys/x.appearances).toFixed(1):null}))});
  }
 }
 return {seed,assertions,drafts,summaries};
}
