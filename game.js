import * as THREE from 'https://cdn.jsdelivr.net/npm/three@0.170.0/build/three.module.js';

const canvas = document.querySelector('#scene');
const renderer = new THREE.WebGLRenderer({canvas, antialias:true, alpha:false});
renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 1.7));
renderer.setSize(window.innerWidth, window.innerHeight);
renderer.shadowMap.enabled = true;
renderer.shadowMap.type = THREE.PCFSoftShadowMap;
renderer.outputColorSpace = THREE.SRGBColorSpace;
renderer.toneMapping = THREE.ACESFilmicToneMapping;
renderer.toneMappingExposure = 1.08;
const scene = new THREE.Scene();
scene.background = new THREE.Color('#65736d');
scene.fog = new THREE.FogExp2('#778078', .016);
const camera = new THREE.PerspectiveCamera(76, window.innerWidth / window.innerHeight, .08, 100);
const player = new THREE.Group(); player.position.set(0, 0, 13); scene.add(player); player.add(camera); camera.position.set(0, 1.68, 0);
let yaw = 0, pitch = 0, started = false, ended = false, soundOn = true;
const clock = new THREE.Clock();
const raycaster = new THREE.Raycaster();
const interactPrompt = document.querySelector('#interact-prompt');
const toast = document.querySelector('#toast');
const overlay = document.querySelector('#start-overlay');
const resultOverlay = document.querySelector('#result-overlay');
const hostiles = [], civilians = [], colliders = [], effects = [];
let ammo = 30, reserve = 120, shots = 0, hits = 0, rescued = 0, elapsed = 0, health = 4, fireCooldown = 0, reloadTimer = 0, recoil = 0, spread = 0, toastTimer = 0, muzzleTimer = 0;
let audioContext = null;

const mat = (color, roughness=.8, metalness=0) => new THREE.MeshStandardMaterial({color, roughness, metalness});
const M = {
  concrete: mat('#555e58'), floor: mat('#343c37'), dark: mat('#171d1a',.43,.48), steel: mat('#69736e',.38,.75), faded: mat('#a6a393'), cream: mat('#c5c0a9'), black: mat('#101411',.35,.35), yellow: mat('#e0b644'), lime: mat('#c5e65a'), red: mat('#9e493c'), blue: mat('#31434b'), wood: mat('#80654a'), light: new THREE.MeshStandardMaterial({color:'#fff1d2',emissive:'#ffdf9a',emissiveIntensity:2})
};
const boxGeo = new THREE.BoxGeometry(1,1,1);
function box(parent, x,y,z, sx,sy,sz, material, cast=true, receive=true){
  const mesh = new THREE.Mesh(boxGeo, material); mesh.position.set(x,y,z); mesh.scale.set(sx,sy,sz); mesh.castShadow=cast; mesh.receiveShadow=receive; parent.add(mesh); return mesh;
}
function cylinder(parent, x,y,z, radius, length, material, axis='y', sides=16){
  const mesh = new THREE.Mesh(new THREE.CylinderGeometry(radius,radius,length,sides), material);
  mesh.position.set(x,y,z); if(axis==='x') mesh.rotation.z=Math.PI/2; if(axis==='z') mesh.rotation.x=Math.PI/2; mesh.castShadow=true; parent.add(mesh); return mesh;
}
function sphere(parent,x,y,z,sx,sy,sz,material){const m=new THREE.Mesh(new THREE.SphereGeometry(1,18,14),material);m.position.set(x,y,z);m.scale.set(sx,sy,sz);m.castShadow=true;parent.add(m);return m;}
function addCollider(mesh){colliders.push(mesh);return mesh;}

// Soft industrial daylight, warm practical lamps and pools of dusty light.
scene.add(new THREE.HemisphereLight('#b9c9bd','#242b25',2.0));
const keyLight = new THREE.DirectionalLight('#ffdfad',2.6); keyLight.position.set(-7,12,8); keyLight.castShadow=true; keyLight.shadow.mapSize.set(1024,1024); keyLight.shadow.camera.left=-22;keyLight.shadow.camera.right=22;keyLight.shadow.camera.top=24;keyLight.shadow.camera.bottom=-24;keyLight.shadow.bias=-.0003;scene.add(keyLight);
const fill = new THREE.DirectionalLight('#a9c5cc',1.0);fill.position.set(9,8,-12);scene.add(fill);
for(const [x,z] of [[-7,-3],[0,-9],[7,2],[-7,12],[7,-14]]){const lamp=new THREE.PointLight('#f0d7a1',75,13,2);lamp.position.set(x,5.25,z);scene.add(lamp);box(scene,x,5.9,z,.8,.08,.28,M.dark,false);box(scene,x,5.83,z,.48,.035,.16,M.light,false);}

// Modular warehouse shell, deliberately readable as a training compound.
box(scene,0,-.22,0,30,.4,42,M.floor,false);
for(let x=-14;x<=14;x+=2){box(scene,x,.005,0,.025,.02,41.5,mat('#626b62'),false,false);}
for(let z=-20;z<=20;z+=2){box(scene,0,.006,z,29.5,.02,.025,mat('#626b62'),false,false);}
box(scene,-15,3,0,.5,6,42,M.concrete);box(scene,15,3,0,.5,6,42,M.concrete);
box(scene,0,6,-20,30,.4,2,M.concrete);box(scene,0,6,20,30,.4,2,M.concrete);
// Corrugated wall ribs and upper beams.
for(let z=-18;z<=18;z+=1.25){box(scene,-14.72,3,z,.12,5.7,.045,mat('#707971'),false);box(scene,14.72,3,z,.12,5.7,.045,mat('#707971'),false);}
for(let z=-16;z<=16;z+=8){box(scene,0,5.35,z,29,.22,.28,M.dark);}
for(let x=-12;x<=12;x+=8){box(scene,x,5.32,0,.22,.22,39,M.dark);}
// Loading doors, hazard-striped posts, signage and wall-mounted details.
for(const x of [-9,9]){box(scene,x,2.1,-19.72,7.3,4.2,.12,M.dark);for(let y=.45;y<4.2;y+=.48)box(scene,x,y,-19.62,6.95,.055,.05,mat('#737b72'),false);box(scene,x-3.85,2.2,-19.5,.28,4.5,.45,M.yellow);box(scene,x+3.85,2.2,-19.5,.28,4.5,.45,M.yellow);}
box(scene,0,4.35,-19.7,5.3,.65,.16,M.dark);box(scene,0,4.35,-19.58,4.8,.035,.03,M.lime,false);
// Plain lane markers without readable in-world labels.
for(const [x,z] of [[-8,7],[7,-3],[0,-13]]){
  box(scene,x,2.3,z,.82,.52,.08,M.dark,false);
  box(scene,x,2.57,z,.82,.035,.09,M.lime,false);
}
// Cover islands: stacked shipping crates, concrete barriers, pallets and utility cabinets.
function crate(x,y,z,sx,sy,sz,material=M.wood){const g=new THREE.Group();g.position.set(x,y,z);scene.add(g);addCollider(box(g,0,sy/2,0,sx,sy,sz,material));for(const xx of [-sx/2+.12,sx/2-.12])box(g,xx,sy/2,sz/2+.012,.075,sy-.08,.035,mat('#aa936b'));for(const yy of [.18,sy-.18])box(g,0,yy,sz/2+.012,sx-.1,.055,.04,mat('#aa936b'));return g;}
crate(-9,0,3,2.5,1.55,2.1);crate(-9,1.55,3,1.35,1.15,1.35);
crate(8,0,8,2.5,1.7,2.2);crate(8,1.7,8,2.5,1.35,2.2);
crate(3,0,-5,2.9,1.45,1.7,M.dark);crate(-4,0,-10,2.6,1.2,2.1);
for(const [x,z,rot] of [[-3,5,0],[4,2,Math.PI/2],[-6,-4,Math.PI/2],[10,-10,0]]){const b=box(scene,x,.62,z,2.8,1.24,.32,M.concrete);b.rotation.y=rot;addCollider(b);box(scene,x,.13,z,3,.12,.43,M.yellow).rotation.y=rot;}
for(const [x,z] of [[-11,-8],[11,4],[1,12]]){crate(x,0,z,1.25,.8,1.25,M.dark);for(let i=0;i<3;i++)box(scene,x-.42+i*.42,.83,z,.28,.06,1.18,M.steel);}
// Steel support columns and green extraction zone at the far service door.
for(const x of [-11,-4,4,11])for(const z of [-17,-7,3,13]){box(scene,x,2.7,z,.32,5.4,.32,M.dark);box(scene,x,5.35,z,.48,.12,.48,M.steel);}
const extraction=new THREE.Group();extraction.position.set(0,0,-16.2);scene.add(extraction);
for(let x=-1.6;x<=1.61;x+=.4)box(extraction,x,.018,0,.025,.02,2.5,mat('#8caa58'),false,false);
for(let z=-1.2;z<=1.21;z+=.4)box(extraction,0,.019,z,3.2,.02,.025,mat('#8caa58'),false,false);
const extractRing=new THREE.Mesh(new THREE.RingGeometry(1.25,1.38,40),new THREE.MeshBasicMaterial({color:'#d4ff4f',side:THREE.DoubleSide,transparent:true,opacity:.75}));extractRing.rotation.x=-Math.PI/2;extractRing.position.set(0,.035,-16.2);scene.add(extractRing);

// Custom, articulated MK18-style carbine: contoured receiver, handguard slots, stock, rail, optic and hardware.
function extrudedProfile(points,depth,material,parent){const shape=new THREE.Shape();points.forEach(([x,y],i)=>i?shape.lineTo(x,y):shape.moveTo(x,y));shape.closePath();const mesh=new THREE.Mesh(new THREE.ExtrudeGeometry(shape,{depth,bevelEnabled:true,bevelSegments:2,steps:1,bevelSize:.025,bevelThickness:.022}),material);mesh.castShadow=true;parent.add(mesh);return mesh;}
const weapon=new THREE.Group();camera.add(weapon);weapon.position.set(.34,-.3,-.88);weapon.rotation.set(0,-Math.PI/2,0);weapon.scale.setScalar(.62);
// Main profile has beveled, sloped transitions rather than a cuboid silhouette.
extrudedProfile([[-.95,-.11],[-.83,-.2],[-.2,-.18],[-.09,-.24],[.24,-.21],[.34,-.12],[.36,.06],[.24,.15],[-.15,.16],[-.28,.11],[-.85,.1],[-.95,.03]],.19,M.dark,weapon).position.z=-.1;
// Receiver panels and controls.
extrudedProfile([[-.18,-.12],[-.08,-.16],[.18,-.14],[.25,-.08],[.25,.08],[.17,.12],[-.15,.1],[-.21,.04]],.205,M.steel,weapon).position.z=-.115;
box(weapon,-.02,-.02,.105,.36,.055,.035,M.dark);box(weapon,.1,.04,.113,.11,.08,.025,M.black);
// Stock, cheek riser and butt plate.
extrudedProfile([[.26,-.1],[.48,-.14],[.7,-.12],[.83,-.07],[.82,.02],[.7,.04],[.65,.11],[.49,.12],[.42,.06],[.29,.06]],.16,M.black,weapon).position.z=-.08;
box(weapon,.81,-.02,-.005,.06,.24,.21,M.steel);box(weapon,.53,.105,-.005,.31,.06,.16,M.dark);
for(let yy=-.105;yy<.01;yy+=.045)box(weapon,.78,yy,.09,.04,.018,.012,M.yellow);
// Magazine is tapered and angled, with a curved polymer base and embossed ribs.
extrudedProfile([[-.02,-.15],[.17,-.16],[.22,-.42],[.15,-.52],[-.03,-.49],[-.08,-.2]],.14,M.black,weapon).position.z=-.035;
for(let i=0;i<4;i++)box(weapon,.005+i*.037,-.28-i*.025,.113,.018,.19,.012,M.steel);
box(weapon,.07,-.5,.02,.22,.055,.18,M.dark);
// Handguard and free-floating barrel extending toward the muzzle.
box(weapon,-.62,.015,-.015,.62,.22,.22,M.dark);
for(let x=-.88;x<-.31;x+=.075){box(weapon,x,.13,-.005,.027,.035,.24,M.steel);box(weapon,x,-.1,-.005,.027,.028,.22,M.steel);}
for(let zz=-.1;zz<=.10;zz+=.055)for(let x=-.82;x<-.34;x+=.09)box(weapon,x,.015,zz,.025,.07,.022,M.steel);
cylinder(weapon,-1.05,.015,0,.052,.48,M.steel,'x',20);cylinder(weapon,-1.31,.015,0,.067,.11,M.dark,'x',20);
for(let a=0;a<8;a++){const ang=a*Math.PI/4;const port=box(weapon,-1.32,.015+Math.sin(ang)*.042,Math.cos(ang)*.042,.045,.014,.014,M.black);port.rotation.x=ang;}
// Top Picatinny rail, holographic optic, front sight and offset iron sights.
box(weapon,-.38,.145,0,.9,.045,.28,M.steel);
for(let x=-.82;x<.08;x+=.055)box(weapon,x,.178,0,.028,.035,.31,M.dark);
box(weapon,-.05,.23,0,.23,.13,.2,M.black);cylinder(weapon,-.05,.3,-.001,.082,.14,M.steel,'x',24);cylinder(weapon,-.05,.3,.076,.057,.018,M.lime,'z',24);cylinder(weapon,-.05,.3,-.076,.057,.018,M.dark,'z',24);
box(weapon,-.88,.21,0,.035,.12,.18,M.steel);box(weapon,-.88,.275,0,.04,.025,.13,M.dark);
// Trigger guard and small selector/sling hardware.
const guard=new THREE.Mesh(new THREE.TorusGeometry(.105,.014,7,18,Math.PI),M.steel);guard.position.set(.03,-.14,.075);guard.rotation.z=Math.PI;weapon.add(guard);
cylinder(weapon,.22,-.01,.12,.035,.045,M.yellow,'z',12);box(weapon,.28,-.04,.115,.09,.025,.025,M.steel);

// Rounded, articulated tactical gloves wrapping the foregrip and pistol grip.
const glove=mat('#30372f',.92), glovePad=mat('#485044',.9), sleeve=mat('#252c27',.96), gloveSeam=mat('#707866',.9);
const fingerJoints=[];
function roundedLimb(parent,a,b,r,material){
  const start=new THREE.Vector3(...a),end=new THREE.Vector3(...b),delta=end.clone().sub(start),length=delta.length();
  const mesh=new THREE.Mesh(new THREE.CapsuleGeometry(r,Math.max(.001,length-r*2),5,10),material);
  mesh.position.copy(start).add(end).multiplyScalar(.5);mesh.quaternion.setFromUnitVectors(new THREE.Vector3(0,1,0),delta.normalize());mesh.castShadow=true;parent.add(mesh);return mesh;
}
function gloveFinger(hand,x,y,length,index){
  const finger=new THREE.Group();finger.position.set(x,y,.045);hand.add(finger);
  const bend=length*.62,tip=length*.38,r=.025-(index===0?.003:0);
  roundedLimb(finger,[0,0,0],[0,-.009,bend],r,glove);
  const knuckle=sphere(finger,0,-.006,bend,r*1.02,r*1.02,r*1.02,glovePad);
  const distal=new THREE.Group();distal.position.set(0,-.006,bend);finger.add(distal);
  roundedLimb(distal,[0,0,0],[0,-.012,tip],r*.78,glove);
  sphere(distal,0,-.012,tip,r*.76,r*.76,r*.76,glove);
  fingerJoints.push({finger,distal,knuckle,index,phase:index*.8,base:.10+index*.018});
}
function makeGlovedHand(position,kind){
  const hand=new THREE.Group();hand.position.set(...position);weapon.add(hand);
  const support=kind==='support',palmScale=support?[.18,.108,.105]:[.16,.125,.095];
  sphere(hand,0,0,0,...palmScale,glove);
  sphere(hand,-.005,0,-palmScale[2]*.73,palmScale[0]*.63,palmScale[1]*.65,.018,glovePad);
  // Full forearms and soft cuffs connect the hands to the two visible arms.
  // Local coordinates are intentionally organic: no rectangular arm boxes or mittens.
  if(support){
    roundedLimb(hand,[.015,-.04,-.06],[.18,-.28,-.58],.082,sleeve);
    roundedLimb(hand,[.18,-.28,-.58],[.52,-.48,-.82],.072,glovePad);
  }else{
    roundedLimb(hand,[.015,-.055,-.05],[-.12,-.25,-.42],.082,sleeve);
    roundedLimb(hand,[-.12,-.25,-.42],[-.42,-.47,-.64],.072,glovePad);
  }
  sphere(hand,0,-.035,-.09,.105,.075,.065,glovePad);
  for(let i=0;i<4;i++){
    const y=.068-i*.043,x=.052-i*.027;
    gloveFinger(hand,x,y,(support?.19:.17)+(i===0?.015:0),i);
    sphere(hand,x,y,.09,.034,.025,.019,glovePad);
  }
  // Opposing thumb has two real joints rather than a single mitten-like shape.
  const thumb=new THREE.Group();thumb.position.set(.105,.055,.025);hand.add(thumb);
  roundedLimb(thumb,[0,0,0],[-.045,-.045,.095],.032,glove);
  sphere(thumb,-.045,-.045,.095,.032,.032,.032,glovePad);
  const thumbTip=new THREE.Group();thumbTip.position.set(-.045,-.045,.095);thumb.add(thumbTip);
  roundedLimb(thumbTip,[0,0,0],[-.035,-.065,.075],.025,glove);
  fingerJoints.push({finger:thumb,distal:thumbTip,phase:2.4,base:.16,index:4});
  // Curved seams and padded knuckles add shape without hard, boxy edges.
  for(let i=0;i<3;i++)roundedLimb(hand,[-.10+i*.07,-.078,-.015],[-.085+i*.07,-.09,.025],.008,gloveSeam);
  return hand;
}
const supportHand=makeGlovedHand([-.50,-.025,-.16],'support');
const firingHand=makeGlovedHand([.10,-.245,.14],'firing');
for(const x of [-.7,.45]){const loop=new THREE.Mesh(new THREE.TorusGeometry(.07,.012,6,14),M.steel);loop.position.set(x,-.1,.07);weapon.add(loop);}
// Warm muzzle bloom is hidden unless the trigger is pulled.
const muzzleFlash=new THREE.Group();muzzleFlash.position.set(-1.39,.015,0);weapon.add(muzzleFlash);const flashMat=new THREE.MeshBasicMaterial({color:'#ffd47b',transparent:true,opacity:.9});const flashMesh=new THREE.Mesh(new THREE.ConeGeometry(.12,.37,8),flashMat);flashMesh.rotation.z=Math.PI/2;flashMesh.position.x=-.13;muzzleFlash.add(flashMesh);muzzleFlash.visible=false;
const weaponLight=new THREE.PointLight('#ffb55c',0,2);weaponLight.position.set(-1.4,.02,0);weapon.add(weaponLight);

function segment(parent,a,b,radius,material){const d=new THREE.Vector3().subVectors(b,a);const mesh=new THREE.Mesh(new THREE.CylinderGeometry(radius*.82,radius,d.length(),10),material);mesh.position.copy(a).add(b).multiplyScalar(.5);mesh.quaternion.setFromUnitVectors(new THREE.Vector3(0,1,0),d.normalize());mesh.castShadow=true;parent.add(mesh);return mesh;}
function humanoid(x,z,type,id){
  const group=new THREE.Group();group.position.set(x,0,z);scene.add(group);
  const hostile=type==='hostile', uniform=hostile?mat('#343b36'):mat('#6a6658'), skin=mat(hostile?'#a78366':'#bc9878'), vest=hostile?mat('#262b27'):mat('#d1a936');
  const torso=new THREE.Mesh(new THREE.CapsuleGeometry(.28,.58,5,10),uniform);torso.position.y=1.02;torso.castShadow=true;group.add(torso);
  const plate=box(group,0,1.12,.235,.48,.54,.11,vest);plate.material=vest;
  for(let i=-1;i<=1;i++)box(group,i*.14,1.12,.296,.055,.34,.018,mat(hostile?'#454b43':'#e0c65e'));
  cylinder(group,0,1.68,0,.19,.1,hostile?M.black:skin,'y',18);
  sphere(group,0,1.83,0,.17,.21,.16,skin);
  if(hostile){const helmet=sphere(group,0,1.99,0,.2,.13,.19,M.dark);box(group,0,1.91,.145,.27,.035,.08,M.dark);box(group,.23,1.28,.01,.065,.25,.3,M.red);box(group,0,2.1,0,.065,.02,.065,M.yellow);}
  else{sphere(group,0,1.99,0,.18,.08,.17,mat('#534b3a'));box(group,0,1.22,.3,.31,.06,.02,M.dark);}
  for(const s of [-1,1]){
    const shoulder=new THREE.Vector3(s*.23,1.28,0), elbow=new THREE.Vector3(s*.39,.98,.12), hand=new THREE.Vector3(s*.31,.78,.28);
    segment(group,shoulder,elbow,.085,uniform);sphere(group,...elbow.toArray(),.085,.085,.085,skin);segment(group,elbow,hand,.062,uniform);sphere(group,...hand.toArray(),.06,.06,.06,skin);
    const hip=new THREE.Vector3(s*.13,.68,0), knee=new THREE.Vector3(s*.16,.34,.02), foot=new THREE.Vector3(s*.17,.1,.09);
    segment(group,hip,knee,.105,uniform);segment(group,knee,foot,.075,uniform);box(group,s*.17,.07,.15,.22,.12,.34,M.dark);
  }
  if(hostile){
    const gun=new THREE.Group();gun.position.set(.2,.82,.22);gun.rotation.y=.18;group.add(gun);
    box(gun,.04,0,0,.12,.13,.13,M.dark);cylinder(gun,.22,0,0,.025,.32,M.steel,'x',10);box(gun,-.08,-.05,0,.1,.22,.1,M.wood);
    const badge=new THREE.Mesh(new THREE.SphereGeometry(.055,10,8),new THREE.MeshBasicMaterial({color:'#f26952'}));badge.position.set(0,2.28,0);group.add(badge);
  }
  group.userData={type,id,alive:true,group,baseY:0,phase:Math.random()*5};
  if(hostile)hostiles.push(group);else civilians.push(group);
  group.traverse(o=>{if(o.isMesh){o.userData.person=group;o.castShadow=true;}});
  return group;
}
humanoid(-7,-3.3,'hostile',1);humanoid(6,-7.2,'hostile',2);humanoid(1.7,-13.7,'hostile',3);
humanoid(-10,1.2,'civilian',1);humanoid(10,-2.2,'civilian',2);humanoid(-10,-12.5,'civilian',3);

function setTargetCount(){const alive=hostiles.filter(o=>o.userData.alive).length;document.querySelector('#threat-count').textContent=`${3-alive} / 3`;if(alive===0){document.querySelector('#check-one').classList.add('done');document.querySelector('#extract-state').textContent='LIBERADA';showToast('AMEAÇAS CONTIDAS · EXTRAÇÃO LIBERADA');}}
function showToast(message,duration=2.1){toast.textContent=message;toast.classList.add('show');toastTimer=duration;}
function playShot(){if(!soundOn)return;try{audioContext??=new AudioContext();if(audioContext.state==='suspended')audioContext.resume();const osc=audioContext.createOscillator(),gain=audioContext.createGain(),filter=audioContext.createBiquadFilter();osc.type='sawtooth';osc.frequency.setValueAtTime(115,audioContext.currentTime);osc.frequency.exponentialRampToValueAtTime(38,audioContext.currentTime+.12);filter.type='lowpass';filter.frequency.value=700;gain.gain.setValueAtTime(.12,audioContext.currentTime);gain.gain.exponentialRampToValueAtTime(.001,audioContext.currentTime+.15);osc.connect(filter).connect(gain).connect(audioContext.destination);osc.start();osc.stop(audioContext.currentTime+.16);}catch{}}
function reload(){if(!started||ended||reloadTimer>0||ammo===30||reserve<=0)return;reloadTimer=1.45;showToast('RECARREGANDO…');weapon.rotation.z+=.02;}
function shoot(){if(!started||ended||reloadTimer>0||fireCooldown>0||ammo<=0)return;
  ammo--;shots++;document.querySelector('#ammo-now').textContent=ammo;fireCooldown=.18;recoil=Math.min(.09,recoil+.055);spread=Math.min(.035,spread+.006);muzzleTimer=.065;muzzleFlash.visible=true;weaponLight.intensity=8;playShot();
  raycaster.setFromCamera(new THREE.Vector2((Math.random()-.5)*spread,(Math.random()-.5)*spread),camera);raycaster.far=45;
  const targets=[];for(const p of [...hostiles,...civilians])if(p.userData.alive) p.traverse(o=>{if(o.isMesh)targets.push(o);});
  const hit=raycaster.intersectObjects(targets,false)[0];
  if(hit){const person=hit.object.userData.person;if(person?.userData.type==='hostile'){
      hits++;person.userData.alive=false;person.userData.deathTime=0;person.userData.startY=person.position.y;person.userData.deathRotation=0;document.querySelector('#hit-marker').classList.remove('show');void document.querySelector('#hit-marker').offsetWidth;document.querySelector('#hit-marker').classList.add('show');showToast('AMEAÇA CONTIDA · IDENTIDADE CONFIRMADA');setTargetCount();
    }else if(person?.userData.type==='civilian'){person.userData.alive=false;finish(false,'Um civil foi atingido. Priorize a identificação positiva antes de disparar.');}
  }
  const origin=new THREE.Vector3();camera.getWorldPosition(origin);const direction=new THREE.Vector3();camera.getWorldDirection(direction);
  if(hit){const trace=new THREE.Mesh(new THREE.SphereGeometry(.035,8,6),new THREE.MeshBasicMaterial({color:'#ffd47b'}));trace.position.copy(hit.point);scene.add(trace);effects.push({object:trace,time:.4});}
}
function isNear(a,b,distance){return a.distanceTo(b)<distance;}
function nearestInteraction(){let best=null,bestDist=2.25;for(const person of civilians){if(!person.userData.alive||person.userData.rescued)continue;const d=player.position.distanceTo(person.position);if(d<bestDist){best=person;bestDist=d;}}
  const extractionDistance=player.position.distanceTo(extraction.position);
  if(best){interactPrompt.innerHTML='[ E ]  <b>ESCOLTAR CIVIL PARA EXTRAÇÃO</b>';interactPrompt.dataset.action='rescue';interactPrompt.dataset.id=best.userData.id;interactPrompt.classList.add('visible');}
  else if(extractionDistance<2.1&&hostiles.every(h=>!h.userData.alive)){interactPrompt.innerHTML='[ E ]  <b>CONFIRMAR EXTRAÇÃO</b>';interactPrompt.dataset.action='extract';interactPrompt.classList.add('visible');}
  else{interactPrompt.classList.remove('visible');interactPrompt.dataset.action='';}
}
function interact(){if(!started||ended)return;const action=interactPrompt.dataset.action;if(action==='rescue'){const person=civilians.find(p=>p.userData.id===Number(interactPrompt.dataset.id)&&p.userData.alive&&!p.userData.rescued);if(!person)return;person.userData.rescued=true;rescued++;person.userData.alive=false;person.visible=false;document.querySelector('#civil-count').textContent=3-rescued;showToast('CIVIL SOB CUSTÓDIA · CAMINHO SEGURO');interactPrompt.classList.remove('visible');if(rescued===3)document.querySelector('#check-two').classList.add('done');}
  else if(action==='extract'){document.querySelector('#check-three').classList.add('done');finish(true,'Setor verificado, civis em segurança e equipe pronta para extração.');}}

function finish(success,message){ended=true;resultOverlay.classList.remove('hidden');document.querySelector('#result-symbol').textContent=success?'✓':'!';document.querySelector('#result-title').textContent=success?'ÁREA SEGURA':'MISSÃO COMPROMETIDA';document.querySelector('#result-copy').textContent=message;document.querySelector('#result-accuracy').textContent=shots?`${Math.round(hits/shots*100)}%`:'100%';document.querySelector('#result-threats').textContent=`${hostiles.filter(h=>!h.userData.alive).length} / 3`;document.querySelector('#result-civilians').textContent=`${civilians.filter(c=>c.userData.alive).length} / 3`;}

let controllerMove={x:0,y:0,sprint:false}, controllerLook={x:0,y:0}, aiming=false, enemyShotTimer=5;
const gamepadButtonState = new Map();
function buttonPressed(pad,index){return !!pad?.buttons[index]?.pressed||((pad?.buttons[index]?.value||0)>.55);}
function buttonEdge(pad,index){
  const pressed=buttonPressed(pad,index);
  const previous=gamepadButtonState.get(index)===true;
  gamepadButtonState.set(index,pressed);
  return pressed&&!previous;
}
function axisValue(value){const deadzone=.16;if(Math.abs(value)<deadzone)return 0;return Math.sign(value)*((Math.abs(value)-deadzone)/(1-deadzone));}
function pollGamepad(dt){
  const pad=Array.from(navigator.getGamepads?.()||[]).find(gamepad=>gamepad&&gamepad.connected);
  if(!pad){controllerMove={x:0,y:0,sprint:false};controllerLook={x:0,y:0};aiming=false;gamepadButtonState.clear();return;}
  const startEdge=buttonEdge(pad,9),acceptEdge=buttonEdge(pad,0),backEdge=buttonEdge(pad,1),reloadEdge=buttonEdge(pad,2);
  controllerMove={x:axisValue(pad.axes[0]||0),y:axisValue(pad.axes[1]||0),sprint:buttonPressed(pad,10)};
  controllerLook={x:axisValue(pad.axes[2]||0),y:axisValue(pad.axes[3]||0)};
  aiming=buttonPressed(pad,6);
  if(!started){if(startEdge||acceptEdge||backEdge){startMission();return;}return;}
  if(ended){if(startEdge||acceptEdge)location.reload();return;}
  if(reloadEdge)reload();
  if(acceptEdge)interact();
  if(buttonPressed(pad,7))shoot();
}
function collides(next){for(const mesh of colliders){const bounds=new THREE.Box3().setFromObject(mesh);bounds.min.x-=.38;bounds.max.x+=.38;bounds.min.z-=.38;bounds.max.z+=.38;if(next.x>bounds.min.x&&next.x<bounds.max.x&&next.z>bounds.min.z&&next.z<bounds.max.z&&bounds.max.y>.45)return true;}return false;}
function startMission(){if(started)return;started=true;overlay.classList.add('hidden');showToast('SETOR 04 · IDENTIFIQUE AS AMEAÇAS');clock.start();}

function update(dt){
  pollGamepad(dt);
  if(!started||ended)return;
  yaw-=controllerLook.x*2.35*dt;pitch=Math.max(-1.25,Math.min(1.25,pitch-controllerLook.y*1.85*dt));
  elapsed+=dt;fireCooldown=Math.max(0,fireCooldown-dt);if(toastTimer>0){toastTimer-=dt;if(toastTimer<=0)toast.classList.remove('show');}
  if(reloadTimer>0){reloadTimer-=dt;if(reloadTimer<=0){const load=Math.min(30-ammo,reserve);ammo+=load;reserve-=load;document.querySelector('#ammo-now').textContent=ammo;document.querySelector('#ammo-reserve').textContent=reserve;}}
  recoil=Math.max(0,recoil-dt*.24);spread=Math.max(0,spread-dt*.025);weapon.position.y=-.3-recoil;weapon.position.x=.34+recoil*.2;weapon.rotation.set(recoil*.45,-Math.PI/2,0);

  // Animate each glove joint independently. Fingers stay wrapped around the grips,
  // with subtle idle motion, stronger trigger flex, recoil squeeze and reload motion.
  const firing=buttonPressed(Array.from(navigator.getGamepads?.()||[]).find(g=>g&&g.connected),7);
  const moving=Math.hypot(controllerMove.x,controllerMove.y)>0.12;
  for(const joint of fingerJoints){
    const triggerIndex=joint.index===4?.72:0;
    const triggerFlex=firing?joint.base+triggerIndex:.012;
    const idle=Math.sin(elapsed*1.7+joint.phase)*.012;
    const walking=moving?Math.sin(elapsed*(controllerMove.sprint?12:8)+joint.phase)*.018:0;
    const recoilSqueeze=recoil>0?recoil*1.7:0;
    const reloadFlex=reloadTimer>0?.16*Math.sin((1.45-reloadTimer)/1.45*Math.PI):0;
    const bend=Math.max(.008,triggerFlex+idle+walking+recoilSqueeze+reloadFlex);
    joint.finger.rotation.x=THREE.MathUtils.damp(joint.finger.rotation.x,bend,10,dt);
    joint.distal.rotation.x=THREE.MathUtils.damp(joint.distal.rotation.x,bend*.68,12,dt);
  }
  supportHand.rotation.z=THREE.MathUtils.damp(supportHand.rotation.z,reloadTimer>0?-.16:walking?.03:0,8,dt);
  supportHand.rotation.x=THREE.MathUtils.damp(supportHand.rotation.x,moving?Math.sin(elapsed*8)*.028:0,8,dt);
  firingHand.rotation.x=THREE.MathUtils.damp(firingHand.rotation.x,recoil*.9+(moving?Math.sin(elapsed*9)*.018:0),14,dt);
  firingHand.rotation.z=THREE.MathUtils.damp(firingHand.rotation.z,reloadTimer>0?.22:aiming?-.025:0,8,dt);
  if(muzzleTimer>0){muzzleTimer-=dt;if(muzzleTimer<=0){muzzleFlash.visible=false;weaponLight.intensity=0;}}
  camera.fov=THREE.MathUtils.damp(camera.fov,aiming?58:76,7,dt);camera.updateProjectionMatrix();document.querySelector('#crosshair').classList.toggle('aiming',aiming);
  const forward=-controllerMove.y;
  const sideways=controllerMove.x;
  const magnitude=Math.hypot(forward,sideways)||1,speed=(controllerMove.sprint?6.6:3.75)*(aiming?.8:1);
  const dx=(sideways*Math.cos(yaw)-forward*Math.sin(yaw))/magnitude*speed*dt;
  const dz=(-forward*Math.cos(yaw)-sideways*Math.sin(yaw))/magnitude*speed*dt;
  let next=new THREE.Vector3(player.position.x+dx,0,player.position.z);if(Math.abs(next.x)<14.45&&!collides(next))player.position.x=next.x;
  next.set(player.position.x,0,player.position.z+dz);if(Math.abs(next.z)<19.35&&!collides(next))player.position.z=next.z;
  player.rotation.y=yaw;camera.rotation.set(pitch,0,0);
  const bob=Math.sin(elapsed*(controllerMove.sprint?13:9))*Math.min(1,Math.hypot(dx,dz)*8);camera.position.y=1.68+Math.abs(bob)*.018;
  const angle=((THREE.MathUtils.radToDeg(yaw)%360)+360)%360;document.querySelector('#heading').textContent=`${String(Math.round(angle)).padStart(3,'0')}°`;
  const mins=Math.floor(elapsed/60),secs=Math.floor(elapsed%60);document.querySelector('#timer').textContent=`${String(mins).padStart(2,'0')}:${String(secs).padStart(2,'0')}`;
  nearestInteraction();
  for(const person of [...hostiles,...civilians]){
    const data=person.userData;
    if(!data.alive){if(data.type==='hostile'&&data.deathTime<.7){data.deathTime+=dt;person.rotation.z=THREE.MathUtils.damp(person.rotation.z,data.id%2?1.35:-1.35,5,dt);person.position.y-=dt*.15;}continue;}
    person.position.y=Math.sin(elapsed*1.5+data.phase)*.015;
    if(data.type==='hostile'){const dxp=player.position.x-person.position.x,dzp=player.position.z-person.position.z,dist=Math.hypot(dxp,dzp);if(dist<17)person.rotation.y=Math.atan2(dxp,dzp);}
  }
  enemyShotTimer-=dt;if(enemyShotTimer<=0){enemyShotTimer=5.8+Math.random()*2.2;const alive=hostiles.filter(h=>h.userData.alive);if(alive.length&&health>0){const attacker=alive[Math.floor(Math.random()*alive.length)],distance=attacker.position.distanceTo(player.position);if(distance<15){health--;const bars=document.querySelectorAll('.operator-health i');if(bars[health])bars[health].style.background='#e85f4b';const flash=document.querySelector('#damage-flash');flash.classList.remove('show');void flash.offsetWidth;flash.classList.add('show');showToast('FOGO INIMIGO · MUDE DE POSIÇÃO',1.2);if(health<=0)finish(false,'A equipe foi forçada a recuar. Use cobertura e conclua a operação com segurança.');}}}
  for(let i=effects.length-1;i>=0;i--){effects[i].time-=dt;if(effects[i].time<=0){scene.remove(effects[i].object);effects.splice(i,1);}}
  extractRing.material.opacity=.48+Math.sin(elapsed*3)*.25;
}
function animate(){requestAnimationFrame(animate);const dt=Math.min(clock.getDelta(),.05);update(dt);renderer.render(scene,camera);}
function resize(){camera.aspect=window.innerWidth/window.innerHeight;camera.updateProjectionMatrix();renderer.setPixelRatio(Math.min(window.devicePixelRatio||1,1.7));renderer.setSize(window.innerWidth,window.innerHeight);}
window.addEventListener('resize',resize);
setTargetCount();animate();
