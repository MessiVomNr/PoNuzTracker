const KEY="pnt_player_profile_v1";
export const AVATAR_IDS=Array.from({length:1025},(_,i)=>i+1);
export const BACKGROUNDS=[["slate","Nachtblau","#23364c"],["sky","Himmel","linear-gradient(145deg,#193c73,#65c8f2)"],["forest","Wald","linear-gradient(145deg,#12452f,#73bf78)"],["fire","Feuer","linear-gradient(145deg,#922f27,#f5ab44)"],["violet","Mystisch","linear-gradient(145deg,#35226a,#b18af3)"],["rose","Rosa","linear-gradient(145deg,#742b65,#fca6ba)"],["gold","Gold","linear-gradient(145deg,#8c601c,#f7d875)"],["ocean","Ozean","linear-gradient(145deg,#103e56,#49c8c0)"],["mono","Silber","linear-gradient(145deg,#3b4757,#bec8d2)"],["black","Schwarz","#131b28"]];
export const NAME_COLORS=["#ffffff","#b8d7ff","#7ee7a4","#ffe082","#ffad91","#f2abf0","#c7b5ff","#78e4ee","#ff8c9a","#d6dbe4"];
export const NAME_GRADIENTS=[["Ozean","#72ddff","#4778ff"],["Feuer","#fff09c","#ff6151"],["Gold","#fff2b0","#dca63e"],["Aurora","#7bfbc5","#b08bff"],["Eis","#ffffff","#7ccfff"],["Neon","#ff7ae2","#7c92ff"]];
const HEX=/^#[0-9a-f]{6}$/i;
export const validColor=(value,fallback="#ffffff")=>typeof value==="string"&&HEX.test(value)?value.toLowerCase():fallback;
// Strictly allowlisted scenes and validated two-color gradients.
export const SCENES=[["scene:forest","Wald"],["scene:ocean","Meer"],["scene:grass","Graswiese"],["scene:mountain","Berge"],["scene:night","Sternenhimmel"],["scene:desert","Wüste"],["scene:beach","Strand"],["scene:sunset","Sonnenuntergang"],["scene:space","Weltall"],["scene:junk","Schrottplatz"],["scene:snow","Eis & Schnee"],["scene:lava","Vulkan"],["scene:underwater","Unterwasser"],["scene:neon","Neonstadt"],["scene:storm","Gewitter"],["scene:crystal","Kristallhöhle"],["scene:ruins","Ruinen"],["scene:swamp","Sumpf"]];
const svgUri=svg=>'data:image/svg+xml,'+encodeURIComponent(svg);
const sceneArt={
 "scene:forest":'<rect width="100" height="100" fill="#9dd9ae"/><circle cx="78" cy="22" r="13" fill="#f3e7ae"/><path d="M0 53Q25 37 50 54T100 50V100H0Z" fill="#54976b"/>'+[8,30,70,91].map((x,i)=>'<path d="M'+x+' 10l-18 58h13v23h10V68h13Z" fill="'+(i%2?"#246044":"#337b51")+'"/>').join("")+'<path d="M0 84Q50 65 100 85V100H0Z" fill="#6ab778"/>',
 "scene:ocean":'<rect width="100" height="100" fill="#8ed8ee"/><circle cx="77" cy="22" r="13" fill="#fff1b1"/><path d="M0 45Q12 39 25 45T50 45T75 45T100 45V100H0Z" fill="#268dbb"/><path d="M0 62Q12 56 25 62T50 62T75 62T100 62M0 83Q12 77 25 83T50 83T75 83T100 83" fill="none" stroke="#90e4ee" stroke-width="3"/><path d="M0 96Q30 76 60 100H0Z" fill="#f4d28e"/>',
 "scene:grass":'<rect width="100" height="100" fill="#a5dafa"/><circle cx="78" cy="21" r="15" fill="#ffe5a0"/><path d="M0 60Q28 25 65 61Q80 48 100 57V100H0Z" fill="#70ac55"/><path d="M0 75Q45 57 100 75V100H0Z" fill="#91ca5b"/>'+[8,23,39,66,85].map((x,i)=>'<path d="M'+x+' 93l-3-10m3 10l5-12" stroke="#387f39" stroke-width="2"/><circle cx="'+(x+5)+'" cy="'+(80+i%3*5)+'" r="2" fill="#fff2b0"/>').join(""),
 "scene:mountain":'<rect width="100" height="100" fill="#8cbedb"/><path d="M-15 80L30 12 70 80 82 35 115 80Z" fill="#5b7896"/><path d="M15 35L30 12 47 39 30 33Z M73 49L82 35 93 51 82 47Z" fill="#eaf4fb"/><path d="M0 80Q45 66 100 80V100H0Z" fill="#527e68"/>',
 "scene:night":'<rect width="100" height="100" fill="#161c49"/><circle cx="76" cy="25" r="16" fill="#f6e5bb"/><circle cx="84" cy="19" r="15" fill="#161c49"/>'+[ [13,20],[45,11],[35,43],[85,55],[8,60],[58,57]].map(([x,y])=>'<circle cx="'+x+'" cy="'+y+'" r="1.7" fill="#fff"/>').join("")+'<path d="M0 90Q22 57 50 85Q80 58 100 87V100H0Z" fill="#292e60"/>',
 "scene:desert":'<rect width="100" height="100" fill="#ffd7a0"/><circle cx="78" cy="24" r="15" fill="#f6a14e"/><path d="M0 70Q25 35 60 70T120 70V100H0Z" fill="#d99d57"/><path d="M0 90Q42 55 100 83V100H0Z" fill="#edbc75"/>',
"scene:beach":"<defs><linearGradient id=\"sky\" x2=\"0\" y2=\"1\"><stop stop-color=\"#77d6e8\"/><stop offset=\"1\" stop-color=\"#eaf4c5\"/></linearGradient></defs><rect width=\"100\" height=\"100\" fill=\"url(#sky)\"/><path d=\"M0 43Q38 35 100 48V100H0Z\" fill=\"#148ba5\"/><path d=\"M0 77Q35 47 100 75V100H0Z\" fill=\"#fff1bc\"/><path d=\"M0 84Q35 56 100 83V100H0Z\" fill=\"#eac88a\"/><path d=\"M78 80Q68 48 81 30\" stroke=\"#765039\" stroke-width=\"5\" fill=\"none\"/><path d=\"M81 30Q54 16 48 40Q65 26 81 30Q100 8 100 40Q90 26 81 30Q69 11 61 19\" fill=\"#26764d\"/>",
"scene:sunset":"<defs><linearGradient id=\"sky\" x2=\"0\" y2=\"1\"><stop stop-color=\"#47326c\"/><stop offset=\"1\" stop-color=\"#ff9c6e\"/></linearGradient></defs><rect width=\"100\" height=\"100\" fill=\"url(#sky)\"/><circle cx=\"50\" cy=\"51\" r=\"24\" fill=\"#ffd394\"/><path d=\"M0 65Q30 42 57 70T100 62V100H0Z\" fill=\"#683d70\"/><path d=\"M0 83Q34 61 70 84T100 80V100H0Z\" fill=\"#302b53\"/>",
"scene:space":"<defs><linearGradient id=\"sky\" x2=\"0\" y2=\"1\"><stop stop-color=\"#090c28\"/><stop offset=\"1\" stop-color=\"#412961\"/></linearGradient></defs><rect width=\"100\" height=\"100\" fill=\"url(#sky)\"/><circle cx=\"73\" cy=\"30\" r=\"21\" fill=\"#a38ee9\"/><ellipse cx=\"73\" cy=\"30\" rx=\"33\" ry=\"7\" transform=\"rotate(-25 73 30)\" fill=\"none\" stroke=\"#e6c6ff\" stroke-width=\"3\"/><circle cx=\"16\" cy=\"78\" r=\"10\" fill=\"#647fc6\"/><circle cx=\"9\" cy=\"7\" r=\"1.5\" fill=\"#fff\" opacity=\".8\"/><circle cx=\"46\" cy=\"30\" r=\"0.7\" fill=\"#fff\" opacity=\".8\"/><circle cx=\"83\" cy=\"53\" r=\"0.7\" fill=\"#fff\" opacity=\".8\"/><circle cx=\"20\" cy=\"76\" r=\"1.5\" fill=\"#fff\" opacity=\".8\"/><circle cx=\"57\" cy=\"99\" r=\"0.7\" fill=\"#fff\" opacity=\".8\"/><circle cx=\"94\" cy=\"22\" r=\"0.7\" fill=\"#fff\" opacity=\".8\"/><circle cx=\"31\" cy=\"45\" r=\"1.5\" fill=\"#fff\" opacity=\".8\"/><circle cx=\"68\" cy=\"68\" r=\"0.7\" fill=\"#fff\" opacity=\".8\"/><circle cx=\"5\" cy=\"91\" r=\"0.7\" fill=\"#fff\" opacity=\".8\"/><circle cx=\"42\" cy=\"14\" r=\"1.5\" fill=\"#fff\" opacity=\".8\"/><circle cx=\"79\" cy=\"37\" r=\"0.7\" fill=\"#fff\" opacity=\".8\"/><circle cx=\"16\" cy=\"60\" r=\"0.7\" fill=\"#fff\" opacity=\".8\"/><circle cx=\"53\" cy=\"83\" r=\"1.5\" fill=\"#fff\" opacity=\".8\"/><circle cx=\"90\" cy=\"6\" r=\"0.7\" fill=\"#fff\" opacity=\".8\"/><circle cx=\"27\" cy=\"29\" r=\"0.7\" fill=\"#fff\" opacity=\".8\"/><circle cx=\"64\" cy=\"52\" r=\"1.5\" fill=\"#fff\" opacity=\".8\"/><circle cx=\"1\" cy=\"75\" r=\"0.7\" fill=\"#fff\" opacity=\".8\"/><circle cx=\"38\" cy=\"98\" r=\"0.7\" fill=\"#fff\" opacity=\".8\"/><circle cx=\"75\" cy=\"21\" r=\"1.5\" fill=\"#fff\" opacity=\".8\"/><circle cx=\"12\" cy=\"44\" r=\"0.7\" fill=\"#fff\" opacity=\".8\"/><circle cx=\"49\" cy=\"67\" r=\"0.7\" fill=\"#fff\" opacity=\".8\"/><circle cx=\"86\" cy=\"90\" r=\"1.5\" fill=\"#fff\" opacity=\".8\"/>",
"scene:junk":"<defs><linearGradient id=\"sky\" x2=\"0\" y2=\"1\"><stop stop-color=\"#64757d\"/><stop offset=\"1\" stop-color=\"#b6ac8a\"/></linearGradient></defs><rect width=\"100\" height=\"100\" fill=\"url(#sky)\"/><path d=\"M0 70L15 48 29 66 40 41 59 64 79 43 100 65V100H0Z\" fill=\"#474951\"/><g stroke=\"#272d34\" stroke-width=\"3\"><rect x=\"5\" y=\"71\" width=\"31\" height=\"19\" rx=\"3\" fill=\"#a55e42\" transform=\"rotate(-12 20 80)\"/><circle cx=\"65\" cy=\"79\" r=\"15\" fill=\"#262b31\"/><circle cx=\"65\" cy=\"79\" r=\"6\" fill=\"#9ca2a1\"/><path d=\"M36 99L48 60 56 99Z\" fill=\"#8a999b\"/><rect x=\"78\" y=\"54\" width=\"15\" height=\"36\" rx=\"3\" fill=\"#769966\"/></g>",
"scene:snow":"<defs><linearGradient id=\"sky\" x2=\"0\" y2=\"1\"><stop stop-color=\"#567aab\"/><stop offset=\"1\" stop-color=\"#d6f5ff\"/></linearGradient></defs><rect width=\"100\" height=\"100\" fill=\"url(#sky)\"/><path d=\"M0 75L30 15 65 75 82 32 110 75Z\" fill=\"#759cba\"/><path d=\"M19 38L30 15 44 41 31 34Z M72 49L82 32 95 52 82 45Z\" fill=\"#fff\"/><path d=\"M0 78Q45 57 100 78V100H0Z\" fill=\"#e8faff\"/>",
"scene:lava":"<defs><linearGradient id=\"sky\" x2=\"0\" y2=\"1\"><stop stop-color=\"#321d35\"/><stop offset=\"1\" stop-color=\"#e85737\"/></linearGradient></defs><rect width=\"100\" height=\"100\" fill=\"url(#sky)\"/><path d=\"M0 85L37 28H60L100 85V100H0Z\" fill=\"#392f3d\"/><path d=\"M37 28L44 45 39 61 56 73 47 100H65L70 68 51 55 60 28Z\" fill=\"#ff9b37\"/><path d=\"M38 20Q25 12 36 4M53 20Q68 10 54 0\" fill=\"none\" stroke=\"#bfa9a9\" stroke-width=\"7\" opacity=\".55\"/>",
"scene:underwater":"<defs><linearGradient id=\"sky\" x2=\"0\" y2=\"1\"><stop stop-color=\"#126c88\"/><stop offset=\"1\" stop-color=\"#11244f\"/></linearGradient></defs><rect width=\"100\" height=\"100\" fill=\"url(#sky)\"/><path d=\"M15 0L42 100H66L35 0Z M62 0L74 100H95L80 0Z\" fill=\"#8ce5e7\" opacity=\".17\"/><path d=\"M0 89Q50 73 100 88V100H0Z\" fill=\"#286d72\"/><g fill=\"none\" stroke=\"#56bb9c\" stroke-width=\"4\"><path d=\"M10 100Q0 77 17 61M19 100Q35 78 24 68M83 100Q72 74 87 55\"/></g><g fill=\"none\" stroke=\"#b4eaf5\"><circle cx=\"23\" cy=\"35\" r=\"5\"/><circle cx=\"79\" cy=\"20\" r=\"3\"/><circle cx=\"85\" cy=\"43\" r=\"6\"/></g>",
"scene:neon":"<defs><linearGradient id=\"sky\" x2=\"0\" y2=\"1\"><stop stop-color=\"#181b42\"/><stop offset=\"1\" stop-color=\"#72295e\"/></linearGradient></defs><rect width=\"100\" height=\"100\" fill=\"url(#sky)\"/><g fill=\"#232b48\" stroke=\"#6878b3\"><path d=\"M0 100V45H18V100M20 100V30H41V100M45 100V54H62V100M65 100V17H84V100M87 100V40H100V100\"/></g><g fill=\"#f2a0ef\"><rect x=\"4\" y=\"58\" width=\"3\" height=\"5\"/><rect x=\"21\" y=\"69\" width=\"3\" height=\"5\"/><rect x=\"38\" y=\"80\" width=\"3\" height=\"5\"/><rect x=\"55\" y=\"91\" width=\"3\" height=\"5\"/><rect x=\"72\" y=\"68\" width=\"3\" height=\"5\"/><rect x=\"89\" y=\"79\" width=\"3\" height=\"5\"/><rect x=\"16\" y=\"90\" width=\"3\" height=\"5\"/><rect x=\"33\" y=\"67\" width=\"3\" height=\"5\"/><rect x=\"50\" y=\"78\" width=\"3\" height=\"5\"/><rect x=\"67\" y=\"89\" width=\"3\" height=\"5\"/><rect x=\"84\" y=\"66\" width=\"3\" height=\"5\"/><rect x=\"11\" y=\"77\" width=\"3\" height=\"5\"/><rect x=\"28\" y=\"88\" width=\"3\" height=\"5\"/><rect x=\"45\" y=\"65\" width=\"3\" height=\"5\"/><rect x=\"62\" y=\"76\" width=\"3\" height=\"5\"/><rect x=\"79\" y=\"87\" width=\"3\" height=\"5\"/><rect x=\"6\" y=\"64\" width=\"3\" height=\"5\"/><rect x=\"23\" y=\"75\" width=\"3\" height=\"5\"/><rect x=\"40\" y=\"86\" width=\"3\" height=\"5\"/><rect x=\"57\" y=\"63\" width=\"3\" height=\"5\"/></g><path d=\"M0 96H100\" stroke=\"#66e5f7\" stroke-width=\"3\"/>",
"scene:storm":"<defs><linearGradient id=\"sky\" x2=\"0\" y2=\"1\"><stop stop-color=\"#293247\"/><stop offset=\"1\" stop-color=\"#75829b\"/></linearGradient></defs><rect width=\"100\" height=\"100\" fill=\"url(#sky)\"/><g fill=\"#3c465d\"><ellipse cx=\"17\" cy=\"25\" rx=\"30\" ry=\"16\"/><ellipse cx=\"51\" cy=\"19\" rx=\"34\" ry=\"20\"/><ellipse cx=\"87\" cy=\"31\" rx=\"29\" ry=\"17\"/></g><path d=\"M54 23L37 56H51L43 83 71 46H55L65 23Z\" fill=\"#ffed90\"/><path d=\"M0 80Q50 60 100 82V100H0Z\" fill=\"#273c46\"/>",
"scene:crystal":"<defs><linearGradient id=\"sky\" x2=\"0\" y2=\"1\"><stop stop-color=\"#231b50\"/><stop offset=\"1\" stop-color=\"#5b4492\"/></linearGradient></defs><rect width=\"100\" height=\"100\" fill=\"url(#sky)\"/><g stroke=\"#d4b8ff\" stroke-width=\"1\"><path d=\"M3 100L12 60 26 44 32 100Z\" fill=\"#a975e3\"/><path d=\"M28 100L44 24 61 45 65 100Z\" fill=\"#5bc4d9\"/><path d=\"M65 100L75 46 92 32 100 100Z\" fill=\"#bb78e3\"/></g><path d=\"M44 24L51 100M92 32L83 100\" stroke=\"#fff\" opacity=\".5\"/>",
"scene:ruins":"<defs><linearGradient id=\"sky\" x2=\"0\" y2=\"1\"><stop stop-color=\"#b4c6a9\"/><stop offset=\"1\" stop-color=\"#647e69\"/></linearGradient></defs><rect width=\"100\" height=\"100\" fill=\"url(#sky)\"/><path d=\"M0 78Q50 58 100 77V100H0Z\" fill=\"#54724e\"/><g fill=\"#8f9290\" stroke=\"#626b65\"><path d=\"M12 82V29H27V82M72 82V29H87V82M8 29H91V17H8Z\"/><path d=\"M35 88V49H47V88M56 88V62H66V88\"/></g><path d=\"M14 24Q30 35 20 50T24 75M85 28Q66 48 85 65\" fill=\"none\" stroke=\"#5d9c54\" stroke-width=\"4\"/>",
"scene:swamp":"<defs><linearGradient id=\"sky\" x2=\"0\" y2=\"1\"><stop stop-color=\"#52684d\"/><stop offset=\"1\" stop-color=\"#222e35\"/></linearGradient></defs><rect width=\"100\" height=\"100\" fill=\"url(#sky)\"/><path d=\"M0 70Q50 52 100 71V100H0Z\" fill=\"#687d4d\"/><path d=\"M0 85Q50 70 100 85V100H0Z\" fill=\"#3c6053\"/><g stroke=\"#413d32\" stroke-width=\"6\" fill=\"none\"><path d=\"M14 82V20L1 8M14 40L30 23M83 84V16L65 5M83 43L98 21\"/></g><g fill=\"#a7bba2\" opacity=\".35\"><ellipse cx=\"35\" cy=\"70\" rx=\"38\" ry=\"7\"/><ellipse cx=\"78\" cy=\"82\" rx=\"35\" ry=\"6\"/></g>"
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
 const n=Number(id);return Number.isInteger(n)&&n>=1&&n<=1025?n:25;
}
export const cleanProfileName=name=>String(name||"").trim().slice(0,20)||"Spieler";
export const validNameColor=v=>typeof v==="string"&&/^gradient:#[0-9a-f]{6}:#[0-9a-f]{6}$/i.test(v)?v.toLowerCase():validColor(v);
export function nameStyle(value){
 const v=validNameColor(value);
 if(!v.startsWith("gradient:"))return {color:v};
 const [,a,b]=v.split(":");
 return {backgroundImage:"linear-gradient(110deg,"+a+","+b+")",backgroundClip:"text",WebkitBackgroundClip:"text",color:"transparent",WebkitTextFillColor:"transparent"};
}
export function avatarAppearance(value){
 const o=value&&typeof value==="object"?value:{id:value};
 return {id:validAvatar(o.id),background:validBackground(o.background),nameColor:validNameColor(o.nameColor)};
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
export const avatarUrl=value=>SPRITES+"pokemon/other/official-artwork/"+validAvatar(value)+".png";
export const avatarFallback=value=>SPRITES+"pokemon/"+validAvatar(value)+".png";
