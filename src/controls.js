const clamp=(v,a,b)=>Math.max(a,Math.min(b,v));
export class Controls{
 constructor(){this.keys=new Set();this.down=new Set();this.once=new Set();this.moveTouch={x:0,y:0};this.lookTouch={x:0,y:0};this.held=new Set();this.pointer=false;this.mouseLook={x:0,y:0};this.gamepadWas=new Set();this.wheel=0;
  window.addEventListener('keydown',e=>{if(['Space','ArrowUp','ArrowDown','ArrowLeft','ArrowRight','Tab'].includes(e.code))e.preventDefault();if(!this.keys.has(e.code))this.once.add(e.code);this.keys.add(e.code);});
  window.addEventListener('keyup',e=>this.keys.delete(e.code));window.addEventListener('blur',()=>{this.keys.clear();this.held.clear();});
  const canvas=document.querySelector('#view');canvas.addEventListener('click',()=>{if(!this.isTouch()&&document.pointerLockElement!==canvas)canvas.requestPointerLock?.();});
  document.addEventListener('pointerlockchange',()=>this.pointer=document.pointerLockElement===canvas);
  document.addEventListener('mousemove',e=>{if(this.pointer){this.mouseLook.x+=e.movementX;this.mouseLook.y+=e.movementY;}});
  window.addEventListener('mousedown',e=>{if(e.button===0)this.held.add('fire');if(e.button===2)this.held.add('aim');});window.addEventListener('mouseup',e=>{if(e.button===0)this.held.delete('fire');if(e.button===2)this.held.delete('aim');});window.addEventListener('contextmenu',e=>e.preventDefault());
  window.addEventListener('wheel',e=>{this.wheel+=Math.sign(e.deltaY);},{passive:true});
  this.bindStick('.move-zone','#move-knob',this.moveTouch);this.bindStick('.look-zone','#look-knob',this.lookTouch);
  document.querySelectorAll('.mobile-actions button').forEach(button=>{const action=button.dataset.action;const start=e=>{e.preventDefault();if(['fire','aim','sprint'].includes(action))this.held.add(action);else this.once.add(action);};const end=()=>this.held.delete(action);button.addEventListener('pointerdown',start);button.addEventListener('pointerup',end);button.addEventListener('pointercancel',end);button.addEventListener('lostpointercapture',end);});
 }
 isTouch(){return matchMedia('(pointer:coarse)').matches||navigator.maxTouchPoints>0;}
 bindStick(zoneSelector,knobSelector,target){const zone=document.querySelector(zoneSelector),knob=document.querySelector(knobSelector);let id=null,origin=null;zone.addEventListener('pointerdown',e=>{e.preventDefault();id=e.pointerId;zone.setPointerCapture(id);const r=zone.getBoundingClientRect();origin={x:r.left+r.width/2,y:r.top+r.height/2};this.moveStick(e,origin,target,knob);});zone.addEventListener('pointermove',e=>{if(e.pointerId===id)this.moveStick(e,origin,target,knob);});const end=e=>{if(e.pointerId!==id)return;id=null;target.x=target.y=0;knob.style.transform='translate(0px,0px)';};zone.addEventListener('pointerup',end);zone.addEventListener('pointercancel',end);}
 moveStick(e,origin,target,knob){const dx=e.clientX-origin.x,dy=e.clientY-origin.y,len=Math.hypot(dx,dy),max=39,scale=len>max?max/len:1;target.x=clamp(dx*scale/max,-1,1);target.y=clamp(dy*scale/max,-1,1);knob.style.transform=`translate(${dx*scale}px,${dy*scale}px)`;}
 update(){let x=0,z=0;if(this.keys.has('KeyA')||this.keys.has('ArrowLeft'))x--;if(this.keys.has('KeyD')||this.keys.has('ArrowRight'))x++;if(this.keys.has('KeyW')||this.keys.has('ArrowUp'))z--;if(this.keys.has('KeyS')||this.keys.has('ArrowDown'))z++;x+=this.moveTouch.x;z+=this.moveTouch.y;
  let lookX=this.mouseLook.x*.0022+this.lookTouch.x*.065,lookY=this.mouseLook.y*.0022+this.lookTouch.y*.065;this.mouseLook.x=this.mouseLook.y=0;
  let sprint=this.keys.has('ShiftLeft')||this.keys.has('ShiftRight')||this.held.has('sprint'),aim=this.held.has('aim'),fire=this.held.has('fire');
  const pads=navigator.getGamepads?.()||[];const pad=Array.from(pads).find(p=>p&&p.connected);
  if(pad){const dz=v=>Math.abs(v)<.16?0:v;const lx=dz(pad.axes[0]||0),ly=dz(pad.axes[1]||0),rx=dz(pad.axes[2]||0),ry=dz(pad.axes[3]||0);x+=lx;z+=ly;lookX+=rx*.055;lookY+=ry*.055;
   const mapping={jump:0,interact:2,swap:3,aim:6,fire:7,sprint:10,map:9,reload:4};for(const [action,b]of Object.entries(mapping)){const pressed=!!pad.buttons[b]?.pressed,key=`pad:${action}`;if(pressed&&!this.gamepadWas.has(key))this.once.add(action);if(pressed)this.held.add(action);else this.held.delete(action);if(pressed)this.gamepadWas.add(key);else this.gamepadWas.delete(key);}
   for(let b=0;b<=3;b++){const key=`pad:face${b}`;if(pad.buttons[b]?.pressed&&!this.gamepadWas.has(key)){this.gamepadWas.add(key);if(b===1)this.once.add('interact');if(b===0)this.once.add('jump');if(b===3)this.once.add('swap');}else if(!pad.buttons[b]?.pressed)this.gamepadWas.delete(key);}
  }
  if(this.keys.has('Space'))this.held.add('jump');else this.held.delete('jump');if(this.keys.has('Mouse'))fire=true;
  if(this.keys.has('Mouse')||this.held.has('fire'))fire=true;
  const edgeMap={interact:['KeyE','KeyF'],swap:['KeyQ'],jump:['Space'],reload:['KeyR'],map:['KeyM','Tab'],pause:['Escape'],aim:['KeyC'],shop:['KeyG'],weapon:['KeyX'],character1:['Digit1'],character2:['Digit2'],character3:['Digit3']};
  for(const [a,ks]of Object.entries(edgeMap))if(ks.some(k=>this.once.has(k)))this.once.add(a);
  for(const [a,k]of [['sprint','ShiftLeft'],['aim','MouseRight']])if(this.once.has(k))this.once.add(a);
  const wheel=this.wheel;this.wheel=0;const actions=new Set(this.once);this.once.clear();
  return{moveX:clamp(x,-1,1),moveY:clamp(z,-1,1),lookX,lookY,sprint,aim:aim||this.keys.has('KeyC'),fire:fire||this.held.has('fire'),jump:this.held.has('jump'),actions,wheel};
 }
}
