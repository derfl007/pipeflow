import * as T from '/vendor/three.module.js';

export const meadowSky=0xd4e7df;
const groundLevel=-1.24;
const padDepth=.285;

function stoneGeometry(){
 const contour=new T.Shape();
 contour.moveTo(-.78,-1); contour.lineTo(.79,-1); contour.lineTo(1,-.77);
 contour.lineTo(1,.79); contour.lineTo(.78,1); contour.lineTo(-.79,1);
 contour.lineTo(-1,.78); contour.lineTo(-1,-.77); contour.closePath();
 const geo=new T.ExtrudeGeometry(contour,{depth:.8,bevelThickness:.10,bevelSize:.05,bevelSegments:1,steps:1});
 return geo.translate(0,0,-.8).rotateX(-Math.PI/2);
}


// Low-poly contours are edited at the vertex level so each kit piece has a
// distinct outline while still batching as one reusable mesh.
function shapedStone(){
 const geometry=new T.IcosahedronGeometry(1,1);
 const pos=geometry.attributes.position;
 for(let i=0;i<pos.count;i++){
  const x=pos.getX(i), y=pos.getY(i), z=pos.getZ(i);
  const ledge=1+.13*Math.cos(x*7+z*13)+.10*Math.sin(y*11-z*4);
  pos.setXYZ(i,x*ledge+.14*y,Math.min(.73,Math.max(-.55,y*ledge)),z*ledge);
 }
 geometry.computeVertexNormals();
 return geometry;
}

function foliageProfile(profile,ridges){
 const shape=new T.LatheGeometry(profile.map(([r,y])=>new T.Vector2(r,y)),15);
 const pos=shape.attributes.position;
 for(let i=0;i<pos.count;i++){
  const x=pos.getX(i),y=pos.getY(i),z=pos.getZ(i);
  const angle=Math.atan2(z,x);
  const wave=Math.cos(angle*ridges);
  pos.setXYZ(i,x*(1+.11*wave),y+.08*wave*Math.hypot(x,z),z*(1+.11*wave));
 }
 shape.computeVertexNormals();
 return shape;
}

export function makePark(width,depth,sites,foundations,{overview=false}={}){
 const park=new T.Group();
 const halfWidth=width/2, halfDepth=depth/2;
 const front=halfDepth+3.1, rear=-halfDepth-8;
 let seed=127;
 const random=()=>{
  seed=(Math.imul(seed,1664525)+1013904223)>>>0;
  return seed/4294967296;
 };
 const between=(a,b)=>a+(b-a)*random();
 function height(x,z){
  const clearance=Math.max(Math.abs(x)-halfWidth-3,Math.abs(z)-halfDepth-4.8,0);
  const rise=T.MathUtils.smoothstep(clearance,0,20);
  const edge=Math.exp(-Math.pow((z-rear+6)/13,2));
  return groundLevel+rise*(.42+1.15*(Math.sin(x*.117+z*.089)*.5+.5)+
   2.6*edge*(Math.sin(x*.154+.7)*.5+.5)+1.2*Math.sin(z*.12-x*.075)**2);
 }
 const terrain=new T.PlaneGeometry(width+216,depth+216,112,100);
 terrain.rotateX(-Math.PI/2);
 const points=terrain.attributes.position;
 const colors=new Float32Array(points.count*3);
 const low=new T.Color(0x667c51), high=new T.Color(0xa2b77b), color=new T.Color();
 for(let i=0;i<points.count;i++){
  const x=points.getX(i), z=points.getZ(i);
  points.setY(i,height(x,z));
  const patch=.42+.17*Math.sin(x*.27+Math.sin(z*.19))+.13*Math.cos(z*.32+x*.12)+
   .12*Math.sin(z*.72-x*.41)+.048*Math.sin(z*1.86+x*1.32);
  color.copy(low).lerp(high,patch).toArray(colors,i*3);
 }
 terrain.setAttribute('color',new T.BufferAttribute(colors,3));
 terrain.computeVertexNormals();
 const lawn=new T.Mesh(terrain,new T.MeshStandardMaterial({vertexColors:true,roughness:1}));
 lawn.receiveShadow=true;
 park.add(lawn);

 const batches=[];
 const instance=new T.Object3D();
 function batch(geometry,shadows,side=T.FrontSide){
  const pieces=[];
  batches.push(()=>{
   const mesh=new T.InstancedMesh(geometry,new T.MeshStandardMaterial({roughness:.93,side}),pieces.length);
   pieces.forEach(({matrix,tint},i)=>{mesh.setMatrixAt(i,matrix);mesh.setColorAt(i,tint)});
   mesh.castShadow=shadows;mesh.receiveShadow=shadows;
   park.add(mesh);
  });
  return (tint,x,y,z,sx,sy,sz,yaw=0,tilt=0)=>{
   instance.position.set(x,y,z);
   instance.rotation.set(0,yaw,tilt);
   instance.scale.set(sx,sy,sz);
   instance.updateMatrix();
   pieces.push({matrix:instance.matrix.clone(),tint:new T.Color(tint)});
  };
 }
 const masonry=batch(stoneGeometry(),true);
 const pathStone=batch(stoneGeometry(),false);
 const rock=batch(shapedStone(),true);
 const turf=batch(stoneGeometry(),true);
 const tuft=new T.BufferGeometry();
 tuft.setAttribute('position',new T.Float32BufferAttribute([
  -.45,0,0, -.10,0,.03, -.66,.62,-.13,
  -.19,0,.04, .16,0,.09, -.12,1,.18,
  .13,0,.11, .38,0,.06, .62,.82,.16,
  -.04,0,-.17, .17,0,-.15, .24,.71,-.54,
  -.11,0,.17, .09,0,.19, -.04,.66,.57,
 ],3));
 tuft.computeVertexNormals();
 const grass=batch(tuft,false,T.DoubleSide);
 const blossoms=batch(foliageProfile([[0,-.3],[.58,-.12],[1,.17],[.68,.37],[.24,.15],[0,.14]],5),false);
 const pollen=batch(new T.SphereGeometry(1,7,5),false);
 const trunks=batch(new T.CylinderGeometry(.065,.14,1,7),true);
 const crowns=batch(foliageProfile([[0,-.80],[.62,-.68],[.93,-.33],[1,.12],[.78,.57],[.40,.80],[0,.88]],5),true);
 const needles=batch(foliageProfile([[0,-.36],[.66,-.41],[1,-.38],[.79,-.23],[.48,.06],[.24,.39],[.08,.56],[0,.57]],5),true);

 for(const [x,z] of sites){
  const sx=overview?3.55:1.52, sz=overview?2.45:1.45;
  masonry(0x918b75,x,groundLevel+.10,z,sx,.19,sz);
  masonry(0xbab39a,x,groundLevel+padDepth-.016,z,sx-.03,.18,sz-.04);
  if(overview){
   turf(0x809962,x,groundLevel+.311,z-1.10,sx-.16,.06,1.08);
   for(const side of [-1,1]){
    const plantX=x+side*2.99;
    turf(0x849b62,plantX,groundLevel+.318,z-.15,.42,.070,1.53);
    for(let i=0;i<5;i++){
     const px=plantX+between(-.18,.18), pz=z+between(-1.3,1.16);
     grass(0x648050,px,-.92,pz,.26,.23,.26,between(-3,3));
     blossoms(i%2?0xa38bb1:0xe6cf86,px,-.69,pz,.083,.061,.083);
     pollen(0xf1df9d,px,-.659,pz,.024,.015,.024);
    }
    rock(0xa6a089,plantX,-.91,z-.98,.42,.25,.37,side);
   }
  }
 }
 for(const [x,z,terminal] of foundations){
  if(terminal)continue; // Terminal models include their own layered pad.
  masonry(0xa49d82,x,groundLevel+padDepth-.02,z,.61,.25,.61);
 }

 // Follow the front edge of the work area with an irregular stone walkway.
 const trail=x=>front+.43*Math.sin(x*.24)+.19*Math.sin(x*.57);
 for(let x=-halfWidth-2.8;x<halfWidth+3;x+=between(.89,1.19)){
  const z=trail(x)+between(-.12,.12);
  pathStone(random()<.25?0xac9f81:0xbcb094,x,height(x,z)+.075,z,
   between(.32,.49),.13,between(.42,.64),between(-.24,.24));
  if(random()<.18)pathStone(0xa99e81,x+.32,height(x,z)+.04,z+.49,.18,.09,.19,between(-.8,.8));
 }
 if(overview){
  const frontRows=[...new Set(sites.map(([,z])=>z+3.38))];
  for(const z of frontRows){
   const stops=sites.filter(site=>Math.abs(site[1]+3.38-z)<.001);
   const from=stops[0][0]-2.9, to=stops.at(-1)[0]+3;
   for(let x=from;x<to;x+=between(.65,.94)){
    const pz=z+between(-.12,.12);
    pathStone(random()<.36?0xada489:0xb8ae96,x,height(x,pz)+.068,pz,
     between(.26,.41),.15,between(.31,.44),between(-.25,.25));
   }
  }
 }
 for(const [x,z] of sites){
  if(!overview&&z<halfDepth-1)continue;
  const stepZ=z+(overview?2.84:1.89);
  pathStone(0xb5ab90,x,height(x,stepZ)+.08,stepZ,.49,.18,.34,between(-.15,.15));
 }

 const foliage=[0x547742,0x68884b,0x789950,0x91a461];
 function tree(x,z,size,pine){
  const y=height(x,z), turn=between(-Math.PI,Math.PI), lean=between(-.12,.12);
  trunks(0x79664b,x,y+.50*size,z,size,1.4*size,size,turn,lean);
  if(pine){
   for(let j=0;j<3;j++){
    const radius=size*(.72-j*.14);
    needles([0x4e754f,0x62845a,0x779364][j],x,y+size*(.97+j*.46),z,
     radius,.91*size,radius,turn+j*.35);
   }
   return;
  }
  trunks(0x79664b,x-.17*size,y+.94*size,z,size*.59,.78*size,size*.59,0,.68);
  trunks(0x79664b,x+.15*size,y+1.01*size,z,size*.67,.83*size,size*.67,0,-.63);
  for(const [dx,dy,dz,r] of [[-.43,1.19,.06,.65],[.42,1.31,-.07,.62],[-.04,1.24,.39,.62],
    [.09,1.75,-.10,.66],[-.32,1.55,-.33,.51]]){
   const tx=dx*Math.cos(turn)-dz*Math.sin(turn), tz=dx*Math.sin(turn)+dz*Math.cos(turn);
   crowns(foliage[Math.floor(random()*foliage.length)],x+tx*size,y+dy*size,z+tz*size,
    r*size,r*size*between(.76,1.23),r*size,turn+dy);
  }
 }
 // Leave breaks between groves and a clear band around the entire job layout.
 for(let x=-halfWidth-8;x<halfWidth+10;x+=between(5,8)){
  const z=rear-between(1,9);
  tree(x,z,between(1.05,1.82),random()<.26);
  if(random()<.67)tree(x+between(1.65,2.7),z+between(-2,1.4),between(.65,1.16),random()<.36);
 }
 for(const side of [-1,1]){
  for(let z=rear-10;z<front+3;z+=between(5,8)){
   tree(side*(halfWidth+between(7,15)),z,between(.92,1.75),random()<.4);
  }
 }
 for(let x=-halfWidth-25;x<halfWidth+26;x+=between(6,11)){
  const z=rear-between(20,36);
  tree(x,z,between(1.25,2.15),random()<.5);
 }
 // Low, irregular clumps break up the grass near the path and the grove edges.
 for(let x=-halfWidth-15;x<halfWidth+16;x+=between(2,4.2)){
  for(const z of [rear-between(0,12),trail(x)+between(2.1,7.3)]){
   for(let j=0;j<12;j++){
    const px=x+between(-1.6,1.6), pz=z+between(-1.4,1.4);
    grass(foliage[j%foliage.length],px,height(px,pz)-.02,pz,
     between(.15,.55),between(.10,.31),between(.16,.42),between(-3,3));
   }
   if(random()<.36){
    const r=between(.36,1.15);
    rock(0x96917d,x,height(x,z)+r*.14,z,r,r*.49,r*.70,between(-3,3));
    rock(0xa19a85,x+r*.91,height(x+r*.91,z+.32),z+.32,r*.44,r*.33,r*.46,between(-3,3));
   }
  }
 }
 const petals=[0xe7d59b,0xb496cb,0xeee7c6];
 for(let x=-halfWidth-5;x<halfWidth+6;x+=between(1.7,3.8)){
  const z=trail(x)+(random()<.7?1:-1)*between(.83,1.21);
  const scale=between(.8,1.36), flower=petals[Math.floor(random()*petals.length)];
  if(random()<.28){
   const r=between(.22,.55);
   rock(0x96917d,x,height(x,z)+r*.17,z,r,r*.49,r*.73,between(-2,2));
  }
  const stems=Math.floor(between(3,7));
  for(let j=0;j<stems;j++){
   const px=x+between(-.43,.43), pz=z+between(-.30,.30), y=height(px,pz);
   const h=scale*between(.10,.24);
   grass(foliage[j%foliage.length],px,y-.01,pz,.23,h,.19,between(-3,3));
   if(random()<.72){
    blossoms(flower,px,y+h*1.12,pz,.071*scale,.044*scale,.071*scale,between(-3,3));
    pollen(0xe4c977,px,y+h*1.12+.015*scale,pz,.019*scale,.014*scale,.019*scale);
   }
  }
 }
 batches.forEach(add=>add());
 return park;
}
