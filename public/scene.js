import * as THREE from '/vendor/three.module.js';
import {station,instrument,role} from './workshop.js';
import {pipelineDock,repositoryIsland} from './park-overviews.js';
import {addPipe,advanceLiquid,bufferTank,junction,tankPort,terminal} from './pneumatic-kit.js';
import {machineVariant} from './machine-catalog.js';
import {loadMachineModel,mountMachine,instanceStaticParts,disposeScenePart} from './machine-models.js';
import {makePark,meadowSky} from './park-scene.js';
const container=document.getElementById('scene'), tip=document.getElementById('scene-tooltip');
let renderer, scene, camera, group, targets=[], machines=[], data={jobs:[],appearance:{}}, theta=.5, phi=1.02, distance=24, drag=false, lastX=0,lastY=0;
try{renderer=new THREE.WebGLRenderer({antialias:true,alpha:true})}catch(e){container.textContent='3D rendering is unavailable on this device.';throw e}
renderer.setPixelRatio(Math.min(window.devicePixelRatio,2));renderer.setClearColor(0x000000,0);container.appendChild(renderer.domElement);
renderer.shadowMap.enabled=true;renderer.shadowMap.type=THREE.PCFShadowMap;
const parkFog=new THREE.Fog(meadowSky,38,148);
scene=new THREE.Scene();scene.background=new THREE.Color(meadowSky);scene.fog=parkFog;camera=new THREE.PerspectiveCamera(42,1,.1,260);scene.add(new THREE.HemisphereLight(0xffe6c6,0x5c6881,2.1));const sun=new THREE.DirectionalLight(0xfff3d9,2.4);sun.position.set(-21,32,14);sun.castShadow=true;sun.shadow.mapSize.set(2048,2048);Object.assign(sun.shadow.camera,{left:-48,right:48,top:35,bottom:-35,far:100});sun.shadow.normalBias=.035;sun.shadow.camera.updateProjectionMatrix();scene.add(sun);
let park, parkKey, redraw=true, lastClockSecond;
function resize(){let w=container.clientWidth,h=container.clientHeight;if(!w||!h)return;renderer.setSize(w,h,false);camera.aspect=w/h;camera.updateProjectionMatrix();redraw=true}new ResizeObserver(resize).observe(container);resize();
const cameraView=document.querySelector('#camera-view'), prev=document.querySelector('#prev-job'), next=document.querySelector('#next-job');
const aim=new THREE.Vector3(0,2,0), stations=new Map();
let focused='', overviewDistance=30, pipelineKey='', orderedJobs=[];
const pendingModels=new Set(), visibleModels=new Set(), authoredJobs=new Set();
const releaseStatuses=new Map(), activeLaunches=new Map(), launchMachines=new Map();
const launchDuration=1.65;
let launchClock=0,lastFrameTime=0;
function cameraPosition(){
 camera.position.set(distance*Math.sin(phi)*Math.sin(theta),distance*Math.cos(phi),distance*Math.sin(phi)*Math.cos(theta)).add(aim);
 camera.lookAt(aim);
}
function frameStation(){
 redraw=true;
 if(focused && stations.has(focused)){
  const job=orderedJobs.find(job=>job.id===focused);
  const release=machineVariant(job)==='release';
  const launching=job.status==='running' && !authoredJobs.has(job.id) && role(job)==='launch';
  aim.copy(stations.get(focused)).y=release?2.10:launching?2.8:1.55;
  theta=.24;phi=release ? .93 : 1.03;distance=release?8.7:launching?11:7.8;
 }else{
  const overview=data.pipelines || data.repositories;
  aim.set(0,overview?0:2,0);distance=overviewDistance;theta=overview ? .14 : .5;phi=overview ? .85 : 1.02;
 }
}
function selectCamera(id){
 focused=id;
 // Bring off-screen stages and lanes into the same bounded workshop.
 if(!id || !stations.has(id))rebuild();
 cameraView.value=id;frameStation();tip.classList.add('hidden');
}
cameraView.onchange=()=>selectCamera(cameraView.value);
function step(direction){
 if(!orderedJobs.length)return;
 const i=orderedJobs.findIndex(j=>j.id===focused);
 const pos=i<0?(direction>0?0:orderedJobs.length-1):(i+direction+orderedJobs.length)%orderedJobs.length;
 selectCamera(orderedJobs[pos].id);
}
prev.onclick=()=>step(-1);next.onclick=()=>step(1);
const wrap=container.closest('.scene-wrap'), fullscreen=document.querySelector('#fullscreen');
fullscreen.onclick=async()=>{
 try {
  if(document.fullscreenElement===wrap)await document.exitFullscreen();
  else await wrap.requestFullscreen();
 }catch{fullscreen.title='Fullscreen is unavailable in this window'}
};
document.addEventListener('fullscreenchange',()=>{
 fullscreen.textContent=document.fullscreenElement===wrap?'⛶  Exit full screen':'⛶  Full screen';
});
function label(text,sub,stage=false){
 const canvas=document.createElement('canvas');
 canvas.width=512;canvas.height=160;
 const c=canvas.getContext('2d');
 c.textAlign='center';
 if(stage){
  c.beginPath();c.roundRect(16,16,480,112,22);
  c.fillStyle='#243c34';c.fill();
  c.strokeStyle='#c3ae81';c.lineWidth=5;c.stroke();
  c.fillStyle='#fff4d8';c.font='bold 51px system-ui';c.fillText(String(text),256,67,430);
  c.fillStyle='#d5dec7';c.font='600 28px system-ui';c.fillText(String(sub),256,105,430);
 }else{
  c.fillStyle='#fff9dc';c.strokeStyle='#425440';c.lineWidth=7;
  c.font='bold 34px sans-serif';
  c.strokeText(String(text).slice(0,24),256,54);c.fillText(String(text).slice(0,24),256,54);
  c.font='bold 23px sans-serif';
  c.strokeText(String(sub).slice(0,33),256,91);c.fillText(String(sub).slice(0,33),256,91);
 }
 const map=new THREE.CanvasTexture(canvas);
 if(stage)map.colorSpace=THREE.SRGBColorSpace;
 const sprite=new THREE.Sprite(new THREE.SpriteMaterial({map,transparent:true,depthWrite:false}));
 sprite.scale.set(stage?4.7:4,stage?1.47:1.25,1);
 return sprite;
}
function makeMachine(job,x,z,index,stageIndex){
 const root=new THREE.Group();
 root.position.set(x,0,z);group.add(root);
 stations.set(job.id,root.position);
 const variant=machineVariant(job);
 visibleModels.add(variant);
 const model=mountMachine(variant,job,root);
 if(model)authoredJobs.add(job.id);
 else if(!pendingModels.has(variant)){
  pendingModels.add(variant);
  loadMachineModel(variant).then(ready=>{
   if(!ready || !visibleModels.has(variant))return;
   const job=orderedJobs.find(job=>job.id===focused);
   const launchingFallback=job?.status==='running' && machineVariant(job)!=='release' &&
    !authoredJobs.has(job.id) && role(job)==='launch';
   rebuild();
   if(launchingFallback && authoredJobs.has(job.id))frameStation();
  });
 }
 const draw=model?.draw || instrument(job,root), move=model?.move || station(job,root,variant);
 const started=Date.parse(job.started), duration=job.estimateSeconds;
 function updateMachine(t,now){
  const elapsed=Number.isFinite(started)?Math.max(0,(now-started)/1000):null;
  const timed=elapsed!==null && duration>0;
  const progress=timed?Math.min(.99,elapsed/duration):null;
  draw(timed?Math.ceil(duration-elapsed):null,job.status==='success'?1:job.status==='running'?progress:0);
  const phase=progress??(elapsed===null?.25:Math.min(.85,elapsed/60));
  const motion=data.appearance?.motion;
  const launch=activeLaunches.get(job.id);
  const launchProgress=launch===undefined?undefined:(launchClock-launch)/launchDuration;
  move(t+index*.7+stageIndex*.3,job.status==='running'?(motion?phase:.35):Number(job.status==='success'),motion,launchProgress);
 }
 updateMachine(0,Date.now());
 if(job.status==='running')machines.push(updateMachine);
 if(activeLaunches.has(job.id))launchMachines.set(job.id,updateMachine);
 root.traverse(part=>{if(part.isMesh){part.userData.job=job;targets.push(part)}});
}
const east=new THREE.Vector3(1,0,0), west=new THREE.Vector3(-1,0,0);
const north=new THREE.Vector3(0,0,-1), south=new THREE.Vector3(0,0,1);
const point=(x,z,y=1)=>new THREE.Vector3(x,y,z);

function setPark(width,depth,sites,foundations,overview=false){
 const key=JSON.stringify([width,depth,sites,foundations,overview]);
 if(key===parkKey)return;
 if(park){scene.remove(park);park.traverse(disposeScenePart)}
 park=makePark(width,depth,sites,foundations,{overview});
 scene.add(park);
 parkKey=key;
}
const pageSize=9;
let workspacePage=0;
function buildWorkspace(){
 const islands=Array.isArray(data.repositories);
 const runs=data.repositories||data.pipelines, pages=Math.max(1,Math.ceil(runs.length/pageSize));
 workspacePage=Math.min(workspacePage,pages-1);
 const visible=runs.slice(workspacePage*pageSize,(workspacePage+1)*pageSize);
 const columns=Math.max(1,Math.ceil(Math.sqrt(visible.length)));
 const rows=Math.ceil(visible.length/columns);
 document.querySelector('#workspace-pages').classList.toggle('hidden',pages===1);
 document.querySelector('#page-count').textContent=`${workspacePage+1} / ${pages}`;
 document.querySelector('#prev-page').disabled=workspacePage===0;
 document.querySelector('#next-page').disabled=workspacePage===pages-1;
 const across=islands?11:8, along=islands?9:5.8;
 const width=columns*across, depth=Math.max(1,rows)*along;
 const sites=[];
 visible.forEach((run,i)=>{
  const dock=new THREE.Group(),row=Math.floor(i/columns);
  const itemsInRow=Math.min(columns,visible.length-row*columns);
  dock.position.set((i%columns-(itemsInRow-1)/2)*across,-.955,(row-(rows-1)/2)*along);
  sites.push([dock.position.x,dock.position.z]);
  group.add(dock);
  if(islands)repositoryIsland(run,dock);
  else{
   const pulse=pipelineDock(run,dock,data.appearance);
   if(run.status==='running')machines.push(pulse);
  }
  dock.traverse(mesh=>{
   if(!mesh.isMesh)return;
   mesh.userData[islands?'repository':'pipeline']=run;mesh.castShadow=!mesh.material.transparent;mesh.receiveShadow=!mesh.material.transparent;targets.push(mesh);
  });
 });
 setPark(width+2,depth+2,sites,[],true);
 if(!runs.length)group.add(label(islands?'No repositories in view':'No pipelines in view',''));
 overviewDistance=Math.max(12,width/(.63*Math.max(.2,camera.aspect))+depth*.48,depth*1.35+6);
 parkFog.near=Math.max(38,overviewDistance+7);parkFog.far=parkFog.near+103;
}
function changePage(delta){
 workspacePage+=delta;rebuild();frameStation();
}
document.querySelector('#prev-page').onclick=()=>changePage(-1);
document.querySelector('#next-page').onclick=()=>changePage(1);
function rebuild(){
 redraw=true;
 if(group){scene.remove(group);group.traverse(disposeScenePart)}
 group=new THREE.Group();scene.add(group);targets=[];machines=[];
 launchMachines.clear();
 visibleModels.clear();authoredJobs.clear();
 tip.classList.add('hidden');
 const islands=Array.isArray(data.repositories), workspace=islands||Array.isArray(data.pipelines);
 document.querySelector('#workspace-back').classList.toggle('hidden',islands);
 document.querySelector('#workspace-back').textContent=workspace?'‹  Repositories':'‹  Pipelines';
 document.querySelector('#job-controls').classList.toggle('hidden',workspace);
 document.querySelector('#workspace-pages').classList.add('hidden');
 document.querySelector('.scene-help').textContent=(islands?'SELECT A REPOSITORY   ·   ':workspace?'CLICK A PIPELINE   ·   ':'')+'DRAG TO ORBIT   ·   RIGHT-DRAG TO PAN   ·   SCROLL TO ZOOM';
 if(workspace){buildWorkspace();return;}
 const jobs=data.jobs||[], stages=[];for(const j of jobs){let stage=stages.find(s=>s.name===j.stage);if(!stage){stage={name:j.stage,jobs:[]};stages.push(stage)}stage.jobs.push(j)}
 orderedJobs=stages.flatMap(stage=>stage.jobs);
 if(!orderedJobs.some(job=>job.id===focused))focused='';
 cameraView.replaceChildren(new Option('Overview',''),...orderedJobs.map(j=>new Option(j.name,j.id)));
 cameraView.value=focused;prev.disabled=next.disabled=!jobs.length;
 stations.clear();
 const selectedStage=stages.findIndex(stage=>stage.jobs.some(job=>job.id===focused));
 const stageOffset=Math.floor(Math.max(0,selectedStage)/8)*8;
 const columns=stages.slice(stageOffset,stageOffset+8).map(stage=>{
  const offset=Math.floor(Math.max(0,stage.jobs.findIndex(j=>j.id===focused))/8)*8;
  const list=stage.jobs.slice(offset,offset+8);
  const halfWidth=list.length>1?5:3;
  const laneSpacing=5.4;
  const zs=list.map((_,k)=>(k-(list.length-1)/2)*laneSpacing);
  return {stage,list,zs,halfWidth};
 });
 const gap=4.9;
 const width=columns.reduce((sum,column)=>sum+2*column.halfWidth+gap,0)-gap;
 let edge=-width/2;
 for(const column of columns){
  column.left=edge;
  column.right=edge+2*column.halfWidth;
  edge=column.right+gap;
 }
 const depth=Math.max(0,...columns.map(({zs})=>zs.at(-1)-zs[0]));
 const back=-depth/2-3, color=data.appearance?.flow, motion=data.appearance?.motion;
 const runPipe=(points,active,inspection=true)=>addPipe(group,points,{color,active,motion,inspection});
 const sites=[], foundations=[];
 columns.forEach(({stage,list,zs,left,right},i)=>{
  const cx=(left+right)/2;
  const title=label(stage.name,`${stage.jobs.length} job${stage.jobs.length===1?'':'s'}`,true);title.position.set(cx,4.7,back-.6);group.add(title);
  const running=list.some(job=>job.status==='running');
  const taps=zs.includes(0)?zs:[...zs,0].sort((a,b)=>a-b);

  // The center tap feeds each half of the inlet manifold and collects the
  // outlet. Even lane counts have a tee between their two innermost jobs.
  taps.forEach((z,k)=>{
   const lane=zs.indexOf(z);
   const branches=[...(k>0?[north]:[]),...(k<taps.length-1?[south]:[])];
   const directions=(jobSide,transferSide)=>[
    ...branches,...(lane>=0?[jobSide]:[]),...(z===0?[transferSide]:[]),
   ];
   junction(group,point(left,z),directions(east,west));
   junction(group,point(right,z),directions(west,east));
   foundations.push([left,z],[right,z]);
   if(k===0)return;
   const near=taps[k-1], negative=z<=0;
   const active=list.some((job,lane)=>job.status==='running' && (negative?zs[lane]<=near:zs[lane]>=z));
   const span=x=>[point(x,near+.48),point(x,z-.48)];
   runPipe(negative?span(left).reverse():span(left),active);
   runPipe(negative?span(right):span(right).reverse(),active);
  });

  list.forEach((job,k)=>{
   const z=zs[k], machineX=list.length===1?cx:cx+(k%2===0?2:-2);
   const active=job.status==='running';
   sites.push([machineX,z]);
   makeMachine(job,machineX,z,k,i);
   runPipe([point(left+.48,z),point(machineX-1.05,z)],active);
   runPipe([point(machineX+1.05,z),point(right-.48,z)],active);
  });

  if(i===0){
   const source=left-1.72;
   terminal(group,point(source,0),true);
   runPipe([point(source+tankPort,0),point(left-.48,0)],running,false);
  }
  const next=columns[i+1];
  if(!next){
   const end=right+1.72;
   terminal(group,point(end,0),false);
   runPipe([point(right+.48,0),point(end-tankPort,0)],running,false);
   return;
  }

  const nextRunning=next.list.some(job=>job.status==='running');
  // The gauge illustrates stage handoff activity. It has no provider reading.
  const waiting=stage.jobs.every(job=>job.status==='success') && next.stage.jobs.some(job=>job.status==='pending');
  const level=nextRunning ? (running ? .55 : .32) : (running || waiting ? .83 : .13);
  const carry=new THREE.Group();
  carry.name='BufferTransfer';
  group.add(carry);
  const center=(right+next.left)/2;
  bufferTank(carry,point(center,0),level,color);
  for(const [name,start,end,active] of [
   ['IncomingPipe',right+.48,center-tankPort,running],
   ['OutgoingPipe',center+tankPort,next.left-.48,nextRunning],
  ]){
   const link=new THREE.Group();
   link.name=name;
   carry.add(link);
   addPipe(link,[point(start,0),point(end,0)],{color,active,motion,inspection:'between-flanges',filled:active});
  }
 });
 setPark(Math.max(10,width),depth,sites,foundations);
 if(!jobs.length){const l=data.loading?label('Loading jobs…',''):label('No jobs available','Check access or try another run');l.position.y=2;group.add(l)}
 instanceStaticParts(group);
 group.traverse(part=>{if(part.isMesh && !part.material.transparent){part.castShadow=true;part.receiveShadow=true}});
 overviewDistance=Math.max(25, width*.60+depth*.75+11, width/(1.45*Math.max(.2,camera.aspect))+depth*.6+10);parkFog.near=Math.max(38,overviewDistance+7);parkFog.far=parkFog.near+103;camera.far=260;camera.updateProjectionMatrix();
}
function observeReleases(d,changed){
 if(changed){
  releaseStatuses.clear();
  activeLaunches.clear();
 }
 if(!d.appearance?.motion)activeLaunches.clear();
 for(const job of d.jobs||[]){
  if(machineVariant(job)!=='release')continue;
  const previous=releaseStatuses.get(job.id);
  if(job.status!=='success')activeLaunches.delete(job.id);
  else if(d.appearance?.motion && (previous==='pending' || previous==='running'))activeLaunches.set(job.id,launchClock);
  releaseStatuses.set(job.id,job.status);
 }
}
function update(d){
 const key=JSON.stringify([!!d.repositories,d.repositoryKey,d.pipeline?.accountId,d.pipeline?.project,d.pipeline?.id]), changed=key!==pipelineKey;
 const previous=focused,oldPosition=stations.get(focused), oldDistance=overviewDistance;
 if(changed){focused='';workspacePage=0}
 observeReleases(d,changed);
 data=d;pipelineKey=key;rebuild();
 if(changed || (!focused && overviewDistance!==oldDistance) || previous!==focused || (focused && !oldPosition?.equals(stations.get(focused))))frameStation();
}window.addEventListener('pipeline-scene-update',e=>update(e.detail));if(window.pipelineSceneData)update(window.pipelineSceneData);
function pick(e){
 const bounds=container.getBoundingClientRect();
 const pointer=new THREE.Vector2((e.clientX-bounds.left)/bounds.width*2-1,1-(e.clientY-bounds.top)/bounds.height*2);
 const ray=new THREE.Raycaster();ray.setFromCamera(pointer,camera);
 for(const {object} of ray.intersectObjects(targets,false)){
  // Instanced parts keep invisible meshes as hit targets. Hidden assemblies do not.
  let parent=object.parent;
  while(parent?.visible)parent=parent.parent;
  if(!parent)return object.userData;
 }
}
const panAxis=new THREE.Vector3();
function panCamera(dx,dy){
 const unitsPerPixel=2*distance*Math.tan(THREE.MathUtils.degToRad(camera.fov/2))/container.clientHeight;
 aim.addScaledVector(panAxis.setFromMatrixColumn(camera.matrixWorld,0),-dx*unitsPerPixel);
 aim.addScaledVector(panAxis.setFromMatrixColumn(camera.matrixWorld,1),dy*unitsPerPixel);
}
let press=null;
container.addEventListener('contextmenu',e=>e.preventDefault());
container.addEventListener('pointerdown',e=>{
 if((e.button!==0 && e.button!==2) || !e.isPrimary || press)return;
 press={x:e.clientX,y:e.clientY,button:e.button,pointerId:e.pointerId};drag=false;lastX=e.clientX;lastY=e.clientY;
 container.setPointerCapture(e.pointerId);
});
container.addEventListener('pointermove',e=>{
 if(!e.isPrimary)return;
 if(press){
  if(e.pointerId!==press.pointerId)return;
  if(Math.hypot(e.clientX-press.x,e.clientY-press.y)>5)drag=true;
  if(drag){
   const dx=e.clientX-lastX, dy=e.clientY-lastY;
   if(press.button===2)panCamera(dx,dy);
   else{
    theta-=dx*.006;
    phi=Math.max(.2,Math.min(1.48,phi+dy*.006));
   }
   redraw=true;tip.classList.add('hidden');
  }
  lastX=e.clientX;lastY=e.clientY;return;
 }
 const hit=pick(e), item=hit?.repository||hit?.pipeline||hit?.job;
 renderer.domElement.style.cursor=(hit?.repository||hit?.pipeline)?'pointer':'grab';
 tip.classList.toggle('hidden',!item);
 if(item){
  tip.replaceChildren(document.createTextNode(item.name));
  const small=document.createElement('small');
  small.textContent=[item.provider,item.project,item.review||item.branch,item.stage,item.status].filter(Boolean).join(' · ');
  tip.appendChild(small);
 }
});
container.addEventListener('pointerup',e=>{
 if(!press || press.pointerId!==e.pointerId)return;
 const click=press.button===0 && e.button===0 && !drag && Math.hypot(e.clientX-press.x,e.clientY-press.y)<=5;
 press=null;drag=false;
 const hit=click && pick(e);
 if(hit?.repository)window.dispatchEvent(new CustomEvent('repository-open',{detail:hit.repository}));
 if(hit?.pipeline)window.dispatchEvent(new CustomEvent('pipeline-open',{detail:hit.pipeline}));
});
container.addEventListener('lostpointercapture',e=>{if(press?.pointerId===e.pointerId){press=null;drag=false}});
container.addEventListener('pointerleave',()=>tip.classList.add('hidden'));
container.addEventListener('wheel',e=>{e.preventDefault();distance=Math.max(10,Math.min(Math.max(100,overviewDistance),distance+e.deltaY*.015));redraw=true},{passive:false});
function animate(t){
 requestAnimationFrame(animate);
 const now=Date.now(), second=Math.floor(now/1000);
 const motion=data.appearance?.motion;
 const speed=Number(data.appearance?.speed)||1;
 launchClock+=Math.max(0,t-lastFrameTime)*.001*speed;
 lastFrameTime=t;
 for(const [id,start] of activeLaunches){
  if(launchClock-start<launchDuration)continue;
  activeLaunches.delete(id);
  redraw=true;
 }
 const animating=motion && (machines.length || activeLaunches.size);
 // Static scenes can keep their last frame, with running captions refreshed each second.
 if(!redraw && !animating && !(machines.length && second!==lastClockSecond))return;
 redraw=false;lastClockSecond=second;
 cameraPosition();
 const time=motion?t*.001*speed:0;
 advanceLiquid(time);
 for(const move of machines)move(time,now);
 for(const [id,move] of launchMachines){
  move(time,now);
  if(!activeLaunches.has(id))launchMachines.delete(id);
 }
 renderer.render(scene,camera);
}
animate(0);
