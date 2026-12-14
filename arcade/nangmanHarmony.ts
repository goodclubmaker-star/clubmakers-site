// Original harmonic arrangements for the existing offline Web Audio synthesizer.
export type HarmonyMode = "major" | "minor";
const major = [0,2,4,5,7,9,11];
const minor = [0,2,3,5,7,8,10];
const pc=(n:number)=>((n%12)+12)%12;
export function chordVoicing(mode:HarmonyMode,rootOffset:number):readonly number[]{
 const degree=pc(rootOffset);
 // Spread seventh/ninth voicings; the bass is rendered separately.
 if(degree===7)return [4,10,14,19]; // dominant ninth
 if(mode==="minor"){
  if(degree===0||degree===5)return [3,10,14,19]; // minor ninth
  return [4,11,14,19];
 }
 if(degree===2||degree===4||degree===9)return [3,10,14,19];
 return [4,11,14,19];
}
export function scaleLead(mode:HarmonyMode,rootOffset:number,note:number):number{
 const scale=mode==="major"?major:minor;
 // A dominant harmony in a minor tune uses the raised leading tone.
 const allowed=mode==="minor"&&pc(rootOffset)===7?[0,2,5,7,8,11]:scale;
 if(allowed.includes(pc(rootOffset+note)))return note;
 for(let d=1;d<=2;d++){
  if(allowed.includes(pc(rootOffset+note-d)))return note-d;
  if(allowed.includes(pc(rootOffset+note+d)))return note+d;
 }
 return note;
}
export function bassNote(step:number,original:number):number{
 return step===0||step===8?0:original===0?0:7;
}
