import {executeBidStyle} from "./draftBidStyles";
import {rankDraftGoal} from "./draftGoals";
// Fast bot-only draft. Uses the real filtered pool and bid/settlement engines.
import {goalOf,goalBotPlan,eligibleToBid,teamCap,forcedBlinds,voluntaryBounds,voluntaryAllowed,bstBotMayBuy} from "./draftBotPolicies";
import {settleBlindRound} from "./draftBlindSettlement";
import {decideBotBid} from "./botEngine";

export async function simulateDraft({initial,settings,data:initialData,nextOptions,loadData,keyOf,statsKey,familyIds,makeTeamPokemon,specialFlags,rng=Math.random,onProgress=()=>{}}){
 const d={...initial,lastOutbidBy:{},budgets:{...initial.budgets},teams:Object.fromEntries(initial.teamIds.map(id=>[id,[...(initial.teams[id]||[])]]))};
 const data={...initialData},banned=new Set(d.bannedDexIds||[]),history=[];
 let options=d.currentOptions||[],cursor=d.blindCursor||0;
 const blind=settings.auctionMode==="blind_single"||settings.auctionMode==="blind_multi";
 for(let round=0;round<d.totalPokemon&&options.length&&d.teamIds.some(id=>eligibleToBid(d,settings,id));round++){
  d.auctionCountDone=round;
  const missing=[...new Set(options.map(statsKey).filter(k=>!data[k]))];
  if(missing.length)Object.assign(data,await loadData(missing));
  if(goalOf(settings)!=="classic"&&goalOf(settings)!=="count"&&options.some(p=>!data[statsKey(p)]))throw Error("Pokémon-Daten fehlen. Schnellsimulation bitte erneut starten.");
  const forced=settings.forcedBlindEnabled!==false?forcedBlinds(d,settings,options,keyOf,cursor):{bids:{},cursor};
  cursor=forced.cursor;d.forcedBids=forced.bids;d.blindBids={};
  const left=Math.max(1,d.totalPokemon-round),active=d.teamIds.filter(id=>eligibleToBid(d,settings,id)).length;
  const avgPrice=Object.values(d.budgets).reduce((a,b)=>a+b,0)/Math.max(1,left*(blind?options.length:1));
  function plan(bot,p,highestBid=0,highestTeamId=null,remainingSec=1){
   if(!eligibleToBid(d,settings,bot.teamId)||(!blind&&bot.teamId===highestTeamId)||!bstBotMayBuy(d,settings,bot.teamId,p,data))return {bid:0,score:0};
   if(goalOf(settings)!=="classic")return goalBotPlan({bot,draft:d,settings,poke:p,data,highestBid,highestTeamId,blind,rng});
   const evoMaxTotal=Math.max(data[statsKey(p)]?.total||0,...familyIds(p.dexId).map(id=>data[String(id)]?.total||0));
   const bid=Number(decideBotBid({bot,returnCap:bot.bidBehavior!==undefined,myBudget:d.budgets[bot.teamId],highestBid,highestTeamId,highestTeamBudget:d.budgets[highestTeamId]||0,minBidIncrement:100,specialFlags:specialFlags(p),picksLeft:left,avgPrice,evoMaxTotal,remainingSec,myTeamSize:d.teams[bot.teamId].length,totalRounds:d.totalPokemon,activeTeamCount:active,blind,rng})||0);
   return {bid:!blind&&bot.bidBehavior!==undefined?Math.min(bid,highestBid+200):bid,cap:bid,score:evoMaxTotal};
  }
  let awards=[],compensations=[];
  if(blind){
   const shuffled=d.bots.map(bot=>({bot,order:executeBidStyle({bot,plan:{bid:100,cap:100},blind:true,seconds:settings.secondsPerBid||5,round,rng})?.delay||0,tie:rng()})).sort((a,b)=>a.order-b.order||a.tie-b.tie);
   for(const {bot} of shuffled){
    const choices=options.map(p=>{const x=plan(bot,p);const bounds=voluntaryBounds(d,settings,bot.teamId,keyOf(p));return {...x,p,bid:Math.min(x.bid,bounds.max)};}).filter(x=>x.bid>0&&voluntaryAllowed(d,settings,bot.teamId,keyOf(x.p),x.bid)).sort((a,b)=>b.score-a.score||b.bid-a.bid);
    const x=choices[0];if(x)d.blindBids[bot.teamId]={teamId:bot.teamId,optionKey:keyOf(x.p),amount:x.bid,updatedAtMs:Object.keys(d.blindBids).length+1};
   }
   const result=settleBlindRound({draft:d,settings,options,optionKeyOf:keyOf,eligibleToBid,voluntaryAllowed,teamCap,compensation:settings.auctionMode==="blind_multi"&&!!settings.blindMultiLoserCompensation,rng});
   awards=result.winners;compensations=result.compensations;
  }else{
   const p=options[0],opening=forced.bids[keyOf(p)];let highestBid=opening?.amount||0,highestTeamId=opening?.teamId||null;
   const maxSteps=Math.floor(Math.max(0,...Object.values(d.budgets))/100)+1;
   const leader=goalOf(settings)==="classic"?[...d.teamIds].sort((a,b)=>d.teams[b].length-d.teams[a].length)[0]:rankDraftGoal(goalOf(settings),d.teamIds,d.teams,data,settings).winners[0]||[...d.teamIds].sort((a,b)=>d.teams[b].length-d.teams[a].length)[0];
   for(let k=0;k<maxSteps;k++){
    const candidates=d.bots.map(bot=>{const x=plan(bot,p,highestBid,highestTeamId);const execution=executeBidStyle({bot,plan:x,highestBid,highestTeamId,seconds:settings.secondsPerBid||5,round,step:k,lastWinner:d.lastOutbidBy?.[bot.teamId],leader,rng});return execution?{teamId:bot.teamId,...execution,tie:rng()}:null;}).filter(x=>x&&x.bid>=highestBid+100&&x.bid%100===0&&x.bid<=d.budgets[x.teamId]);
    if(!candidates.length){if(!highestTeamId&&settings.botModelVersion!==2&&goalOf(settings)==="classic"){const available=d.bots.filter(bot=>eligibleToBid(d,settings,bot.teamId));if(available.length){highestTeamId=available[Math.floor(rng()*available.length)].teamId;highestBid=100;}}break;}
    const x=candidates.sort((a,b)=>a.delay-b.delay||a.tie-b.tie)[0];if(highestTeamId)d.lastOutbidBy[highestTeamId]=x.teamId;highestTeamId=x.teamId;highestBid=x.bid;
   }
   if(highestTeamId)awards=[{teamId:highestTeamId,price:highestBid,poke:p,optionKey:keyOf(p)}];
  }
  for(const a of [...awards,...compensations]){
   if(a.price>d.budgets[a.teamId]||d.teams[a.teamId].length>=teamCap(settings))throw Error("Ungültige simulierte Vergabe.");
   d.budgets[a.teamId]-=a.price;d.teams[a.teamId].push(makeTeamPokemon(a.poke,a.price));
   for(const id of familyIds(a.poke.dexId))banned.add(id);
  }
  history.push({round:round+1,offers:options.length,awards:[...awards.map(a=>({...makeTeamPokemon(a.poke,a.price),teamId:a.teamId,forced:forced.bids[keyOf(a.poke)]?.teamId===a.teamId&&forced.bids[keyOf(a.poke)]?.amount===a.price,compensation:false})),...compensations.map(a=>({...makeTeamPokemon(a.poke,a.price),teamId:a.teamId,forced:false,compensation:true}))]});
  d.lastWinnerTeamId=awards[0]?.teamId||null;d.auctionCountDone=round+1;onProgress(d.auctionCountDone,d.totalPokemon);
  if(d.auctionCountDone>=d.totalPokemon||!d.teamIds.some(id=>eligibleToBid(d,settings,id)))break;
  const next=await nextOptions(d.poolIndex+1,banned);options=next.options||[];d.poolIndex=next.nextIndex;
  // Yield occasionally so progress and cancellation controls render.
  if(round%4===0)await new Promise(resolve=>setTimeout(resolve,0));
 }
 return {...d,simulation:true,simulationHistory:history,bannedDexIds:[...banned],blindCursor:cursor,current:null,currentOptions:[],blindBids:{},forcedBids:{},blindReveal:null,hasStarted:false,highestBid:0,highestTeamId:null};
}
