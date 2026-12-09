import * as T from '/vendor/three.module.js';

const rules = [
 ['launch', /publish|deploy|release|rollout|upload|promote|ship/],
 ['lab', /test|spec|verify|validation|pytest|junit|check|coverage|lint|e2e|audit|scan/],
 ['forge', /build|compil|bundle|packag|assembl|docker|webpack|make/]
];
export function role(job) {
 for (const field of [job.name,job.stage]) {
  const match=rules.find(([,pattern])=>pattern.test(String(field).toLowerCase()));
  if(match)return match[0];
 }
 return 'pump';
}
const navy=0x284757, brass=0xf5b156, ivory=0xffeed2, red=0xe95843;
function kit(parent) {
 function mesh(shape,color,x,y,z){
  const m=new T.Mesh(shape,new T.MeshStandardMaterial({color,roughness:.48,flatShading:true}));
  m.position.set(x,y,z);parent.add(m);return m;
 }
 return {
  box:(w,h,d,c,x,y,z)=>mesh(new T.BoxGeometry(w,h,d),c,x,y,z),
  cyl:(a,b,h,c,x,y,z,n=24)=>mesh(new T.CylinderGeometry(a,b,h,n),c,x,y,z),
  ball:(r,c,x,y,z)=>mesh(new T.SphereGeometry(r,16,12),c,x,y,z)
 };
}
const stateText = {pending:'Standby', running:'Running', success:'Complete', failed:'Failed', stopped:'Stopped'};
export const stateInk = {pending:'#c5d3d5', running:'#ffcc70', success:'#97ecc2', failed:'#ffa18e', stopped:'#d0bfd9'};

export function instrument(job, root, opening) {
 if(!opening)kit(root).box(2.42,1.08,.17,navy,0,.49,.91);
 const canvas=document.createElement('canvas');
 canvas.width=768;canvas.height=320;
 const ctx=canvas.getContext('2d'), texture=new T.CanvasTexture(canvas);
 texture.colorSpace=T.SRGBColorSpace;
 const face=new T.Mesh(new T.PlaneGeometry(...(opening || [2.31,.96])),new T.MeshBasicMaterial({map:texture}));
 face.position.set(0,opening?0:.49,opening ? .004 : 1.001);root.add(face);
 let last='';
 return (remaining,progress)=>{
  const clock=remaining===null?'Timing unknown':remaining<=0?'Over estimate':
   '~'+Math.floor(remaining/60)+':'+String(remaining%60).padStart(2,'0')+' left';
  const caption=(stateText[job.status]||'Stopped')+(job.status==='running'?'   /   '+clock:'');
  const ticks=Math.round((progress??0)*16), key=caption+ticks;
  if(last===key)return;
  last=key;
  ctx.fillStyle='#192e36';ctx.fillRect(0,0,768,320);
  ctx.fillStyle='#fff4d8';ctx.font='bold 76px system-ui';ctx.fillText(job.name,36,116,696);
  ctx.fillStyle=stateInk[job.status]||stateInk.stopped;
  ctx.font='600 49px system-ui';ctx.fillText(caption,36,206,696);
  for(let i=0;i<16;i++){
   ctx.fillStyle=i<ticks?stateInk[job.status]:'#40565a';
   ctx.fillRect(36+i*44,246,36,25);
  }
  texture.needsUpdate=true;
 };
}

export function moveReleaseRocket(rocket,rest,travel,status,launchProgress){
 rocket.visible=status!=='success' || launchProgress!==undefined;
 rocket.position.y=rest+travel*Math.pow(launchProgress??0,2);
}

export function station(job,root,variant){
 const {box,cyl,ball}=kit(root);
 const type=variant==='release'?'launch':role(job);
 const paint={launch:0x47829c,lab:0x55aaa0,forge:0xe49343,pump:0x9775ad}[type];
 // Both pipe faces terminate on the common sealed service cabinet.
 box(2.6,.18,2.1,navy,0,-.865,0);
 box(1.92,2.16,1.66,paint,0,.305,0);
 box(2.12,.13,1.88,ivory,0,1.45,0);
 for(const side of [-1,1])cyl(.43,.43,.09,brass,side*1.005,1,0).rotation.z=Math.PI/2;
 const running=job.status==='running', done=job.status==='success';
 const moving=new T.Group();root.add(moving);
 const deck=1.515;
 if(type==='launch'){
  cyl(.76,.87,.19,navy,0,deck+.095,0);
  moving.position.y=deck+.19;
  const r=kit(moving);
  r.cyl(.20,.31,.23,navy,0,.115,0);
  r.cyl(.36,.27,.25,red,0,.355,0);
  r.cyl(.36,.36,.92,ivory,0,.94,0);
  r.cyl(.012,.36,.61,red,0,1.705,0);
  r.ball(.15,0x307b9b,0,1.05,.34).scale.z=.3;
  for(let i=0;i<3;i++){
   const a=i*Math.PI*2/3;
   const fin=r.cyl(.04,.18,.51,red,.35*Math.sin(a),.40,.35*Math.cos(a),3);
   fin.rotation.y=a;
  }
  if(variant==='release'){
   const rest=moving.position.y;
   return (_time,_progress,_motion,launchProgress)=>moveReleaseRocket(moving,rest,3.15,job.status,launchProgress);
  }
  const fire=r.cyl(.16,.01,1,0xffac37,0,0,0);
  moving.visible=!done;
  fire.visible=running;
  return (t,progress)=>{
   const lift=running?2.9*Math.pow(Math.max(0,(progress-.23)/.77),1.35):0;
   moving.position.y=deck+.19+lift;
   fire.scale.y=(.12+lift*.48)*(1+.12*Math.sin(t*21));
   fire.position.y=-fire.scale.y/2;
  };
 }
 if(type==='lab'){
  for(const [x,r,h,color] of [[-.48,.32,.56,0x9761e2],[.39,.40,.73,0x20cfc3]]){
   cyl(r+.06,r+.09,.12,navy,x,deck+.06,0);
   cyl(r,r,.10,color,x,deck+.17,0);
   cyl(.115,r,h,color,x,deck+.22+h/2,0);
   cyl(.115,.115,.32,ivory,x,deck+.38+h,0);
   cyl(.16,.16,.08,navy,x,deck+.58+h,0);
  }
  const vapor=[0,1,2].map(i=>ball(.09+i*.018,0xa9ffe3,.39,0,0));
  for(const v of vapor)v.visible=running;
  if(done)cyl(.16,.16,.22,brass,.39,deck+1.46,0);
  return (t,progress)=>vapor.forEach((v,i)=>{const u=(t*.55+i/3)%1;v.position.set(.39+.14*Math.sin(u*6),deck+1.43+u*(.38+progress*.85),0);v.scale.setScalar(Math.sin(Math.PI*u))});
 }
 if(type==='forge'){
  for(const x of [-.8,.8])box(.18,1.56,.31,navy,x,deck+.78,-.22);
  box(1.78,.26,.54,brass,0,deck+1.69,-.22);
  box(1.3,.16,.86,navy,0,deck+.08,0);
  box(done?.86:.54,done?.13:.24,.46,done?brass:0xff8448,0,deck+.28,0);
  const ram=box(.74,.23,.64,ivory,0,0,0);
  const rod=cyl(.11,.11,1,navy,0,0,-.12);
  return (t,progress)=>{ram.position.y=deck+.52+(running?.64*(.5+.5*Math.cos(t*3))*(.4+.6*progress):.64);const bottom=ram.position.y+.115,top=deck+1.56;rod.scale.y=top-bottom;rod.position.y=(top+bottom)/2};
 }
 cyl(.27,.44,.28,navy,0,deck+.14,0);
 const wheel=cyl(.65,.65,.24,brass,0,deck+.40,0,8);
 for(let i=0;i<4;i++){const blade=kit(wheel).box(.34,.18,.16,navy,0,.21,0);blade.rotation.y=i*Math.PI/2;blade.position.x=.36*Math.cos(blade.rotation.y);blade.position.z=-.36*Math.sin(blade.rotation.y)}
 return (t,progress)=>{wheel.rotation.y=running?t*1.6:done?Math.PI/4:0;wheel.position.y=deck+.40+.14*progress};
}
