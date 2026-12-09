import * as T from 'three';

// Editable, metre-scale geometry for the engineering park kit. Straight
// sleeves, glass and unions are authored on +Y; elbow arcs start on +X in XY.
export const pipeProfile = Object.freeze({radius:.34,bore:.28,elbow:.72,tankPort:.80});
const enamel = (color, roughness=.65, metalness=.05) =>
 new T.MeshStandardMaterial({color,roughness,metalness});
const teal=enamel(0x487f7a), ivory=enamel(0xe3d8bf), brass=enamel(0xb88c50,.46,.32),
 dark=enamel(0x344b4d), rubber=enamel(0x263936), terra=enamel(0xb76d51),
 limestone=enamel(0xb9b39d), mortar=enamel(0x8e8a77);
const glass=new T.MeshStandardMaterial({color:0xc2ece4,roughness:.22,transparent:true,opacity:.2,depthWrite:false});

function mesh(root,geometry,material,x=0,y=0,z=0){
 const part=new T.Mesh(geometry,material);
 part.position.set(x,y,z);
 root.add(part);
 return part;
}
function turned(root,material,profile,x=0,y=0,z=0){
 return mesh(root,new T.LatheGeometry(profile.map(([r,h])=>new T.Vector2(r,h)),24),material,x,y,z);
}
function ring(root,material,radius,thickness,x,y,z){
 return mesh(root,new T.TorusGeometry(radius,thickness,8,24),material,x,y,z);
}
function extrusion(points,depth,bevel){
 const outline=new T.Shape(points.map(([x,y])=>new T.Vector2(x,y)));
 const geometry=new T.ExtrudeGeometry(outline,{depth,bevelEnabled:true,bevelSize:bevel,bevelThickness:bevel,bevelSegments:2});
 return geometry.translate(0,0,-depth/2);
}
function plate(root,material,w,h,d,x,y,z,bevel=.04){
 const geom=extrusion([[-w/2,-d/2],[w/2,-d/2],[w/2,d/2],[-w/2,d/2]],h,bevel);
 return mesh(root,geom.rotateX(-Math.PI/2),material,x,y,z);
}
function fastener(root,x,y,z){
 return mesh(root,new T.CylinderGeometry(.038,.041,.035,6),dark,x,y,z);
}
function unions(root){
 turned(root,rubber,[[.28,-.105],[.366,-.105],[.385,-.082],[.385,.082],[.366,.105],[.28,.105]]);
 turned(root,brass,[[.37,-.074],[.414,-.074],[.432,-.054],[.432,.054],[.414,.074],[.37,.074]]);
 for(let i=0;i<6;i++){
  const angle=i*Math.PI/3;
  fastener(root,.397*Math.cos(angle),.080,.397*Math.sin(angle));
 }
}
function support(root){
 plate(root,mortar,.88,.14,.81,0,.08,0,.055);
 plate(root,limestone,.80,.13,.73,0,.23,0,.045);
 plate(root,dark,.58,.105,.52,0,.372,0);
 turned(root,dark,[[0,.40],[.19,.40],[.23,.46],[.16,.63],[.15,1.48],[.22,1.55],[0,1.55]]);
 turned(root,teal,[[.16,.62],[.196,.65],[.196,1.36],[.16,1.43]]);
 plate(root,teal,.50,.18,.49,0,1.55,0,.075);
 for(const x of [-.21,.21])for(const z of [-.19,.19])fastener(root,x,.448,z);
}

function bufferGauge(root){
 const gauge=new T.Group();
 gauge.name='BufferGauge';
 gauge.position.set(0,1.64,.602);
 gauge.scale.y=1.24;
 gauge.rotation.x=-.13;
 root.add(gauge);
 const rim=[[-.36,-.44],[.36,-.44],[.39,-.40],[.39,.40],[.34,.44],[-.34,.44],[-.39,.40],[-.39,-.40]];
 mesh(gauge,extrusion(rim,.15,.035),dark);
 mesh(gauge,extrusion(rim.map(([x,y])=>[x*.81,y*.86]),.035,.014),rubber,0,0,.104);
 for(const side of [-1,1]){
  const rail=plate(gauge,brass,.05,.058,.727,side*.305,0,.126,.012);
  rail.rotation.x=Math.PI/2;
  for(const height of [-.365,.365]){
   const bolt=fastener(gauge,side*.30,height,.165);
   bolt.rotation.x=Math.PI/2;
  }
 }
 const pane=new T.PlaneGeometry(.53,.71);
 mesh(gauge,pane,glass,0,0,.158);
 for(const y of [-.23,0,.23]){
  mesh(gauge,new T.PlaneGeometry(.072,.012),ivory,-.215,y,.161);
 }
 const glare=new T.MeshBasicMaterial({color:0xe9fff4,transparent:true,opacity:.27,depthWrite:false});
 mesh(gauge,new T.PlaneGeometry(.021,.62),glare,.187,0,.162);
 const lip=plate(gauge,brass,.60,.075,.09,0,-.377,.119,.012);
 lip.rotation.x=Math.PI/2;
}

function terminal(root,kind){
 plate(root,mortar,1.66,.41,1.49,0,-.015,0,.07);
 plate(root,limestone,1.59,.18,1.42,0,.28,0,.06);
 for(const x of [-.46,.46])plate(root,dark,.31,.14,.86,x,.465,0,.055);
 turned(root,dark,[[0,.50],[.46,.50],[.57,.60],[.57,.74],[.51,.79],[0,.79]]);
 const rise=.92;
 turned(root,teal,[[0,.71],[.46,.71],[.56,.84],[.58,1.02],[.615,1.67],[.615,2.05+rise],
  [.59,2.23+rise],[.48,2.32+rise],[0,2.32+rise]]);
 turned(root,ivory,[[.4,2.09],[.61,2.09],[.64,2.14],[.64,2.24],[.60,2.30],[.46,2.38],[0,2.38]],0,rise);
 turned(root,brass,[[0,2.35],[.125,2.35],[.125,2.48],[.09,2.52],[0,2.52]],0,rise);
 if(kind==='buffer'){
  bufferGauge(root);
  turned(root,brass,[[.61,2.95],[.63,2.95],[.63,2.99],[.61,2.99]]);
  turned(root,dark,[[0,2.48],[.19,2.48],[.19,2.54],[.135,2.58],[0,2.58]],0,rise);
  return;
 }

 // The source and collector retain their matching front pressure dials.
 const dial=new T.Group();
 dial.position.set(0,1.42,.545);
 dial.rotation.x=Math.PI/2;
 root.add(dial);
 turned(dial,brass,[[0,0],[.225,0],[.241,.045],[.235,.088],[0,.088]]);
 turned(dial,ivory,[[0,.091],[.184,.091],[.185,.101],[0,.101]]);
 for(let i=0;i<5;i++){
  const angle=-Math.PI*.78+i*Math.PI*.39;
  const tick=plate(dial,dark,.012,.008,.040,.141*Math.sin(angle),.106,.141*Math.cos(angle),.002);
  tick.rotation.y=angle;
 }
 plate(dial,terra,.016,.01,.129,.027,.111,.040,.002).rotation.y=.68;
 turned(dial,dark,[[0,.114],[.028,.114],[.028,.126],[0,.126]]);

 if(kind==='source'){
  const wheel=ring(root,terra,.26,.044,0,2.51+rise,0);
  wheel.rotation.x=-Math.PI/2;
  for(let i=0;i<3;i++)plate(root,terra,.48,.045,.045,0,2.51+rise,0,.012).rotation.y=i*Math.PI/3;
 }else{
  turned(root,dark,[[0,2.47],[.14,2.47],[.19,2.51],[.19,2.59],[.15,2.64],[0,2.64]],0,rise);
  turned(root,ivory,[[.15,2.51],[.195,2.51],[.195,2.55],[.15,2.55]],0,rise);
  const lamp=new T.Group();
  lamp.name='CollectorLamp';
  lamp.position.set(.31,2.30+rise,.31);
  root.add(lamp);
 }
}

function tankSocket(root){
 // The skirt embeds in the casting. The flat face at zero mates to the pipe.
 turned(root,teal,[[.28,-.38],[.40,-.38],[.40,-.25],[.38,-.16],[.34,-.11],
  [.34,0],[.28,0],[.28,-.38]]);
 turned(root,brass,[[.33,-.105],[.394,-.105],[.414,-.080],[.414,-.018],[.395,0],[.33,0]]);
 for(let i=0;i<6;i++){
  const angle=i*Math.PI/3;
  fastener(root,.369*Math.cos(angle),.007,.369*Math.sin(angle));
 }
}
function tankCap(root){
 turned(root,rubber,[[0,-.008],[.334,-.008],[.334,.025],[0,.025]]);
 turned(root,ivory,[[0,.016],[.325,.016],[.325,.041],[.298,.066],[0,.066]]);
 const bar=plate(root,brass,.26,.033,.066,0,.074,0,.018);
 bar.rotation.y=Math.PI/4;
}
function depot(root){
 plate(root,mortar,3.98,.20,2.2,0,.10,0,.08);
 plate(root,limestone,3.91,.15,2.14,0,.29,0,.06);
 plate(root,dark,3.27,.21,1.56,0,.48,-.10,.055);
 const facade=[[-1.60,.55],[1.60,.55],[1.60,1.93],[0,2.60],[-1.60,1.93]];
 mesh(root,extrusion(facade,1.52,.052),ivory,0,0,-.10);
 const roof=[[-1.84,1.92],[0,2.75],[1.84,1.92],[1.74,1.82],[0,2.59],[-1.74,1.82]];
 mesh(root,extrusion(roof,1.85,.045),teal,0,0,-.10);
 for(const side of [-1,1]){
  const rail=plate(root,brass,1.97,.062,.060,side*.9,2.30,.88,.012);
  rail.rotation.z=-side*.43;
 }
 const frontPanel=(material,outline,depth,x,y,z)=>
  mesh(root,extrusion(outline,depth,.028),material,x,y,z);
 frontPanel(dark,[[-.55,0],[.55,0],[.55,.88],[.40,1.05],[-.40,1.05],[-.55,.88]],.12,0,.58,.70);
 frontPanel(teal,[[-.44,0],[.44,0],[.44,.81],[.33,.94],[-.33,.94],[-.44,.81]],.06,0,.59,.79);
 const pane=[[-.34,-.23],[.34,-.23],[.34,.23],[-.34,.23]];
 for(const x of [-1.04,1.04]){
  frontPanel(teal,pane,.10,x,1.34,.70);
  frontPanel(dark,pane.map(([a,b])=>[a*.81,b*.75]),.07,x,1.34,.77);
  plate(root,ivory,.046,.33,.06,x,1.34,.825,.008);
  plate(root,ivory,.56,.035,.06,x,1.34,.825,.008);
  plate(root,limestone,.77,.10,.26,x,1.07,.77,.025);
 }
 plate(root,brass,.05,.22,.07,.29,1.00,.85,.015);
 plate(root,limestone,1.36,.16,.53,0,.48,.94,.045);
}

// Each root is a named template. Modular fittings share the machine bore and
// keep all decorative swelling outside its Ø0.56 m clearance.
export function authorParkKit(){
 const kit=new T.Group();
 const model=(name,build)=>{
  const root=new T.Group();
  root.name=name;
  build(root);
  kit.add(root);
 };
 const {radius,bore,elbow}=pipeProfile;
 model('Sleeve',root=>turned(root,teal,[[bore,-.5],[radius,-.5],[radius,.5],[bore,.5],[bore,-.5]]));
 model('SightGlass',root=>turned(root,glass,[[radius,-.5],[radius,.5]]));
 model('TransferGlass',root=>{
  const jacket=new T.MeshStandardMaterial({color:0xaad7da,roughness:.28,transparent:true,opacity:.27,depthWrite:false});
  turned(root,jacket,[[radius,-.5],[radius,.5]]);
  const reflection=new T.MeshBasicMaterial({color:0xe7faf4,transparent:true,opacity:.36,depthWrite:false});
  mesh(root,new T.CylinderGeometry(radius+.003,radius+.003,1,3,1,true,-.87,.14),reflection);
  mesh(root,new T.CylinderGeometry(radius+.003,radius+.003,1,2,1,true,-.59,.05),reflection);
 });
 model('Elbow',root=>mesh(root,new T.TorusGeometry(elbow,radius,16,24,Math.PI/2),teal));
 model('Union',unions);
 model('Junction',root=>turned(root,teal,[[0,-.37],[.26,-.37],[.35,-.28],[.402,-.16],
  [.42,0],[.402,.16],[.35,.28],[.26,.37],[0,.37]]));
 model('Support',support);
 model('Source',root=>terminal(root,'source'));
 model('Terminal',root=>terminal(root,'terminal'));
 model('Buffer',root=>terminal(root,'buffer'));
 model('TankSocket',tankSocket);
 model('PortCap',tankCap);
 model('Depot',depot);
 model('LampSeat',root=>turned(root,dark,[[0,0],[.18,0],[.18,.08],[.137,.14],[0,.14]]));
 model('Sign',root=>{
  plate(root,mortar,6.36,.20,2.07,0,.14,0,.09);
  for(const x of [-2.57,2.57])plate(root,dark,.26,.70,.99,x,.55,-.46,.05);
  const frame=plate(root,brass,6.23,.16,1.88,0,1.06,0,.047);
  frame.rotation.x=Math.PI/2-.58;
 });
 return kit;
}
