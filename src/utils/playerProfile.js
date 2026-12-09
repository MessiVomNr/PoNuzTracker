const KEY="pnt_player_profile_v1";
export const AVATAR_IDS=Array.from({length:1025},(_,i)=>i+1);
export const BALLS=[
 ["poke-ball","Pokéball"],["great-ball","Superball"],["ultra-ball","Hyperball"],["master-ball","Meisterball"],
 ["premier-ball","Premierball"],["luxury-ball","Luxusball"],["dive-ball","Tauchball"],["dusk-ball","Finsterball"],
 ["quick-ball","Flottball"],["heal-ball","Heilball"],["timer-ball","Timerball"],["repeat-ball","Wiederball"],
 ["nest-ball","Nestball"],["net-ball","Netzball"],["friend-ball","Freundesball"],["love-ball","Sympaball"],
 ["moon-ball","Mondball"],["heavy-ball","Schwerball"],["level-ball","Levelball"],["lure-ball","Köderball"],
 ["fast-ball","Turboball"],["dream-ball","Traumball"],["beast-ball","Ultraball"],["safari-ball","Safariball"],["sport-ball","Turnierball"]
];
export const BACKGROUNDS=[["slate","Nachtblau","#23364c"],["sky","Himmel","linear-gradient(145deg,#193c73,#65c8f2)"],["forest","Wald","linear-gradient(145deg,#12452f,#73bf78)"],["fire","Feuer","linear-gradient(145deg,#922f27,#f5ab44)"],["violet","Mystisch","linear-gradient(145deg,#35226a,#b18af3)"],["rose","Rosa","linear-gradient(145deg,#742b65,#fca6ba)"],["gold","Gold","linear-gradient(145deg,#8c601c,#f7d875)"],["ocean","Ozean","linear-gradient(145deg,#103e56,#49c8c0)"],["mono","Silber","linear-gradient(145deg,#3b4757,#bec8d2)"],["black","Schwarz","#131b28"]];
export const NAME_COLORS=["#ffffff","#b8d7ff","#7ee7a4","#ffe082","#ffad91","#f2abf0","#c7b5ff","#78e4ee","#ff8c9a","#d6dbe4"];
const HEX=/^#[0-9a-f]{6}$/i;
export const validColor=(value,fallback="#ffffff")=>typeof value==="string"&&HEX.test(value)?value.toLowerCase():fallback;
export const validBackground=value=>BACKGROUNDS.some(([id])=>id===value)?value:validColor(value,"slate");
export const backgroundCss=value=>BACKGROUNDS.find(([id])=>id===value)?.[2]||validColor(value,"#23364c");
export function validAvatar(value){
 const id=value&&typeof value==="object"?value.id:value;
 if(typeof id==="string"&&id.startsWith("ball:")&&BALLS.some(([slug])=>"ball:"+slug===id))return id;
 const n=Number(id);return Number.isInteger(n)&&n>=1&&n<=1025?n:25;
}
export const cleanProfileName=name=>String(name||"").trim().slice(0,20)||"Spieler";
export function avatarAppearance(value){
 const o=value&&typeof value==="object"?value:{id:value};
 return {id:validAvatar(o.id),background:validBackground(o.background),nameColor:validColor(o.nameColor)};
}
function normalizeProfile(p={}){
 const appearance=avatarAppearance(p.avatar&&typeof p.avatar==="object"?p.avatar:{id:p.avatar,background:p.background,nameColor:p.nameColor});
 return {name:cleanProfileName(p.name),avatar:appearance.id,background:appearance.background,nameColor:appearance.nameColor};
}
export function getPlayerProfile(){
 try{const p=JSON.parse(localStorage.getItem(KEY)||"null");if(p)return normalizeProfile(p);
 const legacy=["versusPlayerName","duoPlayerName","onlineGuessPlayerName"].map(k=>localStorage.getItem(k)).find(n=>n?.trim()&&n.trim()!=="Spieler");
 const initial=normalizeProfile({name:legacy,avatar:25});
 try{localStorage.setItem(KEY,JSON.stringify(initial));}catch{/* storage can be disabled */}
 return initial;}catch{return normalizeProfile();}
}
export function savePlayerProfile(profile){
 const p=normalizeProfile(profile);localStorage.setItem(KEY,JSON.stringify(p));
 window.dispatchEvent(new Event("pnt-profile-changed"));return p;
}
// Keep legacy numeric avatar values readable; new rooms store a small validated appearance object.
export function roomAvatar(value){
 const p=getPlayerProfile();return avatarAppearance(value&&typeof value==="object"?value:{id:value??p.avatar,background:p.background,nameColor:p.nameColor});
}
export const defaultPlayerName=()=>getPlayerProfile().name;
const SPRITES="https://raw.githubusercontent.com/PokeAPI/sprites/master/sprites/";
export const avatarUrl=value=>{const id=validAvatar(value);return typeof id==="string"?SPRITES+"items/"+id.slice(5)+".png":SPRITES+"pokemon/other/official-artwork/"+id+".png";};
export const avatarFallback=value=>{const id=validAvatar(value);return typeof id==="number"?SPRITES+"pokemon/"+id+".png":"/pokeball.png";};
