import * as THREE from 'three';

const canvas=document.querySelector('#canvas');
const renderer=new THREE.WebGLRenderer({canvas,antialias:true});
renderer.setPixelRatio(Math.min(devicePixelRatio,2));renderer.setSize(innerWidth,innerHeight);renderer.shadowMap.enabled=true;renderer.shadowMap.type=THREE.PCFSoftShadowMap;renderer.toneMapping=THREE.ACESFilmicToneMapping;renderer.toneMappingExposure=1.05;
const scene=new THREE.Scene();scene.background=new THREE.Color(0x6da2b8);scene.fog=new THREE.FogExp2(0x728fa0,.0038);
const camera=new THREE.PerspectiveCamera(62,innerWidth/innerHeight,.1,1000);
const clock=new THREE.Clock();

scene.add(new THREE.HemisphereLight(0xaedcff,0x26331c,2));
const sun=new THREE.DirectionalLight(0xffe7b5,3);sun.position.set(-80,120,-50);sun.castShadow=true;sun.shadow.mapSize.set(2048,2048);sun.shadow.camera.left=-120;sun.shadow.camera.right=120;sun.shadow.camera.top=120;sun.shadow.camera.bottom=-120;scene.add(sun);

const mats={road:new THREE.MeshStandardMaterial({color:0x25282a,roughness:.95}),side:new THREE.MeshStandardMaterial({color:0x9b9b8c}),grass:new THREE.MeshStandardMaterial({color:0x557c3d}),building:new THREE.MeshStandardMaterial({color:0xc5bda7,roughness:.8}),glass:new THREE.MeshStandardMaterial({color:0x1c4c62,roughness:.15,metalness:.25}),neon:new THREE.MeshStandardMaterial({color:0xff3dc6,emissive:0xff148e,emissiveIntensity:2})};
const ground=new THREE.Mesh(new THREE.PlaneGeometry(700,700),mats.grass);ground.rotation.x=-Math.PI/2;ground.receiveShadow=true;scene.add(ground);

function box(w,h,d,mat,x,y,z,rx=0,ry=0,rz=0){const m=new THREE.Mesh(new THREE.BoxGeometry(w,h,d),mat);m.position.set(x,y,z);m.rotation.set(rx,ry,rz);m.castShadow=true;m.receiveShadow=true;scene.add(m);return m}
// road grid
for(let i=-300;i<=300;i+=60){box(700,.12,18,mats.road,0,.06,i);box(18,.12,700,mats.road,i,.06,0)}
for(let i=-270;i<=270;i+=60){box(.12,.14,18,new THREE.MeshBasicMaterial({color:0xe9df9a}),i,.13,0);box(18,.14,.12,new THREE.MeshBasicMaterial({color:0xe9df9a}),0,.13,i)}
// sidewalks and zebra hints
for(let i=-300;i<=300;i+=60){for(let j=-300;j<=300;j+=60){box(52,.22,52,mats.side,i,j=.06+i-i,j,0)} }

function buildingAt(x,z,w,d,h,color){box(w,h,d,new THREE.MeshStandardMaterial({color,roughness:.8}),x,h/2,z);for(let yy=5;yy<h-2;yy+=6){for(let xx=-w/2+3;xx<w/2-2;xx+=5){box(2.5,2,.12,mats.glass,x+xx,yy,z+d/2+.08)}}}
const colors=[0xc8b68e,0x9eaab1,0xd3a68a,0x88a2a1,0xb4b0a0,0xd8c7ad];
let seed=12;function rnd(){seed=(seed*9301+49297)%233280;return seed/233280}
for(let gx=-240;gx<=240;gx+=60)for(let gz=-240;gz<=240;gz+=60){if(Math.abs(gx)<5&&Math.abs(gz)<5)continue;if(rnd()<.18)continue;let w=24+rnd()*12,d=24+rnd()*12,h=18+rnd()*45;buildingAt(gx+(rnd()-0.5)*8,gz+(rnd()-0.5)*8,w,d,h,colors[Math.floor(rnd()*colors.length)])}
// landmark neon arcade
buildingAt(64,-66,36,28,50,0x303d67);
box(38,1.2,30,mats.neon,64,52,-66);

// Palm trees
function palm(x,z){const trunk=new THREE.Mesh(new THREE.CylinderGeometry(.35,.7,8,7),new THREE.MeshStandardMaterial({color:0x8a5c34}));trunk.position.set(x,4,z);trunk.castShadow=true;scene.add(trunk);for(let i=0;i<7;i++){let leaf=new THREE.Mesh(new THREE.ConeGeometry(.7,5,5),new THREE.MeshStandardMaterial({color:0x28733d,side:THREE.DoubleSide}));leaf.position.set(x,z,z);leaf.rotation.z=Math.PI/2.7;leaf.rotation.y=i*Math.PI*2/7;leaf.position.set(x+Math.cos(i*Math.PI*2/7)*2,8,z+Math.sin(i*Math.PI*2/7)*2);scene.add(leaf)}}
for(let i=-210;i<=210;i+=30){if(i%60!==0)palm(i,-30);palm(-30,i)}

// Lamps
function lamp(x,z){box(.18,7,.18,new THREE.MeshStandardMaterial({color:0x22222a}),x,3.5,z);let bulb=new THREE.PointLight(0xff8b3d,8,28);bulb.position.set(x,7,z);scene.add(bulb)}
for(let i=-240;i<=240;i+=60){lamp(i,8);lamp(i,-8)}

// Player stylized humanoid
const player=new THREE.Group();const skin=new THREE.MeshStandardMaterial({color:0xb46f45});const cloth=new THREE.MeshStandardMaterial({color:0xf7eee1});
function pmesh(g,m){let q=new THREE.Mesh(g,m);q.castShadow=true;player.add(q);return q}
let torso=pmesh(new THREE.BoxGeometry(1.5,2.1,1),cloth);torso.position.y=3.3;
let head=pmesh(new THREE.SphereGeometry(.55,16,12),skin);head.position.y=5.1;
let hair=pmesh(new THREE.SphereGeometry(.57,16,8,new THREE.Vector3(),Math.PI*2,0,Math.PI*.48),new THREE.MeshStandardMaterial({color:0x191919}));hair.position.y=5.28;
let legL=pmesh(new THREE.BoxGeometry(.55,2,.65),new THREE.MeshStandardMaterial({color:0x5e3d2c}));legL.position.set(-.45,1.25,.0);let legR=legL.clone();legR.position.x=.45;player.add(legR);
let armL=pmesh(new THREE.BoxGeometry(.42,1.8,.42),skin);armL.position.set(-.95,3.45,0);let armR=armL.clone();armR.position.x=.95;player.add(armR);player.position.set(0,0,0);scene.add(player);

function makeCar(color,x,z,rot=0){const g=new THREE.Group();const body=new THREE.Mesh(new THREE.BoxGeometry(4,1.1,8),new THREE.MeshStandardMaterial({color,metalness:.5,roughness:.25}));body.position.y=1.3;body.castShadow=true;g.add(body);const cabin=new THREE.Mesh(new THREE.BoxGeometry(3.4,1.2,3.8),new THREE.MeshStandardMaterial({color:0x17283a,metalness:.4,roughness:.15}));cabin.position.set(0,2.35,-.4);g.add(cabin);for(let sx of [-1.9,1.9])for(let sz of [-2.5,2.5]){let w=new THREE.Mesh(new THREE.CylinderGeometry(.85,.85,.55,16),new THREE.MeshStandardMaterial({color:0x111111}));w.rotation.z=Math.PI/2;w.position.set(sx,.85,sz);g.add(w)}g.position.set(x,0,z);g.rotation.y=rot;scene.add(g);return g}
const playerCar=makeCar(0xff2f58,17,-1,.15);const cars=[];for(let i=0;i<12;i++){cars.push(makeCar([0x25b8d5,0xf1b82d,0xe9e7da,0x423d69][i%4],-210+i*38,(i%2?58:-58)+(i%3)*5,(i%2?Math.PI/2:-Math.PI/2)))}

let yaw=0,pitch=.15,speed=0,inCar=false,health=100,cash=1250,wanted=0,ammo=12,lastShot=0;
const keys={};addEventListener('keydown',e=>{keys[e.code]=true;if(e.code==='KeyE')toggleCar();if(e.code==='KeyF')shoot()});addEventListener('keyup',e=>keys[e.code]=false);
canvas.addEventListener('click',()=>{if(!document.pointerLockElement&&started)canvas.requestPointerLock()});addEventListener('mousemove',e=>{if(document.pointerLockElement){yaw-=e.movementX*.002;pitch=Math.max(.05,Math.min(.7,pitch-e.movementY*.0012))}});

let started=false;document.querySelector('#play').onclick=()=>{started=true;document.querySelector('#start').classList.add('hidden');canvas.requestPointerLock()};
function toggleCar(){const near=player.position.distanceTo(playerCar.position)<7;if(!near&&!inCar)return;if(!inCar){inCar=true;player.visible=false;showToast('VEÍCULO ROUBADO');wanted=Math.min(5,wanted+1)}else{inCar=false;player.visible=true;let a=playerCar.rotation.y+Math.PI/2;player.position.set(playerCar.position.x+Math.cos(a)*5,0,playerCar.position.z+Math.sin(a)*5)}}
function shoot(){const now=performance.now()/1000;if(now-lastShot<.18||ammo<=0)return;lastShot=now;ammo--;if(inCar)ammo=12;document.querySelector('#weapon b').textContent=ammo+' / ∞';wanted=Math.min(5,wanted+.7);const start=inCar?playerCar.position.clone():player.position.clone();const dir=new THREE.Vector3(Math.sin(yaw),0,Math.cos(yaw));const origin=start.clone().add(new THREE.Vector3(0,3,0)).add(dir.clone().multiplyScalar(3));const beam=new THREE.Mesh(new THREE.CylinderGeometry(.035,.035,18,6),new THREE.MeshBasicMaterial({color:0xffe985}));beam.position.copy(origin).add(dir.clone().multiplyScalar(9));beam.quaternion.setFromUnitVectors(new THREE.Vector3(0,1,0),dir);scene.add(beam);setTimeout(()=>scene.remove(beam),70)}
function showToast(t){let el=document.querySelector('#toast');el.textContent=t;el.style.display='block';clearTimeout(showToast.t);showToast.t=setTimeout(()=>el.style.display='none',1800)}

// Touch controls
let touchMove={x:0,y:0};const stick=document.querySelector('#stick');stick.addEventListener('touchmove',e=>{let r=stick.getBoundingClientRect(),t=e.touches[0];touchMove.x=(t.clientX-r.left-r.width/2)/40;touchMove.y=(t.clientY-r.top-r.height/2)/40;document.querySelector('#stick i').style.transform=`translate(${touchMove.x*12}px,${touchMove.y*12}px)`},{passive:true});stick.addEventListener('touchend',()=>{touchMove={x:0,y:0};document.querySelector('#stick i').style.transform=''},{passive:true});document.querySelector('#btnAction').onclick=toggleCar;document.querySelector('#btnFire').onclick=shoot;

let missionComplete=false;
function animate(){requestAnimationFrame(animate);const dt=Math.min(clock.getDelta(),.05);
 if(started){let f=(keys.KeyW?1:0)-(keys.KeyS?1:0)+(-touchMove.y||0);let s=(keys.KeyD?1:0)-(keys.KeyA?1:0)+touchMove.x;
  if(inCar){let accel=(keys.KeyW||touchMove.y<-0.3?1:0)-(keys.KeyS||touchMove.y>0.3?1:0);speed+=accel*24*dt;speed*=Math.pow(.96,dt*60);speed=Math.max(-12,Math.min(speed,38));playerCar.rotation.y-=s*1.5*dt*(speed/12+.2);playerCar.position.add(new THREE.Vector3(Math.sin(playerCar.rotation.y),0,Math.cos(playerCar.rotation.y)).multiplyScalar(speed*dt));playerCar.position.x=THREE.MathUtils.clamp(playerCar.position.x,-290,290);playerCar.position.z=THREE.MathUtils.clamp(playerCar.position.z,-290,290);player.position.copy(playerCar.position)}
  else{const dir=new THREE.Vector3(Math.sin(yaw),0,Math.cos(yaw));const right=new THREE.Vector3(Math.cos(yaw),0,-Math.sin(yaw));let move=dir.multiplyScalar(f).add(right.multiplyScalar(s));if(move.lengthSq()>0){move.normalize();player.position.addScaledVector(move,dt*10);player.rotation.y=Math.atan2(move.x,move.z);let walk=Math.sin(performance.now*.012)*.5;legL.rotation.x=walk;legR.rotation.x=-walk}else{legL.rotation.x*=.8;legR.rotation.x*=.8}player.position.x=THREE.MathUtils.clamp(player.position.x,-290,290);player.position.z=THREE.MathUtils.clamp(player.position.z,-290,290)}
 }
 const target=inCar?playerCar.position:player.position;const dist=17-Math.sin(pitch)*5;const camPos=new THREE.Vector3(target.x-Math.sin(yaw)*dist,7+pitch*12,target.z-Math.cos(yaw)*dist);camera.position.lerp(camPos,1-Math.pow(.001,dt));camera.lookAt(target.x,3,target.y+1);
 // traffic movement
 cars.forEach((c,i)=>{if(i%2) c.position.x+= (i%3?1:-1)*dt*5;else c.position.z+= (i%3?1:-1)*dt*5;if(c.position.x>290)c.position.x=-290;if(c.position.x<-290)c.position.x=290;if(c.position.z>290)c.position.z=-290;if(c.position.z<-290)c.position.z=290});
 // HUD
 document.querySelector('#health').textContent=Math.ceil(health);document.querySelector('#cash').textContent=String(cash).padStart(7,'0');document.querySelector('#speedval').textContent=Math.round(Math.abs(speed)*3.2);document.querySelector('#speed').style.opacity=inCar?1:.35;document.querySelector('#stars').textContent='★'.repeat(wanted)+'☆'.repeat(5-wanted);
 const near=!inCar&&player.position.distanceTo(playerCar.position)<7;document.querySelector('#interact').style.display=near?'block':'none';if(near)document.querySelector('#interact span').textContent='Entrar no veículo';
 if(!missionComplete&&inCar&&wanted>0){missionComplete=true;cash+=5000;showToast('MISSAO CONCLUIDA  +$5000');document.querySelector('#objective').textContent='Explore a cidade livremente'}
 // minimap
 const map=document.querySelector('#map'),ctx=map.getContext('2d');ctx.clearRect(0,0,190,190);ctx.fillStyle='#2a4155';ctx.fillRect(0,0,190,190);ctx.fillStyle='#26292b';ctx.fillRect(0,86,190,18);ctx.fillRect(86,0,18,190);ctx.strokeStyle='#c8b24b';ctx.setLineDash([4,4]);ctx.beginPath();ctx.moveTo(95,0);ctx.lineTo(95,190);ctx.moveTo(0,95);ctx.lineTo(190,95);ctx.stroke();ctx.setLineDash([]);ctx.fillStyle='#ffcf38';ctx.beginPath();ctx.arc(95+playerCar.position.x/4,95+playerCar.position.z/4,4,0,7);ctx.fill();ctx.fillStyle='#fff';ctx.beginPath();ctx.arc(95+target.x/4,95+target.z/4,3,0,7);ctx.fill();
 renderer.render(scene,camera)}animate();
addEventListener('resize',()=>{camera.aspect=innerWidth/innerHeight;camera.updateProjectionMatrix();renderer.setSize(innerWidth,innerHeight)});
