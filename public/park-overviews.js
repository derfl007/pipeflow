import * as T from 'three';
import {stateInk} from './workshop.js';
import {addPipe,parkPart,tankPort,terminal} from './pneumatic-kit.js';

const statusText={pending:'Standby',running:'Running',success:'Complete',failed:'Failed',stopped:'Stopped'};
const east=new T.Vector3(1,0,0), west=new T.Vector3(-1,0,0);

export function pipelineDock(run,root,appearance){
 const color=appearance?.flow;
 const active=run.status==='running';
 const source=new T.Vector3(-2.33,1.64,-.83), end=new T.Vector3(2.33,1.64,-.83);
 const scale=.84;
 terminal(root,source,true,scale);
 const collector=terminal(root,end,false,scale);
 addPipe(root,[source.clone().addScaledVector(east,tankPort*scale),end.clone().addScaledVector(west,tankPort*scale)],
  {color,active,motion:appearance?.motion,scale});
 const ink=stateInk[run.status]||stateInk.stopped;
 const lens=new T.Mesh(new T.SphereGeometry(.145,16,12),
  new T.MeshStandardMaterial({color:ink,emissive:ink,emissiveIntensity:.13,roughness:.43}));
 const lamp=collector.getObjectByName('CollectorLamp');
 lens.position.y=.23;
 parkPart(lamp,'LampSeat',new T.Vector3());
 lamp.add(lens);
 overviewSign(root,run.name,run.review||run.branch||'Unknown branch',
  (statusText[run.status]||'Stopped')+'   ·   #'+run.id,ink);
 return (time,_now)=>{lens.material.emissiveIntensity=.13+.10*Math.sin(time*3)};
}

export function repositoryIsland(repo,root){
 parkPart(root,'Depot',new T.Vector3(0,0,-1.03));
 overviewSign(root,repo.name,repo.provider,repo.count+' pipeline'+(repo.count===1?'':'s'),'#dee6b8');
}

function overviewSign(root,title,subtitle,detail,ink){
 parkPart(root,'Sign',new T.Vector3(0,0,1.32));
 const canvas=document.createElement('canvas');
 canvas.width=896;canvas.height=268;
 const ctx=canvas.getContext('2d');
 ctx.fillStyle='#283e35';ctx.fillRect(0,0,896,268);
 ctx.fillStyle='#faf1db';ctx.font='700 68px system-ui';ctx.fillText(title,30,83,836);
 ctx.fillStyle='#e3eadc';ctx.font='600 49px system-ui';ctx.fillText(subtitle,30,159,836);
 ctx.fillStyle=ink;ctx.font='650 44px system-ui';ctx.fillText(detail,30,232,836);
 const map=new T.CanvasTexture(canvas);map.colorSpace=T.SRGBColorSpace;
 const face=new T.Mesh(new T.PlaneGeometry(6.10,1.84),new T.MeshBasicMaterial({map}));
 face.position.set(0,1.139,1.441);face.rotation.x=-.58;root.add(face);
}
