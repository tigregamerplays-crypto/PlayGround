import * as THREE from 'https://cdn.jsdelivr.net/npm/three@0.161.0/build/three.module.js';
const SPACING=42,GRID=3;
const nearestNode=p=>({x:Math.round(THREE.MathUtils.clamp(p.x/SPACING,-GRID,GRID)),z:Math.round(THREE.MathUtils.clamp(p.z/SPACING,-GRID,GRID))});
export function streetRoute(start,dest){const a=nearestNode(start),b=nearestNode(dest),nodes=[a];let x=a.x,z=a.z;while(x!==b.x){x+=Math.sign(b.x-x);nodes.push({x,z});}while(z!==b.z){z+=Math.sign(b.z-z);nodes.push({x,z});}return[new THREE.Vector3(start.x,0,start.z),...nodes.map(n=>new THREE.Vector3(n.x*SPACING,0,n.z*SPACING)),new THREE.Vector3(dest.x,0,dest.z)];}
export function routeLine(scene){const g=new THREE.Group();const mat=new THREE.MeshBasicMaterial({color:0xd8ff52,transparent:true,opacity:.8});g.userData.material=mat;scene.add(g);return g;}
export function setRouteLine(group,points){while(group.children.length)group.remove(group.children[0]);if(points.length<2)return;const geometry=new THREE.BufferGeometry().setFromPoints(points.map(p=>new THREE.Vector3(p.x,.17,p.z)));const line=new THREE.Line(geometry,new THREE.LineBasicMaterial({color:0xd8ff52,transparent:true,opacity:.84}));group.add(line);for(let i=1;i<points.length-1;i++){const marker=new THREE.Mesh(new THREE.ConeGeometry(.45,1.3,4),new THREE.MeshBasicMaterial({color:0xd8ff52}));marker.position.set(points[i].x,.7,points[i].z);marker.rotation.x=Math.PI;group.add(marker);}}
export function drawMap(canvas,{player,route=[],destination=null,mission=null,traffic=[],big=false}){const ctx=canvas.getContext('2d'),w=canvas.width,h=canvas.height,cx=w/2,cy=h/2;ctx.clearRect(0,0,w,h);ctx.fillStyle='#102124';ctx.fillRect(0,0,w,h);let span=big?350:104,scale=w/span,ox=big?0:player.x,oz=big?0:player.z;const px=x=>cx+(x-ox)*scale,py=z=>cy+(z-oz)*scale;
 // Coastline + water
 ctx.fillStyle='#205e67';ctx.fillRect(0,0,w,Math.max(0,py(-164)));ctx.fillStyle='#b8aa7d';ctx.fillRect(0,py(-164),w,Math.max(2,py(-154)-py(-164)));
 // Street grid, continuous and readable at either map scale.
 ctx.strokeStyle='#59635c';ctx.lineWidth=Math.max(2,12*scale);for(let i=-3;i<=3;i++){let p=px(i*42);ctx.beginPath();ctx.moveTo(p,py(-147));ctx.lineTo(p,py(147));ctx.stroke();let q=py(i*42);ctx.beginPath();ctx.moveTo(px(-147),q);ctx.lineTo(px(147),q);ctx.stroke();}
 ctx.strokeStyle='#a5a589';ctx.lineWidth=Math.max(1,2*scale);ctx.beginPath();ctx.moveTo(px(0),py(-147));ctx.lineTo(px(0),py(-244));ctx.stroke();
 // Block footprints for city density.
 if(big||scale>.7){ctx.fillStyle='#9a9c83';for(let x=-3;x<3;x++)for(let z=-3;z<3;z++){if((x*7+z*13)%6===1)continue;const bx=px(x*42+21),bz=py(z*42+21),size=26*scale;ctx.fillRect(bx-size/2,bz-size/2,size*.72,size*.65);}}
 if(route?.length>1){ctx.strokeStyle='#d8ff52';ctx.lineWidth=big?3:2.4;ctx.setLineDash(big?[]:[4,3]);ctx.beginPath();route.forEach((p,i)=>{const xx=px(p.x),yy=py(p.z);i?ctx.lineTo(xx,yy):ctx.moveTo(xx,yy);});ctx.stroke();ctx.setLineDash([]);}
 if(mission){ctx.fillStyle='#d8ff52';ctx.beginPath();ctx.arc(px(mission.x),py(mission.z),big?5:3.5,0,Math.PI*2);ctx.fill();ctx.strokeStyle='#efffc0';ctx.lineWidth=1;ctx.stroke();}
 if(destination){ctx.strokeStyle='#d8ff52';ctx.lineWidth=2;ctx.beginPath();ctx.arc(px(destination.x),py(destination.z),big?8:5,0,Math.PI*2);ctx.stroke();ctx.fillStyle='#d8ff52';ctx.fillRect(px(destination.x)-1,py(destination.z)-1,2,2);}
 for(const c of traffic||[]){if(!big&&Math.hypot(c.position.x-player.x,c.position.z-player.z)>56)continue;ctx.fillStyle='#f0bd76';ctx.fillRect(px(c.position.x)-2,py(c.position.z)-2,4,4);}
 // Heading cone / player marker
 ctx.save();ctx.translate(px(player.x),py(player.z));ctx.rotate(player.rotationY||0);ctx.fillStyle='#eaff87';ctx.beginPath();ctx.moveTo(0,-(big?8:6));ctx.lineTo(big?5:4,big?6:5);ctx.lineTo(big?-5:-4,big?6:5);ctx.closePath();ctx.fill();ctx.restore();
 if(!big){const grad=ctx.createRadialGradient(cx,cy,Math.min(w,h)*.32,cx,cy,Math.max(w,h)*.59);grad.addColorStop(0,'transparent');grad.addColorStop(1,'#071318b8');ctx.fillStyle=grad;ctx.fillRect(0,0,w,h);}
}
export function worldToMap(canvas,x,z,big=true){const span=big?350:104;return{x:canvas.width/2+(x-(big?0:window.__playerX||0))*canvas.width/span,y:canvas.height/2+(z-(big?0:window.__playerZ||0))*canvas.height/span};}
export function mapToWorld(canvas,event){const r=canvas.getBoundingClientRect(),nx=(event.clientX-r.left)/r.width-.5,ny=(event.clientY-r.top)/r.height-.5;return new THREE.Vector3(THREE.MathUtils.clamp(nx*350,-165,165),0,THREE.MathUtils.clamp(ny*350,-244,160));}
