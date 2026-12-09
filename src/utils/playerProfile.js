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
// Strictly allowlisted scenes and validated two-color gradients.
export const SCENES=[["scene:forest","Wald"],["scene:ocean","Meer"],["scene:grass","Graswiese"],["scene:mountain","Berge"],["scene:night","Sternenhimmel"],["scene:desert","Wüste"]];
const svgUri=svg=>'data:image/svg+xml,'+encodeURIComponent(svg);
const sceneArt={
 "scene:forest":'<rect width="100" height="100" fill="#9dd9ae"/><circle cx="78" cy="22" r="13" fill="#f3e7ae"/><path d="M0 53Q25 37 50 54T100 50V100H0Z" fill="#54976b"/>'+[8,30,70,91].map((x,i)=>'<path d="M'+x+' 10l-18 58h13v23h10V68h13Z" fill="'+(i%2?"#246044":"#337b51")+'"/>').join("")+'<path d="M0 84Q50 65 100 85V100H0Z" fill="#6ab778"/>',
 "scene:ocean":'<rect width="100" height="100" fill="#8ed8ee"/><circle cx="77" cy="22" r="13" fill="#fff1b1"/><path d="M0 45Q12 39 25 45T50 45T75 45T100 45V100H0Z" fill="#268dbb"/><path d="M0 62Q12 56 25 62T50 62T75 62T100 62M0 83Q12 77 25 83T50 83T75 83T100 83" fill="none" stroke="#90e4ee" stroke-width="3"/><path d="M0 96Q30 76 60 100H0Z" fill="#f4d28e"/>',
 "scene:grass":'<rect width="100" height="100" fill="#a5dafa"/><circle cx="78" cy="21" r="15" fill="#ffe5a0"/><path d="M0 60Q28 25 65 61Q80 48 100 57V100H0Z" fill="#70ac55"/><path d="M0 75Q45 57 100 75V100H0Z" fill="#91ca5b"/>'+[8,23,39,66,85].map((x,i)=>'<path d="M'+x+' 93l-3-10m3 10l5-12" stroke="#387f39" stroke-width="2"/><circle cx="'+(x+5)+'" cy="'+(80+i%3*5)+'" r="2" fill="#fff2b0"/>').join(""),
 "scene:mountain":'<rect width="100" height="100" fill="#8cbedb"/><path d="M-15 80L30 12 70 80 82 35 115 80Z" fill="#5b7896"/><path d="M15 35L30 12 47 39 30 33Z M73 49L82 35 93 51 82 47Z" fill="#eaf4fb"/><path d="M0 80Q45 66 100 80V100H0Z" fill="#527e68"/>',
 "scene:night":'<rect width="100" height="100" fill="#161c49"/><circle cx="76" cy="25" r="16" fill="#f6e5bb"/><circle cx="84" cy="19" r="15" fill="#161c49"/>'+[ [13,20],[45,11],[35,43],[85,55],[8,60],[58,57]].map(([x,y])=>'<circle cx="'+x+'" cy="'+y+'" r="1.7" fill="#fff"/>').join("")+'<path d="M0 90Q22 57 50 85Q80 58 100 87V100H0Z" fill="#292e60"/>',
 "scene:desert":'<rect width="100" height="100" fill="#ffd7a0"/><circle cx="78" cy="24" r="15" fill="#f6a14e"/><path d="M0 70Q25 35 60 70T120 70V100H0Z" fill="#d99d57"/><path d="M0 90Q42 55 100 83V100H0Z" fill="#edbc75"/>'
};
export const validBackground=value=>{
 if(BACKGROUNDS.some(([id])=>id===value)||SCENES.some(([id])=>id===value))return value;
 if(typeof value==="string"&&/^gradient:#[0-9a-f]{6}:#[0-9a-f]{6}$/i.test(value))return value.toLowerCase();
 return validColor(value,"slate");
};
export function backgroundCss(value){
 const v=validBackground(value);
 if(sceneArt[v])return 'url("'+svgUri('<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 100 100">'+sceneArt[v]+'</svg>')+'") center / cover';
 if(v.startsWith("gradient:")){const [,a,b]=v.split(":");return "linear-gradient(145deg,"+a+","+b+")";}
 return BACKGROUNDS.find(([id])=>id===v)?.[2]||validColor(v,"#23364c");
}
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
// Crisp, stylized vector icons instead of upscaled 30px item sprites.
const BALL_COLORS={
 "poke-ball":["#ef393e","#f4f4f5"],"great-ball":["#3677dd","#f3f5ff","#eb4146"],"ultra-ball":["#252b37","#f3f3f4","#f6d640"],"master-ball":["#773bba","#f7f5ff","#ee93d9","M"],
 "premier-ball":["#f8f8fb","#e8eaf0","#e54b57"],"luxury-ball":["#30303d","#33333c","#e7bb67"],"dive-ball":["#39b7e5","#e2f5ff","#f4ffff"],"dusk-ball":["#204b37","#25382f","#ef742d"],"quick-ball":["#3b85d6","#d8f4ff","#ffe55b"],"heal-ball":["#ee97d3","#f6e5ea","#ffe497"],"timer-ball":["#faf7f0","#dce2e9","#e0524c"],"repeat-ball":["#f39134","#e8e5e1","#f4d14d"],"nest-ball":["#72ad4c","#f2ecb2","#dac453"],"net-ball":["#4dc5cd","#e3edf2","#21374a"],"friend-ball":["#68ae56","#edf2dc","#e45643"],"love-ball":["#ea87c1","#f7d8ed","#fff0fa","♥"],"moon-ball":["#375b83","#e6e8f0","#f4cf55","☾"],"heavy-ball":["#78808f","#c4ccd7","#496b9d"],"level-ball":["#eac04a","#f2eee2","#d7543e","V"],"lure-ball":["#419ac9","#eef2f4","#ef6853"],"fast-ball":["#f39c40","#f2eadc","#f4e65a","ϟ"],"dream-ball":["#ed86c0","#c667aa","#f5b5e3"],"beast-ball":["#2659b9","#18346e","#f5cf54"],"safari-ball":["#5a994d","#d7dab0","#334e35"],"sport-ball":["#e56539","#f5e8e0","#f5bb60"]
};
function ballVector(slug){
 const [top,bottom,accent=top,mark]=BALL_COLORS[slug]||BALL_COLORS["poke-ball"];
 const patterns={
 "great-ball":'<path d="M23 27l14 18m40-18L63 45" stroke-width="9"/>',
 "ultra-ball":'<path d="M27 47V25m46 22V25M27 25h46" stroke-width="9"/>',
 "master-ball":'<path d="M23 21l10 8m44-8-10 8" stroke-width="11"/>',
 "net-ball":'<path d="M12 38L37 11m-20 1 36 36m-7-38 34 36M64 11L33 48M84 23L61 48" stroke-width="4"/>',
 "repeat-ball":'<path d="M28 34a22 14 0 1 1 42 0M28 34l-1-12m1 12 12-4" stroke-width="5"/>',
 "quick-ball":'<path d="M15 27l23 18L52 9m9 2 24 33" stroke-width="8"/>',
 "beast-ball":'<path d="M14 30l25 12L50 9l11 33 25-12" stroke-width="6"/>',
 "dusk-ball":'<path d="M13 38l18-16 19 18 19-18 18 16" stroke-width="6"/>',
 "nest-ball":'<path d="M15 39Q50 3 85 39M24 45Q50 20 76 45" stroke-width="6"/>'
 };
 const pattern=patterns[slug]||'<path d="M21 27Q50 12 79 27" stroke-width="7"/>';
 return svgUri('<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 100 100"><defs><clipPath id="c"><circle cx="50" cy="50" r="43"/></clipPath></defs><g clip-path="url(#c)"><path fill="'+top+'" d="M0 0h100v50H0z"/><path fill="'+bottom+'" d="M0 50h100v50H0z"/><g fill="none" stroke="'+accent+'" stroke-linecap="round" stroke-linejoin="round">'+pattern+'</g><ellipse cx="30" cy="23" rx="13" ry="7" fill="white" opacity=".22" transform="rotate(-30 30 23)"/>'+(mark?'<text x="50" y="39" text-anchor="middle" fill="'+(slug==="master-ball"?"#fff":accent)+'" font-size="25" font-weight="bold" font-family="sans-serif">'+mark+'</text>':'')+'<path d="M0 50h100" stroke="#20252f" stroke-width="10"/></g><circle cx="50" cy="50" r="43" fill="none" stroke="#20252f" stroke-width="5"/><circle cx="50" cy="50" r="14" fill="#edf2f7" stroke="#20252f" stroke-width="5"/><circle cx="50" cy="50" r="7" fill="white" stroke="#8c97a5" stroke-width="2"/></svg>');
}
export const avatarUrl=value=>{const id=validAvatar(value);return typeof id==="string"?ballVector(id.slice(5)):SPRITES+"pokemon/other/official-artwork/"+id+".png";};
export const avatarFallback=value=>{const id=validAvatar(value);return typeof id==="number"?SPRITES+"pokemon/"+id+".png":ballVector("poke-ball");};
