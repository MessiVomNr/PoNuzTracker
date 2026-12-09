export async function runBidStyleTests(B,P,E,Q){
 let assertions=0,combinations=0,drafts=0,seed=47;
 const assert=(v,m)=>{if(!v)throw Error(m);assertions++};
 const rng=()=>{seed=(Math.imul(seed,1664525)+1013904223)>>>0;return seed/4294967296};
 const styles=Object.keys(B.BID_STYLES),goals=["classic",...Object.keys(P.GOAL_BOTS)],modes=["classic","blind_single","blind_multi"];
 const pool=Array.from({length:60},(_,i)=>({dexId:i+1,name:"Test "+(i+1),formKey:null}));
 const data=Object.fromEntries(pool.map((p,i)=>[p.dexId,{total:180+(i*37)%480,types:[["fire","water","grass","normal","ice"][i%5]]}]));
 const d={teamIds:["a","b"],budgets:{a:5000,b:5000},teams:{a:[pool[0]],b:[pool[1]]},totalPokemon:12,auctionCountDone:5};
 assert(styles.length===20,"Global styles");
 const migrated=B.resolveBidStyles([{behavior1:"Power-Paul",behavior2:"Legenden-Leon"},{behavior1:"Massen-Moritz",behavior2:"zufall",difficulty:"easy"}],{},()=>.4);
 assert(migrated[0].bidBehavior==="none"&&migrated[0].behavior2==="none","Legacy migration");
 assert(migrated[1].bidBehavior!=="none","All difficulties");
 assert(E.buildBots({botConfigs:migrated})[1].bidBehavior===migrated[1].bidBehavior,"Runtime style");
 for(const goal of goals)for(const tactic of P.GOAL_BOTS[goal]||E.BOT_BEHAVIORS.filter(x=>!["none","zufall"].includes(x)))for(const style of styles)for(const difficulty of E.BOT_DIFFICULTIES)for(const mode of modes){
  combinations++;
  const bot={teamId:"a",behavior1:tactic,behavior2:"none",bidBehavior:style,difficulty,rivalTeamId:"b"};
  const settings={winGoals:goal==="classic"?[]:[goal],auctionMode:mode,lowBstMin:1,lowBstMax:6},blind=mode!=="classic",hb=blind?0:100;
  const cap=goal==="classic"?E.decideBotBid({bot,myBudget:5000,highestBid:hb,highestTeamId:blind?null:"b",highestTeamBudget:5000,specialFlags:{},picksLeft:7,totalRounds:12,activeTeamCount:2,avgPrice:900,evoMaxTotal:450,remainingSec:5,returnCap:true,blind,rng}):0;
  const plan=goal==="classic"?{bid:cap||0,cap:cap||0}:P.goalBotPlan({bot,draft:d,settings,poke:pool[3],data,highestBid:hb,highestTeamId:blind?null:"b",blind,rng});
  const x=B.executeBidStyle({bot,plan,highestBid:hb,highestTeamId:blind?null:"b",blind,seconds:5,round:5,step:3,lastWinner:"b",leader:"b",rng});
  assert(!x||plan.bid&&x.bid<=Math.floor((plan.cap??plan.bid)/100)*100&&x.bid>=hb+100&&x.bid%100===0&&x.delay>=0&&x.delay<=4350,"Style ceiling "+goal+" "+style);
  if(blind&&x)assert(x.bid===plan.bid,"Blind amount");
 }
 for(const goal of [...goals,"avg"])for(const mode of modes)for(const force of [false,true]){
  const ids=["a","b","c","d"],size=mode==="blind_multi"?3:1,g=goal==="avg"?"bst":goal;
  const settings={botModelVersion:2,winGoals:g==="classic"?[]:[g],bstScoring:goal==="avg"?"average":"total",auctionMode:mode,lowBstMin:2,lowBstMax:4,forcedBlindEnabled:force,forcedBlindAmount:100,blindMultiLoserCompensation:true,secondsPerBid:5};
  const initial={teamIds:ids,budgets:Object.fromEntries(ids.map(id=>[id,5000])),teams:Object.fromEntries(ids.map(id=>[id,[]])),bots:ids.map((teamId,i)=>({teamId,behavior1:P.GOAL_BOTS[g]?.[i]||"taktiker",behavior2:"none",bidBehavior:styles[(drafts+i)%20],difficulty:"hard",rivalTeamId:ids[(i+1)%4]})),totalPokemon:12,auctionCountDone:0,currentOptions:pool.slice(0,size),poolIndex:size-1,blindCursor:0};
  const result=await Q.simulateDraft({initial,settings,data,nextOptions:async(i,banned)=>{const options=[];while(i<pool.length&&options.length<size){if(!banned.has(pool[i].dexId))options.push(pool[i]);i++;}return {options,nextIndex:i-1};},loadData:async()=>({}),keyOf:P.optionKeyOf,statsKey:p=>String(p.dexId),familyIds:id=>[id],makeTeamPokemon:(p,price)=>({...p,price}),specialFlags:()=>({}),rng});
  assert(result.simulation&&result.current===null,"Results");
  assert(result.simulationHistory.length===result.auctionCountDone,"History");
  for(const id of ids){assert(result.budgets[id]>=0,"Budget");assert(result.budgets[id]+result.teams[id].reduce((a,p)=>a+p.price,0)===5000,"Reconciliation");assert(g!=="lowBst"||result.teams[id].length<=4,"Cap");}
  const awards=result.simulationHistory.flatMap(r=>r.awards);assert(new Set(awards.map(p=>p.dexId)).size===awards.length,"Unique purchases");
  drafts++;
 }
 return {combinations,drafts,assertions};
}
