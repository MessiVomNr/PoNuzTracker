import {getTypeMultiplier} from "../games/typeTrainerData";
export function battleMoves(p){return [...p.types.map(type=>({key:type,type,label:type,power:75})),{key:"struggle",type:"",label:"Verzweifler",power:50}];}
export function createDraftBattle(teamIds,rosters){
 if(teamIds.length!==2||teamIds[0]===teamIds[1]||rosters.some(t=>!t.length))throw Error("Zwei Teams mit Pokémon benötigt.");
 return {teamIds,rosters:rosters.map(team=>({members:team.map(p=>({...p,maxHp:p.stats.hp+60,hp:p.stats.hp+60}))})),active:[0,0],choices:{},round:1,winner:null,log:["Der Kampf beginnt!"]};
}
export function submitBattleMove(s,side,key){
 if(s.winner!==null||![0,1].includes(side)||s.choices[side])return s;
 const current=i=>s.rosters[i].members[s.active[i]];
 if(!battleMoves(current(side)).some(m=>m.key===key))return s;
 const choices={...s.choices,[side]:key};
 if(!choices[0]||!choices[1])return {...s,choices};
 const rosters=s.rosters.map(t=>({members:t.members.map(p=>({...p}))})),active=[...s.active],log=[];
 const order=current(0).stats.spe>=current(1).stats.spe?[0,1]:[1,0];
 for(const i of order){
  const a=rosters[i].members[active[i]],d=rosters[1-i].members[active[1-i]];
  if(a.hp<=0||d.hp<=0)continue;
  const move=battleMoves(a).find(m=>m.key===choices[i]);
  const mult=move.type?getTypeMultiplier(move.type,d.types):1;
  const special=a.stats.spa>a.stats.atk;
  const attack=special?a.stats.spa:a.stats.atk,defense=special?d.stats.spd:d.stats.def;
  const damage=mult===0?0:Math.max(1,Math.floor((22*move.power*attack/Math.max(1,defense)/50+2)*(move.type?1.5:1)*mult));
  d.hp=Math.max(0,d.hp-damage);
  if(move.key==="struggle")a.hp=Math.max(0,a.hp-Math.max(1,Math.floor(a.maxHp/4)));
  log.push(a.name+" → "+d.name+": "+damage+" Schaden"+(mult>1?" · sehr effektiv":mult===0?" · immun":""));
  if(d.hp===0)log.push(d.name+" ist besiegt.");if(a.hp===0)log.push(a.name+" ist besiegt.");
 }
 const alive=rosters.map(t=>t.members.findIndex(p=>p.hp>0));
 for(let i=0;i<2;i++)if(rosters[i].members[active[i]].hp===0&&alive[i]>=0)active[i]=alive[i];
 const winner=alive[0]<0&&alive[1]<0?-1:alive[0]<0?1:alive[1]<0?0:null;
 return {...s,rosters,active,choices:{},round:s.round+1,winner,log:[...s.log,...log].slice(-30)};
}
