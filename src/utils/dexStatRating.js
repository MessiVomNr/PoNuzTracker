// Shared visual rating scale for base stats, not a competitive tier ranking.
export function statRating(value,{total=false}={}){
 const limits=total?[300,400,500,580,650]:[40,60,80,100,130];
 const colors=["#ff8b91","#ffb47a","#f4df88","#a8e68e","#63dfb4","#8fd5ff"];
 const labels=["Sehr niedrig","Niedrig","Mittel","Gut","Sehr gut","Herausragend"];
 if(typeof value!=="number"||!Number.isFinite(value)||value<0)return {color:"#afbed0",label:"Unbekannt"};
 const i=limits.findIndex(limit=>value<limit),index=i<0?limits.length:i;
 return {color:colors[index],label:labels[index]};
}
export function baseStatTotal(stats){
 const values=Object.values(stats||{});
 return values.length===6&&values.every(v=>typeof v==="number"&&Number.isFinite(v)&&v>0)?values.reduce((sum,v)=>sum+v,0):null;
}
