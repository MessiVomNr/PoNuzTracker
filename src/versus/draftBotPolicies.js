// Shared draft rules and goal-specific bot policies. No access to hidden bids or pool order.
export const GOAL_BOTS = {
 bst:["Power-Paul","Effizienz-Erik","Rechen-Ralf","Legenden-Leon","Massen-Moritz","Comeback-Carlo","Blockade-Boris","Gedulds-Günther"],
 lowBst:["Mini-Michi","Low-Lukas","Warte-Walter","Sicherungs-Simon","All-in-Achim","Risiko-Rico","Statistik-Stefan","Duell-Dennis"],
 count:["Mengen-Manni","Schnäppchen-Susi","Hamster-Harry","Knauser-Karl","Endspurt-Emil","Konkurrenz-Kevin","Preisdrücker-Peter","Vorsprung-Vera"],
 sameType:["Mono-Marvin","Flex-Felix","Doppel-Dieter","Typen-Torsten","Sturkopf-Sascha","Wechsel-Willi","Mono-Maren","Sabotage-Silke"],
 diverseTypes:["Vielfalt-Viktor","Exoten-Egon","Combo-Conny","Lücken-Lars","Spar-Sarah","Blockade-Benni","Planungs-Pia","Sprint-Sven"]
};
export const goalOf=s=> (s?.winGoals?.[0] || (s?.winCondition==="bst"?"bst":"classic"));
export const highBstAverage=s=>goalOf(s)==="bst"&&s?.bstScoring==="average";
const clamp=(v,a,b)=>Math.max(a,Math.min(b,v));
export function lowLimits(s){
 const minEnabled=s?.lowBstMinEnabled!==false,maxEnabled=s?.lowBstMaxEnabled!==false;
 const min=minEnabled?clamp(Math.trunc(Number(s?.lowBstMin)||4),1,30):1;
 return {min,max:maxEnabled?clamp(Math.trunc(Number(s?.lowBstMax)||6),min,30):Infinity,minEnabled,maxEnabled};
}
export const teamCap=s=>goalOf(s)==="lowBst"?lowLimits(s).max:Infinity;
export const eligibleToBid=(d,s,tid)=>Number(d?.budgets?.[tid]||0)>=100&&(d?.teams?.[tid]||[]).length<teamCap(s);
export const blindAmount=s=>Math.max(100,Math.floor((Number(s?.forcedBlindAmount)||100)/100)*100);
export function forcedBlinds(d,s,options,keyOf,start=0){
 const ids=d.teamIds||[],bids={},reserved={},slots={};let cursor=start;
 if(!ids.length)return {bids,cursor};
 for(const p of options){
  for(let i=0;i<ids.length;i++){
   const tid=ids[cursor%ids.length];cursor++;
   const available=Number(d.budgets?.[tid]||0)-(reserved[tid]||0);
   if(available<100||(d.teams?.[tid]||[]).length+(slots[tid]||0)>=teamCap(s))continue;
   const amount=Math.min(blindAmount(s),Math.floor(available/100)*100);
   const optionKey=keyOf(p);
   bids[optionKey]={teamId:tid,optionKey,amount,updatedAtMs:0,forced:true};
   reserved[tid]=(reserved[tid]||0)+amount;slots[tid]=(slots[tid]||0)+1;break;
  }
 }
 return {bids,cursor};
}
// The same bounds drive the controls, bots and transaction validation.
export function voluntaryBounds(d,s,tid,key){
 if(!eligibleToBid(d,s,tid))return {min:100,max:0};
 const obligations=Object.values(d.forcedBids||{}).filter(b=>b.teamId===tid&&b.optionKey!==key);
 const min=Math.max(100,Number(d.forcedBids?.[key]?.teamId===tid?d.forcedBids[key].amount:0));
 const max=(d.teams?.[tid]||[]).length+obligations.length>=teamCap(s)?0:Math.floor((Number(d.budgets?.[tid]||0)-obligations.reduce((a,b)=>a+b.amount,0))/100)*100;
 return {min,max:Math.max(0,max)};
}
export function voluntaryAllowed(d,s,tid,key,amount){
 const {min,max}=voluntaryBounds(d,s,tid,key);
 return Number.isFinite(amount)&&amount%100===0&&amount>=min&&amount<=max;
}
// Keep meaningful buying power for every still-required roster slot.
// Only applies to voluntary bot purchases, not humans or compulsory blinds.
export function lowBstBotBudgetCap(d,s,tid,key){
 const bounds=voluntaryBounds(d,s,tid,key);
 if(goalOf(s)!=="lowBst")return bounds.max;
 const missing=Math.max(0,lowLimits(s).min-(d.teams?.[tid]||[]).length);
 if(missing<=1)return bounds.max;
 // Other forced bids may be outbid, so do not assume they fill the missing slots.
 const budget=bounds.max;
 const hardReserve=Math.max(0,missing-1)*100;
 return Math.max(0,Math.floor(Math.min(budget-hardReserve,budget/missing*1.25)/100)*100);
}
export function behaviorPool(s,classic){
 const pool=GOAL_BOTS[goalOf(s)]||classic.filter(x=>x!=="none"&&x!=="zufall");
 return Array.isArray(s?.allowedBotBehaviors)?pool.filter(x=>s.allowedBotBehaviors.includes(x)):pool;
}
export function resolveConfigs(configs,s,classic,rng=Math.random){
 const pool=behaviorPool(s,classic),duplicates=s?.allowBotDuplicates!==false,used=new Set();
 const pick=(excluded=[])=>{
  const available=pool.filter(x=>!excluded.includes(x)&&(duplicates||!used.has(x)));
  if(!available.length)return "none";
  const x=available[Math.floor(rng()*available.length)];used.add(x);return x;
 };
 // Reserve explicit primary selections first so random bots cannot steal them.
 if(!duplicates)for(const c of configs){if(pool.includes(c.behavior1)){if(used.has(c.behavior1))throw Error("Doppelte Bot-Persönlichkeit: "+c.behavior1);used.add(c.behavior1);}}
 const primary=configs.map(c=>{
  const b1=pool.includes(c.behavior1)?c.behavior1:c.behavior1==="none"?"none":pick();
  if(b1==="none"&&c.behavior1!=="none")throw Error("Zu wenige erlaubte Bot-Persönlichkeiten.");
  return {...c,behavior1:b1};
 });
 return primary.map(c=>{
  let b2="none";
  if(c.difficulty==="veryhard"&&c.behavior2!=="none"){
   const available=pool.filter(x=>x!==c.behavior1&&(duplicates||!used.has(x)));
   if(c.behavior2!=="zufall"&&available.includes(c.behavior2))b2=c.behavior2;
   else if(c.behavior2==="zufall"||!pool.includes(c.behavior2))b2=available[Math.floor(rng()*available.length)]||"none";
   else if(!duplicates)throw Error("Doppelte Bot-Persönlichkeit: "+c.behavior2);
   if(b2!=="none")used.add(b2);
  }
  return {...c,behavior2:b2};
 });
}
export const optionKeyOf=p=>p?.formKey?"mega:"+p.formKey:"dex:"+String(Number(p?.dexId)||0);
export const pokemonKey=p=>p?.formKey||String(Number(p?.dexId)||0);
const info=(p,data)=>data?.[pokemonKey(p)]||null;
const counts=(team,data)=>{
 const m={};for(const p of team)for(const t of info(p,data)?.types||[])m[t]=(m[t]||0)+1;return m;
};
const totals=(team,data)=>team.reduce((a,p)=>a+(info(p,data)?.total||0),0);
export function bstBotMayBuy(d,s,tid,poke,data){
 const goal=goalOf(s);if(goal!=="lowBst"&&!highBstAverage(s))return true;
 const team=d.teams?.[tid]||[],p=info(poke,data);
 if(!Number.isFinite(p?.total)||team.some(x=>!Number.isFinite(info(x,data)?.total)))return false;
 if(!team.length||goal==="lowBst"&&team.length<lowLimits(s).min)return true;
 const sum=totals(team,data);return goal==="lowBst"?p.total*team.length<sum:p.total*team.length>sum;
}
// Low BST is the actual goal. A separate quality ceiling prevents qualification
// pressure, aggressive personalities or jump bids from making strong Pokémon expensive.
function lowBstQuality(bst){
 const points=[[180,1],[250,1],[300,.76],[350,.48],[400,.25],[450,.12],[500,.045],[550,.02],[800,.01]];
 for(let i=1;i<points.length;i++){
  const [x,y]=points[i],[a,b]=points[i-1];
  if(bst<=x)return b+(y-b)*clamp((bst-a)/(x-a),0,1);
 }
 return .01;
}
function lowBstPressure(d,s,tid){
 const min=lowLimits(s).min,missing=Math.max(0,min-(d.teams?.[tid]||[]).length);
 const total=Math.max(1,Number(d.totalPokemon||s.totalPokemon||1));
 const left=Math.max(1,total-Number(d.auctionCountDone||0));
 const offers=left*(s.auctionMode==="blind_multi"?Math.max(1,Number(s.blindMultiCount||3)):1);
 const demand=(d.teamIds||[]).reduce((sum,id)=>sum+Math.max(0,min-(d.teams?.[id]||[]).length),0);
 const progress=clamp(1-left/total,0,1),scarcity=clamp(demand/offers,0,1);
 return {missing,left,scarcity,pressure:missing?clamp((progress-.25)/.75,0,1)*scarcity:0};
}
export function lowBstBotOfferCap(d,s,tid,poke,data){
 const max=lowBstBotBudgetCap(d,s,tid,optionKeyOf(poke));
 if(goalOf(s)!=="lowBst")return max;
 if(!bstBotMayBuy(d,s,tid,poke,data))return 0;
 const {missing,left,pressure,scarcity}=lowBstPressure(d,s,tid);
 const bst=info(poke,data).total,quality=lowBstQuality(bst);
 const team=d.teams?.[tid]||[];
 const gain=team.length?(totals(team,data)/team.length-bst)/(team.length+1):0;
 // Cheap fillers can become more valuable when remaining offers are scarce.
 // Qualified teams must also price the actual change of their average.
 const fraction=missing?quality+(1-quality)*Math.max(pressure*.8,scarcity*.35):Math.min(quality,clamp(gain/100,0,1));
 // The final available round is an explicit exception for the last missing slot.
 if(missing===1&&left===1)return max;
 return Math.min(max,Math.max(100,Math.floor(max*fraction/100)*100));
}
const bestType=m=>Math.max(0,...Object.values(m));
const PROFILE=[
 // price multiplier, early preference, step fraction, patience
 [1.50,1.10,.23,.90],[.83,1,.04,.65],[1.08,1,.10,.85],[1.6,.68,.28,.7],
 [.76,1.2,.06,.85],[1.25,.78,.15,.85],[1.3,1,.13,.8],[.9,.45,.06,.55]
];
const PROFILES={
 bst:PROFILE,
 lowBst:[[1.2,1,.07,.8],[1.5,1,.2,.9],[.95,.45,.05,.5],[.9,1.35,.06,.95],[1.7,1,.35,.9],[1.25,.45,.15,.45],[1,1,.08,.8],[1.3,1,.14,.85]],
 count:[[.85,1.1,.04,.95],[.6,1,.02,.75],[1.1,1.4,.07,.95],[.7,1,.03,.8],[.8,.35,.04,.6],[1.15,.85,.08,.9],[.8,1,.04,.85],[1,1,.06,.9]],
 sameType:[[1.2,1,.1,.9],[1,1.1,.06,.8],[1.15,1,.1,.85],[.95,1,.05,.8],[1.55,1,.2,.95],[1.05,.9,.09,.8],[.7,1,.03,.8],[1.3,1,.13,.85]],
 diverseTypes:[[1.1,1,.08,.85],[1.35,.7,.15,.8],[1.4,1,.18,.9],[1.1,.85,.1,.85],[.7,1,.03,.8],[1.25,1,.12,.8],[1.05,.9,.07,.8],[1.25,1.4,.13,.95]]
};
function singleGoalBotPlan({bot,draft:d,settings:s,poke,data,highestBid=0,highestTeamId=null,blind=false,rng=Math.random}){
 const goal=goalOf(s),pool=GOAL_BOTS[goal],tid=bot.teamId;
 if(!pool||!eligibleToBid(d,s,tid)||(!blind&&highestTeamId===tid))return {bid:0,score:0,reason:"Nicht berechtigt"};
 const team=d.teams?.[tid]||[],obligations=blind?Object.values(d.forcedBids||{}).filter(b=>b.teamId===tid&&b.optionKey!==optionKeyOf(poke)):[],budget=Number(d.budgets?.[tid]||0)-obligations.reduce((a,b)=>a+b.amount,0),p=info(poke,data);
 if(budget<100||team.length+obligations.length>=teamCap(s))return {bid:0,score:0,reason:"Budget oder Teamplätze reserviert"};
 const remaining=Math.max(1,Number(d.totalPokemon||s.totalPokemon||1)-Number(d.auctionCountDone||0));
 const progress=clamp(1-remaining/Math.max(1,Number(d.totalPokemon||s.totalPokemon||1)),0,1);
 const competitors=(d.teamIds||[]).filter(x=>x!==tid).map(x=>d.teams?.[x]||[]);
 const market=Math.max(100,Object.values(d.budgets||{}).reduce((a,b)=>a+Number(b||0),0)/Math.max(1,remaining*(blind&&s.auctionMode==="blind_multi"?Number(s.blindMultiCount||3):1)));
 const expected=Math.max(1,remaining*(blind&&s.auctionMode==='blind_multi'?Math.max(1,Math.min(Number(s.blindMultiCount||3),(d.teamIds||[]).length)):1)/Math.max(1,(d.teamIds||[]).filter(x=>eligibleToBid(d,s,x)).length));
 const own=counts(team,data),types=p?.types||[],fresh=types.filter(t=>!own[t]).length;
 const ownTotal=totals(team,data),oppTotal=Math.max(0,...competitors.map(t=>totals(t,data)));
 const oppCount=Math.max(0,...competitors.map(t=>t.length));
 const oppMono=Math.max(0,...competitors.map(t=>bestType(counts(t,data))));
 const oppDiverse=Math.max(0,...competitors.map(t=>Object.keys(counts(t,data)).length));
 const ix=pool.indexOf(bot.behavior1),second=pool.indexOf(bot.behavior2),i=ix<0?2:ix;
 const a=PROFILES[goal][i],b=second>=0?PROFILES[goal][second]:a;
 const profile=a.map((v,k)=>(v*2+b[k])/3);
 let score=0,urgency=1,reserve=0,reason="";
 if(goal!=="count"&&(!p||team.some(x=>!info(x,data))))return {bid:0,score:0,reason:"Pokémon-Daten fehlen"};
 if(!bstBotMayBuy(d,s,tid,poke,data))return {bid:0,score:0,reason:"Kauf verbessert den BST-Durchschnitt nicht"};
 if(goal==="bst"){
  const average=highBstAverage(s),ownAvg=team.length?ownTotal/team.length:0;
  score=average?clamp((p.total-350)/160,.05,2.4):p.total/450;
  if(average&&team.length)score*=clamp((p.total-ownAvg)/80,.18,2);
  if(i===0)score*=clamp(Math.pow(p.total/450,.18),.8,1.08);
  if(i===1||i===4)score*=.94+Math.min(1.2,market/Math.max(100,highestBid+100))*.12;
  if(i===2||i===5){const gap=average?Math.max(0,...competitors.filter(t=>t.length&&t.every(x=>info(x,data))).map(t=>totals(t,data)/t.length))-ownAvg:oppTotal-ownTotal;urgency+=clamp(gap/(average?250:2200),0,.20)*progress;}
  if(i===3)score*=p.total>=580?1.05:.94+progress*.06;
  if(i===6&&highestTeamId){const rivalTotal=totals(d.teams?.[highestTeamId]||[],data);if(rivalTotal>=oppTotal-100)urgency+=.08;}
  reason=average?"Ø nach Kauf "+((ownTotal+p.total)/(team.length+1)).toFixed(1):"BST "+p.total;
 }else if(goal==="lowBst"){
  const {min,max}=lowLimits(s),missing=Math.max(0,min-team.length),avg=team.length?ownTotal/team.length:Infinity;
  reserve=Math.max(0,missing-1)*100;
  const need=missing/Math.max(1,expected);
  const remainingOffers=remaining*(blind&&s.auctionMode==="blind_multi"?Math.max(1,Number(s.blindMultiCount||3)):1);
  const totalMissing=(d.teamIds||[]).reduce((sum,id)=>sum+Math.max(0,min-(d.teams?.[id]||[]).length),0);
  const scarcity=clamp(totalMissing/Math.max(1,remainingOffers),0,1.5);
  if(missing>0)urgency+=scarcity*.45;
  score=lowBstQuality(p.total)*1.65;
  if(missing===0&&team.length)score*=clamp((avg-p.total)/65,.15,1.8);
  if(team.length&&p.total>=avg&&missing===0)return {bid:0,score:0,reason:"Verschlechtert Durchschnitt"};
  if(missing>0){score=Math.max(score,clamp(Math.max(need,scarcity)*(i===3?1.05:i===5?.75:.9),0,1.3));urgency+=clamp(need-0.5,0,1);}
  if(i===0||i===5)score*=p.total<320?1.15:.8;
  if(i===2){ // Patient, but never pass up excellent low-BST offers early. Forced blinds make waiting costly.
   score*=p.total<=300?1.35:0.65+progress*.4;
   if(s.forcedBlindEnabled!==false&&p.total<=260)urgency+=.35;
  }
  if(i===3){score*=p.total<=300?1.45:.90; if(team.length>=min)urgency*=1.18;}
  if(i===6){score*=p.total<=300?1.5:.85; if(p.total<=250)urgency+=.20;}
  if(i===7&&competitors.some(t=>t.length>=min&&totals(t,data)/t.length<(ownTotal+p.total)/(team.length+1)))urgency+=.15;
  reason="Ø nach Kauf "+Math.round((ownTotal+p.total)/(team.length+1))+" · "+team.length+(Number.isFinite(max)?"/"+max:"");
 }else if(goal==="count"){
  score=1; if(i===1||i===3||i===6)score*=clamp(market/Math.max(100,highestBid+100),.85,1.12);
  if(i===5)urgency+=clamp((oppCount-team.length)/4,0,.7);
  if(i===7&&highestTeamId&&(d.teams?.[highestTeamId]||[]).length>=team.length-1)urgency+=.3;
  reason="+1 Pokémon";
 }else if(goal==="sameType"){
  const ordered=Object.keys(own).sort((a,b)=>own[b]-own[a]||a.localeCompare(b));
  const fixed=bot.targetType||null;
  const frequency=d.typeFrequency||{};
  const common=[...types].sort((a,b)=>(frequency[b]||0)-(frequency[a]||0))[0];
  const target=(i===0||i===4)&&fixed?fixed:i===3?([...ordered,...types].sort((a,b)=>((own[b]||0)*20+(frequency[b]||0)/10)-((own[a]||0)*20+(frequency[a]||0)/10))[0]||common):ordered[0]||common;
  const gain=Math.max(bestType(own),...types.map(t=>(own[t]||0)+1))-bestType(own);
  score=team.length?(types.includes(target)?1.2:gain?.8:.08):1;
  if(i===0||i===4)score=types.includes(target)?1.4:.04;
  if(i===2)score*=types.length===2?1.3:.85;
  if(i===5&&gain)score*=1.25;
  if(i===7&&highestTeamId){const rival=counts(d.teams?.[highestTeamId]||[],data);if(types.some(t=>rival[t]===bestType(rival)))score*=1.35;}
  urgency+=clamp((oppMono-bestType(own))/5,0,.6)*progress;
  reason="Typ "+target+" · +"+gain;
 }else{
  score=fresh/1.5;
  if(!fresh)return {bid:0,score:0,reason:"Keine neuen Typen"};
  if(i===1||i===6){const freq=d.typeFrequency||{};const values=Object.values(freq);const mean=values.length?values.reduce((a,b)=>a+b,0)/values.length:0;const rare=types.some(t=>!own[t]&&(mean?freq[t]<mean*.75:["ice","dragon","ghost","steel","fairy"].includes(t)));score*=rare?1.22:1;}
  if(i===2)score*=fresh===2?1.12:.9;
  if(i===3)score*=Object.keys(own).length>=10?1.35:1;
  if(i===5&&highestTeamId){const rival=counts(d.teams?.[highestTeamId]||[],data);if(Object.keys(rival).length>=oppDiverse-1&&types.some(t=>!own[t]&&!rival[t]))score*=1.08;}
  urgency+=clamp((oppDiverse-Object.keys(own).length)/8,0,.6)*progress;
  reason="+"+fresh+" neue Typen";
 }
 const diff=bot.difficulty||"normal",skill={easy:.72,normal:.9,hard:1,veryhard:1.04,chaos:.65+rng()*.7}[diff]||1;
 if(score<=.08)return {bid:0,score,reason};
 const phase=profile[1]*(1-progress)+progress*(i===7&&goal==="bst"||i===4&&goal==="count"?1.5:1.15);
 const unit=Math.min(budget/expected,market*1.35);
 // Competitive goals reward marginal progress rather than large jumps. Keep personalities, but moderate their premiums.
 const priceStyle=goal==="lowBst"?profile[0]*(i===6?1.2:1):1+(profile[0]-1)*(goal==='bst'?.09:goal==="diverseTypes"?.12:.35);
 const phaseStyle=goal==="lowBst"?(i===2&&p.total<=300?Math.max(1.05,phase):phase):1+(phase-1)*(goal==='bst'?.22:.45);
 let cap=Math.min(budget-reserve,Math.max(100,unit*score*priceStyle*phaseStyle*urgency*skill));
 if(goal==='bst'&&remaining>1)cap=Math.min(cap,unit*(p.total/450)*1.12);
 if(goal==="count")cap=Math.min(cap,unit*(1.10+progress*.25)*(1+(profile[0]-1)*.15));
 if(goal==="sameType"&&score>.1)cap=Math.min(budget,Math.max(cap,unit*(.9+progress*.9)));
 if(goal==="diverseTypes")cap=Math.min(cap,unit*(fresh===2?1.28:.78)*(1+progress*.35));
 if(goal==="lowBst"){
  const missing=Math.max(0,lowLimits(s).min-team.length);
  // A scarce last required slot may use the remaining budget; never relax the
  // multi-slot ceiling just because the draft is nearing its end.
  if(missing===1&&remaining===1)cap=budget;
  if(missing>0&&expected<=1.5)cap=Math.max(cap,budget/Math.max(1,missing));
  if(missing>0&&lowBstPressure(d,s,tid).scarcity>=.85)cap=Math.max(cap,Math.min(budget,500));
  cap=Math.min(cap,budget-reserve,lowBstBotOfferCap(d,s,tid,poke,data));
 }
 if(goal!=="lowBst"&&remaining===1)cap=budget;
 cap=Math.floor(cap/100)*100;
 const ownBlind=blind&&d.forcedBids?.[optionKeyOf(poke)]?.teamId===tid?Number(d.forcedBids[optionKeyOf(poke)].amount):0;
 const next=Math.max(highestBid+100,ownBlind);
 if(cap<next||(!blind&&rng()>clamp(profile[3]+progress*.15+(diff==="easy"?-.2:0),.1,1)))return {bid:0,score,cap,reason};
 const stepScale=goal==="lowBst"?.55:goal==='bst'?.18:.35;
 const amount=blind?cap:Math.min(cap,highestBid+Math.max(100,Math.floor((cap-highestBid)*profile[2]*stepScale/100)*100));
 return {bid:amount,score,cap,reason};
}

export function goalBotPlan(args){
 const first=singleGoalBotPlan({...args,bot:{...args.bot,behavior2:"none"}});
 const secondName=args.bot?.behavior2;
 if(args.bot?.difficulty!=="veryhard"||!GOAL_BOTS[goalOf(args.settings)]?.includes(secondName))return first;
 const second=singleGoalBotPlan({...args,bot:{...args.bot,behavior1:secondName,behavior2:"none"}});
 const cap=Math.floor(((first.cap||0)*2+(second.cap||0))/300)*100;
 const score=(first.score*2+second.score)/3;
 const amount=Math.floor((first.bid*2+second.bid)/300)*100;
 const min=(args.highestBid||0)+100;
 const bid=amount>=min&&cap>=min?Math.min(amount,cap):0;
 return {bid:args.blind&&!voluntaryAllowed(args.draft,args.settings,args.bot.teamId,optionKeyOf(args.poke),bid)?0:bid,cap,score,reason:first.reason+" / "+second.reason};
}

// Derive a stable preferred type from public pool composition, never the future draw order.
export function preferredBotType(bot,frequency,rng=Math.random){
 if(!["Mono-Marvin","Sturkopf-Sascha"].includes(bot.behavior1)&&!["Mono-Marvin","Sturkopf-Sascha"].includes(bot.behavior2))return null;
 const choices=Object.keys(frequency||{}).filter(t=>frequency[t]>0).sort((a,b)=>frequency[b]-frequency[a]||a.localeCompare(b));
 const viable=choices.slice(0,Math.max(1,Math.ceil(choices.length/2)));
 return viable[Math.floor(rng()*viable.length)]||null;
}

// Bulk settings affect only selected behavior fields, never bot IDs/names.
export function applyBotPreset(configs,{difficulty,behavior1,behavior2}){
 return configs.map(c=>{const d=difficulty||c.difficulty||"veryhard";return {...c,difficulty:d,behavior1:behavior1??c.behavior1??"zufall",behavior2:d==="veryhard"?(behavior2??c.behavior2??"zufall"):"none"};});
}
