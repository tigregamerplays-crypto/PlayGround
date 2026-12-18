import * as THREE from 'https://cdn.jsdelivr.net/npm/three@0.161.0/build/three.module.js';

const COLORS=['#d7c8a9','#cfddd0','#c8bca9','#e3ded0','#b6c8c3','#d8c6b5','#aebdb6','#e1d4c2'];
const mat=(color,roughness=.86)=>new THREE.MeshStandardMaterial({color,roughness});
function box(parent,x,y,z,sx,sy,sz,material){const m=new THREE.Mesh(new THREE.BoxGeometry(sx,sy,sz),material);m.position.set(x,y,z);m.castShadow=sy<18;m.receiveShadow=true;parent.add(m);return m;}
function flat(parent,x,y,z,sx,sz,material){const m=new THREE.Mesh(new THREE.PlaneGeometry(sx,sz),material);m.rotation.x=-Math.PI/2;m.position.set(x,y,z);m.receiveShadow=true;parent.add(m);return m;}
function seeded(seed){return()=>{seed=(seed*1664525+1013904223)>>>0;return seed/4294967296;};}
export function createWorld(scene){
 const rnd=seeded(71), city={buildings:[],vehicles:[],pedestrians:[],traffic:[],colliders:[],points:[],garages:[],missionPoint:null};
 const grass=mat('#74846c'), asphalt=mat('#323a3b'), sidewalk=mat('#8c9487'), concrete=mat('#b8b6a8'), roadLine=new THREE.MeshBasicMaterial({color:0xc2b98d}), water=new THREE.MeshStandardMaterial({color:'#217a83',roughness:.36,metalness:.1}), sand=mat('#d1bd8e'), trunk=mat('#67503b'), leaf=[mat('#496c53'),mat('#64825b'),mat('#3f695b')];
 flat(scene,0,-.18,0,420,430,grass);flat(scene,0,-.12,-210,420,120,sand);flat(scene,0,-.28,-285,520,160,water);
 // The road lattice is continuous: seven streets in both directions, with marked intersections.
 const roadMat=asphalt;
 for(let i=-3;i<=3;i++){
  const c=i*42;flat(scene,c,-.08,0,12,294,roadMat);flat(scene,0,-.08,c,294,12,roadMat);
  for(let n=-3;n<=3;n++){
   const p=n*42+12;flat(scene,c+.01,-.069,p, .15,8,roadLine);flat(scene,p,-.069,c+.01,8,.15,roadLine);
  }
  for(let j=-3;j<=3;j++){
   const z=j*42,x=i*42;
   // Sidewalk strips on both sides, allowing doors/curbs to remain approachable.
   flat(scene,x-8.1,-.04,z,3.8,40,sidewalk);flat(scene,x+8.1,-.04,z,3.8,40,sidewalk);
   flat(scene,x,-.04,z-8.1,40,3.8,sidewalk);flat(scene,x,-.04,z+8.1,40,3.8,sidewalk);
  }
 }
 // Sand edge, promenade and a drivable bridge connecting the mainland to the coast.
 flat(scene,0,-.025,-160,370,7,mat('#b6a77e'));
 for(let z=-145;z>-250;z-=13){flat(scene,0,-.025,z,12,12,asphalt);flat(scene,-7,-.02,z,2,12,sidewalk);flat(scene,7,-.02,z,2,sidewalk);}
 for(let x=-170;x<=170;x+=20){box(scene,x,.08,-157,.16,.12,7,roadLine);}
 // Mixed-use lots and parks. Every road joins the lattice; each lot has a walking apron.
 for(let gx=-3;gx<3;gx++)for(let gz=-3;gz<3;gz++){
  const cx=gx*42+21,cz=gz*42+21;
  if(gz===-3 && Math.abs(gx)>1){ // beachfront plaza / low shopfronts
    for(let n=0;n<3;n++){
      const x=cx-9+n*9;const h=4+rnd()*3;const b=box(scene,x,h/2,cz,7,h,13,mat(n===1?'#e1d4ba':'#c6d3c6'));city.buildings.push({mesh:b,roof:null,name:'loja'});city.colliders.push({x,z:cz,hx:3.7,hz:6.7});
    }continue;
  }
  if(rnd()<.13){ // park
    flat(scene,cx,.005,cz,26,26,mat('#80916c'));
    for(let n=0;n<7;n++)makeTree(scene,cx+(rnd()-.5)*20,cz+(rnd()-.5)*20,1+rnd()*.6,leaf,trunk);
    box(scene,cx,.28,cz,7,.55,2,mat('#b0a883'));continue;
  }
  let count=1+(rnd()>.52?1:0)+(rnd()>.9?1:0);
  for(let n=0;n<count;n++){
   const x=cx+(n-(count-1)/2)*10+(rnd()-.5)*2,z=cz+(rnd()-.5)*7;
   const w=7+rnd()*4,d=8+rnd()*4,h=6+rnd()*22;
   const color=COLORS[Math.floor(rnd()*COLORS.length)];const b=box(scene,x,h/2,z,w,h,d,mat(color));b.userData={district:districtAt(x,z)};
   const roof=box(scene,x,h+.13,z,w*.8,.25,d*.8,mat(rnd()>.5?'#687674':'#a7a99a'));
   city.buildings.push({mesh:b,roof,name:'edificio'});city.colliders.push({x,z,hx:w*.51,hz:d*.51});
   // Facade windows: restrained emissive panes, grouped as a handful of low-poly details.
   const glass=new THREE.MeshStandardMaterial({color:'#82aaa3',roughness:.3,metalness:.12,emissive:'#182e2c',emissiveIntensity:.35});
   for(let floor=1;floor<h-1;floor+=3.1){for(let side=-1;side<=1;side+=2){box(scene,x+side*(w/2+.012),floor,z,w*.53,.78,.08,glass);box(scene,x,floor,z+side*(d/2+.012),.08,.78,d*.53,glass);}}
  }
 }
 // Street furniture, palms along coastal roads, and lighting poles.
 for(let i=-3;i<=3;i++)for(let j=-3;j<=3;j++){
  const x=i*42,z=j*42;
  if(Math.abs(x)<140&&Math.abs(z)<140){makeLamp(scene,x+9,z+9);if((i+j)%2===0)makeTree(scene,x-10,z+10,1,leaf,trunk);}
 }
 for(let x=-145;x<=145;x+=18)makeTree(scene,x,-151,1.35,leaf,trunk);
 // Mission and garage landmarks.
 city.missionPoint=new THREE.Vector3(-63,0,63);city.garages=[new THREE.Vector3(63,0,21),new THREE.Vector3(-105,0,-105)];
 makeMarker(scene,city.missionPoint,'mission');city.garages.forEach(p=>makeMarker(scene,p,'garage'));
 // A handful of traffic cars, all on the connected grid and following loop waypoints.
 for(let i=0;i<13;i++){
  const lane=i%4, row=Math.floor(i/4), pos=new THREE.Vector3((row-1)*42+(lane%2?2:-2),0,(lane-1.5)*42+(lane<2?2:-2));
  const car=makeVehicle(scene,{color:['#bc684d','#385d62','#c6ad58','#49505a','#e4dfce'][i%5],type:i===11?'truck':i===12?'motorcycle':'car'});
  car.position.copy(pos);car.rotation.y=(lane<2?0:Math.PI/2);car.userData={...car.userData,traffic:true,speed:5+(i%4)*1.3,routeIndex:0,route:trafficRoute(i)};city.traffic.push(car);city.vehicles.push(car);
 }
 // Ambient pedestrians populate sidewalks and plazas.
 const outfits=['#d27456','#447678','#d6ae5b','#9c6a9c','#4f7b50','#d7d1b8'];
 for(let i=0;i<24;i++){
  const px=(Math.floor(rnd()*7)-3)*42+(rnd()>.5?10:-10),pz=(Math.floor(rnd()*7)-3)*42+(rnd()>.5?10:-10);
  const ped=makePedestrian(scene,new THREE.Vector3(px,0,pz),outfits[i%outfits.length],i);
  city.pedestrians.push(ped);
 }
 return city;
}
function districtAt(x,z){if(z< -130)return'VENICE BEACH';if(x< -55&&z>25)return'PACIFIC HEIGHTS';if(x>45&&z<10)return'OLD PORT';if(z>70)return'UPTOWN';if(x>20)return'DOWNTOWN';return'ARTS DISTRICT';}
function makeTree(scene,x,z,s,leaves,trunk){const t=box(scene,x,.8*s,z,.34*s,1.6*s,.34*s,trunk);t.castShadow=true;const c=new THREE.Mesh(new THREE.IcosahedronGeometry(1.25*s,1),leaves[Math.floor(Math.random()*leaves.length)]);c.position.set(x,2*s,z);c.castShadow=true;scene.add(c);}
function makeLamp(scene,x,z){const pole=mat('#4b5553'),glow=new THREE.MeshBasicMaterial({color:'#e4dcaa'});box(scene,x,3,z,.12,6,.12,pole);box(scene,x+.75,5.8,z,.12,.12,1.5,pole);const l=box(scene,x+.75,5.75,z-.55,.45,.16,.65,glow);l.material=glow;}
function makeMarker(scene,pos,type){const color=type==='mission'?0xd8ff52:0x65d4ca;const ring=new THREE.Mesh(new THREE.TorusGeometry(type==='mission'?2.1:1.55,.09,8,32),new THREE.MeshBasicMaterial({color,transparent:true,opacity:.85}));ring.rotation.x=Math.PI/2;ring.position.set(pos.x,.16,pos.z);scene.add(ring);const beam=new THREE.Mesh(new THREE.CylinderGeometry(.04,.55,4,12,1,true),new THREE.MeshBasicMaterial({color,transparent:true,opacity:.13,side:THREE.DoubleSide}));beam.position.set(pos.x,2,pos.z);scene.add(beam);pos.userData={ring,beam};}
export function makeCharacter(scene,index=0){
 const group=new THREE.Group();const palettes=[['#d8a57e','#293c39','#d8ff52'],['#c9936f','#48394c','#ed9b6b'],['#e1b58c','#33485c','#73c3b9']];const [skin,cloth,accent]=palettes[index%3];
 const bodyMat=mat(cloth),skinMat=mat(skin),accentMat=mat(accent),dark=mat('#263234');
 const torso=new THREE.Mesh(new THREE.CapsuleGeometry(.39,.66,4,8),bodyMat);torso.position.y=1.28;torso.castShadow=true;group.add(torso);
 const head=new THREE.Mesh(new THREE.SphereGeometry(.27,12,10),skinMat);head.position.y=2.04;head.castShadow=true;group.add(head);
 const hair=new THREE.Mesh(new THREE.SphereGeometry(.285,10,8,0,Math.PI*2,0,Math.PI*.52),dark);hair.position.set(0,2.1,-.025);group.add(hair);
 const armL=box(group,-.49,1.24,0,.19,.68,.2,skinMat),armR=box(group,.49,1.24,0,.19,.68,.2,skinMat),legL=box(group,-.2,.46,0,.24,.82,.27,dark),legR=box(group,.2,.46,0,.24,.82,.27,dark);
 box(group,0,1.54,.02,.72,.12,.45,accentMat);
 group.userData={torso,head,armL,armR,legL,legR,anim:0,index};scene.add(group);return group;
}
export function makeVehicle(scene,{color='#bc684d',type='car'}={}){
 const g=new THREE.Group(),paint=mat(color,.55),glass=new THREE.MeshStandardMaterial({color:'#8cb9b7',metalness:.3,roughness:.2}),rubber=mat('#202526'),rim=mat('#aeb6ad',.4);
 const isBike=type==='motorcycle',isTruck=type==='truck',width=isBike?.72:1.9,length=isTruck?5.3:3.8,height=isTruck?1.5:1.05;
 box(g,0,.56,0,width,height,length,paint);
 if(!isBike){const cabin=box(g,0,1.25,-.2,width*.78,.88,length*.49,paint);const wind=box(g,1===1?0:0,1.32,.2,width*.74,.56,.035,glass);wind.rotation.y=0;box(g,0,1.32,-.61,width*.72,.55,.035,glass);box(g,0,1.72,-.2,width*.81,.12,length*.5,mat('#263033'));
  for(const x of [-1,1])for(const z of [-1,1]){const wheel=new THREE.Mesh(new THREE.CylinderGeometry(.35,.35,.22,12),rubber);wheel.rotation.z=Math.PI/2;wheel.position.set(x*.94,.34,z*1.12);wheel.castShadow=true;g.add(wheel);const hub=new THREE.Mesh(new THREE.CylinderGeometry(.16,.16,.23,10),rim);hub.rotation.z=Math.PI/2;hub.position.copy(wheel.position);g.add(hub);}
  for(const x of [-.65,.65]){box(g,x,.76,1.94,.34,.16,.06,mat('#f3e5a5'));box(g,x,.75,-1.94,.3,.16,.06,mat('#bb4337'));}
 }else{const seat=new THREE.Mesh(new THREE.CylinderGeometry(.12,.2,.18,8),dark);seat.position.set(0,1.17,-.1);g.add(seat);for(const z of [-1.25,1.25]){const w=new THREE.Mesh(new THREE.CylinderGeometry(.34,.34,.2,12),rubber);w.rotation.z=Math.PI/2;w.position.set(0,.35,z);g.add(w);}box(g,0,1.05,.5,.75,.35,.45,paint);}
 g.userData={type,speed:0,health:100,driver:false,wheels:[],length,width};scene.add(g);return g;
}
export function makePedestrian(scene,pos,color='#d27456',seed=0){const g=new THREE.Group(),shirt=mat(color),skin=mat('#bb8e70'),pants=mat('#37464a');const torso=new THREE.Mesh(new THREE.CapsuleGeometry(.22,.42,3,7),shirt);torso.position.y=.9;g.add(torso);const head=new THREE.Mesh(new THREE.SphereGeometry(.16,8,7),skin);head.position.y=1.45;g.add(head);const l=box(g,-.12,.34,0,.14,.58,.15,pants),r=box(g,.12,.34,0,.14,.58,.15,pants);g.position.copy(pos);g.userData={seed,phase:Math.random()*6,legs:[l,r],target:new THREE.Vector3(pos.x+(Math.random()-.5)*20,0,pos.z+(Math.random()-.5)*20),speed:1+Math.random()*.55,alert:0};scene.add(g);return g;}
function trafficRoute(i){const row=(Math.floor(i/4)-1)*42,col=(i%4-1.5)*42;return i%2?[new THREE.Vector3(-126,0,row+2),new THREE.Vector3(126,0,row+2),new THREE.Vector3(126,0,row+2),new THREE.Vector3(-126,0,row+2)]:[new THREE.Vector3(col+2,0,-126),new THREE.Vector3(col+2,0,126),new THREE.Vector3(col+2,0,126),new THREE.Vector3(col+2,0,-126)];}
export function districtName(x,z){return districtAt(x,z);}
