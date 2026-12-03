const KEYS={muted:"app_audio_muted_v1",volume:"app_audio_volume_v1"};
const LEGACY={muted:"versusSoundMuted",volume:"versusSoundVolume"};
export function normalizeVolume(value,fallback=.6){
 const n=value==null?fallback:Number(value);
 return Number.isFinite(n)?Math.max(0,Math.min(1,n)):fallback;
}
export function readAudioSettings(){
 const raw=localStorage.getItem(KEYS.volume),old=localStorage.getItem(LEGACY.volume);
 return {muted:(localStorage.getItem(KEYS.muted)??localStorage.getItem(LEGACY.muted))==="1",volume:normalizeVolume(raw??(old==null?null:Number(old)/100))};
}
export function writeAudioSettings(next){
 const settings={muted:!!next.muted,volume:normalizeVolume(next.volume)};
 localStorage.setItem(KEYS.muted,settings.muted?"1":"0");
 localStorage.setItem(KEYS.volume,String(settings.volume));
 localStorage.setItem(LEGACY.muted,settings.muted?"1":"0");
 localStorage.setItem(LEGACY.volume,String(Math.round(settings.volume*100)));
 return settings;
}
export function publishAudioSettings(patch){
 const settings=writeAudioSettings({...readAudioSettings(),...patch});
 window.dispatchEvent(new CustomEvent("appAudioSettingsChanged",{detail:settings}));
 return settings;
}
export function subscribeAudioSettings(listener){
 const change=()=>listener(readAudioSettings());
 const storage=e=>{if(e.key===null||Object.values(KEYS).includes(e.key))change();};
 window.addEventListener("appAudioSettingsChanged",change);
 window.addEventListener("storage",storage);
 return()=>{window.removeEventListener("appAudioSettingsChanged",change);window.removeEventListener("storage",storage);};
}
