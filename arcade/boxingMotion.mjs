// P43-C: deliberate one-shot motion trigger, not a six-class punch recognizer.
// Gravity-free acceleration remains on the phone; only key pulses are transmitted.
const thresholds={gentle:2.4,normal:3.5,firm:4.8};
export function createMotionTrigger(){
 let baseline=null,samples=[],armedUntil=0,above=0,lastTime=-Infinity,lastFire=-Infinity,level="normal";
 const reset=()=>{baseline=null;samples=[];armedUntil=0;above=0;lastTime=-Infinity;lastFire=-Infinity};
 return {
  reset,
  setSensitivity(v){if(Object.hasOwn(thresholds,v)){level=v;armedUntil=0;above=0}},
  get calibrated(){return baseline!==null},
  get armed(){return armedUntil>0},
  arm(now){if(!baseline||!Number.isFinite(now)||now-lastFire<450||now-lastTime>250)return false;armedUntil=now+5000;above=0;return true},
  disarm(){armedUntil=0;above=0},
  sample(a,now){
   if(!Number.isFinite(now)||now<=lastTime)return {kind:"ignored"};
   if(!a||![a.x,a.y,a.z].every(Number.isFinite)){armedUntil=0;above=0;return {kind:"unavailable"}}
   if(now-lastTime>250&&lastTime!==-Infinity){armedUntil=0;above=0;if(!baseline)samples=[]}
   lastTime=now;
   const mag=Math.hypot(a.x,a.y,a.z);
   if(!baseline){
    if(mag>1.5){samples=[];return {kind:"calibrating",count:0}}
    samples.push([a.x,a.y,a.z]);
    if(samples.length<16)return {kind:"calibrating",count:samples.length};
    baseline=[0,1,2].map(i=>samples.reduce((sum,v)=>sum+v[i],0)/samples.length);
    samples=[];return {kind:"ready"};
   }
   const delta=Math.hypot(a.x-baseline[0],a.y-baseline[1],a.z-baseline[2]);
   if(!armedUntil)return {kind:"idle"};
   if(now>armedUntil){armedUntil=0;above=0;return {kind:"expired"}}
   if(delta>15){armedUntil=0;above=0;return {kind:"too-strong"}}
   above=delta>=thresholds[level]?above+1:0;
   if(above<2)return {kind:"armed"};
   armedUntil=0;above=0;lastFire=now;return {kind:"punch"};
  }
 };
}
