// Run from the repository root: node scripts/test-draft-bots.cjs [iterations]
const fs=require("node:fs");
const path=require("node:path");
const root=path.join(__dirname,"..","src","versus");
const source=name=>fs.readFileSync(path.join(root,name),"utf8");
const url=code=>"data:text/javascript;base64,"+Buffer.from(code).toString("base64");
(async()=>{
 const policies=url(source("draftBotPolicies.js"));
 const baseStats=url(source("draftBst.js"));
 const goals=url(source("draftGoals.js").replace('"./draftBotPolicies"',JSON.stringify(policies)).replace('"./draftBst"',JSON.stringify(baseStats)));
 const [P,E,G,T]=await Promise.all([import(policies),import(url(source("botEngine.js"))),import(goals),import(url(source("draftBotTests.js")))]);
 const args=process.argv.slice(2);
 const flags={};
 for(const arg of args.filter(a=>a.startsWith("--"))){const [key,value]=arg.slice(2).split("=");flags[key]=value??true;}
 const allowed=["matrix","scenario","goal","seed","styles"];
 for(const key of Object.keys(flags))if(!allowed.includes(key))throw Error("Unknown flag --"+key);
 const count=args.find(a=>!a.startsWith("--"));
 const iterations=count===undefined?(flags.matrix?10:100):Number(count);
 if(!Number.isInteger(iterations)||iterations<1)throw Error("Iterations must be a positive integer");
 let result;
 if(flags.styles){
   const bidStyles=url(source("draftBidStyles.js")),engine=url(source("botEngine.js")),settlement=url(source("draftBlindSettlement.js"));
   const quick=url(source("draftQuickSimulation.js").replace('"./draftBidStyles"',JSON.stringify(bidStyles)).replace('"./draftGoals"',JSON.stringify(goals)).replace('"./draftBotPolicies"',JSON.stringify(policies)).replace('"./draftBlindSettlement"',JSON.stringify(settlement)).replace('"./botEngine"',JSON.stringify(engine)));
   const [B,Q,U]=await Promise.all([import(bidStyles),import(quick),import(url(source("draftBidStyleTests.js")))]);
   result=await U.runBidStyleTests(B,P,E,Q);
 }else if(flags.matrix){
   const fixture=JSON.parse(fs.readFileSync(path.join(__dirname,"fixtures","draft-pokemon.json"),"utf8"));
   const [M,S]=await Promise.all([import(url(source("draftBotMatrix.js"))),import(url(source("draftBlindSettlement.js")))]);
   const seed=flags.seed===undefined?20261209:Number(flags.seed);
   if(!Number.isInteger(seed))throw Error("Seed must be an integer");
   result=M.runDraftMatrix(P,G,S,fixture,{iterations,scenario:flags.scenario||"all",goal:flags.goal||"all",seed});
 }else result=T.runDraftBotTests(P,E,G,iterations);
 console.log(JSON.stringify(result,null,2));
})().catch(err=>{console.error(err);process.exitCode=1;});
