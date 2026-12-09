import {InstancedMesh,Mesh,Vector3,MathUtils,Matrix4} from '/vendor/three.module.js';
import {mergeGeometries} from '/vendor/utils/BufferGeometryUtils.js';
import {machineMotion} from './machine-catalog.js';
import {instrument,moveReleaseRocket,stateInk} from './workshop.js';

const padHeight=-.955;
const templates=new Map(), requests=new Map();
const sharedResources=new WeakSet();
let loader;

function hasStandardPorts(root){
 return [['PORT_IN_01',-1],['PORT_OUT_01',1]].every(([name,sign])=>{
  const port=root.getObjectByName(name);
  return port?.parent===root && port.position.distanceTo(new Vector3(sign*1.05,1-padHeight,0))<.01 &&
   new Vector3(0,0,1).applyQuaternion(port.quaternion).dot(new Vector3(sign,0,0))>Math.cos(Math.PI/180);
 });
}

function staticParts(root,lamp,moving){
 const parts=[];
 root.traverse(part=>{
  if(!part.isMesh || part===lamp || part.children.length || Array.isArray(part.material) || part.material.transparent)return;
  for(let parent=part.parent;parent;parent=parent.parent)if(moving.includes(parent))return;
  parts.push(part);
 });
 return parts;
}

export function mergeStaticParts(root,lamp,moving=[]){
 const byMaterial=new Map();
 root.updateWorldMatrix(true,true);
 const toRoot=root.matrixWorld.clone().invert();
 const transform=new Matrix4();
 for(const part of staticParts(root,lamp,moving)){
  if(!byMaterial.has(part.material))byMaterial.set(part.material,[]);
  byMaterial.get(part.material).push(part);
 }
 for(const [material,parts] of byMaterial){
  if(parts.length<2)continue;
  const geometries=parts.map(part=>{
   const geo=part.geometry.index ? part.geometry.toNonIndexed() : part.geometry.clone();
   return geo.applyMatrix4(transform.multiplyMatrices(toRoot,part.matrixWorld));
  });
  const merged=mergeGeometries(geometries);
  for(const geo of geometries)geo.dispose();
  if(!merged)continue;
  for(const part of parts)part.removeFromParent();
  root.add(new Mesh(merged,material));
 }
}

export function instanceStaticParts(group){
 group.updateMatrixWorld(true);
 const batches=new Map();
 group.traverse(part=>{
  if(!part.userData.staticMachinePart && !part.userData.staticParkPart)return;
  const key=part.geometry.id+':'+part.material.id;
  if(!batches.has(key))batches.set(key,[]);
  batches.get(key).push(part);
 });
 for(const parts of batches.values()){
  if(parts.length<2)continue;
  const {geometry,material}=parts[0];
  const mesh=new InstancedMesh(geometry,material,parts.length);
  parts.forEach((part,index)=>{
   mesh.setMatrixAt(index,part.matrixWorld);
   // Keep the original mesh as the job's raycast target.
   part.visible=false;
  });
  group.add(mesh);
 }
}

export function loadMachineModel(variant){
 if(!requests.has(variant)){
  loader ??= import('/vendor/loaders/GLTFLoader.js').then(({GLTFLoader})=>new GLTFLoader());
  const request=loader
   .then(loader=>loader.loadAsync('/assets/machines/'+variant+'.glb'))
   .then(({scene})=>{
    const root=scene.getObjectByName('MCH_ROOT');
    const display=root?.getObjectByName('DISPLAY_MAIN');
    const lamp=root?.getObjectByName('STATUS_LAMP');
    const size=root?.userData.display_opening_m;
    const [pivotName,,,rangeKey]=machineMotion[variant];
    const pivot=root?.getObjectByName(pivotName), range=pivot?.userData[rangeKey];
    const rocket=root?.getObjectByName('RELEASE_ROCKET');
    const launchTravel=rocket?.userData.launch_travel_m;
    if(root?.userData.contract!=='machine-v1-proposal' || !hasStandardPorts(root) ||
       !display || !lamp?.isMesh || lamp.material?.name!=='MAT_STATUS_LENS' ||
       !Array.isArray(size) || size.length!==2 || !size.every(n=>Number.isFinite(n) && n>0) ||
       !Number.isFinite(range) || range<=0 ||
       (variant==='release' && (!Number.isFinite(launchTravel) || launchTravel<=0)))throw new Error('Invalid machine contract');
    const moving=rocket?[pivot,rocket]:[pivot];
    if(variant!=='build')mergeStaticParts(root,lamp,moving);
    for(const part of staticParts(root,lamp,moving))part.userData.staticMachinePart=true;
    root.traverse(part=>{
     if(!part.isMesh)return;
     sharedResources.add(part.geometry);
     for(const material of [part.material].flat())sharedResources.add(material);
    });
    templates.set(variant,root);
    return true;
   })
   .catch(error=>{console.warn('Machine model unavailable:',variant,error);return false});
  requests.set(variant,request);
 }
 return requests.get(variant);
}

export function mountMachine(variant,job,parent){
 const template=templates.get(variant);
 if(!template)return null;
 const model=template.clone(true);
 model.position.y=padHeight;
 const [pivotName,property,axis,rangeKey,direction,speed]=machineMotion[variant];
 const pivot=model.getObjectByName(pivotName);
 const lamp=model.getObjectByName('STATUS_LAMP');
 lamp.material=lamp.material.clone();
 if(job.status!=='pending'){
  const tint=stateInk[job.status] || stateInk.stopped;
  lamp.material.color.set(tint);
  lamp.material.emissive.set(tint);
  lamp.material.emissiveIntensity=.16;
 }
 const draw=instrument(job,model.getObjectByName('DISPLAY_MAIN'),model.userData.display_opening_m);
 const range=pivot.userData[rangeKey], rest=pivot[property][axis];
 const travel=direction*(property==='rotation'?MathUtils.degToRad(range):range);
 const continuous=property==='rotation' && range===360;
 const rocket=model.getObjectByName('RELEASE_ROCKET');
 const rocketRest=rocket?.position.y;
 parent.add(model);
 return {
  draw,
  move(time,_progress,motion,launchProgress){
   const phase=continuous ? (time*speed)%(2*Math.PI)/(2*Math.PI) : (1-Math.cos(time*speed))/2;
   pivot[property][axis]=job.status==='running' && motion ? rest+travel*phase : rest;
   if(rocket)moveReleaseRocket(rocket,rocketRest,rocket.userData.launch_travel_m,job.status,launchProgress);
  },
 };
}

export function retainSceneResources(part){
 if(!part.isMesh)return;
 sharedResources.add(part.geometry);
 for(const material of [part.material].flat())if(material)sharedResources.add(material);
}

export function disposeScenePart(part){
 if(part.isInstancedMesh)part.dispose();
 if(part.geometry && !sharedResources.has(part.geometry))part.geometry.dispose();
 for(const material of [part.material].flat()){
  if(material && !sharedResources.has(material)){
   material.map?.dispose();
   material.dispose();
  }
 }
}
