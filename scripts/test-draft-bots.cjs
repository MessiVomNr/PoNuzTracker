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
 const result=T.runDraftBotTests(P,E,G,Math.max(1,Number(process.argv[2])||100));
 console.log(JSON.stringify(result,null,2));
})().catch(err=>{console.error(err);process.exitCode=1;});
