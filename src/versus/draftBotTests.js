export function runDraftBotTests(P,E,G,iterations=100){
 let assertions=0;
 const assert=(condition,message)=>{assertions++;if(!condition)throw Error(message);};
 const {GOAL_BOTS,goalBotPlan,forcedBlinds,voluntaryAllowed,voluntaryBounds,resolveConfigs,optionKeyOf,eligibleToBid,lowLimits,teamCap,applyBotPreset,bstBotMayBuy}=P;
 let seed=12345678;
 const rng=()=>{seed=(Math.imul(seed,1664525)+1013904223)>>>0;return seed/4294967296;};
 const ids=["a","b","c","d","e","f","g","h"];
 const fixture=(teamIds=ids)=>({teamIds,teams:Object.fromEntries(teamIds.map(t=>[t,[]])),budgets:Object.fromEntries(teamIds.map(t=>[t,10000])),totalPokemon:48,auctionCountDone:0});
 const types=["normal","fire","water","grass","electric","ice","fighting","poison","ground","flying","psychic","bug","rock","ghost","dragon","dark","steel","fairy"];
 const data={},pokemon=[];
 for(let i=1;i<=200;i++){const p={dexId:i};pokemon.push(p);let a=types[Math.floor(rng()*18)],b=types[Math.floor(rng()*18)];data[i]={total:180+Math.floor(rng()*501),types:rng()<.65&&a!==b?[a,b]:[a]};}
 const d=fixture(["a","b","c"]),s={winGoals:["lowBst"],lowBstMin:2,lowBstMax:3,forcedBlindAmount:100};
 d.teams.a=[pokemon[0],pokemon[1],pokemon[2]];d.budgets.b=100;
 const f=forcedBlinds(d,s,pokemon.slice(0,4),optionKeyOf,0);
 assert(Object.values(f.bids).every(b=>b.teamId!=="a"),"Full teams must not receive forced bids");
 assert(Object.values(f.bids).filter(b=>b.teamId==="b").length===1,"Reserve every compulsory bid");
 assert(!voluntaryAllowed({...d,forcedBids:f.bids},s,"b","dex:99",100),"Cannot spend reserved money");
 const c=fixture(["a","b"]);const ff=forcedBlinds(c,{},pokemon.slice(0,3),optionKeyOf,0);
 assert(Object.values(ff.bids).map(b=>b.teamId).join(",")==="a,b,a","Clockwise rotation");
 const next=forcedBlinds(c,{},[pokemon[3]],optionKeyOf,ff.cursor);
 assert(Object.values(next.bids)[0].teamId==="b","Persist blind cursor");
 for(const [goal,pool] of Object.entries(GOAL_BOTS)){
  const cfg=resolveConfigs(pool.map(()=>({behavior1:"zufall",behavior2:"zufall",difficulty:"veryhard"})),{winGoals:[goal],allowBotDuplicates:false},[],rng);
  assert(new Set(cfg.map(x=>x.behavior1)).size===8,"Unique primary "+goal);
  const built=E.buildBots({botConfigs:cfg,startTeamIndex:0});
  assert(built.every((b,i)=>b.behavior1===cfg[i].behavior1),"Runtime bot names must preserve strategy identity "+goal);
  assert(cfg.every(x=>x.behavior2==="none"),"No duplicate secondaries "+goal);
  const out=resolveConfigs([{behavior1:pool[0],behavior2:"none",difficulty:"veryhard"}],{winGoals:[goal]},[],rng);
  assert(out[0].behavior1===pool[0],"Manual "+goal);
 }
 assert(G.draftGoals({winGoals:["count","bst"]}).length===1,"One goal");
 const rank=G.rankDraftGoal("lowBst",["a","b","c"],{a:[{dexId:1},{dexId:2}],b:[{dexId:3}],c:[{dexId:4},{dexId:5},{dexId:6}]},{"1":{total:300},"2":{total:300},"3":{total:100},"4":{total:200},"5":{total:200},"6":{total:200}},{lowBstMin:2,lowBstMax:3});
 assert(rank.winners.join(",")==="c","Rank by mean and exclude undersized team");
 // High BST sum vs. mean and strict voluntary improvements for both averages.
 const meanData={"1":{total:300,types:["grass"]},"2":{total:250,types:["bug"]},"3":{total:540,types:["normal"]},"4":{total:600,types:["dragon"]},"5":{total:300,types:["normal"]}};
 const meanDraft={teamIds:["a","b"],budgets:{a:5000,b:5000},teams:{a:Array(4).fill({dexId:1}),b:[{dexId:4}]},totalPokemon:10,auctionCountDone:5};
 const meanLow={winGoals:["lowBst"],lowBstMin:4,lowBstMax:6},meanHigh={winGoals:["bst"],bstScoring:"average"};
 assert(G.rankDraftGoal("bst",meanDraft.teamIds,meanDraft.teams,meanData,{winGoals:["bst"]}).winners[0]==="a","High BST sum");
 assert(G.rankDraftGoal("bst",meanDraft.teamIds,meanDraft.teams,meanData,meanHigh).winners[0]==="b","High BST mean");
 for(const goal of ["lowBst","bst"])for(const trait of GOAL_BOTS[goal])for(const blind of [false,true])for(const secondary of ["none",GOAL_BOTS[goal][0]]){
  const settings=goal==="lowBst"?meanLow:meanHigh,bot={teamId:"a",behavior1:trait,behavior2:secondary,difficulty:"veryhard"};
  for(const id of goal==="lowBst"?[3,5]:[2,5])assert(goalBotPlan({bot,draft:meanDraft,settings,poke:{dexId:id},data:meanData,blind,rng:()=>0}).bid===0,"No voluntary worsening or neutral average: "+trait);
 }
 assert(bstBotMayBuy(meanDraft,meanLow,"a",{dexId:2},meanData),"Low mean improves");
 assert(bstBotMayBuy(meanDraft,meanHigh,"a",{dexId:3},meanData),"High mean improves");
 assert(bstBotMayBuy(meanDraft,{...meanLow,lowBstMin:5},"a",{dexId:3},meanData),"Before minimum may buy");
 assert(!bstBotMayBuy(meanDraft,meanLow,"a",{dexId:99},meanData),"Unknown stats no bid");
 // Regression: 10,000 EUR, minimum three, first Raupy must not cost 9,800.
 const reserveData={"10":{total:195,types:["bug"]},"11":{total:300,types:["normal"]}};
 const reserveSettings={winGoals:["lowBst"],lowBstMin:3,lowBstMax:6};
 const reserveState={...fixture(),totalPokemon:24,auctionCountDone:15};
 const reservePoke={dexId:10};
 assert(P.lowBstBotBudgetCap(reserveState,reserveSettings,"a","dex:10")===4100,"First slot price ceiling");
 for(const behavior1 of GOAL_BOTS.lowBst)for(const difficulty of E.BOT_DIFFICULTIES)for(const blind of [false,true])for(const round of [0,15,23]){
  reserveState.auctionCountDone=round;
  const args={bot:{teamId:"a",behavior1,difficulty},draft:reserveState,settings:reserveSettings,poke:reservePoke,data:reserveData,blind,rng:()=>0};
  const plan=goalBotPlan(args);
  assert(!plan.bid||plan.bid<=4100&&plan.cap<=4100,"Reserve for two more purchases "+behavior1);
  assert(goalBotPlan({...args,highestBid:9700,highestTeamId:"b"}).bid===0,"Reject 9800 bid");
 }
 reserveState.teams.a=[reservePoke];reserveState.budgets.a=5900;
 assert(P.lowBstBotBudgetCap(reserveState,reserveSettings,"a","dex:10")===3600,"Second slot leaves 2300");
 reserveState.teams.a.push({dexId:11});reserveState.budgets.a=2300;
 assert(P.lowBstBotBudgetCap(reserveState,reserveSettings,"a","dex:10")===2300,"Last required slot can use remainder");
 reserveState.teams.a=[];reserveState.budgets.a=10000;
 assert(P.lowBstBotBudgetCap(reserveState,{...reserveSettings,lowBstMinEnabled:false},"a","dex:10")===10000,"Disabled minimum no extra reserve");
 assert(P.lowBstBotBudgetCap(reserveState,{winGoals:["bst"]},"a","dex:10")===10000,"Other goals unaffected");
 reserveState.forcedBids={"dex:11":{teamId:"a",optionKey:"dex:11",amount:1000}};
 assert(P.lowBstBotBudgetCap(reserveState,reserveSettings,"a","dex:10")===3700,"Reserve other forced obligations separately");
 assert(voluntaryAllowed(reserveState,reserveSettings,"a","dex:10",9000),"Human voluntary bounds unchanged");
 // Quality ceiling: high BST cannot become an expensive early filler.
 const qualityState=fixture();qualityState.totalPokemon=48;qualityState.auctionCountDone=0;
 const qualityData=Object.fromEntries([195,250,300,350,400,450,500,540,680].map((total,i)=>[1000+i,{total,types:["normal"]}]));
 const offers=Object.keys(qualityData).map(dexId=>({dexId:Number(dexId)}));
 const ceilings=offers.map(p=>P.lowBstBotOfferCap(qualityState,reserveSettings,"a",p,qualityData));
 assert(ceilings.every((cap,i)=>i===0||cap<=ceilings[i-1]),"Quality ceiling decreases with BST");
 assert(ceilings[0]===4100&&ceilings[7]<=900,"Raupy vs Relaxo early ceiling");
 for(const behavior1 of GOAL_BOTS.lowBst)for(const difficulty of E.BOT_DIFFICULTIES)for(const blind of [false,true])for(const round of [0,20,47]){
  qualityState.auctionCountDone=round;
  for(const poke of offers){
   const plan=goalBotPlan({bot:{teamId:"a",behavior1,difficulty},draft:qualityState,settings:reserveSettings,poke,data:qualityData,blind,rng:()=>0});
   assert(!plan.bid||plan.bid<=plan.cap&&plan.cap<=P.lowBstBotOfferCap(qualityState,reserveSettings,"a",poke,qualityData),"All personalities respect quality ceiling");
  }
 }
 qualityState.teams.a=[offers[0],offers[1],offers[2]];
 assert(P.lowBstBotOfferCap(qualityState,reserveSettings,"a",offers[7],qualityData)===0,"No worsening after qualification");
 assert(P.lowBstBotOfferCap(qualityState,reserveSettings,"a",offers[1],qualityData)===0,"No neutral or worsening purchase");
 assert(P.lowBstBotOfferCap(qualityState,reserveSettings,"a",offers[0],qualityData)>0,"Improving purchase allowed");
 qualityState.teams.a=[offers[0],offers[1]];
 assert(P.lowBstBotOfferCap(qualityState,reserveSettings,"a",offers[7],qualityData)===10000,"Last missing slot last round exception");
 qualityState.teams.a=[];qualityState.auctionCountDone=0;
 assert(P.lowBstBotOfferCap(qualityState,{winGoals:["bst"]},"a",offers[7],qualityData)===10000,"Other goals unaffected by quality ceiling");



 const uncapped={winGoals:["lowBst"],lowBstMinEnabled:false,lowBstMaxEnabled:false};
 assert(lowLimits(uncapped).min===1&&teamCap(uncapped)===Infinity,"Both limits disabled");
 assert(lowLimits({...uncapped,lowBstMaxEnabled:true}).max===6,"Only max enabled");
 assert(lowLimits({...uncapped,lowBstMinEnabled:true}).min===4,"Only min enabled");
 const limited=fixture(["a","b"]);limited.teams.a=Array(6).fill(pokemon[0]);
 assert(eligibleToBid(limited,uncapped,"a"),"Uncapped team may bid");
 assert(!eligibleToBid(limited,{winGoals:["lowBst"]},"a"),"Default max enforced");
 const rOff=G.rankDraftGoal("lowBst",["a","b"],{a:[pokemon[0]],b:[]},data,uncapped);
 assert(rOff.winners[0]==="a"&&!rOff.rows.find(r=>r.tid==="b").eligible,"Empty team excluded without min");
 const preset=applyBotPreset([{id:"bot:1",difficulty:"easy",name:"A"}],{difficulty:"veryhard",behavior1:"zufall",behavior2:"zufall"});
 assert(preset[0].id==="bot:1"&&preset[0].name==="A"&&preset[0].behavior2==="zufall","Bulk preset preserves identity");
 assert(applyBotPreset(preset,{difficulty:"hard"})[0].behavior2==="none","Secondary requires very hard");
 for(const behavior of E.BOT_BEHAVIORS.filter(x=>!["none","zufall"].includes(x))){
  for(let n=0;n<100;n++){
   const budget=100+Math.floor(rng()*100)*100,hb=Math.floor(rng()*100)*100,left=1+Math.floor(rng()*48);
   const v=E.decideBotBid({bot:{teamId:"a",behavior1:behavior,difficulty:"veryhard",reserveBias:.5},myBudget:budget,highestBid:hb,highestTeamId:"b",picksLeft:left,totalRounds:48,activeTeamCount:8,avgPrice:900,evoMaxTotal:450,specialFlags:{},rng});
   assert(v==null||v===0||v<=budget&&v>=hb+100&&v%100===0,"Classic invalid bid "+behavior);
  }
 }
 // Multiple forced bids, voluntary replacements and reserve limits.
 const multi=fixture(["a","b"]);multi.budgets.a=300;multi.budgets.b=200;
 const mf=forcedBlinds(multi,s,pokemon.slice(0,5),optionKeyOf,0);multi.forcedBids=mf.bids;
 assert(Object.values(mf.bids).length===5,"Multi must cover all affordable options");
 assert(voluntaryAllowed(multi,s,"a","dex:1",100),"Can match own obligation");
 assert(!voluntaryAllowed(multi,s,"a","dex:1",200),"Cannot overspend other forced bids");
 assert(!voluntaryAllowed(multi,s,"a","dex:99",100),"Cannot exceed roster cap");
 const boundsDraft={teamIds:["a","b"],budgets:{a:1000,b:1000},teams:{a:[],b:[]},forcedBids:{"dex:1":{teamId:"a",optionKey:"dex:1",amount:300},"dex:2":{teamId:"a",optionKey:"dex:2",amount:500}}};
 const bounds=[voluntaryBounds(boundsDraft,{},"a","dex:1"),voluntaryBounds(boundsDraft,{},"a","dex:3"),voluntaryBounds(boundsDraft,{winGoals:["lowBst"],lowBstMin:1,lowBstMax:2},"a","dex:3")];
 assert(bounds[0].min===300&&bounds[0].max===500,"Upgrade respects other reserved blind");
 assert(bounds[1].min===100&&bounds[1].max===200,"All-in uses only unreserved budget");
 assert(bounds[2].max===0,"No unreserved team slot");
 for(const [goal,pool] of Object.entries(GOAL_BOTS)){
  for(const name of pool){
   const state=fixture(["a","b"]);state.budgets.a=500;
   const settings={winGoals:[goal],auctionMode:"blind_multi",lowBstMin:2,lowBstMax:3,forcedBlindAmount:100};
   state.forcedBids=forcedBlinds(state,settings,pokemon.slice(0,4),optionKeyOf,0).bids;
   for(const poke of pokemon.slice(0,4)){
    const plan=goalBotPlan({bot:{teamId:"a",behavior1:name,difficulty:"veryhard"},draft:state,settings,poke,data,blind:true,rng});
    assert(!plan.bid||voluntaryAllowed(state,settings,"a",optionKeyOf(poke),plan.bid),"Invalid blind bot bid "+goal+" "+name);
   }
  }
 }
 const simulations={};
 for(const [goal,pool] of Object.entries(GOAL_BOTS)){
  const stats=pool.map(name=>({name,wins:0,rest:0,disqualified:0,buys:0}));
  for(let run=0;run<iterations;run++){
   const ds=fixture(),settings={winGoals:[goal],lowBstMin:4,lowBstMax:6,forcedBlindAmount:100};
   let cursor=Math.floor(rng()*ids.length);
   for(let round=0;round<ds.totalPokemon;round++){
    ds.auctionCountDone=round;
    const p=pokemon[Math.floor(rng()*pokemon.length)];
    const forced=forcedBlinds(ds,settings,[p],optionKeyOf,cursor);cursor=forced.cursor;ds.forcedBids=forced.bids;
    const initial=Object.values(forced.bids)[0];if(!initial)break;
    let highestBid=initial.amount,highestTeamId=initial.teamId;
    for(let k=0;k<200;k++){
     const candidates=[];
     for(let i=0;i<ids.length;i++){
      const plan=goalBotPlan({bot:{teamId:ids[i],behavior1:pool[i],difficulty:"veryhard"},draft:ds,settings,poke:p,data,highestBid,highestTeamId,rng});
      const bid=plan.bid;
      assert(!bid||bid%100===0&&bid<=ds.budgets[ids[i]]&&bid>=highestBid+100&&eligibleToBid(ds,settings,ids[i]),"Invalid goal bid "+goal+" "+pool[i]);
      if(bid)candidates.push({tid:ids[i],bid});
     }
     if(!candidates.length)break;
     const best=candidates[Math.floor(rng()*candidates.length)];
     highestBid=best.bid;highestTeamId=best.tid;
    }
    ds.budgets[highestTeamId]-=highestBid;ds.teams[highestTeamId].push(p);
    assert(ds.budgets[highestTeamId]>=0,"Negative budget");
    assert(goal!=="lowBst"||ds.teams[highestTeamId].length<=6,"Team cap");
   }
   const result=G.rankDraftGoal(goal,ids,ds.teams,data,settings);
   for(let i=0;i<ids.length;i++){
    const row=result.rows.find(x=>x.tid===ids[i]);stats[i].wins+=result.winners.includes(ids[i])?1/result.winners.length:0;
    stats[i].rest+=ds.budgets[ids[i]];stats[i].buys+=ds.teams[ids[i]].length;stats[i].disqualified+=row.eligible?0:1;
   }
  }
  simulations[goal]=stats.map(x=>({name:x.name,winPct:Math.round(x.wins/iterations*1000)/10,rest:Math.round(x.rest/iterations),buys:Math.round(x.buys/iterations*10)/10,disqualified:x.disqualified}));
 }
 return {assertions,iterationsPerGoal:iterations,simulations};
}
