const KEY="pnt_player_profile_v1";
export const AVATAR_IDS=[1,4,7,25,39,52,94,133,143,147,150,151,152,155,158,196,197,252,255,258,282,384,387,390,393,448,495,498,501,570,658,700,722,725,728,778,810,813,816,906,909,912,1000,1025];
export const validAvatar=id=>AVATAR_IDS.includes(Number(id))?Number(id):25;
export const cleanProfileName=name=>String(name||"").trim().slice(0,20)||"Spieler";
export function getPlayerProfile(){
 try{const p=JSON.parse(localStorage.getItem(KEY)||"null");if(p)return {name:cleanProfileName(p.name),avatar:validAvatar(p.avatar)};
 const legacy=["versusPlayerName","duoPlayerName","onlineGuessPlayerName"].map(k=>localStorage.getItem(k)).find(n=>n?.trim()&&n.trim()!=="Spieler");
 const initial={name:cleanProfileName(legacy),avatar:25};
 try{localStorage.setItem(KEY,JSON.stringify(initial));}catch{/* storage can be disabled */}
 return initial;}catch{return {name:"Spieler",avatar:25};}
}
export function savePlayerProfile(profile){
 const p={name:cleanProfileName(profile.name),avatar:validAvatar(profile.avatar)};
 localStorage.setItem(KEY,JSON.stringify(p));
 window.dispatchEvent(new Event("pnt-profile-changed"));return p;
}
export const defaultPlayerName=()=>getPlayerProfile().name;
export const avatarUrl=id=>"https://raw.githubusercontent.com/PokeAPI/sprites/master/sprites/pokemon/"+validAvatar(id)+".png";
