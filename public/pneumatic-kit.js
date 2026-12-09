import * as T from 'three';
import {GLTFLoader} from '/vendor/loaders/GLTFLoader.js';
import {authorParkKit,pipeProfile} from './park-kit-models.js';
import {mergeStaticParts,retainSceneResources} from './machine-models.js';

const expected=['Sleeve','SightGlass','TransferGlass','Elbow','Union','Junction','Support','Source','Terminal','Buffer','TankSocket','PortCap','Depot','LampSeat','Sign'];
const library=await new GLTFLoader().loadAsync('/assets/park/park-kit.glb').then(({scene})=>{
 if(![...expected,'CollectorLamp'].every(name=>scene.getObjectByName(name))){
  throw new Error('Incomplete park kit');
 }
 return scene;
}).catch(error=>{
 console.warn('Using editable park kit geometry',error);
 return authorParkKit();
});

for(const name of expected){
 const template=library.getObjectByName(name);
 mergeStaticParts(template);
 template.traverse(part=>{
  if(!part.isMesh)return;
  retainSceneResources(part);
  part.userData.staticParkPart=!part.material.transparent;
 });
}

const up=new T.Vector3(0,1,0);
const {bore,elbow,tankPort}=pipeProfile;
export {tankPort};
const liquidGeometry=new T.CylinderGeometry(bore-.013,bore-.013,1,24);
retainSceneResources({isMesh:true,geometry:liquidGeometry});
const travel={value:0};

export function advanceLiquid(time){
 travel.value=time*1.15;
}

export function parkPart(root,name,position){
 const model=library.getObjectByName(name).clone();
 model.position.copy(position);
 root.add(model);
 return model;
}

function sleeve(root,name,a,b){
 const axis=b.clone().sub(a);
 const placed=parkPart(root,name,a.clone().lerp(b,.5));
 placed.quaternion.setFromUnitVectors(up,axis.clone().normalize());
 placed.scale.y=axis.length();
 return placed;
}

function union(root,position,direction){
 parkPart(root,'Union',position).quaternion.setFromUnitVectors(up,direction);
}

export function junction(root,center,directions){
 parkPart(root,'Support',new T.Vector3(center.x,center.y-1.955,center.z));
 parkPart(root,'Junction',center);
 for(const direction of directions){
  const shoulder=center.clone().addScaledVector(direction,.22);
  const lip=center.clone().addScaledVector(direction,.48);
  sleeve(root,'Sleeve',shoulder,lip);
  union(root,lip,direction);
 }
}

const tankDirections=[new T.Vector3(-1,0,0),new T.Vector3(1,0,0)];

function tank(root,center,kind,ports,scale){
 const model=parkPart(root,kind,center.clone().addScaledVector(up,-1.955*scale));
 model.scale.setScalar(scale);
 for(const [index,direction] of tankDirections.entries()){
  const face=center.clone().addScaledVector(direction,tankPort*scale);
  const socket=parkPart(root,'TankSocket',face);
  socket.quaternion.setFromUnitVectors(up,direction);
  socket.scale.setScalar(scale);
  if(!ports[index]){
   const cap=parkPart(root,'PortCap',face);
   cap.quaternion.copy(socket.quaternion);
   cap.scale.setScalar(scale);
  }
 }
 return model;
}

export function terminal(root,center,source,scale=1){
 return tank(root,center,source?'Source':'Terminal',[!source,source],scale);
}

export function bufferTank(root,center,level,color='#acd687'){
 const model=tank(root,center,'Buffer',[true,true],1);
 const gauge=model.getObjectByName('BufferGauge');
 const tint=new T.Color(color);
 const material=new T.MeshStandardMaterial({color:tint,roughness:.43});
 const liquid=new T.Mesh(new T.BoxGeometry(.498,1,.013),material);
 liquid.name='BufferLiquid';
 liquid.scale.y=.68*level;
 liquid.position.set(0,-.34+liquid.scale.y/2,.143);
 gauge.add(liquid);
}

// Route layout is in world units. The fixed-radius elbows leave their adjoining
// straights tangent and preserve the bore. Only a straight hosts a sight glass.
export function pipeLayout(points){
 const straights=[], elbows=[];
 let a=points[0],distance=0;
 for(let i=1;i<points.length-1;i++){
  const corner=points[i];
  const enter=corner.clone().sub(a).normalize();
  const exit=points[i+1].clone().sub(corner).normalize();
  const approach=corner.clone().addScaledVector(enter,-elbow);
  const end=corner.clone().addScaledVector(exit,elbow);
  const length=a.distanceTo(approach);
  straights.push({a,b:approach,length,distance});
  elbows.push({position:approach.clone().addScaledVector(exit,elbow),enter,exit});
  distance+=length+Math.PI*.5*elbow;
  a=end;
 }
 const b=points.at(-1);
 straights.push({a,b,distance,length:a.distanceTo(b)});
 return {straights,elbows};
}

function liquidWindow(root,a,b,{color,active,motion,scale},offset){
 const length=a.distanceTo(b);
 const uniforms={
  travel,color:{value:new T.Color(color)},
  span:{value:length},offset:{value:offset},activity:{value:active?1:0},
  moving:{value:active&&motion?1:0},
 };
 const material=new T.ShaderMaterial({
  uniforms,
  vertexShader:`
   uniform float span;
   uniform float offset;
   varying float metres;
   varying vec3 radial;
   void main(){
    metres=position.y*span+offset;
    radial=mat3(modelMatrix)*vec3(normal.x,0.001,normal.z);
    gl_Position=projectionMatrix * modelViewMatrix * vec4(position,1.0);
   }`,
  fragmentShader:`
   uniform float travel;
   uniform vec3 color;
   uniform float activity;
   uniform float moving;
   varying float metres;
   varying vec3 radial;
   void main(){
    float phase=fract((metres-travel*moving)/0.88);
    float edge=max(fwidth(metres/0.88),0.012);
    float front=smoothstep(0.13-edge,0.13+edge,phase);
    float back=1.0-smoothstep(0.41-edge,0.41+edge,phase);
    float packet=front*back*activity;
    float rim=(1.0-smoothstep(0.16,0.21,phase))*front*activity;
    float light=max(0.0,dot(normalize(radial),normalize(vec3(-0.45,0.87,0.34))));
    float highlight=smoothstep(0.83,0.96,light);
    vec3 fill=mix(color,vec3(0.31,0.43,0.29),0.22);
    vec3 ink=fill*(0.30+0.22*light+0.30*packet)+vec3(0.23)*rim+vec3(0.19)*highlight;
    gl_FragColor=vec4(ink,1.0);
    #include <colorspace_fragment>
   }`,
 });
 const axis=b.clone().sub(a);
 const liquid=new T.Mesh(liquidGeometry,material);
 liquid.name='LiquidWindow';
 liquid.position.copy(a).lerp(b,.5);
 liquid.quaternion.setFromUnitVectors(up,axis.normalize());
 liquid.scale.set(scale,length,scale);
 root.add(liquid);
}

export function addPipe(root,points,{color='#acd687',active=false,motion=false,scale=1,inspection=true,filled=true}={}){
 const layout=pipeLayout(points);
 for(const {position,enter,exit} of layout.elbows){
  const radial=exit.clone().negate();
  const basis=new T.Matrix4().makeBasis(radial,enter,new T.Vector3().crossVectors(radial,enter));
  parkPart(root,'Elbow',position).quaternion.setFromRotationMatrix(basis);
 }
 const window=inspection ? layout.straights.reduce((best,line)=>line.length>best.length?line:best) : null;
 function span(name,a,b){
  const part=sleeve(root,name,a,b);
  part.scale.x=part.scale.z=scale;
 }
 for(const line of layout.straights){
  const {a,b,length,distance}=line;
  if(line===window && inspection==='between-flanges'){
   span('TransferGlass',a,b);
   if(filled)liquidWindow(root,a,b,{color,active,motion,scale},distance+length/2);
   continue;
  }
  if(line!==window||length<1.38){
   span('Sleeve',a,b);
   continue;
  }
  const glassLength=Math.min(1.38, length*.53);
  const lo=a.clone().lerp(b,.5-glassLength/(2*length));
  const hi=a.clone().lerp(b,.5+glassLength/(2*length));
  const axis=b.clone().sub(a).normalize();
  span('Sleeve',a,lo);
  span('SightGlass',lo,hi);
  span('Sleeve',hi,b);
  for(const end of [lo,hi]){
   const fitting=parkPart(root,'Union',end);
   fitting.quaternion.setFromUnitVectors(up,axis);
   fitting.scale.setScalar(scale);
  }
  liquidWindow(root,lo,hi,{color,active,motion,scale},distance+length/2);
 }
}
