import * as THREE from '/vendor/three.module.js';
import {station,harbour,instrument,role,pipelineDock,repositoryIsland} from './workshop.js';
const container=document.getElementById('scene'), tip=document.getElementById('scene-tooltip');
let renderer, scene, camera, group, targets=[], liquids=[], bubbles=[], machines=[], data={jobs:[],appearance:{}}, theta=.5, phi=1.02, distance=24, drag=false, lastX=0,lastY=0;
try{renderer=new THREE.WebGLRenderer({antialias:true,alpha:true})}catch(e){container.textContent='3D rendering is unavailable on this device.';throw e}
renderer.setPixelRatio(Math.min(window.devicePixelRatio,2));renderer.setClearColor(0x000000,0);container.appendChild(renderer.domElement);
renderer.shadowMap.enabled=true;renderer.shadowMap.type=THREE.PCFSoftShadowMap;
scene=new THREE.Scene();scene.background=new THREE.Color(0xbde9e2);scene.fog=new THREE.FogExp2(0xbde9e2,.011);camera=new THREE.PerspectiveCamera(42,1,.1,200);scene.add(new THREE.HemisphereLight(0xffe6c6,0x5c6881,2.1));const sun=new THREE.DirectionalLight(0xfff3d9,2.4);sun.position.set(-21,32,14);sun.castShadow=true;sun.shadow.mapSize.set(2048,2048);Object.assign(sun.shadow.camera,{left:-48,right:48,top:35,bottom:-35,far:100});sun.shadow.normalBias=.035;sun.shadow.camera.updateProjectionMatrix();scene.add(sun);
const floor=new THREE.Mesh(new THREE.PlaneGeometry(500,500),new THREE.MeshStandardMaterial({color:0x55afba,roughness:1}));floor.receiveShadow=true;floor.rotation.x=-Math.PI/2;floor.position.y=-2.62;scene.add(floor);
function resize(){let w=container.clientWidth,h=container.clientHeight;if(!w||!h)return;renderer.setSize(w,h,false);camera.aspect=w/h;camera.updateProjectionMatrix()}new ResizeObserver(resize).observe(container);resize();
const cameraView=document.querySelector('#camera-view'), prev=document.querySelector('#prev-job'), next=document.querySelector('#next-job');
const aim=new THREE.Vector3(0,2,0), stations=new Map();
let focused='', overviewDistance=30, pipelineKey='', orderedJobs=[];
function cameraPosition(){
 camera.position.set(distance*Math.sin(phi)*Math.sin(theta),distance*Math.cos(phi),distance*Math.sin(phi)*Math.cos(theta)).add(aim);
 camera.lookAt(aim);
}
function frameStation(){
 if(focused && stations.has(focused)){
  const job=orderedJobs.find(job=>job.id===focused);
  const launching=job.status==='running' && role(job)==='launch';
  aim.copy(stations.get(focused)).y=launching?2.8:1.55;
  theta=.24;phi=1.03;distance=launching?11:7.8;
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
function label(text,sub){const canvas=document.createElement('canvas');canvas.width=512;canvas.height=160;const c=canvas.getContext('2d');c.fillStyle='#fff9dc';c.strokeStyle='#425440';c.lineWidth=7;c.textAlign='center';c.font='bold 34px sans-serif';c.strokeText(String(text).slice(0,24),256,54);c.fillText(String(text).slice(0,24),256,54);c.font='bold 23px sans-serif';c.strokeText(String(sub).slice(0,33),256,91);c.fillText(String(sub).slice(0,33),256,91);const t=new THREE.CanvasTexture(canvas),sprite=new THREE.Sprite(new THREE.SpriteMaterial({map:t,transparent:true,depthWrite:false}));sprite.scale.set(4,1.25,1);return sprite}
// Keep straight runs rigid and round only the corners. The open span between
// the two unions serves as a sight glass in the enamel pipe jacket.
function pipe(points, color, active) {
 const curve = new THREE.CurvePath();
 let start = points[0];
 for (let i = 1; i < points.length - 1; i++) {
  const corner = points[i];
  const trim = Math.min(.72, corner.distanceTo(points[i-1])*.4, corner.distanceTo(points[i+1])*.4);
  const approach = corner.clone().addScaledVector(points[i-1].clone().sub(corner).normalize(), trim);
  const exit = corner.clone().addScaledVector(points[i+1].clone().sub(corner).normalize(), trim);
  curve.add(new THREE.LineCurve3(start, approach));
  curve.add(new THREE.QuadraticBezierCurve3(approach, corner, exit));
  start = exit;
 }
 curve.add(new THREE.LineCurve3(start, points.at(-1)));
 const middle = Math.floor(points.length/2);
 const startSight = points[middle-1].clone().lerp(points[middle], .5);
 let center = 0, nearest = Infinity;
 for (let i=0;i<=100;i++) {
  const d=curve.getPointAt(i/100).distanceToSquared(startSight);
  if(d<nearest){nearest=d;center=i/100}
 }
 const half = Math.min(.25, .75/curve.getLength(),center*.75,(1-center)*.75);
 const unions = [center-half,center+half];
 for(const [lo,hi,glass] of [[0,unions[0],false],[...unions,true],[unions[1],1,false]]){
  const section = new THREE.Curve();
  section.getPoint = t => curve.getPointAt(lo+(hi-lo)*t);
  const jacket = new THREE.MeshStandardMaterial(glass ?
   {color:0xc2ffff,transparent:true,opacity:.18,depthWrite:false} :
   {color:0x297e82,metalness:.25,roughness:.34});
  group.add(new THREE.Mesh(new THREE.TubeGeometry(section, Math.max(4,Math.ceil((hi-lo)*60)),.34,16,false),jacket));
 }
 const liquidColor=new THREE.Color(color); liquidColor.offsetHSL(0, .25, -.26);const uniforms={time:{value:0},color:{value:liquidColor},flowing:{value:active?1:0}};const liquid=new THREE.Mesh(new THREE.TubeGeometry(curve,48,.285,12,false),new THREE.ShaderMaterial({uniforms,vertexShader:'varying vec2 vUv; void main(){vUv=uv; gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.0);}',fragmentShader:'uniform float time; uniform vec3 color; uniform float flowing; varying vec2 vUv; void main(){float wave=sin(vUv.x*35.0-time*7.0)*0.5+0.5; float shine=pow(max(0.0,sin(vUv.y*6.283)),5.0); float bubbles=pow(max(0.0,sin(vUv.x*90.0-time*7.0)*sin(vUv.y*18.0)),8.0); vec3 c=color*(0.35+0.65*wave*flowing)+vec3(0.18)*shine+vec3(0.9)*bubbles*flowing; gl_FragColor=vec4(c,1.0);}'}));group.add(liquid);liquids.push(uniforms);for(const t of unions){const ring=new THREE.Mesh(new THREE.TorusGeometry(.36,.085,8,16),new THREE.MeshStandardMaterial({color:0xd19a60,metalness:.35,roughness:.45}));ring.position.copy(curve.getPointAt(t));ring.quaternion.setFromUnitVectors(new THREE.Vector3(0,0,1),curve.getTangentAt(t).normalize());group.add(ring)}if(active)for(let n=0;n<5;n++){const bubble=new THREE.Mesh(new THREE.SphereGeometry(.24,12,10),new THREE.MeshBasicMaterial({color:0xf5ffd1}));group.add(bubble);bubbles.push({mesh:bubble,curve,offset:n/5})}}
function makeMachine(job,x,z,index,stageIndex){
 const root=new THREE.Group();
 root.position.set(x,0,z);group.add(root);
 stations.set(job.id,root.position);
 const draw=instrument(job,root), move=station(job,root);
 const started=Date.parse(job.started), duration=job.estimateSeconds;
 function updateMachine(t,now){
  const elapsed=Number.isFinite(started)?Math.max(0,(now-started)/1000):null;
  const timed=elapsed!==null && duration>0;
  const progress=timed?Math.min(.99,elapsed/duration):null;
  draw(timed?Math.ceil(duration-elapsed):null,job.status==='success'?1:job.status==='running'?progress:0);
  const phase=progress??(elapsed===null?.25:Math.min(.85,elapsed/60));
  move(t+index*.7+stageIndex*.3,job.status==='running'?(data.appearance?.motion?phase:.35):Number(job.status==='success'));
 }
 updateMachine(0,Date.now());
 if(job.status==='running')machines.push(updateMachine);
 root.traverse(part=>{if(part.isMesh){part.userData.job=job;targets.push(part)}});
}
function coupling(x,z,terminal){
 const fitting=new THREE.Mesh(new THREE.BoxGeometry(.83,.82,.83),new THREE.MeshStandardMaterial({color:0xc38c50,roughness:.45}));
 fitting.position.set(x,1,z);group.add(fitting);
 if(terminal){
  const tank=new THREE.Mesh(new THREE.CylinderGeometry(.63,.65,2.2,20),new THREE.MeshStandardMaterial({color:0xf1bd67}));
  tank.position.set(x,.16,z);group.add(tank);
  const lid=new THREE.Mesh(new THREE.CylinderGeometry(.7,.7,.15,20),new THREE.MeshStandardMaterial({color:0x355664}));
  lid.position.set(x,1.335,z);group.add(lid);
 }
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
 if(!islands)harbour(group,width+4,depth+6);
 visible.forEach((run,i)=>{
  const dock=new THREE.Group(),row=Math.floor(i/columns);
  const itemsInRow=Math.min(columns,visible.length-row*columns);
  dock.position.set((i%columns-(itemsInRow-1)/2)*across,-.1,(row-(rows-1)/2)*along);
  group.add(dock);
  if(islands)repositoryIsland(run,dock,i);
  else{
   const pulse=pipelineDock(run,dock);
   if(run.status==='running')machines.push(pulse);
  }
  dock.traverse(mesh=>{
   if(!mesh.isMesh)return;
   mesh.userData[islands?'repository':'pipeline']=run;mesh.castShadow=true;mesh.receiveShadow=true;targets.push(mesh);
  });
 });
 if(!runs.length)group.add(label(islands?'No repositories in view':'No pipelines in view',''));
 overviewDistance=Math.max(12,width/(.63*Math.max(.2,camera.aspect))+depth*.48,depth*1.35+6);
}
function changePage(delta){
 workspacePage+=delta;rebuild();frameStation();
}
document.querySelector('#prev-page').onclick=()=>changePage(-1);
document.querySelector('#next-page').onclick=()=>changePage(1);
function rebuild(){
 if(group){scene.remove(group);group.traverse(o=>{o.geometry?.dispose();if(o.material)(Array.isArray(o.material)?o.material:[o.material]).forEach(m=>{m.map?.dispose();m.dispose()})})}
 group=new THREE.Group();scene.add(group);targets=[];liquids=[];bubbles=[];machines=[];
 tip.classList.add('hidden');
 const islands=Array.isArray(data.repositories), workspace=islands||Array.isArray(data.pipelines);
 document.querySelector('#workspace-back').classList.toggle('hidden',islands);
 document.querySelector('#workspace-back').textContent=workspace?'‹  Repositories':'‹  Pipelines';
 document.querySelector('#job-controls').classList.toggle('hidden',workspace);
 document.querySelector('#workspace-pages').classList.add('hidden');
 document.querySelector('.scene-help').textContent=(islands?'SELECT AN ISLAND   ·   ':workspace?'CLICK A PIPELINE   ·   ':'')+'DRAG TO ORBIT   ·   RIGHT-DRAG TO PAN   ·   SCROLL TO ZOOM';
 if(workspace){buildWorkspace();return}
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
 const gap=3;
 const width=columns.reduce((sum,column)=>sum+2*column.halfWidth+gap,0)-gap;
 let edge=-width/2;
 for(const column of columns){
  column.left=edge;
  column.right=edge+2*column.halfWidth;
  edge=column.right+gap;
 }
 const depth=Math.max(0,...columns.map(({zs})=>zs.at(-1)-zs[0]));
 const back=-depth/2-3, flow=data.appearance?.flow||'#c7ff70';
 harbour(group,Math.max(14,width+8),depth+15);
 columns.forEach(({stage,list,zs,left,right},i)=>{
  const cx=(left+right)/2;
  const first=zs[0],last=zs.at(-1);
  const title=label(stage.name,`${stage.jobs.length} job${stage.jobs.length===1?'':'s'}`);title.position.set(cx,5.3,back-.5);group.add(title);
  const stagePad=new THREE.Mesh(new THREE.BoxGeometry(right-left+1,.35,last-first+5),new THREE.MeshStandardMaterial({color:i%2?0x405e56:0x4a6b60,roughness:1}));stagePad.position.set(cx,-1.13,0);group.add(stagePad);
  // Two manifolds distribute liquid through the actual jobs, then collect it.
  if(list.length>1){for(const x of [left,right])pipe([new THREE.Vector3(x,1,first),new THREE.Vector3(x,1,last)],flow,list.some(job=>job.status==='running'))}
  list.forEach((job,k)=>{const z=zs[k], y=1, machineX=list.length===1?cx:cx+(k%2===0?2:-2);makeMachine(job,machineX,z,k,i);coupling(left,z,i===0&&k===0);coupling(right,z,i===columns.length-1&&k===0);pipe([new THREE.Vector3(left,y,z),new THREE.Vector3(machineX-1.05,y,z)],flow,job.status==='running');pipe([new THREE.Vector3(machineX+1.05,y,z),new THREE.Vector3(right,y,z)],flow,job.status==='running')});
  // Raise and route the transfer pipe behind the machines, from this stage's
  // output manifold to the next stage's input manifold.
  if(i<columns.length-1){const nextLeft=columns[i+1].left, nextFirst=columns[i+1].zs[0], h=3.5+(i%2)*.7;
   pipe([new THREE.Vector3(right,1,first),new THREE.Vector3(right,h,first),new THREE.Vector3(right,h,back),new THREE.Vector3(nextLeft,h,back),new THREE.Vector3(nextLeft,h,nextFirst),new THREE.Vector3(nextLeft,1,nextFirst)],flow,list.some(job=>job.status==='running'))}
 });
 if(!jobs.length){const l=data.loading?label('Loading jobs…',''):label('No jobs available','Check access or try another run');l.position.y=2;group.add(l)}
 group.traverse(part=>{if(part.isMesh && !part.material.transparent){part.castShadow=true;part.receiveShadow=true}});
 overviewDistance=Math.max(25, width*.60+depth*.75+11, width/(1.45*Math.max(.2,camera.aspect))+depth*.6+10);camera.far=240;camera.updateProjectionMatrix();
}
function update(d){
 const key=JSON.stringify([!!d.repositories,d.repositoryKey,d.pipeline?.accountId,d.pipeline?.project,d.pipeline?.id]), changed=key!==pipelineKey;
 const previous=focused,oldPosition=stations.get(focused), oldDistance=overviewDistance;
 if(changed){focused='';workspacePage=0}
 data=d;pipelineKey=key;rebuild();
 if(changed || (!focused && overviewDistance!==oldDistance) || previous!==focused || (focused && !oldPosition?.equals(stations.get(focused))))frameStation();
}window.addEventListener('pipeline-scene-update',e=>update(e.detail));if(window.pipelineSceneData)update(window.pipelineSceneData);
function pick(e){
 const bounds=container.getBoundingClientRect();
 const pointer=new THREE.Vector2((e.clientX-bounds.left)/bounds.width*2-1,1-(e.clientY-bounds.top)/bounds.height*2);
 const ray=new THREE.Raycaster();ray.setFromCamera(pointer,camera);
 return ray.intersectObjects(targets,false)[0]?.object.userData;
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
   tip.classList.add('hidden');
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
container.addEventListener('wheel',e=>{e.preventDefault();distance=Math.max(10,Math.min(Math.max(100,overviewDistance),distance+e.deltaY*.015))},{passive:false});
function animate(t){requestAnimationFrame(animate);cameraPosition();const time=data.appearance?.motion?t*.001*(Number(data.appearance.speed)||1):0;for(const u of liquids)u.time.value=time;for(const b of bubbles)b.mesh.position.copy(b.curve.getPointAt((b.offset+time*.12)%1));const now=Date.now();for(const move of machines)move(time,now);renderer.render(scene,camera)}animate(0);
