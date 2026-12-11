// node scripts/test-draft-start.cjs
const fs=require("node:fs"),path=require("node:path"),assert=require("node:assert/strict");
(async()=>{
 const source=fs.readFileSync(path.join(__dirname,"../src/versus/draftStartGuard.js"),"utf8");
 const {sameDraftConfig,assertDraftStartSnapshot}=await import("data:text/javascript;base64,"+Buffer.from(source).toString("base64"));
 const expected={settings:{participants:0,botCount:8,botsConfig:[{id:"bot:1",behavior1:"zufall",bidBehavior:"zufall"}],allowBotDuplicates:false},teamOwners:{team1:"bot:1"},teamNames:{team1:"Test"}};
 const reordered={settings:{allowBotDuplicates:false,botsConfig:[{bidBehavior:"zufall",behavior1:"zufall",id:"bot:1"}],botCount:8,participants:0},teamOwners:{team1:"bot:1"},teamNames:{team1:"Test"}};
 const live=a=>({hostPlayerId:"host",versus:{auction:{phase:"lobby",...a}}});
 assert.notEqual(JSON.stringify(expected.settings),JSON.stringify(reordered.settings));
 assert.equal(sameDraftConfig(expected,reordered),true);
 assert.doesNotThrow(()=>assertDraftStartSnapshot(live(reordered),expected,"host"));
 assert.throws(()=>assertDraftStartSnapshot(live({...reordered,settings:{...reordered.settings,botCount:7}}),expected,"host"),/Einstellungen/);
 assert.throws(()=>assertDraftStartSnapshot(live({...reordered,teamOwners:{team1:"other"}}),expected,"host"),/Teambelegung/);
 assert.throws(()=>assertDraftStartSnapshot(live({...reordered,teamNames:{team1:"Neu"}}),expected,"host"),/Teambelegung/);
 assert.throws(()=>assertDraftStartSnapshot(live({...reordered,phase:"auction"}),expected,"host"),/Lobby/);
 assert.throws(()=>assertDraftStartSnapshot(live(reordered),expected,"other"),/Lobby/);
 assert.throws(()=>assertDraftStartSnapshot(null,expected,"host"),/Lobby/);
 assert.equal(sameDraftConfig([1,2],[2,1]),false);
 assert.equal(sameDraftConfig({x:1},{x:"1"}),false);
 assert.equal(sameDraftConfig({x:null},{}),false);
 assert.equal(sameDraftConfig({a:[{x:1,y:2}]},{a:[{y:2,x:1}]}),true);
 console.log("13 Draft-Start-Prüfungen erfolgreich");
})().catch(e=>{console.error(e);process.exitCode=1;});
