import * as THREE from 'https://cdn.jsdelivr.net/npm/three@0.160/build/three.module.js';

const canvas=document.querySelector('#game'), renderer=new THREE.WebGLRenderer({canvas,antialias:true,powerPreference:'high-performance'});
renderer.setPixelRatio(Math.min(devicePixelRatio,1.6));renderer.setSize(innerWidth,innerHeight);renderer.shadowMap.enabled=true;renderer.shadowMap.type=THREE.PCFSoftShadowMap;renderer.toneMapping=THREE.ACESFilmicToneMapping;renderer.toneMappingExposure=.95;
const scene=new THREE.Scene();scene.background=new THREE.Color(0x89b6c9);scene.fog=new THREE.Fog(0x89b6c9,90,260);
const camera=new THREE.PerspectiveCamera(54,innerWidth/innerHeight,.1,500);
const hemi=new THREE.HemisphereLight(0xdaf3ff,0x506846,2.1);scene.add(hemi);
const sun=new THREE.DirectionalLight(0xffefd2,3.2);sun.position.set(-50,80,-20);sun.castShadow=true;sun.shadow.mapSize.set(1024,1024);sun.shadow.camera.left=-90;sun.shadow.camera.right=90;sun.shadow.camera.top=90;sun.shadow.camera.bottom=-90;scene.add(sun);

// Ground and city blocks
const ground=new THREE.Mesh(new THREE.PlaneGeometry(260,260),new THREE.MeshStandardMaterial({color:0x667a58,roughness:.9}));ground.rotation.x=-Math.PI/2;ground.receiveShadow=true;scene.add(ground);
const roadMat=new THREE.MeshStandardMaterial({color:0x252b2d,roughness:.78});
for(let i=-100;i<=100;i+=40){let r=new THREE.Mesh(new THREE.PlaneGeometry(260,18),roadMat);r.rotation.x=-Math.PI/2;r.position.set(0,i,.025);r.receiveShadow=true;scene.add(r);let c=new THREE.Mesh(new THREE.PlaneGeometry(18,260),roadMat);c.rotation.x=-Math.PI/2;c.position.set(i,0,.026);c.receiveShadow=true;scene.add(c);}
const lineMat=new THREE.MeshBasicMaterial({color:0xcac7a2});
for(let i=-100;i<=100;i+=40){for(let j=-120;j<120;j+=12){let a=new THREE.Mesh(new THREE.PlaneGeometry(.35,5),lineMat);a.rotation.x=-Math.PI/2;a.position.set(i,j,.04);scene.add(a);let b=new THREE.Mesh(new THREE.PlaneGeometry(5,.35),lineMat);b.rotation.x=-Math.PI/2;b.position.set(j,i,.04);scene.add(b)}}

const buildings=[];const palette=[0xc7bda8,0xb4c1b8,0xd3c5a7,0x9daaa0,0xc49a82];
for(let gx=-80;gx<=80;gx+=40)for(let gz=-80;gz<=80;gz+=40){
 for(let ox=-10;ox<=10;ox+=20)for(let oz=-10;oz<=10;oz+=20){
  let x=gx+ox,z=gz+oz;if(Math.abs(x)<25&&Math.abs(z)<25)continue;
  let w=14+(Math.random()*5),d=14+(Math.random()*5),h=10+Math.random()*28;
  let mesh=new THREE.Mesh(new THREE.BoxGeometry(w,h,d),new THREE.MeshStandardMaterial({color:palette[Math.floor(Math.random()*palette.length)],roughness:.82}));mesh.position.set(x,h/2,z);mesh.castShadow=true;mesh.receiveShadow=true;scene.add(mesh);buildings.push({x,z,w,d});
  for(let y=4;y<h-2;y+=5){for(let xw=-w/2+3;xw<w/2;xw+=5){let win=new THREE.Mesh(new THREE.PlaneGeometry(2,1.8),new THREE.MeshStandardMaterial({color:0x4e7180,emissive:0x1b2b32,roughness:.35}));win.position.set(x+xw,y,z-d/2-.01);scene.add(win)}}
 }
}

// Palm trees
function palm(x,z){let trunk=new THREE.Mesh(new THREE.CylinderGeometry(.35,.55,7,7),new THREE.MeshStandardMaterial({color:0x8a633e}));trunk.position.set(x,3.5,z);trunk.castShadow=true;scene.add(trunk);let crown=new THREE.Mesh(new THREE.SphereGeometry(1.8,8,6),new THREE.MeshStandardMaterial({color:0x3b7d45}));crown.scale.set(1.6,.35,1.6);crown.position.set(x,7,z);crown.castShadow=true;scene.add(crown)}
[[-28,-28],[28,-28],[-28,28],[28,28],[-68,-68],[68,68],[-68,68],[68,-68]].forEach(p=>palm(...p));

function makeCar(){const g=new THREE.Group();const bodyMat=new THREE.MeshStandardMaterial({color:0x9e302a,metalness:.45,roughness:.28});
 let body=new THREE.Mesh(new THREE.BoxGeometry(4.2,1,8),bodyMat);body.position.y=1.35;body.castShadow=true;g.add(body);
 let cabin=new THREE.Mesh(new THREE.BoxGeometry(3.7,1.25,3.8),new THREE.MeshStandardMaterial({color:0x16202a,metalness:.3,roughness:.15}));cabin.position.set(0,2.15,-.5);cabin.castShadow=true;g.add(cabin);
 let roof=new THREE.Mesh(new THREE.BoxGeometry(3.5,.25,3.3),bodyMat);roof.position.set(0,2.83,-.5);g.add(roof);
 for(let sx of [-2.15,2.15])for(let sz of [-2.5,2.5]){let wh=new THREE.Mesh(new THREE.CylinderGeometry(.9,.9,.55,16),new THREE.MeshStandardMaterial({color:0x111418,roughness:.7}));wh.rotation.z=Math.PI/2;wh.position.set(sx,.95,sz);wh.castShadow=true;g.add(wh)}
 let lampMat=new THREE.MeshStandardMaterial({color:0xffefbe,emissive:0xffd27a,emissiveIntensity:2});let left=new THREE.Mesh(new THREE.BoxGeometry(.7,.35,.12),lampMat);left.position.set(-1.25,1.35,-4.02);g.add(left);let right=left.clone();right.position.x=1.25;g.add(right);return g}
const car=makeCar();car.position.set(-4,.05,-2);scene.add(car);

// Player
const player=new THREE.Group();const shirt=new THREE.Mesh(new THREE.CapsuleGeometry(.55,1.25,4,8),new THREE.MeshStandardMaterial({color:0xe5c9a2,roughness:.7}));shirt.position.y=1.8;shirt.castShadow=true;player.add(shirt);const head=new THREE.Mesh(new THREE.SphereGeometry(.55,12,8),new THREE.MeshStandardMaterial({color:0x8d5b3b}));head.position.y=3.25;head.castShadow=true;player.add(head);scene.add(player);player.position.set(2,.05,-2);

let target=new THREE.Vector3(-60,.7,-100);const marker=new THREE.Mesh(new THREE.TorusGeometry(5,.35,8,32),new THREE.MeshBasicMaterial({color:0xffcf55,transparent:true,opacity:.9}));marker.rotation.x=Math.PI/2;marker.position.copy(target);scene.add(marker);

let vehicleMode=true,keys={},stick={x:0,y:0},speed=0,heading=0,boost=false;
addEventListener('keydown',e=>keys[e.key.toLowerCase()]=true);addEventListener('keyup',e=>keys[e.key.toLowerCase()]=false);
const stickEl=document.querySelector('#stick'),knob=document.querySelector('#knob');let active=false;
stickEl.addEventListener('pointerdown',e=>{active=true;stickEl.setPointerCapture(e.pointerId);moveStick(e)});stickEl.addEventListener('pointermove',e=>{if(active)moveStick(e)});stickEl.addEventListener('pointerup',()=>{active=false;stick.x=stick.y=0;knob.style.transform='translate(0,0)' });
function moveStick(e){const r=stickEl.getBoundingRect?.()||stickEl.getBoundingClientRect();let x=e.clientX-(r.left+r.width/2),y=e.clientY-(r.top+r.height/2);let len=Math.hypot(x,y),m=Math.min(len,44);x=x/(len||1)*m;y=y/(len||1)*m;stick.x=x/44;stick.y=-y/44;knob.style.transform=`translate(${x}px,${y}px)`}
document.querySelector('#boost').addEventListener('pointerdown',()=>boost=true);document.querySelector('#boost').addEventListener('pointerup',()=>boost=false);document.querySelector('#enter').addEventListener('click',()=>{vehicleMode=!vehicleMode;notice(vehicleMode?'Voltou para o carro':'Saiu do carro')});
function notice(t){let n=document.querySelector('#notice');n.textContent=t;n.classList.add('show');clearTimeout(notice.t);notice.t=setTimeout(()=>n.classList.remove('show'),1800)}

function blocked(x,z){if(Math.abs(x)>122||Math.abs(z)>122)return true;for(const b of buildings){if(Math.abs(x-b.x)<b.w/2+1.2&&Math.abs(z-b.z)<b.d/2+1.2)return true}return false}
let last=performance.now();let cash=1250;
function animate(now){requestAnimationFrame(animate);let dt=Math.min((now-last)/1000,.05);last=now;marker.rotation.z+=dt*.8;
 if(vehicleMode){let forward=(keys.w||keys.arrowup?1:0)-(keys.s||keys.arrowdown?1:0)-stick.y;let turn=(keys.d||keys.arrowright?1:0)-(keys.a||keys.arrowleft?1:0)+stick.x;if(forward){speed+=(forward*(boost?18:13))*dt}else speed*=Math.pow(.08,dt);speed=Math.max(-8,Math.min(boost?38:24,speed));heading-=turn*dt*(.8+.7*Math.abs(speed)/24)*Math.sign(speed||1);let nx=car.position.x-Math.sin(heading)*speed*dt,nz=car.position.z-Math.cos(heading)*speed*dt;if(!blocked(nx,nz)){car.position.x=nx;car.position.z=nz}else speed*=-.25;car.rotation.y=heading;player.position.copy(car.position);player.visible=false}else{player.visible=true;let dx=(keys.d||keys.arrowright?1:0)-(keys.a||keys.arrowleft?1:0)+stick.x,dy=(keys.w||keys.arrowup?1:0)-(keys.s||keys.arrowdown?1:0)-stick.y;if(dx||dy){let len=Math.hypot(dx,dy);dx/=len;dy/=len;let nx=player.position.x+dx*7*dt,nz=player.position.z+dy*7*dt;if(!blocked(nx,nz)){player.position.x=nx;player.position.z=nz}player.rotation.y=Math.atan2(dx,dy)}}
 let dist=player.position.distanceTo(target);if(dist<8){cash+=500;document.querySelector('#cash').textContent=cash.toLocaleString('pt-BR');notice('Entrega concluída  +$500');target.set((Math.random()-.5)*180,.7,(Math.random()-.5)*180);marker.position.copy(target)}
 let focus=vehicleMode?car.position:player.position;let desired=new THREE.Vector3(focus.x-Math.sin(heading)*18,11.5,focus.z-Math.cos(heading)*18);camera.position.lerp(desired,1-Math.pow(.002,dt));camera.lookAt(focus.x,vehicleMode?1:1.8,focus.z);
 document.querySelector('#kmh').textContent=Math.round(Math.abs(speed)*3.2);
 drawMap(focus);renderer.render(scene,camera)}
function drawMap(focus){const m=document.querySelector('#map'),c=m.getContext('2d');c.clearRect(0,0,300,300);c.fillStyle='#102127';c.fillRect(0,0,300,300);c.strokeStyle='#40545b';c.lineWidth=18;for(let p=-120;p<=120;p+=40){let x=150+(p-focus.x)*1.25,y=150+(p-focus.z)*1.25;c.beginPath();c.moveTo(x,0);c.lineTo(x,300);c.stroke();c.beginPath();c.moveTo(0,y);c.lineTo(300,y);c.stroke()}c.fillStyle='#ffcf55';c.beginPath();c.arc(150+(target.x-focus.x)*1.25,150+(target.z-focus.z)*1.25,8,0,Math.PI*2);c.fill();c.save();c.translate(150,150);c.rotate(-heading);c.fillStyle='#fff';c.beginPath();c.moveTo(0,-12);c.lineTo(8,9);c.lineTo(0,5);c.lineTo(-8,9);c.closePath();c.fill();c.restore()}
addEventListener('resize',()=>{camera.aspect=innerWidth/innerHeight;camera.updateProjectionMatrix();renderer.setSize(innerWidth,innerHeight);renderer.setPixelRatio(Math.min(devicePixelRatio,1.6));});
requestAnimationFrame(animate);
