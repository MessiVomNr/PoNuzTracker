export async function runBidStyleTests(B,P,E,Q){
 let assertions=0,combinations=0,drafts=0,seed=47;
 const assert=(v,m)=>{if(!v)throw Error(m);assertions++};
 const rng=()=>{seed=(Math.imul(seed,1664525)+1013904223)>>>0;return seed/4294967296};
 const timings=Object.keys(B.BID_TIMINGS),increments=Object.keys(B.BID_INCREMENTS),goals=["classic",...Object.keys(P.GOAL_BOTS)],modes=["classic","blind_single","blind_multi"];
 const pool=Array.from({length:60},(_,i)=>({dexId:i+1,name:"Test "+(i+1),formKey:null}));
 const data=Object.fromEntries(pool.map((p,i)=>[p.dexId,{total:180+(i*37)%480,types:[["fire","water","grass","normal","ice"][i%5]]}]));
 const d={teamIds:["a","b"],budgets:{a:5000,b:5000},teams:{a:[pool[0]],b:[pool[1]]},totalPokemon:12,auctionCountDone:5};
 assert(timings.length===15&&increments.length===8,"Separate style axes");
 const legacy=B.migrateBidAxes({bidBehavior:"shadow"});assert(legacy.bidTiming==="shadow"&&legacy.bidIncrement==="minimal","Shadow migration");
 const oldCalm=B.migrateBidAxes({bidBehavior:"calm"});assert(oldCalm.bidTiming==="calm"&&oldCalm.bidIncrement==="moderate","Calm migration");
 assert(B.migrateBidAxes({bidBehavior:"jump"}).bidTiming==="none","Amount only migration");
 assert(B.migrateBidAxes({bidBehavior:"sniper"}).bidIncrement==="none","Time only migration");
 const random=B.resolveBidStyles([{bidTiming:"zufall",bidIncrement:"zufall"},{bidTiming:"zufall",bidIncrement:"zufall"}],{allowedBidTimings:["sniper","blitz"],allowedBidIncrements:["minimal","jump"],allowBidTimingDuplicates:false,allowBidIncrementDuplicates:false},()=>0);
 assert(random[0].bidTiming!==random[1].bidTiming&&random[0].bidIncrement!==random[1].bidIncrement,"Independent unique pools");
 const p={bid:300,cap:1500};const execute=(bidTiming,bidIncrement,blind=false)=>B.executeBidStyle({bot:{bidTiming,bidIncrement},plan:p,highestBid:100,seconds:5,blind,rng:()=>.42});
 assert(execute("blitz","minimal").bid===execute("sniper","minimal").bid,"Timing cannot change amount");
 assert(execute("sniper","minimal").delay===execute("sniper","jump").delay,"Increment cannot change delay");
 assert(execute("sniper","minimal").bid<execute("sniper","jump").bid,"Independent increment");
 assert(execute("blitz","minimal").delay<execute("sniper","minimal").delay,"Independent timing");
 assert(execute("sniper","minimal",true).bid===execute("sniper","jump",true).bid,"Blind increments ignored");
 const migrated=B.resolveBidStyles([{behavior1:"Power-Paul",behavior2:"Legenden-Leon"},{behavior1:"Massen-Moritz",behavior2:"zufall",difficulty:"easy"}],{},()=>.4);
 assert(migrated[0].bidBehavior==="none"&&migrated[0].behavior2==="none","Legacy migration");
 assert(migrated[1].bidBehavior!=="none","All difficulties");
 const built=E.buildBots({botConfigs:migrated})[1];assert(built.bidTiming===migrated[1].bidTiming&&built.bidIncrement===migrated[1].bidIncrement,"Runtime axes");
 for(const goal of goals)for(const tactic of P.GOAL_BOTS[goal]||E.BOT_BEHAVIORS.filter(x=>!["none","zufall"].includes(x)))for(const bidTiming of timings)for(const bidIncrement of increments)for(const difficulty of E.BOT_DIFFICULTIES)for(const mode of modes){
  combinations++;
  const bot={teamId:"a",behavior1:tactic,behavior2:"none",bidBehavior:bidTiming,bidTiming,bidIncrement,difficulty,rivalTeamId:"b"};
  const settings={winGoals:goal==="classic"?[]:[goal],auctionMode:mode,lowBstMin:1,lowBstMax:6},blind=mode!=="classic",hb=blind?0:100;
  const cap=goal==="classic"?E.decideBotBid({bot,myBudget:5000,highestBid:hb,highestTeamId:blind?null:"b",highestTeamBudget:5000,specialFlags:{},picksLeft:7,totalRounds:12,activeTeamCount:2,avgPrice:900,evoMaxTotal:450,remainingSec:5,returnCap:true,blind,rng}):0;
  const plan=goal==="classic"?{bid:cap||0,cap:cap||0}:P.goalBotPlan({bot,draft:d,settings,poke:pool[3],data,highestBid:hb,highestTeamId:blind?null:"b",blind,rng});
  const x=B.executeBidStyle({bot,plan,highestBid:hb,highestTeamId:blind?null:"b",blind,seconds:5,round:5,step:3,lastWinner:"b",leader:"b",rng});
  assert(!x||plan.bid&&x.bid<=Math.floor((plan.cap??plan.bid)/100)*100&&x.bid>=hb+100&&x.bid%100===0&&x.delay>=0&&x.delay<=4350,"Style ceiling "+goal+" "+bidTiming+" "+bidIncrement);
  if(blind&&x)assert(x.bid===plan.bid,"Blind amount");
 }
 for(const goal of [...goals,"avg"])for(const mode of modes)for(const force of [false,true]){
  const ids=["a","b","c","d"],size=mode==="blind_multi"?3:1,g=goal==="avg"?"bst":goal;
  const settings={botModelVersion:2,winGoals:g==="classic"?[]:[g],bstScoring:goal==="avg"?"average":"total",auctionMode:mode,lowBstMin:2,lowBstMax:4,forcedBlindEnabled:force,forcedBlindAmount:100,blindMultiLoserCompensation:true,secondsPerBid:5};
  const initial={teamIds:ids,budgets:Object.fromEntries(ids.map(id=>[id,5000])),teams:Object.fromEntries(ids.map(id=>[id,[]])),bots:ids.map((teamId,i)=>({teamId,behavior1:P.GOAL_BOTS[g]?.[i]||"taktiker",behavior2:"none",bidBehavior:timings[(drafts+i)%timings.length],bidTiming:timings[(drafts+i)%timings.length],bidIncrement:increments[(drafts+i)%increments.length],difficulty:"hard",rivalTeamId:ids[(i+1)%4]})),totalPokemon:12,auctionCountDone:0,currentOptions:pool.slice(0,size),poolIndex:size-1,blindCursor:0};
  const result=await Q.simulateDraft({initial,settings,data,nextOptions:async(i,banned)=>{const options=[];while(i<pool.length&&options.length<size){if(!banned.has(pool[i].dexId))options.push(pool[i]);i++;}return {options,nextIndex:i-1};},loadData:async()=>({}),keyOf:P.optionKeyOf,statsKey:p=>String(p.dexId),familyIds:id=>[id],makeTeamPokemon:(p,price)=>({...p,price}),specialFlags:()=>({}),rng});
  assert(result.simulation&&result.current===null,"Results");
  assert(result.simulationHistory.length===result.auctionCountDone,"History");
  for(const id of ids){assert(result.budgets[id]>=0,"Budget");assert(result.budgets[id]+result.teams[id].reduce((a,p)=>a+p.price,0)===5000,"Reconciliation");assert(g!=="lowBst"||result.teams[id].length<=4,"Cap");}
  const awards=result.simulationHistory.flatMap(r=>r.awards);assert(new Set(awards.map(p=>p.dexId)).size===awards.length,"Unique purchases");
  drafts++;
 }
 return {combinations,drafts,assertions};
}
